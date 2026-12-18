import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeSubmergedWhaleY } from '../ts/renderer.js';
import {
  OCEAN_ZONES as CONTENT_ZONES,
  PREY_CATALOG as CONTENT_PREY,
  WILDLIFE_CATALOG as CONTENT_WILDLIFE,
  NARRATION_CUES as CONTENT_CUES,
} from '../ts/content.js';
import { CREATURE_RENDERERS } from '../ts/render/creatures.js';
import {
  HERO_BIO_CARDS,
  DESCENT_MILESTONES,
  OCEAN_ZONES,
  PREY_CATALOG,
  SEAL_DESCENT_MILESTONES,
  WEDDELL_DESCENT_MILESTONES,
  NARWHAL_DESCENT_MILESTONES,
  WHALE_ADAPTATIONS,
  WILDLIFE_CATALOG,
  computeHuntDuration,
  computeNarwhalLaserSonar,
  computeNarwhalTargetBpm,
  computeNarwhalTuskSensitivity,
  computeOxygenDrainPerSec,
  computeRepositionVerticalRate,
  computeSealLungVolume,
  computeSealTargetBpm,
  computeSealVasoconstriction,
  computeSquidJetCycle,
  computeWhaleTargetBpm,
  computeWeddellLungVolume,
  computeWeddellSpleenContraction,
  computeWeddellTargetBpm,
  computeWeddellTrillStatus,
  computeWhiskerTracking,
  getDiverBellyClearanceMeters,
  getDiverMouthOffset,
  getNegativeBuoyancyThreshold,
  getDiverInteraction,
  getPreyCatalogForDiver,
  isWildlifeInDiverRegion,
  pickRandomTrip,
} from '../ts/data.js';
import { DIVER_ORDER, DIVER_SPECS, VALID_DIVER_SPECIES, getDiverSpec } from '../ts/divers.js';
import { NARRATION_CUES, getDescentMilestoneCueId } from '../ts/narrator.js';

describe('Foraging Trip Randomization & Catalog Integrity', () => {
  it('picks typical prey between 500m and 1000m in typical mode', () => {
    for (let i = 0; i < 40; i++) {
      const trip = pickRandomTrip('typical');
      assert.equal(trip.preyData.type, 'typical');
      assert.ok(trip.depth >= 500 && trip.depth <= 1000, `typical depth out of range: ${trip.depth}`);
      assert.ok(trip.depth >= trip.preyData.minDepth && trip.depth <= trip.preyData.maxDepth);
    }
  });

  it('picks Colossal Squid unpredictably across 1,050m to 2,150m in deep whale mode', () => {
    const shallowColossal = pickRandomTrip('deep', 'whale', () => 0.02);
    const deepColossal = pickRandomTrip('deep', 'whale', () => 0.96);
    assert.equal(shallowColossal.preyData.id, 'colossal_squid');
    assert.ok(shallowColossal.depth >= 1050 && shallowColossal.depth < 1200);
    assert.ok(deepColossal.depth > 2000 && deepColossal.depth <= 2150);

    for (let i = 0; i < 20; i++) {
      const trip = pickRandomTrip('deep', 'whale');
      assert.equal(trip.preyData.id, 'colossal_squid');
      assert.equal(trip.preyData.type, 'colossal');
      assert.ok(trip.depth >= 1050 && trip.depth <= 2150);
      assert.ok(trip.stops.length >= 3 && trip.stops.length <= 4);
      const ids = new Set(trip.stops.map((st) => st.preyData.id));
      assert.equal(ids.size, trip.stops.length, 'each catch in bout must be a distinct prey');
    }
  });

  it('keeps Colossal Squid bulk proportional (larger than typical squids, suction-swallowable scale)', () => {
    const colossal = PREY_CATALOG.find((p) => p.id === 'colossal_squid');
    const warty = PREY_CATALOG.find((p) => p.id === 'warty_squid');
    const glass = PREY_CATALOG.find((p) => p.id === 'glass_squid');
    assert.ok(colossal && warty && glass);
    assert.ok(colossal.size <= 1.2, `colossal size ${colossal.size} should stay slimmer than whale`);
    assert.ok(colossal.size > warty.size && warty.size > glass.size);
  });

  it('randomizes hunt duration strictly between 5 and 10 seconds', () => {
    assert.equal(computeHuntDuration(() => 0), 5);
    assert.equal(computeHuntDuration(() => 0.5), 7.5);
    assert.equal(computeHuntDuration(() => 1), 10);
    for (let i = 0; i < 20; i++) {
      const dur = computeHuntDuration();
      assert.ok(dur >= 5 && dur <= 10);
    }
  });

  it('models jerky squid jet-propulsion: slow water-intake pause followed by rapid jet push', () => {
    const pauseStart = computeSquidJetCycle(0.1, 1.0);
    const pauseLate = computeSquidJetCycle(0.45, 1.0);
    assert.equal(pauseStart.isJetting, false);
    assert.ok(pauseStart.speedMultiplier < 0.3);
    assert.ok(pauseLate.mantleExpand > pauseStart.mantleExpand, 'mantle expands as squid draws water in');

    const jetPeak = computeSquidJetCycle(0.78, 1.0);
    assert.equal(jetPeak.isJetting, true);
    assert.ok(jetPeak.speedMultiplier > 2.0, 'jet burst surges speed');
    assert.ok(jetPeak.mantleExpand < pauseLate.mantleExpand, 'mantle contracts during jet push');
  });

  it('mixes typical, deep, and occasional sleep trips in random whale mode', () => {
    // Low rng triggers sleep (< 0.18)
    const sleepTrip = pickRandomTrip('random', 'whale', () => 0.1);
    assert.equal(sleepTrip.isSleepDive, true);
    assert.equal(sleepTrip.stops.length, 0);
    assert.ok(sleepTrip.sleepDepth >= 14 && sleepTrip.sleepDepth <= 20);

    // High rng skips sleep (>= 0.18) and selects typical (>= 0.35)
    const typicalTrip = pickRandomTrip('random', 'whale', () => 0.8);
    assert.equal(typicalTrip.preyData.type, 'typical');
    assert.equal(typicalTrip.isSleepDive, false);
    assert.ok(typicalTrip.stops.length >= 3 && typicalTrip.stops.length <= 4);

    // Inject < 0.35 when choosing deep branch (after passing >= 0.18 sleep check)
    let call = 0;
    const colossalTrip = pickRandomTrip('random', 'whale', () => (call++ === 0 ? 0.5 : 0.1));
    assert.equal(colossalTrip.preyData.id, 'colossal_squid');
    assert.equal(colossalTrip.isSleepDive, false);
    assert.ok(colossalTrip.stops.length >= 3 && colossalTrip.stops.length <= 4);
  });

  it('plans 3–4 distinct prey catches at varied depths with upward surface-approach legs between hunts', () => {
    for (const diver of ['whale', 'seal'] as const) {
      for (const mode of ['typical', 'deep'] as const) {
        for (let i = 0; i < 20; i++) {
          const trip = pickRandomTrip(mode, diver);
          assert.equal(trip.isSleepDive, false);
          assert.ok(
            trip.stops.length >= 3 && trip.stops.length <= 4,
            `expected 3-4 hunts for ${diver}/${mode}, got ${trip.stops.length}`
          );
          const uniqueIds = new Set(trip.stops.map((st) => st.preyData.id));
          assert.equal(uniqueIds.size, trip.stops.length, 'must hunt different prey on each catch');

          const hasUpwardOrShallowMove = trip.stops.some(
            (st, idx) => idx > 0 && (st.depth < trip.stops[idx - 1].depth || st.climbCloserDepth !== null)
          );
          assert.ok(hasUpwardOrShallowMove, 'multi-prey bout should include shallower upward movement between catches');
        }
      }
    }

    // Repositioning vertical speed matches documentary dive/ascent pacing (no instant depth snapping)
    const sealStartDive = computeRepositionVerticalRate('seal', 650, false, 0);
    const sealCruiseDive = computeRepositionVerticalRate('seal', 650, false, 1.0);
    const whaleCruiseDive = computeRepositionVerticalRate('whale', 900, false, 1.0);
    const weddellClimb = computeRepositionVerticalRate('weddell', 400, true, 1.0);
    assert.ok(sealStartDive > 12 && sealStartDive < sealCruiseDive);
    assert.ok(sealCruiseDive >= 36 && sealCruiseDive <= 54);
    assert.ok(whaleCruiseDive <= 58);
    assert.ok(weddellClimb >= 34 && weddellClimb <= 48);

    // Deep Seal trips starting on an abyssal benthic seafloor never conjure a second seafloor in midwater
    for (let i = 0; i < 60; i++) {
      const trip = pickRandomTrip('deep', 'seal');
      if (trip.stops[0]!.preyData.habitat === 'benthic' && trip.stops[0]!.depth > 1100) {
        for (const st of trip.stops.slice(1)) {
          if (st.depth < 1050) {
            assert.equal(
              st.preyData.habitat,
              'pelagic',
              `Expected pelagic midwater prey after deep benthic stop, got ${st.preyData.id} (${st.preyData.habitat}) at ${st.depth}m`
            );
          }
        }
      }
    }
  });

  it('separates dedicated Sleep Dives from foraging dives and excludes adult Colossal Squid for Seals', () => {
    const whalePrey = getPreyCatalogForDiver('whale');
    const sealPrey = getPreyCatalogForDiver('seal');
    assert.ok(whalePrey.some((p) => p.id === 'colossal_squid'));
    assert.ok(!sealPrey.some((p) => p.id === 'colossal_squid'));

    for (let i = 0; i < 25; i++) {
      const typical = pickRandomTrip('typical', 'seal');
      assert.equal(typical.isSleepDive, false);
      assert.ok(typical.depth >= 400 && typical.depth <= 1000, `seal typical depth: ${typical.depth}`);

      const deep = pickRandomTrip('deep', 'seal');
      assert.equal(deep.isSleepDive, false);
      assert.notEqual(deep.preyData.id, 'colossal_squid');
      assert.ok(deep.depth >= 1200 && deep.depth <= 2388, `seal deep depth: ${deep.depth}`);
    }

    const sealSleep = pickRandomTrip('sleep', 'seal', () => 0.5);
    assert.equal(sealSleep.isSleepDive, true);
    assert.ok(sealSleep.sleepDepth >= 260 && sealSleep.sleepDepth <= 375);

    const whaleSleep = pickRandomTrip('sleep', 'whale', () => 0.5);
    assert.equal(whaleSleep.isSleepDive, true);
    assert.ok(whaleSleep.sleepDepth >= 14 && whaleSleep.sleepDepth <= 20);
  });

  it('keeps vertical sleeping Sperm Whale snout cleanly beneath surface waves at all head-up angles', () => {
    const surfaceY = 250;
    const rawY = surfaceY + 15 * 4.5; // 15m shallow sleep center
    // Horizontal at surface: zero vertical shift
    assert.equal(computeSubmergedWhaleY(rawY, surfaceY, 0, 1.08), rawY);

    // Vertical head-up (~ -1.48 rad): top-most snout point (~123 px above center) stays >= 28 px below surfaceY!
    const clampedY = computeSubmergedWhaleY(rawY, surfaceY, -1.48, 1.08, 28);
    const highestSnoutY = clampedY - Math.sin(1.48) * 112 * 1.08;
    assert.ok(highestSnoutY >= surfaceY + 24, `expected snout underwater below ${surfaceY}, got ${highestSnoutY}`);

    // Pod companions at smaller scale also remain cleanly submerged
    const companionY = computeSubmergedWhaleY(rawY, surfaceY, -1.53, 0.68, 42);
    const compSnoutY = companionY - Math.sin(1.53) * 112 * 0.68;
    assert.ok(compSnoutY >= surfaceY + 38, `expected companion snout underwater, got ${compSnoutY}`);
  });

  it('couples oxygen depletion to heart rate and sleep/chase state', () => {
    const restingSealSleep = computeOxygenDrainPerSec(6, 'seal', true, false);
    const activeSealChase = computeOxygenDrainPerSec(15, 'seal', false, true);
    assert.ok(restingSealSleep < activeSealChase, 'sleep O2 drain should be lower than chasing O2 drain');
    assert.ok(restingSealSleep > 0 && activeSealChase > 0);
  });

  it('models Elephant Seal physiology: exhale lung collapse, 6-100 bpm bradycardia, vasoconstriction, and whiskers', () => {
    assert.equal(computeSealLungVolume(0, true), 0.38);
    assert.equal(computeSealLungVolume(1000, true), 0.1);

    assert.equal(computeSealTargetBpm(0), 100);
    assert.equal(computeSealTargetBpm(600), 8);
    assert.equal(computeSealTargetBpm(320, true), 6);

    assert.equal(computeSealVasoconstriction(20), 0);
    assert.equal(computeSealVasoconstriction(250), 1);

    assert.equal(computeWhiskerTracking(50, 700, null, false).label, 'Eyes & Whiskers');
    assert.equal(computeWhiskerTracking(700, 700, 40, false).label, 'Whisker Lock! 〰️');
    assert.equal(computeWhiskerTracking(700, 700, 40, true).label, 'Quiet');
  });

  it('models Weddell Seal under-ice physiology, spleen turbo, bubble-flush hunts, and breathing-hole sleep', () => {
    assert.equal(computeWeddellLungVolume(0, false), 1.0);
    assert.ok(computeWeddellLungVolume(0, true) <= 0.45);
    assert.equal(computeWeddellLungVolume(150, true), 0.12);

    assert.equal(computeWeddellTargetBpm(0, false, false), 75);
    assert.equal(computeWeddellTargetBpm(400, false, false), 14);
    assert.equal(computeWeddellTargetBpm(8, true, false), 12);
    assert.ok(computeWeddellTargetBpm(300, false, true) > computeWeddellTargetBpm(300, false, false));

    assert.equal(computeWeddellSpleenContraction(20), 0);
    assert.equal(computeWeddellSpleenContraction(260), 1);

    assert.equal(computeWeddellTrillStatus(40, false, false).label, 'Ice Vision');
    assert.equal(computeWeddellTrillStatus(160, false, false).label, 'Sci-Fi Trill');
    assert.equal(computeWeddellTrillStatus(300, true, false).label, 'Bubble Flush!');
    assert.equal(computeWeddellTrillStatus(300, true, true).label, 'Quiet');

    const weddellPrey = getPreyCatalogForDiver('weddell');
    assert.ok(weddellPrey.some((p) => p.id === 'silverfish'));
    assert.ok(weddellPrey.some((p) => p.id === 'toothfish'));
    assert.ok(!weddellPrey.some((p) => p.id === 'colossal_squid'));

    const deepTrip = pickRandomTrip('deep', 'weddell', () => 0.5);
    assert.equal(deepTrip.isSleepDive, false);
    assert.ok(deepTrip.depth >= 500 && deepTrip.depth <= 723);

    const sleepTrip = pickRandomTrip('sleep', 'weddell', () => 0.5);
    assert.equal(sleepTrip.isSleepDive, true);
    assert.ok(sleepTrip.sleepDepth >= 4 && sleepTrip.sleepDepth <= 10);
    assert.equal(sleepTrip.stops.length, 0);

    assert.ok(HERO_BIO_CARDS.weddell.name.includes('Weddell Seal'));
    assert.equal(WEDDELL_DESCENT_MILESTONES.length, 4);
  });

  it('models Arctic Narwhal physiology, 5° laser sonar, tusk sensors, Arctic prey, and polar region isolation', () => {
    assert.equal(computeNarwhalTargetBpm(0, false, false), 60);
    assert.equal(computeNarwhalTargetBpm(1400, false, false), 6);
    assert.equal(computeNarwhalTargetBpm(10, true, false), 14);
    assert.ok(computeNarwhalTargetBpm(1000, false, true) > computeNarwhalTargetBpm(1000, false, false));

    assert.equal(computeNarwhalLaserSonar(50, 1400, null, false).active, false);
    assert.equal(computeNarwhalLaserSonar(400, 1400, null, false).label, '5° Laser Sonar');
    assert.equal(computeNarwhalLaserSonar(1200, 1200, 40, false).label, '5° Laser Buzz!');
    assert.equal(computeNarwhalLaserSonar(1200, 1200, 40, true).label, 'Quiet');

    assert.equal(computeNarwhalTuskSensitivity(0), 0.25);
    assert.equal(computeNarwhalTuskSensitivity(1200), 1);

    const narwhalPrey = getPreyCatalogForDiver('narwhal');
    assert.ok(narwhalPrey.some((p) => p.id === 'halibut'));
    assert.ok(narwhalPrey.some((p) => p.id === 'arctic_cod'));
    assert.ok(!narwhalPrey.some((p) => p.id === 'colossal_squid'));

    const deepTrip = pickRandomTrip('deep', 'narwhal', () => 0.5);
    assert.equal(deepTrip.isSleepDive, false);
    assert.ok(deepTrip.depth >= 1100 && deepTrip.depth <= 1800);

    const sleepTrip = pickRandomTrip('sleep', 'narwhal', () => 0.5);
    assert.equal(sleepTrip.isSleepDive, true);
    assert.ok(sleepTrip.sleepDepth >= 6 && sleepTrip.sleepDepth <= 14);

    // Polar region isolation: no penguins in the Arctic, no belugas in Antarctica!
    const penguin = WILDLIFE_CATALOG.find((w) => w.kind === 'penguin');
    const beluga = WILDLIFE_CATALOG.find((w) => w.kind === 'beluga');
    assert.ok(penguin && beluga);
    assert.equal(isWildlifeInDiverRegion(penguin, 'narwhal'), false);
    assert.equal(isWildlifeInDiverRegion(penguin, 'whale'), true);
    assert.equal(isWildlifeInDiverRegion(beluga, 'narwhal'), true);
    assert.equal(isWildlifeInDiverRegion(beluga, 'whale'), false);

    assert.ok(HERO_BIO_CARDS.narwhal.name.includes('Narwhal'));
    assert.equal(NARWHAL_DESCENT_MILESTONES.length, 4);
  });

  it('has 100% authentic Antarctic & Arctic prey, benthic habitats, struggle tiers, and wildlife catalogs', () => {
    assert.equal(PREY_CATALOG.length, 22);
    // Narwhals eat armhook squid, not Antarctic octopus (plans/fixed/known-text-leaks Group 6).
    const narwhalPrey = getPreyCatalogForDiver('narwhal').map((p) => p.id);
    assert.ok(narwhalPrey.includes('armhook_squid'));
    assert.ok(!narwhalPrey.includes('deep_octopus'));
    assert.ok(getPreyCatalogForDiver('narwhal').every((p) => p.region === undefined || p.region === 'arctic'));
    assert.equal(WILDLIFE_CATALOG.length, 29);
    assert.equal(WHALE_ADAPTATIONS.length, 43);
    assert.equal(DESCENT_MILESTONES.length, 7);
    assert.equal(SEAL_DESCENT_MILESTONES.length, 6);
    assert.equal(WEDDELL_DESCENT_MILESTONES.length, 4);
    assert.equal(NARWHAL_DESCENT_MILESTONES.length, 4);

    assert.ok(PREY_CATALOG.some((p) => p.habitat === 'benthic'));
    assert.ok(PREY_CATALOG.some((p) => p.habitat === 'pelagic'));
    assert.ok(PREY_CATALOG.some((p) => p.struggleLevel === 'none'));
    assert.ok(PREY_CATALOG.some((p) => p.struggleLevel === 'medium'));
    assert.ok(PREY_CATALOG.some((p) => p.struggleLevel === 'epic'));

    // Non-polar species replaced with authentic Southern Ocean & Episode Vent/Shelf animals
    assert.ok(!WILDLIFE_CATALOG.some((w) => w.id === 'vampire_squid' || w.id === 'anglerfish'));
    for (const id of [
      'crabeater_seal',
      'leopard_seal',
      'bottlenose_whale',
      'dragonfish',
      'sea_spider',
      'antarctic_sea_star',
      'antarctic_sea_urchin',
      'yeti_crab',
      'vent_octopus',
      'vent_shrimp',
    ]) {
      assert.ok(WILDLIFE_CATALOG.some((w) => w.id === id), `expected ${id} in WILDLIFE_CATALOG`);
    }
    assert.equal(WILDLIFE_CATALOG.find((w) => w.id === 'antarctic_sea_star')?.episodeOnly, 'brinicle');
    assert.equal(WILDLIFE_CATALOG.find((w) => w.id === 'yeti_crab')?.episodeOnly, 'hydrothermal');

    const orca = WILDLIFE_CATALOG.find((w) => w.id === 'orca');
    assert.ok(orca);
    assert.notEqual(getDiverInteraction(orca, 'whale'), getDiverInteraction(orca, 'seal'));

    assert.ok(WHALE_ADAPTATIONS.some((a) => a.diver === 'whale'));
    assert.ok(WHALE_ADAPTATIONS.some((a) => a.diver === 'seal'));
    assert.ok(WHALE_ADAPTATIONS.some((a) => a.diver === 'weddell'));
    assert.ok(WHALE_ADAPTATIONS.some((a) => a.diver === 'narwhal'));
    assert.ok(WHALE_ADAPTATIONS.some((a) => a.diver === 'penguin'));

    // Ensure wildlife spans Sunlight, Twilight, and Midnight zones
    assert.ok(WILDLIFE_CATALOG.some((w) => w.maxDepth <= 200));
    assert.ok(WILDLIFE_CATALOG.some((w) => w.minDepth >= 200 && w.maxDepth <= 1000));
    assert.ok(WILDLIFE_CATALOG.some((w) => w.minDepth >= 1000));
  });
});

describe('DiverSpec Registry (ts/divers.ts)', () => {
  it('defines exhaustive specs for every diver in DIVER_ORDER with valid envelopes and narration cues', () => {
    assert.deepEqual(DIVER_ORDER, ['whale', 'seal', 'weddell', 'narwhal', 'penguin', 'leatherback', 'beaked_whale', 'bluefin_tuna']);
    assert.equal(VALID_DIVER_SPECIES.size, DIVER_ORDER.length);

    for (const id of DIVER_ORDER) {
      const spec = getDiverSpec(id);
      assert.equal(spec.id, id);
      assert.ok(VALID_DIVER_SPECIES.has(id));
      assert.ok(spec.baseScale > 0);
      assert.ok(spec.steeringEnvelope.baseRx > 0 && spec.steeringEnvelope.baseRy > 0);
      assert.ok(spec.hitTestEnvelope.rx > 0 && spec.hitTestEnvelope.ry > 0);
      assert.ok(spec.hoverHalo.rx > 0 && spec.hoverHalo.ry > 0);
      assert.equal(spec.starterChips.length, 3);
      assert.ok(spec.descentMilestones.length >= 4);

      assert.ok(NARRATION_CUES[spec.narration.launchCue], `Missing launch cue for ${id}`);
      assert.ok(NARRATION_CUES[spec.narration.sleepCue], `Missing sleep cue for ${id}`);
      assert.ok(NARRATION_CUES[spec.narration.returnCue], `Missing return cue for ${id}`);
      assert.ok(NARRATION_CUES[spec.narration.huntCue.pelagic], `Missing pelagic cue for ${id}`);
      assert.ok(NARRATION_CUES[spec.narration.huntCue.benthic], `Missing benthic cue for ${id}`);
      for (const cueId of Object.values(spec.narration.milestoneCues)) {
        assert.ok(NARRATION_CUES[cueId], `Missing milestone cue ${cueId} for ${id}`);
      }
    }
  });

  it('keeps DIVER_SPECS in parity with physiology helpers, offsets, bio cards, and narration cue selectors', () => {
    assert.equal(DIVER_SPECS.whale.computeTargetBpm(1000), computeWhaleTargetBpm(1000));
    assert.equal(DIVER_SPECS.seal.computeTargetBpm(600), computeSealTargetBpm(600));
    assert.equal(DIVER_SPECS.weddell.computeTargetBpm(400), computeWeddellTargetBpm(400));
    assert.equal(DIVER_SPECS.narwhal.computeTargetBpm(1400), computeNarwhalTargetBpm(1400));

    for (const id of DIVER_ORDER) {
      const spec = DIVER_SPECS[id];
      assert.equal(getNegativeBuoyancyThreshold(id), spec.negativeBuoyancyThresholdM);
      assert.equal(getDiverMouthOffset(id), spec.mouthOffsetPx);
      assert.equal(
        getDiverBellyClearanceMeters(id, 1, 4.5),
        spec.bellyClearancePx / 4.5
      );
      assert.deepEqual(HERO_BIO_CARDS[id], spec.bioCard);
      for (const m of spec.descentMilestones) {
        assert.equal(
          getDescentMilestoneCueId(id, m.depth),
          spec.narration.milestoneCues[m.depth] ?? null
        );
      }
    }
  });
});

describe('Module Split & Table-Driven Render Registry (ts/content.ts, ts/render/creatures.ts)', () => {
  it('provides a CREATURE_RENDERERS handler for every kind in WILDLIFE_CATALOG and re-exports content identically', () => {
    const missingKinds = WILDLIFE_CATALOG
      .map((w) => w.kind)
      .filter((kind) => typeof CREATURE_RENDERERS[kind] !== 'function');
    assert.deepEqual(missingKinds, []);

    assert.equal(OCEAN_ZONES, CONTENT_ZONES);
    assert.equal(PREY_CATALOG, CONTENT_PREY);
    assert.equal(WILDLIFE_CATALOG, CONTENT_WILDLIFE);
    assert.equal(NARRATION_CUES, CONTENT_CUES);
  });
});
