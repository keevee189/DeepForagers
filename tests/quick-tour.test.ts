import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  QUICK_TOUR_SEEN_STORAGE_KEY,
  QUICK_TOUR_SLIDES,
  hasSeenQuickTour,
  nextQuickTourSlideIndex,
  shouldAutoOpenQuickTour,
  shouldLoopQuickTourVideo,
} from '../ts/quickTour.js';
import { repoRoot } from './helpers/repo.js';

test('QUICK_TOUR_SLIDES matches locked 6-slide copy deck, poster paths, and video files on disk', () => {
  assert.equal(QUICK_TOUR_SLIDES.length, 6);
  assert.equal(QUICK_TOUR_SEEN_STORAGE_KEY, 'deepforagers.quickTourSeen');
  const root = repoRoot();

  for (let i = 0; i < QUICK_TOUR_SLIDES.length; i++) {
    const slide = QUICK_TOUR_SLIDES[i]!;
    assert.equal(slide.index, i);
    assert.ok(slide.eyebrow.startsWith(`SLIDE ${i + 1} · `));
    assert.ok(slide.title.length > 0);
    assert.ok(slide.body.length > 0);
    assert.ok(slide.desktopPills.length <= 2, 'max 2 desktop pills per slide');
    assert.equal(slide.posterSrc, `/media/quick-tour/slide-${i + 1}.jpg`);
    assert.equal(slide.videoSrc, `/media/quick-tour/slide-${i + 1}.mp4`);
    assert.ok(fs.existsSync(path.join(root, slide.posterSrc.slice(1))), `Missing ${slide.posterSrc}`);
    assert.ok(fs.existsSync(path.join(root, slide.videoSrc.slice(1))), `Missing ${slide.videoSrc}`);
    assert.equal(slide.isFinal, i === 5);
  }
});

test('hasSeenQuickTour accepts only explicit true/1 values', () => {
  assert.equal(hasSeenQuickTour(null), false);
  assert.equal(hasSeenQuickTour(''), false);
  assert.equal(hasSeenQuickTour('0'), false);
  assert.equal(hasSeenQuickTour('false'), false);
  assert.equal(hasSeenQuickTour('1'), true);
  assert.equal(hasSeenQuickTour('true'), true);
  assert.equal(hasSeenQuickTour(' TRUE '), true);
});

test('shouldAutoOpenQuickTour suppresses ?test=true, seen state, non-landing, started, and reel', () => {
  assert.equal(
    shouldAutoOpenQuickTour({
      seen: false,
      search: '',
      isLanding: true,
      screensaverActive: false,
      started: false,
    }),
    true
  );
  assert.equal(
    shouldAutoOpenQuickTour({
      seen: false,
      search: '?test=true',
      isLanding: true,
      screensaverActive: false,
      started: false,
    }),
    false
  );
  assert.equal(
    shouldAutoOpenQuickTour({
      seen: true,
      search: '',
      isLanding: true,
      screensaverActive: false,
      started: false,
    }),
    false
  );
  assert.equal(
    shouldAutoOpenQuickTour({
      seen: false,
      search: '',
      isLanding: false,
      screensaverActive: false,
      started: false,
    }),
    false
  );
  assert.equal(
    shouldAutoOpenQuickTour({
      seen: false,
      search: '',
      isLanding: true,
      screensaverActive: true,
      started: false,
    }),
    false
  );
  assert.equal(
    shouldAutoOpenQuickTour({
      seen: false,
      search: '',
      isLanding: true,
      screensaverActive: false,
      started: true,
    }),
    false
  );
});

test('shouldLoopQuickTourVideo omits loop while auto-advance is active and loops when paused or reduced-motion', () => {
  assert.equal(shouldLoopQuickTourVideo({ autoAdvanceActive: true, reducedMotion: false }), false);
  assert.equal(shouldLoopQuickTourVideo({ autoAdvanceActive: false, reducedMotion: false }), true);
  assert.equal(shouldLoopQuickTourVideo({ autoAdvanceActive: true, reducedMotion: true }), true);
  assert.equal(shouldLoopQuickTourVideo({ autoAdvanceActive: false, reducedMotion: true }), true);
});

test('nextQuickTourSlideIndex clamps cleanly within slide bounds', () => {
  assert.equal(nextQuickTourSlideIndex(0, -1), 0);
  assert.equal(nextQuickTourSlideIndex(0, 1), 1);
  assert.equal(nextQuickTourSlideIndex(4, 1), 5);
  assert.equal(nextQuickTourSlideIndex(5, 1), 5);
  assert.equal(nextQuickTourSlideIndex(5, -1), 4);
});
