import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  QUICK_TOUR_INTERSTITIAL_MS,
  QUICK_TOUR_SEEN_STORAGE_KEY,
  QUICK_TOUR_SLIDES,
  QUICK_TOUR_VIDEO_PLAYBACK_RATE,
  hasSeenQuickTour,
  nextQuickTourSlideIndex,
  shouldAutoOpenQuickTour,
  shouldLoopQuickTourVideo,
  wrapFocusIndex,
} from '../ts/quickTour.js';
import { repoRoot, scanSources } from './helpers/repo.js';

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
  assert.equal(shouldLoopQuickTourVideo({ autoAdvanceActive: false, reducedMotion: false, isFinal: true }), false);
  assert.equal(shouldLoopQuickTourVideo({ autoAdvanceActive: false, reducedMotion: true, isFinal: true }), false);
});

test('nextQuickTourSlideIndex clamps cleanly within slide bounds', () => {
  assert.equal(nextQuickTourSlideIndex(0, -1), 0);
  assert.equal(nextQuickTourSlideIndex(0, 1), 1);
  assert.equal(nextQuickTourSlideIndex(4, 1), 5);
  assert.equal(nextQuickTourSlideIndex(5, 1), 5);
  assert.equal(nextQuickTourSlideIndex(5, -1), 4);
});

test('Quick Tour entry points and Q shortcut badges live in Atlas Explorer menu, Settings, and Shortcuts grids', () => {
  const html = fs.readFileSync(path.join(repoRoot(), 'index.html'), 'utf8');
  const landingPopoverStart = html.indexOf('id="landing-explorer-popover"');
  const landingPopoverEnd = html.indexOf('id="atlas-map-wrap"');
  assert.ok(landingPopoverStart !== -1 && landingPopoverEnd > landingPopoverStart);
  const landingPopoverHtml = html.slice(landingPopoverStart, landingPopoverEnd);
  assert.ok(
    landingPopoverHtml.includes('id="btn-atlas-quick-tour"'),
    'Expected #btn-atlas-quick-tour inside #landing-explorer-popover'
  );
  assert.match(
    landingPopoverHtml,
    /id="btn-atlas-quick-tour"[\s\S]*?<kbd[^>]*>Q<\/kbd>[\s\S]*?<\/button>/
  );

  const settingsPopoverStart = html.indexOf('id="settings-popover"');
  const settingsPopoverEnd = html.indexOf('id="shortcuts-popover"');
  assert.ok(settingsPopoverStart !== -1 && settingsPopoverEnd > settingsPopoverStart);
  const settingsPopoverHtml = html.slice(settingsPopoverStart, settingsPopoverEnd);
  assert.ok(
    settingsPopoverHtml.includes('id="btn-quick-tour"'),
    'Expected #btn-quick-tour inside #settings-popover'
  );
  assert.doesNotMatch(
    settingsPopoverHtml,
    /<kbd[^>]*>[^<]*<\/kbd>/,
    'Settings shows no shortcut letters'
  );

  assert.match(
    html,
    /class="quick-tour-btn-secondary"[^>]*id="btn-quick-tour-highlights"[^>]*>Watch Episode Highlights<\/button>/
  );
  assert.match(
    html,
    /class="quick-tour-btn-primary"[^>]*id="btn-quick-tour-explore"[^>]*>Explore Atlas<\/button>/
  );
  const atlasGridStart = html.indexOf('id="shortcuts-grid-atlas"');
  const atlasGridEnd = html.indexOf('id="shortcuts-grid-expedition"');
  assert.ok(atlasGridStart !== -1 && atlasGridEnd > atlasGridStart);
  assert.ok(
    html.slice(atlasGridStart, atlasGridEnd).includes('<kbd>Q</kbd><span>Open Quick Tour</span>'),
    'Expected Q shortcut row in #shortcuts-grid-atlas'
  );

  const expGridEnd = html.indexOf('</dialog>', atlasGridEnd);
  assert.ok(expGridEnd > atlasGridEnd);
  assert.ok(
    html.slice(atlasGridEnd, expGridEnd).includes('<kbd>Q</kbd><span>Open Quick Tour</span>'),
    'Expected Q shortcut row in #shortcuts-grid-expedition'
  );
});

test('Quick Tour video stage includes bottom chapter progress bar markup', () => {
  const html = fs.readFileSync(path.join(repoRoot(), 'index.html'), 'utf8');
  const stageStart = html.indexOf('id="quick-tour-stage"');
  const stageEnd = html.indexOf('class="quick-tour-copy-band"');
  assert.ok(stageStart !== -1 && stageEnd > stageStart);
  const stageHtml = html.slice(stageStart, stageEnd);
  assert.ok(stageHtml.includes('id="quick-tour-video-progress"'));
  assert.ok(stageHtml.includes('id="quick-tour-video-progress-fill"'));
  assert.ok(stageHtml.includes('id="quick-tour-pause-badge"'));
  assert.ok(stageHtml.includes('id="quick-tour-interstitial"'));
  assert.ok(stageHtml.includes('id="quick-tour-interstitial-kame"'));
  assert.doesNotMatch(
    stageHtml,
    /id="quick-tour-poster"[^>]*\bsrc=/,
    'Quick Tour poster image must stay lazy (no eager src in index.html)'
  );
  assert.doesNotMatch(
    stageHtml,
    /id="quick-tour-interstitial-kame"[^>]*\bsrc=/,
    'Quick Tour interstitial image must stay lazy (no eager src in index.html)'
  );
  assert.doesNotMatch(
    html,
    /id="quick-tour-rail"[^>]*role="tablist"/,
    'Quick Tour rail buttons use aria-current, not tablist/tab semantics'
  );
  const readme = fs.readFileSync(path.join(repoRoot(), 'README.md'), 'utf8');
  assert.doesNotMatch(readme, /corner pill/i, 'README must not describe the removed Highlights corner pill');
  assert.ok(
    fs.existsSync(path.join(repoRoot(), 'media/quick-tour/kame-interstitial.png')),
    'Missing media/quick-tour/kame-interstitial.png'
  );
  assert.equal(QUICK_TOUR_INTERSTITIAL_MS, 1_100);
  assert.equal(QUICK_TOUR_VIDEO_PLAYBACK_RATE, 0.8);
});

test('Quick Tour stage has keyboard accessibility attributes and keydown listener', () => {
  const html = fs.readFileSync(path.join(repoRoot(), 'index.html'), 'utf8');
  const stageTagStart = html.indexOf('id="quick-tour-stage"');
  assert.ok(stageTagStart !== -1, 'quick-tour-stage element must exist');
  const stageTagEnd = html.indexOf('>', stageTagStart);
  const stageTag = html.slice(stageTagStart, stageTagEnd + 1);
  assert.match(stageTag, /role="button"/, 'stage must have role="button"');
  assert.match(stageTag, /tabindex="0"/, 'stage must have tabindex="0"');
  assert.match(
    stageTag,
    /aria-label="Pause or resume tour video"/,
    'stage must have aria-label="Pause or resume tour video"'
  );
  assert.equal(
    scanSources('ts/ui', "stage?.addEventListener('keydown'").length,
    1,
    'exactly one keydown listener on stage'
  );
  const css = fs.readFileSync(path.join(repoRoot(), 'styles/01-base-shell.css'), 'utf8');
  assert.match(css, /\.quick-tour-stage:focus-visible \{\s*outline: 3px solid/, 'stage must have a visible focus ring');
});

test('Settings ends above the story panel (parental-gate-popover-overlap)', () => {
  const css = fs.readFileSync(path.join(repoRoot(), 'styles/02-top-bar-popovers.css'), 'utf8');
  const top = Number(css.match(/\.settings-popover \{[^}]*?\btop: (\d+)px;/)?.[1]);
  const base = Number(css.match(/\.settings-popover \{[^}]*?max-height: calc\(var\(--app-h, 100dvh\) - (\d+)px\);/)?.[1]);
  const inMedia = (query: string): number => {
    const at = css.indexOf(`@media ${query} {\n  .settings-popover {`);
    assert.ok(at !== -1, `no .settings-popover rule for ${query}`);
    return Number(css.slice(at).match(/max-height: calc\(var\(--app-h, 100dvh\) - (\d+)px\);/)?.[1]);
  };
  // Short windows and landscape phones keep the full height under the top bar
  assert.equal(base, 80);
  // Panel bottom = top + --app-h − n, so it clears a story panel that starts s px above the bottom when n − top ≥ s
  const desktop = inMedia('(min-height: 601px)');
  const phone = inMedia('(min-height: 601px) and (max-width: 768px)');
  assert.ok(desktop - top >= 139, `desktop: Settings ends ${desktop - top} px above the bottom, the story panel starts at 139`);
  assert.ok(phone - top >= 106, `phone: Settings ends ${phone - top} px above the bottom, the story panel starts at 106`);
  assert.ok(css.indexOf('(min-height: 601px) and (max-width: 768px)') > css.indexOf('@media (min-height: 601px) {'), 'the phone rule must come last to win');
});

test('Tab stays inside the Quick Tour: the last control leads to the first and back', () => {
  assert.equal(wrapFocusIndex(4, 3, false), 0);
  assert.equal(wrapFocusIndex(4, 0, true), 3);
  assert.equal(wrapFocusIndex(4, 1, false), 2);
  assert.equal(wrapFocusIndex(4, 2, true), 1);
  assert.equal(wrapFocusIndex(4, -1, false), 0, 'focus outside the tour');
  assert.equal(wrapFocusIndex(4, -1, true), 3);
});
