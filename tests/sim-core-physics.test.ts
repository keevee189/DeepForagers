import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ClickTrailBuffer, pointToSegmentDistance } from '../ts/hitHistory.js';
import {
  computeHeroScreenPosition,
  computeInspectBadgeY,
  computeInspectStrokeWidth,
  computeOceanColors,
  computeSubmergedWhaleY,
  computeVignetteAlpha,
  depthToScreenY,
  hitTestScene,
  lerp,
  lerpColor,
} from '../ts/renderer.js';
import {
  HERO_BIO_CARDS,
  OCEAN_ZONES,
  PREY_CATALOG,
  WILDLIFE_CATALOG,
  OPEN_OCEAN_TRENCH_DEPTH,
  SHELF_APPROACH_SPEED_PX,
  appendBathymetryTransition,
  applySafeFloorClearance,
  buildDiveProfilePoints,
  computeAlveolarCollapseState,
  computeBathymetryBaseDepthAtX,
  computeBathymetryDepthAtX,
  computeBenthicDiverTarget,
  computeBathymetryMaxSlopesPx,
  computeBenthicPreyMotion,
  computeBiolumWakeIntensity,
  MAX_DROPOFF_SLOPE_PX,
  MAX_RISING_HEIGHT_M,
  MAX_RISING_SLOPE_PX,
  computeBoyleBubbleRadius,
  computeBurglarAlarmPhase,
  computeCounterIlluminationIntensity,
  computeDescentEcholocation,
  computeHeroInspectTargetZoom,
  computeHuntingBuzz,
  computeHydrostaticPressure,
  computeIcefishXrayAlpha,
  computeMyoglobinState,
  computeOceanTemperature,
  computeOxygenDrainPerSec,
  computeSeafloorDepthAtX,
  computeSeafloorRidgeOffsetPx,
  computeSeafloorSlopeAtX,
  stepHeroInspectZoom,
  computeStrokeAndGlideState,
  computeWhaleTargetBpm,
  computeTargetLungVolume,
  getCatchCompleteStoryText,
  getDiverBellyClearanceMeters,
  getDiverMouthOffset,
  getNegativeBuoyancyThreshold,
  getSpermWhaleCodaPattern,
  SPERM_WHALE_CODA_PATTERNS,
  getZoneForDepth,
} from '../ts/data.js';
import {
  createBarreleyeState,
  createBrinePoolState,
  createBrinicleEpisodeState,
  createBubbleNetEpisodeState,
  createHydrothermalEpisodeState,
  createOrcaWaveWashEpisodeState,
  createWhaleFallEpisodeState,
  stepBarreleyeEpisode,
  projectAerialToScreen,
  stepOrcaWaveWashEpisode,
} from '../ts/episodes.js';
import type { CreatureInstance, PreyInstance, HeroState, WildlifeItem } from '../ts/types.js';
import { OceanAudio } from '../ts/audio.js';
import {
  applyMarineCollisionAvoidance,
  applyOrthogonalStartleImpulse,
  computeEllipticalSeparation,
  findClearSpawnPosition,
  getCreatureEnvelope,
  getHeroEnvelope,
  getPreyEnvelope,
  getSpeciesTemperament,
} from '../ts/steering.js';
import { makeTestWhale, makeTestCreature, makeHitTestState } from './helpers/simFixtures.js';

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
    assert.ok(computeOceanTemperature(200) < computeOceanTemperature(260), 'thermocline should warm across 200-260 m');
    assert.ok(computeOceanTemperature(260) >= 0.3, 'Circumpolar Deep Water should emerge below 260 m');
    assert.equal(computeOceanTemperature(1200), 1.1);
    assert.equal(computeOceanTemperature(2000), 1.1);
  });

  it('models Boyle Law bubble radius scaling inversely with hydrostatic pressure', () => {
    assert.equal(computeBoyleBubbleRadius(6, 0), 6);
    assert.ok(Math.abs(computeBoyleBubbleRadius(6, 10) - 6 * Math.cbrt(0.5)) < 1e-6);
    assert.ok(Math.abs(computeBoyleBubbleRadius(6, 70) - 3) < 1e-6);
    assert.ok(computeBoyleBubbleRadius(6, 300) < computeBoyleBubbleRadius(6, 30));
  });

  it('models bioluminescent plankton wake intensity below 180m and suppresses it in Glide Mode', () => {
    assert.equal(computeBiolumWakeIntensity(120, 4.5, 0, false), 0);
    assert.equal(computeBiolumWakeIntensity(400, 4.5, 0.8, false), 0);
    assert.equal(computeBiolumWakeIntensity(400, 4.5, 0, true), 0);
    const active = computeBiolumWakeIntensity(350, 5.2, 0, false);
    assert.ok(active > 0.5 && active <= 1, `expected strong wake below 180m, got ${active}`);
  });

  it('models species-specific myoglobin O2 store splits and oxymyoglobin color shift', () => {
    const whaleFull = computeMyoglobinState(100, 'whale');
    const whaleLow = computeMyoglobinState(20, 'whale');
    const sealState = computeMyoglobinState(80, 'seal');
    const weddellState = computeMyoglobinState(80, 'weddell');

    assert.equal(whaleFull.musclePct, 50);
    assert.equal(sealState.bloodPct, 65);
    assert.equal(weddellState.bloodPct, 60);
    assert.ok(whaleFull.fillRatio > whaleLow.fillRatio);
    assert.notEqual(whaleFull.fillColor, whaleLow.fillColor);
  });

  it('models alveolar collapse air shunt into rigid trachea past species thresholds', () => {
    const shallowWhale = computeAlveolarCollapseState(15, 0.85, 'whale');
    const deepWhale = computeAlveolarCollapseState(120, 0.15, 'whale');
    const deepSeal = computeAlveolarCollapseState(80, 0.15, 'seal');

    assert.equal(shallowWhale.sealed, false);
    assert.equal(deepWhale.sealed, true);
    assert.equal(deepWhale.shuntIntensity, 1);
    assert.equal(deepSeal.sealed, true);
    assert.equal(deepSeal.collapseDepthM, 75);
  });

  it('models lung collapse under pressure from 100% full at 0m to ~15% flat at depth', () => {
    assert.equal(computeTargetLungVolume(0), 1);
    const at200m = computeTargetLungVolume(200);
    assert.ok(at200m < 0.25 && at200m >= 0.15, `expected compressed lung at 200m, got ${at200m}`);
    assert.equal(computeTargetLungVolume(1000), 0.15);
    assert.equal(computeTargetLungVolume(2000), 0.15);
  });

  it('models diving bradycardia (60 bpm at surface -> 13 bpm at 1,000m+)', () => {
    assert.equal(computeWhaleTargetBpm(0), 60);
    assert.equal(computeWhaleTargetBpm(1000), 13);
    assert.equal(computeWhaleTargetBpm(2000), 13);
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

describe('Marine Collision Avoidance & Proximity Yielding', () => {
  it('slows down head-on creatures, glides them vertically clear without colliding, and preserves facing', () => {
    const fishData = WILDLIFE_CATALOG.find((w) => w.kind === 'lanternfish') ?? WILDLIFE_CATALOG[0];
    const a = makeTestCreature(fishData, 280, 320, 85);
    const b = makeTestCreature(fishData, 520, 320, -85);
    const whale = makeTestWhale({ x: 100, depth: 50 });

    let minYieldSeen = 1;
    let minCoreDistSeen = Infinity;

    for (let step = 0; step < 220; step++) {
      applyMarineCollisionAvoidance([a, b], {
        dt: 1 / 60,
        pxPerMeter: 4.5,
        diver: 'whale',
        whale,
        prey: null,
        seafloorDepth: null,
        cameraX: 0,
        viewportWidth: 1200,
      });

      minYieldSeen = Math.min(minYieldSeen, a.yieldFactor ?? 1, b.yieldFactor ?? 1);
      const sep = computeEllipticalSeparation(
        getCreatureEnvelope(a, 4.5),
        getCreatureEnvelope(b, 4.5),
        0,
        0
      );
      minCoreDistSeen = Math.min(minCoreDistSeen, sep.normDist);

      assert.ok(a.vx > 0, 'creature A must never flip its horizontal facing');
      assert.ok(b.vx < 0, 'creature B must never flip its horizontal facing');
    }

    assert.ok(minYieldSeen < 0.9, `expected close-approach slowdown (< 0.9), got ${minYieldSeen}`);
    assert.ok(minCoreDistSeen >= 0.92, `expected no core body overlap (>= 0.92), got ${minCoreDistSeen}`);
    assert.ok(a.x > b.x, 'creatures should pass cleanly beyond each other');
  });

  it('steers ambient wildlife clear around diving Bull Sperm Whale and tusked Arctic Narwhal', () => {
    const fishData = WILDLIFE_CATALOG.find((w) => w.kind === 'lanternfish') ?? WILDLIFE_CATALOG[0];
    const scenarios = [
      { diver: 'whale' as const, angle: 0.78, scale: 1.08 },
      { diver: 'narwhal' as const, angle: 0.0, scale: 1.0 },
    ];

    for (const sc of scenarios) {
      const whale = makeTestWhale({ x: 560, depth: 360, angle: sc.angle, scale: sc.scale });
      const initX = whale.x;
      const initDepth = whale.depth;
      const swimmer = makeTestCreature(fishData, 370, 360, 95);

      let minHeroDist = Infinity;
      for (let step = 0; step < 300; step++) {
        applyMarineCollisionAvoidance([swimmer], {
          dt: 1 / 60,
          pxPerMeter: 4.5,
          diver: sc.diver,
          whale,
          prey: null,
          seafloorDepth: null,
          cameraX: 0,
          viewportWidth: 1200,
        });

        const sep = computeEllipticalSeparation(
          getCreatureEnvelope(swimmer, 4.5),
          getHeroEnvelope(sc.diver, whale, 4.5),
          0,
          0
        );
        minHeroDist = Math.min(minHeroDist, sep.normDist);
      }

      assert.equal(whale.x, initX);
      assert.equal(whale.depth, initDepth);
      assert.ok(
        minHeroDist >= 0.92,
        `expected clearance around ${sc.diver} (>= 0.92), got ${minHeroDist}`
      );
      assert.ok(swimmer.x > whale.x, `swimmer should pass cleanly past ${sc.diver}`);
    }
  });

  it('steers ambient wildlife around active Target Prey without moving the prey', () => {
    const fishData = WILDLIFE_CATALOG.find((w) => w.kind === 'lanternfish') ?? WILDLIFE_CATALOG[0];
    const preyData = PREY_CATALOG[0];
    const prey: PreyInstance = {
      data: preyData,
      x: 560,
      depth: 500,
      facing: 1,
      visible: true,
      caught: false,
      tugTimer: 0,
      inked: false,
      mantleExpand: 0.5,
      lastJetBurst: false,
    };
    const whale = makeTestWhale({ x: 180, depth: 500 });
    const bystander = makeTestCreature(fishData, 410, 500, 90);

    let minPreyDist = Infinity;
    for (let step = 0; step < 160; step++) {
      applyMarineCollisionAvoidance([bystander], {
        dt: 1 / 60,
        pxPerMeter: 4.5,
        diver: 'whale',
        whale,
        prey,
        seafloorDepth: null,
        cameraX: 0,
        viewportWidth: 1200,
      });
      const sep = computeEllipticalSeparation(
        getCreatureEnvelope(bystander, 4.5),
        getPreyEnvelope(prey, 4.5),
        0,
        0
      );
      minPreyDist = Math.min(minPreyDist, sep.normDist);
    }

    assert.equal(prey.x, 560);
    assert.equal(prey.depth, 500);
    assert.ok(minPreyDist >= 0.92, `expected prey clearance (>= 0.92), got ${minPreyDist}`);
  });

  it('produces separated initial spawns and clamps surface / benthic sea-spider boundaries', () => {
    const fishData = WILDLIFE_CATALOG.find((w) => w.kind === 'lanternfish') ?? WILDLIFE_CATALOG[0];
    const spiderData = WILDLIFE_CATALOG.find((w) => w.kind === 'sea_spider') ?? WILDLIFE_CATALOG[0];

    let seed = 13;
    const pseudoRng = (): number => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const spawned: CreatureInstance[] = [];
    for (let i = 0; i < 6; i++) {
      const pos = findClearSpawnPosition(
        fishData,
        spawned,
        {
          minX: 120,
          maxX: 1080,
          minDepth: 250,
          maxDepth: 280,
          seafloorDepth: null,
          pxPerMeter: 4.5,
        },
        undefined,
        pseudoRng
      );
      spawned.push(makeTestCreature(fishData, pos.x, pos.depth, 60));
    }

    for (let i = 0; i < spawned.length; i++) {
      for (let j = i + 1; j < spawned.length; j++) {
        const sep = computeEllipticalSeparation(
          getCreatureEnvelope(spawned[i], 4.5),
          getCreatureEnvelope(spawned[j], 4.5),
          0,
          0
        );
        assert.ok(sep.normDist >= 1.0, `spawned pair ${i},${j} overlapped (${sep.normDist})`);
      }
    }

    const shallowFish = makeTestCreature(
      { ...fishData, minDepth: 5, maxDepth: 40 },
      500,
      5,
      60
    );
    shallowFish.vy = -18;
    const spider = makeTestCreature(spiderData, 500, 697, 25);
    const whale = makeTestWhale({ x: 500, depth: 8 });

    applyMarineCollisionAvoidance([shallowFish, spider], {
      dt: 1 / 60,
      pxPerMeter: 4.5,
      diver: 'whale',
      whale,
      prey: null,
      seafloorDepth: 700,
      cameraX: 0,
      viewportWidth: 1200,
    });

    assert.ok(shallowFish.depth >= 4.5, `shallow fish pushed above surface (${shallowFish.depth})`);
    assert.equal(spider.depth, 697);
    assert.equal(spider.vy, 0);
  });

  it('peels non-targeted wildlife orthogonally out of a horizontal hunting lane without racing ahead', () => {
    const fishData = WILDLIFE_CATALOG.find((w) => w.kind === 'lanternfish') ?? WILDLIFE_CATALOG[0];
    const whale = makeTestWhale({ x: 340, depth: 300, angle: 0, scale: 1.0 });
    const fish = makeTestCreature(fishData, 560, 304, 65);
    const heroVx = 110;
    const dt = 1 / 60;

    let minHeroDist = Infinity;
    let maxAbsPitch = 0;

    for (let step = 0; step < 180; step++) {
      whale.x += heroVx * dt;
      applyMarineCollisionAvoidance([fish], {
        dt,
        pxPerMeter: 4.5,
        diver: 'whale',
        whale,
        prey: null,
        seafloorDepth: null,
        cameraX: 0,
        viewportWidth: 1200,
        heroVx,
        heroVDepth: 0,
      });

      const sep = computeEllipticalSeparation(
        getCreatureEnvelope(fish, 4.5),
        getHeroEnvelope('whale', whale, 4.5),
        0,
        0
      );
      minHeroDist = Math.min(minHeroDist, sep.normDist);
      maxAbsPitch = Math.max(maxAbsPitch, Math.abs(fish.visualPitch ?? 0));
      assert.ok(fish.vx > 0, `fish must never flip horizontal facing during vertical peel (vx=${fish.vx})`);
      assert.ok(maxAbsPitch <= 0.56, `visual pitch must remain clamped (<= 0.56 rad), got ${maxAbsPitch}`);
    }

    const deltaYPx = Math.abs((fish.depth - 304) * 4.5);
    assert.ok(minHeroDist >= 0.92, `expected clearance (>= 0.92), got ${minHeroDist}`);
    assert.ok(deltaYPx > 75, `expected strong orthogonal vertical lane exit (> 75 px), got ${deltaYPx}`);
    assert.ok(whale.x > fish.x, `whale should overtake rather than chasing fish forward (${whale.x} vs ${fish.x})`);
    assert.ok(maxAbsPitch > 0.12, `expected noticeable swim pitch tilt during orthogonal escape, got ${maxAbsPitch}`);
  });

  it('clears wildlife horizontally out of a vertical dive column without sign-flip jitter', () => {
    const fishData = WILDLIFE_CATALOG.find((w) => w.kind === 'lanternfish') ?? WILDLIFE_CATALOG[0];
    const whale = makeTestWhale({ x: 600, depth: 200, angle: 1.16, scale: 1.0 });
    const fish = makeTestCreature(fishData, 612, 250, -45);
    const heroVDepth = 48;
    const dt = 1 / 60;

    let minHeroDist = Infinity;
    let prevSign = fish.vx >= 0 ? 1 : -1;
    let signFlips = 0;

    for (let step = 0; step < 160; step++) {
      whale.depth += heroVDepth * dt;
      applyMarineCollisionAvoidance([fish], {
        dt,
        pxPerMeter: 4.5,
        diver: 'whale',
        whale,
        prey: null,
        seafloorDepth: null,
        cameraX: 0,
        viewportWidth: 1200,
        heroVx: 0,
        heroVDepth,
      });

      const sep = computeEllipticalSeparation(
        getCreatureEnvelope(fish, 4.5),
        getHeroEnvelope('whale', whale, 4.5),
        0,
        0
      );
      minHeroDist = Math.min(minHeroDist, sep.normDist);
      const curSign = fish.vx >= 0 ? 1 : -1;
      if (curSign !== prevSign) {
        signFlips += 1;
        prevSign = curSign;
      }
    }

    const deltaX = Math.abs(fish.x - 612);
    const deltaYPx = Math.abs((fish.depth - 250) * 4.5);
    assert.ok(minHeroDist >= 0.92, `expected clearance (>= 0.92), got ${minHeroDist}`);
    assert.ok(deltaX > deltaYPx, `expected lateral horizontal clearing > vertical shift (${deltaX} vs ${deltaYPx})`);
    assert.ok(signFlips <= 1, `expected committed side without vx oscillation, saw ${signFlips} flips`);
  });

  it('chooses the open-water orthogonal side near the ocean surface and continental seafloor', () => {
    const fishData = WILDLIFE_CATALOG.find((w) => w.kind === 'lanternfish') ?? WILDLIFE_CATALOG[0];
    const heroVx = 110;
    const dt = 1 / 60;

    // Near surface: diver at 13m, fish slightly above at 9.5m -> must escape deeper, not pin to surface
    const shallowWhale = makeTestWhale({ x: 350, depth: 13, angle: 0, scale: 1.0 });
    const shallowFish = makeTestCreature({ ...fishData, minDepth: 5, maxDepth: 45 }, 540, 9.5, 55);
    for (let step = 0; step < 120; step++) {
      shallowWhale.x += heroVx * dt;
      applyMarineCollisionAvoidance([shallowFish], {
        dt,
        pxPerMeter: 4.5,
        diver: 'whale',
        whale: shallowWhale,
        prey: null,
        seafloorDepth: null,
        cameraX: 0,
        viewportWidth: 1200,
        heroVx,
        heroVDepth: 0,
      });
    }
    assert.ok(shallowFish.depth > 22, `expected shallow fish to escape deeper into open water, got ${shallowFish.depth}`);

    // Near seafloor: seafloor at 600m, diver at 585m, fish below at 589m -> must escape upward
    const benthicWhale = makeTestWhale({ x: 350, depth: 585, angle: 0, scale: 1.0 });
    const benthicFish = makeTestCreature({ ...fishData, minDepth: 550, maxDepth: 610 }, 540, 589, 55);
    for (let step = 0; step < 120; step++) {
      benthicWhale.x += heroVx * dt;
      applyMarineCollisionAvoidance([benthicFish], {
        dt,
        pxPerMeter: 4.5,
        diver: 'whale',
        whale: benthicWhale,
        prey: null,
        seafloorDepth: 600,
        cameraX: 0,
        viewportWidth: 1200,
        heroVx,
        heroVDepth: 0,
      });
    }
    assert.ok(benthicFish.depth < 572, `expected benthic fish to escape upward off seafloor, got ${benthicFish.depth}`);
  });

  it('scales orthogonal escape by species temperament tier and startles orthogonally', () => {
    assert.equal(getSpeciesTemperament('penguin').tier, 'agile_prey');
    assert.equal(getSpeciesTemperament('orca').tier, 'cautious_predator');
    assert.equal(getSpeciesTemperament('greenland_shark').tier, 'unbothered_giant');
    assert.equal(getSpeciesTemperament('jellyfish').tier, 'passive_drifter');
    assert.equal(getSpeciesTemperament('sea_spider').tier, 'benthic_crawler');

    const penguinData = WILDLIFE_CATALOG.find((w) => w.kind === 'penguin') ?? WILDLIFE_CATALOG[0];
    const sharkData = WILDLIFE_CATALOG.find((w) => w.kind === 'greenland_shark') ?? WILDLIFE_CATALOG[0];
    const jellyData = WILDLIFE_CATALOG.find((w) => w.kind === 'jellyfish') ?? WILDLIFE_CATALOG[0];

    const runLateralDist = (data: WildlifeItem): number => {
      const whale = makeTestWhale({ x: 360, depth: 300, angle: 0, scale: 1.0 });
      const creature = makeTestCreature({ ...data, minDepth: 200, maxDepth: 450 }, 540, 304, 45);
      const heroVx = 110;
      const dt = 1 / 60;
      for (let step = 0; step < 60; step++) {
        whale.x += heroVx * dt;
        applyMarineCollisionAvoidance([creature], {
          dt,
          pxPerMeter: 4.5,
          diver: 'whale',
          whale,
          prey: null,
          seafloorDepth: null,
          cameraX: 0,
          viewportWidth: 1200,
          heroVx,
          heroVDepth: 0,
        });
      }
      return Math.abs((creature.depth - 304) * 4.5);
    };

    const penguinLat = runLateralDist(penguinData);
    const sharkLat = runLateralDist(sharkData);
    const jellyLat = runLateralDist(jellyData);
    assert.ok(
      penguinLat > sharkLat && penguinLat > jellyLat,
      `expected agile penguin (${penguinLat}) to clear farther than shark (${sharkLat}) and jelly (${jellyLat})`
    );

    // Startle impulse should push vertically out of a horizontal chase, never boost collinear +x speed
    const fishData = WILDLIFE_CATALOG.find((w) => w.kind === 'lanternfish') ?? WILDLIFE_CATALOG[0];
    const startleFish = makeTestCreature(fishData, 540, 304, 70);
    const whale = makeTestWhale({ x: 420, depth: 300, angle: 0, scale: 1.0 });
    applyOrthogonalStartleImpulse(startleFish, {
      dt: 1 / 60,
      pxPerMeter: 4.5,
      diver: 'whale',
      whale,
      prey: null,
      seafloorDepth: null,
      cameraX: 0,
      viewportWidth: 1200,
      heroVx: 110,
      heroVDepth: 0,
    });
    assert.ok(Math.abs(startleFish.vy) > 10, `expected strong orthogonal vertical startle, got vy=${startleFish.vy}`);
    assert.ok(startleFish.vx <= 70, `expected no collinear forward boost, got vx=${startleFish.vx}`);
  });

  it('settles cleanly back to normal cruise in the safe zone and stays calm near sleeping divers', () => {
    const fishData = WILDLIFE_CATALOG.find((w) => w.kind === 'lanternfish') ?? WILDLIFE_CATALOG[0];
    const fish = makeTestCreature(fishData, 540, 320, 65);
    fish.evadeSide = 1;
    fish.evadeUrgency = 0.9;
    fish.vy = 26;
    fish.vx = 20;
    fish.visualPitch = 0.45;

    const farWhale = makeTestWhale({ x: 2000, depth: 300, angle: 0 });
    for (let step = 0; step < 240; step++) {
      applyMarineCollisionAvoidance([fish], {
        dt: 1 / 60,
        pxPerMeter: 4.5,
        diver: 'whale',
        whale: farWhale,
        prey: null,
        seafloorDepth: null,
        cameraX: 0,
        viewportWidth: 1200,
        heroVx: 110,
        heroVDepth: 0,
      });
    }

    assert.ok((fish.evadeUrgency ?? 0) < 0.05, `expected evadeUrgency to decay, got ${fish.evadeUrgency}`);
    assert.equal(fish.evadeSide ?? 0, 0);
    assert.ok(Math.abs(fish.vy) < 1.5, `expected settled vertical velocity, got ${fish.vy}`);
    assert.ok(Math.abs(fish.visualPitch ?? 0) < 0.08, `expected relaxed pitch, got ${fish.visualPitch}`);
    assert.ok(Math.abs(Math.abs(fish.vx) - 65) < 22, `expected speed recovery toward 65, got ${fish.vx}`);

    // Stationary sleeping diver should not trigger corridor evasion
    const sleeperFish = makeTestCreature(fishData, 690, 20, 50);
    const sleepingWhale = makeTestWhale({ x: 600, depth: 18, angle: -1.48 });
    for (let step = 0; step < 40; step++) {
      applyMarineCollisionAvoidance([sleeperFish], {
        dt: 1 / 60,
        pxPerMeter: 4.5,
        diver: 'whale',
        whale: sleepingWhale,
        prey: null,
        seafloorDepth: null,
        cameraX: 0,
        viewportWidth: 1200,
        heroVx: 0,
        heroVDepth: 0,
      });
    }
    assert.equal(sleeperFish.evadeUrgency ?? 0, 0);
  });

  it('reuses steering scratch buffers deterministically across growing and shrinking creature arrays', () => {
    const fishData = WILDLIFE_CATALOG.find((w) => w.kind === 'lanternfish') ?? WILDLIFE_CATALOG[0];
    const runPair = (prefixWithLargeFlock: boolean): [number, number] => {
      if (prefixWithLargeFlock) {
        const whaleWarmup = makeTestWhale({ x: 500, depth: 300, angle: 0 });
        const largeFlock = Array.from({ length: 8 }, (_, idx) =>
          makeTestCreature(fishData, 470 + idx * 14, 295 + (idx % 3) * 4, idx % 2 === 0 ? 60 : -60)
        );
        applyMarineCollisionAvoidance(largeFlock, {
          dt: 1 / 60,
          pxPerMeter: 4.5,
          diver: 'whale',
          whale: whaleWarmup,
          prey: null,
          seafloorDepth: null,
          cameraX: 0,
          viewportWidth: 1200,
          heroVx: 110,
          heroVDepth: 0,
        });
      }

      const whale = makeTestWhale({ x: 600, depth: 300, angle: 0 });
      const pair = [
        makeTestCreature(fishData, 610, 302, 65),
        makeTestCreature(fishData, 616, 304, -55),
      ];
      for (let step = 0; step < 30; step++) {
        applyMarineCollisionAvoidance(pair, {
          dt: 1 / 60,
          pxPerMeter: 4.5,
          diver: 'whale',
          whale,
          prey: null,
          seafloorDepth: null,
          cameraX: 0,
          viewportWidth: 1200,
          heroVx: 90,
          heroVDepth: 0,
        });
      }
      return [pair[0]!.depth, pair[1]!.depth];
    };

    const baseline = runPair(false);
    const afterShrink = runPair(true);
    assert.deepEqual(afterShrink, baseline);
  });
});

describe('Benthic Seafloor Contour, Prey Locomotion & Diver Clearance Physics', () => {
  it('computes bounded seafloor ridges and exact analytic terrain slope matching finite differences', () => {
    const pxPerMeter = 4.5;
    const baseDepth = 900;
    const eps = 0.01;

    for (let x = -400; x <= 2000; x += 37) {
      const offsetPx = computeSeafloorRidgeOffsetPx(x);
      assert.ok(Math.abs(offsetPx) <= 23.0001, `ridge offset ${offsetPx} out of [-23, 23]`);

      const dAtX = computeSeafloorDepthAtX(baseDepth, x, pxPerMeter);
      assert.ok(Math.abs(dAtX - (baseDepth + offsetPx / pxPerMeter)) < 1e-9);

      const analyticSlope = computeSeafloorSlopeAtX(x);
      const numericSlope =
        (computeSeafloorRidgeOffsetPx(x + eps) - computeSeafloorRidgeOffsetPx(x - eps)) /
        (2 * eps);
      assert.ok(
        Math.abs(analyticSlope - numericSlope) < 1e-4,
        `slope mismatch at x=${x}: analytic=${analyticSlope} numeric=${numericSlope}`
      );
    }
  });

  it('models deep_octopus crawl + low jet-hop cycle and smooth benthic fish/skate terrain hugging', () => {
    const pxPerMeter = 4.5;
    const baseFloor = 914;
    const floorAt500 = computeSeafloorDepthAtX(baseFloor, 500, pxPerMeter);

    // Phase u < 0.36 -> seabed crawl
    const crawl = computeBenthicPreyMotion('deep_octopus', 500, 0.2, baseFloor, pxPerMeter);
    assert.equal(crawl.isBursting, false);
    assert.ok(crawl.speedPxPerSec < 55);
    assert.ok(Math.abs(crawl.depth - (floorAt500 - 4.8)) < 1e-6);

    // Phase u ~ 0.60 -> mid jet-hop apex
    const hopApex = computeBenthicPreyMotion('deep_octopus', 500, 2.15 * 0.6, baseFloor, pxPerMeter);
    assert.equal(hopApex.isBursting, true);
    assert.ok(hopApex.speedPxPerSec > 110);
    assert.ok(hopApex.depth < floorAt500 - 8.5 && hopApex.depth > floorAt500 - 10.0);

    // Phase u >= 0.84 -> returned to crawl on seabed
    const landed = computeBenthicPreyMotion('deep_octopus', 500, 2.15 * 0.9, baseFloor, pxPerMeter);
    assert.equal(landed.isBursting, false);
    assert.ok(Math.abs(landed.depth - (floorAt500 - 4.8)) < 1e-6);

    // Smooth contour clearance across all benthic prey over ridges
    for (const id of ['deep_octopus', 'starry_skate', 'halibut', 'toothfish']) {
      for (let x = 0; x <= 1200; x += 60) {
        const floor = computeSeafloorDepthAtX(baseFloor, x, pxPerMeter);
        const m = computeBenthicPreyMotion(id, x, x * 0.005, baseFloor, pxPerMeter);
        assert.ok(m.depth < floor - 4.0, `${id} clipped seafloor at x=${x}`);
      }
    }
  });

  it('guarantees strict belly clearance over 3-point terrain crests and smooth final suction lunge for all divers', () => {
    const pxPerMeter = 4.5;
    const baseFloor = 914;
    const divers: ReadonlyArray<readonly ['whale' | 'seal' | 'weddell' | 'narwhal' | 'penguin', number]> = [
      ['whale', 1.08],
      ['seal', 0.96],
      ['weddell', 0.94],
      ['narwhal', 1.0],
      ['penguin', 0.96],
    ];

    for (const [diver, scale] of divers) {
      const bellyClearance = getDiverBellyClearanceMeters(diver, scale, pxPerMeter);

      for (let x = 0; x <= 2000; x += 25) {
        const preyD = computeSeafloorDepthAtX(baseFloor, x + 90, pxPerMeter) - 4.8;
        const cruise = computeBenthicDiverTarget(
          diver,
          scale,
          x,
          preyD,
          0.2,
          x * 0.01,
          baseFloor,
          pxPerMeter
        );
        const lunge = computeBenthicDiverTarget(
          diver,
          scale,
          x,
          preyD,
          1.0,
          x * 0.01,
          baseFloor,
          pxPerMeter
        );

        assert.equal(cruise.isLunging, false);
        assert.equal(lunge.isLunging, true);
        assert.ok(
          cruise.targetDepth + bellyClearance <= cruise.effectiveFloorDepth - 1.9,
          `${diver} belly too close during cruise at x=${x}`
        );
        assert.ok(
          lunge.targetDepth + bellyClearance <= lunge.effectiveFloorDepth - 0.65,
          `${diver} belly clipped crest during lunge at x=${x}`
        );
        assert.ok(lunge.maxSafeDepth > cruise.maxSafeDepth);
        assert.ok(cruise.targetPitchRad >= -0.18 && cruise.targetPitchRad <= 0.22);
        assert.ok(lunge.targetPitchRad >= -0.18 && lunge.targetPitchRad <= 0.22);
      }
    }
  });

  it('builds a contiguous continental slope that never teleports above a climbing diver between benthic stops', () => {
    const startX = 1000;
    const fromDepth = 950;
    const nextDepth = 550;
    const rate = Math.max(48, Math.min(135, Math.abs(nextDepth - fromDepth) * 0.44 + 44));
    const initial = [{ x: 0, depth: fromDepth + 14 }];

    const nodes = appendBathymetryTransition(
      initial,
      startX,
      fromDepth,
      fromDepth + 14,
      nextDepth,
      true,
      null,
      rate,
      68
    );
    assert.ok(nodes && nodes.length >= 3);

    // At every step of the upward climb, the seabed must stay strictly BELOW the climbing diver!
    const climbTime = (fromDepth - nextDepth) / rate;
    const climbDx = climbTime * 68;
    for (let i = 0; i <= 100; i++) {
      const u = i / 100;
      const x = startX + u * climbDx;
      const diverDepth = fromDepth - u * (fromDepth - nextDepth);
      const floorDepth = computeBathymetryBaseDepthAtX(nodes, fromDepth + 14, x);
      assert.ok(
        floorDepth >= diverDepth + 12,
        `Seafloor (${floorDepth.toFixed(1)}m) overtook climbing diver (${diverDepth.toFixed(1)}m) at u=${u.toFixed(2)}`
      );
    }

    // After arriving at the end of the bounded rising slope, the seabed settles cleanly at nextDepth + 14
    const endX = nodes[nodes.length - 1]!.x;
    const settledFloor = computeBathymetryBaseDepthAtX(nodes, fromDepth + 14, endX + 10);
    assert.equal(Math.round(settledFloor), nextDepth + 14);

    // Rising slopes remain smooth and strictly bounded (never 90° vertical walls)
    const riseSlopes = computeBathymetryMaxSlopesPx(nodes, 4.5);
    assert.ok(
      riseSlopes.maxRisingSlopePx > 0 && riseSlopes.maxRisingSlopePx <= MAX_RISING_SLOPE_PX + 1e-6,
      `Rising slope ${riseSlopes.maxRisingSlopePx} exceeded MAX_RISING_SLOPE_PX (${MAX_RISING_SLOPE_PX})`
    );

    // Pelagic -> benthic transition bounds rise height instead of pulling up from 2,750 m
    const pelagicToShelf = appendBathymetryTransition(
      nodes,
      endX + 1000,
      400,
      null,
      620,
      true,
      null,
      70,
      135,
      4.5
    );
    assert.ok(pelagicToShelf && pelagicToShelf.length >= 2);
    const pelagicStart = pelagicToShelf[0]!.depth;
    const pelagicEnd = pelagicToShelf[pelagicToShelf.length - 1]!.depth;
    assert.ok(
      pelagicStart - pelagicEnd <= MAX_RISING_HEIGHT_M + 2,
      `Pelagic rise ${pelagicStart - pelagicEnd}m exceeded MAX_RISING_HEIGHT_M`
    );
    assert.ok(
      computeBathymetryMaxSlopesPx(pelagicToShelf, 4.5).maxRisingSlopePx <= MAX_RISING_SLOPE_PX + 1e-6
    );

    // When transitioning from a benthic shelf to a pelagic stop, canyon plunges steeply yet bounded (<= MAX_DROPOFF_SLOPE_PX)
    const dropNodes = appendBathymetryTransition(
      nodes,
      endX + 40,
      nextDepth,
      nextDepth + 14,
      850,
      false,
      null,
      rate,
      68,
      4.5
    );
    assert.ok(dropNodes);
    const dropSlopes = computeBathymetryMaxSlopesPx(dropNodes, 4.5);
    assert.ok(
      dropSlopes.maxDropoffSlopePx > MAX_RISING_SLOPE_PX &&
        dropSlopes.maxDropoffSlopePx <= MAX_DROPOFF_SLOPE_PX + 1e-6,
      `Canyon drop-off slope ${dropSlopes.maxDropoffSlopePx} out of expected dramatic bounds`
    );
    const dropEndX = dropNodes[dropNodes.length - 1]!.x;
    const farFloor = computeBathymetryDepthAtX(dropNodes, nextDepth + 14, dropEndX + 40, 4.5);
    assert.ok(farFloor >= OPEN_OCEAN_TRENCH_DEPTH - 10);

    // Swimming fish evaluate local bathymetry beneath their own X so slopes guide them smoothly upward
    const slopeNodes = appendBathymetryTransition(
      [{ x: 0, depth: 750 }],
      400,
      730,
      750,
      620,
      true,
      null,
      60,
      135,
      4.5
    );
    assert.ok(slopeNodes);
    const fishItem = WILDLIFE_CATALOG.find((w) => w.kind === 'lanternfish')!;
    const swimmer: CreatureInstance = {
      data: fishItem,
      x: 520,
      depth: 740,
      vx: 70,
      vy: 0,
      phase: 0,
      interacted: false,
      flashTimer: 0,
      baseSpeed: 70,
    };
    const farWhale: HeroState = {
      x: 100,
      depth: 200,
      angle: 0,
      facing: 1,
      scale: 1,
      swimFreq: 3,
      jawOpen: 0,
      upsideDown: false,
      spermacetiCool: 0,
      vasoconstriction: 0,
      whiskerGlow: 0,
      lungVolume: 0.5,
      heartPhase: 0,
      sonarFlash: 0,
      oxygen: 90,
      bpm: 40,
    };
    for (let step = 0; step < 30; step++) {
      applyMarineCollisionAvoidance([swimmer], {
        dt: 0.05,
        pxPerMeter: 4.5,
        diver: 'whale',
        whale: farWhale,
        prey: null,
        seafloorDepth: 750,
        bathymetry: slopeNodes,
        cameraX: 0,
        viewportWidth: 1600,
      });
    }
    const floorUnderFish = computeBathymetryBaseDepthAtX(slopeNodes, 750, swimmer.x);
    assert.ok(
      swimmer.depth <= floorUnderFish - 6,
      `Fish clipped local bathymetry slope: depth=${swimmer.depth}, localFloor=${floorUnderFish}`
    );
  });

  it('truncates stale canyon drop-off nodes when transitioning pelagic -> benthic so Stop 3 lands on its own shelf', () => {
    // Reproduces the 3-stop recording sequence:
    // Stop 1 benthic (707m) -> Stop 2 pelagic (475m) -> Stop 3 benthic (700m, climb=260m)
    const rate12 = Math.max(48, Math.min(135, Math.abs(475 - 707) * 0.44 + 44));
    const afterStop1To2 = appendBathymetryTransition(
      [{ x: 0, depth: 721 }],
      1100,
      707,
      721,
      475,
      false,
      null,
      rate12,
      68,
      4.5
    );
    assert.ok(afterStop1To2);

    const floorAt1900 = computeBathymetryBaseDepthAtX(afterStop1To2, OPEN_OCEAN_TRENCH_DEPTH, 1900);
    const rate23 = Math.max(48, Math.min(135, Math.abs(260 - 481) * 0.44 + 44));
    const afterStop2To3 = appendBathymetryTransition(
      afterStop1To2,
      1900,
      481,
      floorAt1900,
      700,
      true,
      260,
      rate23,
      135,
      4.5
    );
    assert.ok(afterStop2To3 && afterStop2To3.length >= 4);

    // Strictly monotonic X across all nodes
    for (let i = 1; i < afterStop2To3.length; i++) {
      assert.ok(
        afterStop2To3[i]!.x > afterStop2To3[i - 1]!.x,
        `Non-monotonic node X at ${i}: ${afterStop2To3[i - 1]!.x} -> ${afterStop2To3[i]!.x}`
      );
    }

    const shelfCrestX = afterStop2To3[afterStop2To3.length - 1]!.x;
    assert.ok(shelfCrestX < 5000, `Expected Stop 3 shelf crest near 1900..3500px, got ${shelfCrestX}`);
    assert.equal(Math.round(afterStop2To3[afterStop2To3.length - 1]!.depth), 714);
    assert.ok(
      Math.abs(computeBathymetryBaseDepthAtX(afterStop2To3, OPEN_OCEAN_TRENCH_DEPTH, shelfCrestX) - 714) < 1
    );
    assert.ok(
      Math.abs(computeBathymetryBaseDepthAtX(afterStop2To3, OPEN_OCEAN_TRENCH_DEPTH, shelfCrestX + 265) - 714) < 1
    );

    const slopes = computeBathymetryMaxSlopesPx(afterStop2To3, 4.5);
    assert.ok(slopes.maxRisingSlopePx <= MAX_RISING_SLOPE_PX + 1e-6);
    assert.ok(slopes.maxDropoffSlopePx <= MAX_DROPOFF_SLOPE_PX + 1e-6);

    // Mid-canyon truncation past smoothstep inflection (x = 9500) also preserves bounded slopes and lands at 714m
    const floorAt9500 = computeBathymetryBaseDepthAtX(afterStop1To2, OPEN_OCEAN_TRENCH_DEPTH, 9500);
    const midCanyonNodes = appendBathymetryTransition(
      afterStop1To2,
      9500,
      481,
      floorAt9500,
      700,
      true,
      260,
      rate23,
      135,
      4.5
    );
    assert.ok(midCanyonNodes);
    const midSlopes = computeBathymetryMaxSlopesPx(midCanyonNodes, 4.5);
    assert.ok(midSlopes.maxRisingSlopePx <= MAX_RISING_SLOPE_PX + 1e-6);
    assert.ok(midSlopes.maxDropoffSlopePx <= MAX_DROPOFF_SLOPE_PX + 1e-6);
    assert.equal(Math.round(midCanyonNodes[midCanyonNodes.length - 1]!.depth), 714);
  });

  it('bounds single-frame floor clearance climbs and fixes Weddell/Narwhal hunt offsets and story copy', () => {
    assert.equal(SHELF_APPROACH_SPEED_PX, 135);

    // No-op when safely above seafloor clearance ceiling
    assert.equal(applySafeFloorClearance(480, 500, 1 / 60), 480);

    // Bounds upward recovery per frame rather than snapping instantly
    const step1 = applySafeFloorClearance(520, 500, 1 / 60, 90);
    assert.ok(step1 > 518 && step1 < 520, `expected bounded 1-frame climb (~1.5m), got ${step1}`);

    // Converges smoothly onto maxSafeDepth without overshooting
    let d = 520;
    for (let i = 0; i < 30; i++) {
      d = applySafeFloorClearance(d, 500, 1 / 60, 90);
    }
    assert.equal(d, 500);

    // Species-accurate mouth offsets
    assert.equal(getDiverMouthOffset('weddell'), 68);
    assert.equal(getDiverMouthOffset('seal'), 76);
    assert.equal(getDiverMouthOffset('whale'), 102);
    assert.equal(getDiverMouthOffset('narwhal'), 145);
    assert.equal(getDiverMouthOffset('penguin'), 66);

    // Species- and pole-accurate catch-complete story text
    for (const diver of ['whale', 'seal', 'weddell', 'narwhal', 'penguin'] as const) {
      const more = getCatchCompleteStoryText(diver, true);
      const final = getCatchCompleteStoryText(diver, false);
      assert.ok(more.length > 30 && final.length > 30);
      if (diver !== 'whale') {
        assert.ok(!more.toLowerCase().includes('whale') && !final.toLowerCase().includes('whale'));
      }
      if (diver === 'narwhal') {
        assert.ok(more.includes('Arctic') && final.includes('Arctic') && !final.includes('Antarctic'));
      }
    }
  });
});

describe('Smart Click Forgiveness (ts/hitHistory.ts)', () => {
  it('catches recently clicked fast-moving fish within 1s, sweeps between frames, respects empty water, and expires stale trails', () => {
    assert.equal(pointToSegmentDistance(50, 3, 0, 0, 100, 0), 3);

    const trail = new ClickTrailBuffer<{ id: string }>(1000, 50);

    // Frame at t=1000: lanternfish passes through (300, 220) with radius 45
    trail.recordFrame(1000, [
      { key: 'c_1', sx: 300, sy: 220, radius: 45, payload: { id: 'lanternfish' } },
    ]);
    // Frame at t=1050: fast dart jumps right to (420, 220) across x=360 (mid-segment miss without sweeping)
    trail.recordFrame(1050, [
      { key: 'c_1', sx: 420, sy: 220, radius: 45, payload: { id: 'lanternfish' } },
    ]);
    // Frame at t=1400: fish has scrolled far off to (700, 220)
    trail.recordFrame(1400, [
      { key: 'c_1', sx: 700, sy: 220, radius: 45, payload: { id: 'lanternfish' } },
    ]);

    // 1. Direct recent click (~400ms later at x=300, y=230) hits buffered frame
    const recentHit = trail.findRecentHit(300, 230, 1420);
    assert.equal(recentHit?.payload.id, 'lanternfish');
    assert.ok((recentHit?.ageMs ?? 9999) <= 450);

    // 2. Swept-segment hit between t=1000 (300,220) and t=1050 (420,220) at midpoint x=360
    const sweptHit = trail.findRecentHit(360, 225, 1420);
    assert.equal(sweptHit?.payload.id, 'lanternfish');

    // 3. Empty water click nowhere near any trail returns null
    assert.equal(trail.findRecentHit(40, 40, 1420), null);

    // 4. Recency tie-breaking: a newer creature passing near (300, 220) at t=1500 wins over t=1000
    trail.recordFrame(1500, [
      { key: 'c_2', sx: 295, sy: 215, radius: 45, payload: { id: 'icefish' } },
    ]);
    const tieHit = trail.findRecentHit(300, 220, 1550);
    assert.equal(tieHit?.payload.id, 'icefish');

    // 5. Trails older than 1000 ms expire cleanly
    assert.equal(trail.findRecentHit(360, 225, 2200), null);

    trail.clear();
    assert.equal(trail.findRecentHit(295, 215, 1560), null);
  });
});

describe('Living Bio-Physics — Bioluminescence, Clear-Blood X-Ray & Whale Codas', () => {
  it('models lanternfish Twilight counter-illumination peak and burglar alarm spin envelope', () => {
    const shallow = computeCounterIlluminationIntensity(40);
    const twilight = computeCounterIlluminationIntensity(480);
    const midnight = computeCounterIlluminationIntensity(1400);
    assert.equal(shallow, 0.15);
    assert.equal(twilight, 1.0);
    assert.equal(midnight, 0.18);
    assert.ok(twilight > shallow && twilight > midnight);

    const off = computeBurglarAlarmPhase(0);
    assert.equal(off.active, false);
    assert.equal(off.intensity, 0);

    const peak = computeBurglarAlarmPhase(3.8, 4.2);
    const tail = computeBurglarAlarmPhase(0.4, 4.2);
    assert.equal(peak.active, true);
    assert.ok(peak.intensity > 0.7 && peak.intensity <= 1);
    assert.ok(tail.intensity > 0 && tail.intensity < peak.intensity);
    assert.ok(tail.spinRad > peak.spinRad);
    assert.ok(peak.ringRadiusScale >= 1);
  });

  it('reveals clear-blood X-Ray alpha only when X-Ray is ON and brightens with proximity', () => {
    assert.equal(computeIcefishXrayAlpha(false, 20), 0);
    const far = computeIcefishXrayAlpha(true, 400);
    const close = computeIcefishXrayAlpha(true, 36);
    assert.equal(far, 0.38);
    assert.ok(close > 0.9 && close <= 1.0);
  });

  it('selects valid Sperm Whale coda patterns and handles new audio synthesizers safely without DOM', () => {
    assert.ok(SPERM_WHALE_CODA_PATTERNS.length >= 3);
    for (let s = 0; s < SPERM_WHALE_CODA_PATTERNS.length; s++) {
      const pat = getSpermWhaleCodaPattern(s);
      assert.ok(pat.name.length > 0 && pat.label.length > 0);
      assert.equal(pat.beatsSec.length, 5);
      for (let i = 1; i < pat.beatsSec.length; i++) {
        assert.ok(pat.beatsSec[i]! > pat.beatsSec[i - 1]!);
      }
    }

    const audio = new OceanAudio();
    assert.doesNotThrow(() => {
      audio.playCodaClick(false, 0);
      audio.playCodaClick(true, 2);
      audio.playBiolumPulse();
    });
  });

  it('magnifies X-Ray hero organs to 2x only when paused and hovered/latched, then eases cleanly back to 1x on resume', () => {
    assert.equal(computeHeroInspectTargetZoom(true, true, 'hero', false), 2.0);
    assert.equal(computeHeroInspectTargetZoom(true, true, null, true), 2.0);
    assert.equal(computeHeroInspectTargetZoom(false, true, 'hero', true), 1.0);
    assert.equal(computeHeroInspectTargetZoom(true, false, 'hero', true), 1.0);
    assert.equal(computeHeroInspectTargetZoom(true, true, 'prey', false), 1.0);

    let zoom = 1.0;
    for (let i = 0; i < 40; i++) {
      const next = stepHeroInspectZoom(zoom, 2.0, 0.016);
      assert.ok(next >= zoom && next <= 2.0);
      zoom = next;
    }
    assert.ok(zoom > 1.98);

    for (let i = 0; i < 50; i++) {
      zoom = stepHeroInspectZoom(zoom, 1.0, 0.016);
    }
    assert.equal(zoom, 1.0);
  });

  it('models species-specific Stroke-and-Glide Negative Buoyancy thresholds, ramps, exclusions, and 50% O2 savings', () => {
    assert.equal(getNegativeBuoyancyThreshold('seal'), 75);
    assert.equal(getNegativeBuoyancyThreshold('weddell'), 85);
    assert.equal(getNegativeBuoyancyThreshold('narwhal'), 100);
    assert.equal(getNegativeBuoyancyThreshold('whale'), 110);

    // Above threshold: active stroking (glideFactor = 0, 100% fluke effort)
    const shallow = computeStrokeAndGlideState({
      diver: 'whale',
      depthMeters: 60,
      lungVolume: 0.41,
      phase: 'DESCENDING',
      isGoingDown: true,
      isSleepDive: false,
      nearSeafloorFlare: false,
      inEpisode: false,
    });
    assert.equal(shallow.active, false);
    assert.equal(shallow.glideFactor, 0);
    assert.equal(shallow.flukeEffortPct, 100);
    assert.equal(shallow.oxygenSavingsPct, 0);

    // Mid-band smoothstep ramp (Narwhal 100..135m)
    const midRamp = computeStrokeAndGlideState({
      diver: 'narwhal',
      depthMeters: 117.5,
      lungVolume: 0.26,
      phase: 'DESCENDING',
      isGoingDown: true,
      isSleepDive: false,
      nearSeafloorFlare: false,
      inEpisode: false,
    });
    assert.equal(midRamp.active, true);
    assert.ok(midRamp.glideFactor > 0.45 && midRamp.glideFactor < 0.55);
    assert.ok(midRamp.flukeEffortPct >= 45 && midRamp.flukeEffortPct <= 55);

    // Full motionless freefall past threshold + 35m
    const fullGlide = computeStrokeAndGlideState({
      diver: 'whale',
      depthMeters: 180,
      lungVolume: 0.19,
      phase: 'DESCENDING',
      isGoingDown: true,
      isSleepDive: false,
      nearSeafloorFlare: false,
      inEpisode: false,
    });
    assert.equal(fullGlide.active, true);
    assert.equal(fullGlide.glideFactor, 1);
    assert.equal(fullGlide.flukeEffortPct, 0);
    assert.equal(fullGlide.oxygenSavingsPct, 50);

    // Exclusions: ascent, hunting, upward repositioning, seafloor flare, episode, shallow sleep
    const exclusions = [
      { phase: 'ASCENDING' as const },
      { phase: 'HUNTING' as const },
      { phase: 'REPOSITIONING' as const, isGoingDown: false },
      { nearSeafloorFlare: true },
      { inEpisode: true },
      { isSleepDive: true, diver: 'whale' as const },
      { isSleepDive: true, diver: 'weddell' as const },
      { isSleepDive: true, diver: 'narwhal' as const },
    ];
    for (const ex of exclusions) {
      const state = computeStrokeAndGlideState({
        diver: 'whale',
        depthMeters: 220,
        lungVolume: 0.15,
        phase: 'DESCENDING',
        isGoingDown: true,
        isSleepDive: false,
        nearSeafloorFlare: false,
        inEpisode: false,
        ...ex,
      });
      assert.equal(state.glideFactor, 0);
      assert.equal(state.active, false);
    }

    // Elephant seal deep sleep descent (~300m) glides naturally after 75m
    const sealSleepDescent = computeStrokeAndGlideState({
      diver: 'seal',
      depthMeters: 150,
      lungVolume: 0.14,
      phase: 'DESCENDING',
      isGoingDown: true,
      isSleepDive: true,
      nearSeafloorFlare: false,
      inEpisode: false,
    });
    assert.equal(sealSleepDescent.active, true);
    assert.equal(sealSleepDescent.glideFactor, 1);
    assert.equal(sealSleepDescent.flukeEffortPct, 0);

    // Oxygen savings: exact 50% drain reduction at glideFactor = 1, ignored during sleep/chase
    const strokeDrain = computeOxygenDrainPerSec(15, 'whale', false, false, 0);
    const glideDrain = computeOxygenDrainPerSec(15, 'whale', false, false, 1);
    assert.ok(Math.abs(glideDrain - strokeDrain * 0.5) < 1e-9);
    assert.equal(
      computeOxygenDrainPerSec(15, 'whale', false, true, 1),
      computeOxygenDrainPerSec(15, 'whale', false, true, 0)
    );
    assert.equal(
      computeOxygenDrainPerSec(15, 'whale', true, false, 1),
      computeOxygenDrainPerSec(15, 'whale', true, false, 0)
    );

    const audio = new OceanAudio();
    assert.doesNotThrow(() => {
      audio.playGlideEngage();
    });
  });
});

describe('Scene Hit-Test Parity (2x X-Ray Zoom & Vertical Sleep)', () => {
  const VW = 1280;
  const VH = 800;

  it('matches computeHeroScreenPosition across all 5 divers and rotated orientations', () => {
    const radii: Record<'whale' | 'seal' | 'weddell' | 'narwhal' | 'penguin', readonly [number, number]> = {
      whale: [126, 48],
      seal: [86, 38],
      weddell: [78, 38],
      narwhal: [120, 48],
      penguin: [66, 34],
    };

    for (const diver of ['whale', 'seal', 'weddell', 'narwhal', 'penguin'] as const) {
      const angle = 0.65;
      const state = makeHitTestState({
        diver,
        whale: makeTestWhale({ x: 640, depth: 300, angle, scale: 1.05 }),
      });
      const pos = computeHeroScreenPosition(state, VW, VH);
      assert.deepEqual(hitTestScene(state, pos.x, pos.y, VW, VH), { kind: 'hero' });

      // Interior point along rotated body long axis hits hero
      const [rx] = radii[diver];
      const alongX = pos.x + Math.cos(angle) * (rx * 0.7);
      const alongY = pos.y + Math.sin(angle) * (rx * 0.7);
      assert.deepEqual(hitTestScene(state, alongX, alongY, VW, VH), { kind: 'hero' });

      // Point outside rotated body misses hero
      assert.equal(hitTestScene(state, pos.x + 220, pos.y + 220, VW, VH), null);
    }
  });

  it('tracks clamped 2x X-Ray zoom screen framing and expanded body radii accurately', () => {
    // Near top-left corner where 2x X-Ray inspect clamps diver into safe margin (minX=250, minY=165)
    const state = makeHitTestState({
      diver: 'whale',
      cameraX: 0,
      cameraDepth: 0,
      heroInspectZoom: 2,
      whale: makeTestWhale({ x: 70, depth: 10, angle: 0, scale: 1 }),
    });

    const rawX = state.whale.x - state.cameraX;
    const rawY = depthToScreenY(state.whale.depth, state.cameraDepth, state.pxPerMeter, VH);
    const pos = computeHeroScreenPosition(state, VW, VH);
    assert.ok(pos.x > rawX + 100 && pos.x >= 250, `expected clamped X >= 250, got ${pos.x}`);

    // Hit succeeds at clamped 2x position & at 1.75x expanded body width, and misses stale unzoomed edge if outside
    assert.deepEqual(hitTestScene(state, pos.x, pos.y, VW, VH), { kind: 'hero' });
    assert.deepEqual(hitTestScene(state, pos.x + 126 * 1.75, pos.y, VW, VH), { kind: 'hero' });
    assert.equal(hitTestScene(state, pos.x + 126 * 2.15, pos.y, VW, VH), null);
    assert.equal(hitTestScene(state, rawX, rawY - 120, VW, VH), null);
  });

  it('tracks vertically sleeping Sperm Whale submergence below the ocean surface', () => {
    const state = makeHitTestState({
      diver: 'whale',
      isSleepDive: true,
      phase: 'SLEEPING',
      cameraDepth: 0,
      whale: makeTestWhale({ x: 640, depth: 2, angle: -Math.PI / 2, scale: 1.08 }),
    });

    const rawY = depthToScreenY(state.whale.depth, state.cameraDepth, state.pxPerMeter, VH);
    const pos = computeHeroScreenPosition(state, VW, VH);
    assert.ok(pos.y > rawY + 60, `expected submerged sleep Y > rawY (${pos.y} vs ${rawY})`);
    assert.equal(
      pos.y,
      computeSubmergedWhaleY(rawY, pos.surfaceY, state.whale.angle, state.whale.scale, 28)
    );

    // Vertically oriented (-pi/2): hits +/- 100 px vertically, misses +/- 70 px horizontally
    assert.deepEqual(hitTestScene(state, pos.x, pos.y, VW, VH), { kind: 'hero' });
    assert.deepEqual(hitTestScene(state, pos.x, pos.y + 100, VW, VH), { kind: 'hero' });
    assert.equal(hitTestScene(state, pos.x + 70, pos.y, VW, VH), null);
    assert.equal(hitTestScene(state, pos.x, pos.surfaceY - 40, VW, VH), null);
  });

  it('hits prey, ambient creatures, and episode features with expected layering precedence', () => {
    const fishData = WILDLIFE_CATALOG.find((w) => w.kind === 'lanternfish') ?? WILDLIFE_CATALOG[0]!;
    const preyData = PREY_CATALOG[0]!;
    const preyScreenY = depthToScreenY(300, 280, 4.5, VH);

    const stateWithPrey = makeHitTestState({
      prey: {
        data: preyData,
        x: 640,
        depth: 300,
        facing: 1,
        visible: true,
        caught: false,
        tugTimer: 0,
        inked: false,
        mantleExpand: 0.5,
        lastJetBurst: false,
      },
      creatures: [makeTestCreature(fishData, 420, 290, 40)],
    });

    // Prey overlapping hero wins precedence; creature hits cleanly
    assert.deepEqual(hitTestScene(stateWithPrey, 640, preyScreenY, VW, VH), { kind: 'prey' });
    assert.deepEqual(
      hitTestScene(stateWithPrey, 420, depthToScreenY(290, 280, 4.5, VH), VW, VH),
      { kind: 'creature', creatureId: fishData.id }
    );

    // Rare episode feature hit checks
    const brinicleEp = createBrinicleEpisodeState(900, 85);
    brinicleEp.tipDepth = 65;
    const brinicleState = makeHitTestState({
      cameraDepth: 40,
      episode: brinicleEp,
    });
    assert.deepEqual(
      hitTestScene(brinicleState, 900, depthToScreenY(35, 40, 4.5, VH), VW, VH),
      { kind: 'episode_feature', featureId: 'brinicle_chimney' }
    );

    const ventEp = createHydrothermalEpisodeState(920, 2400);
    const ventState = makeHitTestState({
      cameraDepth: 2320,
      episode: ventEp,
    });
    assert.deepEqual(
      hitTestScene(ventState, 920, depthToScreenY(2400, 2320, 4.5, VH) - 60, VW, VH),
      { kind: 'episode_feature', featureId: 'black_smoker' }
    );

    const whaleFallEp = createWhaleFallEpisodeState(940, 2200);
    whaleFallEp.chapter = 2;
    const whaleFallState = makeHitTestState({
      cameraDepth: 2150,
      episode: whaleFallEp,
    });
    assert.deepEqual(
      hitTestScene(whaleFallState, 940, depthToScreenY(2200, 2150, 4.5, VH) - 24, VW, VH),
      { kind: 'episode_feature', featureId: 'whalefall_reef' }
    );
    // Hero diver is hidden during Rare Ocean Episodes so empty water does not hit-test the off-stage hero
    assert.equal(hitTestScene(whaleFallState, 640, VH * 0.5, VW, VH), null);

    const bubbleEp = createBubbleNetEpisodeState(900);
    const bubbleState = makeHitTestState({
      cameraDepth: 24,
      episode: bubbleEp,
    });
    assert.deepEqual(
      hitTestScene(bubbleState, 900, depthToScreenY(18, 24, 4.5, VH), VW, VH),
      // The net's centre opens the pod card; only the lead humpback itself is the inspect-zoom hero.
      { kind: 'episode_feature', featureId: 'bubble_net_pod', groupMember: true }
    );

    // Episode 6 (aerial) independent hit targets: seal, pod, crest, floe, and null open water
    const orcaEp = createOrcaWaveWashEpisodeState(700, () => 0.1);
    for (let s = 0; s < 25; s++) stepOrcaWaveWashEpisode(orcaEp, 1.0);
    const orcaState = makeHitTestState({ cameraDepth: 0, episode: orcaEp });

    const sealScreen = projectAerialToScreen(orcaEp.sealX, orcaEp.sealY, orcaEp.sealZ, orcaEp.anchorX, 0, VH);
    assert.deepEqual(hitTestScene(orcaState, sealScreen.x, sealScreen.y, VW, VH), {
      kind: 'episode_feature',
      featureId: 'orca_wave_seal',
    });

    const podScreen = projectAerialToScreen(orcaEp.pod[0]!.x, orcaEp.pod[0]!.y, orcaEp.pod[0]!.z, orcaEp.anchorX, 0, VH);
    assert.deepEqual(hitTestScene(orcaState, podScreen.x, podScreen.y, VW, VH), {
      kind: 'episode_feature',
      featureId: 'orca_wave_pod',
    });

    const crestScreen = projectAerialToScreen(orcaEp.waveCrestX, 0, orcaEp.waveAmplitudeM, orcaEp.anchorX, 0, VH);
    assert.deepEqual(hitTestScene(orcaState, crestScreen.x, crestScreen.y, VW, VH), {
      kind: 'episode_feature',
      featureId: 'orca_wave_crest',
    });

    const floeCorner = projectAerialToScreen(orcaEp.floeX - orcaEp.floeHalfW + 12, orcaEp.floeY + orcaEp.floeHalfH - 12, 0, orcaEp.anchorX, 0, VH);
    assert.deepEqual(hitTestScene(orcaState, floeCorner.x, floeCorner.y, VW, VH), {
      kind: 'episode_feature',
      featureId: 'orca_wave_floe',
    });

    assert.equal(hitTestScene(orcaState, 120, 120, VW, VH), null);

    // Episode 7 (Abyssal Brine Pool) independent hit targets: eel, mussels, seep, halocline
    const brineEp = createBrinePoolState(700, 1806);
    const brineState = makeHitTestState({ cameraDepth: 1794, episode: brineEp });
    const brineHaloY = depthToScreenY(brineEp.haloclineDepthM, 1794, 4.5, VH);
    const leadEel = brineEp.eels[0]!;
    assert.deepEqual(
      hitTestScene(
        brineState,
        brineEp.anchorX + leadEel.x,
        depthToScreenY(leadEel.depthM, 1794, 4.5, VH),
        VW,
        VH
      ),
      { kind: 'episode_feature', featureId: 'brine_eel' }
    );
    assert.deepEqual(
      hitTestScene(brineState, brineEp.anchorX - brineEp.poolHalfWidthPx - 60, brineHaloY - 24, VW, VH),
      { kind: 'episode_feature', featureId: 'brine_mussels' }
    );
    assert.deepEqual(
      hitTestScene(brineState, brineEp.anchorX + brineEp.poolHalfWidthPx + 40, brineHaloY - 95, VW, VH),
      { kind: 'episode_feature', featureId: 'brine_seep' }
    );
    assert.deepEqual(hitTestScene(brineState, brineEp.anchorX, brineHaloY + 8, VW, VH), {
      kind: 'episode_feature',
      featureId: 'brine_halocline',
    });
    // Visiting apex predator hit-test when active
    const sharkPred = brineEp.predators[0]!;
    sharkPred.active = true;
    sharkPred.x = 120;
    sharkPred.depthM = brineEp.haloclineDepthM - 12;
    assert.deepEqual(
      hitTestScene(
        brineState,
        brineEp.anchorX + sharkPred.x,
        depthToScreenY(sharkPred.depthM, 1794, 4.5, VH),
        VW,
        VH
      ),
      { kind: 'episode_feature', featureId: 'brine_predator' }
    );

    // Episode 8 (Deep-Sea Barreleye Fish) independent hit targets: eyes, dome, prey, siphonophore
    const barreleyeEp = createBarreleyeState(700, 700);
    stepBarreleyeEpisode(barreleyeEp, 30); // Ch 2: siphonophore onstage & copepod snared
    const barreleyeState = makeHitTestState({ cameraDepth: 700, episode: barreleyeEp });
    assert.deepEqual(
      hitTestScene(
        barreleyeState,
        barreleyeEp.eyeWorldX,
        depthToScreenY(barreleyeEp.eyeWorldDepthM, 700, 4.5, VH),
        VW,
        VH
      ),
      { kind: 'episode_feature', featureId: 'barreleye_eyes' }
    );
    assert.deepEqual(
      hitTestScene(
        barreleyeState,
        barreleyeEp.fishX - 24,
        depthToScreenY(barreleyeEp.fishDepthM, 700, 4.5, VH),
        VW,
        VH
      ),
      { kind: 'episode_feature', featureId: 'barreleye_dome' }
    );
    assert.deepEqual(
      hitTestScene(
        barreleyeState,
        barreleyeEp.preyX,
        depthToScreenY(barreleyeEp.preyDepthM, 700, 4.5, VH),
        VW,
        VH
      ),
      { kind: 'episode_feature', featureId: 'barreleye_prey' }
    );
    assert.deepEqual(
      hitTestScene(
        barreleyeState,
        barreleyeEp.siphonophoreX,
        depthToScreenY(barreleyeEp.siphonophoreDepthM, 700, 4.5, VH),
        VW,
        VH
      ),
      { kind: 'episode_feature', featureId: 'barreleye_siphonophore' }
    );
  });

  it('inverse-scales 2x X-Ray strokes and places inspect badge cleanly below lowest organ pill', () => {
    assert.equal(computeInspectStrokeWidth(2, 1), 2);
    assert.equal(computeInspectStrokeWidth(2, 2), 1);
    assert.equal(computeInspectStrokeWidth(1.6, 2), 0.8);

    const diverY = 400;
    const lowestBpmPillBottom = diverY + 78 * 1.85 + 9;
    const badgeCenterY = computeInspectBadgeY(diverY, 1, VH);
    const badgeTop = badgeCenterY - 11;
    assert.ok(
      badgeTop > lowestBpmPillBottom + 8,
      `Expected badge top (${badgeTop}) cleanly below bpm pill bottom (${lowestBpmPillBottom})`
    );
  });
});
