/**
 * @fileoverview Shared helpers, context types, and pure geometry/thermal utilities for episode renderers.
 */

import { applyHeroInspect } from "../data.js";
import type { HeroInspectTransform } from "../data.js";
import {
  HUD_FALLBACK_TOP_INSET,
  HUD_PILL_PAD,
  isCompactCanvas,
  isLandscapePhone,
  isUprightPhone,
  topRightOnUprightPhone,
  UPRIGHT_PHONE_PANEL_TOP_PX,
  landscapePhoneRightCardY,
  layoutXrayOrganPills,
  replayPillTopY,
  usableHudLayout,
  xrayPillMetrics,
  type HudLayout,
  type HudRect,
  type XrayOrganPillInput,
  type XrayOrganPillLayoutOpts,
  type XrayOrganPillPlaced,
  isShortSideCard,
} from "./hudLayout.js";
import type {
  EpisodeFeatureId,
  BubbleNetState,
} from "../types.js";
import { drawHighlightCircle } from "./animalNames.js";
import type { DepthSnowParticle } from "./depth25d.js";
import type { SceneLabelRequest } from "./sceneLabels.js";



export interface EpisodeRenderContext {
  depthToY(depthMeters: number, cameraDepth: number, pxPerMeter: number): number;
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
  getCachedGradient(key: string, factory: () => CanvasGradient): CanvasGradient;
  /** Live HUD clearance measured by the UI layer (`null` until the first measurement). */
  readonly hudLayout?: HudLayout | null;
  /** Active 2× X-Ray Inspect Zoom of this episode's hero (`null` at 1×), per `plans/fixes/hero-inspect-zoom`. */
  readonly heroInspect?: HeroInspectTransform | null;
  /** Canvas device-pixel ratio, needed to apply the screen-space inspect zoom on top of local transforms. */
  readonly dpr?: number;
  /** Screen rect of the 2× Inspect badge while it shows; hero pills treat it as an exclusion. */
  readonly heroInspectBadge?: HudRect | null;
  /** Optional per-frame collector for placed Tier 1 pill rects so transient popups keep clear. */
  recordXrayPillRect?(rect: HudRect): void;
  /** Optional per-frame collector for the centralized 4-slot SceneLabelManager. */
  enqueueSceneLabel?(req: SceneLabelRequest, alpha: number, exclusions?: ReadonlyArray<HudRect>): void;
  addSceneExclusion?(rect: HudRect): void;
  /** Phones: keeps a big word until labels and cards are drawn. False elsewhere: draw it now. */
  deferSplash?(
    text: string,
    life: number,
    obstacles: ReadonlyArray<HudRect>,
    targetCircle?: { readonly x: number; readonly y: number; readonly r: number }
  ): boolean;
  /** Active species / episode key for X-Ray label priority ordering. */
  readonly speciesKey?: string | null;
  /** Simulation time in seconds (`state.time`) for pause-safe panel cadence throttling. */
  readonly sceneTimeSec?: number;
  /** Context key for resetting panel cadence on story/chapter switch. */
  readonly sceneCtxKey?: string;
  /** The visitor asked their device for less motion. */
  readonly reducedMotion?: boolean;
  /** Shared deterministic 3D snow/particle field for 2.5D episode water columns. */
  readonly depthSnow?: readonly DepthSnowParticle[];
}


/**
 * Starts drawing the episode hero under the 2× X-Ray Inspect Zoom: dims the scene behind the hero with the
 * same spotlight scrim as the Hero Divers, then pre-multiplies a screen-space `dest + s·(p − pivot)` map onto
 * whatever local transform is current (camera zoom, shake). Returns `true` when it pushed a `ctx.save()`,
 * to be passed to `endHeroInspect`.
 */
export function beginHeroInspect(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  scrim = true,
  heroFeatures?: readonly EpisodeFeatureId[]
): boolean {
  const xf = heroInspectFor(rctx, heroFeatures);
  if (!xf) return false;
  const dpr = rctx.dpr ?? 1;
  ctx.save();
  if (scrim) {
    const zoomStep = Math.round(xf.t * 20);
    const spotAlpha = zoomStep / 20;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.translate(xf.dx, xf.dy);
    const spot = rctx.getCachedGradient(`zoom_spot_${zoomStep}`, () => {
      const g = ctx.createRadialGradient(0, 0, 36, 0, 0, 340);
      g.addColorStop(0, `rgba(2, 12, 28, ${0.56 * spotAlpha})`);
      g.addColorStop(0.65, `rgba(2, 10, 24, ${0.34 * spotAlpha})`);
      g.addColorStop(1, 'rgba(2, 10, 24, 0)');
      return g;
    });
    ctx.fillStyle = spot;
    ctx.beginPath();
    ctx.arc(0, 0, 340, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const local = ctx.getTransform();
  const zoom = new DOMMatrix([xf.s, 0, 0, xf.s, dpr * (xf.dx - xf.s * xf.px), dpr * (xf.dy - xf.s * xf.py)]);
  ctx.setTransform(zoom.multiply(local));
  return true;
}


/**
 * The active inspect transform when it applies to the hero animal owning `heroFeatures` (all heroes when
 * omitted). Two-hero episodes (orca pod vs. the Weddell seal) pass each animal's features so only the
 * inspected one is magnified.
 */
export function heroInspectFor(
  rctx: EpisodeRenderContext,
  heroFeatures?: readonly EpisodeFeatureId[]
): HeroInspectTransform | null {
  const xf = rctx.heroInspect ?? null;
  if (!xf || !heroFeatures || xf.featureId === undefined) return xf;
  return heroFeatures.some((id) => id === xf.featureId) ? xf : null;
}


/** Inspect zoom progress `0…1` (used to fade fixed insets while the hero is magnified, Decision 4). */
export function heroInspectT(rctx: EpisodeRenderContext): number {
  return rctx.heroInspect?.t ?? 0;
}


/** Ends a `beginHeroInspect` block. */
export function endHeroInspect(ctx: CanvasRenderingContext2D, pushed: boolean): void {
  if (pushed) ctx.restore();
}


/**
 * Draws a crisp museum-diagram dotted leader line with a glowing pinpoint anchor dot,
 * allowing explanatory text pills to sit in quiet margins without covering live actors.
 */
export function drawDottedCalloutLeader(
  ctx: CanvasRenderingContext2D,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  strokeColor: string,
  dotColor: string
): void {
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.3;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  const midX = fromX + (toX - fromX) * 0.42;
  ctx.lineTo(midX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = dotColor;
  ctx.beginPath();
  ctx.arc(toX, toY, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}


export { layoutXrayOrganPills };

export type { XrayOrganPillInput, XrayOrganPillLayoutOpts, XrayOrganPillPlaced };


/**
 * Renders canonical DeepForagers Hero-Diver-style upright X-Ray organ callout pills
 * (10.5px Nunito, dark navy pill, 1px organ-matched border, dotted leader, pinpoint dot)
 * per `rules/standards/x-ray-spec.md`.
 */
export function drawXrayOrganPills(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  pills: ReadonlyArray<XrayOrganPillInput>,
  width: number,
  height: number,
  xrayAlpha: number,
  opts: XrayOrganPillLayoutOpts & {
    /**
     * Pills anchor on the episode hero: follow its 2× Inspect Zoom (slot offsets stay unscaled). Pass the
     * hero features per pill (`null` = not on a hero) when one call labels two heroes and the scenery.
     */
    readonly onHero?: boolean | ReadonlyArray<readonly EpisodeFeatureId[] | null>;
  } = {}
): void {
  if (xrayAlpha <= 0.04 || pills.length === 0) return;
  const { onHero, ...layoutOpts } = opts;
  if (onHero && rctx.heroInspect) {
    pills = pills.map((p, i) => {
      const xf =
        onHero === true ? rctx.heroInspect ?? null : onHero[i] ? heroInspectFor(rctx, onHero[i] ?? undefined) : null;
      if (!xf) return p;
      const organ = applyHeroInspect(xf, p.organ.x, p.organ.y);
      return {
        ...p,
        organ,
        slot: { x: organ.x + (p.slot.x - p.organ.x), y: organ.y + (p.slot.y - p.organ.y) },
      };
    });
  }
  const metrics = xrayPillMetrics(width);
  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, xrayAlpha));
  ctx.font = metrics.font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  const measured = pills.map((p) => ({
    ...p,
    bw: ctx.measureText(p.text).width + metrics.padX,
  }));
  const badge = onHero ? rctx.heroInspectBadge ?? null : null;
  const allExclusions = badge ? [...(layoutOpts.exclusions ?? []), badge] : layoutOpts.exclusions;

  // Centralized 4-slot manager path (`plans/features/text-labels`):
  // enqueue into the frame collector so X-Ray pills, spotlights, and scene labels share 4 fixed slots.
  if (rctx.enqueueSceneLabel) {
    const labelAlpha = Math.max(0, Math.min(1, xrayAlpha));
    for (const p of measured) {
      rctx.enqueueSceneLabel(
        {
          id: p.id ? `xray:${rctx.speciesKey ?? 'ep'}:${p.id}` : `xray:${rctx.speciesKey ?? 'ep'}:${p.text.split(/[•·(:]/)[0]!.trim().toLowerCase()}`,
          text: p.text,
          color: p.color,
          kind: 'xray',
          anchor: p.organ,
          bw: p.bw,
          bh: metrics.height,
        },
        labelAlpha,
        allExclusions
      );
    }
    ctx.restore();
    return;
  }

  const placed = layoutXrayOrganPills(measured, width, height, {
    hud: rctx.hudLayout,
    ...layoutOpts,
    ...(allExclusions ? { exclusions: allExclusions } : {}),
  });

  for (const p of placed) {
    rctx.recordXrayPillRect?.({ x: p.lx - p.bw / 2, y: p.ly - p.bh / 2, w: p.bw, h: p.bh });
    ctx.strokeStyle = `${p.color}99`;
    ctx.lineWidth = 1.15;
    ctx.setLineDash([3, 3.5]);
    ctx.beginPath();
    ctx.moveTo(p.organ.x, p.organ.y);
    ctx.lineTo(p.lx, p.ly);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.organ.x, p.organ.y, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(4, 12, 28, 0.84)';
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 1;
    rctx.roundRect(ctx, p.lx - p.bw / 2, p.ly - p.bh / 2, p.bw, p.bh, metrics.radius);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fbff';
    ctx.fillText(p.text, p.lx, p.ly + metrics.baselineOffset);
  }
  ctx.restore();
}


/**
 * Draws the canonical DeepForagers X-Ray beating heart silhouette (`#ff3b5c` + soft systolic glow)
 * in the current transform coordinate space.
 */
export function drawIconicXrayHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  beatPulse: number,
  px = 0
): void {
  const hs = radius * (1 + beatPulse * 0.3);
  ctx.save();
  ctx.translate(x, y);
  const hg = ctx.createRadialGradient(0, 0, 0, 0, 0, hs * 2.5);
  hg.addColorStop(0, `rgba(255, 59, 92, ${0.52 + beatPulse * 0.3})`);
  hg.addColorStop(1, 'rgba(255, 59, 92, 0)');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(0, 0, hs * 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ff3b5c';
  ctx.beginPath();
  ctx.moveTo(0, hs);
  ctx.bezierCurveTo(-hs * 1.4, hs * 0.2, -hs * 1.4, -hs * 1.2, 0, -hs * 0.6);
  ctx.bezierCurveTo(hs * 1.4, -hs * 1.2, hs * 1.4, hs * 0.2, 0, hs);
  ctx.closePath();
  ctx.fill();
  if (px > 0) {
    ctx.strokeStyle = 'rgba(255, 228, 236, 0.72)';
    ctx.lineWidth = 0.9 * px;
    ctx.stroke();
  }
  ctx.restore();
}


/** Screen pose of the lead humpback (the bubble-net hero), shared by the renderer and hit-testing. */
export interface BubbleNetLeadPose {
  readonly wx: number;
  readonly wy: number;
  readonly angle: number;
  readonly facing: 1 | -1;
  readonly scale: number;
}


export function computeBubbleNetLeadPose(ep: BubbleNetState, anchorSx: number, leadY: number): BubbleNetLeadPose {
  // Foreground hero whale scale-up (1.0x spiral -> 1.42x foreground close-up during Ch 2 lunge & Ch 3 filtration)
  const heroZoom = ep.chapter >= 2 ? Math.min(1, Math.max(0, (ep.storyTimeSec - 50) / 5.5)) : 0;
  const foregroundScale = 1.0 + 0.42 * heroZoom;
  const leadSin = Math.sin(ep.spiralAngleRad);
  if (ep.chapter === 0 || ep.chapter === 1) {
    return {
      wx: anchorSx + Math.cos(ep.spiralAngleRad) * ep.spiralRadiusPx,
      wy: leadY + leadSin * 14,
      angle: leadSin < 0 ? 0.06 : -0.06,
      facing: leadSin >= 0 ? -1 : 1,
      scale: leadSin >= 0 ? 1.0 : 0.84,
    };
  }
  if (ep.chapter === 2) {
    const pitch = ep.lungeProgress > 0.04 ? -Math.PI * 0.47 : -Math.PI * 0.25;
    const swayX = (1 - ep.lungeProgress) * Math.cos(ep.spiralAngleRad) * 14;
    return { wx: anchorSx + swayX, wy: leadY, angle: pitch, facing: 1, scale: foregroundScale };
  }
  // Chapter 3: settle smoothly into a horizontal underwater close-up at ~20 m for baleen filtration
  const pitch = ep.lungeProgress > 0.02 ? -Math.PI * 0.46 * ep.lungeProgress + 0.04 * (1 - ep.lungeProgress) : 0.04;
  return { wx: anchorSx - 28 * (1 - ep.lungeProgress), wy: leadY, angle: pitch, facing: 1, scale: foregroundScale };
}


/** True when screen point (`x`, `y`) lies on the lead humpback's body (local art spans x −108…78). */
export function isOnBubbleNetLead(ep: BubbleNetState, anchorSx: number, leadY: number, x: number, y: number): boolean {
  const pose = computeBubbleNetLeadPose(ep, anchorSx, leadY);
  const c = Math.cos(-pose.angle);
  const sn = Math.sin(-pose.angle);
  const dx = x - pose.wx;
  const dy = y - pose.wy;
  const lx = ((dx * c - dy * sn) / pose.scale) * pose.facing;
  const ly = (dx * sn + dy * c) / pose.scale;
  const halfH = 34 + 36 * Math.max(ep.jawGape, ep.throatExpansion);
  return ((lx + 15) / 100) ** 2 + ((ly - 6) / halfH) ** 2 <= 1;
}


// ---------------------------------------------------------------------------
// 12. Galápagos Marine Iguana — "The Sun-Powered Cold-Current Diver"
// Fixed split-waterline close-up: sky, sun & Fernandina's volcano above; black lava shore, emerald
// Cromwell Current, red algae garden and the iguana below. Scene depths are real metres drawn at
// `ep.scenePxPerM`, with the waterline at the global camera's surface line.
// ---------------------------------------------------------------------------

export function igHash(i: number, k: number): number {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

export function igLerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function igClamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}


export const IG_THERMAL_STOPS: readonly (readonly [number, readonly [number, number, number]])[] = [
  [20, [30, 58, 138]],
  [25, [14, 165, 233]],
  [29, [168, 85, 247]],
  [33, [249, 115, 22]],
  [37, [253, 224, 71]],
];


/** Thermal-camera colour for a body temperature (°C): deep blue → sky → violet → orange → yellow. */
export function iguanaThermalRgb(tempC: number): [number, number, number] {
  const stops = IG_THERMAL_STOPS;
  const first = stops[0]!;
  if (tempC <= first[0]) return [first[1][0], first[1][1], first[1][2]];
  for (let i = 1; i < stops.length; i++) {
    const [t1, c1] = stops[i]!;
    if (tempC <= t1) {
      const [t0, c0] = stops[i - 1]!;
      const u = (tempC - t0) / (t1 - t0);
      return [
        Math.round(igLerp(c0[0], c1[0], u)),
        Math.round(igLerp(c0[1], c1[1], u)),
        Math.round(igLerp(c0[2], c1[2], u)),
      ];
    }
  }
  const last = stops[stops.length - 1]!;
  return [last[1][0], last[1][1], last[1][2]];
}


/** Vertical body-heat thermometer (20–38°C) with the 27°C "turn back" line and the 17°C water note. */
/** Screen rect of the Iguana Body Heat thermometer (Tier 4), shared by the card and pill exclusions. */
export function iguanaThermometerRect(width: number, height: number): HudRect {
  const landscapePhone = isLandscapePhone(width, height);
  const compact = width < 640 || landscapePhone;
  const w = compact ? 104 : 114;
  const tubeH = isShortSideCard(width, height) ? 62 : compact ? 86 : Math.max(114, Math.min(168, height * 0.2));
  const h = tubeH + 126;
  // Right edge, below the Expedition card and clear of the mission panel on the left
  const x = width - w - 16;
  // Phones: up in the sky under the top HUD bar (or vertically centered above Kame on landscape phones)
  const y = landscapePhone
    ? landscapePhoneRightCardY(height, h)
    : compact
      ? 118
      : Math.max(250, Math.min(height - h - 150, height * 0.34));
  return topRightOnUprightPhone({ x, y, w, h }, width, height);
}

export function sfLerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function sfClamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}


export const SF_THERMAL_STOPS: readonly (readonly [number, readonly [number, number, number]])[] = [
  [5, [30, 58, 138]],
  [10, [14, 165, 233]],
  [15, [168, 85, 247]],
  [20, [249, 115, 22]],
  [26, [253, 224, 71]],
];


export function sfRamp(stops: typeof SF_THERMAL_STOPS, v: number): [number, number, number] {
  const first = stops[0]!;
  if (v <= first[0]) return [first[1][0], first[1][1], first[1][2]];
  for (let i = 1; i < stops.length; i++) {
    const [v1, c1] = stops[i]!;
    if (v <= v1) {
      const [v0, c0] = stops[i - 1]!;
      const u = (v - v0) / (v1 - v0);
      return [Math.round(sfLerp(c0[0], c1[0], u)), Math.round(sfLerp(c0[1], c1[1], u)), Math.round(sfLerp(c0[2], c1[2], u))];
    }
  }
  const last = stops[stops.length - 1]!;
  return [last[1][0], last[1][1], last[1][2]];
}


/** Thermal-camera colour for a temperature (°C), tuned for the 5–28°C range of the swordfish dive. */
export function swordfishThermalRgb(tempC: number): [number, number, number] {
  return sfRamp(SF_THERMAL_STOPS, tempC);
}


/** Two-tube Water vs Eye thermometer (5–30°C) with the "+N°C" bracket and the vision / snapshot readout. */
/** Screen rect of the Swordfish Water-vs-Eye temperature panel (Tier 4). */
export function swordfishTempPanelRect(width: number, height: number): HudRect {
  const landscapePhone = isLandscapePhone(width, height);
  const compact = width < 640 || landscapePhone;
  const w = compact ? 104 : 128;
  const tubeH = compact ? 56 : Math.max(110, Math.min(160, height * 0.2));
  const h = tubeH + 118;
  const x = width - w - (compact ? 10 : 16);
  // Phones: tucked under the top HUD bar (or vertically centered above Kame on landscape phones)
  const y = landscapePhone
    ? landscapePhoneRightCardY(height, h)
    : compact
      ? 100
      : Math.max(250, Math.min(height - h - 150, height * 0.34));
  return topRightOnUprightPhone({ x, y, w, h }, width, height);
}


/** Screen rect of the Gannet Ballistic Telemetry card (Tier 4). */
export function gannetTelemetryCardRect(width: number, height: number): HudRect {
  const landscapePhone = isLandscapePhone(width, height);
  const compact = width < 640 || landscapePhone;
  const w = compact ? 112 : 140;
  const h = (compact ? 58 : 96) + 122;
  const x = width - w - (compact ? 10 : 16);
  const y = landscapePhone
    ? landscapePhoneRightCardY(height, h)
    : compact
      ? 100
      : Math.max(230, Math.min(height - h - 148, height * 0.34));
  return topRightOnUprightPhone({ x, y, w, h }, width, height);
}


/** Fonts and geometry of the Cuttlefish Skin & Buoyancy card (Tier 4). */
export interface CuttlefishCardLayout {
  readonly w: number;
  readonly h: number;
  readonly radius: number;
  readonly pad: number;
  readonly titleFont: string;
  readonly titleY: number;
  readonly stripY: number;
  readonly stripH: number;
  readonly waveFont: string;
  readonly rowsGap: number;
  readonly rowStep: number;
  readonly labelFont: string;
  readonly valueFont: string;
  readonly barOffset: number;
  readonly barH: number;
  readonly badgeGap: number;
  readonly badgeH: number;
  readonly badgeInset: number;
  readonly badgeFont: string;
  readonly badgeTextY: number;
  /** The compact card drops `Depth`: the phone telemetry bar already shows it. */
  readonly showDepth: boolean;
}

const CUTTLEFISH_CARD_FONTS = {
  titleFont: '800 9.5px Outfit, Nunito, sans-serif',
  waveFont: '800 9px Nunito, sans-serif',
  labelFont: '700 10px Nunito, sans-serif',
  valueFont: '800 11px Nunito, sans-serif',
  badgeFont: '800 9.2px Nunito, sans-serif',
} as const;

const CUTTLEFISH_CARD_DESKTOP: CuttlefishCardLayout = Object.freeze({
  ...CUTTLEFISH_CARD_FONTS,
  w: 148, h: 196, radius: 14, pad: 11, titleY: 17, stripY: 25, stripH: 34, rowsGap: 18, rowStep: 17,
  barOffset: 6, barH: 5, badgeGap: 13, badgeH: 22, badgeInset: 10, badgeTextY: 14, showDepth: true,
});

/** Same type sizes as desktop (plans/fixed/xray-pill-followup): it saves height by a slimmer strip and one fewer row. */
const CUTTLEFISH_CARD_COMPACT: CuttlefishCardLayout = Object.freeze({
  ...CUTTLEFISH_CARD_FONTS,
  w: 148, h: 156, radius: 14, pad: 11, titleY: 17, stripY: 24, stripH: 22, rowsGap: 17, rowStep: 16,
  barOffset: 6, barH: 5, badgeGap: 11, badgeH: 22, badgeInset: 10, badgeTextY: 14, showDepth: false,
});

export function cuttlefishCardLayout(w: number, h?: number): CuttlefishCardLayout {
  return isCompactCanvas(w, h) ? CUTTLEFISH_CARD_COMPACT : CUTTLEFISH_CARD_DESKTOP;
}

/** Screen rect of the Cuttlefish Skin & Buoyancy card (Tier 4). */
export function cuttlefishTelemetryCardRect(w: number, h: number): HudRect {
  const landscapePhone = isLandscapePhone(w, h);
  const compact = isCompactCanvas(w, h);
  const { w: boxW, h: boxH } = cuttlefishCardLayout(w, h);
  const x = w - boxW - (compact ? 10 : 14);
  const y = landscapePhone
    ? landscapePhoneRightCardY(h, boxH)
    : compact
      ? HUD_FALLBACK_TOP_INSET + HUD_PILL_PAD
      : Math.max(96, Math.min(h - 142 - boxH, h * 0.5 - boxH * 0.5));
  return topRightOnUprightPhone({ x, y, w: boxW, h: boxH }, w, h);
}


/** Centre y for a top Beat A "1.0× REAL SPEED" badge: 108 on desktop, below the measured top HUD on phones. */
export function realSpeedBadgeY(hud: HudLayout | null | undefined): number {
  return Math.max(108, (hud?.topInset ?? HUD_FALLBACK_TOP_INSET) + 22);
}


export function drawSplashText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  viewportWidth: number,
  alpha = 1,
  reducedMotion = false,
  fittedFontPx?: number
): void {
  if (alpha <= 0.02) return;
  const compact = viewportWidth <= 640;
  let fontPx = fittedFontPx ?? (compact ? 22 : 32);
  const maxW = Math.max(120, viewportWidth - 36);
  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, alpha));
  ctx.font = `400 ${fontPx}px Chewy, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  const measuredW = ctx.measureText(text).width;
  if (measuredW > maxW && measuredW > 0) {
    fontPx = Math.max(18, Math.floor(fontPx * (maxW / measuredW)));
    ctx.font = `400 ${fontPx}px Chewy, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.translate(cx, cy);
  if (!reducedMotion) {
    ctx.rotate((-4 * Math.PI) / 180);
  }
  const grad = ctx.createLinearGradient(0, -fontPx * 0.5, 0, fontPx * 0.5);
  let fillStyle: string | CanvasGradient = '#2fb4e6';
  if (grad && typeof grad.addColorStop === 'function') {
    grad.addColorStop(0, '#6fdcee');
    grad.addColorStop(0.5, '#2fb4e6');
    grad.addColorStop(1, '#4a74e0');
    fillStyle = grad;
  }

  ctx.shadowColor = 'rgba(7, 26, 51, 0.85)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 3.5;
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.strokeStyle = '#071a33';
  ctx.lineWidth = compact ? 4 : 5.5;
  ctx.strokeText(text, 0, 0);

  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = fillStyle;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}


export function drawFrameSplash(
  ctx: CanvasRenderingContext2D,
  text: string,
  _rawWorldX: number,
  _anchorY: number,
  life: number,
  w: number,
  h: number,
  hud: HudLayout | null | undefined,
  obstacles: ReadonlyArray<HudRect>,
  reducedMotion: boolean,
  preferredSlot: 0 | 1 = 0
): HudRect | null {
  const compact = isCompactCanvas(w, h);
  const usable = usableHudLayout(hud, w, h);
  const topInset = usable ? usable.topInset : HUD_FALLBACK_TOP_INSET;
  const bottomInset = usable ? usable.bottomInset : (compact ? 380 : 190);
  const allObs: HudRect[] = [...(usable ? usable.obstacles : []), ...obstacles];
  let fontPx = compact ? 22 : 32;
  const pad = 8;
  const minY = topInset + pad + fontPx * 0.6;
  const maxY = h - bottomInset - pad - fontPx * 0.6;
  if (maxY < minY) return null;

  const maxW = Math.max(120, w - 36);
  ctx.save();
  ctx.font = `400 ${fontPx}px Chewy, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  let measuredW = ctx.measureText(text).width;
  if (measuredW > maxW && measuredW > 0) {
    fontPx = Math.max(18, Math.floor(fontPx * (maxW / measuredW)));
    ctx.font = `400 ${fontPx}px Chewy, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    measuredW = ctx.measureText(text).width;
  }
  ctx.restore();
  const textW = Math.min(maxW + 12, measuredW + 12);
  const boxH = fontPx * 1.15;
  const rawX = w * 0.5;
  const tiltRise = reducedMotion ? 0 : Math.sin((4 * Math.PI) / 180) * (textW * 0.5);
  const topSpot = { cx: rawX, cy: Math.max(topInset + 36 + fontPx * 0.6 + tiltRise, 150) };
  const botSpot = { cx: rawX, cy: Math.min(maxY, h - 130) };
  const candidates = preferredSlot === 1 ? [botSpot, topSpot] : [topSpot, botSpot];
  let chosen: { cx: number; cy: number } | null = null;
  for (const c of candidates) {
    if (c.cy < minY || c.cy > maxY) continue;
    const blocked = allObs.some(
      (r) =>
        c.cx + textW * 0.5 > r.x - pad &&
        c.cx - textW * 0.5 < r.x + r.w + pad &&
        c.cy + boxH * 0.5 > r.y - pad &&
        c.cy - boxH * 0.5 < r.y + r.h + pad
    );
    if (!blocked) {
      chosen = c;
      break;
    }
  }
  if (!chosen) return null;
  const fadeOut = Math.min(1, Math.max(0, life) / 0.35);
  drawSplashText(ctx, text, chosen.cx, chosen.cy, w, fadeOut, reducedMotion);
  return { x: chosen.cx - textW * 0.5, y: chosen.cy - boxH * 0.5, w: textW, h: boxH };
}


export function flushSceneLabelsToCanvas(
  ctx: CanvasRenderingContext2D,
  manager: { update: Function },
  nowSec: number,
  ctxKey: string,
  focal: { readonly x: number; readonly y: number },
  pending: ReadonlyArray<{ req: SceneLabelRequest; alpha: number }>,
  exclusions: ReadonlyArray<HudRect>,
  inspectZoom: number,
  w: number,
  h: number,
  hud: HudLayout | null | undefined,
  roundRect: (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => void
): { pillRects: HudRect[]; spotlightRect: HudRect | null } {
  const dedup = new Map<string, { req: SceneLabelRequest; alpha: number }>();
  for (const item of pending) {
    const prev = dedup.get(item.req.id);
    if (!prev || (item.req.priority ?? 0) >= (prev.req.priority ?? 0)) dedup.set(item.req.id, item);
  }
  let resolvedFocal = focal;
  if (ctxKey.startsWith('ep:') && !ctxKey.includes(':brinicle:') && !ctxKey.includes(':hydrothermal:') && !ctxKey.includes(':whalefall:') && !ctxKey.includes(':brine_pool:') && !ctxKey.includes(':coral_spawning:') && pending.length > 0) {
    const xrayPts = pending
      .filter((p) => p.req.kind === 'xray' && p.req.anchor.x >= 0 && p.req.anchor.x <= w && p.req.anchor.y >= 0 && p.req.anchor.y <= h)
      .map((p) => p.req.anchor);
    const pts = xrayPts.length > 0 ? xrayPts : pending.map((p) => p.req.anchor);
    if (pts.length > 0) {
      resolvedFocal = {
        x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
        y: pts.reduce((s, p) => s + p.y, 0) / pts.length,
      };
    }
  }
  const placed = manager.update(nowSec, ctxKey, resolvedFocal, [...dedup.values()].map((x) => x.req), w, h, {
    hud,
    exclusions,
    inspectZoom,
  }) as Array<Parameters<typeof drawPlacedSceneLabel>[2]>;
  const pillRects: HudRect[] = [];
  let spotlightRect: HudRect | null = null;
  if (placed.length === 0) return { pillRects, spotlightRect };
  const metrics = xrayPillMetrics(w, h);
  ctx.save();
  ctx.font = metrics.font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (const lbl of placed) {
    const baseAlpha = lbl.fadingOut ? 1 : (dedup.get(lbl.id)?.alpha ?? 1);
    const rect = drawPlacedSceneLabel(ctx, roundRect, lbl, baseAlpha, metrics.radius, metrics.baselineOffset);
    if (!rect) continue;
    pillRects.push(rect);
    if (lbl.kind === 'spotlight' && !lbl.fadingOut) spotlightRect = rect;
  }
  ctx.restore();
  return { pillRects, spotlightRect };
}


/** Draws a placed SceneLabelManager pill with dashed leader line, pinpoint dot, and dark-navy border. */
export function drawPlacedSceneLabel(
  ctx: CanvasRenderingContext2D,
  roundRect: (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => void,
  lbl: {
    readonly id: string;
    readonly kind: string;
    readonly text: string;
    readonly color: string;
    readonly anchor: { readonly x: number; readonly y: number };
    readonly lx: number;
    readonly ly: number;
    readonly bw: number;
    readonly bh: number;
    readonly alpha: number;
    readonly fadingOut: boolean;
  },
  baseAlpha: number,
  radius: number,
  baselineOffset: number
): HudRect | null {
  const drawAlpha = Math.max(0, Math.min(1, lbl.alpha * baseAlpha));
  if (drawAlpha <= 0.01) return null;
  const rect: HudRect = {
    x: lbl.lx - lbl.bw / 2,
    y: lbl.ly - lbl.bh / 2,
    w: lbl.bw,
    h: lbl.bh,
  };
  ctx.globalAlpha = drawAlpha;
  ctx.strokeStyle = `${lbl.color}99`;
  ctx.lineWidth = lbl.kind === 'spotlight' ? 1.4 : 1.15;
  ctx.setLineDash([3, 3.5]);
  ctx.beginPath();
  ctx.moveTo(lbl.anchor.x, lbl.anchor.y);
  ctx.lineTo(lbl.lx, lbl.ly);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = lbl.color;
  ctx.beginPath();
  ctx.arc(lbl.anchor.x, lbl.anchor.y, lbl.kind === 'spotlight' ? 3 : 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = lbl.kind === 'spotlight' ? 'rgba(4, 15, 34, 0.88)' : 'rgba(4, 12, 28, 0.84)';
  ctx.strokeStyle = lbl.color;
  ctx.lineWidth = lbl.kind === 'spotlight' ? 1.25 : 1;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, radius);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8fbff';
  ctx.fillText(lbl.text, lbl.lx, lbl.ly + baselineOffset);
  return rect;
}


function isReplaySignText(text: string): boolean {
  return /REAL SPEED|REWIND|SLOW-MO|Time-lapse|0\.25×/i.test(text);
}


const BANNER_MAX_SEC = 3.0;
const _bannerState = new Map<string, { startedAt: number; lastSeenAt: number }>();
let _bannerCtxKey = '';
let _bannerLastTime = -Infinity;

/** Resets the 3 s kinetic banner lifetime tracker (for tests / chapter switches). */
export function resetBannerSplashState(): void {
  _bannerState.clear();
  _bannerCtxKey = '';
  _bannerLastTime = -Infinity;
}

export function drawCuttlefishKineticBadge(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  _x: number,
  _y: number,
  text: string,
  color: string,
  w: number,
  h: number,
  extraObstacles: ReadonlyArray<HudRect> = [],
  signHud: HudLayout | null | undefined = rctx.hudLayout,
  targetCircle?: { readonly x: number; readonly y: number; readonly r: number }
): void {
  if (!isReplaySignText(text)) {
    const nowSec = rctx.sceneTimeSec ?? 0;
    const ctxKey = rctx.sceneCtxKey ?? '';
    if (ctxKey !== _bannerCtxKey || nowSec < _bannerLastTime - 0.05) {
      _bannerState.clear();
      _bannerCtxKey = ctxKey;
    }
    _bannerLastTime = nowSec;
    const prev = _bannerState.get(text);
    const entry = prev && nowSec - prev.lastSeenAt <= 0.6
      ? prev
      : { startedAt: nowSec, lastSeenAt: nowSec };
    entry.lastSeenAt = nowSec;
    _bannerState.set(text, entry);
    const elapsed = nowSec - entry.startedAt;
    if (elapsed >= BANNER_MAX_SEC) return;
    const life = Math.max(0.01, 1 - elapsed / BANNER_MAX_SEC);
    if (rctx.deferSplash?.(text, life, extraObstacles, targetCircle)) return;
    const rect = drawFrameSplash(ctx, text, w * 0.5, 100, life, w, h, rctx.hudLayout, extraObstacles, rctx.reducedMotion ?? false);
    if (rect && targetCircle && targetCircle.x >= 0 && targetCircle.x <= w && targetCircle.y >= 0 && targetCircle.y <= h) {
      drawHighlightCircle(ctx, targetCircle.x, targetCircle.y, targetCircle.r, Math.min(1, life / 0.35));
    }
    return;
  }
  drawReplayPill(ctx, rctx, text, w * 0.5, w, h, {
    ...REWIND_PILL_STYLE,
    hud: signHud,
    minW: 120,
    stroke: color,
    text: color,
  });
}


/** Screen rect of the Mantis Strike & Strain card (Tier 4). */
export function mantisTelemetryCardRect(w: number, h: number): HudRect {
  const boxW = 152;
  const boxH = 204;
  const y = isLandscapePhone(w, h)
    ? landscapePhoneRightCardY(h, boxH)
    : Math.max(96, Math.min(h - 142 - boxH, h * 0.5 - boxH * 0.5));
  return topRightOnUprightPhone({ x: w - boxW - 14, y, w: boxW, h: boxH }, w, h);
}


/** Placement of the barreleye "Through the Emerald Lens" inset: top left on upright phones, right side elsewhere. */
export function barreleyeLensGeometry(
  w: number,
  h: number
): { cx: number; cy: number; r: number; upright: boolean; rect: HudRect } {
  const upright = isCompactCanvas(w, h) && !isLandscapePhone(w, h);
  if (upright) return { cx: 74, cy: UPRIGHT_PHONE_PANEL_TOP_PX + 60, r: 60, upright, rect: { x: 14, y: UPRIGHT_PHONE_PANEL_TOP_PX, w: 120, h: 156 } };
  const r = 74;
  const cx = Math.min(w - 102, Math.max(r + 24, w - 98));
  const globeClearCy = h > 580 ? 316 : 216;
  const cy = Math.min(h - 175, Math.max(globeClearCy, Math.min(h * 0.44, 336)));
  return { cx, cy, r, upright, rect: { x: cx - 90, y: cy - r, w: 180, h: r * 2 + 22 } };
}

/**
 * Boxes along a line of text centred on `cx, cy` and turned by `angleRad`. In the chain the boxes hug the
 * letters; one box around a tilted label would also block the empty corners.
 */
export function tiltedLabelRects(
  cx: number,
  cy: number,
  textW: number,
  textH: number,
  angleRad: number
): HudRect[] {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const n = Math.abs(sin) < 0.02 ? 1 : Math.max(1, Math.ceil(textW / 24));
  const pieceW = textW / n;
  const w = pieceW * Math.abs(cos) + textH * Math.abs(sin);
  const h = pieceW * Math.abs(sin) + textH * Math.abs(cos);
  return Array.from({ length: n }, (_, i) => {
    const d = (i + 0.5) * pieceW - textW / 2;
    return { x: cx + d * cos - w / 2, y: cy + d * sin - h / 2, w, h };
  });
}


/** Screen rect of the Electric Ray Bioelectric Scope card (Tier 4). */
export function electricRayTelemetryCardRect(w: number, h: number): HudRect {
  const boxW = 154;
  const boxH = isShortSideCard(w, h) ? 188 : 222;
  const y = isLandscapePhone(w, h)
    ? landscapePhoneRightCardY(h, boxH)
    : Math.max(96, Math.min(h - 142 - boxH, h * 0.48 - boxH * 0.5));
  return topRightOnUprightPhone({ x: w - boxW - 14, y, w: boxW, h: boxH }, w, h);
}


// ============================================================================
// Episode 19: Scalloped Hammerhead — "The Breath-Holding Shark"
// ============================================================================

/** Screen rect of the Hammerhead Thermos card (Tier 4), or `null` when the viewport hides it. */
export function hammerheadTelemetryCardRect(w: number, h: number): HudRect | null {
  const cw = 144;
  const chH = 246;
  if (isUprightPhone(w, h)) return topRightOnUprightPhone({ x: w - cw - 14, y: 0, w: cw, h: chH }, w, h);
  if (w < 540 || h < 420) return null;
  return { x: w - cw - 14, y: Math.max(72, Math.min(h - chH - 142, Math.max(296, h * 0.44))), w: cw, h: chH };
}


/** Screen rect of the Hammerhead top-down dorsal inset (Tier 4), or `null` when hidden. */
export function hammerheadTopDownInsetRect(w: number, h: number): HudRect | null {
  if (w < 700 || h < 620) return null;
  const cw = 138;
  const chH = 178;
  return { x: w - 144 - 14 - 8 - cw, y: Math.max(72, Math.min(h - chH - 142, Math.max(296, h * 0.44))), w: cw, h: chH };
}

/** Visual style for the top-center documentary rewind / slow-mo replay pill. */
export interface ReplayPillStyle {
  minW: number;
  pad: number;
  h: number;
  radius: number;
  fill: string;
  stroke: string;
  text: string;
  pulseDot?: { color: string; phase: number };
  /** HUD clearance to use instead of the measured one (`hudBelowSideCard`). */
  hud?: HudLayout | null;
}

export const REWIND_PILL_STYLE: Omit<ReplayPillStyle, 'minW'> = {
  pad: 28,
  h: 26,
  radius: 13,
  fill: 'rgba(6, 20, 38, 0.88)',
  stroke: 'rgba(56, 232, 255, 0.85)',
  text: '#cffafe',
};

export const SLOW_MO_PILL_STYLE: Omit<ReplayPillStyle, 'minW' | 'pulseDot'> = {
  pad: 38,
  h: 28,
  radius: 14,
  fill: 'rgba(6, 20, 38, 0.88)',
  stroke: 'rgba(245, 185, 66, 0.85)',
  text: '#fef3c7',
};

/** Draws a bottom-center documentary Mode / Playback Sign pill, registers its scene exclusion, and returns its rect. */
export function drawReplayPill(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  label: string,
  centerX: number,
  w: number,
  h: number,
  style: ReplayPillStyle
): HudRect {
  ctx.save();
  ctx.font = '800 11.5px Outfit, Nunito, sans-serif';
  // Measure against a fixed-width digit template so live counters (e.g. `4.08 ms` -> `4.31 ms`)
  // never resize the pill, shift the pulsing dot, or jitter the label horizontally.
  const widthTemplate = label.replace(/\d/g, '0');
  const pillW = Math.max(style.minW, ctx.measureText(widthTemplate).width + style.pad);
  const pillX = Math.max(12, Math.min(w - pillW - 12, centerX - pillW * 0.5));
  const pillY = replayPillTopY(style.hud ?? rctx.hudLayout, w, h, { x: pillX, w: pillW, h: style.h });
  ctx.fillStyle = style.fill;
  ctx.strokeStyle = style.stroke;
  ctx.lineWidth = 1.4;
  rctx.roundRect(ctx, pillX, pillY, pillW, style.h, style.radius);
  ctx.fill();
  ctx.stroke();

  if (style.pulseDot) {
    const pulse = 0.55 + 0.45 * Math.sin(style.pulseDot.phase);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = style.pulseDot.color;
    ctx.beginPath();
    ctx.arc(pillX + 16, pillY + style.h * 0.5, 4.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = style.text;
  ctx.textBaseline = 'middle';
  if (/\d/.test(label)) {
    const measuredTemplateW = ctx.measureText(widthTemplate).width;
    const textOffsetX = style.pulseDot ? 7 : 0;
    const startX = pillX + (pillW - measuredTemplateW) * 0.5 + textOffsetX;
    ctx.textAlign = 'left';
    ctx.fillText(label, startX, pillY + style.h * 0.5 + 0.5);
  } else {
    const textOffsetX = style.pulseDot ? 7 : 0;
    ctx.textAlign = 'center';
    ctx.fillText(label, pillX + pillW * 0.5 + textOffsetX, pillY + style.h * 0.5 + 0.5);
  }
  ctx.restore();
  const rect: HudRect = { x: pillX, y: pillY, w: pillW, h: style.h };
  rctx.addSceneExclusion?.(rect);
  return rect;
}
