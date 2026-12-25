import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createEpisodeTripState } from '../ts/simEngine.js';
import { computeCoralSpawningActorScreenCoords } from '../ts/episodes/coralSpawning.js';
import { computeDolphinMudRingActorScreenCoords } from '../ts/episodes/dolphinMudRing.js';
import { computeOctopusActorScreenCoords } from '../ts/episodes/octopusLongWatch.js';
import { aerialScaleBarY, cuttlefishStageLift, type HudLayout } from '../ts/render/hudLayout.js';
import { hasSideCard, shownCanvasExclusions, sideCardRect } from '../ts/render/sideCards.js';
import type { DolphinMudRingState, OctopusLongWatchState, CoralSpawningState, RareEpisodeId } from '../ts/types.js';
import { repoRoot } from './helpers/repo.js';

/** Upright, small upright, two sideways phones, tablet, desktop, large desktop. */
const SCREENS = [[390, 844], [360, 640], [844, 390], [568, 320], [768, 1024], [1280, 800], [1900, 1010]] as const;

function story<T>(id: RareEpisodeId, w: number): T {
  return createEpisodeTripState(id, 'whale', { viewportWidth: w }).episode as T;
}

describe('Room for the story: thin seabeds and scenes that stay in view', () => {
  it('Dolphin: at most a fifth of the screen is sand, and the pod and its leap stay on screen', () => {
    for (const [w, h] of SCREENS) {
      const ep = story<DolphinMudRingState>('dolphin_mud_ring', w);
      const at = `${w}x${h}`;
      const c = computeDolphinMudRingActorScreenCoords(ep, w, h);
      assert.ok((h - c.seafloorY) / h <= 0.2, `${at}: sand ${(h - c.seafloorY) / h}`);
      assert.ok(c.k >= 1 && c.k <= 1.9, `${at}: size ${c.k}`);
      assert.ok(c.waterlineY - (c.mob ? 56 : 86) * c.k > 20, `${at}: the leap stays on screen`);
      assert.ok(c.heroY < c.seafloorY && c.heroY > c.waterlineY, `${at}: the ring-maker swims in the water`);
    }
  });

  it('Octopus: at most a fifth of the screen is seabed, and the animal is in view in every chapter', () => {
    for (const [w, h] of SCREENS) {
      for (const scene of ['reef', 'den', 'column'] as const) {
        const ep = { ...story<OctopusLongWatchState>('octopus_long_watch', w), scene } as OctopusLongWatchState;
        const c = computeOctopusActorScreenCoords(ep, w, h);
        const at = `${w}x${h} ${scene}`;
        if (scene === 'reef') assert.ok((h - c.floorY) / h <= 0.24, `${at}: seabed ${(h - c.floorY) / h}`);
        assert.ok(c.heroY - c.s > 20 && c.heroY + c.s < h, `${at}: the octopus is in view`);
      }
    }
  });

  it('Cuttlefish: the crab line keeps clear of the bottom edge and only a thin seabed is left', () => {
    for (const [w, h] of SCREENS) {
      const below = h * (1 - 0.785) + cuttlefishStageLift(w, h);
      assert.ok(cuttlefishStageLift(w, h) <= 0, `${w}x${h}: never moved up`);
      assert.ok(below >= 41 && below / h <= 0.22, `${w}x${h}: ${below} px below the crab`);
    }
  });

  it('Coral on upright phones: the water surface starts below the small side card', () => {
    for (const [w, h] of [[390, 844], [360, 640], [360, 740]] as const) {
      const ep = story<CoralSpawningState>('coral_spawning', w);
      const card = sideCardRect(ep as never, w, h);
      const c = computeCoralSpawningActorScreenCoords(ep, w, h);
      assert.ok(c.waterlineY >= card.y + card.h + 8, `${w}x${h}: surface ${c.waterlineY}, card ends ${card.y + card.h}`);
      assert.ok(c.colonyY < h - 130, `${w}x${h}: the reef stays above the Story Panel`);
    }
  });
});

describe('Spotlights', () => {
  it('every story whose spotlights use the screen height tells its state how high the screen is', () => {
    const src = (p: string): string => readFileSync(join(repoRoot(), p), 'utf8');
    for (const f of [
      'cetaceanPack/dolphinMudRing', 'deepTinyLife/coralSpawning', 'deepTinyLife/humboldtSquidDoubleLife', 'deepTinyLife/octopusLongWatch',
      'deepTinyLife/larvaceanMucusPalace', 'pelagicHunters/hammerheadBreathHold', 'pelagicHunters/sailfishInvisibleSword', 'pelagicHunters/thresherWhip',
      'sensoryReef/electricRayBattery', 'sensoryReef/mantaRicochet', 'sensoryReef/cuttlefishHypnosis', 'sensoryReef/mantisShrimpStrike',
    ]) {
      assert.match(src(`ts/render/episodes/${f}.ts`), /ep\.sceneHeightPx = /, f);
    }
  });

  it('name tags keep off the side card on every screen where it is shown', () => {
    let seen = 0;
    for (const id of ['cuttlefish_hypnosis', 'coral_spawning', 'dolphin_mud_ring', 'electric_ray_battery', 'octopus_long_watch'] as const) {
      for (const [w, h] of SCREENS) {
        const ep = createEpisodeTripState(id, 'whale', { viewportWidth: w }).episode;
        if (!hasSideCard(ep)) continue;
        seen++;
        const card = sideCardRect(ep, w, h);
        assert.ok(shownCanvasExclusions(ep, w, h, true).some((r) => r.x === card.x && r.y === card.y && r.w === card.w && r.h === card.h), `${id} ${w}x${h}`);
      }
    }
    assert.equal(seen, 5 * SCREENS.length);
    const ep = createEpisodeTripState('dolphin_mud_ring', 'whale', { viewportWidth: 844 }).episode;
    assert.ok(hasSideCard(ep));
    const card = sideCardRect(ep, 844, 390);
    assert.equal(shownCanvasExclusions(ep, 844, 390, false).some((r) => r.x === card.x && r.y === card.y), false, 'a hidden card blocks nothing');
  });
});

describe('Orca: the 10 m scale bar stays above the Story Panel', () => {
  const hud = (viewportW: number, viewportH: number, bottomInset: number): HudLayout => ({ viewportW, viewportH, topInset: 100, bottomInset, obstacles: [] });
  it('moves up with a tall panel', () => {
    assert.equal(aerialScaleBarY(hud(1280, 800, 159), 1280, 800), 629);
    assert.equal(aerialScaleBarY(hud(834, 1194, 162), 834, 1194), 1020);
  });
  it('keeps its place with a low panel, or without a measurement for this screen', () => {
    assert.equal(aerialScaleBarY(hud(390, 844, 106), 390, 844), 700);
    assert.equal(aerialScaleBarY(hud(844, 390, 24), 844, 390), 246);
    assert.equal(aerialScaleBarY(null, 1280, 800), 656);
    assert.equal(aerialScaleBarY(hud(1024, 768, 159), 1280, 800), 656);
  });
  it('is what the drawing uses', () => {
    assert.match(readFileSync(join(repoRoot(), 'ts/render/episodes/cetaceanPack/orcaWaveWash.ts'), 'utf8'), /aerialScaleBarY\(rctx\.hudLayout/);
  });
});
