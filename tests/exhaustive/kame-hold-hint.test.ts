import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  KAME_HOLD_HINT_MS,
  VOICE_QA_STORAGE_KEYS,
  type VoiceDockController,
} from '../../ts/voiceDock.js';
import { listSources, scanSources } from '../helpers/repo.js';
import { type makeEl, withVoiceDockHarness } from '../helpers/voiceDockHarness.js';

describe('per-episode hold hint (ask-out-loud-hint-tests)', () => {
  const HINT_TEXT = 'Tap to chat · Hold to start talking';
  const FADE_MS = 260;

  /** Builds a controller on fake timers; the chapter key is read from `env.chapterKey` on every call. */
  function withHintHarness(fn: (env: {
    ctrl: VoiceDockController;
    hint: ReturnType<typeof makeEl>;
    pendingTimers: () => number;
    advance: (ms: number) => void;
    setChapter: (key: string) => void;
  }) => void) {
    return withVoiceDockHarness(
      {
        chapterKey: 'episode:brinicle',
        initialStorage: [
          [VOICE_QA_STORAGE_KEYS.enabled, 'true'],
          // A stale global flag from the old storage key must not suppress the per-episode hint.
          ['deepforagers.kameHoldHintShown', 'true'],
        ],
      },
      ({ ctrl, dom, pendingTimers, advance, setChapter }) =>
        fn({ ctrl, hint: dom.kameHoldHint, pendingTimers, advance, setChapter })
    );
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
