import { computeBoyleBubbleRadius, computeSeafloorDepthAtX } from '../data.js';
import { getDiverSpec } from '../divers.js';
import type {
  CreatureInstance,
  HeroState,
  SimulationState,
} from '../types.js';
import type {
  PendingCodaEvent,
  SimEvent,
  SimRuntime,
} from './runtime.js';

export function emitSpout(
  state: SimulationState,
  pxPerMeter: number,
  whale: HeroState,
  events: SimEvent[],
  rng: () => number
): void {
  const noseX = whale.x + whale.facing * 102;
  const noseDepth = whale.depth - 5;
  for (let i = 0; i < 26; i++) {
    const spread = (rng() - 0.5) * 0.55;
    const angle = (whale.facing > 0 ? -Math.PI * 0.34 : -Math.PI * 0.66) + spread;
    const speed = 75 + rng() * 115;
    state.particles.push({
      x: noseX,
      depth: noseDepth,
      vx: Math.cos(angle) * speed,
      vDepth: (Math.sin(angle) * speed) / pxPerMeter,
      r: 4 + rng() * 7,
      color: i % 3 === 0 ? '#ffffff' : '#c8f5ff',
      life: 1.1 + rng() * 0.6,
      maxLife: 1.7,
      gravity: 28,
      opacity: 0.78,
      glow: false,
    });
  }
  events.push({ kind: 'sound', sound: state.diver === 'beaked_whale' ? 'beaked_spout' : 'spout' });
}

export function emitSealBreath(
  state: SimulationState,
  pxPerMeter: number,
  seal: HeroState,
  events: SimEvent[],
  rng: () => number
): void {
  const noseX = seal.x + seal.facing * 76;
  const noseDepth = seal.depth - 2;
  for (let i = 0; i < 12; i++) {
    const spread = (rng() - 0.5) * 0.48;
    const angle = (seal.facing > 0 ? -Math.PI * 0.18 : -Math.PI * 0.82) + spread;
    const speed = 36 + rng() * 48;
    state.particles.push({
      x: noseX,
      depth: noseDepth,
      vx: Math.cos(angle) * speed,
      vDepth: (Math.sin(angle) * speed) / pxPerMeter,
      r: 2.2 + rng() * 3.5,
      color: i % 2 === 0 ? '#ffffff' : '#dbeafe',
      life: 0.55 + rng() * 0.35,
      maxLife: 0.9,
      gravity: 16,
      opacity: 0.72,
      glow: false,
    });
  }
  events.push({ kind: 'sound', sound: 'spout' });
}

export function emitSiltCloud(
  state: SimulationState,
  pxPerMeter: number,
  x: number,
  floorDepth: number,
  count: number,
  rng: () => number
): void {
  const exactFloor = computeSeafloorDepthAtX(floorDepth, x, pxPerMeter);
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI * (0.15 + rng() * 0.7);
    const speed = 18 + rng() * 45;
    state.particles.push({
      x: x + (rng() - 0.5) * 55,
      depth: exactFloor - 1.0,
      vx: Math.cos(angle) * speed,
      vDepth: (Math.sin(angle) * speed) / pxPerMeter,
      r: 4 + rng() * 7,
      color: i % 2 === 0 ? '#64748b' : '#475569',
      life: 0.8 + rng() * 0.6,
      maxLife: 1.4,
      gravity: 12,
      opacity: 0.45,
      glow: false,
    });
  }
}

export function emitSplash(
  state: SimulationState,
  pxPerMeter: number,
  x: number,
  depth: number,
  count: number,
  rng: () => number
): void {
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI * (0.15 + rng() * 0.7);
    const speed = 60 + rng() * 140;
    state.particles.push({
      x: x + (rng() - 0.5) * 80,
      depth,
      vx: Math.cos(angle) * speed,
      vDepth: (Math.sin(angle) * speed) / pxPerMeter,
      r: 3 + rng() * 5,
      color: i % 2 === 0 ? '#ffffff' : '#8ae8ff',
      life: 0.9 + rng() * 0.6,
      maxLife: 1.5,
      gravity: 55,
      opacity: 0.9,
      glow: false,
    });
  }
}

export function emitBubbles(
  state: SimulationState,
  x: number,
  depth: number,
  count: number,
  rng: () => number
): void {
  if (depth <= 0.2) return;
  for (let i = 0; i < count; i++) {
    const surfaceRadius = 3.2 + rng() * 3.2;
    const bubbleDepth = Math.max(0.3, depth + (rng() - 0.5) * 2.5);
    const life = 1.6 + rng() * 0.9;
    state.particles.push({
      x: x + (rng() - 0.5) * 28,
      depth: bubbleDepth,
      vx: (rng() - 0.5) * 26,
      vDepth: -(6 + rng() * 8),
      r: computeBoyleBubbleRadius(surfaceRadius, bubbleDepth),
      boyleSurfaceRadius: surfaceRadius,
      color: i % 2 === 0 ? '#dff8ff' : '#8ae8ff',
      life,
      maxLife: life,
      gravity: -22,
      opacity: 0.85,
      glow: false,
    });
  }
}

export function emitBiolumWake(
  state: SimulationState,
  pxPerMeter: number,
  intensity: number,
  rng: () => number
): { tailX: number; tailDepth: number } {
  const w = state.whale;
  const spec = getDiverSpec(state.diver);
  const frontAngle = w.facing > 0 ? w.angle : Math.PI + w.angle;
  const tailDist = spec.kinematics.flukingSplashOffsetPx;
  const tailX = w.x - Math.cos(frontAngle) * tailDist;
  const tailDepth = w.depth - (Math.sin(frontAngle) * tailDist) / pxPerMeter;
  const count = intensity > 0.55 ? 3 : 2;

  for (let i = 0; i < count; i++) {
    const life = 0.45 + rng() * 0.35;
    state.particles.push({
      x: tailX + (rng() - 0.5) * 18,
      depth: tailDepth + (rng() - 0.5) * 3.5,
      vx: -w.facing * (12 + rng() * 24),
      vDepth: (rng() - 0.5) * 2.2,
      r: 1.4 + rng() * 1.4,
      color: rng() < 0.65 ? '#38e8ff' : '#67e8f9',
      life,
      maxLife: life,
      gravity: 0,
      opacity: Math.min(0.95, 0.45 + intensity * 0.45),
      glow: true,
    });
  }
  return { tailX, tailDepth };
}

export function emitSonar(
  state: SimulationState,
  pxPerMeter: number,
  whale: HeroState,
  isBuzz: boolean,
  proximity: number,
  events: SimEvent[]
): void {
  const frontAngle = whale.facing > 0 ? whale.angle : Math.PI + whale.angle;
  const headX = whale.x + Math.cos(frontAngle) * 105;
  const headDepth = whale.depth + (Math.sin(frontAngle) * 105) / pxPerMeter;
  whale.sonarFlash = 1.0;
  state.sonarWaves.push({
    x: headX,
    depth: headDepth,
    angle: frontAngle,
    radius: 18,
    maxRadius: isBuzz ? 190 : 380 - proximity * 120,
    speed: isBuzz ? 410 : 280 + proximity * 90,
    isBuzz,
  });
  if (state.diver === 'beaked_whale') {
    events.push({ kind: 'sound', sound: 'beaked_sonar_click' });
  } else {
    events.push({ kind: 'sound_sonar_click', isBuzz, proximity });
  }
}

function emitCodaWave(
  state: SimulationState,
  pxPerMeter: number,
  originX: number,
  originDepth: number,
  aimAngle: number,
  isReply: boolean,
  beatIndex: number,
  events: SimEvent[],
  creature?: CreatureInstance
): void {
  if (isReply && creature) {
    creature.codaGlow = 1.0;
  } else {
    state.whale.sonarFlash = 1.0;
  }
  state.sonarWaves.push({
    x: originX + Math.cos(aimAngle) * (isReply ? 46 : 92),
    depth: originDepth + (Math.sin(aimAngle) * (isReply ? 46 : 92)) / pxPerMeter,
    angle: aimAngle,
    radius: 22,
    maxRadius: 430,
    speed: 300,
    isBuzz: false,
    isCoda: true,
  });
  events.push({ kind: 'sound_coda_click', isReply, beatIndex });
}

export function tickCodaEvents(
  state: SimulationState,
  dt: number,
  pxPerMeter: number,
  runtime: SimRuntime,
  events: SimEvent[]
): void {
  if (runtime.pendingCodaEvents.length === 0) return;
  const w = state.whale;
  const remaining: PendingCodaEvent[] = [];

  for (const ev of runtime.pendingCodaEvents) {
    ev.delay -= dt;
    if (ev.delay <= 0) {
      const c = ev.creature;
      if (ev.source === 'hero' && c) {
        const aim = Math.atan2((c.depth - w.depth) * pxPerMeter, c.x - w.x);
        emitCodaWave(state, pxPerMeter, w.x, w.depth, aim, false, ev.beatIndex, events);
      } else if (c) {
        const aim =
          state.diver === 'whale'
            ? Math.atan2((w.depth - c.depth) * pxPerMeter, w.x - c.x)
            : c.vx >= 0
              ? 0
              : Math.PI;
        emitCodaWave(state, pxPerMeter, c.x, c.depth, aim, true, ev.beatIndex, events, c);
      }
    } else {
      remaining.push(ev);
    }
  }

  runtime.pendingCodaEvents = remaining;
}
