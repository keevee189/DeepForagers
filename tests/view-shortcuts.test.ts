import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { handleGlobalKeyDown, type KeyboardHost } from '../ts/app/keyboard.js';
import type { AtlasViewMode } from '../ts/ui/controllers/expeditionAtlas.js';

interface FakeElement {
  id: string;
  closest: (selector: string) => FakeElement | null;
  matches?: (selector: string) => boolean;
  focus: () => void;
}

interface Options {
  view?: AtlasViewMode;
  /** Whatever is open in front of the landing page. */
  open?: 'quickTour' | 'reel' | 'passport' | 'quiz' | 'guide' | 'gemini' | 'settings' | 'shortcuts' | 'menu';
  live?: boolean;
  /** What the switch does to the focus: its element ends up hidden, inside a closed native popover, or removed. */
  focusAfterSwitch?: 'visible' | 'hidden' | 'closedPopover' | 'body';
}

const body = { id: 'body', closest: () => null, focus: () => {} } as FakeElement;
const fakeDocument = { body, activeElement: body };
let savedDocument: PropertyDescriptor | undefined;

function element(id: string, hidden = false): FakeElement {
  const el: FakeElement = { id, closest: () => (hidden ? el : null), focus: () => void (fakeDocument.activeElement = el) };
  return el;
}

function press(event: Partial<KeyboardEvent> | string, options: Options = {}) {
  const { open } = options;
  const calls: string[] = [];
  let prevented = false;
  let view: AtlasViewMode = options.view ?? 'atlas';
  let shortcutsOpen = open === 'shortcuts';
  const shortcutsPopover: FakeElement = {
    id: 'shortcuts-popover',
    closest: (sel) => (sel === '[popover]' || (sel === '[popover]:not(:popover-open)' && !shortcutsOpen) ? shortcutsPopover : null),
    matches: (sel) => sel === ':popover-open' && shortcutsOpen,
    focus: () => void (fakeDocument.activeElement = shortcutsPopover),
  };
  const closeShortcutsBtn: FakeElement = {
    id: 'btn-close-shortcuts',
    closest: (sel) => shortcutsPopover.closest(sel),
    focus: () => void (fakeDocument.activeElement = closeShortcutsBtn),
  };
  if (options.focusAfterSwitch === 'closedPopover') fakeDocument.activeElement = closeShortcutsBtn;
  else if (options.focusAfterSwitch) fakeDocument.activeElement = element('focused-before');
  const host = {
    started: Boolean(options.live),
    speeds: [1],
    state: { episode: null, phase: 'surface' },
    screensaverActive: open === 'reel',
    isQuickTourOpen: () => open === 'quickTour',
    isSettingsOpen: () => open === 'settings',
    isShortcutsOpen: () => shortcutsOpen,
    setShortcutsOpen: (value: boolean) => {
      shortcutsOpen = value;
      calls.push(`shortcuts:${value}`);
    },
    isCompleteOpen: () => false,
    passportWiring: {
      // Like the real one: a quiz takes every key, the Passport lets letters through.
      handleGlobalKey: () => open === 'quiz',
      passportModal: { isOpen: () => open === 'passport' },
      setLandingMenuOpen: (value: boolean) => void calls.push(`menu:${value}`),
    },
    voiceDock: { handleKeyDown: () => false },
    overlays: {
      isGuideOpen: () => open === 'guide',
      isGeminiOpen: () => open === 'gemini',
      experienceCard: { close: () => {} },
    },
    atlas: {
      getViewMode: () => view,
      switchView: (mode: AtlasViewMode) => {
        view = mode;
        calls.push(`view:${mode}`);
        if (options.focusAfterSwitch === 'hidden') fakeDocument.activeElement = element('in-hidden-panel', true);
        if (options.focusAfterSwitch === 'body') fakeDocument.activeElement = body;
      },
    },
    dom: {
      welcomeOverlay: { classList: { contains: () => Boolean(options.live) } },
      btnViewAtlas: element('btn-view-atlas'),
      btnViewDepth: element('btn-view-depth'),
      btnViewList: element('btn-view-list'),
    },
  } as unknown as KeyboardHost;
  const init = typeof event === 'string' ? { key: event } : event;
  handleGlobalKeyDown(host, { target: null, preventDefault: () => void (prevented = true), ...init } as unknown as KeyboardEvent);
  return { calls, view, prevented, focus: fakeDocument.activeElement.id };
}

describe('A, D and I on the landing page', () => {
  beforeEach(() => {
    savedDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
    fakeDocument.activeElement = body;
    Object.defineProperty(globalThis, 'document', { value: fakeDocument, configurable: true });
  });
  afterEach(() => {
    if (savedDocument) Object.defineProperty(globalThis, 'document', savedDocument);
    else delete (globalThis as { document?: unknown }).document;
  });

  const keys = [['a', 'atlas'], ['d', 'depth'], ['i', 'list']] as const;

  it('switches between all three views, in either case, and closes the small popups', () => {
    for (const [key, target] of keys) {
      for (const [, from] of keys) {
        if (from === target) continue;
        for (const typed of [key, key.toUpperCase()]) {
          const result = press(typed, { view: from });
          assert.equal(result.view, target, `${typed} from ${from}`);
          assert.equal(result.prevented, true);
          assert.ok(result.calls.includes('menu:false'), 'closes the Explorer menu');
        }
      }
    }
    assert.deepEqual(press('d', { open: 'shortcuts' }).calls, ['shortcuts:false', 'menu:false', 'view:depth']);
  });

  it('does nothing at all for the view already open, whatever popup is open', () => {
    for (const [key, view] of keys) {
      for (const open of [undefined, 'shortcuts', 'menu'] as const) {
        const result = press(key, { view, open });
        assert.deepEqual([result.calls, result.prevented], [[], false], `${key} with ${open ?? 'nothing'} open`);
      }
    }
  });

  it('leaves blocking windows alone', () => {
    for (const open of ['quickTour', 'reel', 'passport', 'quiz', 'guide', 'gemini', 'settings'] as const) {
      for (const [key, target] of keys) {
        const view = target === 'atlas' ? 'depth' : 'atlas';
        assert.deepEqual(press(key, { view, open }).calls, [], `${key} during ${open}`);
      }
    }
  });

  it('ignores typing, browser shortcuts, held keys and a live dive', () => {
    for (const tagName of ['INPUT', 'TEXTAREA', 'SELECT']) {
      assert.deepEqual(press({ key: 'd', target: { tagName } as unknown as EventTarget }).calls, [], tagName);
    }
    for (const extra of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }, { repeat: true }]) {
      assert.deepEqual(press({ key: 'd', ...extra }).calls, [], JSON.stringify(extra));
    }
    for (const [key] of keys) assert.deepEqual(press(key, { live: true, view: 'depth' }).calls, [], `${key} in a dive`);
  });

  it('moves the focus to the new view button only when its own place is gone', () => {
    assert.equal(press('d', { focusAfterSwitch: 'hidden' }).focus, 'btn-view-depth');
    assert.equal(press('d', { open: 'shortcuts', focusAfterSwitch: 'closedPopover' }).focus, 'btn-view-depth');
    assert.equal(press('i', { focusAfterSwitch: 'body' }).focus, 'btn-view-list');
    assert.equal(press('d', { focusAfterSwitch: 'visible' }).focus, 'focused-before');
    fakeDocument.activeElement = body;
    assert.equal(press('d').focus, 'body', 'no focus before, none taken');
  });
});
