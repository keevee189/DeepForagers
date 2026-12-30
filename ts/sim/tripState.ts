import { brinicleView } from '../episodes/brinicle.js';
import { episodeAnchorX } from './refitEpisode.js';
import { DEFAULT_VIEWPORT_HEIGHT, lowFloorCameraDepth, scenePxPerMeter } from './sceneCamera.js';
import {
  PREY_CATALOG,
  computeForagingDuration,
  computeHuntDuration,
  pickRandomTrip,
} from '../data.js';
import { DIVER_SPECS, getDiverSpec } from '../divers.js';
import {
  createBarreleyeState,
  createBrinePoolState,
  createBrinicleEpisodeState,
  createBlueWhaleGulpState,
  createIguanaColdDiveState,
  createSwordfishBulletTimeState,
  createGannetPlungeState,
  createCuttlefishHypnosisState,
  createMantisShrimpState,
  createMantaRicochetState,
  createElectricRayBatteryState,
  createHammerheadBreathHoldState,
  createSailfishInvisibleSwordState,
  createOctopusLongWatchState,
  createLarvaceanState,
  createHumboldtSquidState,
  createCoralSpawningState,
  createDolphinMudRingState,
  createBubbleNetEpisodeState,
  createDvmEpisodeState,
  createHydrothermalEpisodeState,
  createOrcaWaveWashEpisodeState,
  createThresherWhipState,
  createWhaleFallEpisodeState,
} from '../episodes.js';
import type {
  CreatureInstance,
  DiveMode,
  DiverSpecies,
  HeroState,
  RareEpisodeId,
  SimulationState,
  TripPlan,
} from '../types.js';

/**
 * Pure factory creating a complete initial `SimulationState` ready to step through a foraging
 * or sleep dive (used directly by headless trajectory tests and aligned with `DeepForagersApp.startNewTrip`).
 */
export function createDiveTripState(
  diver: DiverSpecies,
  mode: Exclude<DiveMode, RareEpisodeId>,
  options: {
    viewportWidth?: number;
    pxPerMeter?: number;
    tripPlan?: TripPlan;
    creatures?: CreatureInstance[];
    xrayMode?: boolean;
  } = {}
): SimulationState {
  const viewportWidth = options.viewportWidth ?? 1280;
  const pxPerMeter = options.pxPerMeter ?? 4.5;
  const spec = getDiverSpec(diver);
  const { preyData, depth, stops, isSleepDive, sleepDepth } =
    options.tripPlan ?? pickRandomTrip(mode, diver);

  const firstStop = stops[0];
  const activePrey = firstStop ? firstStop.preyData : preyData;
  const activeDepth = firstStop ? firstStop.depth : depth;
  const activeHuntDuration = firstStop ? firstStop.huntDuration : computeHuntDuration(undefined, activePrey);
  const activeForagingDuration = firstStop?.foragingDuration ?? computeForagingDuration(0);
  const seafloorDepth = !isSleepDive && activePrey.habitat === 'benthic' ? activeDepth + 14 : null;
  const maxDepthReached = isSleepDive
    ? sleepDepth
    : Math.max(depth, ...stops.map((st) => st.depth));

  const calmSleepOverride = isSleepDive ? spec.kinematics.calmSleepInitialState : undefined;
  const skipsBreaching = !spec.breachesAtStart || Boolean(calmSleepOverride);
  const init = spec.kinematics.initialState;

  return {
    diver,
    time: 0,
    phase: skipsBreaching ? 'BREATHING' : 'BREACHING',
    phaseTimer: 0,
    diveElapsedMinutes: 0,
    cameraX: 0,
    cameraDepth: 0,
    pxPerMeter,
    xrayMode: options.xrayMode ?? true,
    targetDepth: activeDepth,
    maxDepthReached,
    seafloorDepth,
    bathymetry: seafloorDepth !== null ? [{ x: 0, depth: seafloorDepth }] : null,
    huntDuration: activeHuntDuration,
    foragingDuration: activeForagingDuration,
    huntDir: 1,
    repositionWaypoint: null,
    foragingStops: stops,
    currentStopIndex: 0,
    caughtPreyThisTrip: [],
    diveTraceDepths: [0],
    hoveredTarget: null,
    heroInspectZoom: 1,
    isSleepDive,
    sleepDepth,
    episode: null,
    targetPreyData: activePrey,
    triggeredMilestones: new Set(),
    spottedThisTrip: new Set(),
    breathCount: 0,
    breachSplashed: false,
    secondRecoverySpout: false,
    sonarTimer: 0,
    sonarLabel: init.defaultSonarLabel,
    whale: {
      x:
        diver === 'penguin'
          ? viewportWidth * 0.5 + (isSleepDive ? 120 : -106)
          : skipsBreaching
            ? viewportWidth * 0.5
            : viewportWidth * 0.45,
      depth: calmSleepOverride?.depth ?? init.depth,
      angle: calmSleepOverride?.angle ?? init.angle,
      facing: 1,
      scale: spec.baseScale,
      swimFreq: calmSleepOverride?.swimFreq ?? init.swimFreq,
      swimPhase: 0,
      glideFactor: 0,
      flukeEffortPct: 100,
      jawOpen: 0,
      upsideDown: false,
      spermacetiCool: 0,
      vasoconstriction: 0,
      whiskerGlow: 0,
      spleenContraction: 0,
      trillGlow: 0,
      tuskPulse: 0.35,
      sleepHemisphere: 'left',
      plumageAirCoat: diver === 'penguin' ? 1 : undefined,
      microBubbleBoost: diver === 'penguin' ? 0 : undefined,
      penguinPose: diver === 'penguin' ? 'stand' : undefined,
      penguinAirLiftPx: diver === 'penguin' ? 0 : undefined,
      penguinEyesClosed: false,
      lungVolume: init.lungVolume,
      heartPhase: 0,
      sonarFlash: 0,
      oxygen: calmSleepOverride?.oxygen ?? init.oxygen,
      bpm: init.bpm,
    },
    penguinLeopardDodge:
      diver === 'penguin'
        ? {
            active: true,
            triggered: false,
            mode: 'patrol',
            x: viewportWidth * 0.5 + 165,
            depth: 26,
            vx: -72,
            vDepth: 0,
            angle: Math.PI,
            jawOpen: 0,
            timer: 0,
          }
        : null,
    prey: {
      data: activePrey,
      x: viewportWidth * 0.7,
      depth: activeDepth,
      facing: 1,
      visible: false,
      caught: false,
      tugTimer: 0,
      inked: false,
      mantleExpand: 0.5,
      lastJetBurst: false,
      revealAlpha: 0,
    },
    creatures: options.creatures ?? [],
    sonarWaves: [],
    particles: [],
    popups: [],
    animalNames: [],
    highlightedSpecies: new Set(),
    animalNameCooldownSec: 0,
    activeSpotlight: null,
  };
}

/**
 * Pure factory creating an initial `SimulationState` for any Rare Ocean Episode.
 * Single source of truth shared by `DeepForagersApp._startEpisodeTrip`, `seekEpisodeToChapter`, and tests.
 */
export function createEpisodeTripState(
  episodeId: RareEpisodeId,
  preferredDiver: DiverSpecies = 'seal',
  options: {
    viewportWidth?: number;
    viewportHeight?: number;
    pxPerMeter?: number;
    creatures?: CreatureInstance[];
    xrayMode?: boolean;
    rng?: () => number;
  } = {}
): SimulationState {
  const viewportWidth = options.viewportWidth ?? 1280;
  const viewportHeight = options.viewportHeight ?? DEFAULT_VIEWPORT_HEIGHT;
  const pxPerMeter = scenePxPerMeter(episodeId, options.pxPerMeter ?? 4.5, viewportWidth, viewportHeight);
  const diver: DiverSpecies =
    episodeId === 'brinicle' || episodeId === 'orca_wave_wash'
      ? 'weddell'
      : episodeId === 'bubble_net'
        ? 'whale'
        : episodeId === 'dvm'
          ? preferredDiver
          : preferredDiver === 'whale' || preferredDiver === 'seal'
            ? preferredDiver
            : 'seal';
  const anchorX = episodeAnchorX(viewportWidth, episodeId);

  const makeHero = (overrides: Partial<HeroState> & { x: number; depth: number; scale: number; swimFreq: number; lungVolume: number; oxygen: number; bpm: number }): HeroState => ({
    angle: 0,
    facing: 1,
    swimPhase: 0,
    glideFactor: 0,
    flukeEffortPct: 100,
    jawOpen: 0,
    upsideDown: false,
    spermacetiCool: 0,
    vasoconstriction: 0,
    whiskerGlow: 0,
    heartPhase: 0,
    sonarFlash: 0,
    ...overrides,
  });

  let episode: NonNullable<SimulationState['episode']>;
  let seafloorDepth: number | null;
  let targetDepth: number;
  let cameraDepth: number;
  let diveTraceDepths: number[];
  let sonarLabel: string;
  let hero: HeroState;

  switch (episodeId) {
    case 'brinicle':
      seafloorDepth = 85;
      targetDepth = 85;
      episode = createBrinicleEpisodeState(anchorX, 85);
      diveTraceDepths = [6];
      cameraDepth = brinicleView(viewportWidth, viewportHeight).cameraDepth - 2;
      sonarLabel = 'Ice Vision';
      hero = makeHero({
        x: anchorX - 185,
        depth: 10,
        angle: 0.22,
        scale: 0.94,
        swimFreq: 3.4,
        spleenContraction: 0,
        trillGlow: 0,
        tuskPulse: 0,
        lungVolume: 0.48,
        oxygen: 96,
        bpm: 48,
      });
      break;
    case 'whalefall':
      seafloorDepth = 2200;
      targetDepth = 2200;
      episode = createWhaleFallEpisodeState(anchorX, 2200);
      diveTraceDepths = [6];
      cameraDepth = 12;
      sonarLabel = 'Pod Vigil';
      hero = makeHero({
        x: anchorX - 240,
        depth: 18,
        angle: 0.05,
        scale: 1.02,
        swimFreq: 2.2,
        spermacetiCool: 0.1,
        lungVolume: 0.9,
        oxygen: 96,
        bpm: 48,
      });
      break;
    case 'dvm':
      seafloorDepth = null;
      targetDepth = 580;
      episode = createDvmEpisodeState(anchorX);
      diveTraceDepths = [540];
      cameraDepth = 535;
      sonarLabel = 'Polar Dusk (20:30)';
      hero = makeHero({
        x: -320,
        depth: 585,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: diver === 'whale' ? 2.6 : 3.4,
        spermacetiCool: diver === 'whale' ? 0.5 : 0,
        vasoconstriction: diver === 'seal' || diver === 'weddell' ? 0.65 : 0,
        whiskerGlow: diver === 'seal' || diver === 'weddell' ? 0.5 : 0,
        spleenContraction: diver === 'weddell' ? 0.6 : 0,
        trillGlow: 0,
        tuskPulse: 0,
        lungVolume: 0.24,
        oxygen: 88,
        bpm: DIVER_SPECS[diver].computeTargetBpm(540),
      });
      break;
    case 'bubble_net':
      seafloorDepth = null;
      targetDepth = 55;
      episode = createBubbleNetEpisodeState(anchorX);
      diveTraceDepths = [18];
      cameraDepth = 24;
      sonarLabel = 'Spiral Approach • 8 m';
      hero = makeHero({
        x: -360,
        depth: 8,
        scale: DIVER_SPECS.whale.baseScale,
        swimFreq: 2.4,
        spermacetiCool: 0.1,
        lungVolume: 0.92,
        oxygen: 96,
        bpm: DIVER_SPECS.whale.computeTargetBpm(8),
      });
      break;
    case 'orca_wave_wash':
      seafloorDepth = null;
      targetDepth = 15;
      episode = createOrcaWaveWashEpisodeState(anchorX, options.rng, viewportWidth);
      diveTraceDepths = [1];
      cameraDepth = 0;
      sonarLabel = 'Pack-Ice Scout • Spy-Hop';
      hero = makeHero({
        x: -360,
        depth: 2,
        scale: DIVER_SPECS.weddell.baseScale,
        swimFreq: 2.6,
        lungVolume: 0.92,
        oxygen: 96,
        bpm: DIVER_SPECS.weddell.computeTargetBpm(2),
      });
      break;
    case 'brine_pool':
      seafloorDepth = 1806;
      targetDepth = 1800;
      episode = createBrinePoolState(anchorX, 1806);
      diveTraceDepths = [1790, 1800];
      cameraDepth = 1794;
      sonarLabel = '165 PSU Halocline • 1,800 m';
      hero = makeHero({
        x: -360,
        depth: 1800,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.6,
        lungVolume: 0.25,
        oxygen: 88,
        bpm: DIVER_SPECS[diver].computeTargetBpm(1800),
      });
      break;
    case 'barreleye_thief':
      seafloorDepth = null;
      targetDepth = 700;
      episode = createBarreleyeState(anchorX, 700);
      diveTraceDepths = [666, 720];
      cameraDepth = 700;
      sonarLabel = '475 nm Skylight • 90° Up';
      hero = makeHero({
        x: -360,
        depth: 700,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.4,
        lungVolume: 0.4,
        oxygen: 92,
        bpm: DIVER_SPECS[diver].computeTargetBpm(700),
      });
      break;
    case 'thresher_whip':
      seafloorDepth = null;
      targetDepth = 25;
      episode = createThresherWhipState(anchorX, 22, viewportWidth);
      diveTraceDepths = [18, 25];
      cameraDepth = 22;
      sonarLabel = 'Circling the Bait Ball • 22 m';
      hero = makeHero({
        x: -360,
        depth: 22,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.6,
        lungVolume: 0.92,
        oxygen: 96,
        bpm: DIVER_SPECS[diver].computeTargetBpm(22),
      });
      break;
    case 'blue_whale_gulp':
      seafloorDepth = null;
      targetDepth = 140;
      episode = createBlueWhaleGulpState(anchorX);
      diveTraceDepths = [104, 140];
      cameraDepth = 132;
      sonarLabel = 'A 25 m Shadow Arrives';
      hero = makeHero({
        x: -360,
        depth: 104,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.2,
        lungVolume: 0.9,
        oxygen: 96,
        bpm: DIVER_SPECS[diver].computeTargetBpm(104),
      });
      break;
    case 'iguana_cold_dive': {
      const iguanaEp = createIguanaColdDiveState(anchorX, viewportWidth);
      seafloorDepth = null;
      targetDepth = 5;
      episode = iguanaEp;
      diveTraceDepths = [0, 4];
      cameraDepth = 0;
      sonarLabel = 'Charging Up on Black Lava';
      hero = makeHero({
        x: -360,
        depth: 0,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 2.2,
        lungVolume: 0.9,
        oxygen: 96,
        bpm: iguanaEp.heartBpm,
      });
      break;
    }
    case 'swordfish_bullet_time':
      seafloorDepth = null;
      targetDepth = 500;
      episode = createSwordfishBulletTimeState(anchorX, viewportWidth);
      diveTraceDepths = [0, 500];
      cameraDepth = 0;
      sonarLabel = 'Sunrise at the Surface';
      hero = makeHero({
        x: -360,
        depth: 0,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 2.2,
        lungVolume: 0.9,
        oxygen: 96,
        bpm: 60,
      });
      break;
    case 'gannet_plunge_dive':
      seafloorDepth = null;
      targetDepth = 12;
      episode = createGannetPlungeState(anchorX, viewportWidth, 800);
      diveTraceDepths = [0, 12];
      cameraDepth = 10;
      sonarLabel = 'Soaring at +30 m';
      hero = makeHero({
        x: -360,
        depth: 0,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 2.2,
        lungVolume: 0.9,
        oxygen: 96,
        bpm: 162,
      });
      break;
    case 'cuttlefish_hypnosis':
      seafloorDepth = null;
      targetDepth = 6;
      episode = createCuttlefishHypnosisState(anchorX, viewportWidth, 800);
      diveTraceDepths = [2, 8];
      cameraDepth = 5;
      sonarLabel = 'Invisible Rock';
      hero = makeHero({
        x: -360,
        depth: 5.8,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.6,
        lungVolume: 0.9,
        oxygen: 96,
        bpm: 38,
      });
      break;
    case 'mantis_shrimp_strike':
      seafloorDepth = null;
      targetDepth = 8;
      episode = createMantisShrimpState(anchorX, viewportWidth, 800);
      diveTraceDepths = [5, 15];
      cameraDepth = 8;
      sonarLabel = '16-Ch Reef Scan';
      hero = makeHero({
        x: -360,
        depth: 8,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.8,
        lungVolume: 0.9,
        oxygen: 96,
        bpm: 86,
      });
      break;
    case 'manta_ricochet':
      seafloorDepth = null;
      targetDepth = 8;
      episode = createMantaRicochetState(anchorX, viewportWidth, 800);
      diveTraceDepths = [2, 18];
      cameraDepth = 8;
      sonarLabel = 'Lunar Tidal Plankton Trap';
      hero = makeHero({
        x: -360,
        depth: 8,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.4,
        lungVolume: 0.95,
        oxygen: 98,
        bpm: 34,
      });
      break;
    case 'electric_ray_battery':
      seafloorDepth = null;
      targetDepth = 12;
      episode = createElectricRayBatteryState(anchorX, viewportWidth, 800);
      diveTraceDepths = [6, 20];
      cameraDepth = 12;
      sonarLabel = 'Sand Cloak • 15 µV Sense';
      hero = makeHero({
        x: -360,
        depth: 12,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.5,
        lungVolume: 0.95,
        oxygen: 97,
        bpm: 36,
      });
      break;
    case 'hammerhead_breath_hold':
      seafloorDepth = null;
      targetDepth = 18;
      episode = createHammerheadBreathHoldState(anchorX, viewportWidth, 800);
      diveTraceDepths = [18, 800];
      cameraDepth = 18;
      sonarLabel = 'Oahu Seamount • 26.0°C';
      hero = makeHero({
        x: -360,
        depth: 18,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.5,
        lungVolume: 0.95,
        oxygen: 100,
        bpm: 44,
      });
      break;
    case 'sailfish_invisible_sword':
      seafloorDepth = null;
      targetDepth = 3;
      episode = createSailfishInvisibleSwordState(anchorX, viewportWidth, 800);
      diveTraceDepths = [1, 5];
      cameraDepth = 2;
      sonarLabel = 'Isla Mujeres • ~26°C';
      hero = makeHero({
        x: -360,
        depth: 3,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.8,
        lungVolume: 0.95,
        oxygen: 100,
        bpm: 48,
      });
      break;
    case 'octopus_long_watch':
      seafloorDepth = null;
      targetDepth = 12;
      episode = createOctopusLongWatchState(anchorX, viewportWidth, 800);
      diveTraceDepths = [10, 14];
      cameraDepth = 12;
      sonarLabel = 'Puget Sound • ~10°C';
      hero = makeHero({
        x: -360,
        depth: 12,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.2,
        lungVolume: 0.95,
        oxygen: 100,
        bpm: 48,
      });
      break;
    case 'larvacean_mucus_palace':
      seafloorDepth = null;
      targetDepth = 100;
      episode = createLarvaceanState(anchorX, viewportWidth, 800);
      diveTraceDepths = [100, 1000];
      cameraDepth = 100;
      sonarLabel = 'Monterey Bay • ~100 m';
      hero = makeHero({
        x: -360,
        depth: 100,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.2,
        lungVolume: 0.95,
        oxygen: 100,
        bpm: 44,
      });
      break;
    case 'humboldt_squid_double_life':
      seafloorDepth = null;
      targetDepth = 300;
      episode = createHumboldtSquidState(anchorX, viewportWidth, 800);
      diveTraceDepths = [20, 300];
      cameraDepth = 300;
      sonarLabel = 'Gulf of California • ~10°C';
      hero = makeHero({
        x: -360,
        depth: 300,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.4,
        lungVolume: 0.95,
        oxygen: 100,
        bpm: 44,
      });
      break;
    case 'coral_spawning':
      seafloorDepth = 12;
      targetDepth = 8;
      episode = createCoralSpawningState(anchorX, viewportWidth, 800);
      diveTraceDepths = [1, 12];
      cameraDepth = 6;
      sonarLabel = 'Orpheus Island • ~27°C';
      hero = makeHero({
        x: -360,
        depth: 8,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.0,
        lungVolume: 0.95,
        oxygen: 100,
        bpm: 44,
      });
      break;
    case 'dolphin_mud_ring':
      seafloorDepth = 1.5;
      targetDepth = 0.7;
      episode = createDolphinMudRingState(anchorX, viewportWidth, 800);
      diveTraceDepths = [0.2, 1.5];
      cameraDepth = 0.5;
      sonarLabel = 'Florida Bay • ~26°C';
      hero = makeHero({
        x: -360,
        depth: 0.7,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.0,
        lungVolume: 0.95,
        oxygen: 100,
        bpm: 44,
      });
      break;
    case 'hydrothermal':
      seafloorDepth = 2400;
      targetDepth = 2400;
      episode = createHydrothermalEpisodeState(anchorX, 2400);
      diveTraceDepths = [1800, 2240];
      cameraDepth = lowFloorCameraDepth(2400, viewportWidth, viewportHeight, pxPerMeter) - 35;
      sonarLabel = 'No Boil (241 atm)';
      hero = makeHero({
        x: anchorX - 245,
        depth: 2315,
        angle: 0.55,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: diver === 'seal' ? 3.8 : 3.2,
        spermacetiCool: diver === 'whale' ? 0.9 : 0,
        vasoconstriction: diver === 'seal' ? 0.95 : 0,
        whiskerGlow: diver === 'seal' ? 0.7 : 0,
        lungVolume: 0.14,
        oxygen: 78,
        bpm: diver === 'seal' ? 9 : 14,
      });
      break;
  }

  return {
    diver,
    time: 0,
    phase: 'DESCENDING',
    phaseTimer: 0,
    diveElapsedMinutes: 0,
    cameraX: 0,
    cameraDepth,
    pxPerMeter,
    xrayMode: options.xrayMode ?? true,
    targetDepth,
    maxDepthReached: targetDepth,
    seafloorDepth,
    bathymetry: null,
    huntDuration: 6.5,
    huntDir: 1,
    repositionWaypoint: null,
    foragingStops: [],
    currentStopIndex: 0,
    caughtPreyThisTrip: [],
    diveTraceDepths,
    hoveredTarget: null,
    heroInspectZoom: 1,
    isSleepDive: false,
    sleepDepth: 0,
    episode,
    penguinLeopardDodge: null,
    targetPreyData: PREY_CATALOG[0]!,
    triggeredMilestones: new Set(),
    spottedThisTrip: new Set(),
    breathCount: 0,
    breachSplashed: false,
    secondRecoverySpout: false,
    sonarTimer: 0,
    sonarLabel,
    whale: hero,
    prey: null,
    creatures: options.creatures ?? [],
    sonarWaves: [],
    particles: [],
    popups: [],
    animalNames: [],
    highlightedSpecies: new Set(),
    animalNameCooldownSec: 0,
    activeSpotlight: null,
  };
}
