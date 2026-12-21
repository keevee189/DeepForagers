import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  LISTENING_RMS_THRESHOLD,
  LiveVoiceClient,
  MAX_TURNS_PER_CONVERSATION,
  SILENCE_EXIT_MS,
} from '../ts/liveVoiceClient.js';
import {
  type ChapterQuestionBudget,
  KAME_EXHAUSTED_HOLD_THRESHOLD_MS,
  KAME_LATCH_THRESHOLD_MS,
  VOICE_QA_STORAGE_KEYS,
  VoiceDockController,
  type VoiceTriggerMode,
} from '../ts/voiceDock.js';
import { makeClassList, makeDom, makeEl } from './helpers/voiceDockHarness.js';

describe('kame-hold-to-talk: controller, mic, VAD and silence exit', () => {
  it('drives VoiceDockController K tap/hold, shared mic/send buttons, and 0/4..4/4 badge state', async () => {
    const store = new Map<string, string>([[VOICE_QA_STORAGE_KEYS.enabled, 'true']]);
    const prevWindow = (globalThis as Record<string, unknown>).window;
    const prevNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    try {
      (globalThis as Record<string, unknown>).window = {
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => store.set(k, v),
        },
        setTimeout: globalThis.setTimeout.bind(globalThis),
        clearTimeout: globalThis.clearTimeout.bind(globalThis),
        addEventListener: () => {},
      };
      Object.defineProperty(globalThis, 'navigator', {
        value: { onLine: true },
        configurable: true,
      });

      const geminiBadge = makeEl({ classList: makeClassList(['hidden']) });
      const factBadge = makeEl({ classList: makeClassList(['hidden']) });
      const btnGeminiSend = makeEl({
        querySelector: (sel: string) => (sel === '.kame-action-voice-count' ? geminiBadge : null),
      });
      const btnFactAskSend = makeEl({
        querySelector: (sel: string) => (sel === '.kame-action-voice-count' ? factBadge : null),
      });
      const geminiChatInput = makeEl();
      const factAskInput = makeEl();
      const kameBtn = makeEl();
      const kameMicBadge = makeEl({ classList: makeClassList(['hidden']) });
      const kameVoiceCount = makeEl({ classList: makeClassList(['hidden']) });

      const dom = makeDom({
        kameBtn,
        kameMicBadge,
        kameVoiceCount,
        geminiChatInput,
        btnGeminiSend,
        factAskInput,
        btnFactAskSend,
      });

      let geminiOnline = true;
      let drawerOpen = false;
      let streaming = false;
      let tapCount = 0;
      const holdModes: VoiceTriggerMode[] = [];

      const ctrl = new VoiceDockController(dom, {
        getSystemInstruction: (m) => {
          holdModes.push(m);
          return 'BASE';
        },
        getChapterKey: () => 'episode:sailfish_invisible_sword',
        isDiveStarted: () => true,
        isScreensaverActive: () => false,
        isGeminiEnabled: () => geminiOnline,
        isGeminiDrawerOpen: () => drawerOpen,
        isChatStreaming: () => streaming,
        onSuspendStory: () => {},
        onResumeStory: () => {},
        onRecordQa: () => {},
        onRecordChatQa: () => {},
        onTapKame: () => {
          tapCount++;
        },
        onOpenTypeInstead: () => {},
        onOpenFactDrawerForVoice: () => {},
      });

      // 0/4: mic badge visible, voice count hidden, aria-label includes Hold to start talking
      assert.equal(kameMicBadge.classList.contains('hidden'), false);
      assert.equal(kameVoiceCount.classList.contains('hidden'), true);
      assert.equal(kameBtn.dataset.voiceReady, 'true');
      assert.ok((kameBtn.getAttribute('aria-label') ?? '').includes('Hold to start talking.'));

      // Shared action button: mic mode when empty & voice ready, send when text entered
      assert.equal(btnGeminiSend.classList.contains('is-mic-mode'), true);
      assert.equal(btnGeminiSend.type, 'button');
      assert.equal(btnGeminiSend.disabled, false);

      geminiChatInput.value = 'Why speed?';
      ctrl.syncActionButtons();
      assert.equal(btnGeminiSend.classList.contains('is-mic-mode'), false);
      assert.equal(btnGeminiSend.type, 'submit');
      assert.equal(btnGeminiSend.disabled, false);

      streaming = true;
      ctrl.syncActionButtons();
      assert.equal(btnGeminiSend.disabled, true);
      streaming = false;
      geminiChatInput.value = '';
      ctrl.syncActionButtons();

      // Quick tap K (< 300ms) -> onTapKame
      const makeKeyEv = (key: string) => ({
        key,
        ctrlKey: false,
        metaKey: false,
        altKey: false,
        repeat: false,
        preventDefault: () => {},
      } as unknown as KeyboardEvent);

      assert.equal(ctrl.handleKeyDown(makeKeyEv('k')), true);
      assert.equal(ctrl.handleKeyUp(makeKeyEv('k')), true);
      assert.equal(tapCount, 1);

      // Budget 1/4..4/4: mic badge replaced by bottom-left counter; exhausted at 4/4
      const budget = (ctrl as unknown as { budget: ChapterQuestionBudget }).budget;
      budget.recordQuestion('episode:sailfish_invisible_sword');
      ctrl.syncVisibility();
      assert.equal(kameMicBadge.classList.contains('hidden'), true);
      assert.equal(kameVoiceCount.classList.contains('hidden'), false);
      assert.equal(kameVoiceCount.textContent, '1/4');
      assert.equal(geminiBadge.textContent, '1/4');
      assert.equal(geminiBadge.classList.contains('hidden'), false);

      // Hold K (>= 600ms) while drawer open -> beginHandsFree('chat')
      drawerOpen = true;
      assert.equal(ctrl.handleKeyDown(makeKeyEv('k')), true);
      await new Promise((r) => setTimeout(r, KAME_LATCH_THRESHOLD_MS + 40));
      assert.equal(holdModes[0], 'chat');
      assert.equal(ctrl.handleKeyUp(makeKeyEv('k')), true);
      ctrl.cancelActiveTurn();
      assert.equal(ctrl.isActive(), false);

      // Reset micDenied after headless Node getUserMedia absence, then hit 4/4
      (ctrl as unknown as { micDenied: boolean }).micDenied = false;
      budget.recordQuestion('episode:sailfish_invisible_sword');
      budget.recordQuestion('episode:sailfish_invisible_sword');
      budget.recordQuestion('episode:sailfish_invisible_sword');
      ctrl.syncVisibility();
      assert.equal(kameVoiceCount.textContent, '4/4');
      assert.equal(kameVoiceCount.classList.contains('is-exhausted'), true);
      assert.equal(kameBtn.classList.contains('is-voice-exhausted'), true);
      assert.equal(btnGeminiSend.classList.contains('is-mic-mode'), false);
      assert.equal(btnGeminiSend.type, 'submit');
      assert.equal(btnGeminiSend.disabled, true);

      // Offline: syncVisibility must NOT overwrite offline Story Log tooltip
      geminiOnline = false;
      kameBtn.title = 'Open Dive Story Log (K)';
      ctrl.syncVisibility();
      assert.equal(kameBtn.title, 'Open Dive Story Log (K)');
    } finally {
      (globalThis as Record<string, unknown>).window = prevWindow;
      if (prevNavigatorDesc) {
        Object.defineProperty(globalThis, 'navigator', prevNavigatorDesc);
      }
    }
  });

  it('cancels a pending hold released during getUserMedia without connecting (M1)', async () => {
    const prevNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    const prevAudioContext = (globalThis as Record<string, unknown>).AudioContext;
    const prevFetch = globalThis.fetch;
    let fetchCalls = 0;
    const notices: Array<{ kind: string; message: string }> = [];

    try {
      (globalThis as Record<string, unknown>).AudioContext = class FakeAudioContext {
        state = 'running';
        sampleRate = 48_000;
        destination = {};
        resume = async () => {};
        close = async () => {};
        createMediaStreamSource = () => ({ connect: () => {}, disconnect: () => {} });
        createScriptProcessor = () => ({ connect: () => {}, disconnect: () => {}, onaudioprocess: null });
      };
      Object.defineProperty(globalThis, 'navigator', {
        value: {
          mediaDevices: {
            getUserMedia: () =>
              new Promise((resolve) => {
                setTimeout(() => {
                  resolve({
                    getTracks: () => [{ stop: () => {} }],
                  });
                }, 50);
              }),
          },
        },
        configurable: true,
      });
      globalThis.fetch = (async () => {
        fetchCalls += 1;
        throw new Error('fetch should not be called');
      }) as typeof fetch;

      const client = new LiveVoiceClient({
        onNotice: (kind, message) => notices.push({ kind, message }),
      });

      const startPromise = client.startHandsFree('test instruction');
      await new Promise((r) => setTimeout(r, 20));
      assert.equal(client.cancelPendingStart(), true);
      const started = await startPromise;

      assert.equal(started, false);
      assert.equal(client.getPhase(), 'idle');
      assert.equal(fetchCalls, 0);
      assert.deepEqual(notices, [{ kind: 'mic-ready', message: 'Mic ready — hold Kame again' }]);
    } finally {
      globalThis.fetch = prevFetch;
      (globalThis as Record<string, unknown>).AudioContext = prevAudioContext;
      if (prevNavigatorDesc) {
        Object.defineProperty(globalThis, 'navigator', prevNavigatorDesc);
      }
    }
  });

  it('buffers pre-roll PCM while WS connects, uses automatic VAD, pauses mic during answering, and loops multi-turn until cap', async () => {
    const prevFetch = globalThis.fetch;
    const prevAudioContext = (globalThis as Record<string, unknown>).AudioContext;
    const prevWebSocket = (globalThis as Record<string, unknown>).WebSocket;
    const prevNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    const prevWindowDesc = Object.getOwnPropertyDescriptor(globalThis, 'window');

    const sentPayloads: Array<Record<string, unknown>> = [];
    let audioHandler: ((ev: { inputBuffer: { getChannelData: () => Float32Array } }) => void) | null = null;
    let resolveTokenFetch!: (value: Response) => void;

    class MockWebSocket {
      static readonly OPEN = 1;
      readyState = 1;
      onopen: (() => void) | null = null;
      onmessage: ((ev: { data: string }) => void) | null = null;
      onerror: (() => void) | null = null;
      onclose: (() => void) | null = null;
      constructor(_url: string) {
        queueMicrotask(() => {
          this.onopen?.();
          this.onmessage?.({ data: JSON.stringify({ setupComplete: {} }) });
        });
      }
      send(raw: string) {
        sentPayloads.push(JSON.parse(raw) as Record<string, unknown>);
      }
      close() {}
    }

    try {
      Object.defineProperty(globalThis, 'window', {
        value: globalThis,
        configurable: true,
      });
      (globalThis as Record<string, unknown>).WebSocket = MockWebSocket;
      Object.defineProperty(globalThis, 'navigator', {
        value: {
          mediaDevices: {
            getUserMedia: async () => ({
              getTracks: () => [{ stop: () => {} }],
            }),
          },
        },
        configurable: true,
      });
      (globalThis as Record<string, unknown>).AudioContext = class {
        state = 'running';
        sampleRate = 16000;
        destination = {};
        resume = async () => {};
        close = async () => {};
        createMediaStreamSource() {
          return { connect: () => {}, disconnect: () => {} };
        }
        createScriptProcessor() {
          return {
            connect: () => {},
            disconnect: () => {},
            set onaudioprocess(fn: typeof audioHandler) {
              audioHandler = fn;
            },
            get onaudioprocess() {
              return audioHandler;
            },
          };
        }
      };
      globalThis.fetch = (() =>
        new Promise<Response>((resolve) => {
          resolveTokenFetch = resolve;
        })) as typeof fetch;

      const turns: Array<{ question: string; answer: string; interrupted: boolean }> = [];
      let activeWs: MockWebSocket | null = null;
      const client = new LiveVoiceClient({
        onTurnComplete: (t) => turns.push(t),
      });
      try {
        const startPromise = client.startHandsFree('test instruction');
        await new Promise((r) => setTimeout(r, 10));
        assert.equal(client.getPhase(), 'listening');
        const emitAudio = audioHandler as ((ev: { inputBuffer: { getChannelData: () => Float32Array } }) => void) | null;
        assert.ok(emitAudio, 'onaudioprocess should be wired');

        // Emit 65 chunks while ensureConnected is still pending -> capped at 60, oldest dropped
        for (let i = 0; i < 65; i++) {
          const samples = new Float32Array(256).fill((i + 1) / 1000);
          emitAudio({ inputBuffer: { getChannelData: () => samples } });
        }
        assert.equal(sentPayloads.length, 0, 'no audio sent before setupComplete');

        // Complete /api/live-token -> WS opens & setupComplete fires
        resolveTokenFetch(
          new Response(JSON.stringify({ token: 'tok', model: 'm' }), { status: 200 })
        );
        const started = await startPromise;
        assert.equal(started, true);

        // setup uses automatic VAD (disabled: false) and inputAudioTranscription.languageCodes, followed by 60 buffered PCM chunks
        const setupMsg = sentPayloads[0] as {
          setup: {
            realtimeInputConfig: { automaticActivityDetection: { disabled: boolean } };
            inputAudioTranscription?: { languageCodes?: string[] };
          };
        };
        assert.equal(setupMsg.setup.realtimeInputConfig.automaticActivityDetection.disabled, false);
        assert.deepEqual(setupMsg.setup.inputAudioTranscription, { languageCodes: ['en-US'] });
        assert.equal(sentPayloads.length, 61);

        // Half-duplex: while in 'answering', mic frames must NOT be uploaded
        (client as unknown as { setPhase: (p: 'answering') => void }).setPhase('answering');
        const sentBeforeAnswering = sentPayloads.length;
        emitAudio({ inputBuffer: { getChannelData: () => new Float32Array(256).fill(0.2) } });
        assert.equal(sentPayloads.length, sentBeforeAnswering);

        // Multi-turn: completing Turn 1 returns to 'listening' (not 'idle'); Turn 5 hits cap and returns to 'idle'
        const internalClient = client as unknown as {
          handleServerMessage: (m: Record<string, unknown>) => void;
          audioStreamingActive: boolean;
          pendingAudioChunks: string[];
        };
        (client as unknown as { setPhase: (p: 'listening') => void }).setPhase('listening');
        for (let t = 1; t <= MAX_TURNS_PER_CONVERSATION; t++) {
          assert.equal(client.getPhase(), 'listening');
          internalClient.handleServerMessage({
            serverContent: {
              inputTranscription: { text: `Q${t}` },
              outputTranscription: { text: `A${t}` },
            },
          });
          (client as unknown as { setPhase: (p: 'answering') => void }).setPhase('answering');
          internalClient.handleServerMessage({
            serverContent: { turnComplete: true },
          });
        }
        assert.equal(turns.length, MAX_TURNS_PER_CONVERSATION);
        assert.equal(client.getPhase(), 'idle');
        assert.equal(SILENCE_EXIT_MS, 5_000);
        assert.ok(LISTENING_RMS_THRESHOLD > 0.02);

        // stopEarly / dispose clear any leftover pending chunks & reset audioStreamingActive
        internalClient.audioStreamingActive = true;
        internalClient.pendingAudioChunks = ['stale'];
        client.stopEarly();
        assert.equal(internalClient.audioStreamingActive, false);
        assert.equal(internalClient.pendingAudioChunks.length, 0);

        internalClient.audioStreamingActive = true;
        internalClient.pendingAudioChunks = ['stale'];
        client.dispose();
        assert.equal(internalClient.audioStreamingActive, false);
        assert.equal(internalClient.pendingAudioChunks.length, 0);
        void activeWs;
      } finally {
        client.dispose();
      }
    } finally {
      globalThis.fetch = prevFetch;
      (globalThis as Record<string, unknown>).AudioContext = prevAudioContext;
      (globalThis as Record<string, unknown>).WebSocket = prevWebSocket;
      if (prevNavigatorDesc) {
        Object.defineProperty(globalThis, 'navigator', prevNavigatorDesc);
      }
      if (prevWindowDesc) {
        Object.defineProperty(globalThis, 'window', prevWindowDesc);
      }
    }
  });

  it('enforces 600ms latch threshold on Kame & chat mic, tap-to-exit, budget edge cases, and a11y labels (S1, S3, R4, R7, R8)', async () => {
    const store = new Map<string, string>([
      [VOICE_QA_STORAGE_KEYS.enabled, 'true'],
    ]);
    const prevWindow = (globalThis as Record<string, unknown>).window;
    const prevNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    try {
      (globalThis as Record<string, unknown>).window = {
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => store.set(k, v),
        },
        setTimeout: globalThis.setTimeout.bind(globalThis),
        clearTimeout: globalThis.clearTimeout.bind(globalThis),
        addEventListener: () => {},
      };
      Object.defineProperty(globalThis, 'navigator', {
        value: { onLine: true },
        configurable: true,
      });

      const kameBtn = makeEl();
      const btnGeminiSend = makeEl({
        querySelector: () => makeEl({ classList: makeClassList(['hidden']) }),
      });
      const btnFactAskSend = makeEl({
        querySelector: () => makeEl({ classList: makeClassList(['hidden']) }),
      });
      const geminiVoiceAnswer = makeEl();
      const qaQuestion = makeEl();
      const qaStatus = makeEl();
      const kameVoiceCount = makeEl({ classList: makeClassList(['hidden']) });
      const storyVoiceLimitMsg = makeEl({ classList: makeClassList(['hidden']) });
      const geminiVoiceQuota = makeEl({ classList: makeClassList(['hidden']) });
      const factVoiceQuota = makeEl({ classList: makeClassList(['hidden']) });
      const storyCard = makeEl();
      const storyBody = makeEl();

      const dom = makeDom({
        kameBtn,
        kameVoiceCount,
        storyCard,
        storyBody,
        storyVoiceLimitMsg,
        qaQuestion,
        qaStatus,
        btnGeminiSend,
        geminiVoiceAnswer,
        geminiVoiceQuota,
        btnFactAskSend,
        factVoiceQuota,
      });

      let tapCount = 0;
      let suspendCount = 0;
      let resumeCount = 0;
      const recordedChat: Array<{ mode: string; q: string; a: string }> = [];
      const instructionModes: VoiceTriggerMode[] = [];

      const ctrl = new VoiceDockController(dom, {
        getSystemInstruction: (mode) => {
          instructionModes.push(mode);
          return mode === 'fact' ? 'CURRENT CLICKED SUBJECT:\n- Name: Giant Squid' : 'SCENE';
        },
        getChapterKey: () => 'diver:whale',
        isDiveStarted: () => true,
        isScreensaverActive: () => false,
        isGeminiEnabled: () => true,
        isGeminiDrawerOpen: () => true,
        isChatStreaming: () => false,
        onSuspendStory: () => {
          suspendCount += 1;
        },
        onResumeStory: () => {
          resumeCount += 1;
        },
        onRecordQa: () => {},
        onRecordChatQa: (mode, q, a) => {
          recordedChat.push({ mode, q, a });
        },
        onTapKame: () => {
          tapCount += 1;
        },
        onOpenTypeInstead: () => {},
        onOpenFactDrawerForVoice: () => {},
      });

      assert.equal(
        kameBtn.getAttribute('aria-label'),
        'Ask Kame, a Gemini-powered chat. Hold to start talking.'
      );

      let startHandsFreeCalls = 0;
      const fakeClient = (ctrl as unknown as {
        client: {
          startHandsFree: (s: string) => Promise<boolean>;
          cancelPendingStart: () => boolean;
          stopEarly: () => void;
        };
        callbacks?: unknown;
      }).client;
      fakeClient.startHandsFree = async () => {
        startHandsFreeCalls += 1;
        return true;
      };

      // Chat mic quick tap toggles hands-free audio mode immediately (no hold required)
      btnGeminiSend.dispatch('pointerdown');
      await new Promise((r) => setTimeout(r, 40));
      assert.equal(startHandsFreeCalls, 1);
      ctrl.cancelActiveTurn();

      // Kame tap (< 600 ms, e.g. 200 ms) -> opens chat, does NOT start hands-free
      kameBtn.dispatch('pointerdown');
      await new Promise((r) => setTimeout(r, 200));
      kameBtn.dispatch('pointerup');
      assert.equal(tapCount, 1);
      assert.equal(startHandsFreeCalls, 1);

      // Kame hold past 600 ms -> latches hands-free; releasing pointer does NOT stop it
      kameBtn.dispatch('pointerdown');
      await new Promise((r) => setTimeout(r, KAME_LATCH_THRESHOLD_MS + 40));
      assert.equal(startHandsFreeCalls, 2);
      assert.equal(instructionModes[1], 'dock');
      kameBtn.dispatch('pointerup');
      ctrl.cancelActiveTurn();

      // M1: release during pending mic permission calls cancelPendingStart, resumes story, and leaves budget unchanged
      let cancelCalls = 0;
      const suspendsBeforeM1 = suspendCount;
      const resumesBeforeM1 = resumeCount;
      const budget = (ctrl as unknown as { budget: ChapterQuestionBudget }).budget;
      fakeClient.cancelPendingStart = () => {
        cancelCalls += 1;
        return true;
      };
      kameBtn.dispatch('pointerdown');
      await new Promise((r) => setTimeout(r, KAME_LATCH_THRESHOLD_MS + 40));
      kameBtn.dispatch('pointerup');
      assert.equal(cancelCalls, 1);
      assert.ok(suspendCount > suspendsBeforeM1);
      assert.ok(resumeCount > resumesBeforeM1);
      assert.equal(budget.getCount('diver:whale'), 0);
      assert.equal(kameVoiceCount.classList.contains('hidden'), true);
      ctrl.cancelActiveTurn();

      // Multi-turn conversation counts as 1 budget entry total, even across 2 completed turns
      (ctrl as unknown as { conversationBudgetRecorded: boolean }).conversationBudgetRecorded = false;
      (ctrl as unknown as { activeMode: VoiceTriggerMode }).activeMode = 'fact';
      const suspendsBeforeFact = suspendCount;
      const sysFact = (ctrl as unknown as { hooks: { getSystemInstruction: (m: VoiceTriggerMode) => string } }).hooks.getSystemInstruction('fact');
      assert.ok(sysFact.includes('Giant Squid'));
      const clientCallbacks = (fakeClient as unknown as {
        callbacks: {
          onPhaseChange: (p: 'idle' | 'listening' | 'thinking' | 'answering') => void;
          onTurnComplete: (r: { question: string; answer: string; interrupted: boolean }) => void;
        };
      }).callbacks;
      clientCallbacks.onTurnComplete({ question: 'Why so big?', answer: 'Deep-sea gigantism!', interrupted: false });
      clientCallbacks.onTurnComplete({ question: 'What do they eat?', answer: 'Deep-sea fish!', interrupted: false });
      assert.equal(suspendCount, suspendsBeforeFact);
      assert.equal(budget.getCount('diver:whale'), 1);
      assert.deepEqual(recordedChat, [
        { mode: 'fact', q: 'Why so big?', a: 'Deep-sea gigantism!' },
        { mode: 'fact', q: 'What do they eat?', a: 'Deep-sea fish!' },
      ]);

      // Budget edge cases: empty/cancelled listening turn = 0; mid-answer interrupted turn = 1 (without recording QA)
      budget.reset();
      (ctrl as unknown as { conversationBudgetRecorded: boolean }).conversationBudgetRecorded = false;
      const recordedCountBeforeEdge = recordedChat.length;
      clientCallbacks.onTurnComplete({ question: 'Hello?', answer: '', interrupted: true });
      assert.equal(budget.getCount('diver:whale'), 0);
      clientCallbacks.onTurnComplete({ question: 'Why?', answer: 'Because', interrupted: true });
      assert.equal(budget.getCount('diver:whale'), 1);
      assert.equal(recordedChat.length, recordedCountBeforeEdge);

      // Tap-to-exit while active: Kame pointerdown + trailing click, chat mic, K, and Esc all stop without opening chat
      let stopEarlyCalls = 0;
      fakeClient.stopEarly = () => {
        stopEarlyCalls += 1;
        clientCallbacks.onPhaseChange('idle');
      };
      const tapsBeforeActiveExits = tapCount;
      clientCallbacks.onPhaseChange('listening');
      kameBtn.dispatch('pointerdown');
      kameBtn.dispatch('click');
      assert.equal(stopEarlyCalls, 1);
      assert.equal(tapCount, tapsBeforeActiveExits);

      clientCallbacks.onPhaseChange('answering');
      btnGeminiSend.dispatch('pointerdown');
      assert.equal(stopEarlyCalls, 2);

      clientCallbacks.onPhaseChange('listening');
      assert.equal(ctrl.handleKeyDown({ key: 'k', ctrlKey: false, metaKey: false, altKey: false, repeat: false, preventDefault: () => {} } as unknown as KeyboardEvent), true);
      assert.equal(ctrl.handleKeyUp({ key: 'k', preventDefault: () => {} } as unknown as KeyboardEvent), true);
      assert.equal(stopEarlyCalls, 3);
      assert.equal(tapCount, tapsBeforeActiveExits);

      clientCallbacks.onPhaseChange('listening');
      assert.equal(ctrl.handleKeyDown({ key: 'Escape', preventDefault: () => {} } as unknown as KeyboardEvent), true);
      assert.equal(stopEarlyCalls, 4);

      // S3: Exhaust budget (4/4) -> chat & fact card switch fully to text Send mode with red "Talk quota reached"
      // and Kame's red mic-off icon becomes permanently visible (static, not pulsing yet).
      budget.recordQuestion('diver:whale');
      budget.recordQuestion('diver:whale');
      budget.recordQuestion('diver:whale');
      ctrl.syncVisibility();
      assert.equal(geminiVoiceQuota.classList.contains('hidden'), false);
      assert.equal(factVoiceQuota.classList.contains('hidden'), false);
      assert.equal(storyVoiceLimitMsg.classList.contains('hidden'), false);
      assert.equal(storyVoiceLimitMsg.classList.contains('is-pulsing'), false);
      assert.equal(storyVoiceLimitMsg.getAttribute('aria-label'), 'Voice limit reached');
      assert.equal(btnGeminiSend.classList.contains('is-mic-mode'), false);
      assert.equal(btnGeminiSend.type, 'submit');
      assert.equal(btnGeminiSend.disabled, true);

      // Quick tap at 4/4 still opens chat without pulsing the mic-off icon.
      const tapsBeforeQuickTap = tapCount;
      kameBtn.dispatch('pointerdown');
      kameBtn.dispatch('pointerup');
      assert.equal(tapCount, tapsBeforeQuickTap + 1);
      assert.equal(storyVoiceLimitMsg.classList.contains('is-pulsing'), false);
      assert.equal(kameBtn.classList.contains('is-pressing'), false);

      // Hold Kame past 200ms at 4/4 -> no hold ring, stays in story mode, pulses red mic-off icon
      const tapsBeforeExhaustedHold = tapCount;
      kameBtn.dispatch('pointerdown');
      assert.equal(kameBtn.classList.contains('is-pressing'), false);
      await new Promise((r) => setTimeout(r, KAME_EXHAUSTED_HOLD_THRESHOLD_MS + 40));
      assert.equal(storyVoiceLimitMsg.classList.contains('is-pulsing'), true);
      kameBtn.dispatch('pointerup');
      assert.equal(tapCount, tapsBeforeExhaustedHold);
      assert.equal(storyCard.classList.contains('is-voice-active'), false);
      assert.equal(storyBody.classList.contains('hidden'), false);
      assert.equal(storyVoiceLimitMsg.classList.contains('hidden'), false);

      // a11y label & hidden mic-off icon when voice is disabled
      (ctrl as unknown as { settings: { enabled: boolean } }).settings.enabled = false;
      ctrl.syncVisibility();
      assert.equal(storyVoiceLimitMsg.classList.contains('hidden'), true);
      assert.equal(kameBtn.getAttribute('aria-label'), 'Ask Kame, a Gemini-powered chat');
      ctrl.cancelActiveTurn();
    } finally {
      (globalThis as Record<string, unknown>).window = prevWindow;
      if (prevNavigatorDesc) {
        Object.defineProperty(globalThis, 'navigator', prevNavigatorDesc);
      }
    }
  });

  it('auto-exits to idle after 5s of silence and resets the timer on inputTranscription', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const phases: string[] = [];
    const client = new LiveVoiceClient({
      onPhaseChange: (p) => phases.push(p),
    });
    const internal = client as unknown as {
      phase: string;
      audioStreamingActive: boolean;
      resetSilenceExitTimer: () => void;
      handleServerMessage: (m: Record<string, unknown>) => void;
    };
    internal.phase = 'listening';
    internal.audioStreamingActive = true;
    internal.resetSilenceExitTimer();

    t.mock.timers.tick(3_000);
    assert.equal(client.getPhase(), 'listening');

    // inputTranscription resets the 5s timer
    internal.handleServerMessage({ serverContent: { inputTranscription: { text: 'Hi' } } });
    t.mock.timers.tick(3_000);
    assert.equal(client.getPhase(), 'listening');

    // 2s more -> 5s since inputTranscription -> exits to idle
    t.mock.timers.tick(2_000);
    assert.equal(client.getPhase(), 'idle');
    assert.deepEqual(phases, ['idle']);
    client.dispose();
  });
});
