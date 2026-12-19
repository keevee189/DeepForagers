import { PREY_CATALOG } from '../../ts/data.js';
import type { CreatureInstance, HeroState, SimulationState, WildlifeItem } from '../../ts/types.js';

export function makeTestWhale(overrides: Partial<HeroState> = {}): HeroState {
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

export function makeTestCreature(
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

export function makeHitTestState(overrides: Partial<SimulationState> = {}): SimulationState {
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
