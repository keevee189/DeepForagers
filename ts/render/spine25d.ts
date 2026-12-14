/**
 * @fileoverview Procedural 12-node spine kinematics and single-source coordinate
 * warping (`sampleSpine`) for 2.5D hero divers.
 *
 * Species-accurate biomechanics:
 * - Cetaceans (`whale`): rigid anterior ~55% (spermaceti/thorax) for the swimming wave,
 *   smoothstep-ramped dorsoventral wave through the lumbar/peduncle, plus gentle
 *   whole-body turn curvature during pitch transitions.
 * - Phocids (`seal`): grounded anterior chest/proboscis with subtle posterior pelvic
 *   sweep and turn-arc flexion synchronized with hind flippers.
 * - Rigid-bodied divers (`penguin`, `leatherback`, etc.): identity transform.
 */

import type { DiverSpecies } from '../types.js';

export interface SpineNode {
  readonly lx: number;
  readonly cy: number;
  readonly tangentRad: number;
}

export interface DiverSpine {
  readonly active: boolean;
  readonly species: DiverSpecies;
  readonly phase: number;
  readonly effort: number;
  readonly turnBendPx: number;
  readonly rigidFrontLx: number;
  readonly tailLx: number;
  readonly pivotLx: number;
  readonly halfSpan: number;
  readonly waveAmpPx: number;
  readonly waveFreqSpatial: number;
  readonly nodes: readonly SpineNode[];
}

export interface SpineSample {
  readonly x: number;
  readonly y: number;
  readonly tangentRad: number;
}

interface SpineProfile {
  readonly lxMin: number;
  readonly lxMax: number;
  readonly rigidFrontLx: number;
  readonly tailLx: number;
  readonly pivotLx: number;
  readonly halfSpan: number;
  readonly waveAmpPx: number;
  readonly waveFreqSpatial: number;
  readonly turnArcPx: number;
  readonly nodeCount: number;
}

const SPINE_PROFILES: Partial<Record<DiverSpecies, SpineProfile>> = {
  whale: {
    lxMin: -74,
    lxMax: 114,
    rigidFrontLx: -10,
    tailLx: -74,
    pivotLx: 12,
    halfSpan: 94,
    waveAmpPx: 3.8,
    waveFreqSpatial: 0.015,
    turnArcPx: 7.0,
    nodeCount: 12,
  },
  seal: {
    lxMin: -56,
    lxMax: 93,
    rigidFrontLx: -4,
    tailLx: -56,
    pivotLx: 8,
    halfSpan: 74,
    waveAmpPx: 2.6,
    waveFreqSpatial: 0.018,
    turnArcPx: 5.5,
    nodeCount: 12,
  },
  weddell: {
    lxMin: -58,
    lxMax: 70,
    rigidFrontLx: -4,
    tailLx: -58,
    pivotLx: 6,
    halfSpan: 64,
    waveAmpPx: 2.6,
    waveFreqSpatial: 0.018,
    turnArcPx: 5.5,
    nodeCount: 12,
  },
  narwhal: {
    lxMin: -69,
    lxMax: 79,
    rigidFrontLx: -8,
    tailLx: -69,
    pivotLx: 8,
    halfSpan: 74,
    waveAmpPx: 3.4,
    waveFreqSpatial: 0.016,
    turnArcPx: 6.5,
    nodeCount: 12,
  },
  beaked_whale: {
    lxMin: -94,
    lxMax: 112,
    rigidFrontLx: -12,
    tailLx: -94,
    pivotLx: 12,
    halfSpan: 103,
    waveAmpPx: 3.6,
    waveFreqSpatial: 0.016,
    turnArcPx: 6.8,
    nodeCount: 12,
  },
  bluefin_tuna: {
    lxMin: -92,
    lxMax: 106,
    rigidFrontLx: -20,
    tailLx: -92,
    pivotLx: 16,
    halfSpan: 99,
    waveAmpPx: 3.2,
    waveFreqSpatial: 0.018,
    turnArcPx: 6.0,
    nodeCount: 12,
  },
};

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/** Smooth C^1 transition from 0 at `edge0` to 1 at `edge1` (note: edge0 > edge1 is supported). */
function smoothstepRange(edge0: number, edge1: number, x: number): number {
  const span = edge1 - edge0;
  if (Math.abs(span) < 1e-6) return x <= edge1 ? 1 : 0;
  const t = clamp((x - edge0) / span, 0, 1);
  return t * t * (3 - 2 * t);
}

/** Derivative of `smoothstepRange(edge0, edge1, x)` with respect to `x`. */
function smoothstepRangeDeriv(edge0: number, edge1: number, x: number): number {
  const span = edge1 - edge0;
  if (Math.abs(span) < 1e-6) return 0;
  const t = (x - edge0) / span;
  if (t <= 0 || t >= 1) return 0;
  return (6 * t * (1 - t)) / span;
}

function evalCenterline(
  lx: number,
  phase: number,
  effort: number,
  turnBendPx: number,
  rigidFrontLx: number,
  tailLx: number,
  pivotLx: number,
  halfSpan: number,
  waveAmpPx: number,
  waveFreqSpatial: number
): { cy: number; tangentRad: number } {
  // 1. Whole-body parabolic turn arc anchored at `pivotLx`
  const u = (lx - pivotLx) / halfSpan;
  const turnY = turnBendPx * u * u;
  const dTurnDx = (2 * turnBendPx * u) / halfSpan;

  // 2. Traveling posterior wave (0 in rigid anterior, smoothstep ramp to tail, and smooth boost along peduncle)
  let w = smoothstepRange(rigidFrontLx, tailLx, lx);
  let dwDx = smoothstepRangeDeriv(rigidFrontLx, tailLx, lx);
  if (lx < tailLx) {
    const peduncleSpan = 64;
    const pedW = smoothstepRange(tailLx, tailLx - peduncleSpan, lx);
    const dPedW = smoothstepRangeDeriv(tailLx, tailLx - peduncleSpan, lx);
    w += 0.9 * pedW;
    dwDx += 0.9 * dPedW;
  }
  const waveArg = phase - (rigidFrontLx - lx) * waveFreqSpatial;
  const sinW = Math.sin(waveArg);
  const cosW = Math.cos(waveArg);
  const amp = waveAmpPx * effort;
  const waveY = amp * w * sinW;
  const dWaveDx = amp * (dwDx * sinW + w * cosW * waveFreqSpatial);

  return {
    cy: turnY + waveY,
    tangentRad: Math.atan(dTurnDx + dWaveDx),
  };
}

/**
 * Builds a 12-node procedural spine state for the given diver species.
 * Returns an inactive identity spine for species not yet enrolled in Wave B.
 */
export function buildDiverSpine(
  species: DiverSpecies,
  phase: number,
  effort: number,
  turnRateRad = 0,
  isSleeping = false
): DiverSpine {
  const profile = SPINE_PROFILES[species];
  if (!profile) {
    return {
      active: false,
      species,
      phase,
      effort: 0,
      turnBendPx: 0,
      rigidFrontLx: 0,
      tailLx: 0,
      pivotLx: 0,
      halfSpan: 1,
      waveAmpPx: 0,
      waveFreqSpatial: 0,
      nodes: [],
    };
  }

  const eff = isSleeping ? 0 : clamp(effort, 0, 1);
  const turnNorm = clamp(turnRateRad / 1.5, -1, 1);
  const turnBendPx = turnNorm * profile.turnArcPx * (0.35 + 0.65 * eff);

  const nodes: SpineNode[] = [];
  for (let i = 0; i < profile.nodeCount; i++) {
    const t = i / (profile.nodeCount - 1);
    const lx = profile.lxMax + (profile.lxMin - profile.lxMax) * t;
    const { cy, tangentRad } = evalCenterline(
      lx,
      phase,
      eff,
      turnBendPx,
      profile.rigidFrontLx,
      profile.tailLx,
      profile.pivotLx,
      profile.halfSpan,
      profile.waveAmpPx,
      profile.waveFreqSpatial
    );
    nodes.push({ lx, cy, tangentRad });
  }

  return {
    active: true,
    species,
    phase,
    effort: eff,
    turnBendPx,
    rigidFrontLx: profile.rigidFrontLx,
    tailLx: profile.tailLx,
    pivotLx: profile.pivotLx,
    halfSpan: profile.halfSpan,
    waveAmpPx: profile.waveAmpPx,
    waveFreqSpatial: profile.waveFreqSpatial,
    nodes,
  };
}

/**
 * Warps a local diver-space point `(lx, ly)` along the active spine's centerline and normal.
 * Shared by outer skin contours, X-Ray organs, dorsal caustics, and `projectDiverPoint`.
 */
export function sampleSpine(spine: DiverSpine | null | undefined, lx: number, ly: number): SpineSample {
  if (!spine || !spine.active) {
    return { x: lx, y: ly, tangentRad: 0 };
  }
  const { cy, tangentRad } = evalCenterline(
    lx,
    spine.phase,
    spine.effort,
    spine.turnBendPx,
    spine.rigidFrontLx,
    spine.tailLx,
    spine.pivotLx,
    spine.halfSpan,
    spine.waveAmpPx,
    spine.waveFreqSpatial
  );
  const sinT = Math.sin(tangentRad);
  const cosT = Math.cos(tangentRad);
  return {
    x: lx - ly * sinT,
    y: cy + ly * cosT,
    tangentRad,
  };
}

/** Moves the canvas path cursor to the spine-warped `(lx, ly)` position. */
export function spineMoveTo(ctx: CanvasRenderingContext2D, spine: DiverSpine, lx: number, ly: number): void {
  const p = sampleSpine(spine, lx, ly);
  ctx.moveTo(p.x, p.y);
}

/** Appends a spine-warped line segment from `(x0, y0)` to `(x1, y1)` subdivided into `steps` segments. */
export function spineLineTo(
  ctx: CanvasRenderingContext2D,
  spine: DiverSpine,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  steps = 4
): void {
  if (!spine.active) {
    ctx.lineTo(x1, y1);
    return;
  }
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const p = sampleSpine(spine, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
    ctx.lineTo(p.x, p.y);
  }
}

/** Appends a spine-warped quadratic Bézier curve from `(x0, y0)` through `(cx, cy)` to `(x1, y1)`. */
export function spineQuadTo(
  ctx: CanvasRenderingContext2D,
  spine: DiverSpine,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  steps = 5
): void {
  if (!spine.active) {
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    return;
  }
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const lx = u * u * x0 + 2 * u * t * cx + t * t * x1;
    const ly = u * u * y0 + 2 * u * t * cy + t * t * y1;
    const p = sampleSpine(spine, lx, ly);
    ctx.lineTo(p.x, p.y);
  }
}

/** Appends a spine-warped cubic Bézier curve from `(x0, y0)` to `(x1, y1)`. */
export function spineCubicTo(
  ctx: CanvasRenderingContext2D,
  spine: DiverSpine,
  x0: number,
  y0: number,
  cx1: number,
  cy1: number,
  cx2: number,
  cy2: number,
  x1: number,
  y1: number,
  steps = 6
): void {
  if (!spine.active) {
    ctx.bezierCurveTo(cx1, cy1, cx2, cy2, x1, y1);
    return;
  }
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const u2 = u * u;
    const t2 = t * t;
    const lx = u2 * u * x0 + 3 * u2 * t * cx1 + 3 * u * t2 * cx2 + t2 * t * x1;
    const ly = u2 * u * y0 + 3 * u2 * t * cy1 + 3 * u * t2 * cy2 + t2 * t * y1;
    const p = sampleSpine(spine, lx, ly);
    ctx.lineTo(p.x, p.y);
  }
}
