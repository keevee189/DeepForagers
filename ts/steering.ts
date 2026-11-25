/**
 * @fileoverview Pure marine collision avoidance, proximity yielding, orthogonal predator-corridor
 * evasion, and spawn-spacing physics. Uses horizontal world pixels (`x`, `vx` in px/s) and vertical
 * ocean depth (`depth` in m, `vy` in m/s). Zero DOM dependencies for direct Node unit testing.
 */

import { OPEN_OCEAN_TRENCH_DEPTH, computeBathymetryBaseDepthAtX } from './data.js';
import type {
  BathymetryNode,
  CreatureInstance,
  DiverSpecies,
  EpisodeHazard,
  PreyInstance,
  WhaleState,
  WildlifeItem,
  WildlifeKind,
} from './types.js';

/** Resolves the local seabed depth (m) at `worldX`, preferring a contiguous bathymetry curve over a flat scalar. */
function resolveLocalSeafloorDepth(
  bathymetry: readonly BathymetryNode[] | null | undefined,
  fallbackFloor: number | null,
  worldX: number
): number | null {
  if (bathymetry && bathymetry.length > 0) {
    const d = computeBathymetryBaseDepthAtX(bathymetry, fallbackFloor ?? OPEN_OCEAN_TRENCH_DEPTH, worldX);
    return d < OPEN_OCEAN_TRENCH_DEPTH - 50 ? d : null;
  }
  return fallbackFloor;
}

export interface BoundingEllipse {
  x: number;
  yPx: number;
  rx: number;
  ry: number;
}

export interface AvoidanceContext {
  dt: number;
  pxPerMeter: number;
  diver: DiverSpecies;
  whale: WhaleState;
  prey: PreyInstance | null;
  seafloorDepth: number | null;
  bathymetry?: readonly BathymetryNode[] | null;
  cameraX: number;
  viewportWidth: number;
  heroVx?: number;     // Hero Diver horizontal velocity (px/s), defaults to 0
  heroVDepth?: number; // Hero Diver vertical velocity (m/s, +downward), defaults to 0
  episodeHazard?: EpisodeHazard | null; // Physical phenomenon column (Brinicle / Black Smoker)
}

export type TemperamentTier =
  | 'agile_prey'
  | 'cautious_predator'
  | 'unbothered_giant'
  | 'passive_drifter'
  | 'benthic_crawler';

export interface SpeciesTemperament {
  tier: TemperamentTier;
  lookAheadScale: number;
  safeMarginPx: number;
  burstMultiplier: number;
  minBurstPx: number;
  maxEvadeVyPx: number;
  accelRate: number;
  startleScale: number;
}

export interface SpawnBounds {
  minX: number;
  maxX: number;
  minDepth: number;
  maxDepth: number;
  seafloorDepth: number | null;
  pxPerMeter: number;
}

const CREATURE_PAD_X = 18;
const CREATURE_PAD_Y = 12;
const PREY_COMFORT_PAD_X = 16;
const PREY_COMFORT_PAD_Y = 12;
const PREY_CORE_PAD_X = 4;
const PREY_CORE_PAD_Y = 4;
const HERO_COMFORT_PAD_X = 24;
const HERO_COMFORT_PAD_Y = 16;
const HERO_CORE_PAD_X = 8;
const HERO_CORE_PAD_Y = 6;
const HERO_MOVING_THRESHOLD_PX = 18;
const MAX_VISUAL_PITCH_RAD = 0.55;

const TEMPERAMENT_PROFILES: Record<TemperamentTier, SpeciesTemperament> = {
  agile_prey: {
    tier: 'agile_prey',
    lookAheadScale: 1.18,
    safeMarginPx: 96,
    burstMultiplier: 2.2,
    minBurstPx: 155,
    maxEvadeVyPx: 195,
    accelRate: 6.5,
    startleScale: 1.0,
  },
  cautious_predator: {
    tier: 'cautious_predator',
    lookAheadScale: 1.1,
    safeMarginPx: 108,
    burstMultiplier: 1.75,
    minBurstPx: 140,
    maxEvadeVyPx: 165,
    accelRate: 5.0,
    startleScale: 0.75,
  },
  unbothered_giant: {
    tier: 'unbothered_giant',
    lookAheadScale: 1.0,
    safeMarginPx: 86,
    burstMultiplier: 1.25,
    minBurstPx: 85,
    maxEvadeVyPx: 95,
    accelRate: 3.2,
    startleScale: 0.35,
  },
  passive_drifter: {
    tier: 'passive_drifter',
    lookAheadScale: 0.85,
    safeMarginPx: 62,
    burstMultiplier: 1.1,
    minBurstPx: 58,
    maxEvadeVyPx: 72,
    accelRate: 2.6,
    startleScale: 0.25,
  },
  benthic_crawler: {
    tier: 'benthic_crawler',
    lookAheadScale: 1.0,
    safeMarginPx: 78,
    burstMultiplier: 1.3,
    minBurstPx: 55,
    maxEvadeVyPx: 0,
    accelRate: 4.0,
    startleScale: 0.4,
  },
};

const KIND_TEMPERAMENT_TIER: Record<WildlifeKind, TemperamentTier> = {
  penguin: 'agile_prey',
  lanternfish: 'agile_prey',
  icefish: 'agile_prey',
  dragonfish: 'agile_prey',
  crabeater_seal: 'agile_prey',
  ringed_seal: 'agile_prey',
  seal: 'agile_prey',
  dumbo: 'agile_prey',
  orca: 'cautious_predator',
  leopard_seal: 'cautious_predator',
  beluga: 'cautious_predator',
  sperm_whale: 'unbothered_giant',
  elephant_seal: 'unbothered_giant',
  bottlenose_whale: 'unbothered_giant',
  shark: 'unbothered_giant',
  greenland_shark: 'unbothered_giant',
  krill: 'passive_drifter',
  jellyfish: 'passive_drifter',
  comb_jelly: 'passive_drifter',
  sea_spider: 'benthic_crawler',
  sea_star: 'benthic_crawler',
  sea_urchin: 'benthic_crawler',
  yeti_crab: 'benthic_crawler',
  vent_octopus: 'agile_prey',
  vent_shrimp: 'agile_prey',
  hagfish: 'agile_prey',
  giant_isopod: 'benthic_crawler',
  rattail_fish: 'agile_prey',
  osedax_worm: 'benthic_crawler',
};

/** Returns the ecological predator-evasion temperament profile for a non-targeted wildlife species. */
export function getSpeciesTemperament(kind: WildlifeKind): SpeciesTemperament {
  return TEMPERAMENT_PROFILES[KIND_TEMPERAMENT_TIER[kind]];
}

/** Returns unpadded elliptical body half-width `baseRx` in pixels for the active hero diver species. */
function getHeroBaseRx(diver: DiverSpecies, scaleValue: number): number {
  const scale = scaleValue || 1;
  if (diver === 'narwhal') return 135 * scale;
  if (diver === 'seal') return 88 * scale;
  if (diver === 'weddell') return 80 * scale;
  return 128 * scale;
}

/** Returns unpadded elliptical body half-height `baseRy` in pixels for the active hero diver species. */
function getHeroBaseRy(diver: DiverSpecies, scaleValue: number): number {
  const scale = scaleValue || 1;
  if (diver === 'narwhal') return 40 * scale;
  if (diver === 'seal') return 38 * scale;
  if (diver === 'weddell') return 34 * scale;
  return 48 * scale;
}

/** Populates `out` with the pixel-space elliptical envelope for an ambient wildlife creature. */
function fillCreatureEnvelope(
  out: BoundingEllipse,
  c: Pick<CreatureInstance, 'data' | 'x' | 'depth'>,
  pxPerMeter: number
): BoundingEllipse {
  out.x = c.x;
  out.yPx = c.depth * pxPerMeter;
  out.rx = Math.max(24, c.data.size * 1.15);
  out.ry = Math.max(14, c.data.size * 0.48);
  return out;
}

/** Pixel-space elliptical envelope for an ambient wildlife creature. */
export function getCreatureEnvelope(
  c: Pick<CreatureInstance, 'data' | 'x' | 'depth'>,
  pxPerMeter: number
): BoundingEllipse {
  return fillCreatureEnvelope({ x: 0, yPx: 0, rx: 0, ry: 0 }, c, pxPerMeter);
}

/** Populates `out` with the rotation-aware pixel-space elliptical envelope for the active Hero Diver. */
function fillHeroEnvelope(
  out: BoundingEllipse,
  diver: DiverSpecies,
  whale: Pick<WhaleState, 'x' | 'depth' | 'angle' | 'scale'>,
  pxPerMeter: number
): BoundingEllipse {
  const baseRx = getHeroBaseRx(diver, whale.scale);
  const baseRy = getHeroBaseRy(diver, whale.scale);
  const cosA = Math.abs(Math.cos(whale.angle));
  const sinA = Math.abs(Math.sin(whale.angle));

  out.x = whale.x;
  out.yPx = whale.depth * pxPerMeter;
  out.rx = baseRx * cosA + baseRy * sinA;
  out.ry = baseRx * sinA + baseRy * cosA;
  return out;
}

/** Rotation-aware pixel-space elliptical envelope for the active Hero Diver. */
export function getHeroEnvelope(
  diver: DiverSpecies,
  whale: Pick<WhaleState, 'x' | 'depth' | 'angle' | 'scale'>,
  pxPerMeter: number
): BoundingEllipse {
  return fillHeroEnvelope({ x: 0, yPx: 0, rx: 0, ry: 0 }, diver, whale, pxPerMeter);
}

/** Populates `out` with the pixel-space elliptical envelope for the active Target Prey. */
function fillPreyEnvelope(
  out: BoundingEllipse,
  prey: Pick<PreyInstance, 'data' | 'x' | 'depth'>,
  pxPerMeter: number
): BoundingEllipse {
  out.x = prey.x;
  out.yPx = prey.depth * pxPerMeter;
  out.rx = Math.max(26, 48 * prey.data.size);
  out.ry = Math.max(16, 28 * prey.data.size);
  return out;
}

/** Pixel-space elliptical envelope for the active Target Prey. */
export function getPreyEnvelope(
  prey: Pick<PreyInstance, 'data' | 'x' | 'depth'>,
  pxPerMeter: number
): BoundingEllipse {
  return fillPreyEnvelope({ x: 0, yPx: 0, rx: 0, ry: 0 }, prey, pxPerMeter);
}

interface EllipticalSeparation {
  dx: number;
  dy: number;
  minRx: number;
  minRy: number;
  normDist: number;
}

/** Populates `out` with normalized elliptical distance between two envelopes (`< 1.0` means overlap). */
function fillEllipticalSeparation(
  out: EllipticalSeparation,
  a: BoundingEllipse,
  b: BoundingEllipse,
  padX = 0,
  padY = 0
): EllipticalSeparation {
  const dx = b.x - a.x;
  const dy = b.yPx - a.yPx;
  const minRx = a.rx + b.rx + padX;
  const minRy = a.ry + b.ry + padY;
  out.dx = dx;
  out.dy = dy;
  out.minRx = minRx;
  out.minRy = minRy;
  out.normDist = Math.hypot(dx / minRx, dy / minRy);
  return out;
}

/** Computes normalized elliptical distance between two envelopes (`< 1.0` means overlap). */
export function computeEllipticalSeparation(
  a: BoundingEllipse,
  b: BoundingEllipse,
  padX = 0,
  padY = 0
): { dx: number; dy: number; minRx: number; minRy: number; normDist: number } {
  return fillEllipticalSeparation({ dx: 0, dy: 0, minRx: 1, minRy: 1, normDist: 0 }, a, b, padX, padY);
}

/** Samples candidate spawn coordinates to pick a well-spaced initial position for a new creature. */
export function findClearSpawnPosition(
  data: WildlifeItem,
  existing: readonly CreatureInstance[],
  bounds: SpawnBounds,
  heroStart?: BoundingEllipse,
  rng: () => number = Math.random
): { x: number; depth: number } {
  const isSeaSpider = data.kind === 'sea_spider' && bounds.seafloorDepth !== null;
  const xSpan = Math.max(20, bounds.maxX - bounds.minX);
  const dSpan = Math.max(0, bounds.maxDepth - bounds.minDepth);

  let bestX = bounds.minX + rng() * xSpan;
  let bestDepth = isSeaSpider
    ? (bounds.seafloorDepth as number) - 3
    : bounds.minDepth + rng() * dSpan;
  let bestScore = -1;

  for (let attempt = 0; attempt < 16; attempt++) {
    const cx = bounds.minX + rng() * xSpan;
    const cDepth = isSeaSpider
      ? (bounds.seafloorDepth as number) - 3
      : bounds.minDepth + rng() * dSpan;

    const candEnv = getCreatureEnvelope({ data, x: cx, depth: cDepth }, bounds.pxPerMeter);
    let minNormDist = Infinity;

    if (heroStart) {
      const sep = computeEllipticalSeparation(candEnv, heroStart, CREATURE_PAD_X, CREATURE_PAD_Y);
      if (sep.normDist < minNormDist) minNormDist = sep.normDist;
    }

    for (const other of existing) {
      const otherEnv = getCreatureEnvelope(other, bounds.pxPerMeter);
      const sep = computeEllipticalSeparation(candEnv, otherEnv, CREATURE_PAD_X, CREATURE_PAD_Y);
      if (sep.normDist < minNormDist) minNormDist = sep.normDist;
    }

    if (minNormDist >= 1.25) {
      return { x: cx, depth: cDepth };
    }

    if (minNormDist > bestScore) {
      bestScore = minNormDist;
      bestX = cx;
      bestDepth = cDepth;
    }
  }

  return { x: bestX, depth: bestDepth };
}

/** Finds a clear depth near `creature.depth` when wrapping across the viewport edge. */
export function adjustWrappedDepth(
  creature: CreatureInstance,
  others: readonly CreatureInstance[],
  pxPerMeter: number,
  seafloorDepth: number | null
): number {
  if (creature.data.kind === 'sea_spider' && seafloorDepth !== null) {
    return seafloorDepth - 3;
  }

  const baseEnv = getCreatureEnvelope(creature, pxPerMeter);
  const minD = Math.max(5, creature.data.minDepth - 18);
  const maxD =
    seafloorDepth !== null
      ? Math.min(creature.data.maxDepth + 18, seafloorDepth - 6)
      : creature.data.maxDepth + 18;
  const clampedMaxD = Math.max(minD, maxD);
  const step = Math.max(10, (baseEnv.ry * 2.4) / pxPerMeter);
  const offsets = [0, step, -step, 2 * step, -2 * step];

  let bestDepth = Math.max(minD, Math.min(clampedMaxD, creature.depth));
  let bestScore = -1;

  for (const offset of offsets) {
    const candDepth = Math.max(minD, Math.min(clampedMaxD, creature.depth + offset));
    const candEnv = getCreatureEnvelope(
      { data: creature.data, x: creature.x, depth: candDepth },
      pxPerMeter
    );

    let minNormDist = Infinity;
    for (const other of others) {
      if (other === creature) continue;
      if (Math.abs(other.x - creature.x) > (candEnv.rx + 120) * 1.5) continue;
      const otherEnv = getCreatureEnvelope(other, pxPerMeter);
      const sep = computeEllipticalSeparation(candEnv, otherEnv, CREATURE_PAD_X, CREATURE_PAD_Y);
      if (sep.normDist < minNormDist) minNormDist = sep.normDist;
    }

    if (minNormDist >= 1.25) {
      return candDepth;
    }
    if (minNormDist > bestScore) {
      bestScore = minNormDist;
      bestDepth = candDepth;
    }
  }

  return bestDepth;
}

/** Returns true for seafloor-crawling or skeleton-anchored species that should stay pinned near the seabed. */
function isBenthicAnchor(kind: WildlifeKind): boolean {
  return (
    kind === 'sea_spider' ||
    kind === 'sea_star' ||
    kind === 'sea_urchin' ||
    kind === 'yeti_crab'
  );
}

/** Clamps a creature’s depth (m) inside its natural habitat band, the polar sea surface, and any local seafloor. */
function clampCreatureDepth(
  creature: CreatureInstance,
  minSafeDepth: number,
  seafloorDepth: number | null
): void {
  const k = creature.data.kind;
  if (seafloorDepth !== null) {
    if (k === 'sea_spider') {
      creature.depth = seafloorDepth - 3;
      creature.vy = 0;
      return;
    }
    if (k === 'sea_star' || k === 'sea_urchin') {
      creature.depth = seafloorDepth - 2;
      creature.vy = 0;
      return;
    }
    if (k === 'yeti_crab') {
      const topVent = seafloorDepth - 36;
      const botVent = seafloorDepth - 2;
      creature.depth = Math.max(topVent, Math.min(botVent, creature.depth));
      creature.vy = 0;
      return;
    }
  }
  if (creature.depth < minSafeDepth) {
    creature.depth = minSafeDepth;
    if (creature.vy < 0) creature.vy = 0;
  }
  if (seafloorDepth !== null && creature.depth > seafloorDepth - 6) {
    creature.depth = seafloorDepth - 6;
    if (creature.vy > 0) creature.vy = 0;
  }
}

interface HeroMotionFrame {
  isMoving: boolean;
  speedPx: number;
  ux: number;
  uy: number;
  nx: number;
  ny: number;
  heroHalfLen: number;
  heroHalfWidth: number;
}

interface EscapeVector {
  dx: number;
  dy: number;
}

// Reusable module-scoped scratch storage for `applyMarineCollisionAvoidance` (0 per-frame heap allocations).
const _scratchEnvs: BoundingEllipse[] = [];
const _scratchHeroEnv: BoundingEllipse = { x: 0, yPx: 0, rx: 0, ry: 0 };
const _scratchPreyEnv: BoundingEllipse = { x: 0, yPx: 0, rx: 0, ry: 0 };
const _scratchHeroMotion: HeroMotionFrame = {
  isMoving: false,
  speedPx: 0,
  ux: 1,
  uy: 0,
  nx: 0,
  ny: 1,
  heroHalfLen: 0,
  heroHalfWidth: 0,
};
const _scratchSep: EllipticalSeparation = { dx: 0, dy: 0, minRx: 1, minRy: 1, normDist: 0 };
const _scratchCore: EllipticalSeparation = { dx: 0, dy: 0, minRx: 1, minRy: 1, normDist: 0 };
const _scratchEsc: EscapeVector = { dx: 0, dy: 0 };
const _scratchTargetYield: number[] = [];
const _scratchSteerVy: number[] = [];
const _scratchNudgeX: number[] = [];
const _scratchNudgeDepth: number[] = [];
const _scratchInComfortZone: boolean[] = [];
const _scratchEvadingHero: boolean[] = [];

/** Ensures scratch pools hold at least `n` entries and resets active slots `0..n-1` in place. */
function prepareAvoidanceScratch(n: number): void {
  while (_scratchEnvs.length < n) {
    _scratchEnvs.push({ x: 0, yPx: 0, rx: 0, ry: 0 });
  }
  for (let i = 0; i < n; i++) {
    _scratchTargetYield[i] = 1;
    _scratchSteerVy[i] = 0;
    _scratchNudgeX[i] = 0;
    _scratchNudgeDepth[i] = 0;
    _scratchInComfortZone[i] = false;
    _scratchEvadingHero[i] = false;
  }
}

// ==================== PREDATOR-CORRIDOR EVASION HELPERS ====================

/** Populates `out` with the hero diver's normalized velocity basis `(ux, uy)` and unit normal `(nx, ny)` in screen-scaled px. */
function fillHeroMotionFrame(out: HeroMotionFrame, ctx: AvoidanceContext): HeroMotionFrame {
  const vx = ctx.heroVx ?? 0;
  const vy = (ctx.heroVDepth ?? 0) * ctx.pxPerMeter;
  const speedPx = Math.hypot(vx, vy);
  const baseRx = getHeroBaseRx(ctx.diver, ctx.whale.scale);
  const baseRy = getHeroBaseRy(ctx.diver, ctx.whale.scale);
  const facing = ctx.whale.facing < 0 ? -1 : 1;

  if (speedPx < HERO_MOVING_THRESHOLD_PX) {
    const ux = Math.cos(ctx.whale.angle) * facing;
    const uy = Math.sin(ctx.whale.angle);
    out.isMoving = false;
    out.speedPx = speedPx;
    out.ux = ux;
    out.uy = uy;
    out.nx = -uy;
    out.ny = ux;
    out.heroHalfLen = baseRx;
    out.heroHalfWidth = baseRy;
    return out;
  }

  const ux = vx / speedPx;
  const uy = vy / speedPx;
  const nx = -uy;
  const ny = ux;
  const bodyCos = Math.cos(ctx.whale.angle) * facing;
  const bodySin = Math.sin(ctx.whale.angle);
  const cosDiff = Math.abs(bodyCos * ux + bodySin * uy);
  const sinDiff = Math.abs(-bodySin * ux + bodyCos * uy);

  out.isMoving = true;
  out.speedPx = speedPx;
  out.ux = ux;
  out.uy = uy;
  out.nx = nx;
  out.ny = ny;
  out.heroHalfLen = Math.hypot(baseRx * cosDiff, baseRy * sinDiff);
  out.heroHalfWidth = Math.hypot(baseRx * sinDiff, baseRy * cosDiff);
  return out;
}

/** Computes the hero diver’s normalized velocity basis `(ux, uy)` and unit normal `(nx, ny)` in screen-scaled px. */
function computeHeroMotionFrame(ctx: AvoidanceContext): HeroMotionFrame {
  return fillHeroMotionFrame(
    {
      isMoving: false,
      speedPx: 0,
      ux: 1,
      uy: 0,
      nx: 0,
      ny: 1,
      heroHalfLen: 0,
      heroHalfWidth: 0,
    },
    ctx
  );
}

/** Picks a latched orthogonal escape side (`-1` or `+1`) away from the diver’s projected corridor without thrashing. */
function chooseOrthogonalSide(
  creature: CreatureInstance,
  heroEnv: BoundingEllipse,
  sPerp: number,
  nx: number,
  ny: number,
  safeHalfWidth: number,
  pxPerMeter: number,
  minSafeDepth: number,
  seafloorDepth: number | null
): -1 | 1 {
  const minSafeDepthPx = minSafeDepth * pxPerMeter;
  const maxSafeDepthPx = seafloorDepth !== null ? (seafloorDepth - 6) * pxPerMeter : null;
  const candYPlus = heroEnv.yPx + ny * safeHalfWidth;
  const candYMinus = heroEnv.yPx - ny * safeHalfWidth;
  const plusBlocked =
    candYPlus < minSafeDepthPx + 14 || (maxSafeDepthPx !== null && candYPlus > maxSafeDepthPx - 14);
  const minusBlocked =
    candYMinus < minSafeDepthPx + 14 || (maxSafeDepthPx !== null && candYMinus > maxSafeDepthPx - 14);

  if (plusBlocked && !minusBlocked) return -1;
  if (minusBlocked && !plusBlocked) return 1;

  const existingSide = creature.evadeSide ?? 0;
  if (existingSide !== 0) {
    const pinnedTop = creature.depth <= minSafeDepth + 2 && ny * existingSide < -0.2 && !plusBlocked;
    const pinnedBottom =
      seafloorDepth !== null &&
      creature.depth >= seafloorDepth - 8 &&
      ny * existingSide > 0.2 &&
      !minusBlocked;
    if (!pinnedTop && !pinnedBottom) {
      return existingSide;
    }
  }

  if (Math.abs(sPerp) > 12) {
    return sPerp >= 0 ? 1 : -1;
  }
  const velDotN = creature.vx * nx + creature.vy * pxPerMeter * ny;
  return velDotN >= 0 ? 1 : -1;
}

/** Populates `out` with an angled orthogonal escape unit vector so fleeing fish arc smoothly aside. */
function fillAngledOrthogonalEscape(
  out: EscapeVector,
  side: -1 | 1,
  ux: number,
  uy: number,
  nx: number,
  ny: number
): EscapeVector {
  const ex = side * nx - 0.2 * ux;
  const ey = side * ny - 0.2 * uy;
  const len = Math.hypot(ex, ey) || 1;
  out.dx = ex / len;
  out.dy = ey / len;
  return out;
}

/** Blends the perpendicular escape normal with a slight forward/outward angle so fleeing fish arc smoothly aside. */
function getAngledOrthogonalEscape(
  side: -1 | 1,
  ux: number,
  uy: number,
  nx: number,
  ny: number
): { dx: number; dy: number } {
  return fillAngledOrthogonalEscape({ dx: 0, dy: 0 }, side, ux, uy, nx, ny);
}

/** Smoothly accelerates a creature’s `(vx, vy)` toward its target escape vector within species speed limits. */
function applyEscapeVelocityStep(
  creature: CreatureInstance,
  dxEsc: number,
  dyEsc: number,
  ux: number,
  targetSpeedPx: number,
  blend: number,
  pxPerMeter: number
): void {
  const targetVyMeters = (dyEsc * targetSpeedPx) / pxPerMeter;
  creature.vy += (targetVyMeters - creature.vy) * blend;

  if (Math.abs(dxEsc) <= 0.25) {
    // Horizontal lane: preserve creature facing sign (never oscillate across 0),
    // and brake any collinear forward velocity so it stops racing ahead of the diver.
    if (creature.vx * ux > 0) {
      const sign = creature.vx < 0 ? -1 : 1;
      const brakedVx = sign * Math.min(Math.abs(creature.vx), 18);
      creature.vx += (brakedVx - creature.vx) * blend;
    }
  } else {
    const targetVx = dxEsc * targetSpeedPx;
    creature.vx += (targetVx - creature.vx) * blend;
  }
}

/** Applies lateral repulsion around an active Rare Episode hazard corridor (e.g. descending brinicle or black smoker). */
function applyObstacleSteering(
  idx: number,
  creature: CreatureInstance,
  env: BoundingEllipse,
  obs: BoundingEllipse,
  comfortPadX: number,
  comfortPadY: number,
  corePadX: number,
  corePadY: number,
  strengthScale: number,
  slowFloor: number,
  minSafeDepth: number,
  ctx: AvoidanceContext,
  inComfortZone: boolean[],
  targetYield: number[],
  steerVy: number[],
  nudgeX: number[],
  nudgeDepth: number[]
): void {
  const sep = fillEllipticalSeparation(_scratchSep, env, obs, comfortPadX, comfortPadY);
  const core = fillEllipticalSeparation(_scratchCore, env, obs, corePadX, corePadY);
  const isSeaSpider = creature.data.kind === 'sea_spider' && ctx.seafloorDepth !== null;

  if (sep.normDist < 1.75) {
    inComfortZone[idx] = true;
    const closing = sep.dx * creature.vx > 0;
    if (closing || sep.normDist < 1.2) {
      const prox = Math.max(0, Math.min(1, (1.75 - sep.normDist) / 0.75));
      targetYield[idx] = Math.min(targetYield[idx], Math.max(slowFloor, 1 - prox * (1 - slowFloor)));
    }
    if (!isSeaSpider) {
      const sepSign = sep.dy >= 0 ? -1 : 1;
      steerVy[idx] += sepSign * (1.75 - sep.normDist) * strengthScale;
    }
  }

  if (core.normDist < 1.06) {
    const pen = 1.06 - core.normDist;
    if (isSeaSpider) {
      const pushDirX = core.dx >= 0 ? -1 : 1;
      nudgeX[idx] += pushDirX * pen * core.minRx;
      return;
    }

    const xRatio = Math.min(1.04, Math.abs(core.dx) / core.minRx);
    const targetYRatio = Math.sqrt(Math.max(0, 1.06 * 1.06 - xRatio * xRatio));
    const curYRatio = Math.abs(core.dy) / core.minRy;
    const neededDyPx = Math.max(pen * core.minRy * 0.5, (targetYRatio - curYRatio) * core.minRy);

    let sepSign = core.dy >= 0 ? -1 : 1;
    const stepMeters = neededDyPx / ctx.pxPerMeter;
    const maxSafeDepth = ctx.seafloorDepth !== null ? ctx.seafloorDepth - 6 : Infinity;

    if (sepSign < 0 && creature.depth - stepMeters < minSafeDepth) {
      if (creature.depth + stepMeters <= maxSafeDepth) {
        sepSign = 1;
      } else {
        const pushDirX = core.dx >= 0 ? -1 : 1;
        nudgeX[idx] += pushDirX * pen * core.minRx;
        return;
      }
    } else if (sepSign > 0 && creature.depth + stepMeters > maxSafeDepth) {
      if (creature.depth - stepMeters >= minSafeDepth) {
        sepSign = -1;
      } else {
        const pushDirX = core.dx >= 0 ? -1 : 1;
        nudgeX[idx] += pushDirX * pen * core.minRx;
        return;
      }
    }

    nudgeDepth[idx] += sepSign * stepMeters;
  }
}

/**
 * Applies a velocity-aware orthogonal startle impulse when wildlife first encounter the diver,
 * accelerating them out of the diver's swept corridor according to species temperament.
 */
export function applyOrthogonalStartleImpulse(
  creature: CreatureInstance,
  ctx: AvoidanceContext
): void {
  const profile = getSpeciesTemperament(creature.data.kind);
  const motion = computeHeroMotionFrame(ctx);
  const env = getCreatureEnvelope(creature, ctx.pxPerMeter);
  const heroEnv = getHeroEnvelope(ctx.diver, ctx.whale, ctx.pxPerMeter);
  const minSafeDepth = ctx.diver === 'weddell' || ctx.diver === 'narwhal' ? 8 : 4.5;

  if (creature.data.kind === 'sea_spider' && ctx.seafloorDepth !== null) {
    const impactX =
      heroEnv.x +
      (motion.isMoving && motion.uy > 0.15
        ? (((ctx.seafloorDepth - 3) * ctx.pxPerMeter - heroEnv.yPx) / motion.uy) * motion.ux
        : 0);
    const awayX: -1 | 1 = env.x >= impactX ? 1 : -1;
    creature.evadeSide = awayX;
    creature.vx = awayX * Math.max(24, profile.minBurstPx * (0.45 + 0.55 * profile.startleScale));
    creature.vy = 0;
    creature.evadeUrgency = Math.max(creature.evadeUrgency ?? 0, 0.55 * profile.startleScale);
    return;
  }

  const rx = env.x - heroEnv.x;
  const ry = env.yPx - heroEnv.yPx;
  const sPerp = rx * motion.nx + ry * motion.ny;
  const cHalfWidth = Math.hypot(env.rx * motion.nx, env.ry * motion.ny);
  const safeHalfWidth = motion.heroHalfWidth + cHalfWidth + profile.safeMarginPx;

  const localFloor = resolveLocalSeafloorDepth(ctx.bathymetry, ctx.seafloorDepth, creature.x);
  const side = chooseOrthogonalSide(
    creature,
    heroEnv,
    sPerp,
    motion.nx,
    motion.ny,
    safeHalfWidth,
    ctx.pxPerMeter,
    minSafeDepth,
    localFloor
  );
  creature.evadeSide = side;

  const esc = getAngledOrthogonalEscape(side, motion.ux, motion.uy, motion.nx, motion.ny);
  const baseSpd = creature.baseSpeed ?? Math.abs(creature.vx);
  const burstSpeed =
    Math.max(profile.minBurstPx, baseSpd * profile.burstMultiplier) *
    (0.35 + 0.65 * profile.startleScale);
  const kickBlend = Math.min(0.85, 0.28 + 0.55 * profile.startleScale);

  applyEscapeVelocityStep(
    creature,
    esc.dx,
    esc.dy,
    motion.ux,
    burstSpeed,
    kickBlend,
    ctx.pxPerMeter
  );
  creature.evadeUrgency = Math.max(creature.evadeUrgency ?? 0, Math.min(1, 0.35 + 0.6 * profile.startleScale));
}

/** Stage A: Pairwise creature-to-creature proximity yielding and soft overlap separation. */
function applyPairwiseCreatureSteering(
  creatures: CreatureInstance[],
  n: number,
  minSafeDepth: number,
  ctx: AvoidanceContext
): void {
  const creatureEnvs = _scratchEnvs;
  const targetYield = _scratchTargetYield;
  const steerVy = _scratchSteerVy;
  const nudgeX = _scratchNudgeX;
  const nudgeDepth = _scratchNudgeDepth;
  const inComfortZone = _scratchInComfortZone;

  for (let i = 0; i < n; i++) {
    const a = creatures[i];
    const envA = creatureEnvs[i];

    for (let j = i + 1; j < n; j++) {
      const b = creatures[j];
      const envB = creatureEnvs[j];

      const maxRx = envA.rx + envB.rx + CREATURE_PAD_X;
      const maxRy = envA.ry + envB.ry + CREATURE_PAD_Y;
      const dx = envB.x - envA.x;
      const dy = envB.yPx - envA.yPx;
      if (Math.abs(dx) > maxRx * 2.1 || Math.abs(dy) > maxRy * 2.1) continue;

      const sep = fillEllipticalSeparation(_scratchSep, envA, envB, CREATURE_PAD_X, CREATURE_PAD_Y);
      if (sep.normDist >= 1.85) continue;

      const core = fillEllipticalSeparation(_scratchCore, envA, envB, 0, 0);
      const closing = dx * (a.vx - b.vx) > 0;
      const sepSign = Math.abs(dy) > 2 ? (dy >= 0 ? -1 : 1) : i % 2 === 0 ? -1 : 1;
      const aSpider = a.data.kind === 'sea_spider' && ctx.seafloorDepth !== null;
      const bSpider = b.data.kind === 'sea_spider' && ctx.seafloorDepth !== null;

      inComfortZone[i] = true;
      inComfortZone[j] = true;

      if (closing || sep.normDist < 1.25) {
        const prox = Math.max(0, Math.min(1, (1.85 - sep.normDist) / 0.85));
        const sameShoal = a.data.kind === b.data.kind && a.vx * b.vx > 0;
        const yieldVal = sameShoal
          ? Math.max(0.72, 1 - prox * 0.28)
          : Math.max(0.45, 1 - prox * 0.52);
        targetYield[i] = Math.min(targetYield[i], yieldVal);
        targetYield[j] = Math.min(targetYield[j], yieldVal);
      }

      const steerStrength = (1.85 - sep.normDist) * 14;
      if (!aSpider && !bSpider) {
        steerVy[i] += sepSign * steerStrength;
        steerVy[j] -= sepSign * steerStrength;
      } else if (aSpider && !bSpider) {
        steerVy[j] -= steerStrength * 1.4;
      } else if (bSpider && !aSpider) {
        steerVy[i] -= steerStrength * 1.4;
      }

      if (core.normDist < 1.04) {
        const pen = 1.04 - core.normDist;
        const xRatio = Math.min(1.02, Math.abs(dx) / core.minRx);
        const targetYRatio = Math.sqrt(Math.max(0, 1.05 * 1.05 - xRatio * xRatio));
        const curYRatio = Math.abs(dy) / core.minRy;
        const neededDyPx = Math.max(pen * core.minRy * 0.5, (targetYRatio - curYRatio) * core.minRy);
        const stepMeters = neededDyPx / ctx.pxPerMeter;

        const nearEdge =
          a.depth < minSafeDepth + 4 ||
          b.depth < minSafeDepth + 4 ||
          (ctx.seafloorDepth !== null &&
            (a.depth > ctx.seafloorDepth - 9 || b.depth > ctx.seafloorDepth - 9));

        if (!aSpider && !bSpider) {
          if (nearEdge) {
            const horizDir = dx >= 0 ? -1 : 1;
            nudgeX[i] += horizDir * pen * core.minRx * 0.35;
            nudgeX[j] -= horizDir * pen * core.minRx * 0.35;
            nudgeDepth[i] += sepSign * stepMeters * 0.35;
            nudgeDepth[j] -= sepSign * stepMeters * 0.35;
          } else {
            nudgeDepth[i] += sepSign * stepMeters * 0.52;
            nudgeDepth[j] -= sepSign * stepMeters * 0.52;
          }
        } else if (aSpider && !bSpider) {
          nudgeDepth[j] -= stepMeters;
        } else if (bSpider && !aSpider) {
          nudgeDepth[i] -= stepMeters;
        } else {
          const horizDir = dx >= 0 ? -1 : 1;
          nudgeX[i] += horizDir * pen * core.minRx * 0.5;
          nudgeX[j] -= horizDir * pen * core.minRx * 0.5;
        }
      }
    }
  }
}

/** Stage B: Creature-to-Hero Diver orthogonal corridor evasion, Target Prey avoidance, and Episode hazards. */
function applyHeroPreyHazardAvoidance(
  creatures: CreatureInstance[],
  n: number,
  dt: number,
  minSafeDepth: number,
  heroEnv: BoundingEllipse,
  heroMotion: HeroMotionFrame,
  preyEnv: BoundingEllipse | null,
  ctx: AvoidanceContext
): void {
  const creatureEnvs = _scratchEnvs;
  const targetYield = _scratchTargetYield;
  const steerVy = _scratchSteerVy;
  const nudgeX = _scratchNudgeX;
  const nudgeDepth = _scratchNudgeDepth;
  const inComfortZone = _scratchInComfortZone;
  const evadingHero = _scratchEvadingHero;

  for (let i = 0; i < n; i++) {
    const c = creatures[i];
    const env = creatureEnvs[i];
    const isSeaSpider = c.data.kind === 'sea_spider' && ctx.seafloorDepth !== null;
    const profile = getSpeciesTemperament(c.data.kind);

    if (!heroMotion.isMoving) {
      // Stationary / sleeping diver: relax any prior corridor latch & keep calm cushion
      const decayed = (c.evadeUrgency ?? 0) * Math.exp(-dt * 4.5);
      c.evadeUrgency = decayed < 0.015 ? 0 : decayed;
      if (c.evadeUrgency === 0) c.evadeSide = 0;

      applyObstacleSteering(
        i,
        c,
        env,
        heroEnv,
        HERO_COMFORT_PAD_X,
        HERO_COMFORT_PAD_Y,
        HERO_CORE_PAD_X,
        HERO_CORE_PAD_Y,
        26,
        0.52,
        minSafeDepth,
        ctx,
        inComfortZone,
        targetYield,
        steerVy,
        nudgeX,
        nudgeDepth
      );
    } else {
      const rx = env.x - heroEnv.x;
      const ry = env.yPx - heroEnv.yPx;
      const sParallel = rx * heroMotion.ux + ry * heroMotion.uy;
      const sPerp = rx * heroMotion.nx + ry * heroMotion.ny;
      const cHalfLen = Math.hypot(env.rx * heroMotion.ux, env.ry * heroMotion.uy);
      const cHalfWidth = Math.hypot(env.rx * heroMotion.nx, env.ry * heroMotion.ny);
      const lookAheadDist =
        heroMotion.heroHalfLen +
        cHalfLen +
        Math.max(130, Math.min(340, heroMotion.speedPx * 1.45)) * profile.lookAheadScale;
      const safeHalfWidth = heroMotion.heroHalfWidth + cHalfWidth + profile.safeMarginPx;
      const inCorridor =
        sParallel > -0.55 * heroMotion.heroHalfLen &&
        sParallel < lookAheadDist &&
        Math.abs(sPerp) < safeHalfWidth;

      const localFloor = resolveLocalSeafloorDepth(ctx.bathymetry, ctx.seafloorDepth, c.x);

      if (isSeaSpider && localFloor !== null) {
        const impactX =
          heroEnv.x +
          (heroMotion.uy > 0.15
            ? (((localFloor - 3) * ctx.pxPerMeter - heroEnv.yPx) / heroMotion.uy) *
              heroMotion.ux
            : 0);
        const nearImpact =
          inCorridor ||
          (Math.abs(env.x - impactX) < safeHalfWidth && Math.abs(env.yPx - heroEnv.yPx) < lookAheadDist);
        if (nearImpact) {
          const spiderSide: -1 | 1 =
            c.evadeSide ? c.evadeSide : env.x >= impactX ? 1 : -1;
          c.evadeSide = spiderSide;
          evadingHero[i] = true;
          inComfortZone[i] = true;
          c.evadeUrgency = 0.7;
          const targetVx =
            spiderSide * Math.max(profile.minBurstPx, (c.baseSpeed ?? 25) * profile.burstMultiplier);
          const blend = 1 - Math.exp(-profile.accelRate * dt);
          c.vx += (targetVx - c.vx) * blend;
        } else {
          const decayed = (c.evadeUrgency ?? 0) * Math.exp(-dt * 4.5);
          c.evadeUrgency = decayed < 0.015 ? 0 : decayed;
          if (c.evadeUrgency === 0) c.evadeSide = 0;
        }
      } else if (inCorridor) {
        evadingHero[i] = true;
        inComfortZone[i] = true;
        const side = chooseOrthogonalSide(
          c,
          heroEnv,
          sPerp,
          heroMotion.nx,
          heroMotion.ny,
          safeHalfWidth,
          ctx.pxPerMeter,
          minSafeDepth,
          localFloor
        );
        c.evadeSide = side;

        const latFrac = Math.max(0.15, Math.min(1, 1 - Math.abs(sPerp) / safeHalfWidth));
        const fwdDenom = Math.max(1, lookAheadDist - heroMotion.heroHalfLen);
        const fwdFrac = Math.max(
          0.3,
          Math.min(1, 1 - Math.max(0, sParallel - heroMotion.heroHalfLen) / fwdDenom)
        );
        const rawUrgency = Math.max(0.2, Math.min(1, latFrac * fwdFrac * 1.35));
        const curUrgency = c.evadeUrgency ?? 0;
        const urgency = curUrgency + (rawUrgency - curUrgency) * Math.min(1, dt * 8);
        c.evadeUrgency = urgency;

        const esc = fillAngledOrthogonalEscape(
          _scratchEsc,
          side,
          heroMotion.ux,
          heroMotion.uy,
          heroMotion.nx,
          heroMotion.ny
        );
        const baseSpd = c.baseSpeed ?? Math.abs(c.vx);
        const burstSpeed =
          Math.max(profile.minBurstPx, baseSpd * profile.burstMultiplier) * (0.45 + 0.55 * urgency);
        const blend = 1 - Math.exp(-profile.accelRate * dt);

        applyEscapeVelocityStep(
          c,
          esc.dx,
          esc.dy,
          heroMotion.ux,
          burstSpeed,
          blend,
          ctx.pxPerMeter
        );
      } else {
        const decayed = (c.evadeUrgency ?? 0) * Math.exp(-dt * 4.5);
        c.evadeUrgency = decayed < 0.015 ? 0 : decayed;
        if (
          Math.abs(sPerp) > safeHalfWidth * 1.25 ||
          sParallel < -0.75 * heroMotion.heroHalfLen ||
          sParallel > lookAheadDist * 1.25
        ) {
          c.evadeSide = 0;
        }
      }

      // Hard non-overlap fallback: push strictly along orthogonal normal, never along diver velocity
      const core = fillEllipticalSeparation(_scratchCore, env, heroEnv, HERO_CORE_PAD_X, HERO_CORE_PAD_Y);
      if (core.normDist < 1.06) {
        const pen = 1.06 - core.normDist;
        if (isSeaSpider) {
          const pushDirX = core.dx >= 0 ? -1 : 1;
          nudgeX[i] += pushDirX * pen * core.minRx;
        } else {
          let side = c.evadeSide
            ? c.evadeSide
            : chooseOrthogonalSide(
                c,
                heroEnv,
                sPerp,
                heroMotion.nx,
                heroMotion.ny,
                safeHalfWidth,
                ctx.pxPerMeter,
                minSafeDepth,
                localFloor
              );
          c.evadeSide = side;
          const radiusAlongN = Math.hypot(core.minRx * heroMotion.nx, core.minRy * heroMotion.ny);
          const pushPx = pen * radiusAlongN * 1.15;
          const maxSafeDepth = localFloor !== null ? localFloor - 6 : Infinity;
          let stepX = side * heroMotion.nx * pushPx;
          let stepDepth = (side * heroMotion.ny * pushPx) / ctx.pxPerMeter;

          if (c.depth + stepDepth < minSafeDepth || c.depth + stepDepth > maxSafeDepth) {
            const flippedSide = (-side) as -1 | 1;
            const altStepDepth = (flippedSide * heroMotion.ny * pushPx) / ctx.pxPerMeter;
            if (c.depth + altStepDepth >= minSafeDepth && c.depth + altStepDepth <= maxSafeDepth) {
              side = flippedSide;
              c.evadeSide = side;
              stepX = flippedSide * heroMotion.nx * pushPx;
              stepDepth = altStepDepth;
            } else {
              const pushDirX = core.dx >= 0 ? -1 : 1;
              stepX = pushDirX * pen * core.minRx;
              stepDepth = 0;
            }
          }

          nudgeX[i] += stepX;
          nudgeDepth[i] += stepDepth;
        }
      }
    }

    if (preyEnv) {
      applyObstacleSteering(
        i,
        c,
        env,
        preyEnv,
        PREY_COMFORT_PAD_X,
        PREY_COMFORT_PAD_Y,
        PREY_CORE_PAD_X,
        PREY_CORE_PAD_Y,
        20,
        0.55,
        minSafeDepth,
        ctx,
        inComfortZone,
        targetYield,
        steerVy,
        nudgeX,
        nudgeDepth
      );
    }

    // B2. Physical Episode Hazard Corridor (Brinicle Ice Stalactite / Black Smoker Plume)
    const hazard = ctx.episodeHazard;
    if (hazard && !isBenthicAnchor(c.data.kind)) {
      const withinHazardDepth =
        c.depth >= hazard.minDepth - 6 && c.depth <= hazard.maxDepth + 6;
      const dxHazard = c.x - hazard.x;
      const clearDist = hazard.halfWidthPx + env.rx;
      if (withinHazardDepth && Math.abs(dxHazard) < clearDist + 75) {
        inComfortZone[i] = true;
        evadingHero[i] = true;
        const side: -1 | 1 = dxHazard >= 0 ? 1 : -1;
        const targetVx = side * Math.max(profile.minBurstPx, (c.baseSpeed ?? 65) * 1.45);
        const blend = 1 - Math.exp(-profile.accelRate * dt);
        c.vx += (targetVx - c.vx) * blend;
        c.evadeUrgency = Math.max(c.evadeUrgency ?? 0, 0.72);
        if (Math.abs(dxHazard) < clearDist) {
          nudgeX[i] += side * (clearDist - Math.abs(dxHazard)) * 0.85;
        }
      }
    }
  }
}

/** Stage C: Integrates velocities, settles speeds/depths into safe habitat bands, and clamps bounds. */
function integrateAndClampCreatures(
  creatures: CreatureInstance[],
  n: number,
  dt: number,
  minSafeDepth: number,
  ctx: AvoidanceContext
): void {
  const targetYield = _scratchTargetYield;
  const steerVy = _scratchSteerVy;
  const nudgeX = _scratchNudgeX;
  const nudgeDepth = _scratchNudgeDepth;
  const inComfortZone = _scratchInComfortZone;
  const evadingHero = _scratchEvadingHero;

  const yieldLerp = Math.min(1, dt * 6);
  const speedRecRate = 1 - Math.exp(-dt * 0.45);
  const vyDamping = Math.exp(-dt * 2.8);
  const pitchLerp = Math.min(1, dt * 8);

  for (let i = 0; i < n; i++) {
    const c = creatures[i];
    const profile = getSpeciesTemperament(c.data.kind);
    const localFloor = resolveLocalSeafloorDepth(ctx.bathymetry, ctx.seafloorDepth, c.x);
    const aheadFloor = resolveLocalSeafloorDepth(
      ctx.bathymetry,
      ctx.seafloorDepth,
      c.x + (c.vx >= 0 ? 1 : -1) * 90
    );
    const isBenthic = isBenthicAnchor(c.data.kind) && localFloor !== null;
    const isActivelyEvading = evadingHero[i] || (c.evadeUrgency ?? 0) > 0.08;

    const frozenSlow =
      c.frozenProgress !== undefined && c.frozenProgress > 0
        ? Math.max(0.06, 1 - c.frozenProgress * 0.94)
        : 1;
    const curYield = c.yieldFactor ?? 1;
    const rawTargetYield = Math.min(targetYield[i], frozenSlow);
    c.yieldFactor = Math.max(0.06, Math.min(1, curYield + (rawTargetYield - curYield) * yieldLerp));

    if (!isActivelyEvading && c.baseSpeed !== undefined && c.baseSpeed > 0) {
      const sign = c.vx < 0 ? -1 : 1;
      const curSpeed = Math.abs(c.vx);
      c.vx = sign * (curSpeed + (c.baseSpeed - curSpeed) * speedRecRate);
    }

    if (!isBenthic) {
      c.vy += steerVy[i] * dt;
      // Smooth upward anticipation when approaching a rising continental shelf
      if (aheadFloor !== null && c.depth > aheadFloor - 22) {
        c.vy -= Math.min(26, (c.depth - (aheadFloor - 22) + 8) * 1.15) * dt;
      }
      if (!inComfortZone[i] && !isActivelyEvading) {
        const minBand = c.data.minDepth - 18;
        const maxBand = c.data.maxDepth + 18;
        if (c.depth < minBand) {
          c.vy += Math.min(8, (minBand - c.depth) * 0.6) * dt;
        } else if (c.depth > maxBand) {
          c.vy -= Math.min(8, (c.depth - maxBand) * 0.6) * dt;
        }
      }

      if (!evadingHero[i]) {
        c.vy *= vyDamping;
      }

      const maxVyMeters = (isActivelyEvading ? Math.max(120, profile.maxEvadeVyPx) : 120) / ctx.pxPerMeter;
      c.vy = Math.max(-maxVyMeters, Math.min(maxVyMeters, c.vy));
    } else {
      c.vy = 0;
    }

    c.x += c.vx * c.yieldFactor * dt + nudgeX[i];
    c.depth += c.vy * dt + nudgeDepth[i];

    const postFloor = resolveLocalSeafloorDepth(ctx.bathymetry, ctx.seafloorDepth, c.x);
    clampCreatureDepth(c, minSafeDepth, postFloor);

    const horizPx = Math.max(28, Math.abs(c.vx) * c.yieldFactor);
    const targetPitch = Math.max(
      -MAX_VISUAL_PITCH_RAD,
      Math.min(MAX_VISUAL_PITCH_RAD, Math.atan2(c.vy * ctx.pxPerMeter, horizPx))
    );
    const curPitch = c.visualPitch ?? 0;
    c.visualPitch = curPitch + (targetPitch - curPitch) * pitchLerp;
  }
}

/** Stage D: Wraps off-screen wildlife cleanly across the viewport with traffic-aware depth selection. */
function wrapViewportCreatures(
  creatures: CreatureInstance[],
  n: number,
  minSafeDepth: number,
  ctx: AvoidanceContext
): void {
  for (let i = 0; i < n; i++) {
    const c = creatures[i];
    if (c.x < ctx.cameraX - 80) {
      c.x = ctx.cameraX + ctx.viewportWidth + 70;
      const wrapFloor = resolveLocalSeafloorDepth(ctx.bathymetry, ctx.seafloorDepth, c.x);
      c.depth = adjustWrappedDepth(c, creatures, ctx.pxPerMeter, wrapFloor);
      clampCreatureDepth(c, minSafeDepth, wrapFloor);
      c.evadeSide = 0;
      c.evadeUrgency = 0;
    } else if (c.x > ctx.cameraX + ctx.viewportWidth + 80) {
      c.x = ctx.cameraX - 70;
      const wrapFloor = resolveLocalSeafloorDepth(ctx.bathymetry, ctx.seafloorDepth, c.x);
      c.depth = adjustWrappedDepth(c, creatures, ctx.pxPerMeter, wrapFloor);
      clampCreatureDepth(c, minSafeDepth, wrapFloor);
      c.evadeSide = 0;
      c.evadeUrgency = 0;
    }
  }
}

/**
 * Applies smooth marine collision avoidance (proximity slowdown, velocity-aware orthogonal
 * predator-corridor escape, safe-zone settling, non-overlapping soft separation, and wrap
 * de-confliction) across wildlife, Hero Diver, and active Target Prey.
 * Never flips wildlife facing unnecessarily or moves the Hero Diver / Target Prey.
 */
export function applyMarineCollisionAvoidance(
  creatures: CreatureInstance[],
  ctx: AvoidanceContext
): void {
  const n = creatures.length;
  if (n === 0) return;

  const dt = Math.min(0.05, Math.max(0, ctx.dt));
  if (dt <= 0) return;

  const minSafeDepth = ctx.diver === 'weddell' || ctx.diver === 'narwhal' ? 8 : 4.5;
  prepareAvoidanceScratch(n);
  for (let i = 0; i < n; i++) {
    fillCreatureEnvelope(_scratchEnvs[i], creatures[i], ctx.pxPerMeter);
  }
  const heroEnv = fillHeroEnvelope(_scratchHeroEnv, ctx.diver, ctx.whale, ctx.pxPerMeter);
  const heroMotion = fillHeroMotionFrame(_scratchHeroMotion, ctx);
  const preyEnv =
    ctx.prey && ctx.prey.visible && !ctx.prey.caught
      ? fillPreyEnvelope(_scratchPreyEnv, ctx.prey, ctx.pxPerMeter)
      : null;

  applyPairwiseCreatureSteering(creatures, n, minSafeDepth, ctx);
  applyHeroPreyHazardAvoidance(creatures, n, dt, minSafeDepth, heroEnv, heroMotion, preyEnv, ctx);
  integrateAndClampCreatures(creatures, n, dt, minSafeDepth, ctx);
  wrapViewportCreatures(creatures, n, minSafeDepth, ctx);
}
