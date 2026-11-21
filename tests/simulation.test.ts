import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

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
  buildDiveProfilePoints,
  computeDescentEcholocation,
  computeHuntDuration,
  computeHuntingBuzz,
  computeHydrostaticPressure,
  computeNarwhalLaserSonar,
  computeNarwhalTargetBpm,
  computeNarwhalTuskSensitivity,
  computeOceanTemperature,
  computeOxygenDrainPerSec,
  computeSealLungVolume,
  computeSealTargetBpm,
  computeSealVasoconstriction,
  computeSquidJetCycle,
  computeTargetBpm,
  computeTargetLungVolume,
  computeWeddellLungVolume,
  computeWeddellSpleenContraction,
  computeWeddellTargetBpm,
  computeWeddellTrillStatus,
  computeWhiskerTracking,
  getDiverInteraction,
  getPreyCatalogForDiver,
  getZoneForDepth,
  isWildlifeInDiverRegion,
  pickRandomTrip,
} from '../ts/data.js';
import { OceanAudio } from '../ts/audio.js';
import {
  computeOceanColors,
  computeSubmergedWhaleY,
  computeVignetteAlpha,
  lerp,
  lerpColor,
} from '../ts/renderer.js';

describe('Ocean Zones & Depth Physics', () => {
  it('classifies depths into Surface, Sunlight, Twilight, and Midnight zones', () => {
    assert.equal(getZoneForDepth(0).id, 'surface');
    assert.equal(getZoneForDepth(5).id, 'surface');
    assert.equal(getZoneForDepth(6).id, 'sunlight');
    assert.equal(getZoneForDepth(200).id, 'sunlight');
    assert.equal(getZoneForDepth(201).id, 'twilight');
    assert.equal(getZoneForDepth(1000).id, 'twilight');
    assert.equal(getZoneForDepth(1001).id, 'midnight');
    assert.equal(getZoneForDepth(2000).id, 'midnight');
    assert.equal(OCEAN_ZONES.length, 4);
  });

  it('computes hydrostatic pressure accurately from 0 m to 2,000 m', () => {
    assert.equal(computeHydrostaticPressure(0), 1);
    assert.equal(computeHydrostaticPressure(200), 21);
    assert.equal(computeHydrostaticPressure(1000), 101);
    assert.equal(computeHydrostaticPressure(2000), 201);
  });

  it('computes Southern Ocean temperature profile (-1.3°C surface -> +1.1°C deep)', () => {
    assert.equal(computeOceanTemperature(0), -1.3);
    assert.equal(computeOceanTemperature(1200), 1.1);
    assert.equal(computeOceanTemperature(2000), 1.1);
  });

  it('models lung collapse under pressure from 100% full at 0m to ~15% flat at depth', () => {
    assert.equal(computeTargetLungVolume(0), 1);
    const at200m = computeTargetLungVolume(200);
    assert.ok(at200m < 0.25 && at200m >= 0.15, `expected compressed lung at 200m, got ${at200m}`);
    assert.equal(computeTargetLungVolume(1000), 0.15);
    assert.equal(computeTargetLungVolume(2000), 0.15);
  });

  it('models diving bradycardia (60 bpm at surface -> 13 bpm at 1,000m+)', () => {
    assert.equal(computeTargetBpm(0), 60);
    assert.equal(computeTargetBpm(1000), 13);
    assert.equal(computeTargetBpm(2000), 13);
  });

  it('builds valid SVG polyline dive-profile coordinates and provides Hero bio cards for both divers', () => {
    assert.equal(buildDiveProfilePoints([]), '');
    assert.equal(buildDiveProfilePoints([0]), '4,2 12,2');
    assert.equal(buildDiveProfilePoints([0, 1200, 2400]), '4,2 50,50 96,98');

    assert.equal(HERO_BIO_CARDS.whale.emoji, '🐋');
    assert.equal(HERO_BIO_CARDS.seal.emoji, '🦭');
    assert.ok(HERO_BIO_CARDS.whale.description.length > 20);
    assert.ok(HERO_BIO_CARDS.seal.interaction.length > 20);
  });
});

describe('Ocean Color Progression (Blue -> Twilight Dark -> Pitch Black)', () => {
  it('transitions from bright Antarctic blue at 0m to twilight dark past 200m to rgb(0,0,0) at 1000m+', () => {
    const surface = computeOceanColors(0);
    assert.equal(surface.topColor, 'rgb(26,182,228)');
    assert.equal(surface.botColor, 'rgb(10,104,178)');

    const twilight = computeOceanColors(450);
    assert.notEqual(twilight.topColor, 'rgb(0,0,0)');
    assert.notEqual(twilight.topColor, surface.topColor);

    const midnight1000 = computeOceanColors(1000);
    assert.equal(midnight1000.topColor, 'rgb(0,0,0)');
    assert.equal(midnight1000.botColor, 'rgb(0,0,0)');

    const midnight2000 = computeOceanColors(2000);
    assert.equal(midnight2000.topColor, 'rgb(0,0,0)');
    assert.equal(midnight2000.botColor, 'rgb(0,0,0)');

    assert.equal(lerp(0, 10, 0.5), 5);
    assert.equal(lerpColor([0, 0, 0], [100, 200, 50], 0.5), 'rgb(50,100,25)');
  });
  it('scales atmospheric documentary lens vignette from 0.14 at surface to 0.52 in Midnight Zone', () => {
    assert.equal(computeVignetteAlpha(0), 0.14);
    assert.equal(computeVignetteAlpha(-20), 0.14);
    const mid = computeVignetteAlpha(500);
    assert.ok(mid > 0.3 && mid < 0.36);
    assert.equal(computeVignetteAlpha(1000), 0.52);
    assert.equal(computeVignetteAlpha(2400), 0.52);
  });
});

describe('Progressive Echolocation & Hunting Buzz', () => {
  it('stays quiet above 220m, starts slow clicks below 220m, and ramps up near prey', () => {
    const shallow = computeDescentEcholocation(150, 800);
    assert.equal(shallow.active, false);
    assert.equal(shallow.label, 'Quiet');

    const farSearch = computeDescentEcholocation(300, 900);
    assert.equal(farSearch.active, true);
    assert.equal(farSearch.proximity, 0);
    assert.ok(farSearch.clickInterval >= 1.5, 'far search click interval should be 1–2 seconds');
    assert.equal(farSearch.isBuzz, false);

    const approaching = computeDescentEcholocation(850, 900);
    assert.equal(approaching.active, true);
    assert.ok(approaching.proximity > 0.8);
    assert.ok(approaching.clickInterval < 0.55);
    assert.equal(approaching.isBuzz, true);
    assert.ok(approaching.label.includes('kHz'));
  });

  it('ramps close-range hunting buzz from 10 kHz up to 30 kHz as distance closes', () => {
    const farHunt = computeHuntingBuzz(500, 900, 280, 900, 4.5, false);
    assert.equal(farHunt.buzzKhz, 10);
    assert.equal(farHunt.label, '10 kHz Buzz!');

    const pointBlank = computeHuntingBuzz(300, 900, 300, 900, 4.5, false);
    assert.equal(pointBlank.buzzKhz, 30);
    assert.equal(pointBlank.label, '30 kHz Buzz!');
    assert.ok(pointBlank.buzzInterval < farHunt.buzzInterval);

    const afterCatch = computeHuntingBuzz(300, 900, 300, 900, 4.5, true);
    assert.equal(afterCatch.label, 'Quiet');
  });
});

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
      assert.ok(trip.stops.length >= 2 && trip.stops.length <= 4);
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
    assert.ok(typicalTrip.stops.length >= 2 && typicalTrip.stops.length <= 4);

    // Inject < 0.35 when choosing deep branch (after passing >= 0.18 sleep check)
    let call = 0;
    const colossalTrip = pickRandomTrip('random', 'whale', () => (call++ === 0 ? 0.5 : 0.1));
    assert.equal(colossalTrip.preyData.id, 'colossal_squid');
    assert.equal(colossalTrip.isSleepDive, false);
    assert.ok(colossalTrip.stops.length >= 2 && colossalTrip.stops.length <= 4);
  });

  it('plans 2–4 distinct prey catches at varied depths with upward surface-approach legs between hunts', () => {
    for (const diver of ['whale', 'seal'] as const) {
      for (const mode of ['typical', 'deep'] as const) {
        for (let i = 0; i < 20; i++) {
          const trip = pickRandomTrip(mode, diver);
          assert.equal(trip.isSleepDive, false);
          assert.ok(
            trip.stops.length >= 2 && trip.stops.length <= 4,
            `expected 2-4 hunts for ${diver}/${mode}, got ${trip.stops.length}`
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
    assert.equal(PREY_CATALOG.length, 10);
    assert.equal(WILDLIFE_CATALOG.length, 20);
    assert.equal(WHALE_ADAPTATIONS.length, 26);
    assert.equal(DESCENT_MILESTONES.length, 7);
    assert.equal(SEAL_DESCENT_MILESTONES.length, 6);
    assert.equal(WEDDELL_DESCENT_MILESTONES.length, 4);
    assert.equal(NARWHAL_DESCENT_MILESTONES.length, 4);

    assert.ok(PREY_CATALOG.some((p) => p.habitat === 'benthic'));
    assert.ok(PREY_CATALOG.some((p) => p.habitat === 'pelagic'));
    assert.ok(PREY_CATALOG.some((p) => p.struggleLevel === 'none'));
    assert.ok(PREY_CATALOG.some((p) => p.struggleLevel === 'medium'));
    assert.ok(PREY_CATALOG.some((p) => p.struggleLevel === 'epic'));

    // Non-polar species replaced with authentic Southern Ocean animals
    assert.ok(!WILDLIFE_CATALOG.some((w) => w.id === 'vampire_squid' || w.id === 'anglerfish'));
    for (const id of ['crabeater_seal', 'leopard_seal', 'bottlenose_whale', 'dragonfish', 'sea_spider']) {
      assert.ok(WILDLIFE_CATALOG.some((w) => w.id === id), `expected ${id} in WILDLIFE_CATALOG`);
    }

    const orca = WILDLIFE_CATALOG.find((w) => w.id === 'orca');
    assert.ok(orca);
    assert.notEqual(getDiverInteraction(orca, 'whale'), getDiverInteraction(orca, 'seal'));

    assert.ok(WHALE_ADAPTATIONS.some((a) => a.diver === 'whale'));
    assert.ok(WHALE_ADAPTATIONS.some((a) => a.diver === 'seal'));
    assert.ok(WHALE_ADAPTATIONS.some((a) => a.diver === 'weddell'));
    assert.ok(WHALE_ADAPTATIONS.some((a) => a.diver === 'narwhal'));

    // Ensure wildlife spans Sunlight, Twilight, and Midnight zones
    assert.ok(WILDLIFE_CATALOG.some((w) => w.maxDepth <= 200));
    assert.ok(WILDLIFE_CATALOG.some((w) => w.minDepth >= 200 && w.maxDepth <= 1000));
    assert.ok(WILDLIFE_CATALOG.some((w) => w.minDepth >= 1000));
  });
});

describe('Audio Resilience Outside Browser DOM', () => {
  it('safely handles init and playback calls when window/AudioContext is unavailable', () => {
    const audio = new OceanAudio();
    assert.doesNotThrow(() => {
      audio.init();
      audio.setEnabled(false);
      audio.setEnabled(true);
      audio.playSpout();
      audio.playSplash();
      audio.playWeddellTrill();
      audio.playBubbleFlush();
      audio.playNarwhalClick(false);
      audio.playNarwhalClick(true);
      audio.playTuskTap();
      audio.playSonarClick(true, 0.9);
      audio.playChime();
      audio.playVictory();
    });
  });
});
