import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createAppServer } from '../ts/server.js';
import { SlidingWindowRateLimiter, buildSystemInstruction } from '../ts/chatContext.js';
import {
  END_OF_SPEECH_MS,
  LISTENING_RMS_THRESHOLD,
  LiveVoiceClient,
  MAX_CONVERSATION_MS,
  MAX_TURNS_PER_CONVERSATION,
  SILENCE_EXIT_MS,
  THINKING_TIMEOUT_MS,
  base64ToBytes,
  buildLiveWebSocketUrl,
  bytesToBase64,
  downsampleTo16kPcm,
  isMockVoiceTestMode,
} from '../ts/liveVoiceClient.js';
import {
  ChapterQuestionBudget,
  DEFAULT_VOICE_LIMIT_PER_CHAPTER,
  KAME_EXHAUSTED_HOLD_THRESHOLD_MS,
  KAME_HOLD_HINT_MS,
  KAME_LATCH_THRESHOLD_MS,
  LOCKED_VOICE_TOAST_MESSAGE,
  PARENTAL_CHALLENGE,
  VOICE_QA_STORAGE_KEYS,
  VoiceDockController,
  buildVoiceSystemInstruction,
  computeVoiceBudgetRing,
  isParentalGateValid,
  isVoiceTestMode,
  loadVoiceQaSettings,
  saveVoiceQaSettings,
  type VoiceDockDom,
  type VoiceTriggerMode,
} from '../ts/voiceDock.js';
import { getKameLifeStage, kameIconSvg, kameVentralIconSvg } from '../ts/icons.js';
import { HUD_OBSTACLE_SELECTORS, HudController, measureHudLayout } from '../ts/ui/controllers.js';
import { layoutXrayOrganPills } from '../ts/render/hudLayout.js';
import { listSources, scanSources } from './helpers/repo.js';

async function withServer(
  options: Parameters<typeof createAppServer>[0],
  fn: (baseUrl: string) => Promise<void>
): Promise<void> {
  const server = createAppServer(options);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
}

describe('ask-out-loud: /api/live-token', () => {
  it('returns 405 for non-POST methods', async () => {
    await withServer({ createLiveToken: async () => 'auth_tokens/test' }, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/live-token`, { method: 'GET' });
      assert.equal(res.status, 405);
    });
  });

  it('returns 503 when Gemini API key is not configured', async () => {
    await withServer({ apiKey: '' }, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/live-token`, { method: 'POST' });
      assert.equal(res.status, 503);
    });
  });

  it('mints an ephemeral v1beta token with Kore en-AU configuration', async () => {
    await withServer(
      {
        createLiveToken: async ({ expireTime, newSessionExpireTime }) => {
          assert.ok(Date.parse(expireTime) > Date.now());
          assert.ok(Date.parse(newSessionExpireTime) > Date.now());
          return 'auth_tokens/mock-123';
        },
      },
      async (baseUrl) => {
        const res = await fetch(`${baseUrl}/api/live-token`, { method: 'POST' });
        assert.equal(res.status, 200);
        const body = (await res.json()) as Record<string, unknown>;
        assert.equal(body.token, 'auth_tokens/mock-123');
        assert.equal(body.model, 'models/gemini-4-live');
        assert.equal(body.voiceName, 'Kore');
        assert.equal(body.languageCode, 'en-AU');
        assert.equal(typeof body.expiresAt, 'string');
      }
    );
  });

  it('enforces per-IP rate limiting (429)', async () => {
    const rateLimiter = new SlidingWindowRateLimiter(1, 60_000);
    await withServer(
      {
        rateLimiter,
        createLiveToken: async () => 'auth_tokens/mock-1',
      },
      async (baseUrl) => {
        const first = await fetch(`${baseUrl}/api/live-token`, { method: 'POST' });
        assert.equal(first.status, 200);
        const second = await fetch(`${baseUrl}/api/live-token`, { method: 'POST' });
        assert.equal(second.status, 429);
      }
    );
  });
});

describe('ask-out-loud: liveVoiceClient pure helpers', () => {
  it('downsamples 48 kHz float audio to 16 kHz Int16 PCM and measures RMS', () => {
    const input = new Float32Array(480);
    for (let i = 0; i < input.length; i++) {
      input[i] = Math.sin((2 * Math.PI * 440 * i) / 48_000) * 0.5;
    }
    const { pcm, rms } = downsampleTo16kPcm(input, 48_000);
    assert.equal(pcm.length, 160);
    assert.ok(rms > 0.3 && rms < 0.4);
  });

  it('round-trips bytes through base64', () => {
    const original = new Uint8Array([0, 1, 42, 127, 128, 255]);
    const encoded = bytesToBase64(original);
    const decoded = base64ToBytes(encoded);
    assert.deepEqual(Array.from(decoded), Array.from(original));
  });

  it('builds constrained v1beta WebSocket URL with encoded token', () => {
    const url = buildLiveWebSocketUrl('auth_tokens/abc+123');
    assert.ok(url.startsWith('wss://generativelanguage.googleapis.com/ws/'));
    assert.ok(url.includes('v1beta.GenerativeService.BidiGenerateContentConstrained'));
    assert.ok(url.includes('access_token=auth_tokens%2Fabc%2B123'));
  });
});

describe('ask-out-loud: parental gate, settings, and chapter budget', () => {
  it('requires both correct math answer and 18+ consent', () => {
    assert.equal(isParentalGateValid('', PARENTAL_CHALLENGE.answer, true), false);
    assert.equal(isParentalGateValid('56', PARENTAL_CHALLENGE.answer, false), false);
    assert.equal(isParentalGateValid('55', PARENTAL_CHALLENGE.answer, true), false);
    assert.equal(isParentalGateValid(' 56 ', PARENTAL_CHALLENGE.answer, true), true);
  });

  it('defaults to disabled with 4 questions/episode and round-trips settings', () => {
    const store = new Map<string, string>();
    const mockStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };
    const initial = loadVoiceQaSettings(mockStorage);
    assert.equal(initial.enabled, false);
    assert.equal(initial.limitPerChapter, DEFAULT_VOICE_LIMIT_PER_CHAPTER);

    saveVoiceQaSettings(mockStorage, { enabled: true, limitPerChapter: 5 });
    const reloaded = loadVoiceQaSettings(mockStorage);
    assert.equal(reloaded.enabled, true);
    assert.equal(reloaded.limitPerChapter, 5);
  });

  it('falls back cleanly when localStorage is corrupt, out-of-range, or throws', () => {
    const corrupt = {
      getItem: (k: string) =>
        k.includes('Enabled') ? 'invalid' : k.includes('Limit') ? '-99' : null,
    };
    const res1 = loadVoiceQaSettings(corrupt);
    assert.equal(res1.enabled, false);
    assert.equal(res1.limitPerChapter, DEFAULT_VOICE_LIMIT_PER_CHAPTER);

    const throwing = {
      getItem: () => {
        throw new Error('SecurityError');
      },
    };
    const res2 = loadVoiceQaSettings(throwing);
    assert.equal(res2.enabled, false);
    assert.equal(res2.limitPerChapter, DEFAULT_VOICE_LIMIT_PER_CHAPTER);
  });

  it('stopEarly and ws.onclose during answering emit completion and return to idle', () => {
    let latestPhase = 'idle';
    const completed: Array<{ question: string; answer: string; interrupted: boolean }> = [];
    const client = new LiveVoiceClient({
      onPhaseChange: (p) => {
        latestPhase = p;
      },
      onTurnComplete: (r) => {
        completed.push(r);
      },
    });
    const internal = client as unknown as {
      phase: string;
      inputTranscript: string;
      outputTranscript: string;
      modelTurnComplete: boolean;
      ws: { readyState: number } | null;
      setupComplete: boolean;
      handleServerMessage: (m: Record<string, unknown>) => void;
    };
    internal.phase = 'answering';
    internal.inputTranscript = 'Why tusks?';
    internal.outputTranscript = 'They sense salt.';
    client.stopEarly();
    assert.equal(latestPhase, 'idle');
    assert.equal(completed.length, 1);
    assert.equal(completed[0]?.interrupted, true);
    assert.equal(completed[0]?.question, 'Why tusks?');

    // Open socket during answering -> returns to 'listening' for follow-ups
    internal.ws = { readyState: 1 }; // WebSocket.OPEN
    internal.setupComplete = true;
    internal.phase = 'answering';
    internal.modelTurnComplete = false;
    internal.handleServerMessage({ serverContent: { turnComplete: true } });
    assert.equal(latestPhase, 'listening');
    assert.equal(completed.length, 2);

    // Closed socket during answering -> exits cleanly to 'idle' (no dead-socket 'listening')
    internal.ws = null;
    internal.setupComplete = false;
    internal.phase = 'answering';
    internal.modelTurnComplete = false;
    internal.handleServerMessage({ serverContent: { turnComplete: true } });
    assert.equal(latestPhase, 'idle');
    assert.equal(completed.length, 3);
    assert.equal(completed[1]?.interrupted, false);
  });

  it('tracks per-episode question budget (4/episode) and computes 0-25-50-75-100% ring', () => {
    const budget = new ChapterQuestionBudget();
    assert.equal(DEFAULT_VOICE_LIMIT_PER_CHAPTER, 4);
    assert.equal(computeVoiceBudgetRing(0, 4).pct, 0);
    assert.equal(computeVoiceBudgetRing(0, 4).exhausted, false);
    assert.equal(computeVoiceBudgetRing(0, 0).pct, 100);
    assert.equal(computeVoiceBudgetRing(0, 0).exhausted, true);
    assert.equal(budget.isAtLimit('episode:narwhal_tusk_scan', 0), true);

    budget.recordQuestion('episode:narwhal_tusk_scan');
    assert.equal(computeVoiceBudgetRing(budget.getCount('episode:narwhal_tusk_scan'), 4).pct, 25);

    budget.recordQuestion('episode:narwhal_tusk_scan');
    assert.equal(computeVoiceBudgetRing(budget.getCount('episode:narwhal_tusk_scan'), 4).pct, 50);

    budget.recordQuestion('episode:narwhal_tusk_scan');
    assert.equal(computeVoiceBudgetRing(budget.getCount('episode:narwhal_tusk_scan'), 4).pct, 75);

    budget.recordQuestion('episode:narwhal_tusk_scan');
    const full = computeVoiceBudgetRing(budget.getCount('episode:narwhal_tusk_scan'), 4);
    assert.equal(full.pct, 100);
    assert.equal(full.exhausted, true);
    assert.equal(budget.isAtLimit('episode:narwhal_tusk_scan', 4), true);

    budget.reset();
    assert.equal(budget.getCount('episode:narwhal_tusk_scan'), 0);
  });

  it('strips text-chat scene intro rule and appends spoken voice guidance', () => {
    const base =
      'RESPONSE RULES:\n' +
      '1. Structure the first reply in a conversation into 2 clear paragraphs...\n' +
      '2. Answer EVERY question.\n\nBASE SCENE';
    const full = buildVoiceSystemInstruction(base);
    assert.ok(full.includes('BASE SCENE'));
    assert.ok(!full.includes('Structure the first reply'));
    assert.ok(full.includes('Jump straight into answering'));
    assert.ok(full.includes('SPOKEN VOICE Q&A MODE'));
  });

  it('defines locked-mic message for adult setup', () => {
    assert.ok(LOCKED_VOICE_TOAST_MESSAGE.includes('18+'));
    assert.ok(LOCKED_VOICE_TOAST_MESSAGE.includes('Settings'));
  });

  it('retires .voice-mic-wrap from HUD obstacles and keeps X-Ray pills >= 8px clear of .story-card', () => {
    assert.ok(!HUD_OBSTACLE_SELECTORS.includes('.voice-mic-wrap' as never));
    assert.ok(HUD_OBSTACLE_SELECTORS.includes('.story-card'));

    const cardRect = { left: 15, top: 478, width: 312, height: 356, right: 327, bottom: 834 };
    const prevWindow = (globalThis as Record<string, unknown>).window;
    const prevGetComputedStyle = (globalThis as Record<string, unknown>).getComputedStyle;
    const prevDocument = (globalThis as Record<string, unknown>).document;
    try {
      (globalThis as Record<string, unknown>).window = { innerWidth: 390, innerHeight: 844 };
      (globalThis as Record<string, unknown>).document = { documentElement: {} };
      (globalThis as Record<string, unknown>).getComputedStyle = () => ({
        display: 'flex',
        visibility: 'visible',
        opacity: '1',
      });
      const makeEl = (rect: typeof cardRect) => ({
        parentElement: null,
        getBoundingClientRect: () => rect,
      });
      const fakeRoot = {
        querySelectorAll(sel: string) {
          if (sel === '.story-card') return [makeEl(cardRect)];
          return [];
        },
      } as unknown as ParentNode;

      const hud = measureHudLayout(fakeRoot);
      assert.ok(hud.obstacles.some((o) => o.x === 15 && o.y === 478 && o.w === 312 && o.h === 356));

      const placed = layoutXrayOrganPills(
        [{ organ: { x: 48, y: 500 }, slot: { x: 48, y: 500 }, text: 'Heart', color: '#38e8ff', bw: 96 }],
        390,
        844,
        { hud }
      );
      assert.equal(placed.length, 1);
      const p = placed[0]!;
      const pillLeft = p.lx - p.bw / 2;
      const pillRight = p.lx + p.bw / 2;
      const pillTop = p.ly - p.bh / 2;
      const pillBottom = p.ly + p.bh / 2;
      const clearX = pillRight <= cardRect.left - 8 || pillLeft >= cardRect.right + 8;
      const clearY = pillBottom <= cardRect.top - 8 || pillTop >= cardRect.bottom + 8;
      assert.ok(clearX || clearY, `Expected pill to clear story card by >= 8px, got (${p.lx}, ${p.ly})`);
    } finally {
      (globalThis as Record<string, unknown>).window = prevWindow;
      (globalThis as Record<string, unknown>).getComputedStyle = prevGetComputedStyle;
      (globalThis as Record<string, unknown>).document = prevDocument;
    }
  });
});

describe('kame-hold-to-talk: hold timing and life stages', () => {
  it('defines 600ms latch threshold and 3s first-time hint', () => {
    assert.equal(KAME_LATCH_THRESHOLD_MS, 600);
    assert.equal(KAME_HOLD_HINT_MS, 3000);
  });

  it('maps chapter progress to 4 Kame life stages from hatchling to elder', () => {
    assert.equal(getKameLifeStage(1, 4), 'hatchling');
    assert.equal(getKameLifeStage(2, 4), 'juvenile');
    assert.equal(getKameLifeStage(3, 4), 'adult');
    assert.equal(getKameLifeStage(4, 4), 'elder');
    assert.equal(getKameLifeStage(1, 3), 'hatchling');
    assert.equal(getKameLifeStage(3, 3), 'elder');
    assert.equal(getKameLifeStage(undefined, undefined), 'hatchling');
  });

  it('renders distinct dorsal and ventral SVGs across Kame life stages', () => {
    const hatchling = kameIconSvg('kame-icon-svg', { stage: 'hatchling' });
    const juvenile = kameIconSvg('kame-icon-svg', { stage: 'juvenile' });
    const adult = kameIconSvg('kame-icon-svg', { stage: 'adult' });
    const elder = kameIconSvg('kame-icon-svg', { stage: 'elder' });
    const ventral = kameVentralIconSvg('adult');

    assert.ok(hatchling.includes('#263842'));
    assert.ok(juvenile.includes('#5f7440'));
    assert.ok(adult.includes('#2f8f6a'));
    assert.ok(elder.includes('#8cc63f'));
    assert.ok(ventral.includes('#e4f3d8'));
  });

  it('drives VoiceDockController K tap/hold, shared mic/send buttons, and 0/4..4/4 badge state', async () => {
    function makeClassList(initial: string[] = []) {
      const set = new Set(initial);
      return {
        add: (...cls: string[]) => cls.forEach((c) => set.add(c)),
        remove: (...cls: string[]) => cls.forEach((c) => set.delete(c)),
        toggle: (c: string, force?: boolean) => {
          if (force === undefined) {
            if (set.has(c)) set.delete(c);
            else set.add(c);
          } else if (force) set.add(c);
          else set.delete(c);
        },
        contains: (c: string) => set.has(c),
      };
    }
    function makeEl(extra: Record<string, unknown> = {}) {
      const attrs = new Map<string, string>();
      const listeners = new Map<string, Array<(e: unknown) => void>>();
      return {
        classList: makeClassList(),
        dataset: {} as Record<string, string>,
        style: { setProperty: () => {} } as Record<string, unknown>,
        textContent: '',
        title: '',
        value: '',
        type: 'submit',
        disabled: false,
        checked: false,
        options: [{ value: '4' }],
        scrollLeft: 0,
        scrollWidth: 100,
        clientWidth: 100,
        setAttribute: (k: string, v: string) => attrs.set(k, v),
        getAttribute: (k: string) => attrs.get(k) ?? null,
        addEventListener: (ev: string, fn: (e: unknown) => void) => {
          const list = listeners.get(ev) ?? [];
          list.push(fn);
          listeners.set(ev, list);
        },
        querySelector: () => null,
        querySelectorAll: () => [],
        getBoundingClientRect: () => ({ width: 52, height: 52 }),
        hasPointerCapture: () => false,
        focus: () => {},
        ...extra,
      };
    }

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

      const dom = {
        storyCard: makeEl(),
        storyIcon: makeEl(),
        storyBody: makeEl(),
        kameBtn,
        kameHoldRingArc: makeEl(),
        kameMicBadge,
        kameVoiceCount,
        kameHoldHint: makeEl({ classList: makeClassList(['hidden']) }),
        qaPanel: makeEl({ classList: makeClassList(['hidden']) }),
        qaBadge: makeEl(),
        qaQuestion: makeEl(),
        qaAnswer: makeEl(),
        qaStatus: makeEl(),
        qaBars: makeEl(),
        btnTypeInstead: makeEl(),
        geminiChatInput,
        btnGeminiSend,
        geminiVoiceStatus: makeEl({ classList: makeClassList(['hidden']) }),
        geminiVoiceQuestion: makeEl({ classList: makeClassList(['hidden']) }),
        geminiVoiceAnswer: makeEl(),
        factAskInput,
        btnFactAskSend,
        btnSettingsVoice: makeEl(),
        settingsVoiceGate: makeEl({ classList: makeClassList(['hidden']) }),
        settingsVoiceChallenge: makeEl(),
        settingsVoiceAnswer: makeEl(),
        settingsVoiceConsent: makeEl(),
        btnUnlockVoice: makeEl(),
        settingsVoiceError: makeEl({ classList: makeClassList(['hidden']) }),
        settingsVoiceLimitRow: makeEl({ classList: makeClassList(['hidden']) }),
        settingsVoiceLimitSelect: makeEl(),
      } as unknown as VoiceDockDom;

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
    function makeClassList(initial: string[] = []) {
      const set = new Set(initial);
      return {
        add: (...cls: string[]) => cls.forEach((c) => set.add(c)),
        remove: (...cls: string[]) => cls.forEach((c) => set.delete(c)),
        toggle: (c: string, force?: boolean) => {
          if (force === undefined) {
            if (set.has(c)) set.delete(c);
            else set.add(c);
          } else if (force) set.add(c);
          else set.delete(c);
        },
        contains: (c: string) => set.has(c),
      };
    }
    function makeEl(extra: Record<string, unknown> = {}) {
      const attrs = new Map<string, string>();
      const listeners = new Map<string, Array<(e: unknown) => void>>();
      return {
        classList: makeClassList(),
        dataset: {} as Record<string, string>,
        style: { setProperty: () => {} } as Record<string, unknown>,
        textContent: '',
        title: '',
        value: '',
        type: 'submit',
        disabled: false,
        checked: false,
        options: [{ value: '4' }],
        scrollLeft: 0,
        scrollWidth: 100,
        clientWidth: 100,
        setAttribute: (k: string, v: string) => attrs.set(k, v),
        getAttribute: (k: string) => attrs.get(k) ?? null,
        addEventListener: (ev: string, fn: (e: unknown) => void) => {
          const list = listeners.get(ev) ?? [];
          list.push(fn);
          listeners.set(ev, list);
        },
        dispatch: (ev: string, eventObj: Record<string, unknown> = {}) => {
          for (const fn of listeners.get(ev) ?? []) {
            fn({
              button: 0,
              pointerId: 1,
              preventDefault: () => {},
              stopImmediatePropagation: () => {},
              ...eventObj,
            });
          }
        },
        querySelector: () => null,
        querySelectorAll: () => [],
        getBoundingClientRect: () => ({ width: 52, height: 52 }),
        hasPointerCapture: () => false,
        releasePointerCapture: () => {},
        setPointerCapture: () => {},
        focus: () => {},
        ...extra,
      };
    }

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

      const dom = {
        kameBtn,
        kameMicBadge: makeEl({ classList: makeClassList(['hidden']) }),
        kameHoldRingArc: makeEl(),
        kameVoiceCount,
        kameHoldHint: makeEl({ classList: makeClassList(['hidden']) }),
        storyCard,
        storyIcon: makeEl(),
        storyBody,
        storyVoiceLimitMsg,
        qaPanel: makeEl({ classList: makeClassList(['hidden']) }),
        qaBadge: makeEl(),
        qaQuestion,
        qaAnswer: makeEl(),
        qaStatus,
        qaBars: makeEl(),
        btnTypeInstead: makeEl(),
        btnGeminiSend,
        geminiChatInput: makeEl(),
        geminiVoiceStatus: makeEl({ classList: makeClassList(['hidden']) }),
        geminiVoiceQuestion: makeEl({ classList: makeClassList(['hidden']) }),
        geminiVoiceAnswer,
        geminiVoiceQuota,
        btnFactAskSend,
        factAskInput: makeEl(),
        factVoiceQuota,
        btnSettingsVoice: makeEl(),
        settingsVoiceGate: makeEl(),
        settingsVoiceChallenge: makeEl(),
        settingsVoiceAnswer: makeEl(),
        settingsVoiceConsent: makeEl(),
        btnUnlockVoice: makeEl(),
        settingsVoiceError: makeEl(),
        settingsVoiceLimitRow: makeEl(),
        settingsVoiceLimitSelect: makeEl({ value: '4' }),
      } as unknown as VoiceDockDom;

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

  it('forces voice limit to 1 when ?test=true without overwriting localStorage', () => {
    assert.equal(isVoiceTestMode('?diver=whale&test=true'), true);
    assert.equal(isVoiceTestMode('?diver=whale'), false);
    assert.equal(isVoiceTestMode(undefined), false);
  });

  it('activates mock voice mode only when both ?test=true and mockVoice=1|true are set, and simulates a full turn or clean cancel', async (t) => {
    assert.equal(isMockVoiceTestMode('?diver=whale&test=true&mockVoice=1'), true);
    assert.equal(isMockVoiceTestMode('?test=true&mockVoice=true'), true);
    assert.equal(isMockVoiceTestMode('?test=true'), false);
    assert.equal(isMockVoiceTestMode('?mockVoice=1'), false);
    assert.equal(isMockVoiceTestMode(undefined), false);

    t.mock.timers.enable({ apis: ['setTimeout'] });
    const phases: string[] = [];
    const turns: Array<{ question: string; answer: string; interrupted: boolean }> = [];
    const client = new LiveVoiceClient({
      mockMode: true,
      onPhaseChange: (p) => phases.push(p),
      onTurnComplete: (res) => turns.push(res),
    });

    const started = await client.startHandsFree('CTX');
    assert.equal(started, true);
    assert.equal(client.getPhase(), 'listening');

    t.mock.timers.tick(450);
    assert.equal(client.getPhase(), 'thinking');

    t.mock.timers.tick(300);
    assert.equal(client.getPhase(), 'answering');

    t.mock.timers.tick(500);
    assert.equal(client.getPhase(), 'listening');
    assert.equal(turns.length, 1);
    assert.equal(turns[0]!.interrupted, false);

    // Second scripted follow-up turn (+1.5 s after turn 1)
    t.mock.timers.tick(1500);
    assert.equal(client.getPhase(), 'listening');
    t.mock.timers.tick(450);
    assert.equal(client.getPhase(), 'thinking');
    t.mock.timers.tick(300);
    assert.equal(client.getPhase(), 'answering');
    t.mock.timers.tick(500);
    assert.equal(client.getPhase(), 'listening');
    assert.equal(turns.length, 2);
    assert.equal(turns[1]!.interrupted, false);

    // Normal silence exit ends at idle after turn 2
    t.mock.timers.tick(SILENCE_EXIT_MS);
    assert.equal(client.getPhase(), 'idle');
    assert.deepEqual(phases, [
      'listening',
      'thinking',
      'answering',
      'listening',
      'thinking',
      'answering',
      'listening',
      'idle',
    ]);

    // Early cancellation clears mock timers and emits an interrupted turn with empty answer
    await client.startHandsFree('CTX');
    assert.equal(client.getPhase(), 'listening');
    client.stopEarly();
    assert.equal(client.getPhase(), 'idle');
    t.mock.timers.tick(4000);
    assert.equal(turns.length, 3);
    assert.equal(turns[2]!.interrupted, true);
    assert.equal(turns[2]!.answer, '');
    client.dispose();
  });

  it('counts a two-turn ?mockVoice=1 conversation as 1 against the chapter budget', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const prevWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
    const prevNav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    const store = new Map<string, string>([[VOICE_QA_STORAGE_KEYS.enabled, 'true']]);
    try {
      Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
      (globalThis as Record<string, unknown>).window = {
        location: { search: '?diver=whale&test=true&mockVoice=1' },
        localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) },
        setTimeout: globalThis.setTimeout.bind(globalThis),
        clearTimeout: globalThis.clearTimeout.bind(globalThis),
        addEventListener: () => {},
      };
      const mkCls = (a: string[] = []) => { const s = new Set(a); return { add: (...c: string[]) => c.forEach(x => s.add(x)), remove: (...c: string[]) => c.forEach(x => s.delete(x)), toggle: (c: string, f?: boolean) => f === undefined ? (s.has(c) ? s.delete(c) : s.add(c)) : f ? s.add(c) : s.delete(c), contains: (c: string) => s.has(c) }; };
      const mkEl = (e: Record<string, unknown> = {}) => ({ classList: mkCls(), dataset: {} as Record<string, string>, style: { setProperty: () => {} } as Record<string, unknown>, textContent: '', title: '', value: '', type: 'submit', disabled: false, checked: false, options: [{ value: '4' }], scrollLeft: 0, scrollWidth: 100, clientWidth: 100, setAttribute: () => {}, getAttribute: () => null, addEventListener: () => {}, querySelector: () => null, querySelectorAll: () => [], getBoundingClientRect: () => ({ width: 52, height: 52 }), hasPointerCapture: () => false, focus: () => {}, ...e });
      const h = () => mkEl({ classList: mkCls(['hidden']) });
      const w = () => mkEl({ querySelector: () => h() });
      const dom = { storyCard: mkEl(), storyIcon: mkEl(), storyBody: mkEl(), kameBtn: mkEl(), kameHoldRingArc: mkEl(), kameMicBadge: h(), kameVoiceCount: mkEl(), kameHoldHint: h(), storyVoiceLimitMsg: h(), qaPanel: h(), qaBadge: mkEl(), qaQuestion: mkEl(), qaAnswer: mkEl(), qaStatus: mkEl(), qaBars: mkEl(), btnTypeInstead: mkEl(), btnGeminiSend: w(), geminiChatInput: mkEl(), geminiVoiceStatus: h(), geminiVoiceQuestion: h(), geminiVoiceAnswer: mkEl(), geminiVoiceQuota: h(), btnFactAskSend: w(), factAskInput: mkEl(), factVoiceQuota: h(), btnSettingsVoice: mkEl(), settingsVoiceGate: mkEl(), settingsVoiceChallenge: mkEl(), settingsVoiceAnswer: mkEl(), settingsVoiceConsent: mkEl(), btnUnlockVoice: mkEl(), settingsVoiceError: mkEl(), settingsVoiceLimitRow: mkEl(), settingsVoiceLimitSelect: mkEl({ value: '4' }) } as unknown as VoiceDockDom;
      const ctrl = new VoiceDockController(dom, { getSystemInstruction: () => 'SCENE', getChapterKey: () => 'diver:whale', isDiveStarted: () => true, isScreensaverActive: () => false, isGeminiEnabled: () => true, isGeminiDrawerOpen: () => false, isChatStreaming: () => false, onSuspendStory: () => {}, onResumeStory: () => {}, onRecordQa: () => {}, onRecordChatQa: () => {}, onTapKame: () => {}, onOpenTypeInstead: () => {}, onOpenFactDrawerForVoice: () => {} });
      await ctrl['client'].startHandsFree('CTX');
      t.mock.timers.tick(1500);
      t.mock.timers.tick(450 + 300 + 500);
      const budget = (ctrl as unknown as { budget: ChapterQuestionBudget }).budget as ChapterQuestionBudget;
      assert.equal(budget.getCount('diver:whale'), 1);
      ctrl.syncVisibility();
      assert.equal(dom.kameVoiceCount.textContent, '1/1');
    } finally {
      (globalThis as Record<string, unknown>).window = prevWindow;
      if (prevNav) Object.defineProperty(globalThis, 'navigator', prevNav);
    }
  });

  it('exposes 0 and 1 limit options in ?test=true mode without persisting them to localStorage', () => {
    const prevWindow = (globalThis as Record<string, unknown>).window;
    const prevDocument = (globalThis as Record<string, unknown>).document;
    const prevNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    const store = new Map<string, string>([[VOICE_QA_STORAGE_KEYS.enabled, 'true']]);
    try {
      Object.defineProperty(globalThis, 'navigator', {
        value: { onLine: true },
        configurable: true,
      });
      (globalThis as Record<string, unknown>).window = {
        location: { search: '?diver=whale&test=true' },
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => {
            store.set(k, v);
          },
        },
        addEventListener: () => {},
        setTimeout: globalThis.setTimeout.bind(globalThis),
        clearTimeout: globalThis.clearTimeout.bind(globalThis),
      };
      (globalThis as Record<string, unknown>).document = {
        createElement: () => ({
          value: '',
          textContent: '',
          dataset: {} as Record<string, string>,
        }),
      };

      const makeClassList = (initial: string[] = []) => {
        const set = new Set<string>(initial);
        return {
          add: (...cls: string[]) => cls.forEach((c) => set.add(c)),
          remove: (...cls: string[]) => cls.forEach((c) => set.delete(c)),
          toggle: (c: string, force?: boolean) => {
            if (force === undefined) {
              if (set.has(c)) {
                set.delete(c);
                return false;
              }
              set.add(c);
              return true;
            }
            if (force) set.add(c);
            else set.delete(c);
            return force;
          },
          contains: (c: string) => set.has(c),
        };
      };
      const makeEl = (extra: Record<string, unknown> = {}) => {
        const listeners = new Map<string, Array<(ev?: unknown) => void>>();
        const attrs = new Map<string, string>();
        return {
          classList: makeClassList(),
          style: {} as Record<string, string>,
          dataset: {} as Record<string, string>,
          disabled: false,
          value: '',
          textContent: '',
          title: '',
          addEventListener: (t: string, fn: (ev?: unknown) => void) => {
            const list = listeners.get(t) ?? [];
            list.push(fn);
            listeners.set(t, list);
          },
          dispatch: (t: string, ev?: unknown) => {
            for (const fn of listeners.get(t) ?? []) fn(ev);
          },
          setAttribute: (k: string, v: string) => attrs.set(k, v),
          getAttribute: (k: string) => attrs.get(k) ?? null,
          removeAttribute: (k: string) => attrs.delete(k),
          querySelector: () => null,
          querySelectorAll: () => [],
          ...extra,
        };
      };

      const options: Array<{ value: string; textContent: string; dataset: Record<string, string> }> = [
        { value: '4', textContent: '4 (Recommended)', dataset: {} },
        { value: '6', textContent: '6', dataset: {} },
        { value: '8', textContent: '8', dataset: {} },
      ];
      const settingsVoiceLimitSelect = makeEl({
        options,
        insertBefore: (
          node: { value: string; textContent: string; dataset: Record<string, string> },
          ref: unknown
        ) => {
          const idx = options.indexOf(ref as (typeof options)[number]);
          if (idx >= 0) options.splice(idx, 0, node);
          else options.unshift(node);
        },
      });
      Object.defineProperty(settingsVoiceLimitSelect, 'firstChild', {
        get: () => options[0] ?? null,
      });
      const storyVoiceLimitMsg = makeEl({ classList: makeClassList(['hidden']) });
      const kameVoiceCount = makeEl({ classList: makeClassList(['hidden']) });

      const ctrl = new VoiceDockController(
        {
          storyCard: makeEl(),
          storyBody: makeEl(),
          storyIcon: makeEl(),
          kameBtn: makeEl(),
          kameHoldRingArc: makeEl(),
          kameMicBadge: makeEl({ classList: makeClassList(['hidden']) }),
          kameVoiceCount,
          kameHoldHint: makeEl({ classList: makeClassList(['hidden']) }),
          storyVoiceLimitMsg,
          qaPanel: makeEl({ classList: makeClassList(['hidden']) }),
          qaBadge: makeEl(),
          qaQuestion: makeEl(),
          qaAnswer: makeEl(),
          qaStatus: makeEl(),
          qaBars: makeEl({ classList: makeClassList(['hidden']) }),
          btnTypeInstead: makeEl(),
          btnGeminiSend: makeEl(),
          geminiChatInput: makeEl(),
          geminiVoiceStatus: makeEl({ classList: makeClassList(['hidden']) }),
          geminiVoiceQuestion: makeEl({ classList: makeClassList(['hidden']) }),
          geminiVoiceAnswer: makeEl(),
          btnFactAskSend: makeEl(),
          factAskInput: makeEl(),
          btnSettingsVoice: makeEl(),
          settingsVoiceGate: makeEl(),
          settingsVoiceChallenge: makeEl(),
          settingsVoiceAnswer: makeEl(),
          settingsVoiceConsent: makeEl(),
          btnUnlockVoice: makeEl(),
          settingsVoiceError: makeEl(),
          settingsVoiceLimitRow: makeEl(),
          settingsVoiceLimitSelect,
        } as unknown as VoiceDockDom,
        {
          isDiveStarted: () => true,
          isScreensaverActive: () => false,
          isGeminiEnabled: () => true,
          isGeminiDrawerOpen: () => false,
          isChatStreaming: () => false,
          getChapterKey: () => 'diver:whale',
          getSystemInstruction: () => 'ctx',
          onTapKame: () => {},
          onOpenTypeInstead: () => {},
          onOpenFactDrawerForVoice: () => {},
          onRecordChatQa: () => {},
          onSuspendStory: () => {},
          onResumeStory: () => {},
          onRecordQa: () => {},
        }
      );

      assert.deepEqual(
        options.map((o) => o.value),
        ['0', '1', '4', '6', '8']
      );
      assert.equal(settingsVoiceLimitSelect.value, '1');
      assert.equal(ctrl.isBudgetExhausted(), false);

      settingsVoiceLimitSelect.value = '0';
      settingsVoiceLimitSelect.dispatch('change');
      assert.equal(ctrl.isBudgetExhausted(), true);
      assert.equal(kameVoiceCount.textContent, '0/0');
      assert.equal(storyVoiceLimitMsg.classList.contains('hidden'), false);
      assert.equal(store.get(VOICE_QA_STORAGE_KEYS.limitPerChapter), undefined);
    } finally {
      (globalThis as Record<string, unknown>).window = prevWindow;
      (globalThis as Record<string, unknown>).document = prevDocument;
      if (prevNavigatorDesc) {
        Object.defineProperty(globalThis, 'navigator', prevNavigatorDesc);
      }
    }
  });

  it('persists spoken inputLanguage with en-US default and appends language hint to voice instruction', () => {
    const store = new Map<string, string>();
    const mockStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };
    assert.equal(loadVoiceQaSettings(mockStorage).inputLanguage, 'en-US');
    saveVoiceQaSettings(mockStorage, { enabled: true, limitPerChapter: 4, inputLanguage: 'pt-BR' });
    assert.equal(loadVoiceQaSettings(mockStorage).inputLanguage, 'pt-BR');
    store.set(VOICE_QA_STORAGE_KEYS.inputLanguage, 'invalid-lang');
    assert.equal(loadVoiceQaSettings(mockStorage).inputLanguage, 'en-US');

    const promptPt = buildVoiceSystemInstruction('BASE', 'pt-BR');
    assert.ok(promptPt.includes('Portuguese (pt-BR)'));
    const promptAuto = buildVoiceSystemInstruction('BASE', 'auto');
    assert.ok(!promptAuto.includes('transcribe and interpret their speech'));
  });

  it('skips Kame flip animation under prefers-reduced-motion (R12)', () => {
    const prevWindow = (globalThis as Record<string, unknown>).window;
    const iconClasses = new Set<string>();
    const storyArchiveIcon = {
      innerHTML: '',
      classList: {
        add: (c: string) => iconClasses.add(c),
        remove: (c: string) => iconClasses.delete(c),
        contains: (c: string) => iconClasses.has(c),
      },
    };
    try {
      (globalThis as Record<string, unknown>).window = {
        matchMedia: () => ({ matches: true }),
        setTimeout: globalThis.setTimeout.bind(globalThis),
        clearTimeout: globalThis.clearTimeout.bind(globalThis),
      };
      const hud = new HudController({ storyArchiveIcon } as unknown as ConstructorParameters<typeof HudController>[0]);
      (hud as unknown as { _flipKameToStage: (s: string) => void })._flipKameToStage('adult');
      assert.equal(iconClasses.has('is-flipping-mid'), false);
      assert.equal(hud.getKameStage(), 'adult');
      assert.ok(storyArchiveIcon.innerHTML.includes('#2f8f6a'));
    } finally {
      (globalThis as Record<string, unknown>).window = prevWindow;
    }
  });

  it('jumps backward from elder to hatchling on backward chapter jump (R12)', () => {
    assert.equal(getKameLifeStage(4, 4), 'elder');
    assert.equal(getKameLifeStage(1, 4), 'hatchling');
  });

  it('identifies the guide as Kame and never Gemini Marine Guide in system prompt (S2)', () => {
    const prompt = buildSystemInstruction({
      entityId: 'scene_whale',
      entityKind: 'scene',
      name: 'Bull Sperm Whale',
      depthLabel: 'Surface • 0 m',
      description: 'Diving sperm whale',
      interaction: 'Click to inspect',
      activeDiver: 'whale',
      currentDepthMeters: 0,
      pressureAtm: 1,
      tempC: -1.2,
      phase: 'SURFACE',
      xrayMode: false,
    });
    assert.ok(prompt.includes('Kame'));
    assert.ok(!prompt.includes('Gemini Marine Guide'));
  });

  describe('per-episode hold hint (ask-out-loud-hint-tests)', () => {
    const HINT_TEXT = 'Tap to chat · Hold to start talking';
    const FADE_MS = 260;

    function makeClassList(initial: string[] = []) {
      const set = new Set(initial);
      return {
        add: (...cls: string[]) => cls.forEach((c) => set.add(c)),
        remove: (...cls: string[]) => cls.forEach((c) => set.delete(c)),
        toggle: (c: string, force?: boolean) => {
          if (force === undefined) {
            if (set.has(c)) set.delete(c);
            else set.add(c);
          } else if (force) set.add(c);
          else set.delete(c);
        },
        contains: (c: string) => set.has(c),
      };
    }
    function makeEl(extra: Record<string, unknown> = {}) {
      const attrs = new Map<string, string>();
      return {
        classList: makeClassList(),
        dataset: {} as Record<string, string>,
        style: { setProperty: () => {} } as Record<string, unknown>,
        textContent: '',
        title: '',
        value: '',
        type: 'submit',
        disabled: false,
        checked: false,
        options: [{ value: '4' }],
        scrollLeft: 0,
        scrollWidth: 100,
        clientWidth: 100,
        setAttribute: (k: string, v: string) => attrs.set(k, v),
        getAttribute: (k: string) => attrs.get(k) ?? null,
        addEventListener: () => {},
        querySelector: () => null,
        querySelectorAll: () => [],
        getBoundingClientRect: () => ({ width: 52, height: 52 }),
        hasPointerCapture: () => false,
        releasePointerCapture: () => {},
        setPointerCapture: () => {},
        focus: () => {},
        ...extra,
      };
    }
    function makeDom(kameHoldHint: ReturnType<typeof makeEl>): VoiceDockDom {
      const hidden = () => makeEl({ classList: makeClassList(['hidden']) });
      const withHiddenChild = () => makeEl({ querySelector: () => hidden() });
      return {
        kameBtn: makeEl(),
        kameMicBadge: hidden(),
        kameHoldRingArc: makeEl(),
        kameVoiceCount: hidden(),
        kameHoldHint,
        storyCard: makeEl(),
        storyIcon: makeEl(),
        storyBody: makeEl(),
        storyVoiceLimitMsg: hidden(),
        qaPanel: hidden(),
        qaBadge: makeEl(),
        qaQuestion: makeEl(),
        qaAnswer: makeEl(),
        qaStatus: makeEl(),
        qaBars: makeEl(),
        btnTypeInstead: makeEl(),
        btnGeminiSend: withHiddenChild(),
        geminiChatInput: makeEl(),
        geminiVoiceStatus: hidden(),
        geminiVoiceQuestion: hidden(),
        geminiVoiceAnswer: makeEl(),
        geminiVoiceQuota: hidden(),
        btnFactAskSend: withHiddenChild(),
        factAskInput: makeEl(),
        factVoiceQuota: hidden(),
        btnSettingsVoice: makeEl(),
        settingsVoiceGate: makeEl(),
        settingsVoiceChallenge: makeEl(),
        settingsVoiceAnswer: makeEl(),
        settingsVoiceConsent: makeEl(),
        btnUnlockVoice: makeEl(),
        settingsVoiceError: makeEl(),
        settingsVoiceLimitRow: makeEl(),
        settingsVoiceLimitSelect: makeEl({ value: '4' }),
      } as unknown as VoiceDockDom;
    }

    /** Builds a controller on fake timers; the chapter key is read from `env.chapterKey` on every call. */
    function withHintHarness(fn: (env: {
      ctrl: VoiceDockController;
      hint: ReturnType<typeof makeEl>;
      pendingTimers: () => number;
      advance: (ms: number) => void;
      setChapter: (key: string) => void;
    }) => void) {
      let now = 0;
      let nextId = 1;
      const timers = new Map<number, { at: number; cb: () => void }>();
      const advance = (ms: number) => {
        const end = now + ms;
        for (;;) {
          let dueId = -1;
          let dueAt = Infinity;
          for (const [id, t] of timers) {
            if (t.at <= end && t.at < dueAt) {
              dueId = id;
              dueAt = t.at;
            }
          }
          if (dueId < 0) break;
          const t = timers.get(dueId)!;
          timers.delete(dueId);
          now = t.at;
          t.cb();
        }
        now = end;
      };
      const store = new Map<string, string>([
        [VOICE_QA_STORAGE_KEYS.enabled, 'true'],
        // A stale global flag from the old storage key must not suppress the per-episode hint.
        ['deepforagers.kameHoldHintShown', 'true'],
      ]);
      const prevWindow = (globalThis as Record<string, unknown>).window;
      const prevNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
      let chapterKey = 'episode:brinicle';
      try {
        (globalThis as Record<string, unknown>).window = {
          localStorage: {
            getItem: (k: string) => store.get(k) ?? null,
            setItem: (k: string, v: string) => store.set(k, v),
          },
          setTimeout: (cb: () => void, ms = 0) => {
            const id = nextId++;
            timers.set(id, { at: now + ms, cb });
            return id;
          },
          clearTimeout: (id: number) => {
            timers.delete(id);
          },
          addEventListener: () => {},
        };
        Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
        const hint = makeEl({ classList: makeClassList(['hidden']) });
        const ctrl = new VoiceDockController(makeDom(hint), {
          getSystemInstruction: () => 'SCENE',
          getChapterKey: () => chapterKey,
          isDiveStarted: () => true,
          isScreensaverActive: () => false,
          isGeminiEnabled: () => true,
          isGeminiDrawerOpen: () => false,
          isChatStreaming: () => false,
          onSuspendStory: () => {},
          onResumeStory: () => {},
          onRecordQa: () => {},
          onRecordChatQa: () => {},
          onTapKame: () => {},
          onOpenTypeInstead: () => {},
          onOpenFactDrawerForVoice: () => {},
        });
        fn({
          ctrl,
          hint,
          pendingTimers: () => timers.size,
          advance,
          setChapter: (key) => {
            chapterKey = key;
          },
        });
      } finally {
        timers.clear();
        (globalThis as Record<string, unknown>).window = prevWindow;
        if (prevNavigatorDesc) Object.defineProperty(globalThis, 'navigator', prevNavigatorDesc);
        else delete (globalThis as Record<string, unknown>).navigator;
      }
    }

    it('shows the hold hint once per episode, ignoring the old global storage flag', () => {
      withHintHarness(({ ctrl, hint, advance, setChapter }) => {
        // The constructor's syncVisibility() shows the hint for the first episode.
        assert.equal(hint.classList.contains('hidden'), false);
        assert.equal(hint.textContent, HINT_TEXT);
        advance(KAME_HOLD_HINT_MS);
        assert.equal(hint.classList.contains('is-fading'), true);
        advance(FADE_MS);
        assert.equal(hint.classList.contains('hidden'), true);

        ctrl.syncVisibility();
        assert.equal(hint.classList.contains('hidden'), true, 'not shown twice in the same episode');

        setChapter('episode:mantis_shrimp_strike');
        ctrl.syncVisibility();
        assert.equal(hint.classList.contains('hidden'), false, 'shown once for a new episode');
        advance(KAME_HOLD_HINT_MS + FADE_MS);
        assert.equal(hint.classList.contains('hidden'), true);

        setChapter('episode:brinicle');
        ctrl.syncVisibility();
        assert.equal(hint.classList.contains('hidden'), true, 'not re-shown on returning to an episode');
      });
    });

    it('resetTrip() hides an active hint and clears its timer, keeping shown episodes', () => {
      withHintHarness(({ ctrl, hint, pendingTimers, advance }) => {
        assert.equal(hint.classList.contains('hidden'), false);
        assert.ok(pendingTimers() > 0, 'hint fade timer is pending');
        ctrl.resetTrip();
        assert.equal(hint.classList.contains('hidden'), true);
        assert.equal(pendingTimers(), 0, 'hint timer cleared');
        advance(KAME_HOLD_HINT_MS + FADE_MS);
        ctrl.syncVisibility();
        assert.equal(hint.classList.contains('hidden'), true, 'episode stays marked as shown after resetTrip()');
      });
    });

    it('removes the dead holdHintShown storage key', () => {
      assert.equal('holdHintShown' in VOICE_QA_STORAGE_KEYS, false);
      assert.ok(listSources('ts').length > 0, 'scan found ts sources');
      assert.deepEqual(scanSources('ts', 'holdHintShown'), []);
    });
  });
});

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
