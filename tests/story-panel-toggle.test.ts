import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { handleGlobalKeyDown, type KeyboardHost } from '../ts/app/keyboard.js';
import { applyStoryPanel, initSavedSettings, persistUserSettings, syncStoryPanelToScreen, type SettingsHost } from '../ts/app/settings.js';
import { USER_SETTINGS_STORAGE_KEY, parseUserSettings } from '../ts/chatContext.js';
import { HudController } from '../ts/ui/controllers/hud.js';
import { measureHudLayout } from '../ts/ui/controllers/hudLayout.js';
import { makeClassList, makeEl, withVoiceDockHarness, type MockEl } from './helpers/voiceDockHarness.js';

const GLOBALS = ['window', 'document', 'getComputedStyle'] as const;
let saved: Array<[string, PropertyDescriptor | undefined]> = [];
let timers: Array<{ ms: number; cb: () => void }> = [];
let storage: Map<string, string>;

function setGlobal(name: string, value: unknown): void {
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
}

function setViewport(innerWidth: number, innerHeight: number): void {
  Object.assign((globalThis as unknown as { window: object }).window, { innerWidth, innerHeight });
}

beforeEach(() => {
  saved = GLOBALS.map((n) => [n, Object.getOwnPropertyDescriptor(globalThis, n)]);
  timers = [];
  storage = new Map();
  setGlobal('window', {
    innerWidth: 1280,
    innerHeight: 800,
    setTimeout: (cb: () => void, ms: number) => timers.push({ cb, ms }),
    clearTimeout: (id: number) => {
      if (timers[id - 1]) timers[id - 1]!.cb = () => {};
    },
    localStorage: {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => void storage.set(k, v),
    },
  });
  setGlobal('document', { documentElement: null });
  setGlobal('getComputedStyle', () => ({ display: 'block', visibility: 'visible', opacity: '1' }));
});

afterEach(() => {
  for (const [name, desc] of saved) {
    if (desc) Object.defineProperty(globalThis, name, desc);
    else delete (globalThis as Record<string, unknown>)[name];
  }
});

/** Fake `#app` that answers `querySelectorAll` from a selector → rect map. */
function makeRoot(classes: string[], hidden: string[] = []): ParentNode {
  const rects: Record<string, [number, number, number, number]> = {
    '.top-bar': [0, 0, 1280, 60],
    '.story-card': [130, 660, 1020, 126],
    '#btn-story-archive': [1212, 732, 52, 52],
    '.chapter-toast.is-visible': [1080, 741, 120, 34],
    '#voice-qa-panel:not(.hidden)': [253, 610, 947, 94],
  };
  return {
    classList: makeClassList(classes),
    querySelectorAll: (sel: string) => {
      const r = rects[sel];
      if (!r || hidden.includes(sel)) return [];
      const [left, top, width, height] = r;
      return [{ id: /^#([\w-]+)/.exec(sel)?.[1] ?? '', parentElement: null, getBoundingClientRect: () => ({ left, top, width, height, bottom: top + height }) }];
    },
  } as unknown as ParentNode;
}

describe('Story Panel off: HUD clearance', () => {
  it('uses the story card when on, and a 24 px inset plus Kame, title and conversation obstacles when off', () => {
    const on = measureHudLayout(makeRoot([]));
    assert.equal(on.bottomInset, 140);
    assert.deepEqual(on.obstacles.map((o) => o.x), [130]);

    const off = measureHudLayout(makeRoot(['story-panel-off']));
    assert.equal(off.topInset, on.topInset, 'top measurement must not change');
    assert.equal(off.bottomInset, 24);
    assert.deepEqual(off.obstacles.map((o) => o.x), [1212, 1080, 253]);
  });

  it('leaves landscape phones on their own rules', () => {
    setViewport(844, 390);
    assert.deepEqual(measureHudLayout(makeRoot(['story-panel-off'])), measureHudLayout(makeRoot([])));
  });

  it('names the open conversation panel, so labels can hide beside it (quick-fixes-20261224)', () => {
    setViewport(844, 390);
    const panel = { x: 253, y: 610, w: 947, h: 94 };
    const open = measureHudLayout(makeRoot([]));
    assert.deepEqual(open.voicePanel, panel);
    assert.ok(open.obstacles.some((o) => o.x === panel.x && o.w === panel.w), 'it stays an obstacle too');
    assert.equal(measureHudLayout(makeRoot([], ['#voice-qa-panel:not(.hidden)'])).voicePanel, undefined, 'closed');
  });
});

interface HudFixture {
  hud: HudController;
  app: MockEl;
  toast: MockEl;
  steps: MockEl[];
  showTitle: (key: string, label: string) => void;
}

function makeHud(classes: string[]): HudFixture {
  const app = makeEl({ classList: makeClassList(classes) });
  const toast = makeEl();
  const steps = [makeEl(), makeEl(), makeEl(), makeEl()];
  const dom = {
    appRoot: app,
    chapterToast: toast,
    phaseSteps: steps,
    welcomeOverlay: makeEl({ classList: makeClassList(['hidden']) }),
  };
  const hud = new HudController(dom as unknown as ConstructorParameters<typeof HudController>[0]);
  const showTitle = (key: string, label: string): void =>
    (hud as unknown as { _syncChapterToast(k: string, l: string): void })._syncChapterToast(key, label);
  return { hud, app, toast, steps, showTitle };
}

describe('Story Panel off: chapter title and chapter-name focus', () => {
  it('shows the title for 4 s only while the panel is off', () => {
    const on = makeHud([]);
    on.showTitle('ep:x:1', 'Hollow Ice Chimney');
    assert.equal(on.toast.classList.contains('is-visible'), false);

    const off = makeHud(['story-panel-off']);
    off.showTitle('ep:x:1', 'Hollow Ice Chimney');
    assert.equal(off.toast.textContent, 'Hollow Ice Chimney');
    assert.equal(off.toast.classList.contains('is-visible'), true);
    assert.equal(timers.at(-1)!.ms, 4000);
    timers.at(-1)!.cb();
    assert.equal(off.toast.classList.contains('is-visible'), false);
  });

  it('hides the title at once when the panel comes back (chapter circle remains focusable)', () => {
    const f = makeHud(['story-panel-off']);
    f.hud.syncStoryPanel();
    f.showTitle('ep:x:1', 'Hollow Ice Chimney');

    f.app.classList.remove('story-panel-off');
    f.hud.syncStoryPanel();
    assert.equal(f.toast.classList.contains('is-visible'), false);
  });

  it('peekChapterToast({ hold: false }) shows the current title for 4 s when panel is off and ignores panel-on', () => {
    const on = makeHud([]);
    on.showTitle('ep:x:1', 'Hollow Ice Chimney');
    on.hud.peekChapterToast({ hold: false });
    assert.equal(on.toast.classList.contains('is-visible'), false);

    const off = makeHud(['story-panel-off']);
    off.showTitle('ep:x:1', 'Hollow Ice Chimney');
    timers.at(-1)!.cb();
    assert.equal(off.toast.classList.contains('is-visible'), false);

    const beforeCount = timers.length;
    off.hud.peekChapterToast({ hold: false });
    assert.equal(off.toast.textContent, 'Hollow Ice Chimney');
    assert.equal(off.toast.classList.contains('is-visible'), true);
    assert.equal(timers.length, beforeCount + 1);
    assert.equal(timers.at(-1)!.ms, 4000);
    timers.at(-1)!.cb();
    assert.equal(off.toast.classList.contains('is-visible'), false);
  });

  it('peekChapterToast({ hold: true }) holds the title with no timer until releaseChapterToastHold()', () => {
    const off = makeHud(['story-panel-off']);
    off.showTitle('ep:x:1', 'Hollow Ice Chimney');
    timers.at(-1)!.cb();

    const beforeCount = timers.length;
    off.hud.peekChapterToast({ hold: true });
    assert.equal(off.toast.textContent, 'Hollow Ice Chimney');
    assert.equal(off.toast.classList.contains('is-visible'), true);
    assert.equal(timers.length, beforeCount, 'hover hold must not schedule an auto-hide timer');

    off.hud.releaseChapterToastHold();
    assert.equal(off.toast.classList.contains('is-visible'), false);
  });

  it('updates the chapter title in place while hover-held without starting a hide timer', () => {
    const off = makeHud(['story-panel-off']);
    off.showTitle('ep:x:1', 'Hollow Ice Chimney');
    timers.at(-1)!.cb();

    off.hud.peekChapterToast({ hold: true });
    const beforeCount = timers.length;
    off.showTitle('ep:x:2', 'Abyssal Bloom');
    assert.equal(off.toast.textContent, 'Abyssal Bloom');
    assert.equal(off.toast.classList.contains('is-visible'), true);
    assert.equal(timers.length, beforeCount, 'chapter change while hovering stays held');

    off.hud.releaseChapterToastHold();
    assert.equal(off.toast.classList.contains('is-visible'), false);
  });
});

describe('Story Panel off: card height lock', () => {
  const holdKame = (isOff: () => boolean, after?: (card: MockEl, sync: () => void) => void): unknown =>
    withVoiceDockHarness(
      { search: '?test=true&mockVoice=1', dom: { storyCard: makeEl({ offsetHeight: 126 }) }, hooks: { isStoryPanelOff: isOff } },
      ({ ctrl, dom, advance }) => {
        dom.kameBtn.dispatch('pointerdown');
        advance(600);
        const minHeight = dom.storyCard.style.minHeight;
        after?.(dom.storyCard, () => ctrl.syncStoryPanel());
        ctrl.cancelActiveTurn();
        return minHeight;
      }
    );

  it('holds the card height only while the panel is on', () => {
    assert.equal(holdKame(() => false), '126px');
    assert.equal(holdKame(() => true), undefined);
  });

  it('releases a held height when the panel is switched off mid-conversation', () => {
    let off = false;
    holdKame(() => off, (card, sync) => {
      sync();
      assert.equal(card.style.minHeight, '126px', 'still on: keep the height');
      off = true;
      sync();
      assert.equal(card.style.minHeight, '');
    });
  });
});

describe('Story Panel off: two-line answer', () => {
  const scrollTopWhileAnswering = (off: boolean, viewport?: { innerWidth: number; innerHeight: number }): number =>
    withVoiceDockHarness(
      { search: '?test=true&mockVoice=1', hooks: { isStoryPanelOff: () => off }, viewport },
      ({ ctrl, dom }) => {
        const answer = Object.assign(dom.qaAnswer, { scrollTop: 0, scrollHeight: 120 });
        const internal = ctrl as unknown as { phase: string; activeMode: string; outputTranscript: string; renderState(): void };
        Object.assign(internal, { phase: 'answering', activeMode: 'dock', outputTranscript: 'He uses his whiskers to hunt.' });
        internal.renderState();
        assert.equal(answer.textContent, 'He uses his whiskers to hunt.');
        return answer.scrollTop;
      }
    ) as number;

  it('scrolls up to the newest line only while the panel is off', () => {
    assert.equal(scrollTopWhileAnswering(true), 120);
    assert.equal(scrollTopWhileAnswering(false), 0);
  });

  it('changes nothing on a sideways phone, which has no Story Panel (story-panel-off-landscape-guard)', () => {
    assert.equal(scrollTopWhileAnswering(true, { innerWidth: 844, innerHeight: 390 }), 0);
  });
});

describe('Listening prompt', () => {
  it('invites a question, then shows the words being spoken', () => {
    withVoiceDockHarness({ search: '?test=true&mockVoice=1' }, ({ ctrl, dom }) => {
      const internal = ctrl as unknown as { phase: string; activeMode: string; inputTranscript: string; renderState(): void };
      Object.assign(internal, { phase: 'listening', activeMode: 'dock' });
      internal.renderState();
      assert.equal(dom.qaQuestion.textContent, 'Ask me! What do you want to know? 🙂');
      internal.inputTranscript = 'Why is it so dark?';
      internal.renderState();
      assert.equal(dom.qaQuestion.textContent, 'Why is it so dark?');
    });
  });
});

describe('Story Panel off: stop hint', () => {
  const hintAfterStart = (off: boolean): string[] => {
    const seen: string[] = [];
    withVoiceDockHarness({ search: '?test=true&mockVoice=1', hooks: { isStoryPanelOff: () => off } }, ({ ctrl, dom, advance }) => {
      const note = (): void => void seen.push(dom.kameHoldHint.classList.contains('hidden') ? '' : dom.kameHoldHint.textContent);
      dom.kameBtn.dispatch('pointerdown');
      advance(600);
      dom.kameBtn.dispatch('pointerup');
      note();
      advance(3300);
      note();
      ctrl.cancelActiveTurn();
    });
    return seen;
  };

  it('shows for 3 s when a conversation starts, only while the panel is off', () => {
    assert.deepEqual(hintAfterStart(true), ['Tap Kame or press Esc to stop', '']);
    assert.deepEqual(hintAfterStart(false), ['', '']);
  });
});

describe('Shift+K: talk to Kame', () => {
  const key = (k: string, shiftKey: boolean): KeyboardEvent =>
    ({ key: k, shiftKey, ctrlKey: false, metaKey: false, altKey: false, repeat: false, preventDefault: () => {} }) as unknown as KeyboardEvent;

  it('starts on the press, survives the release, and stops on the next press', () => {
    let taps = 0;
    withVoiceDockHarness({ search: '?test=true&mockVoice=1', hooks: { onTapKame: () => void (taps += 1) } }, ({ ctrl }) => {
      assert.equal(ctrl.handleKeyDown(key('K', true)), true);
      assert.equal(ctrl.isActive(), true, 'talking without a hold');
      ctrl.handleKeyUp(key('K', true));
      assert.equal(ctrl.isActive(), true);
      ctrl.handleKeyDown(key('K', true));
      assert.equal(ctrl.isActive(), false);
      ctrl.handleKeyUp(key('K', true));
      assert.equal(taps, 0, 'never opens the chat');

      // Caps Lock sends "K" without Shift: still the plain tap.
      ctrl.handleKeyDown(key('K', false));
      ctrl.handleKeyUp(key('K', false));
      assert.equal(taps, 1);
      assert.equal(ctrl.isActive(), false);
    });
  });

  it('shows a 3 s reminder instead while voice is not unlocked', () => {
    let taps = 0;
    withVoiceDockHarness({ initialStorage: [], hooks: { onTapKame: () => void (taps += 1) } }, ({ ctrl, dom, advance }) => {
      const shown = (): boolean => dom.voiceOffCard.classList.contains('is-visible');
      assert.equal(ctrl.handleKeyDown(key('K', true)), true);
      ctrl.handleKeyUp(key('K', true));
      assert.equal(shown(), true);
      assert.equal(ctrl.isActive(), false);
      advance(2000);
      ctrl.handleKeyDown(key('K', true)); // pressing again restarts the 3 s
      advance(2900);
      assert.equal(shown(), true);
      advance(100);
      assert.equal(shown(), false);
      assert.equal(taps, 0, 'does not open the chat');
    });
  });

  it('takes the reminder away at once on leaving the screen and on a new trip', () => {
    for (const leave of ['cancelActiveTurn', 'resetTrip'] as const) {
      withVoiceDockHarness({ initialStorage: [] }, ({ ctrl, dom, advance }) => {
        const shown = (): boolean => dom.voiceOffCard.classList.contains('is-visible');
        ctrl.handleKeyDown(key('K', true));
        ctrl.handleKeyUp(key('K', true));
        assert.equal(shown(), true);
        advance(2000);
        ctrl[leave]();
        assert.equal(shown(), false, leave);
        ctrl.handleKeyDown(key('K', true)); // the old timer is gone too: the new reminder gets its full 3 s
        advance(2000);
        assert.equal(shown(), true);
        advance(1000);
        assert.equal(shown(), false);
      });
    }
  });
});

describe('Shift+K when talking is not possible', () => {
  const press = { key: 'K', shiftKey: true, ctrlKey: false, metaKey: false, altKey: false, repeat: false, preventDefault: () => {} } as unknown as KeyboardEvent;

  it('shows the limit notice instead of starting at the voice limit', () => {
    let taps = 0;
    withVoiceDockHarness(
      { limit: 0, dom: { storyVoiceLimitMsg: makeEl({ classList: makeClassList(['hidden']) }) }, hooks: { onTapKame: () => void (taps += 1) } },
      ({ ctrl, dom }) => {
        assert.equal(ctrl.isBudgetExhausted(), true);
        assert.equal(dom.storyVoiceLimitMsg.classList.contains('is-pulsing'), false);
        ctrl.handleKeyDown(press);
        ctrl.handleKeyUp(press);
        assert.equal(ctrl.isActive(), false);
        assert.equal(dom.storyVoiceLimitMsg.classList.contains('is-pulsing'), true);
        assert.equal(taps, 0);
      }
    );
  });

  it('acts like plain K while the microphone is blocked', () => {
    let taps = 0;
    withVoiceDockHarness({ search: '?test=true&mockVoice=1', hooks: { onTapKame: () => void (taps += 1) } }, ({ ctrl, dom }) => {
      (ctrl as unknown as { micDenied: boolean }).micDenied = true;
      ctrl.handleKeyDown(press);
      ctrl.handleKeyUp(press);
      assert.equal(ctrl.isActive(), false);
      assert.equal(dom.voiceOffCard.classList.contains('is-visible'), false);
      assert.equal(taps, 1, 'opens the chat');
    });
  });
});

describe('B shortcut', () => {
  const clicksAfter = (host: { started?: boolean; cinemaMode?: boolean } = {}, event: Partial<KeyboardEvent> = {}): number => {
    let clicks = 0;
    const no = (): boolean => false;
    const fake = {
      started: true,
      cinemaMode: false,
      screensaverActive: false,
      isQuickTourOpen: no,
      isSettingsOpen: no,
      isShortcutsOpen: no,
      isCompleteOpen: no,
      passportWiring: { handleGlobalKey: no },
      voiceDock: { handleKeyDown: no },
      overlays: { isGuideOpen: no, isGeminiOpen: no, experienceCard: { close: no, isOpen: no } },
      dom: { welcomeOverlay: makeEl({ classList: makeClassList(['hidden']) }), btnStoryPanel: { click: () => void (clicks += 1) } },
      ...host,
    } as unknown as KeyboardHost;
    handleGlobalKeyDown(fake, { key: 'b', target: null, preventDefault: () => {}, ...event } as unknown as KeyboardEvent);
    return clicks;
  };

  it('toggles the panel, and never changes the saved choice where nothing would show', () => {
    assert.equal(clicksAfter(), 1);
    assert.equal(clicksAfter({ cinemaMode: true }), 0, 'Cinema Mode');
    assert.equal(clicksAfter({ started: false }), 0, 'before the dive starts');
    for (const event of [{ repeat: true }, { ctrlKey: true }, { metaKey: true }, { altKey: true }]) {
      assert.equal(clicksAfter({}, event), 0, JSON.stringify(event));
    }
    assert.equal(clicksAfter({}, { target: { tagName: 'INPUT' } as unknown as EventTarget }), 0, 'while typing');
    setViewport(844, 390);
    assert.equal(clicksAfter(), 0, 'landscape phone');
  });
});

describe('Story Panel switch', () => {
  it('applies the class, button state, and saves only when asked (gear dot ignores panel)', () => {
    const els = { appRoot: makeEl(), btnStoryPanel: makeEl(), btnSettings: makeEl() };
    let notified = 0;
    const host = {
      dom: els,
      audio: { enabled: true },
      narrator: { enabled: true },
      state: { xrayMode: true },
      speedMultiplier: 1,
      storyPanel: true,
      onStoryPanelChange: () => void (notified += 1),
      markDirty: () => {},
    } as unknown as SettingsHost;

    applyStoryPanel(host, false, false);
    assert.equal(storage.size, 0);
    assert.equal(els.appRoot.classList.contains('story-panel-off'), true);
    assert.equal(els.btnStoryPanel.getAttribute('aria-pressed'), 'false');
    assert.equal(els.btnStoryPanel.classList.contains('active-toggle'), false);
    assert.equal(els.btnSettings.classList.contains('has-custom-state'), false);

    persistUserSettings(host);
    assert.equal(parseUserSettings(storage.get(USER_SETTINGS_STORAGE_KEY)).storyPanel, false);

    applyStoryPanel(host, true, true);
    assert.equal(els.appRoot.classList.contains('story-panel-off'), false);
    assert.equal(els.btnStoryPanel.getAttribute('aria-pressed'), 'true');
    assert.equal(els.btnStoryPanel.classList.contains('active-toggle'), true);
    assert.equal(els.btnSettings.classList.contains('has-custom-state'), false);
    assert.equal(parseUserSettings(storage.get(USER_SETTINGS_STORAGE_KEY)).storyPanel, true);
    assert.equal(notified, 2);
  });

  it('buildChapterRingArcs renders done, active, and todo segments for any chapter count', async () => {
    const { buildChapterRingArcs } = await import('../ts/ui/controllers/hud.js');
    const four = buildChapterRingArcs(4, 1, false);
    assert.equal((four.match(/chapter-arc-done/g) ?? []).length, 1);
    assert.equal((four.match(/chapter-arc-active/g) ?? []).length, 1);
    assert.equal((four.match(/chapter-arc-todo/g) ?? []).length, 2);

    const fiveDone = buildChapterRingArcs(5, 4, true);
    assert.equal((fiveDone.match(/chapter-arc-done/g) ?? []).length, 5);
    assert.equal((fiveDone.match(/chapter-arc-todo/g) ?? []).length, 0);

    const one = buildChapterRingArcs(1, 0, false);
    assert.ok(one.includes('<circle class="chapter-arc-active"'));
  });

  /** A page load on the current screen; `saved()` reads back what is stored. */
  const load = (): SettingsHost => {
    const el = new Proxy({}, { get: (t: Record<string, MockEl>, k: string) => (t[k] ??= makeEl()) });
    const host = {
      dom: Object.assign(el, { speedSegBtns: [] }),
      audio: { enabled: true, setEnabled: () => {} },
      narrator: { enabled: true, setEnabled: () => {}, setLiveCaptionsEnabled: () => {} },
      state: { xrayMode: true },
      speeds: [0.5, 1, 1.5, 2],
      speedMultiplier: 1,
      storyPanel: true,
      markDirty: () => {},
    } as unknown as SettingsHost;
    initSavedSettings(host);
    return host;
  };
  const gearDot = (host: SettingsHost): boolean => host.dom.btnSettings.classList.contains('has-custom-state');

  it('starts hidden on all screens by default, and ignores an old saved "on" only on phones', () => {
    for (const old of [null, '{broken']) {
      if (old) storage.set(USER_SETTINGS_STORAGE_KEY, old);
      else storage.delete(USER_SETTINGS_STORAGE_KEY);
      for (const [w, h] of [[390, 844], [844, 390], [768, 1024], [1280, 800]] as const) {
        setViewport(w, h);
        const host = load();
        assert.equal(host.storyPanel, false, `${w}x${h}, saved ${old}`);
        assert.equal(gearDot(host), false, `${w}x${h}: the start is no custom setting`);
      }
    }
    storage.set(USER_SETTINGS_STORAGE_KEY, JSON.stringify({ storyPanel: true }));
    for (const [w, h, on] of [[390, 844, false], [844, 390, false], [768, 1024, true], [1280, 800, true]] as const) {
      setViewport(w, h);
      const host = load();
      assert.equal(host.storyPanel, on, `${w}x${h}, saved storyPanel:true`);
      assert.equal(gearDot(host), false, `${w}x${h}: gear dot ignores Story Panel`);
    }
  });

  it('keeps one choice for phones and one for larger screens, also when the window changes size (phone-view)', () => {
    setViewport(390, 844);
    const host = load();
    persistUserSettings(host);
    assert.deepEqual([parseUserSettings(storage.get(USER_SETTINGS_STORAGE_KEY)).storyPanel, parseUserSettings(storage.get(USER_SETTINGS_STORAGE_KEY)).storyPanelPhone], [false, undefined], 'saving another setting makes no choice');

    applyStoryPanel(host, true, true);
    assert.equal(gearDot(host), false, 'gear dot no longer counts the Story Panel');
    setViewport(844, 390);
    syncStoryPanelToScreen(host);
    assert.equal(host.storyPanel, true, 'turning the phone keeps the phone choice');

    setViewport(1280, 800);
    syncStoryPanelToScreen(host);
    applyStoryPanel(host, true, true);
    setViewport(390, 844);
    syncStoryPanelToScreen(host);
    applyStoryPanel(host, false, true);
    assert.equal(load().storyPanel, false, 'the phone choice survives a reload');
    setViewport(1280, 800);
    assert.equal(load().storyPanel, true, 'and so does the desktop one');
  });
});
