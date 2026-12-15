import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ClickTrailBuffer, pointToSegmentDistance } from '../ts/hitHistory.js';
import { depthMarkerLabels } from '../ts/renderer.js';
import { buildSystemInstruction } from '../ts/chatContext.js';
import {
  OCEAN_ZONES as CONTENT_ZONES,
  PREY_CATALOG as CONTENT_PREY,
  WILDLIFE_CATALOG as CONTENT_WILDLIFE,
  NARRATION_CUES as CONTENT_CUES,
} from '../ts/content.js';
import {
  CREATURE_RENDERERS,
} from '../ts/render/creatures.js';
import {
  getDiverPartLocalOffset,
  projectDiverPoint,
} from '../ts/render/divers.js';
import {
  cuttlefishCardLayout,
  cuttlefishTelemetryCardRect,
  electricRayTelemetryCardRect,
  gannetTelemetryCardRect,
  hammerheadTelemetryCardRect,
  hammerheadTopDownInsetRect,
  iguanaThermometerRect,
  layoutXrayOrganPills,
  mantaTelemetryCardRect,
  mantisTelemetryCardRect,
  swordfishTempPanelRect,
} from '../ts/render/episodes.js';
import {
  HUD_FALLBACK_TOP_INSET,
  cuttlefishStageLift,
  HUD_PILL_PAD,
  hudFallbackBottomInset,
  isCompactCanvas,
  isLandscapePhone,
  pillHitsRect,
  placePopupCallouts,
  placeSpotlightBadge,
  xrayPillMetrics,
  type HudLayout,
  type XrayOrganPillPlaced,
} from '../ts/render/hudLayout.js';
import {
  EPISODE_SPOTLIGHT_COOLDOWN_SEC,
  MAX_PHYSIOLOGY_SPOTLIGHTS_PER_PHASE,
  SPOTLIGHT_COOLDOWN_SEC,
  SPOTLIGHT_DURATION_SEC,
  computeSpotlightEnvelope,
} from '../ts/data.js';
import {
  EPISODE_SPOTLIGHT_BEATS,
  PHYSIOLOGY_SPOTLIGHT_IDS,
  createDiveTripState,
  createEpisodeTripState,
  createSimRuntime,
  getDiverPhaseStepIndex,
  resetSimRuntime,
  seekDiverToStep,
  seekEpisodeToChapter,
  selectTripPhysiologySpotlights,
  stepSimulation,
  stepSpotlight,
  triggerPhenomenonSpotlight,
} from '../ts/simEngine.js';
import {
  EPISODE_SPOTLIGHT_KEYS_BY_EPISODE,
  computeOrcaSpyCamMix,
  computeOrcaSpyhopSideLayout,
  computeDolphinMudRingActorScreenCoords,
  computeHumboldtActorScreenCoords,
  dolphinHuntCardRect,
  evaluateDolphinSnap,
  evaluateTentacleStrike,
  getEpisodeCanvasExclusions,
  humboldtCardRect,
  computeGannetPlungeKinematics,
  createGannetPlungeState,
  evaluateGannetImpact,
  computeCuttlefishHypnosisKinematics,
  createCuttlefishHypnosisState,
  evaluateCuttlefishStrike,
  computeMantisActorScreenCoords,
  evaluateMantisStrike,
  computeMantisShrimpKinematics,
  createMantisShrimpState,
  computeMantaActorScreenCoords,
  computeMantaRicochetKinematics,
  createMantaRicochetState,
  computeElectricRayActorScreenCoords,
  computeElectricRayKinematics,
  createElectricRayBatteryState,
  evaluateElectricRayDischarge,
  computeSailfishActorScreenCoords,
  evaluateSailfishSlash,
  evaluateSailfishState,
  SAILFISH_CH4_ATTACK_ORDER,
  SAILFISH_DURATION_SEC,
  SAILFISH_HERO_CATCH_SEC,
  SAILFISH_PACK_SIDES,
  sailfishHuntCardAlpha,
  sailfishHuntCardRect,
  sailfishTopViewLayout,
  sailfishTopViewRect,
  computeLarvaceanActorScreenCoords,
  computeCoralSpawningActorScreenCoords,
  coralSpawningCardRect,
  larvaceanFlowPhase,
  larvaceanOnFloor,
  larvaceanSnowDrift,
  evaluateLarvaceanState,
  larvaceanCardRect,
  LARVACEAN_DURATION_SEC,
  LARVACEAN_GETAWAY_SEC,
  stepLarvaceanEpisode,
  computeOctopusActorScreenCoords,
  evaluateOctopusState,
  octopusBroodCardRect,
  OCTOPUS_DURATION_SEC,
  OCTOPUS_EGG_STRING_COUNT,
  OCTOPUS_HUD_DEPTH_TEXT,
  stepOctopusLongWatchEpisode,
  formatEpisodeTimestamp,
  getEpisodeChapterStartSec,
  getEpisodeStoryTime,
  getEpisodeTelemetry,
  resolveEpisodeFeatureWorldPos,
  resolveReplayMode,
  stepGannetPlungeEpisode,
  stepCuttlefishHypnosisEpisode,
  stepMantisShrimpEpisode,
  stepMantaRicochetEpisode,
  stepElectricRayBatteryEpisode,
} from '../ts/episodes.js';
import { bluefinEngineCardRect } from '../ts/render/divers.js';
import { cuttlefishKineticBadgeY, cuttlefishXrayPillInputs } from '../ts/render/episodes/sensoryReef.js';
import {
  ATLAS_CLUSTERS,
  EQUAL_EARTH_BOUNDS,
  FLAT_LAND_POLYGONS,
  classifyAtlasCluster,
  classifyAtlasMacroRegion,
  computeAtlasClusterLayout,
  computeAtlasPreviewCardPosition,
  projectEqualEarth,
  projectEqualEarthToScreen,
  regionalZoomForWidth,
  atlasMinClearancePx,
  atlasNarrowLabelWidth,
  atlasNarrowMarkerFootprint,
  atlasRegionZoom,
  findAtlasNarrowOverlaps,
  atlasBasinLabels,
  ATLAS_SPECIES_ALIASES,
  atlasBasinLabelVisible,
  atlasDrawnBasinLabels,
  countAtlasClusterMatches,
  createAtlasCarouselOrder,
  filterAtlasExpeditions,
  matchAtlasExpedition,
  resolveAtlasEscAction,
  type AtlasClusterId,
  type AtlasPinInput,
  type AtlasSearchableExpedition,
} from '../ts/atlasMap.js';
import {
  EARTH_RADIUS_KM,
  LAND_POLYGONS,
  NEUTRAL_HOME_LOCATION,
  PRECOMPUTED_LAND_POLYGONS,
  buildOrthographicBasis,
  clipPolygonFrontHemisphere,
  computeGreatCircleDistanceKm,
  createGeoGlobeState,
  flyGeoGlobeTo,
  formatGeoCoordinates,
  formatGeoScaleSummary,
  isGeoGlobeSettled,
  latLonToVec3,
  replayGeoGlobeFromHome,
  resetGeoGlobeToNeutralHome,
  slerpVec3,
  stepGeoGlobeTransition,
  toggleGeoGlobeZoom,
  vec3ToLatLon,
} from '../ts/geoMap.js';
import type { RareEpisodeId } from '../ts/types.js';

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
  computeHuntDuration,
  computeHuntingBuzz,
  computeHydrostaticPressure,
  computeIcefishXrayAlpha,
  computeMyoglobinState,
  computeNarwhalLaserSonar,
  computeNarwhalTargetBpm,
  computeNarwhalTuskSensitivity,
  computeOceanTemperature,
  computeOxygenDrainPerSec,
  computeRepositionVerticalRate,
  computeSeafloorDepthAtX,
  computeSeafloorRidgeOffsetPx,
  computeSeafloorSlopeAtX,
  stepHeroInspectZoom,
  computeSealLungVolume,
  computeSealTargetBpm,
  computeSealVasoconstriction,
  computeSquidJetCycle,
  computeStrokeAndGlideState,
  computeWhaleTargetBpm,
  computeTargetLungVolume,
  computeWeddellLungVolume,
  computeWeddellSpleenContraction,
  computeWeddellTargetBpm,
  computeWeddellTrillStatus,
  computeWhiskerTracking,
  getCatchCompleteStoryText,
  getDiverBellyClearanceMeters,
  getDiverMouthOffset,
  getDiverMaxDepthScaleM,
  getNegativeBuoyancyThreshold,
  getSpermWhaleCodaPattern,
  SPERM_WHALE_CODA_PATTERNS,
  getDiverInteraction,
  getPreyCatalogForDiver,
  getZoneForDepth,
  isWildlifeInDiverRegion,
  pickRandomTrip,
} from '../ts/data.js';
import { DIVER_ORDER, DIVER_SPECS, VALID_DIVER_SPECIES, getDiverSpec } from '../ts/divers.js';
import { OceanAudio } from '../ts/audio.js';
import {
  COMPLETE_CHIME_QUIET_DELAY_SEC,
  DocumentaryNarrator,
  EPISODE_BOUNDARY_HOLD_MAX_SEC,
  NARRATION_CUES,
  clampEpisodeDtForNarration,
  getDescentMilestoneCueId,
  getHuntCueId,
  getReturnCueId,
  pickNaturalistVoice,
  pickReadAloudVoice,
  shouldTriggerNarrationCue,
  stepCompleteChimeWait,
} from '../ts/narrator.js';
import {
  computeHeroScreenPosition,
  computeInspectBadgeY,
  computeInspectStrokeWidth,
  computeOceanColors,
  computeSubmergedWhaleY,
  computeVignetteAlpha,
  depthToScreenY,
  getViewportHeroScale,
  hitTestScene,
  lerp,
  lerpColor,
} from '../ts/renderer.js';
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
import {
  EPISODE_CATALOG,
  applyBubbleNetHerding,
  buildJaggedCoastlinePoints,
  computeBrineDensityExcess,
  computeBlueAttenuation,
  computeBrineDensityKgM3,
  computeBubbleExpansionRadius,
  computeTipDynamicPressureAtm,
  computeThresherLens,
  computeThresherScreenLayout,
  computeThresherStrikeTipStageM,
  THRESHER_BALL_STAGE_M,
  THRESHER_SHARK_TL_M,
  THRESHER_SARDINE_LEN_M,
  computeConstructiveWaveHeight,
  computeDiveProgress,
  computeDvmCounterIllumination,
  computeEpisodeProgress,
  computeFloeTiltAndFracture,
  computeFreezingPointDepressionC,
  computeHaloclineWaveOffsetPx,
  computeHammerheadActorScreenCoords,
  computeIsolumeDepth,
  evaluateHammerheadState,
  computeVentThermalProfile,
  computeWaterBoilingPoint,
  computeEngulfedWaterTonnes,
  computeParachuteDistanceM,
  computeParachuteSpeedMps,
  computeBlueWhaleJawGeometry,
  createBarreleyeState,
  createBlueWhaleGulpState,
  createBrinePoolState,
  createBrinicleEpisodeState,
  createBubbleNetEpisodeState,
  createDvmEpisodeState,
  createHydrothermalEpisodeState,
  createIguanaColdDiveState,
  createOrcaWaveWashEpisodeState,
  createThresherWhipState,
  createWhaleFallEpisodeState,
  evaluateThresherStrike,
  stepBarreleyeEpisode,
  stepBlueWhaleGulpEpisode,
  stepIguanaColdDiveEpisode,
  computeIguanaBodyTempC,
  computeIguanaGroundDepthM,
  computeIguanaHeartBpm,
  iguanaSceneDepthToWorld,
  IGUANA_ENTER_WATER_SEC,
  IGUANA_EXIT_WATER_SEC,
  IGUANA_GRAZE_XF,
  IGUANA_SHORE_XF,
  IGUANA_TURN_BACK_TEMP_C,
  IGUANA_WATER_TEMP_C,
  createSwordfishBulletTimeState,
  computeSwordfishStoryTime,
  swordfishStoryToElapsed,
  stepSwordfishBulletTimeEpisode,
  computeSwordfishSceneTime,
  computeSwordfishVisionMode,
  computeSwordfishWaterTempC,
  computeSwordfishEyeTempC,
  computeSwordfishSnapshotsPerSec,
  evaluateSwordfishSquid,
  swordfishSceneDepthToWorld,
  SWORDFISH_BULLET_SEC,
  SWORDFISH_GULP_SEC,
  SWORDFISH_HIT_SEC,
  SWORDFISH_HUNT_DEPTH_M,
  SWORDFISH_STRIKE_SEC,
  stepBrinePoolEpisode,
  stepThresherWhipEpisode,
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
import type {
  CreatureInstance,
  PreyInstance,
  SimulationState,
  HeroState,
  WildlifeItem,
} from '../ts/types.js';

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
      audio.playCompleteTripleChime();
      audio.playIceCrack();
      audio.playFrostShimmer();
      audio.playVentRumble();
      audio.playMineralShimmer();
      audio.playHumpbackTrumpet();
      audio.playBubbleNetChorus();
    });
  });

  it('reuses a single cached 2-second noise buffer across the habitat bed and all 6 filtered-noise SFX', () => {
    let createBufferCalls = 0;
    const bufferSources: Array<{ loop: boolean; startArgs: number[]; buffer: unknown }> = [];
    const noopParam = {
      value: 0,
      setValueAtTime: () => {},
      linearRampToValueAtTime: () => {},
      exponentialRampToValueAtTime: () => {},
      setTargetAtTime: () => {},
    };

    class MockAudioContext {
      public readonly sampleRate = 48_000;
      public readonly currentTime = 1.5;
      public readonly state = 'running';
      public readonly destination = {};
      public resume = async () => {};
      public createGain = () => ({ gain: { ...noopParam }, connect: () => {} });
      public createBiquadFilter = () => ({
        type: 'lowpass',
        frequency: { ...noopParam },
        Q: { ...noopParam },
        connect: () => {},
      });
      public createOscillator = () => ({
        type: 'sine',
        frequency: { ...noopParam },
        connect: () => {},
        start: () => {},
        stop: () => {},
      });
      public createBuffer = (_channels: number, length: number, sampleRate: number) => {
        createBufferCalls += 1;
        const data = new Float32Array(length);
        return {
          duration: length / sampleRate,
          getChannelData: () => data,
        };
      };
      public createBufferSource = () => {
        const record = { loop: false, startArgs: [] as number[], buffer: null as unknown };
        bufferSources.push(record);
        return {
          get buffer() {
            return record.buffer;
          },
          set buffer(v: unknown) {
            record.buffer = v;
          },
          get loop() {
            return record.loop;
          },
          set loop(v: boolean) {
            record.loop = v;
          },
          connect: () => {},
          start: (...args: number[]) => {
            record.startArgs = args;
          },
          stop: () => {},
        };
      };
    }

    const globalObj = globalThis as { window?: unknown };
    const hadWindow = 'window' in globalObj;
    const prevWindow = globalObj.window;
    globalObj.window = { AudioContext: MockAudioContext };

    try {
      const audio = new OceanAudio();
      audio.init();
      audio.playSpout();
      audio.playSplash();
      audio.playBubbleFlush();
      audio.playIceCrack();
      audio.playVentRumble();
      audio.playGlideEngage();

      // Bed: 3 looped noise layers (rumble, slosh, hiss) share the cached noise buffer; 3 crackle loops use their own buffers.
      const BED_SOURCES = 6;
      assert.equal(createBufferCalls, 4, '1 shared 2-s noise buffer + 3 crackle buffers');
      assert.equal(bufferSources.length, BED_SOURCES + 6);
      const noiseBuffer = bufferSources[0]!.buffer;
      for (let i = 0; i < BED_SOURCES; i++) assert.equal(bufferSources[i]!.loop, true);
      for (let i = 0; i < 3; i++) assert.equal(bufferSources[i]!.buffer, noiseBuffer);

      const expectedDurations = [0.75, 0.9, 0.34, 0.24, 0.9, 0.65];
      for (let i = 0; i < expectedDurations.length; i++) {
        assert.equal(bufferSources[BED_SOURCES + i]!.buffer, noiseBuffer, 'SFX reuse the cached noise buffer');
        const args = bufferSources[BED_SOURCES + i]!.startArgs;
        assert.equal(args.length, 3);
        assert.ok(args[1]! >= 0 && args[1]! <= 2 - expectedDurations[i]! + 1e-6);
        assert.equal(args[2], expectedDurations[i]);
      }
    } finally {
      if (hadWindow) {
        globalObj.window = prevWindow;
      } else {
        delete globalObj.window;
      }
    }
  });
});

function makeTestWhale(overrides: Partial<HeroState> = {}): HeroState {
  return {
    x: 600,
    depth: 300,
    angle: 0,
    facing: 1,
    scale: 1,
    swimFreq: 3,
    jawOpen: 0,
    upsideDown: false,
    spermacetiCool: 0,
    vasoconstriction: 0,
    whiskerGlow: 0,
    lungVolume: 1,
    heartPhase: 0,
    sonarFlash: 0,
    oxygen: 90,
    bpm: 40,
    ...overrides,
  };
}

function makeTestCreature(
  data: WildlifeItem,
  x: number,
  depth: number,
  vx: number
): CreatureInstance {
  return {
    data,
    x,
    depth,
    vx,
    vy: 0,
    phase: 0,
    interacted: false,
    flashTimer: 0,
    baseSpeed: Math.abs(vx),
    yieldFactor: 1,
  };
}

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

describe('Documentary Voiceover Narration & Audio Ducking', () => {
  it('provides information-dense naturalist cues for all episode chapters, hunts, and species-unique returns', () => {
    const keys = Object.keys(NARRATION_CUES);
    assert.ok(keys.length >= 36, `expected expanded cue catalog, got ${keys.length}`);

    for (const id of [
      'brinicle_ch0',
      'brinicle_ch1',
      'brinicle_ch2',
      'brinicle_ch3',
      'hydrothermal_ch0',
      'hydrothermal_ch1',
      'hydrothermal_ch2',
      'hydrothermal_ch3',
      'launch_whale',
      'launch_seal',
      'launch_weddell',
      'launch_narwhal',
      'hunt_colossal',
      'hunt_whale_pelagic',
      'hunt_seal_pelagic',
      'hunt_weddell_ice',
      'hunt_narwhal_trench',
    ] as const) {
      const cue = NARRATION_CUES[id];
      assert.equal(cue.priority, 'major');
      const wordCount = cue.text.trim().split(/\s+/).length;
      assert.ok(wordCount >= 16 && wordCount <= 36, `${id} wordCount=${wordCount} out of spoken range`);
      assert.ok(cue.clipPath.startsWith('audio/narration/'));
    }

    assert.equal(getDescentMilestoneCueId('whale', 100), 'adapt_whale_lungs');
    assert.equal(getDescentMilestoneCueId('seal', 225), 'adapt_seal_bradycardia');
    assert.equal(getDescentMilestoneCueId('weddell', 105), 'adapt_weddell_spleen');
    assert.equal(getDescentMilestoneCueId('narwhal', 160), 'adapt_narwhal_sonar');
    assert.equal(getDescentMilestoneCueId('whale', 9999), null);
  });

  it('enforces anti-queue pacing, 2x auto-skip, deduplication, and major-cue priority', () => {
    const spoken = new Set<string>(['launch_whale']);

    // Skips when disabled, paused, already spoken, or at >= 2x speed
    assert.equal(
      shouldTriggerNarrationCue({
        enabled: false,
        paused: false,
        speedMultiplier: 1,
        cueId: 'brinicle_ch0',
        priority: 'major',
        isCurrentlySpeaking: false,
        alreadySpokenInTrip: spoken,
      }),
      false
    );
    assert.equal(
      shouldTriggerNarrationCue({
        enabled: true,
        paused: true,
        speedMultiplier: 1,
        cueId: 'brinicle_ch0',
        priority: 'major',
        isCurrentlySpeaking: false,
        alreadySpokenInTrip: spoken,
      }),
      false
    );
    assert.equal(
      shouldTriggerNarrationCue({
        enabled: true,
        paused: false,
        speedMultiplier: 2,
        cueId: 'brinicle_ch0',
        priority: 'major',
        isCurrentlySpeaking: false,
        alreadySpokenInTrip: spoken,
      }),
      false
    );
    assert.equal(
      shouldTriggerNarrationCue({
        enabled: true,
        paused: false,
        speedMultiplier: 1,
        cueId: 'launch_whale',
        priority: 'major',
        isCurrentlySpeaking: false,
        alreadySpokenInTrip: spoken,
      }),
      false
    );

    // Drops overlapping standard cue, but lets major chapter beat replace older speech
    assert.equal(
      shouldTriggerNarrationCue({
        enabled: true,
        paused: false,
        speedMultiplier: 1.5,
        cueId: 'adapt_whale_lungs',
        priority: 'standard',
        isCurrentlySpeaking: true,
        alreadySpokenInTrip: spoken,
      }),
      false
    );
    assert.equal(
      shouldTriggerNarrationCue({
        enabled: true,
        paused: false,
        speedMultiplier: 1.5,
        cueId: 'brinicle_ch1',
        priority: 'major',
        isCurrentlySpeaking: true,
        alreadySpokenInTrip: spoken,
      }),
      true
    );
  });

  it('prefers warm British/naturalist English voices and handles ducking/non-DOM execution safely', () => {
    const picked = pickNaturalistVoice([
      { name: 'French Female', lang: 'fr-FR' },
      { name: 'Generic US', lang: 'en-US' },
      { name: 'Google UK English Male', lang: 'en-GB', localService: false },
    ]);
    assert.equal(picked?.name, 'Google UK English Male');
    assert.equal(pickNaturalistVoice([]), null);

    const audio = new OceanAudio();
    assert.equal(audio.isDucked, false);
    audio.setDucking(true);
    assert.equal(audio.isDucked, true);
    audio.setDucking(false);
    assert.equal(audio.isDucked, false);

    const narrator = new DocumentaryNarrator();
    assert.equal(narrator.speak('brinicle_ch0', false, 1), true);
    assert.equal(narrator.speak('brinicle_ch0', false, 1), false); // deduplicated in trip
    narrator.resetTrip();
    assert.equal(narrator.speak('brinicle_ch0', false, 1), true); // allowed after reset
    assert.equal(narrator.speak('brinicle_ch1', false, 2), false); // skipped at 2x
    narrator.setEnabled(false);
    assert.equal(narrator.speak('brinicle_ch2', false, 1), false);
  });

  it('pickReadAloudVoice prefers UK English female voices while leaving pickNaturalistVoice unchanged', () => {
    const chromeVoices = [
      { name: 'Google US English', lang: 'en-US', localService: false },
      { name: 'Google UK English Male', lang: 'en-GB', localService: false },
      { name: 'Google UK English Female', lang: 'en-GB', localService: false },
    ];
    assert.equal(pickReadAloudVoice(chromeVoices)?.name, 'Google UK English Female');
    assert.equal(pickNaturalistVoice(chromeVoices)?.name, 'Google UK English Male');

    const edgeVoices = [
      { name: 'Microsoft Ryan Online (Natural) - English (United Kingdom)', lang: 'en-GB', localService: false },
      { name: 'Microsoft Libby Online (Natural) - English (United Kingdom)', lang: 'en-GB', localService: false },
    ];
    assert.equal(
      pickReadAloudVoice(edgeVoices)?.name,
      'Microsoft Libby Online (Natural) - English (United Kingdom)'
    );

    const appleVoices = [
      { name: 'Daniel', lang: 'en-GB', localService: true },
      { name: 'Serena', lang: 'en-GB', localService: true },
    ];
    assert.equal(pickReadAloudVoice(appleVoices)?.name, 'Serena');

    const androidVoices = [
      { name: 'Daniel', lang: 'en-GB', localService: true },
      { name: 'English United Kingdom', lang: 'en_GB', localService: true },
      { name: 'Samantha', lang: 'en-US', localService: true },
    ];
    assert.equal(pickReadAloudVoice(androidVoices)?.name, 'English United Kingdom');

    // Generic UK voice containing "Female" must not be rejected by "male" substring match
    const genericFemaleVoices = [
      { name: 'Daniel', lang: 'en-GB', localService: true },
      { name: 'UK Female', lang: 'en-GB', localService: true },
    ];
    assert.equal(pickReadAloudVoice(genericFemaleVoices)?.name, 'UK Female');

    // Error-before-start retry excludes the failed voice and picks the next UK female / en-GB option
    const onlineAndLocal = [
      { name: 'Google UK English Female', lang: 'en-GB', localService: false },
      { name: 'Martha', lang: 'en-GB', localService: true },
    ];
    const primary = pickReadAloudVoice(onlineAndLocal);
    assert.equal(primary?.name, 'Google UK English Female');
    const retry = pickReadAloudVoice(onlineAndLocal.filter((v) => v !== primary));
    assert.equal(retry?.name, 'Martha');

    // Falls back to pickNaturalistVoice when no non-male en-GB voice exists
    const maleOnly = [
      { name: 'Daniel', lang: 'en-GB', localService: true },
      { name: 'Samantha', lang: 'en-US', localService: true },
    ];
    assert.equal(pickReadAloudVoice(maleOnly)?.name, 'Daniel');
    assert.equal(pickReadAloudVoice([]), null);
  });

  it('avoids caching null before AudioContext or on transient errors, deduplicates fetches, and guards async major cues', async () => {
    const globalObj = globalThis as { window?: unknown; fetch?: unknown };
    const hadWindow = 'window' in globalObj;
    const prevWindow = globalObj.window;
    const prevFetch = globalObj.fetch;

    let readyCtx: AudioContext | null = null;
    let startedBuffers = 0;
    const noopParam = {
      value: 0,
      setValueAtTime: () => {},
      linearRampToValueAtTime: () => {},
      exponentialRampToValueAtTime: () => {},
      cancelScheduledValues: () => {},
    };
    const mockCtx = {
      currentTime: 0,
      destination: {},
      decodeAudioData: async () => ({ duration: 1.0 }) as AudioBuffer,
      createGain: () => ({ gain: { ...noopParam }, connect: () => {} }),
      createBufferSource: () => ({
        buffer: null as AudioBuffer | null,
        playbackRate: { value: 1 },
        onended: null as (() => void) | null,
        connect: () => {},
        start: () => {
          startedBuffers += 1;
        },
        stop: () => {},
      }),
    } as unknown as AudioContext;

    const fetchCalls: string[] = [];
    let fetchMode: 'transient503' | '404' | 'ok' | 'deferred' = 'transient503';
    let resolveDeferred: ((resp: Response) => void) | null = null;

    globalObj.window = {};
    globalObj.fetch = async (input: string) => {
      fetchCalls.push(input);
      if (fetchMode === 'transient503') {
        return { ok: false, status: 503, arrayBuffer: async () => new ArrayBuffer(0) } as Response;
      }
      if (fetchMode === '404') {
        return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) } as Response;
      }
      if (fetchMode === 'deferred') {
        return new Promise<Response>((resolve) => {
          resolveDeferred = resolve;
        });
      }
      return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) } as Response;
    };

    try {
      const narrator = new DocumentaryNarrator({ getAudioContext: () => readyCtx });

      // 1. Speaking before AudioContext is ready must not poison clipCache
      assert.equal(narrator.speak('launch_whale', false, 1), true);
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(fetchCalls.length, 0);

      // 2. Transient HTTP 503 must not poison clipCache
      readyCtx = mockCtx;
      narrator.resetTrip();
      fetchMode = 'transient503';
      assert.equal(narrator.speak('launch_whale', false, 1), true);
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(fetchCalls.length, 1);

      // 3. Subsequent retry with 200 OK succeeds and plays decoded AudioBuffer
      narrator.resetTrip();
      fetchMode = 'ok';
      assert.equal(narrator.speak('launch_whale', false, 1), true);
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(fetchCalls.length, 2);
      assert.equal(startedBuffers, 1);

      // 4. Permanent 404 IS cached so repeated playback does not re-fetch
      fetchMode = '404';
      assert.equal(narrator.speak('brinicle_ch0', false, 1), true);
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(fetchCalls.length, 3);
      narrator.resetTrip();
      assert.equal(narrator.speak('brinicle_ch0', false, 1), true);
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(fetchCalls.length, 3);

      // 5. Concurrent _loadClip calls for the same URL share one in-flight fetch
      fetchMode = 'deferred';
      const loader = (narrator as unknown as { _loadClip(p: string): Promise<AudioBuffer | null> });
      const p1 = loader._loadClip('audio/narration/shared_test.wav');
      const p2 = loader._loadClip('audio/narration/shared_test.wav');
      assert.equal(fetchCalls.length, 4);
      resolveDeferred!({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) } as Response);
      const [buf1, buf2] = await Promise.all([p1, p2]);
      assert.ok(buf1 && buf1 === buf2);

      // 6. In-flight async major cue blocks standard cues from preempting it before decode finishes
      narrator.resetTrip();
      fetchMode = 'deferred';
      assert.equal(narrator.speak('launch_seal', false, 1), true);
      assert.equal(narrator.speak('adapt_seal_bradycardia', false, 1), false);
      resolveDeferred!({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) } as Response);
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(startedBuffers, 2);
      assert.equal(narrator.isSpeaking, true);

      // 7. With deferIfBusy: true, a major transition waits for the active clip to finish naturally before playing
      const startedNodes: AudioBufferSourceNode[] = [];
      const prevCreateBufferSource = mockCtx.createBufferSource;
      mockCtx.createBufferSource = () => {
        const node = prevCreateBufferSource();
        const origStart = node.start;
        node.start = () => {
          origStart();
          startedNodes.push(node);
        };
        return node;
      };
      narrator.resetTrip();
      fetchMode = 'ok';
      assert.equal(narrator.speak('launch_whale', false, 1, { deferIfBusy: true }), true);
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(startedBuffers, 3);
      assert.equal(narrator.speak('hunt_whale_pelagic', false, 1, { deferIfBusy: true }), true);
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(startedBuffers, 3, 'Deferred major cue must not interrupt active clip');
      assert.equal(narrator.isBusy, true);
      startedNodes.at(-1)?.onended?.(new Event('ended'));
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(startedBuffers, 4, 'Deferred major cue plays immediately once active clip finishes');

      // Explicit stop() discards any pending deferred major cue
      assert.equal(narrator.speak('brinicle_ch1', false, 1, { deferIfBusy: true }), true);
      narrator.stop();
      assert.equal(narrator.isBusy, false);
    } finally {
      if (hadWindow) {
        globalObj.window = prevWindow;
      } else {
        delete globalObj.window;
      }
      globalObj.fetch = prevFetch;
    }
  });

  it('resumes narration after 2× fast-forward (restart) and after pause (same spot in the clip)', async () => {
    const globalObj = globalThis as { window?: unknown; fetch?: unknown };
    const hadWindow = 'window' in globalObj;
    const prevWindow = globalObj.window;
    const prevFetch = globalObj.fetch;

    const started: Array<{ clip: string; offset: number }> = [];
    let lastFetched = '';
    const noopParam = {
      value: 0,
      setValueAtTime: () => {},
      linearRampToValueAtTime: () => {},
      exponentialRampToValueAtTime: () => {},
      cancelScheduledValues: () => {},
    };
    const mockCtx = {
      currentTime: 0,
      destination: {},
      decodeAudioData: async () => ({ duration: 20, tag: lastFetched }) as unknown as AudioBuffer,
      createGain: () => ({ gain: { ...noopParam }, connect: () => {} }),
      createBufferSource: () => {
        const node = {
          buffer: null as (AudioBuffer & { tag?: string }) | null,
          playbackRate: { value: 1 },
          onended: null as (() => void) | null,
          connect: () => {},
          start: (_when?: number, offset?: number) => {
            started.push({ clip: node.buffer?.tag ?? '?', offset: offset ?? 0 });
          },
          stop: () => {},
        };
        return node;
      },
    } as unknown as AudioContext & { currentTime: number };

    globalObj.window = {};
    globalObj.fetch = async (input: string) => {
      lastFetched = input.split('/').pop() ?? input;
      return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) } as Response;
    };
    const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

    try {
      const narrator = new DocumentaryNarrator({ getAudioContext: () => mockCtx });
      // Read through a function so TypeScript doesn't narrow the getter after an `assert.equal(..., null)`
      const pendingResume = (): { cueId: string; offsetSec: number } | null => narrator.pendingResume;

      // 1. 1× → 2× mid-sentence → 0.5×: the interrupted line restarts from the beginning
      assert.equal(narrator.speak('brinicle_ch0', false, 1), true);
      await tick();
      mockCtx.currentTime = 4;
      narrator.suspend('fast_forward');
      assert.equal(narrator.isBusy, false, '2× silences narration');
      assert.equal(narrator.resumeInterrupted(false, 0.5), true);
      await tick();
      assert.deepEqual(started.at(-1), { clip: 'brinicle_ch0.wav', offset: 0 });
      assert.equal(narrator.resumeInterrupted(false, 1), false, 'Resume line is consumed once');

      // 2. A chapter line skipped while at 2× becomes the line to resume (latest wins), but only below 2× & unpaused
      narrator.suspend('fast_forward');
      assert.equal(narrator.speak('brinicle_ch1', false, 2), false);
      assert.equal(pendingResume()?.cueId, 'brinicle_ch1');
      assert.equal(narrator.resumeInterrupted(false, 2), false, 'Still at 2× → stay silent');
      assert.equal(narrator.resumeInterrupted(true, 1), false, 'Paused → wait');
      assert.equal(narrator.resumeInterrupted(false, 1), true);
      await tick();
      assert.equal(started.at(-1)?.clip, 'brinicle_ch1.wav');

      // 3. Pause 6 s into a clip → resume picks up from ~5.75 s (0.25 s lead-in), not from the start
      mockCtx.currentTime = 10;
      assert.equal(narrator.speak('brinicle_ch2', false, 1), true);
      await tick();
      mockCtx.currentTime = 16;
      narrator.suspend('pause');
      assert.equal(narrator.isSpeaking, false);
      assert.ok(Math.abs((pendingResume()?.offsetSec ?? 0) - 5.75) < 1e-6);
      assert.equal(narrator.resumeInterrupted(false, 1), true);
      await tick();
      assert.equal(started.at(-1)?.clip, 'brinicle_ch2.wav');
      assert.ok(Math.abs(started.at(-1)!.offset - 5.75) < 1e-6, 'Clip resumes mid-sentence');

      // 4. Pausing again tracks the accumulated position (5.75 s + 3 s played since resume)
      mockCtx.currentTime = 19;
      narrator.suspend('pause');
      assert.ok(Math.abs((pendingResume()?.offsetSec ?? 0) - 8.5) < 1e-6);
      narrator.resumeInterrupted(false, 1);
      await tick();

      // 5. A line that had essentially finished is not replayed after the pause
      mockCtx.currentTime = 19 + 11.5;
      narrator.suspend('pause');
      assert.equal(pendingResume(), null);

      // 6. A chapter line that fires while paused waits for resume
      assert.equal(narrator.speak('brinicle_ch3', true, 1), false);
      assert.equal(pendingResume()?.cueId, 'brinicle_ch3');

      // 7. Turning narration off or starting a new trip forgets the pending line
      narrator.resetTrip();
      assert.equal(narrator.resumeInterrupted(false, 1), false);
      assert.equal(narrator.speak('brinicle_ch3', false, 2), false);
      narrator.setEnabled(false);
      narrator.setEnabled(true);
      assert.equal(narrator.resumeInterrupted(false, 1), false);
    } finally {
      if (hadWindow) {
        globalObj.window = prevWindow;
      } else {
        delete globalObj.window;
      }
      globalObj.fetch = prevFetch;
    }
  });

  it('holds episode chapter boundaries cleanly until narration completes (with 8s safety cap)', () => {
    const boundaries: readonly [number, number, number] = [20, 42, 68];
    // 1. Mid-chapter passes dt through untouched even while narrator is busy
    const mid = clampEpisodeDtForNarration({
      elapsed: 12.0,
      duration: 90,
      dt: 0.1,
      chapterBoundariesSec: boundaries,
      narratorBusy: true,
      holdSec: 0,
      realDt: 0.1,
    });
    assert.equal(mid.holding, false);
    assert.equal(mid.effectiveDt, 0.1);

    // 2. Crossing 20 s boundary while speaking holds 20 ms shy of 20 s
    const hold = clampEpisodeDtForNarration({
      elapsed: 19.95,
      duration: 90,
      dt: 0.1,
      chapterBoundariesSec: boundaries,
      narratorBusy: true,
      holdSec: 0,
      realDt: 0.1,
    });
    assert.equal(hold.holding, true);
    assert.ok(Math.abs(19.95 + hold.effectiveDt - 19.98) < 1e-6);
    assert.equal(hold.nextHoldSec, 0.1);

    // 3. Once narrator finishes, boundary advances immediately
    const released = clampEpisodeDtForNarration({
      elapsed: 19.98,
      duration: 90,
      dt: 0.1,
      chapterBoundariesSec: boundaries,
      narratorBusy: false,
      holdSec: 2.5,
      realDt: 0.1,
    });
    assert.equal(released.holding, false);
    assert.equal(released.effectiveDt, 0.1);
    assert.equal(released.nextHoldSec, 0);

    // 4. Safety cap (8 s) prevents stalling if speech synthesis never fires onended
    const capped = clampEpisodeDtForNarration({
      elapsed: 19.98,
      duration: 90,
      dt: 0.1,
      chapterBoundariesSec: boundaries,
      narratorBusy: true,
      holdSec: EPISODE_BOUNDARY_HOLD_MAX_SEC,
      realDt: 0.1,
    });
    assert.equal(capped.holding, false);
    assert.equal(capped.effectiveDt, 0.1);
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

function makeHitTestState(overrides: Partial<SimulationState> = {}): SimulationState {
  const preyData = PREY_CATALOG[0]!;
  return {
    diver: 'whale',
    time: 10,
    phase: 'DESCENDING',
    phaseTimer: 2,
    diveElapsedMinutes: 1,
    cameraX: 0,
    cameraDepth: 280,
    pxPerMeter: 4.5,
    xrayMode: true,
    targetDepth: 600,
    maxDepthReached: 600,
    seafloorDepth: null,
    bathymetry: null,
    huntDuration: 6,
    huntDir: 1,
    repositionWaypoint: null,
    foragingStops: [],
    currentStopIndex: 0,
    caughtPreyThisTrip: [],
    diveTraceDepths: [0, 300],
    hoveredTarget: null,
    heroInspectZoom: 1,
    isSleepDive: false,
    sleepDepth: 15,
    episode: null,
    targetPreyData: preyData,
    triggeredMilestones: new Set(),
    spottedThisTrip: new Set(),
    breathCount: 3,
    breachSplashed: true,
    secondRecoverySpout: false,
    sonarTimer: 0,
    sonarLabel: 'Echolocation',
    whale: makeTestWhale({ x: 640, depth: 300, angle: 0, scale: 1 }),
    prey: null,
    creatures: [],
    sonarWaves: [],
    particles: [],
    popups: [],
    activeSpotlight: null,
    ...overrides,
  };
}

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

describe('Synchronized Phenomenon Spotlight Balloons (Idea 7)', () => {
  it('computes pop-in, plateau, fade-out, and exact expiry in computeSpotlightEnvelope()', () => {
    const start = computeSpotlightEnvelope(0, SPOTLIGHT_DURATION_SEC);
    assert.equal(start.opacity, 0);
    assert.ok(Math.abs(start.scale - 0.78) < 1e-6);
    assert.equal(start.remainingFrac, 1);

    const midIn = computeSpotlightEnvelope(0.14, SPOTLIGHT_DURATION_SEC);
    assert.ok(midIn.opacity > 0.5 && midIn.opacity < 1);
    assert.ok(midIn.scale > 0.78 && midIn.scale < 1);

    const plateau = computeSpotlightEnvelope(1.75, SPOTLIGHT_DURATION_SEC);
    assert.equal(plateau.opacity, 1);
    assert.equal(plateau.scale, 1);
    assert.ok(Math.abs(plateau.remainingFrac - 0.5) < 1e-6);

    const fadeOut = computeSpotlightEnvelope(3.31, SPOTLIGHT_DURATION_SEC);
    assert.ok(fadeOut.opacity > 0 && fadeOut.opacity < 1);
    assert.ok(fadeOut.scale >= 0.94 && fadeOut.scale < 1);

    const expired = computeSpotlightEnvelope(SPOTLIGHT_DURATION_SEC, SPOTLIGHT_DURATION_SEC);
    assert.equal(expired.opacity, 0);
    assert.equal(expired.remainingFrac, 0);
  });

  it('steps spotlight on wall-clock time, emits spotlight_expired, and enforces 2.5 s cooldown', () => {
    const state = makeHitTestState({ phase: 'DESCENDING' });
    const runtime = createSimRuntime(1);
    const ev: ReturnType<typeof stepSimulation> = [];

    const activated = triggerPhenomenonSpotlight(state, runtime, ev, {
      id: 'glide_mode_engaged',
      badgeText: 'Passive Glide',
      accent: '#4cffdc',
      radiusPx: 86,
      anchor: { kind: 'hero_part', part: 'body' },
      priority: 'normal',
      storyIcon: '🌊',
      storyPhase: 'GLIDE',
      storyTitle: 'Glide Mode',
      storyText: 'Freefalling!',
    });
    assert.equal(activated, true);
    assert.ok(state.activeSpotlight);
    assert.equal(ev[0]?.kind, 'story');
    if (ev[0]?.kind === 'story') {
      assert.equal(ev[0].spotlightAccent, '#4cffdc');
      assert.equal(ev[0].temporaryDurationSec, SPOTLIGHT_DURATION_SEC);
    }

    // Advance just short of 3.5 s: still active
    const midEvents = stepSpotlight(state, 3.4, runtime, { viewportWidth: 1280, viewportHeight: 800, pxPerMeter: 4.5 });
    assert.equal(midEvents.length, 0);
    assert.ok(state.activeSpotlight);

    // Cross 3.5 s boundary: expires and emits spotlight_expired with restoreMainStory
    const expEvents = stepSpotlight(state, 0.2, runtime, { viewportWidth: 1280, viewportHeight: 800, pxPerMeter: 4.5 });
    assert.equal(state.activeSpotlight, null);
    assert.deepEqual(expEvents, [{ kind: 'spotlight_expired', restoreMainStory: true }]);
    assert.equal(SPOTLIGHT_COOLDOWN_SEC, 2.5);
    assert.ok(Math.abs(runtime.spotlightCooldownSec - SPOTLIGHT_COOLDOWN_SEC) < 1e-6);

    // During 2.5 s cooldown, new spotlight queues instead of activating immediately
    const ev2: ReturnType<typeof stepSimulation> = [];
    const immediate = triggerPhenomenonSpotlight(state, runtime, ev2, {
      id: 'alveoli_sealed',
      badgeText: 'Alveoli Sealed',
      accent: '#7dd3fc',
      radiusPx: 68,
      anchor: { kind: 'hero_part', part: 'chest' },
      priority: 'normal',
      storyIcon: '🛡️',
      storyPhase: 'ALVEOLI',
      storyTitle: 'Alveoli Sealed',
      storyText: 'N₂ limited!',
    });
    assert.equal(immediate, false);
    assert.equal(state.activeSpotlight, null);
    assert.equal(state.triggeredMilestones.has('alveoli_sealed'), false);

    // Finishing the 2.5 s cooldown promotes the queued spotlight
    const promoEvents = stepSpotlight(state, SPOTLIGHT_COOLDOWN_SEC + 0.05, runtime, {
      viewportWidth: 1280,
      viewportHeight: 800,
      pxPerMeter: 4.5,
    });
    const promoted = (s: SimulationState) => s.activeSpotlight;
    assert.equal(promoted(state)?.id, 'alveoli_sealed');
    assert.equal(state.triggeredMilestones.has('alveoli_sealed'), true);
    assert.equal(promoEvents[0]?.kind, 'story');
  });

  it('prioritizes high-priority triggers in 1-slot queue and drops stale off-screen queued targets', () => {
    const icefishData = WILDLIFE_CATALOG.find((w) => w.kind === 'icefish')!;
    const offscreenIcefish: CreatureInstance = {
      uid: 77,
      data: icefishData,
      x: 5000,
      depth: 300,
      vx: 20,
      vy: 0,
      phase: 0,
      interacted: false,
      flashTimer: 0,
    };
    const state = makeHitTestState({
      phase: 'DESCENDING',
      cameraX: 0,
      cameraDepth: 300,
      creatures: [offscreenIcefish],
    });
    const runtime = createSimRuntime(1);
    const ev: ReturnType<typeof stepSimulation> = [];

    // Active normal spotlight
    triggerPhenomenonSpotlight(state, runtime, ev, {
      id: 'glide_mode_engaged',
      badgeText: 'Glide',
      accent: '#4cffdc',
      radiusPx: 86,
      anchor: { kind: 'hero_part', part: 'body' },
      priority: 'normal',
      storyIcon: '🌊',
      storyPhase: 'GLIDE',
      storyTitle: 'Glide',
      storyText: 'Glide',
    });

    // Queue normal physiology, then overwrite with high-priority off-screen icefish
    triggerPhenomenonSpotlight(state, runtime, ev, {
      id: 'thermocline_cross',
      badgeText: 'Thermocline',
      accent: '#60a5fa',
      radiusPx: 88,
      anchor: { kind: 'world', x: 640, depth: 230 },
      priority: 'normal',
      storyIcon: '🌡️',
      storyPhase: 'THERM',
      storyTitle: 'Therm',
      storyText: 'Therm',
    });
    triggerPhenomenonSpotlight(state, runtime, ev, {
      id: 'icefish_clear_blood',
      badgeText: 'Icefish',
      accent: '#bae6fd',
      radiusPx: 68,
      anchor: {
        kind: 'creature',
        creatureUid: 77,
        creatureId: icefishData.id,
        fallbackX: 5000,
        fallbackDepth: 300,
      },
      priority: 'high',
      storyIcon: '🧊',
      storyPhase: 'ICEFISH',
      storyTitle: 'Icefish',
      storyText: 'Clear blood',
    });
    assert.equal(runtime.pendingSpotlight?.id, 'icefish_clear_blood');

    // Expire active + wait out cooldown: off-screen icefish is dropped without consuming its milestone
    stepSpotlight(state, SPOTLIGHT_DURATION_SEC + 0.1, runtime, {
      viewportWidth: 1280,
      viewportHeight: 800,
      pxPerMeter: 4.5,
    });
    const promo = stepSpotlight(state, SPOTLIGHT_COOLDOWN_SEC + 0.1, runtime, {
      viewportWidth: 1280,
      viewportHeight: 800,
      pxPerMeter: 4.5,
    });
    assert.equal(promo.length, 0);
    assert.equal(state.activeSpotlight, null);
    assert.equal(state.triggeredMilestones.has('icefish_clear_blood'), false);
  });

  it('clears immediately on IDLE/SURFACING/COMPLETE, suppresses override in Episodes, and runs chapter_sync non-destructively', () => {
    const state = makeHitTestState({ phase: 'ASCENDING' });
    const runtime = createSimRuntime(1);
    const ev: ReturnType<typeof stepSimulation> = [];
    triggerPhenomenonSpotlight(state, runtime, ev, {
      id: 'boyle_bubbles',
      badgeText: 'Boyle Bubbles',
      accent: '#7dd3fc',
      radiusPx: 64,
      anchor: { kind: 'hero_part', part: 'head' },
      priority: 'high',
      storyIcon: '🫧',
      storyPhase: 'BOYLE',
      storyTitle: 'Boyle',
      storyText: 'Expand!',
    });
    assert.ok(state.activeSpotlight);

    state.phase = 'SURFACING';
    const clearEv = stepSpotlight(state, 0.016, runtime);
    assert.equal(state.activeSpotlight, null);
    assert.deepEqual(clearEv, [{ kind: 'spotlight_expired', restoreMainStory: false }]);

    // Rare Ocean Episode suppression for 'override' spotlights
    const epState = createEpisodeTripState('brinicle', 'seal');
    const epRuntime = createSimRuntime(2);
    const epEv: ReturnType<typeof stepSimulation> = [];
    const epTriggered = triggerPhenomenonSpotlight(epState, epRuntime, epEv, {
      id: 'icefish_clear_blood',
      badgeText: 'Icefish',
      accent: '#bae6fd',
      radiusPx: 68,
      anchor: { kind: 'hero_part', part: 'body' },
      priority: 'high',
      storyIcon: '🧊',
      storyPhase: 'ICEFISH',
      storyTitle: 'Icefish',
      storyText: 'Clear blood',
    });
    assert.equal(epTriggered, false);
    assert.equal(epState.activeSpotlight, null);

    // 'chapter_sync' spotlights activate during episodes, emit spotlight_sync (no story overwrite), and expire cleanly
    const syncTriggered = triggerPhenomenonSpotlight(epState, epRuntime, epEv, {
      id: 'brinicle_supercooled_brine',
      badgeText: '-6.2°C Supercooled Brine',
      accent: '#74f2ff',
      radiusPx: 76,
      anchor: { kind: 'episode_feature', episode: 'brinicle', featureKey: 'brinicle_supercooled_brine' },
      durationSec: 4.0,
      priority: 'high',
      storyMode: 'chapter_sync',
      category: 'episode',
      storyIcon: '',
      storyPhase: '',
      storyTitle: '',
      storyText: '',
    });
    assert.equal(syncTriggered, true);
    const activeEpSpotlight = (s: SimulationState) => s.activeSpotlight;
    assert.equal(activeEpSpotlight(epState)?.storyMode, 'chapter_sync');
    assert.deepEqual(epEv, [{ kind: 'spotlight_sync' }]);

    const syncExp = stepSpotlight(epState, 4.1, epRuntime);
    assert.equal(epState.activeSpotlight, null);
    assert.deepEqual(syncExp, [{ kind: 'spotlight_expired', restoreMainStory: false }]);
    assert.ok(Math.abs(epRuntime.spotlightCooldownSec - EPISODE_SPOTLIGHT_COOLDOWN_SEC) < 1e-6);
  });

  it('triggers the curated 10-phenomenon suite across realistic dive states (including mid-ascent Boyle & Narwhal skill priority)', () => {
    // 1. Mid-ascent Boyle bubbles on Sperm Whale
    const whaleAscent = createDiveTripState('whale', 'deep');
    whaleAscent.phase = 'ASCENDING';
    whaleAscent.isSleepDive = false;
    whaleAscent.whale.depth = 45;
    const rt1 = createSimRuntime(1);
    stepSimulation(whaleAscent, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, rt1);
    assert.equal(whaleAscent.activeSpotlight?.id, 'boyle_bubbles');
    assert.ok(whaleAscent.particles.length > 0);

    // 2. Thermocline cross + Myoglobin store (X-Ray ON)
    const sealDesc = createDiveTripState('seal', 'deep');
    sealDesc.phase = 'DESCENDING';
    sealDesc.targetDepth = 500;
    sealDesc.xrayMode = true;
    sealDesc.whale.depth = 228;
    sealDesc.whale.oxygen = 72;
    const rt2 = createSimRuntime(2);
    stepSimulation(sealDesc, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, rt2);
    assert.equal(sealDesc.activeSpotlight?.id, 'thermocline_cross');
    assert.ok(rt2.pendingSpotlight?.id === 'myoglobin_store' || sealDesc.triggeredMilestones.has('myoglobin_store'));

    // 3. Bioluminescent wake below 180 m during FORAGING (oxygen > 76 so myoglobin_store does not preempt)
    const whaleForage = createDiveTripState('whale', 'deep');
    whaleForage.phase = 'FORAGING';
    whaleForage.whale.depth = 320;
    whaleForage.whale.oxygen = 92;
    whaleForage.whale.swimFreq = 2.8;
    whaleForage.whale.glideFactor = 0;
    const rt3 = createSimRuntime(3);
    stepSimulation(whaleForage, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, rt3);
    assert.equal(whaleForage.activeSpotlight?.id, 'biolum_wake');

    // 3b. Descent physiology: glide_mode_engaged & alveoli_sealed
    const sealGlide = createDiveTripState('seal', 'deep');
    sealGlide.phase = 'DESCENDING';
    sealGlide.targetDepth = 500;
    sealGlide.whale.depth = 300;
    sealGlide.whale.oxygen = 92;
    sealGlide.whale.glideFactor = 0.9;
    sealGlide.whale.lungVolume = 0.5;
    stepSimulation(sealGlide, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, createSimRuntime(3));
    assert.equal(sealGlide.activeSpotlight?.id, 'glide_mode_engaged');

    const sealAlveoli = createDiveTripState('seal', 'deep');
    sealAlveoli.phase = 'DESCENDING';
    sealAlveoli.targetDepth = 500;
    sealAlveoli.whale.depth = 300;
    sealAlveoli.whale.oxygen = 92;
    sealAlveoli.whale.glideFactor = 0;
    sealAlveoli.whale.lungVolume = 0.16;
    stepSimulation(sealAlveoli, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, createSimRuntime(3));
    assert.equal(sealAlveoli.activeSpotlight?.id, 'alveoli_sealed');

    // 3c. Species skills for weddell (spleen), seal (vasoconstriction), and whale (spermaceti)
    const weddellSkill = createDiveTripState('weddell', 'typical');
    weddellSkill.phase = 'FORAGING';
    weddellSkill.whale.depth = 120;
    weddellSkill.whale.oxygen = 92;
    weddellSkill.whale.spleenContraction = 0.7;
    stepSimulation(weddellSkill, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, createSimRuntime(3));
    assert.equal(weddellSkill.activeSpotlight?.id, 'species_skill');
    assert.ok(weddellSkill.activeSpotlight?.badgeText.includes('Spleen'));

    const sealSkill = createDiveTripState('seal', 'typical');
    sealSkill.phase = 'FORAGING';
    sealSkill.whale.depth = 120;
    sealSkill.whale.oxygen = 92;
    sealSkill.whale.vasoconstriction = 0.85;
    stepSimulation(sealSkill, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, createSimRuntime(3));
    assert.equal(sealSkill.activeSpotlight?.id, 'species_skill');
    assert.ok(sealSkill.activeSpotlight?.badgeText.includes('Core-Only'));

    const whaleSkill = createDiveTripState('whale', 'typical');
    whaleSkill.phase = 'FORAGING';
    whaleSkill.whale.depth = 120;
    whaleSkill.whale.oxygen = 92;
    whaleSkill.whale.spermacetiCool = 0.85;
    stepSimulation(whaleSkill, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, createSimRuntime(3));
    assert.equal(whaleSkill.activeSpotlight?.id, 'species_skill');
    assert.ok(whaleSkill.activeSpotlight?.badgeText.includes('Spermaceti'));

    // 4. Wildlife uid-tracked triggers: Jellyfish burglar alarm, Icefish (X-Ray OFF copy), Whale coda
    const jellyData = WILDLIFE_CATALOG.find((w) => w.kind === 'jellyfish')!;
    const iceData = WILDLIFE_CATALOG.find((w) => w.kind === 'icefish')!;
    const codaWhaleData = WILDLIFE_CATALOG.find((w) => w.kind === 'sperm_whale')!;

    for (const [item, expectedId] of [
      [jellyData, 'burglar_alarm'],
      [iceData, 'icefish_clear_blood'],
      [codaWhaleData, 'whale_coda'],
    ] as const) {
      const testDepth = (item.minDepth + item.maxDepth) * 0.5;
      const s = createDiveTripState('whale', 'deep');
      s.phase = 'DESCENDING';
      s.targetDepth = testDepth + 200;
      s.xrayMode = false;
      s.whale.x = 640;
      s.whale.depth = testDepth;
      s.whale.oxygen = 92;
      s.creatures = [
        {
          uid: 42,
          data: item,
          x: 640,
          depth: testDepth + 16,
          vx: 0,
          vy: 0,
          phase: 0,
          interacted: false,
          flashTimer: 0,
        },
      ];
      const rt = createSimRuntime(4);
      stepSimulation(s, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, rt);
      assert.equal(s.activeSpotlight?.id, expectedId);
      assert.equal(s.activeSpotlight?.anchor.kind, 'creature');
      if (s.activeSpotlight?.anchor.kind === 'creature') {
        assert.equal(s.activeSpotlight.anchor.creatureUid, 42);
      }
      if (expectedId === 'icefish_clear_blood') {
        assert.ok(s.activeSpotlight?.storyText.includes('Toggle X-Ray'));
      }
    }

    // 5. Narwhal foraging prioritizes Tusk-Tap Stun over 5° Laser, while Sleep Dive uses 5° Laser fallback
    const narSleep = createDiveTripState('narwhal', 'sleep');
    narSleep.phase = 'DESCENDING';
    narSleep.isSleepDive = true;
    narSleep.sleepDepth = 12;
    narSleep.whale.depth = 6;
    const rtSleep = createSimRuntime(5);
    stepSimulation(narSleep, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, rtSleep);
    assert.equal(narSleep.activeSpotlight?.id, 'species_skill');
    assert.ok(narSleep.activeSpotlight?.badgeText.includes('5° Laser'));

    const narHunt = createDiveTripState('narwhal', 'typical');
    narHunt.phase = 'HUNTING';
    narHunt.huntDuration = 10;
    narHunt.phaseTimer = 6.0; // p = 0.60 -> triggers Tusk-Tap Stun!
    narHunt.whale.x = 640;
    narHunt.whale.depth = 300;
    if (narHunt.prey) {
      narHunt.prey.visible = true;
      narHunt.prey.x = 760;
      narHunt.prey.depth = 300;
    }
    const rtHunt = createSimRuntime(6);
    stepSimulation(narHunt, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, rtHunt);
    assert.equal(narHunt.activeSpotlight?.id, 'species_skill');
    assert.ok(narHunt.activeSpotlight?.badgeText.includes('Tusk-Tap'));
  });

  it('projects finite spotlight coordinates across all 4 divers and all 5 hero parts', () => {
    const parts = ['body', 'chest', 'head', 'tail', 'dorsal'] as const;
    for (const diver of DIVER_ORDER) {
      const hero = makeTestWhale({ x: 640, depth: 300, angle: 0.4, facing: -1, upsideDown: true });
      for (const part of parts) {
        const off = getDiverPartLocalOffset(diver, part);
        const pt = projectDiverPoint(hero, 640, 380, off.lx, off.ly);
        assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y));
      }
    }
  });
});

describe('Idea 8 Phase 2 Spotlights (All 8 Rare Episodes + 9 Diver Phenomena + Calm Pacing)', () => {
  it('resolves finite visible world coordinates for all 288 Rare Episode feature anchors', () => {
    const entries = Object.entries(EPISODE_SPOTLIGHT_KEYS_BY_EPISODE) as Array<
      [RareEpisodeId, readonly (typeof EPISODE_SPOTLIGHT_KEYS_BY_EPISODE)[RareEpisodeId][number][]]
    >;
    let totalKeys = 0;

    for (const [epId, keys] of entries) {
      assert.equal(keys.length, 12, `${epId} should define 12 spotlight anchors`);
      totalKeys += keys.length;
      const s = createEpisodeTripState(epId, 'whale');
      for (const key of keys) {
        const pos = resolveEpisodeFeatureWorldPos(s, epId, key);
        assert.equal(pos.visible, true, `${epId}:${key} should be visible`);
        assert.ok(Number.isFinite(pos.x) && Number.isFinite(pos.depth), `${epId}:${key} finite`);
      }
      // Mismatched episode returns visible: false
      const wrongEp: RareEpisodeId = epId === 'brinicle' ? 'dvm' : 'brinicle';
      assert.equal(resolveEpisodeFeatureWorldPos(s, wrongEp, keys[0]!).visible, false);
    }

    assert.equal(totalKeys, 288);
  });

  it('triggers chapter-synced spotlights across all 15 Rare Ocean Episodes without overriding story text and supports X-Ray OFF hints', () => {
    const episodeIds: readonly RareEpisodeId[] = [
      'brinicle',
      'hydrothermal',
      'whalefall',
      'dvm',
      'bubble_net',
      'orca_wave_wash',
      'brine_pool',
      'barreleye_thief',
      'thresher_whip',
      'blue_whale_gulp',
      'iguana_cold_dive',
      'swordfish_bullet_time',
      'gannet_plunge_dive',
      'cuttlefish_hypnosis',
      'mantis_shrimp_strike',
      'electric_ray_battery',
      'hammerhead_breath_hold',
      'sailfish_invisible_sword',
      'humboldt_squid_double_life',
    ];

    for (const epId of episodeIds) {
      const s = createEpisodeTripState(epId, 'whale');
      s.xrayMode = false;
      const rt = createSimRuntime(1);
      const seenSpotlightIds = new Set<string>();
      const seenStoryEvents: Array<{ title: string }> = [];
      const maxSteps = Math.ceil(((s.episode?.duration ?? 120) + 10) / 0.2);

      for (let i = 0; i < maxSteps; i++) {
        const simEv = stepSimulation(s, 0.2, { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.42 }, rt);
        const spEv = stepSpotlight(s, 0.2, rt, { viewportWidth: 1280, viewportHeight: 800, pxPerMeter: 4.5 });
        for (const ev of [...simEv, ...spEv]) {
          if (ev.kind === 'story') seenStoryEvents.push({ title: ev.title });
        }
        if (s.activeSpotlight) {
          assert.equal(s.activeSpotlight.storyMode, 'chapter_sync');
          seenSpotlightIds.add(s.activeSpotlight.id);
          if (s.activeSpotlight.id === 'bubblenet_baleen_sieve') {
            assert.ok(s.activeSpotlight.badgeText.includes('Press X'));
          }
        }
        if (s.phase === 'COMPLETE') break;
      }

      assert.equal(seenStoryEvents.length, 0, `${epId}: chapter_sync spotlights must not emit story overwrites`);
      assert.ok(seenSpotlightIds.size >= 10, `${epId} should trigger chapter-synced spotlights (got ${seenSpotlightIds.size})`);
    }

    // Brinicle ambient Icefish with X-Ray OFF yields 'Clear Blood • Press X'
    const brin = createEpisodeTripState('brinicle', 'weddell');
    brin.xrayMode = false;
    const iceItem = WILDLIFE_CATALOG.find((w) => w.kind === 'icefish')!;
    brin.creatures = [
      {
        uid: 91,
        data: iceItem,
        x: brin.whale.x,
        depth: brin.whale.depth + 8,
        vx: 0,
        vy: 0,
        phase: 0,
        interacted: false,
        flashTimer: 0,
      },
    ];
    const rtBrin = createSimRuntime(2);
    stepSimulation(brin, 0.05, { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.5 }, rtBrin);
    assert.equal(brin.activeSpotlight?.id, 'icefish_clear_blood');
    assert.equal(brin.activeSpotlight?.storyMode, 'chapter_sync');
    assert.ok(brin.activeSpotlight?.badgeText.includes('Press X'));
  });

  it('triggers all 9 new diver phenomena across realistic dive states', () => {
    const env = { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.1 };

    // 1. exhale_before_dive
    const exhale = createDiveTripState('seal', 'typical');
    exhale.phase = 'BREATHING';
    exhale.breathCount = 1;
    exhale.phaseTimer = 3.3;
    stepSimulation(exhale, 0.04, env, createSimRuntime(1));
    assert.equal(exhale.activeSpotlight?.id, 'exhale_before_dive');

    // 2. diving_bradycardia
    const brady = createDiveTripState('whale', 'deep');
    brady.phase = 'FORAGING';
    brady.whale.depth = 900;
    brady.whale.oxygen = 92;
    brady.whale.bpm = 13;
    brady.triggeredMilestones.add('biolum_wake');
    stepSimulation(brady, 0.04, env, createSimRuntime(2));
    assert.equal(brady.activeSpotlight?.id, 'diving_bradycardia');

    // 3. polar_temp_inversion
    const inv = createDiveTripState('whale', 'deep');
    inv.phase = 'DESCENDING';
    inv.targetDepth = 1200;
    inv.whale.depth = 655;
    inv.whale.oxygen = 92;
    inv.whale.bpm = 30;
    inv.whale.glideFactor = 0;
    inv.whale.lungVolume = 0.5;
    stepSimulation(inv, 0.04, env, createSimRuntime(3));
    assert.equal(inv.activeSpotlight?.id, 'polar_temp_inversion');

    // 4. sleep_adaptation (Narwhal half-brain)
    const sleep = createDiveTripState('narwhal', 'sleep');
    sleep.phase = 'SLEEPING';
    sleep.isSleepDive = true;
    sleep.phaseTimer = 1.6;
    stepSimulation(sleep, 0.04, env, createSimRuntime(4));
    assert.equal(sleep.activeSpotlight?.id, 'sleep_adaptation');
    assert.ok(sleep.activeSpotlight?.badgeText.includes('Half-Brain'));

    // 5. whisker_vortex (Elephant Seal)
    const whisk = createDiveTripState('seal', 'typical');
    whisk.phase = 'FORAGING';
    whisk.phaseTimer = 0.5;
    whisk.whale.depth = 120;
    whisk.whale.oxygen = 92;
    whisk.whale.bpm = 30;
    stepSimulation(whisk, 0.04, env, createSimRuntime(5));
    assert.equal(whisk.activeSpotlight?.id, 'whisker_vortex');

    // 6 & 7. dragonfish_sniper & lanternfish_counter_illum
    const dragItem = WILDLIFE_CATALOG.find((w) => w.kind === 'dragonfish')!;
    const lantItem = WILDLIFE_CATALOG.find((w) => w.kind === 'lanternfish')!;
    for (const [item, expected] of [
      [dragItem, 'dragonfish_sniper'],
      [lantItem, 'lanternfish_counter_illum'],
    ] as const) {
      const s = createDiveTripState('whale', 'deep');
      s.phase = 'FORAGING';
      s.whale.x = 640;
      s.whale.depth = 400;
      s.whale.oxygen = 92;
      s.whale.bpm = 30;
      s.triggeredMilestones.add('biolum_wake');
      s.creatures = [
        {
          uid: 55,
          data: item,
          x: 640,
          depth: 405,
          vx: 0,
          vy: 0,
          phase: 0,
          interacted: false,
          flashTimer: 0,
        },
      ];
      stepSimulation(s, 0.04, env, createSimRuntime(6));
      assert.equal(s.activeSpotlight?.id, expected);
    }

    // 8. prey_capture_evasion (Narwhal Suction Slurp)
    const cap = createDiveTripState('narwhal', 'typical');
    cap.phase = 'HUNTING';
    cap.huntDuration = 10;
    cap.phaseTimer = 7.8; // p = 0.78 -> stage2 capture!
    cap.whale.x = 640;
    cap.whale.depth = 200;
    cap.whale.oxygen = 92;
    cap.whale.bpm = 30;
    if (cap.prey) {
      cap.prey.visible = true;
      cap.prey.inked = false;
      cap.prey.x = 690;
      cap.prey.depth = 200;
    }
    stepSimulation(cap, 0.04, env, createSimRuntime(7));
    assert.equal(cap.activeSpotlight?.id, 'prey_capture_evasion');

    // 9. acoustic_buzz_trill (Weddell Laser Trill)
    const trill = createDiveTripState('weddell', 'typical');
    trill.phase = 'DESCENDING';
    trill.targetDepth = 400;
    trill.whale.depth = 120;
    trill.whale.oxygen = 92;
    trill.whale.bpm = 30;
    trill.sonarTimer = 0;
    stepSimulation(trill, 0.04, env, createSimRuntime(8));
    assert.equal(trill.activeSpotlight?.id, 'acoustic_buzz_trill');
  });

  it('enforces max 4 physiology spotlights per dive phase and deterministic per-trip rotation variety', () => {
    const s = createDiveTripState('whale', 'deep');
    s.phase = 'DESCENDING';
    const rt = createSimRuntime(1);
    const ev: ReturnType<typeof stepSimulation> = [];

    const makePhysSpec = (
      id:
        | 'glide_mode_engaged'
        | 'alveoli_sealed'
        | 'thermocline_cross'
        | 'polar_temp_inversion'
        | 'diving_bradycardia',
    ) => ({
      id,
      badgeText: id,
      accent: '#38e8ff',
      radiusPx: 72,
      anchor: { kind: 'hero_part' as const, part: 'body' as const },
      priority: 'normal' as const,
      category: 'physiology' as const,
      storyIcon: '🔬',
      storyPhase: 'PHYSIOLOGY',
      storyTitle: id,
      storyText: id,
    });

    for (const id of [
      'glide_mode_engaged',
      'alveoli_sealed',
      'thermocline_cross',
      'polar_temp_inversion',
    ] as const) {
      assert.equal(triggerPhenomenonSpotlight(s, rt, ev, makePhysSpec(id)), true);
      stepSpotlight(s, SPOTLIGHT_DURATION_SEC + 0.1, rt);
      stepSpotlight(s, SPOTLIGHT_COOLDOWN_SEC + 0.1, rt);
    }

    // 5th physiology spotlight in the same DESCENDING phase is capped by MAX_PHYSIOLOGY_SPOTLIGHTS_PER_PHASE
    assert.equal(MAX_PHYSIOLOGY_SPOTLIGHTS_PER_PHASE, 4);
    assert.equal(triggerPhenomenonSpotlight(s, rt, ev, makePhysSpec('diving_bradycardia')), false);
    assert.equal(s.activeSpotlight, null);

    // Phase change resets eligibility for the new phase
    s.phase = 'FORAGING';
    assert.equal(triggerPhenomenonSpotlight(s, rt, ev, makePhysSpec('diving_bradycardia')), true);

    // Deterministic seeded rotation produces distinct subsets across seeds
    const makeLcg = (seed: number) => {
      let x = seed >>> 0;
      return () => {
        x = (1664525 * x + 1013904223) >>> 0;
        return x / 0x100000000;
      };
    };
    const setA = selectTripPhysiologySpotlights(makeLcg(11), 6);
    const setA2 = selectTripPhysiologySpotlights(makeLcg(11), 6);
    const setB = selectTripPhysiologySpotlights(makeLcg(999), 6);
    assert.equal(setA.size, 6);
    assert.deepEqual([...setA], [...setA2]);
    assert.ok(PHYSIOLOGY_SPOTLIGHT_IDS.every((id) => typeof id === 'string'));
    assert.notDeepEqual([...setA].sort(), [...setB].sort());

    const rtReset = createSimRuntime(1);
    resetSimRuntime(rtReset, 2, makeLcg(11));
    assert.equal(rtReset.physiologySpotlightPool?.size, 6);
  });

  it('resolves Replay targets to replay the active episode from start or start a fresh active-diver dive', () => {
    const episodeIds: readonly RareEpisodeId[] = [
      'brinicle',
      'hydrothermal',
      'whalefall',
      'dvm',
      'bubble_net',
      'orca_wave_wash',
    ];
    for (const epId of episodeIds) {
      assert.deepEqual(resolveReplayMode(epId), {
        mode: epId,
        allowSurpriseEpisode: false,
      });
    }
    assert.deepEqual(resolveReplayMode(null), {
      mode: 'typical',
      allowSurpriseEpisode: false,
    });
    assert.deepEqual(resolveReplayMode(null, 'deep'), {
      mode: 'deep',
      allowSurpriseEpisode: false,
    });
    assert.deepEqual(resolveReplayMode(null, 'sleep'), {
      mode: 'sleep',
      allowSurpriseEpisode: false,
    });
  });

  it('waits for all narration, spotlights, popups, and sonar waves to settle plus a 2 s quiet pause before triple chime', () => {
    assert.equal(COMPLETE_CHIME_QUIET_DELAY_SEC, 2.0);

    // Holds and keeps quiet timer at 0 while narrator or scene activity is active
    let st = stepCompleteChimeWait({
      pending: true,
      quietSec: 0,
      realDt: 1.0,
      isComplete: true,
      narratorBusy: true,
      hasSpotlight: false,
      hasPopups: false,
      hasSonarWaves: false,
    });
    assert.deepEqual(st, { pending: true, quietSec: 0, shouldPlay: false });

    // Accumulates quiet time once clear, then resets if a popup/spotlight/wave appears
    st = stepCompleteChimeWait({
      pending: st.pending,
      quietSec: st.quietSec,
      realDt: 1.4,
      isComplete: true,
      narratorBusy: false,
      hasSpotlight: false,
      hasPopups: false,
      hasSonarWaves: false,
    });
    assert.equal(st.shouldPlay, false);
    assert.ok(Math.abs(st.quietSec - 1.4) < 1e-6);

    st = stepCompleteChimeWait({
      pending: st.pending,
      quietSec: st.quietSec,
      realDt: 0.2,
      isComplete: true,
      narratorBusy: false,
      hasSpotlight: false,
      hasPopups: true,
      hasSonarWaves: false,
    });
    assert.deepEqual(st, { pending: true, quietSec: 0, shouldPlay: false });

    // Requires full 2.0 s of continuous quiet before signaling shouldPlay
    st = stepCompleteChimeWait({
      pending: st.pending,
      quietSec: st.quietSec,
      realDt: 1.9,
      isComplete: true,
      narratorBusy: false,
      hasSpotlight: false,
      hasPopups: false,
      hasSonarWaves: false,
    });
    assert.equal(st.shouldPlay, false);

    st = stepCompleteChimeWait({
      pending: st.pending,
      quietSec: st.quietSec,
      realDt: 0.15,
      isComplete: true,
      narratorBusy: false,
      hasSpotlight: false,
      hasPopups: false,
      hasSonarWaves: false,
    });
    assert.deepEqual(st, { pending: false, quietSec: 0, shouldPlay: true });

    // Cancels cleanly when a new trip leaves COMPLETE
    const canceled = stepCompleteChimeWait({
      pending: true,
      quietSec: 1.5,
      realDt: 0.6,
      isComplete: false,
      narratorBusy: false,
      hasSpotlight: false,
      hasPopups: false,
      hasSonarWaves: false,
    });
    assert.deepEqual(canceled, { pending: false, quietSec: 0, shouldPlay: false });
  });

  it('computes accurate environmental telemetry snapshots across all 6 Rare Ocean Episodes', () => {
    const opts = { rng: () => 0.25 };

    const brinicle = createEpisodeTripState('brinicle', 'weddell', opts);
    assert.ok(brinicle.episode && brinicle.episode.kind === 'brinicle');
    brinicle.episode.tipDepth = 48.4;
    brinicle.episode.localTempC = -6.2;
    assert.deepEqual(getEpisodeTelemetry(brinicle.episode), {
      depthM: 48,
      pressureAtm: 6,
      tempText: '-6.2°C',
      showEnvStrip: true,
    });

    const hydro = createEpisodeTripState('hydrothermal', 'seal', opts);
    assert.ok(hydro.episode && hydro.episode.kind === 'hydrothermal');
    hydro.episode.seafloorDepth = 2400;
    hydro.episode.pressureAtm = 241;
    hydro.episode.localTempC = 380;
    assert.deepEqual(getEpisodeTelemetry(hydro.episode), {
      depthM: 2400,
      pressureAtm: 241,
      tempText: '380°C',
      showEnvStrip: true,
    });

    const whalefall = createEpisodeTripState('whalefall', 'whale', opts);
    assert.ok(whalefall.episode && whalefall.episode.kind === 'whalefall');
    whalefall.episode.carcassDepth = 1120;
    whalefall.episode.localTempC = 1.1;
    assert.deepEqual(getEpisodeTelemetry(whalefall.episode), {
      depthM: 1120,
      pressureAtm: 113,
      tempText: '1.1°C',
      showEnvStrip: true,
    });

    const dvm = createEpisodeTripState('dvm', 'whale', opts);
    assert.ok(dvm.episode && dvm.episode.kind === 'dvm');
    dvm.episode.isolumeDepthM = 340;
    dvm.episode.localTempC = -0.4;
    assert.deepEqual(getEpisodeTelemetry(dvm.episode), {
      depthM: 340,
      pressureAtm: 35,
      tempText: '-0.4°C',
      showEnvStrip: true,
    });

    const bubbleNet = createEpisodeTripState('bubble_net', 'whale', opts);
    assert.ok(bubbleNet.episode && bubbleNet.episode.kind === 'bubble_net');
    bubbleNet.episode.leadWhaleDepthM = 52;
    bubbleNet.episode.localTempC = -1.1;
    assert.deepEqual(getEpisodeTelemetry(bubbleNet.episode), {
      depthM: 52,
      pressureAtm: 6,
      tempText: '-1.1°C',
      showEnvStrip: true,
    });

    const waveWash = createEpisodeTripState('orca_wave_wash', 'weddell', opts);
    assert.ok(waveWash.episode && waveWash.episode.kind === 'orca_wave_wash');
    waveWash.episode.pod[0]!.z = -12.3;
    waveWash.episode.localTempC = -1.8;
    assert.deepEqual(getEpisodeTelemetry(waveWash.episode), {
      depthM: 12,
      pressureAtm: 2,
      tempText: '-1.8°C',
      showEnvStrip: false,
    });

    const brinePool = createEpisodeTripState('brine_pool', 'whale', opts);
    assert.ok(brinePool.episode && brinePool.episode.kind === 'brine_pool');
    brinePool.episode.localTempC = 12.0;
    assert.deepEqual(getEpisodeTelemetry(brinePool.episode), {
      depthM: 1800,
      pressureAtm: 181,
      tempText: '12.0°C',
      showEnvStrip: true,
    });

    const barreleye = createEpisodeTripState('barreleye_thief', 'whale', opts);
    assert.ok(barreleye.episode && barreleye.episode.kind === 'barreleye_thief');
    assert.deepEqual(getEpisodeTelemetry(barreleye.episode), {
      depthM: 720,
      pressureAtm: 73,
      tempText: '4.5°C',
      showEnvStrip: true,
    });
  });

  it('models Episode 7 Abyssal Brine Pool "Salt Beats Heat" density, halocline bounce, eel toxic recoil, and rim crab retreat', () => {
    // 1. First-principles "Salt Beats Heat": warm 12°C 165 PSU brine is ~101 kg/m³ denser than cold 2.2°C 35 PSU seawater
    const rhoSeawater = computeBrineDensityKgM3(35, 2.2, 1800);
    const rhoBrine = computeBrineDensityKgM3(165, 12.0, 1800);
    assert.ok(rhoBrine - rhoSeawater > 95 && rhoBrine - rhoSeawater < 110);

    // 2. Reduced-gravity internal wave tapers cleanly to 0 at shoreline and oscillates inside basin
    assert.equal(computeHaloclineWaveOffsetPx(235, 1.0, 0.5, 235), 0);
    assert.equal(computeHaloclineWaveOffsetPx(-260, 1.0, 0.5, 235), 0);
    const midWave = computeHaloclineWaveOffsetPx(30, 0.4, 0.8, 235);
    assert.ok(Number.isFinite(midWave) && Math.abs(midWave) > 0.1);

    // 3. Step through all 96s verifying Ch 2 buoyancy bounce, Ch 3 eel toxic spasm + recoil, and rim crab retreat
    const ep = createBrinePoolState(700, 1806);
    assert.equal(EPISODE_CATALOG.brine_pool.id, 'brine_pool');
    assert.ok(ep.reducedGravityMps2 > 0.8 && ep.reducedGravityMps2 < 1.2);

    let sawBounce = false;
    let sawSpasm = false;
    let sawRecoil = false;
    let sawSharkShock = false;
    let sawSquidShock = false;
    let maxCrabRetreat = 0;

    for (let i = 0; i < 960; i++) {
      const res = stepBrinePoolEpisode(ep, 0.1);
      if (res.bounceEvent) sawBounce = true;
      if (res.eelRecoilEvent) sawRecoil = true;
      if (res.predatorShockEvent === 'shark') sawSharkShock = true;
      if (res.predatorShockEvent === 'squid') sawSquidShock = true;
      if (ep.eels.some((e) => e.phase === 'spasm' && e.shockLevel === 1)) sawSpasm = true;
      for (const crab of ep.rimCrabs) {
        maxCrabRetreat = Math.max(maxCrabRetreat, crab.retreatProgress);
      }
    }

    assert.equal(ep.completed, true);
    assert.equal(sawBounce, true, 'Expected Ch 2 carcass to bounce on halocline');
    assert.equal(sawSpasm, true, 'Expected Ch 3 cutthroat eel to enter toxic spasm inside anoxic brine');
    assert.equal(sawRecoil, true, 'Expected Ch 3 cutthroat eel to recoil back above halocline');
    assert.equal(sawSharkShock, true, 'Expected Ch 1 patrolling sixgill/sleeper shark to graze brine and jolt upward');
    assert.equal(sawSquidShock, true, 'Expected Ch 2 curious deep-sea squid to dip head-foot tentacles and rocket away');
    assert.ok(maxCrabRetreat > 0.25, `Expected rim crabs to step back from lapping brine waves (got ${maxCrabRetreat})`);
    // Floating carcass stays buoyed on the halocline rather than sinking to seafloorDepth (1806 m)
    const carcass = ep.floaters[0]!;
    assert.equal(carcass.bounced, true);
    assert.ok(
      Math.abs(carcass.depthM - ep.haloclineDepthM) < 1.0,
      `Expected bounced carcass to float near halocline (${ep.haloclineDepthM} m), got ${carcass.depthM} m`
    );
  });

  it('models Episode 8 Deep-Sea Barreleye Fish optical attenuation, gimbal 90° -> 0° -> 90° rotation, snare, snatch, and dome deflection', () => {
    // 1. 475 nm downwelling blue skylight decays monotonically with depth
    const light100 = computeBlueAttenuation(100);
    const light700 = computeBlueAttenuation(700);
    assert.ok(light100 > light700 && light700 > 0 && light700 < 1e-6);

    // 2. Step through 96 s verifying Ch 2 snare, Ch 3 gimbal forward rotation, prey snatch, dome deflection, and Ch 4 reset
    const ep = createBarreleyeState(700, 700);
    assert.equal(EPISODE_CATALOG.barreleye_thief.id, 'barreleye_thief');
    assert.equal(ep.eyePitchDeg, 90);
    assert.ok(getEpisodeFeatureFact('barreleye_thief', 'barreleye_dome').name.includes('Skull Dome'));
    assert.ok(getEpisodeFeatureFact('barreleye_thief', 'barreleye_eyes').name.includes('Tubular Eyes'));

    let sawSnare = false;
    let sawSnatch = false;
    let sawDeflect = false;
    let minEyePitchDeg = 90;
    let maxBodyPitchDeg = 0;

    for (let i = 0; i < Math.round(ep.duration * 10) + 5; i++) {
      const res = stepBarreleyeEpisode(ep, 0.1);
      if (res.snareEvent) sawSnare = true;
      if (res.snatchEvent) sawSnatch = true;
      if (res.deflectEvent) sawDeflect = true;
      minEyePitchDeg = Math.min(minEyePitchDeg, ep.eyePitchDeg);
      maxBodyPitchDeg = Math.max(maxBodyPitchDeg, ep.bodyPitchDeg);
    }

    assert.equal(ep.completed, true);
    assert.equal(sawSnare, true, 'Expected Ch 2 copepod snare event');
    assert.equal(sawSnatch, true, 'Expected Ch 3 copepod snatch event');
    assert.equal(sawDeflect, true, 'Expected Ch 3 nematocyst dome deflection event');
    assert.equal(ep.preyEaten, true);
    assert.ok(minEyePitchDeg <= 20, `Expected gimbal eyes to swivel forward <= 20°, got ${minEyePitchDeg}°`);
    assert.ok(maxBodyPitchDeg >= 38, `Expected nose-up pitch >= 38°, got ${maxBodyPitchDeg}°`);
    assert.equal(ep.eyePitchDeg, 90, 'Expected Ch 4 eyes to reset back to 90° upward scan');
    assert.equal(ep.bodyPitchDeg, 0, 'Expected Ch 4 body pitch to level back to 0°');
  });

  it('models Episode 9 Pelagic Thresher Shark with field-measured tail speed (Oliver et al. 2013), 1.0× full-speed whip, and 0.25× parametric slow-mo replay', () => {
    // 1. Plain dynamic pressure at the fastest filmed slap (21.8 m/s) is ~2.4 atm, below 3.2 atm ambient at 22 m
    assert.ok(Math.abs(computeTipDynamicPressureAtm(21.8) - 2.4) <= 0.1, `q at 21.8 m/s, got ${computeTipDynamicPressureAtm(21.8)}`);
    assert.ok(computeTipDynamicPressureAtm(5) < 0.2);

    // 2. Parametric strike evaluator peaks at the fastest filmed slap (21.8 m/s ≈ 78 km/h), never the old 26 m/s figure
    const sMid = evaluateThresherStrike(0.38);
    const sPost = evaluateThresherStrike(0.65);
    assert.ok(sMid.tipSpeedMps >= 20 && sMid.tipSpeedMps <= 22.5, `Expected peak 20–22.5 m/s, got ${sMid.tipSpeedMps}`);
    assert.ok(sMid.tipSpeedKmh <= 81, `Expected peak ≤ 81 km/h, got ${sMid.tipSpeedKmh}`);
    assert.ok(sPost.cavitationAlpha > 0.5 && sPost.scatterAmt > 0.8);
    for (let u = 0; u <= 1.0001; u += 0.01) {
      assert.ok(evaluateThresherStrike(u).tipSpeedMps <= 21.8 + 1e-9, `tip speed above 21.8 m/s at u=${u.toFixed(2)}`);
    }

    // 3. Step through full 90 s episode verifying Ch 3a full-speed crack -> rewind -> Ch 3b 0.25× slow-mo boom -> Ch 4 harvest
    const ep = createThresherWhipState(700, 22);
    assert.equal(EPISODE_CATALOG.thresher_whip.id, 'thresher_whip');
    assert.equal(ep.baseDepthM, 22);
    assert.ok(getEpisodeFeatureFact('thresher_whip', 'thresher_tail').name.includes('Scythe'));
    assert.ok(getEpisodeFeatureFact('thresher_whip', 'thresher_cavitation').name.includes('Bubble'));

    let sawCrack = false;
    let sawRewindStarted = false;
    let sawSlowMoReplay = false;
    let sawSlowMoBoom = false;
    let sawRewind = false;
    let maxTipKmh = 0;
    const snapshots = new Map<number, { x: number; depth: number; pitch: number }>();
    let minDepth = Infinity;
    let maxDepth = -Infinity;

    for (let i = 0; i < 900; i++) {
      const res = stepThresherWhipEpisode(ep, 0.1);
      minDepth = Math.min(minDepth, ep.sharkDepthM);
      maxDepth = Math.max(maxDepth, ep.sharkDepthM);
      if (res.fullSpeedCrackEvent) sawCrack = true;
      if (res.rewindStarted) sawRewindStarted = true;
      if (res.slowMoBoomEvent) sawSlowMoBoom = true;
      if (ep.replayActive) sawSlowMoReplay = true;
      if (ep.ch3Beat === 'rewind') sawRewind = true;
      maxTipKmh = Math.max(maxTipKmh, ep.tipSpeedKmh);
      snapshots.set(Math.round(ep.elapsed * 10), {
        x: ep.sharkXM,
        depth: ep.sharkDepthM,
        pitch: ep.sharkPitchRad,
      });
    }

    // Verify smooth C0 continuity across chapter boundaries (20 s, 42 s, 68 s)
    for (const boundaryTenths of [200, 420, 680]) {
      const before = snapshots.get(boundaryTenths - 1)!;
      const after = snapshots.get(boundaryTenths + 1)!;
      assert.ok(Math.abs(after.x - before.x) < 0.08, `Expected smooth sharkXM across t=${boundaryTenths / 10}s`);
      assert.ok(Math.abs(after.depth - before.depth) < 0.08, `Expected smooth depth across t=${boundaryTenths / 10}s`);
      assert.ok(Math.abs(after.pitch - before.pitch) < 0.08, `Expected smooth pitch across t=${boundaryTenths / 10}s`);
    }

    assert.equal(ep.completed, true);
    assert.equal(sawCrack, true, 'Expected Ch 3a full-speed whip-crack event');
    assert.equal(sawRewind, true, 'Expected brief rewind beat before slow-mo replay');
    assert.equal(sawRewindStarted, true, 'Expected rewindStarted transition signal');
    assert.equal(sawSlowMoReplay, true, 'Expected Ch 3b 0.25× slow-mo replay active window');
    assert.equal(sawSlowMoBoom, true, 'Expected Ch 3b slow-mo sub-bass boom event');
    assert.ok(maxTipKmh >= 75 && maxTipKmh <= 81, `Expected max tip speed ≈ 78 km/h, got ${maxTipKmh}`);
    assert.equal(ep.harvestedCount, 6, 'Expected all 6 stunned sardines harvested by Ch 4 end');
    // True depth stays inside the 10–25 m filming band and close to the 22 m stage (no ±7.5 m pixel artefact)
    assert.ok(minDepth >= 21 && maxDepth <= 23, `Expected shark depth within 21–23 m, got ${minDepth}–${maxDepth}`);
  });

  it('draws Episode 9 at true scale through the close-up lens', () => {
    // Shark : sardine ≈ 3.1 m : 11.6 cm ≈ 27 (Oliver et al. 2013)
    const ratio = THRESHER_SHARK_TL_M / THRESHER_SARDINE_LEN_M;
    assert.ok(ratio >= 24 && ratio <= 30, `Expected shark/sardine ≈ 27, got ${ratio.toFixed(1)}`);

    // Desktop: shark ≈ 38% of the viewport width; mobile: ≤ 55% and the stage still fits
    const desk = computeThresherLens(1280, 800);
    assert.ok(Math.abs((THRESHER_SHARK_TL_M * desk.pxPerM) / 1280 - 0.38) < 0.005, 'desktop shark ≈ 38% of width');
    const mob = computeThresherLens(390, 844);
    const mobFrac = (THRESHER_SHARK_TL_M * mob.pxPerM) / 390;
    assert.ok(mobFrac <= 0.55 && mobFrac >= 0.35, `mobile shark fraction ${mobFrac.toFixed(2)}`);

    // Shark, tail tip (with the renderer's ±0.12 rad ambient sway) and ball stay on screen for the whole 90 s
    for (const [w, h] of [[1280, 800], [390, 844], [768, 1024], [1920, 1080]] as const) {
      const ep = createThresherWhipState(w * 0.56, 22, w, h);
      for (let i = 0; i < 900; i++) {
        stepThresherWhipEpisode(ep, 0.1);
        for (const sway of [-0.12, 0, 0.12]) {
          const lay = computeThresherScreenLayout(ep, sway);
          const at = `${w}×${h}, t=${ep.elapsed.toFixed(1)} s, sway=${sway}`;
          assert.ok(lay.tipX >= 0 && lay.tipX <= w, `tail tip x=${lay.tipX.toFixed(0)} off screen at ${at}`);
          assert.ok(lay.tipY >= 0 && lay.tipY <= h, `tail tip y=${lay.tipY.toFixed(0)} off screen at ${at}`);
          assert.ok(lay.sharkX >= 0 && lay.sharkX <= w && lay.sharkY >= 0 && lay.sharkY <= h, `shark off screen at ${at}`);
          assert.ok(lay.ballX - lay.ballRadiusPx >= -1 && lay.ballX + lay.ballRadiusPx <= w + 1, `ball off screen at ${at}`);
        }
      }
    }

    // The strike visibly reaches the stunned fish: the tip ends its whip inside the ball
    const strike = computeThresherStrikeTipStageM(0.46);
    const dist = Math.hypot(strike.xM - THRESHER_BALL_STAGE_M.xM, strike.yM - THRESHER_BALL_STAGE_M.yM);
    assert.ok(dist <= THRESHER_BALL_STAGE_M.compressedRadiusM, `strike zone ${dist.toFixed(2)} m from ball centre`);
  });

  it('keeps refuted thresher claims out of every on-screen string', () => {
    const strings: string[] = [
      EPISODE_CATALOG.thresher_whip.scienceHook,
      EPISODE_CATALOG.thresher_whip.featureFact.desc,
      ...(['thresher_tail', 'thresher_cavitation', 'thresher_pectorals', 'thresher_baitball'] as const).flatMap((k) => {
        const f = getEpisodeFeatureFact('thresher_whip', k);
        return [f.name, f.depthLabel, f.desc, f.interaction];
      }),
      NARRATION_CUES.thresher_whip_ch0.text,
      NARRATION_CUES.thresher_whip_ch2.text,
      ...EPISODE_SPOTLIGHT_BEATS.filter((b) => b.episode === 'thresher_whip').flatMap((b) => [b.badgeText, b.xrayOffBadgeText ?? '']),
    ];
    for (const text of strings) {
      assert.ok(
        !/94 km\/h|>\s?90 km|past 90|ninety|26 m\/s|without (even )?touching|without direct contact|60\+/i.test(text),
        `Refuted claim in: ${text}`
      );
    }
  });

  it('keeps refuted thresher claims out of every source file that feeds on-screen copy', () => {
    // Story cards (app.ts), chat starters (chatContext.ts), popups & badges (simEngine.ts), narration (content.ts),
    // fact cards (episodes.ts) and canvas labels (render/episodes.ts) are scanned as source text.
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
    const episodeFiles = fs
      .readdirSync(path.join(root, 'ts/episodes'))
      .filter((f) => f.endsWith('.ts'))
      .sort()
      .map((f) => `ts/episodes/${f}`);
    // Non-vacuous: the 24 per-episode files plus shared/storyClock/progress + 3 dispatchers must all be scanned.
    assert.ok(episodeFiles.length >= 30, `claims scan read only ${episodeFiles.length} ts/episodes/*.ts files`);
    const simFiles = fs
      .readdirSync(path.join(root, 'ts/sim'))
      .filter((f) => f.endsWith('.ts'))
      .sort()
      .map((f) => `ts/sim/${f}`);
    assert.ok(simFiles.length >= 9, `claims scan read only ${simFiles.length} ts/sim/*.ts files`);
    const pelagicRenderFiles = fs
      .readdirSync(path.join(root, 'ts/render/episodes/pelagicHunters'))
      .filter((f) => f.endsWith('.ts'))
      .sort()
      .map((f) => `ts/render/episodes/pelagicHunters/${f}`);
    assert.ok(pelagicRenderFiles.length >= 4, `claims scan read only ${pelagicRenderFiles.length} ts/render/episodes/pelagicHunters/*.ts files`);
    const files = ['ts/app.ts', 'ts/ui/episodeChapterStory.ts', 'ts/chatContext.ts', 'ts/simEngine.ts', ...simFiles, 'ts/content.ts', 'ts/episodeData.ts', 'ts/episodeFeatureFacts.ts', 'ts/episodes.ts', ...episodeFiles, 'ts/render/episodes.ts', 'ts/render/episodes/pelagicHunters.ts', ...pelagicRenderFiles];
    const refuted = /94 km\/h|>\s?90 km\/h|past 90 km|ninety kilometers|~26 m\/s|without (even )?touching|without direct contact|cavitation shockwave|herding 60\+|60\+ (silver )?sardines/i;
    for (const rel of files) {
      const src = fs.readFileSync(path.join(root, rel), 'utf8');
      const m = src.match(refuted);
      assert.equal(m, null, `Refuted thresher claim "${m?.[0]}" found in ${rel}`);
    }
  });

  it('hit-tests the thresher tail, pectoral fin, bubble plume and bait ball through the close-up lens', () => {
    const VW = 1280;
    const VH = 800;
    const state = createEpisodeTripState('thresher_whip', 'seal', { viewportWidth: VW });
    const ep = state.episode;
    assert.ok(ep && ep.kind === 'thresher_whip');
    ep.sceneWidthPx = VW;
    ep.sceneHeightPx = VH;

    // Ch 1 (t = 5 s): tail tip, pectoral fin, ball
    stepThresherWhipEpisode(ep, 5);
    let lay = computeThresherScreenLayout(ep);
    const L = lay.sharkScale;
    assert.deepEqual(hitTestScene(state, lay.tipX, lay.tipY, VW, VH), { kind: 'episode_feature', featureId: 'thresher_tail' });
    assert.deepEqual(
      hitTestScene(state, lay.sharkX + 10 * L * ep.sharkFacing, lay.sharkY + 30 * L, VW, VH),
      { kind: 'episode_feature', featureId: 'thresher_pectorals' }
    );
    assert.deepEqual(hitTestScene(state, lay.ballX, lay.ballY, VW, VH), { kind: 'episode_feature', featureId: 'thresher_baitball' });
    // The bubble plume is not clickable before the strike
    assert.notDeepEqual(hitTestScene(state, lay.bubbleX, lay.bubbleY, VW, VH), { kind: 'episode_feature', featureId: 'thresher_cavitation' });

    // Ch 3 slow-mo (u ≈ 0.6): bubble plume is live and clickable
    stepThresherWhipEpisode(ep, 57.7 - ep.elapsed);
    assert.ok(ep.cavitationAlpha > 0.05);
    lay = computeThresherScreenLayout(ep);
    assert.deepEqual(hitTestScene(state, lay.bubbleX, lay.bubbleY, VW, VH), { kind: 'episode_feature', featureId: 'thresher_cavitation' });
  });
});

describe('Rare Episode 11 — Blue Whale: The Biggest Gulp on Earth', () => {
  it('models engulfment mass, quadratic parachute drag, and an opening jaw that balloons the pouch', () => {
    assert.equal(computeEngulfedWaterTonnes(0), 0);
    assert.equal(computeEngulfedWaterTonnes(1), 83, 'Full lunge ≈ 1.1 × 75 t body mass');
    assert.equal(computeEngulfedWaterTonnes(2), 83, 'Progress is clamped to 1');

    // v(t) = v0 / (1 + k v0 t): 4 m/s slows below 1 m/s within ~7 s, and drag never reverses motion
    assert.equal(computeParachuteSpeedMps(4, 0.2, 0), 4);
    assert.ok(computeParachuteSpeedMps(4, 0.2, 7) < 1);
    assert.ok(computeParachuteSpeedMps(4, 0.2, 100) > 0);

    const closed = computeBlueWhaleJawGeometry(0, 0);
    const open = computeBlueWhaleJawGeometry(1, 1);
    assert.ok(open.jawTip.y > closed.jawTip.y + 0.15, 'Lower jaw should swing down when open');
    assert.ok(open.pouchCtrl.y > closed.pouchCtrl.y + 0.3, 'Pouch should balloon downward when inflated');
    assert.ok(open.gapeRad > 1.2 && open.gapeRad < 1.45, 'Full gape should be roughly 70–80°');
  });

  it('rams the mouth through the swarm: parachute coasting distance and a frozen mouth sweep band', () => {
    // x(t) = ln(1 + k v0 t) / k: a 4 m/s lunge still coasts ~9–11 m while braking
    assert.equal(computeParachuteDistanceM(4, 0.2, 0), 0);
    const d7 = computeParachuteDistanceM(4, 0.2, 7);
    assert.ok(d7 > 9 && d7 < 10, `Expected ~9.4 m coast, got ${d7}`);

    const ep = createBlueWhaleGulpState(720);
    for (let i = 0; i < 490; i++) stepBlueWhaleGulpEpisode(ep, 0.1); // story t = 44 s (real 49 s)
    assert.ok(Math.abs(ep.sweepEndX - ep.sweepStartX) < 0.5, 'No sweep before engulfment');
    assert.ok(ep.bowWave > 0.5, 'Bow wave ahead of the fast, open mouth');
    assert.ok(ep.apertureBottomDepthM > ep.apertureTopDepthM + 10, 'Wide-open aperture spans >10 m of depth');
    for (let i = 0; i < 100; i++) stepBlueWhaleGulpEpisode(ep, 0.1); // story t = 54 s (real 59 s)
    const swept = ep.sweepEndX - ep.sweepStartX;
    assert.ok(swept > ep.bodyLengthPx * 0.4, 'Mouth overtakes ~0.44 body lengths of swarm');
    for (let i = 0; i < 200; i++) stepBlueWhaleGulpEpisode(ep, 0.1); // story t = 74 s (real 79 s)
    assert.equal(ep.sweepEndX - ep.sweepStartX, swept, 'Sweep is frozen once the jaw closes');
    assert.equal(ep.bowWave, 0);
  });

  it('runs the 96 s, 4-chapter arc: glide, lunge, gulp & filter, then 2 bpm ascent and spout', () => {
    const ep = createBlueWhaleGulpState(720);
    assert.equal(EPISODE_CATALOG.blue_whale_gulp.id, 'blue_whale_gulp');
    assert.equal(EPISODE_CATALOG.blue_whale_gulp.location.lat, 34.1);
    assert.deepEqual(EPISODE_CATALOG.blue_whale_gulp.chapterBoundariesSec, [24, 49, 75]);
    assert.ok(getEpisodeFeatureFact('blue_whale_gulp', 'bluewhale_pouch').name.includes('Pouch'));
    assert.ok(getEpisodeFeatureFact('blue_whale_gulp', 'bluewhale_heart').desc.includes('2 beats'));
    assert.equal(getEpisodeHazard(ep), null);

    const chapters: number[] = [];
    let whoosh = 0;
    let gulp = 0;
    let spout = 0;
    let beats = 0;
    let maxSpeed = 0;
    let minLungeSpeed = Infinity;
    let maxPouch = 0;
    let maxGape = 0;
    let minBpm = Infinity;
    let maxBpm = 0;
    let prev = { x: ep.whaleX, depth: ep.whaleDepthM, pitch: ep.pitchRad };

    for (let i = 0; i < 1020; i++) {
      const res = stepBlueWhaleGulpEpisode(ep, 0.1);
      if (res.chapterChanged) chapters.push(res.chapter);
      if (res.lungeWhooshEvent) whoosh++;
      if (res.gulpEvent) gulp++;
      if (res.spoutEvent) spout++;
      if (res.heartbeatEvent) beats++;
      maxSpeed = Math.max(maxSpeed, ep.speedMps);
      if (ep.elapsed > 55 && ep.elapsed < 59) minLungeSpeed = Math.min(minLungeSpeed, ep.speedMps);
      maxPouch = Math.max(maxPouch, ep.pouchInflation);
      maxGape = Math.max(maxGape, ep.gape);
      minBpm = Math.min(minBpm, ep.heartBpm);
      maxBpm = Math.max(maxBpm, ep.heartBpm);

      // Smooth motion: no teleporting between 0.1 s frames
      assert.ok(Math.abs(ep.whaleX - prev.x) < 25, `whaleX jumped at t=${ep.elapsed.toFixed(1)}`);
      assert.ok(Math.abs(ep.whaleDepthM - prev.depth) < 2, `depth jumped at t=${ep.elapsed.toFixed(1)}`);
      assert.ok(Math.abs(ep.pitchRad - prev.pitch) < 0.05, `pitch jumped at t=${ep.elapsed.toFixed(1)}`);
      prev = { x: ep.whaleX, depth: ep.whaleDepthM, pitch: ep.pitchRad };

      if (Math.abs(ep.elapsed - 65) < 0.05) {
        assert.ok(ep.filterProgress > 0.2 && ep.filterProgress < 1, 'Baleen filtering mid-way at 65 s');
        assert.ok(ep.engulfedWaterT >= 80, 'Full gulp recorded by 65 s');
      }
    }

    assert.deepEqual(chapters, [1, 2, 3]);
    assert.equal(ep.completed, true);
    assert.equal(whoosh, 1);
    assert.equal(gulp, 1);
    assert.equal(spout, 1);
    assert.ok(beats >= 5, `Expected audible heartbeats, got ${beats}`);
    assert.ok(maxSpeed >= 3.9, 'Lunge reaches ~4 m/s');
    assert.ok(minLungeSpeed < 1, 'Parachute brake slows the whale below 1 m/s');
    assert.ok(maxPouch > 0.95 && maxGape > 0.95);
    assert.equal(minBpm, 2);
    assert.ok(maxBpm >= 28, 'Heart races at the surface');
    assert.ok(ep.whaleDepthM < 8 && Math.abs(ep.pitchRad) < 0.01, 'Ends level at the surface');
    assert.ok(ep.localTempC > 14, 'Surface water is warmer than the krill layer');
  });

  it('places its California Current pin in a shared atlas cluster with the Monterey Barreleye', () => {
    const loc = EPISODE_CATALOG.blue_whale_gulp.location;
    const bar = EPISODE_CATALOG.barreleye_thief.location;
    assert.equal(classifyAtlasCluster(loc.lat, loc.lon), 'california_current');
    assert.equal(classifyAtlasCluster(bar.lat, bar.lon), 'california_current');
    assert.equal(classifyAtlasCluster(EPISODE_CATALOG.thresher_whip.location.lat, EPISODE_CATALOG.thresher_whip.location.lon), null);
  });
});

describe('Rare Episode 12 — Galápagos Marine Iguana: The Sun-Powered Cold-Current Diver', () => {
  it('models basking, Newtonian cooling in the 17°C current, and a ~2× faster warm-up', () => {
    const tIn = IGUANA_ENTER_WATER_SEC;
    const tOut = IGUANA_EXIT_WATER_SEC;
    assert.ok(Math.abs(computeIguanaBodyTempC(0) - 28) < 1e-9, 'Starts the morning cold (~28°C)');
    const charged = computeIguanaBodyTempC(tIn - 0.01);
    assert.ok(charged > 36.5 && charged < 37, `Charges to ~36.7°C, got ${charged}`);

    // Monotonic cooling toward (never below) the water temperature
    let prev = computeIguanaBodyTempC(tIn);
    for (let t = tIn + 1; t < tOut; t += 1) {
      const T = computeIguanaBodyTempC(t);
      assert.ok(T < prev && T > IGUANA_WATER_TEMP_C, `Cools monotonically at t=${t}`);
      prev = T;
    }
    const atTurnBack = computeIguanaBodyTempC(66.5);
    assert.ok(Math.abs(atTurnBack - IGUANA_TURN_BACK_TEMP_C) < 0.6, `Reaches the 27°C turn-back line ~66 s, got ${atTurnBack}`);

    const tAtExit = computeIguanaBodyTempC(tOut);
    const coolRate = (charged - tAtExit) / (tOut - tIn);
    const warmEnd = computeIguanaBodyTempC(96);
    const warmRate = (warmEnd - tAtExit) / (96 - tOut);
    assert.ok(charged - tAtExit > 9 && charged - tAtExit < 12, 'Loses close to 10°C on the dive');
    const ratio = warmRate / coolRate;
    assert.ok(ratio > 1.6 && ratio < 2.4, `Warms about twice as fast as it cools (ratio ${ratio.toFixed(2)})`);
    assert.ok(Math.abs(computeIguanaBodyTempC(tOut + 1e-6) - tAtExit) < 0.01, 'Temperature is continuous at haul-out');

    // Bradycardia: underwater heart rate is about half the land rate at the same temperature
    assert.equal(computeIguanaHeartBpm(30, true) * 2, computeIguanaHeartBpm(30, false));
    assert.ok(computeIguanaHeartBpm(36, false) > computeIguanaHeartBpm(28, false), 'Warmer = faster heart');
  });

  it('builds a lava shore above water and an algae reef ~4 m down', () => {
    assert.ok(computeIguanaGroundDepthM(0.1) < 0, 'Basking shelf is above the waterline');
    assert.ok(Math.abs(computeIguanaGroundDepthM(IGUANA_SHORE_XF)) < 0.05, 'Shore crosses the surface at IGUANA_SHORE_XF');
    const reef = computeIguanaGroundDepthM(IGUANA_GRAZE_XF);
    assert.ok(reef > 3.5 && reef < 4.5, `Grazing reef sits ~4 m deep, got ${reef}`);
    assert.equal(iguanaSceneDepthToWorld(4.5, 4.5, 56), 56, 'Scene metres map to global world depth by zoom ratio');
  });

  it('runs the 102 s arc smoothly (96 s storyboard): bask, plunge, graze, turn back, haul out, and sneeze once each', () => {
    const ep = createIguanaColdDiveState(720);
    assert.equal(EPISODE_CATALOG.iguana_cold_dive.id, 'iguana_cold_dive');
    assert.deepEqual(EPISODE_CATALOG.iguana_cold_dive.chapterBoundariesSec, [25, 51, 76]);
    assert.ok(getEpisodeFeatureFact('iguana_cold_dive', 'iguana_salt_gland').desc.includes('sneezes'));
    assert.ok(getEpisodeFeatureFact('iguana_cold_dive', 'iguana_body').desc.includes('twice as fast'));
    assert.equal(getEpisodeHazard(ep), null);
    assert.equal(ep.pose, 'bask');
    assert.equal(ep.submerged, false);

    const chapters: number[] = [];
    const counts = { splash: 0, turnBack: 0, hauledOut: 0, sneeze: 0, beats: 0 };
    let maxDepth = 0;
    let minWetBpm = Infinity;
    let prev = { x: ep.iguanaX, depth: ep.iguanaDepthM, pitch: ep.pitchRad };
    const poses = new Set<string>();

    for (let i = 0; i < 1030; i++) {
      const res = stepIguanaColdDiveEpisode(ep, 0.1);
      if (res.chapterChanged) chapters.push(res.chapter);
      if (res.splashEvent) counts.splash++;
      if (res.turnBackEvent) counts.turnBack++;
      if (res.hauledOutEvent) counts.hauledOut++;
      if (res.sneezeEvent) counts.sneeze++;
      if (res.heartbeatEvent) counts.beats++;
      poses.add(ep.pose);
      maxDepth = Math.max(maxDepth, ep.iguanaDepthM);
      if (ep.submerged) minWetBpm = Math.min(minWetBpm, ep.heartBpm);

      assert.ok(Math.abs(ep.iguanaX - prev.x) < 30, `x jumped at t=${ep.elapsed.toFixed(1)}`);
      assert.ok(Math.abs(ep.iguanaDepthM - prev.depth) < 0.6, `depth jumped at t=${ep.elapsed.toFixed(1)}`);
      assert.ok(Math.abs(ep.pitchRad - prev.pitch) < 0.5, `pitch jumped at t=${ep.elapsed.toFixed(1)}`);
      prev = { x: ep.iguanaX, depth: ep.iguanaDepthM, pitch: ep.pitchRad };

      if (Math.abs(ep.storyTimeSec - 57) < 0.05) {
        assert.equal(ep.pose, 'grip');
        assert.ok(ep.submerged && ep.grazeProgress > 0.3 && ep.grazeProgress < 0.8, 'Grazing mid-way at 57 s');
        assert.ok(ep.saltGland > 0.4, 'Salt gland filling while grazing');
        assert.ok(ep.dirScale === 1, 'Faces the algae while grazing');
      }
      if (Math.abs(ep.storyTimeSec - 72) < 0.05) {
        assert.equal(ep.dirScale, -1, 'Turned around to swim home');
      }
      if (Math.abs(ep.storyTimeSec - 88.5) < 0.05) {
        assert.ok(ep.sneezeAgeSec > 0.5 && ep.sneezeAgeSec < 1, 'Sneeze spray in flight');
        assert.ok(ep.saltGland < 0.3, 'Salt gland emptied by the sneeze');
      }
    }

    assert.deepEqual(chapters, [1, 2, 3]);
    assert.equal(ep.completed, true);
    assert.deepEqual({ ...counts, beats: 0 }, { splash: 1, turnBack: 1, hauledOut: 1, sneeze: 1, beats: 0 });
    assert.ok(counts.beats > 30, `Heart keeps beating, got ${counts.beats}`);
    assert.deepEqual([...poses].sort(), ['bask', 'grip', 'swim', 'walk']);
    assert.ok(maxDepth > 3 && maxDepth < 5, `Dives to ~4 m, got ${maxDepth}`);
    assert.ok(minWetBpm < 25, 'Heart slows underwater');
    assert.equal(ep.submerged, false, 'Ends back on the lava');
    assert.equal(ep.dirScale, 1, 'Faces the sea for the sneeze');
    assert.ok(ep.saltCrust > 0.95, 'Salt wig fully formed');
    assert.ok(ep.bodyTempC > 33, 'Warmed back up by the end');
  });

  it('keeps every spotlight anchor on screen and places a standalone Galápagos atlas pin', () => {
    const s = createEpisodeTripState('iguana_cold_dive', 'seal', { viewportWidth: 1280 });
    assert.equal(s.cameraDepth, 0);
    const runtime = createSimRuntime(1, () => 0.5);
    const env = { viewportWidth: 1280, viewportHeight: 800, pxPerMeter: 4.5, rng: () => 0.5 };
    for (let i = 0; i < 1030; i++) {
      stepSimulation(s, 0.1, env, runtime);
      if (i % 40 !== 0) continue;
      for (const key of EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.iguana_cold_dive) {
        const pos = resolveEpisodeFeatureWorldPos(s, 'iguana_cold_dive', key);
        const sx = pos.x - s.cameraX;
        const sy = 800 * 0.44 + (pos.depth - s.cameraDepth) * 4.5;
        assert.ok(sx > 0 && sx < 1280 && sy > 0 && sy < 800, `${key} off screen at t=${s.episode?.elapsed}`);
      }
    }
    const loc = EPISODE_CATALOG.iguana_cold_dive.location;
    assert.ok(Math.abs(loc.lat) < 1 && loc.lon < -90 && loc.lon > -92, 'Pinned at Fernandina, Galápagos');
    assert.equal(classifyAtlasCluster(loc.lat, loc.lon), null);
    const tel = getEpisodeTelemetry(s.episode!);
    assert.ok(tel.pressureAtm >= 1 && tel.pressureAtm < 1.6);
  });
});

describe('Rare Episode 13 — Swordfish: Bullet-Time at Midnight', () => {
  it('models the warm-eye physics: 28 → 9°C water, eyes ~+12°C at depth, ~10× more snapshots', () => {
    assert.ok(Math.abs(computeSwordfishWaterTempC(0) - 28) < 1e-9, 'Gulf Stream surface ~28°C');
    const deepWater = computeSwordfishWaterTempC(SWORDFISH_HUNT_DEPTH_M);
    assert.ok(deepWater > 9 && deepWater < 9.6, `~9°C at 500 m, got ${deepWater}`);
    const deepEye = computeSwordfishEyeTempC(SWORDFISH_HUNT_DEPTH_M);
    const lift = deepEye - deepWater;
    assert.ok(lift > 11 && lift < 13, `Eye/brain ~+12°C above the water at depth, got ${lift}`);
    assert.ok(computeSwordfishEyeTempC(0) - computeSwordfishWaterTempC(0) < 3, 'Heater barely needed in warm surface water');
    const ratio = computeSwordfishSnapshotsPerSec(deepEye) / computeSwordfishSnapshotsPerSec(deepWater);
    assert.ok(ratio > 8 && ratio <= 11, `Warm eye ≈ 10× more motion snapshots, got ${ratio.toFixed(2)}`);
    assert.ok(computeSwordfishSnapshotsPerSec(30) <= 40, 'Snapshot rate is capped');
  });

  it('warps time only during bullet-time and switches vision modes on cue', () => {
    assert.equal(computeSwordfishSceneTime(40), 40);
    assert.ok(Math.abs(computeSwordfishSceneTime(SWORDFISH_BULLET_SEC + 10) - (SWORDFISH_BULLET_SEC + 3)) < 1e-9, '0.3× slow motion');
    const atStrike = computeSwordfishSceneTime(SWORDFISH_STRIKE_SEC);
    assert.ok(Math.abs(computeSwordfishSceneTime(SWORDFISH_STRIKE_SEC + 5) - (atStrike + 5)) < 1e-9, 'Normal speed after the strike');
    for (let t = 0; t < 96; t += 0.5) {
      assert.ok(computeSwordfishSceneTime(t + 0.5) > computeSwordfishSceneTime(t), 'Scene time is monotonic');
    }
    assert.equal(computeSwordfishVisionMode(30), 'normal');
    assert.equal(computeSwordfishVisionMode(50), 'cold_eye');
    assert.equal(computeSwordfishVisionMode(65), 'bullet_time');
    assert.equal(computeSwordfishVisionMode(80), 'normal');
    assert.equal(swordfishSceneDepthToWorld(510, 500, 4.5, 18), 40, 'Scene metres map to world depth around the tracking camera');
  });

  it('stretches the 96 s storyboard per chapter (30/28/24/26 s) so the animation outlasts the narration', () => {
    assert.deepEqual(EPISODE_CATALOG.swordfish_bullet_time.chapterBoundariesSec, [30, 58, 82]);
    assert.equal(createSwordfishBulletTimeState(720, 1280).duration, 108);
    const pairs: [number, number][] = [[0, 0], [30, 24], [58, 48], [82, 72], [108, 98]];
    for (const [real, story] of pairs) {
      assert.ok(Math.abs(computeSwordfishStoryTime(real) - story) < 1e-9, `story(${real}) = ${story}`);
      assert.ok(Math.abs(swordfishStoryToElapsed(story) - real) < 1e-9, `elapsed(${story}) = ${real}`);
    }
    let prev = -1;
    for (let t = 0; t <= 108; t += 0.25) {
      const st = computeSwordfishStoryTime(t);
      assert.ok(st > prev, 'Story clock is strictly increasing');
      assert.ok(Math.abs(swordfishStoryToElapsed(st) - t) < 1e-9, 'Round-trips');
      prev = st;
    }
    // Bullet-time (Ch 3) keeps its tuned 1:1 real-time pacing
    assert.ok(Math.abs(computeSwordfishStoryTime(70) - computeSwordfishStoryTime(60) - 10) < 1e-9);
  });

  it('runs the 108 s arc smoothly: dive, heater, cold eye, bullet-time lock, slash and gulp once each', () => {
    const ep = createSwordfishBulletTimeState(720, 1280);
    assert.equal(EPISODE_CATALOG.swordfish_bullet_time.id, 'swordfish_bullet_time');
    assert.ok(getEpisodeFeatureFact('swordfish_bullet_time', 'swordfish_heater').desc.includes('heat'));
    assert.ok(getEpisodeFeatureFact('swordfish_bullet_time', 'swordfish_eye').desc.includes('ten times'));
    assert.equal(getEpisodeHazard(ep), null);
    assert.equal(ep.squid.length, 14);
    assert.ok(ep.fishDepthM < 5, 'Starts near the sunrise surface');

    const chapters: number[] = [];
    const counts = { dive: 0, coldEye: 0, bullet: 0, lock: 0, slash: 0, gulp: 0 };
    let maxDepth = 0;
    let prev = { x: ep.fishX, depth: ep.fishDepthM, pitch: ep.pitchRad };
    const modes = new Set<string>();

    for (let i = 0; i < 1090; i++) {
      const res = stepSwordfishBulletTimeEpisode(ep, 0.1);
      if (res.chapterChanged) chapters.push(res.chapter);
      if (res.diveEvent) counts.dive++;
      if (res.coldEyeEvent) counts.coldEye++;
      if (res.bulletEvent) counts.bullet++;
      if (res.lockEvent) counts.lock++;
      if (res.slashEvent) counts.slash++;
      if (res.gulpEvent) counts.gulp++;
      modes.add(ep.visionMode);
      maxDepth = Math.max(maxDepth, ep.fishDepthM);

      // Beat checks below are on the 96 s story clock
      const t = ep.storyTimeSec;
      assert.ok(Math.abs(ep.fishX - prev.x) < 40, `x jumped at t=${t.toFixed(1)}`);
      assert.ok(Math.abs(ep.pitchRad - prev.pitch) < 0.35, `pitch jumped at t=${t.toFixed(1)}`);
      // The dive is fast (time-compressed) but continuous: < 45 m per 0.1 s step
      assert.ok(Math.abs(ep.fishDepthM - prev.depth) < 45, `depth jumped at t=${t.toFixed(1)}`);
      assert.ok(ep.eyeTempC >= ep.waterTempC, 'Eye never colder than the water');
      prev = { x: ep.fishX, depth: ep.fishDepthM, pitch: ep.pitchRad };

      if (Math.abs(t - 12) < 0.05) assert.ok(ep.pitchRad > 0.4, 'Nose-down during the dive');
      if (Math.abs(t - 40) < 0.05) {
        assert.ok(ep.eyeTempC - ep.bodyTempC > 10, 'Warm eyes, cold body in Ch 2');
        assert.ok(ep.lightPct < 0.01, 'As dark as midnight at 500 m');
      }
      if (Math.abs(t - 53) < 0.05) assert.equal(ep.snapshotsPerSec, 4);
      if (Math.abs(t - 66) < 0.05) {
        assert.ok(ep.bulletAmt > 0.99 && ep.lockAmt > 0.99, 'Bullet-time on and locked');
        assert.ok(ep.snapshotsPerSec > 30);
      }
      if (Math.abs(t - 75.6) < 0.05) assert.ok(Math.abs(ep.bladeYawRad) > 0.1, 'Bill swinging sideways at contact');
      if (Math.abs(t - 60) < 0.05) assert.equal(ep.phaseLabel, 'Bullet-Time Vision');
      if (Math.abs(t - 66) < 0.05) assert.equal(ep.phaseLabel, 'Bullet-Time: Target Locked');
      if (Math.abs(t - 76) < 0.05) assert.equal(ep.phaseLabel, 'The Sword Strike');
      if (Math.abs(t - 78) < 0.05) {
        assert.equal(ep.phaseLabel, 'Swallowed Whole');
        assert.ok(ep.squid[0]!.stunned && !ep.squid[0]!.eaten, 'Target squid stunned, not yet eaten');
        assert.ok(ep.squid.filter((q) => q.stunned).length === 3, 'Three squid stunned');
      }
    }

    assert.deepEqual(chapters, [1, 2, 3]);
    assert.equal(ep.completed, true);
    assert.deepEqual(counts, { dive: 1, coldEye: 1, bullet: 1, lock: 1, slash: 1, gulp: 1 });
    assert.deepEqual([...modes].sort(), ['bullet_time', 'cold_eye', 'normal']);
    assert.ok(maxDepth > 495 && maxDepth < 510, `Hunts at ~500 m, got ${maxDepth}`);
    assert.ok(ep.squid[0]!.eaten && ep.squid[0]!.alpha === 0, 'Target swallowed');
    assert.equal(ep.bladeYawRad, 0);
  });

  it('brings the bill tip through the target squid and the mouth to it at the gulp', () => {
    for (const width of [1280, 820, 375]) {
      const ep = createSwordfishBulletTimeState(width * 0.56, width);
      const layout = { sceneWidthPx: ep.sceneWidthPx, bodyLengthPx: ep.bodyLengthPx, scenePxPerM: ep.scenePxPerM };
      stepSwordfishBulletTimeEpisode(ep, swordfishStoryToElapsed(SWORDFISH_HIT_SEC));
      const target = evaluateSwordfishSquid(0, SWORDFISH_HIT_SEC, layout);
      const missPx = Math.hypot(ep.billTipX - target.x, (ep.billTipDepthM - target.depthM) * ep.scenePxPerM);
      assert.ok(missPx < ep.bodyLengthPx * 0.2, `w=${width}: bill tip passes the target (miss ${missPx.toFixed(0)} px)`);
      stepSwordfishBulletTimeEpisode(ep, SWORDFISH_GULP_SEC - SWORDFISH_HIT_SEC - 0.01);
      const q = ep.squid[0]!;
      const mouthX = ep.fishX + 0.215 * ep.bodyLengthPx * Math.cos(ep.pitchRad);
      assert.ok(Math.abs(mouthX - q.x) < ep.bodyLengthPx * 0.08, `w=${width}: mouth reaches the stunned squid`);
      assert.ok(ep.fishX + 0.5 * ep.bodyLengthPx > 0 && ep.fishX - 0.55 * ep.bodyLengthPx > -ep.bodyLengthPx * 0.1, 'Fish stays on screen');
    }
  });

  it('keeps every spotlight anchor on screen and joins the Brine Pool in the Gulf & Florida atlas cluster', () => {
    const s = createEpisodeTripState('swordfish_bullet_time', 'seal', { viewportWidth: 1280 });
    assert.equal(s.cameraDepth, 0);
    const runtime = createSimRuntime(1, () => 0.5);
    const env = { viewportWidth: 1280, viewportHeight: 800, pxPerMeter: 4.5, rng: () => 0.5 };
    for (let i = 0; i < 1080; i++) {
      stepSimulation(s, 0.1, env, runtime);
      if (i % 40 !== 0) continue;
      for (const key of EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.swordfish_bullet_time) {
        const pos = resolveEpisodeFeatureWorldPos(s, 'swordfish_bullet_time', key);
        const sx = pos.x - s.cameraX;
        const sy = 800 * 0.44 + (pos.depth - s.cameraDepth) * 4.5;
        assert.ok(sx > 0 && sx < 1280 && sy > 0 && sy < 800, `${key} off screen at t=${s.episode?.elapsed}`);
      }
    }
    const loc = EPISODE_CATALOG.swordfish_bullet_time.location;
    assert.ok(loc.lat > 24 && loc.lat < 27 && loc.lon > -81 && loc.lon < -78, 'Pinned in the Straits of Florida');
    assert.equal(classifyAtlasCluster(loc.lat, loc.lon), 'gulf_florida');
    const brine = EPISODE_CATALOG.brine_pool.location;
    assert.equal(classifyAtlasCluster(brine.lat, brine.lon), 'gulf_florida', 'Shares a cluster with the nearby Brine Pool pin');
    const tel = getEpisodeTelemetry(s.episode!);
    assert.ok(tel.depthM > 490 && tel.pressureAtm > 49 && tel.pressureAtm < 53, '~51 atm at 500 m');
  });
});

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

describe('Expedition Mini-Globe Cartography & Transition State Machine (ts/geoMap.ts)', () => {
  it('defines valid location coordinates and targetZoom across all divers and episodes', () => {
    const diverEntries = Object.values(DIVER_SPECS);
    const episodeEntries = Object.values(EPISODE_CATALOG);
    assert.equal(diverEntries.length, 8);
    assert.equal(episodeEntries.length, 24);

    for (const entry of [...diverEntries, ...episodeEntries]) {
      const loc = entry.location;
      assert.ok(loc.name.length > 0);
      assert.ok(loc.region.length > 0);
      assert.ok(loc.whyHere.length > 20, `Expected descriptive whyHere hook for ${entry.id}`);
      assert.ok(loc.lat >= -90 && loc.lat <= 90, `Invalid lat for ${entry.id}: ${loc.lat}`);
      assert.ok(loc.lon >= -180 && loc.lon <= 180, `Invalid lon for ${entry.id}: ${loc.lon}`);
      assert.ok(
        loc.targetZoom >= 2.4 && loc.targetZoom <= 3.2,
        `Expected targetZoom in [2.4, 3.2] for ${entry.id}, got ${loc.targetZoom}`
      );
    }
  });

  it('provides 33 closed offline landmass polygons with explicit ice tags and valid 3D clipping', () => {
    assert.equal(LAND_POLYGONS.length, 33);
    assert.equal(LAND_POLYGONS.filter((p) => p.ice).length, 2);

    for (let i = 0; i < LAND_POLYGONS.length; i++) {
      const pts = LAND_POLYGONS[i]!.points;
      assert.ok(pts.length >= 4, `Polygon ${i} has too few vertices`);
      assert.deepEqual(pts[0], pts[pts.length - 1], `Polygon ${i} must be closed`);
    }

    const viewpoints = [
      NEUTRAL_HOME_LOCATION,
      { lat: 89.5, lon: 0 },
      { lat: -89.5, lon: 0 },
      ...Object.values(DIVER_SPECS).map((d) => d.location),
      ...Object.values(EPISODE_CATALOG).map((e) => e.location),
    ];

    for (const vp of viewpoints) {
      const basis = buildOrthographicBasis(latLonToVec3(vp.lat, vp.lon));
      let visiblePolys = 0;
      for (const poly of PRECOMPUTED_LAND_POLYGONS) {
        const clipped = clipPolygonFrontHemisphere(poly.vecs, basis);
        if (!clipped) continue;
        visiblePolys += 1;
        for (const pt of clipped) {
          assert.ok(Number.isFinite(pt.vx) && Number.isFinite(pt.vy));
          assert.ok(Math.hypot(pt.vx, pt.vy) <= 1.001);
        }
      }
      assert.ok(visiblePolys > 0, `Expected visible polygons at (${vp.lat}, ${vp.lon})`);
    }
  });

  it('round-trips 3D sphere vectors, formats coordinates without double signs, and slerps unit vectors cleanly', () => {
    assert.equal(formatGeoCoordinates(-62.5, -61.0), '62.5°S, 61.0°W');
    assert.equal(formatGeoCoordinates(-77.6, 166.4), '77.6°S, 166.4°E');
    assert.equal(formatGeoCoordinates(73.5, -76.0), '73.5°N, 76.0°W');

    const mcmurdo = latLonToVec3(-77.6, 166.4);
    const roundTrip = vec3ToLatLon(mcmurdo);
    assert.ok(Math.abs(roundTrip.lat - -77.6) < 1e-9);
    assert.ok(Math.abs(roundTrip.lon - 166.4) < 1e-9);

    const peninsula = latLonToVec3(-64.6, -62.2);
    const polarMid = slerpVec3(mcmurdo, peninsula, 0.5);
    assert.ok(Math.abs(Math.hypot(...polarMid) - 1) < 1e-6);
    // Great-circle midpoint between Ross Sea (77.6°S) and Antarctic Peninsula (64.6°S) passes over high Antarctica
    assert.ok(vec3ToLatLon(polarMid).lat < -78, 'Expected polar great-circle path across Antarctica');

    const antiMid = slerpVec3(latLonToVec3(90, 0), latLonToVec3(-90, 0), 0.5);
    assert.ok(Math.abs(Math.hypot(...antiMid) - 1) < 1e-6);

    // Great-circle distance checks (identical = 0, quarter-earth ~10,007 km, antipodal ~20,015 km)
    assert.equal(computeGreatCircleDistanceKm(39, -98, 39, -98), 0);
    const quarterKm = computeGreatCircleDistanceKm(0, 0, 90, 0);
    assert.ok(Math.abs(quarterKm - (Math.PI * EARTH_RADIUS_KM) / 2) < 1e-6);
    const antiKm = computeGreatCircleDistanceKm(90, 0, -90, 0);
    assert.ok(Math.abs(antiKm - Math.PI * EARTH_RADIUS_KM) < 1e-6);

    // Scale summary selects South Pole (<= -50), North Pole (>= 50), or Equator (-50 < lat < 50)
    assert.ok(formatGeoScaleSummary(-77.6, 166.4).includes('South Pole'));
    assert.ok(formatGeoScaleSummary(73.5, -76.0).includes('North Pole'));
    assert.ok(formatGeoScaleSummary(9.9, 123.3).includes('Equator'));
    assert.ok(formatGeoScaleSummary(36.7, -122.2).includes('from N. America'));
  });

  it('executes launch fly-to, zero-CPU settle handoff, experience switch, calm replay, zoom toggle, and home reset', () => {
    const state = createGeoGlobeState();
    assert.equal(state.phase, 'idle');
    assert.equal(state.needsPaint, false);

    // 1. First launch starts from Neutral Home -> rotates -> zooms in -> settles to 0% idle CPU
    const started = flyGeoGlobeTo(state, 'diver:whale', DIVER_SPECS.whale.location);
    assert.equal(started, true);
    assert.equal(state.phase, 'rotate');
    assert.equal(state.needsPaint, true);

    let sawZoomIn = false;
    let finalStep = stepGeoGlobeTransition(state, 0.05);
    for (let i = 0; i < 120 && !finalStep.settled; i++) {
      if (state.phase === 'zoomIn') sawZoomIn = true;
      assert.equal(finalStep.shouldPaint, true);
      assert.equal(finalStep.showCanvasBeacon, true);
      finalStep = stepGeoGlobeTransition(state, 0.05);
    }

    assert.equal(sawZoomIn, true);
    assert.equal(finalStep.shouldPaint, true);
    assert.equal(finalStep.showCanvasBeacon, false, 'Final settle frame hides canvas beacon for CSS handoff');
    assert.equal(finalStep.settled, true);
    assert.equal(state.needsPaint, false);
    assert.equal(isGeoGlobeSettled(state), true);

    // Subsequent idle ticks perform zero painting
    const idleStep = stepGeoGlobeTransition(state, 0.05);
    assert.equal(idleStep.shouldPaint, false);

    // 2. Re-selecting same experience (Replay R / Trip #2+) stays calmly locked on
    assert.equal(flyGeoGlobeTo(state, 'diver:whale', DIVER_SPECS.whale.location), false);
    assert.equal(state.needsPaint, false);

    // 3. Explicit replay from Neutral Home restarts from 39°N, 98°W
    assert.equal(replayGeoGlobeFromHome(state), true);
    assert.equal(state.phase, 'rotate');
    assert.equal(state.needsPaint, true);
    while (!stepGeoGlobeTransition(state, 0.05).settled) {
      // advance to landed
    }

    // 4. Switching directly to another experience zooms out -> rotates -> zooms in
    assert.equal(flyGeoGlobeTo(state, 'episode:thresher_whip', EPISODE_CATALOG.thresher_whip.location), true);
    assert.equal(state.phase, 'zoomOut');
    let sawRotateAfterZoomOut = false;
    for (let i = 0; i < 120 && !isGeoGlobeSettled(state); i++) {
      stepGeoGlobeTransition(state, 0.05);
      if (state.phase === 'rotate') sawRotateAfterZoomOut = true;
    }
    assert.equal(sawRotateAfterZoomOut, true);
    assert.equal(state.needsPaint, false);

    // 5. Click toggle switches targetZoom <-> 1.0x and re-settles cleanly
    assert.equal(toggleGeoGlobeZoom(state), true);
    assert.equal(state.manualFullEarth, true);
    assert.equal(state.needsPaint, true);
    for (let i = 0; i < 80 && state.needsPaint; i++) {
      stepGeoGlobeTransition(state, 0.05);
    }
    assert.equal(state.curZoom, 1.0);
    assert.equal(state.needsPaint, false);

    // 6. Reduced motion snaps immediately to landed targetZoom
    assert.equal(
      flyGeoGlobeTo(state, 'diver:narwhal', DIVER_SPECS.narwhal.location, { reducedMotion: true }),
      true
    );
    assert.equal(state.phase, 'landed');
    assert.equal(state.curZoom, DIVER_SPECS.narwhal.location.targetZoom);
    const reducedStep = stepGeoGlobeTransition(state, 0.016, true);
    assert.equal(reducedStep.settled, true);
    assert.equal(reducedStep.showCanvasBeacon, false);
    assert.equal(state.needsPaint, false);

    // 7. Returning to Landing Home resets activeExperienceKey and anchors back at North America
    resetGeoGlobeToNeutralHome(state);
    assert.equal(state.activeExperienceKey, null);
    assert.equal(state.phase, 'idle');
    assert.equal(state.needsPaint, false);
    const homeCoords = vec3ToLatLon(state.curVec);
    assert.ok(Math.abs(homeCoords.lat - NEUTRAL_HOME_LOCATION.lat) < 1e-6);
    assert.ok(Math.abs(homeCoords.lon - NEUTRAL_HOME_LOCATION.lon) < 1e-6);
  });
});

describe('Living Ocean Expedition Atlas Cartography, Clustering & Auto-Spiderfy (ts/atlasMap.ts)', () => {
  const buildAllAtlasPins = (): AtlasPinInput[] => [
    ...DIVER_ORDER.map((id) => ({
      id: `diver:${id}`,
      kind: 'diver' as const,
      lat: DIVER_SPECS[id].location.lat,
      lon: DIVER_SPECS[id].location.lon,
      label: DIVER_SPECS[id].shortLabel,
    })),
    ...Object.values(EPISODE_CATALOG).map((ep) => ({
      id: `episode:${ep.id}`,
      kind: 'episode' as const,
      lat: ep.location.lat,
      lon: ep.location.lon,
      label: ep.shortTitle,
    })),
  ];

  it('projects Equal Earth coordinates monotonically, symmetrically, and within finite bounds', () => {
    const eq0 = projectEqualEarth(0, 0);
    assert.ok(Math.abs(eq0.x) < 1e-9 && Math.abs(eq0.y) < 1e-9);

    const north = projectEqualEarth(60, 0);
    const south = projectEqualEarth(-60, 0);
    assert.ok(north.y < 0 && south.y > 0, 'North should map to negative canvas y and South to positive y');
    assert.ok(Math.abs(north.y + south.y) < 1e-9, 'Equal Earth latitude projection must be symmetric');

    const west = projectEqualEarth(30, -90);
    const east = projectEqualEarth(30, 90);
    assert.ok(west.x < 0 && east.x > 0);
    assert.ok(Math.abs(west.x + east.x) < 1e-9, 'Equal Earth longitude projection must be symmetric');

    // Monotonicity across longitudes and latitudes
    for (let lon = -180; lon < 180; lon += 30) {
      assert.ok(projectEqualEarth(0, lon + 30).x > projectEqualEarth(0, lon).x);
    }
    for (let lat = -90; lat < 90; lat += 15) {
      assert.ok(projectEqualEarth(lat + 15, 0).y < projectEqualEarth(lat, 0).y);
    }

    // All projected coordinates stay within EQUAL_EARTH_BOUNDS
    for (let lat = -90; lat <= 90; lat += 30) {
      for (let lon = -180; lon <= 180; lon += 45) {
        const pt = projectEqualEarth(lat, lon);
        assert.ok(Math.abs(pt.x) <= EQUAL_EARTH_BOUNDS.maxX + 1e-6);
        assert.ok(Math.abs(pt.y) <= EQUAL_EARTH_BOUNDS.maxY + 1e-6);
      }
    }

    const screen = projectEqualEarthToScreen(0, 0, {
      width: 1000,
      height: 500,
      centerLat: 0,
      centerLon: 0,
      zoom: 1,
    });
    assert.ok(Math.abs(screen.x - 500) < 1e-6 && Math.abs(screen.y - 250) < 1e-6);
  });

  it('splits antimeridian-crossing Antarctica cleanly in FLAT_LAND_POLYGONS with zero cross-map chords', () => {
    assert.equal(FLAT_LAND_POLYGONS.length, LAND_POLYGONS.length);
    for (const poly of FLAT_LAND_POLYGONS) {
      assert.ok(poly.points.length >= 4);
      const first = poly.points[0]!;
      const last = poly.points[poly.points.length - 1]!;
      assert.deepEqual(first, last, 'Flat landmass polygon must remain closed');
      for (let i = 0; i < poly.points.length - 1; i++) {
        const dLon = Math.abs(poly.points[i + 1]![0] - poly.points[i]![0]);
        assert.ok(
          dLon <= 180,
          `Adjacent flat polygon vertices must never jump > 180° (got ${dLon}°)`
        );
      }
    }
  });

  it('maintains 100% cluster membership parity across all divers and episodes', () => {
    const allPins = buildAllAtlasPins();
    assert.equal(allPins.length, 32);

    const world = computeAtlasClusterLayout(
      allPins,
      { width: 1080, height: 520, centerLat: 0, centerLon: 0, zoom: 1 },
      null
    );
    assert.equal(world.mode, 'world');
    assert.equal(
      world.pins.length,
      13,
      'World view should have 13 standalone markers (narwhal, leatherback, beaked_whale, bluefin_tuna, thresher, Galápagos iguana, Wild Coast Cape Gannet, Spencer Gulf Cuttlefish, Great Barrier Reef Mantis Shrimp, Hanifaru Bay Reef Manta Ray, Sicily Marbled Electric Ray, Oahu Scalloped Hammerhead, Orpheus Island Coral Spawning)'
    );
    assert.equal(world.clusters.length, 4, 'World view should have 2 Antarctic clusters + the Pacific Coast of North America + the Gulf & Florida');

    const pen = world.clusters.find((c) => c.id === 'peninsula_scotia');
    const ross = world.clusters.find((c) => c.id === 'ross_sea');
    const cal = world.clusters.find((c) => c.id === 'california_current');
    const gulf = world.clusters.find((c) => c.id === 'gulf_florida');
    assert.ok(pen && ross && cal && gulf);
    assert.deepEqual([...gulf.memberIds].sort(), [
      'episode:brine_pool',
      'episode:dolphin_mud_ring',
      'episode:sailfish_invisible_sword',
      'episode:swordfish_bullet_time',
    ]);
    assert.equal(pen.memberIds.length, 7);
    assert.equal(ross.memberIds.length, 3);
    assert.deepEqual([...cal.memberIds].sort(), [
      'episode:barreleye_thief',
      'episode:blue_whale_gulp',
      'episode:humboldt_squid_double_life',
      'episode:larvacean_mucus_palace',
      'episode:octopus_long_watch',
    ]);

    const accounted = new Set<string>([
      ...world.pins.map((p) => p.id),
      ...pen.memberIds,
      ...ross.memberIds,
      ...cal.memberIds,
      ...gulf.memberIds,
    ]);
    assert.equal(accounted.size, allPins.length);
    for (const pin of allPins) {
      assert.ok(accounted.has(pin.id), `Missing ${pin.id} from World Atlas layout`);
    }

    assert.equal(classifyAtlasCluster(DIVER_SPECS.narwhal.location.lat, DIVER_SPECS.narwhal.location.lon), null);
    assert.equal(classifyAtlasCluster(DIVER_SPECS.weddell.location.lat, DIVER_SPECS.weddell.location.lon), 'ross_sea');
    assert.equal(classifyAtlasCluster(DIVER_SPECS.whale.location.lat, DIVER_SPECS.whale.location.lon), 'peninsula_scotia');
  });

  it('groups the whole Pacific coast of North America into one cluster, without Hawaii or the Galápagos', () => {
    const at = (id: keyof typeof EPISODE_CATALOG) => classifyAtlasCluster(EPISODE_CATALOG[id].location.lat, EPISODE_CATALOG[id].location.lon);
    assert.equal(at('octopus_long_watch'), 'california_current', 'Puget Sound (Salish Sea)');
    assert.equal(at('barreleye_thief'), 'california_current', 'Monterey Canyon');
    assert.equal(at('blue_whale_gulp'), 'california_current', 'Santa Barbara Channel');
    assert.equal(at('humboldt_squid_double_life'), 'california_current', 'Gulf of California');
    assert.equal(at('hammerhead_breath_hold'), null, 'Hawaii stays standalone');
    assert.equal(at('iguana_cold_dive'), null, 'Galápagos stays standalone');
    assert.equal(at('brine_pool'), 'gulf_florida', 'Gulf of Mexico unchanged');
    assert.equal(classifyAtlasCluster(DIVER_SPECS.leatherback.location.lat, DIVER_SPECS.leatherback.location.lon), null);
    assert.equal(classifyAtlasCluster(DIVER_SPECS.beaked_whale.location.lat, DIVER_SPECS.beaked_whale.location.lon), null);
    // Labels never call Puget Sound or the Gulf of California "California Current"; the id stays for deep links.
    const def = ATLAS_CLUSTERS.california_current;
    assert.equal(def.title, 'Pacific Coast of North America');
    assert.equal(def.shortLabel, 'Pacific Coast');
    assert.doesNotMatch(`${def.title} ${def.shortLabel} ${def.subtitle}`, /California Current/);
  });

  it('never hides a standalone pin or cluster orb under another marker at desktop, mid, and phone widths (world view)', () => {
    const allPins = buildAllAtlasPins();
    const PIN_R = 22; // 44 px pin disc (styles.css .atlas-pin-disc)
    const ORB_R = 32; // 64 px desktop cluster orb (styles.css .atlas-cluster-orb)

    // Desktop (>= 700 px): 4 regional clusters + 10 standalone pins
    {
      const width = 1180;
      const height = 560;
      const world = computeAtlasClusterLayout(allPins, { width, height, centerLat: 0, centerLon: 0, zoom: 1 }, null);
      for (const pin of world.pins) {
        for (const orb of world.clusters) {
          const d = Math.hypot(pin.x - orb.x, pin.y - orb.y);
          assert.ok(d >= PIN_R + ORB_R, `${width}x${height}: ${pin.id} is ${d.toFixed(0)} px from the ${orb.id} orb (needs ${PIN_R + ORB_R})`);
        }
      }
      for (let i = 0; i < world.clusters.length; i++) {
        for (let j = i + 1; j < world.clusters.length; j++) {
          const a = world.clusters[i]!;
          const b = world.clusters[j]!;
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          assert.ok(d >= 2 * ORB_R, `${width}x${height}: ${a.id} and ${b.id} orbs are ${d.toFixed(0)} px apart`);
        }
      }
      for (let i = 0; i < world.pins.length; i++) {
        for (let j = i + 1; j < world.pins.length; j++) {
          const a = world.pins[i]!;
          const b = world.pins[j]!;
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          assert.ok(d >= 2 * PIN_R, `${width}x${height}: ${a.id} and ${b.id} pins are ${d.toFixed(0)} px apart`);
        }
      }
    }

    // Narrow (< 700 px) World View: 5 macro-regions (orb, badge and name-tag clearance is checked in the next test)
    for (const [width, height] of [[639, 412], [330, 300], [278, 300]] as const) {
      const world = computeAtlasClusterLayout(allPins, { width, height, centerLat: 0, centerLon: 0, zoom: 1 }, null);
      assert.equal(world.pins.length, 0, `${width}x${height} world view should have 0 loose pins`);
      assert.equal(world.clusters.length, 5, `${width}x${height} world view should have 5 macro-region orbs`);
      const totalMembers = world.clusters.reduce((sum, c) => sum + c.memberIds.length, 0);
      assert.equal(totalMembers, allPins.length, `${width}x${height}: all ${allPins.length} pins accounted for`);
    }
  });

  it('keeps every marker box (disc/orb, count badge, name tag) 4 px clear of every other on narrow maps, World View and all regions', () => {
    const allPins = buildAllAtlasPins();
    // Real map sizes: 320 px phone → 278 × 300, 375 px phone → 330 × 300, 700 px window → 639 × 412 (296 × 300 kept as a margin case)
    const sizes = [[278, 300], [296, 300], [330, 300], [639, 412]] as const;
    const regions: readonly AtlasClusterId[] = [
      'americas_hawaii',
      'euro_africa',
      'indo_pacific',
      'peninsula_scotia',
      'ross_sea',
      'california_current',
      'gulf_florida',
    ];
    for (const [width, height] of sizes) {
      const world = computeAtlasClusterLayout(allPins, { width, height, centerLat: 0, centerLon: 0, zoom: 1 }, null, atlasMinClearancePx(width));
      assert.deepEqual(findAtlasNarrowOverlaps(world), [], `${width}x${height} World View`);

      for (const clusterId of regions) {
        const def = ATLAS_CLUSTERS[clusterId];
        const zoom = regionalZoomForWidth(def, width);
        // The 0.85× zoom-out safety net must never be needed at real phone and window sizes
        assert.equal(atlasRegionZoom(def, allPins, width, height), zoom, `${width}x${height} ${clusterId} needed the zoom-out fallback`);
        const view = { width, height, centerLat: def.zoomLat, centerLon: def.zoomLon, zoom };
        const layout = computeAtlasClusterLayout(allPins, view, clusterId, atlasMinClearancePx(width));
        assert.deepEqual(findAtlasNarrowOverlaps(layout), [], `${width}x${height} ${clusterId}`);
        // Faint basin names give way to markers inside narrow regions (the solver steers pins round them first),
        // but every region that has names on screen keeps at least one of them
        const onMap = atlasBasinLabels(clusterId).filter((l) =>
          atlasBasinLabelVisible(projectEqualEarthToScreen(l.lat, l.lon, view), width, height)
        );
        if (onMap.length > 0) {
          assert.ok(atlasDrawnBasinLabels(layout, view).length >= 1, `${width}x${height} ${clusterId}: every basin name dropped`);
        }

        // No pin lost: every member of the region is shown, as a pin or inside a sub-region orb
        const expected =
          clusterId === 'california_current' || clusterId === 'gulf_florida'
            ? allPins.filter((p) => classifyAtlasCluster(p.lat, p.lon) === clusterId).length
            : world.clusters.find((c) => c.id === clusterId)!.memberIds.length;
        const shown = layout.pins.length + layout.clusters.reduce((sum, c) => sum + c.memberIds.length, 0);
        assert.equal(shown, expected, `${width}x${height} ${clusterId}: ${shown} of ${expected} pins shown`);

        // Every whole marker box stays inside the map
        for (const p of layout.pins) {
          const fp = atlasNarrowMarkerFootprint('pin', allPins.find((q) => q.id === p.id)!.label ?? '');
          assert.ok(
            p.x + fp.left >= 0 && p.x + fp.right <= width && p.y + fp.top >= 0 && p.y + fp.bottom <= height,
            `${width}x${height} ${clusterId}: ${p.id} box leaves the map (${p.x.toFixed(0)}, ${p.y.toFixed(0)})`
          );
        }
        for (const c of layout.clusters) {
          const fp = atlasNarrowMarkerFootprint('orb', c.def.narrowLabel ?? c.def.shortLabel);
          assert.ok(
            c.x + fp.left >= 0 && c.x + fp.right <= width && c.y + fp.top >= 0 && c.y + fp.bottom <= height,
            `${width}x${height} ${clusterId}: ${c.id} orb box leaves the map`
          );
        }
      }
    }
  });

  it('zooms a crowded narrow region out once (0.85×) and leaves wide maps and roomy regions alone', () => {
    const def = ATLAS_CLUSTERS.euro_africa;
    // 14 pins piled on one Mediterranean spot cannot all fit a 278 × 300 map at the normal zoom
    const crowded: AtlasPinInput[] = Array.from({ length: 14 }, (_, i) => ({
      id: `episode:crowd_${i}`,
      kind: 'episode' as const,
      lat: 37.5,
      lon: 15.1,
      label: `Crowded Pin ${i}`,
    }));
    const base = regionalZoomForWidth(def, 278);
    const crowdedLayout = computeAtlasClusterLayout(
      crowded,
      { width: 278, height: 300, centerLat: def.zoomLat, centerLon: def.zoomLon, zoom: base },
      'euro_africa',
      atlasMinClearancePx(278)
    );
    assert.ok(findAtlasNarrowOverlaps(crowdedLayout).length > 0, 'the fixture really is too crowded at the normal zoom');
    assert.equal(atlasRegionZoom(def, crowded, 278, 300), base * 0.85);
    // Same crowd on a wide map: the desktop zoom is never changed
    assert.equal(atlasRegionZoom(def, crowded, 1162, 480), regionalZoomForWidth(def, 1162));
    // Unmeasured map (0 × 0, before first layout): plain zoom, no layout attempted
    assert.equal(atlasRegionZoom(def, crowded, 0, 0), regionalZoomForWidth(def, 0));
    // The real 2 Euro-Africa pins fit: no fallback
    assert.equal(atlasRegionZoom(def, buildAllAtlasPins(), 278, 300), base);
  });

  it('keeps every ocean name on the narrow World View and hides names only inside regions', () => {
    const allPins = buildAllAtlasPins();
    for (const [width, height] of [[278, 300], [330, 300], [639, 412]] as const) {
      const view = { width, height, centerLat: 0, centerLon: 0, zoom: 1 };
      const world = computeAtlasClusterLayout(allPins, view, null, atlasMinClearancePx(width));
      const onMap = atlasBasinLabels(null).filter((l) =>
        atlasBasinLabelVisible(projectEqualEarthToScreen(l.lat, l.lon, view), width, height)
      );
      assert.deepEqual(
        atlasDrawnBasinLabels(world, view).map((l) => l.text),
        onMap.map((l) => l.text),
        `${width}x${height}: World View draws every ocean name it has room for`
      );
    }
    // Inside a narrow region, a name a marker covers gives way (Scotia Sea at a 375 px phone keeps SCOTIA SEA)
    const def = ATLAS_CLUSTERS.peninsula_scotia;
    const view = { width: 330, height: 300, centerLat: def.zoomLat, centerLon: def.zoomLon, zoom: regionalZoomForWidth(def, 330) };
    const scotia = computeAtlasClusterLayout(allPins, view, 'peninsula_scotia', atlasMinClearancePx(330));
    const drawn = atlasDrawnBasinLabels(scotia, view).map((l) => l.text);
    assert.ok(drawn.includes('SCOTIA SEA'), `Scotia Sea keeps its own name (drew ${drawn.join(', ')})`);
  });

  it('sizes narrow marker footprints at or above the measured live sizes', () => {
    // Measured in the live app at 0.62rem (2026-12-04): every pin and orb name-tag width in px
    const measured: readonly (readonly [string, number])[] = [
      ['Hammerhead', 75],
      ['Wave Wash', 65.1],
      ['Whale', 41.5],
      ['Narwhal', 51.3],
      ['Cape Gannet', 72.1],
      ['Octopus Mother', 85.6],
      ['Leatherback', 70.1],
      ['Reef Manta', 64.9],
      ['Humboldt Squid', 84.6],
      ['Weddell', 49.1],
      ['Black Smokers', 78.5],
      ['Thresher', 53.5],
      ['Penguin', 48.5],
      ['Blue Whale', 63.1],
      ['Marine Iguana', 77.7],
      ['Mantis Shrimp', 77.8],
      ['Elephant', 53.1],
      ['Swordfish', 57.6],
      ['Bubble Net', 62],
      ['Americas & HI', 75.7],
      ['Euro-Africa', 66.2],
      ['Ross Sea', 51.9],
      ['Barreleye', 56.4],
      ['Whale Fall', 60.2],
      ['Scotia Sea', 59.5],
      ['Indo-Pacific', 67.6],
      ['Vertical Migration', 94.3],
      ['Brine Pool', 58.2],
      ['Pacific Coast', 71.4],
      ['Gulf & FL', 53.7],
      ['Giant Cuttlefish', 83.3],
      ['Electric Ray', 65.9],
      ['Antarctic Brinicle', 91.2],
      ['Sailfish', 45.4],
    ];
    for (const [label, px] of measured) {
      assert.ok(atlasNarrowLabelWidth(label) >= px, `${label}: estimate ${atlasNarrowLabelWidth(label)} < measured ${px}`);
      assert.ok(atlasNarrowLabelWidth(label) <= px + 12, `${label}: estimate ${atlasNarrowLabelWidth(label)} far wider than measured ${px}`);
    }
    // Pin: 36 px disc + 6.7 px gap + 17 px tag; orb: 44 px orb, badge 3 px up / 4 px right, 5 px gap + 17 px tag
    const pin = atlasNarrowMarkerFootprint('pin', '');
    assert.ok(pin.top <= -18 && pin.bottom >= 18 + 6.7 + 17 && pin.left <= -18 && pin.right >= 18);
    const orb = atlasNarrowMarkerFootprint('orb', '');
    assert.ok(orb.top <= -25 && orb.bottom >= 22 + 5 + 17 && orb.left <= -22 && orb.right >= 26);
  });

  it('keeps the desktop (>= 700 px) Atlas layouts exactly as before the narrow-map fix', () => {
    // Snapshot taken from the 20261204 build (77ec0cc) before `atlas-narrow-zoom-label-clearance`, 0.1 px rounding
    const expected: Readonly<Record<string, string>> = {
      world: 'diver:narwhal@466.6,50.1 diver:leatherback@452.4,112.2 diver:beaked_whale@483.3,172.6 diver:bluefin_tuna@876.5,137.9 episode:thresher_whip@862.7,209.4 episode:iguana_cold_dive@370.6,240.8 episode:gannet_plunge_dive@644.2,335.3 episode:cuttlefish_hypnosis@873.2,339.3 episode:mantis_shrimp_strike@959.1,273.9 episode:manta_ricochet@749,224 episode:electric_ray_battery@612.5,128.2 episode:hammerhead_breath_hold@229.9,174.5 episode:coral_spawning@981.2,339.3 peninsula_scotia@497.5,406.8 ross_sea@823.7,422 california_current@307.7,121.5 gulf_florida@394.3,159.1',
      peninsula_scotia: 'diver:whale@497.9,199.2 diver:seal@688,149 episode:hydrothermal@754.4,234.9 episode:whalefall@638.6,219.8 episode:dvm@478,333 episode:bubble_net@549.5,270.9 episode:orca_wave_wash@423.3,259.7',
      ross_sea: 'diver:weddell@644.4,268.4 diver:penguin@584,198.2 episode:brinicle@525.2,267.6',
      // Re-snapshotted for Ep 10 (5th pin; cluster zoom 4.0 → 4.8); every other layout is unchanged
      california_current: 'episode:barreleye_thief@536.5,214.8 episode:blue_whale_gulp@596.3,285.5 episode:octopus_long_watch@616.3,113.1 episode:humboldt_squid_double_life@580.9,378.4 episode:larvacean_mucus_palace@477.1,285.2',
      gulf_florida: 'episode:brine_pool@497,222.5 episode:swordfish_bullet_time@677.9,294.8 episode:sailfish_invisible_sword@551.8,313.8 episode:dolphin_mud_ring@616.5,227.7',
      americas_hawaii: 'diver:narwhal@807,59.1 diver:leatherback@798.3,178.7 diver:beaked_whale@719.6,236.9 episode:iguana_cold_dive@595.9,420 episode:hammerhead_breath_hold@286.4,332.7 california_current@457.5,216 gulf_florida@648,298.9',
      euro_africa: 'episode:gannet_plunge_dive@611.4,420 episode:electric_ray_battery@535.2,48',
      indo_pacific: 'diver:bluefin_tuna@672.2,48 episode:thresher_whip@636.3,80 episode:cuttlefish_hypnosis@663.5,417.7 episode:mantis_shrimp_strike@803.8,339.3 episode:manta_ricochet@340.7,118 episode:coral_spawning@720.8,274.7',
    };
    const allPins = buildAllAtlasPins();
    const W = 1162;
    const H = 480;
    const r = (n: number): number => Math.round(n * 10) / 10;
    for (const cid of [null, ...(Object.keys(ATLAS_CLUSTERS) as AtlasClusterId[])]) {
      const def = cid ? ATLAS_CLUSTERS[cid] : null;
      const view = def
        ? { width: W, height: H, centerLat: def.zoomLat, centerLon: def.zoomLon, zoom: atlasRegionZoom(def, allPins, W, H) }
        : { width: W, height: H, centerLat: 0, centerLon: 0, zoom: 1 };
      const layout = computeAtlasClusterLayout(allPins, view, cid, atlasMinClearancePx(W));
      const got = [...layout.pins.map((p) => `${p.id}@${r(p.x)},${r(p.y)}`), ...layout.clusters.map((c) => `${c.id}@${r(c.x)},${r(c.y)}`)].join(' ');
      assert.equal(got, expected[cid ?? 'world'], `desktop ${cid ?? 'world'} layout changed`);
    }
  });

  it('keeps all 5 Pacific Coast pins on the map, in true north-to-south order, at every map width', () => {
    const def = ATLAS_CLUSTERS.california_current;
    const allPins = buildAllAtlasPins();
    const north = ['episode:octopus_long_watch', 'episode:barreleye_thief', 'episode:humboldt_squid_double_life'];
    for (const [width, height] of [[1180, 560], [710, 430], [646, 415], [560, 360], [480, 330], [345, 300], [330, 290]] as const) {
      const zoom = regionalZoomForWidth(def, width);
      const layout = computeAtlasClusterLayout(allPins, { width, height, centerLat: def.zoomLat, centerLon: def.zoomLon, zoom }, 'california_current', 54);
      assert.equal(layout.pins.length, 5);
      for (const p of layout.pins) {
        assert.ok(p.x > 30 && p.x < width - 30 && p.y > 30 && p.y < height - 30, `${p.id} inside the ${width}x${height} regional view (${p.x.toFixed(0)}, ${p.y.toFixed(0)})`);
      }
      // Placed (spiderfied) pins keep the coast's real order: Puget Sound above Monterey above the Gulf of California
      const y = (id: string) => layout.pins.find((p) => p.id === id)!.y;
      assert.ok(y(north[0]!) < y(north[1]!) && y(north[1]!) < y(north[2]!), `${width}x${height}: octopus, barreleye, Humboldt stay north → south`);
      // Puget Sound and the Gulf of California are never pulled off their real spot (only the Monterey and Santa Barbara pins fan out)
      for (const id of ['episode:octopus_long_watch', 'episode:humboldt_squid_double_life']) {
        const p = layout.pins.find((q) => q.id === id)!;
        assert.ok(Math.hypot(p.x - p.anchorX, p.y - p.anchorY) <= 30, `${width}x${height}: ${id} moved ${Math.hypot(p.x - p.anchorX, p.y - p.anchorY).toFixed(0)} px`);
      }
    }
    assert.equal(regionalZoomForWidth(def, 1180), def.targetZoom);
    assert.equal(regionalZoomForWidth(def, 200), def.targetZoom * 2, 'capped at 2×');
    assert.equal(regionalZoomForWidth(ATLAS_CLUSTERS.ross_sea, 345), ATLAS_CLUSTERS.ross_sea.targetZoom, 'other clusters unchanged');
  });

  it('shows the Pacific Coast ocean and country labels on the map and clear of every pin at every map width', () => {
    // A placed pin is a 44 px disc + label pill centred on its point (styles.css .atlas-pin): about 110 × 66 px
    const atlasLabelHitsPin = (text: string, x: number, y: number, fontPx: number, pins: readonly { x: number; y: number }[]): boolean => {
      const halfW = (text.length * fontPx * 0.62) / 2 + 4;
      const halfH = fontPx / 2 + 3;
      return pins.some((p) => Math.abs(p.x - x) < halfW + 55 && Math.abs(p.y - y) < halfH + 33);
    };
    const def = ATLAS_CLUSTERS.california_current;
    const allPins = buildAllAtlasPins();
    const labels = [
      { text: 'PACIFIC OCEAN', lat: 28.5, lon: -128.5 },
      { text: 'UNITED STATES', lat: 40.5, lon: -111.5 },
      { text: 'MEXICO', lat: 25.5, lon: -100.5 },
    ];
    for (const [width, height] of [[1180, 560], [1162, 480], [710, 430], [646, 415], [345, 300], [330, 290]] as const) {
      const view = { width, height, centerLat: def.zoomLat, centerLon: def.zoomLon, zoom: regionalZoomForWidth(def, width) };
      const layout = computeAtlasClusterLayout(allPins, view, 'california_current', atlasMinClearancePx(width));
      const fontPx = Math.max(10, Math.min(12, width * 0.011));
      if (width < 700) {
        // Narrow maps use the smaller measured narrow markers: all 3 names are still drawn, so none sits under a pin
        assert.deepEqual(
          atlasDrawnBasinLabels(layout, view).map((l) => l.text),
          labels.map((l) => l.text),
          `${width}x${height}: every Pacific Coast name drawn clear of the pins`
        );
      }
      for (const l of labels) {
        const pt = projectEqualEarthToScreen(l.lat, l.lon, view);
        if (width >= 700) {
          assert.equal(atlasLabelHitsPin(l.text, pt.x, pt.y, fontPx, layout.pins), false, `${width}x${height}: ${l.text} clear of pins`);
        }
        assert.ok(pt.x > 40 && pt.x < width - 40 && pt.y > 24 && pt.y < height - 24, `${width}x${height}: ${l.text} on the map`);
      }
    }
    // The helper itself flags a label sitting on a pin
    assert.equal(atlasLabelHitsPin('CALIFORNIA', 100, 100, 12, [{ x: 110, y: 120 }]), true);
  });

  it('auto-spiderfies co-located regional pins with deterministic >= 48 px clearance', () => {
    const allPins = buildAllAtlasPins();

    for (const clusterId of ['peninsula_scotia', 'ross_sea', 'california_current', 'gulf_florida'] as const) {
      const def = ATLAS_CLUSTERS[clusterId];
      const layout = computeAtlasClusterLayout(
        allPins,
        {
          width: 1080,
          height: 520,
          centerLat: def.zoomLat,
          centerLon: def.zoomLon,
          zoom: def.targetZoom,
        },
        clusterId,
        52
      );
      assert.equal(layout.mode, 'cluster');
      assert.equal(layout.clusters.length, 0);
      assert.equal(layout.pins.length, clusterId === 'peninsula_scotia' ? 7 : clusterId === 'california_current' ? 5 : clusterId === 'gulf_florida' ? 4 : 3);

      for (let i = 0; i < layout.pins.length; i++) {
        for (let j = i + 1; j < layout.pins.length; j++) {
          const a = layout.pins[i]!;
          const b = layout.pins[j]!;
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          assert.ok(
            dist >= 48,
            `Expected >= 48 px clearance in ${clusterId} between ${a.id} and ${b.id}, got ${dist.toFixed(1)} px`
          );
        }
      }

      if (clusterId === 'ross_sea') {
        const weddell = layout.pins.find((p) => p.id === 'diver:weddell');
        const brinicle = layout.pins.find((p) => p.id === 'episode:brinicle');
        assert.ok(weddell && brinicle);
        assert.equal(weddell.spiderfied, true, 'Weddell Seal at McMurdo must spiderfy away from Brinicle');
        assert.equal(brinicle.spiderfied, true, 'Antarctic Brinicle at McMurdo must spiderfy away from Weddell Seal');
      }
    }
  });

  it('positions preview cards clear of every hovered pin/cluster and sibling pins in World View, all zoomed clusters, and narrow viewports', () => {
    const allPins = buildAllAtlasPins();
    const wrapW = 1080;
    const wrapH = 520;
    const cardW = 320;
    const cardH = 190;
    const margin = 12;
    const gap = 16;

    const overlapsRect = (
      ax1: number,
      ay1: number,
      ax2: number,
      ay2: number,
      bx1: number,
      by1: number,
      bx2: number,
      by2: number
    ): boolean => Math.min(ax2, bx2) - Math.max(ax1, bx1) > 0 && Math.min(ay2, by2) - Math.max(ay1, by1) > 0;

    // 1. World View: every standalone pin and cluster orb must have a clear gap to its preview card
    const world = computeAtlasClusterLayout(
      allPins,
      { width: wrapW, height: wrapH, centerLat: 0, centerLon: 0, zoom: 1 },
      null
    );
    for (const pin of world.pins) {
      const pos = computeAtlasPreviewCardPosition({
        anchorX: pin.x,
        anchorY: pin.y,
        anchorRadiusX: 30,
        anchorRadiusY: 34,
        cardWidth: cardW,
        cardHeight: cardH,
        wrapWidth: wrapW,
        wrapHeight: wrapH,
        margin,
        gap,
        obstacles: [
          ...world.pins.filter((p) => p.id !== pin.id).map((p) => ({ x: p.x, y: p.y, radius: 30 })),
          ...world.clusters.map((c) => ({ x: c.x, y: c.y, radius: 40 })),
        ],
      });
      assert.ok(pos.left >= margin && pos.left + cardW <= wrapW - margin + 1e-6);
      assert.ok(pos.top >= margin && pos.top + cardH <= wrapH - margin + 1e-6);
      assert.equal(
        overlapsRect(
          pos.left,
          pos.top,
          pos.left + cardW,
          pos.top + cardH,
          pin.x - 30 - gap,
          pin.y - 34 - gap,
          pin.x + 30 + gap,
          pin.y + 34 + gap
        ),
        false,
        `World pin ${pin.id} preview card must stay at least ${gap}px clear of the pin`
      );
    }

    // 2. All 4 regional zoomed clusters (including the Pacific Coast: Octopus, Barreleye, Larvacean, Blue Whale & Humboldt Squid)
    for (const clusterId of ['peninsula_scotia', 'ross_sea', 'california_current', 'gulf_florida'] as const) {
      const def = ATLAS_CLUSTERS[clusterId];
      const layout = computeAtlasClusterLayout(
        allPins,
        { width: wrapW, height: wrapH, centerLat: def.zoomLat, centerLon: def.zoomLon, zoom: def.targetZoom },
        clusterId,
        54
      );
      for (const pin of layout.pins) {
        const siblings = layout.pins.filter((p) => p.id !== pin.id);
        const pos = computeAtlasPreviewCardPosition({
          anchorX: pin.x,
          anchorY: pin.y,
          anchorRadiusX: 30,
          anchorRadiusY: 34,
          cardWidth: cardW,
          cardHeight: cardH,
          wrapWidth: wrapW,
          wrapHeight: wrapH,
          margin,
          gap,
          obstacles: siblings.map((p) => ({ x: p.x, y: p.y, radius: 30 })),
        });
        assert.ok(pos.left >= margin && pos.left + cardW <= wrapW - margin + 1e-6);
        assert.ok(pos.top >= margin && pos.top + cardH <= wrapH - margin + 1e-6);
        assert.equal(
          overlapsRect(
            pos.left,
            pos.top,
            pos.left + cardW,
            pos.top + cardH,
            pin.x - 30 - gap,
            pin.y - 34 - gap,
            pin.x + 30 + gap,
            pin.y + 34 + gap
          ),
          false,
          `Cluster ${clusterId} pin ${pin.id} preview card must not overlap the pin`
        );

        // In the 5-pin Pacific Coast cluster, the card must also avoid the sibling pins
        if (clusterId === 'california_current') {
          for (const sib of siblings) {
            assert.equal(
              overlapsRect(
                pos.left,
                pos.top,
                pos.left + cardW,
                pos.top + cardH,
                sib.x - 30,
                sib.y - 34,
                sib.x + 30,
                sib.y + 34
              ),
              false,
              `California Current preview card for ${pin.id} should not cover sibling pin ${sib.id}`
            );
          }
        }
      }
    }

    // 3. Narrow viewport fallback: when neither left nor right fits without overlapping the pin, place above/below
    const narrowPos = computeAtlasPreviewCardPosition({
      anchorX: 280,
      anchorY: 250,
      anchorRadiusX: 30,
      anchorRadiusY: 34,
      cardWidth: 320,
      cardHeight: 165,
      wrapWidth: 560,
      wrapHeight: 420,
      margin: 12,
      gap: 16,
    });
    assert.ok(narrowPos.side === 'above' || narrowPos.side === 'below', `Expected above/below fallback, got ${narrowPos.side}`);
    assert.equal(
      overlapsRect(
        narrowPos.left,
        narrowPos.top,
        narrowPos.left + 320,
        narrowPos.top + 165,
        280 - 30,
        250 - 34,
        280 + 30,
        250 + 34
      ),
      false,
      'Narrow viewport preview card must still stay clear of the pin core'
    );
  });
});

describe('Idea 11: Rare Episode Chapter Jumper', () => {
  it('computes canonical chapter start timestamps and M:SS formatting across all episodes', () => {
    assert.equal(formatEpisodeTimestamp(0), '0:00');
    assert.equal(formatEpisodeTimestamp(9), '0:09');
    assert.equal(formatEpisodeTimestamp(60), '1:00');
    assert.equal(formatEpisodeTimestamp(72), '1:12');

    const episodeIds = Object.keys(EPISODE_CATALOG) as (keyof typeof EPISODE_CATALOG)[];
    assert.ok(episodeIds.length > 0);
    for (const id of episodeIds) {
      const [b0, b1, b2] = EPISODE_CATALOG[id].chapterBoundariesSec;
      assert.equal(getEpisodeChapterStartSec(id, 0), 0);
      assert.equal(getEpisodeChapterStartSec(id, 1), b0);
      assert.equal(getEpisodeChapterStartSec(id, 2), b1);
      assert.equal(getEpisodeChapterStartSec(id, 3), b2);
    }
  });

  it('deterministically seeks forward and backward across episode chapters without state drift', () => {
    const env = { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.35 };
    const episodes = Object.keys(EPISODE_CATALOG) as (keyof typeof EPISODE_CATALOG)[];

    for (const epId of episodes) {
      const state = createEpisodeTripState(epId, 'seal', {
        viewportWidth: env.viewportWidth,
        pxPerMeter: env.pxPerMeter,
        xrayMode: true,
        rng: env.rng,
      });
      const initialSnapshot = {
        diver: state.diver,
        seafloorDepth: state.seafloorDepth,
        targetDepth: state.targetDepth,
        maxDepthReached: state.maxDepthReached,
        sonarLabel: state.sonarLabel,
        heroX: state.whale.x,
        heroDepth: state.whale.depth,
        heroLungVolume: state.whale.lungVolume,
        heroOxygen: state.whale.oxygen,
        heroBpm: state.whale.bpm,
      };
      const runtime = createSimRuntime(1, env.rng);

      // Jump forward to Ch 3 (index 2) and Ch 4 (index 3)
      for (const chIdx of [2, 3] as const) {
        const events = seekEpisodeToChapter(state, chIdx, env, runtime);
        assert.ok(state.episode);
        assert.equal(state.episode.chapter, chIdx);
        assert.equal(state.episode.elapsed, getEpisodeChapterStartSec(epId, chIdx));
        assert.equal(state.episode.completed, false);
        assert.equal(state.phase, 'DESCENDING');
        assert.ok(
          events.some((ev) => ev.kind === 'announce_episode_chapter' && ev.chapter === chIdx),
          `${epId}: expected announce_episode_chapter for ch ${chIdx}`
        );
      }

      // Advance to COMPLETE, then jump backward to Ch 1 (index 0)
      while (state.phase !== 'COMPLETE') {
        stepSimulation(state, 0.5, env, runtime);
      }
      assert.equal(state.episode?.completed, true);

      const backEvents = seekEpisodeToChapter(state, 0, env, runtime);
      assert.ok(state.episode);
      assert.equal(state.episode.chapter, 0);
      assert.equal(state.episode.elapsed, 0);
      assert.equal(state.episode.completed, false);
      assert.equal(state.phase, 'DESCENDING');
      assert.ok(backEvents.some((ev) => ev.kind === 'announce_episode_chapter' && ev.chapter === 0));

      // Verify chapter-0 seek preserves canonical setup fields identically
      assert.equal(state.diver, initialSnapshot.diver, `${epId}: diver`);
      assert.equal(state.seafloorDepth, initialSnapshot.seafloorDepth, `${epId}: seafloorDepth`);
      assert.equal(state.targetDepth, initialSnapshot.targetDepth, `${epId}: targetDepth`);
      assert.equal(state.maxDepthReached, initialSnapshot.maxDepthReached, `${epId}: maxDepthReached`);
      assert.equal(state.sonarLabel, initialSnapshot.sonarLabel, `${epId}: sonarLabel`);
      assert.equal(state.whale.x, initialSnapshot.heroX, `${epId}: hero.x`);
      assert.equal(state.whale.depth, initialSnapshot.heroDepth, `${epId}: hero.depth`);
      assert.equal(state.whale.lungVolume, initialSnapshot.heroLungVolume, `${epId}: hero.lungVolume`);
      assert.equal(state.whale.oxygen, initialSnapshot.heroOxygen, `${epId}: hero.oxygen`);
      assert.equal(state.whale.bpm, initialSnapshot.heroBpm, `${epId}: hero.bpm`);
    }

    // Regression checks for previously drifted episode setup fields
    const brine = createEpisodeTripState('brine_pool', 'seal', { viewportWidth: 1280 });
    assert.equal(brine.seafloorDepth, 1806);
    assert.equal(brine.targetDepth, 1800);
    assert.equal(brine.whale.depth, 1800);
    assert.equal(brine.whale.x, -360);
    assert.equal(brine.whale.lungVolume, 0.25);
    assert.equal(brine.whale.oxygen, 88);

    const barreleye = createEpisodeTripState('barreleye_thief', 'seal', { viewportWidth: 1280 });
    assert.equal(barreleye.whale.lungVolume, 0.4);
    assert.equal(barreleye.whale.oxygen, 92);

    const iguana = createEpisodeTripState('iguana_cold_dive', 'seal', { viewportWidth: 1280 });
    assert.equal(iguana.episode?.kind, 'iguana_cold_dive');
    if (iguana.episode?.kind === 'iguana_cold_dive') {
      assert.equal(iguana.whale.bpm, iguana.episode.heartBpm);
    }

    const swordfish = createEpisodeTripState('swordfish_bullet_time', 'seal', { viewportWidth: 1280 });
    assert.equal(swordfish.whale.bpm, 60);
  });

  it('preserves orca_wave_wash outcome, re-arms spotlights, and resets brinicle frozen creatures on backward seek', () => {
    const env = { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.9 };
    const orcaState = createEpisodeTripState('orca_wave_wash', 'weddell', {
      viewportWidth: env.viewportWidth,
      pxPerMeter: env.pxPerMeter,
      rng: env.rng,
    });
    assert.equal(orcaState.episode?.kind, 'orca_wave_wash');
    if (orcaState.episode?.kind === 'orca_wave_wash') {
      orcaState.episode.outcome = 'capture';
    }
    const orcaRuntime = createSimRuntime(1, env.rng);
    seekEpisodeToChapter(orcaState, 3, env, orcaRuntime);
    assert.equal(orcaState.episode?.kind, 'orca_wave_wash');
    if (orcaState.episode?.kind === 'orca_wave_wash') {
      assert.equal(orcaState.episode.outcome, 'capture');
    }

    // Brinicle: frozen sea star & triggered spotlight re-arm cleanly on seek back to Ch 1
    const seaStarTemplate = CONTENT_WILDLIFE.find((w) => w.kind === 'sea_star');
    assert.ok(seaStarTemplate);
    const makeCreatures = () => [
      {
        uid: 1,
        data: seaStarTemplate,
        x: 717,
        depth: 83,
        vx: 0,
        vy: 0,
        phase: 0,
        interacted: false,
        flashTimer: 0,
        baseSpeed: 4,
        yieldFactor: 1,
        evadeSide: 0 as const,
        evadeUrgency: 0,
        visualPitch: 0,
        frozenProgress: 0,
      },
    ];

    const brinicleState = createEpisodeTripState('brinicle', 'weddell', {
      viewportWidth: env.viewportWidth,
      pxPerMeter: env.pxPerMeter,
      creatures: makeCreatures(),
      rng: env.rng,
    });
    const brinicleRuntime = createSimRuntime(2, env.rng);
    seekEpisodeToChapter(brinicleState, 3, env, brinicleRuntime, { creatures: makeCreatures() });
    assert.ok(brinicleState.triggeredMilestones.size > 0);
    assert.ok((brinicleState.creatures[0]?.frozenProgress ?? 0) > 0);

    seekEpisodeToChapter(brinicleState, 0, env, brinicleRuntime, { creatures: makeCreatures() });
    assert.equal(brinicleState.creatures[0]?.frozenProgress, 0);
    assert.equal(brinicleState.triggeredMilestones.size, 0);
  });

  it('seeks forward and backward across all 4 dive steps for all Hero Foragers (foraging & sleep)', () => {
    const env = { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.42 };
    const divers = ['whale', 'seal', 'weddell', 'narwhal', 'penguin'] as const;

    for (const diver of divers) {
      const spec = getDiverSpec(diver);
      const firstMilestoneDepth = Object.keys(spec.narration.milestoneCues)
        .map(Number)
        .sort((a, b) => a - b)[0]!;
      const expectedDescentCue = spec.narration.milestoneCues[firstMilestoneDepth]!;

      for (const mode of ['typical', 'sleep'] as const) {
        const state = createDiveTripState(diver, mode, {
          viewportWidth: env.viewportWidth,
          pxPerMeter: env.pxPerMeter,
          xrayMode: true,
        });
        const runtime = createSimRuntime(1, env.rng);
        const plannedStops = state.foragingStops.length;
        const expectedCues = [
          spec.narration.launchCue,
          expectedDescentCue,
          mode === 'sleep'
            ? spec.narration.sleepCue
            : getHuntCueId(diver, state.targetPreyData.id, state.targetPreyData.habitat),
          getReturnCueId(diver, mode === 'sleep'),
        ] as const;

        // Seek forward across Descent (1), Hunt/Sleep (2), Ascent (3)
        for (const stepIdx of [1, 2, 3] as const) {
          const events = seekDiverToStep(state, stepIdx, env, runtime);
          assert.equal(
            getDiverPhaseStepIndex(state.phase),
            stepIdx,
            `${diver} (${mode}): expected step ${stepIdx}, got phase ${state.phase}`
          );
          if (stepIdx === 1) {
            assert.equal(state.phase, 'DESCENDING');
          } else if (stepIdx === 2) {
            assert.equal(state.phase, mode === 'sleep' ? 'SLEEPING' : 'HUNTING');
            if (mode === 'typical') {
              assert.equal(state.prey?.visible, true, `${diver}: expected visible prey on Hunt jump`);
            }
          } else {
            assert.equal(state.phase, 'ASCENDING');
          }
          assert.equal(state.foragingStops.length, plannedStops);
          assert.equal(state.isSleepDive, mode === 'sleep');
          assert.ok(events.some((ev) => ev.kind === 'story'));
          assert.ok(events.some((ev) => ev.kind === 'sync_mission_hud'));

          const narrateEv = events.find((ev) => ev.kind === 'narrate');
          assert.ok(narrateEv && narrateEv.kind === 'narrate');
          assert.equal(
            narrateEv.cueId,
            expectedCues[stepIdx],
            `${diver} (${mode}) step ${stepIdx}: expected cue ${expectedCues[stepIdx]}, got ${narrateEv.cueId}`
          );
          assert.notEqual(narrateEv.cueId, spec.narration.launchCue);
        }

        // Advance to COMPLETE, then jump backward to Descent (1) and Surface (0)
        let guard = 0;
        while (state.phase !== 'COMPLETE' && guard++ < 1500) {
          stepSimulation(state, 0.25, env, runtime);
        }
        assert.equal(state.phase, 'COMPLETE');

        const backDescent = seekDiverToStep(state, 1, env, runtime);
        assert.equal(getDiverPhaseStepIndex(state.phase), 1);
        const backDescentNarrate = backDescent.find((ev) => ev.kind === 'narrate');
        assert.equal(backDescentNarrate?.kind === 'narrate' && backDescentNarrate.cueId, expectedDescentCue);

        const backSurface = seekDiverToStep(state, 0, env, runtime);
        assert.equal(getDiverPhaseStepIndex(state.phase), 0);
        const backSurfaceNarrate = backSurface.find((ev) => ev.kind === 'narrate');
        assert.equal(
          backSurfaceNarrate?.kind === 'narrate' && backSurfaceNarrate.cueId,
          spec.narration.launchCue
        );
      }
    }
  });
});

describe('Radiographic X-Ray Organ Pill Layout (rules/standards/x-ray-spec.md)', () => {
  it('clamps pills clear of top bar, bottom dock, and right-side thermometer/temperature panels', () => {
    const placed = layoutXrayOrganPills(
      [
        { organ: { x: 640, y: 300 }, slot: { x: 1260, y: 20 }, text: 'Eye Heater • 22°C', color: '#fde047', bw: 140 },
        { organ: { x: 640, y: 350 }, slot: { x: 10, y: 780 }, text: 'Cold Gills • 6°C', color: '#38bdf8', bw: 130 },
      ],
      1280,
      800,
      { rightMargin: 156 }
    );
    assert.equal(placed.length, 2);
    // Legacy right strip still honoured: right edge of first pill stays left of 1280 - 156 = 1124
    assert.ok(placed[0]!.lx + placed[0]!.bw / 2 <= 1280 - 156 + 0.01);
    const halfH = xrayPillMetrics(1280).height / 2;
    assert.equal(placed[0]!.bh, 22);
    // No live HUD → worst-case fallback band: pill boxes clear top chrome (104) and Story card (190) by the pad
    assert.ok(placed[0]!.ly - halfH >= HUD_FALLBACK_TOP_INSET + HUD_PILL_PAD - 0.01);
    assert.ok(placed[1]!.lx - placed[1]!.bw / 2 >= 10 - 0.01);
    assert.ok(placed[1]!.ly + halfH <= 800 - hudFallbackBottomInset(1280) - HUD_PILL_PAD + 0.01);
  });

  it('separates overlapping organ pills vertically during steep dives or lunges', () => {
    const placed = layoutXrayOrganPills(
      [
        { organ: { x: 500, y: 320 }, slot: { x: 520, y: 280 }, text: 'Lungs 24%', color: '#ff9ab6', bw: 120 },
        { organ: { x: 510, y: 330 }, slot: { x: 528, y: 284 }, text: '♥ 8 bpm • Heart', color: '#ff5c7c', bw: 130 },
        { organ: { x: 505, y: 340 }, slot: { x: 524, y: 288 }, text: 'Rete Mirabile', color: '#fb923c', bw: 110 },
      ],
      1280,
      800
    );
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        assert.ok(
          Math.abs(placed[i]!.ly - placed[j]!.ly) >= 25.5,
          `Expected >= 25.5px vertical separation, got ${Math.abs(placed[i]!.ly - placed[j]!.ly)}`
        );
      }
    }
  });
});

describe('X-Ray pill HUD clearance (plans/fixed/pill-clamp-hud-clearance)', () => {
  // Live DOM rects measured 2026-12-03 (see the fix spec §1.1).
  const DESKTOP_RARE: HudLayout = {
    topInset: 61,
    bottomInset: 190,
    obstacles: [
      { x: 16, y: 74, w: 248, h: 252 },
      { x: 996, y: 74, w: 268, h: 173 },
      { x: 1210, y: 730, w: 52, h: 52 },
    ],
    viewportW: 1280,
    viewportH: 800,
  };
  const DESKTOP_HERO: HudLayout = {
    topInset: 61,
    bottomInset: 141,
    obstacles: [
      { x: 16, y: 74, w: 216, h: 604 },
      { x: 1016, y: 74, w: 248, h: 186 },
      { x: 1016, y: 268, w: 248, h: 163 },
    ],
    viewportW: 1280,
    viewportH: 800,
  };
  const MOBILE: HudLayout = { topInset: 104, bottomInset: 379, obstacles: [], viewportW: 390, viewportH: 844 };

  const spread = (w: number, h: number) => [
    { organ: { x: w * 0.5, y: h * 0.5 }, slot: { x: 20, y: 20 }, text: 'Top-left', color: '#ff5c7c', bw: 120 },
    { organ: { x: w * 0.5, y: h * 0.5 }, slot: { x: w - 20, y: 20 }, text: 'Top-right', color: '#ff9ab6', bw: 120 },
    { organ: { x: w * 0.5, y: h * 0.5 }, slot: { x: 30, y: h * 0.35 }, text: 'Left-mid', color: '#fde047', bw: 110 },
    { organ: { x: w * 0.5, y: h * 0.5 }, slot: { x: w - 30, y: h * 0.3 }, text: 'Right-mid', color: '#38bdf8', bw: 110 },
    { organ: { x: w * 0.5, y: h * 0.5 }, slot: { x: w * 0.5, y: h - 10 }, text: 'Bottom', color: '#4ade80', bw: 130 },
  ];

  const assertClear = (placed: XrayOrganPillPlaced[], hud: HudLayout, extra: ReadonlyArray<{ x: number; y: number; w: number; h: number }> = []) => {
    for (const p of placed) {
      assert.ok(p.ly - p.bh / 2 >= hud.topInset + HUD_PILL_PAD - 0.01, `${p.text} under top chrome: ${p.ly}`);
      assert.ok(p.ly + p.bh / 2 <= hud.viewportH - hud.bottomInset - HUD_PILL_PAD + 0.01, `${p.text} under Story card: ${p.ly}`);
      for (const r of [...hud.obstacles, ...extra]) {
        assert.ok(!pillHitsRect(p.lx, p.ly, p.bw, p.bh, r, HUD_PILL_PAD - 0.01), `${p.text} hits HUD rect ${JSON.stringify(r)}`);
      }
    }
  };

  it('desktop rare-episode HUD: pills clear top bar, mission/globe cards and the tallest Story card', () => {
    const placed = layoutXrayOrganPills(spread(1280, 800), 1280, 800, { hud: DESKTOP_RARE });
    assert.equal(placed.length, 5);
    assertClear(placed, DESKTOP_RARE);
  });

  it('mobile HUD: pills stay between the telemetry bar and a 379 px Story card', () => {
    const placed = layoutXrayOrganPills(spread(390, 844), 390, 844, { hud: MOBILE });
    assert.equal(placed.length, 5);
    assert.ok(placed.every((p) => p.bh === 20));
    assertClear(placed, MOBILE);
    const halfH = xrayPillMetrics(390).height / 2;
    assert.ok(placed.every((p) => p.ly >= 104 + 8 + halfH - 0.01 && p.ly <= 844 - 379 - 8 - halfH + 0.01));
  });

  it('Hero Diver HUD: pills clear both side columns and keep >= 26 px separation', () => {
    const pills = [
      { organ: { x: 300, y: 400 }, slot: { x: 120, y: 300 }, text: 'Lungs 24%', color: '#ff9ab6', bw: 120 },
      { organ: { x: 310, y: 410 }, slot: { x: 126, y: 304 }, text: '♥ 8 bpm • Heart', color: '#ff5c7c', bw: 130 },
      { organ: { x: 900, y: 300 }, slot: { x: 1150, y: 200 }, text: 'Rete Mirabile', color: '#fb923c', bw: 110 },
    ];
    const placed = layoutXrayOrganPills(pills, 1280, 800, { hud: DESKTOP_HERO });
    assertClear(placed, DESKTOP_HERO);
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i]!;
        const b = placed[j]!;
        if (Math.abs(a.lx - b.lx) < (a.bw + b.bw) / 2 + 6) {
          assert.ok(Math.abs(a.ly - b.ly) >= 25.5, `${a.text} vs ${b.text} overlap`);
        }
      }
    }
  });

  it('Tier 4 card exclusion only reserves the card rect, not a full-height strip', () => {
    const hud: HudLayout = { ...MOBILE, obstacles: [] };
    const card = swordfishTempPanelRect(390, 844);
    const above = layoutXrayOrganPills(
      [{ organ: { x: 200, y: 400 }, slot: { x: 380, y: 420 }, text: 'Eye Heater • 22°C', color: '#fde047', bw: 110 }],
      390,
      844,
      { hud, exclusions: [card] }
    );
    // Below the card's y-range the pill may run to the right margin (no 40%-of-phone strip).
    assert.ok(above[0]!.lx + above[0]!.bw / 2 > card.x, 'pill should be allowed beside/under the card column');
    assertClear(above, hud, [card]);
    const inside = layoutXrayOrganPills(
      [{ organ: { x: 200, y: 300 }, slot: { x: card.x + card.w / 2, y: card.y + card.h / 2 }, text: 'Eye Heater', color: '#fde047', bw: 90 }],
      390,
      844,
      { hud, exclusions: [card] }
    );
    assertClear(inside, hud, [card]);
  });

  it('falls back to worst-case insets when the HUD is omitted, null, or measured at another size', () => {
    for (const [w, h] of [
      [1280, 800],
      [390, 844],
    ] as const) {
      const slot = [{ organ: { x: 10, y: 10 }, slot: { x: w / 2, y: 0 }, text: 'Top', color: '#fff', bw: 60 }];
      const low = [{ organ: { x: 10, y: 10 }, slot: { x: w / 2, y: h }, text: 'Low', color: '#fff', bw: 60 }];
      const halfH = xrayPillMetrics(w).height / 2;
      for (const hud of [undefined, null, { ...DESKTOP_RARE, viewportW: w + 1 }]) {
        const top = layoutXrayOrganPills(slot, w, h, { hud })[0]!;
        const bottom = layoutXrayOrganPills(low, w, h, { hud })[0]!;
        assert.equal(top.ly, HUD_FALLBACK_TOP_INSET + HUD_PILL_PAD + halfH);
        assert.equal(bottom.ly, h - hudFallbackBottomInset(w) - HUD_PILL_PAD - halfH);
      }
    }
    assert.equal(hudFallbackBottomInset(1280), 190);
    assert.equal(hudFallbackBottomInset(768), 380);
  });

  it('returns no pills when the safe band collapses (short landscape phone)', () => {
    const hud: HudLayout = { topInset: 104, bottomInset: 300, obstacles: [], viewportW: 844, viewportH: 390 };
    const placed = layoutXrayOrganPills(spread(844, 390), 844, 390, { hud });
    assert.deepEqual(placed, []);
  });

  it('is deterministic for identical inputs', () => {
    const a = layoutXrayOrganPills(spread(1280, 800), 1280, 800, { hud: DESKTOP_RARE });
    const b = layoutXrayOrganPills(spread(1280, 800), 1280, 800, { hud: DESKTOP_RARE });
    assert.deepEqual(a, b);
  });

  it('cinema mode (HUD faded out) lets pills use the whole canvas minus the pad', () => {
    const hud: HudLayout = { topInset: 0, bottomInset: 0, obstacles: [], viewportW: 1280, viewportH: 800 };
    const placed = layoutXrayOrganPills(spread(1280, 800), 1280, 800, { hud });
    assert.ok(placed.some((p) => p.ly - p.bh / 2 < 61), 'a pill may now sit where the top bar was');
    assert.ok(placed.some((p) => p.ly + p.bh / 2 > 800 - 141), 'a pill may now sit where the Story card was');
    assertClear(placed, hud);
  });
});

describe('Episode 14: Cape Gannet & The Sardine Run — 100 km/h Plunge-Dive', () => {
  it('registers Wild Coast Indian Ocean metadata, 4 clickable facts, and standalone Atlas pin', () => {
    const meta = EPISODE_CATALOG.gannet_plunge_dive;
    assert.equal(meta.id, 'gannet_plunge_dive');
    assert.deepEqual(meta.chapterBoundariesSec, [28, 56, 82]);
    assert.equal(meta.location.lat, -31.6);
    assert.equal(meta.location.lon, 29.6);
    assert.equal(classifyAtlasCluster(meta.location.lat, meta.location.lon), null);

    assert.ok(getEpisodeFeatureFact('gannet_plunge_dive', 'gannet_airbags').desc.includes('air sacs'));
    assert.ok(getEpisodeFeatureFact('gannet_plunge_dive', 'gannet_beak_skull').desc.includes('nostrils'));
    assert.ok(getEpisodeFeatureFact('gannet_plunge_dive', 'gannet_wings').desc.includes('M-shape'));
    assert.ok(getEpisodeFeatureFact('gannet_plunge_dive', 'gannet_baitball').desc.includes('Agulhas'));
  });

  it('models powered plunge acceleration, 1.0x real-speed splash -> rewind -> 0.22x slow-mo replay, underwater wing flight, and gulp', () => {
    const soar = computeGannetPlungeKinematics(8, 800);
    assert.ok(soar.altM > 24 && soar.chapter === 0 && soar.bpm > 140);

    // Pure shared parametric evaluator checks
    const evalEntry = evaluateGannetImpact(0.67, 800);
    assert.ok(evalEntry.gForce > 18.5, `Expected ~19 g peak impact at u=0.67, got ${evalEntry.gForce}`);
    assert.ok(evalEntry.airbagInflate > 0.94);

    // Beat 2a: 1.0x Real-Speed snap + aftermath
    const realEntry = computeGannetPlungeKinematics(33.57, 800);
    assert.equal(realEntry.chapter, 1);
    assert.equal(realEntry.ch2Beat, 'real_speed');
    assert.equal(realEntry.replayActive, false);
    assert.ok(realEntry.gForce > 15, `Expected >15 g at real-speed water breach, got ${realEntry.gForce}`);

    // Beat 2b: Rewind scrub (impactU: 1 -> 0 + cyan flash)
    const rewind = computeGannetPlungeKinematics(36.5, 800);
    assert.equal(rewind.chapter, 1);
    assert.equal(rewind.ch2Beat, 'rewind');
    assert.ok(rewind.rewindFlash > 0.5, 'Beat 2b should emit translucent cyan rewind flash');

    // Beat 2c: 0.22x Slow-Mo Replay
    const impact = computeGannetPlungeKinematics(43.57, 800);
    assert.equal(impact.chapter, 1);
    assert.equal(impact.ch2Beat, 'slow_mo');
    assert.equal(impact.replayActive, true);
    assert.ok(impact.slowMoAmt > 0.8, 'Beat 2c should engage 0.22x impact slow-mo');
    assert.ok(impact.gForce > 15, `Expected peak impact >15 g, got ${impact.gForce}`);
    assert.ok(impact.airbagInflate > 0.9, 'Chest airbags should be inflated at impact');
    assert.equal(impact.wingFold, 1.0, 'Wings should lock into needle spear at entry');

    // Beat 2d: Live Settle
    const liveAfter = computeGannetPlungeKinematics(47.4, 800);
    assert.equal(liveAfter.chapter, 1);
    assert.equal(liveAfter.ch2Beat, 'live_after');
    assert.equal(liveAfter.replayActive, false);

    const pursuit = computeGannetPlungeKinematics(64, 800);
    assert.equal(pursuit.chapter, 2);
    assert.ok(pursuit.altM < -8, `Expected underwater pursuit below -8 m, got ${pursuit.altM}`);
    assert.ok(pursuit.wingFold < 0.3 && pursuit.flapAmp > 0.8, 'Wings should unfold and flap underwater');
    assert.ok(pursuit.bpm < 60, 'Diving bradycardia should slow avian heart rate underwater');

    const gulp = computeGannetPlungeKinematics(79, 800);
    assert.equal(gulp.chapter, 3);
    assert.ok(gulp.stomachFill > 0.8, 'Sardine should be swallowed underwater in Ch 4');

    const ep = createGannetPlungeState(640, 1280, 800);
    let realImpactSeen = false;
    let rewindSeen = false;
    let slowMoSeen = false;
    let splashSeen = false;
    for (let i = 0; i < 450 && !ep.completed; i++) {
      const r = stepGannetPlungeEpisode(ep, 0.25, 1280, 800);
      if (r.realImpactStarted) realImpactSeen = true;
      if (r.rewindStarted) rewindSeen = true;
      if (r.slowMoStarted) slowMoSeen = true;
      if (r.splashHit) splashSeen = true;
    }
    assert.equal(ep.completed, true);
    assert.equal(realImpactSeen, true);
    assert.equal(rewindSeen, true);
    assert.equal(slowMoSeen, true);
    assert.equal(splashSeen, true);
    assert.ok(ep.altM > 8, 'Gannet should launch back into the Wild Coast sky by end of Ch 4');
  });

  it('maintains C0 continuity across all chapter boundaries and Ch 2 beat seams', () => {
    for (const [seam, eps] of [
      [24, 0.02],
      [33.4, 0.001],
      [36.0, 0.001],
      [37.0, 0.001],
      [46.8, 0.001],
      [48, 0.02],
      [72, 0.02],
    ] as const) {
      const before = computeGannetPlungeKinematics(seam - eps, 800);
      const after = computeGannetPlungeKinematics(seam + eps, 800);
      assert.ok(Math.abs(after.altM - before.altM) < 0.25, `altM jumped at t=${seam}: ${before.altM} -> ${after.altM}`);
      assert.ok(Math.abs(after.xNorm - before.xNorm) < 0.01, `xNorm jumped at t=${seam}: ${before.xNorm} -> ${after.xNorm}`);
      assert.ok(Math.abs(after.pitchRad - before.pitchRad) < 0.06, `pitch jumped at t=${seam}: ${before.pitchRad} -> ${after.pitchRad}`);
      assert.ok(Math.abs(after.wingFold - before.wingFold) < 0.05, `wingFold jumped at t=${seam}: ${before.wingFold} -> ${after.wingFold}`);
      assert.ok(Math.abs(after.speedKmh - before.speedKmh) < 2.5, `speedKmh jumped at t=${seam}: ${before.speedKmh} -> ${after.speedKmh}`);
      assert.ok(Math.abs(after.bpm - before.bpm) <= 3, `bpm jumped at t=${seam}: ${before.bpm} -> ${after.bpm}`);
      assert.ok(Math.abs(after.cameraAltM - before.cameraAltM) < 0.25, `cameraAltM jumped at t=${seam}`);
      assert.ok(Math.abs(after.scenePxPerM - before.scenePxPerM) < 0.8, `scenePxPerM jumped at t=${seam}`);
    }
  });
});

describe('Episode 15: Giant Australian Cuttlefish — The Living Hypnotic Billboard', () => {
  it('registers Upper Spencer Gulf Australia metadata, 4 clickable facts, and standalone Atlas pin', () => {
    const meta = EPISODE_CATALOG.cuttlefish_hypnosis;
    assert.equal(meta.id, 'cuttlefish_hypnosis');
    assert.deepEqual(meta.chapterBoundariesSec, [32, 61, 90]);
    assert.equal(meta.location.lat, -33.0);
    assert.equal(meta.location.lon, 137.7);
    assert.equal(classifyAtlasCluster(meta.location.lat, meta.location.lon), null);

    assert.ok(getEpisodeFeatureFact('cuttlefish_hypnosis', 'cuttlefish_skin').desc.includes('chromatophores'));
    assert.ok(getEpisodeFeatureFact('cuttlefish_hypnosis', 'cuttlefish_cuttlebone').desc.includes('aragonite'));
    assert.ok(getEpisodeFeatureFact('cuttlefish_hypnosis', 'cuttlefish_tentacles').desc.includes('25 milliseconds'));
    assert.ok(getEpisodeFeatureFact('cuttlefish_hypnosis', 'cuttlefish_ink_decoy').desc.includes('pseudomorph'));
  });

  it('models 3D papillae morph, 2.5 Hz Passing Cloud hypnosis, 1.0x real-speed 25 ms harpoon -> rewind -> 50x slow-mo replay, and ink pseudomorph escape', () => {
    const rock = computeCuttlefishHypnosisKinematics(3);
    assert.equal(rock.chapter, 0);
    assert.ok(rock.camoAmount > 0.9 && rock.papillaeAmount > 0.9, 'Ch 1 should begin camouflaged with spiky 3D papillae');

    const cloud = computeCuttlefishHypnosisKinematics(38);
    assert.equal(cloud.chapter, 1);
    assert.ok(cloud.cloudAmp > 0.9 && cloud.cloudHz >= 2.4, 'Ch 2 should fire 2.5 Hz Passing Cloud waves');
    assert.ok(cloud.crabFrozen > 0.9, 'Crab should freeze under Passing Cloud hypnosis');
    assert.equal(cloud.papillaeAmount, 0, 'Skin should flatten glass-smooth during Passing Cloud');

    // Pure shared parametric evaluator checks
    const evalShoot = evaluateCuttlefishStrike(0.18);
    assert.ok(evalShoot.tentacleExt > 0.75 && evalShoot.clubSpeedMps >= 12, 'Evaluator should snap tentacles out cleanly');
    const evalGrab = evaluateCuttlefishStrike(0.3125);
    assert.equal(evalGrab.strikeMs, 25.0);
    assert.equal(evalGrab.crabHeld, true);

    // Beat 3a: 1.0x Real-Speed snap + aftermath
    const realSnap = computeCuttlefishHypnosisKinematics(49.5);
    assert.equal(realSnap.chapter, 2);
    assert.equal(realSnap.ch3Beat, 'real_speed');
    assert.equal(realSnap.replayActive, false);
    assert.ok(realSnap.tentacleExt > 0.5, 'Beat 3a should extend tentacles at 1.0x real speed');
    const realAftermath = computeCuttlefishHypnosisKinematics(51.0);
    assert.equal(realAftermath.ch3Beat, 'real_speed');
    assert.equal(realAftermath.crabHeld, true, 'Beat 3a aftermath should already hold the snared crab');

    // Beat 3b: Rewind scrub (strikeU: 1 -> 0 + cyan flash)
    const rewind = computeCuttlefishHypnosisKinematics(52.7);
    assert.equal(rewind.chapter, 2);
    assert.equal(rewind.ch3Beat, 'rewind');
    assert.ok(rewind.rewindFlash > 0.5, 'Beat 3b should emit translucent cyan rewind flash');

    // Beat 3c: 50x Slow-Mo Replay
    const strike = computeCuttlefishHypnosisKinematics(57.7);
    assert.equal(strike.chapter, 2);
    assert.equal(strike.ch3Beat, 'slow_mo');
    assert.equal(strike.replayActive, true);
    assert.equal(strike.inBulletTime, true, 'Beat 3c should engage 50x slow-mo replay during tentacle launch');
    assert.ok(strike.tentacleExt > 0.8, `Expected ballistic tentacle extension >0.8, got ${strike.tentacleExt}`);

    // Beat 3d: Live Settle
    const liveAfter = computeCuttlefishHypnosisKinematics(69.5);
    assert.equal(liveAfter.chapter, 2);
    assert.equal(liveAfter.ch3Beat, 'live_after');
    assert.equal(liveAfter.replayActive, false);

    const decoy = computeCuttlefishHypnosisKinematics(78);
    assert.equal(decoy.chapter, 3);
    assert.equal(decoy.inkActive, true, 'Ch 4 should spawn sculpted ink pseudomorph decoy');
    assert.equal(decoy.dolphinActive, true, 'Ch 4 should animate Spencer Gulf bottlenose dolphin ambush');
    assert.ok(decoy.jetBurst > 0.5 && decoy.skirtDir === -1, 'Siphon jet should propel cuttlefish backward');

    const vanish = computeCuttlefishHypnosisKinematics(90);
    assert.ok(vanish.camoAmount > 0.95 && vanish.papillaeAmount > 0.95, 'Cuttlefish should vanish back into rock by end of Ch 4');

    const ep = createCuttlefishHypnosisState(640, 1280, 800);
    let cloudSeen = false;
    let realStrikeSeen = false;
    let rewindSeen = false;
    let strikeSeen = false;
    let inkSeen = false;
    for (let i = 0; i < 480 && !ep.completed; i++) {
      const r = stepCuttlefishHypnosisEpisode(ep, 0.25);
      if (r.passingCloudStarted) cloudSeen = true;
      if (r.realStrikeStarted) realStrikeSeen = true;
      if (r.rewindStarted) rewindSeen = true;
      if (r.slowMoStarted && r.bulletStrikeStarted) strikeSeen = true;
      if (r.siphonInkFired) inkSeen = true;
    }
    assert.equal(ep.completed, true);
    assert.equal(cloudSeen, true);
    assert.equal(realStrikeSeen, true);
    assert.equal(rewindSeen, true);
    assert.equal(strikeSeen, true);
    assert.equal(inkSeen, true);
    const tel = getEpisodeTelemetry(ep);
    assert.ok(tel.depthM >= 4 && tel.depthM <= 8 && tel.pressureAtm >= 1.4 && tel.pressureAtm <= 1.8);
  });

  it('maintains C0 continuity across all chapter boundaries and Ch 3 beat seams (zero position, pitch, or morph blips)', () => {
    for (const seam of [24, 48, 49.4, 52.2, 53.2, 67.6, 72]) {
      const before = computeCuttlefishHypnosisKinematics(seam - 0.02);
      const after = computeCuttlefishHypnosisKinematics(seam + 0.02);
      assert.ok(Math.abs(after.cx - before.cx) < 0.005, `cx jumped at t=${seam}: ${before.cx} -> ${after.cx}`);
      assert.ok(Math.abs(after.cy - before.cy) < 0.005, `cy jumped at t=${seam}: ${before.cy} -> ${after.cy}`);
      assert.ok(Math.abs(after.pitchRad - before.pitchRad) < 0.015, `pitch jumped at t=${seam}: ${before.pitchRad} -> ${after.pitchRad}`);
      assert.ok(Math.abs(after.camoAmount - before.camoAmount) < 0.02, `camo jumped at t=${seam}`);
      assert.ok(Math.abs(after.papillaeAmount - before.papillaeAmount) < 0.02, `papillae jumped at t=${seam}`);
      assert.ok(Math.abs(after.depthM - before.depthM) < 0.05, `depth jumped at t=${seam}`);
      assert.ok(Math.abs(after.bpm - before.bpm) <= 2, `bpm jumped at t=${seam}: ${before.bpm} -> ${after.bpm}`);
    }
  });
});

describe('Episode 16: Peacock Mantis Shrimp — The Crossbow Cavitation Boxer', () => {
  it('registers Great Barrier Reef Coral Sea metadata, 4 clickable facts, and standalone Atlas pin', () => {
    const meta = EPISODE_CATALOG.mantis_shrimp_strike;
    assert.equal(meta.id, 'mantis_shrimp_strike');
    assert.deepEqual(meta.chapterBoundariesSec, [33, 63, 96]);
    assert.equal(meta.location.lat, -18.3);
    assert.equal(meta.location.lon, 147.7);
    assert.equal(classifyAtlasCluster(meta.location.lat, meta.location.lon), null);

    assert.ok(getEpisodeFeatureFact('mantis_shrimp_strike', 'mantis_saddle_spring').desc.includes('meral saddle'));
    assert.ok(getEpisodeFeatureFact('mantis_shrimp_strike', 'mantis_dactyl_club').desc.includes('Bouligand'));
    assert.ok(getEpisodeFeatureFact('mantis_shrimp_strike', 'mantis_cavitation_flash').desc.includes('sonoluminescence'));
    assert.ok(getEpisodeFeatureFact('mantis_shrimp_strike', 'mantis_trinocular_eyes').desc.includes('16 photoreceptor'));
  });

  it('models 16-channel scan, saddle crossbow load, 1.0x real-speed punch -> rewind -> 500x slow-mo replay, and meral-spread victory', () => {
    const scan = computeMantisShrimpKinematics(14);
    assert.equal(scan.chapter, 0);
    assert.ok(scan.scanAlpha > 0.8, 'Ch 1 should project 16-channel trinocular lock scan');

    const cocked = computeMantisShrimpKinematics(45);
    assert.equal(cocked.chapter, 1);
    assert.ok(cocked.saddleLoad > 0.95 && cocked.latchLocked > 0.95, 'Ch 2 should lock loaded meral saddle');
    assert.ok(cocked.operculumShut > 0.95, 'Snail should close its operculum during crossbow load');

    // Shared parametric evaluator unit checks
    const evalHit1 = evaluateMantisStrike(0.3);
    assert.ok(evalHit1.impactForceN >= 1400, `Expected ~1,500 N Hit #1 from evaluateMantisStrike, got ${evalHit1.impactForceN}`);
    assert.ok(evalHit1.clubExt > 0.95);
    const evalHit2 = evaluateMantisStrike(0.62);
    assert.ok(evalHit2.cavTempC > 4000, `Expected >4,000°C cavitation from evaluateMantisStrike, got ${evalHit2.cavTempC}`);
    assert.ok(evalHit2.flashAlpha > 0.9);

    // Beat 3a: 1.0x Real-Speed snap + aftermath
    const realSnap = computeMantisShrimpKinematics(48.90);
    assert.equal(realSnap.chapter, 2);
    assert.equal(realSnap.ch3Beat, 'real_speed');
    assert.equal(realSnap.replayActive, false);
    assert.ok(realSnap.strikeU > 0 && realSnap.strikeU < 1);
    const realAftermath = computeMantisShrimpKinematics(50.5);
    assert.equal(realAftermath.ch3Beat, 'real_speed');
    assert.ok(realAftermath.shellBroken > 0.95, 'Real-speed aftermath should already show shattered shell');

    // Aspect-ratio-locked boxer gap across 16:10 and 16:9 screens
    const cockedFrame = { ...cocked, bulletBlend: 0 };
    const coords1280 = computeMantisActorScreenCoords(cockedFrame, 1280, 800);
    const coords1920 = computeMantisActorScreenCoords(cockedFrame, 1920, 1080);
    const gapRatio1280 = (coords1280.snailX - coords1280.shrimpX) / coords1280.L;
    const gapRatio1920 = (coords1920.snailX - coords1920.shrimpX) / coords1920.L;
    assert.ok(Math.abs(gapRatio1280 - 0.62) < 0.03, `Expected ~0.62*L gap on 1280x800, got ${gapRatio1280}`);
    assert.ok(Math.abs(gapRatio1920 - 0.62) < 0.03, `Expected ~0.62*L gap on 1920x1080, got ${gapRatio1920}`);

    // Beat 3b: Rewind scrub (u: 1 -> 0 + cyan flash)
    const rewind = computeMantisShrimpKinematics(52.2);
    assert.equal(rewind.ch3Beat, 'rewind');
    assert.ok(rewind.rewindFlash > 0.5, 'Rewind beat should emit translucent cyan rewind flash');

    // Beat 3c: 500x Slow-Mo Replay (Hit #1 at u=0.30 -> t=57.35, Hit #2 at u=0.62 -> t=62.31, shatter at t=66.5)
    const hit1 = computeMantisShrimpKinematics(57.35);
    assert.equal(hit1.chapter, 2);
    assert.equal(hit1.ch3Beat, 'slow_mo');
    assert.equal(hit1.replayActive, true);
    assert.equal(hit1.inBulletTime, true);
    assert.ok(hit1.impactForceN >= 1400, `Expected ~1,500 N Hit #1, got ${hit1.impactForceN}`);
    assert.ok(hit1.clubExt > 0.95);

    const hit2 = computeMantisShrimpKinematics(62.31);
    assert.equal(hit2.chapter, 2);
    assert.equal(hit2.ch3Beat, 'slow_mo');
    assert.ok(hit2.cavTempC > 4000, `Expected >4,000°C cavitation peak, got ${hit2.cavTempC}`);
    assert.ok(hit2.flashAlpha > 0.9, 'Expected bright sonoluminescence flash at Hit #2');

    const shatter = computeMantisShrimpKinematics(66.5);
    assert.ok(shatter.shellBroken > 0.95 && shatter.shellCrack > 0.95, 'Snail shell should shatter after Hit #2');

    // Beat 3d: Back to Live (1.0x)
    const liveAfter = computeMantisShrimpKinematics(70.0);
    assert.equal(liveAfter.ch3Beat, 'live_after');
    assert.equal(liveAfter.replayActive, false);

    const display = computeMantisShrimpKinematics(86);
    assert.equal(display.chapter, 3);
    assert.equal(display.fishActive, true, 'Picasso Triggerfish should inspect burrow in Ch 4');
    assert.ok(display.meralSpread > 0.9, 'Shrimp should flare circular-polarized meral display');
    assert.ok(display.stomachFill > 0.95, 'Stomach should fill during Ch 4 burrow feast');

    const ep = createMantisShrimpState(640, 1280, 800);
    let saddleSeen = false;
    let realSnapSeen = false;
    let rewindSeen = false;
    let hit1Seen = false;
    let hit2Seen = false;
    let meralSeen = false;
    for (let i = 0; i < 550 && !ep.completed; i++) {
      const r = stepMantisShrimpEpisode(ep, 0.25);
      if (r.saddleLoadStarted) saddleSeen = true;
      if (r.realSpeedSnapFired) realSnapSeen = true;
      if (r.rewindStarted) rewindSeen = true;
      if (r.hit1ImpactFired) hit1Seen = true;
      if (r.hit2CavitationFired) hit2Seen = true;
      if (r.meralDisplayStarted) meralSeen = true;
    }
    assert.equal(ep.completed, true);
    assert.equal(saddleSeen, true);
    assert.equal(realSnapSeen, true);
    assert.equal(rewindSeen, true);
    assert.equal(hit1Seen, true);
    assert.equal(hit2Seen, true);
    assert.equal(meralSeen, true);
    const tel = getEpisodeTelemetry(ep);
    assert.equal(tel.depthM, 8);
    assert.equal(tel.pressureAtm, 1.8);
  });

  it('maintains C0 continuity across all chapter boundaries (zero position, pitch, or morph blips)', () => {
    for (const seam of [24, 48, 72]) {
      const before = computeMantisShrimpKinematics(seam - 0.02);
      const after = computeMantisShrimpKinematics(seam + 0.02);
      assert.ok(Math.abs(after.mx - before.mx) < 0.005, `mx jumped at t=${seam}: ${before.mx} -> ${after.mx}`);
      assert.ok(Math.abs(after.my - before.my) < 0.005, `my jumped at t=${seam}: ${before.my} -> ${after.my}`);
      assert.ok(Math.abs(after.pitchRad - before.pitchRad) < 0.01, `pitch jumped at t=${seam}: ${before.pitchRad} -> ${after.pitchRad}`);
      assert.ok(Math.abs(after.saddleLoad - before.saddleLoad) < 0.02, `saddleLoad jumped at t=${seam}`);
      assert.ok(Math.abs(after.clubExt - before.clubExt) < 0.02, `clubExt jumped at t=${seam}`);
      assert.ok(Math.abs(after.shellCrack - before.shellCrack) < 0.02, `shellCrack jumped at t=${seam}`);
      assert.ok(Math.abs(after.bpm - before.bpm) <= 2, `bpm jumped at t=${seam}: ${before.bpm} -> ${after.bpm}`);
    }
  });
});

describe('Episode 17 — Reef Manta Ray ("The Ricochet Cyclone" at Hanifaru Bay)', () => {
  it('models tidal trap lobe unfurl, 360-deg barrel-rolls, 0%-clog ricochet lens, and cyclone wall', () => {
    const meta = EPISODE_CATALOG.manta_ricochet;
    assert.equal(meta.id, 'manta_ricochet');
    assert.ok(Math.abs(meta.location.lat - 5.17) < 0.2 && Math.abs(meta.location.lon - 73.15) < 0.2);

    const ch1Start = computeMantaRicochetKinematics(2);
    assert.equal(ch1Start.chapter, 0);
    assert.equal(ch1Start.lobeUnfurl, 0);
    assert.equal(ch1Start.clogPct, 0);

    const ch1Open = computeMantaRicochetKinematics(20);
    assert.equal(ch1Open.chapter, 0);
    assert.ok(ch1Open.lobeUnfurl > 0.95, 'Cephalic lobes should unfurl inside plankton ribbon');
    assert.ok(ch1Open.mouthGape > 0.9, 'Terminal mouth should gape open for ram filtration');

    const ch2Mid = computeMantaRicochetKinematics(31.2);
    assert.equal(ch2Mid.chapter, 1);
    assert.ok(ch2Mid.bellyFlash > 0.2, 'Barrel-roll backflip should expose pearl-white ventral belly');
    assert.equal(ch2Mid.clogPct, 0);

    const ch3Lens = computeMantaRicochetKinematics(60);
    assert.equal(ch3Lens.chapter, 2);
    assert.ok(ch3Lens.ricochetLensAlpha > 0.95, 'Micro Cross-Section Ricochet Lens should be open in Ch 3');
    assert.ok(ch3Lens.capturePct >= 90, `Expected >=90% ricochet capture, got ${ch3Lens.capturePct}`);
    assert.equal(ch3Lens.clogPct, 0, 'Ricochet filter must remain at 0.0% clog');

    const ch4Cyclone = computeMantaRicochetKinematics(82);
    assert.equal(ch4Cyclone.chapter, 3);
    assert.ok(ch4Cyclone.companionAlpha > 0.95, 'Six companion mantas should form the living cyclone wall');
    assert.ok(ch4Cyclone.cycloneBlend > 0.95);
    assert.ok(ch4Cyclone.stomachFill > 0.75);

    const ep = createMantaRicochetState(640, 1280, 800);
    let lobeSeen = false;
    let rollSeen = false;
    let lensSeen = false;
    let cycSeen = false;
    for (let i = 0; i < 550 && !ep.completed; i++) {
      const r = stepMantaRicochetEpisode(ep, 0.25);
      if (r.lobeUnfurlStarted) lobeSeen = true;
      if (r.barrelRollStarted) rollSeen = true;
      if (r.ricochetLensOpened) lensSeen = true;
      if (r.cycloneJoined) cycSeen = true;
      assert.equal(ep.clogPct, 0);
    }
    assert.equal(ep.completed, true);
    assert.equal(lobeSeen, true);
    assert.equal(rollSeen, true);
    assert.equal(lensSeen, true);
    assert.equal(cycSeen, true);

    const layout = computeMantaActorScreenCoords(ep, 1280, 800);
    assert.ok(Number.isFinite(layout.cx) && Number.isFinite(layout.mouthX));
    const tel = getEpisodeTelemetry(ep);
    assert.ok(tel.depthM >= 2 && tel.depthM <= 18);
    assert.equal(tel.tempText, '28.0°C');
  });

  it('maintains C0 continuity across all chapter boundaries (zero position, pitch, or morph blips)', () => {
    for (const seam of [24, 48, 72]) {
      const before = computeMantaRicochetKinematics(seam - 0.02);
      const after = computeMantaRicochetKinematics(seam + 0.02);
      assert.ok(Math.abs(after.mantaX - before.mantaX) < 0.005, `mantaX jumped at t=${seam}: ${before.mantaX} -> ${after.mantaX}`);
      assert.ok(Math.abs(after.mantaY - before.mantaY) < 0.005, `mantaY jumped at t=${seam}: ${before.mantaY} -> ${after.mantaY}`);
      assert.ok(Math.abs(after.pitchRad - before.pitchRad) < 0.015, `pitchRad jumped at t=${seam}: ${before.pitchRad} -> ${after.pitchRad}`);
      assert.ok(Math.abs(after.lobeUnfurl - before.lobeUnfurl) < 0.02, `lobeUnfurl jumped at t=${seam}`);
      assert.ok(Math.abs(after.ricochetLensAlpha - before.ricochetLensAlpha) < 0.02, `ricochetLensAlpha jumped at t=${seam}`);
      assert.ok(Math.abs(after.companionAlpha - before.companionAlpha) < 0.02, `companionAlpha jumped at t=${seam}`);
      assert.ok(Math.abs(after.bpm - before.bpm) <= 2, `bpm jumped at t=${seam}: ${before.bpm} -> ${after.bpm}`);
    }
  });
});

describe('Episode 18 — Marbled Electric Ray ("The 200-Volt Living Battery")', () => {
  it('models 15 µV Lorenzini sense, 500-cell series battery, 4-beat 200 V forensic replay, and recharge', () => {
    const meta = EPISODE_CATALOG.electric_ray_battery;
    assert.equal(meta.id, 'electric_ray_battery');
    assert.ok(Math.abs(meta.location.lat - 37.5) < 0.2 && Math.abs(meta.location.lon - 15.2) < 0.2);

    assert.ok(getEpisodeFeatureFact('electric_ray_battery', 'electric_ray_organs').desc.includes('500'));
    assert.ok(getEpisodeFeatureFact('electric_ray_battery', 'electric_ray_lorenzini').desc.includes('15'));
    assert.ok(getEpisodeFeatureFact('electric_ray_battery', 'electric_ray_dipole').desc.includes('dipole'));
    assert.ok(getEpisodeFeatureFact('electric_ray_battery', 'electric_ray_spiracles').desc.includes('spiracles'));

    const keys = EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.electric_ray_battery;
    assert.equal(keys.length, 12);

    const ch1Lock = computeElectricRayKinematics(20);
    assert.equal(ch1Lock.chapter, 0);
    assert.ok(ch1Lock.sandCloak > 0.85, 'Ray stays camouflaged beneath sand cloak in Ch 1');
    assert.ok(ch1Lock.lorenziniGlow > 0.9, 'Ampullae of Lorenzini should lock onto mullet');
    assert.ok(ch1Lock.preyBioMicroV > 14, `Expected >=14 µV prey signal, got ${ch1Lock.preyBioMicroV}`);

    const ch2Primed = computeElectricRayKinematics(45);
    assert.equal(ch2Primed.chapter, 1);
    assert.ok(ch2Primed.chargePct > 99, 'Series electrocyte battery should prime to 100%');

    const peakDischarge = evaluateElectricRayDischarge(0.5);
    assert.ok(peakDischarge.voltageV >= 175, `Expected ~200 V peak, got ${peakDischarge.voltageV}`);
    assert.ok(peakDischarge.eodFreqHz >= 200, `Expected >=200 Hz EOD, got ${peakDischarge.eodFreqHz}`);
    assert.ok(peakDischarge.dipoleAlpha > 0.95);
    assert.equal(evaluateElectricRayDischarge(1).mulletStunned, 1);
    assert.equal(Math.round(evaluateElectricRayDischarge(1).chargePct), 24);

    const beat3a = computeElectricRayKinematics(48.8);
    assert.equal(beat3a.ch3Beat, 'real_speed');
    assert.equal(beat3a.replayActive, false);

    const beat3b = computeElectricRayKinematics(52.0);
    assert.equal(beat3b.ch3Beat, 'rewind');
    assert.ok(beat3b.rewindFlash > 0.5);

    const beat3c = computeElectricRayKinematics(60.0);
    assert.equal(beat3c.ch3Beat, 'slow_mo');
    assert.equal(beat3c.replayActive, true);
    assert.ok(beat3c.voltageV >= 150, `Expected >=150 V during slow-mo volley, got ${beat3c.voltageV}`);
    const beat3cPeak = computeElectricRayKinematics(61.0);
    assert.ok(beat3cPeak.voltageV >= 195, `Expected ~200 V pulse peak, got ${beat3cPeak.voltageV}`);

    const ep = createElectricRayBatteryState(640, 1280, 800);
    let pingSeen = false;
    let humSeen = false;
    let shockSeen = false;
    let rewindSeen = false;
    let volleySeen = false;
    let burySeen = false;
    for (let i = 0; i < 600 && !ep.completed; i++) {
      const r = stepElectricRayBatteryEpisode(ep, 0.25);
      if (r.lorenziniPingFired) pingSeen = true;
      if (r.chargeHumStarted) humSeen = true;
      if (r.realSpeedShockFired) shockSeen = true;
      if (r.rewindStarted) rewindSeen = true;
      if (r.slowMoVolleyFired) volleySeen = true;
      if (r.sandBuryStarted) burySeen = true;
    }
    assert.equal(ep.completed, true);
    assert.equal(pingSeen, true);
    assert.equal(humSeen, true);
    assert.equal(shockSeen, true);
    assert.equal(rewindSeen, true);
    assert.equal(volleySeen, true);
    assert.equal(burySeen, true);
    assert.ok(ep.stomachFill > 0.85, 'Mullet should be swallowed in Ch 4');
    assert.ok(ep.chargePct > 98, 'Battery should recharge to ~100% by episode end');

    const simState = createEpisodeTripState('electric_ray_battery', 'seal', { viewportWidth: 1280 });
    for (const key of keys) {
      const pos = resolveEpisodeFeatureWorldPos(simState, 'electric_ray_battery', key);
      assert.equal(pos.visible, true, `${key} anchor must resolve visible`);
    }
    seekEpisodeToChapter(simState, 2, { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.5 }, createSimRuntime(1));
    assert.equal(simState.episode?.chapter, 2);

    const tel = getEpisodeTelemetry(ep);
    assert.equal(tel.depthM, 12);
    assert.equal(tel.pressureAtm, 2.2);
    assert.equal(tel.tempText, '19.0°C');
  });

  it('maintains C0 continuity across all chapter boundaries and clears rightMargin=180 for X-Ray pills', () => {
    for (const seam of [24, 48, 72]) {
      const before = computeElectricRayKinematics(seam - 0.02);
      const after = computeElectricRayKinematics(seam + 0.02);
      assert.ok(Math.abs(after.rayX - before.rayX) < 0.005, `rayX jumped at t=${seam}`);
      assert.ok(Math.abs(after.rayY - before.rayY) < 0.005, `rayY jumped at t=${seam}`);
      assert.ok(Math.abs(after.pitchRad - before.pitchRad) < 0.01, `pitchRad jumped at t=${seam}`);
      assert.ok(Math.abs(after.discArch - before.discArch) < 0.02, `discArch jumped at t=${seam}`);
      assert.ok(Math.abs(after.sandCloak - before.sandCloak) < 0.02, `sandCloak jumped at t=${seam}`);
      assert.ok(Math.abs(after.lorenziniGlow - before.lorenziniGlow) < 0.02, `lorenziniGlow jumped at t=${seam}`);
      assert.ok(Math.abs(after.preyBioMicroV - before.preyBioMicroV) < 0.25, `preyBioMicroV jumped at t=${seam}`);
      assert.ok(Math.abs(after.chargePct - before.chargePct) < 0.5, `chargePct jumped at t=${seam}`);
      assert.ok(Math.abs(after.voltageV - before.voltageV) < 5, `voltageV jumped at t=${seam}`);
      assert.ok(Math.abs(after.dipoleAlpha - before.dipoleAlpha) < 0.02, `dipoleAlpha jumped at t=${seam}`);
      assert.ok(Math.abs(after.mulletX - before.mulletX) < 0.005, `mulletX jumped at t=${seam}`);
      assert.ok(Math.abs(after.mulletY - before.mulletY) < 0.005, `mulletY jumped at t=${seam}`);
      assert.ok(Math.abs(after.mulletStunned - before.mulletStunned) < 0.02, `mulletStunned jumped at t=${seam}`);
      assert.ok(Math.abs(after.stomachFill - before.stomachFill) < 0.02, `stomachFill jumped at t=${seam}`);
      assert.ok(Math.abs(after.bpm - before.bpm) <= 2, `bpm jumped at t=${seam}`);
    }

    for (const [w, h] of [
      [1280, 800],
      [390, 844],
    ] as const) {
      const k = computeElectricRayKinematics(60);
      const layout = computeElectricRayActorScreenCoords(
        { rayX: k.rayX, rayY: k.rayY, mulletX: k.mulletX, mulletY: k.mulletY, bulletBlend: k.bulletBlend },
        w,
        h
      );
      const L = layout.L;
      const pills = layoutXrayOrganPills(
        [
          { organ: { x: layout.snoutX, y: layout.snoutY }, slot: { x: layout.snoutX + 56, y: layout.snoutY - 68 }, bw: 118, text: 'Lorenzini • 0.0 µV', color: '#38e8ff' },
          { organ: { x: layout.organX, y: layout.organY }, slot: { x: layout.organX - 16, y: layout.organY - 102 }, bw: 138, text: 'Electric Organs • 200 V', color: '#fde047' },
          { organ: { x: layout.spiracleX, y: layout.spiracleY }, slot: { x: layout.spiracleX + 62, y: layout.spiracleY - 116 }, bw: 132, text: 'Brain • Fatty Insulated', color: '#f472b6' },
          { organ: { x: layout.rayX + 0.065 * L, y: layout.rayY }, slot: { x: layout.rayX - 20, y: layout.rayY - 66 }, bw: 146, text: '♥ 62 bpm • 5 Gill Arches', color: '#ff5c7c' },
          { organ: { x: layout.rayX - 0.045 * L, y: layout.rayY + 0.012 * L }, slot: { x: layout.rayX - 90, y: layout.rayY + 52 }, bw: 108, text: 'Stomach • 0%', color: '#4ade80' },
        ],
        w,
        h,
        { exclusions: [electricRayTelemetryCardRect(w, h)] }
      );
      const card = electricRayTelemetryCardRect(w, h);
      for (const p of pills) {
        assert.ok(
          p.ly - p.bh / 2 >= HUD_FALLBACK_TOP_INSET + HUD_PILL_PAD - 0.01 &&
            p.ly + p.bh / 2 <= h - hudFallbackBottomInset(w) - HUD_PILL_PAD + 0.01,
          `pill ${p.text} outside vertical safe zone on ${w}x${h}: ${p.ly}`
        );
        assert.ok(!pillHitsRect(p.lx, p.ly, p.bw, p.bh, card, HUD_PILL_PAD - 0.01), `pill ${p.text} hits Tier 4 card on ${w}x${h}`);
      }
      for (let i = 0; i < pills.length; i++) {
        for (let j = i + 1; j < pills.length; j++) {
          const a = pills[i]!;
          const b = pills[j]!;
          const horizOverlap = Math.abs(a.lx - b.lx) < (a.bw + b.bw) / 2 + 4;
          if (horizOverlap) {
            assert.ok(Math.abs(a.ly - b.ly) >= 21.5, `pills overlap on ${w}x${h}: ${a.text} vs ${b.text}`);
          }
        }
      }
    }
  });
});

describe('Episode 19: Scalloped Hammerhead — The Breath-Holding Shark', () => {
  it('registers catalog metadata, 4 sub-feature facts, and 12 chapter spotlights', () => {
    const meta = EPISODE_CATALOG.hammerhead_breath_hold;
    assert.equal(meta.id, 'hammerhead_breath_hold');
    assert.equal(meta.chapters.length, 4);
    assert.deepEqual(meta.chapterBoundariesSec, [30, 59, 87]);
    assert.ok(getEpisodeFeatureFact('hammerhead_breath_hold', 'hammerhead_hero').desc.includes('thermos') || getEpisodeFeatureFact('hammerhead_breath_hold', 'hammerhead_hero').desc.includes('gills'));
    assert.ok(getEpisodeFeatureFact('hammerhead_breath_hold', 'hammerhead_cephalofoil').desc.includes('42°'));
    assert.ok(getEpisodeFeatureFact('hammerhead_breath_hold', 'hammerhead_gills').desc.includes('290 m'));
    assert.ok(getEpisodeFeatureFact('hammerhead_breath_hold', 'hammerhead_squid').desc.includes('1 meter'));
    assert.equal(EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.hammerhead_breath_hold.length, 12);
  });

  it('maintains C0 continuity across all chapter boundaries and models the 290 m ascent chill', () => {
    for (const seam of [24, 48, 72]) {
      const a = evaluateHammerheadState(seam - 0.02);
      const b = evaluateHammerheadState(seam + 0.02);
      assert.ok(Math.abs(a.depthM - b.depthM) < 3.5, `depthM C0 at seam ${seam}`);
      assert.ok(Math.abs(a.sharkX - b.sharkX) < 0.01, `sharkX C0 at seam ${seam}`);
      assert.ok(Math.abs(a.sharkY - b.sharkY) < 0.01, `sharkY C0 at seam ${seam}`);
      assert.ok(Math.abs(a.pitchRad - b.pitchRad) < 0.03, `pitchRad C0 at seam ${seam}`);
      assert.ok(Math.abs(a.coreTempC - b.coreTempC) < 0.05, `coreTempC C0 at seam ${seam}`);
      assert.ok(Math.abs(a.gillOpenAmount - b.gillOpenAmount) < 0.03, `gillOpenAmount C0 at seam ${seam}`);
      assert.ok(Math.abs(a.squidX - b.squidX) < 0.01, `squidX C0 at seam ${seam}`);
      assert.ok(Math.abs(a.squidDistM - b.squidDistM) < 0.15, `squidDistM C0 at seam ${seam}`);
      assert.ok(Math.abs(a.oxygenPct - b.oxygenPct) < 0.5, `oxygenPct C0 at seam ${seam}`);
      assert.ok(Math.abs(a.bpm - b.bpm) <= 1, `bpm C0 at seam ${seam}`);
      assert.ok(Math.abs(a.chillDip - b.chillDip) < 0.02, `chillDip C0 at seam ${seam}`);
      assert.ok(Math.abs(a.squidBiolum - b.squidBiolum) < 0.03, `squidBiolum C0 at seam ${seam}`);
      assert.ok(Math.abs(a.electroSweepAmp - b.electroSweepAmp) < 0.03, `electroSweepAmp C0 at seam ${seam}`);
    }

    const abyss = evaluateHammerheadState(54);
    assert.ok(abyss.depthM > 750, `reaches ~800 m midnight zone (${abyss.depthM})`);
    assert.ok(abyss.waterTempC < 5.5, `abyss water is ~4.8°C (${abyss.waterTempC})`);
    assert.ok(abyss.gillOpenAmount < 0.05, 'gills clamped shut at 800 m');
    assert.ok(abyss.coreTempC > 24.5, `core stays warm >24.5°C at 800 m (${abyss.coreTempC})`);

    const ch4Sealed = evaluateHammerheadState(79.5);
    assert.ok(ch4Sealed.phaseLabel.includes('Sealed'), `Ch 4 deep ascent should show sealed gills (${ch4Sealed.phaseLabel})`);
    assert.equal(ch4Sealed.coreTempC, 24.7, 'Ch 4 core stays sealed at 24.7°C before gills open at t=80');

    const chill = evaluateHammerheadState(84);
    assert.ok(chill.gillOpenAmount > 0.8, 'gills forced open on ascent around 290 m');
    assert.ok(chill.coreTempC <= 22.0, `core drops sharply on ascent (${chill.coreTempC})`);
    assert.ok(abyss.coreTempC - chill.coreTempC > 2.5, 'drops >2.5°C on the way UP');
    assert.ok(chill.phaseLabel.includes('Ascent Chill'), `Ch 4 at 290 m should show Ascent Chill (${chill.phaseLabel})`);

    const plateau = evaluateHammerheadState(86.0);
    assert.equal(plateau.coreTempC, 21.8, 'core plateaus at 21.8°C through cold lower thermocline');

    const surface = evaluateHammerheadState(95);
    assert.ok(surface.coreTempC > 24.5, `core rewarms in upper thermocline (${surface.coreTempC})`);
    assert.ok(surface.phaseLabel.includes('Warm Recharge'), `Ch 4 near surface should show Warm Recharge (${surface.phaseLabel})`);
  });

  it('gates electroLockTriggered strictly on squidDistM < 1.0 and uses full mobile stage width', () => {
    const simState = createEpisodeTripState('hammerhead_breath_hold', 'seal', { viewportWidth: 375 });
    const ep = simState.episode!;
    assert.equal(ep.kind, 'hammerhead_breath_hold');

    const mobileLayout = computeHammerheadActorScreenCoords(ep, 375, 667);
    assert.ok(mobileLayout.L > 120, `mobile 375px layout should use full stage width (L=${mobileLayout.L})`);

    // Step to storyT ≈ 56 (playback ~68.6s) where squidDistM > 1.0: electroLockTriggered must still be false
    const rt = createSimRuntime(3);
    for (let i = 0; i < 68; i++) {
      stepSimulation(simState, 1.0, { viewportWidth: 375, pxPerMeter: 4.5 }, rt);
    }
    assert.ok(ep.squidDistM >= 1.0, `at 68s playback squidDistM=${ep.squidDistM} should still be >= 1.0 m`);
    assert.equal(ep.electroLockTriggered, false, 'electroLockTriggered must not fire before < 1.0 m');

    // Step past < 1.0 m range (playback ~75s)
    for (let i = 0; i < 7; i++) {
      stepSimulation(simState, 1.0, { viewportWidth: 375, pxPerMeter: 4.5 }, rt);
    }
    assert.ok(ep.squidDistM < 1.0, `at 75s playback squidDistM=${ep.squidDistM} should be < 1.0 m`);
    assert.equal(ep.electroLockTriggered, true, 'electroLockTriggered fires once squidDistM < 1.0 m');
  });

  it('resolves all 12 spotlight world coordinates and keeps X-Ray pills clear of rightMargin=314', () => {
    const simState = createEpisodeTripState('hammerhead_breath_hold', 'seal', { viewportWidth: 1280 });
    for (const key of EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.hammerhead_breath_hold) {
      const pos = resolveEpisodeFeatureWorldPos(simState, 'hammerhead_breath_hold', key);
      assert.equal(pos.visible, true, `spotlight ${key} should be visible`);
    }

    const ep = simState.episode!;
    assert.equal(ep.kind, 'hammerhead_breath_hold');
    const layout = computeHammerheadActorScreenCoords(ep, 1280, 800);
    const pills = layoutXrayOrganPills(
      [
        { organ: { x: layout.gillX, y: layout.gillY }, slot: { x: layout.gillX - 32, y: layout.gillY - 68 }, bw: 132, text: 'Gills: SEALED • Thermos', color: '#ffd166' },
        { organ: { x: layout.sharkX, y: layout.sharkY }, slot: { x: layout.sharkX + 22, y: layout.sharkY + 68 }, bw: 144, text: '♥ 18 bpm • Core 25.4°C', color: '#ff3b5c' },
        { organ: { x: layout.sharkX - 20, y: layout.sharkY + 10 }, slot: { x: layout.sharkX - 72, y: layout.sharkY + 62 }, bw: 130, text: 'Oily Liver (No Lungs)', color: '#facc15' },
        { organ: { x: layout.cephalofoilX, y: layout.cephalofoilY }, slot: { x: layout.cephalofoilX + 56, y: layout.cephalofoilY - 54 }, bw: 128, text: 'Electro-Pores (<1 m)', color: '#38e8ff' },
      ],
      1280,
      800,
      { exclusions: [hammerheadTelemetryCardRect(1280, 800)!, hammerheadTopDownInsetRect(1280, 800)!] }
    );
    for (const p of pills) {
      assert.ok(
        p.ly - p.bh / 2 >= HUD_FALLBACK_TOP_INSET + HUD_PILL_PAD - 0.01 && p.ly + p.bh / 2 <= 800 - 190 - HUD_PILL_PAD + 0.01,
        `pill ${p.text} inside vertical safe zone`
      );
      for (const r of [hammerheadTelemetryCardRect(1280, 800)!, hammerheadTopDownInsetRect(1280, 800)!]) {
        assert.ok(!pillHitsRect(p.lx, p.ly, p.bw, p.bh, r, HUD_PILL_PAD - 0.01), `pill ${p.text} clears Tier 4 column`);
      }
    }
  });
});

describe('Episode 20: Sailfish — The Invisible Sword', () => {
  it('registers catalog metadata, 4 sub-feature facts, and 12 chapter spotlights', () => {
    const meta = EPISODE_CATALOG.sailfish_invisible_sword;
    assert.equal(meta.id, 'sailfish_invisible_sword');
    assert.equal(meta.chapters.length, 4);
    assert.deepEqual(meta.chapterBoundariesSec, [25, 60, 94]);
    assert.equal(meta.location.name, 'Off Isla Mujeres');
    assert.equal(classifyAtlasCluster(meta.location.lat, meta.location.lon), 'gulf_florida');
    assert.ok(getEpisodeFeatureFact('sailfish_invisible_sword', 'sailfish_sail').desc.includes('stabiliz'));
    assert.ok(getEpisodeFeatureFact('sailfish_invisible_sword', 'sailfish_bill').desc.includes('13 g'));
    assert.ok(getEpisodeFeatureFact('sailfish_invisible_sword', 'sailfish_pack').desc.includes('1 attack in 4'));
    assert.ok(getEpisodeFeatureFact('sailfish_invisible_sword', 'sailfish_sardines').name.includes('Sardinella'));
    assert.equal(EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.sailfish_invisible_sword.length, 12);
  });

  it('evaluates evaluateSailfishSlash(strikeU) deterministically across ±40° with 2 contacts', () => {
    const s0 = evaluateSailfishSlash(0);
    const s1 = evaluateSailfishSlash(1);
    assert.ok(s0.billYawRad < -0.68 && s1.billYawRad > 0.68, 'sweeps ±40°');
    assert.equal(s0.hitCount, 0);
    assert.equal(s1.hitCount, 2);
    assert.equal(s1.contact1, true);
    assert.equal(s1.contact2, true);
  });

  it('maintains C0 continuity across all chapter boundaries and resolves 12 spotlights', () => {
    for (const seam of [25, 60, 94]) {
      const a = evaluateSailfishState(seam - 0.02);
      const b = evaluateSailfishState(seam + 0.02);
      assert.ok(Math.abs(a.depthM - b.depthM) < 0.05, `depthM C0 at seam ${seam}`);
      assert.ok(Math.abs(a.heroX - b.heroX) < 0.01, `heroX C0 at seam ${seam}`);
      assert.ok(Math.abs(a.heroY - b.heroY) < 0.01, `heroY C0 at seam ${seam}`);
      assert.ok(Math.abs(a.heroPitchRad - b.heroPitchRad) < 0.02, `heroPitchRad C0 at seam ${seam}`);
      assert.ok(Math.abs(a.heroZoom - b.heroZoom) < 0.03, `heroZoom C0 at seam ${seam}`);
      assert.ok(Math.abs(a.sailRaise - b.sailRaise) < 0.02, `sailRaise C0 at seam ${seam}`);
      assert.ok(Math.abs(a.darkFlash - b.darkFlash) < 0.02, `darkFlash C0 at seam ${seam}`);
      assert.ok(Math.abs(a.billYawRad - b.billYawRad) < 0.03, `billYawRad C0 at seam ${seam}`);
    }

    const simState = createEpisodeTripState('sailfish_invisible_sword', 'seal', { viewportWidth: 1280 });
    for (const key of EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.sailfish_invisible_sword) {
      const pos = resolveEpisodeFeatureWorldPos(simState, 'sailfish_invisible_sword', key);
      assert.equal(pos.visible, true, `spotlight ${key} should be visible`);
    }
  });

  it('clamps all 5 X-Ray pills clear of sailfishHuntCardRect and sailfishTopViewRect on desktop and mobile', () => {
    const simState = createEpisodeTripState('sailfish_invisible_sword', 'seal', { viewportWidth: 1280 });
    const ep = simState.episode!;
    assert.equal(ep.kind, 'sailfish_invisible_sword');

    // Ch 1 opening frame and the Ch 3 slow-mo close-up (zoom 2.05), where the Top-View Inset is live
    for (const frame of [ep, evaluateSailfishState(70)]) for (const [vw, vh] of [[1280, 800], [768, 1024], [390, 844]] as const) {
      const layout = computeSailfishActorScreenCoords(frame, vw, vh);
      const huntRect = sailfishHuntCardRect(vw, vh);
      const topViewRect = sailfishTopViewRect(vw, vh);
      const pills = layoutXrayOrganPills(
        [
          { organ: { x: layout.sailX, y: layout.sailY }, slot: { x: layout.sailX - 30, y: layout.sailY - 54 }, bw: 152, text: 'Sail • may steady the bill', color: '#e2f4ff' },
          { organ: { x: layout.teethX, y: layout.teethY }, slot: { x: layout.teethX + 36, y: layout.teethY - 52 }, bw: 148, text: 'Bill teeth • worn on left', color: '#e2f4ff' },
          { organ: { x: layout.heartX, y: layout.heartY }, slot: { x: layout.heartX + 28, y: layout.heartY + 62 }, bw: 66, text: '♥ Heart', color: '#ff5c7c' },
          { organ: { x: layout.gillsX, y: layout.gillsY }, slot: { x: layout.gillsX + 68, y: layout.gillsY + 38 }, bw: 120, text: 'Gills • warm water', color: '#fb7185' },
          { organ: { x: layout.stomachX, y: layout.stomachY }, slot: { x: layout.stomachX - 48, y: layout.stomachY + 66 }, bw: 136, text: 'Stomach • 0 sardines', color: '#4ade80' },
        ],
        vw,
        vh,
        { exclusions: [huntRect, topViewRect] }
      );
      assert.equal(pills.length, 5, `5 pills placed at ${vw}x${vh}`);
      for (const p of pills) {
        assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, huntRect, HUD_PILL_PAD - 0.01), false, `pill "${p.text}" clears Hunt Card at ${vw}x${vh}`);
        assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, topViewRect, HUD_PILL_PAD - 0.01), false, `pill "${p.text}" clears Top-View Inset at ${vw}x${vh}`);
      }
    }
  });
  it('rotates Ch 4 attackers 1 → 2 → 3 → hero, with the hero\'s attack landing the single catch (4 attacks / 1 catch)', () => {
    const seen: number[] = [];
    let catchAttacker = -1;
    let prevCatches = 0;
    for (let t = 94; t <= SAILFISH_DURATION_SEC; t += 0.05) {
      const k = evaluateSailfishState(t);
      if (k.attackerBadgeAlpha > 0.04) {
        assert.equal(k.activeAttackerSide, SAILFISH_PACK_SIDES[k.activeAttackerIndex], `side matches pack member at ${t.toFixed(2)} s`);
        if (seen[seen.length - 1] !== k.activeAttackerIndex) seen.push(k.activeAttackerIndex);
      }
      if (k.catchesCount > prevCatches) catchAttacker = k.activeAttackerIndex;
      prevCatches = k.catchesCount;
    }
    assert.deepEqual(seen, [...SAILFISH_CH4_ATTACK_ORDER]);
    assert.equal(catchAttacker, 0, 'the catch is credited while the hero is the active attacker');
    const end = evaluateSailfishState(SAILFISH_DURATION_SEC);
    assert.equal(end.attacksCount, 4);
    assert.equal(end.catchesCount, 1);
    assert.equal(evaluateSailfishState(SAILFISH_HERO_CATCH_SEC - 0.05).catchesCount, 0);
    assert.equal(evaluateSailfishState(SAILFISH_HERO_CATCH_SEC - 0.05).stomachFill, 0, 'stomach starts filling only with the catch');
  });

  it('places the Ch 3 Top-View Inset clear of the sardine ball and any visible Hunt Card at every viewport', () => {
    const frame = { ...evaluateSailfishState(70), billYawRad: 0 };
    const viewports = [
      [1280, 800], [1440, 900], [1920, 1080], [2560, 1440], [1366, 768], [1280, 720], [1024, 768],
      [960, 1080], [768, 1024], [700, 900], [390, 844],
      // Short windows with no room beside or below the action
      [960, 540], [1024, 600], [800, 600],
    ] as const;
    let replacedSomewhere = false;
    for (const [vw, vh] of viewports) {
      const lay = sailfishTopViewLayout(vw, vh);
      const center = [lay.x + lay.w / 2, lay.y + lay.h / 2] as const;
      const card = sailfishHuntCardRect(vw, vh);
      const layout = computeSailfishActorScreenCoords(frame, vw, vh);
      const ball = { x: layout.ballX - layout.ballR, y: layout.ballY - layout.ballR, w: layout.ballR * 2, h: layout.ballR * 2 };
      assert.equal(pillHitsRect(center[0], center[1], lay.w, lay.h, ball, 0), false, `inset clears the sardine ball at ${vw}x${vh}`);
      // Mid-replay the inset is fully visible: a Hunt Card it overlaps must be fully faded out
      const cardAlpha = sailfishHuntCardAlpha(1, vw, vh);
      if (pillHitsRect(center[0], center[1], lay.w, lay.h, card, 0)) {
        assert.equal(lay.replacesHuntCard, true, `inset only overlaps the Hunt Card when it replaces it at ${vw}x${vh}`);
        assert.equal(cardAlpha, 0, `Hunt Card hidden under the inset at ${vw}x${vh}`);
        replacedSomewhere = true;
      } else {
        assert.equal(cardAlpha, lay.replacesHuntCard ? 0 : 1);
      }
      assert.equal(sailfishHuntCardAlpha(0, vw, vh), 1, `Hunt Card fully visible outside the replay at ${vw}x${vh}`);
      assert.ok(lay.x >= 0 && lay.y >= 0 && lay.x + lay.w <= vw && lay.y + lay.h <= vh, `inset on screen at ${vw}x${vh}`);
      assert.ok(lay.w >= 110, `inset stays readable at ${vw}x${vh}`);
      if (vw >= 1024 && vh >= 720) assert.equal(lay.replacesHuntCard, false, `standard desktop keeps the Hunt Card at ${vw}x${vh}`);
    }
    assert.ok(replacedSomewhere, 'short-window fallback is exercised');
  });

  it('resolves spotlight world positions that project back onto the drawn actors at the live canvas size', () => {
    for (const [vw, vh] of [[1280, 800], [390, 844], [1440, 900]] as const) {
      const s = createEpisodeTripState('sailfish_invisible_sword', 'seal', { viewportWidth: 1280 });
      const ep = s.episode!;
      assert.equal(ep.kind, 'sailfish_invisible_sword');
      if (ep.kind !== 'sailfish_invisible_sword') return;
      Object.assign(ep, evaluateSailfishState(119));
      // The renderer writes the live canvas size back every frame
      ep.sceneWidthPx = vw;
      ep.sceneHeightPx = vh;
      const layout = computeSailfishActorScreenCoords(ep, vw, vh);
      const wp = resolveEpisodeFeatureWorldPos(s, 'sailfish_invisible_sword', 'sailfish_wounded_straggler');
      const sx = wp.x - s.cameraX;
      const sy = depthToScreenY(wp.depth, s.cameraDepth, s.pxPerMeter, vh);
      assert.ok(Math.abs(sx - layout.stragglerX) < 0.5, `spotlight x on the straggler at ${vw}x${vh} (Δ ${(sx - layout.stragglerX).toFixed(1)})`);
      assert.ok(Math.abs(sy - layout.stragglerY) < 0.5, `spotlight y on the straggler at ${vw}x${vh} (Δ ${(sy - layout.stragglerY).toFixed(1)})`);
    }
  });

  it('applies two-tier viewport-width zoom for leatherback hero diver (1.55 desktop / 1.15 mobile)', () => {
    const lbSpec = DIVER_SPECS.leatherback;
    const whaleSpec = DIVER_SPECS.whale;
    assert.ok(Math.abs(getViewportHeroScale(lbSpec, 1280, lbSpec.baseScale, 1) - 1.55) < 1e-6);
    assert.ok(Math.abs(getViewportHeroScale(lbSpec, 390, lbSpec.baseScale, 1) - 1.15) < 1e-6);
    assert.ok(Math.abs(getViewportHeroScale(lbSpec, 390, lbSpec.baseScale, 2) - 2.3) < 1e-6);
    assert.ok(Math.abs(getViewportHeroScale(whaleSpec, 1280, whaleSpec.baseScale, 1) - whaleSpec.baseScale) < 1e-6);
    assert.ok(Math.abs(getViewportHeroScale(whaleSpec, 390, whaleSpec.baseScale, 1) - whaleSpec.baseScale) < 1e-6);
  });
});

describe('Episode 22: Humboldt Squid — The Red Devil’s Double Life', () => {
  it('registers catalog, Atlas pin, 12 spotlights, and 4 clickable fact cards', () => {
    const meta = EPISODE_CATALOG.humboldt_squid_double_life;
    assert.equal(meta.id, 'humboldt_squid_double_life');
    assert.equal(meta.recommendedDiver, 'whale');
    assert.deepEqual(meta.chapterBoundariesSec, [32, 58, 94]);
    assert.equal(meta.location.lat, 27.3);
    assert.equal(meta.location.lon, -112.2);
    assert.equal(EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.humboldt_squid_double_life.length, 12);
    assert.ok(getEpisodeFeatureFact('humboldt_squid_double_life', 'humboldt_squid').desc.includes('250 metres'));
    assert.ok(getEpisodeFeatureFact('humboldt_squid_double_life', 'humboldt_beak').desc.includes('suckerin'));
    assert.ok(getEpisodeFeatureFact('humboldt_squid_double_life', 'humboldt_lanternfish').desc.includes('lanternfish'));
    assert.ok(getEpisodeFeatureFact('humboldt_squid_double_life', 'humboldt_sperm_whale').desc.includes('clicking'));
  });

  it('maintains C0 continuity across chapter seams and valid tentacle strike evaluation', () => {
    const s = createEpisodeTripState('humboldt_squid_double_life', 'whale', { viewportWidth: 1280 });
    const rt = createSimRuntime(1);
    let prev = s.episode!;
    assert.equal(prev.kind, 'humboldt_squid_double_life');
    let prevDepth = prev.depthM;
    let prevPitch = prev.heroPitchRad;

    for (let i = 0; i < 550; i++) {
      stepSimulation(s, 0.25, { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.5 }, rt);
      const cur = s.episode!;
      if (cur.kind !== 'humboldt_squid_double_life') break;
      assert.ok(Math.abs(cur.depthM - prevDepth) < 25, `smooth depth at ${cur.elapsed.toFixed(1)}s`);
      assert.ok(Math.abs(cur.heroPitchRad - prevPitch) < 0.45, `smooth pitch at ${cur.elapsed.toFixed(1)}s`);
      prevDepth = cur.depthM;
      prevPitch = cur.heroPitchRad;
    }

    const startStrike = evaluateTentacleStrike(0);
    const midStrike = evaluateTentacleStrike(0.4);
    const endStrike = evaluateTentacleStrike(0.8);
    assert.equal(startStrike.preyCaught, false);
    assert.equal(midStrike.tentacleExt, 1);
    assert.equal(midStrike.preyCaught, true);
    assert.ok(endStrike.beakGape > 0.2);
  });

  it('keeps all 4 X-Ray organ pills clear of HUD and Squid Card at 1280x800, 768x1024, and 390x844', () => {
    const s = createEpisodeTripState('humboldt_squid_double_life', 'whale', { viewportWidth: 1280 });
    const ep = s.episode!;
    assert.equal(ep.kind, 'humboldt_squid_double_life');
    if (ep.kind !== 'humboldt_squid_double_life') return;

    for (const [vw, vh] of [[1280, 800], [768, 1024], [390, 844]] as const) {
      const layout = computeHumboldtActorScreenCoords(ep, vw, vh);
      const cardRect = humboldtCardRect(vw, vh);
      assert.deepEqual(getEpisodeCanvasExclusions(ep, vw, vh), [cardRect]);
      const pills = layoutXrayOrganPills(
        [
          { organ: { x: layout.heartX, y: layout.heartY }, slot: { x: layout.heartX + 28, y: layout.heartY + 60 }, bw: 152, text: '3 hearts • copper blood', color: '#ff5c7c' },
          { organ: { x: layout.beakX, y: layout.beakY }, slot: { x: layout.beakX - 42, y: layout.beakY + 58 }, bw: 164, text: 'Beak • hard tip, soft base', color: '#e2f4ff' },
          { organ: { x: layout.nerveX, y: layout.nerveY }, slot: { x: layout.nerveX + 22, y: layout.nerveY - 56 }, bw: 148, text: 'Giant nerve • jet trigger', color: '#facc15' },
          { organ: { x: layout.photophoreX, y: layout.photophoreY }, slot: { x: layout.photophoreX + 48, y: layout.photophoreY - 44 }, bw: 164, text: 'Light organs • glowing skin', color: '#fda4af' },
        ],
        vw,
        vh,
        { exclusions: [cardRect] }
      );
      assert.equal(pills.length, 4, `4 pills placed at ${vw}x${vh}`);
      for (const p of pills) {
        assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, cardRect, HUD_PILL_PAD - 0.01), false, `pill "${p.text}" clears Squid Card at ${vw}x${vh}`);
      }
    }
  });

  it('P.ui2: keeps mobile Squid Card (390x844) clear of the hero X-Ray halo across Ch 1-4', () => {
    const s = createEpisodeTripState('humboldt_squid_double_life', 'whale', { viewportWidth: 390 });
    const env = { viewportWidth: 390, pxPerMeter: 4.5 };
    const rt = createSimRuntime();
    const card = humboldtCardRect(390, 844);
    assert.ok(card.h >= 122, 'mobile Squid Card must fit LANTERNFISH value cleanly');

    for (const ch of [0, 1, 2, 3] as const) {
      seekEpisodeToChapter(s, ch, env, rt);
      const ep = s.episode!;
      assert.equal(ep.kind, 'humboldt_squid_double_life');
      if (ep.kind !== 'humboldt_squid_double_life') return;
      const layout = computeHumboldtActorScreenCoords(ep, 390, 844);
      const halo = { x: layout.heroX - 86, y: layout.heroY - 86, w: 172, h: 172 };
      const overlaps =
        card.x < halo.x + halo.w &&
        card.x + card.w > halo.x &&
        card.y < halo.y + halo.h &&
        card.y + card.h > halo.y;
      assert.equal(overlaps, false, `mobile Squid Card must clear Ch ${ch + 1} hero halo`);
    }
  });
});

describe('Episode 23: Great Barrier Reef Mass Coral Spawning — The Inverted Lunar Snowstorm', () => {
  it('registers catalog, Orpheus Island Atlas pin, 12 spotlights, and 4 clickable fact cards', () => {
    const meta = EPISODE_CATALOG.coral_spawning;
    assert.equal(meta.id, 'coral_spawning');
    assert.equal(meta.recommendedDiver, 'whale');
    assert.deepEqual(meta.chapterBoundariesSec, [28, 56, 90]);
    assert.equal(meta.location.lat, -18.6);
    assert.equal(meta.location.lon, 146.5);
    assert.equal(EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.coral_spawning.length, 12);
    assert.ok(getEpisodeFeatureFact('coral_spawning', 'coral_polyp_colony').desc.includes('2,300-kilometre'));
    assert.ok(getEpisodeFeatureFact('coral_spawning', 'coral_cryptochrome').desc.includes('cryptochromes'));
    assert.ok(getEpisodeFeatureFact('coral_spawning', 'coral_egg_bundle').desc.includes('buoyant lipids'));
    assert.ok(getEpisodeFeatureFact('coral_spawning', 'coral_planula').desc.includes('coralline algae'));
  });

  it('maintains C0 continuity across chapter seams [28, 56, 90] and reaches completion', () => {
    const s = createEpisodeTripState('coral_spawning', 'whale', { viewportWidth: 1280 });
    const rt = createSimRuntime(1);
    const prev = s.episode!;
    assert.equal(prev.kind, 'coral_spawning');
    let prevDepth = prev.depthM;
    let prevSnow = prev.spawnSnow;

    for (let i = 0; i < 520; i++) {
      stepSimulation(s, 0.25, { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.5 }, rt);
      const cur = s.episode!;
      if (cur.kind !== 'coral_spawning') break;
      assert.ok(Math.abs(cur.depthM - prevDepth) < 1.5, `smooth depth at ${cur.elapsed.toFixed(1)}s`);
      assert.ok(Math.abs(cur.spawnSnow - prevSnow) < 0.2, `smooth spawnSnow at ${cur.elapsed.toFixed(1)}s`);
      prevDepth = cur.depthM;
      prevSnow = cur.spawnSnow;
      if (cur.completed) break;
    }
    assert.equal(s.episode?.completed, true);
  });

  it('keeps all X-Ray organ pills clear of HUD and Lunar & Spawn Card at 1280x800, 768x1024, and 390x844', () => {
    const s = createEpisodeTripState('coral_spawning', 'whale', { viewportWidth: 1280 });
    const ep = s.episode!;
    assert.equal(ep.kind, 'coral_spawning');
    if (ep.kind !== 'coral_spawning') return;

    for (const [vw, vh] of [[1280, 800], [768, 1024], [390, 844]] as const) {
      const layout = computeCoralSpawningActorScreenCoords(ep, vw, vh);
      const cardRect = coralSpawningCardRect(vw, vh);
      assert.deepEqual(getEpisodeCanvasExclusions(ep, vw, vh), [cardRect]);
      const pills = layoutXrayOrganPills(
        [
          { organ: { x: layout.polypX, y: layout.polypY - 2 }, slot: { x: layout.polypX - 95, y: layout.polypY - 58 }, bw: 138, text: 'Cryptochrome Sensor', color: '#38bdf8' },
          { organ: { x: layout.bundleX - 2, y: layout.bundleY - 2 }, slot: { x: layout.bundleX - 110, y: layout.bundleY - 26 }, bw: 128, text: 'Lipid Buoyancy ↑', color: '#ffd166' },
          { organ: { x: layout.bundleX + 2, y: layout.bundleY + 2 }, slot: { x: layout.bundleX + 82, y: layout.bundleY - 24 }, bw: 132, text: 'Egg–Sperm Bundle', color: '#fb7185' },
          { organ: { x: layout.polypX, y: layout.polypY + 12 }, slot: { x: layout.polypX + 90, y: layout.polypY + 26 }, bw: 112, text: 'Aragonite Cup', color: '#e2f4ff' },
        ],
        vw,
        vh,
        { exclusions: [cardRect] }
      );
      assert.equal(pills.length, 4, `4 pills placed at ${vw}x${vh}`);
      for (const p of pills) {
        assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, cardRect, HUD_PILL_PAD - 0.01), false, `pill "${p.text}" clears card at ${vw}x${vh}`);
      }
    }
  });
});

describe('Episode 21: Giant Pacific Octopus — The Hunter Who Stopped Eating', () => {
  const SEAMS = [33, 65, 103] as const;
  const MORPHS = [
    'webSpread',
    'crabCaught',
    'stomachFill',
    'eggStrings',
    'denSealed',
    'broodProgress',
    'fade',
    'thiefApproach',
    'embryoEyes',
    'siphonJet',
    'opticGlow',
    'hatch',
    'heartRate',
  ] as const;

  it('registers catalog metadata, a Puget Sound pin in the Pacific Coast cluster, 4 hedged fact cards and 12 spotlights', () => {
    const meta = EPISODE_CATALOG.octopus_long_watch;
    assert.equal(meta.id, 'octopus_long_watch');
    assert.deepEqual(meta.chapters, ['Master Forager', 'The Chandelier', 'The Long Watch', 'The Release']);
    assert.deepEqual(meta.chapterBoundariesSec, [33, 65, 103]);
    assert.equal(meta.depthLabel, 'Shallow rocky den');
    assert.doesNotMatch(meta.depthLabel, /\d/, 'no invented den depth (C24)');
    assert.equal(meta.location.name, 'Puget Sound, Washington');
    assert.equal(classifyAtlasCluster(meta.location.lat, meta.location.lon), 'california_current', 'Pacific Coast cluster (fix atlas-pacific-coast-cluster reopens Q5)');
    const glands = getEpisodeFeatureFact('octopus_long_watch', 'octopus_optic_glands').desc;
    assert.ok(glands.includes('In a small Caribbean octopus'), 'C16 hedged to the studied species');
    assert.doesNotMatch(glands, /her (optic )?gland/i, 'never "her gland" (C16)');
    assert.ok(getEpisodeFeatureFact('octopus_long_watch', 'octopus_egg_strings').desc.includes('more than four years'), 'C20 wording');
    assert.ok(getEpisodeFeatureFact('octopus_long_watch', 'octopus_mother').desc.includes('In an aquarium'), 'C5 aquarium only');
    assert.ok(getEpisodeFeatureFact('octopus_long_watch', 'octopus_hatchlings').name.includes('Paralarvae'));
    assert.equal(EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.octopus_long_watch.length, 12);
    const ep = createEpisodeTripState('octopus_long_watch', 'seal').episode!;
    assert.equal(ep.duration, OCTOPUS_DURATION_SEC);
  });

  it('narrates exactly the approved DESIGN.md §10 script', () => {
    assert.equal(NARRATION_CUES.octopus_long_watch_ch0.text, 'Night on a cold Puget Sound reef. One of the biggest octopuses on Earth is hunting. She throws her arm web over a crab, and she can drill right through a shell. She has babies only once.');
    assert.equal(NARRATION_CUES.octopus_long_watch_ch1.text, 'She squeezes into a rocky den and lays tens of thousands of eggs, each the size of a grain of rice. She braids them into strings and hangs them from the ceiling. Then she stops hunting.');
    assert.equal(NARRATION_CUES.octopus_long_watch_ch2.text, 'For five to ten months she never leaves, and never eats. She blows fresh water over her eggs and chases away hungry egg thieves. She grows thinner and paler. In octopuses, scientists found two tiny glands behind the eyes that switch on this last stage.');
    assert.equal(NARRATION_CUES.octopus_long_watch_ch3.text, 'Tonight her babies hatch and swim up toward the light. Only a few will grow up, so a mother makes many. Soon her long watch ends. Far below, one deep-sea mother guarded her eggs for more than four years.');
  });

  it('keeps every morph value C0-continuous across all chapter seams, and the den identical at the Ch 2/3 seam', () => {
    for (const seam of SEAMS) {
      // Probe ±1e-4 s: a true jump stays large, while smooth ramps crossing the seam shrink to ~0.
      const a = evaluateOctopusState(seam - 1e-4);
      const b = evaluateOctopusState(seam + 1e-4);
      for (const key of MORPHS) {
        const tol = 1e-3;
        assert.ok(Math.abs(a[key] - b[key]) < tol, `${key} C0 at seam ${seam} (${a[key]} vs ${b[key]})`);
      }
    }
    for (const [vw, vh] of [[1280, 800], [390, 844]] as const) {
      const a = computeOctopusActorScreenCoords({ ...evaluateOctopusState(64.98), scene: 'den' }, vw, vh);
      const b = computeOctopusActorScreenCoords({ ...evaluateOctopusState(65.02), scene: 'den' }, vw, vh);
      assert.ok(Math.abs(a.heroX - b.heroX) < 1e-9 && Math.abs(a.heroY - b.heroY) < 1e-9 && Math.abs(a.s - b.s) < 1e-9, `den hero C0 at ${vw}x${vh}`);
    }
  });

  it('follows the story: crab caught, stomach fills then empties, chandelier, months pass, eyes, hatching', () => {
    assert.ok(evaluateOctopusState(30).stomachFill > 0.95, 'full after the crab (Ch 1)');
    assert.ok(evaluateOctopusState(64).stomachFill < 0.01, 'empty by the end of Ch 2 (C9)');
    for (let t = 65; t <= OCTOPUS_DURATION_SEC; t += 0.5) assert.equal(evaluateOctopusState(t).stomachFill, 0, `no meals at ${t} s`);
    assert.ok(Math.abs(evaluateOctopusState(64.9).eggStrings - OCTOPUS_EGG_STRING_COUNT) < 1e-6, 'all strings hung by the end of Ch 2');
    assert.equal(evaluateOctopusState(65).broodProgress, 0);
    assert.equal(evaluateOctopusState(102.5).broodProgress, 1, 'calendar ring full by the end of Ch 3');
    assert.equal(evaluateOctopusState(85).embryoEyes, 0, 'eyes only late in the brood (C25)');
    assert.ok(evaluateOctopusState(100).embryoEyes > 0.99);
    assert.equal(evaluateOctopusState(103).hatch, 0);
    assert.ok(evaluateOctopusState(OCTOPUS_DURATION_SEC).hatch > 0.99);
    // C12: she only ever grows paler
    let prev = -1;
    for (let t = 0; t <= OCTOPUS_DURATION_SEC; t += 0.25) {
      const f = evaluateOctopusState(t).fade;
      assert.ok(f >= prev - 1e-12, `fade never reverses at ${t} s`);
      prev = f;
    }
    // Tier 3 badges are transient (< 4 s each)
    for (const key of ['pounceBadgeAlpha', 'huntingStopsBadgeAlpha', 'thiefBadgeAlpha', 'hatchBadgeAlpha'] as const) {
      let on = 0;
      for (let t = 0; t <= OCTOPUS_DURATION_SEC; t += 0.05) if (evaluateOctopusState(t)[key] > 0.03) on += 0.05;
      assert.ok(on > 1 && on < 4, `${key} shows for ${on.toFixed(2)} s`);
    }
  });

  it('fires the pounce and thief one-shots once and completes once', () => {
    const ep = createEpisodeTripState('octopus_long_watch', 'seal').episode!;
    assert.equal(ep.kind, 'octopus_long_watch');
    let pounces = 0;
    let thieves = 0;
    let chapters = 0;
    while (!ep.completed) {
      const r = stepOctopusLongWatchEpisode(ep, 0.25);
      if (r.pounceFired) pounces++;
      if (r.thiefChasedFired) thieves++;
      if (r.chapterChanged) chapters++;
    }
    assert.equal(pounces, 1);
    assert.equal(thieves, 1);
    assert.equal(chapters, 3);
  });

  it('shows "Shallow den" instead of metres on the Mission HUD (C24)', () => {
    const ep = createEpisodeTripState('octopus_long_watch', 'seal').episode!;
    const tel = getEpisodeTelemetry(ep);
    assert.equal(tel.depthText, OCTOPUS_HUD_DEPTH_TEXT);
    assert.equal(tel.depthText, 'Shallow den');
    assert.equal(tel.pressureText, '—');
    assert.equal(tel.tempText, '~10°C');
    assert.equal(tel.showEnvStrip, true);
    // Other episodes keep numeric telemetry
    assert.equal(getEpisodeTelemetry(createEpisodeTripState('sailfish_invisible_sword', 'seal').episode!).depthText, undefined);
  });

  it('keeps the den, hero and Brood Card inside the live-HUD band at desktop, tablet and phone sizes', () => {
    for (const [vw, vh] of [[1280, 800], [768, 1024], [390, 844]] as const) {
      const card = octopusBroodCardRect(vw, vh);
      assert.ok(card.x + card.w <= vw - 10 && card.y >= 104, `card on screen below the top chrome at ${vw}x${vh}`);
      const bottomInset = vw > 768 ? 190 : 380;
      assert.ok(card.y + card.h <= vh - bottomInset, `card above the Story card at ${vw}x${vh}`);
      for (const t of [5, 40, 80, 120]) {
        const k = evaluateOctopusState(t);
        const lay = computeOctopusActorScreenCoords(k, vw, vh);
        assert.ok(lay.heroX > 0 && lay.heroX < vw && lay.heroY > 104 && lay.heroY < vh - bottomInset, `hero in band at ${t} s ${vw}x${vh}`);
        if (k.scene === 'den') {
          assert.ok(lay.denCy - lay.denRy >= 104 && lay.denCy + lay.denRy <= vh - bottomInset, `den between chrome and Story card at ${vw}x${vh}`);
          assert.ok(lay.denCx + lay.denRx <= card.x - 8, `den left of the Brood Card at ${vw}x${vh}`);
        }
      }
    }
  });

  it('clamps every chapter\'s X-Ray pills clear of octopusBroodCardRect on desktop, tablet and phone', () => {
    const texts = [
      ['Stomach • filling', 'Beak • shell driller', 'Brain', '3 hearts • blue blood'],
      ['Stomach • emptying', 'Optic glands', 'Siphon • fresh water'],
      ['Stomach • empty', 'Optic glands', 'Arm nerves • cleaning'],
      ['Optic glands', 'Stomach • empty'],
    ];
    const times = [20, 50, 90, 120];
    for (const [vw, vh] of [[1280, 800], [768, 1024], [390, 844]] as const) {
      const card = octopusBroodCardRect(vw, vh);
      times.forEach((t, ch) => {
        const lay = computeOctopusActorScreenCoords(evaluateOctopusState(t), vw, vh);
        const organ = { x: lay.opticX, y: lay.opticY };
        const pills = layoutXrayOrganPills(
          texts[ch]!.map((text, i) => ({
            organ,
            slot: { x: organ.x + (i % 2 ? 110 : -110), y: organ.y - 40 + i * 30 },
            bw: text.length * 6 + 12,
            text,
            color: '#fbbf24',
          })),
          vw,
          vh,
          { exclusions: [card] }
        );
        assert.equal(pills.length, texts[ch]!.length, `all pills placed in Ch ${ch + 1} at ${vw}x${vh}`);
        for (const p of pills) {
          assert.ok(p.text.length <= 32);
          assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, card, HUD_PILL_PAD - 0.01), false, `"${p.text}" clears the Brood Card at ${vw}x${vh}`);
        }
      });
    }
  });

  it('resolves all 12 spotlights to finite on-screen anchors in their own chapter', () => {
    const cues: Record<string, number> = {
      octopus_web_pounce: 11, octopus_shell_drill: 19.5, octopus_midden: 26,
      octopus_den_squeeze: 35, octopus_egg_strings: 46, octopus_hunting_stops: 57,
      octopus_siphon_jets: 68, octopus_egg_thief: 79, octopus_embryo_eyes: 92,
      octopus_hatchling_rise: 107.5, octopus_moon_light: 116, octopus_last_watch: 124,
    };
    for (const key of EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.octopus_long_watch) {
      const s = createEpisodeTripState('octopus_long_watch', 'seal', { viewportWidth: 1280 });
      const ep = s.episode!;
      assert.equal(ep.kind, 'octopus_long_watch');
      stepOctopusLongWatchEpisode(ep, cues[key]!);
      const pos = resolveEpisodeFeatureWorldPos(s, 'octopus_long_watch', key);
      assert.equal(pos.visible, true, key);
      assert.ok(Number.isFinite(pos.x) && Number.isFinite(pos.depth), key);
      const sx = pos.x - s.cameraX;
      assert.ok(sx > 0 && sx < ep.sceneWidthPx, `${key} on screen horizontally (${sx.toFixed(0)})`);
    }
  });
});

describe('Episode 10: Giant Larvacean — The 1-Meter Mucus Palace', () => {
  const SEAMS = [33, 68, 96] as const;
  const MORPHS = [
    'depthM',
    'houseZoom',
    'flow',
    'clog',
    'stomachFill',
    'exit',
    'bud',
    'collapse',
    'fall',
    'darkness',
    'diverPass',
    'floorRise',
    'cucumberApproach',
    'palaceBadgeAlpha',
    'pumpBadgeAlpha',
    'wriggleBadgeAlpha',
    'timeLapseAlpha',
  ] as const;
  const VIEWPORTS = [[1280, 800], [768, 1024], [390, 844]] as const;

  it('registers catalog metadata, an Outer Monterey Bay pin in the Pacific Coast cluster, 3 fact cards and 12 spotlights', () => {
    const meta = EPISODE_CATALOG.larvacean_mucus_palace;
    assert.equal(meta.id, 'larvacean_mucus_palace');
    assert.deepEqual(meta.chapters, ['Palace in the Blue', 'The Pump', 'Clog & Getaway', 'Sinking Carbon Elevator']);
    assert.deepEqual(meta.chapterBoundariesSec, [...SEAMS]);
    assert.equal(meta.location.name, 'Outer Monterey Bay (MBARI midwater site)');
    assert.equal(classifyAtlasCluster(meta.location.lat, meta.location.lon), 'california_current');
    // C11 cut: no escape door anywhere on screen
    for (const key of ['larvacean_hero', 'larvacean_house', 'larvacean_sinker'] as const) {
      const fact = getEpisodeFeatureFact('larvacean_mucus_palace', key);
      assert.ok(fact.desc.length > 40, key);
      assert.doesNotMatch(fact.desc, /escape (door|hatch)/i, `${key}: C11 cut`);
    }
    assert.ok(getEpisodeFeatureFact('larvacean_mucus_palace', 'larvacean_sinker').desc.includes('may carry up to a third'), 'C14 hedged');
    assert.equal(EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.larvacean_mucus_palace.length, 12);
    const ep = createEpisodeTripState('larvacean_mucus_palace', 'whale').episode!;
    assert.equal(ep.duration, LARVACEAN_DURATION_SEC);
  });

  it('narrates exactly the approved DESIGN.md §10 script', () => {
    assert.equal(NARRATION_CUES.larvacean_mucus_palace_ch0.text, 'A hundred metres down, the light turns blue. This see-through palace is a house made of mucus, and it can grow more than a metre across. Its builder, a giant larvacean, is about the size of your finger.');
    assert.equal(NARRATION_CUES.larvacean_mucus_palace_ch1.text, 'Its tail is a pump. Coarse screens keep big bits out; a finer inner filter sieves out tiny specks of food. A big one was measured filtering about seventy-six litres an hour, more than any other plankton filter-feeder on record.');
    assert.equal(NARRATION_CUES.larvacean_mucus_palace_ch2.text, 'But the filters clog. Scientists think each house lasts about a day. So it wriggles out and swims free. It already wears the start of a new house, and builds again.');
    assert.equal(NARRATION_CUES.larvacean_mucus_palace_ch3.text, 'The empty house collapses. It can sink about eight hundred metres a day. Many animals, in midwater and on the seafloor, feed on it. In this bay, falling houses may carry up to a third of the food reaching the deep floor.');
  });

  it('keeps every morph value C0-continuous across all chapter seams', () => {
    for (const seam of SEAMS) {
      const a = evaluateLarvaceanState(seam - 1e-4);
      const b = evaluateLarvaceanState(seam + 1e-4);
      for (const key of MORPHS) {
        assert.ok(Math.abs(a[key] - b[key]) < 1e-3, `${key} C0 at seam ${seam} (${a[key]} vs ${b[key]})`);
      }
      for (const [vw, vh] of VIEWPORTS) {
        const la = computeLarvaceanActorScreenCoords(a, vw, vh);
        const lb = computeLarvaceanActorScreenCoords(b, vw, vh);
        for (const k of ['houseCx', 'houseCy', 'houseRx', 'heroX', 'heroY', 'sinkerY', 'floorY', 'diverY', 'cucumberX'] as const) {
          assert.ok(Math.abs(la[k] - lb[k]) < 0.05, `${k} C0 at seam ${seam} ${vw}x${vh} (${la[k]} vs ${lb[k]})`);
        }
      }
    }
  });

  it('follows the story: pump on, stomach fills, screens clog, it swims out, the house collapses and sinks to the floor', () => {
    assert.ok(evaluateLarvaceanState(50).flow > 0.9, 'pump running in Ch 2');
    assert.ok(evaluateLarvaceanState(66).stomachFill > 0.95, 'full of specks by the end of Ch 2');
    assert.equal(evaluateLarvaceanState(68).clog, 0);
    assert.ok(evaluateLarvaceanState(90).clog > 0.99, 'clogged before the getaway completes');
    assert.equal(evaluateLarvaceanState(80).exit, 0);
    assert.ok(evaluateLarvaceanState(95.9).exit > 0.99, 'hero out of the house before the Ch 3 → 4 seam');
    assert.ok(evaluateLarvaceanState(88).bud > 0.99, 'wears the start of a new house as it leaves (C12)');
    assert.equal(evaluateLarvaceanState(93).collapse, 0, 'the house only starts to slump once the hero has left');
    assert.ok(evaluateLarvaceanState(101).collapse > 0.99);
    assert.equal(evaluateLarvaceanState(30).depthM, 100, 'hero at ~100 m (C17)');
    const floorM = evaluateLarvaceanState(LARVACEAN_DURATION_SEC).depthM;
    assert.ok(floorM > 1000 && floorM < 1010, `sinker reaches the canyon floor, just inside the Midnight Zone (${floorM})`);
    assert.equal(getZoneForDepth(floorM).id, 'midnight', 'zone pill reads Midnight on the floor (1,000+ m)');
    let prev = -1;
    for (let t = 0; t <= LARVACEAN_DURATION_SEC; t += 0.25) {
      const d = evaluateLarvaceanState(t).depthM;
      assert.ok(d >= prev - 1e-9, `the sinker never rises (${t} s)`);
      prev = d;
    }
    for (const key of ['palaceBadgeAlpha', 'pumpBadgeAlpha', 'wriggleBadgeAlpha'] as const) {
      let on = 0;
      for (let t = 0; t <= LARVACEAN_DURATION_SEC; t += 0.05) if (evaluateLarvaceanState(t)[key] > 0.03) on += 0.05;
      assert.ok(on > 1 && on < 4, `${key} shows for ${on.toFixed(2)} s`);
    }
    assert.ok(evaluateLarvaceanState(110).timeLapseAlpha > 0.99, 'Ch 4 is labelled as a time-lapse');
    assert.equal(evaluateLarvaceanState(90).timeLapseAlpha, 0);
  });

  it('fires the getaway one-shot once at the right moment and completes once', () => {
    const ep = createEpisodeTripState('larvacean_mucus_palace', 'whale').episode!;
    assert.equal(ep.kind, 'larvacean_mucus_palace');
    let getaways = 0;
    let chapters = 0;
    let firedAt = -1;
    while (!ep.completed) {
      const r = stepLarvaceanEpisode(ep, 0.25);
      if (r.getawayFired) {
        getaways++;
        firedAt = ep.elapsed;
      }
      if (r.chapterChanged) chapters++;
    }
    assert.equal(getaways, 1);
    assert.ok(firedAt >= LARVACEAN_GETAWAY_SEC && firedAt < LARVACEAN_GETAWAY_SEC + 0.5);
    assert.equal(chapters, 3);
    assert.equal(stepLarvaceanEpisode(ep, 1).getawayFired, false);
  });

  it('keeps the house, hero and card inside the live-HUD band at desktop, tablet and phone sizes', () => {
    for (const [vw, vh] of VIEWPORTS) {
      const card = larvaceanCardRect(vw, vh);
      assert.ok(card.x >= 0 && card.x + card.w <= vw - 10 && card.y >= 104, `card on screen below the top chrome at ${vw}x${vh}`);
      const bottomInset = vw > 768 ? 190 : 380;
      assert.ok(card.y + card.h <= vh - bottomInset, `card above the Story card at ${vw}x${vh}`);
      for (const t of [5, 30, 50, 75]) {
        const lay = computeLarvaceanActorScreenCoords(evaluateLarvaceanState(t), vw, vh);
        assert.ok(lay.houseCy - lay.houseRy >= 104 - 1e-9 && lay.houseCy + lay.houseRy <= vh - bottomInset + 1e-9, `house in band at ${t} s ${vw}x${vh}`);
        assert.ok(lay.heroX > 0 && lay.heroX < card.x, `hero left of the card at ${t} s ${vw}x${vh}`);
        assert.ok(lay.houseRx / lay.heroL > 2.5, `house many times the hero's length (C3) at ${vw}x${vh}`);
      }
    }
  });

  it('clamps every chapter\'s X-Ray pills clear of larvaceanCardRect on desktop, tablet and phone', () => {
    const texts = [
      ['Notochord • early backbone', 'Heart', 'Stomach • full of specks', 'House-making skin', 'Inner filter • fine sieve'],
      ['Notochord • early backbone', 'Heart', 'Stomach • full of specks', 'House-making skin', 'Inner filter • fine sieve'],
      ['Notochord • early backbone', 'Heart', 'Stomach • full of specks', 'House-making skin'],
      ['Sinker • food for the deep'],
    ];
    const times = [20, 50, 80, 115];
    for (const [vw, vh] of VIEWPORTS) {
      const card = larvaceanCardRect(vw, vh);
      times.forEach((t, ch) => {
        const lay = computeLarvaceanActorScreenCoords(evaluateLarvaceanState(t), vw, vh);
        const organ = ch === 3 ? { x: lay.sinkerX + lay.sinkerRx, y: lay.sinkerY } : { x: lay.heroX, y: lay.heroY };
        const pills = layoutXrayOrganPills(
          texts[ch]!.map((text, i) => ({
            organ,
            slot: { x: organ.x + (i % 2 ? 90 : -90), y: organ.y - 50 + i * 28 },
            bw: text.length * 6 + 12,
            text,
            color: '#67e8f9',
          })),
          vw,
          vh,
          { exclusions: [card] }
        );
        assert.equal(pills.length, texts[ch]!.length, `all pills placed in Ch ${ch + 1} at ${vw}x${vh}`);
        for (const p of pills) {
          assert.ok(p.text.length <= 32);
          assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, card, HUD_PILL_PAD - 0.01), false, `"${p.text}" clears the card at ${vw}x${vh}`);
        }
      });
    }
  });

  it('shows 100 m / 11 atm / ~9 °C in Ch 1–3 and only 1,000+ m / 100+ atm once landed (C13, C19)', () => {
    const ep = createEpisodeTripState('larvacean_mucus_palace', 'whale').episode!;
    assert.equal(ep.kind, 'larvacean_mucus_palace');
    for (const t of [10, 50, 80, 95]) {
      stepLarvaceanEpisode(ep, t - ep.elapsed);
      const tel = getEpisodeTelemetry(ep);
      assert.equal(tel.depthM, 100, `t=${t}`);
      assert.equal(tel.depthText, undefined, `t=${t}`);
      assert.equal(larvaceanOnFloor(ep), false, `t=${t}`);
    }
    stepLarvaceanEpisode(ep, LARVACEAN_DURATION_SEC - ep.elapsed);
    const end = getEpisodeTelemetry(ep);
    assert.equal(larvaceanOnFloor(ep), true);
    assert.equal(end.depthText, '1,000+ m');
    assert.equal(end.pressureText, '100+ atm');
  });

  it('keeps the flow phase moving forward and the marine-snow drift continuous through the fall', () => {
    let prev = -Infinity;
    for (let t = 0; t <= 400; t += 0.05) {
      const ph = larvaceanFlowPhase(t);
      assert.ok(ph >= prev, `phase never runs backwards (t=${t.toFixed(2)})`);
      prev = ph;
    }
    for (const front of [false, true]) {
      for (const time of [0, 99, 124, 300]) {
        for (const f of [0, 0.5, 1]) {
          const jump = Math.abs(larvaceanSnowDrift(time, f + 1e-4, 800, front) - larvaceanSnowDrift(time, f, 800, front));
          assert.ok(jump < 1, `no snow teleport at fall=${f}, time=${time}`);
        }
      }
      // A frame step in story time moves the snow by under ~10 px even mid-fall.
      const ep = createEpisodeTripState('larvacean_mucus_palace', 'whale').episode!;
      assert.equal(ep.kind, 'larvacean_mucus_palace');
      stepLarvaceanEpisode(ep, 110);
      const a = larvaceanSnowDrift(110, ep.fall, 800, front);
      stepLarvaceanEpisode(ep, 1 / 60);
      const b = larvaceanSnowDrift(110 + 1 / 60, ep.fall, 800, front);
      assert.ok(Math.abs(b - a) < 10, `per-frame drift ${Math.abs(b - a).toFixed(2)} px`);
    }
  });

  it('picks the house in Ch 2 and the sinker in Ch 4 on the house wall', () => {
    for (const [t, want] of [[50, 'larvacean_house'], [120, 'larvacean_sinker']] as const) {
      const s = createEpisodeTripState('larvacean_mucus_palace', 'whale', { viewportWidth: 1280 });
      const ep = s.episode!;
      assert.equal(ep.kind, 'larvacean_mucus_palace');
      stepLarvaceanEpisode(ep, t);
      const L = computeLarvaceanActorScreenCoords(ep, 1280, 800);
      // Probe the house wall, clear of the hero at its centre (the hero wins there in Ch 1–3).
      const px = L.sinkerX + L.houseRx * 0.75;
      assert.ok(Math.hypot((px - L.heroX) / Math.max(18, L.heroL * 0.5), 0) > 1, 'probe is off the hero');
      const hit = hitTestScene(s, px, L.sinkerY, 1280, 800);
      assert.equal(hit?.kind, 'episode_feature', `t=${t}`);
      assert.equal(hit?.kind === 'episode_feature' ? hit.featureId : null, want, `t=${t}`);
    }
  });

  it('resolves all 12 spotlights to finite on-screen anchors in their own chapter', () => {
    const cues: Record<string, number> = {
      larvacean_outer_house: 2.5, larvacean_architect: 12, larvacean_inner_filter: 22,
      larvacean_tail_pump: 38, larvacean_coarse_screens: 48, larvacean_food_stream: 58,
      larvacean_clogged_screen: 74, larvacean_new_house: 80, larvacean_getaway: 86.5,
      larvacean_sinker_fall: 101, larvacean_midwater_diner: 109, larvacean_seafloor_diner: 126.5,
    };
    for (const key of EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.larvacean_mucus_palace) {
      const s = createEpisodeTripState('larvacean_mucus_palace', 'whale', { viewportWidth: 1280 });
      const ep = s.episode!;
      assert.equal(ep.kind, 'larvacean_mucus_palace');
      stepLarvaceanEpisode(ep, cues[key]!);
      const pos = resolveEpisodeFeatureWorldPos(s, 'larvacean_mucus_palace', key);
      assert.equal(pos.visible, true, key);
      assert.ok(Number.isFinite(pos.x) && Number.isFinite(pos.depth), key);
      const sx = pos.x - s.cameraX;
      assert.ok(sx > 0 && sx < ep.sceneWidthPx, `${key} on screen horizontally (${sx.toFixed(0)})`);
    }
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

  it('lifts the phone Cuttlefish stage so real hero pills sit above the Story Dock, clear of the card, with zero leader crossings or badge overlaps in every chapter', () => {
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
    assert.ok(lift > 0, 'compact viewport lifts the stage');
    assert.equal(cuttlefishStageLift(1280, 800), 0, 'desktop stage is unchanged');
    assert.equal(cuttlefishStageLift(768, 1024), 0, 'tablet stage is unchanged');
    const bandTop = HUD_FALLBACK_TOP_INSET + HUD_PILL_PAD;
    const bandBottom = h - hudFallbackBottomInset(w) - HUD_PILL_PAD;
    const hud: HudLayout = { viewportW: w, viewportH: h, topInset: HUD_FALLBACK_TOP_INSET, bottomInset: hudFallbackBottomInset(w), obstacles: [] };
    const card = cuttlefishTelemetryCardRect(w, h);
    const ep = createCuttlefishHypnosisState(640, w, h);
    const dt = 1 / 60;
    let prevY: number | null = null;
    let prevChapter = ep.chapter;
    const chaptersSeen = new Set<number>();
    let crabBadgeChecked = 0;
    let inkBadgeChecked = 0;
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
      const storyT = getEpisodeStoryTime(ep);
      const inputs = cuttlefishXrayPillInputs(ep, w, h);
      assert.equal(inputs.length, 5);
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
        assert.equal(placed.length, 5);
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
    assert.ok(crabBadgeChecked > 0, 'checked CRAB HYPNOTIZED clearance');
    assert.ok(inkBadgeChecked > 0, 'checked INK PSEUDOMORPH DECOY clearance');
  });

  it('taps and spotlights follow the lifted phone Cuttlefish stage (desktop unchanged)', () => {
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
      if (lift > 0) {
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
      if (lift > 0) {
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
    assert.equal(rect.y, HUD_FALLBACK_TOP_INSET + HUD_PILL_PAD);
    assert.ok(rect.x >= 10, 'card fits on a 390 px phone');
  });
});

describe('Callout Layout & Species Guards', () => {
  it('placeSpotlightBadge avoids HUD insets, obstacles, and Tier 4 exclusions on desktop & mobile', () => {
    const viewports = [
      {
        w: 1280,
        h: 800,
        hud: {
          topInset: 92,
          bottomInset: 136,
          obstacles: [
            { x: 16, y: 108, w: 248, h: 220 },
            { x: 1040, y: 108, w: 224, h: 140 },
          ],
          viewportW: 1280,
          viewportH: 800,
        } satisfies HudLayout,
      },
      {
        w: 390,
        h: 844,
        hud: {
          topInset: 104,
          bottomInset: 170,
          obstacles: [{ x: 326, y: 604, w: 48, h: 48 }],
          viewportW: 390,
          viewportH: 844,
        } satisfies HudLayout,
      },
    ];

    for (const vp of viewports) {
      const card = bluefinEngineCardRect(vp.w, vp.h, vp.hud);
      const placed = placeSpotlightBadge({
        anchorX: card.x + card.w * 0.5,
        anchorY: card.y + card.h * 0.5,
        radius: 56,
        badgeW: 168,
        badgeH: 24,
        viewportWidth: vp.w,
        viewportHeight: vp.h,
        hud: vp.hud,
        exclusions: [card],
      });
      const r = placed.rect;
      assert.ok(r.x >= 14 && r.x + r.w <= vp.w - 14, `spotlight badge inside horizontal bounds at ${vp.w}x${vp.h}`);
      assert.ok(r.y >= vp.hud.topInset + 14 && r.y + r.h <= vp.h - vp.hud.bottomInset - 14, `spotlight badge inside vertical safe band at ${vp.w}x${vp.h}`);
      const allObstacles = [...vp.hud.obstacles, card];
      for (const obs of allObstacles) {
        const overlaps =
          r.x + r.w > obs.x - 4 &&
          r.x < obs.x + obs.w + 4 &&
          r.y + r.h > obs.y - 4 &&
          r.y < obs.y + obs.h + 4;
        assert.equal(overlaps, false, `spotlight badge must not overlap obstacle/card at ${vp.w}x${vp.h}`);
      }
    }
  });

  it('placePopupCallouts avoids HUD insets, obstacles, Tier 4 cards, and sibling popups on desktop & mobile', () => {
    const viewports = [
      {
        w: 1280,
        h: 800,
        hud: {
          topInset: 92,
          bottomInset: 136,
          obstacles: [{ x: 1040, y: 108, w: 224, h: 140 }],
          viewportW: 1280,
          viewportH: 800,
        } satisfies HudLayout,
      },
      {
        w: 390,
        h: 844,
        hud: {
          topInset: 104,
          bottomInset: 170,
          obstacles: [{ x: 326, y: 604, w: 48, h: 48 }],
          viewportW: 390,
          viewportH: 844,
        } satisfies HudLayout,
      },
      {
        w: 390,
        h: 844,
        hud: null,
      },
    ];

    for (const vp of viewports) {
      const card = bluefinEngineCardRect(vp.w, vp.h, vp.hud);
      const placed = placePopupCallouts(
        [
          { rawX: card.x + card.w * 0.5, rawY: card.y + card.h * 0.5, boxW: 140, boxH: 26 },
          { rawX: card.x + card.w * 0.5, rawY: card.y + card.h * 0.5, boxW: 150, boxH: 26 },
          { rawX: vp.w * 0.85, rawY: vp.h - 40, boxW: 130, boxH: 26 },
        ],
        vp.w,
        vp.h,
        { hud: vp.hud, exclusions: [card] }
      );
      assert.equal(placed.length, 3);
      const topInset = vp.hud ? vp.hud.topInset : HUD_FALLBACK_TOP_INSET;
      const bottomInset = vp.hud ? vp.hud.bottomInset : hudFallbackBottomInset(vp.w);
      const allObstacles = [...(vp.hud ? vp.hud.obstacles : []), card];
      for (let i = 0; i < placed.length; i++) {
        const a = placed[i]!;
        assert.ok(a !== null, `popup ${i} placed at ${vp.w}x${vp.h}`);
        assert.ok(a.rect.x >= 12 && a.rect.x + a.rect.w <= vp.w - 12, `popup ${i} inside horizontal bounds at ${vp.w}x${vp.h}`);
        assert.ok(
          a.rect.y >= topInset + HUD_PILL_PAD && a.rect.y + a.rect.h <= vp.h - bottomInset - HUD_PILL_PAD,
          `popup ${i} inside vertical safe band at ${vp.w}x${vp.h} (y=${a.rect.y}..${a.rect.y + a.rect.h}, band=${topInset + HUD_PILL_PAD}..${vp.h - bottomInset - HUD_PILL_PAD})`
        );
        for (const obs of allObstacles) {
          assert.equal(
            pillHitsRect(a.cx, a.cy, a.w, a.h, obs, HUD_PILL_PAD - 1),
            false,
            `popup ${i} must not overlap HUD/card obstacle at ${vp.w}x${vp.h}`
          );
        }
        for (let j = i + 1; j < placed.length; j++) {
          const b = placed[j]!;
          assert.equal(
            pillHitsRect(a.cx, a.cy, a.w, a.h, b.rect, HUD_PILL_PAD - 1),
            false,
            `popup ${i} and ${j} must not overlap each other at ${vp.w}x${vp.h}`
          );
        }
      }
    }
  });

  it('uses the No Bends house wording "N₂ Limited" on every collapsed-lung X-Ray pill (plans/fixed/xray-pill-followup)', () => {
    // Canvas pill text is not in the runtime text catalog, so check the renderer source directly.
    const src = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../../ts/render/divers.ts'), 'utf8');
    assert.equal(src.includes('Low N₂'), false, 'lung pills must not say "Low N₂"');
    const lungPills = src.match(/Lungs \$\{lungPct\}%[^`]*N₂ Limited/g) ?? [];
    assert.ok(lungPills.length >= 4, `expected whale, seal, Weddell and narwhal lung pills to say "N₂ Limited", found ${lungPills.length}`);
  });

  it('placePopupCallouts routes transient popups clear of placed Tier 1 X-Ray pill rects', () => {
    const hud: HudLayout = {
      topInset: 61,
      bottomInset: 141,
      obstacles: [],
      viewportW: 1280,
      viewportH: 800,
    };
    const pillRect = { x: 650, y: 420, w: 96, h: xrayPillMetrics(1280).height };
    const placed = placePopupCallouts(
      [{ rawX: pillRect.x + pillRect.w * 0.5, rawY: pillRect.y + pillRect.h * 0.5, boxW: 240, boxH: 26 }],
      1280,
      800,
      { hud, exclusions: [pillRect] }
    );
    const popup = placed[0]!;
    assert.ok(popup !== null);
    assert.equal(
      pillHitsRect(popup.cx, popup.cy, popup.w, popup.h, pillRect, HUD_PILL_PAD - 1),
      false,
      'popup must clear placed Tier 1 organ pill rect'
    );
  });

  it('placeSpotlightBadge routes spotlight corner badges clear of placed Tier 1 X-Ray pill rects', () => {
    const hud: HudLayout = {
      topInset: 61,
      bottomInset: 141,
      obstacles: [],
      viewportW: 1280,
      viewportH: 800,
    };
    const pillRect = { x: 460, y: 310, w: 140, h: xrayPillMetrics(1280).height };
    const placed = placeSpotlightBadge({
      anchorX: 640,
      anchorY: 400,
      radius: 72,
      badgeW: 190,
      badgeH: 24,
      viewportWidth: 1280,
      viewportHeight: 800,
      hud,
      exclusions: [pillRect],
    });
    assert.equal(
      pillHitsRect(placed.badgeCx, placed.badgeCy, placed.rect.w, placed.rect.h, pillRect, HUD_PILL_PAD - 1),
      false,
      'spotlight badge must clear placed Tier 1 organ pill rect'
    );
  });

  it('keeps bluefin_tuna continuously swimming subsurface across all dive, sleep, and surface phases', () => {
    for (const mode of ['typical', 'deep', 'sleep'] as const) {
      const state = createDiveTripState('bluefin_tuna', mode);
      const runtime = createSimRuntime();
      const observedPhases = new Set<string>();
      const dt = 1 / 30;
      for (let step = 0; step < 1800; step++) {
        const prevX = state.whale.x;
        stepSimulation(state, dt, { viewportWidth: 1280, pxPerMeter: 4.5 }, runtime);
        observedPhases.add(state.phase);
        const horizSpeed = Math.abs(state.whale.x - prevX) / dt;
        assert.ok(
          horizSpeed > 5 && state.whale.swimFreq > 0.5,
          `bluefin_tuna (${mode}) must maintain continuous forward motion in phase ${state.phase}, got speed=${horizSpeed.toFixed(2)}, swimFreq=${state.whale.swimFreq}`
        );
        assert.ok(
          state.whale.depth >= 2,
          `bluefin_tuna (${mode}) must stay subsurface (>= 2 m) in phase ${state.phase}, got depth=${state.whale.depth}`
        );
      }
      assert.ok(observedPhases.size >= 2, `expected bluefin_tuna (${mode}) to progress through multiple phases`);
    }
  });

  // Static tables only (incl. narration). Runtime text for every experience is guarded in tests/runtime-text.test.ts.
  it('prevents marine-mammal breathing/fluking copy in gill-breathing bluefin_tuna metadata, fact cards, milestones, and narration', () => {
    const spec = DIVER_SPECS.bluefin_tuna;
    const forbidden = /\b(blowhole|surface breath|surfacing to breathe|fluking|fluke stroke|lung collapse|echolocat)/i;
    const texts: Array<{ label: string; text: string }> = [
      { label: 'bioCard.description', text: spec.bioCard.description },
      { label: 'bioCard.interaction', text: spec.bioCard.interaction },
      { label: 'story.launch', text: `${spec.story.launch.title} ${spec.story.launch.text}` },
      { label: 'story.diveStart', text: `${spec.story.diveStart.title} ${spec.story.diveStart.text}` },
      { label: 'story.sleepDiveStart', text: `${spec.story.sleepDiveStart.title} ${spec.story.sleepDiveStart.text}` },
      { label: 'story.sleepMission', text: `${spec.story.sleepMission.badgeTag} ${spec.story.sleepMission.title(25)} ${spec.story.sleepMission.completePreyLabel}` },
      { label: 'story.catchComplete.more', text: spec.story.catchComplete(true) },
      { label: 'story.catchComplete.final', text: spec.story.catchComplete(false) },
      ...Object.entries(spec.modeLabels).map(([k, label]) => ({ label: `modeLabels.${k}`, text: label })),
      ...spec.descentMilestones.map((m, idx) => ({ label: `milestone.${idx}`, text: `${m.title} ${m.text}` })),
      ...WHALE_ADAPTATIONS.filter((a) => a.diver === 'bluefin_tuna').map((a, idx) => ({
        label: `adaptation.${idx}`,
        text: `${a.title} ${a.depth} ${a.text}`,
      })),
    ];
    if (spec.story.breathing) {
      texts.push({ label: 'story.breathing', text: `${spec.story.breathing.title} ${spec.story.breathing.text}` });
    }
    const cueIds = [
      spec.narration.launchCue,
      spec.narration.sleepCue,
      spec.narration.returnCue,
      spec.narration.huntCue.pelagic,
      spec.narration.huntCue.benthic,
      ...Object.values(spec.narration.milestoneCues),
    ];
    for (const cueKey of cueIds) {
      const cue = CONTENT_CUES[cueKey];
      if (cue) texts.push({ label: `narration.${cueKey}`, text: cue.text });
    }
    for (const item of texts) {
      assert.equal(
        forbidden.test(item.text),
        false,
        `bluefin_tuna ${item.label} contains marine-mammal copy: "${item.text}"`
      );
    }
  });
});

describe('Episode 24: Bottlenose Dolphin — The Mud-Ring Net', () => {
  it('registers catalog, Florida Bay Atlas pin, 12 spotlights, and 4 clickable fact cards', () => {
    const meta = EPISODE_CATALOG.dolphin_mud_ring;
    assert.equal(meta.id, 'dolphin_mud_ring');
    assert.equal(meta.recommendedDiver, 'whale');
    assert.equal(meta.surfaceZoneName, 'Coastal Shallows');
    assert.deepEqual(meta.chapterBoundariesSec, [40, 80, 118]);
    assert.equal(meta.location.lat, 25.0);
    assert.equal(meta.location.lon, -80.7);
    assert.equal(EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.dolphin_mud_ring.length, 12);
    assert.ok(getEpisodeFeatureFact('dolphin_mud_ring', 'dolphin_ring_maker').desc.includes('3 to 14 meters'));
    assert.ok(getEpisodeFeatureFact('dolphin_mud_ring', 'dolphin_catcher').desc.includes('open mouths'));
    assert.ok(getEpisodeFeatureFact('dolphin_mud_ring', 'dolphin_leaping_mullet').desc.includes('leaping'));
    assert.ok(getEpisodeFeatureFact('dolphin_mud_ring', 'dolphin_mud_curtain').desc.includes('carbonate mud'));
  });

  it('evaluates airborne mullet leap & mid-air catcher jaw snap via shared evaluateDolphinSnap', () => {
    const s0 = evaluateDolphinSnap(0);
    const sMid = evaluateDolphinSnap(0.5);
    const sEnd = evaluateDolphinSnap(1);
    assert.equal(s0.caught, false);
    assert.ok(sMid.mulletArcY > 0.85, 'mullet arcs high above waterline at mid-leap');
    assert.ok(sMid.jawOpen > 0.7, 'catcher jaws open wide before snap');
    assert.equal(sEnd.caught, true);
    assert.ok(sEnd.jawOpen < 0.15, 'catcher jaws snap shut on interception');
    assert.equal(sEnd.catcherSurge, 0, 'catcher returns to waterline instead of hovering at u = 1');
    const coords = computeDolphinMudRingActorScreenCoords(
      createEpisodeTripState('dolphin_mud_ring', 'whale', { viewportWidth: 1280 }).episode! as import('../ts/types.js').DolphinMudRingState,
      1280,
      800
    );
    assert.ok(coords.seafloorY - coords.waterlineY <= 110, 'water column reads visually knee-deep (< 1 m)');
  });

  it('maintains C0 continuity across chapter seams [40, 80, 118] and reaches completion', () => {
    const s = createEpisodeTripState('dolphin_mud_ring', 'whale', { viewportWidth: 1280 });
    const rt = createSimRuntime(1);
    const prev = s.episode!;
    assert.equal(prev.kind, 'dolphin_mud_ring');
    let prevDepth = prev.depthM;
    let prevSilt = prev.siltWall;
    let prevCoords = computeDolphinMudRingActorScreenCoords(prev, 1280, 800);

    for (let i = 0; i < 660; i++) {
      stepSimulation(s, 0.25, { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.5 }, rt);
      const cur = s.episode!;
      if (cur.kind !== 'dolphin_mud_ring') break;
      const coords = computeDolphinMudRingActorScreenCoords(cur, 1280, 800);
      assert.ok(Math.abs(cur.depthM - prevDepth) < 0.25, `smooth depth at ${cur.elapsed.toFixed(1)}s`);
      assert.ok(Math.abs(cur.siltWall - prevSilt) < 0.25, `smooth siltWall at ${cur.elapsed.toFixed(1)}s`);
      assert.ok(Math.abs(coords.heroX - prevCoords.heroX) <= 12, `C0 heroX at ${cur.elapsed.toFixed(2)}s`);
      assert.ok(Math.abs(coords.heroY - prevCoords.heroY) <= 12, `C0 heroY at ${cur.elapsed.toFixed(2)}s`);
      // Skip 1.0x real-speed 0.35 s leap window for catcherY/mulletX/Y speed, verify seams separately below
      if (cur.ch3Beat !== 'real_speed') {
        assert.ok(Math.abs(coords.catcherY - prevCoords.catcherY) <= 28, `C0 catcherY at ${cur.elapsed.toFixed(2)}s`);
        assert.ok(Math.abs(coords.mulletX - prevCoords.mulletX) <= 28, `C0 mulletX at ${cur.elapsed.toFixed(2)}s`);
        assert.ok(Math.abs(coords.mulletY - prevCoords.mulletY) <= 42, `C0 mulletY at ${cur.elapsed.toFixed(2)}s`);
      }
      prevDepth = cur.depthM;
      prevSilt = cur.siltWall;
      prevCoords = coords;
      if (cur.completed) break;
    }
    assert.equal(s.episode?.completed, true);

    // Tight seam check at every chapter & replay boundary
    for (const seam of [40, 80, 82, 86.5, 89.5, 113.5, 118]) {
      const eps = seam === 82 ? 0.002 : 0.02;
      const sBefore = createEpisodeTripState('dolphin_mud_ring', 'whale', { viewportWidth: 1280 });
      const rtB = createSimRuntime(1);
      stepSimulation(sBefore, seam - eps, { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.5 }, rtB);
      const sAfter = createEpisodeTripState('dolphin_mud_ring', 'whale', { viewportWidth: 1280 });
      const rtA = createSimRuntime(1);
      stepSimulation(sAfter, seam + eps, { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.5 }, rtA);
      const cB = computeDolphinMudRingActorScreenCoords(sBefore.episode! as any, 1280, 800);
      const cA = computeDolphinMudRingActorScreenCoords(sAfter.episode! as any, 1280, 800);
      assert.ok(Math.abs(cA.catcherY - cB.catcherY) <= 10, `seam ${seam}s catcherY C0`);
      assert.ok(Math.abs(cA.mulletX - cB.mulletX) <= 12, `seam ${seam}s mulletX C0`);
      assert.ok(Math.abs(cA.mulletY - cB.mulletY) <= 12, `seam ${seam}s mulletY C0`);
    }
  });

  it('keeps all X-Ray organ pills clear of HUD and MUD-RING HUNT card at 1280x800, 768x1024, and 390x844', () => {
    const s = createEpisodeTripState('dolphin_mud_ring', 'whale', { viewportWidth: 1280 });
    const ep = s.episode!;
    assert.equal(ep.kind, 'dolphin_mud_ring');
    if (ep.kind !== 'dolphin_mud_ring') return;

    for (const [vw, vh] of [[1280, 800], [768, 1024], [390, 844]] as const) {
      const layout = computeDolphinMudRingActorScreenCoords(ep, vw, vh);
      const cardRect = dolphinHuntCardRect(vw, vh);
      assert.deepEqual(getEpisodeCanvasExclusions(ep, vw, vh), [cardRect]);
      const pills = layoutXrayOrganPills(
        [
          { organ: { x: layout.heroX + 35, y: layout.heroY - 5 }, slot: { x: layout.heroX + 105, y: layout.heroY - 39 }, bw: 122, text: 'Melon • sound lens', color: '#fbbf24' },
          { organ: { x: layout.heroX + 38, y: layout.heroY + 4 }, slot: { x: layout.heroX + 108, y: layout.heroY + 34 }, bw: 126, text: 'Pan Bone + Jaw Fats', color: '#38bdf8' },
          { organ: { x: layout.heroX + 26, y: layout.heroY - 12 }, slot: { x: layout.heroX - 44, y: layout.heroY - 54 }, bw: 126, text: 'Blowhole Nasal Plug', color: '#a78bfa' },
          { organ: { x: layout.heroX + 10, y: layout.heroY + 4 }, slot: { x: layout.heroX - 60, y: layout.heroY + 38 }, bw: 96, text: 'Heart • steady', color: '#ff3b5c' },
          { organ: { x: layout.heroX + 3, y: layout.heroY - 2 }, slot: { x: layout.heroX - 67, y: layout.heroY - 14 }, bw: 128, text: 'Lungs • rapid breath', color: '#ff9ab6' },
        ],
        vw,
        vh,
        { exclusions: [cardRect] }
      );
      assert.equal(pills.length, 5, `5 pills placed at ${vw}x${vh}`);
      for (const p of pills) {
        assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, cardRect, HUD_PILL_PAD), false, `pill "${p.text}" clears MUD-RING HUNT card at ${vw}x${vh}`);
      }
    }
  });
});

describe('20261206 Review Guardrails (Ep 24, Diver C, Diver D)', () => {
  it('decouples shallow/non-polar episodes from Polar Surface and Bull Sperm Whale Gemini identity', async () => {
    const { getEpisodeSurfaceZoneName, isPolarEpisode } = await import('../ts/episodes.js');
    assert.equal(getEpisodeSurfaceZoneName('dolphin_mud_ring'), 'Coastal Shallows');
    assert.equal(getEpisodeSurfaceZoneName('coral_spawning'), 'Sunlit Reef Surface');
    assert.equal(isPolarEpisode('brinicle'), true);
    assert.equal(isPolarEpisode('dolphin_mud_ring'), false);
    assert.equal(isPolarEpisode('coral_spawning'), false);

    for (const kind of ['dolphin_mud_ring', 'coral_spawning', 'larvacean_mucus_palace'] as const) {
      const prompt = buildSystemInstruction({
        entityKind: 'scene',
        entityId: `scene_${kind}`,
        name: kind,
        depthLabel: '1 m',
        description: 'Live test scene',
        interaction: 'Click features',
        activeDiver: 'whale',
        phase: 'FORAGING',
        episodeKind: kind,
        episodeChapter: 'Ch 1',
        currentDepthMeters: 1,
        pressureAtm: 1,
        tempC: 26,
        xrayMode: true,
      });
      assert.equal(prompt.includes('Bull Sperm Whale'), false, `${kind} prompt omits Bull Sperm Whale`);
      assert.equal(prompt.includes('Oxygen Store Partitioning'), false, `${kind} prompt omits whale O2 stores`);
      if (kind === 'dolphin_mud_ring') {
        assert.ok(prompt.includes('do NOT aim'), 'dolphin prompt includes DOLPHIN_GUIDE_NOTES');
      }
    }
  });

  it('enforces Bluefin 800m gauge, 0 O2 drain, non-polar thermocline, and no 0% Lungs in Gemini', () => {
    assert.equal(getDiverMaxDepthScaleM('bluefin_tuna', false), 800);
    assert.equal(computeOxygenDrainPerSec(15, 'bluefin_tuna', false, false, 0), 0);
    const bluefinPrompt = buildSystemInstruction({
      entityKind: 'scene',
      entityId: 'scene_bluefin_tuna',
      name: 'Pacific Bluefin Tuna',
      depthLabel: '200 m',
      description: 'Kuroshio bounce dive',
      interaction: 'Hydraulic turn',
      activeDiver: 'bluefin_tuna',
      phase: 'DESCENDING',
      episodeKind: null,
      currentDepthMeters: 200,
      pressureAtm: 21,
      tempC: 15,
      xrayMode: true,
    });
    assert.equal(bluefinPrompt.includes('0% Lungs'), false, 'bluefin prompt omits 0% Lungs');
    assert.ok(bluefinPrompt.includes('Obligate 24/7 ram ventilator'));
  });

  it('keeps Beaked Whale free of No Bends / -50% O2 and uses dedicated repositioning sonar', () => {
    const beakedPrompt = buildSystemInstruction({
      entityKind: 'scene',
      entityId: 'scene_beaked_whale',
      name: 'Cuvier’s Beaked Whale',
      depthLabel: '600 m',
      description: 'Deep foraging',
      interaction: 'Echolocation',
      activeDiver: 'beaked_whale',
      phase: 'DESCENDING',
      episodeKind: null,
      currentDepthMeters: 600,
      pressureAtm: 61,
      tempC: 6,
      xrayMode: true,
      glideActive: true,
      flukeEffortPct: 0,
    });
    assert.equal(beakedPrompt.includes('No Bends'), false);
    assert.equal(beakedPrompt.includes('-50% O₂'), false);
    assert.equal(beakedPrompt.includes('~50% O₂ savings'), false);

    const s = createDiveTripState('beaked_whale', 'typical', { viewportWidth: 1280 });
    const rt = createSimRuntime(42);
    s.phase = 'REPOSITIONING';
    s.targetDepth = 700;
    s.whale.depth = 300;
    s.whale.spermacetiCool = 0;
    stepSimulation(s, 0.25, { viewportWidth: 1280, pxPerMeter: 4.5 }, rt);
    assert.equal(s.sonarLabel, 'Radio Silence (< ~475 m)');
    assert.equal(s.whale.spermacetiCool, 0);

    s.whale.depth = 520;
    s.sonarTimer = 0;
    stepSimulation(s, 0.25, { viewportWidth: 1280, pxPerMeter: 4.5 }, rt);
    assert.equal(s.sonarLabel, 'Echolocation');
    assert.equal(s.whale.spermacetiCool, 0);
  });

  it('emits species-accurate FORAGING copy for leatherback/beaked_whale and esophageal papillae Hunt copy for leatherback', () => {
    for (const diver of ['leatherback', 'beaked_whale', 'bluefin_tuna'] as const) {
      const s = createDiveTripState(diver, 'typical', { viewportWidth: 1280 });
      const rt = createSimRuntime(17);
      s.phase = 'DESCENDING';
      s.whale.depth = Math.max(0, s.targetDepth - 0.5);
      const allEvents = [];
      for (let i = 0; i < 40 && s.phase === 'DESCENDING'; i++) {
        allEvents.push(...stepSimulation(s, 0.1, { viewportWidth: 1280, pxPerMeter: 4.5 }, rt));
      }
      assert.equal(s.phase, 'FORAGING');
      const foragingStory = allEvents.find((ev) => ev.kind === 'story' && ev.phase.startsWith('FORAGING SCAN'));
      assert.ok(foragingStory && foragingStory.kind === 'story', `${diver} should emit FORAGING SCAN story`);
      assert.equal(/sperm whale/i.test(foragingStory.text), false, `${diver} must never leak sperm whale text`);
      if (diver === 'leatherback') {
        assert.ok(/leatherback/i.test(foragingStory.text));
      } else if (diver === 'beaked_whale') {
        assert.ok(/beaked whale/i.test(foragingStory.text));
      } else {
        assert.equal(foragingStory.icon, '👁️');
      }
    }

    // Leatherback hunting jellyfish must emit esophageal papillae capture copy, never polar suction copy
    const ls = createDiveTripState('leatherback', 'typical', { viewportWidth: 1280 });
    const lrt = createSimRuntime(23);
    seekDiverToStep(ls, 2, { viewportWidth: 1280, pxPerMeter: 4.5 }, lrt);
    assert.equal(ls.phase, 'HUNTING');
    ls.activeSpotlight = null;
    lrt.spotlightCooldownSec = 0;
    ls.triggeredMilestones.add('myoglobin_store');
    const huntEvents = [];
    let sawSpikyPopup = false;
    for (let i = 0; i < 400 && ls.phase === 'HUNTING'; i++) {
      huntEvents.push(...stepSimulation(ls, 0.05, { viewportWidth: 1280, pxPerMeter: 4.5 }, lrt));
      huntEvents.push(...stepSpotlight(ls, 0.05, lrt, { viewportWidth: 1280, pxPerMeter: 4.5 }));
      if (ls.popups.some((p) => p.text.includes('Spiky Throat'))) {
        sawSpikyPopup = true;
      }
    }
    const huntStories = huntEvents.filter((ev) => ev.kind === 'story');
    assert.equal(
      huntStories.some((ev) => /suction slurp|tongue piston|polar divers/i.test(`${ev.title} ${ev.text}`)),
      false,
      'leatherback hunt must never emit polar suction-slurp copy'
    );
    assert.ok(
      huntStories.some((ev) => /throat spines|papillae/i.test(`${ev.phase} ${ev.title}`)) || sawSpikyPopup,
      'leatherback hunt should highlight backward esophageal papillae'
    );
  });

  it('keeps Beaked Whale submerged near 2.4 m in BREATHING and syncs flipperTuck with breathCount >= 2', () => {
    const s = createDiveTripState('beaked_whale', 'typical', { viewportWidth: 1280 });
    const rt = createSimRuntime(42);
    s.phase = 'BREATHING';
    s.phaseTimer = 0;
    s.breathCount = 0;
    s.whale.depth = 2.4;
    s.whale.flipperTuck = 0;

    // Prior to breathCount 2 (t < 4.5 s), flippers stay untucked
    for (let i = 0; i < 30; i++) {
      stepSimulation(s, 0.1, { viewportWidth: 1280, pxPerMeter: 4.5 }, rt);
    }
    assert.equal(s.breathCount, 1);
    assert.equal(s.whale.flipperTuck, 0);
    assert.ok(Math.abs(s.whale.depth - 2.4) < 0.35, `expected ~2.4 m breathing depth, got ${s.whale.depth}`);

    // Once breathCount hits 2 ('Flippers tucked!'), flipperTuck smoothly rises toward 1
    for (let i = 0; i < 25; i++) {
      stepSimulation(s, 0.1, { viewportWidth: 1280, pxPerMeter: 4.5 }, rt);
    }
    assert.equal(s.breathCount, 2);
    assert.ok((s.whale.flipperTuck ?? 0) > 0.4, `expected flipperTuck > 0.4 after breathCount 2, got ${s.whale.flipperTuck}`);
  });

  it('deduplicates Narwhal 5-deg Laser Sonar and Sperm Whale surface spout popups', () => {
    const ns = createDiveTripState('narwhal', 'deep', { viewportWidth: 1280 });
    const nrt = createSimRuntime(9);
    ns.phase = 'DESCENDING';
    ns.whale.depth = 300;
    ns.popups.push({ x: ns.whale.x + 115, depth: 292, text: '5° Laser Sonar 🎯', color: '#38e8ff', life: 2.0 });
    for (let i = 0; i < 12; i++) {
      ns.sonarTimer = 0;
      stepSimulation(ns, 0.05, { viewportWidth: 1280, pxPerMeter: 4.5 }, nrt);
    }
    assert.equal(
      ns.popups.filter((p) => p.text === '5° Laser Sonar 🎯').length,
      1,
      'Narwhal sonar popup must not duplicate while already visible'
    );

    const ws = createDiveTripState('whale', 'typical', { viewportWidth: 1280 });
    const wrt = createSimRuntime(11);
    ws.phase = 'BREATHING';
    ws.phaseTimer = 0;
    ws.breathCount = 0;
    for (let i = 0; i < 26; i++) {
      stepSimulation(ws, 0.1, { viewportWidth: 1280, pxPerMeter: 4.5 }, wrt);
    }
    assert.ok(
      ws.popups.filter((p) => p.text === 'WHOOSH! 45° Spout! 💨').length <= 1,
      'Sperm Whale spout popup must not stack duplicates'
    );
  });

  it('returns species-accurate depth markers without leaking Sperm Whale or Seal Record into other divers', () => {
    for (const diver of DIVER_ORDER) {
      const joined = depthMarkerLabels(diver)
        .map((m) => m.label)
        .join('\n');
      assert.equal(
        /sperm whale/i.test(joined),
        diver === 'whale',
        `${diver} depth markers Sperm Whale check`
      );
      assert.equal(
        /seal record/i.test(joined),
        diver === 'seal',
        `${diver} depth markers Seal Record check`
      );
      assert.equal(
        /beaked whale/i.test(joined),
        diver === 'beaked_whale',
        `${diver} depth markers Beaked Whale check`
      );
    }
    const episodeMarkers = depthMarkerLabels(null)
      .map((m) => m.label)
      .join('\n');
    assert.doesNotMatch(episodeMarkers, /sperm whale|seal record|kuroshio|beaked whale/i);
  });

  it('computes deterministic orca_wave_wash side-view spy-hop camera mix & spotlight parity across chapters', () => {
    assert.equal(computeOrcaSpyCamMix(0), 0);
    assert.equal(computeOrcaSpyCamMix(1.79), 0);
    const rampIn = computeOrcaSpyCamMix(2.6);
    assert.ok(rampIn > 0.45 && rampIn < 0.55, `Expected midpoint rampIn ~0.5, got ${rampIn}`);
    assert.equal(computeOrcaSpyCamMix(3.4), 1);
    assert.equal(computeOrcaSpyCamMix(7.5), 1);
    assert.equal(computeOrcaSpyCamMix(11.4), 1);
    const rampOut = computeOrcaSpyCamMix(12.4);
    assert.ok(rampOut > 0.45 && rampOut < 0.55, `Expected midpoint rampOut ~0.5, got ${rampOut}`);
    assert.equal(computeOrcaSpyCamMix(13.4), 0);
    assert.equal(computeOrcaSpyCamMix(48), 0);
    assert.equal(computeOrcaSpyCamMix(88), 0);

    const state = createEpisodeTripState('orca_wave_wash', 'weddell', { viewportWidth: 1280, pxPerMeter: 4.5 });
    const runtime = createSimRuntime(1);
    assert.equal(state.episode?.kind, 'orca_wave_wash');
    if (state.episode?.kind === 'orca_wave_wash') {
      state.episode.storyTimeSec = 7.5;
      state.episode.pod[0]!.spyHop = 0.9;
      const layout = computeOrcaSpyhopSideLayout(state.episode, 1280, 800);
      const spyPos = resolveEpisodeFeatureWorldPos(state, 'orca_wave_wash', 'orcawash_spy_hop', 1280, 800);
      const apronPos = resolveEpisodeFeatureWorldPos(state, 'orca_wave_wash', 'orcawash_submerged_apron', 1280, 800);
      assert.ok(Math.abs((spyPos.x - state.cameraX) - layout.leadAnchor.x) < 1e-6);
      assert.ok(Math.abs((apronPos.x - state.cameraX) - layout.apronAnchor.x) < 1e-6);
    }
    seekEpisodeToChapter(state, 2, { viewportWidth: 1280, pxPerMeter: 4.5 }, runtime);
    if (state.episode?.kind === 'orca_wave_wash') {
      assert.equal(computeOrcaSpyCamMix(state.episode.storyTimeSec), 0);
    }
  });

  it('keeps all 4 orcas swimming forward (dot(v,h) > 0) during Ch 3 post-wash pursuit and preserves C0 continuity at t=88 s', () => {
    for (const totalPasses of [2, 3] as const) {
      for (const outcome of ['capture', 'escape'] as const) {
        const state = createEpisodeTripState('orca_wave_wash', 'weddell', {
          viewportWidth: 1280,
          pxPerMeter: 4.5,
          rng: () => 0.4,
        });
        assert.equal(state.episode?.kind, 'orca_wave_wash');
        if (state.episode?.kind !== 'orca_wave_wash') continue;
        state.episode.totalPasses = totalPasses;
        state.episode.outcome = outcome;
        const runtime = createSimRuntime(1);

        // Step cleanly through Ch 3 final pass u >= 0.58 up to t = 87.95 s
        const tailStartStoryT = totalPasses === 2 ? 48 + 0.58 * 40 : 70 + 0.58 * 18;
        let prevPod = state.episode.pod.map((o) => ({ x: o.x, y: o.y }));
        let prevSealX = -Infinity;
        let checkedSamples = 0;

        while (state.episode.storyTimeSec < 87.95) {
          stepSimulation(state, 0.1, { viewportWidth: 1280, pxPerMeter: 4.5 }, runtime);
          const ep = state.episode;
          if (ep.kind !== 'orca_wave_wash') break;
          if (ep.storyTimeSec >= tailStartStoryT + 0.25 && ep.storyTimeSec < 87.95) {
            for (let i = 0; i < ep.pod.length; i++) {
              const orca = ep.pod[i]!;
              const vx = orca.x - prevPod[i]!.x;
              const vy = orca.y - prevPod[i]!.y;
              const dot = vx * Math.cos(orca.headingRad) + vy * Math.sin(orca.headingRad);
              assert.ok(
                dot > 0,
                `Expected forward swimming dot(v,h) > 0 for orca ${i} at t=${ep.storyTimeSec.toFixed(2)} (${totalPasses}-pass ${outcome}), got ${dot}`
              );
            }
            assert.ok(
              ep.sealX > prevSealX,
              `Expected sealX to advance monotonically at t=${ep.storyTimeSec.toFixed(2)}`
            );
            assert.ok(ep.sealX < ep.fastIceEdgeX, 'Seal should stay left of fastIceEdgeX before Ch 4');
            checkedSamples++;
          }
          prevPod = ep.pod.map((o) => ({ x: o.x, y: o.y }));
          prevSealX = ep.sealX;
        }
        assert.ok(checkedSamples >= 10, `Expected >= 10 tail samples, got ${checkedSamples}`);

        const preSeal = { x: state.episode.sealX, y: state.episode.sealY };
        const prePod = state.episode.pod.map((o) => ({ x: o.x, y: o.y }));
        // Cross t = 88 s into Ch 4
        while (state.episode.storyTimeSec < 88.05) {
          stepSimulation(state, 0.05, { viewportWidth: 1280, pxPerMeter: 4.5 }, runtime);
        }
        const postSeal = { x: state.episode.sealX, y: state.episode.sealY };
        const sealJump = Math.hypot(postSeal.x - preSeal.x, postSeal.y - preSeal.y);
        assert.ok(
          sealJump < 12,
          `Expected C0 seal continuity across t=88 s (${totalPasses}-pass ${outcome}), jump=${sealJump.toFixed(2)} px`
        );
        for (let i = 0; i < state.episode.pod.length; i++) {
          const orca = state.episode.pod[i]!;
          const jump = Math.hypot(orca.x - prePod[i]!.x, orca.y - prePod[i]!.y);
          assert.ok(
            jump < 14,
            `Expected C0 orca ${i} continuity across t=88 s (${totalPasses}-pass ${outcome}), jump=${jump.toFixed(2)} px`
          );
        }
      }
    }
  });
});

describe('Expedition Atlas Species Search & Layered Esc Stack', () => {
  const buildCatalogEntries = (): AtlasSearchableExpedition[] => {
    const out: AtlasSearchableExpedition[] = [];
    for (const id of DIVER_ORDER) {
      const spec = DIVER_SPECS[id];
      out.push({
        id: `diver:${id}`,
        title: spec.chatLabel,
        shortLabel: spec.shortLabel,
        placeName: spec.location.name,
        scientificName: spec.bioCard.name,
        tag: spec.oxygenStores.pillLabel,
      });
    }
    for (const ep of Object.values(EPISODE_CATALOG)) {
      out.push({
        id: `episode:${ep.id}`,
        title: ep.title,
        shortLabel: ep.shortTitle,
        placeName: ep.location.name,
        scientificName: ep.featureFact.name,
        tag: `4 Chapters • ${ep.chapters[0]}`,
      });
    }
    return out;
  };

  it('matches species, kid-friendly aliases, phenomenon keywords, and AND tokens', () => {
    const entries = buildCatalogEntries();

    const killerWhaleIds = filterAtlasExpeditions(entries, 'killer whale').map((e) => e.id);
    assert.deepEqual(killerWhaleIds, ['episode:orca_wave_wash']);

    const humboldtIds = filterAtlasExpeditions(entries, 'humboldt').map((e) => e.id);
    assert.deepEqual(humboldtIds, ['episode:humboldt_squid_double_life']);

    const whaleIds = new Set(filterAtlasExpeditions(entries, 'whale').map((e) => e.id));
    for (const expected of [
      'diver:whale',
      'diver:beaked_whale',
      'diver:narwhal',
      'episode:blue_whale_gulp',
      'episode:bubble_net',
      'episode:whalefall',
      'episode:orca_wave_wash',
    ]) {
      assert.ok(whaleIds.has(expected), `Expected "whale" to match ${expected}`);
    }

    const sealIds = new Set(filterAtlasExpeditions(entries, 'seal').map((e) => e.id));
    assert.ok(sealIds.has('diver:seal'));
    assert.ok(sealIds.has('diver:weddell'));

    const sonarIds = new Set(filterAtlasExpeditions(entries, 'sonar').map((e) => e.id));
    assert.ok(sonarIds.has('diver:whale'));
    assert.ok(sonarIds.has('episode:dolphin_mud_ring'));
    assert.ok(!sonarIds.has('diver:leatherback'));

    // Accent-insensitive and multi-word AND matching
    assert.deepEqual(
      filterAtlasExpeditions(entries, 'galapagos').map((e) => e.id),
      ['episode:iguana_cold_dive']
    );
    assert.deepEqual(
      filterAtlasExpeditions(entries, 'california squid').map((e) => e.id),
      ['episode:humboldt_squid_double_life']
    );
    assert.equal(filterAtlasExpeditions(entries, 'nonexistent-leviathan-xyz').length, 0);
    assert.equal(matchAtlasExpedition(entries[0]!, '   '), true);
  });

  it('computes accurate cluster match counts', () => {
    const matched = new Set(['diver:whale', 'episode:orca_wave_wash', 'episode:blue_whale_gulp']);
    const count = countAtlasClusterMatches(
      { memberIds: ['diver:whale', 'diver:seal', 'episode:orca_wave_wash', 'episode:hydrothermal'] },
      matched
    );
    assert.equal(count, 2);
  });

  it('unwinds the layered Esc stack in strict priority order', () => {
    assert.equal(
      resolveAtlasEscAction({
        shortcutsOpen: true,
        guideOpen: true,
        previewOpen: true,
        zoomedIn: true,
        hasSearchQuery: true,
        searchFocused: true,
      }),
      'close-shortcuts'
    );
    assert.equal(
      resolveAtlasEscAction({
        shortcutsOpen: false,
        guideOpen: true,
        previewOpen: true,
        zoomedIn: true,
        hasSearchQuery: true,
        searchFocused: true,
      }),
      'close-guide'
    );
    assert.equal(
      resolveAtlasEscAction({
        guideOpen: false,
        previewOpen: true,
        zoomedIn: true,
        hasSearchQuery: true,
        searchFocused: true,
      }),
      'dismiss-preview'
    );
    assert.equal(
      resolveAtlasEscAction({
        guideOpen: false,
        previewOpen: false,
        zoomedIn: true,
        hasSearchQuery: true,
        searchFocused: true,
      }),
      'step-out-cluster'
    );
    assert.equal(
      resolveAtlasEscAction({
        guideOpen: false,
        previewOpen: false,
        zoomedIn: false,
        hasSearchQuery: true,
        searchFocused: true,
      }),
      'clear-search'
    );
    assert.equal(
      resolveAtlasEscAction({
        guideOpen: false,
        previewOpen: false,
        zoomedIn: false,
        hasSearchQuery: false,
        searchFocused: true,
      }),
      'blur-search'
    );
    assert.equal(
      resolveAtlasEscAction({
        guideOpen: false,
        previewOpen: false,
        zoomedIn: false,
        hasSearchQuery: false,
        searchFocused: false,
      }),
      'none'
    );
  });

  it('builds a non-repeating shuffle order for the landing carousel', () => {
    const ids = ['a', 'b', 'c', 'd', 'e'];
    let seed = 1;
    const rng = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const firstOrder = createAtlasCarouselOrder(ids, rng);
    assert.equal(firstOrder.length, ids.length);
    assert.deepEqual([...firstOrder].sort(), ids);

    const lastId = firstOrder[firstOrder.length - 1]!;
    const nextOrder = createAtlasCarouselOrder(ids, () => 0.99, lastId);
    assert.equal(nextOrder.length, ids.length);
    assert.deepEqual([...nextOrder].sort(), ids);
    assert.notEqual(nextOrder[0], lastId);
  });

  it('covers every diver and episode in ATLAS_SPECIES_ALIASES', () => {
    for (const id of DIVER_ORDER) {
      assert.ok(
        Array.isArray(ATLAS_SPECIES_ALIASES[`diver:${id}`]) && ATLAS_SPECIES_ALIASES[`diver:${id}`]!.length > 0,
        `Missing ATLAS_SPECIES_ALIASES entry for diver:${id}`
      );
    }
    for (const id of Object.keys(EPISODE_CATALOG)) {
      assert.ok(
        Array.isArray(ATLAS_SPECIES_ALIASES[`episode:${id}`]) && ATLAS_SPECIES_ALIASES[`episode:${id}`]!.length > 0,
        `Missing ATLAS_SPECIES_ALIASES entry for episode:${id}`
      );
    }
  });
});

describe('Landscape-phone HUD layout (landscape-phones)', () => {
  it('detects landscape phones (W > H and H <= 500) and excludes portrait phones and tablets', () => {
    assert.equal(isLandscapePhone(915, 412), true);
    assert.equal(isLandscapePhone(844, 390), true);
    assert.equal(isLandscapePhone(390, 844), false);
    assert.equal(isLandscapePhone(1024, 768), false);
    assert.equal(isLandscapePhone(1280, 800), false);
    assert.equal(isCompactCanvas(915, 412), true);
    assert.equal(isCompactCanvas(844, 390), true);
    assert.equal(isCompactCanvas(1024, 768), false);
    assert.equal(hudFallbackBottomInset(915, 412), 24);
    assert.equal(hudFallbackBottomInset(844, 390), 24);
    assert.equal(cuttlefishStageLift(915, 412), 0);
  });

  it('places spotlight badges using compact leftSafe (14px) and avoids bottom-left vitals & Kame obstacles', () => {
    const vitalsRect = { x: 14, y: 281, w: 148, h: 115 };
    const kameRect = { x: 843, y: 340, w: 56, h: 56 };
    const hud: HudLayout = {
      viewportW: 915,
      viewportH: 412,
      topInset: 46,
      bottomInset: 24,
      obstacles: [vitalsRect, kameRect],
    };
    const placed = placeSpotlightBadge({
      anchorX: 110,
      anchorY: 320,
      radius: 26,
      badgeW: 110,
      badgeH: 24,
      viewportWidth: 915,
      viewportHeight: 412,
      hud,
    });
    assert.ok(placed.badgeCx < 276, `expected landscape-phone badge to use compact leftSafe (< 276), got badgeCx=${placed.badgeCx}`);
    assert.equal(pillHitsRect(placed.badgeCx, placed.badgeCy, 110, 24, vitalsRect, HUD_PILL_PAD), false);
    assert.equal(pillHitsRect(placed.badgeCx, placed.badgeCy, 110, 24, kameRect, HUD_PILL_PAD), false);
  });

  it('vertically centers all right-side Tier 4 canvas cards clear of top bar and Kame in landscape phone', () => {
    for (const [w, h] of [[915, 412], [844, 390]] as const) {
      const kameRect = { x: w - 72, y: h - 72, w: 56, h: 56 };
      const cards: Array<[string, { x: number; y: number; w: number; h: number }]> = [
        ['bluefinEngineCardRect', bluefinEngineCardRect(w, h)],
        ['sailfishHuntCardRect', sailfishHuntCardRect(w, h)],
        ['octopusBroodCardRect', octopusBroodCardRect(w, h)],
        ['humboldtCardRect', humboldtCardRect(w, h)],
        ['larvaceanCardRect', larvaceanCardRect(w, h)],
        ['coralSpawningCardRect', coralSpawningCardRect(w, h)],
        ['dolphinHuntCardRect', dolphinHuntCardRect(w, h)],
        ['swordfishTempPanelRect', swordfishTempPanelRect(w, h)],
        ['gannetTelemetryCardRect', gannetTelemetryCardRect(w, h)],
        ['cuttlefishTelemetryCardRect', cuttlefishTelemetryCardRect(w, h)],
        ['mantisTelemetryCardRect', mantisTelemetryCardRect(w, h)],
        ['mantaTelemetryCardRect', mantaTelemetryCardRect(w, h)],
        ['electricRayTelemetryCardRect', electricRayTelemetryCardRect(w, h)],
        ['iguanaThermometerRect', iguanaThermometerRect(w, h)],
      ];
      for (const [name, r] of cards) {
        assert.ok(r.y >= 52, `${name} at ${w}x${h} top (${r.y}) must clear top bar (>= 52)`);
        assert.ok(r.y + r.h <= h - 82, `${name} at ${w}x${h} bottom (${r.y + r.h}) must clear Kame (<= ${h - 82})`);
        const overlapsKame =
          r.x < kameRect.x + kameRect.w &&
          r.x + r.w > kameRect.x &&
          r.y < kameRect.y + kameRect.h &&
          r.y + r.h > kameRect.y;
        assert.equal(overlapsKame, false, `${name} at ${w}x${h} must not overlap Kame`);
      }
    }
  });

  it('keeps layoutXrayOrganPills and placePopupCallouts clear of vitals & Kame in landscape phone', () => {
    const w = 915;
    const h = 412;
    const vitalsRect = { x: 14, y: 299, w: 148, h: 97 };
    const kameRect = { x: 843, y: 340, w: 56, h: 56 };
    const hud: HudLayout = {
      viewportW: w,
      viewportH: h,
      topInset: 42,
      bottomInset: 24,
      obstacles: [vitalsRect, kameRect],
    };

    const metrics = xrayPillMetrics(w, h);
    assert.equal(metrics.height, 20, 'landscape phone must use 20px compact X-Ray pills');
    assert.equal(hudFallbackBottomInset(w, h), 24);

    const pills = layoutXrayOrganPills(
      [
        { organ: { x: 90, y: 340 }, slot: { x: 88, y: 345 }, text: 'Ink • Ready', color: '#38e8ff', bw: 110 },
        { organ: { x: 860, y: 360 }, slot: { x: 855, y: 365 }, text: 'Tail Fin', color: '#fde047', bw: 90 },
      ],
      w,
      h,
      { hud }
    );
    assert.equal(pills.length, 2);
    for (const p of pills) {
      assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, vitalsRect, HUD_PILL_PAD), false);
      assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, kameRect, HUD_PILL_PAD), false);
    }

    const popups = placePopupCallouts(
      [
        { rawX: 80, rawY: 360, boxW: 110, boxH: 26 },
        { rawX: 860, rawY: 360, boxW: 100, boxH: 26 },
      ],
      w,
      h,
      { hud }
    );
    assert.ok(popups[0] !== null && popups[1] !== null);
    for (const pop of popups) {
      assert.ok(pop !== null);
      assert.ok(pop.cy >= 52 && pop.cy <= h - 24);
      assert.equal(pillHitsRect(pop.cx, pop.cy, pop.w, pop.h, vitalsRect, HUD_PILL_PAD), false);
      assert.equal(pillHitsRect(pop.cx, pop.cy, pop.w, pop.h, kameRect, HUD_PILL_PAD), false);
    }
  });
});
describe('Hydrothermal opening camera framing (hydrothermal-opening-framing)', () => {
  it('starts close enough for chimneys to be visible immediately and pans onto the vent field within 4s', () => {
    const state = createEpisodeTripState('hydrothermal', 'whale', { viewportWidth: 1280, pxPerMeter: 4.5 });
    const runtime = createSimRuntime();
    assert.ok(state.cameraDepth >= 2325, `opening cameraDepth (${state.cameraDepth}) should frame the chimneys`);
    for (let i = 0; i < 120; i++) {
      stepSimulation(state, 1 / 30, { viewportWidth: 1280, pxPerMeter: 4.5 }, runtime);
    }
    assert.ok(state.cameraDepth >= 2350, `after 4s cameraDepth (${state.cameraDepth}) should frame the vent field`);
    assert.ok(state.whale.depth >= 2340 && state.whale.depth <= 2360);
  });
});
