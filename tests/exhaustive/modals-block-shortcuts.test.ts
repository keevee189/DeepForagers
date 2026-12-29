import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { handleGlobalKeyDown, type KeyboardHost } from '../../ts/app/keyboard.js';

type Modal = 'tour' | 'passport' | 'guide' | 'complete' | 'settings' | 'shortcuts' | 'fact' | 'chat';

const GLOBALS = ['window', 'document'] as const;
const body = { id: 'body', tagName: 'BODY', classList: { contains: () => false }, closest: () => null, focus: () => {} };
let saved: Array<[string, PropertyDescriptor | undefined]> = [];

const STORY_KEYS = [
  ' ', 's', 'x', 'm', 'n', 'f', 'r', 'h', 'b', 'q', 'p', 'k', ',', '?', '1', '2', '3', '4', '[', ']', 'ArrowLeft', 'ArrowRight',
];
/** `T` belongs to the fact card and the Kame chat, the up and down arrows to Settings: they do nothing without them. */
const PANEL_KEYS = ['t', 'ArrowUp', 'ArrowDown'];
const ATLAS_KEYS = ['/', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', 'a', 'd', 'i', 'v', 'q', 'p', '?'];

/** These close only with their X or their own button. */
const FULL_SCREEN: readonly Modal[] = ['tour', 'passport', 'guide', 'complete'];
/** `Esc` closes these: what it asks the app to do. */
const ESC_CLOSES = { settings: 'settings', shortcuts: 'shortcuts', fact: 'close fact', chat: 'close chat' } as const;
const MODALS: readonly Modal[] = [...FULL_SCREEN, 'settings', 'shortcuts', 'fact', 'chat'];

/** Presses one key and returns what the app was asked to do. */
function press(key: string, where: 'episode' | 'atlas', open: Modal | null): string[] {
  const calls: string[] = [];
  const log = (name: string) => () => void calls.push(name);
  const button = (name: string) => ({ click: log(name), focus: () => {} });
  const host = {
    started: where === 'episode',
    screensaverActive: false,
    cinemaMode: false,
    geminiEnabled: true,
    escLockUntilMs: 0,
    speeds: [1, 2],
    speedIdx: 0,
    state: { episode: { chapter: 1 }, phase: 'IDLE' },
    isQuickTourOpen: () => open === 'tour',
    closeQuickTour: log('close tour'),
    prevQuickTourSlide: log('slide'),
    nextQuickTourSlide: log('slide'),
    closeExperienceModals: log('close complete'),
    shrinkScenePanel: () => false,
    returnToLandingHome: log('home'),
    isSettingsOpen: () => open === 'settings',
    isShortcutsOpen: () => open === 'shortcuts',
    isCompleteOpen: () => open === 'complete',
    setSettingsOpen: (value: boolean) => {
      if (value !== (open === 'settings') && calls.length === 0) calls.push('settings');
    },
    setShortcutsOpen: (value: boolean) => {
      if (value !== (open === 'shortcuts')) calls.push('shortcuts');
    },
    setCinemaMode: () => {
      calls.length = 0;
      calls.push('cinema');
    },
    openQuickTour: () => {
      calls.length = 0;
      calls.push('tour');
    },
    startScreensaver: log('highlights'),
    moveSettingsRowFocus: log('row'),
    setSpeed: log('speed'),
    replayCurrentExperience: log('replay'),
    seekExperienceStep: log('chapter'),
    cycleEpisode: log('episode'),
    cycleDiver: log('diver'),
    voiceDock: {
      isActive: () => false,
      handleKeyDown: (e: KeyboardEvent) => {
        if (e.key !== 'k') return false;
        calls.push('kame');
        return true;
      },
    },
    passportWiring: {
      // Like the real one: the open Passport turns its pages, `P` opens and closes it in an episode, other keys go on.
      handleGlobalKey: (e: KeyboardEvent, inAtlas: boolean) => {
        if (open === 'passport' && (e.key === 'Escape' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
          calls.push(e.key === 'Escape' ? 'close passport' : 'page');
          return true;
        }
        if (inAtlas || e.key !== 'p') return false;
        calls.push('passport');
        return true;
      },
      passportModal: { isOpen: () => open === 'passport' },
      openPassport: log('passport'),
      setExplorerMenuOpen: () => {},
      setLandingMenuOpen: () => {},
    },
    overlays: {
      experienceCard: { isOpen: () => false, close: () => {} },
      isGuideOpen: () => open === 'guide',
      isMeetKameOpen: () => false,
      isStartOverConfirmOpen: () => false,
      isFactOpen: () => open === 'fact',
      isGeminiOpen: () => open === 'chat',
      isGeminiExpanded: () => false,
      setGeminiExpanded: () => {
        if (calls.length === 0) calls.push('chat size');
      },
      openGeminiDrawer: log('chat'),
      closeFactPopup: log('close fact'),
      closeGeminiDrawer: log('close chat'),
    },
    atlas: {
      getViewMode: () => 'none',
      switchView: log('view'),
      focusSearch: log('search'),
      handleAtlasKey: () => {
        calls.push('pin');
        return true;
      },
    },
    dom: {
      geminiChatForm: { classList: { contains: () => false } },
      geminiChatInput: { disabled: false },
      welcomeOverlay: { classList: { contains: () => where === 'episode' } },
      guideOverlay: { classList: { contains: () => open !== 'guide' } },
      liveProfileSwitcher: { classList: { contains: () => false } },
      settingsPopover: { contains: () => false },
      atlasMarkerLayer: { contains: () => false },
      speedSegBtns: [],
      btnPlayPause: button('btnPlayPause'),
      btnXray: button('btnXray'),
      btnSound: button('btnSound'),
      btnNarrator: button('btnNarrator'),
      btnGuide: button('btnGuide'),
      btnCloseGuide: button('btnCloseGuide'),
      btnStoryPanel: button('btnStoryPanel'),
      btnViewAtlas: button('btnViewAtlas'),
      btnViewDepth: button('btnViewDepth'),
      btnViewList: button('btnViewList'),
    },
  } as unknown as KeyboardHost;
  handleGlobalKeyDown(host, {
    key,
    code: key === ' ' ? 'Space' : '',
    target: body,
    preventDefault: () => {},
  } as unknown as KeyboardEvent);
  return calls;
}

describe('App shortcuts while a modal is open', () => {
  beforeEach(() => {
    saved = GLOBALS.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    Object.defineProperty(globalThis, 'window', { value: { innerWidth: 1280, innerHeight: 800 }, configurable: true });
    Object.defineProperty(globalThis, 'document', { value: { body, activeElement: body }, configurable: true });
  });
  afterEach(() => {
    for (const [name, desc] of saved) {
      if (desc) Object.defineProperty(globalThis, name, desc);
      else delete (globalThis as Record<string, unknown>)[name];
    }
  });

  it('every shortcut works while nothing is open', () => {
    for (const key of STORY_KEYS) assert.equal(press(key, 'episode', null).length, 1, `"${key}" in an episode`);
    for (const key of ATLAS_KEYS) assert.equal(press(key, 'atlas', null).length, 1, `"${key}" on the Atlas`);
  });

  for (const modal of MODALS) {
    it(`${modal}: no shortcut works in an episode, not even the modal's own`, () => {
      assert.deepEqual([...STORY_KEYS, ...PANEL_KEYS].filter((key) => press(key, 'episode', modal).length > 0), []);
    });
  }

  for (const modal of FULL_SCREEN) {
    it(`${modal}: Esc does nothing`, () => assert.deepEqual(press('Escape', 'episode', modal), []));
  }
  it('passport and tour: Esc does nothing on the Atlas', () => {
    for (const modal of ['passport', 'tour'] as const) assert.deepEqual(press('Escape', 'atlas', modal), [], modal);
  });

  it('Esc closes Settings, Shortcuts, the fact card and the Kame chat, and leaves an episode when nothing is open', () => {
    for (const [modal, call] of Object.entries(ESC_CLOSES)) {
      assert.deepEqual(press('Escape', 'episode', modal as Modal), [call], modal);
    }
    assert.deepEqual(press('Escape', 'episode', null), ['home']);
  });

  it('Settings and Shortcuts show no letter that does nothing', () => {
    const html = readFileSync('index.html', 'utf8');
    const settings = html.slice(html.indexOf('id="settings-popover"'), html.indexOf('id="shortcuts-popover"'));
    assert.deepEqual(settings.match(/<kbd[^>]*>[^<]*<\/kbd>/g) ?? [], [], 'letters in Settings');
    assert.doesNotMatch(html, /<kbd>T<\/kbd>/, '`T` in Shortcuts');
  });

  for (const modal of ['tour', 'passport', 'shortcuts'] as const) {
    it(`${modal}: no shortcut works on the Atlas, not even the modal's own`, () => {
      assert.deepEqual(ATLAS_KEYS.filter((key) => press(key, 'atlas', modal).length > 0), []);
    });
  }
});
