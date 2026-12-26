import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { OceanRenderer, depthToScreenY, hitTestScene } from '../ts/renderer.js';
import { bluefinEngineCardRect, bluefinEngineCardRects, bluefinHeartStatus } from '../ts/render/divers.js';
import {
  cuttlefishCardLayout,
  cuttlefishTelemetryCardRect,
  layoutXrayOrganPills,
} from '../ts/render/episodes.js';
import {
  HUD_FALLBACK_TOP_INSET,
  cuttlefishStageLift,
  HUD_PILL_PAD,
  pillHitsRect,
  xrayPillMetrics,
  type HudLayout,
} from '../ts/render/hudLayout.js';
import { getDiverMaxDepthScaleM, getPreyCatalogForDiver, pickRandomTrip } from '../ts/data.js';
import {
  createDiveTripState,
  createEpisodeTripState,
  createSimRuntime,
  seekDiverToStep,
  stepSimulation,
} from '../ts/simEngine.js';
import {
  createCuttlefishHypnosisState,
  getEpisodeStoryTime,
  resolveEpisodeFeatureWorldPos,
  stepCuttlefishHypnosisEpisode,
} from '../ts/episodes.js';
import {
  cuttlefishKineticBadgeY,
  cuttlefishLabelsAboveBlend,
  cuttlefishXrayPillInputs,
} from '../ts/render/episodes/sensoryReef.js';
import { classifyAtlasCluster, classifyAtlasMacroRegion } from '../ts/atlasMap.js';
import { DIVER_SPECS } from '../ts/divers.js';
import { repoRoot } from './helpers/repo.js';

describe('Hero Forager B — Emperor Penguin (Aptenodytes forsteri)', () => {
  it('configures avian 45/30/25 O₂ stores, flattened-cornea vision, and authentic Antarctic prey pools', () => {
    const spec = DIVER_SPECS.penguin;
    assert.equal(spec.region, 'antarctic');
    assert.equal(spec.hasFastIceCeiling, true);
    assert.equal(spec.exhalesBeforeDive, false);
    assert.equal(spec.senseLabel.icon, 'vision');
    assert.deepEqual(
      {
        muscle: spec.oxygenStores.musclePct,
        blood: spec.oxygenStores.bloodPct,
        lung: spec.oxygenStores.lungPct,
      },
      { muscle: 25, blood: 30, lung: 45 }
    );
    assert.equal(spec.computeTargetBpm(0), 92);
    assert.equal(spec.computeTargetBpm(460), 15);
    assert.equal(spec.computeTargetBpm(0, { sleeping: true }), 54);

    const preyIds = new Set(getPreyCatalogForDiver('penguin').map((p) => p.id));
    assert.ok(preyIds.has('silverfish'));
    assert.ok(preyIds.has('antarctic_krill'));
    assert.ok(preyIds.has('glass_squid'));
    assert.ok(preyIds.has('antarctic_lanternfish'));

    const typicalTrip = pickRandomTrip('typical', 'penguin', () => 0.4);
    assert.equal(typicalTrip.isSleepDive, false);
    assert.ok(typicalTrip.stops.every((st) => st.depth >= 100 && st.depth <= 260));

    const deepTrip = pickRandomTrip('deep', 'penguin', () => 0.4);
    assert.equal(deepTrip.isSleepDive, false);
    assert.ok(deepTrip.stops.some((st) => st.depth >= 480 && st.depth <= 565));

    const sleepTrip = pickRandomTrip('sleep', 'penguin', () => 0.4);
    assert.equal(sleepTrip.isSleepDive, true);
    assert.equal(sleepTrip.sleepDepth, 0);
  });

  it('patrols Leopard Seal from start, transitions patrol -> stalk -> chase -> miss, and escapes with a giant leap + belly-slide', () => {
    const state = createDiveTripState('penguin', 'typical', {
      tripPlan: pickRandomTrip('typical', 'penguin', () => 0.3),
    });
    const initialDodge = state.penguinLeopardDodge;
    assert.equal(initialDodge?.active, true);
    assert.equal(initialDodge?.mode, 'patrol');

    const runtime = createSimRuntime(42);
    let sawBoostSound = false;
    let alwaysActive = true;
    let sawStalk = false;
    let sawChase = false;
    let sawMissDuringSurfacing = false;
    let maxAirLift = 0;
    let sawBellySlide = false;
    let minAirCoat = 1;

    for (let i = 0; i < 4000 && state.phase !== 'COMPLETE'; i++) {
      const evs = stepSimulation(state, 0.05, { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.5 }, runtime);
      if (evs.some((e) => e.kind === 'sound' && e.sound === 'micro_bubble_boost')) sawBoostSound = true;
      const modeNow: string | undefined = state.penguinLeopardDodge?.mode;
      if (!state.penguinLeopardDodge?.active) alwaysActive = false;
      if (modeNow === 'stalk') sawStalk = true;
      if (modeNow === 'chase') sawChase = true;
      if (state.phase === 'SURFACING' && modeNow === 'miss') {
        sawMissDuringSurfacing = true;
      }
      maxAirLift = Math.max(maxAirLift, state.whale.penguinAirLiftPx ?? 0);
      if (state.whale.penguinPose === 'slide') sawBellySlide = true;
      if (state.whale.plumageAirCoat !== undefined) {
        minAirCoat = Math.min(minAirCoat, state.whale.plumageAirCoat);
      }
    }

    assert.equal(state.phase, 'COMPLETE');
    assert.equal(alwaysActive, true);
    assert.equal(sawStalk, true);
    assert.equal(sawChase, true);
    assert.equal(sawMissDuringSurfacing, true);
    assert.equal(sawBoostSound, true);
    assert.ok(maxAirLift > 125, `Expected giant ballistic leap > 125px, got ${maxAirLift}`);
    assert.equal(sawBellySlide, true);
    assert.ok(minAirCoat < 0.7, `Expected plumageAirCoat to deplete during boost, got min=${minAirCoat}`);
  });

  it('models 4-second ice-shelf micro-naps at 0 m with patrolling Leopard Seal beneath fast ice', () => {
    const state = createDiveTripState('penguin', 'sleep');
    const runtime = createSimRuntime(77);
    let sawEyesClosed = false;
    let sawEyesOpenDuringSleep = false;
    let sawPatrolSeal = false;
    let maxSleepDepth = 0;

    for (let i = 0; i < 600 && state.phase !== 'COMPLETE'; i++) {
      stepSimulation(state, 0.05, { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.5 }, runtime);
      maxSleepDepth = Math.max(maxSleepDepth, state.whale.depth);
      if (state.phase === 'SLEEPING') {
        if (state.whale.penguinEyesClosed) sawEyesClosed = true;
        else sawEyesOpenDuringSleep = true;
        if (state.penguinLeopardDodge?.active) sawPatrolSeal = true;
      }
    }

    assert.equal(state.phase, 'COMPLETE');
    assert.equal(maxSleepDepth, 0);
    assert.equal(sawEyesClosed, true);
    assert.equal(sawEyesOpenDuringSleep, true);
    assert.equal(sawPatrolSeal, true);
  });
});

describe('Hero Diver C: Cuvier’s Beaked Whale (beaked_whale)', () => {
  it('uses a 3,000 m depth ruler scale for beaked_whale and 2,400 m otherwise', () => {
    assert.equal(getDiverMaxDepthScaleM('beaked_whale', false), 3000);
    assert.equal(getDiverMaxDepthScaleM('beaked_whale', true), 2400);
    assert.equal(getDiverMaxDepthScaleM('whale', false), 2400);
    assert.equal(getDiverMaxDepthScaleM('leatherback', false), 2400);
  });

  it('enforces radio silence (< 475 m descent, <= 760 m ascent), flipper tuck, and suction progress', () => {
    const rng = () => 0.42;
    const state = createDiveTripState('beaked_whale', 'deep', {
      tripPlan: pickRandomTrip('deep', 'beaked_whale', rng),
    });
    const runtime = createSimRuntime(77);
    const env = { viewportWidth: 1280, pxPerMeter: 4.5, rng };

    let sawSilentDescent = false;
    let sawActiveSonar = false;
    let sawSuction = false;
    let sawAscentCutoff = false;

    for (let i = 0; i < 60 * 240 && state.phase !== 'COMPLETE'; i++) {
      stepSimulation(state, 1 / 60, env, runtime);
      if (state.phase === 'DESCENDING' && state.whale.depth > 40 && state.whale.depth < 475) {
        assert.equal(state.whale.sonarActive, false, `Expected radio silence at ${state.whale.depth.toFixed(1)} m`);
        assert.ok((state.whale.flipperTuck ?? 0) > 0.2, 'Expected flippers tucked during descent');
        sawSilentDescent = true;
      }
      if (state.phase === 'DESCENDING' && state.whale.depth >= 485) {
        assert.equal(state.whale.sonarActive, true, `Expected active sonar at ${state.whale.depth.toFixed(1)} m`);
        sawActiveSonar = true;
      }
      if (state.phase === 'HUNTING' && (state.whale.suctionProgress ?? 0) > 0.5) {
        sawSuction = true;
      }
      if (state.phase === 'ASCENDING' && state.whale.depth <= 750 && state.whale.depth > 10) {
        assert.equal(state.whale.sonarActive, false, `Expected ascent click cutoff at ${state.whale.depth.toFixed(1)} m`);
        sawAscentCutoff = true;
      }
    }

    assert.equal(state.phase, 'COMPLETE');
    assert.ok(sawSilentDescent, 'Expected silent upper-ocean descent');
    assert.ok(sawActiveSonar, 'Expected echolocation ON below 475 m');
    assert.ok(sawSuction, 'Expected piston-tongue suctionProgress > 0.5 during Phase 3');
    assert.ok(sawAscentCutoff, 'Expected silent ascent cutoff <= 760 m');
  });

  it('supports seekDiverToStep across steps 0..3 for beaked_whale without invalid state', () => {
    const rng = () => 0.42;
    const state = createDiveTripState('beaked_whale', 'deep', {
      tripPlan: pickRandomTrip('deep', 'beaked_whale', rng),
    });
    const runtime = createSimRuntime(88);
    const env = { viewportWidth: 1280, pxPerMeter: 4.5, rng };

    for (const stepIdx of [0, 1, 2, 3] as const) {
      const evs = seekDiverToStep(state, stepIdx, env, runtime);
      assert.ok(Array.isArray(evs));
      assert.ok(Number.isFinite(state.whale.depth) && state.whale.depth >= 0);
      assert.ok(Number.isFinite(state.whale.angle));
    }
    assert.equal(state.phase, 'ASCENDING');
  });
});

describe('Hero Diver D: Pacific Bluefin Tuna (bluefin_tuna)', () => {
  it('places Kuroshio Current standalone pin in indo_pacific macro-region', () => {
    assert.equal(classifyAtlasCluster(DIVER_SPECS.bluefin_tuna.location.lat, DIVER_SPECS.bluefin_tuna.location.lon), null);
    assert.equal(classifyAtlasMacroRegion(DIVER_SPECS.bluefin_tuna.location.lat, DIVER_SPECS.bluefin_tuna.location.lon), 'indo_pacific');
  });

  it('maintains 24/7 ram-ventilation swimming, chills heart below thermocline, and locks hydraulic fins during hunts', () => {
    const rng = () => 0.42;
    const state = createDiveTripState('bluefin_tuna', 'deep', {
      tripPlan: pickRandomTrip('deep', 'bluefin_tuna', rng),
    });
    const runtime = createSimRuntime(91);
    const env = { viewportWidth: 1280, pxPerMeter: 4.5, rng };

    let sawGrooveFold = false;
    let sawChilledHeart = false;
    let sawHydraulicLock = false;

    for (let i = 0; i < 60 * 240 && state.phase !== 'COMPLETE'; i++) {
      const prevX = state.whale.x;
      stepSimulation(state, 1 / 60, env, runtime);
      assert.ok(state.whale.swimFreq > 0, 'Obligate ram ventilator must never stop swimming');
      assert.ok(state.whale.depth >= 12, `Gill-breathing bluefin tuna should stay subsurface (got ${state.whale.depth.toFixed(1)} m)`);
      if (state.phase === 'BREATHING' || state.phase === 'DESCENDING' || state.phase === 'SURFACING') {
        assert.ok(state.whale.x > prevX, `Bluefin tuna must keep moving forward in ${state.phase}`);
      }
      if (state.phase === 'DESCENDING' && state.whale.depth > 50) {
        if ((state.whale.grooveFold ?? 0) > 0.3) sawGrooveFold = true;
      }
      if (state.whale.depth >= 250 && (state.whale.heartTempC ?? 20) < 14) {
        sawChilledHeart = true;
      }
      if (state.phase === 'HUNTING' && (state.whale.finLockProgress ?? 0) > 0.35) {
        sawHydraulicLock = true;
      }
    }

    assert.equal(state.phase, 'COMPLETE');
    assert.ok(sawGrooveFold, 'Expected 1st dorsal/pectorals folded into grooves during descent');
    assert.ok(sawChilledHeart, 'Expected ambient heart chilling below Kuroshio thermocline');
    assert.ok(sawHydraulicLock, 'Expected lymphatic hydraulic fin lock during hunt');
  });

  it('keeps swimming continuously in Steady Ram-Cruise (sleep) mode and supports seekDiverToStep 0..3', () => {
    const rng = () => 0.42;
    const sleepState = createDiveTripState('bluefin_tuna', 'sleep', {
      tripPlan: pickRandomTrip('sleep', 'bluefin_tuna', rng),
    });
    const runtime = createSimRuntime(92);
    const env = { viewportWidth: 1280, pxPerMeter: 4.5, rng };

    let sawSleepingCruise = false;
    for (let i = 0; i < 60 * 180 && sleepState.phase !== 'COMPLETE'; i++) {
      stepSimulation(sleepState, 1 / 60, env, runtime);
      if (sleepState.phase === 'SLEEPING') {
        sawSleepingCruise = true;
        assert.ok(sleepState.whale.swimFreq >= 1.2, 'Steady Ram-Cruise must maintain continuous tail beats');
      }
    }
    assert.equal(sleepState.phase, 'COMPLETE');
    assert.ok(sawSleepingCruise, 'Expected Steady Ram-Cruise SLEEPING phase');

    const activeState = createDiveTripState('bluefin_tuna', 'deep', {
      tripPlan: pickRandomTrip('deep', 'bluefin_tuna', rng),
    });
    for (const stepIdx of [0, 1, 2, 3] as const) {
      const evs = seekDiverToStep(activeState, stepIdx, env, runtime);
      assert.ok(Array.isArray(evs));
      assert.ok(Number.isFinite(activeState.whale.depth) && activeState.whale.depth >= 0);
    }
  });

  it('keeps bluefinEngineCardRect and all 5 X-Ray organ pills HUD-safe and non-overlapping across 1280x800, 768x1024, and 390x844', () => {
    const viewports: ReadonlyArray<{ w: number; h: number; obstacles: ReadonlyArray<{ x: number; y: number; w: number; h: number }> }> = [
      { w: 1280, h: 800, obstacles: [{ x: 1016, y: 74, w: 248, h: 357 }] },
      { w: 768, h: 1024, obstacles: [{ x: 504, y: 74, w: 248, h: 357 }] },
      { w: 390, h: 844, obstacles: [] },
    ];

    for (const vp of viewports) {
      const hud = { viewportW: vp.w, viewportH: vp.h, topInset: 88, bottomInset: vp.w < 640 ? 156 : 124, obstacles: [...vp.obstacles] };
      const card = bluefinEngineCardRect(vp.w, vp.h, hud);
      assert.ok(card.x >= 0 && card.x + card.w <= vp.w, `card fits horizontally in ${vp.w}x${vp.h}`);
      assert.ok(card.y >= 88 && card.y + card.h <= vp.h - hud.bottomInset, `card clears top/bottom HUD in ${vp.w}x${vp.h}`);
      for (const obs of vp.obstacles) {
        const overlapsObs =
          card.x < obs.x + obs.w + 8 &&
          card.x + card.w > obs.x - 8 &&
          card.y < obs.y + obs.h + 8 &&
          card.y + card.h > obs.y - 8;
        assert.equal(overlapsObs, false, `card must not overlap HUD obstacle at ${vp.w}x${vp.h}`);
      }

      const cx = vp.w * 0.5;
      const cy = vp.h * 0.45;
      const rawPills = [
        { organ: { x: cx - 2, y: cy }, slot: { x: cx - 42, y: cy - 68 }, text: 'Rete (+10–20°C)', color: '#ff6b35', bw: 112 },
        { organ: { x: cx + 42, y: cy + 8 }, slot: { x: cx + 28, y: cy + 66 }, text: 'Heart (ambient cold)', color: '#38bdf8', bw: 132 },
        { organ: { x: cx - 24, y: cy - 18 }, slot: { x: cx - 84, y: cy - 54 }, text: 'Hydraulic 2nd Dorsal', color: '#38e8ff', bw: 138 },
        { organ: { x: cx + 60, y: cy + 2 }, slot: { x: cx + 76, y: cy - 58 }, text: 'Ram Gills (24/7 swim)', color: '#fb7185', bw: 136 },
        { organ: { x: cx + 8, y: cy + 9 }, slot: { x: cx - 44, y: cy + 68 }, text: 'Stomach', color: '#4ade80', bw: 64 },
      ];
      const placed = layoutXrayOrganPills(rawPills, vp.w, vp.h, { hud, exclusions: [card] });
      assert.equal(placed.length, 5);
      for (const p of placed) {
        const px0 = p.lx - p.bw / 2;
        const px1 = p.lx + p.bw / 2;
        const py0 = p.ly - p.bh / 2;
        const py1 = p.ly + p.bh / 2;
        assert.ok(px0 >= 8 && px1 <= vp.w - 8, `pill ${p.text} stays inside viewport width at ${vp.w}x${vp.h}`);
        assert.ok(py0 >= hud.topInset + 6 && py1 <= vp.h - hud.bottomInset - 6, `pill ${p.text} stays in HUD-safe vertical band at ${vp.w}x${vp.h}`);
        const overlapsCard =
          px1 > card.x - 6 && px0 < card.x + card.w + 6 && py1 > card.y - 6 && py0 < card.y + card.h + 6;
        assert.equal(overlapsCard, false, `pill ${p.text} must not overlap THERMAL ENGINE card at ${vp.w}x${vp.h}`);
      }
      for (let i = 0; i < placed.length; i++) {
        for (let j = i + 1; j < placed.length; j++) {
          const a = placed[i]!;
          const b = placed[j]!;
          const xOverlap = Math.abs(a.lx - b.lx) < (a.bw + b.bw) / 2 + 4;
          if (xOverlap) {
            assert.ok(Math.abs(a.ly - b.ly) >= 20, `pills ${a.text} & ${b.text} must maintain vertical separation at ${vp.w}x${vp.h}`);
          }
        }
      }
    }
  });

  it('moves the phone Cuttlefish stage down to a thin seabed with real hero pills above the Story Panel, clear of the card, with zero leader crossings or badge overlaps in every chapter', () => {
    // plans/fixed/xray-pill-followup §2.3 / §2.5: sample the real kinematics, not hand-placed organs.
    const segIntersectsRect = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      rx0: number,
      ry0: number,
      rx1: number,
      ry1: number
    ): boolean => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      let t0 = 0;
      let t1 = 1;
      const p = [-dx, dx, -dy, dy];
      const q = [x1 - rx0, rx1 - x1, y1 - ry0, ry1 - y1];
      for (let i = 0; i < 4; i++) {
        if (Math.abs(p[i]) < 1e-9) {
          if (q[i] < 0) return false;
        } else {
          const r = q[i] / p[i];
          if (p[i] < 0) {
            if (r > t1) return false;
            if (r > t0) t0 = r;
          } else {
            if (r < t0) return false;
            if (r < t1) t1 = r;
          }
        }
      }
      return t0 <= t1;
    };

    const w = 390;
    const h = 844;
    const lift = cuttlefishStageLift(w, h);
    assert.ok(lift < 0, 'the stage moves down');
    const bandTop = HUD_FALLBACK_TOP_INSET + HUD_PILL_PAD;
    const storyPanel = 120;
    const bandBottom = h - storyPanel - HUD_PILL_PAD;
    const hud: HudLayout = { viewportW: w, viewportH: h, topInset: HUD_FALLBACK_TOP_INSET, bottomInset: storyPanel, obstacles: [] };
    const card = cuttlefishTelemetryCardRect(w, h);
    const ep = createCuttlefishHypnosisState(640, w, h);
    const dt = 1 / 60;
    let prevY: number | null = null;
    let prevChapter = ep.chapter;
    const chaptersSeen = new Set<number>();
    let crabBadgeChecked = 0;
    let inkBadgeChecked = 0;
    let samples = 0;
    let movingSamples = 0;
    for (let step = 0; ep.elapsed < ep.duration - dt && step < 60 * 400; step++) {
      stepCuttlefishHypnosisEpisode(ep, dt);
      const heroY = ep.cy * h - lift;
      if (prevY !== null && ep.chapter !== prevChapter) {
        assert.ok(Math.abs(heroY - prevY) < 2, `hero y jumps ${Math.abs(heroY - prevY).toFixed(2)} px entering chapter ${ep.chapter + 1}`);
      }
      prevY = heroY;
      prevChapter = ep.chapter;
      if (step % 15 !== 0) continue;
      chaptersSeen.add(ep.chapter);
      const above = cuttlefishLabelsAboveBlend(ep, w, h);
      const moving = above > 0 && above < 1;
      if (moving) movingSamples++;
      samples++;
      const storyT = getEpisodeStoryTime(ep);
      const inputs = cuttlefishXrayPillInputs(ep, w, h);
      assert.ok(inputs.length <= 4 && inputs.length >= 3, `expected 3-4 cuttlefish pills, got ${inputs.length}`);
      for (const p of inputs) {
        assert.ok(p.organ.y >= bandTop && p.organ.y <= bandBottom, `${p.text} organ at y=${p.organ.y.toFixed(0)} is outside the visible band (ch ${ep.chapter + 1})`);
      }
      for (const charW of [6.6, 7.2]) {
        const placed = layoutXrayOrganPills(
          inputs.map((p) => ({ ...p, bw: p.text.length * charW + xrayPillMetrics(w).padX })),
          w,
          h,
          { hud, exclusions: [card] }
        );
        assert.equal(placed.length, inputs.length);
        for (const p of placed) {
          assert.ok(p.lx - p.bw / 2 >= 8 && p.lx + p.bw / 2 <= w - 8, `${p.text} exceeds horizontal bounds (charW=${charW})`);
          assert.ok(p.ly - p.bh / 2 >= bandTop - 0.01 && p.ly + p.bh / 2 <= bandBottom + 0.01, `${p.text} pill leaves the band`);
          assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, card, HUD_PILL_PAD - 0.5), false, `${p.text} pill hits the SKIN & BUOYANCY card`);
        }
        for (let i = 0; i < placed.length; i++) {
          const a = placed[i]!;
          for (let j = i + 1; j < placed.length; j++) {
            const b = placed[j]!;
            const boxOverlap = Math.abs(a.lx - b.lx) < (a.bw + b.bw) / 2 && Math.abs(a.ly - b.ly) < (a.bh + b.bh) / 2;
            assert.equal(boxOverlap, false, `pills ${a.text} & ${b.text} overlap at ch ${ep.chapter + 1} (charW=${charW})`);
          }
          for (let j = 0; j < placed.length; j++) {
            if (i === j) continue;
            const b = placed[j]!;
            const crosses = segIntersectsRect(
              a.organ.x,
              a.organ.y,
              a.lx,
              a.ly,
              b.lx - b.bw / 2,
              b.ly - b.bh / 2,
              b.lx + b.bw / 2,
              b.ly + b.bh / 2
            );
            if (moving) continue; // labels swap from below to above the animal while it lifts off or lands
            assert.equal(crosses, false, `${a.text} leader crosses ${b.text} at ch ${ep.chapter + 1} t=${ep.elapsed.toFixed(1)} (charW=${charW})`);
          }
        }
        if (ep.crabFrozen > 0.8 && storyT >= 34 && storyT < 44 && ep.crabX >= 0) {
          crabBadgeChecked++;
          const by = cuttlefishKineticBadgeY('crab', ep.crabY * h, w, h);
          const bx = Math.max(80 + 14, Math.min(w - 176 - 80, ep.crabX * w));
          const bRect = { x: bx - 80, y: by - 11, w: 160, h: 22 };
          for (const p of placed) {
            assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, bRect, 0), false, `CRAB HYPNOTIZED hits ${p.text} at ch ${ep.chapter + 1}`);
          }
        }
        if (ep.inkActive && ep.inkAge < 4.2) {
          inkBadgeChecked++;
          const by = cuttlefishKineticBadgeY('ink', ep.inkY * h, w, h);
          assert.ok(by - 11 >= bandTop - 0.01 && by + 11 <= bandBottom + 0.01, `INK PSEUDOMORPH DECOY y=${by} leaves band`);
          const bx = Math.max(95 + 14, Math.min(w - 176 - 95, ep.inkX * w));
          const bRect = { x: bx - 95, y: by - 11, w: 190, h: 22 };
          for (const p of placed) {
            assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, bRect, 0), false, `INK PSEUDOMORPH DECOY hits ${p.text} at ch ${ep.chapter + 1}`);
          }
        }
      }
    }
    assert.equal(chaptersSeen.size, 4, 'sampled all 4 chapters');
    assert.ok(movingSamples / samples < 0.1, `labels change places in ${movingSamples} of ${samples} samples`);
    assert.ok(crabBadgeChecked > 0, 'checked CRAB HYPNOTIZED clearance');
    assert.ok(inkBadgeChecked > 0, 'checked INK PSEUDOMORPH DECOY clearance');
  });

  it('taps and spotlights follow the shifted Cuttlefish stage', () => {
    // plans/fixed/xray-pill-followup §2.3: hit-testing (ts/renderer.ts) and spotlight anchors (ts/episodes.ts)
    // must use the same constant lift as the drawing.
    const heroIds = ['cuttlefish_skin', 'cuttlefish_cuttlebone', 'cuttlefish_tentacles'];
    const isHero = (hit: ReturnType<typeof hitTestScene>): boolean =>
      hit?.kind === 'episode_feature' && heroIds.includes(hit.featureId);
    for (const [w, h] of [[390, 844], [1280, 800]] as const) {
      const state = createEpisodeTripState('cuttlefish_hypnosis', 'whale', { viewportWidth: w });
      const ep = state.episode;
      assert.ok(ep && ep.kind === 'cuttlefish_hypnosis');
      ep.sceneWidthPx = w;
      ep.sceneHeightPx = h;
      const lift = cuttlefishStageLift(w, h);
      const drawnX = ep.cx * w;
      const drawnY = ep.cy * h - lift;
      assert.ok(isHero(hitTestScene(state, drawnX, drawnY, w, h)), `${w}x${h}: tapping the drawn hero hits it`);
      if (Math.abs(lift) > 60) {
        assert.equal(isHero(hitTestScene(state, drawnX, ep.cy * h, w, h)), false, `${w}x${h}: the unlifted spot is empty`);
      }
      const wp = resolveEpisodeFeatureWorldPos(state, 'cuttlefish_hypnosis', 'cuttlefish_w_pupil');
      const zoom = 1 + ep.bulletBlend * 0.13;
      const expectedY = h * 0.68 + (ep.cy * h - h * 0.68) * zoom - lift;
      const sy = depthToScreenY(wp.depth, state.cameraDepth, state.pxPerMeter, h);
      assert.ok(Math.abs(sy - expectedY) < 1, `${w}x${h}: spotlight anchor y=${sy.toFixed(1)} vs drawn hero ${expectedY.toFixed(1)}`);

      // Ch 4 ink decoy hit-testing under the stage lift
      ep.inkActive = true;
      ep.inkAlpha = 0.9;
      ep.inkX = 0.46;
      ep.inkY = 0.61;
      const inkHit = hitTestScene(state, ep.inkX * w, ep.inkY * h - lift, w, h);
      assert.deepEqual(inkHit, { kind: 'episode_feature', featureId: 'cuttlefish_ink_decoy' }, `${w}x${h}: tapping lifted ink decoy hits it`);
      if (Math.abs(lift) > 60) {
        const unliftedInkHit = hitTestScene(state, ep.inkX * w, ep.inkY * h, w, h);
        assert.notEqual(unliftedInkHit?.kind === 'episode_feature' ? unliftedInkHit.featureId : null, 'cuttlefish_ink_decoy', `${w}x${h}: unlifted ink decoy spot misses`);
      }
    }
  });

  it('keeps the phone Cuttlefish card type no smaller than desktop and fits 4 rows inside the card', () => {
    const px = (font: string): number => Number(/([0-9.]+)px/.exec(font)![1]);
    const desk = cuttlefishCardLayout(1280);
    const phone = cuttlefishCardLayout(390);
    for (const key of ['titleFont', 'waveFont', 'labelFont', 'valueFont', 'badgeFont'] as const) {
      assert.ok(px(phone[key]) >= px(desk[key]), `${key}: phone ${phone[key]} smaller than desktop ${desk[key]}`);
    }
    assert.equal(phone.showDepth, false, 'phone card drops the duplicate Depth row');
    for (const C of [desk, phone]) {
      const rows = 4; // most rows either layout shows (Ch 3 on both; desktop with Depth elsewhere)
      const badgeBottom = C.stripY + C.stripH + C.rowsGap + rows * C.rowStep - C.barOffset + C.badgeGap + C.badgeH;
      assert.ok(badgeBottom <= C.h, `status badge ends at ${badgeBottom}, card is ${C.h} tall`);
    }
    const rect = cuttlefishTelemetryCardRect(390, 844);
    assert.equal(rect.y, HUD_FALLBACK_TOP_INSET + 16);
    assert.ok(rect.x >= 10, 'card fits on a 390 px phone');
  });
});

describe('Bluefin tuna says each fact once (quick-fixes-20261224)', () => {
  const read = (file: string): string => fs.readFileSync(path.join(repoRoot(), file), 'utf8');

  it('names the same heart state on the card and the label, in the words of REQUIREMENTS.md', () => {
    assert.equal(bluefinHeartStatus(18, false), 'ram-fed', 'descent');
    assert.equal(bluefinHeartStatus(8, false), 'ambient cold', 'at depth');
    assert.equal(bluefinHeartStatus(8, true), 'ambient cold', 'ascent, still cold');
    assert.equal(bluefinHeartStatus(18, true), 'rewarming', 'ascent');
    assert.ok(read('REQUIREMENTS.md').includes('Heart (ambient cold/rewarming/ram-fed)'));
    for (const file of ['ts/render/divers.ts', 'ts/render/heroOverlays.ts']) {
      assert.ok(read(file).includes('bluefinHeartStatus('), `${file} uses the shared function`);
    }
  });

  it('hands the Thermal Engine card to divePhonePanel on phones while desktop keeps the full card', () => {
    for (const [w, h] of [[390, 844], [844, 390]] as const) {
      assert.deepEqual(bluefinEngineCardRects(w, h, null, true), []);
      assert.deepEqual(bluefinEngineCardRects(w, h, null, false), []);
    }
    assert.deepEqual(bluefinEngineCardRects(1280, 800, null, true), [bluefinEngineCardRect(1280, 800, null)], 'stays on desktop');
  });

  it('draws marked pop-ups and spotlight badges on desktop only', () => {
    const drawn = (width: number, height: number): string[] => {
      const texts: string[] = [];
      const ctx = new Proxy({} as Record<string, unknown>, {
        get: (own, key) =>
          key === 'measureText' ? (t: string) => ({ width: t.length * 7 })
          : key === 'fillText' ? (t: string) => void texts.push(t)
          : own[key as string] ?? (() => {}),
      });
      type Drawing = Record<'_drawPopups' | '_drawPhenomenonSpotlight', (...args: unknown[]) => void>;
      const pending: Array<{ req: { text: string } }> = [];
      const renderer = Object.assign(Object.create(OceanRenderer.prototype) as Drawing, {
        width, height,
        _hudLayout: { topInset: height <= 500 ? 44 : 60, bottomInset: height <= 500 ? 24 : 120, obstacles: [], viewportW: width, viewportH: height },
        _placedXrayPillRects: [], _lastSpotlightRect: null, cinemaMode: false, prefersReducedMotion: true,
        _pendingSceneLabels: pending,
        _pendingSceneExclusions: [],
        _sceneLabels: { canAcceptSpotlight: () => true },
        _activeSpeciesKey: 'bluefin_tuna',
        _resolveSpotlightScreenPos: () => ({ x: width / 2, y: height / 2, visibilityAlpha: 1 }),
        depthToY: () => height / 2 - 40,
        _parseColorRgb: () => [255, 209, 102],
        _drawGlowSprite: () => {},
        _getCachedGradient: () => null,
        _roundRect: () => {},
      });
      const popup = { x: width / 2, depth: 20, color: '#fff', life: 1.0 };
      renderer._drawPopups(ctx, [{ ...popup, text: 'Caught' }, { ...popup, text: 'Lock', hideOnPhones: true }], 0, 0, 4.5);
      const state = createDiveTripState('bluefin_tuna', 'typical');
      for (const hideBadgeOnPhones of [false, true]) {
        state.activeSpotlight = {
          badgeText: hideBadgeOnPhones ? 'Struggle' : 'Other badge', hideBadgeOnPhones, accent: '#ffd166', radiusPx: 78,
          elapsedSec: 2, durationSec: 4, storyMode: 'override',
        } as unknown as NonNullable<typeof state.activeSpotlight>;
        renderer._drawPhenomenonSpotlight(ctx, state, 0, 0, 0, 0);
      }
      return [...texts, ...pending.map((p) => p.req.text)];
    };
    assert.deepEqual(drawn(1280, 800), ['Caught', 'Lock', 'Other badge', 'Struggle']);
    assert.deepEqual(drawn(390, 844), ['Caught', 'Other badge']);
    assert.deepEqual(drawn(844, 390), ['Caught', 'Other badge']);
  });

  for (const mode of ['typical', 'deep', 'sleep'] as const) it(`leaves one message per catch and says no fact twice on phones (${mode} dive)`, () => {
    const rng = (): number => 0.4;
    const state = createDiveTripState('bluefin_tuna', mode, { tripPlan: pickRandomTrip(mode, 'bluefin_tuna', rng) });
    const runtime = createSimRuntime();
    const env = { viewportWidth: 390, pxPerMeter: 4.5, rng };
    const catches = new Map<number, string[]>();
    let badgesOnPhones = 0;
    const shown = new Set<string>();
    let caughtAt = -Infinity;
    let caught = 0;
    const seen = new Set<object>();
    for (let i = 0; i < 60 * 240 && state.phase !== 'COMPLETE'; i++) {
      stepSimulation(state, 1 / 60, env, runtime);
      const spotlight = state.activeSpotlight;
      if (spotlight?.id === 'prey_capture_evasion' && !spotlight.hideBadgeOnPhones) badgesOnPhones += 1;
      if (state.caughtPreyThisTrip.length > caught) {
        caught = state.caughtPreyThisTrip.length;
        caughtAt = i / 60;
      }
      for (const popup of state.popups) {
        if (seen.has(popup) || popup.hideOnPhones) continue;
        seen.add(popup);
        shown.add(popup.text);
        // The way up has its own message later ("Heart Rewarmed").
        if (i / 60 - caughtAt < 5) catches.set(caught, [...(catches.get(caught) ?? []), popup.text]);
      }
    }
    assert.equal(state.phase, 'COMPLETE');
    if (mode !== 'sleep') assert.ok(catches.size >= 2, 'at least two catches');
    for (const [n, texts] of catches) {
      assert.deepEqual(texts.filter((t) => !t.startsWith(`Caught `)), [], `catch ${n}`);
      assert.equal(texts.length, 1, `catch ${n}: ${texts.join(' | ')}`);
    }
    assert.equal(badgesOnPhones, 0);
    assert.deepEqual([...shown].filter((text) => /24\/7|chilling/.test(text)), [], 'the label and the card say this already');
  });
});
