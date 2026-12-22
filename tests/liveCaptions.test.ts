import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import {
  applyLiveCaptionsEnabled,
  applyStoryPanel,
  initSavedSettings,
  persistUserSettings,
  type SettingsHost,
} from '../ts/app/settings.js';
import {
  DEFAULT_USER_SETTINGS,
  USER_SETTINGS_STORAGE_KEY,
  parseUserSettings,
} from '../ts/chatContext.js';
import {
  DocumentaryNarrator,
  NARRATION_CUES,
  clampEpisodeDtForNarration,
  computeSilentCaptionDurationSec,
  stepCompleteChimeWait,
  type NarrationCaption,
} from '../ts/narrator.js';
import { resolveStoryDockBodyText } from '../ts/ui/controllers/hud.js';

interface FakeTimer {
  id: number;
  fireAtMs: number;
  fn: () => void;
  cancelled: boolean;
}

function createFakeClock() {
  let now = 1_000;
  let nextId = 1;
  const timers: FakeTimer[] = [];

  return {
    nowMs: () => now,
    setTimer: (fn: () => void, ms: number): number => {
      const id = nextId++;
      timers.push({ id, fireAtMs: now + ms, fn, cancelled: false });
      return id;
    },
    clearTimer: (handle: unknown): void => {
      const t = timers.find((x) => x.id === handle);
      if (t) t.cancelled = true;
    },
    advanceBy(ms: number): void {
      now += ms;
      let fired = true;
      while (fired) {
        fired = false;
        timers.sort((a, b) => a.fireAtMs - b.fireAtMs);
        const ready = timers.find((t) => !t.cancelled && t.fireAtMs <= now);
        if (ready) {
          ready.cancelled = true;
          ready.fn();
          fired = true;
        }
      }
    },
  };
}

function makeClassList(initial: string[] = []) {
  const set = new Set(initial);
  return {
    add: (...names: string[]) => names.forEach((n) => set.add(n)),
    remove: (...names: string[]) => names.forEach((n) => set.delete(n)),
    toggle: (name: string, force?: boolean): boolean => {
      const next = force ?? !set.has(name);
      if (next) set.add(name);
      else set.delete(name);
      return next;
    },
    contains: (name: string) => set.has(name),
  };
}

function makeEl(initialClasses: string[] = []) {
  const attrs = new Map<string, string>();
  return {
    classList: makeClassList(initialClasses),
    disabled: false,
    setAttribute: (k: string, v: string) => void attrs.set(k, v),
    getAttribute: (k: string) => attrs.get(k) ?? null,
    dataset: {} as Record<string, string>,
  };
}

const storage = new Map<string, string>();
(globalThis as Record<string, unknown>).window = {
  localStorage: {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => void storage.set(k, v),
    removeItem: (k: string) => void storage.delete(k),
  },
  setTimeout: () => 1,
  clearTimeout: () => {},
};

beforeEach(() => {
  storage.clear();
});

describe('resolveStoryDockBodyText', () => {
  it('enforces strict either/or: Kame > CC caption-only (no summary fallback) > static chapter summary', () => {
    assert.deepEqual(
      resolveStoryDockBodyText({
        kameTalkActive: true,
        kameTranscript: 'Sperm whales dive past 2,000 metres.',
        liveCaptionsEnabled: true,
        storyPanelVisible: true,
        activeNarrationCaption: 'Narrator line here.',
        chapterSummary: 'Chapter summary.',
      }),
      { mode: 'kame', text: 'Sperm whales dive past 2,000 metres.' }
    );

    assert.deepEqual(
      resolveStoryDockBodyText({
        kameTalkActive: false,
        liveCaptionsEnabled: true,
        storyPanelVisible: true,
        activeNarrationCaption: '  Narrator line here.  ',
        chapterSummary: 'Chapter summary.',
      }),
      { mode: 'caption', text: 'Narrator line here.' }
    );

    // Strict either/or: with CC ON, no caption yet or blank caption stays blank rather than showing summary.
    assert.deepEqual(
      resolveStoryDockBodyText({
        kameTalkActive: false,
        liveCaptionsEnabled: true,
        storyPanelVisible: true,
        activeNarrationCaption: null,
        chapterSummary: 'Chapter summary.',
      }),
      { mode: 'caption', text: '' }
    );
    assert.deepEqual(
      resolveStoryDockBodyText({
        kameTalkActive: false,
        liveCaptionsEnabled: true,
        storyPanelVisible: true,
        activeNarrationCaption: '   ',
        chapterSummary: 'Chapter summary.',
      }),
      { mode: 'caption', text: '' }
    );

    // CC OFF shows static chapter summary.
    assert.deepEqual(
      resolveStoryDockBodyText({
        kameTalkActive: false,
        liveCaptionsEnabled: false,
        storyPanelVisible: true,
        activeNarrationCaption: 'Narrator line here.',
        chapterSummary: 'Chapter summary.',
      }),
      { mode: 'summary', text: 'Chapter summary.' }
    );

    // Story Panel hidden counts as CC off.
    assert.deepEqual(
      resolveStoryDockBodyText({
        kameTalkActive: false,
        liveCaptionsEnabled: true,
        storyPanelVisible: false,
        activeNarrationCaption: 'Narrator line here.',
        chapterSummary: 'Chapter summary.',
      }),
      { mode: 'summary', text: 'Chapter summary.' }
    );
  });
});

describe('HudController strict either/or CC behavior', () => {
  it('holds the last caption on null, archives static summaries for Gemini, and hides Kame count when CC is ON', async () => {
    const { HudController } = await import('../ts/ui/controllers/hud.js');
    const mk = (classes: string[] = []) => ({
      ...makeEl(classes),
      textContent: '',
      scrollTop: 0,
      scrollHeight: 120,
      offsetWidth: 0,
      innerHTML: '',
    });
    const dom = {
      appRoot: mk(),
      storyCard: mk(),
      storyBody: mk(),
      storyIcon: mk(),
      storyPhase: mk(),
      storyTitle: mk(),
      storyText: mk(),
      storyArchiveCount: mk(),
      storyArchiveIcon: mk(),
      btnStoryArchive: mk(),
      captionIndicator: mk(['hidden']),
      phaseSteps: [],
      stepLines: [],
      chapterToast: mk(),
      welcomeOverlay: mk(['hidden']),
    };
    const hud = new HudController(dom as never);

    hud.setLiveCaptionsEnabled(true);
    hud.setStory('🧊', 'CH 1', 'First Title', 'Static summary 1.');
    assert.equal(dom.storyText.textContent, '', 'CC ON must not show static chapter summary');
    assert.equal(dom.btnStoryArchive.classList.contains('is-cc-active'), true);
    assert.equal(dom.captionIndicator.classList.contains('hidden'), false);

    hud.setNarrationCaption({ id: 'brinicle_ch1', text: 'Spoken line one.' });
    assert.equal(dom.storyText.textContent, 'Spoken line one.');

    // Cue end emits null: latest caption stays held until next cue arrives.
    hud.setNarrationCaption(null);
    assert.equal(dom.storyText.textContent, 'Spoken line one.');

    // Static story beat advances: Gemini log records static summary, Story Dock keeps spoken caption.
    hud.setStory('🧊', 'CH 2', 'Second Title', 'Static summary 2.');
    assert.equal(dom.storyText.textContent, 'Spoken line one.');
    assert.deepEqual(
      hud.getFullStoryLog().map((e) => e.text),
      ['Static summary 1.', 'Static summary 2.']
    );

    // Turning CC OFF reveals static chapter summary and restores Kame badge.
    hud.setLiveCaptionsEnabled(false);
    assert.equal(dom.storyText.textContent, 'Static summary 2.');
    assert.equal(dom.btnStoryArchive.classList.contains('is-cc-active'), false);
    assert.equal(dom.captionIndicator.classList.contains('hidden'), true);

    // Turning CC back ON restores held caption; clearNarrationCaption clears it.
    hud.setLiveCaptionsEnabled(true);
    assert.equal(dom.storyText.textContent, 'Spoken line one.');
    hud.clearNarrationCaption();
    assert.equal(dom.storyText.textContent, '');
  });
});

describe('computeSilentCaptionDurationSec', () => {
  it('prefers known clip duration when finite and positive', () => {
    assert.equal(computeSilentCaptionDurationSec('hi', 6.25), 6.25);
  });

  it('clamps word-count fallback to [4.0, 9.0] seconds', () => {
    assert.equal(computeSilentCaptionDurationSec('Short line.'), 4.0);
    assert.equal(computeSilentCaptionDurationSec('one two three four five six seven eight nine ten'), 5.1);
    const veryLong = new Array(40).fill('word').join(' ');
    assert.equal(computeSilentCaptionDurationSec(veryLong), 9.0);
  });
});

describe('DocumentaryNarrator silent captions', () => {
  const cueId = 'brinicle_ch1' as const;
  const cueText = NARRATION_CUES[cueId].text;

  it('emits caption silently with isBusy=true, isSpeaking=false, and holds chapter boundary / chime timing', () => {
    const clock = createFakeClock();
    const seen: (NarrationCaption | null)[] = [];
    const speakingSeen: boolean[] = [];
    const narrator = new DocumentaryNarrator({
      onSpeakingChange: (s) => speakingSeen.push(s),
      onCaptionChange: (c) => seen.push(c),
      setTimer: clock.setTimer,
      clearTimer: clock.clearTimer,
      nowMs: clock.nowMs,
    });

    narrator.setEnabled(false);
    narrator.setLiveCaptionsEnabled(true);

    assert.equal(narrator.speak(cueId, false, 1), true);
    assert.equal(narrator.isSpeaking, false);
    assert.equal(narrator.isBusy, true);
    assert.deepEqual(seen, [{ id: cueId, text: cueText }]);
    assert.deepEqual(speakingSeen, []);

    const hold = clampEpisodeDtForNarration({
      elapsed: 24.9,
      duration: 90,
      dt: 0.2,
      chapterBoundariesSec: [25, 50, 72],
      narratorBusy: narrator.isBusy,
      holdSec: 0,
      realDt: 0.016,
    });
    assert.equal(hold.holding, true);

    const chimeWait = stepCompleteChimeWait({
      pending: true,
      quietSec: 0,
      realDt: 1.0,
      isComplete: true,
      narratorBusy: narrator.isBusy,
      hasSpotlight: false,
      hasPopups: false,
      hasSonarWaves: false,
    });
    assert.equal(chimeWait.shouldPlay, false);

    const expectedMs = Math.round(computeSilentCaptionDurationSec(cueText) * 1000);
    clock.advanceBy(expectedMs - 10);
    assert.equal(narrator.isBusy, true);
    clock.advanceBy(20);
    assert.equal(narrator.isBusy, false);
    assert.deepEqual(seen[seen.length - 1], null);
  });

  it('freezes remaining silent reading time on pause and resumes cleanly', () => {
    const clock = createFakeClock();
    const seen: (NarrationCaption | null)[] = [];
    const narrator = new DocumentaryNarrator({
      onCaptionChange: (c) => seen.push(c),
      setTimer: clock.setTimer,
      clearTimer: clock.clearTimer,
      nowMs: clock.nowMs,
    });
    narrator.setEnabled(false);
    narrator.setLiveCaptionsEnabled(true);

    const fullMs = Math.round(computeSilentCaptionDurationSec(cueText) * 1000);
    assert.equal(narrator.speak(cueId, false, 1), true);
    clock.advanceBy(2_000);
    narrator.suspend('pause');
    assert.equal(narrator.isBusy, false);
    assert.equal(seen[seen.length - 1], null);

    // Waiting while paused must never expire the silent timer.
    clock.advanceBy(20_000);
    assert.equal(narrator.isBusy, false);
    assert.equal(narrator.pendingResume?.cueId, cueId);

    assert.equal(narrator.resumeInterrupted(false, 1), true);
    assert.equal(narrator.isBusy, true);
    assert.deepEqual(seen[seen.length - 1], { id: cueId, text: cueText });

    const remainingMs = fullMs - 2_000;
    clock.advanceBy(remainingMs - 200);
    assert.equal(narrator.isBusy, true);
    clock.advanceBy(300);
    assert.equal(narrator.isBusy, false);
    assert.equal(seen[seen.length - 1], null);
  });

  it('skips silent captions at 2x speed, clears on fast_forward, and cancels on resetTrip', () => {
    const clock = createFakeClock();
    const seen: (NarrationCaption | null)[] = [];
    const narrator = new DocumentaryNarrator({
      onCaptionChange: (c) => seen.push(c),
      setTimer: clock.setTimer,
      clearTimer: clock.clearTimer,
      nowMs: clock.nowMs,
    });
    narrator.setEnabled(false);
    narrator.setLiveCaptionsEnabled(true);

    assert.equal(narrator.speak(cueId, false, 2), false);
    assert.equal(narrator.isBusy, false);

    assert.equal(narrator.speak('brinicle_ch2', false, 1), true);
    assert.equal(narrator.isBusy, true);
    narrator.suspend('fast_forward');
    assert.equal(narrator.isBusy, false);
    assert.equal(seen[seen.length - 1], null);

    assert.equal(narrator.speak('brinicle_ch3', false, 1), true);
    assert.equal(narrator.isBusy, true);
    narrator.resetTrip();
    assert.equal(narrator.isBusy, false);
    assert.equal(seen[seen.length - 1], null);
  });

  it('clears silent timer and caption when live captions are turned off while muted', () => {
    const clock = createFakeClock();
    const seen: (NarrationCaption | null)[] = [];
    const narrator = new DocumentaryNarrator({
      onCaptionChange: (c) => seen.push(c),
      setTimer: clock.setTimer,
      clearTimer: clock.clearTimer,
      nowMs: clock.nowMs,
    });
    narrator.setEnabled(false);
    narrator.setLiveCaptionsEnabled(true);
    assert.equal(narrator.speak(cueId, false, 1), true);
    assert.equal(narrator.isBusy, true);

    narrator.setLiveCaptionsEnabled(false);
    assert.equal(narrator.isBusy, false);
    assert.equal(seen[seen.length - 1], null);
  });
});

describe('Live Captions settings & Story Panel coupling', () => {
  it('defaults liveCaptions to true and validates persisted values', () => {
    assert.equal(DEFAULT_USER_SETTINGS.liveCaptions, true);
    assert.equal(parseUserSettings(null).liveCaptions, true);
    assert.equal(parseUserSettings(JSON.stringify({ liveCaptions: false })).liveCaptions, false);
    assert.equal(parseUserSettings(JSON.stringify({ liveCaptions: 'yes' })).liveCaptions, true);
  });

  it('disables the CC row with note when Story Panel is off without overwriting the saved choice', () => {
    const clock = createFakeClock();
    const narrator = new DocumentaryNarrator({
      setTimer: clock.setTimer,
      clearTimer: clock.clearTimer,
      nowMs: clock.nowMs,
    });
    narrator.setEnabled(false);

    const els = {
      appRoot: makeEl(),
      btnStoryPanel: makeEl(),
      storyPanelNote: makeEl(),
      btnLiveCaptions: makeEl(),
      liveCaptionsNote: makeEl(['hidden']),
      btnSettings: makeEl(),
    };
    const host = {
      dom: els,
      audio: { enabled: true },
      narrator,
      state: { xrayMode: true },
      speeds: [0.5, 1, 1.5, 2],
      speedIdx: 1,
      speedMultiplier: 1,
      storyPanel: true,
      liveCaptions: true,
      markDirty: () => {},
    } as unknown as SettingsHost;

    applyLiveCaptionsEnabled(host, true, true);
    assert.equal(narrator.liveCaptionsEnabled, true);
    assert.equal(els.btnLiveCaptions.disabled, false);
    assert.equal(els.liveCaptionsNote.classList.contains('hidden'), true);
    assert.equal(els.btnLiveCaptions.getAttribute('aria-checked'), 'true');
    assert.equal(parseUserSettings(storage.get(USER_SETTINGS_STORAGE_KEY)).liveCaptions, true);

    assert.equal(narrator.speak('brinicle_ch1', false, 1), true);
    assert.equal(narrator.isBusy, true);

    applyStoryPanel(host, false, true);
    assert.equal(host.liveCaptions, true, 'Saved CC choice must not be overwritten');
    assert.equal(narrator.liveCaptionsEnabled, false);
    assert.equal(narrator.isBusy, false, 'Silent caption timer must stop when panel turns off');
    assert.equal(els.btnLiveCaptions.disabled, true);
    assert.equal(els.btnLiveCaptions.getAttribute('aria-checked'), 'false');
    assert.equal(els.liveCaptionsNote.classList.contains('hidden'), false);
    assert.equal(parseUserSettings(storage.get(USER_SETTINGS_STORAGE_KEY)).liveCaptions, true);

    applyStoryPanel(host, true, true);
    assert.equal(narrator.liveCaptionsEnabled, true);
    assert.equal(els.btnLiveCaptions.disabled, false);
    assert.equal(els.btnLiveCaptions.getAttribute('aria-checked'), 'true');
    assert.equal(els.liveCaptionsNote.classList.contains('hidden'), true);

    // Saved CC=false stays off when Story Panel toggles back on.
    applyLiveCaptionsEnabled(host, false, true);
    applyStoryPanel(host, false, true);
    applyStoryPanel(host, true, true);
    assert.equal(narrator.liveCaptionsEnabled, false);
    assert.equal(els.btnLiveCaptions.getAttribute('aria-checked'), 'false');
    assert.equal(els.btnSettings.classList.contains('has-custom-state'), true);

    // initSavedSettings restores saved liveCaptions=false.
    host.liveCaptions = true;
    persistUserSettings({ ...host, liveCaptions: false });
    initSavedSettings({
      ...host,
      audio: { enabled: true, setEnabled: () => {} },
      dom: {
        ...els,
        soundIcon: { innerHTML: '' },
        btnSound: makeEl(),
        narratorIcon: { innerHTML: '' },
        btnNarrator: makeEl(),
        speedSegBtns: [],
      },
    } as unknown as SettingsHost);
    assert.equal(narrator.liveCaptionsEnabled, false);
  });
});
