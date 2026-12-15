/**
 * Guard tests for `plans/fixes/hero-inspect-zoom`: every X-Ray hero (Hero Divers and Rare Ocean Episode
 * stars) must support the 2× X-Ray Inspect Zoom, so a new episode can't silently skip it again.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  EPISODE_INSPECT_GROUPS,
  EPISODE_INSPECT_HEROES,
  applyHeroInspect,
  computeHeroInspectTargetZoom,
  computeHeroInspectTransform,
  invertHeroInspect,
  isEpisodeInspectHeroFeature,
  isHeroInspectCard,
  isInspectHeroTarget,
  keepHeroInspectPointOnScreen,
  sameInspectHeroGroup,
  shouldHoldInspectAfterCard,
  stepHeroInspectZoom,
} from '../ts/data.js';
import { EPISODE_CATALOG, getEpisodeFeatureFact } from '../ts/episodes.js';
import {
  computeEpisodeHeroInspectTransform,
  computeEpisodeInspectBadgeY,
  computeInspectBadgeX,
  depthToScreenY,
  hitTestScene,
} from '../ts/renderer.js';
import { computeBubbleNetLeadPose } from '../ts/render/episodes.js';
import { createEpisodeTripState, createSimRuntime, seekEpisodeToChapter } from '../ts/simEngine.js';
import type { HoveredTarget, RareEpisodeId, SimulationState } from '../ts/types.js';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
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
  it('gives every Rare Ocean Episode with an X-Ray hero the zoom (all 20)', () => {
    for (const id of ALL_EPISODES) {
      assert.notEqual(ZOOMABLE.includes(id), NO_INSPECT_HERO.includes(id), `${id}: zoomable xor no X-Ray hero`);
    }
    assert.equal(ZOOMABLE.length, 20, '20 episode X-Ray heroes');
  });

  it('wraps each registered hero renderer in the shared inspect zoom (registry/renderer drift guard)', () => {
    const episodesDir = path.join(REPO_ROOT, 'ts', 'render', 'episodes');
    const src = (fs.readdirSync(episodesDir, { recursive: true }) as string[])
      .filter((f) => f.endsWith('.ts'))
      .map((f) => fs.readFileSync(path.join(episodesDir, f), 'utf8'))
      .join('\n');
    const RENDERERS: Record<RareEpisodeId, string> = {
      brinicle: 'drawBrinicleEpisode',
      hydrothermal: 'drawHydrothermalEpisode',
      whalefall: 'drawWhaleFallEpisode',
      dvm: 'drawDvmEpisode',
      bubble_net: 'drawBubbleNetEpisode',
      orca_wave_wash: 'drawOrcaWaveWashEpisode',
      brine_pool: 'drawBrinePoolEpisode',
      barreleye_thief: 'drawBarreleyeEpisode',
      thresher_whip: 'drawThresherWhipEpisode',
      blue_whale_gulp: 'drawBlueWhaleGulpEpisode',
      iguana_cold_dive: 'drawIguanaColdDiveEpisode',
      swordfish_bullet_time: 'drawSwordfishBulletTimeEpisode',
      gannet_plunge_dive: 'drawGannetPlungeEpisode',
      cuttlefish_hypnosis: 'drawCuttlefishHypnosisEpisode',
      mantis_shrimp_strike: 'drawMantisShrimpStrikeEpisode',
      manta_ricochet: 'drawMantaRicochetEpisode',
      electric_ray_battery: 'drawElectricRayBatteryEpisode',
      hammerhead_breath_hold: 'drawHammerheadBreathHoldEpisode',
      sailfish_invisible_sword: 'drawSailfishInvisibleSwordEpisode',
      octopus_long_watch: 'drawOctopusLongWatchEpisode',
      humboldt_squid_double_life: 'drawHumboldtSquidEpisode',
      larvacean_mucus_palace: 'drawLarvaceanEpisode',
      coral_spawning: 'drawCoralSpawningEpisode',
      dolphin_mud_ring: 'drawDolphinMudRingEpisode',
    };
    for (const id of ALL_EPISODES) {
      const name = RENDERERS[id];
      const start = src.indexOf(`export function ${name}(`);
      assert.ok(start >= 0, `${id}: renderer ${name} exists`);
      const next = src.indexOf('\nexport function ', start + 1);
      const body = src.slice(start, next < 0 ? undefined : next);
      const wraps = (body.match(/beginHeroInspect\(/g) ?? []).length;
      const ends = (body.match(/endHeroInspect\(/g) ?? []).length;
      if (ZOOMABLE.includes(id)) {
        assert.ok(wraps > 0, `${id}: ${name} draws its hero inside beginHeroInspect`);
        assert.equal(wraps, ends, `${id}: every beginHeroInspect has an endHeroInspect`);
      } else {
        assert.equal(wraps, 0, `${id}: no X-Ray hero, no inspect zoom`);
      }
    }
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

  it('zooms only the inspected hero animal in two-hero and group episodes', () => {
    // Orca episode: the lead orca and the Weddell seal are separate heroes.
    assert.ok(EPISODE_INSPECT_GROUPS.orca_wave_wash);
    assert.equal(sameInspectHeroGroup('orca_wave_wash', 'orca_wave_pod', 'orca_wave_seal'), false);
    assert.equal(sameInspectHeroGroup('orca_wave_wash', 'orca_wave_seal', 'orca_wave_seal'), true);
    assert.equal(sameInspectHeroGroup('orca_wave_wash', undefined, 'orca_wave_seal'), true);
    assert.equal(sameInspectHeroGroup('sailfish_invisible_sword', 'sailfish_bill', 'sailfish_sail'), true);
    assert.equal(sameInspectHeroGroup('octopus_long_watch', 'octopus_mother', 'octopus_optic_glands'), true);
    assert.equal(sameInspectHeroGroup('humboldt_squid_double_life', 'humboldt_squid', 'humboldt_beak'), true);
    assert.equal(sameInspectHeroGroup('coral_spawning', 'coral_polyp_colony', 'coral_cryptochrome'), true);
    // Other pod members open the same card but never trigger the zoom.
    const member = { kind: 'episode_feature', featureId: 'orca_wave_pod', groupMember: true } as const;
    assert.equal(isInspectHeroTarget('orca_wave_wash', member), false);
    assert.equal(isInspectHeroTarget('orca_wave_wash', { kind: 'episode_feature', featureId: 'orca_wave_pod' }), true);

    // While the seal is zoomed, the lead orca keeps its unzoomed hitbox (and vice versa).
    const state = createEpisodeTripState('orca_wave_wash', 'whale', { viewportWidth: VW, xrayMode: true });
    const found = findHeroPoint(state);
    assert.ok(found);
    const other = found.hit.kind === 'episode_feature' && found.hit.featureId === 'orca_wave_seal' ? 'orca_wave_pod' : 'orca_wave_seal';
    const zoomedOther = {
      ...state,
      heroInspectZoom: 2,
      heroInspectPivot: { x: 200, y: 200, featureId: other },
    } as SimulationState;
    assert.deepEqual(hitTestScene(zoomedOther, found.x, found.y, VW, VH), found.hit, 'the other hero is not zoomed');
  });

  it('latches the zoom only for cards opened from the hero itself (Batch 2 review M1)', () => {
    assert.equal(isHeroInspectCard('diver', 'whale', undefined, null), true);
    assert.equal(isHeroInspectCard('episode_feature', 'bubble_net_pod', true, 'bubble_net'), true);
    assert.equal(isHeroInspectCard('episode_feature', 'bubble_net_pod', false, 'bubble_net'), false, 'pod member');
    assert.equal(isHeroInspectCard('episode_feature', 'bubble_net_pod', undefined, 'bubble_net'), false);
    assert.equal(isHeroInspectCard('episode_feature', 'gannet_baitball', true, 'gannet_plunge_dive'), false);
  });

  it('tells the lead humpback apart from the rest of the bubble-net pod', () => {
    const state = createEpisodeTripState('bubble_net', 'whale', { viewportWidth: VW, xrayMode: true });
    const ep = state.episode;
    assert.ok(ep && ep.kind === 'bubble_net');
    const anchorSx = ep.anchorX - state.cameraX;
    const leadY = depthToScreenY(ep.leadWhaleDepthM, state.cameraDepth, state.pxPerMeter, VH);
    const pose = computeBubbleNetLeadPose(ep, anchorSx, leadY);
    assert.deepEqual(hitTestScene(state, pose.wx, pose.wy, VW, VH), { kind: 'episode_feature', featureId: 'bubble_net_pod' });
    // A point of the pod box well away from the lead whale is a non-hero pod member.
    const farX = pose.wx > anchorSx ? anchorSx - 150 : anchorSx + 150;
    const minY = depthToScreenY(Math.min(ep.baitballDepthM, ep.leadWhaleDepthM), state.cameraDepth, state.pxPerMeter, VH) - 40;
    const hit = hitTestScene(state, farX, minY, VW, VH);
    assert.deepEqual(hit, { kind: 'episode_feature', featureId: 'bubble_net_pod', groupMember: true });
  });

  it('keeps the thresher tail tip in frame under the zoom without losing the inspected point', () => {
    const xf = computeHeroInspectTransform(2, { x: 640, y: 400 }, VW, VH);
    assert.ok(xf);
    const safe = { left: 24, top: 104, right: VW - 24, bottom: VH - 164 };
    // Tip 400 px left of the pivot would land at x = −160; it slides right as far as the pivot allows.
    const kept = keepHeroInspectPointOnScreen(xf, { x: 240, y: 400 }, safe);
    assert.equal(applyHeroInspect(kept, 240, 400).x, 24);
    assert.ok(kept.dx >= safe.left && kept.dx <= safe.right);
    // Already inside → unchanged.
    assert.equal(keepHeroInspectPointOnScreen(xf, { x: 600, y: 400 }, safe), xf);
    // Too far to fit: the pivot stays on screen and the tip gets as close as possible.
    const far = keepHeroInspectPointOnScreen(xf, { x: -800, y: 400 }, safe);
    assert.equal(far.dx, safe.right);
  });

  it('never applies the episode transform to Hero Divers or episodes without an X-Ray hero', () => {
    const s = createEpisodeTripState('whalefall', 'whale', { viewportWidth: VW });
    assert.equal(
      computeEpisodeHeroInspectTransform({ ...s, heroInspectZoom: 2, heroInspectPivot: { x: 640, y: 400 } }, VW, VH),
      null
    );
  });
});
