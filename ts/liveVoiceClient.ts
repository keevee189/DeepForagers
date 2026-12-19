/**
 * @fileoverview Browser client for hands-free voice Q&A over the Gemini Live API (`models/gemini-4-live`).
 * Uses short-lived `v1beta` ephemeral tokens from `POST /api/live-token` over native `WebSocket`
 * with automatic VAD, half-duplex 16 kHz PCM mic capture, and 24 kHz PCM playback.
 */

export type VoiceClientPhase =
  | 'idle'
  | 'listening'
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
  mockMode?: boolean;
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

/** Returns true when `?test=true` and `mockVoice=1|true` are both present in the URL query string. */
export function isMockVoiceTestMode(search: string | undefined): boolean {
  if (!search) return false;
  try {
    const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
    const mockVal = params.get('mockVoice');
    return params.get('test') === 'true' && (mockVal === '1' || mockVal === 'true');
  } catch {
    return false;
  }
}

export const SILENCE_EXIT_MS = 5_000;
export const END_OF_SPEECH_MS = 900;
export const THINKING_TIMEOUT_MS = 12_000;
export const MAX_TURNS_PER_CONVERSATION = 5;
export const MAX_CONVERSATION_MS = 180_000;
export const MAX_UTTERANCE_MS = 30_000;
export const LISTENING_RMS_THRESHOLD = 0.035;
const TARGET_INPUT_RATE = 16_000;
const TARGET_OUTPUT_RATE = 24_000;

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
  private connectedSystemInstruction = '';
  private connectingSystemInstruction = '';
  private connectingInputLanguageCode = '';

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
  private conversationStartedAtMs = 0;
  private turnCount = 0;
  private silenceExitTimer: ReturnType<typeof setTimeout> | null = null;
  private endOfSpeechTimer: ReturnType<typeof setTimeout> | null = null;
  private thinkingTimeoutTimer: ReturnType<typeof setTimeout> | null = null;
  private utteranceCapTimer: ReturnType<typeof setTimeout> | null = null;
  private conversationCapTimer: ReturnType<typeof setTimeout> | null = null;
  private heardSpeech = false;
  private peakMicRms = 0;
  private inputTranscript = '';
  private outputTranscript = '';
  private modelTurnComplete = false;
  private sessionStarting = false;
  private cancelledBeforeReady = false;
  private audioStreamingActive = false;
  private pendingAudioChunks: string[] = [];
  private static readonly MAX_PENDING_AUDIO_CHUNKS = 60;
  private endedWhileConnecting = false;
  private mockTimers: Array<ReturnType<typeof globalThis.setTimeout>> = [];
  private connectedInputLanguageCode = 'en-US';
  private messageQueue: Promise<void> = Promise.resolve();

  constructor(callbacks: LiveVoiceCallbacks = {}) {
    this.callbacks = callbacks;
  }

  /** Returns the current voice interaction phase. */
  getPhase(): VoiceClientPhase {
    return this.phase;
  }

  /** Pre-warms or ensures an active WebSocket session with the given system instruction and input language. */
  async ensureConnected(systemInstruction: string, inputLanguageCode = 'en-US'): Promise<void> {
    const normalizedLang = inputLanguageCode.trim() || 'en-US';
    if (
      this.ws &&
      this.ws.readyState === WebSocket.OPEN &&
      this.setupComplete &&
      this.connectedInputLanguageCode === normalizedLang &&
      this.connectedSystemInstruction === systemInstruction
    ) {
      return;
    }

    if (
      this.connectPromise &&
      this.connectingInputLanguageCode === normalizedLang &&
      this.connectingSystemInstruction === systemInstruction
    ) {
      return this.connectPromise;
    }

    this.connectingInputLanguageCode = normalizedLang;
    this.connectingSystemInstruction = systemInstruction;
    const promise = this.connectFresh(systemInstruction, normalizedLang).finally(() => {
      if (this.connectPromise === promise) {
        this.connectPromise = null;
      }
    });
    this.connectPromise = promise;
    return promise;
  }

  /** Returns the number of completed turns in the current hands-free conversation. */
  getTurnCount(): number {
    return this.turnCount;
  }

  /** Cancels a session start if stopped while mic permission is still resolving. */
  cancelPendingStart(): boolean {
    if (!this.sessionStarting) return false;
    this.cancelledBeforeReady = true;
    return true;
  }

  /** Begins a hands-free multi-turn voice conversation: requests mic access, connects Live WS, and streams 16 kHz PCM. */
  async startHandsFree(systemInstruction: string, inputLanguageCode = 'en-US'): Promise<boolean> {
    if (this.phase === 'listening') return true;
    if (this.sessionStarting) {
      this.cancelledBeforeReady = false;
      return true;
    }
    if (this.phase === 'answering' || this.phase === 'thinking') {
      this.stopEarly();
    }

    if (this.callbacks.mockMode) {
      return this.startMockHandsFree();
    }

    this.sessionStarting = true;
    this.cancelledBeforeReady = false;
    try {
      await this.ensureMicStream();
    } catch {
      this.sessionStarting = false;
      this.cancelledBeforeReady = false;
      this.callbacks.onNotice?.(
        'mic-denied',
        'Microphone permission is off — allow mic access or tap "Type instead".'
      );
      return false;
    }

    const cancelled = this.cancelledBeforeReady;
    this.sessionStarting = false;
    this.cancelledBeforeReady = false;
    if (cancelled) {
      this.releaseCapture();
      this.closeSocket();
      this.closePlaybackCtxIfIdle();
      this.callbacks.onNotice?.('mic-ready', 'Mic ready — hold Kame again');
      return false;
    }

    this.turnCount = 0;
    this.conversationStartedAtMs = performance.now();
    this.inputTranscript = '';
    this.outputTranscript = '';
    this.heardSpeech = false;
    this.peakMicRms = 0;
    this.modelTurnComplete = false;
    this.endedWhileConnecting = false;
    this.audioStreamingActive = false;
    this.pendingAudioChunks = [];
    this.setPhase('listening');

    if (this.conversationCapTimer !== null) {
      globalThis.clearTimeout(this.conversationCapTimer);
    }
    this.conversationCapTimer = globalThis.setTimeout(() => {
      if (this.phase === 'listening' || this.phase === 'thinking') {
        this.exitToIdle();
      }
    }, MAX_CONVERSATION_MS);

    try {
      await this.ensureConnected(systemInstruction, inputLanguageCode);
      if (this.endedWhileConnecting || (this.phase as VoiceClientPhase) !== 'listening') {
        this.pendingAudioChunks = [];
        this.releaseCapture();
        this.closeSocket();
        this.closePlaybackCtxIfIdle();
        return false;
      }
      this.audioStreamingActive = true;
      for (const b64 of this.pendingAudioChunks) {
        this.sendAudioBase64(b64);
      }
      this.pendingAudioChunks = [];
      this.resetSilenceExitTimer();
      this.startUtteranceCapTimer();
      return true;
    } catch {
      this.audioStreamingActive = false;
      this.pendingAudioChunks = [];
      this.cleanupListeningTimers();
      this.cleanupConversationTimer();
      this.releaseCapture();
      this.closeSocket();
      this.closePlaybackCtxIfIdle();
      this.setPhase('idle');
      this.callbacks.onNotice?.('network-error', 'Lost connection — check Wi-Fi');
      return false;
    }
  }

  /** Stops the hands-free voice session (tap Kame, mic, `K`, or `Esc`) and returns to `idle`. */
  stopEarly(): void {
    this.clearMockTimers();
    if (this.phase === 'listening' && !this.setupComplete) {
      this.endedWhileConnecting = true;
    }
    this.audioStreamingActive = false;
    this.pendingAudioChunks = [];
    this.cleanupListeningTimers();
    this.cleanupConversationTimer();
    this.stopScheduledAudio();

    const hadContent = this.inputTranscript.trim().length > 0 || this.outputTranscript.trim().length > 0;
    const question = this.inputTranscript.trim();
    const answer = this.outputTranscript.trim();
    this.inputTranscript = '';
    this.outputTranscript = '';
    this.heardSpeech = false;

    this.releaseCapture();
    this.closeSocket();
    this.setPhase('idle');
    this.closePlaybackCtxIfIdle();
    if (hadContent) {
      this.callbacks.onTurnComplete?.({ question, answer, interrupted: true });
    }
  }

  /** Stops microphone capture tracks and closes the capture AudioContext. */
  private releaseCapture(): void {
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
  }

  /** Closes the active Gemini Live WebSocket session if open. */
  private closeSocket(): void {
    if (this.ws) {
      try {
        this.ws.close(1000, 'idle');
      } catch {
        // ignore close errors
      }
      this.ws = null;
    }
    this.setupComplete = false;
    this.connectedSystemInstruction = '';
  }

  /** Closes the playback AudioContext once no scheduled audio sources remain. */
  private closePlaybackCtxIfIdle(): void {
    if (this.phase === 'idle' && this.scheduledSources.size === 0 && this.playbackCtx) {
      void this.playbackCtx.close();
      this.playbackCtx = null;
    }
  }

  /** Releases microphone, audio contexts, and WebSocket resources. */
  dispose(): void {
    this.clearMockTimers();
    this.audioStreamingActive = false;
    this.pendingAudioChunks = [];
    this.cleanupListeningTimers();
    this.cleanupConversationTimer();
    this.stopScheduledAudio();

    this.releaseCapture();
    if (this.playbackCtx) {
      void this.playbackCtx.close();
      this.playbackCtx = null;
    }
    this.closeSocket();
    this.heardSpeech = false;
    this.setPhase('idle');
  }

  private startMockHandsFree(): boolean {
    this.clearMockTimers();
    const q1 = 'Why do penguins dive deep?';
    const a1 = 'Emperor penguins dive deep to hunt fish and squid!';
    const q2 = 'How do they stay warm?';
    const a2 = 'Dense waterproof feathers and thick fat trap body heat!';
    this.turnCount = 0;
    this.inputTranscript = q1;
    this.outputTranscript = '';
    this.setPhase('listening');
    this.callbacks.onInputTranscript?.(q1);
    this.callbacks.onAudioLevel?.(0.45, 'mic');

    this.mockTimers.push(
      globalThis.setTimeout(() => {
        if (this.phase !== 'listening') return;
        this.setPhase('thinking');
      }, 450),
      globalThis.setTimeout(() => {
        if (this.phase !== 'thinking') return;
        this.outputTranscript = a1;
        this.setPhase('answering');
        this.callbacks.onOutputTranscript?.(a1);
      }, 750),
      globalThis.setTimeout(() => {
        if (this.phase !== 'answering') return;
        this.turnCount += 1;
        this.inputTranscript = '';
        this.outputTranscript = '';
        this.setPhase('listening');
        this.callbacks.onTurnComplete?.({ question: q1, answer: a1, interrupted: false });
      }, 1250),
      // Second scripted follow-up turn (+1.5 s after turn 1)
      globalThis.setTimeout(() => {
        if (this.phase !== 'listening') return;
        this.inputTranscript = q2;
        this.outputTranscript = '';
        this.callbacks.onInputTranscript?.(q2);
        this.callbacks.onAudioLevel?.(0.45, 'mic');
      }, 2750),
      globalThis.setTimeout(() => {
        if (this.phase !== 'listening') return;
        this.setPhase('thinking');
      }, 3200),
      globalThis.setTimeout(() => {
        if (this.phase !== 'thinking') return;
        this.outputTranscript = a2;
        this.setPhase('answering');
        this.callbacks.onOutputTranscript?.(a2);
      }, 3500),
      globalThis.setTimeout(() => {
        if (this.phase !== 'answering') return;
        this.turnCount += 1;
        this.inputTranscript = '';
        this.outputTranscript = '';
        this.setPhase('listening');
        this.callbacks.onTurnComplete?.({ question: q2, answer: a2, interrupted: false });
        // After the follow-up turn, normal silence exit ends at idle.
        this.resetSilenceExitTimer();
      }, 4000)
    );
    return true;
  }

  private clearMockTimers(): void {
    for (const id of this.mockTimers) {
      globalThis.clearTimeout(id);
    }
    this.mockTimers = [];
  }

  private setPhase(next: VoiceClientPhase): void {
    if (this.phase === next) return;
    this.phase = next;
    this.callbacks.onPhaseChange?.(next);
  }

  private exitToIdle(): void {
    this.audioStreamingActive = false;
    this.pendingAudioChunks = [];
    this.cleanupListeningTimers();
    this.cleanupConversationTimer();
    this.inputTranscript = '';
    this.outputTranscript = '';
    this.heardSpeech = false;
    this.releaseCapture();
    this.closeSocket();
    this.setPhase('idle');
    this.closePlaybackCtxIfIdle();
  }

  private enterThinkingPhase(): void {
    if (this.phase !== 'listening') return;
    this.cleanupListeningTimers();
    this.setPhase('thinking');
    this.thinkingTimeoutTimer = globalThis.setTimeout(() => {
      this.thinkingTimeoutTimer = null;
      if (this.phase !== 'thinking') return;
      this.heardSpeech = false;
      this.setPhase('listening');
      this.resetSilenceExitTimer();
      this.startUtteranceCapTimer();
      this.callbacks.onNotice?.('no-speech', "Kame didn't catch that — ask again?");
    }, THINKING_TIMEOUT_MS);
  }

  private returnToListeningFromThinking(): void {
    if (this.phase !== 'thinking') return;
    this.clearThinkingTimer();
    this.setPhase('listening');
    this.resetSilenceExitTimer();
    this.startUtteranceCapTimer();
  }

  private clearEndOfSpeechTimer(): void {
    if (this.endOfSpeechTimer !== null) {
      globalThis.clearTimeout(this.endOfSpeechTimer);
      this.endOfSpeechTimer = null;
    }
  }

  private clearThinkingTimer(): void {
    if (this.thinkingTimeoutTimer !== null) {
      globalThis.clearTimeout(this.thinkingTimeoutTimer);
      this.thinkingTimeoutTimer = null;
    }
  }

  private scheduleEndOfSpeechTimer(): void {
    if (this.endOfSpeechTimer !== null) return;
    this.endOfSpeechTimer = globalThis.setTimeout(() => {
      this.endOfSpeechTimer = null;
      if (this.phase === 'listening' && this.heardSpeech) {
        this.enterThinkingPhase();
      }
    }, END_OF_SPEECH_MS);
  }

  private resetSilenceExitTimer(): void {
    if (this.silenceExitTimer !== null) {
      globalThis.clearTimeout(this.silenceExitTimer);
    }
    this.silenceExitTimer = globalThis.setTimeout(() => {
      this.silenceExitTimer = null;
      if (this.phase === 'listening') {
        this.exitToIdle();
      }
    }, SILENCE_EXIT_MS);
  }

  private startUtteranceCapTimer(): void {
    if (this.utteranceCapTimer !== null) {
      globalThis.clearTimeout(this.utteranceCapTimer);
    }
    this.utteranceCapTimer = globalThis.setTimeout(() => {
      this.utteranceCapTimer = null;
      if (this.phase === 'listening') {
        this.exitToIdle();
      }
    }, MAX_UTTERANCE_MS);
  }

  private cleanupListeningTimers(): void {
    if (this.silenceExitTimer !== null) {
      globalThis.clearTimeout(this.silenceExitTimer);
      this.silenceExitTimer = null;
    }
    this.clearEndOfSpeechTimer();
    this.clearThinkingTimer();
    if (this.utteranceCapTimer !== null) {
      globalThis.clearTimeout(this.utteranceCapTimer);
      this.utteranceCapTimer = null;
    }
  }

  private cleanupConversationTimer(): void {
    if (this.conversationCapTimer !== null) {
      globalThis.clearTimeout(this.conversationCapTimer);
      this.conversationCapTimer = null;
    }
  }

  private async connectFresh(systemInstruction: string, inputLanguageCode: string): Promise<void> {
    this.connectedInputLanguageCode = inputLanguageCode;
    if (this.ws) {
      try {
        this.ws.close(1000, 'reconnect');
      } catch {
        // ignore close errors
      }
      this.ws = null;
      this.setupComplete = false;
      this.connectedSystemInstruction = '';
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
        this.connectedSystemInstruction = systemInstruction;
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
                automaticActivityDetection: { disabled: false },
              },
              inputAudioTranscription:
                inputLanguageCode && inputLanguageCode !== 'auto'
                  ? { languageCodes: [inputLanguageCode] }
                  : {},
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
        this.connectedSystemInstruction = '';
        if (!settled) {
          settled = true;
          window.clearTimeout(timeoutId);
          reject(new Error('WebSocket closed before setup completed.'));
          return;
        }
        if (this.phase === 'thinking' || this.phase === 'listening') {
          this.audioStreamingActive = false;
          this.cleanupListeningTimers();
          this.cleanupConversationTimer();
          this.releaseCapture();
          this.closeSocket();
          this.heardSpeech = false;
          this.setPhase('idle');
          this.closePlaybackCtxIfIdle();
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
      this.heardSpeech = true;
      this.clearEndOfSpeechTimer();
      if (this.phase === 'thinking' && this.audioStreamingActive) {
        this.returnToListeningFromThinking();
      } else if (this.phase === 'listening' && this.audioStreamingActive) {
        this.resetSilenceExitTimer();
      }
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
          if (this.phase === 'listening' || this.phase === 'thinking') {
            this.audioStreamingActive = false;
            this.cleanupListeningTimers();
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

    if (this.speakerLevelTimer !== null) {
      globalThis.clearInterval(this.speakerLevelTimer);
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
      this.turnCount += 1;
      this.callbacks.onTurnComplete?.({ question, answer, interrupted: false });

      const capReached =
        this.turnCount >= MAX_TURNS_PER_CONVERSATION ||
        performance.now() - this.conversationStartedAtMs >= MAX_CONVERSATION_MS;
      const socketOpen = Boolean(this.ws && this.ws.readyState === WebSocket.OPEN && this.setupComplete);
      if (capReached || !socketOpen) {
        this.exitToIdle();
        return;
      }

      // Return to listening for follow-up questions in the same hands-free conversation.
      this.inputTranscript = '';
      this.outputTranscript = '';
      this.heardSpeech = false;
      this.peakMicRms = 0;
      this.modelTurnComplete = false;
      this.pendingAudioChunks = [];
      this.audioStreamingActive = true;
      this.setPhase('listening');
      this.resetSilenceExitTimer();
      this.startUtteranceCapTimer();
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
        if (this.phase !== 'listening' && this.phase !== 'thinking') return;
        const floatData = event.inputBuffer.getChannelData(0);
        const { pcm, rms } = downsampleTo16kPcm(floatData, this.captureCtx?.sampleRate ?? 48_000);
        if (rms > this.peakMicRms) {
          this.peakMicRms = rms;
        }
        if (rms >= LISTENING_RMS_THRESHOLD) {
          this.heardSpeech = true;
          this.clearEndOfSpeechTimer();
          if (this.phase === 'thinking' && this.audioStreamingActive) {
            this.returnToListeningFromThinking();
          } else if (this.phase === 'listening' && this.audioStreamingActive) {
            this.resetSilenceExitTimer();
          }
        } else if (this.phase === 'listening' && this.heardSpeech && this.audioStreamingActive) {
          this.scheduleEndOfSpeechTimer();
        }
        this.callbacks.onAudioLevel?.(Math.min(1, rms * 6), 'mic');

        const b64 = bytesToBase64(new Uint8Array(pcm.buffer));
        if (this.audioStreamingActive && this.ws && this.ws.readyState === WebSocket.OPEN && this.setupComplete) {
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
      this.closePlaybackCtxIfIdle();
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
      globalThis.clearInterval(this.speakerLevelTimer);
      this.speakerLevelTimer = null;
    }
  }

  private sendJson(payload: Record<string, unknown>): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }
}
