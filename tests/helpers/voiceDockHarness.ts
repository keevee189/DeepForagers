import {
  VOICE_QA_STORAGE_KEYS,
  VoiceDockController,
  type VoiceDockDom,
  type VoiceDockHooks,
} from '../../ts/voiceDock.js';

export interface MockClassList {
  add: (...cls: string[]) => void;
  remove: (...cls: string[]) => void;
  toggle: (c: string, force?: boolean) => boolean;
  contains: (c: string) => boolean;
}

export interface MockEl {
  classList: MockClassList;
  dataset: Record<string, string>;
  style: Record<string, unknown>;
  textContent: string;
  title: string;
  value: string;
  type: string;
  disabled: boolean;
  checked: boolean;
  options: Array<Record<string, unknown>>;
  scrollLeft: number;
  scrollWidth: number;
  clientWidth: number;
  setAttribute: (k: string, v: string) => void;
  getAttribute: (k: string) => string | null;
  removeAttribute: (k: string) => void;
  addEventListener: (ev: string, fn: (e: unknown) => void) => void;
  dispatch: (ev: string, eventObj?: Record<string, unknown>) => void;
  querySelector: (sel: string) => unknown;
  querySelectorAll: (sel: string) => unknown[];
  getBoundingClientRect: () => { width: number; height: number };
  hasPointerCapture: () => boolean;
  releasePointerCapture: () => void;
  setPointerCapture: () => void;
  focus: () => void;
  [key: string]: unknown;
}

export interface MakeElOptions {
  recordListeners?: boolean;
  rect?: { width: number; height: number };
  [key: string]: unknown;
}

export function makeClassList(initial: string[] = []): MockClassList {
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
}

export function makeEl(options: MakeElOptions = {}): MockEl {
  const { recordListeners = true, rect = { width: 52, height: 52 }, ...extra } = options;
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
    setAttribute: (k: string, v: string) => {
      attrs.set(k, v);
    },
    getAttribute: (k: string) => attrs.get(k) ?? null,
    removeAttribute: (k: string) => {
      attrs.delete(k);
    },
    addEventListener: recordListeners
      ? (ev: string, fn: (e: unknown) => void) => {
          const list = listeners.get(ev) ?? [];
          list.push(fn);
          listeners.set(ev, list);
        }
      : () => {},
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
    getBoundingClientRect: () => ({ width: rect.width, height: rect.height }),
    hasPointerCapture: () => false,
    releasePointerCapture: () => {},
    setPointerCapture: () => {},
    focus: () => {},
    ...extra,
  };
}

export type VoiceDockDomOverrides = Partial<Record<keyof VoiceDockDom, unknown>>;

export function makeDom(overrides: VoiceDockDomOverrides = {}): VoiceDockDom {
  const hidden = () => makeEl({ classList: makeClassList(['hidden']) });
  const withHiddenChild = () => makeEl({ querySelector: () => hidden() });
  return {
    kameBtn: makeEl(),
    kameMicBadge: hidden(),
    kameHoldRingArc: makeEl(),
    kameVoiceCount: hidden(),
    kameHoldHint: hidden(),
    storyCard: makeEl(),
    storyIcon: makeEl(),
    storyBody: makeEl(),
    storyVoiceLimitMsg: hidden(),
    voiceOffCard: makeEl(),
    qaPanel: hidden(),
    qaBadge: makeEl(),
    qaQuestion: makeEl(),
    qaAnswer: makeEl(),
    qaStatus: makeEl(),
    qaBars: makeEl(),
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
    settingsVoiceGate: hidden(),
    settingsVoiceChallenge: makeEl(),
    settingsVoiceAnswer: makeEl(),
    settingsVoiceConsent: makeEl(),
    btnUnlockVoice: makeEl(),
    settingsVoiceError: hidden(),
    settingsVoiceLimitRow: hidden(),
    settingsVoiceLimitSelect: makeEl({ value: '4' }),
    ...overrides,
  } as unknown as VoiceDockDom;
}

export interface VoiceDockHarnessOptions {
  search?: string;
  viewport?: { innerWidth: number; innerHeight: number };
  limit?: number;
  chapterKey?: string;
  initialStorage?: ReadonlyArray<[string, string]>;
  dom?: VoiceDockDomOverrides;
  hooks?: Partial<VoiceDockHooks>;
  fakeTimers?: boolean;
}

export interface VoiceDockHarnessEnv {
  ctrl: VoiceDockController;
  dom: Record<keyof VoiceDockDom, MockEl>;
  store: Map<string, string>;
  pendingTimers: () => number;
  advance: (ms: number) => void;
  setChapter: (key: string) => void;
}

/**
 * Runs `fn` with a fresh `VoiceDockController`, stubbed `window`/`navigator` (restored by value
 * in `finally`), in-memory `localStorage`, and optional deterministic fake timers.
 */
export function withVoiceDockHarness<T>(
  options: VoiceDockHarnessOptions,
  fn: (env: VoiceDockHarnessEnv) => T
): T {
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

  const store = new Map<string, string>(
    options.initialStorage ?? [[VOICE_QA_STORAGE_KEYS.enabled, 'true']]
  );
  if (options.limit !== undefined) {
    store.set(VOICE_QA_STORAGE_KEYS.limitPerChapter, String(options.limit));
  }

  const prevWindow = (globalThis as Record<string, unknown>).window;
  const prevNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  let chapterKey = options.chapterKey ?? 'episode:brinicle';
  const useFakeTimers = options.fakeTimers !== false;

  const win: Record<string, unknown> = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    },
    setTimeout: useFakeTimers
      ? (cb: () => void, ms = 0) => {
          const id = nextId++;
          timers.set(id, { at: now + ms, cb });
          return id;
        }
      : globalThis.setTimeout.bind(globalThis),
    clearTimeout: useFakeTimers
      ? (id: number) => {
          timers.delete(id);
        }
      : globalThis.clearTimeout.bind(globalThis),
    addEventListener: () => {},
  };
  if (options.viewport) Object.assign(win, options.viewport);
  if (options.search !== undefined) {
    win.location = { search: options.search };
  }

  const restore = () => {
    timers.clear();
    (globalThis as Record<string, unknown>).window = prevWindow;
    if (prevNavigatorDesc) {
      Object.defineProperty(globalThis, 'navigator', prevNavigatorDesc);
    } else {
      delete (globalThis as Record<string, unknown>).navigator;
    }
  };

  try {
    (globalThis as Record<string, unknown>).window = win;
    Object.defineProperty(globalThis, 'navigator', {
      value: { onLine: true },
      configurable: true,
    });

    const dom = makeDom(options.dom);
    const ctrl = new VoiceDockController(dom, {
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
      onOpenFactDrawerForVoice: () => {},
      ...options.hooks,
    });

    const result = fn({
      ctrl,
      dom: dom as unknown as Record<keyof VoiceDockDom, MockEl>,
      store,
      pendingTimers: () => timers.size,
      advance,
      setChapter: (key) => {
        chapterKey = key;
      },
    });

    if (result && typeof (result as unknown as PromiseLike<unknown>).then === 'function') {
      return (result as unknown as Promise<unknown>).finally(restore) as T;
    }
    restore();
    return result;
  } catch (err) {
    restore();
    throw err;
  }
}
