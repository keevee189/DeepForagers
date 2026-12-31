import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SCREENSAVER_CLIPS,
  SCREENSAVER_DIVER_CLIPS,
  SCREENSAVER_TOUCH_PROMPT_ARM_MS,
  SCREENSAVER_TOUCH_PROMPT_MS,
  classifyReelTap,
  createScreensaverBag,
  getScreensaverEditorialTitle,
  type ScreensaverClipId,
} from '../ts/screensaver.js';
import { EPISODE_CATALOG } from '../ts/episodes.js';
import { DIVER_ORDER } from '../ts/divers.js';
import {
  createDiveTripState,
  createEpisodeTripState,
  createSimRuntime,
  getDiverPhaseStepIndex,
  seekDiverToStep,
  seekEpisodeToChapter,
  seekEpisodeToSec,
  stepSimulation,
} from '../ts/simEngine.js';
import { parseAppRoute } from '../ts/routing.js';
import { parseUserSettings } from '../ts/chatContext.js';
import type { DiverSpecies, RareEpisodeId } from '../ts/types.js';

const REPLAY_EPISODES = new Set<RareEpisodeId>([
  'thresher_whip',
  'swordfish_bullet_time',
  'gannet_plunge_dive',
  'mantis_shrimp_strike',
  'sailfish_invisible_sword',
]);

function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test('SCREENSAVER_CLIPS covers every RareEpisodeId with valid non-completing windows', () => {
  const catalogIds = Object.keys(EPISODE_CATALOG) as RareEpisodeId[];
  const clipIds = Object.keys(SCREENSAVER_CLIPS) as RareEpisodeId[];
  assert.equal(clipIds.length, catalogIds.length);
  for (const id of catalogIds) {
    const clip = SCREENSAVER_CLIPS[id];
    assert.ok(clip, `Missing clip for ${id}`);
    assert.equal(clip.episodeId, id);
    assert.ok(clip.startSec >= 0, `${id} startSec must be >= 0`);
    const maxDur = REPLAY_EPISODES.has(id) ? 12 : 9;
    assert.ok(
      clip.durationSec >= 7 && clip.durationSec <= maxDur,
      `${id} durationSec ${clip.durationSec} out of [7, ${maxDur}]`
    );
    const state = createEpisodeTripState(id, 'whale', {
      viewportWidth: 1280,
      pxPerMeter: 18,
      xrayMode: clip.xray,
      rng: makeSeededRng(1),
    });
    const epDuration = state.episode!.duration;
    assert.ok(
      clip.startSec + clip.durationSec < epDuration,
      `${id} window (${clip.startSec} + ${clip.durationSec}) must end before episode duration (${epDuration})`
    );
  }
});

test('SCREENSAVER_DIVER_CLIPS covers every Hero Forager with valid durations', () => {
  const diverIds = [...DIVER_ORDER];
  const clipIds = Object.keys(SCREENSAVER_DIVER_CLIPS) as DiverSpecies[];
  assert.equal(clipIds.length, diverIds.length);
  for (const id of diverIds) {
    const clip = SCREENSAVER_DIVER_CLIPS[id];
    assert.ok(clip, `Missing diver clip for ${id}`);
    assert.equal(clip.diver, id);
    assert.ok(clip.durationSec >= 7 && clip.durationSec <= 9);
  }
});

test('createScreensaverBag shuffles every clip (episodes + divers), avoids repeat at boundary, and is deterministic', () => {
  const allIds: ScreensaverClipId[] = [
    ...(Object.keys(SCREENSAVER_CLIPS) as RareEpisodeId[]),
    ...(Object.keys(SCREENSAVER_DIVER_CLIPS) as DiverSpecies[]),
  ];
  const bagA = createScreensaverBag(makeSeededRng(42), null);
  const bagB = createScreensaverBag(makeSeededRng(42), null);
  assert.deepEqual(bagA, bagB);
  assert.equal(bagA.length, allIds.length);
  assert.equal(new Set(bagA).size, allIds.length);

  for (const avoid of allIds) {
    const bag = createScreensaverBag(makeSeededRng(99), avoid);
    assert.equal(bag.length, allIds.length);
    assert.equal(new Set(bag).size, allIds.length);
    assert.notEqual(bag[0], avoid);
  }
});

test('seekEpisodeToSec is deterministic and clears popups, spotlight, and completion', () => {
  const makeEnv = (seed: number) => ({
    viewportWidth: 1280,
    pxPerMeter: 18,
    rng: makeSeededRng(seed),
  });
  const state1 = createEpisodeTripState('barreleye_thief', 'whale', makeEnv(7));
  const rt1 = createSimRuntime(1, makeSeededRng(7));
  seekEpisodeToSec(state1, 'barreleye_thief', 28, makeEnv(7), rt1, { xray: true });

  const state2 = createEpisodeTripState('barreleye_thief', 'whale', makeEnv(7));
  const rt2 = createSimRuntime(1, makeSeededRng(7));
  seekEpisodeToSec(state2, 'barreleye_thief', 28, makeEnv(7), rt2, { xray: true });

  assert.equal(state1.xrayMode, true);
  assert.equal(state1.episode?.elapsed, state2.episode?.elapsed);
  assert.equal(state1.whale.depth, state2.whale.depth);
  assert.equal(state1.popups.length, 0);
  assert.equal(state1.activeSpotlight, null);
  assert.equal(state1.episode?.completed, false);
  assert.equal(rt1.pendingSpotlight, null);

  const chEvents = seekEpisodeToChapter(state1, 2, makeEnv(7), rt1);
  assert.deepEqual(chEvents, [
    { kind: 'announce_episode_chapter', chapter: 2 },
    { kind: 'sync_mission_hud' },
  ]);
  assert.equal(state1.episode?.chapter, 2);
});

test('parseAppRoute treats ?reel as landing and parseUserSettings ignores legacy idleReel gracefully', () => {
  assert.deepEqual(parseAppRoute('?reel'), { kind: 'landing', atlas: null, guideTab: null });
  assert.deepEqual(parseAppRoute('?reel=1&atlas=ross_sea'), {
    kind: 'landing',
    atlas: 'ross_sea',
    guideTab: null,
  });

  const legacy = parseUserSettings(
    JSON.stringify({ speed: 1.5, sound: false, narrator: true, xray: false, idleReel: false })
  );
  assert.deepEqual(legacy, { speed: 1.5, sound: false, narrator: true, liveCaptions: true, kameChallengesEnabled: true, xray: false, storyPanel: false });
  assert.equal('idleReel' in legacy, false);
});

test('getScreensaverEditorialTitle returns HERO FORAGER for divers and DEEP-SEA STORY for rare episodes', () => {
  for (const diver of DIVER_ORDER) {
    const ed = getScreensaverEditorialTitle(diver);
    assert.equal(ed.eyebrow, 'HERO FORAGER');
    assert.ok(ed.title.length > 0, `${diver} editorial title must be non-empty`);
  }
  for (const epId of Object.keys(EPISODE_CATALOG) as RareEpisodeId[]) {
    const ed = getScreensaverEditorialTitle(epId);
    assert.equal(ed.eyebrow, 'DEEP-SEA STORY');
    assert.equal(ed.title, EPISODE_CATALOG[epId].title);
  }
});

test('every Hero Forager reel clip seeks to its step and plays its window without completing the dive', () => {
  for (const diver of DIVER_ORDER) {
    const clip = SCREENSAVER_DIVER_CLIPS[diver];
    const env = { viewportWidth: 1280, pxPerMeter: 4.5, rng: makeSeededRng(5) };
    const state = createDiveTripState(diver, clip.mode, {
      viewportWidth: env.viewportWidth,
      pxPerMeter: env.pxPerMeter,
      xrayMode: clip.xray,
    });
    const runtime = createSimRuntime(1, makeSeededRng(5));
    seekDiverToStep(state, clip.stepIndex, env, runtime);
    assert.equal(
      getDiverPhaseStepIndex(state.phase),
      clip.stepIndex,
      `${diver}: seek landed on phase ${state.phase}, expected step ${clip.stepIndex}`
    );
    for (let t = 0; t < clip.durationSec; t += 0.1) {
      stepSimulation(state, 0.1, env, runtime);
      assert.notEqual(state.phase, 'COMPLETE', `${diver}: dive completed ${t.toFixed(1)} s into its reel clip`);
    }
  }
});

test('classifyReelTap: mouse reveals the pill, touch/pen off the pill opens the prompt, nothing reacts while it is open', () => {
  for (const pointerType of ['mouse', '']) {
    assert.equal(classifyReelTap({ pointerType, onPillControl: false, promptOpen: false }), 'reveal_pill');
    assert.equal(classifyReelTap({ pointerType, onPillControl: true, promptOpen: false }), 'reveal_pill');
  }
  for (const pointerType of ['touch', 'pen']) {
    assert.equal(classifyReelTap({ pointerType, onPillControl: false, promptOpen: false }), 'open_prompt');
    assert.equal(classifyReelTap({ pointerType, onPillControl: true, promptOpen: false }), 'ignore');
  }
  for (const pointerType of ['mouse', 'touch', 'pen']) {
    for (const onPillControl of [false, true]) {
      assert.equal(classifyReelTap({ pointerType, onPillControl, promptOpen: true }), 'ignore');
    }
  }
});

test('touch prompt timing constants match the approved fix spec (10 s auto-resume, 300 ms arm delay)', () => {
  assert.equal(SCREENSAVER_TOUCH_PROMPT_MS, 10_000);
  assert.equal(SCREENSAVER_TOUCH_PROMPT_ARM_MS, 300);
});
