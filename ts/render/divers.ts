/**
 * @fileoverview Hero diver sprites, X-Ray physiological overlays, and upright organ callouts
 * for the Bull Sperm Whale, Southern Elephant Seal, Weddell Seal, and Arctic Narwhal.
 * Coordinate convention: all organ offsets are authored in unscaled facing-right local diver
 * space around `(0, 0)` and projected back into upright viewport coordinates for labels.
 */

import { computeMyoglobinState } from '../data.js';
import type { DiverSpecies, HeroState, SpotlightHeroPart } from '../types.js';
import {
  computeDiveTurnBankRad,
  computePitchRimAlpha,
  computeRollForeshortening,
  drawDorsalCaustics,
  drawFlukeVortexWisp,
  drawXrayGlassBloom,
  getSkinGrainPattern,
} from './depth25d.js';
import {
  buildDiverSpine,
  sampleSpine,
  spineCubicTo,
  spineLineTo,
  spineMoveTo,
  spineQuadTo,
  type DiverSpine,
} from './spine25d.js';
import type { SceneLabelRequest } from './sceneLabels.js';
import {
  isCompactCanvas,
  isLandscapePhone,
  landscapePhoneRightCardY,
  layoutXrayOrganPills,
  waterlineBandRect,
  xrayPillMetrics,
  type HudLayout,
  type HudRect,
} from './hudLayout.js';

export interface DiverRenderContext {
  readonly width: number;
  readonly height: number;
  readonly xrayAlpha: number;
  readonly xrayPillOpacity?: number;
  /** Live HUD clearance measured by the UI layer (`null` until the first measurement). */
  readonly hudLayout?: HudLayout | null;
  /** Active phone dive panel box so every diver's X-Ray pills keep clear of it. */
  divePhonePanelRect?: HudRect | null;
  /** Optional per-frame collector for placed Tier 1 pill rects so transient popups keep clear. */
  recordXrayPillRect?(rect: HudRect): void;
  /** Optional per-frame collector for the centralized 4-slot SceneLabelManager. */
  enqueueSceneLabel?(req: SceneLabelRequest, alpha: number, exclusions?: ReadonlyArray<HudRect>): void;
  /** Active species key for X-Ray label priority ordering. */
  readonly speciesKey?: string | null;
  /** Optional proximity bioluminescence bounce intensity (`0..1`) from nearby deep-sea prey. */
  biolumBounce?: number;
  /** Whether the strongest nearby bioluminescent prey lies below the diver. */
  biolumFromBelow?: boolean;
  /** Optional angular turn velocity (`rad/s`) for subtle normal-dive roll banking. */
  turnRateRad?: number;
  /** Whether the dive is in its ascent (the tuna's heart rewarms then). */
  ascending?: boolean;
  /** Screen Y of the animated waterline (null when no surface line in frame). */
  surfaceY?: number | null;
  zoomStroke(baseWidth: number): number;
  getCachedGradient(key: string, factory: () => CanvasGradient): CanvasGradient;
  drawGlowSprite(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radiusX: number,
    radiusY: number,
    colorKey: string,
    r: number,
    g: number,
    b: number,
    alpha?: number
  ): void;
  roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void;
  lerp(a: number, b: number, t: number): number;
  lerpColor(c1: readonly [number, number, number], c2: readonly [number, number, number], t: number): string;
}

const DIVER_PART_LOCAL_OFFSETS: Record<
  DiverSpecies,
  Record<SpotlightHeroPart, { readonly lx: number; readonly ly: number }>
> = {
  whale: {
    body: { lx: 0, ly: 0 },
    chest: { lx: 10, ly: -5 },
    head: { lx: 76, ly: -15 },
    tail: { lx: -72, ly: 0 },
    dorsal: { lx: -28, ly: -16 },
  },
  seal: {
    body: { lx: 0, ly: 0 },
    chest: { lx: 4, ly: -4 },
    head: { lx: 44, ly: -11 },
    tail: { lx: -54, ly: 2 },
    dorsal: { lx: -24, ly: -10 },
  },
  weddell: {
    body: { lx: -8, ly: 2 },
    chest: { lx: 5, ly: -2 },
    head: { lx: 44, ly: -6 },
    tail: { lx: -52, ly: 2 },
    dorsal: { lx: -24, ly: -9 },
  },
  narwhal: {
    body: { lx: 0, ly: 0 },
    chest: { lx: 4, ly: -2 },
    head: { lx: 96, ly: -6 },
    tail: { lx: -60, ly: 0 },
    dorsal: { lx: -20, ly: -13 },
  },
  penguin: {
    body: { lx: 0, ly: 0 },
    chest: { lx: 6, ly: -2 },
    head: { lx: 46, ly: -4 },
    tail: { lx: -56, ly: 2 },
    dorsal: { lx: -10, ly: -12 },
  },
  leatherback: {
    body: { lx: 0, ly: 0 },
    chest: { lx: 18, ly: -2 },
    head: { lx: 56, ly: -4 },
    tail: { lx: -56, ly: 4 },
    dorsal: { lx: -6, ly: -20 },
  },
  beaked_whale: {
    body: { lx: 0, ly: 0 },
    chest: { lx: 24, ly: 4 },
    head: { lx: 78, ly: -3 },
    tail: { lx: -96, ly: 2 },
    dorsal: { lx: -32, ly: -19 },
  },
  bluefin_tuna: {
    body: { lx: 0, ly: 0 },
    chest: { lx: 42, ly: 7 },
    head: { lx: 78, ly: -4 },
    tail: { lx: -96, ly: 0 },
    dorsal: { lx: -24, ly: -24 },
  },
};

/** Returns the local diver-space `(lx, ly)` offset for a named anatomical spotlight part. */
export function getDiverPartLocalOffset(
  diver: DiverSpecies,
  part: SpotlightHeroPart
): { lx: number; ly: number } {
  const pt = DIVER_PART_LOCAL_OFFSETS[diver][part];
  return { lx: pt.lx, ly: pt.ly };
}

/** Projects a local diver-space offset `(lx, ly)` into viewport CSS coordinates for upright X-Ray callout pills. */
export function projectDiverPoint(
  whale: HeroState,
  wx: number,
  wy: number,
  lx: number,
  ly: number,
  spine?: DiverSpine | null
): { x: number; y: number } {
  // Flip flags apply in local body space prior to hull rotation, so mirror first before applying sin/cos.
  const sp = spine ? sampleSpine(spine, lx, ly) : { x: lx, y: ly };
  const s = whale.scale || 1;
  const cos = Math.cos(whale.angle);
  const sin = Math.sin(whale.angle);
  const f = whale.facing < 0 ? -1 : 1;
  const u = whale.upsideDown ? -1 : 1;
  const rx = sp.x * f * s;
  const ry = sp.y * u * s;
  return {
    x: wx + rx * cos - ry * sin,
    y: wy + rx * sin + ry * cos,
  };
}

/** Draws non-overlapping horizontal X-Ray organ callout pills with leader lines pointing to each organ. */
function renderLabelPills(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  labels: ReadonlyArray<{ organ: { x: number; y: number }; slot: { x: number; y: number }; text: string; color: string }>,
  inspectZoom = 1,
  anchorX?: number,
  anchorY?: number,
  exclusions?: readonly HudRect[]
): void {
  const zoomT = Math.max(0, Math.min(1, Math.max(1, inspectZoom) - 1));
  // Airy museum-diagram ring at 1x zoom so pitching snouts/flukes never touch pills,
  // smoothly easing to 1.85x during 2x paused X-Ray inspect.
  const spreadX = 1.36 + zoomT * 0.49;
  const spreadY = 1.28 + zoomT * 0.57;
  const metrics = xrayPillMetrics(rctx.width);
  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, rctx.xrayPillOpacity ?? 1));
  ctx.font = metrics.font;
  ctx.textAlign = 'center';
  const measured = labels.map((lbl) => ({
    organ: lbl.organ,
    slot: {
      x: anchorX !== undefined ? anchorX + (lbl.slot.x - anchorX) * spreadX : lbl.slot.x,
      y: anchorY !== undefined ? anchorY + (lbl.slot.y - anchorY) * spreadY : lbl.slot.y,
    },
    text: lbl.text,
    color: lbl.color,
    bw: ctx.measureText(lbl.text).width + metrics.padX,
  }));
  // Shared HUD-aware clamp + anti-overlap (rules/standards/canvas-callouts-spec.md §2).
  const allExclusions = rctx.divePhonePanelRect
    ? [...(exclusions ?? []), rctx.divePhonePanelRect]
    : exclusions;
  // Centralized 4-slot manager path (`plans/features/text-labels`).
  if (rctx.enqueueSceneLabel) {
    const labelAlpha = Math.max(0, Math.min(1, rctx.xrayPillOpacity ?? 1)) * Math.max(0, Math.min(1, rctx.xrayAlpha));
    for (const lbl of measured) {
      rctx.enqueueSceneLabel(
        {
          id: `xray:${rctx.speciesKey ?? 'diver'}:${lbl.text.split(/[•·(:]/)[0]!.trim().toLowerCase()}`,
          text: lbl.text,
          color: lbl.color,
          kind: 'xray',
          anchor: lbl.organ,
          bw: lbl.bw,
          bh: metrics.height,
        },
        labelAlpha,
        allExclusions
      );
    }
    ctx.restore();
    return;
  }
  const placed = layoutXrayOrganPills(measured, rctx.width, rctx.height, { hud: rctx.hudLayout, exclusions: allExclusions });
  for (const lbl of placed) {
    const { lx, ly, bw, bh } = lbl;
    rctx.recordXrayPillRect?.({ x: lx - bw / 2, y: ly - bh / 2, w: bw, h: bh });

    ctx.strokeStyle = `${lbl.color}99`;
    ctx.lineWidth = 1.15;
    ctx.setLineDash([3, 3.5]);
    ctx.beginPath();
    ctx.moveTo(lbl.organ.x, lbl.organ.y);
    ctx.lineTo(lx, ly);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pinpoint target dot right on the organ
    ctx.fillStyle = lbl.color;
    ctx.beginPath();
    ctx.arc(lbl.organ.x, lbl.organ.y, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(4, 12, 28, 0.84)';
    ctx.strokeStyle = lbl.color;
    ctx.lineWidth = 1;
    rctx.roundRect(ctx, lx - bw / 2, ly - bh / 2, bw, bh, metrics.radius);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fbff';
    ctx.fillText(lbl.text, lx, ly + metrics.baselineOffset);
  }
  ctx.restore();
}

/** Draws subtle laminar slipstream lines past the diver during passive negative-buoyancy Glide Mode. */
function drawGlideSlipstream(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  halfLen: number,
  halfHeight: number,
  glideFactor: number,
  time: number
): void {
  const intensity = Math.max(0, Math.min(1, (glideFactor - 0.35) / 0.65));
  if (intensity <= 0.01) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = rctx.zoomStroke(1.25);
  const bands = [-1.18, 0.0, 1.18];
  for (let i = 0; i < bands.length; i++) {
    const yBase = bands[i]! * halfHeight;
    const phaseOffset = (time * 1.45 + i * 0.37) % 1;
    const startX = halfLen * (0.65 - phaseOffset * 0.45);
    const len = halfLen * (0.68 + (i === 1 ? 0.14 : 0));
    const endX = startX - len;
    const grad = ctx.createLinearGradient(startX, yBase, endX, yBase);
    const alpha = (i === 1 ? 0.24 : 0.34) * intensity * Math.sin(phaseOffset * Math.PI);
    grad.addColorStop(0, 'rgba(110, 255, 232, 0)');
    grad.addColorStop(0.45, `rgba(110, 255, 232, ${alpha.toFixed(3)})`);
    grad.addColorStop(1, 'rgba(110, 255, 232, 0)');
    ctx.strokeStyle = grad;
    ctx.beginPath();
    ctx.moveTo(startX, yBase);
    ctx.quadraticCurveTo((startX + endX) * 0.5, yBase + (i - 1) * 3.5, endX, yBase);
    ctx.stroke();
  }
  ctx.restore();
}

/** Renders the cartilage-ringed trachea that receives compressed air when alveoli collapse flat (`N₂ Limited`). */
function drawTracheaAirShunt(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  lungVol: number,
  startX: number,
  startY: number,
  endX: number,
  endY: number
): void {
  const shunt = Math.max(0, Math.min(1, (0.38 - lungVol) / 0.22));
  ctx.save();
  ctx.lineCap = 'round';
  if (shunt > 0.2) {
    const midX = (startX + endX) * 0.5;
    const midY = (startY + endY) * 0.5;
    rctx.drawGlowSprite(ctx, midX, midY, 16, 7, 'trachea_air', 125, 211, 252, shunt * 0.42);
  }
  ctx.strokeStyle =
    shunt > 0.2
      ? `rgba(125, 211, 252, ${0.42 + shunt * 0.5})`
      : 'rgba(203, 213, 225, 0.28)';
  ctx.lineWidth = rctx.zoomStroke(2.4 + shunt * 1.4);
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(endX, endY);
  ctx.stroke();

  // Subtle cartilage ring ticks along the rigid airway
  const dx = endX - startX;
  const dy = endY - startY;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  ctx.strokeStyle =
    shunt > 0.2 ? `rgba(224, 242, 254, ${0.45 + shunt * 0.45})` : 'rgba(226, 232, 240, 0.25)';
  ctx.lineWidth = rctx.zoomStroke(1.0);
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    const rx = startX + dx * t;
    const ry = startY + dy * t;
    ctx.beginPath();
    ctx.moveTo(rx - nx * 2.6, ry - ny * 2.6);
    ctx.lineTo(rx + nx * 2.6, ry + ny * 2.6);
    ctx.stroke();
  }
  ctx.restore();
}

/** Renders a species-proportioned X-Ray myoglobin muscle O₂ band shifting from crimson to dark plum as O₂ depletes. */
function drawMyoglobinMuscleBand(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  oxygenPct: number,
  diver: DiverSpecies,
  startX: number,
  startY: number,
  ctrlX: number,
  ctrlY: number,
  endX: number,
  endY: number,
  baseWidth: number
): void {
  const myo = computeMyoglobinState(oxygenPct, diver);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = myo.fillColor;
  ctx.lineWidth = rctx.zoomStroke(baseWidth);
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
  ctx.stroke();

  ctx.strokeStyle = myo.strokeColor;
  ctx.globalAlpha = 0.45 + myo.fillRatio * 0.4;
  ctx.lineWidth = rctx.zoomStroke(Math.max(1.8, baseWidth * 0.42));
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
  ctx.stroke();
  ctx.restore();
}

/** Renders Sperm Whale X-Ray organs: spermaceti buoyancy organ, collapsible lungs, slow-beating heart, and myoglobin glow. */
function drawWhaleOrgans(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  whale: HeroState,
  time: number,
  spine: DiverSpine
): void {
  const lungVol = whale.lungVolume ?? 1;
  const coolFactor = whale.spermacetiCool ?? 0;

  // 1. Myoglobin-rich dorsal & tail propulsion muscle band (~50% O₂ store in Sperm Whales)
  const myoP0 = sampleSpine(spine, -62, -7);
  const myoP1 = sampleSpine(spine, -18, -22);
  const myoP2 = sampleSpine(spine, 28, -21);
  drawMyoglobinMuscleBand(ctx, rctx, whale.oxygen, 'whale', myoP0.x, myoP0.y, myoP1.x, myoP1.y, myoP2.x, myoP2.y, 7.2);

  // 2. Spermaceti organ (warm amber/gold -> cooled icy cyan)
  ctx.save();
  const spermPt = sampleSpine(spine, 76, -15);
  const spermFill = rctx.lerpColor([255, 196, 78], [76, 224, 255], coolFactor);
  if (coolFactor > 0.5) {
    rctx.drawGlowSprite(ctx, spermPt.x, spermPt.y, 42, 22, 'sperm_cool', 76, 224, 255, 0.48);
  } else {
    rctx.drawGlowSprite(ctx, spermPt.x, spermPt.y, 42, 22, 'sperm_warm', 255, 196, 78, 0.48);
  }
  ctx.fillStyle = spermFill;
  ctx.globalAlpha = 0.78;
  ctx.beginPath();
  ctx.ellipse(spermPt.x, spermPt.y, 29, 13.5, -0.05 + spermPt.tangentRad, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = rctx.zoomStroke(1.3);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = rctx.zoomStroke(1.2);
  ctx.beginPath();
  spineMoveTo(ctx, spine, 54, -15);
  spineQuadTo(ctx, spine, 54, -15, 76, -21 + Math.sin(time * 3) * 3, 98, -15, 4);
  ctx.stroke();

  // Acoustic "Junk" lenses below spermaceti
  ctx.fillStyle = 'rgba(126, 249, 255, 0.42)';
  for (let j = 0; j < 4; j++) {
    const jp = sampleSpine(spine, 62 + j * 10, 2);
    ctx.beginPath();
    ctx.ellipse(jp.x, jp.y, 3.2, 6.5, 0.12 + jp.tangentRad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Phonic lips sound generator
  const flash = whale.sonarFlash || 0;
  const phonicPt = sampleSpine(spine, 103, -12);
  if (flash > 0.05) {
    rctx.drawGlowSprite(ctx, phonicPt.x, phonicPt.y, 16 + flash * 8, 16 + flash * 8, 'sonar_gold', 255, 209, 102, flash * 0.85);
  }
  ctx.fillStyle = flash > 0.05 ? '#ffe066' : 'rgba(180, 240, 255, 0.65)';
  ctx.beginPath();
  ctx.arc(phonicPt.x, phonicPt.y, 3.8 + flash * 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Lungs (visibly compress/collapse under pressure, shunting air into rigid trachea)
  const trachA = sampleSpine(spine, 48, -14);
  const trachB = sampleSpine(spine, 26, -5);
  drawTracheaAirShunt(ctx, rctx, lungVol, trachA.x, trachA.y, trachB.x, trachB.y);
  ctx.save();
  const breathPulse = lungVol > 0.7 ? Math.sin(time * 2.8) * 1.4 : 0;
  const lungH = Math.max(3.2, 13.5 * lungVol + breathPulse);
  const lungW = 22 + (1 - lungVol) * 2.5;
  const lungY = -5 + (1 - lungVol) * 5;
  const lungPt = sampleSpine(spine, 10, lungY);

  rctx.drawGlowSprite(ctx, lungPt.x, lungPt.y, lungW + 10, lungH + 8, 'lung_pink', 255, 118, 152, 0.36);
  ctx.fillStyle = lungVol < 0.35 ? 'rgba(255, 130, 165, 0.9)' : 'rgba(255, 154, 182, 0.85)';
  ctx.beginPath();
  ctx.ellipse(lungPt.x, lungPt.y, lungW, lungH, -0.08 + lungPt.tangentRad, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 228, 236, 0.9)';
  ctx.lineWidth = rctx.zoomStroke(1.2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = rctx.zoomStroke(1);
  ctx.beginPath();
  spineMoveTo(ctx, spine, 30, lungY - 1);
  spineLineTo(ctx, spine, 30, lungY - 1, 0, lungY, 2);
  ctx.stroke();
  ctx.restore();

  // 4. Flexible hinged ribcage
  ctx.save();
  ctx.strokeStyle = 'rgba(226, 244, 255, 0.62)';
  ctx.lineWidth = rctx.zoomStroke(1.6);
  const ribFlex = (1 - lungVol) * 5.5;
  for (let r = 0; r < 6; r++) {
    const rx = -10 + r * 7.2;
    ctx.beginPath();
    spineMoveTo(ctx, spine, rx, -18 + ribFlex * 0.4);
    spineQuadTo(ctx, spine, rx, -18 + ribFlex * 0.4, rx - 3, 0, rx + 1, 14 - ribFlex, 3);
    ctx.stroke();
  }
  ctx.restore();

  // 5. Live beating heart
  ctx.save();
  const beatPulse = Math.pow(Math.max(0, Math.sin(whale.heartPhase || 0)), 6);
  const hScale = 1 + beatPulse * 0.36;
  const heartPt = sampleSpine(spine, 29, 7);
  ctx.translate(heartPt.x, heartPt.y);
  ctx.scale(hScale, hScale);
  rctx.drawGlowSprite(ctx, 0, 0, 14 + beatPulse * 6, 14 + beatPulse * 6, 'heart_red', 255, 59, 92, 0.52 + beatPulse * 0.25);
  ctx.fillStyle = '#ff3b5c';
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-7, 1, -7, -6, 0, -3);
  ctx.bezierCurveTo(7, -6, 7, 1, 0, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Computes and renders upright X-Ray physiology labels for the Bull Sperm Whale. */
function drawWhaleOrganLabels(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  whale: HeroState,
  wx: number,
  wy: number,
  inspectZoom = 1,
  spine?: DiverSpine | null
): void {
  const lungPct = Math.round((whale.lungVolume ?? 1) * 100);
  const coolState = (whale.spermacetiCool ?? 0) > 0.5 ? 'Cooled' : 'Warm';
  const isVertical = Math.abs(Math.sin(whale.angle)) > 0.7;
  const myo = computeMyoglobinState(whale.oxygen, 'whale');

  const labels = [
    {
      organ: projectDiverPoint(whale, wx, wy, 76, -15, spine),
      slot: isVertical ? { x: wx + 112, y: wy - 84 } : { x: wx + 115, y: wy - 64 },
      text: `Spermaceti • ${coolState}`,
      color: (whale.spermacetiCool ?? 0) > 0.5 ? '#5ce1ff' : '#ffd166',
    },
    {
      organ: projectDiverPoint(whale, wx, wy, 10, -5, spine),
      slot: isVertical ? { x: wx - 114, y: wy - 14 } : { x: wx - 105, y: wy - 64 },
      text: `Lungs ${lungPct}%${lungPct <= 25 ? ' • N₂ Limited' : ''}`,
      color: '#ff9ab6',
    },
    {
      organ: projectDiverPoint(whale, wx, wy, -28, -16, spine),
      slot: isVertical ? { x: wx - 114, y: wy + 54 } : { x: wx - 114, y: wy + 78 },
      text: myo.pillText,
      color: myo.strokeColor,
    },
    {
      organ: projectDiverPoint(whale, wx, wy, 29, 7, spine),
      slot: isVertical ? { x: wx + 124, y: wy + 34 } : { x: wx + 114, y: wy + 78 },
      text: `♥ ${Math.round(whale.bpm)} bpm`,
      color: '#ff5c7c',
    },
  ];

  renderLabelPills(ctx, rctx, labels, inspectZoom, wx, wy);
}

/** Renders the Bull Sperm Whale body, undulating flukes, hinged jaw, and optional X-Ray internal organs. */
export function drawSpermWhale(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  whale: HeroState,
  x: number,
  y: number,
  time: number,
  xrayMode = true,
  isSleeping = false,
  inspectZoom = 1
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(whale.angle);
  if (whale.facing < 0) ctx.scale(-1, 1);
  if (whale.upsideDown) ctx.scale(1, -1);

  const scale = whale.scale || 1;
  const effort = isSleeping || whale.swimFreq === 0 ? 0 : Math.max(0, 1 - (whale.glideFactor ?? 0));
  const phase = whale.swimPhase ?? time * whale.swimFreq;
  const finWag = 0.05 + (Math.sin(phase + 1.2) * 0.16 - 0.05) * effort;
  const skinAlpha = Math.max(0.26, 1 - 0.74 * rctx.xrayAlpha);
  const bankRad = computeDiveTurnBankRad(rctx.turnRateRad ?? 0, effort);
  const spine = buildDiverSpine('whale', phase, effort, rctx.turnRateRad ?? 0, isSleeping);
  // Subtle 3D longitudinal roll foreshortening during turns or upside-down Colossal Squid capture
  const rollRad = (whale.upsideDown ? Math.sin(time * 2.1) * 0.42 : 0) + bankRad;
  const roll = computeRollForeshortening(rollRad);
  ctx.scale(scale, scale * roll.scaleY);

  if (whale.depth > 220) {
    rctx.drawGlowSprite(
      ctx,
      14,
      -4,
      138,
      56,
      xrayMode ? 'hero_xray' : 'hero_whale',
      xrayMode ? 92 : 72,
      xrayMode ? 232 : 202,
      255,
      xrayMode ? 0.36 : 0.3
    );
  }

  // Far pectoral flipper (behind body, darker for 2.5D depth separation)
  if (rctx.xrayAlpha < 0.92) {
    const farFinPt = sampleSpine(spine, 22, 19);
    ctx.save();
    ctx.globalAlpha = skinAlpha * 0.9;
    ctx.translate(farFinPt.x, farFinPt.y);
    ctx.rotate(0.62 + finWag * 0.75 + farFinPt.tangentRad);
    ctx.fillStyle = '#111d2f';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-7, 20, -21, 25);
    ctx.quadraticCurveTo(-24, 11, -10, -2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Tail peduncle & mighty triangular flukes (unified spine wave from lumbar through fluke base)
  ctx.save();
  const pedGrad = rctx.getCachedGradient(xrayMode ? 'whale_peduncle_xray' : 'whale_peduncle_ext_25d', () => {
    const g = ctx.createLinearGradient(0, -38, 0, 30);
    if (xrayMode) {
      g.addColorStop(0, 'rgba(68, 112, 160, 0.28)');
      g.addColorStop(0.45, 'rgba(92, 148, 200, 0.24)');
      g.addColorStop(0.85, 'rgba(66, 114, 162, 0.26)');
      g.addColorStop(1, 'rgba(48, 84, 128, 0.32)');
    } else {
      g.addColorStop(0, '#1e3452');
      g.addColorStop(0.32, '#43648a');
      g.addColorStop(0.72, '#2a415e');
      g.addColorStop(1, '#142134');
    }
    return g;
  });

  ctx.fillStyle = pedGrad;
  ctx.beginPath();
  spineMoveTo(ctx, spine, -46, -20);
  spineQuadTo(ctx, spine, -46, -20, -94, -14, -138, -5, 6);
  spineLineTo(ctx, spine, -138, -5, -138, 5, 2);
  spineQuadTo(ctx, spine, -138, 5, -94, 15, -46, 18, 6);
  ctx.closePath();
  ctx.fill();
  if (xrayMode) {
    ctx.strokeStyle = 'rgba(130, 224, 255, 0.55)';
    ctx.lineWidth = rctx.zoomStroke(1.4);
    ctx.beginPath();
    spineMoveTo(ctx, spine, -70, -14);
    spineQuadTo(ctx, spine, -70, -14, -98, -12, -138, -5, 5);
    spineMoveTo(ctx, spine, -138, 5);
    spineQuadTo(ctx, spine, -138, 5, -98, 13, -70, 15, 5);
    ctx.stroke();
  }

  const flukeAnchor = sampleSpine(spine, -136, 0);
  ctx.translate(flukeAnchor.x, flukeAnchor.y);
  ctx.rotate(flukeAnchor.tangentRad * 0.55);
  const flukePitch = Math.sin(phase - 2.1) * 2.5 * effort;
  // Far horizontal fluke blade (foreshortened & darker behind peduncle)
  ctx.fillStyle = xrayMode ? 'rgba(54, 96, 138, 0.36)' : '#162436';
  ctx.beginPath();
  ctx.moveTo(6, -3);
  ctx.quadraticCurveTo(-4, -15 + flukePitch * 0.6, -24, -17 + flukePitch);
  ctx.quadraticCurveTo(-18, -7 + flukePitch * 0.4, -12, -1 + flukePitch * 0.2);
  ctx.closePath();
  ctx.fill();

  // Near horizontal triangular fluke blade (broader, shaded lighter, with crisp central notch)
  const spermFlukeGrad = rctx.getCachedGradient(xrayMode ? 'whale_fluke_xray' : 'whale_fluke_25d', () => {
    const g = ctx.createLinearGradient(6, -2, -26, 26);
    if (xrayMode) {
      g.addColorStop(0, 'rgba(72, 126, 174, 0.44)');
      g.addColorStop(1, 'rgba(48, 84, 128, 0.42)');
    } else {
      g.addColorStop(0, '#344f72');
      g.addColorStop(0.55, '#2a415e');
      g.addColorStop(1, '#172538');
    }
    return g;
  });
  ctx.fillStyle = spermFlukeGrad;
  ctx.beginPath();
  ctx.moveTo(7, -1);
  ctx.quadraticCurveTo(-6, 1 + flukePitch * 0.25, -11, 0 + flukePitch * 0.25);
  ctx.quadraticCurveTo(-18, 9 + flukePitch * 0.55, -30, 26 + flukePitch);
  ctx.quadraticCurveTo(-8, 20 + flukePitch * 0.5, 8, 5);
  ctx.closePath();
  ctx.fill();
  if (!xrayMode) {
    drawFlukeVortexWisp(ctx, -28, flukePitch * 0.4, phase, effort, skinAlpha, rctx.xrayAlpha);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
    ctx.lineWidth = rctx.zoomStroke(1.0);
    ctx.beginPath();
    ctx.moveTo(5, 0);
    ctx.quadraticCurveTo(-12, 10 + flukePitch * 0.5, -29, 25 + flukePitch);
    ctx.stroke();
  }
  if (xrayMode) {
    ctx.strokeStyle = 'rgba(130, 224, 255, 0.55)';
    ctx.lineWidth = rctx.zoomStroke(1.3);
    ctx.beginPath();
    ctx.moveTo(2, -3);
    ctx.quadraticCurveTo(-4, -15 + flukePitch * 0.6, -24, -17 + flukePitch);
    ctx.quadraticCurveTo(-18, -7 + flukePitch * 0.4, -11, 0 + flukePitch * 0.25);
    ctx.quadraticCurveTo(-18, 9 + flukePitch * 0.55, -30, 26 + flukePitch);
    ctx.quadraticCurveTo(-8, 20 + flukePitch * 0.5, 3, 5);
    ctx.stroke();
  }
  ctx.restore();

  // Main body & iconic boxy spermaceti head (3D cylindrical countershading)
  const mainGrad = rctx.getCachedGradient(xrayMode ? 'whale_main_xray' : 'whale_main_ext_25d', () => {
    const g = ctx.createLinearGradient(0, -38, 0, 30);
    if (xrayMode) {
      // Sculptural radiographic glass gradient: bright ice-cyan dorsal Fresnel -> deep slate-navy belly
      g.addColorStop(0, 'rgba(138, 228, 255, 0.46)');
      g.addColorStop(0.24, 'rgba(68, 162, 214, 0.30)');
      g.addColorStop(0.62, 'rgba(26, 68, 112, 0.34)');
      g.addColorStop(1, 'rgba(10, 26, 52, 0.54)');
    } else {
      g.addColorStop(0, '#1e3452');
      g.addColorStop(0.32, '#43648a');
      g.addColorStop(0.72, '#2a415e');
      g.addColorStop(1, '#142134');
    }
    return g;
  });

  const traceMainBody = (): void => {
    ctx.beginPath();
    spineMoveTo(ctx, spine, 106, -24);
    spineQuadTo(ctx, spine, 106, -24, 96, -37, 68, -36, 4);
    spineQuadTo(ctx, spine, 68, -36, 14, -36, -18, -28, 5);
    spineQuadTo(ctx, spine, -18, -28, -34, -36, -48, -24, 4);
    spineQuadTo(ctx, spine, -48, -24, -60, -23, -72, -14, 4);
    spineQuadTo(ctx, spine, -72, -14, -66, 0, -72, 14, 4);
    spineQuadTo(ctx, spine, -72, 14, -22, 29, 28, 26, 6);
    spineQuadTo(ctx, spine, 28, 26, 56, 22, 74, 14, 4);
    spineLineTo(ctx, spine, 74, 14, 104, 12, 3);
    spineQuadTo(ctx, spine, 104, 12, 114, 6, 112, -10, 4);
    spineQuadTo(ctx, spine, 112, -10, 112, -20, 106, -24, 3);
    ctx.closePath();
  };

  ctx.fillStyle = mainGrad;
  traceMainBody();
  ctx.fill();

  // Local-space procedural cetacean skin grain & sunlit Voronoi caustics inside clipped torso
  if (rctx.xrayAlpha < 0.92) {
    const grain = !xrayMode ? getSkinGrainPattern(ctx, 'cetacean') : null;
    const hasCaustics = !xrayMode && whale.depth < 65;
    if (grain || hasCaustics) {
      ctx.save();
      traceMainBody();
      ctx.clip();
      if (grain) {
        ctx.globalAlpha = 0.22 * skinAlpha;
        ctx.fillStyle = grain;
        ctx.fillRect(-76, -40, 194, 76);
      }
      if (hasCaustics) {
        const causticAlpha = Math.max(0, 1 - whale.depth / 65) * 0.36 * skinAlpha;
        if (causticAlpha > 0.02) {
          drawDorsalCaustics(ctx, time, -72, 114, -38, 4, causticAlpha, rctx.zoomStroke(2.4));
        }
      }
      ctx.restore();
    }
  }

  // Subtle bioluminescent bounce from nearby glowing deep-sea prey (> 220 m)
  if (!xrayMode && (rctx.biolumBounce ?? 0) > 0.04 && rctx.xrayAlpha < 0.85) {
    const bounce = (rctx.biolumBounce ?? 0) * 0.26 * skinAlpha;
    const by = rctx.biolumFromBelow ? 18 : -16;
    ctx.save();
    ctx.globalAlpha = bounce;
    ctx.fillStyle = 'rgba(94, 234, 212, 0.75)';
    ctx.beginPath();
    ctx.ellipse(18, by, 68, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Pitch-aware dorsal rim light (brighter when flat to surface sun, softer on steep dives)
  if (rctx.xrayAlpha < 0.92) {
    ctx.save();
    const rimAlpha = computePitchRimAlpha(whale.angle, whale.depth);
    ctx.globalAlpha = skinAlpha * rimAlpha;
    const isSunlit = whale.depth < 120;
    ctx.strokeStyle = isSunlit ? 'rgba(196, 242, 255, 0.88)' : 'rgba(148, 222, 255, 0.72)';
    ctx.lineWidth = rctx.zoomStroke(2.1);
    ctx.lineCap = 'round';
    ctx.beginPath();
    spineMoveTo(ctx, spine, 106, -22);
    spineQuadTo(ctx, spine, 106, -22, 95, -35, 68, -34, 4);
    spineQuadTo(ctx, spine, 68, -34, 16, -34, -16, -26, 5);
    spineQuadTo(ctx, spine, -16, -26, -33, -33, -47, -23, 4);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle flank occlusion shadow under near pectoral flipper
  if (!xrayMode && rctx.xrayAlpha < 0.85) {
    const occPt = sampleSpine(spine, 16, 19);
    ctx.save();
    ctx.globalAlpha = 0.26 * skinAlpha;
    ctx.fillStyle = '#07101f';
    ctx.beginPath();
    ctx.ellipse(occPt.x, occPt.y, 14, 5, 0.48 + occPt.tangentRad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (xrayMode) {
    // Wide soft outer halo behind crisp rim contour (zero shadowBlur)
    ctx.save();
    ctx.strokeStyle = 'rgba(110, 224, 255, 0.20)';
    ctx.lineWidth = rctx.zoomStroke(8.0);
    traceMainBody();
    ctx.stroke();
    ctx.restore();
    // Crisp luminous cyan edge
    ctx.strokeStyle = 'rgba(168, 242, 255, 0.90)';
    ctx.lineWidth = rctx.zoomStroke(2.2);
    traceMainBody();
    ctx.stroke();
  }

  if (rctx.xrayAlpha > 0.02) {
    const isMobile = rctx.width <= 640;
    const bloomThorax = sampleSpine(spine, 42, -5);
    const bloomLumbar = sampleSpine(spine, -24, -4);
    drawXrayGlassBloom(
      ctx,
      bloomThorax.x,
      bloomThorax.y,
      54,
      23,
      bloomLumbar.x,
      bloomLumbar.y,
      38,
      15,
      rctx.xrayAlpha,
      isMobile,
      bloomThorax.tangentRad,
      bloomLumbar.tangentRad
    );
    ctx.save();
    ctx.globalAlpha = rctx.xrayAlpha;
    drawWhaleOrgans(ctx, rctx, whale, time, spine);
    ctx.restore();
  }
  if (rctx.xrayAlpha < 0.98) {
    const bellyPt = sampleSpine(spine, 2, 16);
    ctx.save();
    ctx.globalAlpha = 1 - rctx.xrayAlpha;
    ctx.fillStyle = 'rgba(176, 212, 240, 0.16)';
    ctx.beginPath();
    ctx.ellipse(bellyPt.x, bellyPt.y, 56, 9, 0.05 + bellyPt.tangentRad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Wrinkly skin texture lines
  ctx.strokeStyle = xrayMode ? 'rgba(155, 226, 255, 0.16)' : 'rgba(20, 32, 50, 0.35)';
  ctx.lineWidth = rctx.zoomStroke(1.4);
  for (let i = 0; i < 6; i++) {
    const wx = -26 + i * 14;
    ctx.beginPath();
    spineMoveTo(ctx, spine, wx, -16);
    spineQuadTo(ctx, spine, wx, -16, wx + 4, 0, wx - 2, 14, 3);
    ctx.stroke();
  }

  // Colossal squid battle scars on head
  const scar1 = sampleSpine(spine, 88, -10);
  const scar2 = sampleSpine(spine, 76, -20);
  ctx.strokeStyle = 'rgba(215, 236, 255, 0.45)';
  ctx.lineWidth = rctx.zoomStroke(1.4);
  ctx.beginPath();
  ctx.arc(scar1.x, scar1.y, 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(scar2.x, scar2.y, 3.8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  spineMoveTo(ctx, spine, 92, 0);
  spineLineTo(ctx, spine, 92, 0, 103, -5, 2);
  spineMoveTo(ctx, spine, 89, 5);
  spineLineTo(ctx, spine, 89, 5, 101, 1, 2);
  ctx.stroke();

  // Narrow underslung lower jaw
  const jawPt = sampleSpine(spine, 46, 15);
  ctx.save();
  ctx.translate(jawPt.x, jawPt.y);
  ctx.rotate(whale.jawOpen * 0.45 + jawPt.tangentRad);
  ctx.fillStyle = xrayMode ? 'rgba(54, 92, 134, 0.55)' : '#25354c';
  ctx.beginPath();
  ctx.moveTo(0, -3);
  ctx.lineTo(54, -2);
  ctx.quadraticCurveTo(58, 4, 48, 7);
  ctx.lineTo(0, 8);
  ctx.closePath();
  ctx.fill();
  if (xrayMode) {
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.6)';
    ctx.lineWidth = rctx.zoomStroke(1.2);
    ctx.stroke();
  }

  if (whale.jawOpen > 0.12) {
    ctx.fillStyle = '#f8fafc';
    for (let t = 12; t <= 48; t += 7) {
      ctx.beginPath();
      ctx.moveTo(t, -2);
      ctx.lineTo(t + 2.2, -7);
      ctx.lineTo(t + 4.4, -2);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // Eye (peacefully closed curved lid during drift sleep)
  const eyePt = sampleSpine(spine, 48, 5);
  if (isSleeping) {
    ctx.strokeStyle = '#0d1524';
    ctx.lineWidth = rctx.zoomStroke(2.1);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(eyePt.x, eyePt.y, 4.2, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#0d1524';
    ctx.beginPath();
    ctx.arc(eyePt.x, eyePt.y, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(eyePt.x + 1.4, eyePt.y - 1.4, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Blowhole (front-left top of boxy nose)
  const blowPt = sampleSpine(spine, 98, -28);
  ctx.fillStyle = '#142033';
  ctx.beginPath();
  ctx.ellipse(blowPt.x, blowPt.y, 4.5, 2.2, -0.3 + blowPt.tangentRad, 0, Math.PI * 2);
  ctx.fill();

  // Near pectoral fin (lighter than far flipper, with subtle upper rim)
  const nearFinPt = sampleSpine(spine, 16, 17);
  ctx.save();
  ctx.translate(nearFinPt.x, nearFinPt.y);
  ctx.rotate(0.45 + finWag + nearFinPt.tangentRad);
  ctx.fillStyle = xrayMode ? 'rgba(66, 114, 158, 0.45)' : '#3d587c';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-8, 22, -24, 28);
  ctx.quadraticCurveTo(-28, 12, -12, -2);
  ctx.closePath();
  ctx.fill();
  if (xrayMode) {
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.55)';
    ctx.lineWidth = rctx.zoomStroke(1.2);
    ctx.stroke();
  } else if (rctx.xrayAlpha < 0.92) {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.34)';
    ctx.lineWidth = rctx.zoomStroke(1.1);
    ctx.stroke();
  }
  ctx.restore();

  if (!isSleeping && (whale.glideFactor ?? 0) > 0.35) {
    drawGlideSlipstream(ctx, rctx, 96, 36, whale.glideFactor!, time);
  }

  ctx.restore();

  if (rctx.xrayAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha = rctx.xrayAlpha;
    drawWhaleOrganLabels(ctx, rctx, whale, x, y, inspectZoom, spine);
    ctx.restore();
  }
}

/** Renders Elephant Seal X-Ray organs: vasoconstricted core blood flow, exhaled lungs, and 6-bpm heart. */
function drawSealOrgans(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  seal: HeroState,
  time: number,
  spine: DiverSpine
): void {
  const lungVol = seal.lungVolume ?? 0.38;
  const vaso = seal.vasoconstriction ?? 0;

  // 1. Peripheral Blood Flow (shifts from warm crimson -> icy cool blue when restricted!)
  const periphColor = rctx.lerpColor([239, 68, 98], [76, 175, 255], vaso);
  ctx.save();
  ctx.strokeStyle = periphColor;
  ctx.globalAlpha = 0.68;
  ctx.lineWidth = rctx.zoomStroke(2.6 - vaso * 1.1);
  ctx.beginPath();
  spineMoveTo(ctx, spine, 20, 6);
  spineLineTo(ctx, spine, 20, 6, 10, 22, 2);
  spineMoveTo(ctx, spine, -22, 4);
  spineLineTo(ctx, spine, -22, 4, -56, 2, 4);
  ctx.stroke();
  ctx.restore();

  // 2. Core Oxygen-Rich Blood Tank (Heart -> Brain & Spine stays vivid crimson!)
  const oxyAlpha = 0.4 + (seal.oxygen / 100) * 0.5;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(244, 63, 94, ${oxyAlpha * 0.24})`;
  ctx.lineWidth = rctx.zoomStroke(11);
  ctx.beginPath();
  spineMoveTo(ctx, spine, 45, -10);
  spineQuadTo(ctx, spine, 45, -10, 28, -4, 18, 4, 3);
  spineQuadTo(ctx, spine, 18, 4, -6, -2, -26, -3, 4);
  ctx.stroke();

  ctx.strokeStyle = `rgba(244, 63, 94, ${oxyAlpha})`;
  ctx.lineWidth = rctx.zoomStroke(5);
  ctx.beginPath();
  spineMoveTo(ctx, spine, 45, -10);
  spineQuadTo(ctx, spine, 45, -10, 28, -4, 18, 4, 3);
  spineQuadTo(ctx, spine, 18, 4, -6, -2, -26, -3, 4);
  ctx.stroke();

  // Brain highlight
  const brainPt = sampleSpine(spine, 44, -11);
  ctx.fillStyle = 'rgba(255, 130, 160, 0.88)';
  ctx.beginPath();
  ctx.ellipse(brainPt.x, brainPt.y, 8, 5.5, -0.1 + brainPt.tangentRad, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2.5 Myoglobin swimming-muscle O₂ battery (local propulsion store during vasoconstriction)
  const sealMyo0 = sampleSpine(spine, -46, -1);
  const sealMyo1 = sampleSpine(spine, -24, -10);
  const sealMyo2 = sampleSpine(spine, -4, -11);
  drawMyoglobinMuscleBand(ctx, rctx, seal.oxygen, 'seal', sealMyo0.x, sealMyo0.y, sealMyo1.x, sealMyo1.y, sealMyo2.x, sealMyo2.y, 4.8);

  // 3. Exhaled & Collapsing Lungs + rigid trachea air shunt
  const sealTrachA = sampleSpine(spine, 38, -8);
  const sealTrachB = sampleSpine(spine, 16, -4);
  drawTracheaAirShunt(ctx, rctx, lungVol, sealTrachA.x, sealTrachA.y, sealTrachB.x, sealTrachB.y);
  ctx.save();
  const breathPulse = lungVol > 0.5 ? Math.sin(time * 3.2) * 1.2 : 0;
  const lungH = Math.max(2.6, 11 * lungVol + breathPulse);
  const lungW = 16 + (1 - lungVol) * 2;
  const lungY = -4 + (1 - lungVol) * 4;
  const sealLungPt = sampleSpine(spine, 4, lungY);
  rctx.drawGlowSprite(ctx, sealLungPt.x, sealLungPt.y, lungW + 8, lungH + 7, 'lung_pink', 255, 118, 152, 0.35);
  ctx.fillStyle = 'rgba(255, 146, 176, 0.85)';
  ctx.beginPath();
  ctx.ellipse(sealLungPt.x, sealLungPt.y, lungW, lungH, -0.08 + sealLungPt.tangentRad, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 228, 236, 0.9)';
  ctx.lineWidth = rctx.zoomStroke(1.2);
  ctx.stroke();
  ctx.restore();

  // 4. Hinged Ribcage flexing inward
  ctx.save();
  ctx.strokeStyle = 'rgba(226, 244, 255, 0.58)';
  ctx.lineWidth = rctx.zoomStroke(1.4);
  const ribFlex = (1 - lungVol) * 4.5;
  for (let r = 0; r < 5; r++) {
    const rx = -10 + r * 6.5;
    ctx.beginPath();
    spineMoveTo(ctx, spine, rx, -15 + ribFlex * 0.35);
    spineQuadTo(ctx, spine, rx, -15 + ribFlex * 0.35, rx - 2, 0, rx + 1, 12 - ribFlex, 3);
    ctx.stroke();
  }
  ctx.restore();

  // 5. Live Beating Heart (drops from 100 bpm -> 6–8 bpm!)
  ctx.save();
  const beatPulse = Math.pow(Math.max(0, Math.sin(seal.heartPhase || 0)), 6);
  const hScale = 1 + beatPulse * 0.38;
  const sealHeartPt = sampleSpine(spine, 22, 6);
  ctx.translate(sealHeartPt.x, sealHeartPt.y);
  ctx.scale(hScale, hScale);
  rctx.drawGlowSprite(ctx, 0, -0.5, 13 + beatPulse * 6, 13 + beatPulse * 6, 'heart_red', 255, 59, 92, 0.5 + beatPulse * 0.25);
  ctx.fillStyle = '#ff3b5c';
  ctx.beginPath();
  ctx.moveTo(0, 4.5);
  ctx.bezierCurveTo(-6, 1, -6, -5.5, 0, -2.5);
  ctx.bezierCurveTo(6, -5.5, 6, 1, 0, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Computes and renders upright X-Ray physiology labels for the Southern Elephant Seal. */
function drawSealOrganLabels(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  seal: HeroState,
  sx: number,
  sy: number,
  inspectZoom = 1,
  spine?: DiverSpine | null
): void {
  const lungPct = Math.round((seal.lungVolume ?? 0.38) * 100);
  const coreOnly = (seal.vasoconstriction ?? 0) > 0.55;
  const myo = computeMyoglobinState(seal.oxygen, 'seal');
  const labels = [
    {
      organ: projectDiverPoint(seal, sx, sy, 44, -11, spine),
      slot: { x: sx + 108, y: sy - 58 },
      text: coreOnly ? 'Blood: Core Only' : 'Blood: Full Flow',
      color: coreOnly ? '#5ce1ff' : '#fb7185',
    },
    {
      organ: projectDiverPoint(seal, sx, sy, 4, -4, spine),
      slot: { x: sx - 96, y: sy - 58 },
      text: `Lungs ${lungPct}%${lungPct <= 20 ? ' • N₂ Limited' : ''}`,
      color: '#ff9ab6',
    },
    {
      organ: projectDiverPoint(seal, sx, sy, -24, -10, spine),
      slot: { x: sx - 104, y: sy + 68 },
      text: myo.pillText,
      color: myo.strokeColor,
    },
    {
      organ: projectDiverPoint(seal, sx, sy, 22, 6, spine),
      slot: { x: sx + 108, y: sy + 68 },
      text: `♥ ${Math.round(seal.bpm)} bpm`,
      color: '#ff5c7c',
    },
  ];
  renderLabelPills(ctx, rctx, labels, inspectZoom, sx, sy);
}

/** Renders the Bull Southern Elephant Seal, proboscis, beaded whiskers, flippers, and optional X-Ray organs. */
export function drawElephantSeal(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  seal: HeroState,
  x: number,
  y: number,
  time: number,
  _xrayMode: boolean,
  isSleeping: boolean,
  inspectZoom = 1
): void {
  const xa = rctx.xrayAlpha;
  const skinAlpha = Math.max(0.26, 1 - 0.74 * xa);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(seal.angle);
  if (seal.facing < 0) ctx.scale(-1, 1);
  if (seal.upsideDown) ctx.scale(1, -1);

  const effort = isSleeping || seal.swimFreq === 0 ? 0 : Math.max(0, 1 - (seal.glideFactor ?? 0));
  const phase = seal.swimPhase ?? time * seal.swimFreq;
  const kick = Math.sin(phase) * 12 * effort;
  const finBob = 0.06 + (Math.sin(phase + 1.0) * 0.14 - 0.06) * effort;
  const scale = seal.scale || 1;
  const bankRad = computeDiveTurnBankRad(rctx.turnRateRad ?? 0, effort);
  const spine = buildDiverSpine('seal', phase, effort, rctx.turnRateRad ?? 0, isSleeping);
  const rollRad = (isSleeping && seal.upsideDown ? Math.sin(time * 1.45) * 0.45 : 0) + bankRad;
  const roll = computeRollForeshortening(rollRad);
  ctx.scale(scale, scale * roll.scaleY);

  const traceBody = (): void => {
    ctx.beginPath();
    spineMoveTo(ctx, spine, 61, -11);
    // Adult bull overhanging inflatable proboscis arching over the upper lip
    spineCubicTo(ctx, spine, 61, -11, 75, -21, 90, -18, 93, -5, 5);
    spineQuadTo(ctx, spine, 93, -5, 93, 6, 81, 8, 3);
    spineQuadTo(ctx, spine, 81, 8, 74, 8, 70, 9, 2);
    spineQuadTo(ctx, spine, 70, 9, 55, 14, 34, 22, 4);
    spineQuadTo(ctx, spine, 34, 22, -8, 30, -56, 9, 6);
    spineLineTo(ctx, spine, -56, 9, -56, -9, 2);
    spineQuadTo(ctx, spine, -56, -9, -10, -28, 32, -22, 6);
    spineQuadTo(ctx, spine, 32, -22, 48, -20, 61, -11, 4);
    ctx.closePath();
  };

  if (seal.depth > 220) {
    rctx.drawGlowSprite(
      ctx,
      8,
      0,
      96,
      46,
      xa > 0.3 ? 'hero_xray' : 'hero_seal',
      xa > 0.3 ? 92 : 130,
      xa > 0.3 ? 232 : 210,
      255,
      xa > 0.3 ? 0.36 : 0.28
    );
  }

  // Far darkened pectoral flipper behind body
  const sealFarFinPt = sampleSpine(spine, 20, 14);
  ctx.save();
  ctx.globalAlpha *= skinAlpha * 0.85;
  ctx.translate(sealFarFinPt.x, sealFarFinPt.y);
  ctx.rotate(0.56 + finBob * 0.72 + sealFarFinPt.tangentRad);
  ctx.fillStyle = '#3a3128';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-4, 16, -15, 20);
  ctx.quadraticCurveTo(-18, 9, -7, -2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Rear twin overlapping scalloped pinniped hind flippers (side-to-side propulsion)
  const hipAnchor = sampleSpine(spine, -54, 1);
  ctx.save();
  ctx.translate(hipAnchor.x, hipAnchor.y);
  ctx.rotate(hipAnchor.tangentRad);
  const farKick = -kick * 0.42;
  const nearKick = kick * 0.78;
  const traceFlipper = (k: number, topY: number, botY: number, tipX: number): void => {
    ctx.beginPath();
    ctx.moveTo(2, topY * 0.38);
    ctx.quadraticCurveTo(-14, topY * 0.78 + k * 0.45, tipX, topY + k);
    // 3-lobe scalloped pinniped trailing edge
    ctx.quadraticCurveTo(tipX + 6, topY * 0.4 + k * 0.7, tipX + 3, (topY + botY) * 0.5 + k * 0.65);
    ctx.quadraticCurveTo(tipX + 6, botY * 0.4 + k * 0.7, tipX + 1, botY + k);
    ctx.quadraticCurveTo(-14, botY * 0.78 + k * 0.45, 2, botY * 0.38);
  };
  ctx.save();
  ctx.globalAlpha *= skinAlpha;
  // Far darker hind flipper
  ctx.fillStyle = '#382f27';
  traceFlipper(farKick, -12, 4, -34);
  ctx.closePath();
  ctx.fill();

  // Near shaded hind flipper
  const hindGrad = rctx.getCachedGradient('seal_hind_25d', () => {
    const g = ctx.createLinearGradient(-38, -10, -2, 16);
    g.addColorStop(0, '#463a30');
    g.addColorStop(0.55, '#786759');
    g.addColorStop(1, '#3d332a');
    return g;
  });
  ctx.fillStyle = hindGrad;
  traceFlipper(nearKick, -6, 14, -38);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(218, 202, 182, 0.34)';
  ctx.lineWidth = rctx.zoomStroke(0.95);
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.quadraticCurveTo(-16, -6 + nearKick * 0.45, -38, -6 + nearKick);
  ctx.stroke();
  ctx.restore();
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.strokeStyle = 'rgba(130, 224, 255, 0.55)';
    ctx.lineWidth = rctx.zoomStroke(1.3);
    traceFlipper(nearKick, -6, 14, -38);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Plump bull elephant seal body & bulbous proboscis nose (cylindrical 2.5D shading)
  ctx.save();
  ctx.globalAlpha *= skinAlpha;
  const bodyGrad = rctx.getCachedGradient('seal_body_25d', () => {
    const g = ctx.createLinearGradient(0, -28, 0, 28);
    g.addColorStop(0, '#4a3e33');
    g.addColorStop(0.35, '#96836f');
    g.addColorStop(0.72, '#6e5f50');
    g.addColorStop(1, '#3c3229');
    return g;
  });
  ctx.fillStyle = bodyGrad;
  traceBody();
  ctx.fill();

  // Local-space dappled wet-hide texture + sunlit Voronoi caustics inside clipped torso
  if (xa < 0.92) {
    const grain = getSkinGrainPattern(ctx, 'pinniped');
    const hasCaustics = seal.depth < 65;
    if (grain || hasCaustics) {
      ctx.save();
      traceBody();
      ctx.clip();
      if (grain) {
        const wetBoost = seal.depth < 80 ? 0.24 : 0.14;
        ctx.globalAlpha *= wetBoost;
        ctx.fillStyle = grain;
        ctx.fillRect(-60, -32, 158, 66);
      }
      if (hasCaustics) {
        const causticAlpha = Math.max(0, 1 - seal.depth / 65) * 0.34;
        if (causticAlpha > 0.02) {
          drawDorsalCaustics(ctx, time, -56, 93, -28, 4, causticAlpha, rctx.zoomStroke(2.0));
        }
      }
      ctx.restore();
    }
  }

  // Subtle bioluminescent bounce from nearby glowing deep-sea prey (> 220 m)
  if ((rctx.biolumBounce ?? 0) > 0.04 && xa < 0.85) {
    ctx.save();
    ctx.globalAlpha *= (rctx.biolumBounce ?? 0) * 0.24;
    ctx.fillStyle = 'rgba(94, 234, 212, 0.72)';
    ctx.beginPath();
    ctx.ellipse(8, rctx.biolumFromBelow ? 15 : -14, 48, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Warm pale belly bounce highlight
  const sealBellyPt = sampleSpine(spine, -6, 14);
  ctx.fillStyle = 'rgba(232, 218, 198, 0.2)';
  ctx.beginPath();
  ctx.ellipse(sealBellyPt.x, sealBellyPt.y, 38, 9, 0.04 + sealBellyPt.tangentRad, 0, Math.PI * 2);
  ctx.fill();

  // Subtle curved bull neck combat scars
  ctx.strokeStyle = 'rgba(224, 206, 186, 0.28)';
  ctx.lineWidth = rctx.zoomStroke(1.0);
  ctx.lineCap = 'round';
  for (let sIdx = 0; sIdx < 3; sIdx++) {
    const sx = 24 + sIdx * 9;
    ctx.beginPath();
    spineMoveTo(ctx, spine, sx, -12);
    spineQuadTo(ctx, spine, sx, -12, sx + 4, -2, sx - 2, 7, 3);
    ctx.stroke();
  }

  // Dorsal & bull proboscis contour + nostril crease
  ctx.strokeStyle = 'rgba(42, 33, 25, 0.55)';
  ctx.lineWidth = rctx.zoomStroke(1.3);
  ctx.lineCap = 'round';
  ctx.beginPath();
  spineMoveTo(ctx, spine, 69, 4);
  spineQuadTo(ctx, spine, 69, 4, 75, 5, 81, 3, 2);
  ctx.stroke();
  ctx.strokeStyle =
    seal.depth < 120
      ? `rgba(218, 242, 255, ${(computePitchRimAlpha(seal.angle, seal.depth) * 0.88).toFixed(2)})`
      : `rgba(218, 198, 175, ${(computePitchRimAlpha(seal.angle, seal.depth) * 0.75).toFixed(2)})`;
  ctx.lineWidth = rctx.zoomStroke(1.5);
  ctx.beginPath();
  spineMoveTo(ctx, spine, -40, -14);
  spineQuadTo(ctx, spine, -40, -14, -10, -27, 32, -21, 5);
  spineQuadTo(ctx, spine, 32, -21, 52, -19, 64, -12, 3);
  spineCubicTo(ctx, spine, 64, -12, 75, -20, 88, -17, 91, -7, 4);
  ctx.stroke();

  if (seal.jawOpen > 0.08) {
    const sealJawPt = sampleSpine(spine, 48, 8);
    ctx.save();
    ctx.translate(sealJawPt.x, sealJawPt.y);
    ctx.rotate(seal.jawOpen * 0.42 + sealJawPt.tangentRad);
    ctx.fillStyle = '#5b4e42';
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(22, 0);
    ctx.quadraticCurveTo(22, 6, 0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const sealEyePt = sampleSpine(spine, 49, -6);
  if (isSleeping) {
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = rctx.zoomStroke(2.2);
    ctx.beginPath();
    ctx.arc(sealEyePt.x, sealEyePt.y, 4.5, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(sealEyePt.x, sealEyePt.y, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a5f3fc';
    ctx.beginPath();
    ctx.arc(sealEyePt.x + 1.8, sealEyePt.y - 1.8, 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ultra-sensitive bumpy whiskers (vibrissae) with wake-sensing glow!
  const wGlow = seal.whiskerGlow || 0;
  if (wGlow > 0.1) {
    const wGlowPt = sampleSpine(spine, 74, 8);
    rctx.drawGlowSprite(ctx, wGlowPt.x, wGlowPt.y, 20, 14, 'cyan_glow', 56, 232, 255, wGlow * 0.45);
  }
  ctx.strokeStyle = wGlow > 0.1 ? `rgba(94, 242, 255, ${0.45 + wGlow * 0.55})` : 'rgba(236, 244, 255, 0.68)';
  ctx.lineWidth = rctx.zoomStroke(wGlow > 0.1 ? 1.8 : 1.1);
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    spineMoveTo(ctx, spine, 64, 3 + i * 2.5);
    spineQuadTo(ctx, spine, 64, 3 + i * 2.5, 78, 7 + i * 5, 86, 12 + i * 6, 3);
    ctx.stroke();
  }

  // Near lit pectoral flipper with highlight rim
  const sealNearFinPt = sampleSpine(spine, 16, 15);
  ctx.save();
  ctx.translate(sealNearFinPt.x, sealNearFinPt.y);
  ctx.rotate(0.45 + finBob + sealNearFinPt.tangentRad);
  const nearFinGrad = ctx.createLinearGradient(0, 0, -16, 22);
  nearFinGrad.addColorStop(0, '#786858');
  nearFinGrad.addColorStop(1, '#4a3e33');
  ctx.fillStyle = nearFinGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-4, 18, -16, 22);
  ctx.quadraticCurveTo(-20, 10, -8, -2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(218, 202, 182, 0.36)';
  ctx.lineWidth = rctx.zoomStroke(0.95);
  ctx.stroke();
  ctx.restore();

  ctx.restore();

  // Layer 1: Radiographic Glass Shell + Subsurface Fresnel + Soft Halo + Frosted-Glass Bloom + Organs
  if (xa > 0.02) {
    const isMobile = rctx.width <= 640;
    const bloomThorax = sampleSpine(spine, 26, -4);
    const bloomLumbar = sampleSpine(spine, -24, -3);
    const sealGlassGrad = rctx.getCachedGradient('seal_xray_glass_25d', () => {
      const g = ctx.createLinearGradient(0, -28, 0, 26);
      g.addColorStop(0, 'rgba(138, 228, 255, 0.44)');
      g.addColorStop(0.28, 'rgba(54, 148, 204, 0.28)');
      g.addColorStop(0.66, 'rgba(18, 56, 98, 0.34)');
      g.addColorStop(1, 'rgba(8, 22, 46, 0.54)');
      return g;
    });
    ctx.save();
    ctx.globalAlpha *= xa;
    // Wide soft outer halo behind crisp rim contour (zero shadowBlur)
    ctx.strokeStyle = 'rgba(110, 224, 255, 0.20)';
    ctx.lineWidth = rctx.zoomStroke(7.5);
    traceBody();
    ctx.stroke();
    // Sculptural frosted-glass body fill + luminous cyan edge
    ctx.fillStyle = sealGlassGrad;
    ctx.strokeStyle = 'rgba(168, 242, 255, 0.90)';
    ctx.lineWidth = rctx.zoomStroke(2.1);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    drawXrayGlassBloom(
      ctx,
      bloomThorax.x,
      bloomThorax.y,
      44,
      18,
      bloomLumbar.x,
      bloomLumbar.y,
      32,
      13,
      xa,
      isMobile,
      bloomThorax.tangentRad,
      bloomLumbar.tangentRad
    );

    ctx.save();
    ctx.globalAlpha *= xa;
    drawSealOrgans(ctx, rctx, seal, time, spine);
    ctx.restore();
  }

  if (!isSleeping && (seal.glideFactor ?? 0) > 0.35) {
    drawGlideSlipstream(ctx, rctx, 68, 28, seal.glideFactor!, time);
  }

  ctx.restore();

  if (xa > 0.05) {
    ctx.save();
    ctx.globalAlpha = xa;
    drawSealOrganLabels(ctx, rctx, seal, x, y, inspectZoom, spine);
    ctx.restore();
  }
}

/** Renders Weddell Seal X-Ray organs: contracting Spleen O₂ Turbo, exhaled lungs, and bradycardia heart. */
function drawWeddellOrgans(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  seal: HeroState,
  time: number,
  spine: DiverSpine
): void {
  const lungVol = seal.lungVolume ?? 0.4;
  const spleenC = seal.spleenContraction ?? 0;

  // 1. Dorsal aorta carrying oxygen-rich red blood cells from spleen -> heart -> brain
  const wMyo0 = sampleSpine(spine, -46, -1);
  const wMyo1 = sampleSpine(spine, -24, -9);
  const wMyo2 = sampleSpine(spine, -4, -10);
  drawMyoglobinMuscleBand(ctx, rctx, seal.oxygen, 'weddell', wMyo0.x, wMyo0.y, wMyo1.x, wMyo1.y, wMyo2.x, wMyo2.y, 5.2);
  ctx.save();
  ctx.strokeStyle = `rgba(255, 92, 118, ${0.45 + spleenC * 0.45})`;
  ctx.lineWidth = rctx.zoomStroke(3.2 + spleenC * 1.4);
  ctx.lineCap = 'round';
  ctx.beginPath();
  spineMoveTo(ctx, spine, -22, 1);
  spineQuadTo(ctx, spine, -22, 1, 6, -9, 46, -4, 4);
  ctx.stroke();

  if (spleenC > 0.12) {
    for (let i = 0; i < 4; i++) {
      const t = (time * 0.95 + i * 0.25) % 1;
      const px = rctx.lerp(-20, 42, t);
      const py = -5 * Math.sin(t * Math.PI);
      const rbcPt = sampleSpine(spine, px, py);
      ctx.fillStyle = `rgba(255, 214, 110, ${0.45 + spleenC * 0.5})`;
      ctx.beginPath();
      ctx.arc(rbcPt.x, rbcPt.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 2. Contracting Spleen ("Spleen Turbo" — visibly shrinks as it squeezes RBCs out!)
  ctx.save();
  const spleenRx = rctx.lerp(12.5, 6.8, spleenC);
  const spleenRy = rctx.lerp(6.8, 3.8, spleenC);
  const spleenGlow = 0.55 + spleenC * 0.45;
  const spleenPt = sampleSpine(spine, -22, 2);
  if (spleenC > 0.3) {
    rctx.drawGlowSprite(ctx, spleenPt.x, spleenPt.y, spleenRx + 10, spleenRy + 8, 'spleen_amber', 255, 168, 76, 0.42 + spleenC * 0.25);
  } else {
    rctx.drawGlowSprite(ctx, spleenPt.x, spleenPt.y, spleenRx + 8, spleenRy + 7, 'spleen_red', 239, 68, 98, 0.35);
  }
  ctx.fillStyle = rctx.lerpColor([192, 48, 76], [255, 148, 76], spleenC);
  ctx.globalAlpha = spleenGlow;
  ctx.beginPath();
  ctx.ellipse(spleenPt.x, spleenPt.y, spleenRx, spleenRy, -0.2 + spleenPt.tangentRad, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 224, 150, 0.75)';
  ctx.lineWidth = rctx.zoomStroke(1.2);
  ctx.stroke();
  ctx.restore();

  // 3. Collapsible Lungs + rigid trachea air shunt
  const wTrachA = sampleSpine(spine, 38, -6);
  const wTrachB = sampleSpine(spine, 17, -2);
  drawTracheaAirShunt(ctx, rctx, lungVol, wTrachA.x, wTrachA.y, wTrachB.x, wTrachB.y);
  ctx.save();
  const lungH = Math.max(2.6, 10.5 * lungVol);
  const wLungPt = sampleSpine(spine, 5, -2);
  ctx.fillStyle = `rgba(248, 165, 194, ${0.4 + lungVol * 0.35})`;
  ctx.strokeStyle = 'rgba(255, 215, 232, 0.78)';
  ctx.lineWidth = rctx.zoomStroke(1.25);
  ctx.beginPath();
  ctx.ellipse(wLungPt.x, wLungPt.y, 16, lungH, -0.05 + wLungPt.tangentRad, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 4. Beating Heart (75 bpm -> 12–14 bpm bradycardia)
  ctx.save();
  const beat = Math.pow(Math.max(0, Math.sin(seal.heartPhase || 0)), 4);
  const hScale = 1 + beat * 0.28;
  const wHeartPt = sampleSpine(spine, 22, 5);
  ctx.translate(wHeartPt.x, wHeartPt.y);
  ctx.scale(hScale, hScale);
  rctx.drawGlowSprite(ctx, 0, -0.5, 12 + beat * 5, 12 + beat * 5, 'heart_red', 255, 59, 92, 0.48 + beat * 0.24);
  ctx.fillStyle = '#ff3b5c';
  ctx.beginPath();
  ctx.moveTo(0, 4.2);
  ctx.bezierCurveTo(-6, 0, -6.5, -5.2, -2.2, -5.2);
  ctx.bezierCurveTo(-0.4, -5.2, 0, -3.2, 0, -2.2);
  ctx.bezierCurveTo(0, -3.2, 0.4, -5.2, 2.2, -5.2);
  ctx.bezierCurveTo(6.5, -5.2, 6, 0, 0, 4.2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 5. Flexible Ribcage arcs
  ctx.save();
  ctx.strokeStyle = 'rgba(220, 245, 255, 0.42)';
  ctx.lineWidth = rctx.zoomStroke(1.15);
  for (let i = 0; i < 6; i++) {
    const rx = -8 + i * 5.2;
    const ribH = Math.max(4, 11.5 * (0.36 + 0.64 * lungVol));
    ctx.beginPath();
    spineMoveTo(ctx, spine, rx, -ribH);
    spineQuadTo(ctx, spine, rx, -ribH, rx + 2, 0, rx - 1, ribH * 0.78, 3);
    ctx.stroke();
  }
  ctx.restore();
}

/** Computes and renders upright X-Ray physiology labels for the Weddell Seal. */
function drawWeddellOrganLabels(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  seal: HeroState,
  x: number,
  y: number,
  inspectZoom = 1,
  spine?: DiverSpine | null
): void {
  const lungPct = Math.round((seal.lungVolume ?? 0.4) * 100);
  const spleenPct = Math.round((seal.spleenContraction ?? 0) * 100);
  const bpm = Math.round(seal.bpm);

  const spleenPt = projectDiverPoint(seal, x, y, -22, 2, spine);
  const lungPt = projectDiverPoint(seal, x, y, 5, -2, spine);
  const heartPt = projectDiverPoint(seal, x, y, 22, 5, spine);

  const spleenText =
    spleenPct >= 45
      ? `Spleen Turbo (${spleenPct}% • +O₂ Surge)`
      : 'Spleen Reserve (Ready)';
  const lungText =
    lungPct <= 22 ? `Lungs ${lungPct}% • N₂ Limited` : `Lungs ${lungPct}% (Exhaled)`;
  const myo = computeMyoglobinState(seal.oxygen, 'weddell');
  const myoPt = projectDiverPoint(seal, x, y, -24, -9, spine);

  renderLabelPills(
    ctx,
    rctx,
    [
      {
        organ: spleenPt,
        slot: { x: x - 92, y: y - 54 },
        text: spleenText,
        color: spleenPct >= 45 ? '#f5b942' : '#ff8fa3',
      },
      {
        organ: lungPt,
        slot: { x: x + 82, y: y - 54 },
        text: lungText,
        color: '#f8a5c2',
      },
      {
        organ: myoPt,
        slot: { x: x - 102, y: y + 66 },
        text: myo.pillText,
        color: myo.strokeColor,
      },
      {
        organ: heartPt,
        slot: { x: x + 104, y: y + 66 },
        text: `♥ ${bpm} bpm`,
        color: '#ff6b81',
      },
    ],
    inspectZoom,
    x,
    y
  );
}

/** Renders the Weddell Seal (Leptonychotes weddellii) with mottled silver coat, X-Ray Spleen Turbo, and sci-fi trill rings. */
export function drawWeddellSeal(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  seal: HeroState,
  x: number,
  y: number,
  time: number,
  _xrayMode = true,
  isSleeping = false,
  inspectZoom = 1
): void {
  const xa = rctx.xrayAlpha;
  const skinAlpha = Math.max(0.26, 1 - 0.74 * xa);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(seal.angle);
  if (seal.facing < 0) ctx.scale(-1, 1);
  if (seal.upsideDown) ctx.scale(1, -1);

  const scale = seal.scale || 1;
  const effort = isSleeping || seal.swimFreq === 0 ? 0 : Math.max(0, 1 - (seal.glideFactor ?? 0));
  const phase = seal.swimPhase ?? time * seal.swimFreq;
  const rollRad = seal.upsideDown ? Math.sin(time * 1.6) * 0.38 : Math.sin(phase) * 0.08 * effort;
  const roll = computeRollForeshortening(rollRad);
  ctx.scale(scale, scale * roll.scaleY);

  const swim = Math.sin(phase) * 10 * effort;
  const finBob = 0.04 + (Math.sin(phase + 1.1) * 0.14 - 0.04) * effort;
  const spine = buildDiverSpine('weddell', phase, effort, rctx.turnRateRad ?? 0, isSleeping);

  const traceBody = (): void => {
    ctx.beginPath();
    spineMoveTo(ctx, spine, -58, -4);
    spineCubicTo(ctx, spine, -58, -4, -40, -18, -8, -24, 24, -19, 6);
    spineCubicTo(ctx, spine, 24, -19, 42, -16, 56, -13, 64, -7, 4);
    spineQuadTo(ctx, spine, 64, -7, 72, -2, 70, 5, 3);
    spineQuadTo(ctx, spine, 70, 5, 64, 11, 52, 12, 3);
    spineCubicTo(ctx, spine, 52, 12, 32, 20, -2, 23, -34, 15, 6);
    spineQuadTo(ctx, spine, -34, 15, -50, 10, -58, 5, 4);
    ctx.closePath();
  };

  if (seal.depth > 180) {
    rctx.drawGlowSprite(
      ctx,
      4,
      0,
      86,
      42,
      xa > 0.3 ? 'hero_xray' : 'hero_seal',
      xa > 0.3 ? 92 : 130,
      xa > 0.3 ? 232 : 214,
      255,
      xa > 0.3 ? 0.34 : 0.28
    );
  }

  // Far darkened pectoral flipper behind body
  const wFarFinPt = sampleSpine(spine, 21, 12);
  ctx.save();
  ctx.globalAlpha *= skinAlpha * 0.85;
  ctx.translate(wFarFinPt.x, wFarFinPt.y);
  ctx.rotate(0.52 + finBob * 0.72 + wFarFinPt.tangentRad);
  ctx.fillStyle = '#293440';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-4, 14, -14, 18);
  ctx.quadraticCurveTo(-16, 8, -6, -2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Twin overlapping lobed pinniped hind flippers (no closed base seam across tail root)
  const wHipAnchor = sampleSpine(spine, -55, 1);
  ctx.save();
  ctx.translate(wHipAnchor.x, wHipAnchor.y);
  ctx.rotate(wHipAnchor.tangentRad);
  const farSwim = -swim * 0.011;
  const nearSwim = swim * 0.017;
  const traceWeddellPaddle = (topY: number, botY: number, tipX: number): void => {
    ctx.beginPath();
    ctx.moveTo(3, topY * 0.48);
    ctx.quadraticCurveTo(-13, topY * 0.85, tipX, topY);
    ctx.quadraticCurveTo(tipX + 5, topY * 0.35, tipX + 2, (topY + botY) * 0.5);
    ctx.quadraticCurveTo(tipX + 5, botY * 0.35, tipX + 1, botY);
    ctx.quadraticCurveTo(-13, botY * 0.85, 3, botY * 0.48);
  };
  ctx.save();
  ctx.globalAlpha *= skinAlpha;
  // Far darker hind paddle
  ctx.save();
  ctx.rotate(farSwim);
  ctx.fillStyle = '#252f3a';
  traceWeddellPaddle(-11, 4, -29);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Near shaded hind paddle
  ctx.rotate(nearSwim);
  const hindGrad = rctx.getCachedGradient('weddell_hind_25d', () => {
    const g = ctx.createLinearGradient(-32, -9, 0, 13);
    g.addColorStop(0, '#32404f');
    g.addColorStop(0.55, '#5b6f84');
    g.addColorStop(1, '#2b3642');
    return g;
  });
  ctx.fillStyle = hindGrad;
  traceWeddellPaddle(-6, 12, -32);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(203, 224, 242, 0.34)';
  ctx.lineWidth = rctx.zoomStroke(0.95);
  ctx.beginPath();
  ctx.moveTo(1, -2.5);
  ctx.quadraticCurveTo(-14, -6.5, -32, -6);
  ctx.stroke();
  ctx.restore();
  if (xa > 0.02) {
    ctx.save();
    ctx.rotate(nearSwim);
    ctx.globalAlpha *= xa;
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.6)';
    ctx.lineWidth = rctx.zoomStroke(1.25);
    // Open silhouette path so X-Ray never paints a cyan ring/bar across the tail base
    traceWeddellPaddle(-6, 12, -32);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Natural cylindrical torso, caustics, mottles, whiskers, and near flipper
  ctx.save();
  ctx.globalAlpha *= skinAlpha;
  const bodyGrad = rctx.getCachedGradient('weddell_body_25d', () => {
    const g = ctx.createLinearGradient(0, -24, 0, 23);
    g.addColorStop(0, '#2a3644');
    g.addColorStop(0.36, '#5c7084');
    g.addColorStop(0.72, '#9ab0c4');
    g.addColorStop(1, '#d0dfe9');
    return g;
  });
  ctx.fillStyle = bodyGrad;
  traceBody();
  ctx.fill();

  // Sunlit under-ice breathing-hole dorsal caustics (0-65 m)
  if (seal.depth < 65 && xa < 0.92) {
    const causticAlpha = Math.max(0, 1 - seal.depth / 65) * 0.34;
    if (causticAlpha > 0.02) {
      ctx.save();
      traceBody();
      ctx.clip();
      drawDorsalCaustics(ctx, time, -58, 70, -24, 4, causticAlpha, rctx.zoomStroke(1.9));
      ctx.restore();
    }
  }

  // Body-wrapping silver mottled spots following torso curvature
  const spots: ReadonlyArray<readonly [number, number, number, number, number]> = [
    [-26, -7, 6, 3.0, -0.22],
    [-10, -11, 7, 3.4, -0.08],
    [8, -8, 6.5, 3.1, 0.05],
    [24, -5, 5.5, 2.7, 0.14],
    [-18, 6, 6, 2.8, -0.12],
    [2, 8, 7, 3.0, 0.0],
    [18, 7, 5.5, 2.5, 0.12],
  ];
  for (const [sx, sy, rx, ry, rot] of spots) {
    const sp = sampleSpine(spine, sx, sy);
    ctx.fillStyle = 'rgba(232, 245, 255, 0.44)';
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y, rx, ry, rot + sp.tangentRad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dorsal & cat-like head crown rim light
  ctx.strokeStyle = seal.depth < 120 ? 'rgba(210, 246, 255, 0.56)' : 'rgba(148, 218, 252, 0.34)';
  ctx.lineWidth = rctx.zoomStroke(1.5);
  ctx.lineCap = 'round';
  ctx.beginPath();
  spineMoveTo(ctx, spine, -42, -14);
  spineCubicTo(ctx, spine, -42, -14, -12, -23, 24, -19, 63, -7, 6);
  ctx.stroke();

  if (seal.jawOpen > 0.08) {
    const wJawPt = sampleSpine(spine, 63, 7);
    ctx.fillStyle = '#5a2232';
    ctx.beginPath();
    ctx.ellipse(wJawPt.x, wJawPt.y, 6, 3.8 * seal.jawOpen, 0.15 + wJawPt.tangentRad, 0, Math.PI * 2);
    ctx.fill();
    const t0 = sampleSpine(spine, 65, 4.2);
    const t1 = sampleSpine(spine, 67.2, 7.6);
    const t2 = sampleSpine(spine, 63.4, 5.2);
    ctx.fillStyle = '#f8fbff';
    ctx.beginPath();
    ctx.moveTo(t0.x, t0.y);
    ctx.lineTo(t1.x, t1.y);
    ctx.lineTo(t2.x, t2.y);
    ctx.closePath();
    ctx.fill();
  }

  const wEyePt = sampleSpine(spine, 55, -2.5);
  if (isSleeping) {
    ctx.strokeStyle = 'rgba(224, 246, 255, 0.85)';
    ctx.lineWidth = rctx.zoomStroke(1.9);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(wEyePt.x, wEyePt.y, 4, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#080e1a';
    ctx.beginPath();
    ctx.arc(wEyePt.x, wEyePt.y, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(wEyePt.x + 1.4, wEyePt.y - 1.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(218, 242, 255, 0.62)';
  ctx.lineWidth = rctx.zoomStroke(1.05);
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    spineMoveTo(ctx, spine, 64, 2 + i * 2);
    spineQuadTo(ctx, spine, 64, 2 + i * 2, 74, 4 + i * 3.8, 81, 8 + i * 4.6, 3);
    ctx.stroke();
  }

  // Near lit pectoral flipper with highlight edge
  const wNearFinPt = sampleSpine(spine, 18, 13);
  ctx.save();
  ctx.translate(wNearFinPt.x, wNearFinPt.y);
  ctx.rotate(0.42 + finBob + wNearFinPt.tangentRad);
  const nearFinGrad = ctx.createLinearGradient(0, 0, -15, 20);
  nearFinGrad.addColorStop(0, '#5a6d80');
  nearFinGrad.addColorStop(1, '#364452');
  ctx.fillStyle = nearFinGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-4, 16, -15, 20);
  ctx.quadraticCurveTo(-18, 9, -7, -2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(203, 224, 242, 0.40)';
  ctx.lineWidth = rctx.zoomStroke(0.95);
  ctx.stroke();
  ctx.restore();

  ctx.restore();

  // Layer 1: Radiographic Glass Shell + Cyan Rim + Organs
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.fillStyle = 'rgba(14, 52, 92, 0.26)';
    ctx.strokeStyle = 'rgba(146, 234, 255, 0.8)';
    ctx.lineWidth = rctx.zoomStroke(1.85);
    traceBody();
    ctx.fill();
    ctx.stroke();
    drawWeddellOrgans(ctx, rctx, seal, time, spine);
    ctx.restore();
  }

  const trill = seal.trillGlow ?? 0;
  if (trill > 0.04) {
    const trillPt = sampleSpine(spine, 54, 4);
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const r = 14 + i * 11 + (1 - trill) * 18;
      ctx.strokeStyle = `rgba(182, 162, 255, ${trill * (0.65 - i * 0.18)})`;
      ctx.lineWidth = rctx.zoomStroke(1.7);
      ctx.beginPath();
      ctx.arc(trillPt.x, trillPt.y, r, -0.7, 0.7);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (!isSleeping && (seal.glideFactor ?? 0) > 0.35) {
    drawGlideSlipstream(ctx, rctx, 64, 23, seal.glideFactor!, time);
  }

  ctx.restore();

  if (xa > 0.05) {
    ctx.save();
    ctx.globalAlpha = xa;
    drawWeddellOrganLabels(ctx, rctx, seal, x, y, inspectZoom, spine);
    ctx.restore();
  }
}

/** Renders Arctic Narwhal X-Ray organs: 10-million-nerve sensory tusk pulse, melon sonar lens, lungs, and heart. */
function drawNarwhalOrgans(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  whale: HeroState,
  isSleeping: boolean,
  spine: DiverSpine
): void {
  const lungVol = whale.lungVolume ?? 1;

  // 1. High-myoglobin crimson dorsal muscle band
  const oxyAlpha = 0.26 + (whale.oxygen / 100) * 0.48;
  ctx.save();
  ctx.strokeStyle = `rgba(239, 68, 98, ${oxyAlpha})`;
  ctx.lineWidth = rctx.zoomStroke(5.5);
  ctx.lineCap = 'round';
  ctx.beginPath();
  spineMoveTo(ctx, spine, -48, -6);
  spineQuadTo(ctx, spine, -48, -6, -12, -16, 28, -14, 4);
  ctx.stroke();
  ctx.restore();

  // 2. Echolocation Melon (glows bright cyan when firing 5° laser sonar)
  ctx.save();
  const melonPt = sampleSpine(spine, 64, -10);
  const melonGlow = 0.38 + Math.min(0.62, whale.sonarFlash * 0.75);
  rctx.drawGlowSprite(ctx, melonPt.x, melonPt.y, 18 + whale.sonarFlash * 8, 12 + whale.sonarFlash * 5, 'cyan_glow', 56, 232, 255, 0.35 + whale.sonarFlash * 0.4);
  ctx.fillStyle = `rgba(56, 232, 255, ${melonGlow})`;
  ctx.beginPath();
  ctx.ellipse(melonPt.x, melonPt.y, 10.5, 6.5, 0.12 + melonPt.tangentRad, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2.5 Myoglobin-rich dorsal & tail propulsion muscle band (~50% O₂ store in Narwhals)
  const nMyo0 = sampleSpine(spine, -52, -3);
  const nMyo1 = sampleSpine(spine, -18, -13);
  const nMyo2 = sampleSpine(spine, 18, -13);
  drawMyoglobinMuscleBand(ctx, rctx, whale.oxygen, 'narwhal', nMyo0.x, nMyo0.y, nMyo1.x, nMyo1.y, nMyo2.x, nMyo2.y, 6.4);

  // 3. Unihemispheric Split Brain (highlighted during Half-Brain Ice-Lead Sleep!)
  if (isSleeping) {
    const leftAsleep = (whale.sleepHemisphere ?? 'left') === 'left';
    const b1 = sampleSpine(spine, 47, -11);
    const b2 = sampleSpine(spine, 54, -9);
    ctx.save();
    rctx.drawGlowSprite(
      ctx,
      b1.x,
      b1.y,
      10,
      9,
      leftAsleep ? 'brain_indigo' : 'cyan_glow',
      leftAsleep ? 129 : 56,
      leftAsleep ? 140 : 232,
      leftAsleep ? 248 : 255,
      0.52
    );
    rctx.drawGlowSprite(
      ctx,
      b2.x,
      b2.y,
      10,
      9,
      leftAsleep ? 'cyan_glow' : 'brain_indigo',
      leftAsleep ? 56 : 129,
      leftAsleep ? 232 : 140,
      leftAsleep ? 255 : 248,
      0.52
    );
    ctx.fillStyle = leftAsleep ? 'rgba(129, 140, 248, 0.85)' : 'rgba(56, 232, 255, 0.92)';
    ctx.beginPath();
    ctx.ellipse(b1.x, b1.y, 5.2, 4.2, b1.tangentRad, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = leftAsleep ? 'rgba(56, 232, 255, 0.92)' : 'rgba(129, 140, 248, 0.85)';
    ctx.beginPath();
    ctx.ellipse(b2.x, b2.y, 5.2, 4.2, b2.tangentRad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 4. Collapsible Lungs + rigid trachea air shunt
  const nTrachA = sampleSpine(spine, 44, -9);
  const nTrachB = sampleSpine(spine, 18, -2);
  drawTracheaAirShunt(ctx, rctx, lungVol, nTrachA.x, nTrachA.y, nTrachB.x, nTrachB.y);
  ctx.save();
  const lungH = Math.max(2.6, 11.5 * lungVol);
  const nLungPt = sampleSpine(spine, 4, -2);
  ctx.fillStyle = `rgba(248, 165, 194, ${0.4 + lungVol * 0.35})`;
  ctx.strokeStyle = 'rgba(255, 215, 232, 0.78)';
  ctx.lineWidth = rctx.zoomStroke(1.25);
  ctx.beginPath();
  ctx.ellipse(nLungPt.x, nLungPt.y, 18, lungH, -0.05 + nLungPt.tangentRad, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 5. Beating Heart (60 bpm -> 6 bpm deep-freeze bradycardia)
  ctx.save();
  const beat = Math.pow(Math.max(0, Math.sin(whale.heartPhase || 0)), 4);
  const hScale = 1 + beat * 0.28;
  const nHeartPt = sampleSpine(spine, 24, 5);
  ctx.translate(nHeartPt.x, nHeartPt.y);
  ctx.scale(hScale, hScale);
  rctx.drawGlowSprite(ctx, 0, -0.5, 12 + beat * 5, 12 + beat * 5, 'heart_red', 255, 59, 92, 0.48 + beat * 0.24);
  ctx.fillStyle = '#ff3b5c';
  ctx.beginPath();
  ctx.moveTo(0, 4.4);
  ctx.bezierCurveTo(-6, 0, -6.5, -5.2, -2.2, -5.2);
  ctx.bezierCurveTo(-0.4, -5.2, 0, -3.2, 0, -2.2);
  ctx.bezierCurveTo(0, -3.2, 0.4, -5.2, 2.2, -5.2);
  ctx.bezierCurveTo(6.5, -5.2, 6, 0, 0, 4.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Computes and renders upright X-Ray physiology labels for the Arctic Narwhal. */
function drawNarwhalOrganLabels(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  whale: HeroState,
  x: number,
  y: number,
  isSleeping: boolean,
  inspectZoom = 1,
  spine?: DiverSpine | null
): void {
  const lungPct = Math.round((whale.lungVolume ?? 1) * 100);
  const bpm = Math.round(whale.bpm);

  const tuskPt = projectDiverPoint(whale, x, y, 120, -6, spine);
  const lungPt = projectDiverPoint(whale, x, y, 4, -2, spine);
  const heartPt = projectDiverPoint(whale, x, y, 24, 5, spine);
  const brainPt = projectDiverPoint(whale, x, y, 50, -10, spine);

  const pills = [
    {
      organ: tuskPt,
      slot: { x: x + 128, y: y - 54 },
      text: (whale.tuskPulse ?? 0) > 0.72 ? 'Tusk-Tap Stun! ⚡' : 'Tusk • 10M Nerves',
      color: (whale.tuskPulse ?? 0) > 0.72 ? '#f5b942' : '#38e8ff',
    },
    {
      organ: isSleeping ? brainPt : lungPt,
      slot: { x: x - 86, y: y - 54 },
      text: isSleeping
        ? `Half-Brain Sleep (${(whale.sleepHemisphere ?? 'left') === 'left' ? 'L' : 'R'} Resting)`
        : lungPct <= 22
          ? `Lungs ${lungPct}% • N₂ Limited`
          : `Lungs ${lungPct}%`,
      color: isSleeping ? '#a5b4fc' : '#f8a5c2',
    },
    {
      organ: projectDiverPoint(whale, x, y, -20, -13, spine),
      slot: { x: x - 104, y: y + 66 },
      text: computeMyoglobinState(whale.oxygen, 'narwhal').pillText,
      color: computeMyoglobinState(whale.oxygen, 'narwhal').strokeColor,
    },
    {
      organ: heartPt,
      slot: { x: x + 112, y: y + 66 },
      text: `♥ ${bpm} bpm`,
      color: '#ff6b81',
    },
  ];

  renderLabelPills(ctx, rctx, pills, inspectZoom, x, y);
}

/** Renders the Arctic Narwhal (Monodon monoceros) with 3m spiraled sensory tusk, no dorsal fin, and X-Ray nerve canal + split-brain sleep. */
export function drawNarwhal(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  whale: HeroState,
  x: number,
  y: number,
  time: number,
  _xrayMode = true,
  isSleeping = false,
  inspectZoom = 1
): void {
  const xa = rctx.xrayAlpha;
  const skinAlpha = Math.max(0.26, 1 - 0.74 * xa);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(whale.angle);
  if (whale.facing < 0) ctx.scale(-1, 1);
  if (whale.upsideDown) ctx.scale(1, -1);

  const scale = whale.scale || 1;
  const effort = isSleeping || whale.swimFreq === 0 ? 0 : Math.max(0, 1 - (whale.glideFactor ?? 0));
  const phase = whale.swimPhase ?? time * whale.swimFreq;
  const rollRad = whale.upsideDown ? Math.sin(time * 1.5) * 0.35 : Math.sin(phase) * 0.07 * effort;
  const roll = computeRollForeshortening(rollRad);
  ctx.scale(scale, scale * roll.scaleY);

  const finBob = 0.04 + (Math.sin(phase + 1.1) * 0.14 - 0.04) * effort;
  const tuskPulse = whale.tuskPulse ?? 0.35;
  const spine = buildDiverSpine('narwhal', phase, effort, rctx.turnRateRad ?? 0, isSleeping);

  const traceBody = (): void => {
    ctx.beginPath();
    spineMoveTo(ctx, spine, -69, -4.5);
    spineCubicTo(ctx, spine, -69, -4.5, -46, -22, -6, -26, 36, -22, 6);
    spineCubicTo(ctx, spine, 36, -22, 58, -20, 74, -15, 79, -5, 4);
    spineQuadTo(ctx, spine, 79, -5, 81, 5, 70, 11, 3);
    spineCubicTo(ctx, spine, 70, 11, 46, 21, -2, 24, -44, 14, 6);
    spineQuadTo(ctx, spine, -44, 14, -58, 10, -69, 4.5, 4);
    ctx.closePath();
  };

  if (whale.depth > 200) {
    rctx.drawGlowSprite(
      ctx,
      14,
      -2,
      108,
      44,
      xa > 0.3 ? 'hero_xray' : 'hero_seal',
      xa > 0.3 ? 92 : 130,
      xa > 0.3 ? 232 : 224,
      255,
      xa > 0.3 ? 0.36 : 0.3
    );
  }

  // Far darkened pectoral flipper (behind torso)
  const nFarFinPt = sampleSpine(spine, 25, 13);
  ctx.save();
  ctx.globalAlpha *= skinAlpha * 0.85;
  ctx.translate(nFarFinPt.x, nFarFinPt.y);
  ctx.rotate(0.55 + finBob * 0.72 + nFarFinPt.tangentRad);
  ctx.fillStyle = '#243445';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-4, 15, -15, 19);
  ctx.quadraticCurveTo(-18, 9, -7, -2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Iconic 3-meter spiraled ivory tusk with cylindrical 3D shading + helical grooves
  const tuskBase = sampleSpine(spine, 74, -4.5);
  ctx.save();
  ctx.translate(tuskBase.x - 74, tuskBase.y + 4.5);
  ctx.rotate(tuskBase.tangentRad * 0.5);
  const tuskLen = 96;
  ctx.save();
  ctx.globalAlpha *= skinAlpha;
  const tuskCylGrad = rctx.getCachedGradient('narwhal_tusk_cyl_25d', () => {
    const g = ctx.createLinearGradient(74, -8, 74, -1);
    g.addColorStop(0, '#c8c0ae');
    g.addColorStop(0.32, '#fcfaf2');
    g.addColorStop(0.7, '#e2dccb');
    g.addColorStop(1, '#9d9480');
    return g;
  });
  ctx.fillStyle = tuskCylGrad;
  ctx.beginPath();
  ctx.moveTo(74, -7.5);
  ctx.lineTo(74 + tuskLen, -6.2);
  ctx.lineTo(74, -1.5);
  ctx.closePath();
  ctx.fill();

  // Curved helical grooves wrapping around the round tusk shaft
  ctx.lineCap = 'round';
  for (let sx = 80; sx < 74 + tuskLen - 7; sx += 9) {
    const frac = (sx - 74) / tuskLen;
    const midY = -4.5 - frac * 1.6;
    const halfH = Math.max(0.5, 3.0 * (1 - frac * 0.88));
    ctx.strokeStyle = 'rgba(104, 96, 82, 0.45)';
    ctx.lineWidth = rctx.zoomStroke(1.0);
    ctx.beginPath();
    ctx.moveTo(sx, midY - halfH);
    ctx.quadraticCurveTo(sx + 3.0, midY, sx + 4.8, midY + halfH);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 253, 245, 0.55)';
    ctx.lineWidth = rctx.zoomStroke(0.75);
    ctx.beginPath();
    ctx.moveTo(sx + 1.4, midY - halfH * 0.78);
    ctx.quadraticCurveTo(sx + 3.4, midY - halfH * 0.1, sx + 4.5, midY + halfH * 0.55);
    ctx.stroke();
  }
  ctx.restore();

  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.strokeStyle = 'rgba(146, 234, 255, 0.55)';
    ctx.lineWidth = rctx.zoomStroke(1.05);
    ctx.beginPath();
    ctx.moveTo(74, -7.5);
    ctx.lineTo(74 + tuskLen, -6.2);
    ctx.lineTo(74, -1.5);
    ctx.closePath();
    ctx.stroke();

    const nerveGlow = 0.5 + 0.5 * Math.sin(time * 5.2) * Math.max(0.4, tuskPulse);
    ctx.strokeStyle =
      tuskPulse > 0.72
        ? `rgba(245, 185, 66, ${0.26 + nerveGlow * 0.14})`
        : `rgba(56, 232, 255, ${0.24 + nerveGlow * 0.14})`;
    ctx.lineWidth = rctx.zoomStroke(5.5);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(64, -4.8);
    ctx.lineTo(74 + tuskLen * 0.92, -6.1);
    ctx.stroke();

    ctx.strokeStyle =
      tuskPulse > 0.72
        ? `rgba(245, 185, 66, ${0.7 + nerveGlow * 0.3})`
        : `rgba(56, 232, 255, ${0.65 + nerveGlow * 0.35})`;
    ctx.lineWidth = rctx.zoomStroke(1.8);
    ctx.beginPath();
    ctx.moveTo(64, -4.8);
    ctx.lineTo(74 + tuskLen * 0.92, -6.1);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // 3/4 perspective convex fan-shaped ("butterfly") horizontal narwhal flukes
  const nFlukeAnchor = sampleSpine(spine, -66, 0);
  ctx.save();
  ctx.translate(nFlukeAnchor.x, nFlukeAnchor.y);
  ctx.rotate(nFlukeAnchor.tangentRad * 0.55);
  const flukePitch = Math.sin(phase - 1.6) * 2.5 * effort;
  ctx.save();
  ctx.globalAlpha *= skinAlpha;
  // Far convex horizontal lobe (foreshortened & darker behind peduncle)
  ctx.fillStyle = '#33465c';
  ctx.beginPath();
  ctx.moveTo(6, -3);
  ctx.bezierCurveTo(-4, -14 + flukePitch * 0.5, -18, -16 + flukePitch, -25, -9 + flukePitch);
  ctx.quadraticCurveTo(-19, -3 + flukePitch * 0.4, -12, -1 + flukePitch * 0.25);
  ctx.closePath();
  ctx.fill();

  // Near convex horizontal fan lobe (broader, brighter, with central notch)
  const flukeGrad = rctx.getCachedGradient('narwhal_fluke_25d', () => {
    const g = ctx.createLinearGradient(6, -4, -26, 20);
    g.addColorStop(0, '#4f657d');
    g.addColorStop(0.5, '#7c94ad');
    g.addColorStop(1, '#3b4e63');
    return g;
  });
  ctx.fillStyle = flukeGrad;
  ctx.beginPath();
  ctx.moveTo(7, -1);
  ctx.quadraticCurveTo(-5, 0 + flukePitch * 0.25, -11, 0 + flukePitch * 0.25);
  ctx.quadraticCurveTo(-18, 4 + flukePitch * 0.45, -28, 16 + flukePitch);
  ctx.bezierCurveTo(-18, 20 + flukePitch * 0.85, -3, 14 + flukePitch * 0.45, 7, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
  ctx.lineWidth = rctx.zoomStroke(1.0);
  ctx.beginPath();
  ctx.moveTo(5, 0.5);
  ctx.quadraticCurveTo(-12, 6 + flukePitch * 0.45, -27, 15.5 + flukePitch);
  ctx.stroke();
  ctx.restore();
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.6)';
    ctx.lineWidth = rctx.zoomStroke(1.25);
    // Open silhouette path so X-Ray never paints a cyan seam/dot across the peduncle join
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.bezierCurveTo(-4, -14 + flukePitch * 0.5, -18, -16 + flukePitch, -25, -9 + flukePitch);
    ctx.quadraticCurveTo(-19, -3 + flukePitch * 0.4, -11, 0 + flukePitch * 0.25);
    ctx.quadraticCurveTo(-18, 4 + flukePitch * 0.45, -28, 16 + flukePitch);
    ctx.bezierCurveTo(-18, 20 + flukePitch * 0.85, -3, 14 + flukePitch * 0.45, 0, 4.5);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Natural cylindrical torso, mottles, caustics, and near flipper
  ctx.save();
  ctx.globalAlpha *= skinAlpha;
  const bodyGrad = rctx.getCachedGradient('narwhal_body_25d', () => {
    const g = ctx.createLinearGradient(0, -26, 0, 25);
    g.addColorStop(0, '#2e3e52');
    g.addColorStop(0.36, '#647c96');
    g.addColorStop(0.7, '#9fb4c8');
    g.addColorStop(1, '#e2ecf5');
    return g;
  });
  ctx.fillStyle = bodyGrad;
  traceBody();
  ctx.fill();

  // Sunlit Arctic ice-lead dorsal caustics (0-65 m)
  if (whale.depth < 65 && xa < 0.92) {
    const causticAlpha = Math.max(0, 1 - whale.depth / 65) * 0.34;
    if (causticAlpha > 0.02) {
      ctx.save();
      traceBody();
      ctx.clip();
      drawDorsalCaustics(ctx, time, -70, 80, -26, 4, causticAlpha, rctx.zoomStroke(2.0));
      ctx.restore();
    }
  }

  // Body-wrapping dappled mottles
  const mottles: ReadonlyArray<readonly [number, number, number, number, number]> = [
    [-32, -9, 6.5, 2.8, -0.18],
    [-14, -13, 7.5, 3.0, -0.08],
    [6, -12, 7, 3.2, 0.02],
    [26, -10, 6.5, 2.8, 0.1],
    [44, -8, 5.5, 2.4, 0.18],
    [-20, 4, 6, 2.6, -0.08],
    [8, 6, 7, 2.8, 0.04],
  ];
  for (const [mx, my, rx, ry, rot] of mottles) {
    const mp = sampleSpine(spine, mx, my);
    ctx.fillStyle = 'rgba(235, 246, 255, 0.46)';
    ctx.beginPath();
    ctx.ellipse(mp.x, mp.y, rx, ry, rot + mp.tangentRad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dorsal & bulbous melon crown rim highlight
  ctx.strokeStyle = whale.depth < 120 ? 'rgba(210, 246, 255, 0.56)' : 'rgba(148, 218, 252, 0.34)';
  ctx.lineWidth = rctx.zoomStroke(1.6);
  ctx.lineCap = 'round';
  ctx.beginPath();
  spineMoveTo(ctx, spine, -44, -19);
  spineCubicTo(ctx, spine, -44, -19, -6, -25, 36, -21, 74, -13, 6);
  ctx.stroke();

  const nEyePt = sampleSpine(spine, 58, 1.5);
  if (isSleeping) {
    ctx.strokeStyle = 'rgba(224, 246, 255, 0.85)';
    ctx.lineWidth = rctx.zoomStroke(1.8);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(nEyePt.x, nEyePt.y, 3.6, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#09111f';
    ctx.beginPath();
    ctx.arc(nEyePt.x, nEyePt.y, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(nEyePt.x + 1.2, nEyePt.y - 1.2, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Near lit pectoral flipper with highlight rim
  const nNearFinPt = sampleSpine(spine, 22, 14);
  ctx.save();
  ctx.translate(nNearFinPt.x, nNearFinPt.y);
  ctx.rotate(0.45 + finBob + nNearFinPt.tangentRad);
  const nearFinGrad = ctx.createLinearGradient(0, 0, -16, 20);
  nearFinGrad.addColorStop(0, '#5b748f');
  nearFinGrad.addColorStop(1, '#34475b');
  ctx.fillStyle = nearFinGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-4, 17, -17, 21);
  ctx.quadraticCurveTo(-20, 10, -8, -2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(203, 224, 242, 0.42)';
  ctx.lineWidth = rctx.zoomStroke(1.0);
  ctx.stroke();
  ctx.restore();

  ctx.restore();

  // Layer 1: Radiographic Glass Shell + Cyan Rim + Organs
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.fillStyle = 'rgba(14, 52, 92, 0.26)';
    ctx.strokeStyle = 'rgba(146, 234, 255, 0.82)';
    ctx.lineWidth = rctx.zoomStroke(1.9);
    traceBody();
    ctx.fill();
    ctx.stroke();
    drawNarwhalOrgans(ctx, rctx, whale, isSleeping, spine);
    ctx.restore();
  }

  if (!isSleeping && (whale.glideFactor ?? 0) > 0.35) {
    drawGlideSlipstream(ctx, rctx, 78, 26, whale.glideFactor!, time);
  }

  ctx.restore();

  if (xa > 0.05) {
    ctx.save();
    ctx.globalAlpha = xa;
    drawNarwhalOrganLabels(ctx, rctx, whale, x, y, isSleeping, inspectZoom, spine);
    ctx.restore();
  }
}

/** Draws the 4-layer Avian X-Ray overlay (Plumage Air-Coat, Air Sacs + Rigid Lungs, Crimson Pectoral Flight Keel, and Bradycardia Heart). */
function drawPenguinOrgans(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  whale: HeroState,
  standing: boolean
): void {
  const airCoat = Math.max(0.18, Math.min(1, whale.plumageAirCoat ?? 1));
  const sacVol = Math.max(0.24, Math.min(1, whale.lungVolume ?? 1));
  const myo = computeMyoglobinState(whale.oxygen, 'penguin');
  const beat = Math.sin(whale.heartPhase || 0);
  const pulse = 1 + Math.max(0, beat) * 0.25;

  if (standing) {
    // 1. Dashed Cyan Plumage Air-Coat
    const pad = 3 + airCoat * 4.5;
    ctx.strokeStyle = `rgba(56, 232, 255, ${(0.35 + airCoat * 0.58).toFixed(2)})`;
    ctx.lineWidth = rctx.zoomStroke(1.8);
    ctx.setLineDash([4.5, 3.5]);
    ctx.beginPath();
    ctx.ellipse(1, 5, 22 + pad, 44 + pad, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. Compressible Air Sacs + Rigid Dorsal Lungs (45% O2)
    const sacScale = 0.55 + sacVol * 0.45;
    ctx.fillStyle = 'rgba(125, 211, 252, 0.56)';
    ctx.beginPath();
    ctx.ellipse(-4, 2, 9 * sacScale, 18 * sacScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.88)';
    ctx.lineWidth = rctx.zoomStroke(1.1);
    ctx.stroke();

    // 3. Crimson Pectoral Flight Keel (25% Myoglobin O2)
    ctx.fillStyle = myo.fillColor;
    ctx.strokeStyle = myo.strokeColor;
    ctx.lineWidth = rctx.zoomStroke(1.15);
    ctx.beginPath();
    ctx.ellipse(7, 4, 7.5, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4. Pulsing Heart (30% Blood O2)
    ctx.save();
    ctx.translate(3, -10);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Torpedo Swimming / Plunging / Sliding X-Ray
  const pad = 2.5 + airCoat * 5.2;
  ctx.strokeStyle = `rgba(56, 232, 255, ${(0.36 + airCoat * 0.58).toFixed(2)})`;
  ctx.lineWidth = rctx.zoomStroke(2.0);
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.ellipse(0, 0, 62 + pad, 19 + pad, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Air Sacs + Rigid Dorsal Lungs (45% O2)
  const sacScale = 0.5 + sacVol * 0.5;
  ctx.fillStyle = 'rgba(125, 211, 252, 0.56)';
  ctx.beginPath();
  ctx.ellipse(-6, -4, 23 * sacScale, 8.2 * sacScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.9)';
  ctx.lineWidth = rctx.zoomStroke(1.15);
  ctx.stroke();

  // Crimson Pectoral Flight Keel (25% Myoglobin O2)
  ctx.fillStyle = myo.fillColor;
  ctx.strokeStyle = myo.strokeColor;
  ctx.lineWidth = rctx.zoomStroke(1.2);
  ctx.beginPath();
  ctx.ellipse(12, 4.5, 21, 8.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pulsing Bradycardia Heart (30% Blood O2)
  ctx.save();
  ctx.translate(28, -1);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ff3b5c';
  ctx.beginPath();
  ctx.moveTo(0, 4.2);
  ctx.bezierCurveTo(-5.5, 0, -6, -4.8, -2, -4.8);
  ctx.bezierCurveTo(-0.3, -4.8, 0, -3, 0, -2);
  ctx.bezierCurveTo(0, -3, 0.3, -4.8, 2, -4.8);
  ctx.bezierCurveTo(6, -4.8, 5.5, 0, 0, 4.2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Computes and renders upright X-Ray physiology callout pills for the Emperor Penguin. */
function drawPenguinOrganLabels(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  whale: HeroState,
  x: number,
  y: number,
  standing: boolean,
  isSleeping: boolean,
  inspectZoom = 1
): void {
  const airCoatPct = Math.round((whale.plumageAirCoat ?? 1) * 100);
  const lungPct = Math.round((whale.lungVolume ?? 1) * 100);
  const bpm = Math.round(whale.bpm);
  const myo = computeMyoglobinState(whale.oxygen, 'penguin');

  const coatPt = standing ? projectDiverPoint(whale, x, y, -16, -16) : projectDiverPoint(whale, x, y, -22, -20);
  const sacPt = standing ? projectDiverPoint(whale, x, y, -6, 2) : projectDiverPoint(whale, x, y, -8, -5);
  const keelPt = standing ? projectDiverPoint(whale, x, y, 8, 6) : projectDiverPoint(whale, x, y, 12, 6);
  const heartPt = standing ? projectDiverPoint(whale, x, y, 4, -10) : projectDiverPoint(whale, x, y, 28, -1);

  const pills = [
    {
      organ: coatPt,
      slot: { x: x - 112, y: y - 56 },
      text: (whale.microBubbleBoost ?? 0) > 0.2 ? `Air-Coat ${airCoatPct}% • 2× Boost!` : `Air-Coat ${airCoatPct}%`,
      color: '#38e8ff',
    },
    {
      organ: sacPt,
      slot: { x: x - 108, y: y + 58 },
      text: isSleeping ? '4s Shelf Micro-Naps' : `Air Sacs + Lungs ${lungPct}%`,
      color: isSleeping ? '#fde68a' : '#7dd3fc',
    },
    {
      organ: keelPt,
      slot: { x: x + 114, y: y + 58 },
      text: myo.pillText,
      color: myo.strokeColor,
    },
    {
      organ: heartPt,
      slot: { x: x + 112, y: y - 56 },
      text: `♥ ${bpm} bpm • 12 mmHg`,
      color: '#ff6b81',
    },
  ];

  renderLabelPills(ctx, rctx, pills, inspectZoom, x, y);
}

/** Renders the Emperor Penguin (*Aptenodytes forsteri*) across standing, plunging, stiff-wing swimming, and belly-slide poses. */
export function drawEmperorPenguin(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  whale: HeroState,
  x: number,
  y: number,
  time: number,
  _xrayMode: boolean,
  isSleeping: boolean,
  inspectZoom = 1
): void {
  const xa = rctx.xrayAlpha;
  const skinAlpha = Math.max(0.26, 1 - 0.74 * xa);
  const pose = whale.penguinPose ?? 'swim';
  const standing = pose === 'stand';
  const sliding = pose === 'slide';
  const s = whale.scale || 1;
  const swimPhase = whale.swimPhase ?? time * (whale.swimFreq || 4);
  const flap = Math.sin(swimPhase);
  const rollRad = !standing && !sliding ? Math.sin(swimPhase) * 0.1 : 0;
  const roll = computeRollForeshortening(rollRad);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(whale.angle);
  ctx.scale((whale.facing < 0 ? -1 : 1) * s, s * roll.scaleY);

  if (standing) {
    ctx.save();
    ctx.globalAlpha *= skinAlpha;

    // Feet planted neatly at local y = +50
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(-6, 50, 11, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(9, 50, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle far flipper edge peeking on far side
    ctx.fillStyle = '#090f1d';
    ctx.beginPath();
    ctx.ellipse(17, 10, 4.5, 16, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // Cylindrical obsidian-black back silhouette
    const standBackGrad = rctx.getCachedGradient('penguin_stand_back_25d', () => {
      const g = ctx.createLinearGradient(-22, 0, 22, 16);
      g.addColorStop(0, '#09101f');
      g.addColorStop(0.42, '#24344c');
      g.addColorStop(1, '#0d1526');
      return g;
    });
    ctx.fillStyle = standBackGrad;
    ctx.beginPath();
    ctx.ellipse(0, 8, 22, 41, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rim light along dorsal shoulder contour
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.36)';
    ctx.lineWidth = rctx.zoomStroke(1.3);
    ctx.beginPath();
    ctx.ellipse(0, 8, 21, 40, 0, Math.PI * 0.76, Math.PI * 1.42);
    ctx.stroke();

    // Shaded snow-white front belly with cool lower-curve bounce
    const standBellyGrad = rctx.getCachedGradient('penguin_stand_belly_25d', () => {
      const g = ctx.createLinearGradient(5, -20, 5, 46);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.65, '#e2e8f0');
      g.addColorStop(1, '#b8cbe0');
      return g;
    });
    ctx.fillStyle = standBellyGrad;
    ctx.beginPath();
    ctx.ellipse(5, 13, 14, 33, 0.04, 0, Math.PI * 2);
    ctx.fill();

    // Golden-amber upper chest glow
    const chestGrad = rctx.getCachedGradient('penguin_chest_25d', () => {
      const g = ctx.createLinearGradient(0, -18, 0, 4);
      g.addColorStop(0, '#fbbf24');
      g.addColorStop(0.55, '#f59e0b');
      g.addColorStop(1, 'rgba(248, 250, 252, 0)');
      return g;
    });
    ctx.fillStyle = chestGrad;
    ctx.beginPath();
    ctx.ellipse(5, -8, 12, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted head + crown highlight + shaded ear patch
    const headGrad = rctx.getCachedGradient('penguin_stand_head_25d', () => {
      const g = ctx.createRadialGradient(-2, -39, 2, 3, -33, 16);
      g.addColorStop(0, '#293852');
      g.addColorStop(0.58, '#0f172a');
      g.addColorStop(1, '#070c17');
      return g;
    });
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.ellipse(3, -33, 14, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    const earGrad = rctx.getCachedGradient('penguin_ear_25d', () => {
      const g = ctx.createLinearGradient(-4, -39, 7, -25);
      g.addColorStop(0, '#fbbf24');
      g.addColorStop(1, '#d97706');
      return g;
    });
    ctx.fillStyle = earGrad;
    ctx.beginPath();
    ctx.ellipse(1, -32, 6, 8.2, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Sharp beveled beak + orange mandible line
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(14, -37);
    ctx.lineTo(32, -32);
    ctx.lineTo(14, -28);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
    ctx.lineWidth = rctx.zoomStroke(0.9);
    ctx.beginPath();
    ctx.moveTo(14.5, -36.5);
    ctx.lineTo(30.5, -32.2);
    ctx.stroke();
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = rctx.zoomStroke(1.6);
    ctx.beginPath();
    ctx.moveTo(15, -30);
    ctx.lineTo(28, -31.5);
    ctx.stroke();

    // Eye (open with specular or closed during 4s microsleeps)
    if (whale.penguinEyesClosed) {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = rctx.zoomStroke(1.6);
      ctx.beginPath();
      ctx.moveTo(7, -36);
      ctx.lineTo(12, -36);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(9.5, -36.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#020617';
      ctx.beginPath();
      ctx.arc(10, -36.5, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(10.5, -37, 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Near flipper arm with shaded bevel + rim
    const armAng = Math.sin(swimPhase) * (whale.swimFreq > 4 ? 0.42 : 0.14);
    ctx.save();
    ctx.translate(-3, -6);
    ctx.rotate(armAng);
    const armGrad = ctx.createLinearGradient(-7, 2, 4, 34);
    armGrad.addColorStop(0, '#334155');
    armGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = armGrad;
    ctx.beginPath();
    ctx.ellipse(-2, 18, 6.2, 21, 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.36)';
    ctx.lineWidth = rctx.zoomStroke(0.95);
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    if (xa > 0.02) {
      ctx.save();
      ctx.globalAlpha *= xa;
      ctx.fillStyle = 'rgba(14, 52, 92, 0.24)';
      ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
      ctx.lineWidth = rctx.zoomStroke(1.5);
      ctx.beginPath();
      ctx.ellipse(0, 8, 22, 41, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawPenguinOrgans(ctx, rctx, whale, true);
      ctx.restore();
    }
  } else {
    const traceSwimTorso = (): void => {
      ctx.beginPath();
      ctx.ellipse(0, 0, 62, 19, 0, 0, Math.PI * 2);
    };

    // Torpedo swim / plunge / belly-toboggan slide — 2.5D volumetric vision cone
    if (!sliding && !isSleeping && whale.depth > 3 && xa < 0.6) {
      ctx.save();
      ctx.globalAlpha *= 1 - xa;
      const coneGrad = rctx.getCachedGradient('penguin_vision_cone_25d', () => {
        const g = ctx.createRadialGradient(64, -2, 6, 64, -2, 175);
        g.addColorStop(0, 'rgba(103, 232, 249, 0.20)');
        g.addColorStop(0.6, 'rgba(56, 232, 255, 0.08)');
        g.addColorStop(1, 'rgba(14, 165, 233, 0)');
        return g;
      });
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(64, -2);
      ctx.arc(64, -2, 175, -0.31, 0.27);
      ctx.closePath();
      ctx.fill();
      // Subtle foreshortened range arcs for volumetric 2.5D depth
      for (const dist of [78, 128]) {
        const ry = dist * 0.28;
        const rx = ry * 0.26;
        ctx.strokeStyle = 'rgba(165, 243, 252, 0.16)';
        ctx.lineWidth = rctx.zoomStroke(1.0);
        ctx.beginPath();
        ctx.ellipse(64 + dist, -2, rx, ry, 0, -Math.PI * 0.48, Math.PI * 0.48);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha *= skinAlpha;

    // Trailing webbed feet
    ctx.fillStyle = '#141e30';
    ctx.beginPath();
    ctx.ellipse(-64, 4, 11, 4, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // Far hydrofoil wing (sweeps behind/below torso in 3/4 perspective, synced with near stroke)
    const farWingGrad = ctx.createLinearGradient(16, 2, -12, 24);
    farWingGrad.addColorStop(0, '#1b2b44');
    farWingGrad.addColorStop(1, '#0a1222');
    ctx.fillStyle = farWingGrad;
    ctx.beginPath();
    ctx.moveTo(18, 2);
    ctx.quadraticCurveTo(4, 14 + flap * (sliding ? 2 : 7), -12, 20 + flap * (sliding ? 3 : 13));
    ctx.quadraticCurveTo(-18, 9 + flap * (sliding ? 1.5 : 6), -14, 2);
    ctx.closePath();
    ctx.fill();

    // Cylindrical streamlined obsidian torso
    const swimGrad = rctx.getCachedGradient('penguin_swim_body_25d', () => {
      const g = ctx.createLinearGradient(0, -19, 0, 19);
      g.addColorStop(0, '#09101f');
      g.addColorStop(0.36, '#263852');
      g.addColorStop(0.7, '#111b2e');
      g.addColorStop(1, '#070c17');
      return g;
    });
    ctx.fillStyle = swimGrad;
    traceSwimTorso();
    ctx.fill();

    // Shaded snow-white belly
    const swimBellyGrad = rctx.getCachedGradient('penguin_swim_belly_25d', () => {
      const g = ctx.createLinearGradient(0, 6, 0, 19);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.7, '#e2e8f0');
      g.addColorStop(1, '#b8cbe0');
      return g;
    });
    ctx.fillStyle = swimBellyGrad;
    ctx.beginPath();
    ctx.ellipse(3, 6.5, 50, 11.5, 0, 0, Math.PI);
    ctx.fill();

    // Sunlit dorsal caustics when shallow underwater
    if (!sliding && whale.depth > 0.5 && whale.depth < 65 && xa < 0.92) {
      const causticAlpha = Math.max(0, 1 - whale.depth / 65) * 0.34;
      if (causticAlpha > 0.02) {
        ctx.save();
        traceSwimTorso();
        ctx.clip();
        drawDorsalCaustics(ctx, time, -62, 62, -19, 2, causticAlpha, rctx.zoomStroke(2.0));
        ctx.restore();
      }
    }

    // Dorsal sunlit rim light
    ctx.strokeStyle = whale.depth < 120 ? 'rgba(186, 238, 255, 0.48)' : 'rgba(148, 210, 245, 0.28)';
    ctx.lineWidth = rctx.zoomStroke(1.3);
    ctx.beginPath();
    ctx.ellipse(0, 0, 61, 18.2, 0, Math.PI * 1.15, Math.PI * 1.88);
    ctx.stroke();

    // Golden-amber upper chest + ear patch
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.ellipse(34, 4, 12, 7.5, 0, 0, Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(42, -3, 9, 4.5, 0.16, 0, Math.PI * 2);
    ctx.fill();

    // Sharp beveled beak + orange mandible stripe
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(57, -4);
    ctx.lineTo(82, 0);
    ctx.lineTo(57, 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.36)';
    ctx.lineWidth = rctx.zoomStroke(0.9);
    ctx.beginPath();
    ctx.moveTo(57.5, -3.5);
    ctx.lineTo(80.5, -0.2);
    ctx.stroke();
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = rctx.zoomStroke(1.6);
    ctx.beginPath();
    ctx.moveTo(59, 3);
    ctx.lineTo(77, 1);
    ctx.stroke();

    // Eye + specular dot
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(51, -5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(51.6, -5, 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(52.0, -5.5, 0.45, 0, Math.PI * 2);
    ctx.fill();

    // Near hydrofoil wing with gradient + leading-edge rim
    const wingGrad = ctx.createLinearGradient(16, 4, -14, 34);
    wingGrad.addColorStop(0, '#334155');
    wingGrad.addColorStop(1, '#111c2e');
    ctx.fillStyle = wingGrad;
    ctx.beginPath();
    ctx.moveTo(20, 4);
    ctx.lineTo(-10, 31 + flap * (sliding ? 5 : 17));
    ctx.lineTo(-20, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
    ctx.lineWidth = rctx.zoomStroke(1.0);
    ctx.beginPath();
    ctx.moveTo(20, 4);
    ctx.lineTo(-10, 31 + flap * (sliding ? 5 : 17));
    ctx.stroke();

    ctx.restore();

    // Layer 1: Radiographic Glass Shell + Cyan Rim
    if (xa > 0.02) {
      ctx.save();
      ctx.globalAlpha *= xa;
      ctx.fillStyle = 'rgba(14, 52, 92, 0.24)';
      ctx.strokeStyle = 'rgba(146, 234, 255, 0.78)';
      ctx.lineWidth = rctx.zoomStroke(1.6);
      traceSwimTorso();
      ctx.fill();
      ctx.stroke();
      drawPenguinOrgans(ctx, rctx, whale, false);
      ctx.restore();
    }

    if (!isSleeping && (whale.glideFactor ?? 0) > 0.35) {
      drawGlideSlipstream(ctx, rctx, 64, 21, whale.glideFactor!, time);
    }
  }

  ctx.restore();

  if (xa > 0.05) {
    ctx.save();
    ctx.globalAlpha = xa;
    drawPenguinOrganLabels(ctx, rctx, whale, x, y, standing, isSleeping, inspectZoom);
    ctx.restore();
  }
}

function drawLeatherbackOrgans(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  whale: HeroState,
  time: number,
  isSleeping: boolean,
  flapX: number,
  flapY: number,
  phase: number
): void {
  const flatten = Math.max(0, Math.min(1, whale.tracheaFlatten ?? 0));
  const gulp = Math.max(0, Math.min(1, whale.gulpProgress ?? 0));
  const stomachFill = Math.max(0.04, Math.min(0.28, whale.stomachFill ?? 0.05));
  const lungScale = Math.max(0.32, Math.sqrt(Math.max(0.08, whale.lungVolume)));

  // Layer 2: Low-alpha core thermal wash (gigantothermy), cooling toward flipper tips
  const thermalGrad = ctx.createRadialGradient(8, -2, 6, 6, 0, 52);
  thermalGrad.addColorStop(0, 'rgba(255, 59, 92, 0.22)');
  thermalGrad.addColorStop(0.65, 'rgba(251, 113, 133, 0.12)');
  thermalGrad.addColorStop(1, 'rgba(56, 232, 255, 0.03)');
  ctx.fillStyle = thermalGrad;
  ctx.beginPath();
  ctx.ellipse(4, -2, 46, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Layer 3: Articulated skeleton (dermal carapace mosaic, spine, skull/jaw, fore/hind flipper bones)
  ctx.strokeStyle = 'rgba(205, 240, 255, 0.42)';
  ctx.lineWidth = rctx.zoomStroke(1.2);
  // 7-ridge mosaic dermal carapace outline
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(-48, i * 4.2);
    ctx.quadraticCurveTo(0, -18 + i * 5.4, 38, i * 3.2);
    ctx.stroke();
  }
  // Segmented spine
  for (let vx = -44; vx <= 38; vx += 7) {
    ctx.fillStyle = 'rgba(224, 247, 255, 0.56)';
    ctx.beginPath();
    ctx.ellipse(vx, -5 + Math.sin(vx * 0.04) * 2, 2.6, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Skull & jaw bones
  ctx.strokeStyle = 'rgba(224, 247, 255, 0.65)';
  ctx.lineWidth = rctx.zoomStroke(1.4);
  ctx.beginPath();
  ctx.ellipse(54, -4, 12, 7.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Fore flipper bones (humerus -> radius/ulna -> elongated phalanges) following live figure-8 stroke
  ctx.strokeStyle = 'rgba(205, 240, 255, 0.62)';
  ctx.lineWidth = rctx.zoomStroke(1.5);
  // Near front flipper bones
  ctx.beginPath();
  ctx.moveTo(18, 7);
  ctx.lineTo(12 + flapX * 0.4, 24 + flapY * 0.45);
  ctx.lineTo(-2 + flapX * 0.75, 42 + flapY * 0.75);
  ctx.lineTo(-14 + flapX * 0.95, 56 + flapY * 0.92);
  ctx.stroke();
  for (const [dx, dy] of [[4, -2], [-3, 1]] as const) {
    ctx.beginPath();
    ctx.moveTo(12 + flapX * 0.4, 24 + flapY * 0.45);
    ctx.lineTo(-8 + dx + flapX * 0.85, 50 + dy + flapY * 0.85);
    ctx.stroke();
  }
  // Far front flipper bones (3/4 perspective behind/beneath carapace)
  ctx.strokeStyle = 'rgba(205, 240, 255, 0.36)';
  ctx.beginPath();
  ctx.moveTo(18, 2);
  ctx.lineTo(8 + flapX * 0.35, 16 + flapY * 0.35);
  ctx.lineTo(-12 + flapX * 0.8, 30 + flapY * 0.72);
  ctx.stroke();
  // Hind flipper bones
  ctx.strokeStyle = 'rgba(205, 240, 255, 0.5)';
  ctx.lineWidth = rctx.zoomStroke(1.2);
  ctx.beginPath();
  ctx.moveTo(-45, 3);
  ctx.lineTo(-60, 10 + Math.sin(phase + 1.2) * 2.5);
  ctx.lineTo(-68, 9 + Math.sin(phase + 1.2) * 2.5);
  ctx.stroke();

  // Layer 4: Organs (canonical colors)
  // Brain (#f472b6)
  ctx.fillStyle = '#f472b6';
  ctx.beginPath();
  ctx.ellipse(53, -6.5, 4.2, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cartilaginous trachea (#38e8ff) that flattens with depth + lungs (Boyle's law)
  const tracheaHalfH = 3.6 * (1 - flatten * 0.72);
  ctx.fillStyle = 'rgba(56, 232, 255, 0.48)';
  ctx.strokeStyle = '#38e8ff';
  ctx.lineWidth = rctx.zoomStroke(1.2);
  ctx.beginPath();
  ctx.rect(14, -3 - tracheaHalfH, 32, Math.max(1.8, tracheaHalfH * 2));
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(56, 232, 255, 0.34)';
  ctx.beginPath();
  ctx.ellipse(-6, -3, 22 * lungScale, 10 * lungScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Stomach (#4ade80): fills only a tiny sliver per jelly (the Jelly Paradox)
  ctx.strokeStyle = 'rgba(74, 222, 128, 0.68)';
  ctx.lineWidth = rctx.zoomStroke(1.2);
  ctx.beginPath();
  ctx.ellipse(-18, 6, 15, 7.5, -0.08, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(74, 222, 128, 0.62)';
  ctx.beginPath();
  ctx.ellipse(-20, 8, 12 * stomachFill * 2.5, 4.8 * stomachFill * 2.5, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // Countercurrent flipper-base heat exchanger bundles (#ff3b5c out / #38e8ff back)
  ctx.lineWidth = rctx.zoomStroke(1.6);
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.moveTo(22, 2);
    ctx.quadraticCurveTo(19, 10 + i * 2, 14, 18 + i * 2);
    ctx.stroke();
    ctx.strokeStyle = '#38e8ff';
    ctx.beginPath();
    ctx.moveTo(17, 18 + i * 2);
    ctx.quadraticCurveTo(22, 10 + i * 2, 25, 2);
    ctx.stroke();
  }

  // Heart (#ff3b5c iconic silhouette + glow) wired into aorta
  const heartPulse = 1 + Math.max(0, Math.sin(whale.heartPhase)) * (isSleeping ? 0.1 : 0.2);
  ctx.strokeStyle = '#ff3b5c';
  ctx.lineWidth = rctx.zoomStroke(1.5);
  ctx.beginPath();
  ctx.moveTo(18, 2);
  ctx.quadraticCurveTo(8, -1, -24, 1);
  ctx.stroke();
  const hGlow = ctx.createRadialGradient(18, 2, 1, 18, 2, 13 * heartPulse);
  hGlow.addColorStop(0, 'rgba(255, 59, 92, 0.85)');
  hGlow.addColorStop(1, 'rgba(255, 59, 92, 0)');
  ctx.fillStyle = hGlow;
  ctx.beginPath();
  ctx.arc(18, 2, 13 * heartPulse, 0, Math.PI * 2);
  ctx.fill();
  const hs = 4.6 * heartPulse;
  ctx.fillStyle = '#ff3b5c';
  ctx.beginPath();
  ctx.moveTo(18, 2 + hs * 0.85);
  ctx.bezierCurveTo(18 - hs * 1.1, 2 + hs * 0.15, 18 - hs * 0.95, 2 - hs * 0.9, 18, 2 - hs * 0.3);
  ctx.bezierCurveTo(18 + hs * 0.95, 2 - hs * 0.9, 18 + hs * 1.1, 2 + hs * 0.15, 18, 2 + hs * 0.85);
  ctx.closePath();
  ctx.fill();

  // Esophageal papillae ratchet (#ffd166) — the star organ!
  ctx.fillStyle = gulp > 0.05 ? '#fde047' : '#ffd166';
  for (let sx = 22; sx <= 44; sx += 4.5) {
    // Top spikes pointing backward
    ctx.beginPath();
    ctx.moveTo(sx, -2.5);
    ctx.lineTo(sx - 3.2, 0.5);
    ctx.lineTo(sx + 1.4, -2.5);
    ctx.closePath();
    ctx.fill();
    // Bottom spikes pointing backward
    ctx.beginPath();
    ctx.moveTo(sx, 4.5);
    ctx.lineTo(sx - 3.2, 1.5);
    ctx.lineTo(sx + 1.4, 4.5);
    ctx.closePath();
    ctx.fill();
  }

  // Held prey + expelled cyan seawater jet during gulp
  if (gulp > 0.05) {
    ctx.save();
    ctx.globalAlpha *= Math.min(1, gulp * 1.4);
    ctx.fillStyle = 'rgba(249, 115, 22, 0.85)';
    ctx.beginPath();
    ctx.ellipse(34 - (1 - gulp) * 14, 1, 6.5, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cyan seawater jet leaving the mouth
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = rctx.zoomStroke(1.8);
    for (const dy of [-2.2, 0, 2.2]) {
      ctx.beginPath();
      ctx.moveTo(64, dy);
      ctx.quadraticCurveTo(76 + Math.sin(time * 14 + dy) * 3, dy * 2.2, 86, dy * 3.1);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawLeatherbackOrganLabels(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  whale: HeroState,
  x: number,
  y: number,
  inspectZoom = 1
): void {
  const heartPos = projectDiverPoint(whale, x, y, 18, 2);
  const exchangerPos = projectDiverPoint(whale, x, y, 18, 16);
  const throatPos = projectDiverPoint(whale, x, y, 34, 1);
  const tracheaPos = projectDiverPoint(whale, x, y, 28, -4);
  const stomachPos = projectDiverPoint(whale, x, y, -18, 6);

  const labels = [
    {
      organ: heartPos,
      slot: { x: heartPos.x + 28, y: heartPos.y + 62 },
      text: '♥ Heart Slows',
      color: '#ff3b5c',
    },
    {
      organ: exchangerPos,
      slot: { x: exchangerPos.x - 10, y: exchangerPos.y + 84 },
      text: 'Flipper Heat Exchanger',
      color: '#fb7185',
    },
    {
      organ: throatPos,
      slot: { x: throatPos.x + 74, y: throatPos.y - 54 },
      text: 'Spiky Throat Ratchet',
      color: '#ffd166',
    },
    {
      organ: tracheaPos,
      slot: { x: tracheaPos.x - 16, y: tracheaPos.y - 72 },
      text: 'Windpipe folds flat',
      color: '#38e8ff',
    },
    {
      organ: stomachPos,
      slot: { x: stomachPos.x - 84, y: stomachPos.y + 52 },
      text: 'Stomach • Low Fill',
      color: '#4ade80',
    },
  ];
  renderLabelPills(ctx, rctx, labels, inspectZoom, x, y);
}

/**
 * Draws the Tier A Leatherback Sea Turtle (`Dermochelys coriacea`) with figure-8 wing-flight
 * front flippers, 7-ridge countershaded dermal carapace, and 5-layer Radiographic Glass X-Ray.
 */
export function drawLeatherbackTurtle(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  whale: HeroState,
  x: number,
  y: number,
  time: number,
  _xrayMode: boolean,
  isSleeping: boolean,
  inspectZoom = 1
): void {
  const xa = rctx.xrayAlpha;
  const skinAlpha = Math.max(0.26, 1 - 0.74 * xa);
  const phase = whale.swimPhase ?? time * (whale.swimFreq || 2.0);
  const amp = isSleeping ? 0.32 : 1.0 - (whale.glideFactor ?? 0) * 0.55;
  // Figure-8 wing-flight stroke (vertical sweep + subtle fore-aft feathering)
  const flapY = Math.sin(phase) * 28 * amp;
  const flapX = Math.cos(phase) * 9 * amp;
  const gulp = Math.max(0, Math.min(1, whale.gulpProgress ?? 0));
  const jawDrop = Math.max(whale.jawOpen * 6.5, Math.sin(gulp * Math.PI) * 7.5);

  const traceCarapace = (): void => {
    ctx.beginPath();
    ctx.moveTo(42, -3);
    ctx.bezierCurveTo(28, -24, -14, -23, -52, -3);
    ctx.quadraticCurveTo(-56, 3, -48, 8);
    ctx.bezierCurveTo(-14, 18, 24, 16, 42, 4);
    ctx.closePath();
  };

  const rollRad = whale.upsideDown ? Math.sin(time * 2.0) * 0.35 : Math.sin(phase) * 0.08 * amp;
  const roll = computeRollForeshortening(rollRad);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(whale.angle);
  ctx.scale((whale.facing || 1) * (whale.scale || 1), (whale.upsideDown ? -1 : 1) * (whale.scale || 1) * roll.scaleY);

  // Far front wing-flipper (sweeps behind/beneath carapace in 3/4 perspective synced with near stroke)
  ctx.save();
  ctx.globalAlpha *= skinAlpha * 0.86;
  const farFlipGrad = ctx.createLinearGradient(20, 2, -16 + flapX, 34 + flapY * 0.8);
  farFlipGrad.addColorStop(0, '#18263b');
  farFlipGrad.addColorStop(1, '#0b1324');
  ctx.fillStyle = farFlipGrad;
  ctx.beginPath();
  ctx.moveTo(22, 2);
  ctx.quadraticCurveTo(8 + flapX * 0.55, 22 + flapY * 0.65, -14 + flapX * 0.85, 34 + flapY * 0.78);
  ctx.quadraticCurveTo(-20 + flapX * 0.45, 20 + flapY * 0.4, 2, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Contoured hind paddle flippers (far + near steering rudders)
  ctx.save();
  ctx.globalAlpha *= skinAlpha * 0.92;
  const hindWave = Math.sin(phase + 1.2) * 3.5;
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(-45, 2);
  ctx.quadraticCurveTo(-60, 8 + hindWave * 0.5, -70, 5 + hindWave * 0.6);
  ctx.quadraticCurveTo(-60, 0, -45, -1);
  ctx.closePath();
  ctx.fill();
  const hindGrad = ctx.createLinearGradient(-44, 2, -76, 16);
  hindGrad.addColorStop(0, '#334155');
  hindGrad.addColorStop(1, '#141e30');
  ctx.fillStyle = hindGrad;
  ctx.beginPath();
  ctx.moveTo(-44, 5);
  ctx.quadraticCurveTo(-58, 17 + hindWave, -75, 13 + hindWave);
  ctx.quadraticCurveTo(-68, 6 + hindWave * 0.5, -45, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.34)';
  ctx.lineWidth = rctx.zoomStroke(0.95);
  ctx.beginPath();
  ctx.moveTo(-45, 5);
  ctx.quadraticCurveTo(-58, 16 + hindWave, -74, 13 + hindWave);
  ctx.stroke();
  ctx.restore();

  // Main teardrop carapace (Tier A countershading + 7 ridges + pale speckles + dorsal caustics)
  ctx.save();
  ctx.globalAlpha *= skinAlpha;
  const shellGrad = ctx.createLinearGradient(0, -24, 0, 18);
  shellGrad.addColorStop(0, '#475569');
  shellGrad.addColorStop(0.35, '#1e293b');
  shellGrad.addColorStop(0.82, '#0f172a');
  shellGrad.addColorStop(1, '#334155');
  ctx.fillStyle = shellGrad;
  traceCarapace();
  ctx.fill();

  // Sunlit dorsal caustics rippling across the domed carapace (0-65 m)
  if (whale.depth < 65 && xa < 0.92) {
    const causticAlpha = Math.max(0, 1 - whale.depth / 65) * 0.34;
    if (causticAlpha > 0.02) {
      ctx.save();
      traceCarapace();
      ctx.clip();
      drawDorsalCaustics(ctx, time, -52, 42, -24, 4, causticAlpha, rctx.zoomStroke(2.0));
      ctx.restore();
    }
  }

  // Top rim light (single top-left light source)
  ctx.strokeStyle = whale.depth < 120 ? 'rgba(186, 230, 253, 0.58)' : 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = rctx.zoomStroke(1.3);
  ctx.beginPath();
  ctx.moveTo(40, -4);
  ctx.bezierCurveTo(26, -23, -14, -22, -50, -3);
  ctx.stroke();

  // 7 longitudinal carapace ridges (3 visible lateral + dorsal, with fluted underside shadow)
  for (const ry of [-14, -6, 2]) {
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.45)';
    ctx.lineWidth = rctx.zoomStroke(1.4);
    ctx.beginPath();
    ctx.moveTo(-46, ry * 0.45 + 1.4);
    ctx.quadraticCurveTo(0, ry - 2.6, 36, ry * 0.35 + 1.4);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(203, 213, 225, 0.36)';
    ctx.lineWidth = rctx.zoomStroke(1.1);
    ctx.beginPath();
    ctx.moveTo(-46, ry * 0.45);
    ctx.quadraticCurveTo(0, ry - 4, 36, ry * 0.35);
    ctx.stroke();
  }

  // Pale dorsal speckles
  ctx.fillStyle = 'rgba(203, 213, 225, 0.45)';
  for (const [sx, sy, sr] of [
    [-22, -10, 1.4],
    [-8, -12, 1.6],
    [8, -11, 1.5],
    [20, -8, 1.3],
    [-14, -2, 1.3],
    [12, -2, 1.5],
    [-30, -4, 1.2],
  ] as const) {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head & jaw + pink pineal "skylight" spot (#f9a8d4)
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(38, -7);
  ctx.quadraticCurveTo(58, -14, 68, -2);
  ctx.lineTo(54, 1 + jawDrop * 0.2);
  ctx.lineTo(38, 4);
  ctx.closePath();
  ctx.fill();
  // Lower jaw
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(40, 3);
  ctx.lineTo(64, 1 + jawDrop);
  ctx.quadraticCurveTo(54, 8 + jawDrop, 38, 7);
  ctx.closePath();
  ctx.fill();

  // Pink pineal spot on crown (C14)
  ctx.fillStyle = '#f9a8d4';
  ctx.beginPath();
  ctx.ellipse(53, -8.5, 2.8, 1.4, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Eye + specular
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(57, -3.5, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(57.8, -4.2, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Near front wing-flipper (sweeping figure-8 hydrofoil, wider than shell)
  ctx.save();
  ctx.globalAlpha *= skinAlpha;
  const nearGrad = ctx.createLinearGradient(16, 4, -14, 58 + flapY);
  nearGrad.addColorStop(0, '#334155');
  nearGrad.addColorStop(0.6, '#1e293b');
  nearGrad.addColorStop(1, 'rgba(15, 23, 42, 0.85)');
  ctx.fillStyle = nearGrad;
  ctx.beginPath();
  ctx.moveTo(26, 6);
  ctx.quadraticCurveTo(14 + flapX * 0.7, 46 + flapY * 0.9, -16 + flapX, 62 + flapY);
  ctx.quadraticCurveTo(-24 + flapX * 0.5, 36 + flapY * 0.5, 2, 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.44)';
  ctx.lineWidth = rctx.zoomStroke(1.15);
  ctx.beginPath();
  ctx.moveTo(26, 6);
  ctx.quadraticCurveTo(14 + flapX * 0.7, 46 + flapY * 0.9, -16 + flapX, 62 + flapY);
  ctx.stroke();
  ctx.restore();

  // Layer 1: Radiographic Glass Shell Fill & Cyan Rim
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.fillStyle = 'rgba(14, 52, 92, 0.28)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = rctx.zoomStroke(1.5);
    traceCarapace();
    ctx.fill();
    ctx.stroke();
    drawLeatherbackOrgans(ctx, rctx, whale, time, isSleeping, flapX, flapY, phase);
    ctx.restore();
  }

  if (!isSleeping && (whale.glideFactor ?? 0) > 0.35) {
    drawGlideSlipstream(ctx, rctx, 68, 26, whale.glideFactor!, time);
  }

  ctx.restore();

  if (xa > 0.05) {
    ctx.save();
    ctx.globalAlpha = xa;
    drawLeatherbackOrganLabels(ctx, rctx, whale, x, y, inspectZoom);
    ctx.restore();
  }
}

function drawBeakedWhaleOrgans(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  whale: HeroState,
  suction: number,
  tuck: number,
  spine: DiverSpine
): void {
  const xa = rctx.xrayAlpha;
  if (xa <= 0.02) return;

  // Layer 2: Low-alpha myoglobin muscle wash (C9, alpha <= 0.28)
  const bMyoPt = sampleSpine(spine, -28, -2);
  ctx.save();
  ctx.fillStyle = 'rgba(255, 59, 92, 0.20)';
  ctx.beginPath();
  ctx.ellipse(bMyoPt.x, bMyoPt.y, 54, 13, 0.03 + bMyoPt.tangentRad, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Layer 3: Articulated Skeleton (skull + hinged lower jaw + tusk tip + spine + compressing ribs + tucked flipper bones)
  ctx.save();
  ctx.strokeStyle = 'rgba(203, 244, 255, 0.72)';
  ctx.lineWidth = rctx.zoomStroke(1.5);
  // Spine
  ctx.beginPath();
  spineMoveTo(ctx, spine, 68, -5);
  spineQuadTo(ctx, spine, 68, -5, 10, -8, -42, -3, 5);
  spineLineTo(ctx, spine, -42, -3, -96, 1, 5);
  ctx.stroke();

  // Skull & goose-beak rostrum
  ctx.beginPath();
  spineMoveTo(ctx, spine, 64, -12);
  spineQuadTo(ctx, spine, 64, -12, 88, -11, 108, -2, 4);
  spineLineTo(ctx, spine, 108, -2, 74, 2, 3);
  ctx.closePath();
  ctx.stroke();

  // Hinged lower jaw + small adult male apical tusk tip
  const jawDrop = Math.max(whale.jawOpen, suction) * 14;
  ctx.beginPath();
  spineMoveTo(ctx, spine, 68, 2);
  spineLineTo(ctx, spine, 68, 2, 106, 2 + jawDrop, 3);
  ctx.stroke();
  const jt0 = sampleSpine(spine, 103, 1 + jawDrop);
  const jt1 = sampleSpine(spine, 108, -2 + jawDrop * 0.85);
  const jt2 = sampleSpine(spine, 101, 3 + jawDrop);
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(jt0.x, jt0.y);
  ctx.lineTo(jt1.x, jt1.y);
  ctx.lineTo(jt2.x, jt2.y);
  ctx.closePath();
  ctx.fill();

  // Compressing rib cage
  const ribScale = 0.55 + Math.min(1, whale.lungVolume) * 0.45;
  ctx.lineWidth = rctx.zoomStroke(1.1);
  for (let i = 0; i < 6; i++) {
    const rx = 38 - i * 8.5;
    ctx.beginPath();
    spineMoveTo(ctx, spine, rx, -8);
    spineQuadTo(ctx, spine, rx, -8, rx + 2, 4 * ribScale, rx - 3, 14 * ribScale, 3);
    ctx.stroke();
  }

  // Tucked pectoral flipper bones (positive rotation tucks aft & upward into flank pocket)
  const flipAngle = tuck * 0.72;
  const bFlipPt = sampleSpine(spine, 40, 10);
  ctx.save();
  ctx.translate(bFlipPt.x, bFlipPt.y);
  ctx.rotate(flipAngle + bFlipPt.tangentRad);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-10, 14);
  ctx.moveTo(-4, 6);
  ctx.lineTo(-14, 12);
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // Layer 4: Connected Organs
  // Brain
  const bBrainPt = sampleSpine(spine, 66, -7);
  ctx.fillStyle = '#f472b6';
  ctx.beginPath();
  ctx.ellipse(bBrainPt.x, bBrainPt.y, 7, 4.5, bBrainPt.tangentRad, 0, Math.PI * 2);
  ctx.fill();

  // Collapsing Lungs (#38bdf8)
  const lungScale = 0.32 + Math.min(1, whale.lungVolume) * 0.68;
  const bLungPt = sampleSpine(spine, 14, -2);
  ctx.save();
  ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = rctx.zoomStroke(1.1);
  ctx.beginPath();
  ctx.ellipse(bLungPt.x, bLungPt.y, 19 * lungScale, 8 * lungScale, -0.08 + bLungPt.tangentRad, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Heart (#ff3b5c + cached radial glow) + aorta — iconic two-lobed silhouette (x-ray-spec.md §3.3)
  const pulse = 1 + Math.sin(whale.heartPhase) * 0.14;
  const bHeartPt = sampleSpine(spine, 32, 4);
  ctx.save();
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.8)';
  ctx.lineWidth = rctx.zoomStroke(1.8);
  ctx.beginPath();
  spineMoveTo(ctx, spine, 32, 4);
  spineQuadTo(ctx, spine, 32, 4, 8, -4, -36, -1, 4);
  ctx.stroke();

  rctx.drawGlowSprite(ctx, bHeartPt.x, bHeartPt.y, 22 * pulse, 22 * pulse, 'beaked_heart', 255, 59, 92, 0.5);
  ctx.translate(bHeartPt.x, bHeartPt.y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ff3b5c';
  ctx.beginPath();
  ctx.moveTo(0, 5.2);
  ctx.bezierCurveTo(-5.8, 1.4, -7.0, -3.8, -3.2, -5.2);
  ctx.bezierCurveTo(-1.2, -6.0, 0, -4.4, 0, -2.8);
  ctx.bezierCurveTo(0, -4.4, 1.2, -6.0, 3.2, -5.2);
  ctx.bezierCurveTo(7.0, -3.8, 5.8, 1.4, 0, 5.2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Recessed Flipper Pocket (#38e8ff dashed slot)
  const bPocketPt = sampleSpine(spine, 24, 8);
  ctx.save();
  ctx.translate(bPocketPt.x - 24, bPocketPt.y - 8);
  ctx.strokeStyle = '#38e8ff';
  ctx.lineWidth = rctx.zoomStroke(1.3);
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.roundRect(24, 8, 22, 9, 4);
  ctx.stroke();
  ctx.restore();

  // Piston Tongue (#ff3b5c) + V-Throat Grooves (#ffd166)
  const retract = suction * 18;
  const throatFlare = suction * 7;
  ctx.save();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = rctx.zoomStroke(1.6);
  ctx.beginPath();
  spineMoveTo(ctx, spine, 96, 4 + jawDrop * 0.65);
  spineQuadTo(ctx, spine, 96, 4 + jawDrop * 0.65, 76, 12 + throatFlare, 54, 10 + throatFlare * 0.5, 4);
  ctx.stroke();
  ctx.beginPath();
  spineMoveTo(ctx, spine, 90, 5 + jawDrop * 0.5);
  spineQuadTo(ctx, spine, 90, 5 + jawDrop * 0.5, 72, 15 + throatFlare * 1.1, 56, 12 + throatFlare * 0.5, 4);
  ctx.stroke();

  // Muscular piston tongue retracting backward
  const tonguePt = sampleSpine(spine, 82 - retract, 3 + jawDrop * 0.35);
  ctx.fillStyle = '#ff3b5c';
  ctx.beginPath();
  ctx.ellipse(tonguePt.x, tonguePt.y, 13, 4.6, 0.08 + tonguePt.tangentRad, 0, Math.PI * 2);
  ctx.fill();
  if (suction > 0.15) {
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.78)';
    ctx.lineWidth = rctx.zoomStroke(1.3);
    for (let k = -1; k <= 1; k++) {
      const sy = k * 5;
      ctx.beginPath();
      spineMoveTo(ctx, spine, 126, sy + 2);
      spineQuadTo(ctx, spine, 126, sy + 2, 106, sy * 0.6 + 2, 84 - retract * 0.4, 3 + jawDrop * 0.25, 3);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Stomach (#4ade80)
  const fill = whale.stomachFill ?? 0.08;
  const bStomachPt = sampleSpine(spine, -14, 7);
  ctx.fillStyle = `rgba(74, 222, 128, ${0.45 + fill})`;
  ctx.beginPath();
  ctx.ellipse(bStomachPt.x, bStomachPt.y, 13 + fill * 18, 6.5 + fill * 10, 0.05 + bStomachPt.tangentRad, 0, Math.PI * 2);
  ctx.fill();
}

function drawBeakedWhaleOrganLabels(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  whale: HeroState,
  x: number,
  y: number,
  inspectZoom = 1,
  spine?: DiverSpine | null
): void {
  const heartPos = projectDiverPoint(whale, x, y, 32, 4, spine);
  const lungPos = projectDiverPoint(whale, x, y, 14, -2, spine);
  const pocketPos = projectDiverPoint(whale, x, y, 34, 12, spine);
  const tonguePos = projectDiverPoint(whale, x, y, 76, 3, spine);
  const throatPos = projectDiverPoint(whale, x, y, 68, 13, spine);

  const labels = [
    {
      organ: heartPos,
      slot: { x: heartPos.x + 12, y: heartPos.y - 68 },
      text: 'Heart (bradycardia)',
      color: '#ff5c7c',
    },
    {
      organ: lungPos,
      slot: { x: lungPos.x - 76, y: lungPos.y - 64 },
      text: 'Collapsing Lungs',
      color: '#38bdf8',
    },
    {
      organ: pocketPos,
      slot: { x: pocketPos.x - 42, y: pocketPos.y + 68 },
      text: 'Flipper Pocket',
      color: '#38e8ff',
    },
    {
      organ: tonguePos,
      slot: { x: tonguePos.x + 76, y: tonguePos.y - 54 },
      text: 'Piston Tongue',
      color: '#ff5c7c',
    },
    {
      organ: throatPos,
      slot: { x: throatPos.x + 54, y: throatPos.y + 62 },
      text: 'V-Throat Grooves',
      color: '#ffd166',
    },
  ];
  renderLabelPills(ctx, rctx, labels, inspectZoom, x, y);
}

/**
 * Draws the Tier A Cuvier's Beaked Whale (`Ziphius cavirostris`) with recessed flipper pockets,
 * radio-silence vs. echolocation indicator, Phase 3 piston-tongue suction animation, and 5-layer X-Ray.
 */
export function drawBeakedWhale(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  whale: HeroState,
  x: number,
  y: number,
  time: number,
  _xrayMode: boolean,
  isSleeping: boolean,
  inspectZoom = 1
): void {
  const xa = rctx.xrayAlpha;
  const skinAlpha = Math.max(0.26, 1 - 0.74 * xa);
  const effort = isSleeping || whale.swimFreq === 0 ? 0 : Math.max(0, 1 - (whale.glideFactor ?? 0));
  const phase = whale.swimPhase ?? time * whale.swimFreq;
  const spine = buildDiverSpine('beaked_whale', phase, effort, rctx.turnRateRad ?? 0, isSleeping);
  const tuck = whale.flipperTuck ?? 0.5;
  const suction = whale.suctionProgress ?? 0;
  const jawDrop = Math.max(whale.jawOpen, suction) * 14;
  const throatFlare = suction * 7;

  const traceBody = (): void => {
    ctx.beginPath();
    spineMoveTo(ctx, spine, -94, -3.5);
    // Dorsal contour + falcate dorsal fin far back
    spineCubicTo(ctx, spine, -94, -3.5, -68, -8, -48, -14, -36, -15, 5);
    spineQuadTo(ctx, spine, -36, -15, -34, -27, -42, -29, 3);
    spineQuadTo(ctx, spine, -42, -29, -24, -22, -20, -16, 3);
    // Forebody + goose-beaked melon
    spineCubicTo(ctx, spine, -20, -16, 18, -22, 62, -19, 86, -11, 6);
    spineQuadTo(ctx, spine, 86, -11, 104, -7, 112, -1, 3);
    // Upper jaw edge
    spineLineTo(ctx, spine, 112, -1, 74, 2, 3);
    // Lower jaw + V-throat flare
    spineLineTo(ctx, spine, 74, 2, 108, 2 + jawDrop, 3);
    spineQuadTo(ctx, spine, 108, 2 + jawDrop, 84, 14 + throatFlare + jawDrop * 0.4, 50, 14 + throatFlare * 0.4, 4);
    spineCubicTo(ctx, spine, 50, 14 + throatFlare * 0.4, 10, 20, -50, 14, -94, 4.5, 7);
    ctx.closePath();
  };

  const rollRad = whale.upsideDown ? Math.sin(time * 1.6) * 0.35 : Math.sin(phase) * 0.06;
  const roll = computeRollForeshortening(rollRad);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(whale.angle);
  if (whale.facing < 0) ctx.scale(-1, 1);
  if (whale.upsideDown) ctx.scale(1, -1);
  ctx.scale(whale.scale, whale.scale * roll.scaleY);

  // 3/4 horizontal ziphiid flukes (species-accurate notchless, gently curved trailing edge)
  const bFlukeAnchor = sampleSpine(spine, -92, 0);
  ctx.save();
  ctx.translate(bFlukeAnchor.x, bFlukeAnchor.y);
  ctx.rotate(bFlukeAnchor.tangentRad * 0.55);
  const flukePitch = Math.sin(phase - 1.8) * (isSleeping ? 1.0 : 2.6 * effort);
  ctx.save();
  ctx.globalAlpha *= skinAlpha;
  // Far horizontal blade (foreshortened & darker behind peduncle)
  ctx.fillStyle = '#253140';
  ctx.beginPath();
  ctx.moveTo(6, -3);
  ctx.quadraticCurveTo(-6, -13 + flukePitch * 0.55, -24, -14 + flukePitch);
  ctx.quadraticCurveTo(-18, -3 + flukePitch * 0.35, -14, 0 + flukePitch * 0.25);
  ctx.closePath();
  ctx.fill();

  // Near horizontal blade (notchless smooth ziphiid trailing arc)
  const ziphiusFlukeGrad = ctx.createLinearGradient(4, -3, -26, 20);
  ziphiusFlukeGrad.addColorStop(0, '#5a6b80');
  ziphiusFlukeGrad.addColorStop(0.55, '#475569');
  ziphiusFlukeGrad.addColorStop(1, '#263242');
  ctx.fillStyle = ziphiusFlukeGrad;
  ctx.beginPath();
  ctx.moveTo(6, -1);
  ctx.quadraticCurveTo(-10, -2 + flukePitch * 0.2, -16, 0 + flukePitch * 0.25);
  ctx.quadraticCurveTo(-18, 8 + flukePitch * 0.5, -29, 19 + flukePitch);
  ctx.quadraticCurveTo(-10, 15 + flukePitch * 0.45, 7, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.36)';
  ctx.lineWidth = rctx.zoomStroke(0.95);
  ctx.beginPath();
  ctx.moveTo(5, 0);
  ctx.quadraticCurveTo(-11, 7 + flukePitch * 0.45, -28, 18.5 + flukePitch);
  ctx.stroke();
  ctx.restore();
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.72)';
    ctx.lineWidth = rctx.zoomStroke(1.3);
    ctx.beginPath();
    ctx.moveTo(0, -3.5);
    ctx.quadraticCurveTo(-6, -13 + flukePitch * 0.55, -24, -14 + flukePitch);
    ctx.quadraticCurveTo(-17, -1 + flukePitch * 0.3, -15, 0 + flukePitch * 0.25);
    ctx.quadraticCurveTo(-18, 8 + flukePitch * 0.5, -29, 19 + flukePitch);
    ctx.quadraticCurveTo(-10, 15 + flukePitch * 0.45, 0, 4.5);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Far pectoral flipper (Tier A near/far layering; positive rotation tucks up into pocket)
  const bFarFinPt = sampleSpine(spine, 40, 10);
  ctx.save();
  ctx.globalAlpha *= skinAlpha * 0.85;
  ctx.translate(bFarFinPt.x, bFarFinPt.y);
  ctx.rotate(tuck * 0.72 + bFarFinPt.tangentRad);
  ctx.fillStyle = '#263242';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-8, 14, -18, 18);
  ctx.quadraticCurveTo(-14, 6, -4, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Main body silhouette with countershading (slate-taupe back -> pale belly) & scarred pale head
  ctx.save();
  ctx.globalAlpha *= skinAlpha;
  const bodyGrad = ctx.createLinearGradient(0, -24, 0, 22);
  bodyGrad.addColorStop(0, '#2a3748');
  bodyGrad.addColorStop(0.42, '#475569');
  bodyGrad.addColorStop(0.8, '#64748b');
  bodyGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = bodyGrad;
  traceBody();
  ctx.fill();

  // Pale scarred head clipped to traceBody() so it never bleeds outside the open beak/jawline
  ctx.save();
  traceBody();
  ctx.clip();
  const headGrad = ctx.createLinearGradient(58, -16, 112, 4);
  headGrad.addColorStop(0, 'rgba(203, 213, 225, 0)');
  headGrad.addColorStop(0.55, 'rgba(203, 213, 225, 0.58)');
  headGrad.addColorStop(1, 'rgba(226, 232, 240, 0.80)');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.ellipse(86, -5, 25, 10, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Sunlit dorsal caustics wrapping over curved back near the surface (0-65 m)
  if (whale.depth < 65 && xa < 0.92) {
    const causticAlpha = Math.max(0, 1 - whale.depth / 65) * 0.34;
    if (causticAlpha > 0.02) {
      drawDorsalCaustics(ctx, time, -88, 108, -22, 6, causticAlpha, rctx.zoomStroke(2.1));
    }
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.38)';
  ctx.lineWidth = rctx.zoomStroke(1.0);
  for (let sIdx = 0; sIdx < 4; sIdx++) {
    const sx = 24 - sIdx * 16;
    const sy = -6 + (sIdx % 2) * 5;
    ctx.beginPath();
    spineMoveTo(ctx, spine, sx, sy);
    spineLineTo(ctx, spine, sx, sy, sx - 12, sy + 4, 2);
    ctx.stroke();
  }

  // Top-down dorsal & pale melon crown specular highlight
  ctx.strokeStyle = whale.depth < 120 ? 'rgba(224, 242, 254, 0.52)' : 'rgba(186, 230, 253, 0.36)';
  ctx.lineWidth = rctx.zoomStroke(1.3);
  ctx.lineCap = 'round';
  ctx.beginPath();
  spineMoveTo(ctx, spine, -20, -16);
  spineCubicTo(ctx, spine, -20, -16, 18, -22, 62, -19, 86, -11, 5);
  spineQuadTo(ctx, spine, 86, -11, 99, -8, 107, -3, 3);
  ctx.stroke();

  // Recessed flank flipper pocket + near pectoral flipper with lit leading edge
  const bPocketExtPt = sampleSpine(spine, 24, 8);
  ctx.save();
  ctx.translate(bPocketExtPt.x - 24, bPocketExtPt.y - 8);
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = rctx.zoomStroke(1.0);
  ctx.beginPath();
  ctx.roundRect(24, 8, 22, 8, 4);
  ctx.stroke();
  ctx.restore();

  const bNearFinPt = sampleSpine(spine, 42, 10);
  ctx.save();
  ctx.translate(bNearFinPt.x, bNearFinPt.y);
  ctx.rotate(tuck * 0.72 + bNearFinPt.tangentRad);
  const nearFinGrad = ctx.createLinearGradient(0, 0, -18, 18);
  nearFinGrad.addColorStop(0, '#64748b');
  nearFinGrad.addColorStop(1, '#334155');
  ctx.fillStyle = nearFinGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-6, 15, -19, 18);
  ctx.quadraticCurveTo(-15, 6, -3, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.42)';
  ctx.lineWidth = rctx.zoomStroke(0.95);
  ctx.stroke();
  ctx.restore();

  // Eye + specular
  const bEyePt = sampleSpine(spine, 82, -4);
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(bEyePt.x, bEyePt.y, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(bEyePt.x + 0.8, bEyePt.y - 0.7, 0.85, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Natural-view inward cyan suction streamlines during Phase 3 suction
  if (suction > 0.12 && xa < 0.5) {
    ctx.save();
    ctx.globalAlpha *= (1 - xa) * Math.min(1, suction * 1.2);
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = rctx.zoomStroke(1.4);
    for (let i = -1; i <= 1; i++) {
      const offset = ((time * 42) % 18);
      ctx.beginPath();
      ctx.moveTo(132 - offset * 0.6, i * 6 + 2);
      ctx.quadraticCurveTo(112, i * 3 + 2, 92, 2 + jawDrop * 0.35);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Radio-silence dotted aura (< ~475 m) vs. Sonar ON melon glow
  if (!isSleeping && whale.depth > 5) {
    if (whale.sonarActive) {
      ctx.save();
      ctx.fillStyle = 'rgba(56, 232, 255, 0.38)';
      ctx.beginPath();
      ctx.ellipse(96, -5, 10, 6, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (xa < 0.5) {
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
      ctx.lineWidth = rctx.zoomStroke(1.0);
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(94, -4, 16, -0.7, 0.7);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Layer 1: Radiographic Glass Shell + Cyan Rim
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.fillStyle = 'rgba(14, 52, 92, 0.28)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = rctx.zoomStroke(1.5);
    ctx.beginPath();
    spineMoveTo(ctx, spine, -94, -3.5);
    spineCubicTo(ctx, spine, -94, -3.5, -50, -14, 18, -22, 86, -11, 7);
    spineQuadTo(ctx, spine, 86, -11, 104, -7, 112, -1, 3);
    spineLineTo(ctx, spine, 112, -1, 74, 2, 3);
    spineLineTo(ctx, spine, 74, 2, 108, 2 + jawDrop, 3);
    spineQuadTo(ctx, spine, 108, 2 + jawDrop, 84, 14 + throatFlare + jawDrop * 0.4, 50, 14 + throatFlare * 0.4, 4);
    spineCubicTo(ctx, spine, 50, 14 + throatFlare * 0.4, 10, 20, -50, 14, -94, 4.5, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawBeakedWhaleOrgans(ctx, rctx, whale, suction, tuck, spine);
    ctx.restore();
  }

  if (!isSleeping && (whale.glideFactor ?? 0) > 0.35) {
    drawGlideSlipstream(ctx, rctx, 90, 26, whale.glideFactor!, time);
  }

  ctx.restore();

  if (xa > 0.05) {
    ctx.save();
    ctx.globalAlpha = xa;
    drawBeakedWhaleOrganLabels(ctx, rctx, whale, x, y, inspectZoom, spine);
    ctx.restore();
  }
}

/** Shared screen-space rect for the Tier 4 Bluefin Thermal Engine card so X-Ray pills and HUD panels never overlap it. */
export function bluefinEngineCardRect(width: number, height: number, hudLayout?: HudLayout | null): HudRect {
  const cardW = width < 560 ? 128 : 144;
  const cardH = 98;
  const x = Math.max(12, width - cardW - 12);
  if (isLandscapePhone(width, height)) {
    return { x, y: landscapePhoneRightCardY(height, cardH), w: cardW, h: cardH };
  }
  let y = Math.max(94, Math.round(height * 0.15));
  if (hudLayout) {
    for (const obs of hudLayout.obstacles) {
      const horizOverlap = x < obs.x + obs.w + 8 && x + cardW > obs.x - 8;
      if (horizOverlap && y < obs.y + obs.h + 10 && y + cardH > obs.y - 8) {
        y = Math.max(y, obs.y + obs.h + 10);
      }
    }
    const maxSafeY = Math.max(94, height - hudLayout.bottomInset - cardH - 10);
    y = Math.min(y, maxSafeY);
  } else if (width >= 900) {
    y = Math.max(94, Math.min(height - cardH - 130, 444));
  }
  return { x, y, w: cardW, h: cardH };
}

/** Emperor penguin plumage air-coat status for desktop vitals and phone panels. */
export function penguinAirCoatLabel(whale: HeroState): 'sealed' | '2× boost' {
  return (whale.microBubbleBoost ?? 0) > 0.2 ? '2× boost' : 'sealed';
}

/** The card's box while it shows on desktop/tablet; phone panels come from `divePhonePanel()`. */
export function bluefinEngineCardRects(width: number, height: number, hudLayout: HudLayout | null | undefined, _xrayMode: boolean): HudRect[] {
  return isCompactCanvas(width, height) ? [] : [bluefinEngineCardRect(width, height, hudLayout)];
}

function drawBluefinTunaOrgans(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  whale: HeroState,
  finLock: number,
  grooveFold: number,
  time: number,
  spine: DiverSpine
): void {
  const jawOpen = Math.max(0.22, whale.jawOpen) * 7;
  const heartTemp = whale.heartTempC ?? 18;
  const isChilled = heartTemp < 14;
  const heartPulse = 1 + Math.sin(whale.heartPhase) * (isChilled ? 0.08 : 0.16);

  // Layer 2: Low-alpha thermal wash confined inside the deep red-muscle core
  const tThermPt = sampleSpine(spine, -2, 0);
  ctx.save();
  const thermalGrad = ctx.createRadialGradient(tThermPt.x, tThermPt.y, 4, tThermPt.x, tThermPt.y, 52);
  thermalGrad.addColorStop(0, 'rgba(255, 107, 53, 0.24)');
  thermalGrad.addColorStop(0.7, 'rgba(255, 59, 92, 0.12)');
  thermalGrad.addColorStop(1, 'rgba(255, 59, 92, 0)');
  ctx.fillStyle = thermalGrad;
  ctx.beginPath();
  ctx.ellipse(tThermPt.x, tThermPt.y, 52, 16, tThermPt.tangentRad, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Layer 3: Articulated ice-white skeleton (cranium, parted jaw, segmented spine, ribs, groove markers)
  ctx.save();
  ctx.strokeStyle = 'rgba(226, 244, 255, 0.62)';
  ctx.lineWidth = rctx.zoomStroke(1.6);
  ctx.beginPath();
  spineMoveTo(ctx, spine, 76, -4);
  spineLineTo(ctx, spine, 76, -4, 106, -1, 2);
  spineMoveTo(ctx, spine, 74, 4);
  spineLineTo(ctx, spine, 74, 4, 103, 3 + jawOpen, 2);
  ctx.stroke();

  // Segmented vertebral column coupled to sampleSpine
  ctx.beginPath();
  spineMoveTo(ctx, spine, 74, -2);
  spineLineTo(ctx, spine, 74, -2, -94, -2, 14);
  ctx.stroke();

  // Rib arches
  ctx.lineWidth = rctx.zoomStroke(1.0);
  for (let i = 0; i < 8; i++) {
    const rx = 38 - i * 9;
    ctx.beginPath();
    spineMoveTo(ctx, spine, rx, -2);
    spineQuadTo(ctx, spine, rx, -2, rx - 4, 9, rx - 8, 16 - i * 0.7, 3);
    ctx.stroke();
  }

  // Dashed cyan groove markers where 1st dorsal and pectoral fins fold flush
  ctx.strokeStyle = `rgba(138, 232, 255, ${0.42 + grooveFold * 0.35})`;
  ctx.lineWidth = rctx.zoomStroke(1.1);
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  spineMoveTo(ctx, spine, 4, -21);
  spineLineTo(ctx, spine, 4, -21, 36, -18, 3);
  spineMoveTo(ctx, spine, 22, 10);
  spineLineTo(ctx, spine, 22, 10, 48, 8, 3);
  ctx.stroke();
  ctx.setLineDash([]);

  // Fin radials / rays in 1st/2nd dorsal, anal, pectoral, and lunate caudal fins
  ctx.strokeStyle = 'rgba(226, 244, 255, 0.48)';
  ctx.lineWidth = rctx.zoomStroke(0.95);
  for (let r = 0; r < 3; r++) {
    ctx.beginPath();
    spineMoveTo(ctx, spine, -21 - r * 3, -17);
    spineLineTo(ctx, spine, -21 - r * 3, -17, -27 - r * 2, -26, 2);
    spineMoveTo(ctx, spine, -21 - r * 3, 16);
    spineLineTo(ctx, spine, -21 - r * 3, 16, -27 - r * 2, 24, 2);
    ctx.stroke();
  }
  ctx.beginPath();
  spineMoveTo(ctx, spine, -92, -1);
  spineLineTo(ctx, spine, -92, -1, -110, -23, 3);
  spineMoveTo(ctx, spine, -92, 2);
  spineLineTo(ctx, spine, -92, 2, -110, 23, 3);
  spineMoveTo(ctx, spine, 44, 5);
  spineLineTo(ctx, spine, 44, 5, 22, 17, 2);
  ctx.stroke();
  ctx.restore();

  // Layer 4a-brain: Soft rose-pink Brain inside the cranium
  const tBrainPt = sampleSpine(spine, 80, -7);
  ctx.save();
  ctx.fillStyle = 'rgba(255, 130, 160, 0.85)';
  ctx.beginPath();
  ctx.ellipse(tBrainPt.x, tBrainPt.y, 6.5, 3.8, -0.08 + tBrainPt.tangentRad, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Layer 4a: Deep Red Muscle + Rete Mirabile (#ff6b35 / #ff3b5c)
  const tRetePt = sampleSpine(spine, -4, 0);
  ctx.save();
  const reteGrad = ctx.createLinearGradient(tRetePt.x - 42, tRetePt.y, tRetePt.x + 36, tRetePt.y);
  reteGrad.addColorStop(0, 'rgba(255, 107, 53, 0.42)');
  reteGrad.addColorStop(0.5, 'rgba(255, 59, 92, 0.76)');
  reteGrad.addColorStop(1, 'rgba(255, 107, 53, 0.46)');
  ctx.fillStyle = reteGrad;
  ctx.beginPath();
  ctx.ellipse(tRetePt.x, tRetePt.y, 42, 10.5, tRetePt.tangentRad, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 170, 120, 0.72)';
  ctx.lineWidth = rctx.zoomStroke(0.9);
  for (let s = -2; s <= 2; s++) {
    ctx.beginPath();
    spineMoveTo(ctx, spine, -36, s * 3.2);
    spineLineTo(ctx, spine, -36, s * 3.2, 24, s * 2.6, 5);
    ctx.stroke();
  }
  ctx.restore();

  // Layer 4b: Gill-Fed Heart (iconic two-lobed silhouette + glow; ambient cold #38bdf8 vs warm #ff3b5c) + continuous dorsal/cranial aorta
  ctx.save();
  const heartColor = isChilled ? '#38bdf8' : '#ff3b5c';
  const heartGlow = isChilled ? 'rgba(56, 189, 248, 0.45)' : 'rgba(255, 59, 92, 0.50)';
  // Continuous dorsal & cranial aorta connecting Heart -> Brain & Spine
  ctx.strokeStyle = isChilled ? 'rgba(56, 189, 248, 0.72)' : 'rgba(244, 63, 94, 0.78)';
  ctx.lineWidth = rctx.zoomStroke(1.45);
  ctx.beginPath();
  spineMoveTo(ctx, spine, 42, 8);
  spineLineTo(ctx, spine, 42, 8, 54, 1, 2);
  spineLineTo(ctx, spine, 54, 1, 76, -6, 2);
  spineMoveTo(ctx, spine, 54, 1);
  spineLineTo(ctx, spine, 54, 1, -10, -2, 5);
  ctx.stroke();

  const tHeartPt = sampleSpine(spine, 42, 8);
  ctx.fillStyle = heartGlow;
  ctx.beginPath();
  ctx.arc(tHeartPt.x, tHeartPt.y, 9.5 * heartPulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(tHeartPt.x, tHeartPt.y);
  ctx.scale(heartPulse, heartPulse);
  ctx.fillStyle = heartColor;
  ctx.beginPath();
  ctx.moveTo(0, 4.8);
  ctx.bezierCurveTo(-5.8, 1.5, -6.2, -3.5, -2.5, -4.5);
  ctx.bezierCurveTo(-0.8, -5.0, 0, -3.2, 0, -2.4);
  ctx.bezierCurveTo(0, -3.2, 0.8, -5.0, 2.5, -4.5);
  ctx.bezierCurveTo(6.2, -3.5, 5.8, 1.5, 0, 4.8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Layer 4c: Ram-Ventilation Gills (#fb7185) + 24/7 water-flow streamlines
  ctx.save();
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = rctx.zoomStroke(1.7);
  for (let g = 0; g < 4; g++) {
    const gp = sampleSpine(spine, 54 + g * 4.2, 2);
    ctx.beginPath();
    ctx.arc(gp.x, gp.y, 9.5 - g * 0.7, -0.55, 0.65);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(56, 232, 255, 0.68)';
  ctx.lineWidth = rctx.zoomStroke(1.1);
  const flowShift = (time * 36) % 14;
  for (let f = -1; f <= 1; f++) {
    ctx.beginPath();
    spineMoveTo(ctx, spine, 116 - flowShift * 0.4, f * 4 + 1);
    spineQuadTo(ctx, spine, 116 - flowShift * 0.4, f * 4 + 1, 90, f * 2.5 + 1, 62, f * 3 + 2, 3);
    ctx.stroke();
  }
  ctx.restore();

  // Layer 4d: Lymphatic Hydraulic Fin Sinuses (#38e8ff) at 2nd dorsal & anal fin bases
  const sTop = sampleSpine(spine, -24, -18);
  const sBot = sampleSpine(spine, -24, 17);
  ctx.save();
  const sinusAlpha = 0.48 + finLock * 0.48;
  ctx.fillStyle = `rgba(56, 232, 255, ${sinusAlpha})`;
  ctx.beginPath();
  ctx.ellipse(sTop.x, sTop.y, 9 + finLock * 3, 3.6 + finLock * 1.4, -0.1 + sTop.tangentRad, 0, Math.PI * 2);
  ctx.ellipse(sBot.x, sBot.y, 8 + finLock * 3, 3.4 + finLock * 1.2, 0.1 + sBot.tangentRad, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Layer 4e: Stomach (#4ade80)
  const fill = whale.stomachFill ?? 0.08;
  const tStomPt = sampleSpine(spine, 8, 8);
  ctx.fillStyle = `rgba(74, 222, 128, ${0.46 + fill})`;
  ctx.beginPath();
  ctx.ellipse(tStomPt.x, tStomPt.y, 12 + fill * 16, 5.5 + fill * 8, 0.04 + tStomPt.tangentRad, 0, Math.PI * 2);
  ctx.fill();
}

export type BluefinHeartStatus = 'ambient cold' | 'rewarming' | 'ram-fed';

/** The tuna's heart state, shared by the X-Ray label and the Thermal Engine card. */
export function bluefinHeartStatus(heartTempC: number, ascending: boolean): BluefinHeartStatus {
  return heartTempC < 14 ? 'ambient cold' : ascending ? 'rewarming' : 'ram-fed';
}

function drawBluefinTunaOrganLabels(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  whale: HeroState,
  x: number,
  y: number,
  inspectZoom = 1,
  spine?: DiverSpine | null
): void {
  const retePos = projectDiverPoint(whale, x, y, -2, 0, spine);
  const heartPos = projectDiverPoint(whale, x, y, 42, 8, spine);
  const hydraulicPos = projectDiverPoint(whale, x, y, -24, -18, spine);
  const gillPos = projectDiverPoint(whale, x, y, 60, 2, spine);
  const stomachPos = projectDiverPoint(whale, x, y, 8, 9, spine);

  const heartTemp = whale.heartTempC ?? 18;
  const heartLabel = `Heart (${bluefinHeartStatus(heartTemp, rctx.ascending ?? false)})`;

  const isInspect = inspectZoom > 1.05;
  const labels = [
    {
      organ: retePos,
      slot: { x: retePos.x - 42, y: retePos.y - (isInspect ? 52 : 68) },
      text: 'Rete (+10–20°C)',
      color: '#ff6b35',
    },
    {
      organ: heartPos,
      slot: { x: heartPos.x + (isInspect ? 10 : 28), y: heartPos.y + (isInspect ? 38 : 66) },
      text: heartLabel,
      color: heartTemp < 14 ? '#38bdf8' : '#ff5c7c',
    },
    {
      organ: hydraulicPos,
      slot: { x: hydraulicPos.x - 84, y: hydraulicPos.y - (isInspect ? 42 : 54) },
      text: 'Hydraulic 2nd Dorsal',
      color: '#38e8ff',
    },
    {
      organ: gillPos,
      slot: { x: gillPos.x + (isInspect ? -18 : 76), y: gillPos.y - (isInspect ? 46 : 58) },
      text: 'Ram Gills (24/7 swim)',
      color: '#fb7185',
    },
    {
      organ: stomachPos,
      slot: { x: stomachPos.x - 44, y: stomachPos.y + (isInspect ? 38 : 68) },
      text: 'Stomach',
      color: '#4ade80',
    },
  ];
  const exclusions = bluefinEngineCardRects(rctx.width, rctx.height, rctx.hudLayout, true);
  const waterline = waterlineBandRect(rctx.width, rctx.surfaceY);
  if (waterline) exclusions.push(waterline);
  if (isInspect) {
    const zoomT = Math.min(1, inspectZoom - 1);
    const badgeY = Math.max(84, Math.min(rctx.height - 108, y + 148 * zoomT + 28));
    exclusions.push({ x: x - 140, y: badgeY - 14, w: 280, h: 28 });
  }
  renderLabelPills(ctx, rctx, labels, inspectZoom, x, y, exclusions);
}

/**
 * Draws the Tier A Pacific Bluefin Tuna (`Thunnus orientalis`) with metallic countershading,
 * golden finlets, groove-folding 1st dorsal/pectorals, lymphatic-hydraulic 2nd dorsal/anal fins,
 * parted ram-ventilation jaw, and 5-layer Radiographic X-Ray.
 */
export function drawBluefinTuna(
  ctx: CanvasRenderingContext2D,
  rctx: DiverRenderContext,
  whale: HeroState,
  x: number,
  y: number,
  time: number,
  _xrayMode: boolean,
  isSleeping: boolean,
  inspectZoom = 1
): void {
  const xa = rctx.xrayAlpha;
  const skinAlpha = Math.max(0.26, 1 - 0.74 * xa);
  const effort = isSleeping || whale.swimFreq === 0 ? 0.5 : Math.max(0.25, 1 - (whale.glideFactor ?? 0));
  const phase = whale.swimPhase ?? time * whale.swimFreq;
  const spine = buildDiverSpine('bluefin_tuna', phase, effort, rctx.turnRateRad ?? 0, false);
  const grooveFold = Math.max(0, Math.min(1, whale.grooveFold ?? 0.35));
  const finLock = Math.max(0, Math.min(1, whale.finLockProgress ?? 0));
  const jawOpen = Math.max(0.22, whale.jawOpen) * 7;

  const traceBody = (): void => {
    ctx.beginPath();
    spineMoveTo(ctx, spine, -92, -2);
    spineLineTo(ctx, spine, -92, -2, -114, -27, 4);
    spineQuadTo(ctx, spine, -114, -27, -99, -2, -114, 27, 6);
    spineLineTo(ctx, spine, -114, 27, -92, 3, 4);
    spineCubicTo(ctx, spine, -92, 3, -56, 16, -10, 22, 46, 18, 7);
    spineQuadTo(ctx, spine, 46, 18, 78, 15, 104, 3 + jawOpen, 4);
    spineLineTo(ctx, spine, 104, 3 + jawOpen, 78, 1, 2);
    spineLineTo(ctx, spine, 78, 1, 106, -1, 2);
    spineQuadTo(ctx, spine, 106, -1, 84, -15, 46, -21, 4);
    spineCubicTo(ctx, spine, 46, -21, -8, -24, -56, -15, -92, -2, 7);
    ctx.closePath();
  };

  const rollRad = Math.sin(phase) * 0.06;
  const roll = computeRollForeshortening(rollRad);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(whale.angle);
  if (whale.facing < 0) ctx.scale(-1, 1);
  if (whale.upsideDown) ctx.scale(1, -1);
  ctx.scale(whale.scale, whale.scale * roll.scaleY);

  // Far pectoral fin (Tier A near/far layering)
  const tFarFinPt = sampleSpine(spine, 42, 8);
  ctx.save();
  ctx.globalAlpha *= skinAlpha * 0.82;
  ctx.translate(tFarFinPt.x, tFarFinPt.y);
  ctx.rotate(-0.12 - grooveFold * 0.34 + tFarFinPt.tangentRad);
  ctx.fillStyle = '#162b47';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-12, 10, -25, 12);
  ctx.quadraticCurveTo(-14, 3, -3, -1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Main fusiform body with metallic navy -> steel-cobalt -> silver countershading
  ctx.save();
  ctx.globalAlpha *= skinAlpha;

  // 1st dorsal fin (sleek swept sickle with metallic gradient & rim light; folds flush as grooveFold -> 1)
  const dorsalLift = 1 - grooveFold * 0.85;
  const d1Grad = ctx.createLinearGradient(20, -17 - 20 * dorsalLift, 10, -17);
  d1Grad.addColorStop(0, '#386490');
  d1Grad.addColorStop(1, '#162c49');
  ctx.fillStyle = d1Grad;
  ctx.beginPath();
  ctx.moveTo(34, -18);
  ctx.quadraticCurveTo(22, -18 - 20 * dorsalLift, 4, -20 - 3 * dorsalLift);
  ctx.lineTo(2, -17);
  ctx.closePath();
  ctx.fill();
  if (dorsalLift > 0.25) {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.36)';
    ctx.lineWidth = rctx.zoomStroke(0.95);
    ctx.beginPath();
    ctx.moveTo(33, -18.2);
    ctx.quadraticCurveTo(21, -18 - 19.5 * dorsalLift, 4.5, -20 - 2.8 * dorsalLift);
    ctx.stroke();
  }

  // 2nd dorsal & anal fins (swept sickle fins with hydraulic lock gradient & rim light)
  const erect = 1 + finLock * 0.28;
  const d2Grad = ctx.createLinearGradient(-22, -29 * erect, -22, -15);
  if (finLock > 0.35) {
    d2Grad.addColorStop(0, '#7dd3fc');
    d2Grad.addColorStop(1, '#0284c7');
  } else {
    d2Grad.addColorStop(0, '#386490');
    d2Grad.addColorStop(1, '#162c49');
  }
  ctx.fillStyle = d2Grad;
  ctx.beginPath();
  ctx.moveTo(-18, -17);
  ctx.quadraticCurveTo(-24, -17 - 20 * erect, -32, -30 * erect);
  ctx.quadraticCurveTo(-25, -18, -28, -14.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = finLock > 0.35 ? 'rgba(224, 249, 255, 0.55)' : 'rgba(186, 230, 253, 0.36)';
  ctx.lineWidth = rctx.zoomStroke(0.9);
  ctx.beginPath();
  ctx.moveTo(-18.5, -17);
  ctx.quadraticCurveTo(-24, -17 - 19 * erect, -31.5, -29.5 * erect);
  ctx.stroke();

  const analGrad = ctx.createLinearGradient(-22, 14, -22, 28 * erect);
  if (finLock > 0.35) {
    analGrad.addColorStop(0, '#0284c7');
    analGrad.addColorStop(1, '#7dd3fc');
  } else {
    analGrad.addColorStop(0, '#162c49');
    analGrad.addColorStop(1, '#386490');
  }
  ctx.fillStyle = analGrad;
  ctx.beginPath();
  ctx.moveTo(-18, 16);
  ctx.quadraticCurveTo(-24, 16 + 18 * erect, -32, 28 * erect);
  ctx.quadraticCurveTo(-25, 16, -28, 13.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = finLock > 0.35 ? 'rgba(224, 249, 255, 0.45)' : 'rgba(186, 230, 253, 0.28)';
  ctx.beginPath();
  ctx.moveTo(-18.5, 16);
  ctx.quadraticCurveTo(-24, 16 + 17 * erect, -31.5, 27.5 * erect);
  ctx.stroke();

  // Golden-yellow finlets (#facc15) seated flush along the tapering caudal peduncle
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = 'rgba(254, 249, 195, 0.52)';
  ctx.lineWidth = rctx.zoomStroke(0.75);
  for (let i = 0; i < 6; i++) {
    const fx = -38 - i * 8.2;
    // Match exact dorsal/ventral peduncle taper (~14.8 px at x=-38 -> ~5.0 px at x=-79),
    // seating each finlet root 2.5 px inside the body so zero finlets ever float detached.
    const edgeY = 14.8 - i * 1.95;
    const rootY = Math.max(1.2, edgeY - 2.5);
    const tipY = edgeY + (4.5 - i * 0.34);

    const dt0 = sampleSpine(spine, fx, -rootY);
    const dt1 = sampleSpine(spine, fx - 4.2, -tipY);
    const dt2 = sampleSpine(spine, fx - 6.2, -(rootY - 1.2));
    ctx.beginPath();
    ctx.moveTo(dt0.x, dt0.y);
    ctx.lineTo(dt1.x, dt1.y);
    ctx.lineTo(dt2.x, dt2.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const vb0 = sampleSpine(spine, fx, rootY);
    const vb1 = sampleSpine(spine, fx - 4.2, tipY);
    const vb2 = sampleSpine(spine, fx - 6.2, rootY - 1.2);
    ctx.beginPath();
    ctx.moveTo(vb0.x, vb0.y);
    ctx.lineTo(vb1.x, vb1.y);
    ctx.lineTo(vb2.x, vb2.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Fusiform body + lunate caudal fin
  const bodyGrad = ctx.createLinearGradient(0, -24, 0, 22);
  bodyGrad.addColorStop(0, '#173052');
  bodyGrad.addColorStop(0.38, '#3b6998');
  bodyGrad.addColorStop(0.72, '#93c5fd');
  bodyGrad.addColorStop(1, '#dbeafe');
  ctx.fillStyle = bodyGrad;
  traceBody();
  ctx.fill();

  // Sunlit dorsal caustics wrapping over the metallic navy back (0-65 m)
  if (whale.depth < 65 && xa < 0.92) {
    const causticAlpha = Math.max(0, 1 - whale.depth / 65) * 0.34;
    if (causticAlpha > 0.02) {
      ctx.save();
      traceBody();
      ctx.clip();
      drawDorsalCaustics(ctx, time, -88, 104, -24, 4, causticAlpha, rctx.zoomStroke(2.2));
      ctx.restore();
    }
  }

  // Dorsal specular rim light
  ctx.strokeStyle = whale.depth < 120 ? 'rgba(224, 246, 255, 0.5)' : 'rgba(186, 230, 253, 0.34)';
  ctx.lineWidth = rctx.zoomStroke(1.35);
  ctx.lineCap = 'round';
  ctx.beginPath();
  spineMoveTo(ctx, spine, 96, -5);
  spineQuadTo(ctx, spine, 96, -5, 40, -22, -46, -13, 6);
  ctx.stroke();

  // Eye + crisp specular highlight
  const tEyePt = sampleSpine(spine, 82, -5);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(tEyePt.x, tEyePt.y, 4.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(tEyePt.x + 1.5, tEyePt.y - 1.3, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // 3D recessed gill operculum (shadowed gill slit crescent + metallic plate highlight)
  const g1 = sampleSpine(spine, 59.2, 1.2);
  const g2 = sampleSpine(spine, 58, 1);
  const g3 = sampleSpine(spine, 56.2, 0.5);
  ctx.strokeStyle = 'rgba(7, 17, 34, 0.62)';
  ctx.lineWidth = rctx.zoomStroke(2.3);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(g1.x, g1.y, 13.4, -0.66, 0.68);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = rctx.zoomStroke(1.1);
  ctx.beginPath();
  ctx.arc(g2.x, g2.y, 13, -0.65, 0.68);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.44)';
  ctx.lineWidth = rctx.zoomStroke(1.15);
  ctx.beginPath();
  ctx.arc(g3.x, g3.y, 12.2, -0.54, 0.46);
  ctx.stroke();

  // Near pectoral fin (folds smoothly into body groove when grooveFold -> 1)
  const tNearFinPt = sampleSpine(spine, 46, 5);
  ctx.save();
  ctx.translate(tNearFinPt.x, tNearFinPt.y);
  ctx.rotate(-0.12 - grooveFold * 0.34 + tNearFinPt.tangentRad);
  const finGrad = ctx.createLinearGradient(0, -1, -28, 14);
  finGrad.addColorStop(0, '#3b6896');
  finGrad.addColorStop(1, '#1e3a5f');
  ctx.fillStyle = finGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-13, 12, -29, 13.5);
  ctx.quadraticCurveTo(-16, 3.5, -3, -1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
  ctx.lineWidth = rctx.zoomStroke(1.0);
  ctx.beginPath();
  ctx.moveTo(-2, -0.5);
  ctx.quadraticCurveTo(-15, 4.0, -28.5, 13);
  ctx.stroke();
  ctx.restore();

  ctx.restore();

  // Layer 1: Radiographic Glass Shell + Cyan Rim
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.fillStyle = 'rgba(14, 52, 92, 0.24)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = rctx.zoomStroke(1.5);
    traceBody();
    ctx.fill();
    ctx.stroke();

    drawBluefinTunaOrgans(ctx, rctx, whale, finLock, grooveFold, time, spine);
    ctx.restore();
  }

  ctx.restore();

  if (xa > 0.05) {
    ctx.save();
    ctx.globalAlpha = xa;
    drawBluefinTunaOrganLabels(ctx, rctx, whale, x, y, inspectZoom, spine);
    ctx.restore();
  }
}
