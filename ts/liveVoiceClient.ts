/**
 * @fileoverview Browser client for push-to-talk voice Q&A over the Gemini Live API (`models/gemini-4-live`).
 * Uses short-lived `v1beta` ephemeral tokens from `POST /api/live-token` over native `WebSocket`
 * with manual VAD (`activityStart` / `activityEnd`), 16 kHz PCM mic capture, and 24 kHz PCM playback.
 */

export type VoiceClientPhase =
  | 'idle'
  | 'holding'
  | 'thinking'
  | 'answering';

export interface LiveTokenResponse {
  token: string;
  model: string;
  voiceName: string;
  languageCode: string;
  expiresAt: string;
}

export interface LiveVoiceTurnResult {
  question: string;
  answer: string;
  interrupted: boolean;
}

export interface LiveVoiceCallbacks {
  onPhaseChange?: (phase: VoiceClientPhase) => void;
  onInputTranscript?: (text: string) => void;
  onOutputTranscript?: (text: string) => void;
  onAudioLevel?: (level: number, source: 'mic' | 'speaker') => void;
  onTurnComplete?: (result: LiveVoiceTurnResult) => void;
  onNotice?: (
    kind: 'short-tap' | 'no-speech' | 'network-error' | 'mic-denied' | 'mic-ready',
    message: string
  ) => void;
}

export const MIN_HOLD_MS = 300;
export const MAX_HOLD_MS = 20_000;
const TARGET_INPUT_RATE = 16_000;
const TARGET_OUTPUT_RATE = 24_000;
const SILENCE_RMS_THRESHOLD = 0.008;

/** Downsamples Float32 audio from `inputRate` to 16 kHz Int16 PCM and returns its RMS level (`0..1`). */
export function downsampleTo16kPcm(
  input: Float32Array,
  inputRate: number
): { pcm: Int16Array; rms: number } {
  let sumSq = 0;
  for (let i = 0; i < input.length; i++) {
    const s = input[i] ?? 0;
    sumSq += s * s;
  }
  const rms = input.length > 0 ? Math.sqrt(sumSq / input.length) : 0;

  if (inputRate <= TARGET_INPUT_RATE) {
    const pcm = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const clamped = Math.max(-1, Math.min(1, input[i] ?? 0));
      pcm[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    }
    return { pcm, rms };
  }

  const ratio = inputRate / TARGET_INPUT_RATE;
  const newLen = Math.max(1, Math.round(input.length / ratio));
  const pcm = new Int16Array(newLen);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < newLen) {
    const nextOffsetBuffer = Math.min(input.length, Math.round((offsetResult + 1) * ratio));
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer; i++) {
      accum += input[i] ?? 0;
      count++;
    }
    const sample = count > 0 ? accum / count : 0;
    const clamped = Math.max(-1, Math.min(1, sample));
    pcm[offsetResult] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }
  return { pcm, rms };
}

/** Encodes a byte buffer to base64 without overflowing call-stack limits. */
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x4000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

/** Decodes base64 string into a Uint8Array. */
export function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/** Builds the constrained `v1beta` Gemini Live WebSocket URL for an ephemeral token. */
export function buildLiveWebSocketUrl(token: string): string {
  return (
    'wss://generativelanguage.googleapis.com/ws/' +
    'google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained' +
    `?access_token=${encodeURIComponent(token)}`
  );
}

/** Manages push-to-talk Gemini Live API sessions, mic capture, and 24 kHz PCM playback. */
export class LiveVoiceClient {
  private callbacks: LiveVoiceCallbacks;
  private ws: WebSocket | null = null;
  private setupComplete = false;
  private connectPromise: Promise<void> | null = null;

  private captureCtx: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;

  private playbackCtx: AudioContext | null = null;
  private nextPlayTime = 0;
  private scheduledSources = new Set<AudioBufferSourceNode>();
  private speakerLevelTimer: number | null = null;
  private currentSpeakerLevel = 0;

  private phase: VoiceClientPhase = 'idle';
  private holdStartedAtMs = 0;
  private holdCapTimer: number | null = null;
  private thinkingTimeoutTimer: number | null = null;
  private peakMicRms = 0;
  private inputTranscript = '';
  private outputTranscript = '';
  private modelTurnComplete = false;
  private holdStarting = false;
  private releasedBeforeReady = false;
  private activityActive = false;
  private pendingAudioChunks: string[] = [];
  private static readonly MAX_PENDING_AUDIO_CHUNKS = 60;
  private holdEndedWhileConnecting = false;
  private messageQueue: Promise<void> = Promise.resolve();

  constructor(callbacks: LiveVoiceCallbacks = {}) {
    this.callbacks = callbacks;
  }

  /** Returns the current voice interaction phase. */
  getPhase(): VoiceClientPhase {
    return this.phase;
  }

  /** Pre-warms or ensures an active WebSocket session with the given system instruction. */
  async ensureConnected(systemInstruction: string): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.setupComplete) {
      return;
    }

    if (this.connectPromise) {
      return this.connectPromise;
    }

    this.connectPromise = this.connectFresh(systemInstruction).finally(() => {
      this.connectPromise = null;
    });
    return this.connectPromise;
  }

  /** Cancels a hold released while mic permission is still resolving. Returns true if a pending hold was cancelled. */
  cancelPendingHold(): boolean {
    if (!this.holdStarting) return false;
    this.releasedBeforeReady = true;
    return true;
  }

  /** Begins a push-to-talk hold: requests mic access, connects Live WS, and streams 16 kHz PCM. */
  async startHold(systemInstruction: string): Promise<boolean> {
    if (this.phase === 'holding') return true;
    if (this.holdStarting) {
      this.releasedBeforeReady = false;
      return true;
    }
    if (this.phase === 'answering' || this.phase === 'thinking') {
      this.stopEarly();
    }

    this.holdStarting = true;
    this.releasedBeforeReady = false;
    try {
      await this.ensureMicStream();
    } catch {
      this.holdStarting = false;
      this.releasedBeforeReady = false;
      this.callbacks.onNotice?.(
        'mic-denied',
        'Microphone permission is off — allow mic access or tap "Type instead".'
      );
      return false;
    }

    const cancelled = this.releasedBeforeReady;
    this.holdStarting = false;
    this.releasedBeforeReady = false;
    if (cancelled) {
      this.callbacks.onNotice?.('mic-ready', 'Mic ready — hold Kame again');
      return false;
    }

    this.inputTranscript = '';
    this.outputTranscript = '';
    this.peakMicRms = 0;
    this.modelTurnComplete = false;
    this.holdEndedWhileConnecting = false;
    this.activityActive = false;
    this.pendingAudioChunks = [];
    this.holdStartedAtMs = performance.now();
    this.setPhase('holding');

    if (this.holdCapTimer !== null) {
      window.clearTimeout(this.holdCapTimer);
    }
    this.holdCapTimer = window.setTimeout(() => {
      if (this.phase === 'holding') {
        void this.endHold();
      }
    }, MAX_HOLD_MS);

    try {
      await this.ensureConnected(systemInstruction);
      if (this.holdEndedWhileConnecting || (this.phase as VoiceClientPhase) !== 'holding') {
        this.pendingAudioChunks = [];
        return false;
      }
      this.sendJson({ realtimeInput: { activityStart: {} } });
      this.activityActive = true;
      for (const b64 of this.pendingAudioChunks) {
        this.sendAudioBase64(b64);
      }
      this.pendingAudioChunks = [];
      return true;
    } catch {
      this.activityActive = false;
      this.pendingAudioChunks = [];
      this.cleanupHoldTimers();
      this.setPhase('idle');
      this.callbacks.onNotice?.('network-error', 'Lost connection — check Wi-Fi');
      return false;
    }
  }

  /** Ends a push-to-talk hold; validates hold duration/speech and transitions to `thinking`. */
  async endHold(): Promise<void> {
    if (this.phase !== 'holding') return;
    this.cleanupHoldTimers();
    this.activityActive = false;
    this.pendingAudioChunks = [];

    const heldMs = performance.now() - this.holdStartedAtMs;
    if (!this.setupComplete) {
      this.holdEndedWhileConnecting = true;
      this.setPhase('idle');
      this.callbacks.onNotice?.(
        heldMs < MIN_HOLD_MS ? 'short-tap' : 'no-speech',
        heldMs < MIN_HOLD_MS
          ? 'Hold the mic while you talk!'
          : "Didn't catch that — try holding and asking again!"
      );
      return;
    }

    if (heldMs < MIN_HOLD_MS) {
      this.sendJson({ realtimeInput: { activityEnd: {} } });
      this.setPhase('idle');
      this.callbacks.onNotice?.('short-tap', 'Hold the mic while you talk!');
      return;
    }

    if (this.peakMicRms < SILENCE_RMS_THRESHOLD) {
      this.sendJson({ realtimeInput: { activityEnd: {} } });
      this.setPhase('idle');
      this.callbacks.onNotice?.('no-speech', "Didn't catch that — try holding and asking again!");
      return;
    }

    this.sendJson({ realtimeInput: { activityEnd: {} } });
    this.setPhase('thinking');

    if (this.thinkingTimeoutTimer !== null) {
      window.clearTimeout(this.thinkingTimeoutTimer);
    }
    this.thinkingTimeoutTimer = window.setTimeout(() => {
      if (this.phase === 'thinking') {
        this.setPhase('idle');
        this.callbacks.onNotice?.('network-error', 'Lost connection — check Wi-Fi');
      }
    }, 12_000);
  }

  /** Stops Gemini playback early (speaker tap or `Esc`) and returns to `idle`. */
  stopEarly(): void {
    this.activityActive = false;
    this.pendingAudioChunks = [];
    this.cleanupHoldTimers();
    this.cleanupThinkingTimer();
    this.stopScheduledAudio();

    const hadContent = this.inputTranscript.trim().length > 0 || this.outputTranscript.trim().length > 0;
    const question = this.inputTranscript.trim();
    const answer = this.outputTranscript.trim();

    this.setPhase('idle');
    if (hadContent) {
      this.callbacks.onTurnComplete?.({ question, answer, interrupted: true });
    }
  }

  /** Releases microphone, audio contexts, and WebSocket resources. */
  dispose(): void {
    this.activityActive = false;
    this.pendingAudioChunks = [];
    this.cleanupHoldTimers();
    this.cleanupThinkingTimer();
    this.stopScheduledAudio();

    if (this.processorNode) {
      this.processorNode.disconnect();
      this.processorNode = null;
    }
    if (this.micSource) {
      this.micSource.disconnect();
      this.micSource = null;
    }
    if (this.micStream) {
      for (const track of this.micStream.getTracks()) {
        track.stop();
      }
      this.micStream = null;
    }
    if (this.captureCtx) {
      void this.captureCtx.close();
      this.captureCtx = null;
    }
    if (this.playbackCtx) {
      void this.playbackCtx.close();
      this.playbackCtx = null;
    }
    if (this.ws) {
      this.ws.close(1000, 'dispose');
      this.ws = null;
    }
    this.setupComplete = false;
    this.setPhase('idle');
  }

  private setPhase(next: VoiceClientPhase): void {
    if (this.phase === next) return;
    this.phase = next;
    this.callbacks.onPhaseChange?.(next);
  }

  private cleanupHoldTimers(): void {
    if (this.holdCapTimer !== null) {
      window.clearTimeout(this.holdCapTimer);
      this.holdCapTimer = null;
    }
  }

  private cleanupThinkingTimer(): void {
    if (this.thinkingTimeoutTimer !== null) {
      window.clearTimeout(this.thinkingTimeoutTimer);
      this.thinkingTimeoutTimer = null;
    }
  }

  private async connectFresh(systemInstruction: string): Promise<void> {
    if (this.ws) {
      try {
        this.ws.close(1000, 'reconnect');
      } catch {
        // ignore close errors
      }
      this.ws = null;
      this.setupComplete = false;
    }

    const tokenRes = await fetch('/api/live-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    if (!tokenRes.ok) {
      throw new Error(`Live token request failed (${tokenRes.status})`);
    }
    const tokenPayload = (await tokenRes.json()) as LiveTokenResponse;
    if (!tokenPayload.token) {
      throw new Error('Missing ephemeral token in response.');
    }

    await new Promise<void>((resolve, reject) => {
      const ws = new WebSocket(buildLiveWebSocketUrl(tokenPayload.token));
      this.ws = ws;
      this.setupComplete = false;
      let settled = false;

      const timeoutId = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error('Live session setup timed out.'));
        }
      }, 10_000);

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            setup: {
              model: tokenPayload.model || 'models/gemini-4-live',
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: {
                      voiceName: tokenPayload.voiceName || 'Kore',
                    },
                  },
                  languageCode: tokenPayload.languageCode || 'en-AU',
                },
              },
              systemInstruction: {
                parts: [{ text: systemInstruction }],
              },
              realtimeInputConfig: {
                automaticActivityDetection: { disabled: true },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
            },
          })
        );
      };

      ws.onmessage = (event) => {
        this.messageQueue = this.messageQueue.then(async () => {
          let rawText = '';
          if (typeof event.data === 'string') {
            rawText = event.data;
          } else if (event.data instanceof Blob) {
            rawText = await event.data.text();
          }
          if (!rawText) return;

          let msg: Record<string, unknown>;
          try {
            msg = JSON.parse(rawText) as Record<string, unknown>;
          } catch {
            return;
          }

          if (msg.setupComplete !== undefined) {
            this.setupComplete = true;
            if (!settled) {
              settled = true;
              window.clearTimeout(timeoutId);
              resolve();
            }
            return;
          }

          this.handleServerMessage(msg);
        });
      };

      ws.onerror = () => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timeoutId);
          reject(new Error('WebSocket connection error.'));
        }
      };

      ws.onclose = () => {
        this.ws = null;
        this.setupComplete = false;
        if (!settled) {
          settled = true;
          window.clearTimeout(timeoutId);
          reject(new Error('WebSocket closed before setup completed.'));
          return;
        }
        if (this.phase === 'thinking' || this.phase === 'holding') {
          this.cleanupHoldTimers();
          this.cleanupThinkingTimer();
          this.setPhase('idle');
          this.callbacks.onNotice?.('network-error', 'Lost connection — check Wi-Fi');
        } else if (this.phase === 'answering') {
          this.modelTurnComplete = true;
          this.maybeFinishAnswering();
        }
      };
    });
  }

  private handleServerMessage(msg: Record<string, unknown>): void {
    const serverContent = msg.serverContent as Record<string, unknown> | undefined;
    if (!serverContent) return;

    const inputTx = serverContent.inputTranscription as { text?: string } | undefined;
    if (inputTx?.text) {
      this.inputTranscript = (this.inputTranscript + ' ' + inputTx.text).trim();
      this.callbacks.onInputTranscript?.(this.inputTranscript);
    }

    const outputTx = serverContent.outputTranscription as { text?: string } | undefined;
    if (outputTx?.text) {
      this.outputTranscript = (this.outputTranscript + ' ' + outputTx.text).trim();
      this.callbacks.onOutputTranscript?.(this.outputTranscript);
    }

    const modelTurn = serverContent.modelTurn as {
      parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }>;
    } | undefined;
    if (modelTurn?.parts) {
      for (const part of modelTurn.parts) {
        const b64 = part.inlineData?.data;
        if (b64) {
          if (this.phase === 'thinking') {
            this.cleanupThinkingTimer();
            this.setPhase('answering');
          }
          if (this.phase === 'answering') {
            this.enqueuePcm24k(b64);
          }
        }
      }
    }

    if (serverContent.turnComplete) {
      this.modelTurnComplete = true;
      this.maybeFinishAnswering();
    }
  }

  private maybeFinishAnswering(): void {
    if (!this.modelTurnComplete) return;
    if (this.scheduledSources.size > 0) return;

    this.cleanupThinkingTimer();
    if (this.speakerLevelTimer !== null) {
      window.clearInterval(this.speakerLevelTimer);
      this.speakerLevelTimer = null;
    }

    const question = this.inputTranscript.trim();
    const answer = this.outputTranscript.trim();
    if (this.phase === 'thinking' && !question && !answer) {
      this.setPhase('idle');
      this.callbacks.onNotice?.('no-speech', "Didn't catch that — try holding and asking again!");
      return;
    }

    if (this.phase === 'answering' || this.phase === 'thinking') {
      this.setPhase('idle');
      this.callbacks.onTurnComplete?.({ question, answer, interrupted: false });
    }
  }

  private async ensureMicStream(): Promise<void> {
    if (!this.micStream) {
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    }
    if (!this.captureCtx) {
      this.captureCtx = new AudioContext();
    }
    if (this.captureCtx.state === 'suspended') {
      await this.captureCtx.resume();
    }
    if (!this.playbackCtx) {
      this.playbackCtx = new AudioContext({ sampleRate: TARGET_OUTPUT_RATE });
    }
    if (this.playbackCtx.state === 'suspended') {
      await this.playbackCtx.resume();
    }

    if (!this.micSource || !this.processorNode) {
      this.micSource = this.captureCtx.createMediaStreamSource(this.micStream);
      this.processorNode = this.captureCtx.createScriptProcessor(2048, 1, 1);
      this.processorNode.onaudioprocess = (event) => {
        if (this.phase !== 'holding') return;
        const floatData = event.inputBuffer.getChannelData(0);
        const { pcm, rms } = downsampleTo16kPcm(floatData, this.captureCtx?.sampleRate ?? 48_000);
        if (rms > this.peakMicRms) {
          this.peakMicRms = rms;
        }
        this.callbacks.onAudioLevel?.(Math.min(1, rms * 6), 'mic');

        const b64 = bytesToBase64(new Uint8Array(pcm.buffer));
        if (this.activityActive && this.ws && this.ws.readyState === WebSocket.OPEN && this.setupComplete) {
          this.sendAudioBase64(b64);
        } else {
          if (this.pendingAudioChunks.length >= LiveVoiceClient.MAX_PENDING_AUDIO_CHUNKS) {
            this.pendingAudioChunks.shift();
          }
          this.pendingAudioChunks.push(b64);
        }
      };
      this.micSource.connect(this.processorNode);
      this.processorNode.connect(this.captureCtx.destination);
    }
  }

  private sendAudioBase64(b64: string): void {
    this.sendJson({
      realtimeInput: {
        audio: {
          data: b64,
          mimeType: 'audio/pcm;rate=16000',
        },
      },
    });
  }

  private enqueuePcm24k(base64Pcm: string): void {
    if (!this.playbackCtx) {
      this.playbackCtx = new AudioContext({ sampleRate: TARGET_OUTPUT_RATE });
    }
    if (this.playbackCtx.state === 'suspended') {
      void this.playbackCtx.resume();
    }

    const bytes = base64ToBytes(base64Pcm);
    const sampleCount = Math.floor(bytes.byteLength / 2);
    if (sampleCount <= 0) return;

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const float32 = new Float32Array(sampleCount);
    let sumSq = 0;
    for (let i = 0; i < sampleCount; i++) {
      const sample = view.getInt16(i * 2, true) / 32768;
      float32[i] = sample;
      sumSq += sample * sample;
    }
    const rms = Math.sqrt(sumSq / sampleCount);
    this.currentSpeakerLevel = Math.min(1, rms * 4.5);

    const buffer = this.playbackCtx.createBuffer(1, sampleCount, TARGET_OUTPUT_RATE);
    buffer.copyToChannel(float32, 0);

    const source = this.playbackCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.playbackCtx.destination);

    const now = this.playbackCtx.currentTime;
    const startAt = Math.max(now + 0.02, this.nextPlayTime);
    source.start(startAt);
    this.nextPlayTime = startAt + buffer.duration;
    this.scheduledSources.add(source);

    if (this.speakerLevelTimer === null) {
      this.speakerLevelTimer = window.setInterval(() => {
        if (this.phase === 'answering') {
          this.callbacks.onAudioLevel?.(this.currentSpeakerLevel, 'speaker');
          this.currentSpeakerLevel *= 0.85;
        }
      }, 60);
    }

    source.onended = () => {
      this.scheduledSources.delete(source);
      this.maybeFinishAnswering();
    };
  }

  private stopScheduledAudio(): void {
    for (const source of this.scheduledSources) {
      try {
        source.stop();
      } catch {
        // already stopped
      }
    }
    this.scheduledSources.clear();
    this.nextPlayTime = 0;
    this.currentSpeakerLevel = 0;
    if (this.speakerLevelTimer !== null) {
      window.clearInterval(this.speakerLevelTimer);
      this.speakerLevelTimer = null;
    }
  }

  private sendJson(payload: Record<string, unknown>): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }
}
