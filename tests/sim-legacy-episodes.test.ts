import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { WILDLIFE_CATALOG } from '../ts/data.js';
import { createEpisodeTripState, createSimRuntime, stepSimulation } from '../ts/simEngine.js';
import {
  EPISODE_CATALOG,
  applyBubbleNetHerding,
  buildJaggedCoastlinePoints,
  computeBrineDensityExcess,
  computeBubbleExpansionRadius,
  computeConstructiveWaveHeight,
  computeDiveProgress,
  computeDvmCounterIllumination,
  computeEpisodeProgress,
  computeFloeTiltAndFracture,
  computeFreezingPointDepressionC,
  computeIsolumeDepth,
  computeVentThermalProfile,
  computeWaterBoilingPoint,
  createBrinicleEpisodeState,
  createBubbleNetEpisodeState,
  createDvmEpisodeState,
  createHydrothermalEpisodeState,
  createOrcaWaveWashEpisodeState,
  createWhaleFallEpisodeState,
  generateOrganicIcePolygon,
  getEpisodeFeatureFact,
  getEpisodeHazard,
  maybePickRareEpisode,
  projectAerialToScreen,
  stepBrinicleEpisode,
  stepBubbleNetEpisode,
  stepDvmEpisode,
  stepHydrothermalEpisode,
  stepOrcaWaveWashEpisode,
  stepWhaleFallEpisode,
} from '../ts/episodes.js';
import { applyMarineCollisionAvoidance, getCreatureEnvelope } from '../ts/steering.js';
import { makeTestWhale, makeTestCreature } from './helpers/simFixtures.js';

describe('Rare Ocean Episodes — Brinicle & Hydrothermal Physics', () => {
  it('models seawater freezing-point depression and positive brine density excess', () => {
    const normalTf = computeFreezingPointDepressionC(34);
    const brineTf = computeFreezingPointDepressionC(115);
    assert.ok(normalTf > -2.0 && normalTf < -1.7, `expected ~-1.87°C at 34 PSU, got ${normalTf}`);
    assert.ok(brineTf < -6.5, `expected freezing point < -6.5°C at 115 PSU, got ${brineTf}`);

    const ambientExcess = computeBrineDensityExcess(34, -1.9);
    const plumeExcess = computeBrineDensityExcess(115, -6.2);
    assert.equal(ambientExcess, 0);
    assert.ok(plumeExcess > 55, `expected strong positive density surplus (> 55 kg/m³), got ${plumeExcess}`);
  });

  it('progresses Brinicle 4-chapter lifecycle from brine rejection through seabed frost web', () => {
    const ep = createBrinicleEpisodeState(640, 85);
    assert.equal(ep.chapter, 0);
    assert.equal(ep.touchedDown, false);

    let touchedNowCount = 0;
    let maxWeb = 0;
    for (let step = 0; step < 90; step++) {
      const res = stepBrinicleEpisode(ep, 1.0);
      if (res.touchedDownNow) touchedNowCount += 1;
      maxWeb = Math.max(maxWeb, ep.webRadiusPx);
    }

    assert.equal(touchedNowCount, 1, 'touchdown event should fire exactly once');
    assert.equal(ep.completed, true);
    assert.equal(ep.chapter, 3);
    assert.equal(ep.tipDepth, 85);
    assert.ok(maxWeb > 250, `expected spreading seabed frost web (> 250 px), got ${maxWeb}`);
  });

  it('models high-pressure water boiling suppression (no steam at 241 atm) and vent Goldilocks zones', () => {
    const surface = computeWaterBoilingPoint(1);
    const mid = computeWaterBoilingPoint(100);
    const abyss = computeWaterBoilingPoint(241);

    assert.equal(surface.boilingPointC, 100);
    assert.equal(surface.isSupercritical, false);
    assert.ok(mid.boilingPointC > 280 && mid.isSupercritical === false);
    assert.equal(abyss.isSupercritical, true);

    const orifice = computeVentThermalProfile(4, 5);
    const yetiFlank = computeVentThermalProfile(60, 20);
    const farAbyss = computeVentThermalProfile(320, 40);
    assert.equal(orifice.tempC, 380);
    assert.ok(yetiFlank.tempC >= 12 && yetiFlank.tempC <= 45, `expected warm Yeti Crab mixing zone, got ${yetiFlank.tempC}`);
    assert.ok(farAbyss.tempC < 2.5, `expected abyssal cooling far from vent, got ${farAbyss.tempC}`);
  });

  it('progresses Hydrothermal 4-chapter lifecycle and configures Yeti Crab / Black Smoker state', () => {
    const ep = createHydrothermalEpisodeState(640, 2400);
    assert.equal(ep.chimneys.length, 3);
    assert.equal(ep.pressureAtm, 241);
    assert.ok(EPISODE_CATALOG.hydrothermal.chapters.length === 4);
    assert.ok(EPISODE_CATALOG.brinicle.chapters.length === 4);

    for (let step = 0; step < 90; step++) {
      stepHydrothermalEpisode(ep, 1.0);
    }

    assert.equal(ep.completed, true);
    assert.equal(ep.chapter, 3);
    assert.equal(ep.bacteriaIntensity, 1);
  });

  it('steers ambient swimming fish horizontally clear of Brinicle and Black Smoker hazards', () => {
    const fishData = WILDLIFE_CATALOG.find((w) => w.kind === 'icefish') ?? WILDLIFE_CATALOG[0];
    const brinicle = createBrinicleEpisodeState(600, 85);
    brinicle.tipDepth = 85;
    brinicle.chimneyRadiusPx = 22;
    const hazard = getEpisodeHazard(brinicle);
    assert.ok(hazard !== null);

    const swimmer = makeTestCreature({ ...fishData, minDepth: 20, maxDepth: 70 }, 560, 45, 75);
    const farSeal = makeTestWhale({ x: 200, depth: 20 });

    for (let step = 0; step < 90; step++) {
      applyMarineCollisionAvoidance([swimmer], {
        dt: 1 / 60,
        pxPerMeter: 4.5,
        diver: 'weddell',
        whale: farSeal,
        prey: null,
        seafloorDepth: 85,
        cameraX: 0,
        viewportWidth: 1200,
        heroVx: 0,
        heroVDepth: 0,
        episodeHazard: hazard,
      });
    }

    const env = getCreatureEnvelope(swimmer, 4.5);
    assert.ok(
      Math.abs(swimmer.x - hazard.x) >= hazard.halfWidthPx + env.rx - 2,
      `expected swimmer (${swimmer.x}) clear of brinicle hazard at ${hazard.x}`
    );
  });

  it('triggers rare surprise episodes only for region-matched Antarctic divers below 12% threshold', () => {
    assert.equal(maybePickRareEpisode('weddell', () => 0.05), 'brinicle');
    assert.equal(maybePickRareEpisode('seal', () => 0.05), 'hydrothermal');
    assert.equal(maybePickRareEpisode('whale', () => 0.05), 'whalefall');
    let whaleRoll = 0;
    assert.equal(
      maybePickRareEpisode('whale', () => (whaleRoll++ === 0 ? 0.05 : 0.8)),
      'hydrothermal'
    );
    let bubbleRoll = 0;
    assert.equal(
      maybePickRareEpisode('whale', () => (bubbleRoll++ === 0 ? 0.05 : 0.5)),
      'bubble_net'
    );
    assert.equal(maybePickRareEpisode('narwhal', () => 0.01), null);
    assert.equal(maybePickRareEpisode('weddell', () => 0.2), null);
  });

  it('progresses Abyssal Whale Fall 4-chapter time-lapse, hazards, and scavenger catalog', () => {
    const ep = createWhaleFallEpisodeState(600, 2200);
    assert.equal(ep.chapter, 0);
    assert.equal(ep.carcassDepth, 6);
    assert.equal(ep.biomassRemainingPct, 100);
    assert.equal(ep.fleshAlpha, 1);
    assert.equal(ep.skeletonAlpha, 0);
    assert.equal(getEpisodeHazard(ep), null);
    assert.equal(EPISODE_CATALOG.whalefall.chapters.length, 4);

    let sawSettled = false;
    let maxCh2Osedax = 0;
    for (let sec = 0; sec < 96; sec++) {
      const res = stepWhaleFallEpisode(ep, 1.0);
      if (res.settledNow) sawSettled = true;
      const chapterNow: number = ep.chapter;
      if (chapterNow === 2) {
        maxCh2Osedax = Math.max(maxCh2Osedax, ep.osedaxBloom);
      }
    }

    assert.equal(sawSettled, true);
    assert.ok(maxCh2Osedax > 0.8);
    assert.equal(ep.completed, true);
    assert.equal(ep.chapter, 3);
    assert.equal(ep.fleshAlpha, 0);
    assert.equal(ep.skeletonAlpha, 1);
    assert.equal(ep.sulfideMatGlow, 1);
    assert.equal(ep.timeLapseLabel, 'Year 5+ • Sulfophilic Reef');

    const hazard = getEpisodeHazard(ep);
    assert.ok(hazard !== null);
    assert.equal(hazard.x, 600);
    assert.equal(hazard.halfWidthPx, 145);

    for (const id of ['hagfish', 'giant_isopod', 'rattail_fish', 'osedax_worm'] as const) {
      const item = WILDLIFE_CATALOG.find((w) => w.id === id);
      assert.ok(item, `Missing ${id} in WILDLIFE_CATALOG`);
      assert.equal(item.episodeOnly, 'whalefall');
    }
  });

  it('models Great Diel Vertical Migration isolume depth, counter-illumination, Phantom Seafloor echoes, and sleeping predators', () => {
    // Isolume rises from deep Twilight at dusk (+6°) to shallow surface (~38–60 m) at starlight midnight (-14°)
    const duskDepth = computeIsolumeDepth(6);
    const midnightDepth = computeIsolumeDepth(-14);
    assert.ok(duskDepth > 520, `Expected dusk isolume > 520 m, got ${duskDepth}`);
    assert.ok(midnightDepth < 65, `Expected midnight isolume < 65 m, got ${midnightDepth}`);
    assert.ok(computeIsolumeDepth(-4) < duskDepth && computeIsolumeDepth(-4) > midnightDepth);

    // Counter-illumination peaks near shallow starlight and drops off in deep twilight
    const shallowStarlight = computeDvmCounterIllumination(45, -13);
    const deepTwilight = computeDvmCounterIllumination(560, 5);
    assert.ok(shallowStarlight > 0.75, `Expected strong counter-illumination under starlight, got ${shallowStarlight}`);
    assert.ok(deepTwilight < 0.2, `Expected low counter-illumination at 560 m, got ${deepTwilight}`);

    const ep = createDvmEpisodeState(640);
    assert.equal(ep.chapter, 0);
    assert.equal(ep.predatorSleepFactor, 0);
    assert.equal(getEpisodeHazard(ep), null);
    assert.equal(EPISODE_CATALOG.dvm.chapters.length, 4);

    let minIsolumeSeen = ep.isolumeDepthM;
    let maxSleepSeen = 0;
    let sonarEchoCount = 0;
    for (let sec = 0; sec < 100; sec++) {
      const res = stepDvmEpisode(ep, 1.0);
      minIsolumeSeen = Math.min(minIsolumeSeen, ep.isolumeDepthM);
      maxSleepSeen = Math.max(maxSleepSeen, ep.predatorSleepFactor);
      if (res.sonarEchoTriggered) sonarEchoCount++;
    }

    assert.ok(minIsolumeSeen < 65, `Expected DVM wave to climb below 65 m, got ${minIsolumeSeen}`);
    assert.equal(maxSleepSeen, 1, 'Expected surface predators to reach full sleep at midnight');
    assert.ok(sonarEchoCount >= 3, `Expected multiple Phantom Seafloor echoes in Ch 2, got ${sonarEchoCount}`);
    assert.equal(ep.completed, true);
    assert.equal(ep.chapter, 3);
    assert.equal(ep.predatorSleepFactor, 0, 'Expected predators to wake up at Polar Dawn');
    assert.ok(ep.isolumeDepthM > 500, 'Expected living wave to retreat back past 500 m at dawn');
  });

  it('models Humpback Bubble-Net Feeding Boyle bubble expansion, krill herding, trumpet call, surface breach & baleen filter', () => {
    const deepR = computeBubbleExpansionRadius(2.0, 50, 50);
    const midR = computeBubbleExpansionRadius(2.0, 50, 20);
    const surfR = computeBubbleExpansionRadius(2.0, 50, 0);
    assert.equal(deepR, 2.0);
    assert.ok(midR > deepR && surfR > midR, `Expected monotonic Boyle expansion: ${deepR} -> ${midR} -> ${surfR}`);
    assert.ok(Math.abs(surfR - 2 * Math.cbrt(6)) < 0.01);

    assert.equal(applyBubbleNetHerding(30, 80, 12), 30);
    assert.equal(applyBubbleNetHerding(120, 80, 12), 108);
    assert.equal(applyBubbleNetHerding(-120, 80, 12), -108);

    const ep = createBubbleNetEpisodeState(640);
    assert.equal(ep.chapter, 0);
    assert.equal(getEpisodeHazard(ep), null);
    assert.equal(EPISODE_CATALOG.bubble_net.chapters.length, 4);

    let sawTrumpet = false;
    let sawBreach = false;
    let maxThroat = 0;
    let maxJawGape = 0;
    let maxKrillInPouch = 0;
    let maxSubmergedFilterDepth = 0;
    let maxTonguePress = 0;
    let jawGapeDuringFilter = 0;
    let minFlankerDepthInAction = Infinity;
    let minRadiusPx = ep.baitballRadiusPx;
    for (let sec = 0; sec < ep.duration; sec++) {
      const res = stepBubbleNetEpisode(ep, 1.0);
      if (res.trumpetTriggered) sawTrumpet = true;
      if (res.breachedNow) sawBreach = true;
      maxThroat = Math.max(maxThroat, ep.throatExpansion);
      maxJawGape = Math.max(maxJawGape, ep.jawGape);
      maxKrillInPouch = Math.max(maxKrillInPouch, ep.krillInPouch);
      minRadiusPx = Math.min(minRadiusPx, ep.baitballRadiusPx);
      const chapterNow: number = ep.chapter;
      if (chapterNow >= 2) {
        minFlankerDepthInAction = Math.min(minFlankerDepthInAction, ep.flankerDepthM);
      }
      if (chapterNow === 3) {
        maxSubmergedFilterDepth = Math.max(maxSubmergedFilterDepth, ep.leadWhaleDepthM);
        maxTonguePress = Math.max(maxTonguePress, ep.tonguePress);
        if (ep.baleenFilterPhase >= 0.15) {
          jawGapeDuringFilter = Math.max(jawGapeDuringFilter, ep.jawGape);
        }
      }
    }

    assert.equal(sawTrumpet, true, 'Expected 120 dB trumpet trigger in Ch 2');
    assert.equal(sawBreach, true, 'Expected synchronized vertical breach through 0 m');
    assert.ok(maxThroat >= 0.95, `Expected full 15k gal throat expansion, got ${maxThroat}`);
    assert.ok(maxJawGape >= 0.95, `Expected full ~80° scoop jaw gape, got ${maxJawGape}`);
    assert.ok(maxKrillInPouch >= 0.98, `Expected full krill engulfment, got ${maxKrillInPouch}`);
    assert.ok(maxSubmergedFilterDepth >= 18, `Expected submerged filtration >= 18 m, got ${maxSubmergedFilterDepth}`);
    assert.ok(maxTonguePress >= 0.9, `Expected full tongue press filtration, got ${maxTonguePress}`);
    assert.equal(jawGapeDuringFilter, 0, 'Expected jaw clamped shut while filtering water out');
    assert.ok(ep.throatExpansion <= 0.1, `Expected throat pouch to drain flat after filter, got ${ep.throatExpansion}`);
    assert.ok(minFlankerDepthInAction >= 32, `Expected pod mates to guard net floor >= 32 m, got ${minFlankerDepthInAction}`);
    assert.ok(minRadiusPx <= 30, `Expected krill baitball to compress tightly, got ${minRadiusPx}`);
    assert.equal(ep.completed, true);
    assert.equal(ep.chapter, 3);
    assert.equal(ep.baleenFilterPhase, 1);
  });

  it('models Antarctic Orca Wave-Washing aerial projection, constructive wave interference, 2-vs-3 shrinking-floe passes, and Weddell escape', () => {
    // Aerial projection matches depthToScreenY centerY (0.44 * VH) and lifts positive zMeters
    const surf = projectAerialToScreen(0, 0, 0, 700, 0, 800);
    const high = projectAerialToScreen(0, 0, 2.5, 700, 0, 800);
    assert.equal(surf.x, 700);
    assert.equal(surf.y, 800 * 0.44);
    assert.ok(high.y < surf.y);

    // Constructive interference increases with pod syncFactor & speedNorm
    const incoherent = computeConstructiveWaveHeight(0, 4, 1);
    const coherent = computeConstructiveWaveHeight(1, 4, 1);
    assert.ok(coherent > incoherent && coherent > 1.7, `Expected coherent wave > incoherent (${coherent} vs ${incoherent})`);

    // Smaller floe tilts more steeply under same wave crest
    const largeTilt = computeFloeTiltAndFracture(50, 62, 104, 2.0, 100);
    const smallTilt = computeFloeTiltAndFracture(50, 62, 52, 2.0, 45);
    assert.ok(smallTilt.tiltDeg > largeTilt.tiltDeg);
    assert.equal(largeTilt.shouldFracture, true);

    // Organic floe contour & jagged 15% coastline geometry
    const poly = generateOrganicIcePolygon(100, 64, 4219, 14);
    assert.equal(poly.length, 14);
    const radii = poly.map((p) => Math.hypot(p.x / 100, p.y / 64));
    assert.ok(Math.max(...radii) - Math.min(...radii) > 0.1, 'Expected organic non-rectangular radii variation');

    const coast = buildJaggedCoastlinePoints(1088, 800, 4320);
    assert.equal(coast.length, 15);
    const coastXs = coast.map((p) => p.x);
    assert.ok(Math.max(...coastXs) - Math.min(...coastXs) >= 16, 'Expected jagged coastal indentation');

    // Coastline sits at ~85% viewport width (~15% land) with generous open-water gap from larger floe
    const layoutEp = createOrcaWaveWashEpisodeState(717, () => 0.2, 1280);
    assert.ok(Math.abs(717 + layoutEp.fastIceEdgeX - 1280 * 0.85) <= 2);
    assert.ok(layoutEp.fastIceEdgeX - (layoutEp.floeX + layoutEp.floeHalfW) >= 150);

    // Verify all 4 combinations: 2|3 passes x escape|capture outcomes
    const combos = [
      { passes: 2 as const, passRoll: 0.1, outcome: 'escape' as const, outcomeRoll: 0.1 },
      { passes: 2 as const, passRoll: 0.1, outcome: 'capture' as const, outcomeRoll: 0.9 },
      { passes: 3 as const, passRoll: 0.9, outcome: 'escape' as const, outcomeRoll: 0.2 },
      { passes: 3 as const, passRoll: 0.9, outcome: 'capture' as const, outcomeRoll: 0.8 },
    ];
    for (const { passes, passRoll, outcome, outcomeRoll } of combos) {
      const rolls = [passRoll, outcomeRoll, 0.42];
      let rollIdx = 0;
      const ep = createOrcaWaveWashEpisodeState(700, () => rolls[Math.min(rollIdx++, rolls.length - 1)]!);
      assert.equal(ep.totalPasses, passes);
      assert.equal(ep.outcome, outcome);
      assert.equal(ep.chapter, 0);
      assert.equal(getEpisodeHazard(ep), null);
      assert.equal(EPISODE_CATALOG.orca_wave_wash.chapters.length, 4);
      assert.ok(getEpisodeFeatureFact('orca_wave_wash', 'orca_wave_seal').name.includes('Weddell'));

      let sawSpyHop = false;
      let sawCall = false;
      let sawWaveHit = false;
      let fractureCountSeen = 0;
      let sawWashedOff = false;
      let sawBubbleBurst = false;
      let sawEscaped = false;
      let sawCaptured = false;
      let sawUnderIce = false;
      let sawEastEmergence = false;
      let sawSwimAroundLoop = false;

      for (let sec = 0; sec < ep.duration; sec++) {
        const res = stepOrcaWaveWashEpisode(ep, 1.0);
        if ((ep.pod[0]?.spyHop ?? 0) > 0.5) sawSpyHop = true;
        if (ep.pod.some((o) => o.underIce)) sawUnderIce = true;
        const chNow: number = ep.chapter;
        if (chNow === 1 || chNow === 2) {
          if (ep.pod.some((o) => o.x > ep.floeX + ep.floeHalfW + 10)) sawEastEmergence = true;
          if (ep.pod.some((o) => Math.abs(o.y) > ep.floeHalfH + 35 && Math.abs(o.headingRad) > 1.2)) {
            sawSwimAroundLoop = true;
          }
        }
        if (res.callTriggered) sawCall = true;
        if (res.waveCrestHit) sawWaveHit = true;
        if (res.fracturedNow) fractureCountSeen++;
        if (res.sealWashedOff) sawWashedOff = true;
        if (res.bubbleBurstTriggered) sawBubbleBurst = true;
        if (res.sealEscapedNow) sawEscaped = true;
        if (res.sealCapturedNow) sawCaptured = true;
      }

      const tag = `passes=${passes}, outcome=${outcome}`;
      assert.equal(sawSpyHop, true, `${tag}: expected spy-hop in Ch 0`);
      assert.equal(sawCall, true, `${tag}: expected pulsed pod call`);
      assert.equal(sawWaveHit, true, `${tag}: expected wave crest impact`);
      assert.equal(sawUnderIce, true, `${tag}: expected sub-ice dive`);
      assert.equal(sawEastEmergence, true, `${tag}: expected pod to emerge past east edge`);
      assert.equal(sawSwimAroundLoop, true, `${tag}: expected pod swim-around loop back to west`);
      assert.equal(fractureCountSeen, passes, `${tag}: expected ${passes} progressive ice fractures`);
      assert.equal(ep.calvedSlabs.length, passes, `${tag}: expected ${passes} calved ice slabs`);
      assert.ok(ep.floeRemainingPct < 60, `${tag}: expected shrunken floe < 60%, got ${ep.floeRemainingPct}`);
      assert.equal(sawWashedOff, true, `${tag}: expected seal wash-off`);
      assert.equal(sawBubbleBurst, true, `${tag}: expected bubble burst rings in Ch 3`);

      if (outcome === 'escape') {
        assert.equal(sawEscaped, true, `${tag}: expected Weddell seal haul-out on fast ice`);
        assert.equal(sawCaptured, false, `${tag}: unexpected capture on escape run`);
        assert.equal(ep.sealState, 'escaped');
        assert.equal(ep.bloodPlumeRadius, 0);
      } else {
        assert.equal(sawCaptured, true, `${tag}: expected pod capture in Ch 3`);
        assert.equal(sawEscaped, false, `${tag}: unexpected escape on capture run`);
        assert.equal(ep.sealState, 'captured');
        assert.ok(ep.bloodPlumeRadius > 60, `${tag}: expected expanding crimson plume`);
        assert.ok(ep.captureProgress > 0.9, `${tag}: expected feast completion`);
      }
      assert.equal(ep.completed, true);
      assert.equal(ep.chapter, 3);
    }
  });

  it('computes clamped 0..100% episode progress and ordered chapter ticks across all episodes', () => {
    const cases = [
      { create: createBrinicleEpisodeState(500, 85), expectedTicks: [21.95, 53.66, 75.61] },
      { create: createHydrothermalEpisodeState(900, 2400), expectedTicks: [21.84, 47.13, 77.01] },
      { create: createWhaleFallEpisodeState(600, 2200), expectedTicks: [25, 50, 75] },
      { create: createDvmEpisodeState(640), expectedTicks: [22, 50, 78] },
      // Bubble Net and Orca chapters are stretched to fit their narration (EPISODE_STORY_CLOCKS)
      { create: createBubbleNetEpisodeState(640), expectedTicks: [23.4, 53.19, 78.72] },
      { create: createOrcaWaveWashEpisodeState(700, () => 0.2), expectedTicks: [16.52, 44.35, 79.13] },
    ] as const;

    for (const { create, expectedTicks } of cases) {
      const start = computeEpisodeProgress(create);
      assert.equal(start.fraction, 0);
      assert.equal(start.percent, 0);
      assert.deepEqual(start.chapterTicksPct, expectedTicks);
      assert.ok(
        start.chapterTicksPct[0] > 0 &&
          start.chapterTicksPct[0] < start.chapterTicksPct[1] &&
          start.chapterTicksPct[1] < start.chapterTicksPct[2] &&
          start.chapterTicksPct[2] < 100
      );

      create.elapsed = create.duration * 0.5;
      const mid = computeEpisodeProgress(create);
      assert.equal(mid.percent, 50);

      create.elapsed = create.duration + 25;
      const end = computeEpisodeProgress(create);
      assert.equal(end.fraction, 1);
      assert.equal(end.percent, 100);
    }
  });

  it('computes ordered 0..100% progress across foraging dives and REM sleep dives for all divers', () => {
    const snapshots = [
      computeDiveProgress({
        diver: 'seal',
        phase: 'IDLE',
        phaseTimer: 0,
        depth: 0,
        targetDepth: 900,
        maxDepthReached: 0,
        sleepDepth: 0,
        isSleepDive: false,
        huntDuration: 6,
        currentStopIndex: 0,
        totalStops: 2,
      }),
      computeDiveProgress({
        diver: 'seal',
        phase: 'BREACHING',
        phaseTimer: 1.1,
        depth: 0,
        targetDepth: 900,
        maxDepthReached: 0,
        sleepDepth: 0,
        isSleepDive: false,
        huntDuration: 6,
        currentStopIndex: 0,
        totalStops: 2,
      }),
      computeDiveProgress({
        diver: 'seal',
        phase: 'BREATHING',
        phaseTimer: 2.2,
        depth: 0,
        targetDepth: 900,
        maxDepthReached: 0,
        sleepDepth: 0,
        isSleepDive: false,
        huntDuration: 6,
        currentStopIndex: 0,
        totalStops: 2,
      }),
      computeDiveProgress({
        diver: 'seal',
        phase: 'FLUKING',
        phaseTimer: 1.05,
        depth: 0,
        targetDepth: 900,
        maxDepthReached: 0,
        sleepDepth: 0,
        isSleepDive: false,
        huntDuration: 6,
        currentStopIndex: 0,
        totalStops: 2,
      }),
      computeDiveProgress({
        diver: 'seal',
        phase: 'DESCENDING',
        phaseTimer: 4,
        depth: 450,
        targetDepth: 900,
        maxDepthReached: 450,
        sleepDepth: 0,
        isSleepDive: false,
        huntDuration: 6,
        currentStopIndex: 0,
        totalStops: 2,
      }),
      computeDiveProgress({
        diver: 'seal',
        phase: 'HUNTING',
        phaseTimer: 3,
        depth: 900,
        targetDepth: 900,
        maxDepthReached: 900,
        sleepDepth: 0,
        isSleepDive: false,
        huntDuration: 6,
        currentStopIndex: 0,
        totalStops: 2,
      }),
      computeDiveProgress({
        diver: 'seal',
        phase: 'REPOSITIONING',
        phaseTimer: 1.5,
        depth: 950,
        targetDepth: 1100,
        maxDepthReached: 950,
        sleepDepth: 0,
        isSleepDive: false,
        huntDuration: 6,
        currentStopIndex: 1,
        totalStops: 2,
      }),
      computeDiveProgress({
        diver: 'seal',
        phase: 'HUNTING',
        phaseTimer: 6,
        depth: 1100,
        targetDepth: 1100,
        maxDepthReached: 1100,
        sleepDepth: 0,
        isSleepDive: false,
        huntDuration: 6,
        currentStopIndex: 1,
        totalStops: 2,
      }),
      computeDiveProgress({
        diver: 'seal',
        phase: 'ASCENDING',
        phaseTimer: 5,
        depth: 550,
        targetDepth: 0,
        maxDepthReached: 1100,
        sleepDepth: 0,
        isSleepDive: false,
        huntDuration: 6,
        currentStopIndex: 1,
        totalStops: 2,
      }),
      computeDiveProgress({
        diver: 'seal',
        phase: 'SURFACING',
        phaseTimer: 1.9,
        depth: 0,
        targetDepth: 0,
        maxDepthReached: 1100,
        sleepDepth: 0,
        isSleepDive: false,
        huntDuration: 6,
        currentStopIndex: 1,
        totalStops: 2,
      }),
      computeDiveProgress({
        diver: 'seal',
        phase: 'COMPLETE',
        phaseTimer: 0,
        depth: 0,
        targetDepth: 0,
        maxDepthReached: 1100,
        sleepDepth: 0,
        isSleepDive: false,
        huntDuration: 6,
        currentStopIndex: 1,
        totalStops: 2,
      }),
    ];

    assert.equal(snapshots[0].percent, 0);
    assert.equal(snapshots[snapshots.length - 1].percent, 100);
    assert.deepEqual(snapshots[0].chapterTicksPct, [16, 42, 80]);
    for (let i = 1; i < snapshots.length; i++) {
      assert.ok(
        snapshots[i].percent > snapshots[i - 1].percent,
        `Expected step ${i} (${snapshots[i].percent}%) > step ${i - 1} (${snapshots[i - 1].percent}%)`
      );
    }

    const sleepStart = computeDiveProgress({
      diver: 'narwhal',
      phase: 'BREATHING',
      phaseTimer: 1.7,
      depth: 0,
      targetDepth: 220,
      maxDepthReached: 0,
      sleepDepth: 220,
      isSleepDive: true,
      huntDuration: 0,
      currentStopIndex: 0,
      totalStops: 0,
    });
    const sleepMid = computeDiveProgress({
      diver: 'narwhal',
      phase: 'SLEEPING',
      phaseTimer: 2.8,
      depth: 220,
      targetDepth: 220,
      maxDepthReached: 220,
      sleepDepth: 220,
      isSleepDive: true,
      huntDuration: 0,
      currentStopIndex: 0,
      totalStops: 0,
    });
    assert.ok(sleepStart.percent > 0 && sleepStart.percent < 12);
    assert.equal(sleepMid.percent, 61);
  });

  it('resets initial dive progress cleanly to 0% after prior COMPLETE trips across all divers and modes', () => {
    const divers = ['whale', 'seal', 'weddell', 'narwhal'] as const;
    for (const diver of divers) {
      for (const isSleepDive of [false, true]) {
        const priorComplete = computeDiveProgress({
          diver,
          phase: 'COMPLETE',
          phaseTimer: 0,
          depth: 0,
          targetDepth: 0,
          maxDepthReached: isSleepDive ? 280 : 1100,
          sleepDepth: isSleepDive ? 280 : 0,
          isSleepDive,
          huntDuration: 6,
          currentStopIndex: 0,
          totalStops: isSleepDive ? 0 : 2,
        });
        assert.equal(priorComplete.percent, 100);

        const initialPhase =
          (isSleepDive && diver === 'whale') || diver === 'weddell' || diver === 'narwhal'
            ? 'BREATHING'
            : 'BREACHING';

        // Simulate Experience 1 -> Experience 2 -> Experience 3 monotonic tracker reset
        let tripMaxProgressPct = priorComplete.percent;
        tripMaxProgressPct = 0;
        const freshTrip = computeDiveProgress({
          diver,
          phase: initialPhase,
          phaseTimer: 0,
          depth: 2.5,
          targetDepth: isSleepDive ? 280 : 900,
          maxDepthReached: isSleepDive ? 280 : 900,
          sleepDepth: isSleepDive ? 280 : 0,
          isSleepDive,
          huntDuration: 6,
          currentStopIndex: 0,
          totalStops: isSleepDive ? 0 : 2,
        });
        tripMaxProgressPct = Math.max(tripMaxProgressPct, freshTrip.percent);
        assert.equal(
          tripMaxProgressPct,
          0,
          `Expected ${diver} (${isSleepDive ? 'sleep' : 'forage'}) initial launch after reset to start at 0%`
        );
      }
    }
  });
});

describe('Hydrothermal opening camera framing (hydrothermal-opening-framing)', () => {
  it('starts close enough for chimneys to be visible immediately and pans onto the vent field within 4s', () => {
    const state = createEpisodeTripState('hydrothermal', 'whale', { viewportWidth: 1280, pxPerMeter: 4.5 });
    const runtime = createSimRuntime();
    // 1280x800: the vents stand at 2400 m, the middle one is 222 px high; the floor line rests 150 px above the bottom.
    const footY = (): number => 800 * 0.44 + (2400 - state.cameraDepth) * state.pxPerMeter;
    assert.ok(footY() - 222 < 650, `the middle vent's top (${footY() - 222}) should be in view at once`);
    for (let i = 0; i < 120; i++) {
      stepSimulation(state, 1 / 30, { viewportWidth: 1280, pxPerMeter: 4.5 }, runtime);
    }
    assert.ok(footY() <= 740, `after 4s the feet (${footY()}) should be in view`);
    assert.ok(state.whale.depth >= 2340 && state.whale.depth <= 2360);
  });
});
