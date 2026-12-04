/**
 * Guard tests for `plans/fixes/hero-inspect-zoom`: every X-Ray hero (Hero Divers and Rare Ocean Episode
 * stars) must support the 2× X-Ray Inspect Zoom, so a new episode can't silently skip it again.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  EPISODE_INSPECT_HEROES,
  EPISODE_INSPECT_HEROES_PENDING,
  applyHeroInspect,
  computeHeroInspectTargetZoom,
  computeHeroInspectTransform,
  invertHeroInspect,
  isEpisodeInspectHeroFeature,
  isInspectHeroTarget,
  shouldHoldInspectAfterCard,
  stepHeroInspectZoom,
} from '../ts/data.js';
import { EPISODE_CATALOG, getEpisodeFeatureFact } from '../ts/episodes.js';
import {
  computeEpisodeHeroInspectTransform,
  computeEpisodeInspectBadgeY,
  computeInspectBadgeX,
  hitTestScene,
} from '../ts/renderer.js';
import { createEpisodeTripState, createSimRuntime, seekEpisodeToChapter } from '../ts/simEngine.js';
import type { HoveredTarget, RareEpisodeId, SimulationState } from '../ts/types.js';

const VW = 1280;
const VH = 800;

/** Episodes with no single X-Ray animal body to look inside (settled in the fix spec's Decision Log). */
const NO_INSPECT_HERO: readonly RareEpisodeId[] = ['brinicle', 'hydrothermal', 'whalefall', 'dvm'];

const ALL_EPISODES = Object.keys(EPISODE_CATALOG) as RareEpisodeId[];
const ZOOMABLE = Object.keys(EPISODE_INSPECT_HEROES) as RareEpisodeId[];

/** Scans the viewport for a point whose (unzoomed) hit is one of the episode hero's own features. */
function findHeroPoint(state: SimulationState): { x: number; y: number; hit: HoveredTarget } | null {
  const kind = state.episode?.kind ?? null;
  for (let y = 120; y < VH - 120; y += 8) {
    for (let x = 120; x < VW - 120; x += 8) {
      const hit = hitTestScene(state, x, y, VW, VH);
      if (isInspectHeroTarget(kind, hit) && hit) return { x, y, hit };
    }
  }
  return null;
}

describe('2× X-Ray Inspect Zoom for every hero (hero-inspect-zoom)', () => {
  it('accounts for every Rare Ocean Episode: zoomable, pending (Batch 2), or no X-Ray hero', () => {
    for (const id of ALL_EPISODES) {
      const buckets = [
        ZOOMABLE.includes(id),
        EPISODE_INSPECT_HEROES_PENDING.includes(id),
        NO_INSPECT_HERO.includes(id),
      ].filter(Boolean).length;
      assert.equal(buckets, 1, `${id} must be in exactly one inspect-zoom bucket`);
    }
    assert.equal(ZOOMABLE.length + EPISODE_INSPECT_HEROES_PENDING.length, 15, '15 episode X-Ray heroes in total');
  });

  it('registers only real clickable features of each hero', () => {
    for (const id of ZOOMABLE) {
      const ids = EPISODE_INSPECT_HEROES[id] ?? [];
      assert.ok(ids.length > 0, `${id} lists hero features`);
      for (const featureId of ids) {
        const fact = getEpisodeFeatureFact(id, featureId);
        assert.ok(fact.name.length > 0, `${id}:${featureId} has a fact card`);
      }
    }
  });

  it('treats a hero feature like the Hero Diver, and nothing else', () => {
    assert.equal(isInspectHeroTarget(null, { kind: 'hero' }), true);
    assert.equal(isInspectHeroTarget('mantis_shrimp_strike', { kind: 'hero' }), false);
    assert.equal(
      isInspectHeroTarget('mantis_shrimp_strike', { kind: 'episode_feature', featureId: 'mantis_dactyl_club' }),
      true
    );
    assert.equal(
      isInspectHeroTarget('mantis_shrimp_strike', { kind: 'episode_feature', featureId: 'mantis_cavitation_flash' }),
      false
    );
    assert.equal(
      isInspectHeroTarget('iguana_cold_dive', { kind: 'episode_feature', featureId: 'iguana_algae' }),
      false
    );
    // A feature of another episode never counts.
    assert.equal(isEpisodeInspectHeroFeature('barreleye_thief', 'mantis_dactyl_club'), false);
    assert.equal(isEpisodeInspectHeroFeature(null, 'barreleye_eyes'), false);
    assert.equal(isInspectHeroTarget('mantis_shrimp_strike', null), false);
  });

  it('eases a hovered, paused X-Ray episode hero to 2× and back to 1×', () => {
    for (const id of ZOOMABLE) {
      const featureId = (EPISODE_INSPECT_HEROES[id] ?? [])[0]!;
      const hovered = isInspectHeroTarget(id, { kind: 'episode_feature', featureId });
      const target = computeHeroInspectTargetZoom(true, true, hovered ? 'hero' : null, false);
      assert.equal(target, 2.0, `${id} zooms when paused + X-Ray + hero hovered`);
      assert.equal(computeHeroInspectTargetZoom(false, true, hovered ? 'hero' : null, false), 1.0, `${id} playing → 1×`);
      let z = 1;
      for (let i = 0; i < 60; i++) z = stepHeroInspectZoom(z, target, 0.016);
      assert.equal(z, 2.0);
    }
  });

  it('keeps the inspected point fixed when it is HUD-safe and clamps it clear of the edges otherwise', () => {
    const center = computeHeroInspectTransform(2, { x: 640, y: 400 }, VW, VH);
    assert.ok(center);
    assert.deepEqual(applyHeroInspect(center, 640, 400), { x: 640, y: 400 });
    assert.deepEqual(applyHeroInspect(center, 660, 410), { x: 680, y: 420 });

    const corner = computeHeroInspectTransform(2, { x: 40, y: 30 }, VW, VH);
    assert.ok(corner);
    assert.equal(corner.dx, 250);
    assert.equal(corner.dy, 165);

    // Round trip, and identity at 1× or without a pivot.
    const back = invertHeroInspect(corner, ...Object.values(applyHeroInspect(corner, 123, 456)) as [number, number]);
    assert.ok(Math.abs(back.x - 123) < 1e-9 && Math.abs(back.y - 456) < 1e-9);
    assert.equal(computeHeroInspectTransform(1, { x: 1, y: 1 }, VW, VH), null);
    assert.equal(computeHeroInspectTransform(2, null, VW, VH), null);
    // Half-way through the ease the destination is half-way to the safe point.
    // With measured HUD insets, a hero lying low (seabed) is lifted clear of the Story Dock.
    const low = computeHeroInspectTransform(2, { x: 640, y: 560 }, VW, VH, { top: 70, bottom: 190 });
    assert.ok(low);
    assert.equal(low.dy, VH - 190 - 140);
    assert.equal(computeHeroInspectTransform(2, { x: 640, y: 400 }, VW, VH, { top: 70, bottom: 190 })?.dy, 400);
    const half = computeHeroInspectTransform(1.5, { x: 40, y: 30 }, VW, VH);
    assert.ok(half);
    assert.equal(half.dx, 145);
  });

  it('hit-tests each zoomable hero where it is drawn under the 2× zoom', () => {
    for (const id of ZOOMABLE) {
      let state = createEpisodeTripState(id, 'whale', { viewportWidth: VW, xrayMode: true });
      let found = findHeroPoint(state);
      for (let ch = 1; ch <= 3 && !found; ch++) {
        seekEpisodeToChapter(state, ch as 1 | 2 | 3, { viewportWidth: VW, pxPerMeter: 4.5 }, createSimRuntime(0));
        found = findHeroPoint(state);
      }
      assert.ok(found, `${id}: a hero feature is hittable on screen`);

      // Zoom around the found point: the point under the cursor still hits the hero.
      state = { ...state, heroInspectZoom: 2, heroInspectPivot: { x: found.x, y: found.y } };
      const xf = computeEpisodeHeroInspectTransform(state, VW, VH);
      assert.ok(xf, `${id} has an active inspect transform`);
      const atPivot = applyHeroInspect(xf, found.x, found.y);
      assert.deepEqual(hitTestScene(state, atPivot.x, atPivot.y, VW, VH), found.hit, `${id}: pivot still hits the hero`);

      // With the pivot 12 px away, the hero point is drawn (and must hit) at its magnified position,
      // while its old unzoomed position no longer counts as the hero unless the magnified body covers it.
      const offPivot = { ...state, heroInspectPivot: { x: found.x + 12, y: found.y } };
      const xf2 = computeEpisodeHeroInspectTransform(offPivot, VW, VH);
      assert.ok(xf2);
      const moved = applyHeroInspect(xf2, found.x, found.y);
      assert.ok(Math.hypot(moved.x - found.x, moved.y - found.y) > 1, `${id}: the point moves under the zoom`);
      assert.deepEqual(
        hitTestScene(offPivot, moved.x, moved.y, VW, VH),
        found.hit,
        `${id}: magnified hero point hits the same hero feature`
      );
    }
  });

  it('keeps the 2× badge clear of the Story Dock and the top chrome', () => {
    // Plenty of room below → badge sits below the hero, as for the Hero Divers.
    assert.equal(computeEpisodeInspectBadgeY(300, 1, VH, 80, 140), 300 + 148 + 28);
    // Hero low on screen → badge flips above it instead of hiding under the Story Dock.
    const flipped = computeEpisodeInspectBadgeY(530, 1, VH, 80, 140);
    assert.equal(flipped, 530 - 148 - 28);
    assert.ok(flipped + 11 <= VH - 140);
    // Never under the top bar.
    assert.ok(computeEpisodeInspectBadgeY(200, 1, VH, 80, 520) >= 80 + 11);
  });

  it('slides the 2× badge out from under a side HUD card', () => {
    const missionCard = { x: 10, y: 70, w: 260, h: 250 };
    // Badge centred at x=180 would sit under the card → moves to its right.
    const bx = computeInspectBadgeX(180, 200, 300, 22, VW, [missionCard]);
    assert.equal(bx, 10 + 260 + 8 + 150);
    // Below the card → untouched.
    assert.equal(computeInspectBadgeX(400, 400, 300, 22, VW, [missionCard]), 400);
  });

  it('holds the 2× zoom after a hero card closes only on touch-only screens (Review D1)', () => {
    assert.equal(shouldHoldInspectAfterCard(true, true, true, true), true);
    assert.equal(shouldHoldInspectAfterCard(false, true, true, true), false, 'mouse screens resume as before');
    assert.equal(shouldHoldInspectAfterCard(true, false, true, true), false, 'not a hero card / not latched');
    assert.equal(shouldHoldInspectAfterCard(true, true, false, true), false, 'X-Ray off');
    assert.equal(shouldHoldInspectAfterCard(true, true, true, false), false, 'already playing');
  });

  it('never applies the episode transform to Hero Divers or pending episodes', () => {
    const pending = EPISODE_INSPECT_HEROES_PENDING[0]!;
    const s = createEpisodeTripState(pending, 'whale', { viewportWidth: VW });
    assert.equal(
      computeEpisodeHeroInspectTransform({ ...s, heroInspectZoom: 2, heroInspectPivot: { x: 640, y: 400 } }, VW, VH),
      null
    );
  });
});
