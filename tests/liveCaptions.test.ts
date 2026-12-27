import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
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
import { captionPieceAt, splitCaption, type CaptionSpace } from '../ts/ui/captionPieces.js';
import { CAPTIONS_FAST_FORWARD_TEXT, resolveStoryDockBodyText, storyCardPhase } from '../ts/ui/controllers/hud.js';
import { repoRoot } from './helpers/repo.js';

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
    removeAttribute: (k: string) => void attrs.delete(k),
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

it('shows only the chapter name on the Story card, for every story (quick-fixes-20261224)', () => {
  const source = fs.readFileSync(path.join(repoRoot(), 'ts/ui/episodeChapterStory.ts'), 'utf8');
  const phases = [...source.matchAll(/'([^'\n]* CH [1-4]\/4 • [^'\n]*)'/g)].map((m) => m[1]!);
  assert.ok(phases.length >= 96, `found ${phases.length}`);
  for (const phase of phases) assert.equal(storyCardPhase(phase), phase.split('/4 • ')[1]);
  assert.equal(storyCardPhase('OXYGEN RECHARGE • 0M'), 'OXYGEN RECHARGE • 0M', 'dives stay as they are');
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

/** Room on a phone: two lines of about 32 characters. */
const PHONE_SPACE: CaptionSpace = { lines: 2, widthPx: 32, measure: (text) => text.length };

describe('Captions in short pieces', () => {
  // Browsers also wrap after a long dash and after a hyphen inside a word.
  const lineCount = (text: string, width: number): number => {
    let lines = 1;
    let line = '';
    for (const word of text.match(/(?:[^\s—-]|-(?![A-Za-z]))*(?:—|-(?=[A-Za-z]))?\s*/g) ?? []) {
      if (line !== '' && (line + word).trimEnd().length > width) {
        lines += 1;
        line = '';
      }
      line += word;
    }
    return lines;
  };

  it('cuts every narration passage into pieces that fit and join up to the original text', () => {
    for (const cue of Object.values(NARRATION_CUES)) {
      for (const space of [PHONE_SPACE, { ...PHONE_SPACE, lines: 1 }, { ...PHONE_SPACE, widthPx: 120 }]) {
        const pieces = splitCaption(cue.text, space);
        assert.equal(pieces.map((p) => p.text).join(''), cue.text.trim(), cue.id);
        for (const p of pieces) assert.ok(lineCount(p.text.trimEnd(), space.widthPx) <= space.lines, `${cue.id}: ${p.text}`);
        assert.equal(captionPieceAt(pieces, 0), pieces[0]!.text.trimEnd());
        assert.equal(captionPieceAt(pieces, 1), pieces.at(-1)!.text.trimEnd());
        assert.equal(pieces.at(-1)!.endShare, 1);
      }
    }
  });

  it('prefers sentence ends, then commas, then gaps between words', () => {
    const cut = (text: string): string[] => splitCaption(text, PHONE_SPACE).map((p) => p.text.trimEnd());
    assert.deepEqual(cut('The whale dives for forty-five minutes. Then it rests at the surface for eight minutes.'), [
      'The whale dives for forty-five minutes.',
      'Then it rests at the surface for eight minutes.',
    ]);
    assert.deepEqual(cut('When the cold water reaches its great heart, the tuna climbs back to the warm surface.'), [
      'When the cold water reaches its great heart,',
      'the tuna climbs back to the warm surface.',
    ]);
    assert.ok(cut('one two three four five six seven eight nine ten eleven twelve thirteen fourteen').length === 2);
    assert.deepEqual(splitCaption('  ', PHONE_SPACE), []);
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
      storyCaptionFull: mk(),
      storyArchiveCount: mk(),
      storyArchiveIcon: mk(),
      btnStoryArchive: mk(),
      captionIndicator: mk(['hidden']),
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

    // Turning CC back ON restores held caption; 2× replaces it with a notice, and 1× does not bring it back.
    hud.setLiveCaptionsEnabled(true);
    assert.equal(dom.storyText.textContent, 'Spoken line one.');
    hud.setFastForward(true);
    assert.equal(dom.storyText.textContent, CAPTIONS_FAST_FORWARD_TEXT);
    hud.setStory('🧊', 'CH 2', 'Second Title', 'Static summary 2.');
    hud.clearNarrationCaption();
    assert.equal(dom.storyText.textContent, CAPTIONS_FAST_FORWARD_TEXT, 'a story beat and a new dive keep it');
    hud.setLiveCaptionsEnabled(false);
    assert.equal(dom.storyText.textContent, 'Static summary 2.', 'captions off: the summary, also at 2×');
    hud.setLiveCaptionsEnabled(true);
    hud.setFastForward(false);
    assert.equal(dom.storyText.textContent, '');

    // A long passage follows the voice piece by piece; screen readers get the whole of it.
    const passage = NARRATION_CUES.manta_ricochet_ch3.text;
    const running = (): boolean => dom.storyBody.classList.contains('is-caption-running');
    hud.setNarrationCaption({ id: 'manta_ricochet_ch3', text: passage });
    const first: string = dom.storyText.textContent;
    assert.ok(passage.startsWith(first) && first.length < passage.length);
    assert.equal(dom.storyCaptionFull.textContent, passage);
    assert.equal(running(), true, 'the headline makes room');
    hud.syncCaptionProgress(0.6);
    const middle: string = dom.storyText.textContent;
    assert.ok(middle !== first && passage.includes(middle));
    // Paused, then resumed a moment earlier: the piece stays.
    hud.setNarrationCaption(null);
    assert.equal(running(), true);
    hud.setNarrationCaption({ id: 'manta_ricochet_ch3', text: passage }, 0.58);
    assert.equal(dom.storyText.textContent, middle);
    hud.syncCaptionProgress(1);
    assert.ok(passage.endsWith(dom.storyText.textContent));
    assert.equal(running(), false, 'the headline is back');
    // The same passage from the start (chapter jump): first piece.
    hud.clearNarrationCaption();
    hud.setNarrationCaption({ id: 'manta_ricochet_ch3', text: passage });
    assert.equal(dom.storyText.textContent, first);

    // Captions switched off during a voice question: afterwards the card already holds the chapter summary.
    dom.storyCard.classList.add('is-voice-active');
    hud.setLiveCaptionsEnabled(false);
    dom.storyCard.classList.remove('is-voice-active');
    assert.equal(dom.storyText.textContent, 'Static summary 2.');
    assert.equal(dom.storyBody.classList.contains('has-live-caption'), false);
  });
});

describe('Captions after turning the phone (quick-fixes-20261224)', () => {
  it('cuts the passage again for the new width and stays at the same place in the text', async () => {
    const { HudController } = await import('../ts/ui/controllers/hud.js');
    const g = globalThis as Record<string, unknown>;
    const names = ['ResizeObserver', 'document', 'getComputedStyle'] as const;
    const saved = names.map((n) => g[n]);
    let resize: (width: number) => void = () => {};
    g.ResizeObserver = class {
      constructor(cb: (entries: { contentRect: { width: number } }[]) => void) {
        resize = (width) => cb([{ contentRect: { width } }]);
      }
      observe(): void {}
    };
    g.document = { createElement: () => ({ getContext: () => ({ font: '', measureText: (t: string) => ({ width: t.length * 7 }) }) }) };
    g.getComputedStyle = () => ({ font: '12px Nunito' });
    try {
      const mk = (classes: string[] = []) => ({ ...makeEl(classes), textContent: '', scrollTop: 0, offsetWidth: 0, clientWidth: 240 });
      const dom = { appRoot: mk(), storyCard: mk(), storyBody: mk(), storyText: mk(), storyCaptionFull: mk() };
      const hud = new HudController(dom as never);
      const passage = NARRATION_CUES.manta_ricochet_ch3.text;
      const progress = 0.6;
      const at = Math.floor(passage.length * progress);
      const holdsPlace = (): boolean => {
        const start = passage.indexOf(dom.storyText.textContent);
        return start >= 0 && start <= at && at <= start + dom.storyText.textContent.length;
      };
      resize(240);
      hud.setNarrationCaption({ id: 'manta_ricochet_ch3', text: passage });
      hud.syncCaptionProgress(progress);
      const narrow = dom.storyText.textContent;
      assert.ok(narrow.length <= 2 * 34 && holdsPlace(), narrow);

      dom.storyText.clientWidth = 640;
      resize(640);
      const wide = dom.storyText.textContent;
      assert.ok(wide.length > narrow.length && holdsPlace(), wide);

      resize(0); // the card is hidden for a moment
      assert.equal(dom.storyText.textContent, wide);
      dom.storyText.clientWidth = 240;
      resize(240);
      assert.equal(dom.storyText.textContent, narrow);
    } finally {
      names.forEach((n, i) => (saved[i] === undefined ? delete g[n] : (g[n] = saved[i])));
    }
  });
});

describe('computeSilentCaptionDurationSec', () => {
  it('prefers known clip duration when finite and positive', () => {
    assert.equal(computeSilentCaptionDurationSec('hi', 6.25), 6.25);
  });

  it('estimates from the word count, at least 4 s and without an upper limit', () => {
    assert.equal(computeSilentCaptionDurationSec('Short line.'), 4.0);
    assert.equal(computeSilentCaptionDurationSec('one two three four five six seven eight nine ten'), 5.1);
    const veryLong = new Array(40).fill('word').join(' ');
    assert.ok(Math.abs(computeSilentCaptionDurationSec(veryLong) - 15.9) < 1e-9);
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

  it('finishes a silent caption when the voice is switched on during it', () => {
    const clock = createFakeClock();
    const narrator = new DocumentaryNarrator({ setTimer: clock.setTimer, clearTimer: clock.clearTimer, nowMs: clock.nowMs });
    narrator.setEnabled(false);
    narrator.setLiveCaptionsEnabled(true);
    narrator.speak(cueId, false, 1);
    clock.advanceBy(2_000);
    narrator.setEnabled(true);
    assert.equal(narrator.isBusy, true);
    clock.advanceBy(60_000);
    assert.equal(narrator.captionProgress, 1);
    assert.equal(narrator.isBusy, false);
  });

  it('goes on in silence from the same place when the voice is switched off during a line', () => {
    const clock = createFakeClock();
    const narrator = new DocumentaryNarrator({ setTimer: clock.setTimer, clearTimer: clock.clearTimer, nowMs: clock.nowMs });
    narrator.setLiveCaptionsEnabled(true);
    // A browser voice that has spoken 40 % of the line
    const inside = narrator as unknown as { currentCue: unknown; isSpeaking: boolean; speechMark: unknown };
    inside.currentCue = NARRATION_CUES[cueId];
    inside.isSpeaking = true;
    inside.speechMark = { atMs: clock.nowMs(), share: 0.4, totalSec: 20 };
    narrator.setEnabled(false);
    assert.equal(narrator.isSpeaking, false);
    assert.ok(Math.abs(narrator.captionProgress - 0.4) < 1e-6);
    const totalMs = computeSilentCaptionDurationSec(cueText) * 1000;
    clock.advanceBy(Math.round(totalMs * 0.3));
    assert.ok(Math.abs(narrator.captionProgress - 0.7) < 0.01, `${narrator.captionProgress}`);
    clock.advanceBy(60_000);
    assert.equal(narrator.captionProgress, 1);
    assert.equal(narrator.isBusy, false);
  });

  it('ends the caption when a line is stopped for good', () => {
    const clock = createFakeClock();
    const narrator = new DocumentaryNarrator({ setTimer: clock.setTimer, clearTimer: clock.clearTimer, nowMs: clock.nowMs });
    narrator.setEnabled(false);
    narrator.setLiveCaptionsEnabled(true);
    narrator.speak(cueId, false, 1);
    clock.advanceBy(2_000);
    narrator.stop();
    assert.equal(narrator.captionProgress, 1);
  });

  /** Voice on, `cueId` playing as a recorded clip of 20 s. */
  async function startClip(): Promise<{ narrator: DocumentaryNarrator; clock: ReturnType<typeof createFakeClock> }> {
    const clock = createFakeClock();
    const param = { value: 1, setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, cancelScheduledValues: () => {} };
    const ctx = {
      get currentTime() { return clock.nowMs() / 1000; },
      decodeAudioData: async () => ({ duration: 20 }),
      createBufferSource: () => ({ buffer: null, playbackRate: { value: 1 }, connect: () => {}, start: () => {}, stop: () => {} }),
      createGain: () => ({ gain: param, connect: () => {} }),
    } as unknown as AudioContext;
    const narrator = new DocumentaryNarrator({
      getAudioContext: () => ctx, setTimer: clock.setTimer, clearTimer: clock.clearTimer, nowMs: clock.nowMs,
    });
    narrator.setLiveCaptionsEnabled(true);
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async () => new Response(new ArrayBuffer(8))) as typeof fetch;
    try {
      narrator.speak(cueId, false, 1);
      for (let i = 0; i < 50 && !narrator.isSpeaking; i++) await new Promise((resolve) => setImmediate(resolve));
    } finally {
      globalThis.fetch = realFetch;
    }
    assert.equal(narrator.isSpeaking, true);
    return { narrator, clock };
  }

  it('keeps the waiting line when the voice is switched off during a clip', async () => {
    const seen: string[] = [];
    const { narrator, clock } = await startClip();
    (narrator as unknown as { onCaptionChange: (c: NarrationCaption | null) => void }).onCaptionChange = (c) => { if (c) seen.push(c.id); };
    clock.advanceBy(10_000);
    assert.equal(narrator.speak('brinicle_ch2', false, 1, { deferIfBusy: true }), true);
    narrator.setEnabled(false);
    assert.ok(Math.abs(narrator.captionProgress - 0.5) < 1e-6);
    clock.advanceBy(9_900);
    assert.deepEqual(seen, [cueId], 'the running line first goes on to its end');
    clock.advanceBy(200);
    assert.deepEqual(seen, [cueId, 'brinicle_ch2']);
    assert.ok(narrator.captionProgress < 0.05);
  });

  it('stays at its place when the voice is switched off during a pause', async () => {
    const { narrator, clock } = await startClip();
    clock.advanceBy(10_000);
    narrator.suspend('pause');
    narrator.setEnabled(false);
    assert.equal(narrator.resumeInterrupted(false, 1), true);
    assert.ok(Math.abs(narrator.captionProgress - 0.5) < 0.02, `${narrator.captionProgress}`);
  });

  it('starts a line from its first words when it was paused before its clip began, or after 2x', async () => {
    const { narrator, clock } = await startClip();
    clock.advanceBy(10_000);
    // The next line replaces it, and playback pauses while that clip still loads.
    narrator.speak('brinicle_ch2', false, 1);
    assert.equal(narrator.isSpeaking, false);
    narrator.suspend('pause');
    narrator.setEnabled(false);
    assert.equal(narrator.resumeInterrupted(false, 1), true);
    assert.equal(narrator.captionProgress, 0, 'not the place of the line before');

    const second = await startClip();
    second.clock.advanceBy(10_000);
    second.narrator.suspend('fast_forward');
    second.narrator.setEnabled(false);
    assert.equal(second.narrator.resumeInterrupted(false, 1), true);
    assert.equal(second.narrator.captionProgress, 0);
  });

  it('ends the caption when a clip is paused in its last moment, because nothing resumes', async () => {
    const { narrator, clock } = await startClip();
    clock.advanceBy(19_800);
    narrator.suspend('pause');
    assert.equal(narrator.pendingResume, null);
    assert.equal(narrator.captionProgress, 1);
  });

  it('ends a silent caption when captions are switched off after the voice was switched on', () => {
    const clock = createFakeClock();
    const narrator = new DocumentaryNarrator({ setTimer: clock.setTimer, clearTimer: clock.clearTimer, nowMs: clock.nowMs });
    narrator.setEnabled(false);
    narrator.setLiveCaptionsEnabled(true);
    narrator.speak(cueId, false, 1);
    clock.advanceBy(2_000);
    narrator.setEnabled(true);
    narrator.setLiveCaptionsEnabled(false);
    assert.equal(narrator.isBusy, false, 'a caption nobody sees must not hold up the next line');
    assert.equal(narrator.captionProgress, 1);
  });

  it('speaks the waiting line once when captions are switched off after the voice is switched on', async () => {
    const clock = createFakeClock();
    const seen: (NarrationCaption | null)[] = [];
    const fetchedPaths: string[] = [];
    let starts = 0;
    const param = { value: 1, setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, cancelScheduledValues: () => {} };
    const ctx = {
      get currentTime() { return clock.nowMs() / 1000; },
      decodeAudioData: async () => ({ duration: 20 }),
      createBufferSource: () => ({ buffer: null, playbackRate: { value: 1 }, connect: () => {}, start: () => { starts += 1; }, stop: () => {} }),
      createGain: () => ({ gain: param, connect: () => {} }),
    } as unknown as AudioContext;
    const narrator = new DocumentaryNarrator({
      getAudioContext: () => ctx,
      onCaptionChange: (c) => seen.push(c),
      setTimer: clock.setTimer,
      clearTimer: clock.clearTimer,
      nowMs: clock.nowMs,
    });
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      fetchedPaths.push(String(input));
      return new Response(new ArrayBuffer(8));
    }) as typeof fetch;
    try {
      narrator.setEnabled(false);
      narrator.setLiveCaptionsEnabled(true);
      assert.equal(narrator.speak(cueId, false, 1), true);
      clock.advanceBy(2_000);
      assert.equal(narrator.speak('brinicle_ch2', false, 1, { deferIfBusy: true }), true);
      narrator.setEnabled(true);
      narrator.setLiveCaptionsEnabled(false);
      for (let i = 0; i < 50 && !narrator.isSpeaking; i++) await new Promise((resolve) => setImmediate(resolve));
      assert.equal(narrator.isSpeaking, true);
      assert.equal(starts, 1);
      assert.deepEqual(fetchedPaths, [NARRATION_CUES.brinicle_ch2.clipPath]);
      assert.deepEqual(seen.at(-1), { id: 'brinicle_ch2', text: NARRATION_CUES.brinicle_ch2.text });
      // Turning captions back on and off, and letting the old silent timer window pass, must not speak it twice.
      narrator.setLiveCaptionsEnabled(true);
      narrator.setLiveCaptionsEnabled(false);
      clock.advanceBy(60_000);
      await new Promise((resolve) => setImmediate(resolve));
      assert.equal(starts, 1);
    } finally {
      globalThis.fetch = realFetch;
    }
  });

  it('drops the waiting line when captions go off with the voice off, or after leaving the story', async () => {
    const runCase = async (action: (n: DocumentaryNarrator) => void) => {
      const clock = createFakeClock();
      let starts = 0;
      const param = { value: 1, setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, cancelScheduledValues: () => {} };
      const ctx = {
        get currentTime() { return clock.nowMs() / 1000; },
        decodeAudioData: async () => ({ duration: 20 }),
        createBufferSource: () => ({ buffer: null, playbackRate: { value: 1 }, connect: () => {}, start: () => { starts += 1; }, stop: () => {} }),
        createGain: () => ({ gain: param, connect: () => {} }),
      } as unknown as AudioContext;
      const narrator = new DocumentaryNarrator({
        getAudioContext: () => ctx,
        setTimer: clock.setTimer,
        clearTimer: clock.clearTimer,
        nowMs: clock.nowMs,
      });
      const realFetch = globalThis.fetch;
      globalThis.fetch = (async () => new Response(new ArrayBuffer(8))) as typeof fetch;
      try {
        narrator.setEnabled(false);
        narrator.setLiveCaptionsEnabled(true);
        assert.equal(narrator.speak(cueId, false, 1), true);
        clock.advanceBy(2_000);
        assert.equal(narrator.speak('brinicle_ch2', false, 1, { deferIfBusy: true }), true);
        action(narrator);
        clock.advanceBy(60_000);
        for (let i = 0; i < 10; i++) await new Promise((resolve) => setImmediate(resolve));
        assert.equal(starts, 0);
        assert.equal(narrator.isSpeaking, false);
        assert.equal(narrator.isBusy, false);
      } finally {
        globalThis.fetch = realFetch;
      }
    };

    // Voice off when captions go off
    await runCase((n) => {
      n.setLiveCaptionsEnabled(false);
    });
    // Leaving the story (resetTrip) with voice on before captions go off
    await runCase((n) => {
      n.setEnabled(true);
      n.resetTrip();
      n.setLiveCaptionsEnabled(false);
    });
    // Explicit stop with voice on before captions go off
    await runCase((n) => {
      n.setEnabled(true);
      n.stop();
      n.setLiveCaptionsEnabled(false);
    });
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
    assert.equal(narrator.captionProgress, 0);
    clock.advanceBy(2_000);
    const atPause = narrator.captionProgress;
    assert.ok(Math.abs(atPause - 2_000 / fullMs) < 1e-6);
    narrator.suspend('pause');
    assert.equal(narrator.isBusy, false);
    assert.equal(seen[seen.length - 1], null);

    // Waiting while paused must never expire the silent timer.
    clock.advanceBy(20_000);
    assert.equal(narrator.isBusy, false);
    assert.equal(narrator.pendingResume?.cueId, cueId);
    assert.equal(narrator.captionProgress, atPause, 'waiting does not move the caption');

    assert.equal(narrator.resumeInterrupted(false, 1), true);
    assert.equal(narrator.isBusy, true);
    assert.ok(Math.abs(narrator.captionProgress - atPause) < 1e-6);
    assert.deepEqual(seen[seen.length - 1], { id: cueId, text: cueText });

    const remainingMs = fullMs - 2_000;
    clock.advanceBy(remainingMs - 200);
    assert.equal(narrator.isBusy, true);
    clock.advanceBy(300);
    assert.equal(narrator.isBusy, false);
    assert.equal(narrator.captionProgress, 1);
    assert.equal(seen[seen.length - 1], null);
  });

  it('follows the browser voice by its word reports, and by an estimate without them', async () => {
    const clock = createFakeClock();
    const g = globalThis as Record<string, unknown>;
    const win = g.window as Record<string, unknown>;
    type Utterance = { text: string; rate: number; onstart?: () => void; onboundary?: (e: { charIndex: number }) => void; onend?: () => void };
    let spoken: Utterance | null = null;
    win.speechSynthesis = { getVoices: () => [], cancel: () => {}, speak: (u: Utterance) => void (spoken = u) };
    g.SpeechSynthesisUtterance = class { constructor(public text: string) {} };
    try {
      const narrator = new DocumentaryNarrator({ setTimer: clock.setTimer, clearTimer: clock.clearTimer, nowMs: clock.nowMs });
      const start = async (): Promise<Utterance> => {
        assert.equal(narrator.playOnce(cueId), true);
        await new Promise((resolve) => setImmediate(resolve));
        spoken!.onstart!();
        return spoken!;
      };
      const u = await start();
      assert.equal(narrator.captionProgress, 0);
      clock.advanceBy(6_000);
      assert.ok(narrator.captionProgress > 0.2, 'never stays on the first piece');
      u.onboundary!({ charIndex: Math.round(cueText.length * 0.9) });
      assert.ok(Math.abs(narrator.captionProgress - 0.9) < 0.01);
      u.onend!();
      assert.equal(narrator.captionProgress, 1);
      await start();
      assert.equal(narrator.captionProgress, 0, 'the next line starts anew');
    } finally {
      delete win.speechSynthesis;
      delete g.SpeechSynthesisUtterance;
    }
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
