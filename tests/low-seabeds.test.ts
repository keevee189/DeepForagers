import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BASE_PX_PER_METER, createEpisodeTripState, createSimRuntime, refitEpisodeToScreen, seekEpisodeToSec, stepSimulation } from '../ts/simEngine.js';
import {
  computeElectricRayActorScreenCoords,
  computeMantisActorScreenCoords,
  mantisFocusRects,
  ventScale,
  whaleFallRestScale,
  whaleFallScale,
} from '../ts/episodes.js';
import { computeCreatureDepth, projectCreatureScreenX } from '../ts/render/depth25d.js';
import { isLowFloorEpisode, isUprightPhone, lowFloorStripPx, replayPillTopY, seabedAnimalStripPx, type HudLayout } from '../ts/render/hudLayout.js';
import { floorHeroExclusion, hudAboveFloorHero } from '../ts/render/sideCards.js';
import { hitTestScene } from '../ts/render/hitTest.js';
import { resolveEpisodeFeatureWorldPos } from '../ts/episodes/featureWorldPos.js';
import { drawFrameSplash } from '../ts/render/episodesShared.js';
import { EPISODE_SPOTLIGHT_BEATS } from '../ts/sim/episodeSpotlights.js';
import { SceneLabelManager } from '../ts/render/sceneLabels.js';
import type { RareEpisodeId, SimulationState } from '../ts/types.js';

/** `plans/features/shipped/low-seabeds`: upright phones, sideways phones, tablets, desktop. */
const SIZES = [[360, 640], [390, 844], [568, 320], [844, 390], [834, 1194], [1194, 834], [1280, 800], [1920, 1080]] as const;
const STORIES = ['electric_ray_battery', 'mantis_shrimp_strike', 'whalefall', 'hydrothermal', 'brinicle'] as const;
const CHAPTER_SECONDS = [[10, 20], [30, 40], [55, 65], [80, 95]] as const;

const env = (w: number, h: number) => ({ viewportWidth: w, viewportHeight: h, pxPerMeter: BASE_PX_PER_METER, rng: () => 0.5 });

function at(id: RareEpisodeId, w: number, h: number, sec: number): SimulationState {
  const state = createEpisodeTripState(id, 'whale', env(w, h));
  seekEpisodeToSec(state, id, sec, env(w, h), createSimRuntime(0, () => 0.5));
  return state;
}

const screenY = (s: SimulationState, depth: number, h: number): number => h * 0.44 + (depth - s.cameraDepth) * s.pxPerMeter;

function floorLine(s: SimulationState, w: number, h: number): number {
  const ep = s.episode!;
  switch (ep.kind) {
    case 'electric_ray_battery': return computeElectricRayActorScreenCoords(ep, w, h).floorY;
    case 'mantis_shrimp_strike': return computeMantisActorScreenCoords(ep, w, h).floorY;
    case 'whalefall':
    case 'hydrothermal': return screenY(s, ep.seafloorDepth, h);
    case 'brinicle': return screenY(s, 85, h);
    default: throw new Error(ep.kind);
  }
}

describe('low seabeds: the floor line', () => {
  for (const [w, h] of SIZES) {
    it(`${w}x${h}: all five stand on a thin strip, at the same height in every chapter`, () => {
      const strip = lowFloorStripPx(w, h);
      assert.ok(strip >= (h <= 500 ? 38 : 104), `${strip} px is too little for the Story Panel`);
      for (const id of STORIES) {
        const onSeabed = id === 'mantis_shrimp_strike' || id === 'electric_ray_battery';
        const want = h - (onSeabed ? seabedAnimalStripPx(w, h, id === 'mantis_shrimp_strike') : strip);
        if (h >= 800) assert.ok((h - want) / h <= (id === 'mantis_shrimp_strike' ? 0.34 : onSeabed && isUprightPhone(w, h) ? 0.28 : 0.22), `${id}: strip ${((h - want) / h * 100).toFixed(1)} %`);
        CHAPTER_SECONDS.flat().forEach((sec) => {
          const s = at(id, w, h, sec);
          if (id === 'whalefall' && s.episode!.chapter === 0) return; // at the surface and sinking
          if (id === 'hydrothermal' && s.episode!.chapter === 0) return; // the slow descent
          assert.ok(Math.abs(floorLine(s, w, h) - want) <= 1, `${id} at ${sec} s: floor at ${floorLine(s, w, h)}, not ${want}`);
        });
      }
    });
  }

  it('has the numbers the Dolphin story already had', () => {
    assert.deepEqual([lowFloorStripPx(390, 844), lowFloorStripPx(360, 640), lowFloorStripPx(844, 390), lowFloorStripPx(1280, 800)], [106, 104, 47, 150]);
  });

  it('the Shrimp stands 15 % of the height above the Story Panel on every screen, the Ray only on upright phones', () => {
    assert.deepEqual([seabedAnimalStripPx(390, 844), seabedAnimalStripPx(360, 640)], [231, 200]);
    for (const [w, h] of SIZES) {
      if (!isUprightPhone(w, h)) assert.equal(seabedAnimalStripPx(w, h), lowFloorStripPx(w, h));
      else assert.equal(seabedAnimalStripPx(w, h, true), seabedAnimalStripPx(w, h));
    }
    assert.deepEqual([[844, 390], [667, 375], [834, 1194], [1280, 800]].map(([w, h]) => seabedAnimalStripPx(w!, h!, true)), [83, 80, 329, 270]);
  });

  it('does not jump while a story plays, also from chapter to chapter', () => {
    for (const id of ['whalefall', 'hydrothermal', 'brinicle'] as const) {
      for (const [w, h] of [[390, 844], [844, 390], [1280, 800]] as const) {
        const s = createEpisodeTripState(id, 'whale', env(w, h));
        const runtime = createSimRuntime(0, () => 0.5);
        let last: number | null = null;
        for (let i = 0; i < 96 * 20; i++) {
          stepSimulation(s, 1 / 20, env(w, h), runtime);
          if (!s.episode) break;
          const y = floorLine(s, w, h);
          // From chapter 2 on the floor stands still; before that it may only glide in.
          if (last !== null && s.episode.chapter > 0) assert.ok(Math.abs(y - last) < 1.5, `${id} ${w}x${h} at ${(i / 20).toFixed(1)} s: ${last} to ${y}`);
          else if (last !== null && last < h) assert.ok(Math.abs(y - last) < h * 0.12, `${id} ${w}x${h} at ${(i / 20).toFixed(1)} s: ${last} to ${y}`);
          last = y;
        }
      }
    }
  });
});

describe('low seabeds: the whale comes down', () => {
  it('sinks onto a floor that already is in its place, and chapter 2 begins without a move of the camera', () => {
    for (const [w, h] of SIZES) {
      const s = createEpisodeTripState('whalefall', 'whale', env(w, h));
      const runtime = createSimRuntime(0, () => 0.5);
      for (let i = 0; i < 40 * 20; i++) {
        stepSimulation(s, 1 / 20, env(w, h), runtime);
        const ep = s.episode;
        assert.ok(ep?.kind === 'whalefall');
        if (ep.chapter > 0) break;
      }
      assert.equal((s.episode as { chapter: number }).chapter, 1);
      assert.ok(Math.abs(floorLine(s, w, h) - (h - lowFloorStripPx(w, h))) <= 3, `${w}x${h}: floor at ${floorLine(s, w, h)}`);
    }
  });
});

describe('low seabeds: everything in view', () => {
  it('upright phones show the whole ray, whale and all three vents', () => {
    for (const [w, h] of [[360, 640], [390, 844], [430, 932]] as const) {
      for (const sec of [1, 5, 15, 30, 55, 90]) {
        const ray = at('electric_ray_battery', w, h, sec).episode!;
        assert.ok(ray.kind === 'electric_ray_battery');
        const c = computeElectricRayActorScreenCoords(ray, w, h);
        assert.ok(c.rayX - 0.62 * c.L >= 0 && c.rayX + 0.36 * c.L <= w, `ray at ${sec} s on ${w}`);
        const whale = at('whalefall', w, h, sec).episode!;
        assert.ok(whale.kind === 'whalefall');
        const k = whaleFallRestScale(w, h);
        assert.ok(whale.anchorX - 144 * k >= 0 && whale.anchorX + 134 * k <= w, `whale on ${w}`);
      }
      const vents = at('hydrothermal', w, h, 40).episode!;
      assert.ok(vents.kind === 'hydrothermal');
      const { sx } = ventScale(w, h);
      for (const v of vents.chimneys) {
        assert.ok(vents.anchorX + (v.dx - v.baseWidthPx * 0.54) * sx >= 0, `left vent on ${w}`);
        assert.ok(vents.anchorX + (v.dx + v.baseWidthPx * 0.54) * sx <= w, `right vent on ${w}`);
      }
    }
  });

  it('the vents stay clear of the top edge on every screen', () => {
    for (const [w, h] of SIZES) {
      const s = at('hydrothermal', w, h, 40);
      assert.ok(s.episode?.kind === 'hydrothermal');
      const tallest = Math.max(...s.episode.chimneys.map((v) => v.heightPx)) * ventScale(w, h).sy;
      assert.ok(floorLine(s, w, h) - tallest > 60, `${w}x${h}`);
    }
  });

  it('the yeti crabs sit on the vents at every size', () => {
    for (const [w, h] of SIZES) {
      const s = at('hydrothermal', w, h, 40);
      const runtime = createSimRuntime(0, () => 0.5);
      const ep = s.episode!;
      assert.ok(ep.kind === 'hydrothermal');
      s.creatures = [0, 1, 2, 3, 4].map((i) => ({
        uid: i + 1, x: 0, depth: 10, vx: 3, vy: 1, phase: i, eaten: false,
        data: { kind: 'yeti_crab', name: 'Yeti Crab', size: 12, minDepth: 2300, maxDepth: 2400 },
      })) as unknown as SimulationState['creatures'];
      const { sx, sy } = ventScale(w, h);
      for (let i = 0; i < 100; i++) {
        stepSimulation(s, 0.05, env(w, h), runtime);
        for (const c of s.creatures) {
          const x = projectCreatureScreenX(c.x, s.cameraX, w, computeCreatureDepth(c.uid!, c.data.size, c.data.kind).scale);
          const up = screenY(s, ep.seafloorDepth, h) - screenY(s, c.depth, h);
          const on = ep.chimneys.some((v) => Math.abs(x + s.cameraX - ep.anchorX - v.dx * sx) <= v.baseWidthPx * 0.54 * sx + 1 && up >= 0 && up <= v.heightPx * sy);
          assert.ok(on, `${w}x${h}: crab ${c.uid} at ${x.toFixed(0)}, ${up.toFixed(0)} px up`);
        }
      }
    }
  });

  it('the whale is life-size at the surface, full size on the floor, and grows without a jump', () => {
    const ep = { chapter: 0, carcassDepth: 3, seafloorDepth: 2200 } as const;
    assert.equal(whaleFallScale(ep, 1280, 800), 1);
    assert.equal(whaleFallScale({ ...ep, carcassDepth: 2200 }, 1280, 800), whaleFallScale({ ...ep, chapter: 1 }, 1280, 800));
    assert.ok(whaleFallRestScale(1280, 800) >= 1.9);
  });
});

describe('low seabeds: the Brinicle has its own pixels per meter', () => {
  it('the ice keeps its place, and the shaft gets longer on upright phones', () => {
    for (const [w, h] of SIZES) {
      const s = at('brinicle', w, h, 40);
      assert.ok(Math.abs(screenY(s, 3, h) - (h * 0.44 - 157.5)) < 1, `${w}x${h}: ice at ${screenY(s, 3, h)}`);
    }
    const phone = at('brinicle', 390, 844, 40);
    assert.ok(phone.pxPerMeter > 5.5, `${phone.pxPerMeter}`);
  });

  it('every other scene has 4.5, also right after the Brinicle', () => {
    const s = at('brinicle', 390, 844, 40);
    assert.notEqual(s.pxPerMeter, BASE_PX_PER_METER);
    s.episode = null;
    stepSimulation(s, 0.05, env(390, 844), createSimRuntime(0, () => 0.5));
    assert.equal(s.pxPerMeter, 4.5);
    assert.equal(at('whalefall', 390, 844, 40).pxPerMeter, 4.5);
  });
});

describe('low seabeds: taps and spotlights', () => {
  it('hit the bigger whale and vents, and miss the water around them', () => {
    for (const [w, h] of SIZES) {
      const whale = at('whalefall', w, h, 55);
      const vents = at('hydrothermal', w, h, 40);
      whale.creatures = [];
      vents.creatures = [];
      const wx = (whale.episode as { anchorX: number }).anchorX;
      const vx = (vents.episode as unknown as { anchorX: number }).anchorX;
      const k = whaleFallRestScale(w, h);
      const { sy } = ventScale(w, h);
      const fw = floorLine(whale, w, h);
      const fv = floorLine(vents, w, h);
      const tap = (s: SimulationState, x: number, y: number) => hitTestScene(s, x, y, w, h);
      for (const [x, y] of [[wx, fw - 24 * k], [wx + 125 * k, fw - 24 * k], [wx - 125 * k, fw - 24 * k]] as const) {
        assert.equal(tap(whale, x, y)?.kind, 'episode_feature', `${w}x${h}: whale at ${x},${y}`);
      }
      assert.notEqual(tap(whale, wx, fw - 24 * k - 70 * k)?.kind, 'episode_feature', `${w}x${h}: above the whale`);
      assert.equal(tap(vents, vx, fv - 140 * sy)?.kind, 'episode_feature', `${w}x${h}: top of the middle vent`);
      assert.notEqual(tap(vents, vx, fv - 172 * sy)?.kind, 'episode_feature', `${w}x${h}: above the vents`);

      const bones = resolveEpisodeFeatureWorldPos(whale, 'whalefall', 'whalefall_ivory_skeleton', w, h);
      assert.equal(tap(whale, bones.x, screenY(whale, bones.depth, h))?.kind, 'episode_feature', `${w}x${h}: circle on the skeleton`);
      const wall = resolveEpisodeFeatureWorldPos(vents, 'hydrothermal', 'vent_pressure_wall', w, h);
      assert.equal(tap(vents, wall.x, screenY(vents, wall.depth, h))?.kind, 'episode_feature', `${w}x${h}: circle on the vent`);
      const plume = resolveEpisodeFeatureWorldPos(vents, 'hydrothermal', 'vent_supercritical_plume', w, h);
      const tallest = Math.max(...(vents.episode as unknown as { chimneys: { heightPx: number }[] }).chimneys.map((v) => v.heightPx));
      assert.ok(Math.abs(screenY(vents, plume.depth, h) - (fv - tallest * sy)) < 1, `${w}x${h}: circle on the opening`);
    }
  });
});

describe('low seabeds: circles of the Ray and the Shrimp', () => {
  it('sit on the organ or the club, not beside it', () => {
    for (const [w, h] of SIZES) {
      const ray = at('electric_ray_battery', w, h, 40);
      const shrimp = at('mantis_shrimp_strike', w, h, 40);
      if (ray.episode?.kind !== 'electric_ray_battery' || shrimp.episode?.kind !== 'mantis_shrimp_strike') throw new Error('wrong story');
      const r = computeElectricRayActorScreenCoords(ray.episode, ray.episode.sceneWidthPx, ray.episode.sceneHeightPx);
      const m = computeMantisActorScreenCoords(shrimp.episode, shrimp.episode.sceneWidthPx, shrimp.episode.sceneHeightPx);
      const organ = resolveEpisodeFeatureWorldPos(ray, 'electric_ray_battery', 'ray_series_stack', w, h).x - ray.cameraX;
      const contact = resolveEpisodeFeatureWorldPos(shrimp, 'mantis_shrimp_strike', 'mantis_direct_hit1', w, h).x - shrimp.cameraX;
      assert.ok(Math.abs(organ - (r.zoomPivotX + (r.organX - r.zoomPivotX) * r.zoom)) < 1, `${w}x${h}: Ray's circle at ${organ}`);
      assert.ok(Math.abs(contact - (m.zoomPivotX + (m.contactX - m.zoomPivotX) * m.zoom)) < 1, `${w}x${h}: Shrimp's circle at ${contact}`);
    }
  });

  it('no story drawn in screen space measures its circles from the story\'s centre at 56 % of the width', () => {
    assert.doesNotMatch(readFileSync('ts/episodes/featureWorldPos.ts', 'utf8'), /ep\.anchorX \+ \([sz]x - w \* 0\.5\)/);
  });

  it('the vents do not say "380°C • 241 atm" twice: the circle comes without a label', () => {
    const labels = EPISODE_SPOTLIGHT_BEATS.filter((b) => b.episode === 'hydrothermal');
    assert.equal(labels.find((b) => b.featureKey === 'vent_supercritical_plume')?.badgeText, '');
    assert.equal(EPISODE_SPOTLIGHT_BEATS.filter((b) => b.badgeText === '').length, 1);
  });
});

describe('low seabeds: the app uses the scale of the scene on screen', () => {
  it('never places anything on screen with the fixed 4.5', () => {
    const source = readFileSync('ts/app.ts', 'utf8');
    assert.ok(source.includes('depthToY('));
    assert.doesNotMatch(source, /depthToY\([^;\n]*this\.pxPerMeter/, 'the Brinicle has its own scale: use state.pxPerMeter');
    assert.doesNotMatch(source, /emitSparkles\([^;\n]*this\.pxPerMeter/);
  });
});

describe('low seabeds: turning and resizing', () => {
  it('puts the floor back on its line at once, also while paused', () => {
    for (const id of ['whalefall', 'hydrothermal', 'brinicle'] as const) {
      const s = at(id, 390, 844, 55);
      for (const [w, h] of [[844, 390], [1280, 800], [1280, 620], [390, 844]] as const) {
        refitEpisodeToScreen(s, createSimRuntime(0), w, h);
        assert.ok(Math.abs(floorLine(s, w, h) - (h - lowFloorStripPx(w, h))) <= 1, `${id} ${w}x${h}: ${floorLine(s, w, h)}`);
      }
    }
    for (const id of ['electric_ray_battery', 'mantis_shrimp_strike'] as const) {
      const s = at(id, 390, 844, 55);
      for (const [w, h] of [[844, 390], [1280, 800], [390, 844]] as const) {
        refitEpisodeToScreen(s, createSimRuntime(0), w, h);
        assert.equal(floorLine(s, w, h), h - seabedAnimalStripPx(w, h, id === 'mantis_shrimp_strike'), `${id} ${w}x${h}`);
      }
    }
  });
});

describe('low seabeds: signs on phones', () => {
  const hud = (w: number, h: number): HudLayout =>
    ({ viewportW: w, viewportH: h, topInset: 100, bottomInset: 60, obstacles: [] }) as unknown as HudLayout;

  it('the replay sign goes above the animal on phones and keeps its place on wide screens unless the Story Panel is open', () => {
    for (const [w, h] of [[390, 844], [844, 390]] as const) {
      const top = h * 0.6;
      const y = replayPillTopY(hudAboveFloorHero(hud(w, h), h - lowFloorStripPx(w, h), top, w, h), w, h, { x: w / 2 - 100, w: 200, h: 28 });
      assert.ok(y + 28 <= top, `${w}x${h}: sign at ${y}, animal from ${top}`);
      assert.equal(floorHeroExclusion({ x: 0, y: 0, w: 1, h: 1 }, w, h).length, 1);
    }
    const wide = hud(1280, 800);
    assert.equal(hudAboveFloorHero(wide, 650, 400, 1280, 800), wide);
    const panelOpen = { ...wide, bottomInset: 160 };
    assert.ok(replayPillTopY(hudAboveFloorHero(panelOpen, 650, 400, 1280, 800), 1280, 800) + 28 <= 400, 'above the animal when the Story Panel is open');
    assert.equal(floorHeroExclusion({ x: 0, y: 0, w: 1, h: 1 }, 1280, 800).length, 0);
  });

  it('X-Ray labels keep off the shrimp and the snail in every chapter, on every screen', () => {
    const organs = [['16-ch eyes', 0.28, -0.11, 178], ['meral_saddle', 0.3, 0.05, 132], ['bouligand', 0.42, 0.1, 140], ['pleopod', -0.2, 0.08, 98]] as const;
    for (const [w, h] of [...SIZES, [667, 375]] as const) {
      const sideways = h <= 500;
      const wide = !sideways && w > 640;
      for (const bottomInset of sideways ? [24] : wide ? [24, 150] : [24, 104]) {
        const view = { viewportW: w, viewportH: h, topInset: sideways ? 52 : 104, bottomInset, obstacles: [] } as unknown as HudLayout;
        for (const sec of [1, 5, 15, 30, 45, 49, 55, 65, 75, 90]) {
          const ep = at('mantis_shrimp_strike', w, h, sec).episode!;
          assert.ok(ep.kind === 'mantis_shrimp_strike');
          const c = computeMantisActorScreenCoords(ep, w, h);
          const focus = mantisFocusRects(c);
          assert.equal(focus.length, 2);
          const placed = new SceneLabelManager().update(
            1, 'shrimp', { x: c.shrimpX, y: c.shrimpY },
            organs.map(([id, dx, dy, bw]) => ({ id: `xray:${id}`, text: id, color: '#fff', kind: 'xray' as const, anchor: { x: c.shrimpX + dx * c.L, y: c.shrimpY + dy * c.L }, bw })),
            w, h, { hud: view, exclusions: focus }
          );
          assert.ok(placed.length >= 2, `${w}x${h} at ${sec} s: only ${placed.length} labels`);
          for (const l of placed) {
            for (const o of focus) {
              const over = l.lx + l.bw / 2 > o.x && l.lx - l.bw / 2 < o.x + o.w && l.ly + l.bh / 2 > o.y && l.ly - l.bh / 2 < o.y + o.h;
              assert.ok(!over, `${w}x${h} at ${sec} s: ${l.id} on the ${o === focus[0] ? 'shrimp' : 'snail'}`);
            }
          }
        }
      }
    }
  });

  it('the shrimp\'s story hands both rectangles to the labels, not only on phones', () => {
    const source = readFileSync('ts/render/episodes/sensoryReef/mantisShrimpStrike.ts', 'utf8');
    assert.match(source, /for \(const actor of mantisFocusRects\(layout\)\) rctx\.addSceneExclusion\?\.\(actor\);/);
  });

  it('a label wider than its slot moves in from the edge instead of being cut off', () => {
    for (const x of [30, 360]) {
      const placed = new SceneLabelManager().update(
        1, 'low-seabeds', { x, y: 500 },
        [{ id: 'spotlight:a', text: 'wide', color: '#fff', kind: 'spotlight', anchor: { x, y: 500 }, bw: 190 }],
        390, 844, { hud: null }
      );
      assert.equal(placed.length, 1);
      assert.ok(placed[0]!.lx - 95 >= 0 && placed[0]!.lx + 95 <= 390, `label at ${placed[0]!.lx}`);
    }
  });

  it('and is left out where moving in would put it under a panel', () => {
    const args = (obstacles: HudLayout['obstacles']) => new SceneLabelManager().update(
      1, 'low-seabeds', { x: 30, y: 500 },
      [{ id: 'spotlight:a', text: 'wide', color: '#fff', kind: 'spotlight', anchor: { x: 30, y: 500 }, bw: 190 }],
      390, 844, { hud: { viewportW: 390, viewportH: 844, topInset: 100, bottomInset: 60, obstacles } as unknown as HudLayout }
    );
    const free = args([]);
    assert.equal(free.length, 1);
    // A thin panel at the inner end of the moved label, on every row it could take.
    const placed = args([{ x: 185, y: 100, w: 12, h: 684 }]);
    for (const l of placed) assert.ok(l.lx + 95 <= 185 || l.lx - 95 >= 197, `label under the panel at ${l.lx}`);
  });

  it('a label wider than its slot keeps clear of the round buttons', () => {
    const circle = { x: 16, y: 718, w: 56, h: 126 };
    const kame = { x: 326, y: 757, w: 48, h: 48 };
    let shown = 0;
    for (let x = 40; x <= 350; x += 10) {
      for (const bw of [120, 160, 200]) {
        const placed = new SceneLabelManager().update(
          1, 'low-seabeds', { x, y: 715 },
          ['a', 'b', 'c', 'd'].map((id) => ({ id: `xray:${id}`, text: id, color: '#fff', kind: 'xray' as const, anchor: { x, y: 715 }, bw })),
          390, 844, { hud: { viewportW: 390, viewportH: 844, topInset: 104, bottomInset: 24, obstacles: [circle, kame] } as unknown as HudLayout }
        );
        shown += placed.length;
        for (const l of placed) {
          for (const o of [circle, kame]) {
            const over = l.lx + bw / 2 > o.x && l.lx - bw / 2 < o.x + o.w && l.ly + l.bh / 2 > o.y && l.ly - l.bh / 2 < o.y + o.h;
            assert.ok(!over, `${bw} px label at ${l.lx},${l.ly} touches a button`);
          }
        }
      }
    }
    assert.ok(shown > 150, `only ${shown} labels shown`);
  });

  it('big words go just below the small card, away from the animals', () => {
    const gradient = { addColorStop: () => undefined };
    const ctx = new Proxy({}, {
      get: (_t, k) => k === 'measureText' ? (t: string) => ({ width: t.length * 12 }) : k === 'createLinearGradient' ? () => gradient : () => undefined,
      set: () => true,
    }) as unknown as CanvasRenderingContext2D;
    const card = { x: 244, y: 118, w: 132, h: 60 };
    const layout = { viewportW: 390, viewportH: 844, topInset: 104, bottomInset: 24, obstacles: [] } as unknown as HudLayout;
    const splash = (story: string, slot: 0 | 1) => drawFrameSplash(ctx, 'LOCKED ON!', 0, 0, 1, 390, 844, layout, [card], false, slot, isLowFloorEpisode(story));
    for (const slot of [0, 1] as const) {
      const r = splash('electric_ray_battery', slot);
      assert.ok(r && r.y >= card.y + card.h && r.y < 260, `word at ${r?.y}`);
    }
    assert.ok(splash('hammerhead_breath_hold', 0)!.y > 600, 'other stories keep their place');
    // Sideways phones: right below the replay sign, not on the animals.
    const sign = { x: 309, y: 132, w: 226, h: 28 };
    const word = drawFrameSplash(ctx, 'HIT TWO!', 0, 0, 1, 844, 390, { viewportW: 844, viewportH: 390, topInset: 52, bottomInset: 24, obstacles: [] } as unknown as HudLayout, [sign], false, 0, true);
    assert.ok(word && word.y >= sign.y + sign.h && word.y + word.h < 220, `word at ${word?.y}`);
  });
});
