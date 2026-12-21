import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  END_OF_SPEECH_MS,
  LISTENING_RMS_THRESHOLD,
  LiveVoiceClient,
  MAX_CONVERSATION_MS,
  SILENCE_EXIT_MS,
  THINKING_TIMEOUT_MS,
} from '../ts/liveVoiceClient.js';

describe('quiz-shuffle-voice-hygiene: F2 mic release & F3 thinking phase', () => {
  function installFakeMediaEnv() {
    const prevWindow = (globalThis as Record<string, unknown>).window;
    const prevNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    const prevAudioContext = (globalThis as Record<string, unknown>).AudioContext;
    const prevWebSocket = (globalThis as Record<string, unknown>).WebSocket;
    const prevFetch = (globalThis as Record<string, unknown>).fetch;

    let getUserMediaCalls = 0;
    let trackStops = 0;
    let wsCloses = 0;
    const sentMessages: Array<Record<string, unknown>> = [];
    let lastAudioProcessor: ((ev: { inputBuffer: { getChannelData: () => Float32Array } }) => void) | null = null;

    class FakeAudioContext {
      state = 'running';
      sampleRate = 48_000;
      currentTime = 0;
      destination = {};
      async resume() {}
      async close() {
        this.state = 'closed';
      }
      createMediaStreamSource() {
        return { connect() {}, disconnect() {} };
      }
      createScriptProcessor() {
        const node = {
          onaudioprocess: null as typeof lastAudioProcessor,
          connect() {},
          disconnect() {},
        };
        Object.defineProperty(node, 'onaudioprocess', {
          get: () => lastAudioProcessor,
          set: (fn) => {
            lastAudioProcessor = fn;
          },
        });
        return node;
      }
    }

    class FakeWebSocket {
      static OPEN = 1;
      readyState = 1;
      onopen: (() => void) | null = null;
      onmessage: ((e: { data: string }) => void) | null = null;
      onerror: (() => void) | null = null;
      onclose: (() => void) | null = null;
      constructor() {
        queueMicrotask(() => {
          this.onopen?.();
          this.onmessage?.({ data: JSON.stringify({ setupComplete: {} }) });
        });
      }
      send(raw: string) {
        sentMessages.push(JSON.parse(raw) as Record<string, unknown>);
      }
      close() {
        wsCloses += 1;
        this.readyState = 3;
      }
    }

    (globalThis as Record<string, unknown>).window = {
      setTimeout: globalThis.setTimeout.bind(globalThis),
      clearTimeout: globalThis.clearTimeout.bind(globalThis),
      setInterval: globalThis.setInterval.bind(globalThis),
      clearInterval: globalThis.clearInterval.bind(globalThis),
    };
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        mediaDevices: {
          getUserMedia: async () => {
            getUserMediaCalls += 1;
            return {
              getTracks: () => [
                {
                  stop: () => {
                    trackStops += 1;
                  },
                },
              ],
            };
          },
        },
      },
      configurable: true,
    });
    (globalThis as Record<string, unknown>).AudioContext = FakeAudioContext;
    (globalThis as Record<string, unknown>).WebSocket = FakeWebSocket;
    (globalThis as Record<string, unknown>).fetch = async () => ({
      ok: true,
      json: async () => ({
        token: 'tok-123',
        model: 'models/gemini-4-live',
        voiceName: 'Kore',
        languageCode: 'en-AU',
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
      }),
    });

    const emitPcm = (amplitude: number) => {
      const buf = new Float32Array(2048);
      buf.fill(amplitude);
      lastAudioProcessor?.({ inputBuffer: { getChannelData: () => buf } });
    };

    const restore = () => {
      (globalThis as Record<string, unknown>).window = prevWindow;
      if (prevNavigatorDesc) Object.defineProperty(globalThis, 'navigator', prevNavigatorDesc);
      (globalThis as Record<string, unknown>).AudioContext = prevAudioContext;
      (globalThis as Record<string, unknown>).WebSocket = prevWebSocket;
      (globalThis as Record<string, unknown>).fetch = prevFetch;
    };

    return {
      getStats: () => ({ getUserMediaCalls, trackStops, wsCloses, sentCount: sentMessages.length }),
      emitPcm,
      restore,
    };
  }

  it('F2: stops mic tracks & closes socket on silence exit, tap-off during listening/answering, cap exit, and re-acquires on second latch', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const env = installFakeMediaEnv();
    const client = new LiveVoiceClient();
    try {
      // (a) 5 s silence exit
      assert.equal(await client.startHandsFree('SYS'), true);
      t.mock.timers.tick(SILENCE_EXIT_MS);
      assert.equal(client.getPhase(), 'idle');
      assert.equal(env.getStats().trackStops, 1);
      assert.equal(env.getStats().wsCloses, 1);

      // (b) second latch calls getUserMedia again; tap-off during listening
      assert.equal(await client.startHandsFree('SYS'), true);
      assert.equal(env.getStats().getUserMediaCalls, 2);
      client.stopEarly();
      assert.equal(client.getPhase(), 'idle');
      assert.equal(env.getStats().trackStops, 2);
      assert.equal(env.getStats().wsCloses, 2);

      // (c) tap-off during answering
      assert.equal(await client.startHandsFree('SYS'), true);
      (client as unknown as { phase: string }).phase = 'answering';
      client.stopEarly();
      assert.equal(client.getPhase(), 'idle');
      assert.equal(env.getStats().trackStops, 3);
      assert.equal(env.getStats().wsCloses, 3);

      // (d) conversation cap exit
      assert.equal(await client.startHandsFree('SYS'), true);
      t.mock.timers.tick(MAX_CONVERSATION_MS);
      assert.equal(client.getPhase(), 'idle');
      assert.equal(env.getStats().trackStops, 4);
      assert.equal(env.getStats().wsCloses, 4);
    } finally {
      client.dispose();
      env.restore();
    }
  });

  it('F3: enters thinking after 900 ms quiet, keeps streaming audio, reverts on renewed speech, blocks silence exit in thinking, and times out after 12 s back to listening', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const env = installFakeMediaEnv();
    const notices: string[] = [];
    const client = new LiveVoiceClient({
      onNotice: (_kind, msg) => notices.push(msg),
    });
    try {
      assert.equal(await client.startHandsFree('SYS'), true);

      // Speech followed by 900 ms quiet -> thinking
      env.emitPcm(LISTENING_RMS_THRESHOLD + 0.05);
      env.emitPcm(0.0);
      t.mock.timers.tick(END_OF_SPEECH_MS);
      assert.equal(client.getPhase(), 'thinking');

      // Audio continues streaming during thinking
      const before = env.getStats().sentCount;
      env.emitPcm(0.0);
      assert.ok(env.getStats().sentCount > before, 'mic audio must continue streaming during thinking');

      // Silence exit does NOT fire during thinking
      t.mock.timers.tick(SILENCE_EXIT_MS + 1000);
      assert.equal(client.getPhase(), 'thinking');

      // Renewed speech reverts thinking -> listening
      env.emitPcm(LISTENING_RMS_THRESHOLD + 0.05);
      assert.equal(client.getPhase(), 'listening');

      // Quiet again -> thinking -> 12 s timeout returns to listening with notice (not idle)
      env.emitPcm(0.0);
      t.mock.timers.tick(END_OF_SPEECH_MS);
      assert.equal(client.getPhase(), 'thinking');
      t.mock.timers.tick(THINKING_TIMEOUT_MS);
      assert.equal(client.getPhase(), 'listening');
      assert.ok(notices.some((m) => m.includes("didn't catch that")));
    } finally {
      client.dispose();
      env.restore();
    }
  });
});
