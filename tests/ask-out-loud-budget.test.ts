import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LiveVoiceClient } from '../ts/liveVoiceClient.js';
import {
  ChapterQuestionBudget,
  DEFAULT_VOICE_LIMIT_PER_CHAPTER,
  LOCKED_VOICE_TOAST_MESSAGE,
  PARENTAL_CHALLENGE,
  buildVoiceSystemInstruction,
  computeVoiceBudgetRing,
  isParentalGateValid,
  loadVoiceQaSettings,
  saveVoiceQaSettings,
} from '../ts/voiceDock.js';
import { HUD_OBSTACLE_SELECTORS, measureHudLayout } from '../ts/ui/controllers.js';
import { layoutXrayOrganPills } from '../ts/render/hudLayout.js';
import { withVoiceDockHarness } from './helpers/voiceDockHarness.js';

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

describe('two-turn mock conversation counts as 1 question', () => {
  it('conversationBudgetRecorded guard prevents double-count', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });

    let turns = 0;
    let budget: { getCount: (k: string) => number } | undefined;
    let kameVoiceCount: { textContent: string | null } | undefined;
    await withVoiceDockHarness(
      {
        search: '?test=true&mockVoice=1',
        fakeTimers: false,
        hooks: {
          onRecordQa: () => {
            turns += 1;
          },
        },
      },
      async ({ ctrl, dom }) => {
        (ctrl as unknown as { testLimitOverride: number }).testLimitOverride = 4;
        await (ctrl as unknown as { beginHandsFree: (mode: string) => Promise<void> }).beginHandsFree('dock');

        for (const ms of [450, 300, 500, 1500, 450, 300, 500]) {
          t.mock.timers.tick(ms);
        }

        (ctrl as unknown as { syncVisibility: () => void }).syncVisibility();
        budget = (ctrl as unknown as { budget: { getCount: (k: string) => number } }).budget;
        kameVoiceCount = dom.kameVoiceCount;
      },
    );

    assert.equal(turns, 2);
    assert.equal(budget!.getCount('episode:brinicle'), 1);
    assert.equal(kameVoiceCount!.textContent, '1/4');
  });
});
