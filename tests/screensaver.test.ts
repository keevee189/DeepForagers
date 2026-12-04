import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SCREENSAVER_CLIPS,
  SCREENSAVER_DIVER_CLIPS,
  createScreensaverBag,
  type ScreensaverClipId,
} from '../ts/screensaver.js';
import { EPISODE_CATALOG } from '../ts/episodes.js';
import { DIVER_ORDER } from '../ts/divers.js';
import {
  createEpisodeTripState,
  createSimRuntime,
  seekEpisodeToChapter,
  seekEpisodeToSec,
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

test('SCREENSAVER_DIVER_CLIPS covers all 6 Hero Foragers with valid durations', () => {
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

test('createScreensaverBag shuffles all 27 clips (episodes + divers), avoids repeat at boundary, and is deterministic', () => {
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

test('parseAppRoute treats ?reel as landing and parseUserSettings defaults idleReel to true', () => {
  assert.deepEqual(parseAppRoute('?reel'), { kind: 'landing', atlas: null, guideTab: null });
  assert.deepEqual(parseAppRoute('?reel=1&atlas=ross_sea'), {
    kind: 'landing',
    atlas: 'ross_sea',
    guideTab: null,
  });

  const legacy = parseUserSettings(JSON.stringify({ speed: 1, sound: true, narrator: true, xray: true }));
  assert.equal(legacy.idleReel, true);

  const disabled = parseUserSettings(JSON.stringify({ idleReel: false }));
  assert.equal(disabled.idleReel, false);
});
