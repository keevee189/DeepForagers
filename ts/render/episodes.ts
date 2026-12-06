/**
 * @fileoverview Rare Ocean Episode stage renderers:
 *   1. Antarctic Brinicle ("Icicle of Death" descending brine chimney & spreading seabed anchor ice)
 *   2. Hydrothermal Black Smokers (2,400 m volcanic chimneys, 380°C orifices & sulfide plumes)
 *   3. Abyssal Whale Fall (surface epimeletic pod vigil & 5-year skeleton/Osedax/sulfophilic time-lapse)
 *   4. Great Diel Vertical Migration (polar twilight isolume, Deep Scattering Layer, Phantom Seafloor & sleeping predators)
 *   5. Humpback Bubble-Net Feeding (3-whale spiral dive, Boyle's-Law curtain, 120 dB trumpet, vertical lunge & Baleen X-Ray)
 *   6. Antarctic Orca Wave-Washing (~75° aerial view: spy-hop, 4-abreast constructive wave, multi-pass fracture & X-Ray inset)
 *   7. Abyssal Brine Pool · 8. Deep-Sea Barreleye Fish · 9. Pelagic Thresher Shark
 *   11. Blue Whale ("The Biggest Gulp on Earth": articulated jaw, ballooning pleated pouch, krill swarm & X-Ray heart)
 *   12. Galápagos Marine Iguana (split-waterline close-up: lava shore, cold current, thermal X-Ray & salt sneeze)
 *   13. Swordfish (vertical tracking dive to 500 m, heater X-Ray, cold-eye vs bullet-time vision & sideways slash)
 */

import {
  AERIAL_TILT_Y_SCALE,
  computeBlueWhaleJawGeometry,
  computeBubbleExpansionRadius,
  computeElectricRayActorScreenCoords,
  computeHaloclineWaveOffsetPx,
  computeHammerheadActorScreenCoords,
  computeHumboldtActorScreenCoords,
  computeSailfishActorScreenCoords,
  computeOctopusActorScreenCoords,
  octopusBroodCardRect,
  computeLarvaceanActorScreenCoords,
  larvaceanCardRect,
  larvaceanFlowPhase,
  larvaceanSnowDrift,
  computeCoralSpawningActorScreenCoords,
  coralSpawningCardRect,
  OCTOPUS_EGG_STRING_COUNT,
  OCTOPUS_THIEF_CHASED_SEC,
  computeThresherScreenLayout,
  computeThresherTailLocalPoints,
  computeIguanaGroundDepthM,
  computeMantaActorScreenCoords,
  computeMantisActorScreenCoords,
  evaluateHammerheadState,
  evaluateSailfishSlash,
  evaluateSwordfishSquid,
  evaluateTentacleStrike,
  gannetAltToWorldDepth,
  generateOrganicIcePolygon,
  getEpisodeStoryTime,
  HAMMERHEAD_DURATION_SEC,
  humboldtCardRect,
  IGUANA_SHORE_XF,
  projectAerialToScreen,
  SAILFISH_PACK_SIDES,
  getEpisodeCanvasExclusions,
  sailfishHuntCardAlpha,
  sailfishHuntCardRect,
  sailfishTopViewRect,
  swordfishBillTipLocal,
  SWORDFISH_BULLET_SEC,
  SWORDFISH_HIT_SEC,
} from '../episodes.js';
import type { LarvaceanActorScreenCoords, OctopusActorScreenCoords, SwordfishLayout } from '../episodes.js';
import { applyHeroInspect } from '../data.js';
import type { HeroInspectTransform } from '../data.js';
import {
  HUD_FALLBACK_TOP_INSET,
  hudFallbackBottomInset,
  layoutXrayOrganPills,
  usableHudLayout,
  type HudLayout,
  type HudRect,
  type XrayOrganPillInput,
  type XrayOrganPillLayoutOpts,
  type XrayOrganPillPlaced,
} from './hudLayout.js';
import type {
  EpisodeFeatureId,
  BarreleyeState,
  BlueWhaleGulpState,
  BrineEelAgent,
  BrinePoolState,
  BrinePredatorAgent,
  BrinicleState,
  BubbleNetState,
  CoralSpawningState,
  CuttlefishHypnosisState,
  DvmState,
  ElectricRayBatteryState,
  GannetPlungeState,
  HammerheadBreathHoldState,
  HoveredTarget,
  HumboldtSquidState,
  HydrothermalState,
  IguanaColdDiveState,
  MantisShrimpStrikeState,
  MantaRicochetState,
  OrcaAgentState,
  OrcaWaveWashState,
  OctopusLongWatchState,
  LarvaceanState,
  SailfishInvisibleSwordState,
  SwordfishBulletTimeState,
  SwordfishSquidSample,
  ThresherWhipState,
  WhaleFallState,
} from '../types.js';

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
}

/**
 * Starts drawing the episode hero under the 2× X-Ray Inspect Zoom: dims the scene behind the hero with the
 * same spotlight scrim as the Hero Divers, then pre-multiplies a screen-space `dest + s·(p − pivot)` map onto
 * whatever local transform is current (camera zoom, shake). Returns `true` when it pushed a `ctx.save()`,
 * to be passed to `endHeroInspect`.
 */
function beginHeroInspect(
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
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const spot = ctx.createRadialGradient(xf.dx, xf.dy, 36, xf.dx, xf.dy, 340);
    spot.addColorStop(0, `rgba(2, 12, 28, ${0.56 * xf.t})`);
    spot.addColorStop(0.65, `rgba(2, 10, 24, ${0.34 * xf.t})`);
    spot.addColorStop(1, 'rgba(2, 10, 24, 0)');
    ctx.fillStyle = spot;
    ctx.beginPath();
    ctx.arc(xf.dx, xf.dy, 340, 0, Math.PI * 2);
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
function heroInspectFor(
  rctx: EpisodeRenderContext,
  heroFeatures?: readonly EpisodeFeatureId[]
): HeroInspectTransform | null {
  const xf = rctx.heroInspect ?? null;
  if (!xf || !heroFeatures || xf.featureId === undefined) return xf;
  return heroFeatures.some((id) => id === xf.featureId) ? xf : null;
}

/** Inspect zoom progress `0…1` (used to fade fixed insets while the hero is magnified, Decision 4). */
function heroInspectT(rctx: EpisodeRenderContext): number {
  return rctx.heroInspect?.t ?? 0;
}

/** Ends a `beginHeroInspect` block. */
function endHeroInspect(ctx: CanvasRenderingContext2D, pushed: boolean): void {
  if (pushed) ctx.restore();
}

/**
 * Draws a crisp museum-diagram dotted leader line with a glowing pinpoint anchor dot,
 * allowing explanatory text pills to sit in quiet margins without covering live actors.
 */
function drawDottedCalloutLeader(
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
function drawXrayOrganPills(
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
  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, xrayAlpha));
  ctx.font = '700 10.5px Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  const measured = pills.map((p) => ({
    ...p,
    bw: ctx.measureText(p.text).width + 12,
  }));
  const badge = onHero ? rctx.heroInspectBadge ?? null : null;
  const placed = layoutXrayOrganPills(measured, width, height, {
    hud: rctx.hudLayout,
    ...layoutOpts,
    ...(badge ? { exclusions: [...(layoutOpts.exclusions ?? []), badge] } : {}),
  });

  for (const p of placed) {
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
    rctx.roundRect(ctx, p.lx - p.bw / 2, p.ly - p.bh / 2, p.bw, p.bh, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fbff';
    ctx.fillText(p.text, p.lx, p.ly + 3.5);
  }
  ctx.restore();
}

/**
 * Draws the canonical DeepForagers X-Ray beating heart silhouette (`#ff3b5c` + soft systolic glow)
 * in the current transform coordinate space.
 */
function drawIconicXrayHeart(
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

/** Renders a sleek caring Sperm Whale pod companion flanking the elder whale. */
function drawPodCompanion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  t: number,
  alpha: number,
  tilt = 0
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);

  const flukeWave = Math.sin(t * 2.8) * 6;
  const grad = ctx.createLinearGradient(-95, -24, 95, 20);
  grad.addColorStop(0, '#334155');
  grad.addColorStop(0.5, '#475569');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(92, -3);
  ctx.quadraticCurveTo(91, -24, 58, -24);
  ctx.quadraticCurveTo(14, -22, -26, -15);
  ctx.quadraticCurveTo(-34, -19, -42, -14);
  ctx.quadraticCurveTo(-68, -9, -90, flukeWave * 0.4 - 2);
  ctx.lineTo(-104, flukeWave - 13);
  ctx.lineTo(-95, flukeWave);
  ctx.lineTo(-104, flukeWave + 13);
  ctx.lineTo(-90, flukeWave * 0.4 + 4);
  ctx.quadraticCurveTo(-52, 13, 12, 16);
  ctx.quadraticCurveTo(48, 16, 62, 8);
  ctx.quadraticCurveTo(80, 7, 92, -3);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(224, 248, 255, 0.24)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(76, -21);
  ctx.quadraticCurveTo(28, -24, -22, -16);
  ctx.stroke();

  ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.beginPath();
  ctx.ellipse(24, -12, 44, 6.5, -0.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 1;
  for (const cx of [-8, 8, 24, 40]) {
    ctx.beginPath();
    ctx.moveTo(cx, -12);
    ctx.quadraticCurveTo(cx - 2, -2, cx + 1, 7);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(86, 4);
  ctx.quadraticCurveTo(68, 9, 50, 7);
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(25, 9);
  ctx.quadraticCurveTo(10, 23, -2, 19);
  ctx.quadraticCurveTo(6, 12, 17, 7);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(58, -3, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(58.5, -3, 1.0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Renders the serene elder whale body (used at the surface vigil and fading cleanly on the abyssal seafloor). */
function drawElderWhaleBody(
  ctx: CanvasRenderingContext2D,
  alpha: number,
  time: number,
  gentleSwim: boolean
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  const fluke = gentleSwim ? Math.sin(time * 1.4) * 5 : 0;

  const grad = ctx.createLinearGradient(-130, -34, 130, 26);
  grad.addColorStop(0, '#334155');
  grad.addColorStop(0.5, '#475569');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(128, -4);
  ctx.quadraticCurveTo(126, -32, 82, -32);
  ctx.quadraticCurveTo(18, -30, -48, -20);
  ctx.quadraticCurveTo(-96, -12, -124, fluke * 0.4 - 2);
  ctx.lineTo(-144, fluke - 18);
  ctx.lineTo(-132, fluke);
  ctx.lineTo(-144, fluke + 18);
  ctx.lineTo(-124, fluke * 0.4 + 6);
  ctx.quadraticCurveTo(-70, 18, 18, 22);
  ctx.quadraticCurveTo(96, 22, 128, -4);
  ctx.closePath();
  ctx.fill();

  if (gentleSwim) {
    ctx.strokeStyle = 'rgba(224, 248, 255, 0.28)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(110, -28);
    ctx.quadraticCurveTo(44, -33, -38, -21);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.beginPath();
  ctx.ellipse(32, -16, 62, 9, -0.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.lineWidth = 1.2;
  for (const cx of [-20, 4, 26, 48]) {
    ctx.beginPath();
    ctx.moveTo(cx, -18);
    ctx.quadraticCurveTo(cx - 3, -4, cx + 2, 11);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.38)';
  ctx.lineWidth = 1.1;
  for (const [sx, sy, ang] of [
    [104, -18, -0.35],
    [94, -12, 0.28],
    [112, -10, -0.15],
    [62, -10, 0.4],
  ] as const) {
    ctx.beginPath();
    ctx.arc(sx, sy, 3.6, ang, ang + 2.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx + 4, sy + 2.5, 2.2, ang + 0.5, ang + 2.6);
    ctx.stroke();
  }

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(34, 12);
  ctx.quadraticCurveTo(12, 34, -8, 28);
  ctx.quadraticCurveTo(6, 16, 22, 10);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(82, -4, 3.5, 0.1, Math.PI - 0.1);
  ctx.stroke();

  ctx.restore();
}

/** Renders Episode 1: The Antarctic Brinicle ice chimney, supercooled brine stream, and creeping frost web. */
export function drawBrinicleEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: BrinicleState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number
): void {
  const cx = ep.anchorX - cameraX;
  const ceilY = rctx.depthToY(ep.ceilingDepth, cameraDepth, pxPerMeter);
  const tipY = rctx.depthToY(ep.tipDepth, cameraDepth, pxPerMeter);
  const floorY = rctx.depthToY(ep.shelfDepth, cameraDepth, pxPerMeter);
  const colH = Math.max(12, tipY - ceilY);
  const baseW = ep.chimneyRadiusPx;

  ctx.save();

  if (ep.touchedDown && ep.webRadiusPx > 2) {
    const webR = ep.webRadiusPx;
    const webGrad = ctx.createRadialGradient(cx, floorY + 2, 6, cx, floorY + 2, webR);
    webGrad.addColorStop(0, 'rgba(226, 252, 255, 0.85)');
    webGrad.addColorStop(0.55, 'rgba(125, 226, 255, 0.42)');
    webGrad.addColorStop(1, 'rgba(56, 232, 255, 0)');
    ctx.fillStyle = webGrad;
    ctx.beginPath();
    ctx.ellipse(cx, floorY + 4, webR, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(220, 252, 255, 0.72)';
    ctx.lineWidth = 1.7;
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.moveTo(cx, floorY + 2);
      for (let s = 1; s <= 6; s++) {
        const dist = (webR * s) / 6;
        const jagY = floorY + 2 + Math.sin(s * 2.1 + side + time * 0.4) * 5;
        ctx.lineTo(cx + side * dist, jagY);
      }
      ctx.stroke();
    }
  }

  ctx.strokeStyle = 'rgba(116, 242, 255, 0.62)';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  const brineEndY = ep.touchedDown ? floorY + 4 : Math.min(floorY, tipY + 24);
  for (let py = ceilY; py <= brineEndY; py += 8) {
    const wave = Math.sin(py * 0.08 - time * 5.2) * 3.2;
    if (py === ceilY) ctx.moveTo(cx + wave, py);
    else ctx.lineTo(cx + wave, py);
  }
  ctx.stroke();

  if (ep.chapter >= 1 || ep.tipDepth > 6) {
    const iceGrad = ctx.createLinearGradient(cx - baseW, ceilY, cx + baseW, tipY);
    iceGrad.addColorStop(0, 'rgba(224, 250, 255, 0.78)');
    iceGrad.addColorStop(0.5, 'rgba(146, 224, 248, 0.56)');
    iceGrad.addColorStop(1, 'rgba(204, 248, 255, 0.74)');
    ctx.fillStyle = iceGrad;
    ctx.strokeStyle = 'rgba(235, 253, 255, 0.88)';
    ctx.lineWidth = 1.6;

    const segs = 12;
    ctx.beginPath();
    ctx.moveTo(cx - baseW * 1.15, ceilY);
    for (let i = 1; i <= segs; i++) {
      const frac = i / segs;
      const wAt = baseW * (1 - frac * 0.55) + Math.sin(i * 2.7) * 3;
      ctx.lineTo(cx - wAt, ceilY + colH * frac);
    }
    ctx.lineTo(cx, tipY + (ep.touchedDown ? 2 : 7));
    for (let i = segs; i >= 1; i--) {
      const frac = i / segs;
      const wAt = baseW * (1 - frac * 0.55) + Math.cos(i * 2.3) * 3;
      ctx.lineTo(cx + wAt, ceilY + colH * frac);
    }
    ctx.lineTo(cx + baseW * 1.15, ceilY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (hoveredTarget?.kind === 'episode_feature' && hoveredTarget.featureId === 'brinicle_chimney') {
    ctx.strokeStyle = 'rgba(91, 245, 200, 0.88)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(cx, ceilY + colH * 0.5, baseW + 18, Math.max(40, colH * 0.52), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const badgeY = Math.min(floorY - 48, Math.max(92, ceilY + colH * 0.32));
  const labelText = `${ep.brineTempC.toFixed(1)}°C Brine • ${Math.round(ep.brineSalinityPsu)} PSU`;
  ctx.font = '700 13px "Outfit", "Plus Jakarta Sans", sans-serif';
  const boxW = ctx.measureText(labelText).width + 26;
  const boxX = cx + baseW + 124;
  drawDottedCalloutLeader(
    ctx,
    boxX,
    badgeY,
    cx + baseW * 0.65,
    ceilY + colH * 0.48,
    'rgba(116, 242, 255, 0.78)',
    '#74f2ff'
  );
  ctx.fillStyle = 'rgba(5, 16, 36, 0.94)';
  ctx.strokeStyle = 'rgba(116, 242, 255, 0.82)';
  ctx.lineWidth = 1.5;
  rctx.roundRect(ctx, boxX, badgeY - 16, boxW, 32, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f0faff';
  ctx.textAlign = 'left';
  ctx.fillText(labelText, boxX + 13, badgeY + 4.5);

  ctx.restore();
}

/** Renders Episode 2: 2,400m volcanic Black Smoker chimneys, buoyant sulfide plumes & golden chemosynthesis motes. */
export function drawHydrothermalEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: HydrothermalState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number
): void {
  const baseScreenX = ep.anchorX - cameraX;
  const floorY = rctx.depthToY(ep.seafloorDepth, cameraDepth, pxPerMeter);

  ctx.save();

  for (let cIdx = 0; cIdx < ep.chimneys.length; cIdx++) {
    const ch = ep.chimneys[cIdx];
    const cx = baseScreenX + ch.dx;
    const topY = floorY - ch.heightPx;
    const halfBase = ch.baseWidthPx * 0.5;
    const halfTop = halfBase * 0.42;

    const puffCount = 12;
    for (let p = 0; p < puffCount; p++) {
      const phase = (time * 0.38 + p / puffCount + cIdx * 0.27) % 1;
      const rise = phase * ep.plumeHeightPx;
      const py = topY - rise;
      const sway = Math.sin(time * 2.1 + p * 1.4 + cIdx) * (6 + phase * 18);
      const spread = phase > 0.72 ? (phase - 0.72) * 85 * (p % 2 === 0 ? 1 : -1) : 0;
      const r = 10 + phase * 34;
      const alpha = (1 - phase) * (ch.isPrimary ? 0.62 : 0.45);
      ctx.fillStyle = `rgba(38, 44, 58, ${alpha})`;
      ctx.beginPath();
      ctx.arc(cx + sway + spread, py, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const chGrad = ctx.createLinearGradient(cx, topY, cx, floorY + 12);
    chGrad.addColorStop(0, '#57534e');
    chGrad.addColorStop(0.5, '#332f3a');
    chGrad.addColorStop(1, '#1c1923');
    ctx.fillStyle = chGrad;
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - halfBase, floorY + 10);
    ctx.lineTo(cx - halfBase * 0.78, topY + ch.heightPx * 0.48);
    ctx.lineTo(cx - halfTop, topY);
    ctx.lineTo(cx + halfTop, topY);
    ctx.lineTo(cx + halfBase * 0.76, topY + ch.heightPx * 0.44);
    ctx.lineTo(cx + halfBase, floorY + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const glow = 0.65 + 0.35 * Math.sin(time * 4.5 + cIdx);
    ctx.fillStyle = `rgba(255, 138, 42, ${0.42 * glow})`;
    ctx.beginPath();
    ctx.ellipse(cx, topY + 1, halfTop * 1.15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (ep.bacteriaIntensity > 0.1) {
    const moteAlpha = 0.55 * ep.bacteriaIntensity;
    for (let m = 0; m < 18; m++) {
      const mx = baseScreenX + Math.sin(m * 1.9 + time * 0.7) * 145;
      const my = floorY - 12 - ((m * 17 + time * 14) % 92);
      ctx.fillStyle = `rgba(251, 191, 36, ${moteAlpha})`;
      ctx.beginPath();
      ctx.arc(mx, my, 1.8 + (m % 3) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (hoveredTarget?.kind === 'episode_feature' && hoveredTarget.featureId === 'black_smoker') {
    ctx.strokeStyle = 'rgba(91, 245, 200, 0.88)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(baseScreenX, floorY - 72, 54, 86, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const badgeText = `${ep.orificeTempC}°C • ${ep.pressureAtm} atm (No Boil!)`;
  ctx.font = '700 13px "Outfit", "Plus Jakarta Sans", sans-serif';
  const boxW = ctx.measureText(badgeText).width + 26;
  const boxX = baseScreenX + 178;
  const boxY = floorY - 216;
  drawDottedCalloutLeader(
    ctx,
    boxX,
    boxY,
    baseScreenX + 10,
    floorY - 124,
    'rgba(245, 158, 11, 0.82)',
    '#fbbf24'
  );
  ctx.fillStyle = 'rgba(14, 10, 22, 0.94)';
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
  ctx.lineWidth = 1.5;
  rctx.roundRect(ctx, boxX, boxY - 16, boxW, 32, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.textAlign = 'left';
  ctx.fillText(badgeText, boxX + 13, boxY + 4.5);

  ctx.restore();
}

/**
 * Renders Episode 3: Abyssal Whale Fall —
 * Ch 0: Surface epimeletic pod vigil & serene descent
 * Ch 1–3: 5-year abyssal time-lapse (scent plume -> intact silhouette fading to ivory skeleton -> crimson Osedax plumes -> sulfophilic reef)
 */
export function drawWhaleFallEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: WhaleFallState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number
): void {
  const baseScreenX = ep.anchorX - cameraX;
  const carcassY = rctx.depthToY(ep.carcassDepth, cameraDepth, pxPerMeter);
  const floorY = rctx.depthToY(ep.seafloorDepth, cameraDepth, pxPerMeter);

  ctx.save();

  if (ep.chapter === 0 && ep.carcassDepth < ep.seafloorDepth - 10) {
    if (ep.carcassDepth < 50) {
      const beamAlpha = Math.max(0, 1 - Math.max(0, ep.carcassDepth - 6) / 44) * 0.13;
      if (beamAlpha > 0.005) {
        for (let ray = 0; ray < 4; ray++) {
          const rx = baseScreenX - 180 + ray * 115 + Math.sin(time * 0.4 + ray) * 14;
          const beamGrad = ctx.createLinearGradient(rx, carcassY - 95, rx + 65, carcassY + 135);
          beamGrad.addColorStop(0, `rgba(186, 244, 255, ${beamAlpha})`);
          beamGrad.addColorStop(0.6, `rgba(125, 211, 252, ${beamAlpha * 0.45})`);
          beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = beamGrad;
          ctx.beginPath();
          ctx.moveTo(rx - 22, carcassY - 95);
          ctx.lineTo(rx + 22, carcassY - 95);
          ctx.lineTo(rx + 96, carcassY + 135);
          ctx.lineTo(rx + 28, carcassY + 135);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    if (ep.carcassDepth > 12) {
      for (let b = 0; b < 14; b++) {
        const bx = baseScreenX + Math.sin(b * 2.1 + time * 1.4) * 58;
        const by = carcassY - 14 - ((b * 19 + time * 26) % 130);
        const alpha = Math.max(0.08, 0.42 - ((carcassY - by) / 140) * 0.35);
        ctx.fillStyle = `rgba(186, 230, 253, ${alpha})`;
        ctx.beginPath();
        ctx.arc(bx, by, 1.5 + (b % 3) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const podAlpha = Math.max(0, 1 - ep.podSeparation * 1.05);
    if (podAlpha > 0.03) {
      const sep = ep.podSeparation;
      const companions = [
        { dx: -92 - sep * 210, dy: 30 - sep * 52, scale: 0.72, phase: 0.0, tilt: -0.07 - sep * 0.14 },
        { dx: 72 + sep * 220, dy: 32 - sep * 44, scale: 0.74, phase: 1.8, tilt: -0.05 - sep * 0.12 },
        { dx: -152 - sep * 175, dy: -22 - sep * 38, scale: 0.64, phase: 3.1, tilt: 0.02 - sep * 0.1 },
      ];
      for (const mate of companions) {
        drawPodCompanion(
          ctx,
          baseScreenX + mate.dx,
          carcassY + mate.dy + Math.sin(time * 1.8 + mate.phase) * 3.5,
          mate.scale,
          time + mate.phase,
          podAlpha,
          mate.tilt
        );
      }
    }

    if (ep.breathSpoutProgress > 0.05) {
      const sp = ep.breathSpoutProgress;
      for (let ring = 0; ring < 2; ring++) {
        const ringPhase = Math.min(1, sp * (ring === 0 ? 1.0 : 0.72));
        ctx.strokeStyle = `rgba(224, 248, 255, ${(1 - ringPhase * 0.65) * 0.42 * sp})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(
          baseScreenX + 94,
          carcassY - 12,
          24 + ringPhase * 46,
          4.5 + ringPhase * 7.5,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }
    }

    const sinkTilt = ep.carcassDepth > 12 ? Math.min(0.24, (ep.carcassDepth - 12) / 220) : -0.04;
    ctx.save();
    ctx.translate(baseScreenX, carcassY);
    ctx.rotate(sinkTilt);
    drawElderWhaleBody(ctx, 1, time, true);

    if (ep.breathSpoutProgress > 0.05) {
      const sp = ep.breathSpoutProgress;
      const bx = 104;
      const by = -26;
      const mistGrad = ctx.createRadialGradient(
        bx + sp * 18,
        by - sp * 34,
        3,
        bx + sp * 18,
        by - sp * 34,
        28 + sp * 24
      );
      mistGrad.addColorStop(0, `rgba(240, 249, 255, ${0.65 * sp})`);
      mistGrad.addColorStop(0.55, `rgba(186, 230, 253, ${0.3 * sp})`);
      mistGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = mistGrad;
      ctx.beginPath();
      ctx.ellipse(bx + sp * 18, by - sp * 34, 15 + sp * 20, 24 + sp * 26, 0.42, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(240, 249, 255, ${0.62 * sp})`;
      for (let d = 0; d < 6; d++) {
        const frac = (d + 1) / 6;
        ctx.beginPath();
        ctx.arc(
          bx + sp * (12 + frac * 22) + Math.sin(time * 5 + d) * 3,
          by - sp * (16 + frac * 38),
          1.4 + (1 - frac) * 1.4,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
    ctx.restore();
  } else {
    const restY = floorY - 12;

    if (ep.scentPlumeStrength > 0.04) {
      const sAlpha = ep.scentPlumeStrength * 0.24;
      for (let r = 0; r < 4; r++) {
        ctx.strokeStyle =
          r % 2 === 0
            ? `rgba(251, 191, 36, ${sAlpha * (1 - r * 0.16)})`
            : `rgba(94, 234, 212, ${sAlpha * (1 - r * 0.14)})`;
        ctx.lineWidth = 10 - r * 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const startY = restY - 12 - r * 14;
        ctx.moveTo(baseScreenX - 60, startY);
        ctx.bezierCurveTo(
          baseScreenX + 90,
          startY - 18 + Math.sin(time * 0.9 + r) * 10,
          baseScreenX + 240,
          startY + 14 + Math.cos(time * 0.8 + r) * 12,
          baseScreenX + 410,
          startY - 6 + Math.sin(time * 0.7 + r * 1.4) * 14
        );
        ctx.stroke();
      }
    }

    const haloGrad = ctx.createRadialGradient(baseScreenX, floorY + 2, 14, baseScreenX, floorY + 2, 215);
    if (ep.sulfideMatGlow > 0.15) {
      haloGrad.addColorStop(0, `rgba(253, 224, 71, ${0.22 * ep.sulfideMatGlow})`);
      haloGrad.addColorStop(0.5, `rgba(45, 212, 191, ${0.14 * ep.sulfideMatGlow})`);
      haloGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    } else {
      haloGrad.addColorStop(0, 'rgba(180, 120, 72, 0.22)');
      haloGrad.addColorStop(0.6, 'rgba(71, 85, 105, 0.12)');
      haloGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    }
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.ellipse(baseScreenX, floorY + 2, 215, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    if (ep.fleshAlpha > 0.02) {
      ctx.save();
      ctx.translate(baseScreenX, restY - 6);
      drawElderWhaleBody(ctx, ep.fleshAlpha, time, false);
      ctx.restore();
    }

    if (ep.skeletonAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = ep.skeletonAlpha;
      ctx.translate(baseScreenX, restY);

      if (ep.sulfideMatGlow > 0.08) {
        rctx.drawGlowSprite(ctx, -10, -4, 158, 46, 'sulfide_gold', 253, 224, 71, 0.34 * ep.sulfideMatGlow);
      }

      for (let v = 0; v < 13; v++) {
        const frac = v / 12;
        const vx = -124 + frac * 176;
        const vy = -6 - Math.sin(frac * Math.PI) * 14;
        const vw = 4.2 + frac * 4.5;
        const vh = 3.5 + frac * 4.8;
        ctx.fillStyle = ep.sulfideMatGlow > 0.35 ? '#fef9c3' : '#e2e8f0';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(vx, vy, vw, vh, 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.lineCap = 'round';
      for (let r = 0; r < 11; r++) {
        const frac = r / 10;
        const rx = -58 + frac * 106;
        const archH = 26 + Math.sin(frac * Math.PI) * 20;
        ctx.strokeStyle = ep.sulfideMatGlow > 0.4 ? '#fef3c7' : '#f1f5f9';
        ctx.lineWidth = 4.4 - Math.abs(frac - 0.5) * 1.4;
        ctx.beginPath();
        ctx.moveTo(rx, -14 - Math.sin(frac * Math.PI) * 8);
        ctx.quadraticCurveTo(rx + 10, -16 - archH * 0.55, rx + 4, 8);
        ctx.stroke();
      }

      ctx.fillStyle = ep.sulfideMatGlow > 0.4 ? '#fef3c7' : '#f1f5f9';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(48, -22);
      ctx.quadraticCurveTo(86, -34, 134, -10);
      ctx.quadraticCurveTo(100, -4, 52, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(54, 4);
      ctx.quadraticCurveTo(92, 11, 128, 3);
      ctx.stroke();

      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(72, -16, 6.5, 4.5, -0.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    if (ep.osedaxBloom > 0.03) {
      const bloom = ep.osedaxBloom;
      const plumeAnchors = [
        { dx: -82, dy: -12, h: 16 },
        { dx: -54, dy: -24, h: 21 },
        { dx: -32, dy: -31, h: 24 },
        { dx: -10, dy: -34, h: 26 },
        { dx: 14, dy: -33, h: 24 },
        { dx: 36, dy: -28, h: 22 },
        { dx: 64, dy: -22, h: 18 },
        { dx: 96, dy: -14, h: 15 },
      ];
      for (let i = 0; i < plumeAnchors.length; i++) {
        const a = plumeAnchors[i]!;
        const px = baseScreenX + a.dx;
        const py = restY + a.dy;
        const h = a.h * bloom;
        const sway = Math.sin(time * 2.2 + i * 0.9) * (3.5 * bloom);

        ctx.fillStyle = `rgba(52, 211, 153, ${0.55 * bloom})`;
        ctx.beginPath();
        ctx.arc(px, py + 1, 2.4 * bloom, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(244, 63, 94, ${0.92 * bloom})`;
        ctx.lineWidth = 1.9;
        ctx.lineCap = 'round';
        for (let f = -1.5; f <= 1.5; f += 1) {
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.quadraticCurveTo(px + sway * 0.5 + f * 3.5, py - h * 0.6, px + sway + f * 6.5, py - h);
          ctx.stroke();
        }
      }
    }

    if (ep.sulfideMatGlow > 0.08) {
      const sg = ep.sulfideMatGlow;

      for (let w = 0; w < 14; w++) {
        const wx = baseScreenX - 95 + w * 15 + Math.sin(time * 1.3 + w) * 6;
        const wy = restY - 10 - ((w * 17 + time * 15) % 68);
        ctx.fillStyle =
          w % 2 === 0
            ? `rgba(253, 224, 71, ${0.42 * sg})`
            : `rgba(94, 234, 212, ${0.34 * sg})`;
        ctx.beginPath();
        ctx.arc(wx, wy, 1.7 + (w % 3) * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }

      const clamSpots = [-78, -46, -18, 12, 42, 74, 108];
      for (let c = 0; c < clamSpots.length; c++) {
        const cx = baseScreenX + clamSpots[c]!;
        const cy = restY + 6 + (c % 2) * 3;
        ctx.fillStyle = `rgba(248, 250, 252, ${0.88 * sg})`;
        ctx.strokeStyle = `rgba(148, 163, 184, ${0.75 * sg})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 7.5, 4.2, c % 2 === 0 ? -0.18 : 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    if (hoveredTarget?.kind === 'episode_feature' && hoveredTarget.featureId === 'whalefall_reef') {
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.9)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(baseScreenX, restY - 12, 148, 52, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  const badgeY = ep.chapter === 0 ? Math.max(92, carcassY - 160) : Math.max(92, floorY - 216);
  const badgeText =
    ep.chapter === 0
      ? `🐋 ${ep.timeLapseLabel}`
      : `🦴 TIME-LAPSE • ${ep.timeLapseLabel} • ${ep.biomassRemainingPct}% Biomass`;
  ctx.font = '700 13px "Outfit", "Plus Jakarta Sans", sans-serif';
  const boxW = ctx.measureText(badgeText).width + 26;
  const boxX = baseScreenX + 136;
  const targetY = ep.chapter === 0 ? carcassY - 12 : floorY - 26;
  drawDottedCalloutLeader(
    ctx,
    boxX,
    badgeY,
    baseScreenX + 24,
    targetY,
    ep.chapter === 3 ? 'rgba(253, 224, 71, 0.82)' : 'rgba(244, 114, 182, 0.82)',
    ep.chapter === 3 ? '#fde047' : '#f472b6'
  );
  ctx.fillStyle = 'rgba(10, 10, 24, 0.94)';
  ctx.strokeStyle = ep.chapter === 3 ? 'rgba(253, 224, 71, 0.88)' : 'rgba(244, 114, 182, 0.85)';
  ctx.lineWidth = 1.5;
  rctx.roundRect(ctx, boxX, badgeY - 16, boxW, 32, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ep.chapter === 3 ? '#fef9c3' : '#fdf2f8';
  ctx.textAlign = 'left';
  ctx.fillText(badgeText, boxX + 13, badgeY + 4.5);

  ctx.restore();
}

/** Draws 3 gently rising, bobbing `z Z z` sleep letters above a resting predator. */
function drawFloatingZzz(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  sleepFactor: number,
  color = 'rgba(199, 210, 254, 0.92)',
  scale = 1
): void {
  if (sleepFactor <= 0.15) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const glyphs = ['z', 'Z', 'z'] as const;
  for (let i = 0; i < 3; i++) {
    const cycle = (time * 0.42 + i * 0.33) % 1;
    const gx = x + Math.sin(time * 1.6 + i * 2.1) * 5 * scale + i * 7 * scale;
    const gy = y - cycle * 34 * scale;
    const alpha = Math.sin(cycle * Math.PI) * sleepFactor;
    const fontSize = Math.round((10 + i * 2.2) * scale);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.font = `800 ${fontSize}px Plus Jakarta Sans, sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(glyphs[i]!, gx, gy);
  }
  ctx.restore();
}

/**
 * Draws the snoozing "feared" polar predators near the surface & sea-ice floes during nightfall:
 * - Huddled Penguins on a left sea-ice floe (`0 m`)
 * - Hauled-out Leopard Seal on a right sea-ice floe (`0 m`)
 * - Vertical "pillar-sleeping" Sperm Whales bobbing nose-up (`14–22 m`)
 * - Slow-logging unihemispheric-sleeping Orca (`8 m`)
 */
function drawDvmSleepingPredators(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: DvmState,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number
): void {
  const surfaceY = rctx.depthToY(0, cameraDepth, pxPerMeter);
  if (surfaceY < -160) return;

  const sf = ep.predatorSleepFactor;
  const anchorSx = ep.anchorX - cameraX;

  ctx.save();

  // 1. Left Sea-Ice Floe + Huddled Sleeping Penguins (daytime visual krill/fish hunters!)
  const leftFloeX = anchorSx - 270;
  const leftFloeY = surfaceY + Math.sin(time * 1.2) * 2.2;
  ctx.fillStyle = 'rgba(203, 232, 255, 0.88)';
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(leftFloeX - 64, leftFloeY + 5);
  ctx.quadraticCurveTo(leftFloeX - 54, leftFloeY - 8, leftFloeX - 24, leftFloeY - 7);
  ctx.lineTo(leftFloeX + 38, leftFloeY - 6);
  ctx.quadraticCurveTo(leftFloeX + 60, leftFloeY - 5, leftFloeX + 66, leftFloeY + 6);
  ctx.quadraticCurveTo(leftFloeX, leftFloeY + 13, leftFloeX - 64, leftFloeY + 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const penguinOffsets = [-30, -8, 16] as const;
  for (let i = 0; i < penguinOffsets.length; i++) {
    const px = leftFloeX + penguinOffsets[i]!;
    const py = leftFloeY - 7;
    const h = i === 1 ? 23 : 19;
    ctx.save();
    ctx.translate(px, py);
    // Tuck head slightly forward when snoozing
    ctx.rotate(sf * (i === 0 ? 0.1 : i === 2 ? -0.1 : 0.06));
    // Dark penguin back & head
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.48, 6.2, h * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -h * 0.94, 4.6, 0, Math.PI * 2);
    ctx.fill();
    // White belly patch
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(1.4, -h * 0.44, 3.6, h * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tiny orange beak
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(3.6, -h * 0.96);
    ctx.lineTo(7.4, -h * 0.91 + sf * 1.4);
    ctx.lineTo(3.6, -h * 0.85);
    ctx.closePath();
    ctx.fill();
    // Closed sleeping eye arc vs awake eye dot
    if (sf > 0.3) {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(1.8, -h * 0.96, 1.5, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(1.8, -h * 0.97, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  drawFloatingZzz(ctx, leftFloeX - 4, leftFloeY - 34, time, sf, 'rgba(199, 210, 254, 0.94)', 0.95);

  // 2. Right Sea-Ice Floe + Hauled-Out Sleeping Leopard Seal
  const rightFloeX = anchorSx + 265;
  const rightFloeY = surfaceY + Math.cos(time * 1.05) * 2.2;
  ctx.fillStyle = 'rgba(203, 232, 255, 0.86)';
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.62)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(rightFloeX - 62, rightFloeY + 6);
  ctx.quadraticCurveTo(rightFloeX - 48, rightFloeY - 7, rightFloeX, rightFloeY - 7);
  ctx.quadraticCurveTo(rightFloeX + 52, rightFloeY - 6, rightFloeX + 64, rightFloeY + 6);
  ctx.quadraticCurveTo(rightFloeX, rightFloeY + 13, rightFloeX - 62, rightFloeY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lounging Leopard Seal silhouette
  ctx.save();
  ctx.translate(rightFloeX, rightFloeY - 8);
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.ellipse(0, -3, 30, 8.5, -0.04, 0, Math.PI * 2);
  ctx.fill();
  // Head resting low when asleep
  ctx.beginPath();
  ctx.ellipse(-26, -6 + sf * 2.8, 9.5, 5.5, 0.14, 0, Math.PI * 2);
  ctx.fill();
  // Tail flippers
  ctx.beginPath();
  ctx.moveTo(26, -3);
  ctx.lineTo(39, -8);
  ctx.lineTo(37, 1);
  ctx.closePath();
  ctx.fill();
  // Subtle leopard spots
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  for (const [sx, sy] of [
    [-10, -4],
    [-2, -2],
    [7, -5],
    [15, -3],
  ] as const) {
    ctx.beginPath();
    ctx.arc(sx, sy, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  if (sf > 0.3) {
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-29, -6.5 + sf * 2.8, 1.6, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  ctx.restore();
  drawFloatingZzz(ctx, rightFloeX - 28, rightFloeY - 22, time + 0.9, sf, 'rgba(165, 243, 252, 0.92)', 0.95);

  // 3. Vertical "Pillar-Sleeping" Sperm Whales (10–15 min nose-up power-naps just below surface!)
  const pillarWhales = [
    { dx: -145, depthM: 17, scale: 0.46, phase: 0.2 },
    { dx: -95, depthM: 23, scale: 0.38, phase: 1.9 },
  ] as const;
  for (const pw of pillarWhales) {
    const wy = rctx.depthToY(pw.depthM, cameraDepth, pxPerMeter) + Math.sin(time * 0.9 + pw.phase) * 4;
    const wx = anchorSx + pw.dx;
    // Rotate smoothly from horizontal (0) to vertical nose-up (-PI/2) as predatorSleepFactor -> 1
    const sleepTilt = -Math.PI * 0.48 * sf + Math.sin(time * 0.7 + pw.phase) * 0.04;
    drawPodCompanion(ctx, wx, wy, pw.scale, time * 0.35 + pw.phase, 0.58 + sf * 0.18, sleepTilt);
    if (sf > 0.35) {
      drawFloatingZzz(ctx, wx + 4, wy - 48 * pw.scale - 6, time + pw.phase, sf, 'rgba(196, 181, 253, 0.92)', 0.9);
    }
  }

  // 4. Slow-Logging Orca (Unihemispheric half-brain sleep near the surface)
  const orcaX = anchorSx + 128 + Math.sin(time * 0.22) * 18;
  const orcaY = rctx.depthToY(9.5, cameraDepth, pxPerMeter) + Math.sin(time * 1.1) * 2.5;
  ctx.save();
  ctx.translate(orcaX, orcaY);
  ctx.globalAlpha = 0.72;
  // Sleek Orca body
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 32, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tall dorsal fin
  ctx.beginPath();
  ctx.moveTo(-4, -8);
  ctx.quadraticCurveTo(3, -27, 9, -8);
  ctx.closePath();
  ctx.fill();
  // Iconic white eye patch & belly saddle
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.ellipse(-18, -2, 5.5, 2.3, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(4, 5.5, 16, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail fluke
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(42, -7);
  ctx.lineTo(40, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (sf > 0.4) {
    drawFloatingZzz(ctx, orcaX - 18, orcaY - 16, time + 1.5, sf * 0.85, 'rgba(147, 197, 253, 0.88)', 0.82);
  }

  // Subtle educational micro-label when predators are visibly snoozing at midnight
  if (sf > 0.55) {
    const labelY = Math.max(30, surfaceY - 44);
    ctx.font = '700 12px "Outfit", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = `rgba(238, 242, 255, ${(0.92 * sf).toFixed(2)})`;
    ctx.textAlign = 'center';
    ctx.fillText('💤 Surface Hunters Snoozing (Penguins, Leopard Seal & Pillar-Sleeping Whales)', anchorSx, labelY);
  }

  ctx.restore();
}

/**
 * Renders Episode 4 — The Great Diel Vertical Migration ("Earth's Largest Living Wave"):
 *   - Moving isolume comfort-light contour band (`580 m -> 38 m -> 580 m`)
 *   - Stratified living elevator (krill cloud, counter-illuminating lanternfish core, glass squids & comb jellies)
 *   - "Phantom Seafloor" acoustic backscatter ripple across the dense swim-bladder band
 *   - Snoozing daytime/surface predators (`z z z`) above the rising wave
 */
export function drawDvmEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: DvmState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number,
  viewportWidth: number
): void {
  const isolumeY = rctx.depthToY(ep.isolumeDepthM, cameraDepth, pxPerMeter);
  const halfBandPx = Math.max(46, (ep.layerThicknessM * 0.5) * pxPerMeter);
  const anchorSx = ep.anchorX - cameraX;

  ctx.save();

  // 1. Soft bioluminescent Deep Scattering Layer ambient ribbon across the full viewport
  const bandGrad = ctx.createLinearGradient(0, isolumeY - halfBandPx * 1.4, 0, isolumeY + halfBandPx * 1.5);
  const coreGlowAlpha = 0.14 + ep.counterIllumAlpha * 0.14 + ep.sonarEchoStrength * 0.12;
  bandGrad.addColorStop(0, 'rgba(99, 102, 241, 0)');
  bandGrad.addColorStop(0.28, `rgba(129, 140, 248, ${(coreGlowAlpha * 0.65).toFixed(3)})`);
  bandGrad.addColorStop(0.5, `rgba(56, 232, 255, ${coreGlowAlpha.toFixed(3)})`);
  bandGrad.addColorStop(0.75, `rgba(129, 140, 248, ${(coreGlowAlpha * 0.55).toFixed(3)})`);
  bandGrad.addColorStop(1, 'rgba(30, 27, 75, 0)');
  ctx.fillStyle = bandGrad;
  ctx.fillRect(0, isolumeY - halfBandPx * 1.4, viewportWidth, halfBandPx * 2.9);

  // Subtle undulating isolume comfort-light contour line
  ctx.save();
  ctx.strokeStyle = `rgba(165, 180, 252, ${(0.28 + ep.twilightFactor * 0.18).toFixed(2)})`;
  ctx.lineWidth = 1.25;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  for (let x = 0; x <= viewportWidth; x += 28) {
    const wy = isolumeY + Math.sin(x * 0.011 + time * 1.4) * 5;
    if (x === 0) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Vertical motion direction streak cue (+1 rising in Ch 1, -1 plunging in Ch 3)
  const verticalDir = ep.chapter === 1 ? -1 : ep.chapter === 3 ? 1 : 0;

  // 2. Upper Tier: Dense Swirling Antarctic Krill Cloud
  for (let i = 0; i < 92; i++) {
    const seed = i * 97.3;
    const kx =
      (((seed * 13.7 + time * (24 + (i % 5) * 7) * (i % 2 === 0 ? 1 : -1)) % (viewportWidth + 80)) +
        (viewportWidth + 80)) %
        (viewportWidth + 80) -
      40;
    const ky =
      isolumeY -
      halfBandPx * (0.18 + ((i * 37) % 100) / 135) +
      Math.sin(time * 2.4 + seed) * 8;
    ctx.fillStyle = `rgba(253, 186, 116, ${(0.42 + (i % 4) * 0.13).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(kx, ky, 3.2, 1.35, verticalDir * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Core Tier: Dense Lanternfish Shoal with Downward Counter-Illumination Photophores!
  const fishCount = 78;
  for (let i = 0; i < fishCount; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const speed = 28 + (i % 6) * 8;
    const rawX = i * 53.7 + time * speed * dir;
    const fx = ((rawX % (viewportWidth + 100)) + (viewportWidth + 100)) % (viewportWidth + 100) - 50;
    const fy =
      isolumeY +
      (((i * 47) % 100) / 100 - 0.44) * halfBandPx * 1.15 +
      Math.sin(time * 2.0 + i * 1.3) * 6;

    ctx.save();
    ctx.translate(fx, fy);
    ctx.scale(dir, 1);
    ctx.rotate(verticalDir * 0.24);

    // Sleek dark-silver lanternfish body
    ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.2, 3.1, 0, 0, Math.PI * 2);
    ctx.fill();
    // Forked tail
    ctx.beginPath();
    ctx.moveTo(-7.5, 0);
    ctx.lineTo(-12.5, -3.5);
    ctx.lineTo(-10.5, 0);
    ctx.lineTo(-12.5, 3.5);
    ctx.closePath();
    ctx.fill();

    // Downward-facing ventral photophores (Counter-Illumination!)
    const pAlpha = ep.counterIllumAlpha;
    if (pAlpha > 0.45) {
      ctx.fillStyle = `rgba(125, 211, 252, ${(pAlpha * 0.22).toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(-5, 3);
      ctx.lineTo(5, 3);
      ctx.lineTo(8, 13);
      ctx.lineTo(-8, 13);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = `rgba(224, 242, 254, ${Math.min(1, pAlpha + 0.1).toFixed(2)})`;
    for (const px of [-3.5, 0, 3.5] as const) {
      ctx.beginPath();
      ctx.arc(px, 2.8, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Lower Tier: Translucent Glass Squids & Iridescent Comb Jellies
  for (let i = 0; i < 18; i++) {
    const sx =
      (((i * 143 + time * 14 * (i % 2 === 0 ? 1 : -1)) % (viewportWidth + 120)) +
        (viewportWidth + 120)) %
        (viewportWidth + 120) -
      60;
    const sy =
      isolumeY +
      halfBandPx * (0.45 + (i % 4) * 0.18) +
      Math.sin(time * 1.5 + i * 2.1) * 9;
    ctx.save();
    ctx.translate(sx, sy);
    // Translucent bell
    ctx.fillStyle = i % 2 === 0 ? 'rgba(165, 243, 252, 0.28)' : 'rgba(196, 181, 253, 0.30)';
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(56, 232, 255, 0.65)' : 'rgba(216, 180, 254, 0.65)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Ventral photophore glint
    ctx.fillStyle = `rgba(186, 230, 253, ${ep.counterIllumAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(0, 5.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 5. "Phantom Seafloor" Acoustic Backscatter Ripple across the packed swim-bladder band
  if (ep.sonarEchoStrength > 0.02) {
    const echoA = ep.sonarEchoStrength;
    const echoCenterX = ep.sonarEchoWaveX - cameraX;
    const rippleHalfW = 70 + (1 - echoA) * Math.max(380, viewportWidth * 0.45);

    ctx.save();
    // Horizontal false-seabed echo wave crest
    ctx.strokeStyle = `rgba(56, 232, 255, ${(echoA * 0.92).toFixed(2)})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let dx = -rippleHalfW; dx <= rippleHalfW; dx += 18) {
      const env = Math.cos((dx / rippleHalfW) * Math.PI * 0.5);
      const ry = isolumeY + Math.sin(dx * 0.06 - time * 8) * 6 * env;
      if (dx === -rippleHalfW) ctx.moveTo(echoCenterX + dx, ry);
      else ctx.lineTo(echoCenterX + dx, ry);
    }
    ctx.stroke();

    // Secondary golden swim-bladder reflection harmonic
    ctx.strokeStyle = `rgba(253, 224, 71, ${(echoA * 0.58).toFixed(2)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let dx = -rippleHalfW * 0.85; dx <= rippleHalfW * 0.85; dx += 20) {
      const env = Math.cos((dx / (rippleHalfW * 0.85)) * Math.PI * 0.5);
      const ry = isolumeY + 11 + Math.cos(dx * 0.05 + time * 7) * 4 * env;
      if (dx === -rippleHalfW * 0.85) ctx.moveTo(echoCenterX + dx, ry);
      else ctx.lineTo(echoCenterX + dx, ry);
    }
    ctx.stroke();

    // Crisp floating callout parked safely above the acoustic reflection with dotted leader
    const echoLabel = '📡 PHANTOM SEAFLOOR ECHO • 100% LIVING SWIM BLADDERS';
    ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif';
    const lw = ctx.measureText(echoLabel).width + 18;
    const lx = Math.max(lw * 0.5 + 14, Math.min(viewportWidth - lw * 0.5 - 14, echoCenterX + 56));
    const ly = Math.max(80, isolumeY - halfBandPx - 68);
    ctx.globalAlpha = Math.min(1, echoA * 1.4);
    drawDottedCalloutLeader(
      ctx,
      lx,
      ly + 12,
      echoCenterX,
      isolumeY - halfBandPx + 6,
      'rgba(56, 232, 255, 0.74)',
      '#38e8ff'
    );
    ctx.fillStyle = 'rgba(7, 16, 36, 0.88)';
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.82)';
    ctx.lineWidth = 1.2;
    rctx.roundRect(ctx, lx - lw * 0.5, ly - 12, lw, 24, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#bae6fd';
    ctx.textAlign = 'center';
    ctx.fillText(echoLabel, lx, ly + 4);
    ctx.restore();
  }

  // Hover halo when pointer hovers the Deep Scattering Layer
  if (hoveredTarget?.kind === 'episode_feature' && hoveredTarget.featureId === 'dvm_layer') {
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.9)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(24, isolumeY - halfBandPx, viewportWidth - 48, halfBandPx * 2);
    ctx.setLineDash([]);
  }

  // 6. Snoozing "Feared" Polar Predators above the rising wave
  drawDvmSleepingPredators(ctx, rctx, ep, cameraX, cameraDepth, pxPerMeter, time);

  // 7. Compact Isolume & Time-of-Day Scientific Pill parked well below the DSL with dotted leader
  const badgeText = `🌌 ${ep.timeOfDayLabel} • Isolume ${Math.round(ep.isolumeDepthM)} m • Counter-Illum ${Math.round(ep.counterIllumAlpha * 100)}%`;
  ctx.font = '700 13px "Outfit", "Plus Jakarta Sans", sans-serif';
  const boxW = ctx.measureText(badgeText).width + 26;
  const boxX = Math.max(18, Math.min(viewportWidth - boxW - 18, anchorSx - boxW * 0.5));
  const badgeY = Math.max(92, isolumeY + halfBandPx + 84);
  drawDottedCalloutLeader(
    ctx,
    boxX + boxW * 0.5,
    badgeY - 16,
    anchorSx,
    isolumeY + halfBandPx - 4,
    'rgba(129, 140, 248, 0.82)',
    '#818cf8'
  );
  ctx.fillStyle = 'rgba(7, 11, 30, 0.94)';
  ctx.strokeStyle = 'rgba(129, 140, 248, 0.86)';
  ctx.lineWidth = 1.5;
  rctx.roundRect(ctx, boxX, badgeY - 16, boxW, 32, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f1f5ff';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, boxX + boxW * 0.5, badgeY + 4.5);

  ctx.restore();
}

/**
 * Draws a distinct Humpback Whale (*Megaptera novaeangliae*) with knobby rostrum tubercles,
 * long scalloped white-underside pectoral flippers, an articulated ~80° scoop jaw with
 * ballooning accordion ventral throat pleats, pressurized baleen filtration plumes,
 * and an optional live Baleen & Tongue-Press X-Ray cutaway when `xrayAlpha > 0.05`.
 */
function drawHumpbackWhale(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angle: number,
  facing: 1 | -1,
  t: number,
  throatExpansion: number,
  jawGape: number,
  tonguePress: number,
  krillInPouch: number,
  baleenPhase: number,
  xrayAlpha: number,
  isLead: boolean
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(facing * scale, scale);

  const flukeBeat = Math.sin(t * 2.9 + (isLead ? 0 : 1.4)) * 7;
  const expand = Math.max(0, Math.min(1, throatExpansion));
  const gape = Math.max(0, Math.min(1, jawGape));
  const tongue = Math.max(0, Math.min(1, tonguePress));
  const pouchKrill = Math.max(0, Math.min(1, krillInPouch));
  const pleatBulge = expand * 36;

  // Tail fluke (notched trailing edge with bright white underside flash)
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(-78, 0);
  ctx.quadraticCurveTo(-96, -15 + flukeBeat, -108, -22 + flukeBeat);
  ctx.quadraticCurveTo(-96, -4 + flukeBeat * 0.5, -92, flukeBeat * 0.3);
  ctx.quadraticCurveTo(-96, 6 + flukeBeat * 0.5, -106, 20 + flukeBeat);
  ctx.quadraticCurveTo(-94, 14 + flukeBeat, -78, 2);
  ctx.closePath();
  ctx.fill();

  const hingeX = 14;
  const hingeY = 1;
  const jawAngle = gape * 1.28; // drops lower mandible up to ~73-80 deg open!
  const jawLen = 62;
  const lowerTipX = hingeX + Math.cos(jawAngle) * jawLen;
  const lowerTipY = hingeY + Math.sin(jawAngle) * jawLen + pleatBulge * 0.18;

  // 1. Gaping Oral Parachute Cavity & Suction Lines (drawn behind upper/lower jaws when open)
  if (gape > 0.03) {
    const mouthGrad = ctx.createLinearGradient(74, -4, hingeX - 4, lowerTipY + 6);
    mouthGrad.addColorStop(0, 'rgba(15, 23, 42, 0.94)');
    mouthGrad.addColorStop(0.55, 'rgba(12, 74, 110, 0.88)');
    mouthGrad.addColorStop(1, 'rgba(30, 41, 59, 0.95)');
    ctx.fillStyle = mouthGrad;
    ctx.beginPath();
    ctx.moveTo(75, -1);
    ctx.lineTo(hingeX - 4, hingeY + 2);
    ctx.quadraticCurveTo(hingeX + 18, lowerTipY * 0.82 + 6, lowerTipX - 3, lowerTipY - 2);
    ctx.quadraticCurveTo(68, Math.max(10, lowerTipY * 0.45), 75, -1);
    ctx.closePath();
    ctx.fill();

    // Hydrodynamic suction flow streamlines rushing into the open net
    ctx.save();
    ctx.strokeStyle = `rgba(125, 211, 252, ${(0.42 * gape).toFixed(2)})`;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 4]);
    for (const frac of [0.22, 0.5, 0.78] as const) {
      const startX = 96;
      const startY = -6 + lowerTipY * frac;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(68, startY * 0.75, 26, 2 + lowerTipY * frac * 0.35);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 2. Main Dorsal Body + Upper Rostrum
  const bodyGrad = ctx.createLinearGradient(-75, -24, 76, 28 + pleatBulge);
  bodyGrad.addColorStop(0, '#1e293b');
  bodyGrad.addColorStop(0.55, '#334155');
  bodyGrad.addColorStop(1, '#263449');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(76, -2);
  ctx.quadraticCurveTo(54, -14, 24, -16);
  ctx.quadraticCurveTo(-18, -19, -28, -23);
  ctx.quadraticCurveTo(-34, -17, -42, -14);
  ctx.quadraticCurveTo(-64, -10, -82, -1);
  // Belly curves down along inflated throat pouch to the articulated lower mandible tip
  ctx.quadraticCurveTo(-56, 11, -18, 14 + pleatBulge * 0.35);
  ctx.quadraticCurveTo(22, 24 + pleatBulge, lowerTipX, lowerTipY);
  if (gape > 0.03) {
    // Follow inner rim of dropped lower jaw back into hinge & palate
    ctx.quadraticCurveTo(hingeX + (lowerTipX - hingeX) * 0.45, hingeY + (lowerTipY - hingeY) * 0.55 - 4, hingeX, hingeY + 2);
    ctx.lineTo(76, -1);
  } else {
    ctx.quadraticCurveTo(46, 5 + pleatBulge * 0.25, 76, -1);
  }
  ctx.closePath();
  ctx.fill();

  // Articulated Lower Mandible Rim Highlight (helps separate gaping jaw cleanly)
  if (gape > 0.04) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(hingeX, hingeY + 2);
    ctx.quadraticCurveTo(
      hingeX + (lowerTipX - hingeX) * 0.52,
      hingeY + (lowerTipY - hingeY) * 0.58 - 2,
      lowerTipX,
      lowerTipY
    );
    ctx.stroke();
  }

  // Rostrum sensory tubercles (knobby bumps along upper head)
  ctx.fillStyle = '#475569';
  for (const [tx, ty] of [
    [66, -5.5],
    [55, -8.5],
    [43, -11.5],
    [31, -13],
  ] as const) {
    ctx.beginPath();
    ctx.arc(tx, ty, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expandable ventral accordion throat pleats (stretching from belly up toward lower jaw tip)
  ctx.save();
  ctx.strokeStyle =
    pleatBulge > 3 ? `rgba(125, 211, 252, ${0.48 + expand * 0.4})` : 'rgba(148, 163, 184, 0.36)';
  ctx.lineWidth = pleatBulge > 3 ? 1.5 : 1.0;
  for (let i = 0; i < 7; i++) {
    const frac = i / 6;
    const anchorTipX = lowerTipX - frac * 14;
    const anchorTipY = Math.max(4, lowerTipY - frac * 2);
    const midY = 12 + pleatBulge * (0.25 + frac * 0.72);
    ctx.beginPath();
    ctx.moveTo(anchorTipX, anchorTipY);
    ctx.quadraticCurveTo(18, midY, -16 - i * 2, 12 + i * 0.65);
    ctx.stroke();
  }
  ctx.restore();

  // Always-visible Hanging Keratin Baleen Comb when jaw gapes OR during active underwater filtration
  const isFiltering = gape <= 0.08 && baleenPhase >= 0.1 && expand > 0.06;
  if (gape > 0.08 || isFiltering) {
    ctx.save();
    ctx.strokeStyle = gape > 0.08 ? 'rgba(254, 240, 138, 0.85)' : 'rgba(253, 230, 138, 0.92)';
    ctx.lineWidth = 1.45;
    for (let b = 0; b < 14; b++) {
      const bx = 22 + b * 3.8;
      const combLen = 6 + (b < 9 ? b * 0.85 : (13 - b) * 1.1) + gape * 8;
      ctx.beginPath();
      ctx.moveTo(bx, -3.5);
      ctx.lineTo(bx - 1.5, -3.5 + combLen);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Exterior & Clear Pressurized Seawater Filtration Plumes (always visible when filtering!)
  if (isFiltering && baleenPhase < 0.94) {
    const streamStrength = Math.max(0.25, Math.sin(Math.min(1, baleenPhase) * Math.PI)) * Math.min(1, expand * 1.35);
    ctx.save();
    // Glowing mist sheath along the baleen lip
    ctx.fillStyle = `rgba(186, 230, 253, ${(0.28 * streamStrength).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(46, 8, 28, 7 + streamStrength * 6, 0.12, 0, Math.PI * 2);
    ctx.fill();

    // 7 fanning pressurized seawater jets squirting OUT between the baleen plates
    for (let j = 0; j < 7; j++) {
      const jx = 24 + j * 7.2;
      const sway = Math.sin(t * 11 + j * 1.1) * 4;
      const jetLen = 18 + streamStrength * 26 + ((j % 2) * 6);
      ctx.strokeStyle = j % 2 === 0 ? `rgba(224, 242, 254, ${(0.88 * streamStrength).toFixed(2)})` : `rgba(125, 211, 252, ${(0.82 * streamStrength).toFixed(2)})`;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 4]);
      ctx.lineDashOffset = -t * 36 - j * 4;
      ctx.beginPath();
      ctx.moveTo(jx, 2);
      ctx.quadraticCurveTo(jx + 6 + sway * 0.4, 12 + jetLen * 0.45, jx + 14 + sway, 6 + jetLen);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Live Baleen, Tongue Press & Krill Retention X-Ray Cutaway (when X-Ray mode is ON)
  if (xrayAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha = xrayAlpha;

    // 15,000-gal water cavern shrinking smoothly as tongue presses water out
    if (expand > 0.05 || pouchKrill > 0.05) {
      const cavernY = Math.max(6, 9 + pleatBulge * 0.42);
      const cavernGrad = ctx.createRadialGradient(34, cavernY, 4, 34, cavernY, 38 + pleatBulge * 0.55);
      cavernGrad.addColorStop(0, `rgba(56, 189, 248, ${(0.64 * Math.max(0.15, expand)).toFixed(2)})`);
      cavernGrad.addColorStop(1, 'rgba(14, 116, 144, 0.08)');
      ctx.fillStyle = cavernGrad;
      ctx.beginPath();
      ctx.ellipse(34, cavernY, 36, 8 + pleatBulge * 0.62, 0.05, 0, Math.PI * 2);
      ctx.fill();
    }

    // Muscular rose-pink tongue arching upward as tonguePress increases during filtration
    if (tongue > 0.04 || isFiltering) {
      const tongueLift = tongue * (14 + pleatBulge * 0.55);
      const baseSacY = 14 + pleatBulge * 0.72;
      const archY = Math.max(3, baseSacY - tongueLift);
      ctx.fillStyle = 'rgba(244, 114, 182, 0.72)';
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.9)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(6, 14 + pleatBulge * 0.35);
      ctx.quadraticCurveTo(34, archY, 64, 5 + pleatBulge * 0.15);
      ctx.quadraticCurveTo(36, baseSacY + 4, 6, 14 + pleatBulge * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Upward tongue-press force chevrons
      if (isFiltering && baleenPhase < 0.92) {
        ctx.strokeStyle = 'rgba(251, 207, 232, 0.9)';
        ctx.lineWidth = 1.5;
        for (const ax of [24, 38, 52] as const) {
          const ay = archY + 6 - ((t * 14) % 5);
          ctx.beginPath();
          ctx.moveTo(ax - 3.5, ay + 3);
          ctx.lineTo(ax, ay);
          ctx.lineTo(ax + 3.5, ay + 3);
          ctx.stroke();
        }
      }
    }

    // Golden keratin baleen comb plates inside palate
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.7;
    for (let b = 0; b < 13; b++) {
      const bx = 22 + b * 4.0;
      const len = 8 + (b < 8 ? b * 0.9 : (12 - b) * 1.1) + gape * 7;
      ctx.beginPath();
      ctx.moveTo(bx, -5);
      ctx.lineTo(bx - 1.5, -5 + len);
      ctx.stroke();
    }

    // Trapped bright orange krill plastered along inner wall of keratin baleen (water escapes, krill stay!)
    if (pouchKrill > 0.05) {
      const krillCount = Math.max(4, Math.round(pouchKrill * 26));
      ctx.fillStyle = '#fb923c';
      const swallowShift = isFiltering && baleenPhase > 0.86 ? (baleenPhase - 0.86) / 0.14 : 0;
      for (let k = 0; k < krillCount; k++) {
        let kx: number;
        let ky: number;
        if (isFiltering) {
          // Packed right against the inside edge of the baleen bristles, then sliding back to swallow!
          const slotX = 24 + ((k * 3.1) % 42);
          kx = slotX - swallowShift * 26;
          ky = 1 + (k % 3) * 2.2 + swallowShift * 5;
        } else {
          // Swirling deep inside the expanding 15,000-gal sac during the lunge
          kx = 14 + ((k * 17) % 50);
          ky = 6 + ((k * 11) % Math.max(7, 10 + pleatBulge * 0.72));
        }
        ctx.beginPath();
        ctx.ellipse(kx, ky, 2.7, 1.15, (k % 3) * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // Long, wing-like white-underside scalloped pectoral flipper (~1/3 body length)
  const finWave = Math.sin(t * 2.2) * 3;
  const finGrad = ctx.createLinearGradient(12, 8, -32, 38 + finWave);
  finGrad.addColorStop(0, '#334155');
  finGrad.addColorStop(0.45, '#e2e8f0');
  finGrad.addColorStop(1, '#f8fafc');
  ctx.fillStyle = finGrad;
  ctx.beginPath();
  ctx.moveTo(14, 7 + pleatBulge * 0.2);
  ctx.quadraticCurveTo(-4, 24 + pleatBulge * 0.25, -30, 38 + pleatBulge * 0.25 + finWave);
  ctx.quadraticCurveTo(-24, 26 + pleatBulge * 0.2, -6, 14 + pleatBulge * 0.2);
  ctx.closePath();
  ctx.fill();

  // Gentle eye shine
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(46, -4.5, 1.7, 0, Math.PI * 2);
  ctx.fill();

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

/**
 * Renders Episode 5: Cooperative Humpback Whale Bubble-Net Feeding (`0–60 m`).
 * Features a 3-whale coordinated pod, depth-sorted spiral & rising Boyle's-Law
 * bubble curtain, pod mates sealing the net floor while the lead humpback surges
 * larger into the foreground with an 80° scoop jaw, engulfs the krill, submerges
 * underwater, and filters seawater out through keratin baleen.
 */
export function drawBubbleNetEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: BubbleNetState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  t: number,
  viewportWidth: number,
  xrayAlpha: number
): void {
  const anchorSx = ep.anchorX - cameraX;
  const baitballY = rctx.depthToY(ep.baitballDepthM, cameraDepth, pxPerMeter);
  const surfaceY = rctx.depthToY(0, cameraDepth, pxPerMeter);
  const leadY = rctx.depthToY(ep.leadWhaleDepthM, cameraDepth, pxPerMeter);
  const flankerY = rctx.depthToY(ep.flankerDepthM, cameraDepth, pxPerMeter);

  ctx.save();

  // Helper to draw either the far back semicircle or near front semicircle of rising Boyle's-Law bubbles
  const drawCurtainHalf = (frontHalf: boolean): void => {
    if (ep.curtainStrength <= 0.03) return;
    const cols = 12;
    const topDepth = Math.max(0.4, ep.baitballDepthM - 6);
    const botDepth = Math.max(topDepth + 8, 52);
    for (let i = 0; i < cols; i++) {
      const baseTheta = (i / cols) * Math.PI * 2 + ep.spiralAngleRad * 0.25;
      const sinT = Math.sin(baseTheta);
      const isFront = sinT >= 0;
      if (isFront !== frontHalf) continue;

      const colX = anchorSx + Math.cos(baseTheta) * ep.spiralRadiusPx;
      const levels = 7;
      for (let lv = 0; lv < levels; lv++) {
        const risePhase = ((lv / levels + t * 0.28 + i * 0.07) % 1 + 1) % 1;
        const curDepth = botDepth - risePhase * (botDepth - topDepth);
        const by = rctx.depthToY(curDepth, cameraDepth, pxPerMeter);
        if (by < surfaceY - 4) continue;
        // Real Boyle's-Law visual expansion as each bubble climbs from 52 m toward 0 m
        const r = computeBubbleExpansionRadius(2.4, 52, curDepth);
        const alpha = ep.curtainStrength * (isFront ? 0.62 : 0.34) * (0.65 + 0.35 * (1 - risePhase));

        ctx.fillStyle = `rgba(186, 230, 253, ${alpha.toFixed(2)})`;
        ctx.strokeStyle = `rgba(224, 242, 254, ${(alpha * 1.15).toFixed(2)})`;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.arc(colX + Math.sin(t * 3 + lv + i) * 3, by, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  };

  // Subtle vertical cylinder shimmer glow centered on the bubble net
  if (ep.curtainStrength > 0.05) {
    const cylTopY = Math.max(surfaceY, baitballY - 24);
    const cylBotY = rctx.depthToY(52, cameraDepth, pxPerMeter);
    const cylGrad = ctx.createLinearGradient(anchorSx - ep.spiralRadiusPx, 0, anchorSx + ep.spiralRadiusPx, 0);
    cylGrad.addColorStop(0, `rgba(125, 211, 252, ${(0.04 * ep.curtainStrength).toFixed(2)})`);
    cylGrad.addColorStop(0.5, `rgba(186, 230, 253, ${(0.12 * ep.curtainStrength).toFixed(2)})`);
    cylGrad.addColorStop(1, `rgba(125, 211, 252, ${(0.04 * ep.curtainStrength).toFixed(2)})`);
    ctx.fillStyle = cylGrad;
    ctx.fillRect(anchorSx - ep.spiralRadiusPx, cylTopY, ep.spiralRadiusPx * 2, Math.max(40, cylBotY - cylTopY));
  }

  // 1. Back half of Boyle's-Law spiral bubble curtain
  drawCurtainHalf(false);

  const isLunging = ep.chapter >= 2 && ep.lungeProgress > 0.01;
  const leadBehindBaitball = !isLunging && ep.chapter < 2 && Math.sin(ep.spiralAngleRad) < 0;
  const leadPose = computeBubbleNetLeadPose(ep, anchorSx, leadY);
  if (leadBehindBaitball) {
    // 2× X-Ray Inspect Zoom: only the lead humpback (the X-Ray hero) is magnified, not the flankers.
    const leadInspect = beginHeroInspect(ctx, rctx);
    drawHumpbackWhale(
      ctx,
      leadPose.wx,
      leadPose.wy,
      leadPose.scale,
      leadPose.angle,
      leadPose.facing,
      t,
      ep.throatExpansion,
      ep.jawGape,
      ep.tonguePress,
      ep.krillInPouch,
      ep.baleenFilterPhase,
      xrayAlpha,
      true
    );
    endHeroInspect(ctx, leadInspect);
  }

  // 2. Swirling Antarctic Krill Baitball — physically streams into the gaping scoop jaw & vanishes when engulfed!
  const remainingFraction = Math.max(0, 1 - ep.krillInPouch);
  if (remainingFraction > 0.03) {
    rctx.drawGlowSprite(
      ctx,
      anchorSx,
      baitballY,
      ep.baitballRadiusPx * 1.15,
      46,
      'krill_baitball',
      251,
      146,
      60,
      0.28 * remainingFraction
    );

    const krillCount = Math.max(2, Math.round(36 * remainingFraction));
    // Mouth entrance point in screen space so krill funnel directly into the gaping jaw
    const mouthX = leadPose.wx + Math.cos(leadPose.angle) * 52 * leadPose.scale;
    const mouthY = leadPose.wy + Math.sin(leadPose.angle) * 52 * leadPose.scale;
    const suckPull = ep.chapter === 2 && ep.jawGape > 0.1 ? Math.min(1, ep.krillInPouch * 1.25) : 0;

    ctx.fillStyle = `rgba(251, 146, 60, ${Math.min(0.95, 0.55 + remainingFraction * 0.4).toFixed(2)})`;
    for (let k = 0; k < krillCount; k++) {
      const a = k * 1.73 + t * (2.6 + (k % 3) * 0.45);
      const radFrac = ((k * 0.618) % 1) * 0.88;
      const baseKx = anchorSx + Math.cos(a) * ep.baitballRadiusPx * radFrac;
      const baseKy = baitballY + Math.sin(a * 1.3) * Math.min(28, ep.baitballRadiusPx * 0.32) * radFrac;
      const individualPull = suckPull * ((k % 4 === 0 ? 0.92 : 0.48 + ((k % 3) * 0.16)));
      const kx = baseKx + (mouthX - baseKx) * individualPull;
      const ky = baseKy + (mouthY - baseKy) * individualPull;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 3.2, 1.3, Math.sin(a) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Cooperative Flanking Pair (guarding the bottom of the bubble cylinder ~40–45 m)
  const flankSpread = ep.chapter >= 2 ? 116 : 92;
  for (const side of [-1, 1] as const) {
    const patrolX = Math.sin(t * 0.65 + side) * (ep.chapter >= 2 ? 22 : 8);
    const fx = anchorSx + side * flankSpread + patrolX;
    const fy = flankerY + (side < 0 ? 4 : -4);
    const fFacing: 1 | -1 = side < 0 ? 1 : -1;
    drawHumpbackWhale(
      ctx,
      fx,
      fy,
      0.78,
      0.04,
      fFacing,
      t + side * 0.9,
      0,
      0,
      0,
      0,
      0,
      xrayAlpha * 0.4,
      false
    );
  }

  // 4. Front half of Boyle's-Law spiral bubble curtain
  drawCurtainHalf(true);

  // 5. Front Lead Humpback (scaled larger in foreground during Lunge & Submerged Baleen Filter)
  if (!leadBehindBaitball) {
    // 2× X-Ray Inspect Zoom: only the lead humpback (the X-Ray hero) is magnified, not the flankers.
    const leadInspect = beginHeroInspect(ctx, rctx);
    drawHumpbackWhale(
      ctx,
      leadPose.wx,
      leadPose.wy,
      leadPose.scale,
      leadPose.angle,
      leadPose.facing,
      t,
      ep.throatExpansion,
      ep.jawGape,
      ep.tonguePress,
      ep.krillInPouch,
      ep.baleenFilterPhase,
      xrayAlpha,
      true
    );
    endHeroInspect(ctx, leadInspect);
  }

  // 6. 120 dB Acoustic Trumpet Wall Rings (Ch 2)
  if (ep.trumpetPulse > 0.03) {
    ctx.save();
    for (let ring = 0; ring < 3; ring++) {
      const rRad = 34 + (1 - ep.trumpetPulse + ring * 0.24) * 120;
      const rAlpha = ep.trumpetPulse * Math.max(0.15, 0.72 - ring * 0.2);
      ctx.strokeStyle = `rgba(56, 189, 248, ${rAlpha.toFixed(2)})`;
      ctx.lineWidth = 2.4 - ring * 0.5;
      ctx.beginPath();
      ctx.arc(anchorSx, Math.max(baitballY + 26, leadY - 12), rRad, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 7. Live Baleen & Tongue-Press X-Ray Callouts parked in clear right margin with dotted leader
  if (xrayAlpha > 0.15 && (ep.chapter >= 2 || ep.throatExpansion > 0.15)) {
    ctx.save();
    ctx.globalAlpha = xrayAlpha;
    const callout =
      ep.chapter === 2
        ? ep.jawGape > 0.25
          ? '🧬 80° SCOOP GAPE • ENGULFING KRILL & 15,000 GAL'
          : '🧬 JAWS CLAMPED • 15,000 GAL TRAPPED INSIDE'
        : ep.baleenFilterPhase < 0.14
          ? '🧬 JAWS CLAMPED • SUBMERGING WITH 15,000 GAL'
          : '🧬 TONGUE PRESS • WATER OUT, KRILL TRAPPED ON BALEEN';
    ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif';
    const cw = ctx.measureText(callout).width + 18;
    const boxLeft = Math.max(16, Math.min(viewportWidth - cw - 16, anchorSx + 176));
    const cy = Math.max(84, Math.min(leadPose.wy - 72, 195));
    const leadMark = applyHeroInspect(heroInspectFor(rctx), leadPose.wx + 16, leadPose.wy - 4);
    drawDottedCalloutLeader(
      ctx,
      boxLeft,
      cy,
      leadMark.x,
      leadMark.y,
      'rgba(253, 230, 138, 0.78)',
      '#fde68a'
    );
    ctx.fillStyle = 'rgba(8, 18, 42, 0.9)';
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.85)';
    ctx.lineWidth = 1.2;
    rctx.roundRect(ctx, boxLeft, cy - 12, cw, 24, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'left';
    ctx.fillText(callout, boxLeft + 9, cy + 4);
    ctx.restore();
  }

  // 8. Hover dashed outline when pointer hovers the cooperative bubble-net pod
  if (hoveredTarget?.kind === 'episode_feature' && hoveredTarget.featureId === 'bubble_net_pod') {
    const topHalo = Math.min(baitballY, leadY) - 42;
    const botHalo = Math.max(leadY, flankerY) + 46;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 5]);
    rctx.roundRect(ctx, anchorSx - 154, topHalo, 308, Math.max(96, botHalo - topHalo), 24);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 9. Compact Episode Physics Status Pill parked safely below flankers with dotted leader
  const badgeText = `🫧 ${ep.phaseLabel} • Net Ø ${Math.round(ep.spiralRadiusPx * 2)} px • ${ep.boyleExpansionFactor.toFixed(1)}× Boyle Vol`;
  ctx.font = '700 13px "Outfit", "Plus Jakarta Sans", sans-serif';
  const boxW = ctx.measureText(badgeText).width + 26;
  const boxX = Math.max(18, Math.min(viewportWidth - boxW - 18, anchorSx - boxW * 0.5));
  const badgeY = Math.max(92, Math.max(baitballY + 114, flankerY + 104));
  drawDottedCalloutLeader(
    ctx,
    boxX + boxW * 0.5,
    badgeY - 16,
    anchorSx,
    Math.max(baitballY + 26, flankerY + 14),
    'rgba(56, 189, 248, 0.82)',
    '#38bdf8'
  );
  ctx.fillStyle = 'rgba(6, 14, 34, 0.94)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.86)';
  ctx.lineWidth = 1.5;
  rctx.roundRect(ctx, boxX, badgeY - 16, boxW, 32, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f0f9ff';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, boxX + boxW * 0.5, badgeY + 4.5);

  ctx.restore();
}

// ==================== EPISODE 6: ANTARCTIC ORCA WAVE-WASHING (~75° AERIAL) ====================

/** Deterministic 0..1 hash helper for organic Antarctic terrain & sunlit sea glints. */
function orcaSceneHash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Draws a single Type B1 Antarctic Orca from the ~75° tilted aerial perspective. */
function drawAerialOrca(
  ctx: CanvasRenderingContext2D,
  orca: OrcaAgentState,
  sx: number,
  sy: number,
  time: number,
  options: { xraySubIce?: boolean; xrayAlpha?: number; callPulse?: number } = {}
): void {
  const depthAbs = Math.max(0, -orca.z);
  const submergeT = Math.min(1, Math.max(0, depthAbs / 3.5));
  const flukeSwing = Math.sin(orca.flukePhase) * (3.6 + orca.speedNorm * 3.8);
  const xa = options.xraySubIce ? 1 : (options.xrayAlpha ?? 0);

  ctx.save();
  ctx.translate(sx, sy);

  // Dramatic 3/4-tilted Spy-Hop emergence with foaming collar, cascading droplets & pulsed calls
  if (!options.xraySubIce && orca.spyHop > 0.08) {
    const hop = orca.spyHop;
    for (let r = 0; r < 3; r++) {
      const phase = (time * 0.65 + r * 0.33) % 1;
      const rippleR = 20 + phase * 76;
      ctx.strokeStyle = `rgba(125, 232, 255, ${Math.max(0, (1 - phase) * 0.55 * hop)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 5, rippleR * 1.18, rippleR * 0.84, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if ((options.callPulse ?? 0) > 0.05) {
      const cp = options.callPulse!;
      for (let arc = 0; arc < 2; arc++) {
        ctx.strokeStyle = `rgba(246, 229, 179, ${(0.72 - arc * 0.25) * cp})`;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(0, 0, 28 + (1 - cp) * 48 + arc * 18, -0.88, 0.88);
        ctx.stroke();
      }
    }

    ctx.save();
    ctx.scale(1.68, 1.68);
    // Foaming white water collar splash
    ctx.fillStyle = `rgba(235, 250, 255, ${0.78 * hop})`;
    ctx.beginPath();
    ctx.ellipse(0, 5, 14 * hop, 8.2 * hop, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle cast shadow toward nearby ice
    ctx.fillStyle = `rgba(5, 22, 42, ${0.28 * hop})`;
    ctx.beginPath();
    ctx.ellipse(10, -4, 9.5, 4.8, -0.28, 0, Math.PI * 2);
    ctx.fill();

    // Angled 3/4 vertical rostrum & head rising cleanly out of the water
    const rise = 24 * (0.45 + hop * 0.55);
    ctx.fillStyle = '#07111e';
    ctx.beginPath();
    ctx.moveTo(-8.5, 5);
    ctx.quadraticCurveTo(-9.5, -rise * 0.65, -1.8, -rise);
    ctx.quadraticCurveTo(7.5, -rise * 0.92, 9.2, 3.5);
    ctx.closePath();
    ctx.fill();

    // Warm diatom-cream chin/throat patch
    ctx.fillStyle = '#f6e5b3';
    ctx.beginPath();
    ctx.ellipse(2.6, -rise * 0.38, 4.1, 7.2, 0.14, 0, Math.PI * 2);
    ctx.fill();

    // Large slanted Type B1 diatom-gold eye patch
    ctx.fillStyle = '#f8ebc2';
    ctx.beginPath();
    ctx.ellipse(-3.8, -rise * 0.56, 2.5, 5.4, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Wet specular highlight along dorsal/rostrum edge
    ctx.strokeStyle = 'rgba(255, 248, 228, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-5.8, -rise * 0.25);
    ctx.quadraticCurveTo(-5.0, -rise * 0.74, -0.8, -rise * 0.94);
    ctx.stroke();

    // Cascading water droplets off the rising head
    ctx.fillStyle = 'rgba(224, 247, 255, 0.85)';
    for (let d = 0; d < 6; d++) {
      const dropT = (time * 1.85 + d * 0.17) % 1;
      const dx = -6 + d * 2.5;
      const dy = -rise * 0.55 + dropT * rise * 0.72;
      ctx.beginPath();
      ctx.arc(dx, dy, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  // Glassy fluke-print rings trailing behind active swimming tail beats
  if (!options.xraySubIce && orca.speedNorm > 0.35 && submergeT < 0.55) {
    for (let k = 1; k <= 3; k++) {
      const dist = 54 + k * 28 + ((time * 28) % 16);
      const fx = -Math.cos(orca.headingRad) * dist;
      const fy = -Math.sin(orca.headingRad) * dist * AERIAL_TILT_Y_SCALE;
      ctx.strokeStyle = `rgba(186, 242, 255, ${(0.30 - k * 0.08) * orca.speedNorm})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 7 + k * 4.2, (5 + k * 3.0) * AERIAL_TILT_Y_SCALE, orca.headingRad, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.rotate(orca.headingRad);
  const scale = 1.66 + Math.min(0.18, Math.max(-0.14, orca.z * 0.02));
  ctx.scale(scale, scale);

  // Sleek ~4.3:1 torpedo body + narrow peduncle + broad curved center-notched horizontal whale flukes
  const traceBodyAndFlukes = (): void => {
    ctx.beginPath();
    ctx.moveTo(40, 0);
    ctx.bezierCurveTo(36, -9.2, 18, -11.6, -3, -8.4);
    ctx.bezierCurveTo(-18, -5.8, -28, -2.9, -32, -1.9 + flukeSwing * 0.45);
    ctx.bezierCurveTo(-35, -8.4 + flukeSwing * 0.7, -40, -13.2 + flukeSwing * 0.9, -44, -13.8 + flukeSwing);
    ctx.quadraticCurveTo(-40, -5.2 + flukeSwing * 0.85, -36.8, flukeSwing * 0.8);
    ctx.quadraticCurveTo(-40, 5.2 + flukeSwing * 0.85, -44, 13.8 + flukeSwing);
    ctx.bezierCurveTo(-40, 13.2 + flukeSwing * 0.9, -35, 8.4 + flukeSwing * 0.7, -32, 1.9 + flukeSwing * 0.45);
    ctx.bezierCurveTo(-28, 2.9, -18, 5.8, -3, 8.4);
    ctx.bezierCurveTo(18, 11.6, 36, 9.2, 40, 0);
    ctx.closePath();
  };

  // Broad, rounded, swept-back orca pectoral paddles merged seamlessly into shoulders
  const drawSweptPectorals = (fillStyle: string | null, strokeStyle: string | null): void => {
    for (const side of [-1, 1] as const) {
      ctx.beginPath();
      ctx.moveTo(16.8, side * 8.0);
      ctx.bezierCurveTo(12.0, side * 17.2, 2.4, side * 18.8, -1.6, side * 14.0);
      ctx.bezierCurveTo(-3.2, side * 10.8, 1.6, side * 8.0, 5.6, side * 7.6);
      ctx.closePath();
      if (fillStyle) {
        ctx.fillStyle = fillStyle;
        ctx.fill();
      }
      if (strokeStyle) {
        ctx.strokeStyle = strokeStyle;
        ctx.stroke();
      }
    }
  };

  // Natural Type B1 Exterior (fades smoothly 1 - 0.74 * xa when X-Ray is enabled)
  if (!options.xraySubIce) {
    ctx.save();
    ctx.globalAlpha = (1 - xa * 0.74) * (1 - submergeT * 0.14);

    // Flipped underwater contrast: crisp charcoal-ink silhouette against sunlit glacial-teal sea
    const bodyColor = submergeT > 0.35 ? '#061524' : '#08121e';
    drawSweptPectorals(bodyColor, null);
    traceBodyAndFlukes();
    ctx.fillStyle = bodyColor;
    ctx.fill();

    // Clip Type B1 markings cleanly inside the body silhouette
    ctx.save();
    traceBodyAndFlukes();
    ctx.clip();

    // Subtle two-tone charcoal-slate dorsal cape
    ctx.fillStyle = 'rgba(38, 60, 82, 0.48)';
    ctx.beginPath();
    ctx.moveTo(19, 0);
    ctx.bezierCurveTo(11, -7.6, -14, -6.0, -29, 0);
    ctx.bezierCurveTo(-14, 6.0, 11, 7.6, 19, 0);
    ctx.closePath();
    ctx.fill();

    // Authentic Type B1 sleek elongated slanted diatom-gold eye patches
    ctx.fillStyle = submergeT > 0.45 ? 'rgba(245, 228, 178, 0.76)' : '#f5e4b2';
    for (const side of [-1, 1] as const) {
      ctx.beginPath();
      ctx.ellipse(21.6, side * 5.8, 6.6, 1.8, -side * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Swept-back chevron saddle patch behind the dorsal fin
    ctx.fillStyle = submergeT > 0.45 ? 'rgba(232, 224, 198, 0.30)' : 'rgba(238, 228, 200, 0.50)';
    ctx.beginPath();
    ctx.moveTo(-2.4, 0);
    ctx.quadraticCurveTo(-6.4, -6.8, -16.0, -4.6);
    ctx.quadraticCurveTo(-9.6, -1.8, -10.4, 0);
    ctx.quadraticCurveTo(-9.6, 1.8, -16.0, 4.6);
    ctx.quadraticCurveTo(-6.4, 6.8, -2.4, 0);
    ctx.closePath();
    ctx.fill();

    // Soft glacial-teal water-column veil & dappled caustic shimmer when submerged
    if (submergeT > 0.32) {
      ctx.fillStyle = `rgba(18, 138, 172, ${0.24 * submergeT})`;
      ctx.fillRect(-48, -24, 96, 48);

      const shimmerX = Math.sin(time * 1.8 + orca.id * 1.7) * 9.5;
      const caustGrad = ctx.createRadialGradient(shimmerX, -1.5, 1.5, shimmerX, -1.5, 22);
      caustGrad.addColorStop(0, `rgba(125, 232, 255, ${0.22 * submergeT})`);
      caustGrad.addColorStop(1, 'rgba(125, 232, 255, 0)');
      ctx.fillStyle = caustGrad;
      ctx.fillRect(-42, -18, 84, 36);
    }
    ctx.restore();

    // 3/4 Aerial Falcate Dorsal Fin + subtle cast shadow & wet leading-edge highlight
    const finLean = -4.6;
    ctx.fillStyle = 'rgba(2, 8, 16, 0.32)';
    ctx.beginPath();
    ctx.moveTo(4.8, 1.2);
    ctx.quadraticCurveTo(-2.4, 5.2, -9.6, 2.4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#040b14';
    ctx.beginPath();
    ctx.moveTo(6.4, 0);
    ctx.quadraticCurveTo(-1.6, finLean * 1.35, -8.8, finLean * 0.95);
    ctx.quadraticCurveTo(-4.0, finLean * 0.25, -5.6, 0.4);
    ctx.closePath();
    ctx.fill();

    if (submergeT < 0.35) {
      ctx.strokeStyle = 'rgba(255, 246, 222, 0.58)';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(28.8, -1.8);
      ctx.quadraticCurveTo(14.4, -3.0, 4.8, -0.6);
      ctx.moveTo(5.6, -0.4);
      ctx.quadraticCurveTo(-0.8, finLean * 1.12, -7.6, finLean * 0.9);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Radiographic Glass X-Ray Layers (Layers 1, 3, 4 per x-ray-spec.md)
  if (xa > 0.03) {
    ctx.save();
    ctx.globalAlpha = options.xraySubIce ? 0.88 : xa;

    ctx.lineWidth = 1.05;
    drawSweptPectorals('rgba(34, 211, 238, 0.18)', 'rgba(138, 232, 255, 0.72)');

    ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.85)';
    ctx.lineWidth = 1.3;
    traceBodyAndFlukes();
    ctx.fill();
    ctx.stroke();

    // Articulated dashed vertebral spine + flexing ribs
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.65)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([2.8, 2.4]);
    ctx.beginPath();
    ctx.moveTo(27, 0);
    ctx.quadraticCurveTo(-4, flukeSwing * 0.25, -35, flukeSwing * 0.75);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.lineWidth = 0.85;
    for (let r = 0; r < 5; r++) {
      const rx = 16 - r * 5.6;
      ctx.beginPath();
      ctx.moveTo(rx, -6.5);
      ctx.quadraticCurveTo(rx - 1.5, 0, rx, 6.5);
      ctx.stroke();
    }

    // Connected beating iconic heart + dorsal aorta
    const pulse = 1 + 0.22 * Math.sin(time * 5.2 + orca.id);
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.82)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(14.5, 0);
    ctx.lineTo(-13, 0);
    ctx.stroke();

    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.arc(13, 0, 2.4 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Forward hydrodynamic thrust vector arrow
    if (options.xraySubIce || orca.speedNorm > 0.35) {
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.92)';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(43, 0);
      ctx.lineTo(61, 0);
      ctx.lineTo(55, -3.8);
      ctx.moveTo(61, 0);
      ctx.lineTo(55, 3.8);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

/** Draws the Weddell Seal from above (on floe, sliding, agile S-turn swimming, or hauled out). */
function drawAerialWeddellSeal(
  ctx: CanvasRenderingContext2D,
  ep: OrcaWaveWashState,
  sx: number,
  sy: number,
  time: number,
  xrayAlpha = 0
): void {
  if (ep.sealState === 'captured' && ep.captureProgress >= 0.14) {
    return;
  }

  ctx.save();
  if (ep.sealState === 'captured') {
    ctx.globalAlpha = Math.max(0, 1 - ep.captureProgress / 0.14);
  }
  ctx.translate(sx, sy);

  const isSwimming = ep.sealState === 'swimming';

  ctx.rotate(ep.sealHeadingRad);

  // Energetic frothy V-wake & rapid bubble trail behind fast-swimming Weddell Seal
  if (isSwimming) {
    ctx.save();
    // Frothy surface V-ripple wake
    ctx.strokeStyle = 'rgba(224, 248, 255, 0.62)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(8, -5);
    ctx.quadraticCurveTo(-18, -15, -48, -22);
    ctx.moveTo(8, 5);
    ctx.quadraticCurveTo(-18, 15, -48, 22);
    ctx.stroke();

    // Rapid churning bubble stream from sculling hind flippers
    for (let i = 1; i <= 7; i++) {
      const drift = ((time * 42 + i * 11) % 56);
      const alpha = Math.max(0, 0.72 - drift / 64);
      ctx.fillStyle = `rgba(214, 246, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(
        -22 - drift,
        Math.sin(time * 16 + i * 1.4) * (3.5 + drift * 0.1),
        Math.max(1.1, 3.6 - drift * 0.04),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  }

  // Sleek streamlined swimming posture vs plump hauled-out posture
  ctx.scale(isSwimming ? 1.74 : 1.66, isSwimming ? 1.48 : 1.66);
  const wiggle = isSwimming ? Math.sin(time * 16) * 5.2 : 0;

  // Soft contact shadow on snow
  if (!isSwimming) {
    ctx.fillStyle = 'rgba(65, 105, 145, 0.28)';
    ctx.beginPath();
    ctx.ellipse(1.5, 3, 19, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dark mottled dorsal silhouette (never belly-up!) + swept fore-flippers + sculling hind flippers
  ctx.save();
  ctx.globalAlpha *= 1 - xrayAlpha * 0.7;

  // Swept-back fore-flippers (tucked for speed while swimming)
  ctx.fillStyle = isSwimming ? '#2b3a4a' : '#3d4c5c';
  for (const side of [-1, 1] as const) {
    ctx.beginPath();
    ctx.moveTo(7, side * 5.2);
    ctx.quadraticCurveTo(2, side * (isSwimming ? 11.2 : 9.4), -4, side * (isSwimming ? 8.8 : 7.8));
    ctx.quadraticCurveTo(0, side * 6.0, 2, side * 5.2);
    ctx.closePath();
    ctx.fill();
  }

  // Dorsal body gradient: deep charcoal-slate along spine -> softer silver-gray flanks
  const bodyGrad = ctx.createLinearGradient(0, -8, 0, 8);
  bodyGrad.addColorStop(0, isSwimming ? '#55687a' : '#647789');
  bodyGrad.addColorStop(0.45, isSwimming ? '#2c3c4c' : '#3a4a5a');
  bodyGrad.addColorStop(0.55, isSwimming ? '#263544' : '#354555');
  bodyGrad.addColorStop(1, isSwimming ? '#55687a' : '#647789');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.quadraticCurveTo(10, -7.8, -6, -5.8);
  ctx.lineTo(-20.5, wiggle - 5.4);
  ctx.lineTo(-16.5, wiggle);
  ctx.lineTo(-20.5, wiggle + 5.4);
  ctx.lineTo(-6, 5.8);
  ctx.quadraticCurveTo(10, 7.8, 17, 0);
  ctx.closePath();
  ctx.fill();

  // Subtle Weddell silver-gray mottling along flanks (keeps dark dorsal spine clearly right-side-up)
  ctx.fillStyle = isSwimming ? 'rgba(186, 206, 224, 0.36)' : 'rgba(203, 218, 232, 0.44)';
  for (const [mx, my, rx, ry] of [
    [-4, -4.1, 2.8, 1.2],
    [3, -4.4, 2.4, 1.1],
    [-2, 4.2, 2.7, 1.2],
    [4, 4.0, 2.2, 1.0],
    [-8, -2.8, 2.0, 1.0],
    [-7, 3.0, 2.1, 1.0],
  ] as const) {
    ctx.beginPath();
    ctx.ellipse(mx, my, rx, ry, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wet glistening dorsal highlight when cutting through the water
  if (isSwimming) {
    ctx.strokeStyle = 'rgba(235, 248, 255, 0.48)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(11, -1.2);
    ctx.quadraticCurveTo(1, -2.0, -9, -0.6);
    ctx.stroke();
  }

  // Rounded dark-backed head & alert eyes
  ctx.fillStyle = isSwimming ? '#314152' : '#3f4f60';
  ctx.beginPath();
  ctx.arc(14.5, 0, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a121e';
  ctx.beginPath();
  ctx.arc(16.2, -1.9, 1.0, 0, Math.PI * 2);
  ctx.arc(16.2, 1.9, 1.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Radiographic Glass X-Ray inside Weddell Seal
  if (xrayAlpha > 0.04) {
    ctx.save();
    ctx.globalAlpha = xrayAlpha;
    ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.85)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 6.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const sealRate = ep.sealState === 'swimming' ? 8.2 : 3.8;
    const hb = 1 + 0.24 * Math.sin(time * sealRate);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.arc(4.5, 0, 2.3 * hb, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Soft frosty breath-mist puff in cold -1.8°C Antarctic air while on ice
  if (ep.sealState !== 'swimming') {
    const puff = (time * 0.45) % 1;
    if (puff < 0.65) {
      const pa = Math.sin((puff / 0.65) * Math.PI) * 0.46;
      ctx.fillStyle = `rgba(240, 249, 255, ${pa})`;
      ctx.beginPath();
      ctx.arc(20 + puff * 12, -puff * 4.5, 2.0 + puff * 4.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/** Draws the Ch 2–3 Left-Docked Side-Profile X-Ray Wave-Lift inset cleanly below the Mission Card. */
function drawSideProfileWaveInset(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: OrcaWaveWashState,
  _viewportWidth: number,
  viewportHeight: number,
  xrayAlpha: number
): void {
  const baseAlpha = ctx.globalAlpha; // callers fade insets during the 2× Inspect Zoom
  const insetW = 248;
  const insetH = 118;
  const x = 16;
  const y = Math.min(302, Math.max(250, viewportHeight - 280));

  ctx.save();
  ctx.globalAlpha = baseAlpha * 0.96;

  ctx.fillStyle = 'rgba(4, 15, 34, 0.88)';
  ctx.strokeStyle = xrayAlpha > 0.12 ? 'rgba(56, 232, 255, 0.78)' : 'rgba(125, 226, 248, 0.45)';
  ctx.lineWidth = 1.25;
  rctx.roundRect(ctx, x, y, insetW, insetH, 14);
  ctx.fill();
  ctx.stroke();

  // Header label
  ctx.font = '700 9.5px "Outfit", Plus Jakarta Sans, sans-serif';
  ctx.fillStyle = xrayAlpha > 0.12 ? '#38e8ff' : '#93e6ff';
  ctx.textAlign = 'left';
  ctx.fillText(
    xrayAlpha > 0.12 ? 'SIDE-VIEW X-RAY • WAVE LIFT' : 'SIDE-VIEW • WAVE LIFT',
    x + 11,
    y + 16
  );

  const waterY = y + 60;
  const leftX = x + 12;
  const rightX = x + insetW - 12;

  // Water fill below surface line
  ctx.fillStyle = 'rgba(14, 116, 144, 0.24)';
  ctx.fillRect(leftX, waterY, rightX - leftX, y + insetH - waterY - 10);

  // Constructive wave profile curve
  const waveNormX = Math.max(0.15, Math.min(0.85, (ep.waveCrestX + 260) / 480));
  const crestScreenX = leftX + waveNormX * (rightX - leftX);
  const ampPx = ep.waveActive ? Math.min(22, ep.waveAmplitudeM * 8.5) : 2;
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = leftX; px <= rightX; px += 4) {
    const dist = (px - crestScreenX) / 22;
    const wy = waterY - ampPx * Math.exp(-dist * dist);
    if (px === leftX) ctx.moveTo(px, wy);
    else ctx.lineTo(px, wy);
  }
  ctx.stroke();

  // Miniature tilting & shrinking tabular floe in cross-section
  const floeCenterX = x + insetW * 0.68;
  const floeW = Math.max(30, 68 * (ep.floeRemainingPct / 100));
  const tiltRad = (ep.floeTiltDeg * Math.PI) / 180;
  ctx.save();
  ctx.translate(floeCenterX, waterY - 2);
  ctx.rotate(-tiltRad * 0.65);
  ctx.fillStyle = '#0891b2';
  ctx.fillRect(-floeW * 0.5, 0, floeW, 11);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-floeW * 0.5, -5, floeW, 6);
  if (ep.sealState !== 'swimming' && ep.sealState !== 'escaped') {
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.ellipse(2, -8, 6.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Diving sub-ice orca silhouette in the inset
  const leadZ = ep.pod[0]?.z ?? -1.5;
  const orcaX = leftX + Math.max(0.12, Math.min(0.82, ((ep.pod[0]?.x ?? -120) + 310) / 520)) * (rightX - leftX);
  const orcaY = waterY + Math.min(34, Math.max(6, -leadZ * 3.5));
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath();
  ctx.ellipse(orcaX, orcaY, 13, 4.2, leadZ < -3 ? 0.25 : 0, 0, Math.PI * 2);
  ctx.fill();

  // Footer metric readout
  ctx.font = '600 9.5px Plus Jakarta Sans, sans-serif';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText(
    `Crest +${ep.waveAmplitudeM.toFixed(1)} m  •  Tilt ${Math.round(ep.floeTiltDeg)}°  •  Floe ${Math.round(ep.floeRemainingPct)}%`,
    x + 11,
    y + insetH - 12
  );

  ctx.restore();
}

/** Traces a closed polygon path from `(x, y)` vertices with optional translation offsets. */
function tracePolygon(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<{ x: number; y: number }>,
  offsetX = 0,
  offsetY = 0
): void {
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x + offsetX, pts[0]!.y + offsetY);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i]!.x + offsetX, pts[i]!.y + offsetY);
  }
  ctx.closePath();
}

/** Draws an organic undulating Antarctic Peninsula shoreline, sastrugi fast ice, continuous mountain massif & Adélie penguins. */
function drawOrganicAntarcticCoast(
  ctx: CanvasRenderingContext2D,
  coastBaseX: number,
  viewportWidth: number,
  viewportHeight: number,
  seed: number,
  time: number
): void {
  const pts: Array<{ x: number; y: number; ny: number }> = [];
  const steps = 34;
  for (let i = 0; i <= steps; i++) {
    const ny = i / steps;
    const coves =
      Math.sin(ny * 6.8 + 0.7 + seed * 0.01) * 24 +
      Math.sin(ny * 15.5 + 2.3) * 10 +
      Math.sin(ny * 31.0 + 4.1) * 4.2;
    pts.push({ x: coastBaseX + coves, y: -28 + ny * (viewportHeight + 56), ny });
  }

  const traceSmoothCoast = (oxFn: (pt: { x: number; y: number; ny: number }) => number, oy = 0): void => {
    ctx.beginPath();
    ctx.moveTo(pts[0]!.x + oxFn(pts[0]!), pts[0]!.y + oy);
    for (let i = 1; i < pts.length - 1; i++) {
      const p1 = pts[i]!;
      const p2 = pts[i + 1]!;
      const x1 = p1.x + oxFn(p1);
      const y1 = p1.y + oy;
      const mx = (x1 + p2.x + oxFn(p2)) * 0.5;
      const my = (y1 + p2.y + oy) * 0.5;
      ctx.quadraticCurveTo(x1, y1, mx, my);
    }
    const last = pts[pts.length - 1]!;
    ctx.lineTo(last.x + oxFn(last), last.y + oy);
    ctx.lineTo(viewportWidth + 48, viewportHeight + 48);
    ctx.lineTo(viewportWidth + 48, -48);
    ctx.closePath();
  };

  // 2-tier organic underwater turquoise shelves (wider in sheltered coves, tighter at headlands)
  ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
  traceSmoothCoast((pt) => -28 - Math.sin(pt.ny * 9.5 + 1.2) * 10, 9);
  ctx.fill();

  ctx.fillStyle = 'rgba(34, 211, 238, 0.36)';
  traceSmoothCoast((pt) => -13 - Math.sin(pt.ny * 11.2 + 0.4) * 5, 4);
  ctx.fill();

  // Subtle shoreline foam rim
  ctx.strokeStyle = `rgba(224, 247, 255, ${0.34 + Math.sin(time * 2.1) * 0.08})`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x - 7, pts[0]!.y + 2);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i]!.x + pts[i + 1]!.x) * 0.5 - 7;
    const my = (pts[i]!.y + pts[i + 1]!.y) * 0.5 + 2;
    ctx.quadraticCurveTo(pts[i]!.x - 7, pts[i]!.y + 2, mx, my);
  }
  ctx.stroke();

  // ~75° icy-blue glacial cliff freeboard
  ctx.fillStyle = '#79bddf';
  traceSmoothCoast(() => -3, 7);
  ctx.fill();

  // Sunlit warm-to-cool undulating fast-ice plateau
  const landGrad = ctx.createLinearGradient(coastBaseX - 18, 0, viewportWidth, viewportHeight * 0.72);
  landGrad.addColorStop(0, '#fffaf0');
  landGrad.addColorStop(0.28, '#e6f2fc');
  landGrad.addColorStop(0.68, '#c9e0f4');
  landGrad.addColorStop(1, '#aacae8');
  ctx.fillStyle = landGrad;
  traceSmoothCoast(() => 0, 0);
  ctx.fill();

  // Clip inside fast-ice plateau for sastrugi snowdrifts, glacial crevasses & continuous mountain massif
  ctx.save();
  traceSmoothCoast(() => 0, 0);
  ctx.clip();

  // Sweeping wind-carved snowdrifts across the coastal shelf
  for (let d = 0; d < 7; d++) {
    const dy = viewportHeight * (0.06 + d * 0.145);
    const driftGrad = ctx.createLinearGradient(coastBaseX, dy - 24, coastBaseX + 170, dy + 32);
    driftGrad.addColorStop(0, 'rgba(255, 250, 240, 0.48)');
    driftGrad.addColorStop(0.55, 'rgba(165, 198, 230, 0.20)');
    driftGrad.addColorStop(1, 'rgba(128, 168, 210, 0)');
    ctx.fillStyle = driftGrad;
    ctx.beginPath();
    ctx.moveTo(coastBaseX - 24, dy);
    ctx.bezierCurveTo(
      coastBaseX + 42,
      dy - 20 + Math.sin(d * 2.1) * 10,
      coastBaseX + 120,
      dy + 22 + Math.cos(d * 1.7) * 10,
      viewportWidth + 20,
      dy - 8
    );
    ctx.lineTo(viewportWidth + 20, dy + 34);
    ctx.bezierCurveTo(
      coastBaseX + 115,
      dy + 50,
      coastBaseX + 44,
      dy + 14,
      coastBaseX - 24,
      dy + 26
    );
    ctx.closePath();
    ctx.fill();
  }

  // Subtle curved glacial crevasse seams near the calving edge
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.30)';
  ctx.lineWidth = 1.4;
  for (let c = 0; c < 5; c++) {
    const cy = viewportHeight * (0.14 + c * 0.18);
    const cx0 = coastBaseX + 16 + (c % 2) * 14;
    ctx.beginPath();
    ctx.moveTo(cx0, cy - 20);
    ctx.quadraticCurveTo(cx0 + 13, cy, cx0 + 4, cy + 26);
    ctx.stroke();
  }

  // Continuous undulating Antarctic Peninsula mountain massif (flowing organic ridges)
  const drawOrganicMassif = (
    baseX: number,
    cy: number,
    spanY: number,
    reliefX: number,
    mSeed: number
  ): void => {
    const crest: Array<{ x: number; y: number; arch: number }> = [];
    const nSeg = 9;
    for (let i = 0; i <= nSeg; i++) {
      const u = i / nSeg;
      const arch = Math.sin(u * Math.PI);
      const skew = Math.sin(u * Math.PI * 2 + mSeed) * 0.18;
      const jag = (orcaSceneHash(mSeed * 37 + i * 11) - 0.5) * 15;
      const px = baseX - arch * reliefX * (0.85 + skew) + jag * 0.5;
      const py = cy + (u - 0.5) * spanY + jag * 0.35;
      crest.push({ x: px, y: py, arch });
    }
    const cLast = crest[crest.length - 1]!;

    // Soft SE cast shadow onto the snow shelf
    ctx.fillStyle = 'rgba(72, 108, 150, 0.16)';
    ctx.beginPath();
    ctx.moveTo(crest[0]!.x + 12, crest[0]!.y + 8);
    for (let i = 1; i < crest.length; i++) {
      ctx.lineTo(crest[i]!.x + 26 + crest[i]!.arch * 24, crest[i]!.y + 16);
    }
    ctx.lineTo(viewportWidth + 40, cy + spanY * 0.62);
    ctx.lineTo(viewportWidth + 40, cy - spanY * 0.55);
    ctx.closePath();
    ctx.fill();

    // Sunlit NW snow-covered slope (warm golden-hour rose-cream blending softly into fast ice)
    const nwGrad = ctx.createLinearGradient(
      baseX - reliefX * 1.45,
      cy - spanY * 0.3,
      baseX + 10,
      cy + spanY * 0.25
    );
    nwGrad.addColorStop(0, 'rgba(234, 245, 255, 0.10)');
    nwGrad.addColorStop(0.35, '#fae7d4');
    nwGrad.addColorStop(0.78, '#fdecdb');
    nwGrad.addColorStop(1, '#f3d2b6');
    ctx.fillStyle = nwGrad;
    ctx.beginPath();
    ctx.moveTo(crest[0]!.x, crest[0]!.y);
    for (let i = 1; i < crest.length; i++) {
      const prev = crest[i - 1]!;
      const cur = crest[i]!;
      ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
    }
    ctx.lineTo(cLast.x, cLast.y);
    for (let i = crest.length - 1; i >= 0; i--) {
      const cur = crest[i]!;
      const footPush = cur.arch * (reliefX * 0.92) + 16 + Math.sin(i * 1.7 + mSeed) * 9;
      ctx.lineTo(cur.x - footPush, cur.y + (i === crest.length - 1 ? 12 : i === 0 ? -10 : 4));
    }
    ctx.closePath();
    ctx.fill();

    // Shadowed SE glacial face (cool slate-cobalt-indigo following the meandering ridge spine)
    const seGrad = ctx.createLinearGradient(
      baseX - reliefX,
      cy - spanY * 0.2,
      viewportWidth + 20,
      cy + spanY * 0.45
    );
    seGrad.addColorStop(0, '#5a7ea8');
    seGrad.addColorStop(0.45, '#42648c');
    seGrad.addColorStop(0.85, '#6d91b8');
    seGrad.addColorStop(1, '#9ab9d8');
    ctx.fillStyle = seGrad;
    ctx.beginPath();
    ctx.moveTo(crest[0]!.x, crest[0]!.y);
    for (let i = 1; i < crest.length; i++) {
      const prev = crest[i - 1]!;
      const cur = crest[i]!;
      ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
    }
    ctx.lineTo(cLast.x, cLast.y);
    for (let i = crest.length - 1; i >= 0; i--) {
      const cur = crest[i]!;
      const seSpread = 32 + cur.arch * (reliefX * 1.2) + Math.cos(i * 1.9 + mSeed) * 12;
      ctx.lineTo(cur.x + seSpread, cur.y + 10);
    }
    ctx.closePath();
    ctx.fill();

    // Exposed dark Antarctic basalt / granite nunatak rock ribs on wind-scoured faces
    for (let r = 2; r <= 6; r += 2) {
      const pt = crest[r];
      if (!pt || pt.arch < 0.45) continue;
      ctx.fillStyle = r === 4 ? '#2e4057' : '#3d536d';
      ctx.beginPath();
      ctx.moveTo(pt.x + 1, pt.y - 5);
      ctx.lineTo(pt.x + 12 + pt.arch * 11, pt.y + 4);
      ctx.lineTo(pt.x + 19 + pt.arch * 13, pt.y + 15);
      ctx.lineTo(pt.x + 7, pt.y + 11);
      ctx.lineTo(pt.x + 2, pt.y + 3);
      ctx.closePath();
      ctx.fill();
    }

    // Crisp warm sunlit rim along the meandering ridge crest
    ctx.strokeStyle = 'rgba(255, 249, 238, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(crest[0]!.x, crest[0]!.y);
    for (let i = 1; i < crest.length; i++) {
      const prev = crest[i - 1]!;
      const cur = crest[i]!;
      ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
    }
    ctx.stroke();
  };

  const landStripW = Math.max(96, viewportWidth - coastBaseX);
  const ridgeAnchorX = Math.min(viewportWidth - 10, coastBaseX + Math.min(126, landStripW * 0.68));
  drawOrganicMassif(ridgeAnchorX + 10, viewportHeight * 0.14, viewportHeight * 0.36, Math.min(44, landStripW * 0.34), 1.4);
  drawOrganicMassif(ridgeAnchorX - 4, viewportHeight * 0.48, viewportHeight * 0.44, Math.min(54, landStripW * 0.40), 3.7);
  drawOrganicMassif(ridgeAnchorX + 8, viewportHeight * 0.84, viewportHeight * 0.38, Math.min(46, landStripW * 0.35), 6.2);

  ctx.restore();

  // Crisp sunlit calving-edge highlight along the organic shoreline
  ctx.strokeStyle = 'rgba(255, 249, 235, 0.90)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i]!.x + pts[i + 1]!.x) * 0.5;
    const my = (pts[i]!.y + pts[i + 1]!.y) * 0.5;
    ctx.quadraticCurveTo(pts[i]!.x, pts[i]!.y, mx, my);
  }
  ctx.stroke();

  // Tiny Adélie penguins watching safely from sheltered coves on the coastal fast ice
  const penguinSpots: ReadonlyArray<readonly [number, number, number]> = [
    [coastBaseX + 34, viewportHeight * 0.25, 0.4],
    [coastBaseX + 46, viewportHeight * 0.28, 2.1],
    [coastBaseX + 36, viewportHeight * 0.72, 3.7],
  ];
  for (const [px, py, phase] of penguinSpots) {
    if (px > viewportWidth - 20) continue;
    const waddle = Math.sin(time * 2.2 + phase) * 0.14;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(waddle);
    ctx.fillStyle = 'rgba(65, 105, 145, 0.35)';
    ctx.beginPath();
    ctx.ellipse(3, 3, 4.8, 2.1, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.1, 5.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(-1.0, 0.5, 1.7, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** The orca episode's two inspect heroes (`EPISODE_INSPECT_GROUPS`): the lead orca and the Weddell seal. */
const ORCA_POD_HERO: readonly EpisodeFeatureId[] = ['orca_wave_pod'];
const ORCA_SEAL_HERO: readonly EpisodeFeatureId[] = ['orca_wave_seal'];

/**
 * Renders Episode 6: Antarctic Orca Wave-Washing from a ~75° tilted aerial drone perspective.
 */
export function drawOrcaWaveWashEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: OrcaWaveWashState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  viewportWidth: number,
  viewportHeight: number,
  time: number,
  xrayAlpha: number,
  cinemaMode: boolean
): void {
  const proj = (sx: number, sy: number, zm: number): { x: number; y: number } =>
    projectAerialToScreen(sx, sy, zm, ep.anchorX, cameraX, viewportHeight);

  ctx.save();

  // 1. Sunlit Glacial Teal-Indigo Aerial Ocean + Golden-Hour Sun Glints & Faceted Brash Ice
  const seaGrad = ctx.createLinearGradient(0, 0, viewportWidth, viewportHeight);
  seaGrad.addColorStop(0, '#11628b');
  seaGrad.addColorStop(0.52, '#093e62');
  seaGrad.addColorStop(1, '#05223b');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, 0, viewportWidth, viewportHeight);

  // Soft low-angle NW polar golden-hour sun wash
  const sunGlow = ctx.createRadialGradient(
    viewportWidth * 0.12,
    viewportHeight * 0.08,
    24,
    viewportWidth * 0.12,
    viewportHeight * 0.08,
    viewportWidth * 0.65
  );
  sunGlow.addColorStop(0, 'rgba(255, 240, 204, 0.14)');
  sunGlow.addColorStop(0.45, 'rgba(125, 226, 248, 0.06)');
  sunGlow.addColorStop(1, 'rgba(5, 34, 59, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, viewportWidth, viewportHeight);

  // Directional glacial swell ridges (time-driven so boundary holds stay fluid)
  ctx.strokeStyle = 'rgba(138, 232, 255, 0.10)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 10; row++) {
    const baseY = ((row + 0.4) / 10) * viewportHeight;
    ctx.beginPath();
    for (let px = 0; px <= viewportWidth; px += 34) {
      const wy = baseY + Math.sin(px * 0.014 - time * 1.05 + row * 0.9) * 8;
      if (px === 0) ctx.moveTo(px, wy);
      else ctx.lineTo(px, wy);
    }
    ctx.stroke();
  }

  // Champagne-gold polar sun sparkles twinkling across swell crests
  for (let i = 0; i < 36; i++) {
    const speed = 1.4 + orcaSceneHash(i * 61 + 3) * 1.8;
    const phase = orcaSceneHash(i * 53 + 4) * Math.PI * 2;
    const twinkle = Math.max(0, Math.sin(time * speed + phase));
    if (twinkle < 0.35) continue;
    const gx = orcaSceneHash(i * 31 + 2) * viewportWidth * 0.82;
    const gy = orcaSceneHash(i * 41 + 9) * viewportHeight;
    const sz = 1.4 + orcaSceneHash(i * 71 + 5) * 2.2;
    ctx.fillStyle = `rgba(255, 244, 214, ${(twinkle - 0.35) * 0.82})`;
    ctx.beginPath();
    ctx.ellipse(gx, gy, sz * 2.2, sz * 0.65, -0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Faceted mini brash-ice cubes (turquoise underwater skirt + sunlit cream top)
  for (let i = 0; i < 24; i++) {
    const fx = orcaSceneHash(i * 11 + ep.floeSeed * 0.01 + 1);
    const fy = orcaSceneHash(i * 17 + ep.floeSeed * 0.02 + 3);
    const bx = -420 + fx * 650 + Math.sin(time * 0.45 + i) * 5;
    const by = -245 + fy * 490 + Math.cos(time * 0.38 + i) * 3;
    const bp = proj(bx, by, 0);
    if (bp.x < -30 || bp.x > viewportWidth + 30) continue;
    const r = 4.5 + (i % 4) * 2.2;
    const rot = fx * Math.PI * 2;
    const shardPts = generateOrganicIcePolygon(r, r * 0.78, ep.floeSeed + i * 19, 6);
    ctx.save();
    ctx.translate(bp.x, bp.y);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.30)';
    tracePolygon(ctx, shardPts, -1, 2.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(248, 252, 255, 0.88)';
    tracePolygon(ctx, shardPts);
    ctx.fill();
    ctx.restore();
  }

  // 2. Crisp 2-Tier Faceted Underwater Turquoise Ice Shelves (replacing blurry radial glow)
  const coastBaseX = proj(ep.fastIceEdgeX, 0, 0).x;
  const floeScreen = proj(ep.floeX, ep.floeY, 0);
  const floeTiltShift = (ep.floeTiltDeg / 26) * 10;
  const floeRx = ep.floeHalfW;
  const floeRy = ep.floeHalfH * AERIAL_TILT_Y_SCALE;
  const floePts = generateOrganicIcePolygon(floeRx, floeRy, ep.floeSeed, 14);
  const outerShelfPts = generateOrganicIcePolygon(floeRx * 1.22, floeRy * 1.22, ep.floeSeed, 14);
  const innerShelfPts = generateOrganicIcePolygon(floeRx * 1.11, floeRy * 1.11, ep.floeSeed, 14);

  ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
  tracePolygon(ctx, outerShelfPts, floeScreen.x - 6, floeScreen.y + 10);
  ctx.fill();

  ctx.fillStyle = 'rgba(34, 211, 238, 0.36)';
  tracePolygon(ctx, innerShelfPts, floeScreen.x - 3, floeScreen.y + 6);
  ctx.fill();

  for (const slab of ep.calvedSlabs) {
    const sp = proj(slab.x, slab.y, 0);
    const slabApron = generateOrganicIcePolygon(
      slab.halfW * 1.16,
      slab.halfH * AERIAL_TILT_Y_SCALE * 1.16,
      ep.floeSeed + slab.id * 31,
      8
    );
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.rotate(slab.rotationRad);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.34)';
    tracePolygon(ctx, slabApron, -2, 5);
    ctx.fill();
    ctx.restore();
  }

  // 3. Deep Submerged Orcas (high-contrast charcoal silhouettes gliding visibly beneath the teal water)
  for (const orca of ep.pod) {
    if (orca.underIce || orca.z < -2.2) {
      const op = proj(orca.x, orca.y, orca.z);
      const leadInspect = orca === ep.pod[0] && beginHeroInspect(ctx, rctx, true, ORCA_POD_HERO);
      drawAerialOrca(ctx, orca, op.x, op.y, time, { xrayAlpha });
      endHeroInspect(ctx, leadInspect);
    }
  }

  // 4. Kelvin V-Wakes & Twin Fluke Vortices (during active Ch 1–2 abreast surge)
  if (ep.waveActive && ep.syncFactor > 0.3 && (ep.chapter === 1 || ep.chapter === 2)) {
    ctx.save();
    for (const orca of ep.pod) {
      if (orca.underIce || orca.speedNorm < 0.4 || Math.abs(orca.headingRad) > 0.35) continue;
      const op = proj(orca.x, orca.y, 0);
      ctx.strokeStyle = `rgba(186, 238, 255, ${0.28 + ep.syncFactor * 0.36})`;
      ctx.lineWidth = 2.0 + ep.syncFactor * 1.6;
      ctx.beginPath();
      ctx.moveTo(op.x + 56, op.y);
      ctx.lineTo(op.x - 66, op.y - 40);
      ctx.moveTo(op.x + 56, op.y);
      ctx.lineTo(op.x - 66, op.y + 40);
      ctx.stroke();

      ctx.strokeStyle = `rgba(103, 232, 249, ${0.34 * orca.speedNorm})`;
      ctx.lineWidth = 1.5;
      for (const side of [-1, 1] as const) {
        ctx.beginPath();
        ctx.arc(op.x - 78, op.y + side * 12, 7.5 + Math.sin(time * 8 + orca.id) * 2, 0, Math.PI * 1.6);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 5. Organic Undulating Antarctic Peninsula Coast & Continuous Mountain Massif
  drawOrganicAntarcticCoast(ctx, coastBaseX, viewportWidth, viewportHeight, ep.floeSeed + 101, time);

  // Calved drifting organic ice shards
  for (const slab of ep.calvedSlabs) {
    const sp = proj(slab.x, slab.y, 0.35);
    const slabPts = generateOrganicIcePolygon(
      slab.halfW,
      slab.halfH * AERIAL_TILT_Y_SCALE,
      ep.floeSeed + slab.id * 31,
      8
    );
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.rotate(slab.rotationRad);
    ctx.fillStyle = '#79bddf';
    tracePolygon(ctx, slabPts, 2, 5);
    ctx.fill();
    ctx.fillStyle = '#eef7ff';
    tracePolygon(ctx, slabPts);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 249, 235, 0.85)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  // Main Sculpted Tabular Pack-Ice Floe (warm NW sunlit cream -> cool sapphire-periwinkle SE shadow)
  ctx.save();
  ctx.translate(floeScreen.x, floeScreen.y - floeTiltShift * 0.4);
  ctx.fillStyle = '#79bddf';
  tracePolygon(ctx, floePts, 3, 8);
  ctx.fill();

  const floeGrad = ctx.createLinearGradient(-floeRx, -floeRy, floeRx, floeRy);
  floeGrad.addColorStop(0, '#fffaf0');
  floeGrad.addColorStop(0.45, '#eef7ff');
  floeGrad.addColorStop(1, '#b7d4ee');
  ctx.fillStyle = floeGrad;
  tracePolygon(ctx, floePts);
  ctx.fill();

  ctx.save();
  tracePolygon(ctx, floePts);
  ctx.clip();

  // Wind-carved sastrugi snow ridges
  ctx.strokeStyle = 'rgba(148, 190, 226, 0.44)';
  ctx.lineWidth = 1.6;
  for (let r = -2; r <= 2; r++) {
    ctx.beginPath();
    ctx.moveTo(-floeRx * 0.78, r * floeRy * 0.28 - 7);
    ctx.quadraticCurveTo(0, r * floeRy * 0.28 + 7, floeRx * 0.76, r * floeRy * 0.28 - 4);
    ctx.stroke();
  }

  // Soft recessed snow hollow beneath the Weddell seal
  const hollowGrad = ctx.createRadialGradient(8, 0, 4, 8, 0, Math.min(36, floeRx * 0.42));
  hollowGrad.addColorStop(0, 'rgba(130, 175, 214, 0.34)');
  hollowGrad.addColorStop(1, 'rgba(130, 175, 214, 0)');
  ctx.fillStyle = hollowGrad;
  ctx.beginPath();
  ctx.arc(8, 0, Math.min(36, floeRx * 0.42), 0, Math.PI * 2);
  ctx.fill();

  // Branching turquoise flexural fracture cracks right before/after calving
  if (ep.fractureGlow > 0.04) {
    ctx.strokeStyle = `rgba(14, 165, 233, ${Math.min(0.95, ep.fractureGlow)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-floeRx * 0.72, floeRy * 0.18);
    ctx.lineTo(-floeRx * 0.28, floeRy * 0.24);
    ctx.lineTo(-floeRx * 0.06, floeRy * 0.68);
    ctx.moveTo(-floeRx * 0.28, floeRy * 0.24);
    ctx.lineTo(floeRx * 0.20, -floeRy * 0.14);
    ctx.lineTo(floeRx * 0.64, -floeRy * 0.42);
    ctx.stroke();
  }

  // Foaming emerald-white overwash sweeping over the tilting snow slab
  if (ep.overwashProgress > 0.05) {
    const washW = floeRx * 2.15 * Math.min(1, ep.overwashProgress);
    const washGrad = ctx.createLinearGradient(-floeRx, 0, -floeRx + washW, 0);
    washGrad.addColorStop(0, 'rgba(20, 184, 166, 0.56)');
    washGrad.addColorStop(0.6, 'rgba(165, 243, 252, 0.68)');
    washGrad.addColorStop(1, 'rgba(255, 255, 255, 0.90)');
    ctx.fillStyle = washGrad;
    ctx.fillRect(-floeRx - 18, -floeRy - 18, washW + 18, (floeRy + 18) * 2);
  }
  ctx.restore();

  // Warm champagne-cream NW sunlit rim around the floe
  ctx.strokeStyle = 'rgba(255, 249, 235, 0.92)';
  ctx.lineWidth = 1.8;
  tracePolygon(ctx, floePts);
  ctx.stroke();
  ctx.restore();

  // 5b. Crimson Feeding Plume & Choppy Surface Churn (Capture Outcome in Ch 3)
  if (ep.sealState === 'captured' && ep.bloodPlumeRadius > 2) {
    const cp = proj(ep.captureX, ep.captureY, 0);
    const rx = ep.bloodPlumeRadius;
    const ry = rx * AERIAL_TILT_Y_SCALE;

    ctx.save();
    const eddies: readonly [number, number, number][] = [
      [0, 0, 1.0],
      [18 + Math.sin(time * 0.6) * 8, -12 + Math.cos(time * 0.5) * 6, 0.72],
      [26 + Math.cos(time * 0.55) * 10, 14 + Math.sin(time * 0.65) * 7, 0.66],
      [-14 + Math.sin(time * 0.7) * 6, 8, 0.58],
    ];
    for (const [ox, oy, scale] of eddies) {
      const ex = cp.x + ox;
      const ey = cp.y + oy;
      const erx = Math.max(6, rx * scale);
      const ery = Math.max(5, ry * scale);
      ctx.save();
      ctx.translate(ex, ey);
      ctx.scale(1, AERIAL_TILT_Y_SCALE);
      const grad = ctx.createRadialGradient(0, 0, erx * 0.08, 0, 0, erx);
      grad.addColorStop(0, 'rgba(153, 27, 27, 0.78)');
      grad.addColorStop(0.42, 'rgba(220, 38, 38, 0.54)');
      grad.addColorStop(0.75, 'rgba(239, 68, 68, 0.24)');
      grad.addColorStop(1, 'rgba(248, 113, 113, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, erx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      void ery;
    }

    ctx.strokeStyle = 'rgba(254, 202, 202, 0.72)';
    ctx.lineWidth = 2.0;
    for (let k = 0; k < 5; k++) {
      const arcAng = time * 1.45 + k * ((Math.PI * 2) / 5);
      const arcR = Math.min(rx * 0.72, 46);
      ctx.beginPath();
      ctx.ellipse(
        cp.x,
        cp.y,
        arcR,
        arcR * AERIAL_TILT_Y_SCALE,
        0,
        arcAng,
        arcAng + 0.52
      );
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(254, 226, 226, 0.75)';
    for (let d = 0; d < 10; d++) {
      const a = time * 1.15 + d * 0.63;
      const dist = rx * (0.25 + (d % 4) * 0.14);
      const dx = cp.x + Math.cos(a) * dist;
      const dy = cp.y + Math.sin(a) * dist * AERIAL_TILT_Y_SCALE;
      ctx.beginPath();
      ctx.arc(dx, dy, 1.8 + (d % 3) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 6. Surface & Near-Surface Type B1 Orcas
  for (const orca of ep.pod) {
    if (!orca.underIce && orca.z >= -2.2) {
      const op = proj(orca.x, orca.y, orca.z);
      const leadInspect = orca === ep.pod[0] && beginHeroInspect(ctx, rctx, true, ORCA_POD_HERO);
      drawAerialOrca(ctx, orca, op.x, op.y, time, {
        xrayAlpha,
        callPulse: orca.id === 0 ? ep.callPulse : 0,
      });
      endHeroInspect(ctx, leadInspect);
    }
  }

  // 7. Constructive Soliton Wave Crest (emerald-teal trough -> turquoise shoulder -> frothy whitecap + spray)
  if (ep.waveActive && ep.waveAmplitudeM > 0.25) {
    const crestCenter = proj(ep.waveCrestX, 0, ep.waveAmplitudeM);
    const crestHalfSpan = 168;
    const crestHeightPx = ep.waveAmplitudeM * 11.5;

    ctx.save();
    const crestGrad = ctx.createLinearGradient(
      crestCenter.x - 42,
      0,
      crestCenter.x + 16,
      0
    );
    crestGrad.addColorStop(0, 'rgba(6, 78, 99, 0)');
    crestGrad.addColorStop(0.38, `rgba(13, 148, 136, ${0.44 * ep.waveEnergy})`);
    crestGrad.addColorStop(0.75, `rgba(56, 232, 255, ${0.68 * ep.waveEnergy})`);
    crestGrad.addColorStop(0.95, `rgba(248, 253, 255, ${0.94 * ep.waveEnergy})`);
    crestGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = crestGrad;
    ctx.beginPath();
    ctx.moveTo(crestCenter.x - 42, crestCenter.y - crestHalfSpan);
    ctx.quadraticCurveTo(
      crestCenter.x + 16,
      crestCenter.y,
      crestCenter.x - 42,
      crestCenter.y + crestHalfSpan
    );
    ctx.lineTo(crestCenter.x + 10, crestCenter.y + crestHalfSpan - 8);
    ctx.quadraticCurveTo(
      crestCenter.x + 28,
      crestCenter.y - crestHeightPx * 0.25,
      crestCenter.x + 10,
      crestCenter.y - crestHalfSpan + 8
    );
    ctx.closePath();
    ctx.fill();

    // Crisp whitecap crest line
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.95 * ep.waveEnergy})`;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(crestCenter.x + 4, crestCenter.y - crestHalfSpan + 10);
    ctx.quadraticCurveTo(
      crestCenter.x + 24,
      crestCenter.y - crestHeightPx * 0.3,
      crestCenter.x + 4,
      crestCenter.y + crestHalfSpan - 10
    );
    ctx.stroke();

    // Flying spray droplets ahead of the crest
    ctx.fillStyle = `rgba(240, 252, 255, ${0.84 * ep.waveEnergy})`;
    for (let d = 0; d < 16; d++) {
      const ny = (d / 15) * 2 - 1;
      const curveX = (1 - ny * ny) * 16;
      const jitter = Math.sin(time * 9 + d * 2.1) * 5;
      ctx.beginPath();
      ctx.arc(
        crestCenter.x + 12 + curveX + jitter,
        crestCenter.y + ny * crestHalfSpan * 0.82,
        1.5 + (d % 3) * 0.75,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  }

  // 8. Fluke-Slap Bubble-Burst Rings (Ch 3)
  for (const ring of ep.bubbleRings) {
    const rp = proj(ring.x, ring.y, 0);
    ctx.strokeStyle = `rgba(186, 246, 255, ${ring.alpha * 0.78})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(rp.x, rp.y, ring.radiusPx, ring.radiusPx * AERIAL_TILT_Y_SCALE, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = `rgba(224, 247, 255, ${ring.alpha * 0.25})`;
    ctx.beginPath();
    ctx.ellipse(rp.x, rp.y, ring.radiusPx * 0.68, ring.radiusPx * 0.68 * AERIAL_TILT_Y_SCALE, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 9. Weddell Seal (on floe, washed off, weaving through brash ice, or safe on fast ice)
  const sealPos = proj(ep.sealX, ep.sealY, ep.sealZ);
  const sealInspect = beginHeroInspect(ctx, rctx, true, ORCA_SEAL_HERO);
  drawAerialWeddellSeal(ctx, ep, sealPos.x, sealPos.y, time, xrayAlpha);
  endHeroInspect(ctx, sealInspect);

  // Subtle gliding Antarctic Petrel overhead with soft cast shadow (aerial scale cue)
  {
    const petrelU = ((time * 0.042) % 1.35) - 0.15;
    const bx = petrelU * viewportWidth;
    const by = viewportHeight * 0.20 + Math.sin(time * 0.7) * 24;
    const flap = Math.sin(time * 3.8) * 4.5;

    ctx.save();
    ctx.translate(bx + 26, by + 56);
    ctx.fillStyle = 'rgba(4, 18, 34, 0.16)';
    ctx.beginPath();
    ctx.moveTo(-13, 0);
    ctx.quadraticCurveTo(0, -4, 13, 0);
    ctx.quadraticCurveTo(0, 3, -13, 0);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(0.08);
    ctx.strokeStyle = '#fef6e4';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-15, flap);
    ctx.quadraticCurveTo(-5, -4.5, 0, 0);
    ctx.quadraticCurveTo(5, -4.5, 15, flap);
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.2, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle refuge caption on anchored coastal land in Ch 3
  if (ep.chapter === 3) {
    const labelPos = proj(ep.fastIceEdgeX + 46, -42, 1.2);
    if (labelPos.x < viewportWidth - 45) {
      ctx.font = '700 11.5px "Outfit", "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = 'rgba(14, 116, 144, 0.94)';
      ctx.textAlign = 'center';
      ctx.fillText('ANTARCTIC COAST', labelPos.x, labelPos.y);
    }
  }

  // 10. Hydrodynamic & Sub-Ice Radiographic X-Ray Overlay + Layer 5 Upright Museum Pills
  if (xrayAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha = xrayAlpha;

    // Reveal sub-ice orcas glowing right through the opaque white snow cap!
    for (const orca of ep.pod) {
      if (orca.underIce) {
        const op = proj(orca.x, orca.y, orca.z);
        const leadInspect = orca === ep.pod[0] && beginHeroInspect(ctx, rctx, false, ORCA_POD_HERO);
        drawAerialOrca(ctx, orca, op.x, op.y, time, { xraySubIce: true });
        endHeroInspect(ctx, leadInspect);
      }
    }

    // Constructive phase-alignment dashed link + forward energy vectors during Ch 1–2 surge
    if (ep.waveActive && ep.syncFactor > 0.4 && (ep.chapter === 1 || ep.chapter === 2)) {
      const p0 = proj(ep.pod[0]!.x, ep.pod[0]!.y, ep.pod[0]!.z);
      const p3 = proj(ep.pod[3]!.x, ep.pod[3]!.y, ep.pod[3]!.z);
      ctx.strokeStyle = 'rgba(56, 232, 255, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.stroke();
      ctx.setLineDash([]);

      for (const orca of ep.pod) {
        if (orca.underIce || Math.abs(orca.headingRad) > 0.35) continue;
        const op = proj(orca.x, orca.y, orca.z);
        ctx.strokeStyle = 'rgba(165, 243, 252, 0.92)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(op.x + 62, op.y);
        ctx.lineTo(op.x + 96, op.y);
        ctx.lineTo(op.x + 88, op.y - 5);
        ctx.moveTo(op.x + 96, op.y);
        ctx.lineTo(op.x + 88, op.y + 5);
        ctx.stroke();
      }
    }

    ctx.restore();

    // Layer 5 Upright Museum-Diagram Pills (canvas-callouts-spec.md)
    if (!cinemaMode) {
      const pills: XrayOrganPillInput[] = [];
      const pillHeroes: Array<readonly EpisodeFeatureId[] | null> = [];
      const lead = ep.pod[0];
      if (lead) {
        const lp = proj(lead.x, lead.y, lead.z);
        pills.push({
          organ: { x: lp.x, y: lp.y },
          slot: { x: lp.x - 42, y: lp.y - 46 },
          text: `Type B1 Pod • ${Math.round(ep.syncFactor * 100)}% Sync`,
          color: '#38e8ff',
        });
        pillHeroes.push(ORCA_POD_HERO);
      }
      if (ep.sealState !== 'captured') {
        const sealBpm = ep.sealState === 'swimming' ? 84 : ep.sealState === 'escaped' ? 62 : 38;
        pills.push({
          organ: { x: sealPos.x, y: sealPos.y },
          slot: { x: sealPos.x + 18, y: sealPos.y - 48 },
          text: `Weddell Seal • ♥ ${sealBpm} bpm`,
          color: '#ff5c7c',
        });
        pillHeroes.push(ORCA_SEAL_HERO);
      }
      if (ep.waveActive && ep.waveAmplitudeM > 0.35) {
        const wp = proj(ep.waveCrestX, -20, ep.waveAmplitudeM);
        pills.push({
          organ: { x: wp.x, y: wp.y },
          slot: { x: wp.x - 16, y: wp.y + 54 },
          text: `Soliton Crest • +${ep.waveAmplitudeM.toFixed(1)} m`,
          color: '#f6e5b3',
        });
      }
      pills.push({
        organ: { x: floeScreen.x, y: floeScreen.y + 18 },
        slot: { x: floeScreen.x + 28, y: floeScreen.y + 58 },
        text: `Ice Floe • ${Math.round(ep.floeRemainingPct)}% Area`,
        color: '#7dd3fc',
      });
      while (pillHeroes.length < pills.length) pillHeroes.push(null);
      drawXrayOrganPills(ctx, rctx, pills, viewportWidth, viewportHeight, xrayAlpha, {
        rightMargin: 28,
        onHero: pillHeroes,
      });
    }
  }

  // 10b. Left-docked Side-Profile Wave-Lift Inset (always visible during Ch 2–3 passes, enhanced in X-Ray)
  // Fades while a hero is magnified (Decision 4) so the 2× view has the whole frame.
  const insetFade = 1 - heroInspectT(rctx);
  if ((ep.chapter === 1 || ep.chapter === 2) && viewportWidth >= 720 && !cinemaMode && insetFade > 0.02) {
    ctx.save();
    ctx.globalAlpha *= insetFade;
    drawSideProfileWaveInset(ctx, rctx, ep, viewportWidth, viewportHeight, xrayAlpha);
    ctx.restore();
  }

  // 11. Hover Outlines for all 4 Independent Clickable Targets
  if (hoveredTarget?.kind === 'episode_feature') {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.92)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 5]);
    if (hoveredTarget.featureId === 'orca_wave_seal' && ep.sealState !== 'captured') {
      const ringInspect = beginHeroInspect(ctx, rctx, false, ORCA_SEAL_HERO);
      ctx.beginPath();
      ctx.ellipse(sealPos.x, sealPos.y, 38, 24, 0, 0, Math.PI * 2);
      ctx.stroke();
      endHeroInspect(ctx, ringInspect);
    } else if (hoveredTarget.featureId === 'orca_wave_pod') {
      for (const orca of ep.pod) {
        const op = proj(orca.x, orca.y, orca.z);
        const ringInspect = orca === ep.pod[0] && beginHeroInspect(ctx, rctx, false, ORCA_POD_HERO);
        ctx.beginPath();
        ctx.ellipse(op.x, op.y, 64, 30, orca.headingRad, 0, Math.PI * 2);
        ctx.stroke();
        endHeroInspect(ctx, ringInspect);
      }
    } else if (hoveredTarget.featureId === 'orca_wave_crest' && ep.waveActive) {
      const cp = proj(ep.waveCrestX, 0, ep.waveAmplitudeM);
      rctx.roundRect(ctx, cp.x - 32, cp.y - 162, 64, 324, 24);
      ctx.stroke();
    } else if (hoveredTarget.featureId === 'orca_wave_floe') {
      const hoverFloePts = generateOrganicIcePolygon(floeRx + 8, floeRy + 8, ep.floeSeed, 14);
      tracePolygon(ctx, hoverFloePts, floeScreen.x, floeScreen.y - floeTiltShift * 0.4);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 12. Aerial 10 m Drone Scale Bar (left-aligned cleanly without floating clutter)
  if (!cinemaMode) {
    const scaleBarX = 20;
    const scaleBarY = viewportHeight - 144;
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(scaleBarX, scaleBarY - 4);
    ctx.lineTo(scaleBarX, scaleBarY);
    ctx.lineTo(scaleBarX + 68, scaleBarY);
    ctx.lineTo(scaleBarX + 68, scaleBarY - 4);
    ctx.stroke();
    ctx.font = '700 12px "Outfit", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = 'rgba(240, 249, 255, 0.92)';
    ctx.textAlign = 'left';
    ctx.fillText('10 m • ~75° Aerial Drone', scaleBarX, scaleBarY - 9);
    ctx.restore();
  }

  ctx.restore();
}

/** Draws an articulated multi-segment Cutthroat Eel (Synaphobranchus) with calm patrol or toxic spasm coil kinematics. */
function drawCutthroatEel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  eel: BrineEelAgent,
  xrayAlpha: number,
  time: number
): void {
  const segCount = 12;
  const segLen = 5.6 * eel.lengthScale;
  const spasm = eel.phase === 'spasm' ? 1 : eel.shockLevel * 0.45;
  const dirX = Math.cos(eel.headingRad);
  const dirY = Math.sin(eel.headingRad);
  const perpX = -dirY;
  const perpY = dirX;

  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < segCount; i++) {
    const frac = i / (segCount - 1);
    const waveAmp = (2.2 + frac * 6.4) * (1 + spasm * 2.1);
    const waveFreq = 0.72 + spasm * 0.65;
    const wave = Math.sin(eel.swimPhase - i * waveFreq) * waveAmp;
    const coilOffset = spasm > 0.5 ? Math.cos(eel.swimPhase * 0.8 + i * 0.9) * 5.2 * frac : 0;
    const distBack = i * segLen * (1 - spasm * 0.24);
    pts.push({
      x: x - dirX * distBack + perpX * (wave + coilOffset),
      y: y - dirY * distBack + perpY * (wave + coilOffset),
    });
  }

  ctx.save();
  // Soft toxic brine mist puff around a spasming eel
  if (spasm > 0.35) {
    const puffGrad = ctx.createRadialGradient(x, y, 4, x, y, 36 + spasm * 18);
    puffGrad.addColorStop(0, `rgba(163, 230, 53, ${0.22 * spasm})`);
    puffGrad.addColorStop(0.55, `rgba(16, 185, 129, ${0.14 * spasm})`);
    puffGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = puffGrad;
    ctx.beginPath();
    ctx.arc(x, y, 36 + spasm * 18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Translucent dorsal/anal fin ribbon
  ctx.beginPath();
  ctx.moveTo(pts[1]!.x, pts[1]!.y);
  for (let i = 2; i < pts.length; i++) {
    ctx.lineTo(pts[i]!.x, pts[i]!.y);
  }
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 10.5 * eel.lengthScale;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Tapered main eel body
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i]!;
    const p1 = pts[i + 1]!;
    const taper = 1 - (i / (pts.length - 1)) * 0.78;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.strokeStyle = i < 3 ? '#57534e' : '#78716c';
    ctx.lineWidth = 7.2 * eel.lengthScale * taper;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Pale lateral sheen
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length - 2; i++) {
    ctx.lineTo(pts[i]!.x, pts[i]!.y);
  }
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Head snout & eye
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(eel.headingRad);
  ctx.fillStyle = '#44403c';
  ctx.beginPath();
  ctx.ellipse(2.5, 0, 7.2 * eel.lengthScale, 3.8 * eel.lengthScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(5.2 * eel.lengthScale, -1.2, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(5.6 * eel.lengthScale, -1.2, 0.85, 0, Math.PI * 2);
  ctx.fill();

  // X-Ray Gill Arch Osmotic / Anoxic Shock Overlay
  if (xrayAlpha > 0.04) {
    const isShocked = eel.shockLevel > 0.25;
    const pulse = 0.65 + 0.35 * Math.sin(time * (isShocked ? 14 : 4));
    ctx.strokeStyle = isShocked
      ? `rgba(248, 113, 113, ${xrayAlpha * pulse})`
      : `rgba(56, 189, 248, ${xrayAlpha * 0.85})`;
    ctx.lineWidth = 1.6;
    for (let g = 0; g < 3; g++) {
      ctx.beginPath();
      ctx.arc(-1.8 - g * 2.4, 0, 2.6, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
    }
    if (isShocked) {
      ctx.font = '700 12px "Outfit", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = `rgba(10, 14, 26, ${xrayAlpha * 0.9})`;
      ctx.lineWidth = 3.5;
      ctx.strokeText('OSMOTIC SHOCK!', 0, -18);
      ctx.fillStyle = `rgba(254, 202, 202, ${xrayAlpha})`;
      ctx.fillText('OSMOTIC SHOCK!', 0, -18);
    }
  }
  ctx.restore();
  ctx.restore();
}

/**
 * Renders Episode 7: Abyssal Brine Pool ("The Underwater Lake") at 1,800 m (181 atm):
 * - Terraced abyssal caldera & rocky rim banks
 * - Crisp two-liquid halocline frontier with slow reduced-gravity internal waves & inverted mirror reflection
 * - White Beggiatoa microbial mats, Bathymodiolus methane mussel beds, rim-grazing Munidopsis squat lobsters,
 *   Alvinocaris cold-seep shrimp, and rising CH₄ seep bubble streams
 * - Halocline-bouncing carcasses/detritus, articulated Cutthroat Eels, and live X-Ray stratification overlays.
 */
export function drawBrinePoolEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: BrinePoolState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number,
  viewportWidth: number,
  viewportHeight: number,
  xrayAlpha: number
): void {
  const centerX = ep.anchorX - cameraX;
  const haloclineY = rctx.depthToY(ep.haloclineDepthM, cameraDepth, pxPerMeter);
  const floorY = rctx.depthToY(ep.seafloorDepth, cameraDepth, pxPerMeter);
  const halfW = ep.poolHalfWidthPx;
  const leftShoreX = centerX - halfW;
  const rightShoreX = centerX + halfW;
  const basinBottomY = Math.max(floorY + 64, viewportHeight + 30);

  ctx.save();

  // 1. Subtle abyssal cold-seep ambient glow radiating from the brine caldera
  rctx.drawGlowSprite(ctx, centerX, haloclineY + 18, halfW * 1.15, 115, 'brine_caldera', 16, 185, 129, 0.16);
  rctx.drawGlowSprite(ctx, centerX, haloclineY + 46, halfW * 0.85, 70, 'brine_warmth', 217, 119, 6, 0.11);

  // 2. Sample reduced-gravity internal wave points across the two-liquid halocline
  const waveSamples = 44;
  const wavePts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= waveSamples; i++) {
    const frac = i / waveSamples;
    const dx = -halfW + frac * halfW * 2;
    const dy = computeHaloclineWaveOffsetPx(dx, ep.wavePhase, ep.waveDisturbance, halfW);
    wavePts.push({ x: centerX + dx, y: haloclineY + dy });
  }

  // 3. Dense Hypersaline Anoxic Brine Body (165 PSU, 12°C, 1,137 kg/m³, 0% O₂)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(wavePts[0]!.x, wavePts[0]!.y);
  for (let i = 1; i < wavePts.length; i++) {
    ctx.lineTo(wavePts[i]!.x, wavePts[i]!.y);
  }
  ctx.lineTo(rightShoreX + 28, basinBottomY);
  ctx.lineTo(leftShoreX - 28, basinBottomY);
  ctx.closePath();

  const brineGrad = ctx.createLinearGradient(0, haloclineY - 4, 0, Math.min(basinBottomY, haloclineY + 185));
  brineGrad.addColorStop(0, 'rgba(13, 66, 62, 0.90)');
  brineGrad.addColorStop(0.28, 'rgba(15, 52, 46, 0.95)');
  brineGrad.addColorStop(0.72, 'rgba(26, 44, 28, 0.98)');
  brineGrad.addColorStop(1, 'rgba(18, 26, 16, 0.99)');
  ctx.fillStyle = brineGrad;
  ctx.fill();

  // Clip inside the brine body for mirror reflections, pickled shells, salt motes & extremophiles
  ctx.clip();

  // 3a. Inverted Mirror Reflection of shoreline mussel glow & overhead eels
  const mirrorGrad = ctx.createLinearGradient(0, haloclineY, 0, haloclineY + 46);
  mirrorGrad.addColorStop(0, 'rgba(110, 231, 183, 0.24)');
  mirrorGrad.addColorStop(0.45, 'rgba(52, 211, 153, 0.08)');
  mirrorGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = mirrorGrad;
  ctx.fillRect(leftShoreX, haloclineY - 8, halfW * 2, 54);

  for (const eel of ep.eels) {
    if (eel.depthM < ep.haloclineDepthM && ep.haloclineDepthM - eel.depthM < 8) {
      const ex = centerX + eel.x;
      const ey = rctx.depthToY(eel.depthM, cameraDepth, pxPerMeter);
      const distAbove = haloclineY - ey;
      const mirrorY = haloclineY + distAbove * 0.55;
      ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.beginPath();
      ctx.ellipse(ex, mirrorY, 24, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3b. Suspended hypersaline salt-shimmer motes & X-Ray halophilic archaea
  for (let i = 0; i < 34; i++) {
    const mx = leftShoreX + 18 + ((i * 73 + time * (4 + (i % 3))) % Math.max(40, halfW * 2 - 36));
    const my = haloclineY + 14 + ((i * 37) % Math.max(24, Math.min(130, floorY - haloclineY + 12)));
    const shimmer = 0.22 + 0.2 * Math.sin(time * 2.1 + i);
    ctx.fillStyle =
      xrayAlpha > 0.25 && i % 3 === 0
        ? `rgba(251, 191, 36, ${0.35 + xrayAlpha * 0.45})`
        : `rgba(167, 243, 208, ${shimmer})`;
    ctx.beginPath();
    ctx.arc(mx, my, xrayAlpha > 0.25 && i % 3 === 0 ? 2.1 : 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3c. Preserved / pickled shells resting eerily intact along the anoxic submerged banks
  const pickledOffsets = [-halfW + 34, -halfW + 74, halfW - 38, halfW - 82];
  for (let i = 0; i < pickledOffsets.length; i++) {
    const px = centerX + pickledOffsets[i]!;
    const py = haloclineY + 28 + (i % 2) * 18;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate((i % 2 === 0 ? 1 : -1) * 0.28);
    ctx.fillStyle = 'rgba(214, 211, 209, 0.52)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(163, 230, 53, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  // 2× X-Ray Inspect Zoom: every eel shows the same X-Ray, so the eel the user inspected is magnified.
  const inspectXf = heroInspectFor(rctx);
  let inspectEel: BrineEelAgent | null = null;
  if (inspectXf) {
    let best = Infinity;
    for (const eel of ep.eels) {
      const d = Math.hypot(centerX + eel.x - inspectXf.px, rctx.depthToY(eel.depthM, cameraDepth, pxPerMeter) - inspectXf.py);
      if (d < best) {
        best = d;
        inspectEel = eel;
      }
    }
  }
  const drawEel = (eel: BrineEelAgent): void => {
    const ex = centerX + eel.x;
    const ey = rctx.depthToY(eel.depthM, cameraDepth, pxPerMeter);
    const eelInspect = eel === inspectEel && beginHeroInspect(ctx, rctx);
    drawCutthroatEel(ctx, ex, ey, eel, xrayAlpha, time);
    endHeroInspect(ctx, eelInspect);
  };

  // 3d. Submerged Cutthroat Eels (rendered inside brine clip if below halocline)
  for (const eel of ep.eels) {
    if (eel.depthM > ep.haloclineDepthM - 0.2) drawEel(eel);
  }
  ctx.restore();

  // 4. Terraced Abyssal Seafloor & Carbonate Rim Banks (Left & Right Shores)
  const drawBank = (side: -1 | 1): void => {
    const shoreX = side < 0 ? leftShoreX : rightShoreX;
    const outerX = side < 0 ? Math.min(-40, shoreX - 420) : Math.max(viewportWidth + 40, shoreX + 420);

    const bankGrad = ctx.createLinearGradient(0, haloclineY - 64, 0, basinBottomY);
    bankGrad.addColorStop(0, '#1e293b');
    bankGrad.addColorStop(0.35, '#131d2a');
    bankGrad.addColorStop(1, '#090e16');

    ctx.fillStyle = bankGrad;
    ctx.beginPath();
    ctx.moveTo(outerX, basinBottomY);
    ctx.lineTo(outerX, haloclineY - 38);
    ctx.quadraticCurveTo(shoreX + side * 140, haloclineY - 52, shoreX + side * 64, haloclineY - 24);
    ctx.quadraticCurveTo(shoreX + side * 20, haloclineY - 12, shoreX - side * 8, haloclineY + 8);
    ctx.lineTo(shoreX - side * 48, basinBottomY);
    ctx.closePath();
    ctx.fill();

    // Mineral salt-crust rim highlight
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.26)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(outerX, haloclineY - 38);
    ctx.quadraticCurveTo(shoreX + side * 140, haloclineY - 52, shoreX + side * 64, haloclineY - 24);
    ctx.quadraticCurveTo(shoreX + side * 20, haloclineY - 12, shoreX - side * 8, haloclineY + 8);
    ctx.stroke();

    // 4a. White Filamentous Beggiatoa Bacterial Mats right at the two-liquid frontier!
    ctx.save();
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.58)';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(shoreX + side * 4, haloclineY - 2);
    ctx.quadraticCurveTo(shoreX + side * 24, haloclineY - 11, shoreX + side * 46, haloclineY - 16);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(209, 250, 229, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();

    // 4b. Dense Bathymodiolus Methane Mussel Reef (packed millimeters above the toxic shore!)
    const musselCount = 15;
    for (let i = 0; i < musselCount; i++) {
      const dist = 12 + i * 10.5;
      const row = i % 2;
      const mx = shoreX + side * (dist + row * 4);
      const slopeRise = Math.min(34, dist * 0.26) + row * 4.5;
      const my = haloclineY - 6 - slopeRise;
      const angle = side * (-0.38 + (i % 3) * 0.14);

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(angle);
      ctx.fillStyle = i % 3 === 0 ? '#92400e' : '#b45309';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8.2, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();

      const symAlpha = Math.max(ep.musselSymbiosisGlow * 0.45, xrayAlpha * 0.85);
      if (symAlpha > 0.12) {
        ctx.fillStyle = `rgba(52, 211, 153, ${symAlpha * (0.65 + 0.35 * Math.sin(time * 2.5 + i))})`;
        ctx.beginPath();
        ctx.ellipse(side * 2.2, -0.5, 3.6, 1.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 4c. Translucent White Cold-Seep Shrimp (Alvinocaris) darting over the mussel reef
    for (let s = 0; s < 3; s++) {
      const sx = shoreX + side * (36 + s * 36) + Math.sin(time * 2.2 + s * 2.1 + side) * 14;
      const sy = haloclineY - 24 - s * 8 + Math.cos(time * 3.1 + s) * 4.5;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.fillStyle = 'rgba(241, 245, 249, 0.78)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.8, 1.8, side * -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(side * -4, 0);
      ctx.lineTo(side * -10, -2.5);
      ctx.stroke();
      ctx.restore();
    }
  };
  drawBank(-1);
  drawBank(1);

  // 5. Crisp Luminous Two-Liquid Halocline Meniscus Line (The Frontier!)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(wavePts[0]!.x, wavePts[0]!.y);
  for (let i = 1; i < wavePts.length; i++) {
    ctx.lineTo(wavePts[i]!.x, wavePts[i]!.y);
  }
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.32)';
  ctx.lineWidth = 7.5;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(167, 243, 208, 0.88)';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(236, 253, 245, 0.92)';
  ctx.lineWidth = 1.2;
  for (let i = 3; i < wavePts.length - 3; i += 7) {
    const p0 = wavePts[i]!;
    const p1 = wavePts[i + 2]!;
    if (p0.y < haloclineY) {
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y - 0.5);
      ctx.lineTo(p1.x, p1.y - 0.5);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 6. Buoyancy-Bouncing Floaters (Crab Carcass, Detritus, Shell) + Impact Ripple Rings
  for (const f of ep.floaters) {
    if (!f.active) continue;
    const fx = centerX + f.x;
    const fy = rctx.depthToY(f.depthM, cameraDepth, pxPerMeter);

    if (f.ripplePulse > 0.02) {
      const rRx = 14 + (1 - f.ripplePulse) * 68;
      const rRy = 3.2 + (1 - f.ripplePulse) * 8.5;
      ctx.save();
      ctx.strokeStyle = `rgba(167, 243, 208, ${f.ripplePulse * 0.78})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(fx, haloclineY, rRx, rRy, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(f.tiltRad);
    if (f.kind === 'crab_carcass') {
      ctx.fillStyle = '#e7d3c3';
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9a7b67';
      ctx.lineWidth = 1.4;
      for (const s of [-1, 1]) {
        for (let l = -1; l <= 1; l++) {
          ctx.beginPath();
          ctx.moveTo(s * 8, l * 2.4);
          ctx.lineTo(s * 14, l * 3.6 + 2);
          ctx.stroke();
        }
      }
    } else if (f.kind === 'pickled_shell') {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8.5, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#d6d3d1';
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 7. Rim-Grazing Squat Lobsters / Crabs (Munidopsis) — stepping back from lapping brine waves!
  for (const crab of ep.rimCrabs) {
    const cx = centerX + crab.x;
    const cy = rctx.depthToY(crab.depthM, cameraDepth, pxPerMeter);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#fde6d2';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.2, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fdba74';
    ctx.lineWidth = 1.2;
    for (let leg = -1; leg <= 1; leg++) {
      const step = Math.sin(crab.walkPhase + leg * 1.4) * 2.0;
      ctx.beginPath();
      ctx.moveTo(leg * 3.2, 2.5);
      ctx.lineTo(leg * 5.2 + step, 7.2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(254, 215, 170, 0.72)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-crab.side * 6, -1.5);
    ctx.quadraticCurveTo(-crab.side * 14, -7, -crab.side * 20, -4 + Math.sin(time * 3 + crab.id) * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 8. Rising CH₄ Methane Seep Bubble Streams
  for (const b of ep.methaneBubbles) {
    const bx = centerX + b.x;
    const by = rctx.depthToY(b.depthM, cameraDepth, pxPerMeter);
    ctx.save();
    ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.arc(bx, by, b.radiusPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(bx - b.radiusPx * 0.3, by - b.radiusPx * 0.3, b.radiusPx * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 9. Cutthroat Eels swimming above the halocline frontier
  for (const eel of ep.eels) {
    if (eel.depthM <= ep.haloclineDepthM - 0.2) drawEel(eel);
  }

  // 9.5 Visiting Abyssal "Big Boys" (Sixgill/Sleeper Shark & "Head-Foot" Deep-Sea Squid)
  const drawPredator = (pred: BrinePredatorAgent): void => {
    // Draw lingering squid startle ink puff even after squid rockets offscreen
    if (pred.kind === 'squid' && pred.inkPuffAlpha > 0.03) {
      const ix = centerX + pred.inkPuffX;
      const iy = rctx.depthToY(pred.inkPuffDepthM, cameraDepth, pxPerMeter);
      const r = 14 + (1 - pred.inkPuffAlpha) * 44;
      const inkGrad = ctx.createRadialGradient(ix, iy, 3, ix, iy, r);
      inkGrad.addColorStop(0, `rgba(49, 46, 129, ${pred.inkPuffAlpha * 0.65})`);
      inkGrad.addColorStop(0.6, `rgba(15, 23, 42, ${pred.inkPuffAlpha * 0.42})`);
      inkGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = inkGrad;
      ctx.beginPath();
      ctx.arc(ix, iy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!pred.active) return;

    const px = centerX + pred.x;
    const py = rctx.depthToY(pred.depthM, cameraDepth, pxPerMeter);
    const facingLeft = Math.cos(pred.headingRad) < 0;

    ctx.save();
    ctx.translate(px, py);

    if (pred.kind === 'shark') {
      // Sleek Deep-Sea Sixgill / Sleeper Shark patrolling above the frontier
      const tailWag = Math.sin(pred.swimPhase) * (pred.shockFlash > 0.2 ? 12 : 6);
      ctx.save();
      ctx.rotate(pred.headingRad);
      if (facingLeft) ctx.scale(1, -1);

      // Pectoral & dorsal fins
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(4, 5);
      ctx.quadraticCurveTo(-8, 22, -22, 16);
      ctx.lineTo(-10, 6);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-20, -6);
      ctx.lineTo(-30, -16);
      ctx.lineTo(-36, -5);
      ctx.closePath();
      ctx.fill();

      // Heterocercal caudal tail fin
      ctx.beginPath();
      ctx.moveTo(-42, 0);
      ctx.lineTo(-68, -14 + tailWag * 0.7);
      ctx.lineTo(-56, 2 + tailWag * 0.4);
      ctx.lineTo(-62, 11 + tailWag * 0.5);
      ctx.closePath();
      ctx.fill();

      // Main fusiform shark body
      const bodyGrad = ctx.createLinearGradient(0, -12, 0, 12);
      bodyGrad.addColorStop(0, '#475569');
      bodyGrad.addColorStop(0.55, '#334155');
      bodyGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(46, 1);
      ctx.quadraticCurveTo(22, -14, -18, -9);
      ctx.quadraticCurveTo(-36, -5, -46, 0);
      ctx.quadraticCurveTo(-32, 8, -8, 10);
      ctx.quadraticCurveTo(22, 11, 46, 1);
      ctx.closePath();
      ctx.fill();

      // Pale green-glow deep-sea shark eye
      ctx.fillStyle = '#a7f3d0';
      ctx.beginPath();
      ctx.arc(31, -2.5, 2.3, 0, Math.PI * 2);
      ctx.fill();

      // 6 Sixgill slits (flare crimson on sensory shock or X-Ray)
      ctx.strokeStyle =
        pred.shockFlash > 0.15 || xrayAlpha > 0.25
          ? `rgba(248, 113, 113, ${Math.max(pred.shockFlash, xrayAlpha * 0.75)})`
          : 'rgba(15, 23, 42, 0.75)';
      ctx.lineWidth = 1.3;
      for (let g = 0; g < 6; g++) {
        ctx.beginPath();
        ctx.moveTo(16 - g * 3.1, -3.5);
        ctx.lineTo(15 - g * 3.1, 4.5);
        ctx.stroke();
      }
      ctx.restore();

      // Sensory/osmotic shock jolt ring when tail/fin grazes the 165 PSU brine
      if (pred.shockFlash > 0.08) {
        ctx.strokeStyle = `rgba(251, 191, 36, ${pred.shockFlash * 0.9})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 42 + (1 - pred.shockFlash) * 24, 0, Math.PI * 2);
        ctx.stroke();
        if (xrayAlpha > 0.1) {
          ctx.font = '700 12px "Outfit", "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = `rgba(10, 14, 26, ${pred.shockFlash * 0.9})`;
          ctx.lineWidth = 3.5;
          ctx.strokeText('AMPULLAE 165 PSU JOLT!', 0, -32);
          ctx.fillStyle = `rgba(254, 240, 138, ${pred.shockFlash})`;
          ctx.fillText('AMPULLAE 165 PSU JOLT!', 0, -32);
        }
      }
    } else {
      // Curious Deep-Sea Squid ("Head-Foot" lowering tentacles onto the shimmering halocline!)
      const strobe = pred.shockFlash > 0.1 ? 0.5 + 0.5 * Math.sin(time * 28) : 0;

      // Trailing feeding tentacles ("feet"!) reaching straight down to test the brine boundary
      if (pred.tentacleReachPx > 2) {
        ctx.save();
        ctx.strokeStyle =
          pred.shockFlash > 0.1
            ? `rgba(254, 202, 202, ${0.85})`
            : 'rgba(244, 114, 182, 0.72)';
        ctx.lineWidth = 1.8;
        for (const side of [-1, 1]) {
          const tipY = Math.min(haloclineY - py + 5, pred.tentacleReachPx);
          const sway = Math.sin(time * 6 + side) * 5;
          ctx.beginPath();
          ctx.moveTo(side * 4 - 8, 4);
          ctx.quadraticCurveTo(side * 10 - 12 + sway, tipY * 0.55, side * 5 - 10, tipY);
          ctx.stroke();
          // Tentacle club tip
          ctx.fillStyle = pred.shockFlash > 0.1 ? '#fef08a' : '#f9a8d4';
          ctx.beginPath();
          ctx.arc(side * 5 - 10, tipY, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.rotate(pred.headingRad);
      if (facingLeft) ctx.scale(1, -1);

      // Triangular mantle fins
      ctx.fillStyle = strobe > 0.5 ? '#fef08a' : '#be185d';
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(-34, -14);
      ctx.lineTo(-30, 0);
      ctx.lineTo(-34, 14);
      ctx.closePath();
      ctx.fill();

      // Torpedo mantle body (flashes startle chromatophore strobe on 165 PSU shock!)
      ctx.fillStyle = strobe > 0.5 ? '#fde047' : '#db2777';
      ctx.beginPath();
      ctx.ellipse(-6, 0, 22, 8.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(252, 231, 243, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Head & large abyssal eye
      ctx.fillStyle = '#9d174d';
      ctx.beginPath();
      ctx.arc(14, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(15.5, -2, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(16.2, -2, 1.3, 0, Math.PI * 2);
      ctx.fill();

      // 8 trailing arms
      ctx.strokeStyle = strobe > 0.5 ? '#fef9c3' : '#f472b6';
      ctx.lineWidth = 1.6;
      for (let a = -2; a <= 2; a++) {
        const wag = Math.sin(pred.swimPhase + a) * 3.5;
        ctx.beginPath();
        ctx.moveTo(19, a * 1.8);
        ctx.quadraticCurveTo(28, a * 3.2 + wag, 36, a * 2.6 - wag * 0.6);
        ctx.stroke();
      }
      ctx.restore();

      // Startle electric-jolt ring + X-Ray callout
      if (pred.shockFlash > 0.08) {
        ctx.strokeStyle = `rgba(253, 224, 71, ${pred.shockFlash * 0.95})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 30 + (1 - pred.shockFlash) * 28, 0, Math.PI * 2);
        ctx.stroke();
        if (xrayAlpha > 0.1) {
          ctx.font = '700 12px "Outfit", "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = `rgba(10, 14, 26, ${pred.shockFlash * 0.9})`;
          ctx.lineWidth = 3.5;
          ctx.strokeText('HEAD-FOOT 165 PSU SHOCK!', 0, -30);
          ctx.fillStyle = `rgba(254, 240, 138, ${pred.shockFlash})`;
          ctx.fillText('HEAD-FOOT 165 PSU SHOCK!', 0, -30);
        }
      }
    }
    ctx.restore();
  };
  for (const pred of ep.predators) {
    drawPredator(pred);
  }

  // 10. X-Ray Mode: High-Contrast Margin Callout Cards + Longer Dotted Leaders Clear of Action
  if (xrayAlpha > 0.04) {
    ctx.save();
    ctx.globalAlpha = xrayAlpha;

    const seaTitle = 'OCEAN SEAWATER (ABOVE FRONTIER)';
    const seaStats = `${ep.ambientSalinityPsu} PSU · ${ep.ambientTempC.toFixed(1)}°C · ${ep.ambientDensityKgM3} kg/m³ · O₂ OK`;
    const brineTitle = 'ANOXIC BRINE LAKE · SALT BEATS HEAT';
    const brineStats = `${ep.brineSalinityPsu} PSU · ${ep.brineTempC.toFixed(1)}°C · ${ep.brineDensityKgM3} kg/m³ · 0% O₂`;

    ctx.font = '700 12.5px "Outfit", "Plus Jakarta Sans", sans-serif';
    const maxTitleW = Math.max(ctx.measureText(seaTitle).width, ctx.measureText(brineTitle).width);
    ctx.font = '600 12.5px "Plus Jakarta Sans", "Outfit", sans-serif';
    const maxStatsW = Math.max(ctx.measureText(seaStats).width, ctx.measureText(brineStats).width);
    const cardW = Math.ceil(Math.max(maxTitleW, maxStatsW) + 28);
    const cardH = 54;
    const rightPanelX = Math.max(centerX + 132, Math.min(viewportWidth - cardW - 24, rightShoreX + 52));

    // 10a. Upper Seawater Card — parked well into upper-right open water, clear of eels & halocline
    const seaCardY = Math.max(92, haloclineY - 228);
    const seaTargetX = centerX + halfW * 0.42;
    const seaTargetY = haloclineY - 22;
    drawDottedCalloutLeader(
      ctx,
      rightPanelX,
      seaCardY + cardH * 0.5,
      seaTargetX,
      seaTargetY,
      'rgba(125, 211, 252, 0.8)',
      '#7dd3fc'
    );
    ctx.fillStyle = 'rgba(6, 16, 34, 0.94)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.88)';
    ctx.lineWidth = 1.5;
    rctx.roundRect(ctx, rightPanelX, seaCardY, cardW, cardH, 12);
    ctx.fill();
    ctx.stroke();
    ctx.font = '700 12.5px "Outfit", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#7dd3fc';
    ctx.textAlign = 'left';
    ctx.fillText(seaTitle, rightPanelX + 14, seaCardY + 22);
    ctx.font = '600 12.5px "Plus Jakarta Sans", "Outfit", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(seaStats, rightPanelX + 14, seaCardY + 42);

    // 10b. Lower Anoxic Brine Card — parked cleanly in lower-right margin, clear of center brine & floaters
    const brineCardY = Math.min(viewportHeight - 172, haloclineY + 96);
    const brineTargetX = centerX + halfW * 0.45;
    const brineTargetY = haloclineY + 32;
    drawDottedCalloutLeader(
      ctx,
      rightPanelX,
      brineCardY + cardH * 0.5,
      brineTargetX,
      brineTargetY,
      'rgba(110, 231, 183, 0.8)',
      '#6ee7b7'
    );
    ctx.fillStyle = 'rgba(8, 22, 18, 0.94)';
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.88)';
    ctx.lineWidth = 1.5;
    rctx.roundRect(ctx, rightPanelX, brineCardY, cardW, cardH, 12);
    ctx.fill();
    ctx.stroke();
    ctx.font = '700 12.5px "Outfit", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#6ee7b7';
    ctx.fillText(brineTitle, rightPanelX + 14, brineCardY + 22);
    ctx.font = '600 12.5px "Plus Jakarta Sans", "Outfit", sans-serif';
    ctx.fillStyle = '#fef9c3';
    ctx.fillText(brineStats, rightPanelX + 14, brineCardY + 42);

    // 10c. Mussel Methanotroph Symbiosis Pill — parked high & clear above the left bank & swimming eels
    const symText = 'CH₄ + O₂ → Mussel Symbiosis';
    ctx.font = '700 13px "Outfit", "Plus Jakarta Sans", sans-serif';
    const symW = Math.ceil(ctx.measureText(symText).width + 28);
    const symH = 32;
    const symX = Math.max(
      viewportWidth > 1060 ? 278 : 20,
      Math.min(centerX - symW - 36, leftShoreX - symW - 24)
    );
    const symY = Math.max(92, haloclineY - 216);
    drawDottedCalloutLeader(
      ctx,
      symX + symW * 0.72,
      symY + symH,
      leftShoreX - 54,
      haloclineY - 22,
      'rgba(110, 231, 183, 0.82)',
      '#34d399'
    );
    ctx.fillStyle = 'rgba(7, 22, 18, 0.94)';
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.88)';
    ctx.lineWidth = 1.5;
    rctx.roundRect(ctx, symX, symY, symW, symH, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0fdf4';
    ctx.textAlign = 'center';
    ctx.fillText(symText, symX + symW * 0.5, symY + 20.5);

    ctx.restore();
  }

  // 11. Hover Highlight Ring for the 4 Clickable Brine Pool Targets
  if (hoveredTarget?.kind === 'episode_feature') {
    ctx.save();
    ctx.strokeStyle = 'rgba(110, 231, 183, 0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    if (hoveredTarget.featureId === 'brine_halocline') {
      rctx.roundRect(ctx, leftShoreX + 6, haloclineY - 18, halfW * 2 - 12, 36, 16);
      ctx.stroke();
    } else if (hoveredTarget.featureId === 'brine_eel') {
      const e = inspectEel ?? ep.eels[0];
      if (e) {
        const ex = centerX + e.x;
        const ey = rctx.depthToY(e.depthM, cameraDepth, pxPerMeter);
        const ringInspect = e === inspectEel && beginHeroInspect(ctx, rctx, false);
        ctx.beginPath();
        ctx.arc(ex, ey, 34, 0, Math.PI * 2);
        ctx.stroke();
        endHeroInspect(ctx, ringInspect);
      }
    } else if (hoveredTarget.featureId === 'brine_mussels') {
      rctx.roundRect(ctx, leftShoreX - 135, haloclineY - 56, 130, 56, 14);
      ctx.stroke();
    } else if (hoveredTarget.featureId === 'brine_seep') {
      rctx.roundRect(ctx, rightShoreX + 8, haloclineY - 120, 120, 120, 16);
      ctx.stroke();
    } else if (hoveredTarget.featureId === 'brine_predator') {
      const p = ep.predators.find((pr) => pr.active);
      if (p) {
        const px = centerX + p.x;
        const py = rctx.depthToY(p.depthM, cameraDepth, pxPerMeter);
        ctx.beginPath();
        ctx.arc(px, py, p.kind === 'shark' ? 54 : 38, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.restore();
}

const BARRELEYE_SPARK_SEEDS = Array.from({ length: 18 }, (_, i) => ({
  angleFrac: i / 18,
  phase: (i * 0.37) % 1,
  radial: 6 + (i % 5) * 4,
}));

/**
 * Renders Episode 8: Deep-Sea Barreleye Fish ("The Glass-Domed Thief").
 * Choreographs all 4 harmonized WOW beats at 700 m:
 *   1. Nostril misdirection -> 475 nm skylight dome sweep
 *   2. Ghostly 10 m colonial siphonophore chandelier + copepod snare ripple
 *   3. Emerald 475 nm filter cone + X-Ray "Through the Emerald Lens" split PiP inset
 *   4. Gimbal eye-lock (90° -> 0°), parting-tentacle snatch & nematocyst dome sparks
 */
export function drawBarreleyeEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: BarreleyeState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number,
  viewportWidth: number,
  viewportHeight: number,
  xrayAlpha: number
): void {
  const fishSx = ep.fishX - cameraX;
  const fishSy = rctx.depthToY(ep.fishDepthM, cameraDepth, pxPerMeter);
  const siphSx = ep.siphonophoreX - cameraX;
  const siphSy = rctx.depthToY(ep.siphonophoreDepthM, cameraDepth, pxPerMeter);
  const preySx = ep.preyX - cameraX;
  const preySy = rctx.depthToY(ep.preyDepthM, cameraDepth, pxPerMeter);

  ctx.save();

  // 1. Subtle 475 nm narrow-band downwelling blue shafts (swell in Beat 1B & Ch 2)
  const shaftBoost =
    0.045 + ep.domeSweep * 0.1 + (ep.scanConeAlpha > 0 ? 0.05 : 0) + xrayAlpha * 0.04;
  for (let i = 0; i < 5; i++) {
    const rx = viewportWidth * (0.14 + i * 0.18) + Math.sin(ep.elapsed * 0.25 + i) * 24;
    const rg = ctx.createLinearGradient(rx, 0, rx, viewportHeight * 0.78);
    rg.addColorStop(0, `rgba(56, 189, 248, ${shaftBoost.toFixed(3)})`);
    rg.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(rx - 22, 0);
    ctx.lineTo(rx + 22, 0);
    ctx.lineTo(rx + 85, viewportHeight * 0.78);
    ctx.lineTo(rx - 85, viewportHeight * 0.78);
    ctx.fill();
  }

  // 2. Living 10 m Colonial Siphonophore Chandelier (kept ghostly in resting normal view)
  const siphStartX = siphSx - ep.siphSpanPx * 0.5;
  if (siphStartX <= viewportWidth + 140 && siphStartX + ep.siphSpanPx >= -140) {
    ctx.save();
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < ep.bellCount; i++) {
      const f = i / (ep.bellCount - 1);
      const bx = siphStartX + f * ep.siphSpanPx;
      const by = siphSy + Math.sin(f * 4.6 + ep.elapsed * 0.85) * 14;
      if (i === 0) ctx.moveTo(bx, by);
      else ctx.lineTo(bx, by);
    }
    ctx.stroke();

    for (let i = 0; i < ep.bellCount; i++) {
      const f = i / (ep.bellCount - 1);
      const bx = siphStartX + f * ep.siphSpanPx;
      const by = siphSy + Math.sin(f * 4.6 + ep.elapsed * 0.85) * 14;
      const isSnare = i === ep.snareBellIdx;
      const isGuard = i === ep.guardBellIdx;
      const len = isSnare ? 132 : 92 + (i % 4) * 28;

      // Damped parting around the Barreleye during Ch 3 heist
      let partOffset = 0;
      const dxFish = bx - fishSx;
      if (ep.strikePos > 0.04 && Math.abs(dxFish) < 95) {
        partOffset = Math.sign(dxFish || 1) * (1 - Math.abs(dxFish) / 95) * 30 * ep.strikePos;
      }

      // Guard tentacle recoil sweep across dome in Beat 3C (64..70.8 s)
      const recoilWave =
        ep.storyTimeSec >= 64 && ep.storyTimeSec <= 70.5
          ? Math.sin(((ep.storyTimeSec - 64) / 6.5) * Math.PI)
          : 0;
      const recoilSweep = isGuard && ep.shieldHit > 0.02 ? recoilWave * 56 : 0;

      const activePulse = isSnare ? ep.snareAlarm : isGuard ? ep.shieldHit : 0;
      const baseAlpha = 0.16 + ep.scanConeAlpha * 0.13 + activePulse * 0.56;
      ctx.strokeStyle =
        activePulse > 0.08
          ? `rgba(244, 114, 182, ${Math.min(0.88, baseAlpha)})`
          : `rgba(192, 132, 252, ${baseAlpha})`;
      ctx.lineWidth = activePulse > 0.08 ? 2.1 : 1.15;

      const tipX = bx + partOffset + recoilSweep + Math.sin(ep.elapsed * 1.1 + i) * 14;
      const tipY = by + len;
      ctx.beginPath();
      ctx.moveTo(bx, by + 4);
      ctx.bezierCurveTo(
        bx - 10 + partOffset * 0.4 + Math.sin(ep.elapsed + i) * 9,
        by + len * 0.36,
        bx + 12 + partOffset * 0.8 + recoilSweep * 0.6 + Math.cos(ep.elapsed + i) * 10,
        by + len * 0.72,
        tipX,
        tipY
      );
      ctx.stroke();

      // Traveling bioluminescent snare / alarm node down filament
      if (activePulse > 0.08) {
        const waveFrac = (ep.elapsed * 1.6) % 1;
        const wx = bx + (tipX - bx) * waveFrac;
        const wy = by + 6 + (tipY - (by + 6)) * waveFrac;
        rctx.drawGlowSprite(ctx, wx, wy, 14, 14, 'siph_alarm', 244, 114, 182, activePulse * 0.78);
      }

      // Peristaltic translucent nectophore swimming bell
      const jetPulse = 0.5 + 0.5 * Math.sin(ep.elapsed * 3.1 - i * 0.55);
      const bellR = 11 + jetPulse * 2.4;
      ctx.fillStyle = `rgba(167, 139, 250, ${0.18 + jetPulse * 0.14})`;
      ctx.beginPath();
      ctx.ellipse(
        bx,
        by,
        bellR,
        7.5 - jetPulse * 1.2,
        Math.sin(ep.elapsed * 0.7 + i) * 0.14,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.strokeStyle = `rgba(224, 242, 254, ${0.22 + jetPulse * 0.2})`;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = `rgba(224, 242, 254, ${0.32 + jetPulse * 0.26})`;
      ctx.beginPath();
      ctx.arc(bx, by - 1, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Snared Twilight Copepod (dim until snare alarm, emerald filter cone, or X-Ray)
  if (!ep.preyEaten || ep.captureGlint > 0.02) {
    if (ep.preyEaten) {
      ctx.save();
      ctx.strokeStyle = `rgba(167, 243, 208, ${ep.captureGlint})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(preySx, preySy, 10 + (1 - ep.captureGlint) * 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else {
      const filterBoost = Math.max(ep.scanConeAlpha, xrayAlpha * 0.85);
      const glowAlpha = Math.min(0.92, 0.26 + filterBoost * 0.62 + ep.snareAlarm * 0.35);
      rctx.drawGlowSprite(
        ctx,
        preySx,
        preySy,
        18 + filterBoost * 10,
        18 + filterBoost * 10,
        'barreleye_prey_glow',
        110,
        231,
        183,
        glowAlpha * 0.55
      );
      ctx.save();
      ctx.translate(preySx, preySy);
      ctx.rotate(Math.sin(time * 4) * 0.18);
      ctx.fillStyle = filterBoost > 0.3 ? '#ecfdf5' : 'rgba(186, 230, 253, 0.74)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.8, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(167, 243, 208, 0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(4, -1);
      ctx.lineTo(10, -5);
      ctx.moveTo(4, 1);
      ctx.lineTo(10, 5);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 4. Macropinna microstoma (Barreleye Fish at 1.25x scale so eye pivot aligns with (30, -10)),
  // magnified under the 2× X-Ray Inspect Zoom
  const barreleyeInspect = beginHeroInspect(ctx, rctx);
  const fishScale = 1.25;
  ctx.save();
  ctx.translate(fishSx, fishSy);
  ctx.rotate(ep.bodyPitchRad);
  ctx.scale(fishScale, fishScale);

  // 4a. Upward / Gimbal Emerald Optical Filter Cone
  const coneAlpha = Math.max(ep.scanConeAlpha * 0.3, xrayAlpha * 0.26);
  if (coneAlpha > 0.01) {
    ctx.save();
    ctx.translate(24, -8);
    ctx.rotate(ep.eyeLocalAngleRad);
    const cg = ctx.createLinearGradient(0, 0, 265, 0);
    cg.addColorStop(0, `rgba(52, 211, 153, ${coneAlpha.toFixed(3)})`);
    cg.addColorStop(0.65, `rgba(52, 211, 153, ${(coneAlpha * 0.35).toFixed(3)})`);
    cg.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(270, -70);
    ctx.lineTo(270, 70);
    ctx.closePath();
    ctx.fill();
    if (xrayAlpha > 0.05) {
      ctx.strokeStyle = `rgba(56, 232, 255, ${(0.72 * xrayAlpha).toFixed(2)})`;
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // 4b. Broad Translucent Hovering Pectoral & Pelvic Fins
  const finRow = Math.sin(time * 3.0) * 3.5;
  ctx.fillStyle = 'rgba(148, 163, 184, 0.26)';
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.34)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(-18, 22 + finRow, 40, 12, 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.beginPath();
  ctx.ellipse(-54, 19 - finRow * 0.4, 20, 7, 0.42, 0, Math.PI * 2);
  ctx.fill();

  // 4c. Forked Tail Fin & Velvety Dark Mesopelagic Body
  ctx.fillStyle = 'rgba(100, 116, 139, 0.5)';
  ctx.beginPath();
  ctx.moveTo(-96, 0);
  ctx.lineTo(-128, -24);
  ctx.lineTo(-116, 0);
  ctx.lineTo(-128, 24);
  ctx.closePath();
  ctx.fill();

  const bodyGrad = ctx.createLinearGradient(-100, -24, 62, 24);
  bodyGrad.addColorStop(0, '#0f172a');
  bodyGrad.addColorStop(0.55, '#1e293b');
  bodyGrad.addColorStop(1, '#334155');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-100, -3);
  ctx.quadraticCurveTo(-56, -24, 4, -22);
  ctx.quadraticCurveTo(36, -18, 60, 2);
  ctx.quadraticCurveTo(56, 12, 42, 16);
  ctx.quadraticCurveTo(8, 23, -10, 22);
  ctx.quadraticCurveTo(-58, 21, -100, 4);
  ctx.closePath();
  ctx.fill();

  // 4d. X-Ray Internal Skull Brain & Pivoting Optic Stalks
  if (xrayAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha *= xrayAlpha;
    ctx.fillStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.beginPath();
    ctx.ellipse(2, -4, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(56, 232, 255, 0.88)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(6, -5);
    ctx.lineTo(24 + Math.cos(ep.eyeLocalAngleRad) * 2, -8 + Math.sin(ep.eyeLocalAngleRad) * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 4e. Transparent Fluid-Filled Skull Dome
  const domeGrad = ctx.createRadialGradient(22, -16, 4, 22, -4, 48);
  domeGrad.addColorStop(0, `rgba(224, 242, 254, ${0.22 + ep.domeSweep * 0.2})`);
  domeGrad.addColorStop(0.68, `rgba(56, 232, 255, ${0.12 + ep.domeSweep * 0.1})`);
  domeGrad.addColorStop(1, 'rgba(56, 232, 255, 0.03)');
  ctx.fillStyle = domeGrad;
  ctx.beginPath();
  ctx.ellipse(23, -8, 43, 33, -0.06, Math.PI, Math.PI * 2.14);
  ctx.lineTo(59, 4);
  ctx.lineTo(-17, 4);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = `rgba(186, 230, 253, ${0.65 + ep.domeSweep * 0.35})`;
  ctx.lineWidth = 1.85 + ep.domeSweep * 1.1;
  ctx.stroke();

  // Specular crescent rim
  ctx.strokeStyle = `rgba(240, 249, 255, ${0.28 + ep.domeSweep * 0.48})`;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.ellipse(21, -12, 33, 22, -0.08, Math.PI * 1.15, Math.PI * 1.72);
  ctx.stroke();

  // 4f. Paired 2.5D Emerald Tubular Eyes Rotating Inside the Dome
  ctx.save();
  ctx.translate(24, -8);
  ctx.rotate(ep.eyeLocalAngleRad);
  ctx.fillStyle = '#022c22';
  ctx.fillRect(-5, -13, 18, 8);
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(-6, -10, 20, 20);
  ctx.strokeStyle = 'rgba(110, 231, 183, 0.42)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-6, -10, 20, 20);

  const eg = ctx.createRadialGradient(14, 0, 2, 14, 0, 15);
  eg.addColorStop(0, '#a7f3d0');
  eg.addColorStop(0.55, '#10b981');
  eg.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = eg;
  ctx.beginPath();
  ctx.arc(14, 0, 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#6ee7b7';
  ctx.beginPath();
  ctx.ellipse(14, 0, 6, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ecfdf5';
  ctx.beginPath();
  ctx.ellipse(15.5, -2.5, 2, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4g. Dark Olfactory Nares (Nostrils — NOT eyes!) above the mouth
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(49, 2.5, 2.6, 0, Math.PI * 2);
  ctx.arc(54, 4.0, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(49, 2.5, 2.8, 0, Math.PI * 2);
  ctx.stroke();

  // 4h. Nematocyst Deflection Sparks Along Outer Dome Meniscus (Beat 3C)
  if (ep.shieldHit > 0.02) {
    ctx.save();
    ctx.strokeStyle = `rgba(244, 114, 182, ${(ep.shieldHit * 0.92).toFixed(2)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(23, -8, 45, 35, -0.06, Math.PI * 1.4, Math.PI * 1.98);
    ctx.stroke();

    for (let i = 0; i < BARRELEYE_SPARK_SEEDS.length; i++) {
      const sp = BARRELEYE_SPARK_SEEDS[i]!;
      const a = Math.PI * (1.35 + sp.angleFrac * 0.65);
      const dist = ((ep.elapsed * 2.8 + sp.phase) % 1) * sp.radial;
      const sx = 23 + Math.cos(a) * (44 + dist);
      const sy = -8 + Math.sin(a) * (34 + dist);
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(253, 244, 255, ${ep.shieldHit.toFixed(2)})`
          : `rgba(244, 114, 182, ${ep.shieldHit.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 3 === 0 ? 2.1 : 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (xrayAlpha > 0.1) {
    // Under the 2× Inspect Zoom these labels keep their on-screen text size and hug the magnified dome.
    const inv = 1 / (rctx.heroInspect?.s ?? 1);
    const domeLabelY = -62 - 2 * inv;
    const pitchLabelY = 24 + 36 * inv;
    ctx.save();
    ctx.globalAlpha *= xrayAlpha;
    ctx.font = `700 ${12 * inv}px "Outfit", "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(4, 12, 28, 0.92)';
    ctx.lineWidth = 3.6 * inv;
    ctx.strokeText('FLUID SHIELD DOME', 18, domeLabelY);
    ctx.fillStyle = '#e0faff';
    ctx.fillText('FLUID SHIELD DOME', 18, domeLabelY);

    const pitchLabel = `EYE PITCH: ${ep.eyePitchDeg}° • 475nm FILTER`;
    ctx.strokeText(pitchLabel, 18, pitchLabelY);
    ctx.fillStyle = '#a7f3d0';
    ctx.fillText(pitchLabel, 18, pitchLabelY);
    ctx.restore();
  }

  ctx.restore();
  endHeroInspect(ctx, barreleyeInspect);

  // 5. X-Ray Circular "Through the Emerald Lens" Split PiP Inset (Upper-Right cleanly below Expedition Mini-Globe)
  if (xrayAlpha > 0.05) {
    const r = 74;
    const cx = Math.min(viewportWidth - 102, Math.max(r + 24, viewportWidth - 98));
    const globeClearCy = viewportHeight > 580 ? 316 : 216;
    const cy = Math.min(viewportHeight - 175, Math.max(globeClearCy, Math.min(viewportHeight * 0.44, 336)));

    ctx.save();
    // The PiP inset steps aside while the hero is under the 2× X-Ray Inspect Zoom.
    ctx.globalAlpha *= xrayAlpha * (1 - (rctx.heroInspect?.t ?? 0));
    ctx.fillStyle = 'rgba(3, 14, 32, 0.92)';
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    ctx.clip();

    // Left half: Raw 475 nm blue glare (low contrast)
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(cx - r, cy - r, r, r * 2);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx - 18, cy - 24, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.2)';
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy - 13);
    ctx.lineTo(cx - 18, cy + 34);
    ctx.stroke();

    // Right half: Emerald lens filter (blue glare stripped -> sharp silhouette)
    ctx.fillStyle = '#021b18';
    ctx.fillRect(cx, cy - r, r, r * 2);
    ctx.fillStyle = 'rgba(52, 211, 153, 0.72)';
    ctx.beginPath();
    ctx.ellipse(cx + 18, cy - 24, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + 18, cy - 13);
    ctx.lineTo(cx + 18, cy + 34);
    ctx.stroke();

    const cg = ctx.createRadialGradient(cx + 18, cy + 16, 2, cx + 18, cy + 16, 17);
    cg.addColorStop(0, '#ecfdf5');
    cg.addColorStop(0.5, 'rgba(52, 211, 153, 0.85)');
    cg.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx + 18, cy + 16, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx + 18, cy + 16, 5.5, 2.8, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Split divider & labels
    ctx.strokeStyle = 'rgba(240, 247, 255, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();

    ctx.font = '700 11.5px "Outfit", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText('475nm', cx - 54, cy + 52);
    ctx.fillStyle = '#a7f3d0';
    ctx.fillText('FILTER', cx + 10, cy + 52);
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#f0faff';
    ctx.font = '700 12px "Outfit", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THROUGH THE EMERALD LENS', cx, cy + r + 18);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  // 6. Hover Highlight Rings for the 4 Clickable Barreleye Targets (hero rings follow the inspect zoom)
  if (hoveredTarget?.kind === 'episode_feature') {
    const ringInspect =
      (hoveredTarget.featureId === 'barreleye_eyes' || hoveredTarget.featureId === 'barreleye_dome') &&
      beginHeroInspect(ctx, rctx, false);
    ctx.save();
    ctx.strokeStyle = 'rgba(110, 231, 183, 0.92)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    if (hoveredTarget.featureId === 'barreleye_eyes') {
      const ex = ep.eyeWorldX - cameraX;
      const ey = rctx.depthToY(ep.eyeWorldDepthM, cameraDepth, pxPerMeter);
      ctx.beginPath();
      ctx.arc(ex, ey, 26, 0, Math.PI * 2);
      ctx.stroke();
    } else if (hoveredTarget.featureId === 'barreleye_dome') {
      ctx.save();
      ctx.translate(fishSx, fishSy);
      ctx.rotate(ep.bodyPitchRad);
      rctx.roundRect(ctx, -36, -62, 118, 86, 36);
      ctx.stroke();
      ctx.restore();
    } else if (hoveredTarget.featureId === 'barreleye_prey' && !ep.preyEaten) {
      ctx.beginPath();
      ctx.arc(preySx, preySy, 26, 0, Math.PI * 2);
      ctx.stroke();
    } else if (hoveredTarget.featureId === 'barreleye_siphonophore') {
      rctx.roundRect(ctx, siphStartX - 10, siphSy - 30, ep.siphSpanPx + 20, 165, 22);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
    endHeroInspect(ctx, ringInspect);
  }

  ctx.restore();
}

/** ~220 schooling sardines laid out on a sunflower spiral (normalized radius 0..1 inside the ball). */
const THRESHER_SARDINES = Array.from({ length: 220 }, (_, i) => ({
  a: i * 2.39996,
  r: Math.sqrt((i + 0.5) / 220),
  spd: 0.95 + (i % 4) * 0.24,
  front: i % 2 === 1,
  flash: i % 7 === 0,
}));

/** The 6 sardines stunned by the strike: offsets (m) around the strike zone where the tail tip enters the ball. */
const THRESHER_STUNNED = Array.from({ length: 6 }, (_, i) => ({
  ox: Math.cos(i * 1.7 + 0.4) * (0.12 + (i % 3) * 0.07),
  oy: Math.sin(i * 1.7 + 0.4) * (0.1 + (i % 2) * 0.08),
  spin: 1.4 + (i % 3) * 0.5,
  homeIdx: 3 + i * 31,
}));

/** School slots handed over to the stunned sardines (skipped in the ball once they are stunned). */
const THRESHER_STUNNED_HOME = new Set(THRESHER_STUNNED.map((s) => s.homeIdx));

/** Loose scales: offsets as a fraction of the ball radius. */
const THRESHER_SCALES = Array.from({ length: 28 }, (_, i) => ({
  ox: Math.sin(i * 7.3) * 0.8,
  oy: Math.cos(i * 4.1) * 0.58,
  phase: i * 0.9,
  sz: 0.012 + (i % 3) * 0.006,
}));

const _thresherSardineSprites = new Map<string, HTMLCanvasElement | null>();

/** Cached countershaded sardine sprite (64 px long master, scaled per frame by drawImage). */
function getThresherSardineSprite(variant: 'silver' | 'flash' | 'stunned'): HTMLCanvasElement | null {
  if (_thresherSardineSprites.has(variant)) return _thresherSardineSprites.get(variant) ?? null;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 24;
  const g = c.getContext('2d');
  if (!g) {
    _thresherSardineSprites.set(variant, null);
    return null;
  }
  g.translate(34, 12);
  const grad = g.createLinearGradient(0, -7, 0, 7);
  if (variant === 'stunned') {
    grad.addColorStop(0, '#a16207');
    grad.addColorStop(0.45, '#fde68a');
    grad.addColorStop(1, '#fef9c3');
  } else {
    grad.addColorStop(0, variant === 'flash' ? '#64748b' : '#1e3a5f');
    grad.addColorStop(0.4, variant === 'flash' ? '#e2e8f0' : '#93c5fd');
    grad.addColorStop(0.62, '#f8fafc');
    grad.addColorStop(1, '#cbd5e1');
  }
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(26, 0);
  g.bezierCurveTo(14, -7, -10, -6, -18, 0);
  g.bezierCurveTo(-10, 6, 14, 7, 26, 0);
  g.fill();
  g.fillStyle = variant === 'stunned' ? 'rgba(161, 98, 7, 0.8)' : 'rgba(71, 85, 105, 0.9)';
  g.beginPath();
  g.moveTo(-17, 0);
  g.lineTo(-28, -7);
  g.lineTo(-24, 0);
  g.lineTo(-28, 7);
  g.closePath();
  g.fill();
  // Eye specular
  g.fillStyle = '#0f172a';
  g.beginPath();
  g.arc(18, -1, 1.8, 0, Math.PI * 2);
  g.fill();
  _thresherSardineSprites.set(variant, c);
  return c;
}

/**
 * Renders Episode 9: Pelagic Thresher Shark ("The Underwater Bullwhip") through a close-up lens:
 * a true-scale 3.1 m pelagic thresher, 11.6 cm sardines in a dense ~220-fish ball, the 9-segment
 * scythe tail, pectoral stall, a tail-tip bubble plume, glittering loose scales, X-Ray overlays,
 * and the 0.25× Documentary Slow-Mo Instant Replay treatment. No sky: at 22 m the surface is far
 * above frame, so the top of the frame is a soft down-welling glow with moving light shafts.
 */
export function drawThresherWhipEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: ThresherWhipState,
  hoveredTarget: HoveredTarget | null,
  time: number,
  width: number,
  height: number,
  xrayAlpha: number
): void {
  ctx.save();
  ep.sceneWidthPx = Math.max(320, width);
  ep.sceneHeightPx = Math.max(320, height);

  const animTime = ep.replayActive ? ep.elapsed * 0.25 : time;
  const tScale = ep.replayActive ? 0.25 : 1.0;
  const swimSway = ep.whipProgress < 0.01 ? Math.sin(animTime * 3.2) * 0.12 : 0;
  const layout = computeThresherScreenLayout(ep, swimSway);
  const P = layout.lens.pxPerM;
  const L = layout.sharkScale;

  // 1. Sunlit 22 m water column: opaque depth gradient, down-welling glow, moving light shafts
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#1a73ad');
  bg.addColorStop(0.45, '#0d548c');
  bg.addColorStop(1, '#05294d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createLinearGradient(0, 0, 0, height * 0.32);
  glow.addColorStop(0, `rgba(196, 238, 255, ${0.22 + 0.04 * Math.sin(animTime * 0.6)})`);
  glow.addColorStop(1, 'rgba(196, 238, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height * 0.32);

  for (let i = 0; i < 7; i++) {
    const sx = width * (0.06 + i * 0.15) + Math.sin(animTime * 0.45 + i) * 32;
    const sg = ctx.createLinearGradient(sx, 0, sx + 70, height * 0.9);
    sg.addColorStop(0, 'rgba(214, 244, 255, 0.2)');
    sg.addColorStop(1, 'rgba(214, 244, 255, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(sx - 26, 0);
    ctx.lineTo(sx + 26, 0);
    ctx.lineTo(sx + 115, height * 0.9);
    ctx.lineTo(sx - 50, height * 0.9);
    ctx.closePath();
    ctx.fill();
  }

  // Tier C: distant hazed sardine streaks far behind the hunt (flat, low contrast)
  ctx.fillStyle = 'rgba(148, 197, 233, 0.12)';
  for (let i = 0; i < 14; i++) {
    const hx = ((i * 197.3 + animTime * 9) % (width + 120)) - 60;
    const hy = height * (0.2 + ((i * 0.137) % 0.55));
    ctx.beginPath();
    ctx.ellipse(hx, hy, 5, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Sardine bait ball (Tier B, cached sprites, back half drawn behind the shark)
  const R = layout.ballRadiusPx;
  const fishLen = layout.sardineLenPx;
  const spriteScale = fishLen / 46;
  const radialPush = 1 + ep.scatterAmt * 1.55;
  const stunnedActive = ep.stunnedCount > 0;
  const drawSprite = (
    sprite: HTMLCanvasElement | null,
    x: number,
    y: number,
    rot: number,
    alpha: number,
    fallback: string
  ): void => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    if (sprite) {
      ctx.scale(spriteScale, spriteScale);
      ctx.drawImage(sprite, -34, -12);
    } else {
      ctx.fillStyle = fallback;
      ctx.beginPath();
      ctx.ellipse(0, 0, fishLen * 0.5, fishLen * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };
  const fishPos = (i: number) => {
    const f = THRESHER_SARDINES[i]!;
    const ang = f.a + animTime * f.spd * 0.55 * tScale;
    return {
      x: layout.ballX + Math.cos(ang) * f.r * R * radialPush,
      y: layout.ballY + Math.sin(ang * 1.08) * f.r * R * 0.72 * radialPush,
      rot: ang + Math.PI * 0.5,
    };
  };
  const drawSchool = (front: boolean): void => {
    const silver = getThresherSardineSprite('silver');
    const flash = getThresherSardineSprite('flash');
    for (let i = 0; i < THRESHER_SARDINES.length; i++) {
      const f = THRESHER_SARDINES[i]!;
      if (f.front !== front) continue;
      if (stunnedActive && THRESHER_STUNNED_HOME.has(i)) continue;
      const p = fishPos(i);
      const fade = ep.chapter === 3 ? Math.max(0.25, 1 - ((ep.elapsed - 68) / 22) * 0.7) : 1;
      drawSprite(f.flash ? flash : silver, p.x, p.y, p.rot, (front ? 1 : 0.72) * fade, '#dbeafe');
    }
  };
  // Silvery body of the school: soft depth glow so the ball reads as dense, not a scatter of dots
  ctx.save();
  ctx.translate(layout.ballX, layout.ballY);
  ctx.scale(1, 0.72);
  const schoolGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, R * radialPush * 1.05);
  const glowA = 0.2 * (1 - ep.scatterAmt * 0.8);
  schoolGlow.addColorStop(0, `rgba(214, 232, 248, ${glowA})`);
  schoolGlow.addColorStop(0.7, `rgba(186, 214, 240, ${glowA * 0.55})`);
  schoolGlow.addColorStop(1, 'rgba(186, 214, 240, 0)');
  ctx.fillStyle = schoolGlow;
  ctx.beginPath();
  ctx.arc(0, 0, R * radialPush * 1.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawSchool(false);

  // Stunned sardines: pulled from their place in the ball to the strike zone, then sinking slowly
  if (stunnedActive) {
    const stunnedSprite = getThresherSardineSprite('stunned');
    const sinkT = ep.chapter === 3 ? (ep.elapsed - 68) / 22 : 0;
    THRESHER_STUNNED.forEach((s, idx) => {
      if (ep.chapter === 3 && idx < ep.harvestedCount) return;
      const home = fishPos(s.homeIdx);
      const tx = layout.strikeX + s.ox * P;
      const ty = layout.strikeY + s.oy * P + sinkT * 0.35 * P + Math.sin(animTime * 1.3 + idx) * 0.03 * P;
      const blend = Math.min(1, ep.scatterAmt);
      const x = home.x + (tx - home.x) * blend;
      const y = home.y + (ty - home.y) * blend;
      drawSprite(stunnedSprite, x, y, animTime * s.spin * (ep.replayActive ? 0.3 : 1) + idx, 1, '#fde68a');
    });
  }

  // 3. Glittering detached scales after the strike
  if ((ep.chapter === 2 && ep.scatterAmt > 0.2) || ep.chapter === 3) {
    for (const sc of THRESHER_SCALES) {
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(animTime * (ep.replayActive ? 1.6 : 5.2) + sc.phase));
      ctx.fillStyle = `rgba(248, 250, 252, ${twinkle * 0.85})`;
      ctx.beginPath();
      ctx.ellipse(
        layout.strikeX + sc.ox * R,
        layout.strikeY + sc.oy * R + Math.sin(animTime + sc.phase) * 0.04 * P,
        Math.max(1.2, sc.sz * P),
        Math.max(0.6, sc.sz * P * 0.45),
        animTime + sc.phase,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  // 4. Pelagic thresher (Tier A) — local art is ~300 units long, scaled to a true 3.1 m
  const thresherInspect = beginHeroInspect(ctx, rctx);
  ctx.save();
  ctx.translate(layout.sharkX, layout.sharkY);
  ctx.scale(L * ep.sharkFacing, L);
  ctx.rotate(ep.sharkPitchRad);

  // Far-side pectoral (behind the body)
  ctx.save();
  ctx.translate(20, 10);
  ctx.rotate(-ep.pectoralFlare * 0.45 + 0.1);
  ctx.fillStyle = '#22354d';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-6, 30, -22, 52);
  ctx.quadraticCurveTo(-18, 20, -14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Torpedo body: countershaded (dark back, white belly) with a top highlight and rim light
  const bodyGrad = ctx.createLinearGradient(0, -26, 0, 26);
  bodyGrad.addColorStop(0, '#1e3a5f');
  bodyGrad.addColorStop(0.55, '#334155');
  bodyGrad.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(76, 0);
  ctx.quadraticCurveTo(22, -26, -68, -7);
  ctx.lineTo(-68, 7);
  ctx.quadraticCurveTo(20, 24, 76, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(70, -3);
  ctx.quadraticCurveTo(22, -24, -60, -7);
  ctx.stroke();

  // Tall dorsal fin
  ctx.fillStyle = '#263a54';
  ctx.beginPath();
  ctx.moveTo(8, -19);
  ctx.lineTo(-10, -46);
  ctx.lineTo(-22, -16);
  ctx.closePath();
  ctx.fill();

  // Lower caudal lobe (small)
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(-64, 5);
  ctx.lineTo(-82, 22);
  ctx.lineTo(-56, 7);
  ctx.closePath();
  ctx.fill();

  // Gill slits
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 1.4;
  for (let g = 0; g < 5; g++) {
    ctx.beginPath();
    ctx.moveTo(28 - g * 4, -3);
    ctx.lineTo(27 - g * 4, 8);
    ctx.stroke();
  }

  // Large pelagic eye with specular
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(56, -5, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.arc(57, -6, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Near-side scythe pectoral fin (stalls the lunge)
  ctx.save();
  ctx.translate(16, 12);
  ctx.rotate(-ep.pectoralFlare * 0.55);
  ctx.fillStyle = xrayAlpha > 0.15 && ep.pectoralFlare > 0.35 ? 'rgba(56, 232, 255, 0.8)' : '#3b516b';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-8, 36, -28, 62);
  ctx.quadraticCurveTo(-24, 24, -18, 0);
  ctx.closePath();
  ctx.fill();
  if (ep.pectoralFlare > 0.45) {
    ctx.strokeStyle = `rgba(186, 230, 253, ${ep.pectoralFlare * 0.55})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-28, 58, 9, 0.2, Math.PI * 1.55);
    ctx.stroke();
  }
  ctx.restore();

  // X-Ray dorsal spine elastic coil
  if (xrayAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha = xrayAlpha;
    ctx.strokeStyle = ep.coil > 0.35 ? '#f5b942' : '#38e8ff';
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(46, -2);
    ctx.quadraticCurveTo(-12, -10 - ep.coil * 9, -68, 0);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 9-segment articulated upper caudal lobe (about half the total length)
  const pts = computeThresherTailLocalPoints(ep.coil, ep.whipProgress, swimSway);
  for (let i = 0; i < pts.length - 1; i++) {
    const f = i / (pts.length - 1);
    ctx.strokeStyle = i % 2 === 0 ? '#475569' : '#64748b';
    ctx.lineWidth = Math.max(2, 10 * (1 - f * 0.78));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[i]![0], pts[i]![1]);
    ctx.lineTo(pts[i + 1]![0], pts[i + 1]![1]);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.stroke();
  ctx.restore();
  endHeroInspect(ctx, thresherInspect);

  drawSchool(true);

  // 5. Tail-tip bubble plume (seen in some strikes) + faint water ripple where the tip enters the ball
  // (attached to the tail tip, so it follows the 2× Inspect Zoom; the readout text stays 1×)
  const plumeInspect = beginHeroInspect(ctx, rctx, false);
  if (ep.cavitationAlpha > 0.02) {
    ctx.save();
    const rise = ep.cavitationAlpha;
    for (let i = 0; i < 26; i++) {
      const h1 = Math.sin(i * 12.9898) * 43758.5453;
      const h2 = Math.sin(i * 78.233) * 12345.678;
      const jx = (h1 - Math.floor(h1) - 0.5) * 0.5 * P;
      const jy = (h2 - Math.floor(h2) - 0.5) * 0.3 * P;
      const bx = layout.bubbleX + jx + Math.sin(animTime * 4 + i) * 0.015 * P;
      const by = layout.bubbleY + jy - rise * (0.1 + (i % 5) * 0.04) * P;
      ctx.fillStyle = `rgba(255, 255, 255, ${ep.cavitationAlpha * 0.85})`;
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(1.2, (0.008 + (i % 4) * 0.005) * P), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  if (ep.shockwaveProgress > 0 && ep.shockwaveProgress < 1) {
    ctx.strokeStyle = `rgba(186, 230, 253, ${(1 - ep.shockwaveProgress) * 0.32})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(layout.strikeX, layout.strikeY, (0.15 + ep.shockwaveProgress * 1.2) * P, 0, Math.PI * 2);
    ctx.stroke();
  }
  endHeroInspect(ctx, plumeInspect);

  // X-Ray: low-pressure pocket at the tail tip + measured peak-speed readout (no pressure figure)
  if (xrayAlpha > 0.05 && ep.cavitationAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = xrayAlpha;
    const pocketInspect = beginHeroInspect(ctx, rctx, false);
    for (let r = 1; r <= 2; r++) {
      ctx.strokeStyle = `rgba(56, 232, 255, ${0.5 / r})`;
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(layout.bubbleX, layout.bubbleY, (0.12 + r * 0.14) * P, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    const pg = ctx.createRadialGradient(layout.tipX, layout.tipY, 2, layout.tipX, layout.tipY, 0.28 * P);
    pg.addColorStop(0, 'rgba(245, 185, 66, 0.6)');
    pg.addColorStop(1, 'rgba(245, 185, 66, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(layout.tipX, layout.tipY, 0.28 * P, 0, Math.PI * 2);
    ctx.fill();
    endHeroInspect(ctx, pocketInspect);

    // Readout sits beside the plume (left of it) so it never crowds the top HUD or replay pill
    ctx.fillStyle = '#38e8ff';
    ctx.font = '700 12px Outfit, Nunito, sans-serif';
    ctx.textBaseline = 'middle';
    const readout = `PEAK TIP SPEED ${ep.tipSpeedKmh} km/h (${ep.tipSpeedMps} m/s) • BUBBLES MAY FORM`;
    const readoutW = ctx.measureText(readout).width;
    const besideX = layout.bubbleX - Math.max(24, 0.4 * P);
    if (besideX - readoutW >= 12) {
      ctx.textAlign = 'right';
      ctx.fillText(readout, besideX, Math.max(150, layout.bubbleY));
    } else {
      // Narrow screens: centred above the plume, clamped inside the frame
      ctx.textAlign = 'center';
      const cx = Math.min(width - readoutW * 0.5 - 8, Math.max(readoutW * 0.5 + 8, layout.bubbleX));
      ctx.fillText(readout, cx, Math.max(150, layout.bubbleY - Math.max(28, 0.45 * P)));
    }
    ctx.restore();
  }

  // 6. Documentary 0.25× Slow-Mo Replay vignette, rewind glint & top-center pill
  const replayCenterX = Math.min(width * 0.5, width - 178 - 140);
  // Keep the replay/rewind pill below the measured top chrome (the mobile telemetry bar reaches ~104 px)
  const hud = rctx.hudLayout;
  const hudTop = hud && hud.viewportW === width && hud.viewportH === height ? hud.topInset : 0;
  const replayPillY = Math.max(94, hudTop + 8);
  if (ep.chapter === 2 && ep.ch3Beat === 'rewind') {
    ctx.save();
    ctx.font = '800 11.5px Outfit, Nunito, sans-serif';
    const label = '↺  REWINDING STRIKE…';
    const pillW = Math.max(198, ctx.measureText(label).width + 28);
    const pillH = 26;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = replayPillY;
    ctx.fillStyle = 'rgba(8, 28, 56, 0.88)';
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.85)';
    ctx.lineWidth = 1.4;
    rctx.roundRect(ctx, pillX, pillY, pillW, pillH, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#cffafe';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + pillW * 0.5, pillY + pillH * 0.5 + 0.5);
    ctx.restore();
  } else if (ep.replayActive) {
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.34,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(2, 12, 28, 0.38)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    // Compact documentary Slow-Mo Replay badge cleanly centered inside HUD safe zone (y = 94)
    ctx.save();
    ctx.font = '800 11.5px Outfit, Nunito, sans-serif';
    const label = '↺  SLOW-MO REPLAY • 0.25×';
    const pillW = Math.max(228, ctx.measureText(label).width + 38);
    const pillH = 28;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = replayPillY;
    ctx.fillStyle = 'rgba(8, 28, 56, 0.88)';
    ctx.strokeStyle = 'rgba(245, 185, 66, 0.72)';
    ctx.lineWidth = 1.4;
    rctx.roundRect(ctx, pillX, pillY, pillW, pillH, 14);
    ctx.fill();
    ctx.stroke();

    const pulse = 0.55 + 0.45 * Math.sin(time * 5.2);
    ctx.fillStyle = `rgba(245, 185, 66, ${pulse})`;
    ctx.beginPath();
    ctx.arc(pillX + 16, pillY + pillH * 0.5, 4.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + pillW * 0.5 + 7, pillY + pillH * 0.5 + 0.5);
    ctx.restore();
  }

  if (ep.rewindFlash > 0.01) {
    ctx.fillStyle = `rgba(214, 244, 255, ${ep.rewindFlash * 0.24})`;
    ctx.fillRect(0, 0, width, height);
  }

  // 7. Hover halos for all 4 clickable features
  if (hoveredTarget?.kind === 'episode_feature') {
    ctx.save();
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    const haloInspect =
      (hoveredTarget.featureId === 'thresher_tail' || hoveredTarget.featureId === 'thresher_pectorals') &&
      beginHeroInspect(ctx, rctx, false);
    ctx.beginPath();
    if (hoveredTarget.featureId === 'thresher_tail') {
      ctx.arc(layout.tipX, layout.tipY, Math.max(30, 26 * L), 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'thresher_cavitation') {
      ctx.arc(layout.bubbleX, layout.bubbleY, Math.max(44, 0.4 * P), 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'thresher_pectorals') {
      ctx.arc(layout.sharkX + 10 * L * ep.sharkFacing, layout.sharkY + 30 * L, Math.max(28, 26 * L), 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'thresher_baitball') {
      ctx.arc(layout.ballX, layout.ballY, Math.max(48, R), 0, Math.PI * 2);
    }
    ctx.stroke();
    endHeroInspect(ctx, haloInspect);
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Episode 11: Blue Whale — "The Biggest Gulp on Earth"
// ---------------------------------------------------------------------------

/** Deterministic hash in [0, 1) so krill, speckles, and motes never shimmer between frames. */
function bwHash(i: number, k: number): number {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

const BLUE_WHALE_KRILL = Array.from({ length: 280 }, (_, i) => {
  const a = bwHash(i, 1) * Math.PI * 2;
  const r = Math.sqrt(bwHash(i, 2));
  return {
    ox: Math.cos(a) * r,
    oy: Math.sin(a) * r * 0.62,
    ph: bwHash(i, 3) * Math.PI * 2,
    sp: 0.6 + bwHash(i, 4),
    th: bwHash(i, 5),
    shade: bwHash(i, 6),
  };
});

const BLUE_WHALE_SPECKLES = Array.from({ length: 76 }, (_, i) => ({
  x: -0.44 + bwHash(i, 7) * 0.86,
  y: -0.05 + bwHash(i, 8) * 0.09,
  r: 0.004 + bwHash(i, 9) * 0.007,
}));

const BLUE_WHALE_MOTES = Array.from({ length: 80 }, (_, i) => ({
  x: bwHash(i, 10),
  y: bwHash(i, 11),
  s: 0.6 + bwHash(i, 12) * 1.6,
}));

function bwLerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function bwClamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/** Rotates a body-local point by `pitch` and scales by `L`, returning screen coordinates around (cx, cy). */
function bwToScreen(
  cx: number,
  cy: number,
  L: number,
  pitch: number,
  lx: number,
  ly: number
): { x: number; y: number } {
  const c = Math.cos(pitch);
  const s = Math.sin(pitch);
  return { x: cx + (lx * c - ly * s) * L, y: cy + (lx * s + ly * c) * L };
}

function bwArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  w: number
): void {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(a - 0.45) * 11, y2 - Math.sin(a - 0.45) * 11);
  ctx.lineTo(x2 - Math.cos(a + 0.45) * 11, y2 - Math.sin(a + 0.45) * 11);
  ctx.closePath();
  ctx.fill();
}

/**
 * Draws the side-view blue whale in body-length units: edge-on beating flukes, mottled body,
 * articulated lower jaw with baleen comb, ballooning ventral-pleat pouch (translucent with
 * swirling krill in X-Ray), rolling pectoral flipper, and the X-Ray heart beating at live bpm.
 */
function drawBlueWhaleBody(
  ctx: CanvasRenderingContext2D,
  ep: BlueWhaleGulpState,
  cx: number,
  cy: number,
  time: number,
  xrayAlpha: number
): void {
  const L = ep.bodyLengthPx;
  const geo = computeBlueWhaleJawGeometry(ep.gape, ep.pouchInflation);
  const { hinge, jawTip: J, navel: B, pouchCtrl: C } = geo;
  const xa = bwClamp01(xrayAlpha);
  const px = 1 / L; // one screen pixel in body units

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ep.pitchRad);
  ctx.scale(L, L);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Body silhouette with the articulated lower jaw and inflatable pouch outline
  const body = new Path2D();
  body.moveTo(-0.48, -0.008);
  body.bezierCurveTo(-0.36, -0.03, -0.2, -0.064, 0.02, -0.066);
  body.bezierCurveTo(0.2, -0.066, 0.36, -0.05, 0.5, -0.004);
  body.quadraticCurveTo(0.505, 0.004, 0.495, 0.008);
  body.lineTo(hinge.x + 0.02, 0.012);
  body.lineTo(hinge.x, hinge.y);
  body.lineTo(J.x, J.y);
  body.quadraticCurveTo(C.x, C.y, B.x, B.y);
  body.bezierCurveTo(-0.2, 0.06, -0.38, 0.03, -0.48, 0.008);
  body.closePath();

  const innerStart = { x: hinge.x - 0.01, y: 0.03 };
  const innerEnd = { x: B.x + 0.01, y: 0.045 };
  const pouchPath = new Path2D();
  pouchPath.moveTo(innerStart.x, innerStart.y);
  pouchPath.lineTo(J.x, J.y);
  pouchPath.quadraticCurveTo(C.x, C.y, B.x, B.y);
  pouchPath.lineTo(innerEnd.x, innerEnd.y);
  pouchPath.closePath();
  const stretch = bwClamp01(ep.pouchInflation);

  const flukeA = Math.sin(time * ep.flukeRate * 2.2) * 0.32;
  const flukePath = new Path2D();
  flukePath.moveTo(0.02, 0);
  flukePath.quadraticCurveTo(-0.04, -0.012, -0.1, -0.006);
  flukePath.quadraticCurveTo(-0.07, 0, -0.1, 0.008);
  flukePath.quadraticCurveTo(-0.04, 0.014, 0.02, 0);

  // ---- Exterior skin: fades to a translucent glass shell as X-Ray turns on (like the Hero Divers) ----
  ctx.save();
  ctx.globalAlpha = 1 - xa * 0.74;

  ctx.save();
  ctx.translate(-0.47, 0);
  ctx.rotate(flukeA);
  ctx.fillStyle = '#3f5c78';
  ctx.fill(flukePath);
  ctx.restore();

  const grad = ctx.createLinearGradient(0, -0.07, 0, 0.09);
  grad.addColorStop(0, '#2f4a66');
  grad.addColorStop(0.45, '#5b7a99');
  grad.addColorStop(1, '#9fb4c8');
  ctx.fillStyle = grad;
  ctx.fill(body);

  ctx.save();
  ctx.clip(body);
  ctx.fillStyle = 'rgba(203, 213, 225, 0.22)';
  for (const sp of BLUE_WHALE_SPECKLES) {
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y, sp.r * 1.6, sp.r, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (ep.roll > 0.02) {
    // Belly side turning toward the camera as the whale rolls
    ctx.fillStyle = `rgba(226, 236, 245, ${ep.roll * 0.16})`;
    ctx.fillRect(-0.5, -0.02, 1, 0.2);
  }
  ctx.restore();

  ctx.fillStyle = '#2f4a66';
  ctx.beginPath();
  ctx.moveTo(-0.27, -0.05);
  ctx.quadraticCurveTo(-0.3, -0.07, -0.325, -0.066);
  ctx.lineTo(-0.335, -0.044);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#26405a';
  ctx.beginPath();
  ctx.ellipse(0.33, -0.05, 0.022, 0.006, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Glass tint + bright cyan outline (X-Ray shell)
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha = xa;
    ctx.fillStyle = 'rgba(92, 148, 200, 0.2)';
    ctx.fill(body);
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 2 * px;
    ctx.stroke(body);
    ctx.save();
    ctx.translate(-0.47, 0);
    ctx.rotate(flukeA);
    ctx.fillStyle = 'rgba(66, 114, 158, 0.35)';
    ctx.fill(flukePath);
    ctx.stroke(flukePath);
    ctx.restore();
    ctx.restore();
  }

  // Open mouth: dark interior + baleen comb with pale fringe
  if (ep.gape > 0.02) {
    ctx.fillStyle = `rgba(26, 15, 20, ${1 - xa * 0.55})`;
    ctx.beginPath();
    ctx.moveTo(0.495, 0.008);
    ctx.lineTo(hinge.x, hinge.y);
    ctx.lineTo(J.x, J.y);
    ctx.closePath();
    ctx.fill();

    const bl = 0.012 + ep.gape * 0.03;
    ctx.lineWidth = 2.2 * px;
    for (let i = 0; i < 26; i++) {
      const f = i / 25;
      const bx = bwLerp(hinge.x + 0.025, 0.485, f);
      const len = bl * (1 - Math.abs(f - 0.4) * 0.9);
      ctx.strokeStyle = i % 2 ? '#111827' : '#374151';
      ctx.beginPath();
      ctx.moveTo(bx, 0.012);
      ctx.lineTo(bx - 0.004, 0.012 + len);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(241, 228, 200, 0.65)';
    ctx.lineWidth = 1.6 * px;
    ctx.beginPath();
    for (let i = 0; i <= 25; i++) {
      const f = i / 25;
      const bx = bwLerp(hinge.x + 0.025, 0.485, f) - 0.004;
      const by = 0.012 + bl * (1 - Math.abs(f - 0.4) * 0.9);
      if (i === 0) ctx.moveTo(bx, by);
      else ctx.lineTo(bx, by);
    }
    ctx.stroke();
  }

  // Pleated pouch: pale stretched skin, then water + krill visible inside in X-Ray, then the fan of grooves
  const skinAlpha = bwLerp(0.92, 0.22, xa);
  const pg = ctx.createLinearGradient(0, 0.02, 0, C.y);
  pg.addColorStop(0, `rgba(201, 214, 227, ${skinAlpha})`);
  pg.addColorStop(1, `rgba(241, 212, 212, ${skinAlpha})`);
  ctx.fillStyle = pg;
  ctx.fill(pouchPath);

  if (xa > 0.05 && ep.engulfProgress > 0 && stretch > 0.02) {
    ctx.save();
    ctx.clip(pouchPath);
    ctx.globalAlpha = xa;
    ctx.fillStyle = `rgba(56, 189, 248, ${0.3 * stretch})`;
    ctx.fill(pouchPath);
    const n = Math.round(110 * ep.engulfProgress * (1 - ep.filterProgress * 0.85));
    ctx.fillStyle = '#fb7185';
    for (let i = 0; i < n; i++) {
      const k = BLUE_WHALE_KRILL[i]!;
      const kx = bwLerp(innerEnd.x, J.x, 0.12 + k.th * 0.8) + Math.sin(time * 1.3 + k.ph) * 0.012;
      const ky = bwLerp(0.04, bwLerp(0.04, C.y, 0.85), k.shade) + Math.cos(time * 1.1 + k.ph) * 0.008;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 3.2 * px, 1.6 * px, Math.sin(time + k.ph), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.strokeStyle = `rgba(${xa > 0.5 ? '138, 232, 255' : '90, 110, 135'}, ${0.5 + stretch * 0.3})`;
  ctx.lineWidth = (1.5 + stretch * 0.7) * px;
  const PLEATS = 16;
  for (let i = 1; i < PLEATS; i++) {
    const k = i / PLEATS;
    const st = { x: bwLerp(innerStart.x, J.x, k), y: bwLerp(innerStart.y, J.y, k) };
    const en = { x: bwLerp(innerEnd.x, B.x, k), y: bwLerp(innerEnd.y, B.y, k) };
    const midX = (st.x + en.x) / 2;
    const midY = (st.y + en.y) / 2;
    ctx.beginPath();
    ctx.moveTo(st.x, st.y);
    ctx.quadraticCurveTo(bwLerp(midX, C.x, k), bwLerp(midY, C.y, k), en.x, en.y);
    ctx.stroke();
  }

  // ---- X-Ray internal organs ----
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha = xa;
    drawBlueWhaleOrgans(ctx, ep, geo, time, px);
    ctx.restore();
  }

  // Eye and pectoral flipper sit on top of everything
  ctx.fillStyle = '#0b1220';
  ctx.beginPath();
  ctx.arc(hinge.x - 0.008, 0, 0.0055, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(0.17, 0.05);
  ctx.rotate(0.55 - ep.roll * 1.25);
  ctx.fillStyle = xa > 0.5 ? 'rgba(92, 148, 200, 0.32)' : '#7d97b2';
  ctx.beginPath();
  ctx.ellipse(-0.045, 0, 0.05, 0.009, 0, 0, Math.PI * 2);
  ctx.fill();
  if (xa > 0.05) {
    ctx.save();
    ctx.globalAlpha = xa;
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.72)';
    ctx.lineWidth = 1.4 * px;
    ctx.stroke();
    // Subtle pentadactyl whale flipper bones (humerus + radius/ulna + phalange rays)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.58)';
    ctx.lineWidth = 1.15 * px;
    ctx.beginPath();
    ctx.moveTo(-0.004, 0);
    ctx.lineTo(-0.032, 0);
    for (const dy of [-0.0045, -0.0015, 0.0015, 0.0045]) {
      ctx.moveTo(-0.032, 0);
      ctx.lineTo(-0.082 + Math.abs(dy) * 2.5, dy);
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  ctx.restore();
}

/** Lung volume fraction from Boyle's law (V ∝ 1 / P): ~7% of surface volume at 140 m (15 atm). */
function blueWhaleLungFraction(depthM: number): number {
  return 1 / (1 + Math.max(0, depthM) / 10);
}

/** Fraction of the stomach filled with krill: rises while the baleen filters, full after the gulp. */
function blueWhaleStomachFill(ep: BlueWhaleGulpState): number {
  return ep.chapter >= 3 ? 1 : ep.filterProgress;
}

/**
 * X-Ray organs in body-length units (drawn inside the whale's transform): myoglobin muscle band,
 * spine & flexible ribs, Boyle's-law compressed lungs, the car-sized beating heart, the krill-filling
 * stomach, and the glowing jawbone (largest single bone of any animal) that swings open with the gape.
 */
function drawBlueWhaleOrgans(
  ctx: CanvasRenderingContext2D,
  ep: BlueWhaleGulpState,
  geo: ReturnType<typeof computeBlueWhaleJawGeometry>,
  time: number,
  px: number
): void {
  const lungFrac = blueWhaleLungFraction(ep.whaleDepthM);

  // 1. Myoglobin-rich swimming muscle along the back (dark crimson O₂ store)
  ctx.save();
  ctx.strokeStyle = 'rgba(159, 18, 57, 0.75)';
  ctx.lineWidth = 0.018;
  ctx.beginPath();
  ctx.moveTo(-0.43, -0.006);
  ctx.quadraticCurveTo(-0.2, -0.058, 0.08, -0.048);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.85)';
  ctx.lineWidth = 0.007;
  ctx.stroke();
  ctx.restore();

  // 1.5 Core aorta & cranial brain highlight (wires heart -> brain & spine, matching Hero Divers)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.24)';
  ctx.lineWidth = 0.011;
  ctx.beginPath();
  ctx.moveTo(0.25, -0.024);
  ctx.quadraticCurveTo(0.17, -0.005, 0.1, 0.03);
  ctx.quadraticCurveTo(-0.08, -0.018, -0.34, -0.008);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.72)';
  ctx.lineWidth = 0.004;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 130, 160, 0.82)';
  ctx.beginPath();
  ctx.ellipse(0.255, -0.025, 0.018, 0.011, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Spine & flexible ribs (ribs fold inward as the lungs compress)
  ctx.save();
  ctx.strokeStyle = 'rgba(226, 244, 255, 0.55)';
  ctx.lineWidth = 2 * px;
  ctx.setLineDash([0.012, 0.006]);
  ctx.beginPath();
  ctx.moveTo(0.24, -0.028);
  ctx.quadraticCurveTo(-0.1, -0.04, -0.46, -0.004);
  ctx.stroke();
  ctx.setLineDash([]);
  const ribFlex = (1 - lungFrac) * 0.012;
  ctx.strokeStyle = 'rgba(226, 244, 255, 0.5)';
  ctx.lineWidth = 1.6 * px;
  for (let r = 0; r < 8; r++) {
    const rx = -0.08 + r * 0.03;
    ctx.beginPath();
    ctx.moveTo(rx, -0.04);
    ctx.quadraticCurveTo(rx - 0.012, 0.004, rx + 0.004, 0.046 - ribFlex);
    ctx.stroke();
  }
  ctx.restore();

  // 3. Rigid trachea air shunt + Lungs: squeezed by pressure on the dive, full again at the surface
  const lungH = Math.max(0.006, 0.03 * Math.sqrt(lungFrac));
  const lungW = 0.085 + (1 - lungFrac) * 0.01;
  const lungY = -0.016 + (1 - lungFrac) * 0.01;
  ctx.save();
  // Segmented rigid trachea connecting blowhole passage to lungs
  ctx.strokeStyle = 'rgba(147, 230, 255, 0.68)';
  ctx.lineWidth = 3.2 * px;
  ctx.setLineDash([0.007, 0.005]);
  ctx.beginPath();
  ctx.moveTo(0.32, -0.044);
  ctx.quadraticCurveTo(0.21, -0.03, 0.095, lungY);
  ctx.stroke();
  ctx.setLineDash([]);
  const lg = ctx.createRadialGradient(0.02, lungY, 0, 0.02, lungY, lungW * 1.3);
  lg.addColorStop(0, 'rgba(255, 118, 152, 0.45)');
  lg.addColorStop(1, 'rgba(255, 118, 152, 0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.ellipse(0.02, lungY, lungW * 1.3, lungH * 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 154, 182, 0.88)';
  ctx.strokeStyle = 'rgba(255, 228, 236, 0.9)';
  ctx.lineWidth = 1.2 * px;
  ctx.beginPath();
  ctx.ellipse(0.02, lungY, lungW, lungH, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 4. Stomach filling with krill after the baleen filter
  const fill = blueWhaleStomachFill(ep);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(-0.09, 0.034, 0.05, 0.02, 0.05, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.8)';
  ctx.lineWidth = 1.3 * px;
  ctx.stroke();
  if (fill > 0.01) {
    ctx.clip();
    ctx.fillStyle = 'rgba(251, 113, 133, 0.85)';
    ctx.fillRect(-0.14, 0.054 - 0.04 * fill, 0.1, 0.04 * fill);
  }
  ctx.restore();

  // 5. Jawbone: largest single bone of any animal, glowing along the lower jaw
  ctx.save();
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.92)';
  ctx.lineWidth = 3.2 * px;
  ctx.beginPath();
  ctx.moveTo(geo.hinge.x - 0.004, geo.hinge.y + 0.004);
  ctx.quadraticCurveTo(
    (geo.hinge.x + geo.jawTip.x) / 2 + Math.sin(geo.gapeRad) * 0.01,
    (geo.hinge.y + geo.jawTip.y) / 2 + Math.cos(geo.gapeRad) * 0.008,
    geo.jawTip.x,
    geo.jawTip.y
  );
  ctx.stroke();
  // Skull / rostrum bone along the upper jaw
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.6)';
  ctx.lineWidth = 2.2 * px;
  ctx.beginPath();
  ctx.moveTo(geo.hinge.x - 0.03, -0.024);
  ctx.quadraticCurveTo(0.38, -0.03, 0.49, -0.002);
  ctx.stroke();
  ctx.restore();

  // 5.5 Muscular tongue pressing upward during Ch 3 baleen filtering
  if (ep.filterProgress > 0.02 && ep.filterProgress < 0.99) {
    const press = Math.sin(ep.filterProgress * Math.PI);
    ctx.save();
    ctx.fillStyle = `rgba(255, 146, 176, ${0.32 + press * 0.34})`;
    ctx.strokeStyle = `rgba(255, 228, 236, ${0.5 + press * 0.3})`;
    ctx.lineWidth = 1.2 * px;
    ctx.beginPath();
    ctx.ellipse(0.32, 0.046 - press * 0.016, 0.095, 0.02 + press * 0.014, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 6. Car-sized heart beating at the live bpm (pulse driven by the deterministic beat phase)
  const ph = ep.heartBeatPhase - Math.floor(ep.heartBeatPhase);
  const beat = ph < 0.14 ? Math.sin((ph / 0.14) * Math.PI) : 0;
  const hs = 0.022;
  drawIconicXrayHeart(ctx, 0.1, 0.03, hs, beat, px);
  if (ph < 0.6) {
    ctx.save();
    ctx.translate(0.1, 0.03);
    ctx.strokeStyle = `rgba(252, 165, 165, ${0.8 * (1 - ph / 0.6)})`;
    ctx.lineWidth = 1.8 * px;
    ctx.beginPath();
    ctx.arc(0, 0, hs * (1.4 + ph * 3), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  void time;
}

/**
 * Draws Hero-Diver-style X-Ray organ pills (dark rounded pill, colored border, dotted leader and
 * pinpoint dot) around the blue whale, clamped clear of the top bar and the bottom story dock.
 */
function drawBlueWhaleOrganPills(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: BlueWhaleGulpState,
  wx: number,
  wy: number,
  width: number,
  height: number,
  xrayAlpha: number
): void {
  const L = ep.bodyLengthPx;
  const P = (lx: number, ly: number): { x: number; y: number } => bwToScreen(wx, wy, L, ep.pitchRad, lx, ly);
  const geo = computeBlueWhaleJawGeometry(ep.gape, ep.pouchInflation);
  const lungPct = Math.round(blueWhaleLungFraction(ep.whaleDepthM) * 100);
  const stomachPct = Math.round(blueWhaleStomachFill(ep) * 100);
  const jawMid = { x: (geo.hinge.x + geo.jawTip.x) / 2, y: (geo.hinge.y + geo.jawTip.y) / 2 };

  const pills: Array<{ organ: { x: number; y: number }; slot: { x: number; y: number }; text: string; color: string }> = [
    { organ: P(-0.3, -0.036), slot: P(-0.42, 0.13), text: 'Myoglobin O₂ Muscles', color: '#fb7185' },
    {
      organ: P(0.02, -0.016),
      slot: P(-0.03, -0.27),
      text: `Lungs ${lungPct}%${ep.whaleDepthM > 20 ? ` • ${Math.round(ep.pressureAtm)} atm squeeze` : ''}`,
      color: '#ff9ab6',
    },
    { organ: P(0.1, 0.03), slot: P(0.24, -0.2), text: `♥ ${ep.heartBpm} bpm • Car-Sized Heart`, color: '#ff5c7c' },
    { organ: P(jawMid.x, jawMid.y), slot: P(0.62, 0.14), text: 'Jawbone • Biggest Bone on Earth', color: '#fde68a' },
    { organ: P(-0.09, 0.034), slot: P(-0.12, 0.2), text: `Stomach • Krill ${stomachPct}%`, color: '#facc15' },
  ];
  if (ep.engulfProgress > 0.02 && ep.chapter === 2) {
    const pouch = P((geo.jawTip.x + geo.navel.x) / 2, (0.04 + geo.pouchCtrl.y) / 2);
    pills.push({
      organ: pouch,
      slot: P(0.1, 0.4),
      text:
        ep.elapsed < 54
          ? `Ram Pressure Fills Pouch (No Suction!) • ${ep.engulfedWaterT} t`
          : `Pouch ${ep.engulfedWaterT} t water • ${ep.speedMps.toFixed(1)} m/s`,
      color: '#7dd3fc',
    });
  } else if (ep.chapter === 1 && ep.gape > 0.35) {
    const pouch = P((geo.jawTip.x + geo.navel.x) / 2, (0.04 + geo.pouchCtrl.y) / 2);
    pills.push({ organ: pouch, slot: P(0.1, 0.36), text: `Parachute Drag • ${ep.speedMps.toFixed(1)} m/s`, color: '#f5b942' });
  }
  if (ep.bowWave > 0.3) {
    pills.push({ organ: P(0.56, (0.008 + geo.jawTip.y) / 2), slot: P(0.7, -0.2), text: 'Bow Wave Pushes Krill Ahead', color: '#fdba74' });
  }
  if (ep.filterProgress > 0.02 && ep.filterProgress < 0.99) {
    pills.push({ organ: P(0.4, 0.02), slot: P(0.64, -0.08), text: 'Baleen & Tongue: Water Out', color: '#bae6fd' });
  }

  drawXrayOrganPills(ctx, rctx, pills, width, height, xrayAlpha, { onHero: true });
}

/**
 * Renders Episode 11: Blue Whale ("The Biggest Gulp on Earth") in the Santa Barbara Channel:
 * teal upwelling water with drifting plankton motes, a 280-krill crimson swarm that flinches and is
 * swallowed, the heroically scaled whale with ballooning pleated pouch, baleen filter jets, X-Ray
 * heart / parachute-drag / sieve overlays, the Ch 1 scale bar, and the Ch 4 surface spout.
 */
export function drawBlueWhaleGulpEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: BlueWhaleGulpState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number,
  width: number,
  height: number,
  xrayAlpha: number
): void {
  ctx.save();
  const L = ep.bodyLengthPx;
  const surfaceY = rctx.depthToY(0, cameraDepth, pxPerMeter);
  const waterTopY = Math.max(0, surfaceY);

  // 1. California Current tint: productive teal-green near the surface, deep blue at the krill layer
  const deep = bwClamp01(cameraDepth / 140);
  const tint = ctx.createLinearGradient(0, waterTopY, 0, height);
  tint.addColorStop(0, `rgba(${Math.round(bwLerp(22, 8, deep))}, ${Math.round(bwLerp(96, 54, deep))}, ${Math.round(bwLerp(100, 80, deep))}, 0.55)`);
  tint.addColorStop(1, `rgba(${Math.round(bwLerp(8, 4, deep))}, ${Math.round(bwLerp(50, 26, deep))}, ${Math.round(bwLerp(72, 44, deep))}, 0.6)`);
  ctx.fillStyle = tint;
  ctx.fillRect(0, waterTopY, width, Math.max(0, height - waterTopY));

  ctx.fillStyle = 'rgba(190, 242, 220, 0.32)';
  for (const m of BLUE_WHALE_MOTES) {
    const mx = (((m.x * width + time * 6 * m.s) % width) + width) % width;
    const my = m.y * height + Math.sin(time * 0.5 + m.x * 9) * 8;
    if (my > surfaceY + 4) ctx.fillRect(mx, my, m.s, m.s);
  }

  const wx = ep.whaleX - cameraX;
  const wy = rctx.depthToY(ep.whaleDepthM, cameraDepth, pxPerMeter);
  const mouthSx = ep.mouthX - cameraX;
  const mouthSy = rctx.depthToY(ep.mouthDepthM, cameraDepth, pxPerMeter);

  // 2. Krill swarm: shimmering cloud that flinches from the open jaw and is swallowed during engulfment
  const swarmSx = ep.swarmX - cameraX;
  const swarmSy = rctx.depthToY(ep.swarmDepthM, cameraDepth, pxPerMeter);
  const swarmR = ep.swarmRadiusPx;
  const spread = 1 + ep.swarmDispersal * 0.8;
  const sweepStartSx = ep.sweepStartX - cameraX;
  const sweepEndSx = ep.sweepEndX - cameraX;
  const apTopSy = rctx.depthToY(ep.apertureTopDepthM, cameraDepth, pxPerMeter);
  const apBotSy = rctx.depthToY(ep.apertureBottomDepthM, cameraDepth, pxPerMeter);
  const bowAnchor = bwToScreen(wx, wy, L, ep.pitchRad, 0.5, 0.02);
  const bowSx = bowAnchor.x;
  if (swarmSy > -swarmR * 2 && swarmSy < height + swarmR * 2) {
    const bright = new Path2D();
    const dark = new Path2D();
    for (let i = 0; i < BLUE_WHALE_KRILL.length; i++) {
      const k = BLUE_WHALE_KRILL[i]!;
      let kx = swarmSx + (k.ox * swarmR + Math.sin(time * k.sp + k.ph) * 10) * spread;
      let ky = swarmSy + (k.oy * swarmR + Math.cos(time * k.sp * 0.8 + k.ph) * 7) * spread;
      // Ram engulfment: krill inside the band swept by the open mouth are overtaken and scooped up
      const inBand = ky >= apTopSy - 3 && ky <= apBotSy + 3;
      if (ep.engulfProgress > 0 && inBand && kx <= sweepEndSx && kx >= sweepStartSx - L * 0.3) {
        continue;
      }
      // Bow wave: positive pressure ahead of the fast, open mouth nudges krill forward and aside
      if (ep.bowWave > 0.02) {
        const dx = kx - bowSx;
        if (dx > -6 && dx < 90) {
          const fall = (1 - Math.max(0, dx) / 90) * ep.bowWave;
          kx += fall * 26;
          if (!inBand && ky > apTopSy - 60 && ky < apBotSy + 60) {
            ky += (ky < (apTopSy + apBotSy) / 2 ? -1 : 1) * fall * 14;
          }
        }
      }
      if (ep.gape > 0.1 && ep.engulfProgress <= 0) {
        const dx = kx - mouthSx;
        const dy = ky - mouthSy;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 140) {
          kx += (dx / d) * (140 - d) * 0.25 * ep.gape;
          ky += (dy / d) * (140 - d) * 0.25 * ep.gape;
        }
      }
      const a = Math.sin(time * 2 + k.ph) * 0.6;
      const ca = Math.cos(a) * 2.4;
      const sa = Math.sin(a) * 2.4;
      const path = k.shade > 0.5 ? bright : dark;
      path.moveTo(kx - ca, ky - sa);
      path.lineTo(kx + ca, ky + sa);
    }
    const tw = 0.75 + 0.25 * Math.sin(time * 3.1);
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = `rgba(251, 113, 133, ${0.85 * tw})`;
    ctx.stroke(bright);
    ctx.strokeStyle = `rgba(244, 63, 94, ${0.8 * tw})`;
    ctx.stroke(dark);
  }

  // 3. The whale (sections 3–4 and the drag arrow follow the 2× X-Ray Inspect Zoom around the inspected point)
  const whaleInspect = beginHeroInspect(ctx, rctx);
  drawBlueWhaleBody(ctx, ep, wx, wy, time, xrayAlpha);

  // 3b. Bow wave: arcs of higher pressure pushed ahead of the open mouth (warm = positive pressure)
  if (ep.bowWave > 0.02) {
    const geoNow = computeBlueWhaleJawGeometry(ep.gape, ep.pouchInflation);
    const top = bwToScreen(wx, wy, L, ep.pitchRad, 0.495, 0.008);
    const bot = bwToScreen(wx, wy, L, ep.pitchRad, geoNow.jawTip.x, geoNow.jawTip.y);
    const cxBow = (top.x + bot.x) / 2;
    const cyBow = (top.y + bot.y) / 2;
    const half = Math.max(24, Math.abs(bot.y - top.y) / 2);
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const phase = (time * 0.9 + i / 3) % 1;
      const r = half * (0.9 + phase * 0.9);
      const a = (1 - phase) * ep.bowWave * (0.35 + xrayAlpha * 0.4);
      ctx.strokeStyle = `rgba(253, 186, 116, ${a})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(cxBow + 6 + phase * 30, cyBow, r * 0.45, r, 0, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3c. X-Ray ram pressure: arrows inside the pouch pushing OUTWARD on the pleats (no suction!)
  if (xrayAlpha > 0.05 && ep.engulfProgress > 0.03 && ep.elapsed < 54) {
    const g2 = computeBlueWhaleJawGeometry(ep.gape, ep.pouchInflation);
    const src = { x: (g2.hinge.x + g2.jawTip.x) / 2 - 0.04, y: (0.03 + g2.jawTip.y) / 2 };
    const strength = bwClamp01(ep.pouchInflation * 1.2);
    ctx.save();
    ctx.globalAlpha = xrayAlpha;
    for (let i = 0; i < 5; i++) {
      const u = 0.18 + i * 0.16;
      // Point on the pouch outline (quadratic jaw tip → control → navel)
      const qx = (1 - u) * (1 - u) * g2.jawTip.x + 2 * (1 - u) * u * g2.pouchCtrl.x + u * u * g2.navel.x;
      const qy = (1 - u) * (1 - u) * g2.jawTip.y + 2 * (1 - u) * u * g2.pouchCtrl.y + u * u * g2.navel.y;
      const from = bwToScreen(wx, wy, L, ep.pitchRad, bwLerp(src.x, qx, 0.35), bwLerp(src.y, qy, 0.35));
      const to = bwToScreen(wx, wy, L, ep.pitchRad, bwLerp(src.x, qx, 0.35 + 0.55 * strength), bwLerp(src.y, qy, 0.35 + 0.55 * strength));
      if (Math.hypot(to.x - from.x, to.y - from.y) > 8) {
        bwArrow(ctx, from.x, from.y, to.x, to.y, 'rgba(224, 242, 254, 0.9)', 2.4);
      }
    }
    ctx.restore();
  }

  // 4. Filter jets: sheets of water streaming out between the baleen while the pouch squeezes
  if (ep.filterProgress > 0.02 && ep.filterProgress < 0.99) {
    const jet = bwToScreen(wx, wy, L, ep.pitchRad, 0.4, 0.02);
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const f = (time * 1.2 + i / 16) % 1;
      const jx = jet.x + 20 + f * 130 + (i % 3) * 10;
      const jy = jet.y + 6 + (i - 8) * 3 + f * 40;
      ctx.strokeStyle = `rgba(214, 240, 255, ${(1 - f) * 0.7})`;
      ctx.beginPath();
      ctx.moveTo(jx, jy);
      ctx.lineTo(jx + 16, jy + 4);
      ctx.stroke();
    }
  }

  // Parachute drag arrow trails behind the flukes, pulling against the lunge (X-Ray)
  const drag = Math.max(ep.gape, ep.pouchInflation);
  if (xrayAlpha > 0.05 && ep.chapter >= 1 && ep.chapter <= 2 && drag > 0.35) {
    const t0 = bwToScreen(wx, wy, L, ep.pitchRad, -0.56, 0.02);
    ctx.save();
    ctx.globalAlpha = xrayAlpha;
    bwArrow(ctx, t0.x, t0.y, t0.x - 130 * drag, t0.y, 'rgba(245, 185, 66, 0.92)', 4);
    ctx.restore();
  }
  endHeroInspect(ctx, whaleInspect);

  // 5. X-Ray organ pills (same museum-diagram style as the Hero Divers)
  if (xrayAlpha > 0.05) {
    drawBlueWhaleOrganPills(ctx, rctx, ep, wx, wy, width, height, xrayAlpha);
  }

  // 6. Ch 1 scale bar: 25 m ≈ 2 school buses
  // Hidden while the whale is magnified: a 1× ruler beside a 2× whale would misstate its length.
  if (ep.chapter === 0 && ep.elapsed > 8 && heroInspectT(rctx) < 0.98) {
    const a =
      bwClamp01((ep.elapsed - 8) / 2) * (1 - bwClamp01((ep.elapsed - 20) / 2)) * (1 - heroInspectT(rctx));
    const b0 = bwToScreen(wx, wy, L, ep.pitchRad, -0.5, 0.13);
    const b1 = bwToScreen(wx, wy, L, ep.pitchRad, 0.5, 0.13);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b0.x, b0.y);
    ctx.lineTo(b1.x, b1.y);
    ctx.moveTo(b0.x, b0.y - 6);
    ctx.lineTo(b0.x, b0.y + 6);
    ctx.moveTo(b1.x, b1.y - 6);
    ctx.lineTo(b1.x, b1.y + 6);
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '700 13px "Outfit", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('25 m  ≈  2 school buses', (b0.x + b1.x) / 2, (b0.y + b1.y) / 2 + 22);
    ctx.restore();
  }

  // 7. Ch 4 surface spout (~9 m column of mist): shaded column + billowing puffs so it reads against bright sky
  if (ep.spoutAlpha > 0.01) {
    const bh = bwToScreen(wx, wy, L, ep.pitchRad, 0.33, -0.06);
    const s = ep.spoutAlpha;
    const colH = 9 * pxPerMeter * 2.2 * s;
    const top = surfaceY - colH;
    ctx.save();
    const sp = ctx.createLinearGradient(0, surfaceY, 0, top);
    sp.addColorStop(0, 'rgba(241, 245, 249, 0.95)');
    sp.addColorStop(1, 'rgba(203, 213, 225, 0.35)');
    ctx.fillStyle = sp;
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bh.x - 6, surfaceY);
    ctx.quadraticCurveTo(bh.x - 26 * s, (surfaceY + top) / 2, bh.x - 20 * s, top + 8);
    ctx.lineTo(bh.x + 20 * s, top + 8);
    ctx.quadraticCurveTo(bh.x + 26 * s, (surfaceY + top) / 2, bh.x + 6, surfaceY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2 + time * 0.6;
      const r = (12 + (i % 3) * 5) * (0.6 + s * 0.6);
      const px = bh.x + Math.cos(ang) * 22 * s;
      const py = top + Math.sin(ang) * 10 * s - 4;
      const mist = ctx.createRadialGradient(px, py, r * 0.15, px, py, r * 1.4);
      mist.addColorStop(0, `rgba(248, 250, 252, ${0.7 + s * 0.25})`);
      mist.addColorStop(0.6, `rgba(203, 213, 225, ${0.35 + s * 0.2})`);
      mist.addColorStop(1, 'rgba(203, 213, 225, 0)');
      ctx.fillStyle = mist;
      ctx.beginPath();
      ctx.arc(px, py, r * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 8. Hover halos for the 4 clickable features
  if (hoveredTarget?.kind === 'episode_feature') {
    ctx.save();
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    const haloInspect = hoveredTarget.featureId !== 'bluewhale_krill' && beginHeroInspect(ctx, rctx, false);
    ctx.beginPath();
    if (hoveredTarget.featureId === 'bluewhale_pouch') {
      ctx.arc(ep.pouchX - cameraX, rctx.depthToY(ep.pouchDepthM, cameraDepth, pxPerMeter), Math.max(46, L * 0.12), 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'bluewhale_baleen') {
      ctx.arc(ep.baleenX - cameraX, rctx.depthToY(ep.baleenDepthM, cameraDepth, pxPerMeter), 40, 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'bluewhale_krill') {
      ctx.arc(swarmSx, swarmSy, swarmR * spread, 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'bluewhale_heart') {
      ctx.arc(ep.heartX - cameraX, rctx.depthToY(ep.heartDepthM, cameraDepth, pxPerMeter), 34, 0, Math.PI * 2);
    }
    ctx.stroke();
    endHeroInspect(ctx, haloInspect);
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 12. Galápagos Marine Iguana — "The Sun-Powered Cold-Current Diver"
// Fixed split-waterline close-up: sky, sun & Fernandina's volcano above; black lava shore, emerald
// Cromwell Current, red algae garden and the iguana below. Scene depths are real metres drawn at
// `ep.scenePxPerM`, with the waterline at the global camera's surface line.
// ---------------------------------------------------------------------------

function igHash(i: number, k: number): number {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
}
function igLerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
function igClamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

const IG_THERMAL_STOPS: readonly (readonly [number, readonly [number, number, number]])[] = [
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
function igThermal(tempC: number, alpha = 1): string {
  const [r, g, b] = iguanaThermalRgb(tempC);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const IG_STREAKS = Array.from({ length: 34 }, (_, i) => ({ x: igHash(i, 1), y: igHash(i, 2), s: 0.5 + igHash(i, 3), l: 60 + igHash(i, 4) * 90 }));
const IG_MOTES = Array.from({ length: 80 }, (_, i) => ({ x: igHash(i, 5), y: igHash(i, 6), s: 0.6 + igHash(i, 7) * 1.4 }));
const IG_TUFTS = Array.from({ length: 46 }, (_, i) => ({
  xf: 0.65 + igHash(i, 8) * 0.22,
  h: 0.35 + igHash(i, 9) * 0.55,
  ph: igHash(i, 10) * 6.28,
  red: igHash(i, 11) > 0.25,
  hue: igHash(i, 12),
  order: igHash(i, 13),
}));
const IG_SPRAY = Array.from({ length: 56 }, (_, i) => ({ v: 110 + igHash(i, 14) * 230, up: 30 + igHash(i, 15) * 130, s: 1.2 + igHash(i, 16) * 2.2, d: igHash(i, 17) * 0.25 }));
const IG_MOTTLE = Array.from({ length: 22 }, (_, i) => ({ x: -0.2 + igHash(i, 18) * 0.38, y: -0.05 + igHash(i, 19) * 0.09, r: 0.01 + igHash(i, 20) * 0.018, red: igHash(i, 21) > 0.5 }));
const IG_CRUST = Array.from({ length: 16 }, (_, i) => ({ x: igHash(i, 22) * 0.12, y: -0.06 + igHash(i, 23) * 0.02, r: 0.004 + igHash(i, 24) * 0.005 }));
const IG_ENCRUST = Array.from({ length: 70 }, (_, i) => ({ xf: 0.455 + igHash(i, 70) * 0.54, dy: 3 + igHash(i, 71) * 10, r: 1.5 + igHash(i, 72) * 2.5 }));
const IG_ENCRUST_COLORS = ['rgba(244, 114, 182, 0.55)', 'rgba(250, 204, 21, 0.4)', 'rgba(167, 139, 250, 0.45)', 'rgba(255, 255, 255, 0.25)'];
const IG_BACK: readonly { x: number; y: number }[] = [
  { x: 0.19, y: -0.04 },
  { x: 0.1, y: -0.07 },
  { x: -0.12, y: -0.065 },
  { x: -0.22, y: -0.035 },
];

function igCubic(u: number): { x: number; y: number } {
  const P = IG_BACK;
  const m = 1 - u;
  const a = m * m * m;
  const b = 3 * m * m * u;
  const c = 3 * m * u * u;
  const d = u * u * u;
  return { x: a * P[0]!.x + b * P[1]!.x + c * P[2]!.x + d * P[3]!.x, y: a * P[0]!.y + b * P[1]!.y + c * P[2]!.y + d * P[3]!.y };
}

interface IgLegPose {
  knee: { dx: number; dy: number };
  foot: { dx: number; dy: number };
  clawA: number;
}

function igLegPose(pose: IguanaColdDiveState['pose'], front: boolean, time: number, far: boolean): IgLegPose {
  const side = front ? 1 : -1;
  const ph = time * 7 + (front ? 0 : Math.PI) + (far ? Math.PI : 0);
  if (pose === 'swim') return { knee: { dx: -0.04, dy: 0.022 }, foot: { dx: -0.09, dy: 0.028 }, clawA: Math.PI };
  if (pose === 'walk') {
    const sw = Math.sin(ph) * 0.04;
    const lift = Math.max(0, Math.cos(ph)) * 0.016;
    return { knee: { dx: side * 0.02 + sw * 0.5, dy: 0.028 - lift * 0.5 }, foot: { dx: side * 0.03 + sw, dy: 0.058 - lift }, clawA: 0 };
  }
  if (pose === 'grip') {
    return {
      knee: { dx: side * 0.035 + (front ? 0.01 : 0), dy: 0.03 },
      foot: { dx: side * 0.06 + (front ? 0.015 : 0), dy: 0.054 },
      clawA: 0.5,
    };
  }
  return { knee: { dx: side * 0.035, dy: 0.032 }, foot: { dx: side * 0.055, dy: 0.048 }, clawA: 0 };
}

function igDrawLeg(
  ctx: CanvasRenderingContext2D,
  hip: { x: number; y: number },
  lp: IgLegPose,
  color: string,
  clawColor: string,
  xrayAlpha = 0,
  px = 0.004
): void {
  const k = { x: hip.x + lp.knee.dx, y: hip.y + lp.knee.dy };
  const f = { x: hip.x + lp.foot.dx, y: hip.y + lp.foot.dy };
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.026;
  ctx.beginPath();
  ctx.moveTo(hip.x, hip.y);
  ctx.lineTo(k.x, k.y);
  ctx.stroke();
  ctx.lineWidth = 0.02;
  ctx.beginPath();
  ctx.moveTo(k.x, k.y);
  ctx.lineTo(f.x, f.y);
  ctx.stroke();
  if (xrayAlpha > 0.04) {
    ctx.save();
    ctx.globalAlpha *= xrayAlpha;
    // Translucent cyan radiographic outline + pale ice-white limb bones (femur/humerus + tibia/radius)
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.65)';
    ctx.lineWidth = 1.3 * px;
    ctx.beginPath();
    ctx.moveTo(hip.x, hip.y);
    ctx.lineTo(k.x, k.y);
    ctx.lineTo(f.x, f.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.72)';
    ctx.lineWidth = 2.6 * px;
    ctx.beginPath();
    ctx.moveTo(hip.x, hip.y);
    ctx.lineTo(k.x, k.y);
    ctx.lineTo(f.x, f.y);
    ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = clawColor;
  ctx.lineWidth = 0.004;
  for (let i = 0; i < 4; i++) {
    const ang = lp.clawA + (i - 1.5) * 0.22;
    const ex = f.x + Math.cos(ang) * 0.03;
    const ey = f.y + Math.sin(ang) * 0.012 + 0.004;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.quadraticCurveTo((f.x + ex) / 2, f.y + 0.012, ex, ey + 0.006);
    ctx.stroke();
  }
}

/**
 * Draws the articulated marine iguana in body-length units (facing +x).
 * When `xrayAlpha > 0.02`, smoothly fades the charcoal skin into a Hero-Diver-style translucent cyan
 * glass shell with a subtle inner thermal wash, full reptilian skeleton, vasoconstricting vessels
 * (warm crimson ↔ icy blue), lungs & trachea, iconic beating heart, brain, stomach, and salt gland.
 */
function igDrawIguana(
  ctx: CanvasRenderingContext2D,
  ep: IguanaColdDiveState,
  sx: number,
  sy: number,
  xrayAlpha: number,
  time: number
): void {
  const T = ep.bodyTempC;
  const L = ep.bodyLengthPx;
  const px = 1 / Math.max(1, L);
  const xa = igClamp01(xrayAlpha);
  const skinT = ep.submerged ? T - 2.8 : ep.warming ? T + 1.6 : T;
  const vaso = ep.submerged ? 0.15 : ep.warming ? 1 : 0.6;
  const swimming = ep.pose === 'swim';
  const tailAmp = swimming ? 1 : 0.15;
  const tailPh = time * 7;
  const rim = 'rgba(205, 255, 240, 0.3)';
  const skinFade = 1 - xa * 0.74;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ep.pitchRad);
  ctx.scale(ep.dirScale * L, L);
  ctx.lineJoin = 'round';

  const limbColor = (far: boolean): string =>
    xa > 0.02
      ? `rgba(${far ? '42, 74, 110' : '64, 108, 152'}, ${igLerp(1, far ? 0.26 : 0.36, xa)})`
      : far
        ? '#15181b'
        : '#2b3036';
  const clawColor = xa > 0.3 ? 'rgba(226, 244, 255, 0.72)' : '#d6d3d1';
  const FRONT_HIP = { x: 0.11, y: 0.048 };
  const HIND_HIP = { x: -0.13, y: 0.048 };

  // Far-side legs (behind the body)
  igDrawLeg(ctx, { x: FRONT_HIP.x - 0.012, y: FRONT_HIP.y - 0.006 }, igLegPose(ep.pose, true, time, true), limbColor(true), clawColor, xa * 0.65, px);
  igDrawLeg(ctx, { x: HIND_HIP.x - 0.012, y: HIND_HIP.y - 0.006 }, igLegPose(ep.pose, false, time, true), limbColor(true), clawColor, xa * 0.65, px);

  // Tail: a tall, laterally flattened paddle. Its side-to-side sweep is seen from the side as
  // foreshortening + shading, not an up-down wave (that would be whale-style motion).
  const sweep = Math.sin(tailPh);
  const foreshorten = 1 - 0.14 * tailAmp * sweep * sweep;
  const N = 16;
  const top: { x: number; y: number }[] = [];
  const bot: { x: number; y: number }[] = [];
  for (let i = 0; i <= N; i++) {
    const f = i / N;
    const x = -0.2 - 0.46 * f * foreshorten;
    const y = 0.004 * f * tailAmp * Math.sin(tailPh * 2 - f * 4) + 0.01 * f * (swimming ? 0 : 1);
    const hh = 0.032 * (1 - f) + 0.004;
    top.push({ x, y: y - hh });
    bot.push({ x, y: y + hh * 0.9 });
  }
  const tail = new Path2D();
  tail.moveTo(top[0]!.x, top[0]!.y);
  for (const p of top) tail.lineTo(p.x, p.y);
  for (let i = bot.length - 1; i >= 0; i--) tail.lineTo(bot[i]!.x, bot[i]!.y);
  tail.closePath();

  // Natural tail skin (fades cleanly under X-Ray)
  ctx.save();
  ctx.globalAlpha *= skinFade;
  ctx.fillStyle = '#22262b';
  ctx.fill(tail);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.004;
  ctx.stroke(tail);
  if (swimming) {
    ctx.fillStyle = `rgba(0, 0, 0, ${0.25 * Math.abs(sweep)})`;
    ctx.fill(tail);
  }
  ctx.fillStyle = '#1a1d21';
  for (let i = 1; i < N - 2; i++) {
    const p = top[i]!;
    const h = 0.012 * (1 - i / N);
    ctx.beginPath();
    ctx.moveTo(p.x + 0.008, p.y + 0.002);
    ctx.lineTo(p.x - 0.006, p.y - h);
    ctx.lineTo(p.x - 0.012, p.y + 0.002);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Radiographic glass shell + articulated caudal vertebrae along the swimming tail
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.fillStyle = 'rgba(68, 118, 168, 0.24)';
    ctx.fill(tail);
    ctx.fillStyle = igThermal(skinT - 1.5, 0.16);
    ctx.fill(tail);
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.72)';
    ctx.lineWidth = 1.7 * px;
    ctx.stroke(tail);
    // Articulated caudal spine bending live with the tail
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.62)';
    ctx.lineWidth = 2.1 * px;
    ctx.setLineDash([0.014, 0.007]);
    ctx.beginPath();
    for (let i = 0; i <= N - 1; i++) {
      const mx = (top[i]!.x + bot[i]!.x) * 0.5;
      const my = (top[i]!.y + bot[i]!.y) * 0.5;
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  if (swimming) {
    const tip = top[N]!;
    ctx.lineWidth = 0.003;
    for (let k = 0; k < 6; k++) {
      const age = (time * 1.4 + k / 6) % 1;
      const side = k % 2 ? 1 : -1;
      ctx.strokeStyle = `rgba(220, 255, 245, ${(1 - age) * 0.35})`;
      ctx.beginPath();
      ctx.arc(tip.x - 0.02 - age * 0.22, tip.y + 0.02 + side * 0.035 * age, 0.008 + age * 0.025, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Torso (stocky; pressed flatter while basking)
  const flat = ep.pose === 'bask' ? 0.85 : 1;
  ctx.save();
  ctx.scale(1, flat * 1.3);
  const body = new Path2D();
  body.moveTo(IG_BACK[0]!.x, IG_BACK[0]!.y);
  body.bezierCurveTo(IG_BACK[1]!.x, IG_BACK[1]!.y, IG_BACK[2]!.x, IG_BACK[2]!.y, IG_BACK[3]!.x, IG_BACK[3]!.y);
  body.lineTo(-0.22, 0.035);
  body.bezierCurveTo(-0.1, 0.065, 0.1, 0.07, 0.19, 0.035);
  body.closePath();

  // Natural torso skin (fades into glass under X-Ray)
  ctx.save();
  ctx.globalAlpha *= skinFade;
  const gr = ctx.createLinearGradient(0, -0.07, 0, 0.07);
  gr.addColorStop(0, '#1a1d21');
  gr.addColorStop(0.6, '#262b31');
  gr.addColorStop(1, '#3b4148');
  ctx.fillStyle = gr;
  ctx.fill(body);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.004;
  ctx.stroke(body);
  ctx.save();
  ctx.clip(body);
  for (const m of IG_MOTTLE) {
    ctx.fillStyle = m.red ? 'rgba(160, 64, 40, 0.38)' : 'rgba(58, 128, 104, 0.3)';
    ctx.beginPath();
    ctx.ellipse(m.x, m.y, m.r * 1.6, m.r, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#16191c';
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    const p = igCubic(u);
    const h = 0.026 * (1 - u * 0.55);
    ctx.beginPath();
    ctx.moveTo(p.x + 0.009, p.y + 0.004);
    ctx.lineTo(p.x - 0.004, p.y - h);
    ctx.lineTo(p.x - 0.011, p.y + 0.004);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Radiographic X-Ray Torso: cyan glass shell, low-alpha thermal wash, skeleton, vessels, lungs, stomach & heart
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;

    // Layer 1: Translucent cyan glass shell + subtle inner thermal wash (never opaque FLIR)
    ctx.fillStyle = 'rgba(72, 126, 178, 0.22)';
    ctx.fill(body);
    const innerTherm = ctx.createRadialGradient(0.02, 0.005, 0.01, 0, 0, 0.24);
    innerTherm.addColorStop(0, igThermal(T + 0.5, 0.26));
    innerTherm.addColorStop(1, igThermal(skinT, 0.12));
    ctx.fillStyle = innerTherm;
    ctx.fill(body);
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 1.9 * px;
    ctx.stroke(body);

    // Subtle radiographic crest outline
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.36)';
    ctx.lineWidth = 1.1 * px;
    for (let i = 0; i <= 16; i += 2) {
      const u = i / 16;
      const p = igCubic(u);
      const h = 0.024 * (1 - u * 0.55);
      ctx.beginPath();
      ctx.moveTo(p.x + 0.007, p.y + 0.002);
      ctx.lineTo(p.x - 0.004, p.y - h);
      ctx.lineTo(p.x - 0.009, p.y + 0.002);
      ctx.stroke();
    }

    // Layer 3: Articulated thoracic spine & 6 curved reptilian ribs
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.62)';
    ctx.lineWidth = 2.1 * px;
    ctx.setLineDash([0.014, 0.006]);
    ctx.beginPath();
    ctx.moveTo(0.18, -0.014);
    ctx.quadraticCurveTo(0.0, -0.044, -0.21, -0.008);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = 'rgba(226, 244, 255, 0.52)';
    ctx.lineWidth = 1.45 * px;
    for (let r = 0; r < 6; r++) {
      const rx = -0.095 + r * 0.036;
      ctx.beginPath();
      ctx.moveTo(rx, -0.038 + Math.abs(r - 2.5) * 0.002);
      ctx.quadraticCurveTo(rx - 0.014, 0.004, rx + 0.006, 0.044);
      ctx.stroke();
    }

    // Layer 4a: Peripheral Vasoconstricting Vessels (Elephant-Seal grammar: warm crimson ↔ icy blue!)
    const heart = { x: 0.088, y: 0.014 };
    const periphR = Math.round(igLerp(76, 239, vaso));
    const periphG = Math.round(igLerp(175, 68, vaso));
    const periphB = Math.round(igLerp(255, 98, vaso));
    ctx.strokeStyle = `rgba(${periphR}, ${periphG}, ${periphB}, ${0.55 + 0.35 * vaso})`;
    ctx.lineWidth = (1.35 + 1.85 * vaso) * px;
    for (const end of [
      FRONT_HIP,
      HIND_HIP,
      { x: -0.21, y: 0.005 },
      { x: -0.01, y: -0.05 },
      { x: -0.1, y: 0.048 },
    ]) {
      ctx.beginPath();
      ctx.moveTo(heart.x, heart.y);
      ctx.quadraticCurveTo((heart.x + end.x) / 2, (heart.y + end.y) / 2 - 0.016, end.x, end.y);
      ctx.stroke();
    }

    // Layer 4b: Core Aorta (Heart -> Brain & Viscera stays vivid warm crimson)
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.28)';
    ctx.lineWidth = 5.5 * px;
    ctx.beginPath();
    ctx.moveTo(0.185, -0.014);
    ctx.quadraticCurveTo(0.13, -0.002, heart.x, heart.y);
    ctx.quadraticCurveTo(0.0, 0.004, -0.1, 0.012);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.9)';
    ctx.lineWidth = 2.4 * px;
    ctx.stroke();

    // Layer 4c: Segmented Trachea + Paired Reptilian Sac-Like Lungs
    const breathPulse = ep.submerged ? 0 : Math.sin(time * 2.6) * 0.003;
    const lungScale = ep.submerged ? 0.84 : 1;
    ctx.strokeStyle = 'rgba(147, 230, 255, 0.72)';
    ctx.lineWidth = 2.2 * px;
    ctx.setLineDash([0.007, 0.005]);
    ctx.beginPath();
    ctx.moveTo(0.185, -0.008);
    ctx.quadraticCurveTo(0.12, -0.014, 0.045, -0.018);
    ctx.stroke();
    ctx.setLineDash([]);

    const lw = 0.056 * lungScale;
    const lh = (0.02 + breathPulse) * lungScale;
    const lungGlow = ctx.createRadialGradient(0.01, -0.018, 0, 0.01, -0.018, lw * 1.4);
    lungGlow.addColorStop(0, 'rgba(255, 118, 152, 0.42)');
    lungGlow.addColorStop(1, 'rgba(255, 118, 152, 0)');
    ctx.fillStyle = lungGlow;
    ctx.beginPath();
    ctx.ellipse(0.01, -0.018, lw * 1.4, lh * 1.9, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 154, 182, 0.82)';
    ctx.strokeStyle = 'rgba(255, 228, 236, 0.9)';
    ctx.lineWidth = 1.15 * px;
    ctx.beginPath();
    ctx.ellipse(0.01, -0.018, lw, lh, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Layer 4d: Algae-filling stomach
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(-0.06, 0.022, 0.056, 0.022, 0.05, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(74, 222, 128, ${0.14 + ep.grazeProgress * 0.42})`;
    ctx.fill();
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.85)';
    ctx.lineWidth = 1.2 * px;
    ctx.stroke();
    if (ep.grazeProgress > 0.02) {
      ctx.clip();
      ctx.fillStyle = `rgba(248, 113, 113, ${0.4 + ep.grazeProgress * 0.5})`;
      for (let i = 0; i < Math.round(ep.grazeProgress * 14); i++) {
        ctx.fillRect(-0.11 + igHash(i, 30) * 0.1, 0.005 + igHash(i, 31) * 0.03, 0.008, 0.004);
      }
    }
    ctx.restore();

    // Layer 4e: Iconic Beating Heart (matching Hero Divers & Blue Whale)
    const beatFrac = ep.heartBeatPhase - Math.floor(ep.heartBeatPhase);
    const beat = beatFrac < 0.15 ? Math.sin((beatFrac / 0.15) * Math.PI) : 0;
    drawIconicXrayHeart(ctx, heart.x, heart.y, 0.017, beat, px);

    ctx.restore();
  }
  ctx.restore();

  // Near-side legs (in front of the body)
  igDrawLeg(ctx, FRONT_HIP, igLegPose(ep.pose, true, time, false), limbColor(false), clawColor, xa, px);
  igDrawLeg(ctx, HIND_HIP, igLegPose(ep.pose, false, time, false), limbColor(false), clawColor, xa, px);

  // Head (pivots at the neck): blunt snout, conical tubercles, salt crust
  ctx.save();
  ctx.translate(0.18, 0);
  ctx.rotate(ep.headTilt);
  ctx.scale(1.2, 1.25);
  const head = new Path2D();
  head.moveTo(-0.02, -0.045);
  head.bezierCurveTo(0.04, -0.068, 0.1, -0.062, 0.135, -0.032);
  head.quadraticCurveTo(0.158, -0.006, 0.14, 0.012);
  head.lineTo(0.03, 0.022);
  head.quadraticCurveTo(0, 0.05, -0.03, 0.04);
  head.closePath();

  // Natural head skin (fades under X-Ray)
  ctx.save();
  ctx.globalAlpha *= skinFade;
  ctx.fillStyle = '#272c32';
  ctx.fill(head);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.004;
  ctx.stroke(head);
  ctx.save();
  ctx.translate(0.03, 0.02);
  ctx.rotate(ep.jawOpen);
  ctx.fillStyle = '#30363d';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0.105, -0.006);
  ctx.quadraticCurveTo(0.11, 0.008, 0.095, 0.012);
  ctx.quadraticCurveTo(0.04, 0.022, 0, 0.018);
  ctx.closePath();
  ctx.fill();
  if (ep.jawOpen > 0.05) {
    ctx.fillStyle = '#f5f5f4';
    for (let i = 0; i < 6; i++) ctx.fillRect(0.05 + i * 0.009, -0.006, 0.004, 0.005);
  }
  ctx.restore();
  ctx.fillStyle = '#5b6168';
  for (let i = 0; i < 9; i++) {
    const x = 0.01 + i * 0.013;
    const y = -0.058 + Math.abs(i - 4) * 0.002 + (i > 6 ? (i - 6) * 0.006 : 0);
    ctx.beginPath();
    ctx.arc(x, y, 0.006, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Radiographic glass head + skull/jawbone + brain + nasal salt gland
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.fillStyle = 'rgba(72, 126, 178, 0.24)';
    ctx.fill(head);
    ctx.fillStyle = igThermal(T, 0.16);
    ctx.fill(head);
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 1.6 * px;
    ctx.stroke(head);

    // Cranial skull outline
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.68)';
    ctx.lineWidth = 1.5 * px;
    ctx.beginPath();
    ctx.moveTo(0.0, -0.032);
    ctx.quadraticCurveTo(0.065, -0.052, 0.132, -0.012);
    ctx.lineTo(0.035, 0.012);
    ctx.stroke();

    // Articulated lower jawbone
    ctx.save();
    ctx.translate(0.03, 0.02);
    ctx.rotate(ep.jawOpen);
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.75)';
    ctx.lineWidth = 1.8 * px;
    ctx.beginPath();
    ctx.moveTo(0.002, 0.008);
    ctx.lineTo(0.098, 0.002);
    ctx.stroke();
    ctx.restore();

    // Brain highlight
    ctx.fillStyle = 'rgba(255, 130, 160, 0.85)';
    ctx.beginPath();
    ctx.ellipse(0.038, -0.026, 0.022, 0.013, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Nasal salt gland (fills bright icy-white with cyan halo as seaweed salt builds)
    const sgGlow = ctx.createRadialGradient(0.105, -0.022, 0, 0.105, -0.022, 0.03);
    sgGlow.addColorStop(0, `rgba(56, 232, 255, ${0.28 + ep.saltGland * 0.45})`);
    sgGlow.addColorStop(1, 'rgba(56, 232, 255, 0)');
    ctx.fillStyle = sgGlow;
    ctx.beginPath();
    ctx.arc(0.105, -0.022, 0.03, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(248, 250, 252, ${0.22 + ep.saltGland * 0.75})`;
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.92)';
    ctx.lineWidth = 1.4 * px;
    ctx.beginPath();
    ctx.ellipse(0.105, -0.022, 0.018, 0.011, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Salt crust, eye, and nostril sit cleanly on top
  ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
  for (let i = 0; i < Math.round(IG_CRUST.length * ep.saltCrust); i++) {
    const c = IG_CRUST[i]!;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e7c86a';
  ctx.beginPath();
  ctx.arc(0.075, -0.026, 0.009, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0b0b0c';
  ctx.beginPath();
  ctx.arc(0.076, -0.026, 0.005, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0.128, -0.02, 0.004, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function igArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, w: number): void {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(a - 0.45) * 9, y2 - Math.sin(a - 0.45) * 9);
  ctx.lineTo(x2 - Math.cos(a + 0.45) * 9, y2 - Math.sin(a + 0.45) * 9);
  ctx.closePath();
  ctx.fill();
}

function igDrawCrab(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, i: number): void {
  const sx = x + Math.sin(time * 0.6 + i * 2) * 14;
  ctx.save();
  ctx.translate(sx, y - 4);
  ctx.strokeStyle = '#ea580c';
  ctx.lineWidth = 1.4;
  for (let k = -2; k <= 2; k++) {
    if (!k) continue;
    const kick = Math.sin(time * 9 + k) * 1.2;
    ctx.beginPath();
    ctx.moveTo(k * 2, 1);
    ctx.lineTo(k * 5, 5 + kick);
    ctx.stroke();
  }
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.ellipse(0, -1, 4, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.arc(-7, -3, 2, 0, Math.PI * 2);
  ctx.arc(7, -3, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Iguana body-local point → screen (ignores head tilt; good for labels, halos and the sneeze origin). */
function igLocalToScreen(ep: IguanaColdDiveState, sx: number, sy: number, lx: number, ly: number): { x: number; y: number } {
  const L = ep.bodyLengthPx;
  const x = ep.dirScale * lx * L;
  const y = ly * L;
  const c = Math.cos(ep.pitchRad);
  const s = Math.sin(ep.pitchRad);
  return { x: sx + x * c - y * s, y: sy + x * s + y * c };
}

/**
 * Episode 12 full-frame renderer (dedicated pipeline: draws its own sky, shore and water).
 * `xrayAlpha` crossfades the thermal camera over the natural iguana.
 */
export function drawIguanaColdDiveEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: IguanaColdDiveState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number,
  width: number,
  height: number,
  xrayAlpha: number
): void {
  // Storyboard clock (Ch 4 stretched to fit its narration; see EPISODE_STORY_CLOCKS)
  const t = ep.storyTimeSec;
  const W = ep.sceneWidthPx;
  const PXM = ep.scenePxPerM;
  const L = ep.bodyLengthPx;
  const surfaceY = rctx.depthToY(0, cameraDepth, pxPerMeter);
  const sceneY = (depthM: number): number => surfaceY + depthM * PXM;
  const sceneX = (xf: number): number => xf * W - cameraX;
  const groundY = (xf: number): number => sceneY(computeIguanaGroundDepthM(xf));
  const shoreX = sceneX(IGUANA_SHORE_XF);

  ctx.save();

  // 1. Sky, sun and Fernandina's shield volcano
  const sky = ctx.createLinearGradient(0, 0, 0, Math.max(1, surfaceY));
  sky.addColorStop(0, '#6fb8df');
  sky.addColorStop(1, '#e3f3ee');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, surfaceY);
  const sunX = width * 0.52;
  const sunY = height * 0.08;
  const sun = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, height * 0.22);
  sun.addColorStop(0, 'rgba(255, 252, 220, 1)');
  sun.addColorStop(0.15, 'rgba(255, 236, 160, 0.7)');
  sun.addColorStop(1, 'rgba(255, 236, 160, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, width, surfaceY);
  ctx.fillStyle = 'rgba(96, 100, 124, 0.55)';
  ctx.beginPath();
  ctx.moveTo(width * 0.48, surfaceY);
  ctx.quadraticCurveTo(width * 0.68, surfaceY - height * 0.1, width * 0.76, surfaceY - height * 0.125);
  ctx.lineTo(width * 0.82, surfaceY - height * 0.122);
  ctx.quadraticCurveTo(width * 0.92, surfaceY - height * 0.08, width, surfaceY - height * 0.05);
  ctx.lineTo(width, surfaceY);
  ctx.closePath();
  ctx.fill();

  // 2. Emerald cold-current water column, sun shafts, current streaks and plankton motes
  const wg = ctx.createLinearGradient(0, surfaceY, 0, height);
  wg.addColorStop(0, '#16907f');
  wg.addColorStop(0.45, '#0c5a52');
  wg.addColorStop(1, '#05302d');
  ctx.fillStyle = wg;
  ctx.fillRect(0, surfaceY, width, height - surfaceY);
  for (let i = 0; i < 6; i++) {
    const sx = width * (0.38 + i * 0.12) + Math.sin(time * 0.3 + i) * 24;
    const sg = ctx.createLinearGradient(sx, surfaceY, sx + 60, height);
    sg.addColorStop(0, 'rgba(210, 255, 230, 0.16)');
    sg.addColorStop(1, 'rgba(210, 255, 230, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(sx - 20, surfaceY);
    ctx.lineTo(sx + 20, surfaceY);
    ctx.lineTo(sx + 100, height);
    ctx.lineTo(sx - 36, height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(200, 255, 245, 0.07)';
  const span = width + 300;
  for (const st of IG_STREAKS) {
    const x = (((st.x * span - time * 22 * st.s) % span) + span) % span - 150;
    const y = surfaceY + 10 + st.y * (height - surfaceY - 20);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + st.l / 2, y - 3, x + st.l, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(200, 250, 220, 0.3)';
  for (const m of IG_MOTES) {
    const mx = (((m.x * width - time * 8 * m.s) % width) + width) % width;
    const my = surfaceY + m.y * (height - surfaceY) + Math.sin(time * 0.6 + m.x * 9) * 6;
    ctx.fillRect(mx, my, m.s, m.s);
  }

  // 3. Black lava shore above water, green-tinted rocky slope below
  const rock = new Path2D();
  rock.moveTo(0, height);
  for (let x = 0; x <= width + 6; x += 6) {
    const jag = (igHash(Math.floor((x + cameraX) / 6), 40) - 0.5) * 5;
    rock.lineTo(x, groundY((x + cameraX) / W) + jag);
  }
  rock.lineTo(width, height);
  rock.closePath();
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, surfaceY);
  ctx.clip();
  const lg = ctx.createLinearGradient(0, sceneY(-1.8), 0, surfaceY);
  lg.addColorStop(0, '#24272c');
  lg.addColorStop(1, '#0b0c0e');
  ctx.fillStyle = lg;
  ctx.fill(rock);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke(rock);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, surfaceY, width, height - surfaceY);
  ctx.clip();
  const rg = ctx.createLinearGradient(0, surfaceY, 0, height);
  rg.addColorStop(0, '#1f3f3a');
  rg.addColorStop(1, '#0b1d1b');
  ctx.fillStyle = rg;
  ctx.fill(rock);
  ctx.restore();
  IG_ENCRUST.forEach((e, i) => {
    ctx.fillStyle = IG_ENCRUST_COLORS[i % IG_ENCRUST_COLORS.length]!;
    ctx.beginPath();
    ctx.arc(sceneX(e.xf), groundY(e.xf) + e.dy, e.r, 0, Math.PI * 2);
    ctx.fill();
  });
  igDrawCrab(ctx, sceneX(0.22), groundY(0.22), time, 0);
  igDrawCrab(ctx, sceneX(0.4), groundY(0.4), time, 1);

  // 4. Red algae garden (tufts in the grazed zone shrink as he eats)
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  for (const tf of IG_TUFTS) {
    const bx = sceneX(tf.xf);
    const by = groundY(tf.xf);
    const eaten = tf.xf < 0.77 && tf.order < ep.grazeProgress;
    const h = tf.h * PXM * 0.9 * (eaten ? 0.22 : 1);
    const bend = Math.sin(time * 0.9 + tf.ph) * 0.35 + Math.sin((t - 40) * 0.9) * 0.2;
    ctx.strokeStyle = tf.red ? (tf.hue > 0.5 ? '#dc2626' : '#be123c') : '#22c55e';
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(bx + k * 3, by);
      ctx.quadraticCurveTo(bx + k * 6 + bend * h * 0.4, by - h * 0.5, bx + k * 4 + bend * h, by - h);
      ctx.stroke();
    }
  }

  // 5. Iguana (+ thermal X-Ray crossfade and heat-flow arrows), magnified under the 2× X-Ray Inspect Zoom
  const iguanaInspect = beginHeroInspect(ctx, rctx);
  const ix = ep.iguanaX - cameraX;
  const iy = sceneY(ep.iguanaDepthM);
  const xa = igClamp01(xrayAlpha);
  if (xa > 0.01) {
    ctx.save();
    ctx.globalAlpha = xa;
    if (!ep.submerged) {
      const strong = ep.warming || t < 24;
      for (let i = 0; i < 4; i++) {
        const ax = ix + (i - 1.5) * L * 0.14;
        const off = ((time * 0.8 + i * 0.25) % 1) * 18;
        igArrow(ctx, ax - 14, iy - L * 0.32 + off, ax, iy - L * 0.12 + off * 0.3, `rgba(251, 146, 60, ${strong ? 0.85 : 0.4})`, 3);
      }
    } else {
      const strength = igClamp01((ep.bodyTempC - ep.waterTempC) / 18);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + 0.2;
        const r0 = L * 0.22;
        const r1 = r0 + 14 + 30 * strength;
        igArrow(
          ctx,
          ix + Math.cos(ang) * r0,
          iy + Math.sin(ang) * r0 * 0.55,
          ix + Math.cos(ang) * r1,
          iy + Math.sin(ang) * r1 * 0.55,
          'rgba(56, 189, 248, 0.75)',
          2.5
        );
      }
    }
    ctx.restore();
  }
  igDrawIguana(ctx, ep, ix, iy, xa, time);

  // Heat shimmer over a hot iguana on land
  if (!ep.submerged && ep.bodyTempC > 33 && xa < 0.5) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      const sx = ix + (i - 1) * L * 0.15;
      const base = iy - L * 0.08;
      const rise = ((time * 0.7 + i * 0.33) % 1) * L * 0.25;
      ctx.beginPath();
      for (let k = 0; k <= 10; k++) {
        const yy = base - rise - k * 3;
        const xx = sx + Math.sin(time * 6 + k * 0.9 + i) * 3;
        if (k === 0) ctx.moveTo(xx, yy);
        else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    }
  }
  endHeroInspect(ctx, iguanaInspect);

  // 6. Plunge splash rings & droplets (deterministic on elapsed)
  if (t > 24.4 && t < 27.5) {
    const tau = t - 24.4;
    const sx = 0.47 * W - cameraX;
    const fade = 1 - tau / 3.1;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.8 * fade})`;
    ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      const rr = 10 + tau * 40 + k * 14;
      ctx.beginPath();
      ctx.ellipse(sx, surfaceY, rr, rr * 0.18, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(255, 255, 255, ${0.85 * fade})`;
    for (let i = 0; i < 18; i++) {
      const vx = (igHash(i, 50) - 0.5) * 160;
      const vy = -(80 + igHash(i, 51) * 140);
      const px = sx + vx * tau;
      const py = surfaceY + vy * tau + 260 * tau * tau;
      if (py < surfaceY) {
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 7. Sea surface line + surf foam against the lava
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  let started = false;
  for (let x = Math.max(0, shoreX - 6); x <= width + 10; x += 10) {
    const y = surfaceY + Math.sin(x * 0.018 + time * 1.8) * 3 + Math.sin(x * 0.05 - time * 2.6) * 1.5;
    if (!started) {
      ctx.moveTo(x, y);
      started = true;
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.stroke();
  const surge = (Math.sin(time * 0.9) + 1) / 2;
  ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + surge * 0.45})`;
  for (let i = 0; i < 9; i++) {
    const fx = shoreX - 8 + igHash(i, 60) * 30 + surge * 10;
    const fy = surfaceY - 2 - igHash(i, 61) * 10 * surge;
    ctx.beginPath();
    ctx.arc(fx, fy, 2 + igHash(i, 62) * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // 8. Salt sneeze spray, mist puff and the "ACHOO!" pop (leaves the nose, so it follows the inspect zoom)
  const sneezeInspect = beginHeroInspect(ctx, rctx, false);
  if (ep.sneezeAgeSec >= 0 && ep.sneezeAgeSec < 2.3) {
    const tau = ep.sneezeAgeSec;
    const nose = igLocalToScreen(ep, ix, iy, 0.33, -0.03);
    const fwd = ep.dirScale < 0 ? -1 : 1;
    for (const sp of IG_SPRAY) {
      const tt = tau - sp.d;
      if (tt < 0 || tt > 1.6) continue;
      ctx.fillStyle = `rgba(240, 249, 255, ${0.9 * (1 - tt / 1.6)})`;
      ctx.beginPath();
      ctx.arc(nose.x + fwd * sp.v * tt, nose.y - sp.up * tt + 300 * tt * tt, sp.s, 0, Math.PI * 2);
      ctx.fill();
    }
    const mx = nose.x + fwd * 30;
    const mist = ctx.createRadialGradient(mx, nose.y - 6, 2, mx, nose.y - 6, Math.max(3, 50 * Math.min(1, tau * 3)));
    mist.addColorStop(0, `rgba(255,255,255,${0.5 * (1 - tau / 2.3)})`);
    mist.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = mist;
    ctx.beginPath();
    ctx.arc(mx, nose.y - 6, 50, 0, Math.PI * 2);
    ctx.fill();
    const pop = Math.min(1, tau * 5);
    ctx.save();
    ctx.translate(nose.x + fwd * 120, nose.y - L * 0.14);
    ctx.rotate(fwd * -0.12);
    ctx.scale(0.6 + pop * 0.5, 0.6 + pop * 0.5);
    ctx.globalAlpha = 1 - igClamp01((tau - 1.6) / 0.7);
    ctx.font = '900 30px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0f172a';
    ctx.strokeText('ACHOO!', 0, 0);
    ctx.fillStyle = '#fef9c3';
    ctx.fillText('ACHOO!', 0, 0);
    ctx.restore();
  }
  endHeroInspect(ctx, sneezeInspect);

  // 9. Hero-Diver-style X-Ray organ callout pills (clamped clear of right-side Body Heat thermometer)
  if (xa > 0.05) {
    const flat = ep.pose === 'bask' ? 0.85 : 1;
    const tyScale = flat * 1.3;
    const vaso = ep.submerged ? 0.15 : ep.warming ? 1 : 0.6;
    const P = (lx: number, ly: number): { x: number; y: number } => igLocalToScreen(ep, ix, iy, lx, ly);
    const dir = ep.dirScale < 0 ? -1 : 1;
    const pills: XrayOrganPillInput[] = [
      {
        organ: P(0.088, 0.014 * tyScale),
        slot: { x: ix + dir * L * 0.24, y: iy + L * 0.26 },
        text: `♥ ${ep.heartBpm} bpm`,
        color: '#ff5c7c',
      },
      {
        organ: P(-0.08, 0.03 * tyScale),
        slot: { x: ix - dir * L * 0.28, y: iy + L * 0.26 },
        text:
          vaso < 0.35
            ? 'Vessels: Constricted • Saving Heat'
            : ep.warming
              ? 'Vessels: Wide Open • Warming 2×'
              : 'Vessels: Open • Soaking Sun',
        color: vaso < 0.35 ? '#5ce1ff' : '#fb7185',
      },
      {
        organ: P(0.01, -0.018 * tyScale),
        slot: { x: ix - dir * L * 0.22, y: iy - L * 0.32 },
        text: ep.submerged ? 'Lungs • Breath-Hold' : 'Lungs • Breathing',
        color: '#ff9ab6',
      },
      {
        organ: P(0.305, -0.028),
        slot: { x: ix + dir * L * 0.32, y: iy - L * 0.3 },
        text: `Salt Gland • ${Math.round(ep.saltGland * 100)}%`,
        color: '#38e8ff',
      },
    ];
    if (ep.grazeProgress > 0.05) {
      pills.push({
        organ: P(-0.06, 0.022 * tyScale),
        slot: { x: ix - dir * L * 0.34, y: iy - L * 0.06 },
        text: `Stomach • Algae ${Math.round(ep.grazeProgress * 100)}%`,
        color: '#4ade80',
      });
    }
    drawXrayOrganPills(ctx, rctx, pills, width, height, xa, {
      exclusions: [iguanaThermometerRect(width, height)],
      onHero: true,
    });
  }

  // 10. Body-heat thermometer: the story's ticking clock (always visible)
  igDrawThermometer(ctx, rctx, ep, width, height);

  // 11. Hover halos for the 4 clickable features
  if (hoveredTarget?.kind === 'episode_feature') {
    const haloInspect = hoveredTarget.featureId !== 'iguana_algae' && beginHeroInspect(ctx, rctx, false);
    ctx.save();
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    if (hoveredTarget.featureId === 'iguana_body') {
      ctx.ellipse(ix, iy, L * 0.4, L * 0.16, ep.pitchRad, 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'iguana_claws') {
      ctx.arc(ep.clawX - cameraX, sceneY(ep.clawDepthM), 24, 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'iguana_salt_gland') {
      ctx.arc(ep.headX - cameraX, sceneY(ep.headDepthM), 24, 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'iguana_algae') {
      ctx.ellipse(ep.algaeX - cameraX, sceneY(ep.algaeDepthM), W * 0.12, PXM * 0.7, 0.08, 0, Math.PI * 2);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    endHeroInspect(ctx, haloInspect);
  }

  ctx.restore();
}

/** Vertical body-heat thermometer (20–38°C) with the 27°C "turn back" line and the 17°C water note. */
/** Screen rect of the Iguana Body Heat thermometer (Tier 4), shared by the card and pill exclusions. */
export function iguanaThermometerRect(width: number, height: number): HudRect {
  const compact = width < 640;
  const w = compact ? 78 : 96;
  const tubeH = compact ? 96 : Math.max(120, Math.min(180, height * 0.22));
  const h = tubeH + 92;
  // Right edge, below the Expedition card and clear of the mission panel on the left
  const x = width - w - 16;
  // Phones: up in the sky under the top HUD bar (the story card covers the lower half there)
  const y = compact ? 118 : Math.max(250, Math.min(height - h - 150, height * 0.34));
  return { x, y, w, h };
}

function igDrawThermometer(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: IguanaColdDiveState,
  width: number,
  height: number
): void {
  const T_MIN = 20;
  const T_MAX = 38;
  const compact = width < 640;
  const { x: bx, y: by, w: boxW, h: boxH } = iguanaThermometerRect(width, height);
  const tubeH = boxH - 92;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 26, 24, 0.82)';
  rctx.roundRect(ctx, bx, by, boxW, boxH, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180, 240, 225, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#a9d6cc';
  ctx.font = '800 10px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BODY HEAT', bx + boxW / 2, by + 18);

  const tw = 22;
  const tx = bx + boxW / 2 - tw / 2;
  const ty = by + 28;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  rctx.roundRect(ctx, tx, ty, tw, tubeH, 11);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.stroke();
  const frac = igClamp01((ep.bodyTempC - T_MIN) / (T_MAX - T_MIN));
  const fillH = Math.max(4, (tubeH - 4) * frac);
  const fg = ctx.createLinearGradient(0, ty + tubeH, 0, ty + tubeH - fillH);
  fg.addColorStop(0, igThermal(ep.bodyTempC - 4));
  fg.addColorStop(1, igThermal(ep.bodyTempC));
  ctx.fillStyle = fg;
  rctx.roundRect(ctx, tx + 2, ty + tubeH - 2 - fillH, tw - 4, fillH, 9);
  ctx.fill();

  const markY = ty + tubeH - ((ep.turnBackTempC - T_MIN) / (T_MAX - T_MIN)) * tubeH;
  ctx.strokeStyle = '#f87171';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(tx - 7, markY);
  ctx.lineTo(tx + tw + 7, markY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.save();
  ctx.translate(tx + tw + 12, markY);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#fca5a5';
  ctx.font = '800 9px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TURN BACK', 0, 3);
  ctx.restore();

  const cold = ep.bodyTempC < ep.turnBackTempC + 0.5;
  ctx.fillStyle = cold ? '#93c5fd' : igThermal(ep.bodyTempC);
  ctx.font = `800 ${compact ? 15 : 18}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(`${ep.bodyTempC.toFixed(1)}°C`, bx + boxW / 2, ty + tubeH + 26);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '700 10px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Water ${ep.waterTempC}°C`, bx + boxW / 2, ty + tubeH + 44);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 13. Swordfish — "Bullet-Time at Midnight"
// Vertical tracking close-up: the scene camera follows the swordfish from the sunrise surface down to
// ~500 m. Scene depths are real metres drawn at `ep.scenePxPerM`, with `ep.cameraDepthM` on the global
// camera's anchor line. Ch 3 adds two "vision" passes: cold-eye stutter and warm-eye bullet-time.
// ---------------------------------------------------------------------------

function sfHash(i: number, k: number): number {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
}
function sfLerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
function sfClamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}
function sfSmooth(a: number, b: number, t: number): number {
  const u = sfClamp01((t - a) / (b - a));
  return u * u * (3 - 2 * u);
}

const SF_THERMAL_STOPS: readonly (readonly [number, readonly [number, number, number]])[] = [
  [5, [30, 58, 138]],
  [10, [14, 165, 233]],
  [15, [168, 85, 247]],
  [20, [249, 115, 22]],
  [26, [253, 224, 71]],
];
const SF_WATER_STOPS: readonly (readonly [number, readonly [number, number, number]])[] = [
  [0, [56, 189, 248]],
  [40, [3, 105, 161]],
  [140, [30, 58, 138]],
  [260, [30, 27, 75]],
  [380, [12, 10, 34]],
  [500, [5, 4, 15]],
];

function sfRamp(stops: typeof SF_THERMAL_STOPS, v: number): [number, number, number] {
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
function sfThermal(tempC: number, alpha = 1): string {
  const [r, g, b] = swordfishThermalRgb(tempC);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
function sfWater(depthM: number): string {
  const [r, g, b] = sfRamp(SF_WATER_STOPS, depthM);
  return `rgb(${r}, ${g}, ${b})`;
}
/** Darkens a hex colour toward the deep-water navy as sunlight fades (`dim` 0..1). */
function sfShade(hex: string, dim: number): string {
  const n = parseInt(hex.slice(1), 16);
  const k = dim * 0.55;
  const r = Math.round(sfLerp((n >> 16) & 255, 11, k));
  const g = Math.round(sfLerp((n >> 8) & 255, 16, k));
  const b = Math.round(sfLerp(n & 255, 32, k));
  return `rgb(${r}, ${g}, ${b})`;
}

const SF_SNOW = Array.from({ length: 110 }, (_, i) => ({ x: sfHash(i, 1), y: sfHash(i, 2), s: 0.6 + sfHash(i, 3) * 1.6, p: 0.5 + sfHash(i, 4) * 0.8 }));
const SF_DSL = Array.from({ length: 140 }, (_, i) => ({ x: sfHash(i, 5), dyM: (sfHash(i, 6) - 0.5) * 50, ph: sfHash(i, 7) * 6.28, s: 0.8 + sfHash(i, 8) * 1.4, sp: 0.4 + sfHash(i, 9) }));
const SF_SPARKS = Array.from({ length: 40 }, (_, i) => ({ a: sfHash(i, 20) * 6.28, v: 60 + sfHash(i, 21) * 220, s: 1 + sfHash(i, 22) * 2.2 }));

function sfPill(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  x: number,
  y: number,
  text: string,
  bg: string,
  fg: string,
  width: number
): void {
  ctx.font = '800 13px system-ui, -apple-system, sans-serif';
  const w = ctx.measureText(text).width + 22;
  const px = Math.max(8, Math.min(width - w - 8, x - w / 2));
  ctx.fillStyle = bg;
  rctx.roundRect(ctx, px, y - 14, w, 26, 13);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, px + w / 2, y - 1);
  ctx.textBaseline = 'alphabetic';
}

/** Swordfish body-local point → screen (body-length units, facing +x, +y down). */
function sfLocalToScreen(ep: SwordfishBulletTimeState, sx: number, sy: number, lx: number, ly: number): { x: number; y: number } {
  const L = ep.bodyLengthPx;
  const c = Math.cos(ep.pitchRad);
  const s = Math.sin(ep.pitchRad);
  return { x: sx + lx * L * c - ly * L * s, y: sy + lx * L * s + ly * L * c };
}

function sfBodyPath(): Path2D {
  const b = new Path2D();
  b.moveTo(0.215, -0.012);
  b.bezierCurveTo(0.16, -0.06, 0.0, -0.074, -0.15, -0.05);
  b.bezierCurveTo(-0.27, -0.03, -0.34, -0.015, -0.385, -0.01);
  b.lineTo(-0.385, 0.01);
  b.bezierCurveTo(-0.3, 0.022, -0.15, 0.056, 0.0, 0.058);
  b.bezierCurveTo(0.12, 0.055, 0.185, 0.035, 0.215, 0.014);
  b.closePath();
  return b;
}

/**
 * Draws the swordfish in body-local units (L = bill tip to tail). The crescent tail's side-to-side sweep and
 * the sideways slash are both seen from the side as foreshortening, not as up-down motion.
 */
function sfDrawSwordfish(
  ctx: CanvasRenderingContext2D,
  ep: SwordfishBulletTimeState,
  sx: number,
  sy: number,
  xrayAlpha: number,
  dim: number,
  ambSec: number
): void {
  const L = ep.bodyLengthPx;
  const px = 1 / Math.max(1, L);
  const xa = sfClamp01(xrayAlpha);
  const skinFade = 1 - xa * 0.74;
  // Fin/tail/heater motion runs on the ambient clock so the fish stays alive during narration holds
  const s = ambSec;
  const Tb = ep.bodyTempC;
  const Te = ep.eyeTempC;
  const coldFactor = sfClamp01((24 - Tb) / 17);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ep.pitchRad);
  ctx.scale(L, L);
  ctx.lineJoin = 'round';
  const rim = 'rgba(165, 243, 252, 0.35)';
  const finCol = sfShade('#3b2552', dim);
  const xrayRim = 'rgba(138, 232, 255, 0.78)';
  const xrayFinFill = 'rgba(54, 98, 152, 0.32)';

  // Crescent tail (lateral sweep → foreshortening + shading)
  const effort = ep.tailEffort;
  const sweep = Math.sin(s * (8 + 10 * effort)) * (0.35 + 0.45 * effort);
  ctx.save();
  ctx.translate(-0.385, 0);
  ctx.scale(Math.cos(sweep), 1);
  const tail = new Path2D();
  tail.moveTo(0.01, -0.01);
  tail.quadraticCurveTo(-0.04, -0.08, -0.115, -0.155);
  tail.quadraticCurveTo(-0.07, -0.055, -0.045, 0);
  tail.quadraticCurveTo(-0.07, 0.055, -0.115, 0.155);
  tail.quadraticCurveTo(-0.04, 0.08, 0.01, 0.01);
  tail.closePath();
  ctx.save();
  ctx.globalAlpha *= skinFade;
  ctx.fillStyle = finCol;
  ctx.fill(tail);
  ctx.fillStyle = `rgba(0, 0, 0, ${0.35 * Math.abs(Math.sin(sweep))})`;
  ctx.fill(tail);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.003;
  ctx.stroke(tail);
  ctx.restore();
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.fillStyle = xrayFinFill;
    ctx.fill(tail);
    ctx.strokeStyle = xrayRim;
    ctx.lineWidth = 1.6 * px;
    ctx.stroke(tail);
    // Subtle caudal fin rays
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.48)';
    ctx.lineWidth = 1.1 * px;
    for (const sign of [-1, 1]) {
      for (let r = 0; r < 3; r++) {
        ctx.beginPath();
        ctx.moveTo(-0.008, sign * 0.006);
        ctx.lineTo(-0.06 - r * 0.018, sign * (0.045 + r * 0.04));
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.restore();

  // Far-side pectoral
  ctx.save();
  ctx.globalAlpha *= skinFade;
  ctx.fillStyle = sfShade('#271a3a', dim);
  ctx.beginPath();
  ctx.moveTo(0.12, 0.03);
  ctx.quadraticCurveTo(0.06, 0.08, 0.035, 0.11);
  ctx.quadraticCurveTo(0.07, 0.06, 0.1, 0.04);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Tall sickle first dorsal, small second dorsal and anal fins
  const dorsal = new Path2D();
  dorsal.moveTo(0.125, -0.056);
  dorsal.quadraticCurveTo(0.105, -0.14, 0.05, -0.19);
  dorsal.quadraticCurveTo(0.065, -0.11, 0.02, -0.07);
  dorsal.closePath();
  const anal = new Path2D();
  anal.moveTo(-0.03, 0.056);
  anal.quadraticCurveTo(-0.06, 0.09, -0.095, 0.105);
  anal.quadraticCurveTo(-0.08, 0.07, -0.08, 0.05);
  anal.closePath();

  ctx.save();
  ctx.globalAlpha *= skinFade;
  ctx.fillStyle = finCol;
  ctx.fill(dorsal);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.003;
  ctx.stroke(dorsal);
  for (const sign of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-0.325, 0.017 * sign);
    ctx.lineTo(-0.35, 0.044 * sign);
    ctx.lineTo(-0.345, 0.015 * sign);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fill(anal);
  ctx.restore();

  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.fillStyle = xrayFinFill;
    ctx.strokeStyle = xrayRim;
    ctx.lineWidth = 1.5 * px;
    ctx.fill(dorsal);
    ctx.stroke(dorsal);
    ctx.fill(anal);
    ctx.stroke(anal);
    // Sickle dorsal fin rays
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.5)';
    ctx.lineWidth = 1.1 * px;
    for (let r = 0; r < 5; r++) {
      const f = r / 4;
      const bx = sfLerp(0.11, 0.035, f);
      const by = sfLerp(-0.058, -0.068, f);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(sfLerp(0.062, 0.042, f), sfLerp(-0.17, -0.1, f));
      ctx.stroke();
    }
    ctx.restore();
  }

  // Flat bill (foreshortened by the sideways swing)
  const tip = swordfishBillTipLocal(ep.bladeYawRad);
  const bill = new Path2D();
  bill.moveTo(0.205, -0.013);
  bill.lineTo(tip.x, tip.y);
  bill.lineTo(0.205, 0.006);
  bill.closePath();
  ctx.save();
  ctx.globalAlpha *= skinFade;
  ctx.fillStyle = sfShade('#4b4a63', dim);
  ctx.fill(bill);
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
  ctx.lineWidth = 0.0025;
  ctx.beginPath();
  ctx.moveTo(0.205, -0.013);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  ctx.restore();
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.fillStyle = 'rgba(54, 98, 152, 0.28)';
    ctx.fill(bill);
    ctx.strokeStyle = xrayRim;
    ctx.lineWidth = 1.5 * px;
    ctx.stroke(bill);
    // Premaxilla sword-bill bone core running cleanly down the slashing blade
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.85)';
    ctx.lineWidth = 2.4 * px;
    ctx.beginPath();
    ctx.moveTo(0.19, -0.006);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.restore();
  }

  // Body
  const body = sfBodyPath();
  ctx.save();
  ctx.globalAlpha *= skinFade;
  const gr = ctx.createLinearGradient(0, -0.075, 0, 0.06);
  gr.addColorStop(0, sfShade('#2e1a45', dim));
  gr.addColorStop(0.35, sfShade('#5b4a80', dim));
  gr.addColorStop(0.65, sfShade('#a8a9c8', dim));
  gr.addColorStop(1, sfShade('#d9dceb', dim));
  ctx.fillStyle = gr;
  ctx.fill(body);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.003;
  ctx.stroke(body);
  // Lateral line, caudal keel, gill arc
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.18)';
  ctx.lineWidth = 0.002;
  ctx.beginPath();
  ctx.moveTo(0.12, -0.02);
  ctx.bezierCurveTo(0.0, -0.03, -0.2, -0.01, -0.38, 0);
  ctx.stroke();
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.ellipse(-0.36, 0, 0.025, 0.006, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 10, 30, 0.5)';
  ctx.lineWidth = 0.003;
  ctx.beginPath();
  ctx.arc(0.2, 0.0, 0.06, Math.PI * 0.72, Math.PI * 1.22);
  ctx.stroke();
  ctx.restore();

  // Short toothless lower jaw
  ctx.save();
  ctx.translate(0.17, 0.016);
  ctx.rotate(ep.jawOpen);
  ctx.save();
  ctx.globalAlpha *= skinFade;
  ctx.fillStyle = sfShade('#9a9bb5', dim);
  ctx.beginPath();
  ctx.moveTo(0, -0.004);
  ctx.lineTo(0.065, -0.006);
  ctx.lineTo(0, 0.008);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.72)';
    ctx.lineWidth = 1.6 * px;
    ctx.beginPath();
    ctx.moveTo(0, 0.002);
    ctx.lineTo(0.06, -0.004);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Radiographic X-Ray Body: translucent cyan glass shell, full teleost skeleton, cold gills/heart/aorta & warm cranial heater
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;

    // Layer 1: Translucent cyan glass hull + soft low-alpha thermal wash (cold body vs warm head)
    ctx.fillStyle = 'rgba(54, 98, 152, 0.24)';
    ctx.fill(body);
    const thermWash = ctx.createLinearGradient(0.22, 0, -0.38, 0);
    thermWash.addColorStop(0, sfThermal(sfLerp(Tb, Te, 0.35), 0.22));
    thermWash.addColorStop(0.25, sfThermal(Tb, 0.18));
    thermWash.addColorStop(1, sfThermal(Tb - 0.5, 0.14));
    ctx.fillStyle = thermWash;
    ctx.fill(body);
    ctx.strokeStyle = xrayRim;
    ctx.lineWidth = 1.9 * px;
    ctx.stroke(body);

    // Layer 3: Full Teleost Skeleton (skull, segmented vertebral column, 9 curved ribs)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.62)';
    ctx.lineWidth = 2.1 * px;
    ctx.setLineDash([0.015, 0.007]);
    ctx.beginPath();
    ctx.moveTo(0.14, -0.016);
    ctx.quadraticCurveTo(-0.08, -0.024, -0.375, 0);
    ctx.stroke();
    ctx.setLineDash([]);

    // Cranial skull contour
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.65)';
    ctx.lineWidth = 1.6 * px;
    ctx.beginPath();
    ctx.moveTo(0.195, -0.01);
    ctx.quadraticCurveTo(0.155, -0.048, 0.1, -0.042);
    ctx.stroke();

    // 9 curved ribs cradling the body cavity
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.5)';
    ctx.lineWidth = 1.35 * px;
    for (let r = 0; r < 9; r++) {
      const rx = -0.17 + r * 0.03;
      const depth = 0.046 - Math.abs(r - 4) * 0.0055;
      ctx.beginPath();
      ctx.moveTo(rx, -0.022);
      ctx.quadraticCurveTo(rx - 0.01, 0.004, rx + 0.006, depth);
      ctx.stroke();
    }

    // Layer 4a: Red Aerobic Cruise Muscle band along the lateral line
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(159, 18, 57, 0.58)';
    ctx.lineWidth = 0.014;
    ctx.beginPath();
    ctx.moveTo(-0.34, -0.001);
    ctx.quadraticCurveTo(-0.14, -0.016, 0.03, -0.012);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.5)';
    ctx.lineWidth = 0.005;
    ctx.stroke();

    // Layer 4b: Translucent silvery-cyan Swim Bladder beneath the spine
    ctx.fillStyle = 'rgba(186, 230, 253, 0.24)';
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
    ctx.lineWidth = 1.15 * px;
    ctx.beginPath();
    ctx.ellipse(-0.055, -0.006, 0.072, 0.013, -0.03, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Layer 4c: Dorsal Aorta (shifts from warm crimson at surface -> chilled icy cyan at 500 m!)
    const aoR = Math.round(sfLerp(244, 56, coldFactor));
    const aoG = Math.round(sfLerp(63, 189, coldFactor));
    const aoB = Math.round(sfLerp(94, 248, coldFactor));
    ctx.strokeStyle = `rgba(${aoR}, ${aoG}, ${aoB}, 0.82)`;
    ctx.lineWidth = 2.1 * px;
    ctx.beginPath();
    ctx.moveTo(0.115, 0.02);
    ctx.quadraticCurveTo(0.05, -0.006, -0.32, 0);
    ctx.stroke();

    // Layer 4d: Cold Gill Arches (shows ambient icy seawater chilling blood before it enters the body!)
    const gR = Math.round(sfLerp(251, 56, coldFactor));
    const gG = Math.round(sfLerp(113, 189, coldFactor));
    const gB = Math.round(sfLerp(133, 248, coldFactor));
    ctx.strokeStyle = `rgba(${gR}, ${gG}, ${gB}, 0.88)`;
    ctx.lineWidth = 2.2 * px;
    for (let g = 0; g < 3; g++) {
      const gx = 0.132 - g * 0.011;
      ctx.beginPath();
      ctx.arc(gx + 0.026, 0.002, 0.032 - g * 0.002, Math.PI * 0.74, Math.PI * 1.24);
      ctx.stroke();
    }

    // Layer 4e: 2-Chambered Fish Heart right behind the gills (iconic `#ff3b5c` heart + rhythmic beat)
    const heartBeat = Math.pow(Math.max(0, Math.sin(s * 3.8)), 6);
    drawIconicXrayHeart(ctx, 0.095, 0.024, 0.014, heartBeat, px);

    // Layer 4f: Hero Cranial Showcase — Warm Halo, Countercurrent Rete Mirabile, Eye Heater & Warm Brain
    const halo = ctx.createRadialGradient(0.15, -0.025, 0.004, 0.15, -0.025, 0.075);
    halo.addColorStop(0, sfThermal(Te, 0.72));
    halo.addColorStop(1, sfThermal(Te, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0.15, -0.025, 0.075, 0, Math.PI * 2);
    ctx.fill();

    // Countercurrent rete mirabile heat exchanger (warm red & cold blue intertwined coils)
    for (let k = 0; k < 2; k++) {
      ctx.strokeStyle = k ? 'rgba(56, 189, 248, 0.92)' : 'rgba(239, 68, 68, 0.95)';
      ctx.lineWidth = 2.2 * px;
      ctx.beginPath();
      for (let j = 0; j <= 20; j++) {
        const u = j / 20;
        const x = sfLerp(0.125, 0.035, u);
        const y = sfLerp(-0.02, 0.01, u) + Math.sin(u * 18 + k * Math.PI) * 0.004 + (k ? 0.005 : 0);
        if (j) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }

    // Pulsing cranial eye-heater organ (modified superior rectus muscle)
    const pulse = 0.5 + 0.5 * Math.sin(s * 5);
    const hg = ctx.createRadialGradient(0.135, -0.03, 0.002, 0.135, -0.03, 0.026);
    hg.addColorStop(0, `rgba(253, 224, 71, ${0.85 + pulse * 0.15})`);
    hg.addColorStop(0.5, 'rgba(239, 68, 68, 0.95)');
    hg.addColorStop(1, 'rgba(127, 29, 29, 0.9)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.ellipse(0.135, -0.03, 0.024 * (1 + pulse * 0.08), 0.012, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Warm brain highlight
    ctx.fillStyle = 'rgba(244, 114, 182, 0.42)';
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.95)';
    ctx.lineWidth = 1.4 * px;
    ctx.beginPath();
    ctx.ellipse(0.118, -0.045, 0.016, 0.0085, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // Near-side pectoral
  const pec = new Path2D();
  pec.moveTo(0.13, 0.03);
  pec.quadraticCurveTo(0.07, 0.085, 0.02, 0.12);
  pec.quadraticCurveTo(0.07, 0.07, 0.105, 0.04);
  pec.closePath();
  ctx.save();
  ctx.globalAlpha *= skinFade;
  ctx.fillStyle = finCol;
  ctx.fill(pec);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.0025;
  ctx.stroke(pec);
  ctx.restore();
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.fillStyle = xrayFinFill;
    ctx.fill(pec);
    ctx.strokeStyle = xrayRim;
    ctx.lineWidth = 1.4 * px;
    ctx.stroke(pec);
    ctx.restore();
  }

  // Giant eye (glows gold in bullet-time; warm retina tint in X-Ray)
  const ex = 0.165;
  const ey = -0.018;
  if (ep.bulletAmt > 0) {
    const glow = ctx.createRadialGradient(ex, ey, 0.01, ex, ey, 0.06);
    glow.addColorStop(0, `rgba(251, 191, 36, ${0.6 * ep.bulletAmt})`);
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(ex, ey, 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = xa > 0.35 ? sfThermal(Te) : '#c7d2fe';
  ctx.beginPath();
  ctx.arc(ex, ey, 0.021, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = xa > 0.35 ? 'rgba(15, 23, 42, 0.8)' : '#1e3a8a';
  ctx.beginPath();
  ctx.arc(ex + 0.002, ey, 0.015, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(ex + 0.003, ey, 0.009, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(ex + 0.008, ey - 0.006, 0.004, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draws one firefly squid at screen `(x, y)`: arms trailing (mantle-first jetting) and cyan photophores. */
function sfDrawSquid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  q: SwordfishSquidSample,
  sizePx: number,
  alpha: number,
  sceneSec: number,
  i: number,
  cold = false
): void {
  if (alpha <= 0.01) return;
  const S = sizePx * q.size;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(q.angleRad);
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = cold ? 'rgba(186, 198, 220, 0.45)' : 'rgba(251, 207, 232, 0.55)';
  ctx.lineWidth = Math.max(1, S * (cold ? 0.08 : 0.05));
  ctx.lineCap = 'round';
  for (let k = 0; k < 6; k++) {
    const off = (k - 2.5) * 0.05 * S;
    const w = Math.sin(sceneSec * 6 + k + i) * 0.08 * S * (1 - q.jet);
    ctx.beginPath();
    ctx.moveTo(-0.45 * S, off * 0.6);
    ctx.quadraticCurveTo(-0.75 * S, off + w, -(1.05 - q.jet * 0.15) * S, off * 0.4 + w * 1.5);
    ctx.stroke();
  }
  ctx.fillStyle = cold ? 'rgba(170, 180, 205, 0.42)' : 'rgba(244, 114, 182, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 0.5 * S, 0.17 * S * (1 - 0.2 * q.jet), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0.28 * S, 0);
  ctx.lineTo(0.5 * S, -0.16 * S);
  ctx.lineTo(0.5 * S, 0.16 * S);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = cold ? 'rgba(220, 226, 240, 0.5)' : 'rgba(253, 242, 248, 0.6)';
  ctx.beginPath();
  ctx.ellipse(-0.42 * S, 0, 0.09 * S, 0.12 * S, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let k = 0; k < 5; k++) {
    const px = (-0.3 + k * 0.17) * S;
    const py = (k % 2 ? -0.06 : 0.07) * S;
    const tw = q.lights * (0.65 + 0.35 * Math.sin(sceneSec * 3 + k * 1.7 + i));
    ctx.fillStyle = cold ? `rgba(148, 178, 210, ${0.22 * tw})` : `rgba(34, 211, 238, ${0.25 * tw})`;
    ctx.beginPath();
    ctx.arc(px, py, S * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cold ? `rgba(226, 232, 240, ${0.7 * tw})` : `rgba(207, 250, 254, ${0.95 * tw})`;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(1, S * 0.035), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Episode 13 full-frame renderer (dedicated pipeline: draws its own sky and water column).
 * `xrayAlpha` crossfades the thermal camera over the natural swordfish.
 */
export function drawSwordfishBulletTimeEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: SwordfishBulletTimeState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number,
  width: number,
  height: number,
  xrayAlpha: number
): void {
  // Story clock (stretched per chapter to fit the narration); see computeSwordfishStoryTime
  const t = ep.storyTimeSec;
  const PXM = ep.scenePxPerM;
  const L = ep.bodyLengthPx;
  const s = ep.sceneTimeSec;
  const layout: SwordfishLayout = { sceneWidthPx: ep.sceneWidthPx, bodyLengthPx: L, scenePxPerM: PXM };
  const anchorY = rctx.depthToY(0, cameraDepth, pxPerMeter);
  const sceneY = (depthM: number): number => anchorY + (depthM - ep.cameraDepthM) * PXM;
  const fishD = Math.max(0, ep.fishDepthM);
  const light = Math.exp(-fishD / 45);
  const dim = 1 - light;
  const cold = ep.visionMode === 'cold_eye';
  const bullet = ep.visionMode === 'bullet_time';
  // A cold eye only "sees" moving things a few times a second
  const sEye = cold ? Math.floor(s * 4) / 4 : s;
  // Ambient clock: scene time plus any time the episode spent held at a chapter boundary waiting for the
  // narration (`time` keeps running during a hold, `elapsed` does not; both stop on pause). Decorative motion
  // (water, snow, sparkles, fins, tentacles, lights) uses it so a hold never looks like a frozen frame.
  const amb = s + (time - ep.elapsed);
  const ambEye = cold ? Math.floor(amb * 4) / 4 : amb;

  ctx.save();

  // 1. Water column coloured by depth
  const topD = ep.cameraDepthM + (0 - anchorY) / PXM;
  const botD = ep.cameraDepthM + (height - anchorY) / PXM;
  const wg = ctx.createLinearGradient(0, 0, 0, height);
  for (let k = 0; k <= 8; k++) wg.addColorStop(k / 8, sfWater(sfLerp(topD, botD, k / 8)));
  ctx.fillStyle = wg;
  ctx.fillRect(0, 0, width, height);

  // 2. Sunrise sky above the surface
  const surfY = sceneY(0);
  if (surfY > 0) {
    const sky = ctx.createLinearGradient(0, 0, 0, surfY);
    sky.addColorStop(0, '#7dd3fc');
    sky.addColorStop(0.7, '#fed7aa');
    sky.addColorStop(1, '#fdba74');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, surfY);
    const sunX = width * 0.62;
    const sun = ctx.createRadialGradient(sunX, surfY, 4, sunX, surfY, height * 0.3);
    sun.addColorStop(0, 'rgba(255, 247, 200, 1)');
    sun.addColorStop(0.12, 'rgba(255, 214, 140, 0.8)');
    sun.addColorStop(1, 'rgba(255, 214, 140, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, width, surfY);
    ctx.fillStyle = '#fff7d6';
    ctx.beginPath();
    ctx.arc(sunX, surfY, Math.min(width, height) * 0.035, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 10) {
      const y = surfY + Math.sin(x * 0.02 + amb * 1.6) * 3;
      if (x) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  // Sun shafts fade with depth
  if (light > 0.02) {
    const top = Math.max(0, surfY);
    for (let i = 0; i < 6; i++) {
      const sx = width * (0.3 + i * 0.13) + Math.sin(amb * 0.3 + i) * 24;
      const sg = ctx.createLinearGradient(0, top, 0, height);
      sg.addColorStop(0, `rgba(255, 236, 190, ${0.2 * light})`);
      sg.addColorStop(1, 'rgba(255, 236, 190, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(sx - 20, top);
      ctx.lineTo(sx + 20, top);
      ctx.lineTo(sx - 60, height);
      ctx.lineTo(sx - 160, height);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 3. Marine snow streaming upward as the camera dives
  const scroll = ep.cameraDepthM * PXM;
  const streakAmt = t > 3 && t < 22 ? sfSmooth(3, 8, t) * (1 - sfSmooth(18, 22, t)) : 0;
  ctx.fillStyle = ctx.strokeStyle = `rgba(220, 230, 255, ${0.18 + 0.25 * light})`;
  for (const m of SF_SNOW) {
    const mx = (((m.x * width - ambEye * 26 * m.p) % width) + width) % width;
    const my = (((m.y * height * 1.5 - scroll * m.p) % height) + height) % height;
    const streak = Math.min(28, 56 * m.p * streakAmt);
    if (streak > 1) {
      ctx.lineWidth = m.s * 0.7;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx, my + streak);
      ctx.stroke();
    } else {
      ctx.fillRect(mx, my, m.s, m.s);
    }
  }

  // 4. Deep scattering layer (the "food elevator") sinking with the dawn
  const span = width + 40;
  for (const d0 of SF_DSL) {
    const x = (((d0.x * span - ambEye * 9 * d0.sp) % span) + span) % span - 20;
    const y = sceneY(ep.scatteringLayerDepthM + d0.dyM * 0.4) + Math.sin(ambEye * d0.sp + d0.ph) * 6;
    if (y < -10 || y > height + 10) continue;
    const tw = 0.5 + 0.5 * Math.sin(ambEye * 2.4 * d0.sp + d0.ph * 3);
    ctx.fillStyle = `rgba(110, 231, 183, ${(0.15 + 0.5 * tw) * (0.4 + 0.6 * dim)})`;
    ctx.beginPath();
    ctx.arc(x, y, d0.s, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Depth ruler (left edge; the temperature panel sits on the right)
  ctx.font = '700 11px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  for (let d = Math.max(0, Math.ceil(topD / 25) * 25); d <= botD; d += 25) {
    const y = sceneY(d);
    const major = d % 100 === 0;
    ctx.strokeStyle = `rgba(255, 255, 255, ${major ? 0.45 : 0.2})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(major ? 18 : 9, y);
    ctx.stroke();
    if (major) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillText(`${d} m`, 22, y + 4);
    }
  }

  // 6. Firefly squid school (+ cold-eye ghost snapshots or bullet-time motion trails)
  const squidPx = L * 0.075;
  // No ctx.filter here: a per-draw blur makes the browser allocate a full-canvas layer for every
  // fill/stroke (~600 per frame for the school), which stalls and then freezes the tab. The
  // cold-eye look comes from a desaturated palette plus faded ghost snapshots instead.
  for (let i = ep.squid.length - 1; i >= 0; i--) {
    const q = ep.squid[i]!;
    if (q.alpha <= 0.01) continue;
    const draw = (sample: SwordfishSquidSample, a: number, sec: number, coldLook = false): void =>
      sfDrawSquid(ctx, sample.x - cameraX, sceneY(sample.depthM), sample, squidPx, a, sec, i, coldLook);
    if (cold && !q.stunned) {
      draw(evaluateSwordfishSquid(i, t, layout, sEye - 0.5), q.alpha * 0.12, ambEye, true);
      draw(evaluateSwordfishSquid(i, t, layout, sEye - 0.25), q.alpha * 0.25, ambEye, true);
      draw(evaluateSwordfishSquid(i, t, layout, sEye), q.alpha * 0.85, ambEye, true);
    } else {
      if (bullet && !q.stunned) {
        for (let j = 5; j >= 1; j--) draw(evaluateSwordfishSquid(i, t, layout, s - j * 0.035), q.alpha * 0.07 * (6 - j), amb);
      }
      draw(q, q.alpha, amb);
    }
  }

  // 7. Swordfish (+ radiographic glass X-Ray crossfade)
  const fx = ep.fishX - cameraX;
  const fy = sceneY(ep.fishDepthM);
  const xa = sfClamp01(xrayAlpha);
  const swordfishInspect = beginHeroInspect(ctx, rctx);
  sfDrawSwordfish(ctx, ep, fx, fy, xa, dim, amb);
  endHeroInspect(ctx, swordfishInspect);

  // 8. Bullet-time gaze line + reticle lock on the target squid
  const target = ep.squid[0];
  if (ep.bulletAmt > 0 && target && !target.eaten) {
    const eyeLocal = sfLocalToScreen(ep, fx, fy, 0.165, -0.018);
    // The gaze starts at the eye where it is drawn, also under the 2× Inspect Zoom.
    const eye = applyHeroInspect(heroInspectFor(rctx), eyeLocal.x, eyeLocal.y);
    const qx = target.x - cameraX;
    const qy = sceneY(target.depthM);
    ctx.save();
    ctx.setLineDash([4, 7]);
    ctx.strokeStyle = `rgba(251, 191, 36, ${0.5 * ep.bulletAmt})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(eye.x, eye.y);
    ctx.lineTo(qx, qy);
    ctx.stroke();
    ctx.setLineDash([]);
    const R = sfLerp(70, 30, ep.lockAmt);
    ctx.translate(qx, qy);
    ctx.rotate(amb * 1.5);
    ctx.strokeStyle = `rgba(251, 191, 36, ${0.95 * ep.bulletAmt})`;
    ctx.lineWidth = 2.5;
    for (let k = 0; k < 4; k++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(R, -R * 0.45);
      ctx.lineTo(R, -R);
      ctx.lineTo(R * 0.55, -R);
      ctx.stroke();
    }
    ctx.restore();
    if (ep.lockAmt > 0.95 && bullet) sfPill(ctx, rctx, qx, qy - 46, 'LOCKED', 'rgba(120, 53, 15, 0.9)', '#fde68a', width);
  }

  // 9. Slash arc (tip path of the foreshortened sideways swing), spark burst and "SWISH!"
  if (t > 75.35 && t < 76.3) {
    const fade = 1 - sfSmooth(75.8, 76.3, t);
    const arcInspect = beginHeroInspect(ctx, rctx, false);
    ctx.lineCap = 'round';
    for (let j = 0; j < 14; j++) {
      const p0 = swordfishBillTipLocal(sfLerp(-0.9, ep.bladeYawRad, j / 14));
      const p1 = swordfishBillTipLocal(sfLerp(-0.9, ep.bladeYawRad, (j + 1) / 14));
      const a0 = sfLocalToScreen(ep, fx, fy, p0.x, p0.y);
      const a1 = sfLocalToScreen(ep, fx, fy, p1.x, p1.y);
      ctx.strokeStyle = `rgba(255, 255, 255, ${fade * (0.15 + (0.75 * j) / 14)})`;
      ctx.lineWidth = 2 + (6 * j) / 14;
      ctx.beginPath();
      ctx.moveTo(a0.x, a0.y);
      ctx.lineTo(a1.x, a1.y);
      ctx.stroke();
    }
    endHeroInspect(ctx, arcInspect);
  }
  if (ep.slashAgeSec >= 0 && ep.slashAgeSec < 1.6) {
    const tau = ep.slashAgeSec;
    for (let i = 0; i < ep.squid.length; i++) {
      const q = ep.squid[i]!;
      if (!q.stunned) continue;
      const hit = evaluateSwordfishSquid(i, SWORDFISH_HIT_SEC, layout);
      const hx = hit.x - cameraX;
      const hy = sceneY(hit.depthM);
      ctx.fillStyle = `rgba(165, 243, 252, ${0.9 * (1 - tau / 1.6)})`;
      for (const sp of SF_SPARKS) {
        const r = sp.v * tau;
        ctx.beginPath();
        ctx.arc(hx + Math.cos(sp.a) * r, hy + Math.sin(sp.a) * r + 30 * tau * tau, sp.s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tipS = { x: ep.billTipX - cameraX, y: sceneY(ep.billTipDepthM) };
    const pop = Math.min(1, tau * 5);
    ctx.save();
    ctx.translate(tipS.x + 40, tipS.y - L * 0.2);
    ctx.rotate(-0.1);
    ctx.scale(0.6 + pop * 0.5, 0.6 + pop * 0.5);
    ctx.globalAlpha = 1 - sfClamp01((tau - 1.0) / 0.6);
    ctx.font = '900 30px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0f172a';
    ctx.strokeText('SWISH!', 0, 0);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText('SWISH!', 0, 0);
    ctx.restore();
  }

  // 10. Vision overlays: cold-eye tint, bullet-time vignette + letterbox, flash on switching eyes
  const labelY = Math.max(90, height * 0.2);
  const narrow = width < 640;
  // Phones: keep centred pills left of the temperature panel on the right edge
  const pillW = narrow ? width - 124 : width;
  if (cold) {
    ctx.fillStyle = 'rgba(71, 85, 105, 0.16)';
    ctx.fillRect(0, 0, width, height);
    const flick = Math.floor(amb * 4) % 2 ? 0.9 : 0.7;
    const coldText = narrow ? '❄ COLD-EYE VIEW • ~4 snapshots/s' : '❄ COLD-EYE VIEW (what if?) • ~4 snapshots/s';
    sfPill(ctx, rctx, pillW / 2, labelY, coldText, `rgba(30, 58, 138, ${flick})`, '#e0f2fe', pillW);
  }
  if (ep.bulletAmt > 0) {
    const k = ep.bulletAmt;
    const vg = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.35, width / 2, height / 2, Math.max(width, height) * 0.75);
    vg.addColorStop(0, 'rgba(251, 191, 36, 0)');
    vg.addColorStop(1, `rgba(180, 110, 20, ${0.35 * k})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height * 0.09 * k);
    ctx.fillRect(0, height - height * 0.09 * k, width, height * 0.09 * k);
    const warmText = narrow ? '⚡ BULLET-TIME • ~10× sharper' : '⚡ WARM-EYE VIEW • BULLET-TIME • ~10× sharper motion vision';
    if (bullet) sfPill(ctx, rctx, pillW / 2, labelY, warmText, 'rgba(120, 53, 15, 0.9)', '#fde68a', pillW);
  }
  if (t >= SWORDFISH_BULLET_SEC && t < SWORDFISH_BULLET_SEC + 0.35) {
    ctx.fillStyle = `rgba(255, 251, 235, ${0.5 * (1 - (t - SWORDFISH_BULLET_SEC) / 0.35)})`;
    ctx.fillRect(0, 0, width, height);
  }

  // 11. Story callouts and the X-Ray explainer
  const dawnText = narrow ? 'Sunrise up top… midnight down here' : 'Sunrise up top… dark as midnight down here';
  const duskText = narrow ? 'Hunts all day • rises at dusk' : 'Hunts in the dark all day • rises to the surface at dusk';
  if (t > 14 && t < 23) sfPill(ctx, rctx, pillW / 2, labelY + 40, dawnText, 'rgba(30, 27, 75, 0.9)', '#e0e7ff', pillW);
  if (t > 86) sfPill(ctx, rctx, pillW / 2, labelY + 40, duskText, 'rgba(30, 27, 75, 0.9)', '#e0e7ff', pillW);
  // Hero-Diver-style X-Ray organ callout pills (clamped clear of the right-side Temperature panel)
  if (xa > 0.05) {
    const P = (lx: number, ly: number): { x: number; y: number } => sfLocalToScreen(ep, fx, fy, lx, ly);
    const deltaC = Math.max(0, Math.round(ep.eyeTempC - ep.bodyTempC));
    const tip = swordfishBillTipLocal(ep.bladeYawRad);
    const billMid = { x: (0.205 + tip.x) * 0.5, y: (-0.004 + tip.y) * 0.5 };
    const pills: XrayOrganPillInput[] = [
      {
        organ: P(0.135, -0.03),
        slot: { x: fx + L * 0.16, y: fy - L * 0.24 },
        text: `Eye Heater • ${ep.eyeTempC.toFixed(0)}°C${deltaC > 1 ? ` (+${deltaC}°C)` : ''}`,
        color: '#fde047',
      },
      {
        organ: P(0.118, -0.045),
        slot: { x: fx - L * 0.08, y: fy - L * 0.28 },
        text: ep.bulletAmt > 0.3 ? 'Warm Eye & Brain • 10× Faster' : 'Warm Eye & Brain',
        color: '#f472b6',
      },
      {
        organ: P(0.08, -0.005),
        slot: { x: fx - L * 0.22, y: fy + L * 0.2 },
        text: 'Rete Mirabile • Traps Heat',
        color: '#fb923c',
      },
      {
        organ: P(0.115, 0.015),
        slot: { x: fx + L * 0.14, y: fy + L * 0.22 },
        text: `Cold Gills & Body • ${ep.bodyTempC.toFixed(0)}°C`,
        color: '#38bdf8',
      },
    ];
    if (ep.chapter >= 1) {
      pills.push({
        organ: P(billMid.x, billMid.y),
        slot: { x: fx + L * 0.36, y: fy - L * 0.12 },
        text: 'Premaxilla Sword Bone',
        color: '#e2f4ff',
      });
    }
    drawXrayOrganPills(ctx, rctx, pills, width, height, xa, {
      exclusions: [swordfishTempPanelRect(width, height)],
      onHero: true,
    });
  }

  // 12. Water vs Eye temperature panel (always visible)
  sfDrawTempPanel(ctx, rctx, ep, width, height);

  // 13. Hover halos for the 4 clickable features
  if (hoveredTarget?.kind === 'episode_feature') {
    ctx.save();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    const haloInspect = hoveredTarget.featureId !== 'swordfish_squid' && beginHeroInspect(ctx, rctx, false);
    ctx.beginPath();
    if (hoveredTarget.featureId === 'swordfish_eye') {
      ctx.arc(ep.eyeX - cameraX, sceneY(ep.eyeDepthM), Math.max(14, L * 0.03), 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'swordfish_heater') {
      ctx.arc(ep.heaterX - cameraX, sceneY(ep.heaterDepthM), Math.max(16, L * 0.04), 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'swordfish_bill') {
      const bx = ep.billBaseX - cameraX;
      const by = sceneY(ep.billBaseDepthM);
      const tx = ep.billTipX - cameraX;
      const ty = sceneY(ep.billTipDepthM);
      const ang = Math.atan2(ty - by, tx - bx);
      ctx.ellipse((bx + tx) / 2, (by + ty) / 2, Math.hypot(tx - bx, ty - by) / 2 + 10, 12, ang, 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'swordfish_squid') {
      ctx.ellipse(ep.schoolX - cameraX, sceneY(ep.schoolDepthM), width * 0.12, PXM * 7, 0, 0, Math.PI * 2);
    }
    ctx.stroke();
    endHeroInspect(ctx, haloInspect);
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.restore();
}

/** Two-tube Water vs Eye thermometer (5–30°C) with the "+N°C" bracket and the vision / snapshot readout. */
/** Screen rect of the Swordfish Water-vs-Eye temperature panel (Tier 4). */
export function swordfishTempPanelRect(width: number, height: number): HudRect {
  const compact = width < 640;
  const w = compact ? 104 : 128;
  const tubeH = compact ? 56 : Math.max(110, Math.min(160, height * 0.2));
  const h = tubeH + 118;
  const x = width - w - (compact ? 10 : 16);
  // Phones: tucked under the top HUD bar (the story card covers the lower half there)
  const y = compact ? 100 : Math.max(250, Math.min(height - h - 150, height * 0.34));
  return { x, y, w, h };
}

function sfDrawTempPanel(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: SwordfishBulletTimeState,
  width: number,
  height: number
): void {
  const T_MIN = 5;
  const T_MAX = 30;
  const compact = width < 640;
  const { x: bx, y: by, w: boxW, h: boxH } = swordfishTempPanelRect(width, height);
  const tubeH = boxH - 118;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 8, 28, 0.84)';
  rctx.roundRect(ctx, bx, by, boxW, boxH, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(200, 210, 255, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#b4bddb';
  ctx.font = '800 10px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TEMPERATURE', bx + boxW / 2, by + 18);

  const tw = 18;
  const ty = by + 28;
  const tubes: readonly (readonly [string, number, number])[] = [
    ['Water', ep.waterTempC, bx + boxW * 0.3],
    ['Eye', ep.eyeTempC, bx + boxW * 0.7],
  ];
  for (const [name, T, cx] of tubes) {
    const tx = cx - tw / 2;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    rctx.roundRect(ctx, tx, ty, tw, tubeH, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.stroke();
    const frac = sfClamp01((T - T_MIN) / (T_MAX - T_MIN));
    const fillH = Math.max(4, (tubeH - 4) * frac);
    const fg = ctx.createLinearGradient(0, ty + tubeH, 0, ty + tubeH - fillH);
    fg.addColorStop(0, sfThermal(T - 4));
    fg.addColorStop(1, sfThermal(T));
    ctx.fillStyle = fg;
    rctx.roundRect(ctx, tx + 2, ty + tubeH - 2 - fillH, tw - 4, fillH, 7);
    ctx.fill();
    ctx.fillStyle = '#b4bddb';
    ctx.font = '700 10px system-ui, -apple-system, sans-serif';
    ctx.fillText(name, cx, ty + tubeH + 14);
    ctx.fillStyle = sfThermal(T);
    ctx.font = `800 ${compact ? 12 : 13}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(`${T.toFixed(1)}°`, cx, ty + tubeH + 30);
  }
  ctx.fillStyle = '#fbbf24';
  ctx.font = '800 12px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Eye +${Math.round(ep.eyeTempC - ep.waterTempC)}°C`, bx + boxW / 2, ty + tubeH + 50);
  const vision = ep.visionMode === 'cold_eye' ? 'Cold eye (what if?)' : ep.visionMode === 'bullet_time' ? 'Bullet-time' : 'Warm eye';
  ctx.fillStyle = ep.visionMode === 'cold_eye' ? '#93c5fd' : '#e0e7ff';
  ctx.font = '700 10px system-ui, -apple-system, sans-serif';
  ctx.fillText(vision, bx + boxW / 2, ty + tubeH + 68);
  const fps = ep.snapshotsPerSec;
  ctx.fillStyle = '#b4bddb';
  ctx.fillText(`~${fps < 10 ? fps.toFixed(0) : Math.round(fps / 5) * 5} snapshots/s*`, bx + boxW / 2, ty + tubeH + 83);
  ctx.restore();
}

// ============================================================================
// 14. Cape Gannet & The Sardine Run — "The 100 km/h Plunge-Dive"
// Split sky-to-sea tracking scene: Wild Coast, South Africa (+30 m -> -12 m).
// ============================================================================

function gnRand(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function gnClamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function gnLerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function gnSmoothstep(a: number, b: number, x: number): number {
  const t = gnClamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

const GANNET_SARDINES = Array.from({ length: 88 }, (_, i) => ({
  angle: gnRand(i * 3.1) * Math.PI * 2,
  radX: 30 + gnRand(i * 7.3) * 115,
  radY: 16 + gnRand(i * 11.7) * 58,
  speed: 0.75 + gnRand(i * 5.9) * 0.7,
  phase: gnRand(i * 13.1) * Math.PI * 2,
  size: 6.5 + gnRand(i * 17.3) * 4.5,
  scatterAngle: gnRand(i * 19.7) * Math.PI * 2,
  scatterDist: 60 + gnRand(i * 23.3) * 160,
}));

const GANNET_CLOUDS = Array.from({ length: 7 }, (_, i) => ({
  x: gnRand(i * 41.3),
  altM: 12 + gnRand(i * 53.7) * 20,
  w: 110 + gnRand(i * 61.1) * 140,
  h: 24 + gnRand(i * 71.9) * 24,
  spd: 0.005 + gnRand(i * 83.3) * 0.006,
}));

const GANNET_SQUAD_DIVERS = [
  { xOff: -210, startT: 50.5, depthMax: 7.5 },
  { xOff: 195, startT: 53.2, depthMax: 8.8 },
  { xOff: -125, startT: 56.8, depthMax: 7.0 },
  { xOff: 255, startT: 59.5, depthMax: 6.5 },
] as const;

/** Renders Episode 14 (Cape Gannet & The Sardine Run — The 100 km/h Plunge-Dive). */
export function drawGannetPlungeEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: GannetPlungeState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number,
  width: number,
  height: number,
  xrayAlpha: number
): void {
  const t = getEpisodeStoryTime(ep);
  // Drive all continuous living/ambient motion from `state.time` so boundary holds never freeze the ocean
  const liveT = Number.isFinite(time) && time > 0 ? time : t;
  const xa = Math.max(0, Math.min(1, xrayAlpha));
  const anchorScreenX = ep.anchorX - cameraX;
  const altToY = (altM: number): number =>
    rctx.depthToY(
      gannetAltToWorldDepth(altM, ep.cameraAltM, pxPerMeter, ep.scenePxPerM),
      cameraDepth,
      pxPerMeter
    );

  const waterY = altToY(0);
  const birdX = anchorScreenX + ep.birdOffsetX;
  const birdY = altToY(ep.altM);

  // Damped 4.5 px camera micro-shake on Beat 2a 98 km/h water breach
  let shakeX = 0;
  let shakeY = 0;
  if (ep.chapter === 1 && ep.ch2Beat === 'real_speed' && t >= 33.54 && t <= 34.0) {
    const kS = 1 - (t - 33.54) / 0.46;
    shakeX = Math.sin((t - 33.54) * 95) * 4.5 * kS;
    shakeY = Math.cos((t - 33.54) * 120) * 4.5 * kS;
  }

  ctx.save();
  ctx.save(); // world-stage micro-shake wrapper
  ctx.translate(shakeX, shakeY);

  // 1. Split Sky & Indian Ocean Upwelling Stage
  if (waterY > -20) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(12, waterY));
    skyGrad.addColorStop(0, '#0a2548');
    skyGrad.addColorStop(0.55, '#1d6fa5');
    skyGrad.addColorStop(0.88, '#7dd3fc');
    skyGrad.addColorStop(1, '#dbeafe');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-16, -16, width + 32, Math.min(height + 32, waterY + 22));

    for (const c of GANNET_CLOUDS) {
      const cx = (((c.x + liveT * c.spd) % 1.25) - 0.12) * width;
      const cy = altToY(c.altM);
      if (cy > waterY - 12 || cy < -60) continue;
      const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, c.w * 0.6);
      cg.addColorStop(0, 'rgba(248, 252, 255, 0.42)');
      cg.addColorStop(1, 'rgba(248, 252, 255, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, c.w * 0.6, c.h * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (waterY > 20 && waterY < height + 40) {
      ctx.fillStyle = 'rgba(18, 52, 76, 0.34)';
      ctx.beginPath();
      ctx.moveTo(-16, waterY + 2);
      ctx.lineTo(width * 0.14, waterY - 22);
      ctx.lineTo(width * 0.28, waterY - 14);
      ctx.lineTo(width * 0.38, waterY + 2);
      ctx.closePath();
      ctx.fill();
    }
  }

  if (waterY < height + 20) {
    const topY = Math.max(-16, waterY);
    const seaGrad = ctx.createLinearGradient(0, waterY, 0, Math.max(waterY + 420, height));
    seaGrad.addColorStop(0, '#0e7490');
    seaGrad.addColorStop(0.28, '#0b4a6f');
    seaGrad.addColorStop(0.68, '#062644');
    seaGrad.addColorStop(1, '#020e1f');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(-16, topY, width + 32, height + 32 - topY);

    ctx.save();
    ctx.beginPath();
    ctx.rect(-16, topY, width + 32, height + 32 - topY);
    ctx.clip();
    for (let i = 0; i < 6; i++) {
      const bx = width * (0.12 + i * 0.16) + Math.sin(liveT * 0.35 + i) * 28;
      const bw = 44 + (i % 3) * 26;
      const beam = ctx.createLinearGradient(bx, waterY, bx - 60, waterY + 380);
      beam.addColorStop(0, 'rgba(125, 211, 252, 0.15)');
      beam.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(bx - bw * 0.4, waterY);
      ctx.lineTo(bx + bw * 0.4, waterY);
      ctx.lineTo(bx + bw * 1.1 - 75, waterY + 420);
      ctx.lineTo(bx - bw * 0.7 - 75, waterY + 420);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  if (waterY > -30 && waterY < height + 30) {
    ctx.beginPath();
    for (let x = -12; x <= width + 12; x += 12) {
      const wy =
        waterY + Math.sin(x * 0.018 + liveT * 2.4) * 3.6 + Math.cos(x * 0.041 - liveT * 1.7) * 1.8;
      if (x === -12) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.strokeStyle = 'rgba(224, 247, 255, 0.78)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  // 2. Swirling Sardine Run Baitball & 2 Patrolling Common Dolphins
  const ballX = anchorScreenX;
  const ballY = altToY(-9.0);
  if (ballY > -200 && ballY < height + 220) {
    // Keep the baitball tight around the hero gannet until the catch at t ~ 72.5 s, then burst-scatter!
    const mildPart = gnSmoothstep(54, 70, t) * 0.26 * (1 - gnSmoothstep(72.4, 75, t));
    const catchScatter = gnSmoothstep(72.5, 76.5, t) * (1 - gnSmoothstep(85, 93, t));
    const scatter = Math.max(mildPart, catchScatter);
    const tAnim = t * (ep.slowMoAmt > 0.1 ? 0.84 : 1);

    const aura = ctx.createRadialGradient(ballX, ballY, 12, ballX, ballY, 165);
    aura.addColorStop(0, 'rgba(186, 230, 253, 0.16)');
    aura.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(ballX, ballY, 175, 95, 0, 0, Math.PI * 2);
    ctx.fill();

    const LHero = Math.max(88, Math.min(138, width * 0.11));
    const beakTipX = birdX + Math.cos(ep.pitchRad) * (0.86 * LHero * ep.facing);
    const beakTipY = birdY + Math.sin(ep.pitchRad) * (0.86 * LHero * ep.facing);

    for (let idx = 0; idx < GANNET_SARDINES.length; idx++) {
      const s = GANNET_SARDINES[idx]!;
      // Index 0 is the exact target sardine intercepted by the beak at t = 72.5 s!
      if (idx === 0 && ep.caughtSardine > 0.05) continue;

      const ang = s.angle + tAnim * s.speed * 0.55;
      let sx = ballX + Math.cos(ang) * s.radX;
      let sy = ballY + Math.sin(ang) * s.radY + Math.sin(tAnim * 2 + s.phase) * 5;
      if (idx === 0) {
        const lock = gnSmoothstep(65, 72.5, t);
        sx = gnLerp(sx, beakTipX + (1 - lock) * 44, lock);
        sy = gnLerp(sy, beakTipY + (1 - lock) * 14, lock);
      } else if (scatter > 0.01) {
        // Push sardines away from the gannet's strike point so the school parts around it
        const awayAng = Math.atan2(sy - birdY, sx - birdX);
        sx += (Math.cos(awayAng) * 0.65 + Math.cos(s.scatterAngle) * 0.35) * s.scatterDist * scatter;
        sy += (Math.sin(awayAng) * 0.65 + Math.sin(s.scatterAngle) * 0.35) * s.scatterDist * 0.68 * scatter;
      }
      const dir = idx === 0 && t > 65 ? 1 : -Math.sin(ang) >= 0 ? 1 : -1;
      const glint = 0.55 + 0.45 * Math.sin(t * 6 + s.phase);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(dir, 1);
      ctx.fillStyle = idx === 0 && t > 66 ? 'rgba(255, 251, 235, 0.96)' : `rgba(218, 242, 255, ${0.42 + glint * 0.48})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, s.size, s.size * 0.27, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-s.size * 0.85, 0);
      ctx.lineTo(-s.size * 1.35, -s.size * 0.34);
      ctx.lineTo(-s.size * 1.35, s.size * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Brief silver scale-flash sparkle right at the moment the beak clamps Target Sardine #0 (t ~ 72.4..73.8 s)
    const snapFlash = gnSmoothstep(72.3, 72.6, t) * (1 - gnSmoothstep(72.8, 73.9, t));
    if (snapFlash > 0.02) {
      ctx.save();
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + 0.3;
        const dist = (10 + (1 - snapFlash) * 26) * (0.7 + (k % 2) * 0.45);
        ctx.fillStyle = `rgba(240, 252, 255, ${0.9 * snapFlash})`;
        ctx.beginPath();
        ctx.arc(beakTipX + Math.cos(a) * dist, beakTipY + Math.sin(a) * dist, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (let d = 0; d < 2; d++) {
      const orbit = t * 0.42 + d * Math.PI;
      const dx = ballX + Math.cos(orbit) * 235;
      const dy = ballY + Math.sin(orbit) * 74 + 22;
      const vx = -Math.sin(orbit);
      const vy = Math.cos(orbit) * 0.35;
      const dir = vx >= 0 ? 1 : -1;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.scale(dir, 1);
      ctx.rotate(dir * Math.atan2(vy, Math.abs(vx)) * 0.4);
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = '#1e3a5f';
      ctx.beginPath();
      ctx.moveTo(42, 2);
      ctx.quadraticCurveTo(18, -14, -18, -10);
      ctx.quadraticCurveTo(-40, -5, -52, 2);
      ctx.quadraticCurveTo(-36, 10, -10, 11);
      ctx.quadraticCurveTo(22, 12, 42, 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(254, 243, 199, 0.55)';
      ctx.beginPath();
      ctx.ellipse(4, 2, 20, 5.5, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#172c4a';
      ctx.beginPath();
      ctx.moveTo(2, -11);
      ctx.quadraticCurveTo(-4, -24, -12, -10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // 3. Background Soaring Flock (Ch 1) & Squadron Plunging Spears (Ch 3)
  if (t < 26) {
    const alpha = 1 - gnSmoothstep(22, 26, t);
    ctx.save();
    ctx.globalAlpha = 0.55 * alpha;
    for (let i = 0; i < 6; i++) {
      const bx = width * (0.15 + i * 0.14) + Math.sin(t * 0.45 + i * 1.7) * 42;
      const by = altToY(24 + (i % 3) * 3.2);
      if (by < -20 || by > waterY - 10) continue;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx - 16, by + 3);
      ctx.quadraticCurveTo(bx - 6, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 6, by - 5, bx + 16, by + 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (t > 49 && t < 70) {
    for (const sq of GANNET_SQUAD_DIVERS) {
      const dtSq = t - sq.startT;
      if (dtSq < 0 || dtSq > 7.5) continue;
      const sx = anchorScreenX + sq.xOff;
      const depthM =
        dtSq < 1.4
          ? gnLerp(6, -sq.depthMax, gnSmoothstep(0, 1.4, dtSq))
          : gnLerp(-sq.depthMax, -1.5, gnSmoothstep(2.4, 7.5, dtSq));
      const sy = altToY(depthM);
      const alpha = (1 - gnSmoothstep(6.0, 7.5, dtSq)) * 0.72;

      if (depthM < 0) {
        const coneGrad = ctx.createLinearGradient(sx, waterY, sx, sy);
        coneGrad.addColorStop(0, `rgba(224, 247, 255, ${0.42 * alpha})`);
        coneGrad.addColorStop(1, `rgba(125, 211, 252, ${0.12 * alpha})`);
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(sx - 18, waterY);
        ctx.lineTo(sx + 18, waterY);
        ctx.lineTo(sx + 4, sy);
        ctx.lineTo(sx - 4, sy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.save();
      ctx.translate(sx, sy);
      ctx.globalAlpha = alpha;
      ctx.rotate(dtSq < 2.2 ? Math.PI * 0.5 : -Math.PI * 0.45);
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(14, 0, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 4. Beat 2a Speed Smear, Water-Entry Splash Crown & Trailing Silver Air-Cavity Bubble Cone
  if (ep.chapter === 1 && ep.ch2Beat === 'real_speed' && t >= 33.4 && t <= 33.76) {
    const smearFade = 1 - Math.max(0, Math.min(1, (t - 33.4) / 0.36));
    const smearGrad = ctx.createLinearGradient(birdX, birdY - 190, birdX, birdY + 12);
    smearGrad.addColorStop(0, 'rgba(186, 244, 255, 0)');
    smearGrad.addColorStop(0.55, `rgba(186, 244, 255, ${0.42 * smearFade})`);
    smearGrad.addColorStop(1, `rgba(255, 255, 235, ${0.78 * smearFade})`);
    ctx.fillStyle = smearGrad;
    ctx.beginPath();
    ctx.moveTo(birdX - 16, birdY - 190);
    ctx.lineTo(birdX + 16, birdY - 190);
    ctx.lineTo(birdX + 5, birdY + 12);
    ctx.lineTo(birdX - 5, birdY + 12);
    ctx.closePath();
    ctx.fill();
  }

  const realAfterFade =
    ep.chapter === 1 && ep.ch2Beat === 'real_speed'
      ? 1 - gnSmoothstep(35.0, 36.0, t)
      : 1;
  const entrySplash =
    ep.chapter === 1
      ? gnSmoothstep(0.0, 0.25, ep.splashProg) * realAfterFade
      : ep.chapter === 2
        ? ep.splashProg
        : 0;
  if (entrySplash > 0.01 && waterY > -40 && waterY < height + 40) {
    ctx.save();
    const isRealBurst = ep.chapter === 1 && ep.ch2Beat === 'real_speed';
    const crownH = (isRealBurst ? 76 : 54) * entrySplash;
    const crownW = (isRealBurst ? 34 : 24) + 44 * ep.splashProg;
    ctx.strokeStyle = `rgba(240, 250, 255, ${0.9 * entrySplash})`;
    ctx.fillStyle = `rgba(224, 247, 255, ${0.38 * entrySplash})`;
    ctx.lineWidth = isRealBurst ? 3.0 : 2.5;
    ctx.beginPath();
    ctx.moveTo(birdX - crownW, waterY + 2);
    ctx.quadraticCurveTo(birdX - crownW * 0.72, waterY - crownH, birdX - crownW * 0.4, waterY - crownH * 0.78);
    ctx.quadraticCurveTo(birdX, waterY - crownH * 0.25, birdX + crownW * 0.4, waterY - crownH * 0.78);
    ctx.quadraticCurveTo(birdX + crownW * 0.72, waterY - crownH, birdX + crownW, waterY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 18; i++) {
      const ang = -Math.PI * (0.12 + (i / 17) * 0.76);
      const dist = (26 + gnRand(i * 9.1) * (isRealBurst ? 105 : 75)) * Math.max(0.2, ep.splashProg);
      ctx.fillStyle = `rgba(240, 252, 255, ${0.88 * entrySplash})`;
      ctx.beginPath();
      ctx.arc(birdX + Math.cos(ang) * dist, waterY + Math.sin(ang) * dist * 1.18, 2 + gnRand(i * 3.7) * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (ep.altM < -0.2 && ep.bubbleConeAlpha > 0.01) {
    const coneAlpha = ep.bubbleConeAlpha;
    ctx.save();
    const topX = anchorScreenX;
    const coneGrad = ctx.createLinearGradient(topX, waterY, birdX, birdY);
    coneGrad.addColorStop(0, `rgba(224, 247, 255, ${0.52 * coneAlpha})`);
    coneGrad.addColorStop(0.65, `rgba(125, 211, 252, ${0.26 * coneAlpha})`);
    coneGrad.addColorStop(1, `rgba(224, 247, 255, ${0.46 * coneAlpha})`);
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(topX - 28, waterY);
    ctx.lineTo(topX + 28, waterY);
    ctx.lineTo(birdX + 10, birdY - 12);
    ctx.lineTo(birdX - 10, birdY - 12);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 28; i++) {
      const f = ((i / 28) + liveT * 0.28) % 1;
      const bx = gnLerp(birdX, topX, f) + Math.sin(i * 5.1 + liveT * 4) * (6 + f * 22);
      const by = gnLerp(birdY, waterY, f);
      const releaseDepth = Math.max(0, -ep.altM);
      const curDepth = Math.max(0, releaseDepth * (1 - f));
      const r = computeBubbleExpansionRadius(2.2, releaseDepth, curDepth) * (0.7 + gnRand(i * 4.3) * 0.7);
      ctx.strokeStyle = `rgba(224, 247, 255, ${0.65 * coneAlpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 5. Hero Cape Gannet (+ 5-Layer Radiographic X-Ray Stack), under the 2× X-Ray Inspect Zoom when inspected
  const gannetInspect = beginHeroInspect(ctx, rctx);
  const L = Math.max(88, Math.min(138, width * 0.11));
  const px = 1 / L;
  const beat = Math.sin(liveT * (ep.bpm / 60) * Math.PI * 2);
  const heartPulse = 1 + 0.14 * Math.max(0, beat);

  const flap = Math.sin(ep.flapPhase) * ep.flapAmp;
  const wingSpan = gnLerp(0.92, 0.1, ep.wingFold);
  const wingSweepBack = gnLerp(-0.08, -0.82, ep.wingFold);
  const elbowY = (1 - ep.wingFold) * (0.28 + flap * 0.34) + ep.wingFold * 0.12;
  const tipX = wingSweepBack - (1 - ep.wingFold) * 0.25;
  const tipY = wingSpan * (0.9 + flap * 0.38);

  const cosP = Math.cos(ep.pitchRad);
  const sinP = Math.sin(ep.pitchRad);
  const toScreen = (nx: number, ny: number): { x: number; y: number } => {
    const sx = nx * L * ep.facing;
    const sy = ny * L;
    return {
      x: birdX + sx * cosP - sy * sinP + shakeX,
      y: birdY + sx * sinP + sy * cosP + shakeY,
    };
  };

  ctx.save();
  ctx.translate(birdX, birdY);
  ctx.rotate(ep.pitchRad);
  ctx.scale(ep.facing * L, L);

  // Natural plumage (fades smoothly to 1 - 0.74 * xa)
  ctx.save();
  ctx.globalAlpha = 1 - xa * 0.74;

  // Far wing
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(0.14, -0.06);
  ctx.quadraticCurveTo(-0.08, -elbowY * 0.9, tipX, -tipY * 0.85);
  ctx.quadraticCurveTo(-0.28, -elbowY * 0.45, -0.26, -0.05);
  ctx.closePath();
  ctx.fill();

  // Main snow-white fuselage
  const bodyGrad = ctx.createLinearGradient(0, -0.18, 0, 0.2);
  bodyGrad.addColorStop(0, '#ffffff');
  bodyGrad.addColorStop(0.65, '#f1f5f9');
  bodyGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(0.56, 0);
  ctx.quadraticCurveTo(0.32, -0.17, -0.08, -0.15);
  ctx.quadraticCurveTo(-0.46, -0.11, -0.74, 0);
  ctx.quadraticCurveTo(-0.46, 0.11, -0.08, 0.16);
  ctx.quadraticCurveTo(0.32, 0.17, 0.56, 0);
  ctx.closePath();
  ctx.fill();

  // Tail with black trailing edge
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(-0.56, -0.06);
  ctx.lineTo(-0.82, -0.09);
  ctx.lineTo(-0.76, 0);
  ctx.lineTo(-0.82, 0.09);
  ctx.lineTo(-0.56, 0.06);
  ctx.closePath();
  ctx.fill();

  // Saffron-gold crown & nape
  const headGrad = ctx.createLinearGradient(0.28, -0.14, 0.62, 0.08);
  headGrad.addColorStop(0, '#f59e0b');
  headGrad.addColorStop(0.55, '#fde047');
  headGrad.addColorStop(1, '#fef9c3');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.ellipse(0.46, -0.015, 0.17, 0.115, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // Conical slate-blue spear-beak + black gular line
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.moveTo(0.57, -0.068);
  ctx.lineTo(0.92, 0);
  ctx.lineTo(0.57, 0.068);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.6 * px;
  ctx.beginPath();
  ctx.moveTo(0.57, 0.005);
  ctx.lineTo(0.9, 0);
  ctx.stroke();

  // Eye + dark ring
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(0.56, -0.032, 0.034, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.arc(0.564, -0.034, 0.017, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(0.567, -0.034, 0.008, 0, Math.PI * 2);
  ctx.fill();

  // Near wing (white inner + black primary tips)
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(0.16, 0.04);
  ctx.quadraticCurveTo(-0.06, elbowY, tipX, tipY);
  ctx.quadraticCurveTo(-0.28, elbowY * 0.45, -0.26, 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(gnLerp(0, tipX, 0.52), gnLerp(elbowY * 0.6, tipY, 0.52));
  ctx.lineTo(tipX, tipY);
  ctx.lineTo(gnLerp(-0.22, tipX, 0.52), gnLerp(elbowY * 0.35, tipY, 0.52));
  ctx.closePath();
  ctx.fill();

  // Caught sardine in beak during early Ch 4
  if (ep.caughtSardine > 0.05 && ep.caughtSardine < 0.72) {
    const sProg = gnSmoothstep(0.05, 0.72, ep.caughtSardine);
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.ellipse(gnLerp(0.84, 0.52, sProg), 0.02, 0.12, 0.032, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Radiographic X-Ray Layers 1–4 (x-ray-spec.md)
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha = xa;

    // Layer 1: Translucent cyan glass shell + bright cyan contour rim
    ctx.fillStyle = 'rgba(78, 134, 174, 0.26)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.80)';
    ctx.lineWidth = 2.0 * px;
    ctx.beginPath();
    ctx.moveTo(0.92, 0);
    ctx.lineTo(0.57, -0.07);
    ctx.quadraticCurveTo(0.32, -0.17, -0.08, -0.15);
    ctx.quadraticCurveTo(-0.46, -0.11, -0.78, 0);
    ctx.quadraticCurveTo(-0.46, 0.11, -0.08, 0.16);
    ctx.quadraticCurveTo(0.32, 0.17, 0.57, 0.07);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Layer 3: Articulated Avian Skeleton (skull, braced spine, ribs, wing bones)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.68)';
    ctx.lineWidth = 1.9 * px;
    ctx.beginPath();
    ctx.moveTo(0.9, 0);
    ctx.lineTo(0.58, -0.055);
    ctx.arc(0.49, -0.015, 0.075, -0.9, 1.0);
    ctx.lineTo(0.9, 0);
    ctx.stroke();

    ctx.setLineDash([4 * px, 3 * px]);
    ctx.beginPath();
    ctx.moveTo(0.42, -0.01);
    ctx.lineTo(-0.62, -0.01);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.lineWidth = 1.45 * px;
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.54)';
    for (let r = 0; r < 5; r++) {
      const rx = 0.12 - r * 0.085;
      ctx.beginPath();
      ctx.moveTo(rx, -0.02);
      ctx.quadraticCurveTo(rx - 0.03, 0.09, rx + 0.01, 0.115);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0.1, 0.02);
    ctx.lineTo(-0.04, elbowY * 0.72);
    ctx.lineTo(tipX * 0.85, tipY * 0.82);
    ctx.stroke();

    // Layer 4: Connected Organs
    // 4a. Subcutaneous Air-Sac Airbags (throat, neck, chest)
    const abScale = 0.45 + ep.airbagInflate * 0.72;
    ctx.fillStyle =
      ep.impactPulse > 0.2
        ? `rgba(253, 224, 71, ${0.42 + ep.impactPulse * 0.45})`
        : `rgba(56, 232, 255, ${0.28 + ep.airbagInflate * 0.34})`;
    ctx.strokeStyle = ep.impactPulse > 0.2 ? '#fde047' : '#38e8ff';
    ctx.lineWidth = 1.6 * px;
    const sacs = [
      { x: 0.34, y: 0.055, rx: 0.1 * abScale, ry: 0.058 * abScale },
      { x: 0.19, y: 0.085, rx: 0.13 * abScale, ry: 0.064 * abScale },
      { x: 0.38, y: -0.075, rx: 0.075 * abScale, ry: 0.035 * abScale },
    ];
    for (const sac of sacs) {
      ctx.beginPath();
      ctx.ellipse(sac.x, sac.y, sac.rx, sac.ry, 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 4b. Sealed Nostrils & Nictitating Goggle highlight
    ctx.fillStyle = '#a5f3fc';
    ctx.beginPath();
    ctx.arc(0.63, -0.028, 0.022, 0, Math.PI * 2);
    ctx.fill();

    // 4c. Dorsal Aorta
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.82)';
    ctx.lineWidth = 1.7 * px;
    ctx.beginPath();
    ctx.moveTo(0.48, -0.02);
    ctx.quadraticCurveTo(0.24, 0.01, 0.06, 0.03);
    ctx.lineTo(-0.34, 0);
    ctx.stroke();

    // 4d. Lungs compressing smoothly with water pressure
    const lungScale = 1 / (1 + Math.max(0, -ep.altM) / 14);
    ctx.fillStyle = 'rgba(255, 154, 182, 0.56)';
    ctx.strokeStyle = 'rgba(255, 228, 236, 0.88)';
    ctx.lineWidth = 1.2 * px;
    ctx.beginPath();
    ctx.ellipse(-0.08, -0.045, 0.105 * lungScale, 0.048 * lungScale, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4e. Iconic Beating Heart
    const hx = 0.06;
    const hy = 0.032;
    const hGlow = ctx.createRadialGradient(hx, hy, 0.005, hx, hy, 0.095 * heartPulse);
    hGlow.addColorStop(0, 'rgba(255, 59, 92, 0.58)');
    hGlow.addColorStop(1, 'rgba(255, 59, 92, 0)');
    ctx.fillStyle = hGlow;
    ctx.beginPath();
    ctx.arc(hx, hy, 0.095 * heartPulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(0.052 * heartPulse, 0.052 * heartPulse);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.moveTo(0, 0.65);
    ctx.bezierCurveTo(-0.95, 0.15, -0.95, -0.85, 0, -0.25);
    ctx.bezierCurveTo(0.95, -0.85, 0.95, 0.15, 0, 0.65);
    ctx.fill();
    ctx.restore();

    // 4f. Stomach / Crop filling live with swallowed sardine in Ch 4
    ctx.strokeStyle = '#4ade80';
    ctx.fillStyle = `rgba(74, 222, 128, ${0.15 + ep.stomachFill * 0.52})`;
    ctx.lineWidth = 1.3 * px;
    ctx.beginPath();
    ctx.ellipse(-0.26, 0.042, 0.11, 0.048, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
  ctx.restore();
  endHeroInspect(ctx, gannetInspect);

  ctx.restore(); // end world-stage micro-shake wrapper

  // 6. Layer 5 Upright Museum-Diagram Organ Pills (shared helper + right-edge telemetry clearance)
  const compact = width < 640;
  const cardW = compact ? 112 : 140;
  const rightMargin = cardW + 26;
  if (xa > 0.04) {
    const airbagPos = toScreen(0.24, 0.08);
    const nostrilPos = toScreen(0.64, -0.025);
    const heartPos = toScreen(0.06, 0.032);
    const lungsPos = toScreen(-0.08, -0.045);
    const stomachPos = toScreen(-0.26, 0.042);

    const airText =
      ep.impactPulse > 0.25
        ? `Airbags: CUSHIONING (${ep.gForce.toFixed(0)} g)`
        : ep.airbagInflate > 0.65
          ? 'Chest Airbags: INFLATED'
          : 'Chest Airbags: Ready';

    const pills: XrayOrganPillInput[] = [
      {
        organ: airbagPos,
        slot: { x: airbagPos.x + 114, y: airbagPos.y - 34 },
        text: airText,
        color: ep.impactPulse > 0.25 ? '#fde047' : '#38e8ff',
      },
      {
        organ: nostrilPos,
        slot: { x: nostrilPos.x + 118, y: nostrilPos.y - 72 },
        text: 'Sealed Nostrils • Goggles ON',
        color: '#a5f3fc',
      },
      {
        organ: heartPos,
        slot: { x: heartPos.x - 124, y: heartPos.y + 28 },
        text: `♥ ${Math.round(ep.bpm)} bpm${ep.bpm < 80 ? ' • Bradycardia' : ''}`,
        color: '#ff5c7c',
      },
      {
        organ: lungsPos,
        slot: { x: lungsPos.x - 124, y: lungsPos.y - 26 },
        text: `Lungs • ${ep.pressureAtm.toFixed(1)} atm`,
        color: '#ff9ab6',
      },
    ];
    if (ep.stomachFill > 0.2) {
      pills.push({
        organ: stomachPos,
        slot: { x: stomachPos.x - 122, y: stomachPos.y + 62 },
        text: 'Sardine Swallowed Underwater',
        color: '#4ade80',
      });
    }
    drawXrayOrganPills(ctx, rctx, pills, width, height, xa, {
      exclusions: [gannetTelemetryCardRect(width, height)],
      onHero: true,
    });
  }

  // 7. Documentary Forensic Replay Vignette, Rewind Flash, Top-Center Pills & Stacked Badges
  if (ep.replayActive && ep.slowMoAmt > 0.02) {
    ctx.save();
    const vg = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.26,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.74
    );
    vg.addColorStop(0, 'rgba(3, 14, 28, 0)');
    vg.addColorStop(1, `rgba(2, 10, 22, ${0.38 * ep.slowMoAmt})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  if (ep.rewindFlash > 0.01) {
    ctx.fillStyle = `rgba(214, 244, 255, ${ep.rewindFlash * 0.24})`;
    ctx.fillRect(0, 0, width, height);
  }

  const replayCenterX = Math.min(width * 0.48, width - rightMargin - 140);
  if (ep.chapter === 1 && ep.ch2Beat === 'rewind') {
    ctx.save();
    ctx.font = '800 11.5px Outfit, Nunito, sans-serif';
    const label = '↺  REWINDING 98 km/h ENTRY…';
    const pillW = Math.max(216, ctx.measureText(label).width + 28);
    const pillH = 26;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = 94;
    ctx.fillStyle = 'rgba(6, 20, 38, 0.88)';
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.85)';
    ctx.lineWidth = 1.4;
    rctx.roundRect(ctx, pillX, pillY, pillW, pillH, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#cffafe';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + pillW * 0.5, pillY + pillH * 0.5 + 0.5);
    ctx.restore();
  } else if (ep.replayActive) {
    ctx.save();
    ctx.font = '800 11.5px Outfit, Nunito, sans-serif';
    const label = '↺  SLOW-MO REPLAY • 0.22× IMPACT';
    const pillW = Math.max(246, ctx.measureText(label).width + 38);
    const pillH = 28;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = 94;
    ctx.fillStyle = 'rgba(6, 20, 38, 0.88)';
    ctx.strokeStyle = 'rgba(245, 185, 66, 0.85)';
    ctx.lineWidth = 1.4;
    rctx.roundRect(ctx, pillX, pillY, pillW, pillH, 14);
    ctx.fill();
    ctx.stroke();

    const pulse = 0.55 + 0.45 * Math.sin(liveT * 5.2);
    ctx.fillStyle = `rgba(245, 185, 66, ${pulse})`;
    ctx.beginPath();
    ctx.arc(pillX + 16, pillY + pillH * 0.5, 4.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + pillW * 0.5 + 7, pillY + pillH * 0.5 + 0.5);
    ctx.restore();
  }

  // Tier 3 Kinetic Story-Beat Badges (stacked cleanly below replay pill at y >= 138!)
  if (ep.chapter === 1 && ep.ch2Beat === 'real_speed' && t >= 33.6 && t < 35.9) {
    drawCuttlefishKineticBadge(ctx, rctx, replayCenterX, 108, '1.0× REAL SPEED • 98 km/h IMPACT!', '#38e8ff', width, height);
  } else if (ep.replayActive && ep.impactPulse > 0.28) {
    drawCuttlefishKineticBadge(ctx, rctx, replayCenterX, 138, '19 g IMPACT • CHEST AIRBAGS CUSHION', '#fde047', width, height);
  }

  // 8. Tier 4 Right-Edge Ballistic Telemetry Card
  gnDrawBallisticTelemetryCard(ctx, rctx, ep, width, height);

  // 9. Interactive Hover Highlight Ring
  if (hoveredTarget?.kind === 'episode_feature') {
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    const haloInspect = hoveredTarget.featureId !== 'gannet_baitball' && beginHeroInspect(ctx, rctx, false);
    ctx.beginPath();
    if (hoveredTarget.featureId === 'gannet_beak_skull') {
      const p = toScreen(0.66, -0.01);
      ctx.arc(p.x, p.y, Math.max(22, L * 0.24), 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'gannet_airbags') {
      const p = toScreen(0.24, 0.06);
      ctx.arc(p.x, p.y, Math.max(26, L * 0.26), 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'gannet_wings') {
      const p = toScreen(-0.12, elbowY * 0.65);
      ctx.arc(p.x, p.y, Math.max(30, L * 0.34), 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'gannet_baitball') {
      ctx.ellipse(ballX, ballY, 155, 78, 0, 0, Math.PI * 2);
    }
    ctx.stroke();
    endHeroInspect(ctx, haloInspect);
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.restore();
}

/** Screen rect of the Gannet Ballistic Telemetry card (Tier 4). */
export function gannetTelemetryCardRect(width: number, height: number): HudRect {
  const compact = width < 640;
  const w = compact ? 112 : 140;
  const h = (compact ? 58 : 96) + 122;
  const x = width - w - (compact ? 10 : 16);
  const y = compact ? 100 : Math.max(230, Math.min(height - h - 148, height * 0.34));
  return { x, y, w, h };
}

function gnDrawBallisticTelemetryCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: GannetPlungeState,
  width: number,
  height: number
): void {
  const { x: bx, y: by, w: boxW, h: boxH } = gannetTelemetryCardRect(width, height);
  const trackH = boxH - 122;

  ctx.save();
  ctx.fillStyle = 'rgba(4, 12, 28, 0.82)';
  rctx.roundRect(ctx, bx, by, boxW, boxH, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 226, 255, 0.24)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#38e8ff';
  ctx.font = '800 9.5px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BALLISTIC TELEMETRY', bx + boxW * 0.5, by + 16);

  // Altitude / Depth vertical gauge (+30 m -> 0 m -> -12 m)
  const tx = bx + 12;
  const ty = by + 24;
  const tw = boxW - 24;
  const tg = ctx.createLinearGradient(0, ty, 0, ty + trackH);
  tg.addColorStop(0, 'rgba(56, 189, 248, 0.32)');
  tg.addColorStop(0.7, 'rgba(186, 230, 253, 0.24)');
  tg.addColorStop(0.72, 'rgba(14, 116, 144, 0.52)');
  tg.addColorStop(1, 'rgba(4, 20, 40, 0.84)');
  ctx.fillStyle = tg;
  rctx.roundRect(ctx, tx, ty, tw, trackH, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.stroke();

  const waterLineY = ty + trackH * (30 / 42);
  ctx.strokeStyle = 'rgba(224, 247, 255, 0.82)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(tx + 2, waterLineY);
  ctx.lineTo(tx + tw - 2, waterLineY);
  ctx.stroke();

  const altFrac = gnClamp01((30 - ep.altM) / 42);
  const markerY = ty + 4 + altFrac * (trackH - 8);
  ctx.fillStyle = '#fbbf24';
  rctx.roundRect(ctx, tx + 6, markerY - 2.5, tw - 12, 5, 2.5);
  ctx.fill();

  const peakHold = ep.chapter === 1 && ep.ch2Beat === 'real_speed' && ep.impactU >= 0.95;
  const rows: ReadonlyArray<[string, string, boolean]> = [
    ['Alt / Depth', `${ep.altM >= 0 ? '+' : ''}${ep.altM.toFixed(1)} m`, false],
    ['Speed', peakHold ? '98 km/h PK' : `${Math.round(ep.speedKmh)} km/h`, peakHold],
    ['Impact', peakHold ? '19.0 g PK' : `${ep.gForce.toFixed(1)} g`, peakHold],
    ['Heart', `${Math.round(ep.bpm)} bpm`, false],
  ];
  let ry = ty + trackH + 17;
  for (const [label, val, isPeak] of rows) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9ec2dc';
    ctx.font = '700 10px Nunito, sans-serif';
    ctx.fillText(label, bx + 11, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = isPeak ? '#fde047' : '#f8fbff';
    ctx.font = '800 11px Nunito, sans-serif';
    ctx.fillText(val, bx + boxW - 11, ry);
    ry += 16;
  }

  const hot = ep.impactPulse > 0.25 || ep.airbagInflate > 0.68 || peakHold;
  const badgeText =
    ep.impactPulse > 0.25
      ? 'Airbags: CUSHIONING'
      : ep.airbagInflate > 0.68
        ? 'Airbags: INFLATED'
        : ep.altM < 0
          ? 'Airbags: Compressed'
          : 'Airbags: Standby';
  ctx.fillStyle = hot ? 'rgba(251, 191, 36, 0.22)' : 'rgba(56, 232, 255, 0.14)';
  ctx.strokeStyle = hot ? 'rgba(251, 191, 36, 0.72)' : 'rgba(56, 232, 255, 0.35)';
  rctx.roundRect(ctx, bx + 10, ry - 4, boxW - 20, 20, 7);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = hot ? '#fef3c7' : '#cffafe';
  ctx.font = '800 9.5px Nunito, sans-serif';
  ctx.fillText(badgeText, bx + boxW * 0.5, ry + 9.5);
  ctx.restore();
}

// ============================================================================
// Episode 15: Giant Australian Cuttlefish — "The Living Hypnotic Billboard"
// ============================================================================

const CUTTLEFISH_KELP = Array.from({ length: 14 }, (_, i) => ({
  xFrac: 0.04 + (i / 13) * 0.92 + Math.sin(i * 4.1) * 0.025,
  heightFrac: 0.24 + (((i * 37) % 100) / 100) * 0.34,
  width: 14 + (i % 4) * 5,
  phase: i * 1.13,
  hue: 84 + (i % 5) * 8,
  back: i % 2 === 0,
}));

const CUTTLEFISH_MOTES = Array.from({ length: 48 }, (_, i) => ({
  x: ((i * 73.1) % 100) / 100,
  y: ((i * 41.7) % 100) / 100,
  r: 1.1 + (i % 3) * 0.75,
  sp: 0.004 + (i % 5) * 0.0022,
  ph: i * 0.7,
}));

const CUTTLEFISH_REEF_FISH = Array.from({ length: 5 }, (_, i) => ({
  baseX: 0.16 + i * 0.17,
  baseY: 0.24 + (i % 3) * 0.06,
  speed: 0.015 + (i % 3) * 0.005,
  ph: i * 1.7,
}));

function drawCuttlefishKelpLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  backLayer: boolean
): void {
  ctx.save();
  for (const k of CUTTLEFISH_KELP) {
    if (k.back !== backLayer) continue;
    const baseX = k.xFrac * w;
    const baseY = h * 0.84;
    const kh = k.heightFrac * h;
    const sway = Math.sin(t * 0.9 + k.phase) * 22;
    ctx.strokeStyle = backLayer
      ? `hsla(${k.hue}, 32%, 22%, 0.45)`
      : `hsla(${k.hue}, 38%, 26%, 0.62)`;
    ctx.lineWidth = backLayer ? 3 : 4;
    ctx.beginPath();
    ctx.moveTo(baseX, baseY);
    ctx.bezierCurveTo(
      baseX + sway * 0.4,
      baseY - kh * 0.35,
      baseX - sway * 0.3,
      baseY - kh * 0.7,
      baseX + sway,
      baseY - kh
    );
    ctx.stroke();

    for (let b = 1; b <= 5; b++) {
      const f = b / 5;
      const bx = baseX + sway * f * f;
      const by = baseY - kh * f;
      const dir = b % 2 === 0 ? 1 : -1;
      ctx.fillStyle = backLayer
        ? `hsla(${k.hue}, 36%, 24%, 0.38)`
        : `hsla(${k.hue}, 42%, 28%, 0.56)`;
      ctx.beginPath();
      ctx.ellipse(
        bx + dir * k.width * 0.9,
        by,
        k.width * 1.1,
        k.width * 0.36,
        dir * 0.42 + Math.sin(t + k.phase + b) * 0.14,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCuttlefishHeartShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  glow: string
): void {
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 2.4);
  g.addColorStop(0, glow);
  g.addColorStop(1, 'rgba(255,59,92,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.85);
  ctx.bezierCurveTo(-r * 1.25, r * 0.1, -r * 1.15, -r * 1.05, 0, -r * 0.35);
  ctx.bezierCurveTo(r * 1.15, -r * 1.05, r * 1.25, r * 0.1, 0, r * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Screen rect of the Cuttlefish Skin & Buoyancy card (Tier 4). */
export function cuttlefishTelemetryCardRect(w: number, h: number): HudRect {
  const boxW = 148;
  const boxH = 196;
  return { x: w - boxW - 14, y: Math.max(96, Math.min(h - 142 - boxH, h * 0.5 - boxH * 0.5)), w: boxW, h: boxH };
}

function drawCuttlefishTelemetryCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: CuttlefishHypnosisState,
  t: number,
  w: number,
  h: number
): void {
  const { x: bx, y: by, w: boxW, h: boxH } = cuttlefishTelemetryCardRect(w, h);

  ctx.save();
  ctx.fillStyle = 'rgba(4, 14, 28, 0.80)';
  ctx.strokeStyle = 'rgba(110, 231, 224, 0.24)';
  ctx.lineWidth = 1;
  rctx.roundRect(ctx, bx, by, boxW, boxH, 14);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#38e8ff';
  ctx.font = '800 9.5px Outfit, Nunito, sans-serif';
  ctx.fillText('SKIN & BUOYANCY', bx + boxW * 0.5, by + 17);

  // Live miniature Passing Cloud / Camo strip
  const sx = bx + 11;
  const sy = by + 25;
  const sw = boxW - 22;
  const sh = 34;
  ctx.save();
  rctx.roundRect(ctx, sx, sy, sw, sh, 8);
  ctx.clip();
  if (ep.camoAmount > 0.5) {
    ctx.fillStyle = '#47483f';
    ctx.fillRect(sx, sy, sw, sh);
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(101,163,13,0.45)' : 'rgba(28,25,23,0.45)';
      ctx.beginPath();
      ctx.ellipse(sx + ((i * 19) % sw), sy + ((i * 13) % sh), 11, 5, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#8b5e3c';
    ctx.fillRect(sx, sy, sw, sh);
    const wp = t * 2.5 * Math.PI * 2;
    for (let pxOff = 0; pxOff < sw; pxOff += 2) {
      const u = pxOff / sw;
      const v = Math.sin(u * 12 - wp) * ep.cloudAmp;
      if (v > 0.05) {
        ctx.fillStyle = `rgba(15, 10, 8, ${v * 0.9})`;
        ctx.fillRect(sx + pxOff, sy, 2, sh);
      } else if (v < -0.45) {
        ctx.fillStyle = `rgba(34, 211, 238, ${(-v - 0.45) * 1.4})`;
        ctx.fillRect(sx + pxOff, sy, 2, sh);
      }
    }
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  rctx.roundRect(ctx, sx, sy, sw, sh, 8);
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(240, 249, 255, 0.92)';
  ctx.font = '800 9px Nunito, sans-serif';
  const waveLbl = ep.cloudHz > 0.1 ? `${ep.cloudHz.toFixed(1)} Hz` : ep.camoAmount > 0.5 ? 'ROCK' : 'IDLE';
  ctx.fillText(waveLbl, sx + sw - 5, sy + sh - 5);

  // Telemetry rows (Beat 3a aftermath holds golden PK readouts!)
  const papPct = Math.round(ep.papillaeAmount * 100);
  const peakHold = ep.chapter === 2 && ep.ch3Beat === 'real_speed' && ep.strikeU >= 0.95;
  const rows: ReadonlyArray<[string, string, boolean]> =
    ep.chapter === 2
      ? [
          ['Harpoon', peakHold ? '25 ms PK' : ep.strikeU > 0.01 ? `${ep.strikeMs.toFixed(1)} ms` : 'Coiled', peakHold],
          ['Club Speed', peakHold ? '15.0 m/s PK' : `${ep.clubSpeedMps.toFixed(1)} m/s`, peakHold],
          ['Cuttlebone', `${ep.cuttleboneGasPct}% Gas`, false],
          ['3 Hearts', `${Math.round(ep.bpm)} bpm`, false],
        ]
      : [
          ['3D Papillae', `${papPct}%`, false],
          ['Cuttlebone', `${ep.cuttleboneGasPct}% Gas`, false],
          ['Depth', `${ep.depthM.toFixed(1)} m`, false],
          ['3 Hearts', `${Math.round(ep.bpm)} bpm`, false],
        ];
  let ry = sy + sh + 18;
  for (const [label, val, isPeak] of rows) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9ec2dc';
    ctx.font = '700 10px Nunito, sans-serif';
    ctx.fillText(label, bx + 11, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = isPeak ? '#fde047' : '#f8fbff';
    ctx.font = '800 11px Nunito, sans-serif';
    ctx.fillText(val, bx + boxW - 11, ry);
    ry += 17;
  }

  // Papillae progress bar
  const barY = ry - 6;
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  rctx.roundRect(ctx, bx + 11, barY, boxW - 22, 5, 3);
  ctx.fill();
  ctx.fillStyle = '#34d399';
  rctx.roundRect(ctx, bx + 11, barY, Math.max(4, (boxW - 22) * ep.papillaeAmount), 5, 3);
  ctx.fill();

  // Status badge
  const isHot = ep.inBulletTime || ep.cloudAmp > 0.35 || peakHold;
  const isAlert = ep.inkActive && ep.inkAge < 6;
  const badgeY = barY + 13;
  ctx.fillStyle = isAlert
    ? 'rgba(167, 139, 250, 0.24)'
    : isHot
      ? 'rgba(251, 191, 36, 0.22)'
      : 'rgba(56, 232, 255, 0.14)';
  ctx.strokeStyle = isAlert
    ? 'rgba(167, 139, 250, 0.74)'
    : isHot
      ? 'rgba(251, 191, 36, 0.72)'
      : 'rgba(56, 232, 255, 0.35)';
  rctx.roundRect(ctx, bx + 10, badgeY, boxW - 20, 22, 8);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = isAlert ? '#f5f3ff' : isHot ? '#fef3c7' : '#cffafe';
  ctx.font = '800 9.2px Nunito, sans-serif';
  ctx.fillText(ep.phaseLabel.toUpperCase(), bx + boxW * 0.5, badgeY + 14);

  ctx.restore();
}

export function drawCuttlefishHypnosisEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: CuttlefishHypnosisState,
  hoveredTarget: HoveredTarget | null,
  _cameraX: number,
  _cameraDepth: number,
  _pxPerMeter: number,
  time: number,
  width: number,
  height: number,
  xrayAlpha: number
): void {
  const storyT = getEpisodeStoryTime(ep);
  // Drive all continuous living/ambient motion from `state.time` so narrator boundary holds never freeze the ocean
  const t = Number.isFinite(time) && time > 0 ? time : storyT;
  const w = width;
  const h = height;
  ep.sceneWidthPx = w;
  ep.sceneHeightPx = h;
  const xa = Math.max(0, Math.min(1, xrayAlpha));

  const zoom = 1 + ep.bulletBlend * 0.13;
  const zoomPivotX = w * 0.54;
  const zoomPivotY = h * 0.68;
  let shakeX = 0;
  let shakeY = 0;
  if (ep.chapter === 2 && ep.ch3Beat === 'real_speed' && storyT >= 49.42 && storyT <= 49.84) {
    const kS = 1 - (storyT - 49.42) / 0.42;
    shakeX = Math.sin((storyT - 49.42) * 90) * 3.5 * kS;
    shakeY = Math.cos((storyT - 49.42) * 115) * 2.5 * kS;
  }

  // 1. Temperate Upper Spencer Gulf 2–8 m Kelp Reef Stage (Air Band + Waves + Light Gradient)
  const surfaceBaseY = Math.max(58, h * 0.12) - (zoom - 1) * h * 0.26;
  const waveY = (x: number): number =>
    surfaceBaseY +
    Math.sin(x * 0.011 + t * 1.35) * 6.0 +
    Math.sin(x * 0.024 - t * 0.95) * 3.0 +
    Math.cos(x * 0.006 + t * 0.55) * 2.2;
  const backWaveY = (x: number): number =>
    surfaceBaseY -
    4 +
    Math.sin(x * 0.009 - t * 0.85 + 1.4) * 4.8 +
    Math.cos(x * 0.02 + t * 0.65) * 2.2;

  // Austral-winter sunlit air band
  const skyGrad = ctx.createLinearGradient(0, 0, 0, surfaceBaseY + 18);
  skyGrad.addColorStop(0, '#4986b0');
  skyGrad.addColorStop(0.42, '#82c1de');
  skyGrad.addColorStop(0.78, '#cfeaf4');
  skyGrad.addColorStop(1, '#efeede');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, surfaceBaseY + 28);

  // Broad drifting atmospheric brightness swells hinting at sun & passing clouds
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let sIdx = 0; sIdx < 3; sIdx++) {
    const sx = w * (0.2 + sIdx * 0.31) + Math.sin(t * 0.28 + sIdx * 2.1) * w * 0.09;
    const rad = Math.max(w * 0.24, 210);
    const ag = ctx.createRadialGradient(sx, surfaceBaseY * 0.55, 8, sx, surfaceBaseY * 0.55, rad);
    const warmStrength = sIdx === 1 ? 0.24 : 0.15;
    ag.addColorStop(0, sIdx === 1 ? `rgba(254, 243, 199, ${warmStrength})` : `rgba(224, 242, 254, ${warmStrength})`);
    ag.addColorStop(1, 'rgba(224, 242, 254, 0)');
    ctx.fillStyle = ag;
    ctx.fillRect(0, 0, w, surfaceBaseY + 24);
  }
  ctx.restore();

  // Secondary far-side wave swell behind main waterline
  ctx.fillStyle = 'rgba(14, 120, 142, 0.56)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 24; x += 24) {
    ctx.lineTo(x, backWaveY(x));
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Water column clipped cleanly beneath undulating wave surface
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 24; x += 24) {
    ctx.lineTo(x, waveY(x));
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.clip();

  const bg = ctx.createLinearGradient(0, surfaceBaseY - 10, 0, h);
  bg.addColorStop(0, '#1696ab');
  bg.addColorStop(0.28, '#0c566d');
  bg.addColorStop(0.68, '#062b40');
  bg.addColorStop(1, '#031522');
  ctx.fillStyle = bg;
  ctx.fillRect(0, surfaceBaseY - 20, w, h - surfaceBaseY + 20);

  // Shimmering Snell's-window underside band directly beneath the waves
  ctx.fillStyle = 'rgba(178, 244, 252, 0.20)';
  ctx.beginPath();
  for (let x = 0; x <= w + 24; x += 24) {
    if (x === 0) ctx.moveTo(x, waveY(x));
    else ctx.lineTo(x, waveY(x));
  }
  for (let x = w + 24; x >= 0; x -= 24) {
    ctx.lineTo(x, waveY(x) + 17 + Math.sin(x * 0.018 - t * 1.6) * 5);
  }
  ctx.closePath();
  ctx.fill();

  // Varying-intensity light shafts anchored to the waves
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 9; i++) {
    const bx = w * (0.04 + i * 0.115) + Math.sin(t * 0.55 + i * 1.6) * 22;
    const wyTop = waveY(bx);
    const bw = 42 + (i % 3) * 26;
    const intensity = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.42 + i * 1.9));
    const isWarm = i % 3 === 1;
    const rayGrad = ctx.createLinearGradient(bx, wyTop, bx - 68, h * 0.88);
    rayGrad.addColorStop(
      0,
      isWarm ? `rgba(254, 243, 199, ${0.22 * intensity})` : `rgba(154, 242, 244, ${0.24 * intensity})`
    );
    rayGrad.addColorStop(
      0.55,
      isWarm ? `rgba(253, 224, 71, ${0.06 * intensity})` : `rgba(56, 210, 220, ${0.08 * intensity})`
    );
    rayGrad.addColorStop(1, 'rgba(56, 210, 220, 0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(bx - bw * 0.42, wyTop);
    ctx.lineTo(bx + bw * 0.58, wyTop);
    ctx.lineTo(bx + bw * 1.25 - 74, h * 0.88);
    ctx.lineTo(bx - bw * 0.9 - 74, h * 0.88);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle upper-water refraction shimmer streaks
  for (let sIdx = 0; sIdx < 5; sIdx++) {
    const bandY = surfaceBaseY + 26 + ((h * 0.54 - surfaceBaseY) * sIdx) / 4;
    const drift = Math.sin(t * 0.65 + sIdx * 1.7);
    const alpha = 0.045 + 0.035 * (0.5 + 0.5 * Math.cos(t * 0.9 + sIdx * 2.3));
    ctx.strokeStyle =
      sIdx % 2 === 0 ? `rgba(236, 253, 245, ${alpha})` : `rgba(125, 211, 252, ${alpha * 1.1})`;
    ctx.lineWidth = 3.2 + (sIdx % 2) * 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const xStart = w * (0.04 + (sIdx % 2) * 0.06);
    const xEnd = w * (0.86 - ((sIdx + 1) % 2) * 0.08);
    for (let x = xStart; x <= xEnd; x += 28) {
      const sy = bandY + Math.sin(x * 0.015 + t * (1.1 + sIdx * 0.14) + sIdx) * (5 + drift * 2.5);
      if (x === xStart) ctx.moveTo(x, sy);
      else ctx.lineTo(x, sy);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Crisp sunlit waterline meniscus highlight
  ctx.strokeStyle = 'rgba(240, 253, 255, 0.78)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  for (let x = 0; x <= w + 24; x += 24) {
    if (x === 0) ctx.moveTo(x, waveY(x));
    else ctx.lineTo(x, waveY(x));
  }
  ctx.stroke();
  ctx.restore(); // end underwater clip

  // Distant reef ridge & subtle temperate reef fish silhouettes
  ctx.fillStyle = 'rgba(4, 22, 34, 0.72)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.74);
  ctx.quadraticCurveTo(w * 0.22, h * 0.66, w * 0.46, h * 0.73);
  ctx.quadraticCurveTo(w * 0.72, h * 0.64, w, h * 0.72);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  for (const rf of CUTTLEFISH_REEF_FISH) {
    const fx = (((rf.baseX + t * rf.speed) % 1.15) - 0.08) * w;
    const fy = Math.max(surfaceBaseY + 26, rf.baseY * h + Math.sin(t * 1.4 + rf.ph) * 8);
    ctx.fillStyle = 'rgba(110, 231, 224, 0.20)';
    ctx.beginPath();
    ctx.ellipse(fx, fy, 8.5, 4.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fx - 7, fy);
    ctx.lineTo(fx - 12.5, fy - 3.6);
    ctx.lineTo(fx - 12.5, fy + 3.6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  drawCuttlefishKelpLayer(ctx, w, h, t, true);

  // Camera zoom + micro-shake wrapper for reef floor & actors
  ctx.save();
  ctx.translate(zoomPivotX + shakeX, zoomPivotY + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-zoomPivotX, -zoomPivotY);

  // Sandy seafloor
  const sandGrad = ctx.createLinearGradient(0, h * 0.75, 0, h);
  sandGrad.addColorStop(0, '#1e353d');
  sandGrad.addColorStop(0.35, '#152831');
  sandGrad.addColorStop(1, '#09151d');
  ctx.fillStyle = sandGrad;
  ctx.beginPath();
  ctx.moveTo(-80, h * 0.77);
  ctx.quadraticCurveTo(w * 0.35, h * 0.81, w * 0.68, h * 0.785);
  ctx.quadraticCurveTo(w * 0.86, h * 0.77, w + 80, h * 0.8);
  ctx.lineTo(w + 80, h + 80);
  ctx.lineTo(-80, h + 80);
  ctx.closePath();
  ctx.fill();

  // Left limestone reef ledge (camouflage rock home)
  const rx = w * 0.255;
  const ry = h * 0.77;
  const rockGrad = ctx.createLinearGradient(rx - 140, ry - 55, rx + 140, ry + 70);
  rockGrad.addColorStop(0, '#4d4a44');
  rockGrad.addColorStop(0.45, '#3b3c36');
  rockGrad.addColorStop(1, '#1d2426');
  ctx.fillStyle = rockGrad;
  ctx.beginPath();
  ctx.moveTo(rx - w * 0.26 - 80, h + 80);
  ctx.lineTo(rx - w * 0.26 - 80, ry + 8);
  ctx.quadraticCurveTo(rx - 95, ry - 42, rx + 15, ry - 34);
  ctx.quadraticCurveTo(rx + 115, ry - 26, rx + 155, ry + 18);
  ctx.quadraticCurveTo(rx + 185, ry + 48, rx + 200, h + 80);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 9; i++) {
    const mx = rx - 105 + i * 28;
    const my = ry - 20 + Math.sin(i * 1.9) * 14;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(101, 163, 13, 0.24)' : 'rgba(120, 113, 108, 0.28)';
    ctx.beginPath();
    ctx.ellipse(mx, my, 18 + (i % 3) * 8, 7 + (i % 2) * 4, (i - 4) * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting plankton motes (clipped cleanly below water surface)
  ctx.save();
  const motesTop = surfaceBaseY + 18;
  const motesSpan = Math.max(40, h * 0.76 - motesTop);
  for (const m of CUTTLEFISH_MOTES) {
    const mx = ((m.x + t * m.sp) % 1) * w;
    const my = motesTop + m.y * motesSpan + Math.sin(t * 0.9 + m.ph) * 6;
    ctx.fillStyle = 'rgba(186, 240, 245, 0.22)';
    ctx.beginPath();
    ctx.arc(mx, my, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2. Sculpted Ink Pseudomorph Decoy (Ch 4)
  if (ep.inkActive && ep.inkAlpha > 0.01) {
    const ix = ep.inkX * w;
    const iy = ep.inkY * h;
    const inkL = Math.min(w, h) * 0.27;
    const spread = 1 + Math.min(ep.inkAge, 14) * 0.085;
    const hoveredInk =
      hoveredTarget?.kind === 'episode_feature' &&
      hoveredTarget.featureId === 'cuttlefish_ink_decoy';

    ctx.save();
    ctx.translate(ix, iy);
    ctx.globalAlpha = ep.inkAlpha;
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2 + t * 0.2;
      const ox = (i - 3) * inkL * 0.085 * spread + Math.cos(ang) * 5 * spread;
      const oy = Math.sin(ang) * 7 * spread;
      const rxI = inkL * (0.16 + (i === 3 ? 0.08 : 0)) * spread;
      const ryI = inkL * (0.1 + (i % 2) * 0.03) * spread;
      const ig = ctx.createRadialGradient(ox, oy, 2, ox, oy, rxI);
      ig.addColorStop(0, 'rgba(6, 8, 16, 0.94)');
      ig.addColorStop(0.62, 'rgba(18, 16, 36, 0.72)');
      ig.addColorStop(1, 'rgba(30, 24, 58, 0)');
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.ellipse(ox, oy, rxI, ryI, 0.1 * (i - 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = hoveredInk ? 'rgba(196, 181, 253, 0.78)' : 'rgba(167, 139, 250, 0.28)';
    ctx.lineWidth = hoveredInk ? 2.4 : 1.6;
    ctx.beginPath();
    ctx.moveTo(-inkL * 0.28, 0);
    ctx.quadraticCurveTo(-inkL * 0.1, -inkL * 0.14 * spread, inkL * 0.22 * spread, -inkL * 0.03);
    ctx.stroke();
    ctx.restore();
  }

  // 3. Blue Swimmer Crab (Portunus armatus)
  if (ep.crabX >= 0) {
    const crx = ep.crabX * w;
    const cry = ep.crabY * h;
    const cs = Math.min(w, h) * 0.042;
    ctx.save();
    ctx.translate(crx, cry);

    if (ep.crabFrozen > 0.15 && !ep.crabHeld) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 6);
      ctx.strokeStyle = `rgba(56, 232, 255, ${0.42 * ep.crabFrozen * (0.6 + 0.4 * pulse)})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.ellipse(0, -cs * 0.1, cs * (1.35 + pulse * 0.15), cs * 0.85, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const wigg = ep.crabFrozen > 0.8 ? 0 : Math.sin(ep.crabLegPhase + i * 1.3 + side) * 0.22;
        const lx = side * cs * (0.45 + i * 0.14);
        const ly = cs * (0.05 + i * 0.06);
        ctx.beginPath();
        ctx.moveTo(side * cs * 0.35, ly * 0.5);
        ctx.lineTo(lx * 1.25, ly - cs * 0.12 + wigg * cs);
        ctx.lineTo(lx * 1.48, ly + cs * 0.36 + wigg * cs * 0.5);
        ctx.stroke();
      }
    }

    const cGrad = ctx.createRadialGradient(-cs * 0.15, -cs * 0.2, cs * 0.1, 0, 0, cs);
    cGrad.addColorStop(0, '#60a5fa');
    cGrad.addColorStop(0.55, '#1d4ed8');
    cGrad.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.moveTo(-cs * 0.95, 0);
    ctx.quadraticCurveTo(-cs * 0.55, -cs * 0.52, 0, -cs * 0.48);
    ctx.quadraticCurveTo(cs * 0.55, -cs * 0.52, cs * 0.95, 0);
    ctx.quadraticCurveTo(cs * 0.45, cs * 0.38, 0, cs * 0.36);
    ctx.quadraticCurveTo(-cs * 0.45, cs * 0.38, -cs * 0.95, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(224, 242, 254, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-cs * 0.26, -cs * 0.12, cs * 0.18, cs * 0.08, -0.2, 0, Math.PI * 2);
    ctx.ellipse(cs * 0.24, -cs * 0.1, cs * 0.16, cs * 0.07, 0.25, 0, Math.PI * 2);
    ctx.fill();

    for (const side of [-1, 1]) {
      const lift = ep.crabFrozen > 0.5 ? -0.18 : Math.sin(t * 3 + side) * 0.12;
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(side * cs * 0.42, -cs * 0.18);
      ctx.quadraticCurveTo(
        side * cs * 0.95,
        -cs * 0.55 + lift * cs,
        side * cs * 0.68,
        -cs * 0.78 + lift * cs
      );
      ctx.stroke();
      ctx.fillStyle = '#93c5fd';
      ctx.beginPath();
      ctx.ellipse(side * cs * 0.62, -cs * 0.8 + lift * cs, cs * 0.2, cs * 0.09, side * -0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const side of [-1, 1]) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(side * cs * 0.22, -cs * 0.44, cs * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(side * cs * 0.22 - 1, -cs * 0.46, cs * 0.03, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Giant Australian Cuttlefish Hero + 5-Layer Invertebrate X-Ray
  // (magnified as one unit under the 2× X-Ray Inspect Zoom)
  const cuttleInspect = beginHeroInspect(ctx, rctx);
  const cx = ep.cx * w;
  const cy = ep.cy * h;
  const L = Math.min(w, h) * 0.32;
  const px = 1 / L;

  // Siphon jet burst vortex in Ch 4
  if (ep.jetBurst > 0.05) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ep.pitchRad);
    for (let i = 0; i < 6; i++) {
      const d = (i * 0.14 + ((t * 2.2) % 0.14)) * L;
      ctx.strokeStyle = `rgba(186, 244, 255, ${0.42 * ep.jetBurst * (1 - i / 6)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(L * 0.24 + d, L * 0.14 + i * 2, L * (0.03 + i * 0.016), -0.8, 0.8);
      ctx.stroke();
    }
    ctx.restore();
  }

  const toScreen = (lx: number, ly: number): { x: number; y: number } => {
    const cos = Math.cos(ep.pitchRad);
    const sin = Math.sin(ep.pitchRad);
    const sx = cx + (lx * cos - ly * sin) * L;
    const sy = cy + (lx * sin + ly * cos) * L;
    return {
      x: zoomPivotX + (sx - zoomPivotX) * zoom + shakeX,
      y: zoomPivotY + (sy - zoomPivotY) * zoom + shakeY,
    };
  };

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ep.pitchRad);
  ctx.scale(L, L);

  const traceMantlePath = (includePapillae: boolean): void => {
    ctx.beginPath();
    ctx.moveTo(-0.48, 0.0);
    const pts = 18;
    for (let i = 1; i <= pts; i++) {
      const u = i / pts;
      const x = -0.48 + (0.22 - -0.48) * u;
      const arch = Math.sin(u * Math.PI) * 0.205;
      const bump =
        includePapillae && ep.papillaeAmount > 0.04
          ? Math.pow(Math.max(0, Math.sin(u * Math.PI * 7.5)), 2) * 0.036 * ep.papillaeAmount
          : 0;
      ctx.lineTo(x, -arch - bump);
    }
    ctx.quadraticCurveTo(0.3, -0.14, 0.34, -0.07);
    ctx.lineTo(0.36, 0.08);
    ctx.quadraticCurveTo(0.24, 0.17, 0.0, 0.185);
    ctx.quadraticCurveTo(-0.3, 0.18, -0.48, 0.0);
    ctx.closePath();
  };

  // Continuous undulating ribbon skirt fin
  ctx.save();
  ctx.globalAlpha = 1 - xa * 0.55;
  const finPhase = t * 5.2 * ep.skirtDir;
  ctx.beginPath();
  for (let i = 0; i <= 28; i++) {
    const u = i / 28;
    const x = -0.5 + 0.68 * u;
    const baseTop = -Math.sin(u * Math.PI) * 0.2;
    const wave = Math.sin(u * 14 - finPhase) * 0.038 * (1 - ep.camoAmount * 0.72);
    if (i === 0) ctx.moveTo(x, baseTop - 0.025 + wave);
    else ctx.lineTo(x, baseTop - 0.048 + wave);
  }
  for (let i = 28; i >= 0; i--) {
    const u = i / 28;
    const x = -0.5 + 0.68 * u;
    const baseBot = Math.sin(u * Math.PI) * 0.18;
    const wave = Math.sin(u * 14 - finPhase + 1.1) * 0.036 * (1 - ep.camoAmount * 0.72);
    ctx.lineTo(x, baseBot + 0.042 + wave);
  }
  ctx.closePath();
  const finGrad = ctx.createLinearGradient(-0.5, -0.25, 0.2, 0.24);
  finGrad.addColorStop(0, ep.camoAmount > 0.5 ? 'rgba(92, 95, 76, 0.65)' : 'rgba(56, 214, 218, 0.45)');
  finGrad.addColorStop(0.5, ep.camoAmount > 0.5 ? 'rgba(115, 110, 88, 0.52)' : 'rgba(198, 178, 146, 0.58)');
  finGrad.addColorStop(1, 'rgba(34, 211, 238, 0.36)');
  ctx.fillStyle = finGrad;
  ctx.fill();
  ctx.strokeStyle =
    ep.cloudAmp > 0.2
      ? `rgba(52, 211, 153, ${0.45 + 0.35 * ep.cloudAmp})`
      : 'rgba(226, 244, 255, 0.34)';
  ctx.lineWidth = 1.6 * px;
  ctx.stroke();
  ctx.restore();

  // Ballistic feeding tentacles (0.18x bullet-time in Ch 3)
  if (ep.tentacleExt > 0.01 && ep.crabX >= 0) {
    const dxC = ep.crabX * w - cx;
    const dyC = ep.crabY * h - cy;
    const crabLocalX = (dxC * Math.cos(-ep.pitchRad) - dyC * Math.sin(-ep.pitchRad)) / L;
    const crabLocalY = (dxC * Math.sin(-ep.pitchRad) + dyC * Math.cos(-ep.pitchRad)) / L;
    for (const side of [-1, 1]) {
      const sxT = 0.3;
      const syT = side * 0.028;
      const tx = sxT + 0.06 + (crabLocalX - 0.02 - (sxT + 0.06)) * ep.tentacleExt;
      const ty = syT + (crabLocalY + side * 0.032 - syT) * ep.tentacleExt;
      const midX = (sxT + tx) * 0.5;
      const midY = (syT + ty) * 0.5 + side * 0.025 * (1 - ep.tentacleExt);

      ctx.strokeStyle = 'rgba(248, 236, 216, 0.92)';
      ctx.lineWidth = 5.5 * px;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sxT, syT);
      ctx.quadraticCurveTo(midX, midY, tx, ty);
      ctx.stroke();

      if (ep.inBulletTime) {
        ctx.strokeStyle = 'rgba(56, 232, 255, 0.48)';
        ctx.lineWidth = 2.0 * px;
        ctx.stroke();
      } else if (ep.chapter === 2 && ep.ch3Beat === 'real_speed' && storyT >= 49.4 && storyT <= 49.85) {
        // Dual translucent white-cyan motion-blur streak ribbons during 1.0x real-speed snap
        const blurAlpha = 1 - Math.max(0, Math.min(1, (storyT - 49.4) / 0.45));
        ctx.strokeStyle = `rgba(224, 249, 255, ${0.72 * blurAlpha})`;
        ctx.lineWidth = 11.5 * px;
        ctx.stroke();
        ctx.strokeStyle = `rgba(56, 232, 255, ${0.48 * blurAlpha})`;
        ctx.lineWidth = 17.5 * px;
        ctx.stroke();
      }

      if (xa > 0.05) {
        // Radiographic striated fast-twitch core fibers inside extended feeding tentacles
        ctx.strokeStyle = `rgba(253, 224, 71, ${0.78 * xa})`;
        ctx.lineWidth = 1.6 * px;
        ctx.setLineDash([4 * px, 3 * px]);
        ctx.beginPath();
        ctx.moveTo(sxT, syT);
        ctx.quadraticCurveTo(midX, midY, tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.fillStyle = '#fde6d2';
      ctx.beginPath();
      ctx.ellipse(tx, ty, 0.046, 0.022, Math.atan2(ty - midY, tx - midX), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fb923c';
      for (let sc = -1; sc <= 1; sc++) {
        ctx.beginPath();
        ctx.arc(tx + sc * 0.014, ty - side * 0.008, 0.006, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Eight articulated outer arms
  ctx.save();
  ctx.globalAlpha = 1 - xa * 0.68;
  const armAngles = [-0.42, -0.26, -0.12, -0.02, 0.06, 0.16, 0.28, 0.42];
  for (let i = 0; i < armAngles.length; i++) {
    const baseA = armAngles[i]!;
    const spread = baseA * (0.42 + ep.armFlare * 1.45);
    const wave = Math.sin(t * 2.8 + i * 0.7) * 0.03 * (1 - ep.camoAmount * 0.8);
    const len = 0.24 - Math.abs(baseA) * 0.12;
    const ax = 0.33;
    const ay = baseA * 0.13;
    const ex = ax + Math.cos(spread + wave) * len;
    const ey = ay + Math.sin(spread + wave) * len;

    ctx.strokeStyle = ep.camoAmount > 0.5 ? '#5c584e' : i % 2 === 0 ? '#a87e58' : '#7c5334';
    ctx.lineWidth = (9 - Math.abs(baseA) * 6) * px;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + ex) * 0.55, (ay + ey) * 0.5 + wave * 0.5, ex, ey);
    ctx.stroke();

    if (ep.cloudAmp > 0.1) {
      const band = 0.5 + 0.5 * Math.sin(t * ep.cloudHz * Math.PI * 2 - 4.2);
      ctx.strokeStyle = `rgba(52, 211, 153, ${0.45 * ep.cloudAmp * band})`;
      ctx.lineWidth = 3 * px;
      ctx.stroke();
    }
  }
  ctx.restore();

  // Natural exterior mantle + 3D camo + traveling Passing Cloud shader
  ctx.save();
  ctx.globalAlpha = 1 - xa * 0.74;
  traceMantlePath(true);

  const mGrad = ctx.createLinearGradient(0, -0.22, 0, 0.2);
  if (ep.camoAmount > 0.5) {
    mGrad.addColorStop(0, '#5a594e');
    mGrad.addColorStop(0.55, '#47483f');
    mGrad.addColorStop(1, '#313633');
  } else {
    mGrad.addColorStop(0, '#c8b496');
    mGrad.addColorStop(0.52, '#8b5e3c');
    mGrad.addColorStop(1, '#d8ccb8');
  }
  ctx.fillStyle = mGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  if (ep.camoAmount > 0.04) {
    ctx.globalAlpha = (1 - xa * 0.74) * ep.camoAmount;
    for (let i = 0; i < 16; i++) {
      const pxM = -0.42 + (i % 8) * 0.105;
      const pyM = -0.14 + Math.floor(i / 8) * 0.16 + Math.sin(i * 2.3) * 0.04;
      ctx.fillStyle =
        i % 3 === 0
          ? 'rgba(101, 163, 13, 0.52)'
          : i % 3 === 1
            ? 'rgba(40, 38, 34, 0.55)'
            : 'rgba(168, 162, 150, 0.42)';
      ctx.beginPath();
      ctx.ellipse(pxM, pyM, 0.075, 0.042, i * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (ep.cloudAmp > 0.02) {
    const wavePhase = t * 2.5 * Math.PI * 2;
    const slices = 38;
    for (let s = 0; s < slices; s++) {
      const u = s / slices;
      const sxS = -0.5 + 0.88 * u;
      const swS = 0.88 / slices + 0.004;
      const val = Math.sin(u * 13.5 - wavePhase);
      if (val > 0.05) {
        const darkA = Math.pow(val, 1.35) * 0.88 * ep.cloudAmp * (1 - xa * 0.74);
        ctx.fillStyle = `rgba(18, 12, 10, ${darkA})`;
        ctx.fillRect(sxS, -0.25, swS, 0.5);
      } else if (val < -0.55) {
        const iridA = Math.pow((-val - 0.55) / 0.45, 1.2) * 0.78 * ep.cloudAmp * (1 - xa * 0.74);
        ctx.fillStyle =
          s % 2 === 0
            ? `rgba(34, 211, 238, ${iridA})`
            : `rgba(52, 211, 153, ${iridA})`;
        ctx.fillRect(sxS, -0.25, swS, 0.5);
      }
    }
  }
  ctx.restore();

  // Iconic W-shaped horizontal pupil
  const ex = 0.255;
  const ey = -0.042;
  ctx.fillStyle = ep.camoAmount > 0.6 ? '#6b6758' : '#d9a441';
  ctx.beginPath();
  ctx.ellipse(ex, ey, 0.046, 0.036, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.72)';
  ctx.lineWidth = 1.4 * px;
  ctx.stroke();

  ctx.strokeStyle = '#050811';
  ctx.lineWidth = 3.2 * px;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(ex - 0.028, ey - 0.008);
  ctx.lineTo(ex - 0.014, ey + 0.01);
  ctx.lineTo(ex, ey - 0.006);
  ctx.lineTo(ex + 0.014, ey + 0.01);
  ctx.lineTo(ex + 0.028, ey - 0.008);
  ctx.stroke();

  // Subtle hover outline on clickable cuttlefish body
  const hoveredBody =
    hoveredTarget?.kind === 'episode_feature' &&
    (hoveredTarget.featureId === 'cuttlefish_skin' ||
      hoveredTarget.featureId === 'cuttlefish_cuttlebone' ||
      hoveredTarget.featureId === 'cuttlefish_tentacles');
  if (hoveredBody && xa < 0.25) {
    traceMantlePath(false);
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.58)';
    ctx.lineWidth = 2.0 * px;
    ctx.stroke();
  }
  ctx.restore();

  // 5-Layer Invertebrate Radiographic X-Ray (x-ray-spec.md compliant)
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha = xa;

    // Layer 1: Translucent cyan glass shell + bright cyan rim
    traceMantlePath(false);
    ctx.fillStyle = 'rgba(72, 134, 168, 0.24)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.80)';
    ctx.lineWidth = 2.0 * px;
    ctx.stroke();

    // Layer 3: Chambered Aragonite Cuttlebone
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-0.41, -0.02);
    ctx.quadraticCurveTo(-0.14, -0.185, 0.14, -0.12);
    ctx.quadraticCurveTo(0.16, -0.055, 0.09, -0.045);
    ctx.quadraticCurveTo(-0.14, -0.095, -0.41, -0.02);
    ctx.closePath();
    ctx.fillStyle = 'rgba(226, 244, 255, 0.24)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.82)';
    ctx.lineWidth = 1.8 * px;
    ctx.stroke();
    ctx.clip();
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.45)';
    ctx.lineWidth = 1.0 * px;
    for (let ch = -0.38; ch <= 0.13; ch += 0.028) {
      ctx.beginPath();
      ctx.moveTo(ch, -0.2);
      ctx.lineTo(ch + 0.012, -0.02);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
    ctx.fillRect(-0.42, -0.068, 0.58, 0.05);
    ctx.restore();

    // Chitinous Parrot Beak
    ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
    ctx.beginPath();
    ctx.moveTo(0.3, -0.015);
    ctx.quadraticCurveTo(0.355, -0.01, 0.345, 0.02);
    ctx.quadraticCurveTo(0.315, 0.028, 0.295, 0.01);
    ctx.closePath();
    ctx.fill();

    // Layer 4A: Donut Brain + Live Brain-to-Skin Nerve Grid
    ctx.fillStyle = 'rgba(244, 114, 182, 0.86)';
    ctx.beginPath();
    ctx.ellipse(0.22, -0.02, 0.036, 0.026, 0, 0, Math.PI * 2);
    ctx.fill();
    const nervePulse = ep.cloudAmp > 0.05 ? 0.5 + 0.5 * Math.sin(t * 2.5 * Math.PI * 2) : 0.25;
    ctx.strokeStyle = `rgba(253, 224, 71, ${0.35 + 0.55 * nervePulse})`;
    ctx.lineWidth = 1.3 * px;
    for (let n = 0; n < 4; n++) {
      const ny = -0.13 + n * 0.055;
      ctx.beginPath();
      ctx.moveTo(0.19, -0.02);
      ctx.quadraticCurveTo(0.0, ny - 0.03, -0.34 + n * 0.04, ny);
      ctx.stroke();
    }

    // Layer 4B: Icy-Blue Copper Hemocyanin Vessels + Paired Gills
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.84)';
    ctx.lineWidth = 2.0 * px;
    ctx.beginPath();
    ctx.moveTo(-0.08, 0.04);
    ctx.lineTo(0.2, -0.02);
    ctx.moveTo(-0.08, 0.04);
    ctx.lineTo(-0.34, 0.02);
    ctx.stroke();

    for (const gy of [-0.015, 0.095]) {
      ctx.strokeStyle = 'rgba(56, 232, 255, 0.72)';
      ctx.lineWidth = 1.4 * px;
      ctx.beginPath();
      ctx.ellipse(-0.01, gy, 0.055, 0.018, gy < 0 ? -0.15 : 0.15, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Layer 4C: Three Beating Hearts (1 Systemic + 2 Branchial)
    const beat = 1 + 0.16 * Math.pow(Math.max(0, Math.sin(t * (ep.bpm / 60) * Math.PI * 2)), 4);
    drawCuttlefishHeartShape(ctx, -0.09, 0.042, 0.032 * beat, '#ff3b5c', 'rgba(255, 59, 92, 0.55)');
    drawCuttlefishHeartShape(ctx, -0.03, 0.005, 0.018 * beat, '#38bdf8', 'rgba(56, 189, 248, 0.45)');
    drawCuttlefishHeartShape(ctx, -0.03, 0.085, 0.018 * beat, '#38bdf8', 'rgba(56, 189, 248, 0.45)');

    // Layer 4D: Coiled Ballistic Tentacles in Cheek Pouches
    if (ep.tentacleExt < 0.85) {
      ctx.strokeStyle = `rgba(253, 224, 71, ${(1 - ep.tentacleExt) * 0.85})`;
      ctx.lineWidth = 1.8 * px;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 3.5; a += 0.3) {
        const r = 0.008 + a * 0.0032;
        const sxC = 0.25 + Math.cos(a) * r;
        const syC = 0.065 + Math.sin(a) * r;
        if (a === 0) ctx.moveTo(sxC, syC);
        else ctx.lineTo(sxC, syC);
      }
      ctx.stroke();
    }

    // Layer 4E: Ink Sac & Stomach
    ctx.fillStyle = `rgba(167, 139, 250, ${0.25 + 0.65 * ep.inkSacFill})`;
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.85)';
    ctx.lineWidth = 1.3 * px;
    ctx.beginPath();
    ctx.ellipse(-0.18, 0.115, 0.044 * (0.5 + 0.5 * ep.inkSacFill), 0.024, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (ep.stomachFill > 0.05) {
      ctx.fillStyle = `rgba(74, 222, 128, ${0.55 * ep.stomachFill})`;
      ctx.beginPath();
      ctx.ellipse(-0.24, 0.04, 0.042 * ep.stomachFill, 0.026 * ep.stomachFill, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore(); // end cuttlefish transform
  endHeroInspect(ctx, cuttleInspect);

  // Beat 3a real-speed water-wake shockwave & sand-puff ripples around crab grab
  if (ep.chapter === 2 && ep.ch3Beat === 'real_speed' && storyT >= 49.45 && storyT <= 51.4) {
    const afterT = storyT - 49.45;
    const afterU = Math.min(1, afterT / 1.95);
    const wakeX = (ep.crabX > 0 ? ep.crabX : 0.655) * w;
    const wakeY = ep.crabY * h;
    ctx.save();
    ctx.strokeStyle = `rgba(186, 244, 255, ${(1 - afterU) * 0.85})`;
    ctx.lineWidth = 3.2 * (1 - afterU) + 0.8;
    ctx.beginPath();
    ctx.ellipse(wakeX, wakeY, 16 + afterU * 76, 10 + afterU * 44, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let r = 0; r < 8; r++) {
      const ang = -Math.PI + (r / 7) * Math.PI * 1.6;
      const dist = 12 + afterU * (38 + (r % 3) * 14);
      ctx.fillStyle = `rgba(224, 247, 255, ${(1 - afterU) * 0.72})`;
      ctx.beginPath();
      ctx.arc(wakeX + Math.cos(ang) * dist, wakeY + Math.sin(ang) * dist * 0.65, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. Spencer Gulf Bottlenose Dolphin Ambush (Ch 4)
  if (ep.dolphinActive) {
    const dxD = ep.dolphinX * w;
    const dyD = ep.dolphinY * h;
    const dL = Math.min(w, h) * 0.34;
    const tailBeat = Math.sin(t * 7.5) * 0.12;
    ctx.save();
    ctx.translate(dxD, dyD);
    ctx.rotate(ep.dolphinAngle);
    ctx.scale(1, -1);

    const dg = ctx.createLinearGradient(0, -dL * 0.16, 0, dL * 0.16);
    dg.addColorStop(0, '#1e293b');
    dg.addColorStop(0.55, '#475569');
    dg.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.moveTo(dL * 0.5, 0);
    ctx.quadraticCurveTo(dL * 0.38, -dL * 0.05, dL * 0.28, -dL * 0.12);
    ctx.quadraticCurveTo(0, -dL * 0.19, -dL * 0.36, -dL * 0.05 + tailBeat * dL * 0.4);
    ctx.lineTo(-dL * 0.52, -dL * 0.15 + tailBeat * dL);
    ctx.quadraticCurveTo(-dL * 0.45, tailBeat * dL * 0.5, -dL * 0.52, dL * 0.13 + tailBeat * dL);
    ctx.lineTo(-dL * 0.36, dL * 0.04 + tailBeat * dL * 0.4);
    ctx.quadraticCurveTo(0, dL * 0.15, dL * 0.3, dL * 0.08);
    ctx.quadraticCurveTo(dL * 0.42, dL * 0.05, dL * 0.5, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(dL * 0.05, -dL * 0.14);
    ctx.quadraticCurveTo(-dL * 0.05, -dL * 0.31, -dL * 0.13, -dL * 0.28);
    ctx.quadraticCurveTo(-dL * 0.08, -dL * 0.19, -dL * 0.1, -dL * 0.13);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(dL * 0.14, dL * 0.08);
    ctx.quadraticCurveTo(dL * 0.04, dL * 0.25, -dL * 0.06, dL * 0.21);
    ctx.quadraticCurveTo(dL * 0.02, dL * 0.12, dL * 0.04, dL * 0.09);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(dL * 0.29, -dL * 0.02, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore(); // end camera zoom + micro-shake wrapper

  // Foreground kelp silhouettes
  drawCuttlefishKelpLayer(ctx, w, h, t, false);

  // Layer 5: Museum-diagram X-Ray Organ Pills (Tier 4 card passed as a rect exclusion)
  if (xa > 0.08) {
    const pills: XrayOrganPillInput[] = [
      {
        organ: toScreen(-0.12, -0.11),
        slot: toScreen(-0.22, -0.34),
        color: '#e2f4ff',
        text: `Cuttlebone • ${ep.cuttleboneGasPct}% Gas`,
      },
      {
        organ: toScreen(0.12, -0.05),
        slot: toScreen(0.26, -0.34),
        color: '#fde047',
        text: ep.cloudAmp > 0.1 ? 'Brain -> Skin Nerves • 2.5 Hz' : 'Donut Brain & Nerve Grid',
      },
      {
        organ: toScreen(-0.08, 0.042),
        slot: toScreen(-0.26, 0.34),
        color: '#ff5c7c',
        text: `3 Hearts • ${Math.round(ep.bpm)} bpm (Blue Blood)`,
      },
      {
        organ: toScreen(0.25, 0.065),
        slot: toScreen(0.32, 0.32),
        color: '#38bdf8',
        text: ep.tentacleExt > 0.2 ? 'Ballistic Tentacles • 25 ms' : 'Coiled Cheek-Pouch Tentacles',
      },
      {
        organ: toScreen(-0.18, 0.115),
        slot: toScreen(-0.02, 0.38),
        color: '#a78bfa',
        text: ep.inkSacFill < 0.5 ? 'Ink Sac • Decoy Fired!' : 'Ink Sac • Pseudomorph Ready',
      },
    ];
    drawXrayOrganPills(ctx, rctx, pills, w, h, xa, { exclusions: [cuttlefishTelemetryCardRect(w, h)], onHero: true });
  }

  // Subtle dark slow-mo vignette during Beat 3c 50x Slow-Mo Replay
  if (ep.replayActive && ep.bulletBlend > 0.02) {
    ctx.save();
    const vg = ctx.createRadialGradient(
      w * 0.48,
      h * 0.55,
      Math.min(w, h) * 0.25,
      w * 0.48,
      h * 0.55,
      Math.max(w, h) * 0.72
    );
    vg.addColorStop(0, 'rgba(3, 14, 28, 0)');
    vg.addColorStop(1, `rgba(2, 10, 22, ${0.38 * ep.bulletBlend})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Translucent cyan Rewind flash during Beat 3b
  if (ep.rewindFlash > 0.01) {
    ctx.fillStyle = `rgba(214, 244, 255, ${ep.rewindFlash * 0.24})`;
    ctx.fillRect(0, 0, w, h);
  }

  // Top-center Documentary Replay Pill (high-speed-replay-spec.md + canvas-callouts-spec.md)
  const replayCenterX = Math.min(w * 0.48, w - 174 - 140);
  if (ep.chapter === 2 && ep.ch3Beat === 'rewind') {
    ctx.save();
    ctx.font = '800 11.5px Outfit, Nunito, sans-serif';
    const label = '↺  REWINDING 25 ms STRIKE…';
    const pillW = Math.max(210, ctx.measureText(label).width + 28);
    const pillH = 26;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = 94;
    ctx.fillStyle = 'rgba(6, 20, 38, 0.88)';
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.85)';
    ctx.lineWidth = 1.4;
    rctx.roundRect(ctx, pillX, pillY, pillW, pillH, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#cffafe';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + pillW * 0.5, pillY + pillH * 0.5 + 0.5);
    ctx.restore();
  } else if (ep.replayActive) {
    ctx.save();
    ctx.font = '800 11.5px Outfit, Nunito, sans-serif';
    const label = `↺  SLOW-MO REPLAY • 50× SLOWER  (${ep.strikeMs.toFixed(1)} ms)`;
    const pillW = Math.max(270, ctx.measureText(label).width + 38);
    const pillH = 28;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = 94;
    ctx.fillStyle = 'rgba(6, 20, 38, 0.88)';
    ctx.strokeStyle = 'rgba(245, 185, 66, 0.85)';
    ctx.lineWidth = 1.4;
    rctx.roundRect(ctx, pillX, pillY, pillW, pillH, 14);
    ctx.fill();
    ctx.stroke();

    const pulse = 0.55 + 0.45 * Math.sin(t * 5.2);
    ctx.fillStyle = `rgba(245, 185, 66, ${pulse})`;
    ctx.beginPath();
    ctx.arc(pillX + 16, pillY + pillH * 0.5, 4.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + pillW * 0.5 + 7, pillY + pillH * 0.5 + 0.5);
    ctx.restore();
  }

  // Tier 3 Transient Kinetic Story-Beat Badges (stacked cleanly below replay pill at y >= 138!)
  if (ep.chapter === 2 && ep.ch3Beat === 'real_speed' && storyT >= 49.6 && storyT < 52.1) {
    drawCuttlefishKineticBadge(ctx, rctx, replayCenterX, 108, '1.0× REAL SPEED • 25 ms STRIKE!', '#38e8ff', w, h);
  } else if (ep.replayActive && ep.strikeU >= 0.22 && ep.strikeU <= 0.52) {
    drawCuttlefishKineticBadge(ctx, rctx, replayCenterX, 138, 'SUCKER-PAD LOCK • 25 ms', '#fbbf24', w, h);
  } else if (ep.crabFrozen > 0.8 && storyT >= 34 && storyT < 44 && ep.crabX >= 0) {
    drawCuttlefishKineticBadge(ctx, rctx, ep.crabX * w, ep.crabY * h - 54, 'CRAB HYPNOTIZED', '#38e8ff', w, h);
  } else if (ep.inkActive && ep.inkAge < 4.2) {
    drawCuttlefishKineticBadge(ctx, rctx, ep.inkX * w, ep.inkY * h - 58, 'INK PSEUDOMORPH DECOY', '#a78bfa', w, h);
  }

  // Tier 4 Persistent Right-Edge Skin & Buoyancy Telemetry Card
  drawCuttlefishTelemetryCard(ctx, rctx, ep, t, w, h);
}

function drawCuttlefishKineticBadge(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  x: number,
  y: number,
  text: string,
  color: string,
  w: number,
  h: number
): void {
  ctx.save();
  ctx.font = '800 11.5px Nunito, sans-serif';
  const tw = ctx.measureText(text).width;
  const bw = tw + 18;
  const bh = 22;
  const bx = Math.max(bw / 2 + 14, Math.min(w - 176 - bw / 2, x));
  const by = Math.max(96, Math.min(h - 138, y));
  ctx.fillStyle = 'rgba(4, 12, 26, 0.86)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  rctx.roundRect(ctx, bx - bw / 2, by - bh / 2, bw, bh, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx, by + 0.5);
  ctx.restore();
}

// ============================================================================
// Episode 16: Peacock Mantis Shrimp — "The Crossbow Cavitation Boxer"
// ============================================================================

const MANTIS_SEA_FANS = Array.from({ length: 10 }, (_, i) => ({
  xFrac: 0.06 + (i / 9) * 0.88 + Math.sin(i * 3.1) * 0.02,
  heightFrac: 0.14 + (((i * 29) % 100) / 100) * 0.16,
  phase: i * 1.37,
  hue: i % 2 === 0 ? 328 : 28,
  back: i % 2 === 0,
}));

const MANTIS_MOTES = Array.from({ length: 44 }, (_, i) => ({
  x: ((i * 67.3) % 100) / 100,
  y: ((i * 39.1) % 100) / 100,
  r: 1.0 + (i % 3) * 0.7,
  sp: 0.005 + (i % 5) * 0.002,
  ph: i * 0.85,
}));

const MANTIS_DAMSELFISH = Array.from({ length: 5 }, (_, i) => ({
  baseX: 0.18 + i * 0.16,
  baseY: 0.22 + (i % 3) * 0.06,
  speed: 0.018 + (i % 3) * 0.006,
  ph: i * 1.9,
}));

function drawMantisSeaFans(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  backLayer: boolean
): void {
  ctx.save();
  for (const f of MANTIS_SEA_FANS) {
    if (f.back !== backLayer) continue;
    const bx = f.xFrac * w;
    const by = h * 0.8;
    const fh = f.heightFrac * h;
    const sway = Math.sin(t * 0.95 + f.phase) * 14;
    ctx.strokeStyle = backLayer
      ? `hsla(${f.hue}, 58%, 48%, 0.34)`
      : `hsla(${f.hue}, 68%, 54%, 0.48)`;
    ctx.lineWidth = backLayer ? 2.6 : 3.2;
    ctx.lineCap = 'round';
    for (let b = -2; b <= 2; b++) {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      const tx = bx + b * 14 + sway;
      const ty = by - fh * (1 - Math.abs(b) * 0.12);
      ctx.quadraticCurveTo(bx + b * 6 + sway * 0.4, by - fh * 0.52, tx, ty);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Screen rect of the Mantis Strike & Strain card (Tier 4). */
export function mantisTelemetryCardRect(w: number, h: number): HudRect {
  const boxW = 152;
  const boxH = 204;
  return { x: w - boxW - 14, y: Math.max(96, Math.min(h - 142 - boxH, h * 0.5 - boxH * 0.5)), w: boxW, h: boxH };
}

function drawMantisTelemetryCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: MantisShrimpStrikeState,
  storyT: number,
  w: number,
  h: number
): void {
  const { x: bx, y: by, w: boxW, h: boxH } = mantisTelemetryCardRect(w, h);

  ctx.save();
  ctx.fillStyle = 'rgba(4, 14, 28, 0.80)';
  ctx.strokeStyle = 'rgba(110, 231, 224, 0.24)';
  ctx.lineWidth = 1;
  rctx.roundRect(ctx, bx, by, boxW, boxH, 14);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#38e8ff';
  ctx.font = '800 9.5px Outfit, Nunito, sans-serif';
  ctx.fillText('STRIKE & STRAIN', bx + boxW * 0.5, by + 17);

  // Live Saddle Strain + Double-Impact Waveform Plot
  const sx = bx + 11;
  const sy = by + 25;
  const sw = boxW - 22;
  const sh = 38;
  ctx.save();
  rctx.roundRect(ctx, sx, sy, sw, sh, 8);
  ctx.clip();
  ctx.fillStyle = '#071826';
  ctx.fillRect(sx, sy, sw, sh);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx, sy + sh - 5);
  ctx.lineTo(sx + sw, sy + sh - 5);
  ctx.stroke();

  // Amber saddle load curve (24..68 s story)
  const sm = (a: number, b: number, x: number): number => {
    const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  for (let pxOff = 0; pxOff <= sw; pxOff += 2) {
    const u = pxOff / sw;
    let load = 0;
    if (u <= 0.45) {
      const ch2T = 24 + (u / 0.45) * 24;
      load = sm(27, 43, ch2T);
    } else {
      const su = (u - 0.45) / 0.55;
      load = 1 - sm(0.02, 0.3, su);
    }
    const py = sy + sh - 5 - load * (sh - 13);
    if (pxOff === 0) ctx.moveTo(sx + pxOff, py);
    else ctx.lineTo(sx + pxOff, py);
  }
  ctx.stroke();

  // Twin impact peaks (Hit #1 direct @ su=0.30 + Hit #2 cavitation @ su=0.62)
  ctx.strokeStyle = '#38e8ff';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  for (let pxOff = 0; pxOff <= sw; pxOff += 2) {
    const u = pxOff / sw;
    let peak = 0;
    if (u >= 0.45) {
      const su = (u - 0.45) / 0.55;
      const h1 = Math.exp(-Math.pow((su - 0.3) / 0.055, 2));
      const h2 = 0.48 * Math.exp(-Math.pow((su - 0.62) / 0.05, 2));
      peak = Math.max(h1, h2);
    }
    const py = sy + sh - 5 - peak * (sh - 10);
    if (pxOff === 0) ctx.moveTo(sx + pxOff, py);
    else ctx.lineTo(sx + pxOff, py);
  }
  ctx.stroke();

  // Live cursor snaps right in Beat 3a, rewinds left in Beat 3b, glides in Beat 3c
  if (ep.chapter === 1 || ep.chapter === 2) {
    const curU =
      ep.chapter === 1
        ? ((storyT - 24) / 24) * 0.45
        : 0.45 + ep.strikeU * 0.55;
    const curX = sx + Math.max(0, Math.min(1, curU)) * sw;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(curX, sy + 2);
    ctx.lineTo(curX, sy + sh - 2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  rctx.roundRect(ctx, sx, sy, sw, sh, 8);
  ctx.stroke();

  const loadPct = Math.round(ep.saddleLoad * 100);
  const peakHold = ep.chapter === 2 && ep.ch3Beat === 'real_speed' && ep.strikeU >= 0.95;
  const rows: ReadonlyArray<[string, string, boolean]> = [
    ['Saddle Load', `${loadPct}%`, false],
    ['Club Speed', peakHold ? '23.0 m/s PK' : `${ep.clubSpeedMps.toFixed(1)} m/s`, peakHold],
    ['Impact Force', peakHold ? '1,500 N PK' : `${Math.round(ep.impactForceN).toLocaleString()} N`, peakHold],
    ['Cavitation', peakHold ? '4,700°C PK' : `${Math.round(ep.cavTempC).toLocaleString()}°C`, peakHold],
  ];
  let ry = sy + sh + 17;
  for (const [label, val, isPeak] of rows) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9ec2dc';
    ctx.font = '700 10px Nunito, sans-serif';
    ctx.fillText(label, bx + 11, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = isPeak ? '#fde047' : '#f8fbff';
    ctx.font = '800 11px Nunito, sans-serif';
    ctx.fillText(val, bx + boxW - 11, ry);
    ry += 17;
  }

  const barY = ry - 6;
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  rctx.roundRect(ctx, bx + 11, barY, boxW - 22, 5, 3);
  ctx.fill();
  ctx.fillStyle = ep.saddleLoad > 0.6 ? '#fbbf24' : '#34d399';
  rctx.roundRect(ctx, bx + 11, barY, Math.max(4, (boxW - 22) * ep.saddleLoad), 5, 3);
  ctx.fill();

  const isFlash = ep.flashAlpha > 0.25;
  const isHot = ep.inBulletTime || ep.latchLocked > 0.5 || ep.meralSpread > 0.25;
  const badgeY = barY + 13;
  ctx.fillStyle = isFlash
    ? 'rgba(196, 181, 253, 0.26)'
    : isHot
      ? 'rgba(251, 191, 36, 0.22)'
      : 'rgba(56, 232, 255, 0.14)';
  ctx.strokeStyle = isFlash
    ? 'rgba(253, 224, 71, 0.85)'
    : isHot
      ? 'rgba(251, 191, 36, 0.72)'
      : 'rgba(56, 232, 255, 0.35)';
  rctx.roundRect(ctx, bx + 10, badgeY, boxW - 20, 22, 8);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = isFlash ? '#fefce8' : isHot ? '#fef3c7' : '#cffafe';
  ctx.font = '800 9.2px Nunito, sans-serif';
  ctx.fillText(ep.phaseLabel.toUpperCase(), bx + boxW * 0.5, badgeY + 14);

  ctx.restore();
}

export function drawMantisShrimpStrikeEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: MantisShrimpStrikeState,
  hoveredTarget: HoveredTarget | null,
  _cameraX: number,
  _cameraDepth: number,
  _pxPerMeter: number,
  time: number,
  width: number,
  height: number,
  xrayAlpha: number
): void {
  const storyT = getEpisodeStoryTime(ep);
  // Drive all continuous living/ambient motion from `state.time` so boundary holds never freeze the reef
  const t = Number.isFinite(time) && time > 0 ? time : storyT;
  const w = width;
  const h = height;
  ep.sceneWidthPx = w;
  ep.sceneHeightPx = h;
  const xa = Math.max(0, Math.min(1, xrayAlpha));
  const layout = computeMantisActorScreenCoords(ep, w, h);
  const L = layout.L;
  const px = 1 / L;

  const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
  const sm = (a: number, b: number, x: number): number => {
    const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };

  // Deterministic camera micro-shake on real-speed impact & slow-mo hits
  let shakeX = 0;
  let shakeY = 0;
  if (ep.chapter === 2 && ep.ch3Beat === 'real_speed' && storyT >= 48.88 && storyT <= 49.3) {
    const kS = 1 - (storyT - 48.88) / 0.42;
    shakeX = Math.sin((storyT - 48.88) * 95) * 4.5 * kS;
    shakeY = Math.cos((storyT - 48.88) * 120) * 3.5 * kS;
  } else if (ep.replayActive && ep.impactForceN > 500) {
    const amp = (ep.impactForceN / 1500) * 2.5;
    shakeX = Math.sin(t * 60) * amp;
    shakeY = Math.cos(t * 75) * amp * 0.7;
  }

  // 1. Sunlit Shallow 8 m Surface Air Band + Undulating Waves + Sunlit Coral Sea Stage
  const surfaceBaseY = Math.max(58, h * 0.125) - (layout.zoom - 1) * h * 0.28;
  const waveY = (x: number): number =>
    surfaceBaseY +
    Math.sin(x * 0.011 + t * 1.35) * 6.5 +
    Math.sin(x * 0.024 - t * 0.95) * 3.2 +
    Math.cos(x * 0.006 + t * 0.55) * 2.5;
  const backWaveY = (x: number): number =>
    surfaceBaseY -
    4 +
    Math.sin(x * 0.009 - t * 0.85 + 1.4) * 5.0 +
    Math.cos(x * 0.02 + t * 0.65) * 2.4;

  // Tropical sunlit air band (brighter sky-to-horizon glow implying unseen sun & drifting clouds)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, surfaceBaseY + 18);
  skyGrad.addColorStop(0, '#5298c4');
  skyGrad.addColorStop(0.42, '#89cbe8');
  skyGrad.addColorStop(0.78, '#d6f0f8');
  skyGrad.addColorStop(1, '#f4f1d8');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, surfaceBaseY + 28);

  // Broad drifting atmospheric brightness swells hinting at sun & passing cloud cover
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let sIdx = 0; sIdx < 3; sIdx++) {
    const sx = w * (0.2 + sIdx * 0.31) + Math.sin(t * 0.28 + sIdx * 2.1) * w * 0.09;
    const rad = Math.max(w * 0.24, 210);
    const ag = ctx.createRadialGradient(sx, surfaceBaseY * 0.55, 8, sx, surfaceBaseY * 0.55, rad);
    const warmStrength = sIdx === 1 ? 0.26 : 0.16;
    ag.addColorStop(0, sIdx === 1 ? `rgba(254, 243, 199, ${warmStrength})` : `rgba(224, 242, 254, ${warmStrength})`);
    ag.addColorStop(1, 'rgba(224, 242, 254, 0)');
    ctx.fillStyle = ag;
    ctx.fillRect(0, 0, w, surfaceBaseY + 24);
  }
  ctx.restore();

  // Secondary far-side wave swell behind main waterline
  ctx.fillStyle = 'rgba(20, 146, 174, 0.56)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 24; x += 24) {
    ctx.lineTo(x, backWaveY(x));
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Water column clipped cleanly beneath undulating wave surface
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 24; x += 24) {
    ctx.lineTo(x, waveY(x));
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.clip();

  const bgGrad = ctx.createLinearGradient(0, surfaceBaseY - 10, 0, h);
  bgGrad.addColorStop(0, '#18a4ba');
  bgGrad.addColorStop(0.28, '#0d6380');
  bgGrad.addColorStop(0.68, '#07354f');
  bgGrad.addColorStop(1, '#041c2d');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, surfaceBaseY - 20, w, h - surfaceBaseY + 20);

  // Shimmering Snell's-window underside band directly beneath the waves
  ctx.fillStyle = 'rgba(186, 246, 255, 0.22)';
  ctx.beginPath();
  for (let x = 0; x <= w + 24; x += 24) {
    if (x === 0) ctx.moveTo(x, waveY(x));
    else ctx.lineTo(x, waveY(x));
  }
  for (let x = w + 24; x >= 0; x -= 24) {
    ctx.lineTo(x, waveY(x) + 18 + Math.sin(x * 0.018 - t * 1.6) * 5);
  }
  ctx.closePath();
  ctx.fill();

  // Varying-intensity light shafts (cloud-modulated warm/cool rays anchored to the waves)
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 9; i++) {
    const bx = w * (0.04 + i * 0.115) + Math.sin(t * 0.55 + i * 1.6) * 22;
    const wyTop = waveY(bx);
    const bw = 42 + (i % 3) * 26;
    const intensity = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.42 + i * 1.9));
    const isWarm = i % 3 === 1;
    const rg = ctx.createLinearGradient(bx, wyTop, bx - 68, h * 0.88);
    rg.addColorStop(0, isWarm ? `rgba(254, 243, 199, ${0.24 * intensity})` : `rgba(165, 243, 252, ${0.26 * intensity})`);
    rg.addColorStop(0.55, isWarm ? `rgba(253, 224, 71, ${0.07 * intensity})` : `rgba(56, 210, 224, ${0.08 * intensity})`);
    rg.addColorStop(1, 'rgba(56, 210, 224, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(bx - bw * 0.42, wyTop);
    ctx.lineTo(bx + bw * 0.58, wyTop);
    ctx.lineTo(bx + bw * 1.25 - 74, h * 0.88);
    ctx.lineTo(bx - bw * 0.9 - 74, h * 0.88);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle upper-water thermal-shimmer refraction streaks (warm-surface / cool-reef mixing)
  for (let sIdx = 0; sIdx < 5; sIdx++) {
    const bandY = lerp(surfaceBaseY + 28, layout.floorY * 0.62, sIdx / 4);
    const drift = Math.sin(t * 0.65 + sIdx * 1.7);
    const alpha = 0.05 + 0.04 * (0.5 + 0.5 * Math.cos(t * 0.9 + sIdx * 2.3));
    ctx.strokeStyle = sIdx % 2 === 0 ? `rgba(254, 249, 195, ${alpha})` : `rgba(125, 211, 252, ${alpha * 1.1})`;
    ctx.lineWidth = 3.5 + (sIdx % 2) * 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const xStart = w * (0.04 + (sIdx % 2) * 0.06);
    const xEnd = w * (0.86 - ((sIdx + 1) % 2) * 0.08);
    for (let x = xStart; x <= xEnd; x += 28) {
      const sy = bandY + Math.sin(x * 0.015 + t * (1.1 + sIdx * 0.14) + sIdx) * (5 + drift * 2.5);
      if (x === xStart) ctx.moveTo(x, sy);
      else ctx.lineTo(x, sy);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Crisp sunlit waterline meniscus highlight
  ctx.strokeStyle = 'rgba(240, 253, 255, 0.78)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  for (let x = 0; x <= w + 24; x += 24) {
    if (x === 0) ctx.moveTo(x, waveY(x));
    else ctx.lineTo(x, waveY(x));
  }
  ctx.stroke();
  ctx.restore(); // end underwater clip

  // Distant reef silhouette + damselfish
  ctx.fillStyle = 'rgba(7, 46, 66, 0.72)';
  ctx.beginPath();
  ctx.moveTo(0, layout.floorY - h * 0.04);
  ctx.quadraticCurveTo(w * 0.25, layout.floorY - h * 0.11, w * 0.52, layout.floorY - h * 0.05);
  ctx.quadraticCurveTo(w * 0.78, layout.floorY - h * 0.12, w, layout.floorY - h * 0.04);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  for (const df of MANTIS_DAMSELFISH) {
    const fx = (((df.baseX + t * df.speed) % 1.15) - 0.08) * w;
    const fy = Math.max(surfaceBaseY + 26, df.baseY * h + Math.sin(t * 1.4 + df.ph) * 8);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.26)';
    ctx.beginPath();
    ctx.ellipse(fx, fy, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fx - 7, fy);
    ctx.lineTo(fx - 13, fy - 4);
    ctx.lineTo(fx - 13, fy + 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  drawMantisSeaFans(ctx, w, h, t, true);

  // Camera zoom + micro-shake wrapper for all reef stage actors & debris
  ctx.save();
  ctx.translate(layout.zoomPivotX + shakeX, layout.zoomPivotY + shakeY);
  ctx.scale(layout.zoom, layout.zoom);
  ctx.translate(-layout.zoomPivotX, -layout.zoomPivotY);

  // Warm Coral Sea carbonate rubble slope (raised to floorY for macro framing)
  const sandGrad = ctx.createLinearGradient(0, layout.floorY - 12, 0, h);
  sandGrad.addColorStop(0, '#627470');
  sandGrad.addColorStop(0.28, '#3b4e52');
  sandGrad.addColorStop(1, '#11222b');
  ctx.fillStyle = sandGrad;
  ctx.beginPath();
  ctx.moveTo(-80, layout.floorY + 4);
  ctx.quadraticCurveTo(w * 0.35, layout.floorY + 18, w * 0.68, layout.floorY + 10);
  ctx.quadraticCurveTo(w * 0.88, layout.floorY + 4, w + 80, layout.floorY + 16);
  ctx.lineTo(w + 80, h + 80);
  ctx.lineTo(-80, h + 80);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  for (let i = 0; i < 20; i++) {
    const rxP = w * (0.12 + (((i * 53) % 100) / 100) * 0.78);
    const ryP = layout.floorY + 18 + (i % 4) * 14;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(196, 188, 168, 0.30)' : 'rgba(110, 126, 124, 0.34)';
    ctx.beginPath();
    ctx.ellipse(rxP, ryP, 11 + (i % 4) * 5, 4.8 + (i % 2) * 2.5, ((i % 5) - 2) * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Faceted Coral-Rubble Burrow Archway + Staghorn Coral Outcrop
  const bx = layout.burrowX;
  const by = layout.burrowY;
  const rockG = ctx.createLinearGradient(bx - L * 0.45, by - L * 0.28, bx + L * 0.35, by + L * 0.2);
  rockG.addColorStop(0, '#5a6b65');
  rockG.addColorStop(0.55, '#344749');
  rockG.addColorStop(1, '#15252b');
  ctx.fillStyle = rockG;
  ctx.beginPath();
  ctx.moveTo(bx - L * 0.58, h + 60);
  ctx.lineTo(bx - L * 0.58, by - L * 0.04);
  ctx.lineTo(bx - L * 0.38, by - L * 0.18);
  ctx.lineTo(bx - L * 0.16, by - L * 0.24);
  ctx.lineTo(bx + L * 0.08, by - L * 0.21);
  ctx.lineTo(bx + L * 0.24, by - L * 0.12);
  ctx.lineTo(bx + L * 0.32, by + L * 0.05);
  ctx.lineTo(bx + L * 0.36, h + 60);
  ctx.closePath();
  ctx.fill();

  // Sunlit top facet highlight on burrow ledge
  ctx.strokeStyle = 'rgba(165, 243, 252, 0.24)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(bx - L * 0.38, by - L * 0.18);
  ctx.lineTo(bx - L * 0.16, by - L * 0.24);
  ctx.lineTo(bx + L * 0.08, by - L * 0.21);
  ctx.lineTo(bx + L * 0.24, by - L * 0.12);
  ctx.stroke();

  // Branching staghorn coral sprouts atop the burrow rock
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  for (const [ox, oy, ang] of [
    [-0.18, -0.22, -0.35],
    [-0.08, -0.23, 0.15],
    [0.05, -0.20, 0.45],
  ] as const) {
    const sxC = bx + ox * L;
    const syC = by + oy * L;
    ctx.beginPath();
    ctx.moveTo(sxC, syC);
    ctx.lineTo(sxC + Math.sin(ang) * L * 0.08, syC - L * 0.09);
    ctx.moveTo(sxC + Math.sin(ang) * L * 0.04, syC - L * 0.045);
    ctx.lineTo(sxC + Math.sin(ang - 0.5) * L * 0.08, syC - L * 0.08);
    ctx.stroke();
  }

  // Recessed dark burrow cavern doorway
  ctx.fillStyle = '#06121a';
  ctx.beginPath();
  ctx.ellipse(bx + L * 0.04, by - L * 0.015, L * 0.18, L * 0.09, -0.04, Math.PI, Math.PI * 2);
  ctx.lineTo(bx + L * 0.22, by + L * 0.045);
  ctx.lineTo(bx - L * 0.14, by + L * 0.045);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(244, 114, 182, 0.26)';
  ctx.beginPath();
  ctx.ellipse(bx - L * 0.06, by - L * 0.15, L * 0.08, L * 0.032, -0.2, 0, Math.PI * 2);
  ctx.ellipse(bx + L * 0.16, by - L * 0.08, L * 0.06, L * 0.024, 0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  const motesTop = surfaceBaseY + 20;
  const motesSpan = Math.max(40, layout.floorY - 12 - motesTop);
  for (const m of MANTIS_MOTES) {
    const mxM = ((m.x + t * m.sp) % 1) * w;
    const myM = motesTop + m.y * motesSpan + Math.sin(t * 0.95 + m.ph) * 6;
    ctx.fillStyle = 'rgba(207, 250, 254, 0.25)';
    ctx.beginPath();
    ctx.arc(mxM, myM, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2. Armored Reef Turban Snail (Turbo) — locked to body-length L range!
  if (ep.stomachFill <= 0.72) {
    const sxS = layout.snailX;
    const syS = layout.snailY;
    const s = L * 0.155;
    const fadeOut = ep.stomachFill > 0.2 ? 1 - sm(0.2, 0.72, ep.stomachFill) : 1;

    ctx.save();
    ctx.translate(sxS, syS);
    ctx.globalAlpha = fadeOut;

    const splitGap = ep.shellBroken * s * 0.44;
    const halves = ep.shellBroken > 0.08 ? [-1, 1] : [0];
    for (const half of halves) {
      ctx.save();
      ctx.translate(half * splitGap, half === 1 ? splitGap * 0.25 : 0);
      ctx.rotate(half * ep.shellBroken * 0.3);

      const sg = ctx.createRadialGradient(-s * 0.15, -s * 0.25, s * 0.1, 0, -s * 0.1, s * 1.1);
      sg.addColorStop(0, '#f3e5cf');
      sg.addColorStop(0.55, '#b48a5a');
      sg.addColorStop(1, '#5c3a1e');
      ctx.fillStyle = sg;
      ctx.beginPath();
      if (half === -1) {
        ctx.ellipse(-s * 0.12, -s * 0.12, s * 0.62, s * 0.62, 0, Math.PI * 0.4, Math.PI * 1.6);
      } else if (half === 1) {
        ctx.ellipse(s * 0.16, -s * 0.08, s * 0.56, s * 0.56, 0, -Math.PI * 0.6, Math.PI * 0.6);
      } else {
        ctx.ellipse(0, -s * 0.12, s * 0.94, s * 0.76, -0.15, 0, Math.PI * 2);
      }
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(69, 39, 18, 0.65)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(s * 0.18, -s * 0.22, s * 0.48, 0.4, Math.PI * 1.55);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s * 0.24, -s * 0.26, s * 0.26, 0.2, Math.PI * 1.7);
      ctx.stroke();
      ctx.restore();
    }

    if (ep.shellBroken < 0.7) {
      ctx.fillStyle = ep.operculumShut > 0.5 ? '#f8fafc' : '#cbd5e1';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(-s * 0.62, s * 0.06, s * 0.22, s * 0.34, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (ep.shellCrack > 0.05 && ep.shellBroken < 0.6) {
      ctx.strokeStyle = `rgba(224, 242, 254, ${ep.shellCrack * 0.92})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.45, -s * 0.14);
      ctx.lineTo(-s * 0.06, -s * 0.34);
      ctx.lineTo(s * 0.32, -s * 0.18);
      ctx.moveTo(-s * 0.38, -s * 0.12);
      ctx.lineTo(s * 0.08, s * 0.18);
      ctx.moveTo(-s * 0.25, -s * 0.24);
      ctx.lineTo(s * 0.18, -s * 0.52);
      ctx.stroke();
    }

    if (ep.operculumShut < 0.65) {
      const aAlpha = 1 - ep.operculumShut;
      ctx.strokeStyle = `rgba(253, 230, 138, ${0.75 * aAlpha})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-s * 0.78, s * 0.12);
      ctx.quadraticCurveTo(-s * 1.05, -s * 0.05 + Math.sin(t * 3) * 3, -s * 1.18, s * 0.04);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Peacock Mantis Shrimp Hero — Arched Boxer Stance + Chunky Boxing Gloves + 5-Layer X-Ray
  // (hero + its strike effects magnify together under the 2× X-Ray Inspect Zoom)
  const mantisInspect = beginHeroInspect(ctx, rctx);
  const mx = layout.shrimpX;
  const my = layout.shrimpY;

  const toScreen = (lx: number, ly: number): { x: number; y: number } => {
    const cos = Math.cos(ep.pitchRad);
    const sin = Math.sin(ep.pitchRad);
    const sx = mx + (lx * cos - ly * sin) * L;
    const sy = my + (lx * sin + ly * cos) * L;
    return {
      x: layout.zoomPivotX + (sx - layout.zoomPivotX) * layout.zoom + shakeX,
      y: layout.zoomPivotY + (sy - layout.zoomPivotY) * layout.zoom + shakeY,
    };
  };

  // 16-Channel Trinocular & Circular-Polarization Scan Beams (Ch 1)
  if (ep.scanAlpha > 0.02) {
    const cos = Math.cos(ep.pitchRad);
    const sin = Math.sin(ep.pitchRad);
    const eyeX = mx + (0.29 * cos - -0.15 * sin) * L;
    const eyeY = my + (0.29 * sin + -0.15 * cos) * L;
    const snailTargetX = layout.snailX - L * 0.06;
    const snailTargetY = layout.snailY - L * 0.02;
    ctx.save();
    ctx.globalAlpha = ep.scanAlpha * (1 - xa * 0.4);
    const offsets = [-14, 0, 14];
    const colors = ['rgba(56, 232, 255, 0.35)', 'rgba(250, 204, 21, 0.38)', 'rgba(244, 114, 182, 0.35)'];
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = colors[i]!;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(eyeX, eyeY + (i - 1) * 4);
      ctx.lineTo(snailTargetX, snailTargetY + offsets[i]!);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(snailTargetX, snailTargetY, 26 + Math.sin(t * 4) * 2.5, t * 2.4, t * 2.4 + Math.PI * 1.4);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(ep.pitchRad);
  ctx.scale(L, L);

  // Arched stomatopod boxer silhouette (raised anterior carapace + curved armored tail)
  const traceBodyPath = (): void => {
    ctx.beginPath();
    ctx.moveTo(-0.46, 0.045);
    ctx.quadraticCurveTo(-0.34, -0.115, -0.08, -0.13);
    ctx.quadraticCurveTo(0.16, -0.148, 0.28, -0.092);
    ctx.lineTo(0.33, -0.032);
    ctx.quadraticCurveTo(0.27, 0.048, 0.06, 0.068);
    ctx.quadraticCurveTo(-0.22, 0.082, -0.46, 0.045);
    ctx.closePath();
  };

  const snailLocalX =
    ((layout.snailX - mx) * Math.cos(-ep.pitchRad) - (layout.snailY - my) * Math.sin(-ep.pitchRad)) / L;
  const snailLocalY =
    ((layout.snailX - mx) * Math.sin(-ep.pitchRad) + (layout.snailY - my) * Math.cos(-ep.pitchRad)) / L;
  const cockAngle = lerp(0.0, -0.46, ep.saddleLoad);
  const strikeReachX = Math.max(0.46, snailLocalX - 0.13);
  const merusJointX = 0.205;
  const merusJointY = 0.028;
  const elbowX = lerp(0.095 - ep.saddleLoad * 0.035, 0.34, ep.clubExt);
  const elbowY = lerp(0.08 + Math.sin(cockAngle) * 0.02, -0.015, ep.clubExt);
  const clubTipX = lerp(0.25 - ep.saddleLoad * 0.025, strikeReachX, ep.clubExt);
  const clubTipY = lerp(0.095, snailLocalY - 0.015, ep.clubExt);

  // Natural Exterior Shell & Appendages
  ctx.save();
  ctx.globalAlpha = 1 - xa * 0.74;

  // Background (left) raptorial boxing glove held ready in guard!
  ctx.strokeStyle = '#047857';
  ctx.lineWidth = 8.5 * px;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0.23, 0.02);
  ctx.lineTo(0.14, 0.072);
  ctx.lineTo(0.275, 0.078);
  ctx.stroke();
  ctx.fillStyle = '#d1fae5';
  ctx.strokeStyle = '#0891b2';
  ctx.lineWidth = 1.8 * px;
  ctx.beginPath();
  ctx.ellipse(0.285, 0.076, 0.048, 0.034, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cobalt-blue & crimson-fringed uropod tail fan
  const tailSpread = 1 + ep.meralSpread * 0.45;
  for (let u = -1; u <= 1; u++) {
    ctx.save();
    ctx.translate(-0.43, 0.035);
    ctx.rotate((u * 0.34 - 0.12) * tailSpread);
    ctx.fillStyle = u === 0 ? '#059669' : '#2563eb';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.4 * px;
    ctx.beginPath();
    ctx.ellipse(-0.088, 0, 0.1, 0.035, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  for (let p = 0; p < 5; p++) {
    const pxPos = -0.34 + p * 0.072;
    const flutter = Math.sin(t * 6.5 + p * 0.85) * 0.018;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3.4 * px;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pxPos, 0.055);
    ctx.quadraticCurveTo(pxPos - 0.02 + flutter, 0.115, pxPos - 0.04 + flutter * 1.4, 0.14);
    ctx.stroke();
  }
  for (let wLeg = 0; wLeg < 3; wLeg++) {
    const wx = 0.03 + wLeg * 0.055;
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 3.8 * px;
    ctx.beginPath();
    ctx.moveTo(wx, 0.052);
    ctx.lineTo(wx + 0.025, 0.105);
    ctx.lineTo(wx + 0.015, 0.155);
    ctx.stroke();
  }

  traceBodyPath();
  const bg = ctx.createLinearGradient(0, -0.15, 0, 0.08);
  bg.addColorStop(0, '#34d399');
  bg.addColorStop(0.45, '#059669');
  bg.addColorStop(1, '#064e3b');
  ctx.fillStyle = bg;
  ctx.fill();

  // Beveled dorsal emerald-and-gold tergite plates
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.62)';
  ctx.lineWidth = 1.8 * px;
  for (let seg = 0; seg < 7; seg++) {
    const sx = -0.35 + seg * 0.078;
    ctx.beginPath();
    ctx.moveTo(sx, -0.115 + Math.abs(seg - 3) * 0.006);
    ctx.quadraticCurveTo(sx - 0.018, -0.02, sx + 0.005, 0.068);
    ctx.stroke();
  }

  // Leopard spots on anterior carapace
  ctx.fillStyle = '#fef08a';
  for (let sp = 0; sp < 6; sp++) {
    const lx = 0.14 + (sp % 3) * 0.042;
    const ly = -0.082 + Math.floor(sp / 3) * 0.044;
    ctx.beginPath();
    ctx.arc(lx, ly, 0.014, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(lx, ly, 0.0075, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
  }

  // Crimson antennal scales (flare upward in meralSpread) & antennae whips
  const scaleFlare = -0.18 - ep.meralSpread * 0.68;
  ctx.save();
  ctx.translate(0.28, -0.024);
  ctx.rotate(scaleFlare);
  ctx.fillStyle = '#ef4444';
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 1.5 * px;
  ctx.beginPath();
  ctx.ellipse(0.075, 0, 0.082, 0.026, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 1.8 * px;
  for (const antY of [-0.036, -0.005]) {
    ctx.beginPath();
    ctx.moveTo(0.32, antY);
    ctx.quadraticCurveTo(0.42, antY - 0.06 + Math.sin(t * 3 + antY * 20) * 0.02, 0.5, antY - 0.08);
    ctx.stroke();
  }

  // Foreground Raptorial Merus Bicep + Propodus Lever + Chunky Boxing Glove Club!
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 11.5 * px;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(merusJointX, merusJointY);
  ctx.lineTo(elbowX, elbowY);
  ctx.stroke();
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 8.0 * px;
  ctx.beginPath();
  ctx.moveTo(elbowX, elbowY);
  ctx.lineTo(clubTipX, clubTipY);
  ctx.stroke();

  // Amber elastic-release glint on merus saddle during slow-mo unlatch (visible even with X-Ray OFF)
  if (ep.replayActive && ep.strikeU > 0.01 && ep.strikeU < 0.28) {
    const glAlpha = Math.sin(((ep.strikeU - 0.01) / 0.27) * Math.PI);
    ctx.fillStyle = `rgba(253, 224, 71, ${0.75 * glAlpha})`;
    ctx.beginPath();
    ctx.arc((merusJointX + elbowX) * 0.5, (merusJointY + elbowY) * 0.5, 0.045, 0, Math.PI * 2);
    ctx.fill();
  }

  if (ep.meralSpread > 0.1) {
    ctx.fillStyle = `rgba(34, 211, 238, ${0.85 * ep.meralSpread})`;
    ctx.beginPath();
    ctx.arc(elbowX + 0.03, elbowY - 0.01, 0.026 * ep.meralSpread, 0, Math.PI * 2);
    ctx.fill();
  }

  // High-speed motion-blur smear arc during Beat 3a (1.0x Real-Speed Snap) & Beat 3c launch
  if (
    (ep.chapter === 2 && ep.ch3Beat === 'real_speed' && ep.strikeU > 0.02 && ep.strikeU < 0.96) ||
    (ep.replayActive && ep.strikeU > 0.03 && ep.strikeU < 0.34)
  ) {
    ctx.save();
    ctx.strokeStyle = ep.replayActive ? 'rgba(56, 232, 255, 0.58)' : 'rgba(186, 244, 255, 0.80)';
    ctx.lineWidth = (ep.replayActive ? 11 : 16) * px;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(merusJointX + 0.02, merusJointY + 0.06);
    ctx.quadraticCurveTo(elbowX + 0.09, elbowY + 0.03, clubTipX, clubTipY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.90)';
    ctx.lineWidth = 6 * px;
    ctx.stroke();
    ctx.restore();
  }

  // Chunky Calcified Ivory & Cyan-Crimson "Boxing Glove" Dactyl Club!
  const clubAngle = ep.clubExt * 0.25;
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 2.4 * px;
  ctx.beginPath();
  ctx.ellipse(clubTipX, clubTipY, 0.062, 0.044, clubAngle, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Orange-crimson impact knuckle rim + cyan polka dots
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 2.2 * px;
  ctx.beginPath();
  ctx.arc(clubTipX + 0.014, clubTipY, 0.036, -0.9, 0.9);
  ctx.stroke();
  ctx.fillStyle = '#06b6d4';
  ctx.beginPath();
  ctx.arc(clubTipX - 0.018, clubTipY - 0.01, 0.009, 0, Math.PI * 2);
  ctx.arc(clubTipX + 0.006, clubTipY + 0.014, 0.008, 0, Math.PI * 2);
  ctx.fill();

  // Larger Glossy Stalked Compound Eyes (6-row midband + 3 dark pseudopupils)
  for (const eyIdx of [0, 1]) {
    const stalkAngle =
      -0.78 + ep.eyeScanAngle * (eyIdx === 0 ? 1 : -0.6) + Math.sin(t * 1.9 + eyIdx * 2.1) * 0.04;
    const ex = 0.27 + eyIdx * 0.028 + Math.cos(stalkAngle) * 0.065;
    const ey = -0.072 + Math.sin(stalkAngle) * 0.068;

    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 3.8 * px;
    ctx.beginPath();
    ctx.moveTo(0.268 + eyIdx * 0.022, -0.062);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    ctx.fillStyle = '#fb7185';
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.4 * px;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 0.035, 0.027, ep.eyeScanAngle, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#881337';
    ctx.lineWidth = 2.6 * px;
    ctx.beginPath();
    ctx.moveTo(ex - 0.027, ey);
    ctx.lineTo(ex + 0.027, ey);
    ctx.stroke();
    ctx.fillStyle = '#020617';
    for (let p = -1; p <= 1; p++) {
      ctx.beginPath();
      ctx.arc(ex + p * 0.011, ey, 0.0052, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.arc(ex - 0.012, ey - 0.01, 0.0055, 0, Math.PI * 2);
    ctx.fill();
  }

  const hoveredBody =
    hoveredTarget?.kind === 'episode_feature' &&
    (hoveredTarget.featureId === 'mantis_saddle_spring' ||
      hoveredTarget.featureId === 'mantis_dactyl_club' ||
      hoveredTarget.featureId === 'mantis_trinocular_eyes');
  if (hoveredBody && xa < 0.25) {
    traceBodyPath();
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.58)';
    ctx.lineWidth = 2.0 * px;
    ctx.stroke();
  }
  ctx.restore();

  // 5-Layer Crustacean Radiographic X-Ray (x-ray-spec.md compliant)
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha = xa;

    // Layer 1: Translucent cyan glass shell + bright cyan rim
    traceBodyPath();
    ctx.fillStyle = 'rgba(68, 126, 166, 0.24)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 2.0 * px;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(138, 232, 255, 0.75)';
    ctx.lineWidth = 10.0 * px;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(merusJointX, merusJointY);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(clubTipX, clubTipY);
    ctx.stroke();

    // Layer 2: Localized low-alpha amber elastic-strain glow inside loaded meral saddle
    if (ep.saddleLoad > 0.04) {
      const sadCx = (merusJointX + elbowX) * 0.5;
      const sadCy = (merusJointY + elbowY) * 0.5;
      const sg = ctx.createRadialGradient(sadCx, sadCy, 0.005, sadCx, sadCy, 0.095);
      sg.addColorStop(0, `rgba(253, 224, 71, ${0.26 * ep.saddleLoad})`);
      sg.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sadCx, sadCy, 0.095, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layer 3: Articulated Tergite Plates + Pringle Meral Saddle + Sclerite Latch + Bouligand Club
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.62)';
    ctx.lineWidth = 1.5 * px;
    for (let seg = 0; seg < 7; seg++) {
      const sx = -0.35 + seg * 0.078;
      ctx.beginPath();
      ctx.moveTo(sx, -0.105 + Math.abs(seg - 3) * 0.006);
      ctx.lineTo(sx, 0.06);
      ctx.stroke();
    }

    const sadX = (merusJointX + elbowX) * 0.5;
    const sadY = (merusJointY + elbowY) * 0.5;
    const flexArc = 0.015 + ep.saddleLoad * 0.028;
    ctx.strokeStyle = ep.saddleLoad > 0.35 ? '#fde047' : 'rgba(226, 244, 255, 0.85)';
    ctx.lineWidth = 2.4 * px;
    ctx.beginPath();
    ctx.moveTo(sadX - 0.045, sadY - 0.01);
    ctx.quadraticCurveTo(sadX, sadY - flexArc, sadX + 0.045, sadY - 0.01);
    ctx.stroke();

    ctx.strokeStyle = ep.latchLocked > 0.5 ? '#fbbf24' : 'rgba(226, 244, 255, 0.72)';
    ctx.lineWidth = 2.2 * px;
    ctx.beginPath();
    ctx.moveTo(elbowX - 0.015, elbowY - 0.025);
    ctx.lineTo(elbowX + 0.018, elbowY - (ep.latchLocked > 0.5 ? 0.002 : 0.032));
    ctx.stroke();

    ctx.strokeStyle = 'rgba(226, 244, 255, 0.85)';
    ctx.lineWidth = 1.4 * px;
    for (let r = 1; r <= 3; r++) {
      ctx.beginPath();
      ctx.ellipse(clubTipX, clubTipY, 0.017 * r, 0.012 * r, clubAngle, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Layer 4: Dorsal Tubular Heart (#ff3b5c) + Blue Hemocyanin Vessels (#38bdf8) + Gills + Eyes + Extensor + Stomach
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.82)';
    ctx.lineWidth = 2.0 * px;
    ctx.beginPath();
    ctx.moveTo(-0.34, -0.028);
    ctx.lineTo(0.24, -0.052);
    ctx.stroke();

    ctx.fillStyle = 'rgba(244, 114, 182, 0.86)';
    ctx.beginPath();
    ctx.ellipse(0.23, -0.055, 0.028, 0.02, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = ep.saddleLoad > 0.2 ? '#ef4462' : 'rgba(239, 68, 98, 0.65)';
    ctx.lineWidth = (3.4 + ep.saddleLoad * 2.2) * px;
    ctx.beginPath();
    ctx.moveTo(merusJointX, merusJointY + 0.005);
    ctx.lineTo(elbowX - 0.01, elbowY + 0.008);
    ctx.stroke();

    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 1.5 * px;
    for (let p = 0; p < 5; p++) {
      const pxPos = -0.34 + p * 0.072;
      ctx.beginPath();
      ctx.arc(pxPos, 0.08, 0.014, 0, Math.PI);
      ctx.stroke();
    }

    const beat = 1 + 0.16 * Math.pow(Math.max(0, Math.sin(t * (ep.bpm / 60) * Math.PI * 2)), 4);
    drawCuttlefishHeartShape(ctx, -0.03, -0.048, 0.028 * beat, '#ff3b5c', 'rgba(255, 59, 92, 0.55)');

    if (ep.stomachFill > 0.04) {
      ctx.fillStyle = `rgba(74, 222, 128, ${0.65 * ep.stomachFill})`;
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 1.2 * px;
      ctx.beginPath();
      ctx.ellipse(0.11, -0.015, 0.036 * ep.stomachFill, 0.022 * ep.stomachFill, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
  ctx.restore(); // end shrimp local coordinates

  // 4. Double-Hit Cavitation Bubble, Starburst Sonoluminescence & Real-Speed Aftermath Debris
  const hitPointX = mx + (clubTipX + 0.03) * L;
  const hitPointY = my + clubTipY * L;

  // Real-speed aftermath shockwave, shell shards, sand dust puff & rising micro-bubbles
  if (ep.chapter === 2 && ep.ch3Beat === 'real_speed' && storyT >= 48.88 && storyT < 51.7) {
    const afterT = storyT - 48.88;
    const afterU = Math.min(1, afterT / 2.2);
    const ringR = 14 + afterU * L * 0.62;
    ctx.save();
    ctx.strokeStyle = `rgba(186, 244, 255, ${(1 - afterU) * 0.85})`;
    ctx.lineWidth = 3.5 * (1 - afterU) + 0.8;
    ctx.beginPath();
    ctx.arc(layout.contactX, layout.contactY, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Coral-sand dust puff kicking up beneath the snail
    const dustAlpha = Math.sin(Math.min(1, afterT / 1.8) * Math.PI) * 0.42;
    if (dustAlpha > 0.02) {
      for (let d = -2; d <= 2; d++) {
        ctx.fillStyle = `rgba(196, 188, 168, ${dustAlpha})`;
        ctx.beginPath();
        ctx.ellipse(
          layout.snailX + d * L * 0.045 * (1 + afterU * 1.4),
          layout.snailY + L * 0.03 - afterU * L * 0.03,
          L * (0.04 + Math.abs(d) * 0.01) * (1 + afterU),
          L * 0.022 * (1 + afterU * 0.6),
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }

    // 10 flying white calcium-carbonate shell shards
    for (let sIdx = 0; sIdx < 10; sIdx++) {
      const ang = -2.3 + (sIdx / 9) * 3.1;
      const spd = L * (0.28 + (sIdx % 3) * 0.14);
      const sxF = layout.contactX + Math.cos(ang) * spd * Math.min(1, afterT * 0.85);
      const syF =
        layout.contactY +
        Math.sin(ang) * spd * Math.min(1, afterT * 0.85) +
        Math.pow(Math.min(1, afterT * 0.7), 2) * L * 0.12;
      const alphaS = 1 - sm(1.1, 2.4, afterT);
      if (alphaS > 0.02) {
        ctx.fillStyle = `rgba(248, 250, 252, ${alphaS})`;
        ctx.beginPath();
        ctx.moveTo(sxF, syF - 3);
        ctx.lineTo(sxF + 4, syF + 2);
        ctx.lineTo(sxF - 3, syF + 3);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 14 rising cavitation micro-bubbles
    for (let bIdx = 0; bIdx < 14; bIdx++) {
      const bxB = layout.contactX + Math.sin(bIdx * 2.1) * L * 0.09;
      const byB = layout.contactY - afterT * L * (0.09 + (bIdx % 4) * 0.035);
      const alphaB = (1 - sm(1.2, 2.6, afterT)) * 0.7;
      if (alphaB > 0.02) {
        ctx.strokeStyle = `rgba(207, 250, 254, ${alphaB})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(bxB, byB, 2.0 + (bIdx % 3) * 1.1, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  if (ep.hit1Wave > 0.01) {
    ctx.save();
    const r1 = 12 + ep.hit1Wave * L * 0.42;
    ctx.strokeStyle = `rgba(56, 232, 255, ${(1 - ep.hit1Wave) * 0.90})`;
    ctx.lineWidth = 3.6 * (1 - ep.hit1Wave) + 1.0;
    ctx.beginPath();
    ctx.arc(hitPointX, hitPointY, r1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (ep.cavBubbleR > 0.02) {
    ctx.save();
    const br = 5 + ep.cavBubbleR * L * 0.075;
    const cbg = ctx.createRadialGradient(hitPointX, hitPointY, 1, hitPointX, hitPointY, br);
    cbg.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
    cbg.addColorStop(0.55, 'rgba(165, 243, 252, 0.62)');
    cbg.addColorStop(1, 'rgba(56, 189, 248, 0.18)');
    ctx.fillStyle = cbg;
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.94)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(hitPointX, hitPointY, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (ep.flashAlpha > 0.02) {
    ctx.save();
    const fr = L * 0.14 + ep.flashAlpha * L * 0.28;
    const fg = ctx.createRadialGradient(hitPointX, hitPointY, 1, hitPointX, hitPointY, fr);
    fg.addColorStop(0, `rgba(255, 255, 255, ${ep.flashAlpha})`);
    fg.addColorStop(0.28, `rgba(254, 240, 138, ${ep.flashAlpha * 0.94})`);
    fg.addColorStop(0.62, `rgba(196, 181, 253, ${ep.flashAlpha * 0.62})`);
    fg.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(hitPointX, hitPointY, fr, 0, Math.PI * 2);
    ctx.fill();

    // 8-ray starburst sonoluminescence flare
    ctx.strokeStyle = `rgba(255, 255, 255, ${ep.flashAlpha * 0.9})`;
    ctx.lineWidth = 2.2;
    for (let r = 0; r < 8; r++) {
      const ang = (r / 8) * Math.PI * 2 + 0.2;
      const len = fr * (r % 2 === 0 ? 0.95 : 0.6);
      ctx.beginPath();
      ctx.moveTo(hitPointX, hitPointY);
      ctx.lineTo(hitPointX + Math.cos(ang) * len, hitPointY + Math.sin(ang) * len);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (ep.hit2Wave > 0.01) {
    ctx.save();
    const r2 = 14 + ep.hit2Wave * L * 0.52;
    ctx.strokeStyle = `rgba(253, 224, 71, ${(1 - ep.hit2Wave) * 0.94})`;
    ctx.lineWidth = 3.8 * (1 - ep.hit2Wave) + 1.0;
    ctx.beginPath();
    ctx.arc(hitPointX, hitPointY, r2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  endHeroInspect(ctx, mantisInspect);

  // 5. Picasso Triggerfish Cameo (Ch 4)
  if (ep.fishActive && ep.fishX <= 1.14) {
    const fx = layout.arenaCenterX + (ep.fishX - 0.44) * L * 1.9;
    const fy = layout.floorY - L * 0.45 + (ep.fishY - 0.42) * L * 1.4;
    const fL = L * 0.46;
    const tailWag = Math.sin(t * 7.5) * 0.14;
    ctx.save();
    ctx.translate(fx, fy);
    if (ep.fishDir > 0) ctx.scale(-1, 1);

    const fg = ctx.createLinearGradient(0, -fL * 0.3, 0, fL * 0.32);
    fg.addColorStop(0, '#c2b280');
    fg.addColorStop(0.5, '#e2e8f0');
    fg.addColorStop(1, '#f8fafc');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-fL * 0.5, 0.02 * fL);
    ctx.lineTo(-fL * 0.06, -fL * 0.32);
    ctx.lineTo(fL * 0.34, -fL * 0.1);
    ctx.lineTo(fL * 0.46, tailWag * fL * 0.3);
    ctx.lineTo(fL * 0.34, fL * 0.12);
    ctx.lineTo(-fL * 0.06, fL * 0.3);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = fL * 0.06;
    ctx.beginPath();
    ctx.moveTo(-fL * 0.02, -fL * 0.24);
    ctx.lineTo(fL * 0.12, fL * 0.22);
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = fL * 0.04;
    ctx.beginPath();
    ctx.moveTo(-fL * 0.14, -fL * 0.18);
    ctx.lineTo(-fL * 0.36, fL * 0.1);
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(-fL * 0.36, 0.03 * fL, fL * 0.11, fL * 0.04, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(fL * 0.44, tailWag * fL * 0.3);
    ctx.lineTo(fL * 0.58, -fL * 0.15 + tailWag * fL);
    ctx.lineTo(fL * 0.58, fL * 0.15 + tailWag * fL);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(-fL * 0.1, -fL * 0.14, fL * 0.042, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore(); // end camera zoom + micro-shake wrapper

  drawMantisSeaFans(ctx, w, h, t, false);

  // Layer 5: Upright Museum-Diagram Organ Pills (Tier 4 card passed as a rect exclusion)
  if (xa > 0.08) {
    const sadWorld = toScreen((merusJointX + elbowX) * 0.5, (merusJointY + elbowY) * 0.5);
    const clubWorld = toScreen(clubTipX, clubTipY);
    const eyeWorld = toScreen(0.28, -0.11);
    const heartWorld = toScreen(-0.03, -0.048);
    const gillWorld = toScreen(-0.2, 0.08);

    const pills: XrayOrganPillInput[] = [
      {
        organ: eyeWorld,
        slot: { x: eyeWorld.x + 36, y: eyeWorld.y - 78 },
        color: '#f472b6',
        text: '16-Ch Eyes • 3 Pseudopupils',
      },
      {
        organ: sadWorld,
        slot: { x: sadWorld.x - 10, y: sadWorld.y - 98 },
        color: '#fde047',
        text:
          ep.latchLocked > 0.5
            ? `Saddle ${Math.round(ep.saddleLoad * 100)}% • Latch Locked`
            : `Meral Saddle • ${Math.round(ep.saddleLoad * 100)}% Load`,
      },
      {
        organ: clubWorld,
        slot: { x: clubWorld.x + 58, y: clubWorld.y + 42 },
        color: '#e2f4ff',
        text:
          ep.clubSpeedMps > 5
            ? `Club ${ep.clubSpeedMps.toFixed(1)} m/s • Bouligand`
            : 'Bouligand Armor Club',
      },
      {
        organ: heartWorld,
        slot: { x: heartWorld.x - 56, y: heartWorld.y - 68 },
        color: '#ff5c7c',
        text: `♥ ${Math.round(ep.bpm)} bpm • Blue Blood`,
      },
      {
        organ: gillWorld,
        slot: { x: gillWorld.x - 42, y: gillWorld.y + 46 },
        color: '#38bdf8',
        text: 'Pleopod Gills • 26°C',
      },
    ];
    drawXrayOrganPills(ctx, rctx, pills, w, h, xa, { exclusions: [mantisTelemetryCardRect(w, h)], onHero: true });
  }

  // Subtle cinematic edge vignette during 500x Slow-Mo Instant Replay
  if (ep.replayActive && ep.bulletBlend > 0.02) {
    ctx.save();
    const vg = ctx.createRadialGradient(
      w * 0.48,
      h * 0.55,
      Math.min(w, h) * 0.25,
      w * 0.48,
      h * 0.55,
      Math.max(w, h) * 0.72
    );
    vg.addColorStop(0, 'rgba(3, 14, 28, 0)');
    vg.addColorStop(1, `rgba(2, 10, 22, ${0.38 * ep.bulletBlend})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Translucent cyan Rewind flash during Beat 3b
  if (ep.rewindFlash > 0.01) {
    ctx.fillStyle = `rgba(214, 244, 255, ${ep.rewindFlash * 0.24})`;
    ctx.fillRect(0, 0, w, h);
  }

  // Top-center Documentary Replay Pill (high-speed-replay-spec.md + canvas-callouts-spec.md)
  const replayCenterX = Math.min(w * 0.48, w - 178 - 140);
  if (ep.chapter === 2 && ep.ch3Beat === 'rewind') {
    ctx.save();
    ctx.font = '800 11.5px Outfit, Nunito, sans-serif';
    const label = '↺  REWINDING 2.7 ms STRIKE…';
    const pillW = Math.max(210, ctx.measureText(label).width + 28);
    const pillH = 26;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = 94;
    ctx.fillStyle = 'rgba(6, 20, 38, 0.88)';
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.85)';
    ctx.lineWidth = 1.4;
    rctx.roundRect(ctx, pillX, pillY, pillW, pillH, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#cffafe';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + pillW * 0.5, pillY + pillH * 0.5 + 0.5);
    ctx.restore();
  } else if (ep.replayActive) {
    ctx.save();
    ctx.font = '800 11.5px Outfit, Nunito, sans-serif';
    const label = `↺  SLOW-MO REPLAY • 500× SLOWER  (${ep.strikeMs.toFixed(2)} ms)`;
    const pillW = Math.max(280, ctx.measureText(label).width + 38);
    const pillH = 28;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = 94;
    ctx.fillStyle = 'rgba(6, 20, 38, 0.88)';
    ctx.strokeStyle = 'rgba(245, 185, 66, 0.85)';
    ctx.lineWidth = 1.4;
    rctx.roundRect(ctx, pillX, pillY, pillW, pillH, 14);
    ctx.fill();
    ctx.stroke();

    const pulse = 0.55 + 0.45 * Math.sin(t * 5.2);
    ctx.fillStyle = `rgba(245, 185, 66, ${pulse})`;
    ctx.beginPath();
    ctx.arc(pillX + 16, pillY + pillH * 0.5, 4.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + pillW * 0.5 + 7, pillY + pillH * 0.5 + 0.5);
    ctx.restore();
  }

  // Tier 3 Transient Kinetic Story-Beat Badges (stacked clear of replay pill!)
  if (ep.chapter === 2 && ep.ch3Beat === 'real_speed' && storyT >= 49.05 && storyT < 51.65) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      replayCenterX,
      108,
      '1.0× REAL SPEED • 2.7 ms (50× FASTER THAN A BLINK!)',
      '#38e8ff',
      w,
      h
    );
  } else if (ep.replayActive && ep.flashAlpha > 0.25) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      replayCenterX,
      138,
      'HIT #2 • 4,700°C SONOLUMINESCENCE',
      '#fde047',
      w,
      h
    );
  } else if (ep.replayActive && ep.hit1Wave > 0.05 && ep.hit1Wave < 0.75) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      replayCenterX,
      138,
      'HIT #1 • 1,500 N DIRECT IMPACT (23 m/s)',
      '#38e8ff',
      w,
      h
    );
  } else if (ep.scanAlpha > 0.5 && storyT >= 10 && storyT < 21) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      ep.snailX * w,
      ep.snailY * h - 62,
      '3-PUPIL LOCK • CIRCULAR POLARIZED',
      '#38e8ff',
      w,
      h
    );
  } else if (ep.latchLocked > 0.75 && storyT >= 42 && storyT < 48) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      mx + 30,
      my - 88,
      'SADDLE COCKED • LATCH LOCKED',
      '#fbbf24',
      w,
      h
    );
  } else if (ep.meralSpread > 0.5) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      mx + 35,
      my - 92,
      'CIRCULAR-POLARIZED MERAL DISPLAY',
      '#34d399',
      w,
      h
    );
  }

  // Tier 4 Persistent Right-Edge Strike & Strain Telemetry Card
  drawMantisTelemetryCard(ctx, rctx, ep, storyT, w, h);
}

// ============================================================================
// Episode 17: Reef Manta Ray — "The Ricochet Cyclone" (Hanifaru Bay, Maldives)
// ============================================================================

const MANTA_AMBIENT_PLANKTON = Array.from({ length: 140 }, (_, i) => ({
  seed: i * 1.6180339,
  xFrac: (i * 0.0731) % 1,
  yOff: Math.sin(i * 12.9898) * 0.5,
  size: 1.4 + ((i * 17) % 10) * 0.22,
  hue: i % 3 === 0 ? '#ffd166' : i % 3 === 1 ? '#fde68a' : '#6ee7b7',
}));

const MANTA_MICRO_PARTICLES = Array.from({ length: 22 }, (_, i) => ({
  phase: i / 22,
  lane: (i % 5) / 4,
  size: 2.3 + (i % 3) * 0.7,
}));

function drawReefMantaActor(
  ctx: CanvasRenderingContext2D,
  opts: {
    cx: number;
    cy: number;
    scale: number;
    pitch: number;
    facing: 1 | -1;
    wingPhase: number;
    lobeUnfurl: number;
    mouthGape: number;
    bellyFlash: number;
    xa: number;
    stomachFill: number;
    heartPhase: number;
    time: number;
    alpha: number;
    isHero: boolean;
    hoveredFeature: string | null;
  }
): void {
  const {
    cx,
    cy,
    scale,
    pitch,
    facing,
    wingPhase,
    lobeUnfurl,
    mouthGape,
    bellyFlash,
    xa,
    stomachFill,
    heartPhase,
    time,
    alpha,
    isHero,
    hoveredFeature,
  } = opts;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(pitch);
  ctx.scale(facing * scale, scale);

  const flap = Math.sin(wingPhase);
  const wingLift = flap * 26;
  const tipLag = Math.sin(wingPhase - 0.85) * 18;
  const skinAlpha = isHero ? 1 - xa * 0.74 : 1;

  const traceSilhouette = (): void => {
    ctx.beginPath();
    ctx.moveTo(76, -8 - mouthGape * 6);
    ctx.bezierCurveTo(46, -24, 16, -68 + wingLift * 0.6, -22, -92 + wingLift + tipLag);
    ctx.bezierCurveTo(-36, -62 + wingLift * 0.4, -38, -28, -68, -11);
    ctx.lineTo(-148, -2 + Math.sin(wingPhase - 1.4) * 7);
    ctx.lineTo(-68, 7);
    ctx.bezierCurveTo(-38, 22, -34, 54 - wingLift * 0.35, -18, 78 - wingLift * 0.85 - tipLag * 0.7);
    ctx.bezierCurveTo(18, 56 - wingLift * 0.5, 48, 24, 74, 10 + mouthGape * 8);
    ctx.closePath();
  };

  // 1. Natural exterior Reef Manta rendering
  ctx.save();
  ctx.globalAlpha = alpha * skinAlpha;
  traceSilhouette();
  const bodyGrad = ctx.createLinearGradient(0, -85, 0, 75);
  if (bellyFlash > 0.35) {
    bodyGrad.addColorStop(0, '#c8e4f2');
    bodyGrad.addColorStop(0.5, '#ecf8ff');
    bodyGrad.addColorStop(1, '#9fc3d9');
  } else {
    bodyGrad.addColorStop(0, '#0f1d32');
    bodyGrad.addColorStop(0.45, '#1d3657');
    bodyGrad.addColorStop(0.75, '#2b4d73');
    bodyGrad.addColorStop(1, '#d9eef8');
  }
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle =
    isHero && hoveredFeature === 'manta_pectoral_wings'
      ? 'rgba(56, 232, 255, 0.92)'
      : 'rgba(130, 210, 245, 0.36)';
  ctx.lineWidth = isHero && hoveredFeature === 'manta_pectoral_wings' ? 2.4 / scale : 1.4 / scale;
  ctx.stroke();

  // Iconic pale Reef Manta shoulder chevrons
  if (bellyFlash <= 0.5) {
    ctx.fillStyle = `rgba(216, 238, 250, ${0.42 * (1 - bellyFlash * 1.8)})`;
    ctx.beginPath();
    ctx.moveTo(46, -12);
    ctx.quadraticCurveTo(22, -32, 4, -22);
    ctx.quadraticCurveTo(20, -14, 38, -6);
    ctx.closePath();
    ctx.fill();
  }

  // 5 paired ventral gill slits
  ctx.strokeStyle = bellyFlash > 0.35 ? 'rgba(30, 62, 92, 0.78)' : 'rgba(15, 34, 56, 0.62)';
  ctx.lineWidth = 2.0 / scale;
  for (let g = 0; g < 5; g++) {
    const gx = 36 - g * 9.5;
    ctx.beginPath();
    ctx.moveTo(gx, 9 + g * 0.8);
    ctx.quadraticCurveTo(gx - 3, 18 + g * 0.6, gx + 1, 25 - g * 0.7);
    ctx.stroke();
  }

  // Terminal mouth cavity
  if (mouthGape > 0.05) {
    ctx.fillStyle = '#071b2d';
    ctx.beginPath();
    ctx.ellipse(73, 1, 9 + mouthGape * 5, 6 + mouthGape * 9, 0, 0, Math.PI * 2);
    ctx.fill();
    if (isHero && hoveredFeature === 'manta_ricochet_lobes') {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.2 / scale;
      ctx.stroke();
    }
  }

  // Unfurling Cephalic Lobes ("devil horns")
  const lobeLen = 22 + lobeUnfurl * 20;
  const lobeSpread = 8 + lobeUnfurl * 16;
  ctx.strokeStyle =
    isHero && hoveredFeature === 'manta_cephalic_lobes' ? '#38e8ff' : '#1d385a';
  ctx.fillStyle = '#2c537d';
  ctx.lineWidth = isHero && hoveredFeature === 'manta_cephalic_lobes' ? 2.2 / scale : 1.5 / scale;
  ctx.beginPath();
  ctx.moveTo(72, -10);
  ctx.quadraticCurveTo(
    72 + lobeLen * 0.6,
    -10 - lobeSpread * 0.7,
    72 + lobeLen,
    -8 - lobeSpread * (1 - lobeUnfurl * 0.35)
  );
  ctx.quadraticCurveTo(72 + lobeLen * 0.5, -5, 68, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(72, 10);
  ctx.quadraticCurveTo(
    72 + lobeLen * 0.6,
    10 + lobeSpread * 0.85,
    72 + lobeLen,
    9 + lobeSpread * (1 - lobeUnfurl * 0.35)
  );
  ctx.quadraticCurveTo(72 + lobeLen * 0.5, 5, 68, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lateral eye
  ctx.fillStyle = '#071320';
  ctx.beginPath();
  ctx.arc(63, -10, 3.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.arc(64, -11, 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Five-Layer Cartilaginous Radiographic X-Ray (strictly per x-ray-spec.md)
  if (isHero && xa > 0.02) {
    ctx.save();
    ctx.globalAlpha = alpha * xa;

    // Layer 1: Translucent cyan glass hull + bright cyan contour rim
    traceSilhouette();
    ctx.fillStyle = 'rgba(68, 126, 166, 0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.82)';
    ctx.lineWidth = 2.0 / scale;
    ctx.stroke();

    // Layer 2: Soft buccal ram-inflow wash (<= 0.22 alpha)
    const flowWash = ctx.createLinearGradient(78, 0, -10, 0);
    flowWash.addColorStop(0, 'rgba(56, 232, 255, 0.22)');
    flowWash.addColorStop(0.55, 'rgba(255, 209, 102, 0.16)');
    flowWash.addColorStop(1, 'rgba(56, 232, 255, 0)');
    ctx.fillStyle = flowWash;
    ctx.beginPath();
    ctx.ellipse(34, 1, 44, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Layer 3: Articulated Calcified Cartilage Skeleton (ice-white)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.62)';
    ctx.lineWidth = 1.7 / scale;
    ctx.beginPath();
    ctx.moveTo(52, 0);
    ctx.quadraticCurveTo(-20, 0, -142, -2 + Math.sin(wingPhase - 1.4) * 7);
    ctx.stroke();
    for (let v = 42; v >= -110; v -= 10) {
      ctx.beginPath();
      ctx.moveTo(v, -3.5);
      ctx.lineTo(v, 3.5);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.78)';
    ctx.beginPath();
    ctx.ellipse(54, -1, 14, 9, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Radiating Pectoral Wing Radials (cartilaginous struts flexing with wingLift)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.48)';
    ctx.lineWidth = 1.3 / scale;
    for (let r = 0; r < 9; r++) {
      const frac = r / 8;
      const bx = 38 + (-42 - 38) * frac;
      const tx = 18 + (-26 - 18) * frac;
      const bend = Math.sin(frac * Math.PI * 0.85 + 0.2);
      const tyUp = -24 + (-84 + wingLift + tipLag * frac - -24) * bend;
      const tyDn = 22 + (70 - wingLift * 0.85 - tipLag * 0.6 * frac - 22) * bend;
      ctx.beginPath();
      ctx.moveTo(bx, -5);
      ctx.quadraticCurveTo((bx + tx) * 0.5, tyUp * 0.55, tx, tyUp);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx, 5);
      ctx.quadraticCurveTo((bx + tx) * 0.5, tyDn * 0.55, tx, tyDn);
      ctx.stroke();
    }

    // Layer 4: Functional Organ Systems
    // 4a. Large Manta Brain (#f472b6)
    ctx.fillStyle = 'rgba(244, 114, 182, 0.85)';
    ctx.beginPath();
    ctx.ellipse(54, -4, 7.5, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4b. 5 Paired Branchial Gill Arches (#38bdf8) + Angled Ricochet Filter Lobes (#ffd166)
    for (let g = 0; g < 5; g++) {
      const gx = 39 - g * 9.5;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.1 / scale;
      ctx.beginPath();
      ctx.moveTo(gx, -11);
      ctx.quadraticCurveTo(gx - 5, 0, gx, 13);
      ctx.stroke();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.3 / scale;
      ctx.beginPath();
      ctx.moveTo(gx + 3, -5);
      ctx.lineTo(gx - 3, 4);
      ctx.stroke();
    }

    // Live ricocheting golden plankton bouncing down the buccal throat
    for (let p = 0; p < 6; p++) {
      const u = (time * 0.9 + p / 6) % 1;
      const px = 70 + (-14 - 70) * u;
      const py = Math.abs(Math.sin(u * Math.PI * 5)) * -7 + 1;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4c. Dorsal Aorta (#f43f5e) connecting Heart -> Brain & Spine
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.85)';
    ctx.lineWidth = 2.0 / scale;
    ctx.beginPath();
    ctx.moveTo(50, -3);
    ctx.lineTo(-6, 5);
    ctx.lineTo(-56, 0);
    ctx.stroke();

    // 4d. Iconic 2-Chambered Elasmobranch Heart (#ff3b5c + radial glow)
    const pulse = 1 + 0.16 * Math.pow(Math.max(0, Math.sin(heartPhase)), 4);
    const hx = -6;
    const hy = 5;
    const hGlow = ctx.createRadialGradient(hx, hy, 1, hx, hy, 15 * pulse);
    hGlow.addColorStop(0, 'rgba(255, 59, 92, 0.55)');
    hGlow.addColorStop(1, 'rgba(255, 59, 92, 0)');
    ctx.fillStyle = hGlow;
    ctx.beginPath();
    ctx.arc(hx, hy, 15 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-7, 0, -7, -6, 0, -2.5);
    ctx.bezierCurveTo(7, -6, 7, 0, 0, 5);
    ctx.fill();
    ctx.restore();

    // 4e. Spiral-Valve Stomach (#4ade80) filling live
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.6 / scale;
    ctx.fillStyle = `rgba(74, 222, 128, ${0.18 + stomachFill * 0.55})`;
    ctx.beginPath();
    ctx.ellipse(-28, 2, 14, 8, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  ctx.restore();
}

function drawMantaRicochetLens(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: MantaRicochetState,
  mouthX: number,
  mouthY: number,
  time: number,
  w: number,
  h: number
): void {
  const baseAlpha = ctx.globalAlpha; // callers fade insets during the 2× Inspect Zoom
  if (ep.ricochetLensAlpha <= 0.02) return;
  const a = ep.ricochetLensAlpha;
  const boxW = Math.min(340, Math.max(248, w * 0.32));
  const boxH = 186;
  const lx = 18;
  const ly = Math.max(356, Math.min(h - boxH - 144, h * 0.48));

  ctx.save();
  ctx.globalAlpha = baseAlpha * a;

  // Dotted zoom leader from manta mouth to cutaway inset
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.6)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(mouthX, mouthY);
  ctx.lineTo(lx + boxW, ly + boxH * 0.55);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(mouthX, mouthY, 3.8, 0, Math.PI * 2);
  ctx.fill();

  // Glass frame
  rctx.roundRect(ctx, lx, ly, boxW, boxH, 16);
  ctx.fillStyle = 'rgba(4, 15, 28, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 232, 255, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '800 10.5px Outfit, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('MICRO CROSS-SECTION • RICOCHET FILTER', lx + 12, ly + 19);
  ctx.textAlign = 'right';
  ctx.font = '700 10px Nunito, sans-serif';
  ctx.fillStyle = '#4ade80';
  ctx.fillText('0.0% CLOG', lx + boxW - 12, ly + 19);

  ctx.save();
  rctx.roundRect(ctx, lx + 8, ly + 28, boxW - 16, boxH - 54, 10);
  ctx.clip();

  ctx.fillStyle = 'rgba(7, 36, 58, 0.88)';
  ctx.fillRect(lx + 8, ly + 28, boxW - 16, boxH - 54);

  const topY = ly + 36;
  const lobeY = ly + 106;
  const throatX = lx + boxW - 16;
  const lobeCount = 5;
  const lobeStartX = lx + 42;
  const lobeSpacing = (boxW - 96) / (lobeCount - 1);

  for (let i = 0; i < lobeCount; i++) {
    const gx = lobeStartX + i * lobeSpacing;
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.56)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gx - 28, topY + 24 + i * 3);
    ctx.quadraticCurveTo(gx + 10, lobeY - 12, gx + 14, lobeY + 34);
    ctx.stroke();

    // Spinning inter-lobe micro-vortex
    const vx = gx + lobeSpacing * 0.44;
    const vy = lobeY + 6;
    const vRot = time * 5.2 + i;
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.75)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(vx, vy, 7.2, vRot, vRot + Math.PI * 1.45);
    ctx.stroke();

    // Angled airfoil gill filter lobe
    ctx.save();
    ctx.translate(gx, lobeY);
    ctx.rotate(-0.55);
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  for (const mp of MANTA_MICRO_PARTICLES) {
    const u = (mp.phase + time * 0.42) % 1;
    const px = lx + 14 + (throatX - (lx + 14)) * u;
    const bounce = Math.abs(Math.sin(u * Math.PI * lobeCount)) * (25 + mp.lane * 14);
    const py = lobeY - 11 - bounce * (1 - u * 0.35);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(px, py, mp.size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'left';
  ctx.font = '700 9.5px Nunito, sans-serif';
  ctx.fillStyle = '#38e8ff';
  ctx.fillText('Water Out → Gill Slits', lx + 14, ly + boxH - 32);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#4ade80';
  ctx.fillText('Plankton → Throat', lx + boxW - 14, topY + 14);
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.font = '700 9.6px Nunito, sans-serif';
  ctx.fillStyle = '#a9cbe0';
  ctx.fillText('0.5 mm gaps catch 0.2 mm prey via inertia bounce', lx + 12, ly + boxH - 9);
  ctx.restore();
}

/** Screen rect of the Manta Hanifaru telemetry card (Tier 4). */
export function mantaTelemetryCardRect(w: number, h: number): HudRect {
  const cardW = 152;
  const cardH = 224;
  return { x: w - cardW - 14, y: Math.max(324, Math.min(h - cardH - 144, h * 0.46)), w: cardW, h: cardH };
}

function drawMantaTelemetryCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: MantaRicochetState,
  w: number,
  h: number
): void {
  const { x, y, w: cardW, h: cardH } = mantaTelemetryCardRect(w, h);

  ctx.save();
  rctx.roundRect(ctx, x, y, cardW, cardH, 14);
  ctx.fillStyle = 'rgba(4, 12, 28, 0.80)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(110, 231, 224, 0.30)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '800 9.5px Outfit, sans-serif';
  ctx.fillStyle = '#38e8ff';
  ctx.fillText('HANIFARU TELEMETRY', x + 12, y + 19);

  const rows: ReadonlyArray<{ label: string; val: string; color: string; frac: number }> = [
    { label: 'RAM SPEED', val: `${ep.ramSpeedMps.toFixed(2)} m/s`, color: '#38e8ff', frac: ep.ramSpeedMps / 2.0 },
    { label: 'BUCCAL FLOW', val: `${ep.buccalFlowLps} L/s`, color: '#60a5fa', frac: ep.buccalFlowLps / 300 },
    { label: 'RICOCHET CAPTURE', val: `${ep.capturePct}%`, color: '#ffd166', frac: ep.capturePct / 100 },
    { label: 'FILTER CLOG', val: '0.0% • CLEAN', color: '#4ade80', frac: 0.04 },
    { label: 'STOMACH FILL', val: `${Math.round(ep.stomachFill * 100)}%`, color: '#34d399', frac: ep.stomachFill },
  ];

  rows.forEach((r, idx) => {
    const ry = y + 39 + idx * 36.5;
    ctx.font = '700 8.8px Outfit, sans-serif';
    ctx.fillStyle = '#94b8cf';
    ctx.fillText(r.label, x + 12, ry);
    ctx.font = '800 11px Nunito, sans-serif';
    ctx.fillStyle = r.color;
    ctx.fillText(r.val, x + 12, ry + 13);

    rctx.roundRect(ctx, x + 12, ry + 17.5, cardW - 24, 4.5, 2.5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.fill();
    rctx.roundRect(
      ctx,
      x + 12,
      ry + 17.5,
      Math.max(4, (cardW - 24) * Math.max(0, Math.min(1, r.frac))),
      4.5,
      2.5
    );
    ctx.fillStyle = r.color;
    ctx.fill();
  });

  ctx.restore();
}

/**
 * Renders Episode 17: Reef Manta Ray — "The Ricochet Cyclone" (Hanifaru Bay, Maldives).
 * Continuous living motions (sunbeams, plankton drift, wingbeats, micro-vortices, heart pulse)
 * run on wall-clock `time` so chapter boundary narration holds never freeze the bay.
 */
export function drawMantaRicochetEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: MantaRicochetState,
  hoveredTarget: HoveredTarget | null,
  _cameraX: number,
  _cameraDepth: number,
  _pxPerMeter: number,
  time: number,
  w: number,
  h: number,
  xrayAlpha: number
): void {
  ep.sceneWidthPx = Math.max(320, w);
  ep.sceneHeightPx = Math.max(320, h);
  const xa = Math.max(0, Math.min(1, xrayAlpha));
  const hoveredFeature = hoveredTarget?.kind === 'episode_feature' ? hoveredTarget.featureId : null;

  // 1. Sunlit tropical Hanifaru Bay turquoise-to-indigo water column
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#13a8be');
  bg.addColorStop(0.24, '#0a7194');
  bg.addColorStop(0.62, '#063d5e');
  bg.addColorStop(1, '#031d32');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Diagonal sunlit caustic shafts
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const bx = w * (0.12 + i * 0.16) + Math.sin(time * 0.5 + i * 1.4) * 26;
    const bw = w * (0.06 + (i % 2) * 0.03);
    const grad = ctx.createLinearGradient(bx, 0, bx + 90, h * 0.85);
    grad.addColorStop(0, 'rgba(186, 250, 255, 0.16)');
    grad.addColorStop(0.55, 'rgba(125, 232, 245, 0.05)');
    grad.addColorStop(1, 'rgba(56, 232, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx - bw * 0.5, 0);
    ctx.lineTo(bx + bw * 0.5, 0);
    ctx.lineTo(bx + bw * 1.6 + 90, h * 0.88);
    ctx.lineTo(bx - bw * 0.2 + 90, h * 0.88);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Outer coral reef lip (left) & sandy cul-de-sac floor
  ctx.save();
  const reefGrad = ctx.createLinearGradient(0, h * 0.68, 0, h);
  reefGrad.addColorStop(0, '#0a3d56');
  reefGrad.addColorStop(1, '#031626');
  ctx.fillStyle = reefGrad;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.72);
  ctx.quadraticCurveTo(w * 0.12, h * 0.66, w * 0.23, h * 0.82);
  ctx.quadraticCurveTo(w * 0.48, h * 0.94, w * 0.78, h * 0.86);
  ctx.quadraticCurveTo(w * 0.92, h * 0.76, w, h * 0.79);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(14, 72, 96, 0.65)';
  for (let i = 0; i < 7; i++) {
    const rx = w * (0.02 + i * 0.032);
    const ry = h * (0.72 + Math.sin(i * 1.3) * 0.025);
    ctx.beginPath();
    ctx.arc(rx, ry, 12 + (i % 3) * 6, Math.PI, 0);
    ctx.fill();
  }
  ctx.restore();

  // Spring-tide current streamlines pouring over reef lip
  ctx.save();
  ctx.strokeStyle = 'rgba(130, 240, 255, 0.14)';
  ctx.lineWidth = 1.6;
  for (let s = 0; s < 5; s++) {
    const y0 = h * (0.36 + s * 0.075);
    ctx.beginPath();
    for (let x = 0; x <= w * 0.88; x += 24) {
      const wave = Math.sin(x * 0.008 - time * 1.4 + s * 0.9) * 14;
      const dip = Math.sin((x / w) * Math.PI) * 18;
      const y = y0 + wave + dip;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // 2. Luminous trapped zooplankton ribbon -> corralled cyclone column
  ctx.save();
  const centerX = w * 0.47;
  const centerY = h * 0.5;
  const cloudR = w * (0.28 - 0.07 * ep.cycloneBlend);
  const cloudGrad = ctx.createRadialGradient(centerX, centerY, 20, centerX, centerY, cloudR);
  cloudGrad.addColorStop(
    0,
    hoveredFeature === 'manta_plankton_bloom'
      ? 'rgba(255, 224, 120, 0.34)'
      : 'rgba(255, 214, 102, 0.22)'
  );
  cloudGrad.addColorStop(0.45, 'rgba(110, 231, 183, 0.11)');
  cloudGrad.addColorStop(1, 'rgba(56, 232, 255, 0)');
  ctx.fillStyle = cloudGrad;
  ctx.beginPath();
  ctx.arc(centerX, centerY, w * 0.3, 0, Math.PI * 2);
  ctx.fill();

  for (const p of MANTA_AMBIENT_PLANKTON) {
    const drift = (p.xFrac + time * 0.032) % 1;
    const ribX = w * (0.12 + drift * 0.72);
    const ribY =
      h * 0.49 + Math.sin(drift * Math.PI * 2.4 - time * 0.9 + p.seed) * 46 + p.yOff * 90;

    const colAngle = p.seed * 3.1 + time * 0.85;
    const colR = 32 + (p.seed % 1) * 95;
    const colX = centerX + Math.cos(colAngle) * colR;
    const colY = centerY + Math.sin(colAngle) * (colR * 0.55) + Math.sin(time * 1.1 + p.seed) * 28;

    const px = ribX + (colX - ribX) * ep.cycloneBlend;
    const py = ribY + (colY - ribY) * ep.cycloneBlend;
    const twinkle = 0.5 + 0.5 * Math.sin(time * 3.2 + p.seed * 7);
    ctx.globalAlpha = 0.35 + twinkle * 0.55;
    ctx.fillStyle = p.hue;
    ctx.beginPath();
    ctx.arc(px, py, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 3. Six Companion Cyclone Mantas (Ch 4 layered depth orbit)
  if (ep.companionAlpha > 0.02) {
    for (let i = 1; i <= 6; i++) {
      const theta = ep.cycTheta + (i / 7) * Math.PI * 2;
      const depthLayer = Math.sin(theta);
      const cx = w * (0.46 + Math.cos(theta) * 0.24);
      const cy = h * (0.5 + depthLayer * 0.16 - 0.05 * Math.cos(theta * 0.5));
      const cScale = (0.55 + (depthLayer + 1) * 0.2) * (Math.min(w, h) / 760);
      const facing: 1 | -1 = Math.sin(theta) > 0 ? -1 : 1;
      drawReefMantaActor(ctx, {
        cx,
        cy,
        scale: cScale,
        pitch: Math.cos(theta) * 0.15 * facing,
        facing,
        wingPhase: time * 2.5 + i * 1.1,
        lobeUnfurl: 1,
        mouthGape: 0.9,
        bellyFlash: 0,
        xa: 0,
        stomachFill: 0.5,
        heartPhase: 0,
        time,
        alpha: ep.companionAlpha * (0.55 + (depthLayer + 1) * 0.22),
        isHero: false,
        hoveredFeature: null,
      });
    }
  }

  // 4. Hero Reef Manta Ray
  const layout = computeMantaActorScreenCoords(ep, w, h);
  const heartPhase = time * (ep.bpm / 60) * Math.PI * 2;
  const mantaInspect = beginHeroInspect(ctx, rctx);
  drawReefMantaActor(ctx, {
    cx: layout.cx,
    cy: layout.cy,
    scale: layout.scale,
    pitch: ep.pitchRad,
    facing: 1,
    wingPhase: time * 2.75,
    lobeUnfurl: ep.lobeUnfurl,
    mouthGape: ep.mouthGape,
    bellyFlash: ep.bellyFlash,
    xa,
    stomachFill: ep.stomachFill,
    heartPhase,
    time,
    alpha: 1,
    isHero: true,
    hoveredFeature,
  });
  endHeroInspect(ctx, mantaInspect);

  // 5. Chapter 3 Micro-Scale Ricochet Cross-Section Lens (an inset: fades while the hero is magnified)
  const lensFade = 1 - heroInspectT(rctx);
  if (lensFade > 0.02) {
    ctx.save();
    ctx.globalAlpha *= lensFade;
    drawMantaRicochetLens(ctx, rctx, ep, layout.mouthX, layout.mouthY, time, w, h);
    ctx.restore();
  }

  // 6. Tier 1 Upright Museum-Diagram Organ Pills (X-Ray ON)
  if (xa > 0.04) {
    const cosP = Math.cos(ep.pitchRad);
    const sinP = Math.sin(ep.pitchRad);
    const toScreen = (lx: number, ly: number) => ({
      x: layout.cx + (lx * cosP - ly * sinP) * layout.scale,
      y: layout.cy + (lx * sinP + ly * cosP) * layout.scale,
    });
    const heartPt = toScreen(-6, 5);
    const lobePt = toScreen(24, 0);
    const gillPt = toScreen(14, 10);
    const wingPt = toScreen(-8, -46);
    const stomachPt = toScreen(-28, 2);

    const pills: XrayOrganPillInput[] = [
      {
        organ: heartPt,
        slot: { x: heartPt.x - 20, y: heartPt.y + 78 },
        text: `♥ ${ep.bpm} bpm • Ram Ventilating`,
        color: '#ff5c7c',
      },
      {
        organ: lobePt,
        slot: { x: lobePt.x + 68, y: lobePt.y - 72 },
        text: 'Gill Lobes • 0% Clog (Ricochet)',
        color: '#ffd166',
      },
      {
        organ: gillPt,
        slot: { x: gillPt.x + 92, y: gillPt.y + 56 },
        text: `5 Gill Slits • ${ep.ramSpeedMps.toFixed(1)} m/s Flow`,
        color: '#38bdf8',
      },
      {
        organ: wingPt,
        slot: { x: wingPt.x - 72, y: wingPt.y - 82 },
        text: 'Pectoral Radials • Cartilage',
        color: '#e2f4ff',
      },
      {
        organ: stomachPt,
        slot: { x: stomachPt.x - 120, y: stomachPt.y + 34 },
        text: `Stomach • ${Math.round(ep.stomachFill * 100)}% Plankton`,
        color: '#4ade80',
      },
    ];
    drawXrayOrganPills(ctx, rctx, pills, w, h, xa, { exclusions: [mantaTelemetryCardRect(w, h)], onHero: true });
  }

  // 7. Tier 4 Right-Edge Hanifaru Telemetry Card
  drawMantaTelemetryCard(ctx, rctx, ep, w, h);
}

// ============================================================================
// Episode 18: Marbled Electric Ray — "The 200-Volt Living Battery" (Sicily)
// ============================================================================

const RAY_SAND_PARTICLES = Array.from({ length: 28 }, (_, i) => ({
  angle: ((i * 137.5) % 360) * (Math.PI / 180),
  dist: 0.25 + ((i * 29) % 100) / 115,
  size: 1.8 + (i % 4) * 0.9,
  phase: ((i * 41) % 100) / 100,
}));

const RAY_ROSETTE_SPOTS: ReadonlyArray<{ x: number; y: number; r: number }> = [
  { x: 0.08, y: -0.055, r: 0.032 },
  { x: -0.04, y: -0.042, r: 0.038 },
  { x: -0.14, y: -0.025, r: 0.03 },
  { x: 0.16, y: -0.028, r: 0.028 },
  { x: 0.02, y: 0.012, r: 0.036 },
  { x: -0.09, y: 0.024, r: 0.033 },
  { x: 0.22, y: 0.008, r: 0.024 },
  { x: -0.2, y: 0.005, r: 0.026 },
  { x: 0.11, y: 0.045, r: 0.029 },
  { x: -0.01, y: 0.058, r: 0.027 },
];

/** Screen rect of the Electric Ray Bioelectric Scope card (Tier 4). */
export function electricRayTelemetryCardRect(w: number, h: number): HudRect {
  const boxW = 154;
  const boxH = 222;
  return { x: w - boxW - 14, y: Math.max(96, Math.min(h - 142 - boxH, h * 0.48 - boxH * 0.5)), w: boxW, h: boxH };
}

function drawElectricRayTelemetryCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: ElectricRayBatteryState,
  time: number,
  w: number,
  h: number
): void {
  const { x: bx, y: by, w: boxW, h: boxH } = electricRayTelemetryCardRect(w, h);

  ctx.save();
  rctx.roundRect(ctx, bx, by, boxW, boxH, 14);
  ctx.fillStyle = 'rgba(4, 12, 28, 0.82)';
  ctx.fill();
  ctx.strokeStyle =
    ep.voltageV > 40 ? 'rgba(253, 224, 71, 0.52)' : 'rgba(110, 231, 224, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '800 9.5px Outfit, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('BIOELECTRIC SCOPE', bx + boxW * 0.5, by + 17);

  // Mini live oscilloscope trace driven by wall-clock `time` + live EOD voltage
  const sx = bx + 11;
  const sy = by + 24;
  const sw = boxW - 22;
  const sh = 38;
  ctx.save();
  rctx.roundRect(ctx, sx, sy, sw, sh, 8);
  ctx.clip();
  ctx.fillStyle = '#061422';
  ctx.fillRect(sx, sy, sw, sh);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx, sy + sh - 7);
  ctx.lineTo(sx + sw, sy + sh - 7);
  ctx.stroke();

  const amp = ep.voltageV / 200;
  ctx.strokeStyle = amp > 0.2 ? '#fde047' : '#38e8ff';
  ctx.lineWidth = 1.55;
  ctx.beginPath();
  for (let i = 0; i <= 44; i++) {
    const u = i / 44;
    const px = sx + u * sw;
    const wave =
      amp > 0.05
        ? Math.max(0, Math.sin(u * Math.PI * 16 - time * 18)) * amp * (sh - 13)
        : Math.sin(u * Math.PI * 5 - time * 4) * (ep.preyBioMicroV / 18) * 3.5;
    const py = sy + sh - 7 - Math.max(0, wave);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();

  const rows: ReadonlyArray<{ label: string; val: string; color: string; frac: number }> = [
    {
      label: 'DISCHARGE VOLTAGE',
      val: `${Math.round(ep.voltageV)} V`,
      color: ep.voltageV > 40 ? '#fde047' : '#38e8ff',
      frac: ep.voltageV / 200,
    },
    {
      label: 'PULSE RATE (EOD)',
      val: `${Math.round(ep.eodFreqHz)} Hz`,
      color: '#38e8ff',
      frac: ep.eodFreqHz / 220,
    },
    {
      label: 'BATTERY CHARGE',
      val: `${Math.round(ep.chargePct)}%`,
      color: ep.chargePct > 65 ? '#4ade80' : '#fbbf24',
      frac: ep.chargePct / 100,
    },
    {
      label: 'PREY BIO-SIGNAL',
      val: `${ep.preyBioMicroV.toFixed(1)} µV`,
      color: '#f472b6',
      frac: ep.preyBioMicroV / 18,
    },
  ];

  rows.forEach((r, idx) => {
    const ry = by + 79 + idx * 35.5;
    ctx.textAlign = 'left';
    ctx.font = '700 8.6px Outfit, sans-serif';
    ctx.fillStyle = '#94b8cf';
    ctx.fillText(r.label, bx + 12, ry);
    ctx.font = '800 11px Nunito, sans-serif';
    ctx.fillStyle = r.color;
    ctx.fillText(r.val, bx + 12, ry + 12.5);

    rctx.roundRect(ctx, bx + 12, ry + 16.5, boxW - 24, 4.2, 2.2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.fill();
    rctx.roundRect(
      ctx,
      bx + 12,
      ry + 16.5,
      Math.max(4, (boxW - 24) * Math.max(0, Math.min(1, r.frac))),
      4.2,
      2.2
    );
    ctx.fillStyle = r.color;
    ctx.fill();
  });

  ctx.restore();
}

/**
 * Renders Episode 18: Marbled Electric Ray — "The 200-Volt Living Battery" (Sicily).
 * Continuous ambient motions (caustic sunbeams, Posidonia seagrass sway, sand motes,
 * breathing spiracles, Lorenzini pulse, heart beat, fin flutter) run on wall-clock `time`
 * so boundary holds while waiting for narration never freeze the seabed.
 */
export function drawElectricRayBatteryEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: ElectricRayBatteryState,
  w: number,
  h: number,
  time: number,
  xrayAlpha: number,
  hoveredFeature: string | null = null
): void {
  const xa = Math.max(0, Math.min(1, xrayAlpha));
  const storyT = getEpisodeStoryTime(ep);
  const layout = computeElectricRayActorScreenCoords(ep, w, h);
  const L = layout.L;
  const px = 1 / L;
  const floorY = layout.floorY;

  // 1. Sunlit Mediterranean water column (Sicily Cyclops Coast • 12 m • 19°C)
  ctx.save();
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#1485a3');
  bg.addColorStop(0.45, '#0b4a69');
  bg.addColorStop(0.84, '#06263c');
  bg.addColorStop(1, '#041422');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Continuous sunlit caustic sunbeams driven by `time`
  for (let i = 0; i < 6; i++) {
    const sway = Math.sin(time * 0.55 + i * 1.15) * 28;
    const beamX = w * (0.08 + i * 0.16) + sway;
    const beamGrad = ctx.createLinearGradient(beamX, 0, beamX + 75, floorY);
    beamGrad.addColorStop(0, 'rgba(186, 244, 255, 0.12)');
    beamGrad.addColorStop(0.65, 'rgba(110, 224, 245, 0.04)');
    beamGrad.addColorStop(1, 'rgba(110, 224, 245, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(beamX - 24, 0);
    ctx.lineTo(beamX + 36, 0);
    ctx.lineTo(beamX + 120, floorY);
    ctx.lineTo(beamX + 18, floorY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Camera zoom wrapper during 25x Slow-Mo Replay
  ctx.save();
  ctx.translate(layout.zoomPivotX, layout.zoomPivotY);
  ctx.scale(layout.zoom, layout.zoom);
  ctx.translate(-layout.zoomPivotX, -layout.zoomPivotY);

  // 2. Distant Sicilian basalt outcrops & swaying Posidonia oceanica seagrass
  ctx.save();
  ctx.fillStyle = '#0c2335';
  ctx.beginPath();
  ctx.moveTo(0, floorY + 10);
  ctx.lineTo(w * 0.08, floorY - L * 0.42);
  ctx.lineTo(w * 0.17, floorY - L * 0.3);
  ctx.lineTo(w * 0.26, floorY + 10);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w * 0.72, floorY + 10);
  ctx.lineTo(w * 0.81, floorY - L * 0.36);
  ctx.lineTo(w * 0.91, floorY - L * 0.48);
  ctx.lineTo(w, floorY + 10);
  ctx.closePath();
  ctx.fill();

  for (let c = 0; c < 14; c++) {
    const baseX = c < 7 ? w * (0.04 + c * 0.032) : w * (0.64 + (c - 7) * 0.04);
    const bladeH = L * (0.22 + (c % 3) * 0.07);
    const sway = Math.sin(time * 1.45 + c * 0.7) * 12;
    ctx.strokeStyle = c % 2 === 0 ? 'rgba(22, 118, 96, 0.72)' : 'rgba(34, 148, 112, 0.62)';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(baseX, floorY + 8);
    ctx.quadraticCurveTo(baseX + sway * 0.55, floorY - bladeH * 0.5, baseX + sway, floorY - bladeH);
    ctx.stroke();
  }
  ctx.restore();

  // 3. Golden-ochre Mediterranean sandy seabed with subtle ripple bands
  ctx.save();
  const sandGrad = ctx.createLinearGradient(0, floorY - 12, 0, h);
  sandGrad.addColorStop(0, '#c8a56d');
  sandGrad.addColorStop(0.28, '#9f7d4d');
  sandGrad.addColorStop(1, '#4b3822');
  ctx.fillStyle = sandGrad;
  ctx.beginPath();
  ctx.moveTo(0, floorY + 4);
  for (let sx = 0; sx <= w; sx += 48) {
    const ripple = Math.sin(sx * 0.025 + 1.2) * 3.5;
    ctx.lineTo(sx, floorY + ripple);
  }
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Drifting sand motes & ambient plankton
  for (let i = 0; i < 24; i++) {
    const mx = ((i * 97 + time * (10 + (i % 4) * 3)) % (w + 40)) - 20;
    const my = floorY - L * 0.05 - ((i * 53) % Math.max(80, floorY * 0.65)) + Math.sin(time * 1.3 + i) * 5;
    ctx.fillStyle = 'rgba(236, 224, 196, 0.22)';
    ctx.beginPath();
    ctx.arc(mx, my, 1.4 + (i % 3) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 4. Ch 1 Prey Bioelectric Field Ripples (15 µV) & Lorenzini Lock Beam
  if (ep.preyBioMicroV > 2.0 && ep.mulletSwallowed < 0.35) {
    ctx.save();
    const pulseCount = 3;
    for (let i = 0; i < pulseCount; i++) {
      const rp = (time * 1.15 + i / pulseCount) % 1;
      const rad = (14 + rp * 48) * (0.6 + 0.4 * (ep.preyBioMicroV / 16));
      ctx.strokeStyle = `rgba(244, 114, 182, ${(1 - rp) * 0.42 * (ep.preyBioMicroV / 16)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(layout.mulletX + 0.03 * L, layout.mulletY, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (ep.lorenziniGlow > 0.25) {
      ctx.strokeStyle = `rgba(56, 232, 255, ${0.46 * ep.lorenziniGlow})`;
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(layout.snoutX, layout.snoutY);
      ctx.quadraticCurveTo(
        (layout.snoutX + layout.mulletX) * 0.5,
        layout.snoutY - 0.06 * L,
        layout.mulletX,
        layout.mulletY
      );
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // 5. Marbled Electric Ray (Torpedo marmorata) — Natural + 5-Layer Radiographic X-Ray
  // (ray, sand plume and its dipole field magnify together under the 2× X-Ray Inspect Zoom)
  const rayInspect = beginHeroInspect(ctx, rctx);
  const rx = layout.rayX;
  const ry = layout.rayY;
  const tailWag = Math.sin(time * 2.5) * 0.024 * (1 - ep.sandCloak * 0.75);
  const discRipple = Math.sin(time * 4.0) * 0.012 * (1 - ep.sandCloak * 0.6);
  const spiraclePulse = 0.5 + 0.5 * Math.sin(time * 3.1);
  const heartPulse = 1 + 0.16 * Math.pow(Math.max(0, Math.sin(time * (ep.bpm / 60) * Math.PI * 2)), 3);
  const archLift = ep.discArch * 0.075;

  // Motion-blur upward ambush ghost during Beat 3a real-speed snap
  if (ep.chapter === 2 && ep.ch3Beat === 'real_speed' && ep.strikeU > 0.05 && ep.strikeU < 0.9) {
    ctx.save();
    ctx.translate(rx, ry + 0.04 * L);
    ctx.scale(L, L);
    ctx.fillStyle = 'rgba(212, 180, 131, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0.06, 0.02, 0.31, 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(rx, ry);
  ctx.rotate(ep.pitchRad);
  ctx.scale(L, L);

  const traceRayBody = (): void => {
    ctx.beginPath();
    ctx.moveTo(0.36, 0.004);
    ctx.bezierCurveTo(0.34, -0.095 - archLift, 0.16, -0.145 - archLift, -0.08, -0.105 - archLift * 0.4);
    ctx.quadraticCurveTo(-0.22, -0.065, -0.31, -0.032 + tailWag * 0.5);
    ctx.lineTo(-0.53, -0.022 + tailWag);
    ctx.quadraticCurveTo(-0.6, -0.06 + tailWag, -0.63, -0.015 + tailWag);
    ctx.quadraticCurveTo(-0.61, 0.045 + tailWag, -0.53, 0.025 + tailWag);
    ctx.lineTo(-0.31, 0.038 + tailWag * 0.5);
    ctx.quadraticCurveTo(-0.2, 0.072, -0.06, 0.085 + discRipple);
    ctx.bezierCurveTo(0.16, 0.098 + discRipple, 0.34, 0.068, 0.36, 0.004);
    ctx.closePath();
  };

  // Layer 1a: Natural Exterior (smoothly dims 1 - 0.74 * xa in X-Ray)
  ctx.save();
  ctx.globalAlpha = 1 - xa * 0.74;

  // Tail dorsal fins
  ctx.fillStyle = '#8b6233';
  ctx.beginPath();
  ctx.moveTo(-0.32, -0.03 + tailWag * 0.5);
  ctx.quadraticCurveTo(-0.35, -0.095 + tailWag * 0.7, -0.39, -0.028 + tailWag * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-0.42, -0.025 + tailWag * 0.8);
  ctx.quadraticCurveTo(-0.45, -0.075 + tailWag * 0.9, -0.48, -0.022 + tailWag * 0.9);
  ctx.closePath();
  ctx.fill();

  traceRayBody();
  const bodyGrad = ctx.createLinearGradient(0, -0.14, 0, 0.09);
  bodyGrad.addColorStop(0, '#c8a368');
  bodyGrad.addColorStop(0.55, '#9d7643');
  bodyGrad.addColorStop(1, '#e8dcc4');
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = '#6f4e28';
  ctx.lineWidth = 2.0 * px;
  ctx.stroke();

  // Marbled rosettes across dorsal pectoral disc
  ctx.save();
  traceRayBody();
  ctx.clip();
  for (const spot of RAY_ROSETTE_SPOTS) {
    ctx.fillStyle = 'rgba(84, 52, 24, 0.52)';
    ctx.beginPath();
    ctx.ellipse(spot.x, spot.y - archLift * 0.5, spot.r, spot.r * 0.55, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(232, 206, 162, 0.35)';
    ctx.beginPath();
    ctx.arc(spot.x + 0.008, spot.y - archLift * 0.5 - 0.003, spot.r * 0.34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Dorsal eyes + pulsing breathing spiracles
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.ellipse(0.245, -0.058 - archLift * 0.65, 0.018, 0.011, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(0.25, -0.06 - archLift * 0.65, 0.004, 0, Math.PI * 2);
  ctx.fill();

  const spHover = hoveredFeature === 'electric_ray_spiracles';
  ctx.fillStyle = '#1c1917';
  ctx.strokeStyle = spHover ? '#38e8ff' : '#d6b47c';
  ctx.lineWidth = (spHover ? 2.6 : 1.5) * px;
  ctx.beginPath();
  ctx.ellipse(
    0.19,
    -0.064 - archLift * 0.65,
    0.018 * (0.85 + 0.25 * spiraclePulse),
    0.011 * (0.8 + 0.3 * spiraclePulse),
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.stroke();

  // Camouflage Sand Cloak blanket when buried on seabed
  if (ep.sandCloak > 0.03) {
    ctx.save();
    ctx.globalAlpha = ep.sandCloak * (1 - xa * 0.78);
    ctx.fillStyle = '#c5a066';
    ctx.beginPath();
    ctx.moveTo(-0.36, 0.045);
    ctx.quadraticCurveTo(-0.08, -0.045, 0.16, -0.035);
    ctx.quadraticCurveTo(0.32, -0.025, 0.38, 0.035);
    ctx.lineTo(0.38, 0.11);
    ctx.lineTo(-0.38, 0.11);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore(); // end natural exterior

  // Layer 1b–4: 5-Layer Radiographic Glass X-Ray (`X`)
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha = xa;

    // Layer 1: Translucent Cyan Glass Hull + Bright Rim
    traceRayBody();
    ctx.fillStyle = 'rgba(72, 128, 168, 0.24)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 2.0 * px;
    ctx.stroke();

    // Layer 2: Localized Low-Alpha Electric Charge Wash inside Paired Electric Organs
    const chargeGlowAlpha = (0.1 + 0.16 * (ep.chargePct / 100) + (ep.voltageV / 200) * 0.14) * xa;
    const drawKidneyShape = (ox: number, oy: number, rot: number) => {
      ctx.beginPath();
      ctx.ellipse(ox, oy, 0.095, 0.042, rot, 0, Math.PI * 2);
    };
    ctx.fillStyle =
      ep.voltageV > 40
        ? `rgba(253, 224, 71, ${Math.min(0.28, chargeGlowAlpha)})`
        : `rgba(251, 191, 36, ${chargeGlowAlpha})`;
    drawKidneyShape(0.14, -0.035 - archLift * 0.55, -0.14);
    ctx.fill();
    drawKidneyShape(0.13, 0.032, 0.12);
    ctx.fill();

    // Layer 3: Articulated Cartilaginous Skeleton (Chondrocranium, Spine, Pectoral Radials)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.62)';
    ctx.lineWidth = 1.9 * px;
    ctx.beginPath();
    ctx.ellipse(0.22, -0.015 - archLift * 0.45, 0.055, 0.032, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Segmented vertebral spine into tail
    ctx.setLineDash([4 * px, 3 * px]);
    ctx.beginPath();
    ctx.moveTo(0.16, -0.01 - archLift * 0.35);
    ctx.quadraticCurveTo(-0.08, -0.005, -0.31, 0.003 + tailWag * 0.5);
    ctx.lineTo(-0.56, 0.002 + tailWag);
    ctx.stroke();
    ctx.setLineDash([]);

    // Radiating cartilaginous pectoral disc radials
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.45)';
    ctx.lineWidth = 1.2 * px;
    for (let r = 0; r < 9; r++) {
      const ang = -0.7 + r * 0.18;
      ctx.beginPath();
      ctx.moveTo(0.06, -0.015 - archLift * 0.3);
      ctx.lineTo(0.06 + Math.cos(ang) * 0.18, -0.02 - archLift * 0.65 - Math.abs(Math.sin(ang)) * 0.08);
      ctx.stroke();
    }

    // Layer 4a: Ampullae of Lorenzini Snout Electroreceptors (#38e8ff)
    const lorHover = hoveredFeature === 'electric_ray_lorenzini';
    ctx.fillStyle = lorHover || ep.lorenziniGlow > 0.2 ? '#38e8ff' : 'rgba(56, 232, 255, 0.72)';
    for (let p = 0; p < 8; p++) {
      const py = -0.045 + p * 0.013;
      const pxPos = 0.335 - Math.abs(p - 3.5) * 0.009;
      ctx.beginPath();
      ctx.arc(pxPos, py - archLift * 0.25, 2.2 * px, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layer 4b: Fatty Brain Insulation Shield + Rose-Pink Electric Lobe (#f472b6)
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.55)';
    ctx.lineWidth = 1.4 * px;
    ctx.setLineDash([2.5 * px, 2.5 * px]);
    ctx.beginPath();
    ctx.ellipse(0.215, -0.02 - archLift * 0.48, 0.042, 0.024, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.ellipse(0.215, -0.02 - archLift * 0.48, 0.024, 0.014, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4 Paired Electromotor Nerves connecting Electric Lobe -> Paired Kidney Organs
    const nerveLit = ep.nerveWave > 0.05;
    ctx.strokeStyle = nerveLit ? '#fde047' : 'rgba(253, 224, 71, 0.62)';
    ctx.lineWidth = (nerveLit ? 2.2 : 1.3) * px;
    for (let n = 0; n < 4; n++) {
      const targetX = 0.09 + n * 0.032;
      ctx.beginPath();
      ctx.moveTo(0.205, -0.02 - archLift * 0.48);
      ctx.quadraticCurveTo(0.17, -0.055 - archLift * 0.5, targetX, -0.035 - archLift * 0.55);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0.205, -0.012 - archLift * 0.4);
      ctx.quadraticCurveTo(0.17, 0.018, targetX, 0.032);
      ctx.stroke();
    }

    // Layer 4c: Paired Kidney-Shaped Electric Organs (500 Stacked Electrocyte Columns)
    const orgHover = hoveredFeature === 'electric_ray_organs';
    const drawElectricOrgan = (ox: number, oy: number, rot: number) => {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(rot);
      ctx.strokeStyle = orgHover || ep.voltageV > 40 ? '#fde047' : '#fbbf24';
      ctx.lineWidth = (orgHover ? 2.6 : 1.7) * px;
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.095, 0.042, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Stacked hexagonal electrocyte columns in series
      for (let col = -3; col <= 3; col++) {
        const cx = col * 0.022;
        const colH = 0.026 * Math.sqrt(Math.max(0.25, 1 - (col / 3.8) ** 2));
        ctx.strokeStyle =
          ep.voltageV > 40 ? 'rgba(254, 240, 138, 0.95)' : 'rgba(251, 191, 36, 0.72)';
        ctx.lineWidth = 1.15 * px;
        ctx.beginPath();
        ctx.moveTo(cx, -colH);
        ctx.lineTo(cx, colH);
        ctx.stroke();
        for (let wIdx = -2; wIdx <= 2; wIdx++) {
          const wy = (wIdx / 2.5) * colH;
          ctx.beginPath();
          ctx.moveTo(cx - 0.006, wy);
          ctx.lineTo(cx + 0.006, wy);
          ctx.stroke();
        }
      }
      ctx.restore();
    };
    drawElectricOrgan(0.14, -0.035 - archLift * 0.55, -0.14);
    drawElectricOrgan(0.13, 0.032, 0.12);

    // Layer 4d: 5 Gill Arches (#38bdf8) + Pulsing 2-Chambered Heart (#ff3b5c) + Aorta + Spiral Stomach (#4ade80)
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5 * px;
    for (let g = 0; g < 5; g++) {
      const gx = 0.11 - g * 0.018;
      ctx.beginPath();
      ctx.arc(gx, 0.002, 0.016, -0.8, 0.8);
      ctx.stroke();
    }

    // Dorsal Aorta connecting Heart -> Brain & Spine
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.84)';
    ctx.lineWidth = 1.9 * px;
    ctx.beginPath();
    ctx.moveTo(0.205, -0.018 - archLift * 0.42);
    ctx.lineTo(0.06, 0.006);
    ctx.lineTo(-0.24, 0.004);
    ctx.stroke();

    // Iconic Heart silhouette
    ctx.save();
    ctx.translate(0.065, 0.008);
    ctx.scale(heartPulse, heartPulse);
    rctx.drawGlowSprite(ctx, 0, 0, 0.032, 0.032, 'heart_glow_rose', 255, 59, 92, 0.45);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.moveTo(0, 0.014);
    ctx.bezierCurveTo(-0.018, 0.002, -0.02, -0.014, -0.006, -0.014);
    ctx.bezierCurveTo(0, -0.014, 0, -0.006, 0, -0.006);
    ctx.bezierCurveTo(0, -0.006, 0, -0.014, 0.006, -0.014);
    ctx.bezierCurveTo(0.02, -0.014, 0.018, 0.002, 0, 0.014);
    ctx.fill();
    ctx.restore();

    // Spiral-valve stomach behind heart
    ctx.save();
    ctx.fillStyle = `rgba(74, 222, 128, ${0.18 + ep.stomachFill * 0.62})`;
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.6 * px;
    ctx.beginPath();
    ctx.ellipse(-0.045, 0.012, 0.048, 0.024, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore(); // end X-Ray stack
  }

  // Hover highlight halo for Lorenzini / Electric Organs
  if (hoveredFeature === 'electric_ray_organs' && xa <= 0.05) {
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
    ctx.lineWidth = 2.0 * px;
    ctx.beginPath();
    ctx.ellipse(0.14, -0.035 - archLift * 0.55, 0.095, 0.042, -0.14, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore(); // end ray local transform

  // 6. Explosive Ambush Sand Plume when ray bursts clear of seabed
  if (ep.sandBurst > 0.02) {
    ctx.save();
    for (const sp of RAY_SAND_PARTICLES) {
      const r = L * (0.14 + sp.dist * 0.36 * ep.sandBurst);
      const sx = rx + 0.08 * L + Math.cos(sp.angle) * r;
      const sy = floorY - Math.abs(Math.sin(sp.angle)) * r * 0.55;
      ctx.fillStyle = `rgba(218, 184, 126, ${(1 - ep.sandBurst * 0.6) * 0.78})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sp.size * (1 + ep.sandBurst * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 7. 200-Volt Seawater Dipole Field (Ventral − → Dorsal +) & Crackling Arcs
  if (ep.dipoleAlpha > 0.02 || hoveredFeature === 'electric_ray_dipole') {
    const da = Math.max(ep.dipoleAlpha, hoveredFeature === 'electric_ray_dipole' ? 0.55 : 0);
    ctx.save();
    const dipX = rx + 0.14 * L;
    const dipY = ry - 0.015 * L;
    const loopCount = 4;
    for (let i = 1; i <= loopCount; i++) {
      const rxLoop = L * (0.12 + i * 0.085);
      const ryLoop = L * (0.08 + i * 0.068);
      ctx.strokeStyle =
        i % 2 === 0
          ? `rgba(253, 224, 71, ${da * (0.85 - i * 0.14)})`
          : `rgba(56, 232, 255, ${da * (0.85 - i * 0.14)})`;
      ctx.lineWidth = (2.4 - i * 0.35);
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -time * 42 * (i % 2 === 0 ? 1 : -1);
      ctx.beginPath();
      ctx.ellipse(dipX, dipY, rxLoop, ryLoop, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Crackling lightning arcs toward the stunned mullet
    if (ep.dipoleAlpha > 0.25) {
      ctx.strokeStyle = `rgba(254, 249, 195, ${ep.dipoleAlpha * 0.92})`;
      ctx.lineWidth = 2.0;
      for (let b = 0; b < 3; b++) {
        ctx.beginPath();
        ctx.moveTo(dipX + (b - 1) * 14, dipY - 8);
        const midX = (dipX + layout.mulletX) * 0.5 + Math.sin(time * 37 + b * 2.1) * 14;
        const midY = (dipY + layout.mulletY) * 0.5 + Math.cos(time * 43 + b * 1.7) * 12;
        ctx.lineTo(midX, midY);
        ctx.lineTo(layout.mulletX, layout.mulletY);
        ctx.stroke();
      }
    }

    // Polarity signs (+ dorsal / - ventral)
    ctx.font = '800 12px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(253, 224, 71, ${da})`;
    ctx.fillText('+', dipX, dipY - L * 0.14);
    ctx.fillStyle = `rgba(56, 232, 255, ${da})`;
    ctx.fillText('−', dipX, dipY + L * 0.15);
    ctx.restore();
  }
  endHeroInspect(ctx, rayInspect);

  // 8. Red Mullet Prey (Mullus barbatus) — swims, gets stunned rigid, swallowed whole in Ch 4
  if (ep.mulletSwallowed < 0.96) {
    ctx.save();
    const stunJitterX = ep.mulletStunned > 0.3 && ep.voltageV > 30 ? Math.sin(time * 60) * 2.5 : 0;
    const stunJitterY = ep.mulletStunned > 0.3 && ep.voltageV > 30 ? Math.cos(time * 54) * 2.0 : 0;
    ctx.globalAlpha = 1 - ep.mulletSwallowed;
    ctx.translate(layout.mulletX + stunJitterX, layout.mulletY + stunJitterY);
    ctx.rotate(ep.mulletStunned * 0.22);
    const mScale = L * 0.135;
    const mTail = Math.sin(time * 7.5) * 0.22 * (1 - ep.mulletStunned * 0.9);

    // Coral-crimson dorsal / silver-rose flank body (facing left toward ray)
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.ellipse(0, 0, mScale, mScale * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.ellipse(0, mScale * 0.08, mScale * 0.88, mScale * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Golden lateral stripe
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-mScale * 0.68, -mScale * 0.02);
    ctx.lineTo(mScale * 0.65, -mScale * 0.02);
    ctx.stroke();

    // Forked caudal tail
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(mScale * 0.86, 0);
    ctx.lineTo(mScale * 1.24, -mScale * 0.3 + mTail * mScale);
    ctx.lineTo(mScale * 1.1, mTail * mScale * 0.4);
    ctx.lineTo(mScale * 1.24, mScale * 0.3 + mTail * mScale);
    ctx.closePath();
    ctx.fill();

    // Twin sand-sifting chin barbels
    const barbelWag = Math.sin(time * 9) * 3 * (1 - ep.mulletStunned);
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-mScale * 0.82, mScale * 0.18);
    ctx.quadraticCurveTo(-mScale * 0.92, mScale * 0.42 + barbelWag, -mScale * 0.78, mScale * 0.52 + barbelWag);
    ctx.stroke();

    // Eye (X-ed/wide when stunned)
    ctx.fillStyle = ep.mulletStunned > 0.5 ? '#fde047' : '#0f172a';
    ctx.beginPath();
    ctx.arc(-mScale * 0.56, -mScale * 0.08, mScale * 0.095, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 9. Ch 4 Mediterranean Rainbow Wrasse Cameo (Coris julis)
  if (ep.wrasseActive) {
    ctx.save();
    const wx = w * ep.wrasseX;
    const wy = h * ep.wrasseY;
    const wL = L * 0.24;
    const wag = Math.sin(time * 6.0) * 0.16;
    ctx.translate(wx, wy);
    ctx.scale(ep.wrasseDir < 0 ? 1 : -1, 1);

    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.ellipse(0, 0, wL * 0.52, wL * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-wL * 0.38, 0);
    ctx.lineTo(wL * 0.36, 0);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(wL * 0.48, 0);
    ctx.lineTo(wL * 0.68, -wL * 0.14 + wag * wL);
    ctx.lineTo(wL * 0.68, wL * 0.14 + wag * wL);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(-wL * 0.32, -wL * 0.03, wL * 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore(); // end camera zoom wrapper

  // Layer 5: Upright Museum-Diagram Organ Pills (Tier 4 card passed as a rect exclusion)
  if (xa > 0.08) {
    const cosP = Math.cos(ep.pitchRad);
    const sinP = Math.sin(ep.pitchRad);
    const toScreen = (lx: number, ly: number) => ({
      x: rx + (lx * cosP - ly * sinP) * L,
      y: ry + (lx * sinP + ly * cosP) * L,
    });
    const lorWorld = toScreen(0.33, -0.01);
    const orgWorld = toScreen(0.14, -0.035 - archLift * 0.55);
    const brainWorld = toScreen(0.215, -0.02 - archLift * 0.48);
    const heartWorld = toScreen(0.065, 0.008);
    const stomWorld = toScreen(-0.045, 0.012);

    const pills: XrayOrganPillInput[] = [
      {
        organ: lorWorld,
        slot: { x: lorWorld.x + 56, y: lorWorld.y - 68 },
        color: '#38e8ff',
        text: `Lorenzini • ${ep.preyBioMicroV.toFixed(1)} µV`,
      },
      {
        organ: orgWorld,
        slot: { x: orgWorld.x - 16, y: orgWorld.y - 102 },
        color: '#fde047',
        text:
          ep.voltageV > 40
            ? `Electric Organs • ${Math.round(ep.voltageV)} V`
            : `Electric Organs • ${Math.round(ep.chargePct)}%`,
      },
      {
        organ: brainWorld,
        slot: { x: brainWorld.x + 62, y: brainWorld.y - 116 },
        color: '#f472b6',
        text: 'Brain • Fatty Insulated',
      },
      {
        organ: heartWorld,
        slot: { x: heartWorld.x - 68, y: heartWorld.y - 66 },
        color: '#ff5c7c',
        text: `♥ ${Math.round(ep.bpm)} bpm • 5 Gill Arches`,
      },
      {
        organ: stomWorld,
        slot: { x: stomWorld.x - 84, y: stomWorld.y + 52 },
        color: '#4ade80',
        text: `Stomach • ${Math.round(ep.stomachFill * 100)}%`,
      },
    ];
    drawXrayOrganPills(ctx, rctx, pills, w, h, xa, { exclusions: [electricRayTelemetryCardRect(w, h)], onHero: true });
  }

  // Subtle radial vignette during 25x Slow-Mo Instant Replay
  if (ep.replayActive && ep.bulletBlend > 0.02) {
    ctx.save();
    const vg = ctx.createRadialGradient(
      w * 0.46,
      h * 0.56,
      Math.min(w, h) * 0.24,
      w * 0.46,
      h * 0.56,
      Math.max(w, h) * 0.72
    );
    vg.addColorStop(0, 'rgba(3, 14, 28, 0)');
    vg.addColorStop(1, `rgba(2, 10, 22, ${0.38 * ep.bulletBlend})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Translucent cyan Rewind flash during Beat 3b
  if (ep.rewindFlash > 0.01) {
    ctx.fillStyle = `rgba(214, 244, 255, ${ep.rewindFlash * 0.24})`;
    ctx.fillRect(0, 0, w, h);
  }

  // Top-center Documentary Replay Pill (high-speed-replay-spec.md + canvas-callouts-spec.md)
  const replayCenterX = Math.min(w * 0.48, w - 180 - 140);
  if (ep.chapter === 2 && ep.ch3Beat === 'rewind') {
    ctx.save();
    ctx.font = '800 11.5px Outfit, Nunito, sans-serif';
    const label = '↺  REWINDING 200 V STRIKE…';
    const pillW = Math.max(210, ctx.measureText(label).width + 28);
    const pillH = 26;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = 94;
    ctx.fillStyle = 'rgba(6, 20, 38, 0.88)';
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.85)';
    ctx.lineWidth = 1.4;
    rctx.roundRect(ctx, pillX, pillY, pillW, pillH, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#cffafe';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + pillW * 0.5, pillY + pillH * 0.5 + 0.5);
    ctx.restore();
  } else if (ep.replayActive) {
    ctx.save();
    ctx.font = '800 11.5px Outfit, Nunito, sans-serif';
    const label = `↺  SLOW-MO REPLAY • 25× SLOWER  (${ep.strikeMs.toFixed(0)} ms)`;
    const pillW = Math.max(280, ctx.measureText(label).width + 38);
    const pillH = 28;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = 94;
    ctx.fillStyle = 'rgba(6, 20, 38, 0.88)';
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.88)';
    ctx.lineWidth = 1.4;
    rctx.roundRect(ctx, pillX, pillY, pillW, pillH, 14);
    ctx.fill();
    ctx.stroke();

    const pulse = 0.55 + 0.45 * Math.sin(time * 5.2);
    ctx.fillStyle = `rgba(253, 224, 71, ${pulse})`;
    ctx.beginPath();
    ctx.arc(pillX + 16, pillY + pillH * 0.5, 4.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + pillW * 0.5 + 7, pillY + pillH * 0.5 + 0.5);
    ctx.restore();
  }

  // Tier 3 Transient Kinetic Story-Beat Badges (stacked cleanly at y >= 138 under replay pill)
  if (ep.chapter === 2 && ep.ch3Beat === 'real_speed' && storyT >= 48.75 && storyT < 51.45) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      replayCenterX,
      108,
      '1.0× REAL SPEED • 200 V AMBUSH!',
      '#38e8ff',
      w,
      h
    );
  } else if (ep.replayActive && ep.voltageV > 100) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      replayCenterX,
      138,
      '200 V • 200 Hz TETANIC VOLLEY',
      '#fde047',
      w,
      h
    );
  } else if (ep.replayActive && ep.nerveWave > 0.2 && ep.strikeU < 0.25) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      replayCenterX,
      138,
      'SYNC ELECTRIC LOBE COMMAND',
      '#f472b6',
      w,
      h
    );
  } else if (ep.lorenziniGlow > 0.65 && storyT >= 11 && storyT < 22) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      layout.mulletX,
      layout.mulletY - 58,
      '15 µV PREY HEARTBEAT LOCKED',
      '#38e8ff',
      w,
      h
    );
  }

  // Tier 4 Persistent Right-Edge Bioelectric Oscilloscope Card
  drawElectricRayTelemetryCard(ctx, rctx, ep, time, w, h);
}

// ============================================================================
// Episode 19: Scalloped Hammerhead — "The Breath-Holding Shark"
// ============================================================================

/** Screen rect of the Hammerhead Thermos card (Tier 4), or `null` when the viewport hides it. */
export function hammerheadTelemetryCardRect(w: number, h: number): HudRect | null {
  if (w < 540 || h < 420) return null;
  const cw = 144;
  const chH = 228;
  return { x: w - cw - 14, y: Math.max(72, Math.min(h - chH - 142, Math.max(296, h * 0.44))), w: cw, h: chH };
}

/** Screen rect of the Hammerhead top-down dorsal inset (Tier 4), or `null` when hidden. */
export function hammerheadTopDownInsetRect(w: number, h: number): HudRect | null {
  if (w < 700 || h < 620) return null;
  const cw = 138;
  const chH = 178;
  return { x: w - 144 - 14 - 8 - cw, y: Math.max(72, Math.min(h - chH - 142, Math.max(296, h * 0.44))), w: cw, h: chH };
}

function drawHammerheadTelemetryCard(
  ctx: CanvasRenderingContext2D,
  ep: HammerheadBreathHoldState,
  w: number,
  h: number
): void {
  const rect = hammerheadTelemetryCardRect(w, h);
  if (!rect) return;
  const { x, y, w: cw, h: chH } = rect;
  const isSealed = ep.gillOpenAmount < 0.35;
  const isChill = ep.chillDip > 0.25;

  ctx.save();
  ctx.fillStyle = 'rgba(4, 12, 28, 0.82)';
  ctx.strokeStyle = 'rgba(138, 232, 255, 0.32)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, cw, chH, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#8ae8ff';
  ctx.font = '800 10px Outfit, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('THERMAL THERMOS', x + 12, y + 20);

  const dTNum = ep.coreTempC - ep.waterTempC;
  const dT = `${dTNum >= 0 ? '+' : ''}${dTNum.toFixed(1)}`;
  ctx.font = '800 13px Nunito, sans-serif';
  ctx.fillStyle = isChill ? '#7dd3fc' : '#fb7185';
  ctx.fillText(`Core  ${ep.coreTempC.toFixed(1)}°C`, x + 12, y + 42);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(`Water ${ep.waterTempC.toFixed(1)}°C`, x + 12, y + 60);
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 11px Nunito, sans-serif';
  ctx.fillText(`ΔT ${dT}°C · ${Math.round(ep.depthM)} m`, x + 12, y + 79);

  // Gill state badge
  const gillText = isSealed ? 'GILLS: SEALED' : isChill ? 'GILLS: OPEN (CHILL)' : 'GILLS: OPEN';
  const gillCol = isSealed ? '#ffd166' : isChill ? '#38bdf8' : '#fb7185';
  ctx.fillStyle = isSealed
    ? 'rgba(255, 209, 102, 0.16)'
    : isChill
      ? 'rgba(56, 189, 248, 0.20)'
      : 'rgba(251, 113, 133, 0.18)';
  ctx.strokeStyle = gillCol;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 12, y + 90, cw - 24, 22, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8fbff';
  ctx.font = '800 10px Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(gillText, x + cw / 2, y + 104.5);

  // O2 reserve bar
  ctx.textAlign = 'left';
  ctx.fillStyle = '#bae6fd';
  ctx.font = '700 10px Nunito, sans-serif';
  ctx.fillText(`O₂ Reserve · ${Math.round(ep.oxygenPct)}%`, x + 12, y + 130);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.roundRect(x + 12, y + 136, cw - 24, 8, 4);
  ctx.fill();
  ctx.fillStyle = ep.oxygenPct < 30 ? '#fb7185' : '#38e8ff';
  ctx.beginPath();
  ctx.roundRect(x + 12, y + 136, (cw - 24) * Math.max(0.03, ep.oxygenPct / 100), 8, 4);
  ctx.fill();

  // Mini Core-Temp Sparkline (flat warm hold + 290 m ascent chill dip)
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 9.5px Nunito, sans-serif';
  ctx.fillText('CORE TEMP PROFILE', x + 12, y + 162);
  const gx = x + 12;
  const gy = y + 170;
  const gw = cw - 24;
  const gh = 42;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.strokeRect(gx, gy, gw, gh);

  const sparkSamples = 25;
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < sparkSamples; i++) {
    const px = i / (sparkSamples - 1);
    const sampleT = px * HAMMERHEAD_DURATION_SEC;
    const sampleCore = evaluateHammerheadState(sampleT).coreTempC;
    const py = 1 - Math.max(0, Math.min(1, (sampleCore - 21.0) / 6.0));
    if (i === 0) ctx.moveTo(gx + px * gw, gy + py * gh);
    else ctx.lineTo(gx + px * gw, gy + py * gh);
  }
  ctx.stroke();

  const storyFrac = Math.max(0, Math.min(1, getEpisodeStoryTime(ep) / HAMMERHEAD_DURATION_SEC));
  const markerY = 1 - Math.max(0, Math.min(1, (ep.coreTempC - 21.0) / 6.0));
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(gx + storyFrac * gw, gy + markerY * gh, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHammerheadTopDownInset(
  ctx: CanvasRenderingContext2D,
  ep: HammerheadBreathHoldState,
  time: number,
  xrayAlpha: number,
  w: number,
  h: number
): void {
  const baseAlpha = ctx.globalAlpha; // callers fade insets during the 2× Inspect Zoom
  const rect = hammerheadTopDownInsetRect(w, h);
  if (!rect) return;
  const { x, y, w: cw, h: chH } = rect;
  const sway = Math.sin(time * 2.8) * 0.045;
  const isSealed = ep.gillOpenAmount < 0.35;
  const isChill = ep.chillDip > 0.25;

  ctx.save();
  ctx.fillStyle = 'rgba(4, 12, 28, 0.82)';
  ctx.strokeStyle = 'rgba(138, 232, 255, 0.32)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, cw, chH, 14);
  ctx.fill();
  ctx.stroke();
  ctx.clip();

  ctx.fillStyle = '#8ae8ff';
  ctx.font = '800 9.5px Outfit, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TOP-DOWN DORSAL SYNC', x + 10, y + 18);

  const scx = x + cw * 0.5;
  const scy = y + 96;
  const L = 76;
  ctx.translate(scx, scy);
  ctx.rotate(-Math.PI / 2 + ep.yawSweepRad * 1.4);

  const traceDorsal = (): void => {
    ctx.beginPath();
    ctx.moveTo(L * 0.42, -L * 0.25);
    ctx.quadraticCurveTo(L * 0.46, -L * 0.12, L * 0.44, 0);
    ctx.quadraticCurveTo(L * 0.46, L * 0.12, L * 0.42, L * 0.25);
    ctx.lineTo(L * 0.33, L * 0.23);
    ctx.quadraticCurveTo(L * 0.32, L * 0.09, L * 0.24, L * 0.08);
    ctx.lineTo(L * 0.08, L * 0.24);
    ctx.lineTo(-L * 0.02, L * 0.07);
    ctx.lineTo(-L * 0.46, sway * L * 0.5 + L * 0.02);
    ctx.lineTo(-L * 0.58, sway * L * 0.7);
    ctx.lineTo(-L * 0.46, sway * L * 0.5 - L * 0.02);
    ctx.lineTo(-L * 0.02, -L * 0.07);
    ctx.lineTo(L * 0.08, -L * 0.24);
    ctx.lineTo(L * 0.24, -L * 0.08);
    ctx.quadraticCurveTo(L * 0.32, -L * 0.09, L * 0.33, -L * 0.23);
    ctx.closePath();
  };

  // ~42 deg forward binocular cone & <1 m electro-lock in Ch 3
  if (ep.squidBiolum > 0.05) {
    ctx.save();
    ctx.globalAlpha = baseAlpha * ep.squidBiolum;
    ctx.fillStyle = 'rgba(56, 232, 255, 0.12)';
    ctx.beginPath();
    ctx.moveTo(L * 0.42, 0);
    ctx.arc(L * 0.42, 0, 56, -0.37, 0.37);
    ctx.closePath();
    ctx.fill();

    if (ep.electroSweepAmp > 0.05) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([3, 3]);
      for (let r = 1; r <= 2; r++) {
        ctx.beginPath();
        ctx.arc(L * 0.44, 0, 12 * r, -0.8, 0.8);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    if (ep.squidCaptured < 0.85) {
      ctx.fillStyle = '#c4b5fd';
      ctx.beginPath();
      ctx.arc(L * 0.65, Math.sin(time * 2.5) * 6, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.globalAlpha = baseAlpha * (1 - xrayAlpha * 0.74);
  traceDorsal();
  ctx.fillStyle = '#627374';
  ctx.fill();
  ctx.fillStyle = '#09131c';
  ctx.beginPath();
  ctx.arc(L * 0.39, -L * 0.22, 2, 0, Math.PI * 2);
  ctx.arc(L * 0.39, L * 0.22, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (xrayAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = baseAlpha * xrayAlpha;
    traceDorsal();
    ctx.fillStyle = 'rgba(72, 124, 166, 0.24)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // T-bar cartilage + spine
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.58)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(L * 0.39, -L * 0.20);
    ctx.lineTo(L * 0.39, L * 0.20);
    ctx.moveTo(L * 0.39, 0);
    ctx.lineTo(-L * 0.48, sway * L * 0.5);
    ctx.stroke();

    // Bilateral 5-gill banks (left & right simultaneously)
    ctx.strokeStyle = isSealed ? '#ffd166' : isChill ? '#38bdf8' : '#fb7185';
    ctx.lineWidth = 1.6;
    for (let g = 0; g < 5; g++) {
      const gx = L * (0.21 - g * 0.02);
      ctx.beginPath();
      ctx.moveTo(gx, -L * 0.075);
      ctx.lineTo(gx - 2, -L * 0.045);
      ctx.moveTo(gx, L * 0.075);
      ctx.lineTo(gx - 2, L * 0.045);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

export function drawHammerheadBreathHoldEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: HammerheadBreathHoldState,
  w: number,
  h: number,
  time: number,
  xrayAlpha: number,
  hoveredFeature: string | null
): void {
  const layout = computeHammerheadActorScreenCoords(ep, w, h);
  const L = layout.L;
  const sway = Math.sin(time * 2.8) * 0.04;
  const depthFrac = Math.max(0, Math.min(1, (ep.depthM - 18) / 782));
  const isSealed = ep.gillOpenAmount < 0.35;
  const isChill = ep.chillDip > 0.25;

  // 1. Smooth continuous depth-responsive Oahu Seamount -> Abyssal Midnight ocean gradient
  const lerpRgb = (
    a: readonly [number, number, number],
    b: readonly [number, number, number],
    t: number
  ): string => {
    const u = Math.max(0, Math.min(1, t));
    return `rgb(${Math.round(a[0] + (b[0] - a[0]) * u)}, ${Math.round(a[1] + (b[1] - a[1]) * u)}, ${Math.round(a[2] + (b[2] - a[2]) * u)})`;
  };
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  if (depthFrac < 0.45) {
    const t = depthFrac / 0.45;
    bg.addColorStop(0, lerpRgb([14, 107, 138], [7, 42, 74], t));
    bg.addColorStop(0.55, lerpRgb([7, 60, 88], [3, 21, 42], t));
    bg.addColorStop(1, lerpRgb([4, 29, 49], [2, 9, 22], t));
  } else {
    const t = (depthFrac - 0.45) / 0.55;
    bg.addColorStop(0, lerpRgb([7, 42, 74], [2, 9, 22], t));
    bg.addColorStop(0.55, lerpRgb([3, 21, 42], [2, 7, 18], t));
    bg.addColorStop(1, lerpRgb([2, 9, 22], [1, 4, 11], t));
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Sunlit shafts + seamount school (Ch 1 & Ch 4 surface, time-driven)
  if (ep.schoolAlpha > 0.02 || depthFrac < 0.18) {
    const alpha = Math.max(ep.schoolAlpha, Math.max(0, 1 - depthFrac / 0.18));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(255, 224, 150, 0.07)';
    for (let i = 0; i < 4; i++) {
      const shift = Math.sin(time * 0.4 + i) * 14;
      ctx.beginPath();
      ctx.moveTo(w * (0.10 + i * 0.18) + shift, 0);
      ctx.lineTo(w * (0.17 + i * 0.18) + shift, 0);
      ctx.lineTo(w * (0.29 + i * 0.18) + shift, h * 0.75);
      ctx.lineTo(w * (0.19 + i * 0.18) + shift, h * 0.75);
      ctx.fill();
    }
    // Compact far-left Oahu volcanic island-slope drop-off (Ch 1 shelf -> glides & fades on Ch 2 descent)
    const cliffAlpha = Math.max(0, Math.min(1, 1 - Math.max(0, ep.depthM - 35) / 145));
    if (cliffAlpha > 0.02) {
      const cliffW = Math.min(w * 0.20, 220);
      const cliffTopY = h * 0.34 - Math.max(0, ep.depthM - 15) * 1.4;
      ctx.save();
      ctx.globalAlpha = cliffAlpha;
      ctx.fillStyle = '#0a2538';
      ctx.beginPath();
      ctx.moveTo(0, cliffTopY);
      ctx.lineTo(cliffW * 0.56, cliffTopY + 10);
      ctx.lineTo(cliffW * 0.64, cliffTopY + h * 0.20);
      ctx.lineTo(cliffW * 0.80, cliffTopY + h * 0.22);
      ctx.lineTo(cliffW * 0.86, cliffTopY + h * 0.42);
      ctx.lineTo(cliffW * 0.96, cliffTopY + h * 0.45);
      ctx.lineTo(cliffW * 1.05, h + 12);
      ctx.lineTo(0, h + 12);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(21, 60, 86, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, cliffTopY);
      ctx.lineTo(cliffW * 0.56, cliffTopY + 10);
      ctx.lineTo(cliffW * 0.64, cliffTopY + h * 0.20);
      ctx.lineTo(cliffW * 0.80, cliffTopY + h * 0.22);
      ctx.lineTo(cliffW * 0.86, cliffTopY + h * 0.42);
      ctx.lineTo(cliffW * 0.96, cliffTopY + h * 0.45);
      ctx.lineTo(cliffW * 1.05, h + 12);
      ctx.stroke();
      ctx.restore();
    }

    if (ep.schoolAlpha > 0.04) {
      ctx.fillStyle = `rgba(8, 28, 44, ${0.46 * ep.schoolAlpha})`;
      for (let s = 0; s < 5; s++) {
        const sx = ((w * (0.20 + s * 0.14) + time * 18) % (w + 120)) - 60;
        const sy = h * (0.19 + (s % 3) * 0.06);
        const sc = 0.72 + (s % 3) * 0.18;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(sc, sc);
        ctx.beginPath();
        // Scalloped hammerhead school silhouette (cephalofoil + dorsal + forked tail)
        ctx.moveTo(28, 0);
        ctx.quadraticCurveTo(30, -3.5, 22, -4.5);
        ctx.quadraticCurveTo(10, -7, 4, -5.5);
        ctx.lineTo(0, -15);
        ctx.lineTo(-5, -5);
        ctx.lineTo(-22, -2);
        ctx.lineTo(-32, -13);
        ctx.lineTo(-27, 0);
        ctx.lineTo(-30, 7);
        ctx.lineTo(-22, 2);
        ctx.quadraticCurveTo(-4, 5.5, 14, 5);
        ctx.lineTo(10, 10);
        ctx.lineTo(18, 4.5);
        ctx.quadraticCurveTo(26, 3.5, 28, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // Depth-coupled thermocline shimmer ribbon (scrolls past as shark crosses 100..240 m)
  if (ep.thermoclineAlpha > 0.02) {
    const thermoBaseY = h * 0.5 + (160 - ep.depthM) * 3.5;
    ctx.save();
    ctx.strokeStyle = `rgba(56, 224, 255, ${0.32 * ep.thermoclineAlpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 24) {
      const y = thermoBaseY + Math.sin(x * 0.015 + time * 2) * 8;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Depth-coupled water-column parallax: scrolling depth bands, multi-plane marine snow, and vertical flow streaks
  const pxPerM = 4.2;
  const pitchSin = Math.sin(ep.pitchRad);
  const verticalIntensity = Math.min(1, Math.abs(pitchSin) / 0.45);

  // Subtle horizontal depth-band markers every 80 m so vertical travel is unmistakable
  ctx.save();
  ctx.strokeStyle = `rgba(125, 211, 252, ${0.04 + verticalIntensity * 0.04})`;
  ctx.lineWidth = 1;
  const bandSpacingPx = 80 * pxPerM;
  const bandOffset = ((-ep.depthM * pxPerM) % bandSpacingPx + bandSpacingPx) % bandSpacingPx;
  for (let by = bandOffset; by < h; by += bandSpacingPx) {
    ctx.beginPath();
    ctx.moveTo(0, by);
    ctx.lineTo(w * 0.82, by);
    ctx.stroke();
  }
  ctx.restore();

  // Multi-plane marine snow coupled to ep.depthM (rushes up on dive, down on ascent)
  const planeSpeeds = [0.35, 0.78, 1.35] as const;
  for (let i = 0; i < 72; i++) {
    const plane = i % 3;
    const speedY = planeSpeeds[plane];
    const mx = ((i * 97 + time * (8 + (i % 5) * 3) + Math.sin(time * 0.6 + i) * 6) % w + w) % w;
    const my =
      ((i * 67 - ep.depthM * pxPerM * speedY - time * (4 + (i % 4) * 1.5)) % h + h) % h;
    const r = (1.0 + (i % 2) * 0.6) * (0.75 + plane * 0.25);
    const alpha = (0.12 + plane * 0.08) * (1 - depthFrac * 0.25);
    ctx.fillStyle = `rgba(186, 230, 253, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Vertical water-column flow streaks during steep dive / ascent (C0-scaled by pitchSin)
  if (verticalIntensity > 0.15) {
    const streakLen = 18 + verticalIntensity * 28;
    const streakAlpha = (verticalIntensity - 0.15) * 0.16;
    ctx.save();
    ctx.strokeStyle = `rgba(148, 226, 255, ${streakAlpha.toFixed(3)})`;
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 22; i++) {
      const sx = ((i * 137 + 43) % Math.max(200, w - 160));
      const sy = ((i * 89 - ep.depthM * pxPerM * 1.65) % h + h) % h;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy + (pitchSin > 0 ? streakLen : -streakLen));
      ctx.stroke();
    }
    ctx.restore();
  }

  const sharkCy = layout.sharkY + Math.sin(time * 1.4) * 6;
  const sharkAngle = ep.pitchRad + sway * 0.3;
  const cosS = Math.cos(sharkAngle);
  const sinS = Math.sin(sharkAngle);
  const mouthLocalX = L * 0.38;
  const mouthLocalY = L * 0.038;
  const mouthX = layout.sharkX + mouthLocalX * cosS - mouthLocalY * sinS;
  const mouthY = sharkCy + mouthLocalX * sinS + mouthLocalY * cosS;
  const storyT = getEpisodeStoryTime(ep);
  const capU = ep.chapter === 2 ? Math.max(0, Math.min(1, ep.squidCaptured)) : 0;
  const biteOpen =
    capU > 0.03 && capU < 0.92
      ? Math.sin(Math.min(1, capU * 1.12) * Math.PI)
      : 0;

  // Ch 3 Deep-Sea Jewel Squid (Histioteuthis) — pulled into the shark's mouth on capture
  if (ep.squidBiolum > 0.02 && capU < 0.98) {
    const hoverX = layout.squidX + Math.sin(time * 2.2) * 8 * (1 - capU);
    const hoverY = layout.squidY + Math.cos(time * 2.6) * 6 * (1 - capU);
    const pull = capU * (0.4 + 0.6 * capU);
    const qx = hoverX + (mouthX - hoverX) * pull;
    const qy = hoverY + (mouthY - hoverY) * pull;
    const squidScale = 1 - 0.62 * pull;
    const swallowFade = 1 - Math.max(0, (capU - 0.78) / 0.22);
    const pulse = 0.5 + 0.5 * Math.sin(time * 5);
    ctx.save();
    ctx.globalAlpha = ep.squidBiolum * swallowFade;
    ctx.translate(qx, qy);
    ctx.rotate(capU * 0.22);
    ctx.scale(squidScale, squidScale);

    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 44);
    glow.addColorStop(0, `rgba(92, 225, 255, ${0.42 + pulse * 0.25})`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c4b5fd';
    ctx.beginPath();
    ctx.ellipse(0, 0, 19, 8.5, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.5;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(15, k * 2.5);
      ctx.lineTo(36, k * 5 + Math.sin(time * 6 + k) * 3);
      ctx.stroke();
    }
    ctx.restore();

    if (hoveredFeature === 'hammerhead_squid' && capU < 0.2) {
      ctx.save();
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(qx, qy, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 2. Hero Scalloped Hammerhead — True Side Profile (2× X-Ray Inspect Zoom through its hover rings)
  const hammerheadInspect = beginHeroInspect(ctx, rctx);
  ctx.save();
  ctx.translate(layout.sharkX, sharkCy);
  ctx.rotate(sharkAngle);

  const traceBody = (): void => {
    ctx.beginPath();
    ctx.moveTo(L * 0.47, -L * 0.012);
    ctx.quadraticCurveTo(L * 0.48, -L * 0.036, L * 0.37, -L * 0.052);
    ctx.quadraticCurveTo(L * 0.18, -L * 0.125, -L * 0.10, -L * 0.08);
    ctx.lineTo(-L * 0.46, -L * 0.02 + sway * L * 0.5);
    ctx.lineTo(-L * 0.62, -L * 0.20 + sway * L * 0.7);
    ctx.lineTo(-L * 0.52, sway * L * 0.5);
    ctx.lineTo(-L * 0.58, L * 0.11 + sway * L * 0.6);
    ctx.lineTo(-L * 0.46, L * 0.03 + sway * L * 0.5);
    ctx.quadraticCurveTo(-L * 0.08, L * 0.10, L * 0.24, L * 0.095);
    ctx.quadraticCurveTo(L * 0.35, L * 0.075, L * 0.39, L * 0.038);
    ctx.quadraticCurveTo(L * 0.46, L * 0.030, L * 0.47, -L * 0.012);
    ctx.closePath();
  };

  // Layer 1: Natural coat (fades 1 - 0.74 * xrayAlpha)
  ctx.save();
  ctx.globalAlpha = 1 - xrayAlpha * 0.74;
  // Tall falcate first dorsal fin
  ctx.fillStyle = '#536260';
  ctx.beginPath();
  ctx.moveTo(L * 0.04, -L * 0.09);
  ctx.quadraticCurveTo(-L * 0.02, -L * 0.30, -L * 0.11, -L * 0.26);
  ctx.quadraticCurveTo(-L * 0.07, -L * 0.14, -L * 0.12, -L * 0.08);
  ctx.closePath();
  ctx.fill();
  // Pectoral fin
  ctx.fillStyle = '#627374';
  ctx.beginPath();
  ctx.moveTo(L * 0.12, L * 0.06);
  ctx.lineTo(-L * 0.04, L * 0.22);
  ctx.lineTo(-L * 0.08, L * 0.07);
  ctx.closePath();
  ctx.fill();

  const bodyGrad = ctx.createLinearGradient(0, -L * 0.12, 0, L * 0.12);
  bodyGrad.addColorStop(0, '#5a6b68');
  bodyGrad.addColorStop(0.55, '#7c8e90');
  bodyGrad.addColorStop(1, '#dce6ea');
  traceBody();
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Horizontal cephalofoil edge + near-lobe eye
  ctx.strokeStyle = 'rgba(220, 232, 236, 0.38)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(L * 0.46, -L * 0.004);
  ctx.lineTo(L * 0.34, L * 0.015);
  ctx.stroke();
  ctx.fillStyle = '#09131c';
  ctx.beginPath();
  ctx.arc(L * 0.425, -L * 0.008, 3.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.arc(L * 0.427, -L * 0.010, 1.1, 0, Math.PI * 2);
  ctx.fill();

  // 5 Flank gill slits (open coral vs clamped shut)
  for (let g = 0; g < 5; g++) {
    const gx = L * (0.20 - g * 0.022);
    ctx.strokeStyle = isSealed ? 'rgba(18, 32, 42, 0.85)' : isChill ? '#38bdf8' : '#e11d48';
    ctx.lineWidth = isSealed ? 1.2 : 2.3;
    ctx.beginPath();
    ctx.moveTo(gx, -L * 0.03);
    ctx.lineTo(gx - 2, L * 0.045);
    ctx.stroke();
  }

  // Ventral jaw gape during Ch 3 squid strike
  if (biteOpen > 0.02) {
    const jawDrop = biteOpen * L * 0.036;
    ctx.fillStyle = '#060c14';
    ctx.beginPath();
    ctx.moveTo(L * 0.43, L * 0.028);
    ctx.quadraticCurveTo(L * 0.38, L * 0.032, L * 0.33, L * 0.046);
    ctx.quadraticCurveTo(L * 0.38, L * 0.042 + jawDrop, L * 0.43, L * 0.028);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.restore();

  // 5-Layer Radiographic X-Ray Stack
  if (xrayAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = xrayAlpha;
    // L1: Cyan glass shell + rim (body + falcate dorsal fin + pectoral fin)
    ctx.fillStyle = 'rgba(72, 124, 166, 0.24)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(L * 0.04, -L * 0.09);
    ctx.quadraticCurveTo(-L * 0.02, -L * 0.30, -L * 0.11, -L * 0.26);
    ctx.quadraticCurveTo(-L * 0.07, -L * 0.14, -L * 0.12, -L * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(L * 0.12, L * 0.06);
    ctx.lineTo(-L * 0.04, L * 0.22);
    ctx.lineTo(-L * 0.08, L * 0.07);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    traceBody();
    ctx.fillStyle = 'rgba(72, 124, 166, 0.24)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 1.9;
    ctx.stroke();

    // L2: Low-alpha inner core thermal wash (<= 0.25 alpha)
    const coreGrad = ctx.createRadialGradient(L * 0.04, 0, L * 0.02, L * 0.04, 0, L * 0.24);
    coreGrad.addColorStop(0, isChill ? 'rgba(96, 178, 255, 0.25)' : 'rgba(255, 110, 86, 0.25)');
    coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.ellipse(L * 0.04, 0, L * 0.24, L * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();

    // L3: Articulated cartilaginous spine + chondrocranium/jaw + fin radials
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.60)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 3]);
    ctx.beginPath();
    ctx.moveTo(L * 0.36, -L * 0.01);
    ctx.quadraticCurveTo(0, -L * 0.01, -L * 0.50, sway * L * 0.5);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(L * 0.36, -L * 0.01);
    ctx.lineTo(L * 0.45, -L * 0.012);
    ctx.stroke();
    // Chondrocranium & articulated jaw contour
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.54)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(L * 0.39, -L * 0.004, L * 0.052, L * 0.022, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(L * 0.42, L * 0.022);
    ctx.lineTo(L * 0.34, L * 0.036);
    ctx.stroke();
    // Fin radials (dorsal + pectoral)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.42)';
    ctx.lineWidth = 1.1;
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      ctx.moveTo(L * (0.01 - r * 0.03), -L * 0.09);
      ctx.lineTo(L * (-0.03 - r * 0.025), -L * (0.21 - r * 0.03));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(L * (0.08 - r * 0.035), L * 0.07);
      ctx.lineTo(L * (0.00 - r * 0.02), L * (0.17 - r * 0.02));
      ctx.stroke();
    }

    // L4: Myoglobin red-muscle band, brain, dorsal aorta, iconic beating heart, 5 gill arches, oily liver, ampullae pores
    ctx.fillStyle = isChill ? 'rgba(125, 45, 92, 0.48)' : 'rgba(159, 18, 57, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-L * 0.05, -L * 0.005, L * 0.18, L * 0.024, 0, 0, Math.PI * 2);
    ctx.fill();

    // Brain (#f472b6)
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.ellipse(L * 0.39, -L * 0.006, L * 0.024, L * 0.012, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isChill ? 'rgba(96, 190, 255, 0.85)' : 'rgba(244, 63, 94, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(L * 0.22, L * 0.02);
    ctx.lineTo(-L * 0.18, 0);
    ctx.stroke();

    const hb = 1 + 0.16 * Math.pow(Math.max(0, Math.sin(ep.heartPhase)), 4);
    const hx = L * 0.17;
    const hy = L * 0.035;
    const hs = L * 0.024 * hb;
    ctx.save();
    rctx.drawGlowSprite(ctx, hx, hy, hs * 1.9, hs * 1.9, 'heart_glow_rose', 255, 59, 92, 0.55);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.moveTo(hx, hy + hs * 0.85);
    ctx.bezierCurveTo(hx - hs * 1.35, hy + hs * 0.05, hx - hs * 1.1, hy - hs * 0.95, hx, hy - hs * 0.35);
    ctx.bezierCurveTo(hx + hs * 1.1, hy - hs * 0.95, hx + hs * 1.35, hy + hs * 0.05, hx, hy + hs * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = isSealed ? '#ffd166' : isChill ? '#38bdf8' : '#fb7185';
    ctx.lineWidth = 2.2;
    for (let g = 0; g < 5; g++) {
      const gx = L * (0.21 - g * 0.018);
      ctx.beginPath();
      ctx.moveTo(gx, -L * 0.035);
      ctx.quadraticCurveTo(gx + 3, 0, gx - 2, L * 0.045);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(250, 204, 21, 0.34)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(-L * 0.03, L * 0.03, L * 0.11, L * 0.034, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38e8ff';
    for (let p = 0; p < 5; p++) {
      ctx.beginPath();
      ctx.arc(L * (0.37 + p * 0.022), L * (0.012 - p * 0.004), 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Swallowed jewel squid bolus sliding down the throat in X-Ray mode
    if (storyT >= 67.2 && storyT < 71.8) {
      const swallowU = Math.max(0, Math.min(1, (storyT - 67.2) / 3.2));
      const bolusAlpha = swallowU < 0.15 ? swallowU / 0.15 : 1 - Math.max(0, (storyT - 70.6) / 1.2);
      const bx = L * (0.35 - swallowU * 0.25);
      const by = L * (0.032 - swallowU * 0.008);
      ctx.save();
      ctx.globalAlpha = xrayAlpha * Math.max(0, bolusAlpha) * 0.85;
      ctx.fillStyle = '#c4b5fd';
      ctx.beginPath();
      ctx.ellipse(bx, by, L * 0.024, L * 0.011, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // Close-range (<1 m) electro-sweep field arcs in Ch 3
  if (ep.electroSweepAmp > 0.05 && ep.squidDistM < 1.0) {
    ctx.save();
    ctx.globalAlpha = ep.electroSweepAmp;
    ctx.strokeStyle = xrayAlpha > 0.3 ? 'rgba(250, 204, 21, 0.78)' : 'rgba(56, 232, 255, 0.58)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 4]);
    for (let r = 1; r <= 3; r++) {
      ctx.beginPath();
      ctx.arc(L * 0.47, ep.yawSweepRad * L * 0.14, L * 0.08 * r, -0.65, 0.65);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  // Hover rings for clickable hero targets
  if (hoveredFeature === 'hammerhead_cephalofoil') {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(layout.cephalofoilX, layout.cephalofoilY, Math.max(24, L * 0.11), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (hoveredFeature === 'hammerhead_gills') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(layout.gillX, layout.gillY, Math.max(24, L * 0.11), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (hoveredFeature === 'hammerhead_hero') {
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(layout.sharkX, sharkCy, Math.max(46, L * 0.28), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  endHeroInspect(ctx, hammerheadInspect);

  // Layer 5: Upright Museum-Diagram Organ Pills (HUD-clamped; Tier 4 column passed as rect exclusions)
  if (xrayAlpha > 0.04) {
    const cos = Math.cos(ep.pitchRad);
    const sin = Math.sin(ep.pitchRad);
    const toScr = (lx: number, ly: number): { x: number; y: number } => ({
      x: layout.sharkX + lx * cos - ly * sin,
      y: sharkCy + lx * sin + ly * cos,
    });
    const gOrg = toScr(L * 0.18, -L * 0.02);
    const hOrg = toScr(L * 0.17, L * 0.04);
    const lOrg = toScr(-L * 0.03, L * 0.03);
    const eOrg = toScr(L * 0.43, -L * 0.01);
    const gillLbl = isSealed
      ? 'Gills: SEALED • Thermos'
      : isChill
        ? `Gills: OPEN • ${ep.waterTempC.toFixed(1)}°C Chill!`
        : `Gills: OPEN • ${ep.waterTempC.toFixed(1)}°C`;
    const gillCol = isSealed ? '#ffd166' : isChill ? '#38bdf8' : '#fb7185';
    drawXrayOrganPills(
      ctx,
      rctx,
      [
        { organ: gOrg, slot: { x: gOrg.x - 32, y: gOrg.y - 68 }, text: gillLbl, color: gillCol },
        {
          organ: hOrg,
          slot: { x: hOrg.x + 22, y: hOrg.y + 68 },
          text: `♥ ${ep.bpm} bpm • Core ${ep.coreTempC.toFixed(1)}°C`,
          color: '#ff3b5c',
        },
        { organ: lOrg, slot: { x: lOrg.x - 72, y: lOrg.y + 62 }, text: 'Oily Liver (No Lungs)', color: '#facc15' },
        { organ: eOrg, slot: { x: eOrg.x + 56, y: eOrg.y - 54 }, text: 'Electro-Pores (<1 m)', color: '#38e8ff' },
      ],
      w,
      h,
      xrayAlpha,
      {
        exclusions: [hammerheadTelemetryCardRect(w, h), hammerheadTopDownInsetRect(w, h)].filter(
          (r): r is HudRect => r !== null
        ),
        onHero: true,
      }
    );
  }

  // Tier 3 Transient Kinetic Badges
  const badgeCenterX = Math.min(w * 0.44, (w - (w >= 700 && h >= 620 ? 314 : 168)) * 0.5);
  if (storyT >= 27.5 && storyT < 33.5) {
    drawCuttlefishKineticBadge(ctx, rctx, badgeCenterX, 112, 'GILLS SEALED • THERMOS LOCKED', '#ffd166', w, h);
  } else if (storyT >= 56.0 && storyT < 62.5) {
    drawCuttlefishKineticBadge(ctx, rctx, badgeCenterX, 112, '< 1 m ELECTRO-LOCK', '#38e8ff', w, h);
  } else if (isChill && storyT >= 81.5 && storyT < 87.5) {
    drawCuttlefishKineticBadge(ctx, rctx, badgeCenterX, 112, '290 m ASCENT CHILL: -2.8°C!', '#38bdf8', w, h);
  }

  // Tier 4 Stacked Right-Edge Column (Thermos + Synchronized Top-Down Dorsal Inset)
  drawHammerheadTelemetryCard(ctx, ep, w, h);
  // The top-down inset fades while the hero is magnified (Decision 4).
  const insetFade = 1 - heroInspectT(rctx);
  if (insetFade > 0.02) {
    ctx.save();
    ctx.globalAlpha *= insetFade;
    drawHammerheadTopDownInset(ctx, ep, time, xrayAlpha, w, h);
    ctx.restore();
  }
}

// ============================================================================
// Episode 20: Sailfish — "The Invisible Sword"
// ============================================================================

let _cachedSardineSprite: HTMLCanvasElement | null = null;

function getSailfishSardineSprite(): HTMLCanvasElement | null {
  if (_cachedSardineSprite) return _cachedSardineSprite;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 28;
  const g = c.getContext('2d');
  if (!g) return null;
  g.translate(32, 14);
  const grad = g.createLinearGradient(0, -8, 0, 8);
  grad.addColorStop(0, '#334155');
  grad.addColorStop(0.35, '#94a3b8');
  grad.addColorStop(0.65, '#f8fafc');
  grad.addColorStop(1, '#cbd5e1');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(22, 0);
  g.bezierCurveTo(12, -7, -12, -6, -18, 0);
  g.bezierCurveTo(-12, 6, 12, 7, 22, 0);
  g.fill();
  // Tail fork
  g.fillStyle = '#475569';
  g.beginPath();
  g.moveTo(-17, 0);
  g.lineTo(-26, -7);
  g.lineTo(-23, 0);
  g.lineTo(-26, 7);
  g.closePath();
  g.fill();
  // Dark dorsal edge + eye specular
  g.strokeStyle = '#1e293b';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(-15, -2.5);
  g.quadraticCurveTo(0, -6.5, 19, -1.5);
  g.stroke();
  g.fillStyle = '#020617';
  g.beginPath();
  g.arc(16, -1.2, 1.7, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(16.5, -1.7, 0.6, 0, Math.PI * 2);
  g.fill();
  _cachedSardineSprite = c;
  return _cachedSardineSprite;
}

interface SailfishPaths {
  farPec: Path2D;
  tail: Path2D;
  sail: Path2D;
  body: Path2D;
  rays: Path2D;
  hi: Path2D;
  bars: Path2D;
  pelv: Path2D;
  sailRim: Path2D;
  rim: Path2D;
  nearPec: Path2D;
}

let _sfPaths: SailfishPaths | null = null;

function getSailfishPaths(): SailfishPaths {
  if (_sfPaths) return _sfPaths;
  _sfPaths = {
    farPec: new Path2D('M10 6 L-2 16 L14 7 Z'),
    tail: new Path2D('M-50 0 L-64 -15 L-58 0 L-64 15 Z'),
    sail: new Path2D('M-22 -5 C-14 -36 28 -38 46 -5 Z'),
    body: new Path2D(
      'M-52 0 C-40 -5 -30 -9 -16 -10 C10 -11 40 -8 62 -1 L62 1 C40 8 10 10 -16 9 C-30 8 -40 5 -52 0 Z'
    ),
    rays: new Path2D(
      'M-14 -5 L-10 -24 M-4 -5 L0 -29 M6 -5 L10 -31 M16 -5 L20 -30 M26 -5 L30 -25 M36 -5 L38 -15 M-18 -5 L-15 -18 M2 -5 L5 -30 M11 -5 L15 -31 M21 -5 L25 -28 M31 -5 L34 -21 M40 -5 L42 -11'
    ),
    hi: new Path2D('M-30 -6 C-6 -9 26 -8 54 -3'),
    bars: new Path2D(
      'M-28 -6 q2 5 0 11 M-16 -8 q2.5 7 0 15 M-4 -9 q3 8 0 17 M8 -9 q3 8 0 17 M20 -8 q2.5 7 0 15 M32 -6 q2 5 0 11'
    ),
    pelv: new Path2D('M18 3 L30 14 L24 3 Z'),
    sailRim: new Path2D('M-22 -5 C-14 -36 28 -38 46 -5'),
    // Upper body contour: rim light from the sun overhead (Tier A, dimensional-rendering-spec)
    rim: new Path2D('M-50 -1 C-40 -5 -30 -9 -16 -10 C10 -11 40 -8 61 -1.5'),
    // Near pectoral: overlaps the body, lighter than the far one
    nearPec: new Path2D('M40 3 L27 12 L43 5 Z'),
  };
  return _sfPaths;
}

interface SailfishDrawOpts {
  dark?: number;
  sail?: number;
  yaw?: number;
  xa?: number;
  phase?: number;
  stomachFill?: number;
  heartPhase?: number;
  motionBlur?: number;
}

function drawSailfishActor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  L: number,
  dir: 1 | -1,
  pitch: number,
  time: number,
  opts: SailfishDrawOpts = {}
): {
  sail: { x: number; y: number };
  teeth: { x: number; y: number };
  heart: { x: number; y: number };
  gills: { x: number; y: number };
  stomach: { x: number; y: number };
  tip: { x: number; y: number };
} {
  const sf = getSailfishPaths();
  const k = L / 166;
  const px = 1 / k;
  const dark = Math.max(0, Math.min(1, opts.dark ?? 0));
  const sail = Math.max(0, Math.min(1, opts.sail ?? 1));
  const yaw = opts.yaw ?? 0;
  const xa = Math.max(0, Math.min(1, opts.xa ?? 0));
  const ph = opts.phase ?? 0;
  const stomachFill = Math.max(0, Math.min(1, opts.stomachFill ?? 0));
  const heartPhase = opts.heartPhase ?? time * 7;
  const motionBlur = opts.motionBlur ?? 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pitch);
  ctx.scale(dir * k, k);
  ctx.lineCap = 'round';

  const baseAlpha = ctx.globalAlpha;
  const skinAlpha = baseAlpha * (1 - 0.74 * xa);
  ctx.globalAlpha = skinAlpha;

  // Far pectoral (behind, darker — Tier A/B near/far cue)
  ctx.fillStyle = dark > 0.5 ? '#020617' : '#0b1220';
  ctx.fill(sf.farPec);

  // Tail beat driven by state.time
  ctx.save();
  ctx.translate(-50, 0);
  ctx.rotate(Math.sin(time * 5.2 + ph) * 0.12);
  ctx.translate(50, 0);
  ctx.fillStyle = dark > 0.5 ? '#020617' : '#0b1220';
  ctx.fill(sf.tail);
  ctx.restore();

  // Backlit translucent dorsal sail (Layer 1 natural)
  ctx.save();
  ctx.translate(0, -5);
  ctx.scale(1, 0.25 + 0.75 * sail);
  ctx.translate(0, 5);
  const sg = ctx.createLinearGradient(0, -5, 0, -36);
  sg.addColorStop(0, '#0b1220');
  sg.addColorStop(0.7, '#1e3a8a');
  sg.addColorStop(1, '#3b5bab');
  ctx.globalAlpha = skinAlpha * 0.93;
  ctx.fillStyle = sg;
  ctx.fill(sf.sail);
  ctx.globalAlpha = skinAlpha;
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.45)';
  ctx.lineWidth = 0.8;
  ctx.stroke(sf.rays);
  ctx.strokeStyle = '#bfdbfe';
  ctx.lineWidth = 1.2;
  ctx.stroke(sf.sailRim);
  ctx.fillStyle = '#020617';
  for (const [sx, sy] of [[-2, -17], [12, -21], [26, -17]] as const) {
    ctx.beginPath();
    ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Countershaded body gradient (blends smoothly into dark attack flash, C4)
  const bg = ctx.createLinearGradient(0, -10, 0, 10);
  if (dark > 0.45) {
    bg.addColorStop(0, '#020617');
    bg.addColorStop(0.5, '#111827');
    bg.addColorStop(0.85, '#334155');
    bg.addColorStop(1, '#1e293b');
  } else {
    bg.addColorStop(0, '#0b1220');
    bg.addColorStop(0.32, '#1e293b');
    bg.addColorStop(0.46, '#94a3b8');
    bg.addColorStop(0.62, '#e2e8f0');
    bg.addColorStop(0.85, '#f8fafc');
    bg.addColorStop(1, '#94a3b8');
  }
  ctx.fillStyle = bg;
  ctx.fill(sf.body);

  // Rim light along the back + sun highlight & wrapping flank bars (one light source: the sun overhead)
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.7)';
  ctx.lineWidth = 0.9;
  ctx.stroke(sf.rim);
  ctx.strokeStyle = dark > 0.45 ? 'rgba(147, 197, 253, 0.45)' : 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 1.3;
  ctx.stroke(sf.hi);
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = dark > 0.45 ? 1.6 : 1.3;
  ctx.setLineDash(dark > 0.45 ? [] : [1.6, 1.6]);
  ctx.stroke(sf.bars);
  ctx.setLineDash([]);

  // C4 attack orange spots
  if (dark > 0.2) {
    ctx.globalAlpha = skinAlpha * dark;
    ctx.fillStyle = '#fb923c';
    for (const [ox, oy] of [[-22, 2], [-10, -1], [2, 2], [14, -1]] as const) {
      ctx.beginPath();
      ctx.arc(ox, oy, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = skinAlpha;
  }

  // Near pelvic fin
  ctx.fillStyle = dark > 0.45 ? '#334155' : '#cbd5e1';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 0.5;
  ctx.fill(sf.pelv);
  ctx.stroke(sf.pelv);
  // Near pectoral fin (over the body, lighter than the far one)
  ctx.fillStyle = dark > 0.45 ? '#475569' : '#e2e8f0';
  ctx.fill(sf.nearPec);
  ctx.stroke(sf.nearPec);

  // Bill (sideways slash foreshortens horizontally and traces flattened ellipse vertically)
  const bl = 40 * Math.cos(yaw);
  const by = 7 * Math.sin(yaw);
  if (motionBlur > 0.05) {
    ctx.save();
    ctx.globalAlpha = skinAlpha * motionBlur * 0.45;
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(62, 0);
    ctx.lineTo(62 + bl, by - 4);
    ctx.moveTo(62, 0);
    ctx.lineTo(62 + bl, by + 4);
    ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = dark > 0.45 ? '#020617' : '#0b1220';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(62, 0);
  ctx.lineTo(62 + bl, by);
  ctx.stroke();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(64, -0.6);
  ctx.lineTo(60 + bl, by - 0.6);
  ctx.stroke();

  // Eye + specular dot
  ctx.fillStyle = dark > 0.45 ? '#fde047' : '#020617';
  ctx.beginPath();
  ctx.arc(54, -2, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(54 + 0.8 * dir, -2.8, 0.8, 0, Math.PI * 2);
  ctx.fill();

  // 5-Layer Radiographic X-Ray (x-ray-spec.md)
  if (xa > 0.02) {
    ctx.globalAlpha = baseAlpha * xa;
    // Layer 1: Glass hull + cyan rim
    ctx.fillStyle = 'rgba(92, 132, 172, 0.26)';
    ctx.fill(sf.body);
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 2 * px;
    ctx.stroke(sf.body);

    ctx.save();
    ctx.translate(0, -5);
    ctx.scale(1, 0.25 + 0.75 * sail);
    ctx.translate(0, 5);
    ctx.fillStyle = 'rgba(66, 114, 158, 0.40)';
    ctx.fill(sf.sail);
    ctx.stroke(sf.sailRim);
    // Layer 3: Sail fin rays
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.62)';
    ctx.lineWidth = 1.2 * px;
    ctx.stroke(sf.rays);
    ctx.restore();

    // Layer 4: Sail erector-muscle & dorsal red-muscle bands
    ctx.strokeStyle = 'rgba(159, 18, 57, 0.75)';
    ctx.lineWidth = 2.4 * px;
    ctx.beginPath();
    ctx.moveTo(-20, -6);
    ctx.lineTo(44, -6);
    ctx.stroke();
    ctx.lineWidth = 2.0 * px;
    ctx.beginPath();
    ctx.moveTo(-36, -3);
    ctx.lineTo(28, -4);
    ctx.stroke();

    // Layer 3: Segmented spine, 7 ribs, skull, pelvic rays, rostrum + one-side-worn micro-teeth
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.60)';
    ctx.lineWidth = 1.9 * px;
    ctx.setLineDash([3 * px, 1.5 * px]);
    ctx.beginPath();
    ctx.moveTo(50, -1);
    ctx.quadraticCurveTo(0, -3, -52, Math.sin(time * 5.2 + ph) * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.lineWidth = 1.4 * px;
    for (let i = 0; i < 7; i++) {
      const rx = 34 - i * 7;
      ctx.beginPath();
      ctx.moveTo(rx, -2);
      ctx.quadraticCurveTo(rx - 3, 3, rx - 2, 7);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(53, -1, 7, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.50)';
    ctx.stroke(sf.pelv);

    // Rostrum (brighter bone) + micro-teeth (full on right/top, worn shorter on left/bottom for lefty hero)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.82)';
    ctx.lineWidth = 1.6 * px;
    ctx.beginPath();
    ctx.moveTo(60, 0);
    ctx.lineTo(62 + bl, by);
    ctx.stroke();
    for (let q = 4; q < bl - 2; q += 3.2) {
      const bx = 62 + q;
      const byy = (by * q) / Math.max(1, bl);
      ctx.beginPath();
      ctx.moveTo(bx, byy - 0.6);
      ctx.lineTo(bx + 0.6, byy - 2.2);
      ctx.moveTo(bx, byy + 0.6);
      ctx.lineTo(bx + 0.3, byy + 1.0);
      ctx.stroke();
    }

    // Layer 4: Gills (warm coral #fb7185), aorta, iconic beating heart, brain, stomach
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 1.3 * px;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(46 - i * 1.8, 2, 4.5, 1.1, 2.7);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.82)';
    ctx.lineWidth = 1.8 * px;
    ctx.beginPath();
    ctx.moveTo(38, 4);
    ctx.quadraticCurveTo(30, -2, -40, -2);
    ctx.stroke();

    const beat = 0.5 + 0.5 * Math.sin(heartPhase);
    ctx.fillStyle = `rgba(255, 59, 92, ${0.35 + beat * 0.3})`;
    ctx.beginPath();
    ctx.arc(38, 4, 4 + beat, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.moveTo(38, 6.5);
    ctx.bezierCurveTo(34, 3, 35.5, 0.8, 38, 2.6);
    ctx.bezierCurveTo(40.5, 0.8, 42, 3, 38, 6.5);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 130, 160, 0.85)';
    ctx.beginPath();
    ctx.arc(54, -4, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.2 * px;
    ctx.beginPath();
    ctx.ellipse(18, 3, 7, 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (stomachFill > 0.04) {
      ctx.fillStyle = `rgba(74, 222, 128, ${0.35 * stomachFill})`;
      ctx.beginPath();
      ctx.ellipse(18, 3, 6.5 * stomachFill, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  const cos = Math.cos(pitch);
  const sin = Math.sin(pitch);
  const toScreen = (u: number, v: number) => ({
    x: x + dir * (u * cos - v * sin) * k,
    y: y + (dir * u * sin + v * cos) * k,
  });

  return {
    sail: toScreen(10, -5 - 26 * (0.25 + 0.75 * sail)),
    teeth: toScreen(62 + bl * 0.6, by * 0.6),
    heart: toScreen(38, 4),
    gills: toScreen(45, 2),
    stomach: toScreen(18, 3),
    tip: toScreen(62 + bl, by),
  };
}

function drawSailfishSardineBall(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  count: number,
  time: number,
  opts: { calm?: boolean; woundFrac?: number; haze?: number } = {}
): void {
  const sprite = getSailfishSardineSprite();
  const haze = opts.haze ?? 1;
  const speed = opts.calm ? 0.12 : 0.45;
  const woundStep = opts.woundFrac && opts.woundFrac > 0 ? Math.max(2, Math.round(1 / opts.woundFrac)) : 0;

  ctx.save();
  // Two passes so the dimmer, smaller back layer always sits behind the crisp front layer (Tier B)
  for (let pass = 0; pass < 2; pass++)
  for (let i = pass === 0 ? 0 : 1; i < count; i += 2) {
    const a = i * 2.399 + time * speed;
    const rr = r * Math.sqrt((i + 0.5) / count);
    const sx = cx + Math.cos(a) * rr;
    const sy = cy + Math.sin(a) * rr * 0.72;
    const back = i % 2 === 0;
    ctx.globalAlpha = (back ? 0.45 : 1) * haze;
    const s = back ? r * 0.18 : r * 0.26;
    const dir = Math.sin(a) > 0 ? 1 : -1;
    if (sprite) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(dir, 1);
      ctx.drawImage(sprite, -s * 0.5, -s * 0.22, s, s * 0.44);
      ctx.restore();
    } else {
      ctx.fillStyle = back ? '#64748b' : '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(sx, sy, s * 0.45, s * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!back && woundStep > 0 && i % woundStep === 1) {
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.ellipse(sx, sy, s * 0.14, s * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSailfishTopViewInset(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: SailfishInvisibleSwordState,
  w: number,
  h: number
): void {
  if (ep.topViewAlpha <= 0.04) return;
  const rect = sailfishTopViewRect(w, h);
  const slash = evaluateSailfishSlash(ep.strikeU);
  const px = rect.x + rect.w * 0.36;
  const py = rect.y + rect.h * 0.5;
  const bl = rect.w * 0.3;
  const a = slash.topViewAngleRad * 0.62;

  ctx.save();
  ctx.globalAlpha *= ep.topViewAlpha;
  const panelGrad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  panelGrad.addColorStop(0, '#136075');
  panelGrad.addColorStop(1, '#092f42');
  ctx.fillStyle = panelGrad;
  ctx.strokeStyle = 'rgba(138, 232, 255, 0.62)';
  ctx.lineWidth = 1.4;
  rctx.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  rctx.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.clip();

  // Subtle inner rim highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.lineWidth = 1;
  rctx.roundRect(ctx, rect.x + 1.5, rect.y + 1.5, rect.w - 3, rect.h - 3, 12.5);
  ctx.stroke();

  // Sardines from above (two hit sardines turn pink #fb7185 on slash contact)
  const cx = px + bl * 0.95;
  const cy = py;
  for (let i = 0; i < 26; i++) {
    const q = i * 2.399;
    const rr = rect.h * 0.3 * Math.sqrt((i + 0.5) / 26);
    const sx = cx + Math.cos(q) * rr;
    const sy = cy + Math.sin(q) * rr;
    const hit1 = i === 3 && slash.contact1;
    const hit2 = i === 14 && slash.contact2;
    ctx.fillStyle = hit1 || hit2 ? '#fb7185' : '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 3.4, 1.2, q, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sweep arc + 6 motion ghosts
  ctx.strokeStyle = 'rgba(254, 249, 195, 0.9)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.arc(px, py, bl, -0.72, 0.72);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let g = 6; g >= 1; g--) {
    ctx.strokeStyle = `rgba(248, 250, 252, ${0.09 * (7 - g)})`;
    ctx.lineWidth = 2;
    const ga = a - g * 0.07;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(ga) * bl, py + Math.sin(ga) * bl);
    ctx.stroke();
  }

  // Dorsal sailfish body + folded sail edge-on + tail + pectorals + sweeping bill
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.ellipse(px - rect.w * 0.17, py, rect.w * 0.18, rect.h * 0.055, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px - rect.w * 0.3, py);
  ctx.lineTo(px - rect.w * 0.04, py);
  ctx.stroke();
  ctx.fillStyle = '#0b1220';
  ctx.beginPath();
  ctx.moveTo(px - rect.w * 0.33, py);
  ctx.lineTo(px - rect.w * 0.4, py - rect.h * 0.1);
  ctx.lineTo(px - rect.w * 0.37, py);
  ctx.lineTo(px - rect.w * 0.4, py + rect.h * 0.1);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(px - rect.w * 0.08, py - rect.h * 0.03);
  ctx.lineTo(px - rect.w * 0.13, py - rect.h * 0.12);
  ctx.lineTo(px - rect.w * 0.1, py - rect.h * 0.03);
  ctx.moveTo(px - rect.w * 0.08, py + rect.h * 0.03);
  ctx.lineTo(px - rect.w * 0.13, py + rect.h * 0.12);
  ctx.lineTo(px - rect.w * 0.1, py + rect.h * 0.03);
  ctx.fill();

  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px + Math.cos(a) * bl, py + Math.sin(a) * bl);
  ctx.stroke();

  // Polished header pill inside Top-View Inset
  const hdrLabel = w < 700 ? 'TOP VIEW' : 'TOP VIEW • ±40° SLASH';
  ctx.font = '800 9.5px Nunito, Outfit, sans-serif';
  const hdrW = ctx.measureText(hdrLabel).width + 14;
  ctx.fillStyle = 'rgba(4, 12, 28, 0.78)';
  ctx.strokeStyle = 'rgba(92, 225, 255, 0.55)';
  ctx.lineWidth = 1;
  rctx.roundRect(ctx, rect.x + 8, rect.y + 8, hdrW, 18, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#8ae8ff';
  ctx.textAlign = 'left';
  ctx.fillText(hdrLabel, rect.x + 15, rect.y + 20);
  ctx.restore();
  ctx.restore();
}

function drawSailfishHuntCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: SailfishInvisibleSwordState,
  w: number,
  h: number
): void {
  const rect = sailfishHuntCardRect(w, h);
  const { x, y, w: cw, h: ch } = rect;
  const compact = w < 700;
  const cardAlpha = sailfishHuntCardAlpha(ep.topViewAlpha, w, h);
  if (cardAlpha <= 0.02) return;

  ctx.save();
  ctx.globalAlpha *= cardAlpha;
  const cardGrad = ctx.createLinearGradient(x, y, x, y + ch);
  cardGrad.addColorStop(0, 'rgba(7, 20, 42, 0.88)');
  cardGrad.addColorStop(1, 'rgba(4, 12, 28, 0.84)');
  ctx.fillStyle = cardGrad;
  ctx.strokeStyle = 'rgba(138, 232, 255, 0.36)';
  ctx.lineWidth = 1.2;
  rctx.roundRect(ctx, x, y, cw, ch, 14);
  ctx.fill();
  ctx.stroke();

  // Accent header strip
  const accent =
    ep.chapter === 0 ? '#5ce1ff' : ep.chapter === 1 ? '#fde047' : ep.chapter === 2 ? '#fb7185' : '#4ade80';
  ctx.fillStyle = accent;
  rctx.roundRect(ctx, x + 10, y + 8, cw - 20, 2.5, 1.25);
  ctx.fill();

  const pad = compact ? 8 : 11;
  const header =
    ep.chapter === 0 ? 'PACK HUNT' : ep.chapter === 1 ? 'STEALTH BILL' : ep.chapter === 2 ? 'BILL TIP' : 'TEAM HUNT';
  const primary =
    ep.chapter === 0
      ? '6 Hunters'
      : ep.chapter === 1
        ? '0 Flinch'
        : ep.chapter === 2
          ? '~6 m/s'
          : `${ep.attacksCount} Attacks`;
  const secondary =
    ep.chapter === 0
      ? '0–5 m Surface'
      : ep.chapter === 1
        ? 'Inside School'
        : ep.chapter === 2
          ? '~13 g (peak)'
          : `${ep.catchesCount} Catch (~1/4)`;
  const badgeText =
    ep.chapter === 0
      ? 'SAILS UP'
      : ep.chapter === 1
        ? 'NO PANIC'
        : ep.chapter === 2
          ? '±40° SLASH'
          : ep.mythBadgeAlpha > 0.4
            ? 'MYTH: 110'
            : 'TURN-TAKING';

  ctx.fillStyle = '#8ae8ff';
  ctx.font = compact ? '800 9px Outfit, sans-serif' : '800 10px Outfit, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(header, x + pad, y + 24);

  ctx.fillStyle = '#f8fbff';
  ctx.font = compact ? '800 12px Nunito, sans-serif' : '800 14px Nunito, sans-serif';
  ctx.fillText(primary, x + pad, y + (compact ? 42 : 46));

  ctx.fillStyle = '#cbd5e1';
  ctx.font = compact ? '700 10px Nunito, sans-serif' : '700 11px Nunito, sans-serif';
  ctx.fillText(secondary, x + pad, y + (compact ? 57 : 64));

  // Status pill badge
  const pillY = y + (compact ? 66 : 74);
  const pillH = compact ? 18 : 21;
  ctx.fillStyle = `${accent}26`;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  rctx.roundRect(ctx, x + pad, pillY, cw - pad * 2, pillH, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8fbff';
  ctx.font = compact ? '800 8.5px Nunito, sans-serif' : '800 9.5px Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, x + cw / 2, pillY + (compact ? 12 : 14));

  // Bottom visual indicator (pack dots / stealth bar / acceleration bar / 1-in-4 catch dots)
  const meterY = y + (compact ? 94 : 112);
  if (ep.chapter === 0) {
    const count = 6;
    const gap = (cw - pad * 2) / count;
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = i === 0 ? '#fde047' : '#5ce1ff';
      ctx.beginPath();
      ctx.arc(x + pad + gap * (i + 0.5), meterY + 4, compact ? 3 : 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (ep.chapter === 3) {
    const slots = 4;
    const gap = (cw - pad * 2) / slots;
    for (let i = 0; i < slots; i++) {
      const done = i < ep.attacksCount;
      const caught = i === 3 && ep.catchesCount >= 1;
      ctx.fillStyle = caught ? '#4ade80' : done ? '#fb7185' : 'rgba(148, 163, 184, 0.28)';
      ctx.beginPath();
      ctx.arc(x + pad + gap * (i + 0.5), meterY + 4, compact ? 3.5 : 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const fillFrac = ep.chapter === 1 ? 0.12 : 0.92;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    rctx.roundRect(ctx, x + pad, meterY, cw - pad * 2, 7, 3.5);
    ctx.fill();
    ctx.fillStyle = accent;
    rctx.roundRect(ctx, x + pad, meterY, (cw - pad * 2) * fillFrac, 7, 3.5);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Tier 2 environmental callout for Episode 20: a dotted leader from the label to its anchor plus a
 * boxed label (≤ 32 chars) clamped to the live-HUD band and pushed clear of the canvas exclusions.
 */
function drawSailfishEnvLabel(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  labelX: number,
  labelY: number,
  anchorX: number,
  anchorY: number,
  text: string,
  color: string,
  w: number,
  h: number,
  exclusions: readonly HudRect[]
): HudRect {
  ctx.save();
  ctx.font = '700 11px Nunito, sans-serif';
  const bw = ctx.measureText(text).width + 16;
  const bh = 20;
  let bx = Math.max(14, Math.min(w - 14 - bw, labelX - bw / 2));
  let by = Math.max(96, Math.min(h - 170 - bh, labelY - bh / 2));
  for (const r of exclusions) {
    const hit = bx < r.x + r.w + 8 && bx + bw > r.x - 8 && by < r.y + r.h + 8 && by + bh > r.y - 8;
    if (hit) bx = Math.max(14, r.x - 8 - bw);
  }
  const cx = bx + bw / 2;
  const cy = by + bh / 2;
  drawDottedCalloutLeader(ctx, cx, cy, anchorX, anchorY, `${color}99`, color);
  ctx.fillStyle = 'rgba(4, 12, 26, 0.86)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  rctx.roundRect(ctx, bx, by, bw, bh, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8fbff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
  return { x: bx, y: by, w: bw, h: bh };
}

/**
 * Renders Episode 20: Sailfish — "The Invisible Sword"
 * (Mexican Caribbean sunlit surface stage, 6-hunter pack, cached Tier B sardine ball,
 * 4-beat forensic slash replay + Top-View Inset, Lefties & Righties, 5-layer X-Ray).
 */
export function drawSailfishInvisibleSwordEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: SailfishInvisibleSwordState,
  w: number,
  h: number,
  time: number,
  xrayAlpha: number,
  hoveredFeature: string | null
): void {
  // Keep the sim's spotlight resolver in sync with the live canvas size (resize, rotation, mobile).
  ep.sceneWidthPx = Math.max(320, w);
  ep.sceneHeightPx = Math.max(320, h);

  const sY = Math.max(58, h * 0.12);
  const wv = (x: number) =>
    sY + Math.sin(x * 0.011 + time * 1.35) * 6 + Math.sin(x * 0.024 - time * 0.95) * 3 + Math.cos(x * 0.006 + time * 0.55) * 2.2;
  const bw = (x: number) =>
    sY - 4 + Math.sin(x * 0.009 - time * 0.85 + 1.4) * 4.8 + Math.cos(x * 0.02 + time * 0.65) * 2.2;

  // Approved v6 sky & waterline reflection band
  const skyGrad = ctx.createLinearGradient(0, 0, 0, sY + 18);
  skyGrad.addColorStop(0, '#4986b0');
  skyGrad.addColorStop(0.42, '#82c1de');
  skyGrad.addColorStop(0.78, '#cfeaf4');
  skyGrad.addColorStop(1, '#efeede');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, sY + 28);

  const traceWave = (fn: (x: number) => number) => {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 24; x += 24) ctx.lineTo(x, fn(x));
    ctx.lineTo(w, h);
    ctx.closePath();
  };
  ctx.fillStyle = 'rgba(14, 120, 142, 0.56)';
  traceWave(bw);
  ctx.fill();

  ctx.save();
  traceWave(wv);
  ctx.clip();
  const waterGrad = ctx.createLinearGradient(0, sY - 10, 0, h);
  waterGrad.addColorStop(0, '#38a3b6');
  waterGrad.addColorStop(0.06, '#2695a8');
  waterGrad.addColorStop(0.14, '#1c8ca0');
  waterGrad.addColorStop(0.45, '#1a7d93');
  waterGrad.addColorStop(0.75, '#16697e');
  waterGrad.addColorStop(1, '#14556b');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, sY - 20, w, h);

  // Snell waterline reflection band
  ctx.fillStyle = 'rgba(178, 244, 252, 0.20)';
  ctx.beginPath();
  for (let x = 0; x <= w + 24; x += 24) ctx.lineTo(x, wv(x));
  for (let x = w + 24; x >= 0; x -= 24) ctx.lineTo(x, wv(x) + 17 + Math.sin(x * 0.018 - time * 1.6) * 5);
  ctx.fill();

  // Production sun shafts (driven by state.time)
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 9; i++) {
    const bx = w * (0.04 + i * 0.115) + Math.sin(time * 0.55 + i * 1.6) * 22;
    const top = wv(bx);
    const b = 42 + (i % 3) * 26;
    const k = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 0.42 + i * 1.9));
    const warm = i % 3 === 1;
    const g = ctx.createLinearGradient(bx, top, bx - 68, h * 0.88);
    g.addColorStop(0, warm ? `rgba(254, 243, 199, ${0.22 * k})` : `rgba(154, 242, 244, ${0.24 * k})`);
    g.addColorStop(0.55, warm ? `rgba(253, 224, 71, ${0.06 * k})` : `rgba(56, 210, 220, ${0.08 * k})`);
    g.addColorStop(1, 'rgba(56, 210, 220, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(bx - b * 0.42, top);
    ctx.lineTo(bx + b * 0.58, top);
    ctx.lineTo(bx + b * 1.25 - 74, h * 0.88);
    ctx.lineTo(bx - b * 0.9 - 74, h * 0.88);
    ctx.fill();
  }
  ctx.restore();

  // Surface meniscus
  ctx.strokeStyle = 'rgba(240, 253, 255, 0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= w + 24; x += 24) ctx.lineTo(x, wv(x));
  ctx.stroke();

  // Tier C Frigatebirds circling above (never dive or float, C16)
  ctx.save();
  ctx.globalAlpha = 0.7;
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    const fx = w * (0.3 + i * 0.2) + Math.sin(time * 0.3 + i * 2) * w * 0.06;
    const fy = sY - 14 - i * 5 + Math.sin(time * 0.8 + i) * 3;
    const fs = 7 - i;
    ctx.beginPath();
    ctx.moveTo(fx - 2 * fs, fy);
    ctx.quadraticCurveTo(fx - fs, fy - fs, fx, fy);
    ctx.quadraticCurveTo(fx + fs, fy - fs, fx + 2 * fs, fy);
    ctx.stroke();
  }
  ctx.restore();

  const layout = computeSailfishActorScreenCoords(ep, w, h);
  const L = layout.L;
  const ballR = layout.ballR;

  // Ch 1: Tier C hazed parent school + 5 pack hunters
  if (ep.chapter === 0) {
    drawSailfishSardineBall(ctx, layout.ballX + ballR * 3.2, layout.ballY + ballR * 3.4, ballR * 1.45, 28, time * 0.7, { haze: 0.35 });
    const packList = [
      { x: layout.ballX - ballR * 4.4, y: layout.ballY + ballR * 1.6, l: L * 0.45, dir: 1 as const, haze: 0.5, p: 0, ph: 1 },
      { x: layout.ballX + ballR * 4.2, y: layout.ballY + ballR * 1.8, l: L * 0.45, dir: -1 as const, haze: 0.5, p: 0, ph: 2 },
      { x: layout.ballX - ballR * 1.5, y: layout.ballY + ballR * 2.3, l: L * 0.62, dir: 1 as const, p: -0.28, haze: 0.75, ph: 3 },
      { x: layout.ballX + ballR * 1.9, y: layout.ballY + ballR * 2.4, l: L * 0.62, dir: -1 as const, p: 0.28, haze: 0.75, ph: 4 },
      { x: layout.packX, y: layout.packY, l: L * 0.85, dir: -1 as const, p: 0, haze: 0.9, ph: 5 },
    ];
    for (const f of packList) {
      ctx.save();
      ctx.globalAlpha = f.haze;
      drawSailfishActor(ctx, f.x, f.y, f.l, f.dir, f.p, time, { sail: ep.sailRaise, phase: f.ph });
      ctx.restore();
    }
  } else if (ep.chapter === 1) {
    // Distant hazed partner
    ctx.save();
    ctx.globalAlpha = 0.45;
    drawSailfishActor(ctx, w * 0.66, h * 0.38, L * 0.28, -1, 0, time, { sail: 1, phase: 2 });
    ctx.restore();
  }

  // Herded Tier B sardine ball
  const ballCount = ep.chapter === 0 ? 44 : ep.chapter === 1 ? 66 : ep.chapter === 2 ? 56 : 26;
  const woundFrac = ep.chapter === 2 ? (ep.strikeU > 0.36 ? 0.15 : 0) : ep.chapter === 3 ? 0.3 : 0;
  drawSailfishSardineBall(ctx, layout.ballX, layout.ballY, ballR, ballCount, time, {
    calm: ep.chapter === 1,
    woundFrac,
  });

  // Ch 4 pack rotation & wounded straggler
  if (ep.chapter === 3) {
    // Wounded straggler
    const sprite = getSailfishSardineSprite();
    if (sprite) {
      ctx.drawImage(sprite, layout.stragglerX - ballR * 0.16, layout.stragglerY - ballR * 0.08, ballR * 0.32, ballR * 0.15);
    }
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(layout.stragglerX, layout.stragglerY, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // The other 5 pack members (hero = index 0 is drawn below). Indices 4–5 hold back, hazed by distance.
    const ch4Hunters = [
      { x: layout.ballX - ballR * 5.4, y: layout.ballY - ballR * 0.8, dir: 1 as const, p: 0, idx: 4, scale: 0.6, haze: 0.7 },
      { x: layout.ballX + ballR * 6.6, y: layout.ballY + ballR * 2.4, dir: -1 as const, p: 0, idx: 5, scale: 0.6, haze: 0.7 },
      { x: layout.ballX + ballR * 5.0, y: layout.ballY - ballR * 0.4, dir: -1 as const, p: 0, idx: 1, scale: 0.95, haze: 1 },
      { x: layout.ballX - ballR * 3.0, y: layout.ballY + ballR * 4.0, dir: 1 as const, p: -0.22, idx: 2, scale: 0.78, haze: 1 },
      { x: layout.ballX + ballR * 3.4, y: layout.ballY + ballR * 4.2, dir: -1 as const, p: 0.22, idx: 3, scale: 0.78, haze: 1 },
    ];
    for (const f of ch4Hunters) {
      const act = ep.activeAttackerIndex === f.idx;
      const side = SAILFISH_PACK_SIDES[f.idx] ?? 'L';
      const hx = f.x + (act ? f.dir * ballR * 1.1 : 0);
      ctx.save();
      ctx.globalAlpha = act ? 1 : f.haze;
      drawSailfishActor(ctx, hx, f.y, L * f.scale, f.dir, f.p, time, {
        dark: act ? 0.9 : 0,
        sail: 1,
        phase: f.idx,
      });
      ctx.restore();
      if (act && ep.attackerBadgeAlpha > 0.04) {
        ctx.save();
        ctx.globalAlpha = ep.attackerBadgeAlpha;
        drawCuttlefishKineticBadge(
          ctx,
          rctx,
          hx,
          f.y - L * 0.28,
          side === 'L' ? 'LEFTY' : 'RIGHTY',
          side === 'L' ? '#fde047' : '#5ce1ff',
          w,
          h
        );
        ctx.restore();
      }
    }
  }

  // Tier A Hero Sailfish (Lefty)
  const heroMotionBlur = ep.ch3Beat === 'real_speed' && ep.strikeU > 0.05 && ep.strikeU < 0.95 ? 1 : 0;
  // Ch 4: the hero is the 4th attacker; it flashes dark like the other attackers, fading as it feeds.
  const heroAttackDark = ep.chapter === 3 && ep.activeAttackerIndex === 0 ? 0.9 * (1 - ep.stomachFill) : 0;
  const sailfishInspect = beginHeroInspect(ctx, rctx);
  const heroOrgans = drawSailfishActor(ctx, layout.heroX, layout.heroY, L, 1, ep.heroPitchRad, time, {
    dark: Math.max(ep.darkFlash, heroAttackDark),
    sail: ep.sailRaise,
    yaw: ep.billYawRad,
    xa: xrayAlpha,
    stomachFill: ep.stomachFill,
    heartPhase: ep.heartPhase,
    motionBlur: heroMotionBlur,
  });
  endHeroInspect(ctx, sailfishInspect);
  // Labels pointing at the bill tip follow it under the 2× zoom (the labels themselves stay 1×).
  const heroTip = applyHeroInspect(heroInspectFor(rctx), heroOrgans.tip.x, heroOrgans.tip.y);

  if (ep.chapter === 3 && ep.activeAttackerIndex === 0 && ep.attackerBadgeAlpha > 0.04) {
    ctx.save();
    ctx.globalAlpha = ep.attackerBadgeAlpha;
    drawCuttlefishKineticBadge(ctx, rctx, layout.heroX, layout.heroY - L * 0.28, 'LEFTY', '#fde047', w, h);
    ctx.restore();
  }

  // Ch 3 slash arc, scale spray, slow-mo vignette, and rewind flash
  if (ep.chapter === 2) {
    if (ep.ch3Beat === 'slow_mo' || ep.ch3Beat === 'real_speed') {
      const slashInspect = beginHeroInspect(ctx, rctx, false);
      ctx.save();
      ctx.strokeStyle = 'rgba(254, 249, 195, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      const k = L / 166;
      ctx.beginPath();
      ctx.ellipse(layout.heroX + 62 * k, layout.heroY, 40 * k, 7 * k, 0, -1.2, 1.2);
      ctx.stroke();
      ctx.restore();

      const slash = evaluateSailfishSlash(ep.strikeU);
      if (slash.scaleSprayAmp > 0.04) {
        ctx.save();
        for (let i = 0; i < 14; i++) {
          const a = i * 1.7 + time * 0.3;
          const d = ((time * 18 + i * 9) % 40) * slash.scaleSprayAmp;
          ctx.fillStyle = i % 3 ? '#f8fafc' : '#fde047';
          ctx.globalAlpha = (1 - d / 40) * slash.scaleSprayAmp;
          ctx.beginPath();
          ctx.arc(heroOrgans.tip.x + Math.cos(a) * d, heroOrgans.tip.y + Math.sin(a) * d * 0.6, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      endHeroInspect(ctx, slashInspect);
    }
    if (ep.slowMoBlend > 0.02) {
      const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
      vg.addColorStop(0, 'rgba(2, 6, 23, 0)');
      vg.addColorStop(1, `rgba(2, 6, 23, ${0.48 * ep.slowMoBlend})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
    }
    if (ep.rewindFlash > 0.02) {
      ctx.fillStyle = `rgba(56, 232, 255, ${0.18 * ep.rewindFlash})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  // Hover highlights for the 4 clickable targets
  const drawHoverRing = (hx: number, hy: number, rad: number, color: string) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(hx, hy, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };
  if (hoveredFeature === 'sailfish_sail' || hoveredFeature === 'sailfish_bill') {
    const ringInspect = beginHeroInspect(ctx, rctx, false);
    if (hoveredFeature === 'sailfish_sail') drawHoverRing(layout.sailX, layout.sailY, Math.max(24, L * 0.16), '#60a5fa');
    else drawHoverRing(layout.billTipX, layout.billTipY, Math.max(22, L * 0.12), '#fde047');
    endHeroInspect(ctx, ringInspect);
  }
  if (hoveredFeature === 'sailfish_pack') drawHoverRing(layout.packX, layout.packY, Math.max(28, L * 0.18), '#5ce1ff');
  if (hoveredFeature === 'sailfish_sardines') drawHoverRing(layout.ballX, layout.ballY, Math.max(26, ballR * 1.05), '#f8fafc');

  // Tier 2 Environmental Callouts (DESIGN.md §9), clear of the Hunt Card / Top-View Inset rects
  // Same rects the spotlight badges avoid (Hunt Card while visible, Top-View Inset while visible)
  const calloutExclusions: HudRect[] = getEpisodeCanvasExclusions(ep, w, h);
  // Tier 2 label boxes become pill exclusions so X-Ray organ pills never land on them
  const envLabelRects: HudRect[] = [];
  if (ep.chapter === 0) {
    envLabelRects.push(drawSailfishEnvLabel(ctx, rctx, layout.ballX - ballR * 2.1, layout.ballY - ballR * 1.4, layout.ballX - ballR * 0.7, layout.ballY - ballR * 0.5, 'Small school • split off', '#5ce1ff', w, h, calloutExclusions));
    const bigX = layout.ballX + ballR * 3.2;
    const bigY = layout.ballY + ballR * 3.4;
    envLabelRects.push(drawSailfishEnvLabel(ctx, rctx, bigX + ballR * 1.9, bigY + ballR * 1.6, bigX + ballR * 0.9, bigY + ballR * 0.8, 'Big school', '#94a3b8', w, h, calloutExclusions));
  } else if (ep.chapter === 1) {
    drawDottedCalloutLeader(ctx, heroTip.x, Math.max(120, heroTip.y - ballR - 22), heroTip.x, heroTip.y, '#fde04799', '#fde047');
    drawCuttlefishKineticBadge(ctx, rctx, heroTip.x, heroTip.y - ballR - 26, 'NO FLINCH', '#fde047', w, h);
    envLabelRects.push(drawSailfishEnvLabel(ctx, rctx, heroTip.x - ballR * 0.4, heroTip.y + ballR + 24, heroTip.x, heroTip.y + 4, 'Bill tip • inside school', '#fde047', w, h, calloutExclusions));
  } else if (ep.chapter === 3) {
    envLabelRects.push(drawSailfishEnvLabel(ctx, rctx, layout.stragglerX + 70, layout.stragglerY + 30, layout.stragglerX, layout.stragglerY, 'Wounded sardine', '#fb7185', w, h, calloutExclusions));
  }

  // Tier 3 Replay & Myth-Bust Badges
  const topBadgeY = w < 700 ? 122 : 106;
  const centerX = Math.min(w * 0.48, (w - (w >= 700 ? 156 : 112)) * 0.52);
  if (ep.chapter === 2) {
    if (ep.ch3Beat === 'real_speed' && ep.strikeU > 0.5) {
      drawCuttlefishKineticBadge(ctx, rctx, centerX, topBadgeY, '1.0× REAL SPEED • SLASH', '#fde047', w, h);
    } else if (ep.ch3Beat === 'rewind') {
      drawCuttlefishKineticBadge(ctx, rctx, centerX, topBadgeY, '↺ REWIND', '#38e8ff', w, h);
    } else if (ep.ch3Beat === 'slow_mo') {
      drawCuttlefishKineticBadge(ctx, rctx, centerX, topBadgeY, '↺  SLOW-MO REPLAY', '#5ce1ff', w, h);
      if (evaluateSailfishSlash(ep.strikeU).hitCount >= 2) {
        drawCuttlefishKineticBadge(ctx, rctx, heroTip.x, Math.max(140, topBadgeY + 34), 'HIT ×2', '#fb7185', w, h);
      }
    }
  } else if (ep.chapter === 3 && ep.mythBadgeAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha = ep.mythBadgeAlpha;
    drawCuttlefishKineticBadge(ctx, rctx, centerX, topBadgeY, '110 km/h? MYTH', '#fb923c', w, h);
    ctx.restore();
  }

  // Tier 4 Hunt Card & Ch 3 Top-View Inset (passed as exclusions to layoutXrayOrganPills)
  drawSailfishHuntCard(ctx, rctx, ep, w, h);
  // The top-view inset fades while the hero is magnified (Decision 4).
  const insetFade = 1 - heroInspectT(rctx);
  if (insetFade > 0.02) {
    ctx.save();
    ctx.globalAlpha *= insetFade;
    drawSailfishTopViewInset(ctx, rctx, ep, w, h);
    ctx.restore();
  }

  // Layer 5: 5 Upright Museum-Diagram Organ Pills (<= 32 chars, HUD-safe via layoutXrayOrganPills)
  if (xrayAlpha > 0.04) {
    const exclusions: HudRect[] = [...calloutExclusions, ...envLabelRects];
    const stomachText = ep.stomachFill >= 0.5 ? 'Stomach • 1 sardine' : 'Stomach • 0 sardines';
    drawXrayOrganPills(
      ctx,
      rctx,
      [
        { organ: heroOrgans.sail, slot: { x: heroOrgans.sail.x - 30, y: heroOrgans.sail.y - 54 }, text: 'Sail • may steady the bill', color: '#e2f4ff' },
        { organ: heroOrgans.teeth, slot: { x: heroOrgans.teeth.x + 36, y: heroOrgans.teeth.y - 52 }, text: 'Bill teeth • worn on left', color: '#e2f4ff' },
        { organ: heroOrgans.heart, slot: { x: heroOrgans.heart.x + 28, y: heroOrgans.heart.y + 62 }, text: '♥ Heart', color: '#ff5c7c' },
        { organ: heroOrgans.gills, slot: { x: heroOrgans.gills.x + 68, y: heroOrgans.gills.y + 38 }, text: 'Gills • warm water', color: '#fb7185' },
        { organ: heroOrgans.stomach, slot: { x: heroOrgans.stomach.x - 48, y: heroOrgans.stomach.y + 66 }, text: stomachText, color: '#4ade80' },
      ],
      w,
      h,
      xrayAlpha,
      { exclusions, onHero: true }
    );
  }
}

// ============================================================================
// Episode 21: Giant Pacific Octopus — "The Hunter Who Stopped Eating"
// ============================================================================

type OcPt = { x: number; y: number };

function ocLerp(a: number, b: number, k: number): number {
  return a + (b - a) * k;
}

/** Hex colour mix (`#rrggbb`), used for the C12 fade toward pale. */
function ocMix(c1: string, c2: string, k: number): string {
  const p = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const a = p(c1);
  const b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(ocLerp(v, b[i] ?? v, Math.max(0, Math.min(1, k))))).join(',')})`;
}

let _ocEggSprite: HTMLCanvasElement | null = null;
let _ocBabySprite: HTMLCanvasElement | null = null;

/** Cached pearl egg sprite (crowd of ~140 eggs; dimensional-rendering-spec §4 rule 4). */
function getOctopusEggSprite(): HTMLCanvasElement | null {
  if (_ocEggSprite) return _ocEggSprite;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 32;
  const g = c.getContext('2d');
  if (!g) return null;
  const eg = g.createRadialGradient(9, 11, 1, 12, 16, 15);
  eg.addColorStop(0, '#ffffff');
  eg.addColorStop(0.6, '#f4efe2');
  eg.addColorStop(1, '#bdb5a0');
  g.fillStyle = eg;
  g.beginPath();
  g.ellipse(12, 16, 9, 13, 0, 0, Math.PI * 2);
  g.fill();
  _ocEggSprite = c;
  return c;
}

/** Cached hatchling glow sprite (~260 paralarvae per frame). */
function getOctopusBabySprite(): HTMLCanvasElement | null {
  if (_ocBabySprite) return _ocBabySprite;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const g = c.getContext('2d');
  if (!g) return null;
  const gr = g.createRadialGradient(8, 8, 0, 8, 8, 8);
  gr.addColorStop(0, 'rgba(255, 244, 207, 1)');
  gr.addColorStop(0.45, 'rgba(255, 233, 184, 0.6)');
  gr.addColorStop(1, 'rgba(255, 233, 184, 0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 16, 16);
  g.fillStyle = '#fff4cf';
  g.beginPath();
  g.ellipse(8, 7, 1.6, 2.4, 0, 0, Math.PI * 2);
  g.fill();
  _ocBabySprite = c;
  return c;
}

/** Live HUD safe band (canvas-callouts-spec §2) for Tier 2–3 text, with the fallback insets. */
function octopusHudBand(rctx: EpisodeRenderContext, w: number, h: number): { top: number; bottom: number; obstacles: HudRect[] } {
  const hud = usableHudLayout(rctx.hudLayout, w, h);
  const top = (hud?.topInset ?? HUD_FALLBACK_TOP_INSET) + 8;
  const bottom = h - (hud?.bottomInset ?? hudFallbackBottomInset(w)) - 8;
  return { top, bottom, obstacles: hud ? [...hud.obstacles] : [] };
}

/** Pushes a box out of the given rects (8 px clearance), staying inside the band. */
function octopusClearBox(
  bx: number,
  by: number,
  bw: number,
  bh: number,
  w: number,
  band: { top: number; bottom: number },
  rects: readonly HudRect[]
): { x: number; y: number } {
  let x = Math.max(12, Math.min(w - 12 - bw, bx));
  let y = Math.max(band.top, Math.min(band.bottom - bh, by));
  for (let pass = 0; pass < 3; pass++) {
    for (const r of rects) {
      const hit = x < r.x + r.w + 8 && x + bw > r.x - 8 && y < r.y + r.h + 8 && y + bh > r.y - 8;
      if (!hit) continue;
      const leftX = r.x - 8 - bw;
      const belowY = r.y + r.h + 8;
      if (leftX >= 12) x = leftX;
      else if (belowY + bh <= band.bottom) y = belowY;
      else y = Math.max(band.top, r.y - 8 - bh);
    }
  }
  return { x, y };
}

/** Tier 2 environmental callout: dotted leader + boxed label (≤ 32 chars), clear of the live HUD and cards. */
function drawOctopusEnvLabel(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  labelX: number,
  labelY: number,
  anchor: OcPt,
  text: string,
  color: string,
  w: number,
  h: number,
  exclusions: readonly HudRect[]
): HudRect {
  ctx.save();
  ctx.font = '700 11px Nunito, sans-serif';
  const bw = ctx.measureText(text).width + 16;
  const bh = 20;
  const band = octopusHudBand(rctx, w, h);
  const p = octopusClearBox(labelX - bw / 2, labelY - bh / 2, bw, bh, w, band, [...exclusions, ...band.obstacles]);
  const cx = p.x + bw / 2;
  const cy = p.y + bh / 2;
  drawDottedCalloutLeader(ctx, cx, cy, anchor.x, anchor.y, `${color}99`, color);
  ctx.fillStyle = 'rgba(4, 12, 26, 0.86)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  rctx.roundRect(ctx, p.x, p.y, bw, bh, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8fbff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
  return { x: p.x, y: p.y, w: bw, h: bh };
}

/** Tier 3 story-beat badge (≤ 5 words, < 4 s), clamped to the live HUD band and clear of the cards. */
function drawOctopusBadge(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  x: number,
  y: number,
  text: string,
  color: string,
  alpha: number,
  w: number,
  h: number,
  exclusions: readonly HudRect[]
): HudRect | null {
  if (alpha <= 0.03) return null;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = '800 12px Nunito, sans-serif';
  const bw = ctx.measureText(text).width + 20;
  const bh = 24;
  const band = octopusHudBand(rctx, w, h);
  const p = octopusClearBox(x - bw / 2, y - bh / 2, bw, bh, w, band, [...exclusions, ...band.obstacles]);
  ctx.fillStyle = 'rgba(4, 12, 26, 0.88)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  rctx.roundRect(ctx, p.x, p.y, bw, bh, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, p.x + bw / 2, p.y + bh / 2 + 0.5);
  ctx.restore();
  return { x: p.x, y: p.y, w: bw, h: bh };
}

type OcArmSpec = readonly [number, number, number];

/** Ch 1 hunting spread (arms fanned down over the crab, C3) and relaxed walking pose. */
const OC_HUNT_ARMS: readonly OcArmSpec[] = [
  [0.2, 0.6, 1.25], [0.55, 0.45, 1.4], [0.9, 0.3, 1.4], [1.25, 0.12, 1.45],
  [1.8, -0.12, 1.45], [2.2, -0.3, 1.4], [2.55, -0.45, 1.4], [2.9, -0.6, 1.25],
];
const OC_WALK_ARMS: readonly OcArmSpec[] = [
  [0.55, 0.8, 1.0], [0.8, 0.6, 1.1], [1.1, 0.4, 1.1], [1.4, 0.2, 1.15],
  [1.75, -0.2, 1.15], [2.05, -0.4, 1.1], [2.35, -0.6, 1.1], [2.6, -0.8, 1.0],
];
/** Brooding pose: several arms reach up toward the egg strings to stroke them clean (C10). */
const OC_BROOD_ARMS: readonly OcArmSpec[] = [
  [-2.4, 1.6, 1.0], [-1.9, 1.2, 1.1], [-0.7, -1.4, 1.0], [-1.2, -1.1, 1.1],
  [-2.9, 0.7, 0.95], [-0.15, -0.7, 1.0], [-2.1, -0.4, 1.05], [-1.0, 0.9, 1.1],
];

/**
 * One tapered arm along a curling spine driven by `time` (never frozen on boundary holds). Near arms show
 * suckers; in X-Ray the skin fades to glass with a cyan rim and the arm nerve cord shows (C19). Returns the
 * arm's spine points.
 */
function drawOctopusArm(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  ang: number,
  len: number,
  curl: number,
  ph: number,
  width: number,
  col: string,
  xa: number,
  suckers: boolean,
  time: number
): OcPt[] {
  const n = 14;
  const P: OcPt[] = [{ x: ax, y: ay }];
  let a = ang;
  for (let i = 1; i <= n; i++) {
    a += curl / n + Math.sin(time * 1.6 + ph + i * 0.45) * 0.05;
    const prev = P[i - 1]!;
    P.push({ x: prev.x + (Math.cos(a) * len) / n, y: prev.y + (Math.sin(a) * len) / n });
  }
  const Lp: OcPt[] = [];
  const Rp: OcPt[] = [];
  for (let i = 0; i <= n; i++) {
    const p0 = P[Math.max(0, i - 1)]!;
    const p1 = P[Math.min(n, i + 1)]!;
    const d = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1;
    const nx = -(p1.y - p0.y) / d;
    const ny = (p1.x - p0.x) / d;
    const ww = (width * (1 - (i / n) * 0.88)) / 2;
    const p = P[i]!;
    Lp.push({ x: p.x + nx * ww, y: p.y + ny * ww });
    Rp.push({ x: p.x - nx * ww, y: p.y - ny * ww });
  }
  const outline = () => {
    ctx.beginPath();
    Lp.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    for (let i = Rp.length - 1; i >= 0; i--) ctx.lineTo(Rp[i]!.x, Rp[i]!.y);
    ctx.closePath();
  };
  ctx.save();
  ctx.globalAlpha *= 1 - 0.74 * xa;
  ctx.fillStyle = col;
  outline();
  ctx.fill();
  if (suckers) {
    ctx.fillStyle = '#f6d3c2';
    for (let i = 2; i < n; i++) {
      const p = Rp[i]!;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.8, width * 0.11 * (1 - i / n)), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.fillStyle = 'rgba(66, 114, 158, 0.38)';
    outline();
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    P.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
    ctx.restore();
  }
  return P;
}

interface OctopusHeroOpts {
  pose: 'hunt' | 'brood';
  webSpread: number;
  fade: number;
  xa: number;
  stomachFill: number;
  opticGlow: number;
  heartPhase: number;
  heartRate: number;
  /** Light direction cue: 'sun' (Ch 1), 'den' (ambient), 'moon' (Ch 4). */
  light: 'sun' | 'den' | 'moon';
}

interface OctopusHeroOrgans {
  brain: OcPt;
  optic: OcPt;
  heart: OcPt;
  gut: OcPt;
  siphon: OcPt;
  beak: OcPt;
  nerve: OcPt;
}

/**
 * Tier A hero (dimensional-rendering-spec): radial form shading on the mantle, rim light from the upper
 * left, mottles wrapping the mantle, far arms darker behind / near arms with suckers in front, eye
 * specular, translucent web (transmitted light). Invertebrate X-Ray (x-ray-spec): glass shell + cyan rim,
 * cartilage cranium + beak as the structure layer, optic glands, stomach, brain, three hearts, gills,
 * blue-blood vessel, arm nerve cords. Returns unzoomed organ points for the pills.
 */
function drawOctopusHero(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  baseTilt: number,
  time: number,
  o: OctopusHeroOpts
): OctopusHeroOrgans {
  const f = o.fade;
  const xa = o.xa;
  const base = ocMix('#c2462f', '#d9b6a6', f);
  const dark = ocMix('#7a2618', '#8f6a5e', f);
  const hi = ocMix('#ef8a66', '#f1d2c2', f);
  const thin = 1 - 0.18 * f;
  const k = o.pose === 'hunt' ? Math.max(0.0001, o.webSpread) : 1;
  const arms: OcArmSpec[] =
    o.pose === 'hunt'
      ? OC_HUNT_ARMS.map((h, i) => {
          const wk = OC_WALK_ARMS[i]!;
          return [ocLerp(wk[0], h[0], k), ocLerp(wk[1], h[1], k), ocLerp(wk[2], h[2], k)] as const;
        })
      : [...OC_BROOD_ARMS];

  // Translucent web between the arms (C3 pounce visual) with light transmitted from above
  if (o.pose === 'hunt' && o.webSpread > 0.02) {
    ctx.save();
    ctx.globalAlpha *= (1 - 0.74 * xa) * 0.55 * o.webSpread;
    const wg = ctx.createRadialGradient(x - s * 0.3, y - s * 0.2, s * 0.1, x, y, s * 1.3);
    wg.addColorStop(0, ocMix('#e9805f', '#f1d2c2', f));
    wg.addColorStop(1, ocMix('#9c3522', '#d9b6a6', f));
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(x, y);
    arms.forEach(([a], i) => {
      const r = s * (1.05 + Math.sin(time * 1.3 + i) * 0.07) * (0.7 + 0.3 * o.webSpread);
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    });
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Far arms (darker, behind the body)
  arms.forEach(([a, c, l], i) => {
    if (i % 2 === 0) drawOctopusArm(ctx, x, y, a, s * l * 1.6, c, i, s * 0.2, dark, xa, false, time);
  });

  const tilt = baseTilt + (o.pose === 'brood' ? Math.sin(time * 0.8) * 0.04 : Math.sin(time * 0.9) * 0.02);
  const breathe = 1 + Math.sin(time * 1.1) * 0.025;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.save();
  ctx.globalAlpha *= 1 - 0.74 * xa;
  const mg = ctx.createRadialGradient(-s * 0.15, -s * 0.95, s * 0.05, 0, -s * 0.7, s * 0.6);
  mg.addColorStop(0, hi);
  mg.addColorStop(0.55, base);
  mg.addColorStop(1, dark);
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.72, s * 0.38 * thin * breathe, s * 0.55 * thin, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.14, s * 0.32, s * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  // Mottles that wrap the mantle (smaller and fainter toward the edges)
  ctx.fillStyle = ocMix('#f1c1a8', '#f4e6de', f);
  for (let i = 0; i < 11; i++) {
    const u = Math.cos(i * 2.4) * 0.26;
    const edge = 1 - Math.abs(u) / 0.3;
    ctx.globalAlpha = (1 - 0.74 * xa) * 0.45 * Math.max(0.2, edge);
    ctx.beginPath();
    ctx.ellipse(u * s * thin, -s * 0.75 + Math.sin(i * 1.7) * s * 0.32 * thin, s * 0.032 * Math.max(0.4, edge), s * 0.018, i, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rim light from the scene's single light source (upper left)
  ctx.globalAlpha = (1 - 0.74 * xa) * (o.light === 'den' ? 0.35 : 0.55);
  ctx.strokeStyle = o.light === 'moon' ? 'rgba(220, 235, 240, 0.75)' : o.light === 'den' ? 'rgba(150, 205, 210, 0.7)' : 'rgba(255, 236, 220, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.72, s * 0.36 * thin, s * 0.53 * thin, 0, 3.6, 4.6);
  ctx.stroke();
  // Eyes with horizontal pupils + specular
  ctx.globalAlpha = 1 - 0.74 * xa;
  for (const e of [-1, 1]) {
    ctx.fillStyle = ocMix('#f2c94c', '#d8c48a', f);
    ctx.beginPath();
    ctx.arc(e * s * 0.2, -s * 0.18, s * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111111';
    ctx.fillRect(e * s * 0.2 - s * 0.04, -s * 0.19, s * 0.08, s * 0.02);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(e * s * 0.2 - s * 0.02, -s * 0.2, s * 0.012, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(s * 0.3, -s * 0.25, s * 0.07, s * 0.04, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    // Layer 1: glass shell + cyan rim (mantle and head)
    ctx.fillStyle = 'rgba(92, 132, 172, 0.26)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.72, s * 0.38 * thin * breathe, s * 0.55 * thin, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.14, s * 0.32, s * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Layer 3 (invertebrate): cartilage cranium + beak
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.6)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.18, s * 0.16, s * 0.1, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.8)';
    ctx.beginPath();
    ctx.moveTo(-s * 0.05, -s * 0.02);
    ctx.quadraticCurveTo(0, s * 0.06, s * 0.05, -s * 0.02);
    ctx.stroke();
    // Layer 4: brain ring around the oesophagus
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.18, s * 0.09, s * 0.05, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Optic glands (star; C16 hedged): steady, then a slow pulse from Ch 3
    const og = 0.55 + 0.45 * o.opticGlow * (0.5 + 0.5 * Math.sin(time * 2.2));
    for (const e of [-1, 1]) {
      const r = s * 0.035 * (1 + og * 0.35);
      const gl = ctx.createRadialGradient(e * s * 0.09, -s * 0.24, 0, e * s * 0.09, -s * 0.24, r * 2.4);
      gl.addColorStop(0, `rgba(251, 191, 36, ${0.45 * og})`);
      gl.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.arc(e * s * 0.09, -s * 0.24, r * 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(251, 191, 36, ${0.6 + 0.4 * og})`;
      ctx.beginPath();
      ctx.arc(e * s * 0.09, -s * 0.24, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Gills (coral, cold-water shift toward cyan is not claimed, so they stay coral)
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 1.5;
    for (const e of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(e * s * 0.2, -s * 0.58 + i * s * 0.04, s * 0.05, 0, Math.PI);
        ctx.stroke();
      }
    }
    // Three hearts (secondary, C18) + blue-blood vessel to the head
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.48);
    ctx.quadraticCurveTo(-s * 0.05, -s * 0.3, 0, -s * 0.2);
    ctx.moveTo(-s * 0.13, -s * 0.52);
    ctx.lineTo(0, -s * 0.48);
    ctx.lineTo(s * 0.13, -s * 0.52);
    ctx.stroke();
    const beat = Math.max(0, Math.sin(o.heartPhase)) ** 3;
    drawIconicXrayHeart(ctx, 0, -s * 0.48, s * 0.04, beat);
    ctx.fillStyle = 'rgba(255, 59, 92, 0.85)';
    for (const e of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(e * s * 0.13, -s * 0.52, s * 0.022 * (1 + beat * 0.2), 0, Math.PI * 2);
      ctx.fill();
    }
    // Stomach + digestive gland (star; C9): fill level by chapter
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.78, s * 0.15 * thin, s * 0.11 * thin, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (o.stomachFill > 0.01) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.78, s * 0.15 * thin, s * 0.11 * thin, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = 'rgba(74, 222, 128, 0.6)';
      const fh = s * 0.22 * thin * o.stomachFill;
      ctx.fillRect(-s * 0.2, -s * 0.67 - fh, s * 0.4, fh);
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();

  // Near arms (lighter, with suckers, in front)
  let nerveArm: OcPt[] = [];
  arms.forEach(([a, c, l], i) => {
    if (i % 2 === 1) {
      const P = drawOctopusArm(ctx, x, y, a, s * l * 1.6, c, i, s * 0.22, base, xa, true, time);
      if (i === 5) nerveArm = P;
    }
  });

  const pt = (u: number, v: number): OcPt => {
    const c = Math.cos(tilt);
    const sn = Math.sin(tilt);
    return { x: x + (u * c - v * sn) * s, y: y + (u * sn + v * c) * s };
  };
  return {
    brain: pt(0, -0.18),
    optic: pt(0.09, -0.24),
    heart: pt(0, -0.48),
    gut: pt(0, -0.78),
    siphon: pt(0.32, -0.27),
    beak: pt(0, -0.04),
    nerve: nerveArm[7] ?? pt(0.4, 0.4),
  };
}

/** Tier B crab-like animal (Ch 1 prey and the Ch 3 unnamed egg thief, C11). */
function drawOctopusCrab(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, time: number, alpha: number): void {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = '#8a4a22';
  ctx.lineWidth = Math.max(1, r * 0.16);
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    for (const e of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + e * r * 0.7, y + r * 0.1 * i);
      ctx.lineTo(x + e * r * 1.5, y + r * (0.3 + 0.25 * i) + Math.sin(time * 6 + i) * 2);
      ctx.stroke();
    }
  }
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, 1, x, y, r * 1.2);
  g.addColorStop(0, '#e9a15a');
  g.addColorStop(1, '#8a4a22');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 240, 220, 0.5)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.3, y - r * 0.25, r * 0.25, r * 0.1, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Ch 1 dusk reef: house sunlit water (gradient, waterline band, soft shafts), Tier C kelp + fish haze, rocks, midden. */
function drawOctopusReefStage(
  ctx: CanvasRenderingContext2D,
  layout: OctopusActorScreenCoords,
  w: number,
  h: number,
  time: number
): void {
  const sY = Math.max(58, h * 0.12);
  const wv = (x: number) =>
    sY + Math.sin(x * 0.011 + time * 1.35) * 6 + Math.sin(x * 0.024 - time * 0.95) * 3 + Math.cos(x * 0.006 + time * 0.55) * 2.2;
  const bwv = (x: number) => sY - 4 + Math.sin(x * 0.009 - time * 0.85 + 1.4) * 4.8 + Math.cos(x * 0.02 + time * 0.65) * 2.2;
  const sky = ctx.createLinearGradient(0, 0, 0, sY + 18);
  sky.addColorStop(0, '#3b5f86');
  sky.addColorStop(0.5, '#8aa9c0');
  sky.addColorStop(0.85, '#e7c9a4');
  sky.addColorStop(1, '#efd9b8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, sY + 28);
  const trace = (fn: (x: number) => number) => {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 24; x += 24) ctx.lineTo(x, fn(x));
    ctx.lineTo(w, h);
    ctx.closePath();
  };
  ctx.fillStyle = 'rgba(28, 92, 100, 0.56)';
  trace(bwv);
  ctx.fill();
  ctx.save();
  trace(wv);
  ctx.clip();
  const water = ctx.createLinearGradient(0, sY - 10, 0, h);
  water.addColorStop(0, '#2f6f73');
  water.addColorStop(0.3, '#1d4f57');
  water.addColorStop(0.7, '#12343d');
  water.addColorStop(1, '#0a1f27');
  ctx.fillStyle = water;
  ctx.fillRect(0, sY - 20, w, h);
  ctx.fillStyle = 'rgba(159, 198, 201, 0.2)';
  ctx.beginPath();
  for (let x = 0; x <= w + 24; x += 24) ctx.lineTo(x, wv(x));
  for (let x = w + 24; x >= 0; x -= 24) ctx.lineTo(x, wv(x) + 17 + Math.sin(x * 0.018 - time * 1.6) * 5);
  ctx.fill();
  // Soft dusk shafts from the upper left (one light source)
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 6; i++) {
    const bx = w * (0.06 + i * 0.16) + Math.sin(time * 0.5 + i * 1.6) * 20;
    const top = wv(bx);
    const b = 40 + (i % 3) * 24;
    const k = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(time * 0.4 + i * 1.9));
    const g = ctx.createLinearGradient(bx, top, bx - 70, h * 0.85);
    g.addColorStop(0, `rgba(207, 227, 226, ${0.14 * k})`);
    g.addColorStop(0.6, `rgba(120, 180, 180, ${0.04 * k})`);
    g.addColorStop(1, 'rgba(120, 180, 180, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(bx - b * 0.42, top);
    ctx.lineTo(bx + b * 0.58, top);
    ctx.lineTo(bx + b * 1.25 - 74, h * 0.85);
    ctx.lineTo(bx - b * 0.9 - 74, h * 0.85);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(240, 253, 255, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= w + 24; x += 24) ctx.lineTo(x, wv(x));
  ctx.stroke();

  // Tier C kelp haze (fading toward the water colour) and distant fish
  for (let i = 0; i < 7; i++) {
    const kx = w * (0.06 + i * 0.15);
    const sw = Math.sin(time * 0.7 + i) * 14;
    ctx.strokeStyle = `rgba(111, 125, 58, ${0.22 + 0.06 * (i % 3)})`;
    ctx.lineWidth = 6 + (i % 3) * 2;
    ctx.beginPath();
    ctx.moveTo(kx, h);
    ctx.quadraticCurveTo(kx + sw, h * 0.6, kx + sw * 1.6, h * 0.25 + (i % 3) * 30);
    ctx.stroke();
  }
  ctx.save();
  ctx.fillStyle = 'rgba(51, 65, 85, 0.45)';
  for (let i = 0; i < 4; i++) {
    const fx = ((((i * 0.27 + time * 0.012) % 1.1) + 1.1) % 1.1) * w;
    const fy = h * (0.3 + i * 0.06);
    const fl = w * 0.035;
    ctx.beginPath();
    ctx.ellipse(fx, fy, fl, fl * 0.28, 0, 0, Math.PI * 2);
    ctx.moveTo(fx - fl * 0.9, fy);
    ctx.lineTo(fx - fl * 1.35, fy - fl * 0.3);
    ctx.lineTo(fx - fl * 1.35, fy + fl * 0.3);
    ctx.fill();
  }
  ctx.restore();

  // Rocky seabed just above the Story card, with the shell midden (C3)
  const floor = layout.floorY;
  const rock = ctx.createLinearGradient(0, floor - 20, 0, h);
  rock.addColorStop(0, '#3a4a4c');
  rock.addColorStop(1, '#141c1d');
  ctx.fillStyle = rock;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 40; x += 40) ctx.lineTo(x, floor + Math.sin(x * 0.013) * 12 + Math.cos(x * 0.031) * 5);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 7; i++) {
    const sx = layout.middenX - 30 + i * 10;
    const sy = layout.middenY + (i % 2) * 4 - (i === 3 ? 4 : 0);
    ctx.fillStyle = i % 3 === 0 ? '#d8cbb6' : '#e7dccb';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 6, 3.4, i, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90, 70, 50, 0.5)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
}

/** Ch 2–3 den: rock with a cave cutaway lit by soft ambient light (no sun); Tier B egg strings with back/front layers. */
function drawOctopusDenStage(
  ctx: CanvasRenderingContext2D,
  ep: OctopusLongWatchState,
  layout: OctopusActorScreenCoords,
  w: number,
  h: number,
  time: number,
  xa: number
): void {
  const { denCx: cx, denCy: cy, denRx: rx, denRy: ry } = layout;
  const rockG = ctx.createLinearGradient(0, 0, 0, h);
  rockG.addColorStop(0, '#26383a');
  rockG.addColorStop(1, '#121c1d');
  ctx.fillStyle = rockG;
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill('evenodd');
  // Rock texture flecks (static, cheap)
  ctx.fillStyle = 'rgba(80, 100, 102, 0.25)';
  for (let i = 0; i < 40; i++) {
    const fx = (i * 197) % w;
    const fy = (i * 113) % h;
    const dx = (fx - cx) / rx;
    const dy = (fy - cy) / ry;
    if (dx * dx + dy * dy < 1.05) continue;
    ctx.fillRect(fx, fy, 3 + (i % 3), 2);
  }
  const cg = ctx.createRadialGradient(cx, cy + ry * 0.3, 10, cx, cy, rx);
  cg.addColorStop(0, 'rgba(60, 96, 100, 0.6)');
  cg.addColorStop(1, 'rgba(8, 18, 22, 0.92)');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  // Drifting motes inside the den (state.time)
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
  for (let i = 0; i < 18; i++) {
    const mx = cx - rx + (((i * 71.3 + Math.sin(time * 0.3 + i) * 12) % (rx * 2)) + rx * 2) % (rx * 2);
    const my = cy - ry + (((i * 47.9 + time * 4) % (ry * 2)) + ry * 2) % (ry * 2);
    ctx.fillRect(mx, my, 1.6, 1.6);
  }
  ctx.restore();
  // Cave rim
  ctx.strokeStyle = 'rgba(12, 22, 24, 0.9)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Entrance stones (end of Ch 2): stack in from the lower left of the cave (visual only)
  if (ep.denSealed > 0.01) {
    for (let i = 0; i < 6; i++) {
      const k = Math.max(0, Math.min(1, ep.denSealed * 6 - i));
      if (k <= 0) continue;
      const sx = cx - rx * (0.98 - (i % 3) * 0.07);
      const sy = cy + ry * (0.62 - Math.floor(i / 3) * 0.2) + (1 - k) * 14;
      const sr = Math.max(5, rx * 0.06) * (0.8 + (i % 2) * 0.3);
      const g = ctx.createRadialGradient(sx - sr * 0.3, sy - sr * 0.4, 1, sx, sy, sr * 1.2);
      g.addColorStop(0, '#6b7b7c');
      g.addColorStop(1, '#2b3637');
      ctx.globalAlpha = k;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(sx, sy, sr * 1.2, sr, i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Egg strings hanging from the ceiling (C7, C26): back layer dimmer/smaller, front layer crisp
  const sprite = getOctopusEggSprite();
  const egg = Math.max(2.6, Math.min(w, h) * 0.0062);
  const full = Math.floor(ep.eggStrings);
  const partial = ep.eggStrings - full;
  const n = OCTOPUS_EGG_STRING_COUNT;
  for (const back of [true, false]) {
    for (let i = back ? 0 : 1; i < n; i += 2) {
      if (i > full) continue;
      const strAlpha = i < full ? 1 : partial;
      if (strAlpha <= 0.02) continue;
      const sx = cx - rx * 0.62 + i * ((rx * 1.24) / 13);
      const top = cy - ry * Math.sqrt(Math.max(0, 1 - ((sx - cx) / rx) ** 2)) + 8;
      const count = 8 + ((i * 5) % 5);
      ctx.save();
      ctx.globalAlpha = strAlpha * (back ? 0.55 : 1);
      ctx.strokeStyle = 'rgba(230, 220, 190, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, top - 8);
      ctx.lineTo(sx + Math.sin(time * 0.9 + i) * 1.5, top);
      ctx.stroke();
      for (let kk = 0; kk < count; kk++) {
        const ex = sx + Math.sin(time * 0.9 + i + kk * 0.5) * 1.5 * (1 + kk * 0.1);
        const ey = top + kk * egg * 2.3 + (back ? 4 : 0);
        const ew = egg * (back ? 0.85 : 1);
        const eh = egg * 1.45 * (back ? 0.85 : 1);
        if (sprite) ctx.drawImage(sprite, ex - ew, ey - eh, ew * 2, eh * 2);
        if (ep.embryoEyes > 0.02 && (kk + i) % 2 === 0) {
          ctx.fillStyle = `rgba(40, 30, 30, ${ep.embryoEyes * (0.45 + 0.45 * xa)})`;
          ctx.beginPath();
          ctx.arc(ex - egg * 0.25, ey, egg * 0.18, 0, Math.PI * 2);
          ctx.arc(ex + egg * 0.25, ey, egg * 0.18, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }
}

/** Ch 4 night: surface with the moon (no sun), waterline reflection band, single moon shaft, den mound. */
function drawOctopusReleaseStage(
  ctx: CanvasRenderingContext2D,
  layout: OctopusActorScreenCoords,
  w: number,
  h: number,
  time: number
): void {
  const sY = layout.surfaceY;
  const sky = ctx.createLinearGradient(0, 0, 0, sY);
  sky.addColorStop(0, '#0b1a2e');
  sky.addColorStop(1, '#2c4a66');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, sY);
  ctx.fillStyle = '#f4f0dc';
  ctx.beginPath();
  ctx.arc(w * 0.78, sY * 0.5, Math.min(18, sY * 0.22), 0, Math.PI * 2);
  ctx.fill();
  const water = ctx.createLinearGradient(0, sY, 0, h);
  water.addColorStop(0, '#3f7681');
  water.addColorStop(0.25, '#1c4650');
  water.addColorStop(1, '#071820');
  ctx.fillStyle = water;
  ctx.fillRect(0, sY, w, h - sY);
  ctx.fillStyle = 'rgba(159, 198, 201, 0.25)';
  ctx.beginPath();
  for (let x = 0; x <= w + 20; x += 20) ctx.lineTo(x, sY + 3 + Math.sin(x * 0.02 + time) * 3);
  for (let x = w + 20; x >= 0; x -= 20) ctx.lineTo(x, sY + 12 + Math.sin(x * 0.018 - time * 1.4) * 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(233, 238, 240, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let x = 0; x <= w + 20; x += 20) ctx.lineTo(x, sY + Math.sin(x * 0.02 + time) * 3);
  ctx.stroke();
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const k = 0.75 + 0.25 * Math.sin(time * 0.35);
  const g = ctx.createLinearGradient(0, sY, 0, h * 0.9);
  g.addColorStop(0, `rgba(232, 240, 242, ${0.16 * k})`);
  g.addColorStop(1, 'rgba(232, 240, 242, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(w * 0.74, sY);
  ctx.lineTo(w * 0.82, sY);
  ctx.lineTo(w * 0.9, h * 0.9);
  ctx.lineTo(w * 0.6, h * 0.9);
  ctx.fill();
  ctx.restore();
  // Seafloor and the den mound she guards
  const fl = layout.heroY + layout.s * 0.55;
  ctx.fillStyle = '#1a2b2c';
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 40; x += 40) ctx.lineTo(x, fl - layout.s * 0.1 + Math.sin(x * 0.01) * 10);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0c1618';
  ctx.beginPath();
  ctx.ellipse(layout.heroX, fl, layout.s * 1.6, layout.s * 1.1, 0, Math.PI, 0);
  ctx.fill();
}

/** Tier 4 Brood Card (DESIGN.md §9); Ch 3 calendar ring without month numbers (Q4). */
function drawOctopusBroodCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: OctopusLongWatchState,
  w: number,
  h: number
): void {
  const { x, y, w: cw, h: ch } = octopusBroodCardRect(w, h);
  const compact = w < 700;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 12, 28, 0.78)';
  ctx.strokeStyle = 'rgba(138, 232, 255, 0.36)';
  ctx.lineWidth = 1.2;
  rctx.roundRect(ctx, x, y, cw, ch, 14);
  ctx.fill();
  ctx.stroke();
  const accent = ep.chapter === 0 ? '#4ade80' : ep.chapter === 1 ? '#f4efe2' : ep.chapter === 2 ? '#fbbf24' : '#ffe9b8';
  ctx.fillStyle = accent;
  rctx.roundRect(ctx, x + 10, y + 8, cw - 20, 2.5, 1.25);
  ctx.fill();
  const pad = compact ? 8 : 12;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e2e8f0';
  ctx.font = compact ? '800 9px Outfit, sans-serif' : '800 10.5px Outfit, sans-serif';
  ctx.fillText('BROOD CARD', x + pad, y + 24);
  const rows: [string, string, string][] =
    ep.chapter === 0
      ? [['Meals', 'Hunting', '#4ade80'], ['Eggs', '—', '#f8fafc'], ['Water', '~10 °C', '#f8fafc']]
      : ep.chapter === 1
        ? [['Eggs', '~50,000', '#f8fafc'], ['Strings', '~250 each', '#f8fafc'], ['Meals', 'Stopped', '#fbbf24']]
        : ep.chapter === 2
          ? [['Time', 'Months pass', '#f8fafc'], ['Brood', '5–10 months', '#f8fafc'], ['Meals', 'None', '#fb7185']]
          : [['Hatching', 'Tonight', '#ffe9b8'], ['Babies', 'Thousands', '#f8fafc'], ['Meals', 'None', '#fb7185']];
  let ry = y + (compact ? 40 : 44);
  const step = compact ? 30 : 34;
  for (const [label, value, col] of rows) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = compact ? '600 9px Outfit, sans-serif' : '600 10.5px Outfit, sans-serif';
    ctx.fillText(label, x + pad, ry);
    ctx.fillStyle = col;
    ctx.font = compact ? '800 10.5px Nunito, sans-serif' : '800 12.5px Nunito, sans-serif';
    ctx.fillText(value, x + pad, ry + (compact ? 12 : 14));
    ry += step;
  }
  if (ep.chapter === 2) {
    // Calendar ring: fills over the chapter, no month numbers (Q4)
    const rcx = x + cw - (compact ? 20 : 26);
    const rcy = y + (compact ? 22 : 26);
    const r = compact ? 9 : 12;
    ctx.lineWidth = compact ? 3 : 4;
    ctx.strokeStyle = '#334155';
    ctx.beginPath();
    ctx.arc(rcx, rcy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#e8d9a8';
    ctx.beginPath();
    ctx.arc(rcx, rcy, r, -Math.PI / 2, -Math.PI / 2 + Math.max(0.02, ep.broodProgress) * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Renders Episode 21: Giant Pacific Octopus — "The Hunter Who Stopped Eating"
 * (Ch 1 dusk reef hunt, Ch 2–3 den chandelier and long watch, Ch 4 moonlit hatching; invertebrate 5-layer X-Ray).
 */
export function drawOctopusLongWatchEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: OctopusLongWatchState,
  w: number,
  h: number,
  time: number,
  xrayAlpha: number,
  hoveredFeature: string | null
): void {
  ep.sceneWidthPx = Math.max(320, w);
  ep.sceneHeightPx = Math.max(320, h);
  const xa = Math.max(0, Math.min(1, xrayAlpha));
  const layout = computeOctopusActorScreenCoords(ep, w, h);
  const s = layout.s;
  const storyT = getEpisodeStoryTime(ep);
  const exclusions: HudRect[] = [octopusBroodCardRect(w, h)];
  if (ep.scene === 'reef') {
    // Ch 1: keep labels, badges and X-Ray pills off the crab so the web pounce stays visible (esp. on phones).
    const cr = s * 0.26;
    exclusions.push({ x: layout.crabX - cr * 1.7, y: layout.crabY - cr * 1.2, w: cr * 3.4, h: cr * 2.4 });
  }
  const labelRects: HudRect[] = [];

  if (ep.scene === 'reef') drawOctopusReefStage(ctx, layout, w, h, time);
  else if (ep.scene === 'den') drawOctopusDenStage(ctx, ep, layout, w, h, time, xa);
  else drawOctopusReleaseStage(ctx, layout, w, h, time);

  // Supporting actors behind the hero
  if (ep.scene === 'reef') {
    // Ch 1 crab: pulled in under the web, then held below her while she drills (C3)
    const crabAlpha = 1 - 0.55 * ep.crabCaught;
    drawOctopusCrab(ctx, layout.crabX, layout.crabY, s * 0.26, time, crabAlpha);
  } else if (ep.scene === 'den' && ep.thiefApproach > 0.02) {
    const retreat = storyT > OCTOPUS_THIEF_CHASED_SEC ? 1 : 0;
    drawOctopusCrab(ctx, layout.thiefX, layout.thiefY, s * 0.18, time * (retreat ? 1.6 : 1), Math.min(1, ep.thiefApproach * 1.6));
  }

  // Siphon jets over the eggs (C10) / soft puff at hatching (C22 visual only)
  const jetTarget: OcPt =
    ep.scene === 'release'
      ? { x: layout.heroX + s * 0.6, y: layout.heroY - s * 2 }
      : { x: layout.denCx + layout.denRx * 0.2, y: layout.denCy - layout.denRy * 0.4 };

  // Tier A hero
  const inspect = beginHeroInspect(ctx, rctx);
  const organs = drawOctopusHero(ctx, layout.heroX, layout.heroY, s, layout.tilt, time, {
    pose: ep.scene === 'reef' ? 'hunt' : 'brood',
    webSpread: ep.scene === 'reef' ? ep.webSpread : 0,
    fade: ep.fade,
    xa,
    stomachFill: ep.stomachFill,
    opticGlow: ep.opticGlow,
    heartPhase: ep.heartPhase,
    heartRate: ep.heartRate,
    light: ep.scene === 'reef' ? 'sun' : ep.scene === 'den' ? 'den' : 'moon',
  });
  if (ep.siphonJet > 0.02 && ep.scene !== 'reef') {
    ctx.save();
    ctx.strokeStyle = 'rgba(191, 230, 234, 0.55)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) {
      const k = (time * 0.8 + i / 4) % 1;
      ctx.globalAlpha = (1 - k) * ep.siphonJet;
      ctx.beginPath();
      ctx.moveTo(organs.siphon.x, organs.siphon.y);
      ctx.quadraticCurveTo(
        ocLerp(organs.siphon.x, jetTarget.x, 0.5) + (i - 1.5) * 14,
        ocLerp(organs.siphon.y, jetTarget.y, 0.5) + 20,
        ocLerp(organs.siphon.x, jetTarget.x, k) + (i - 1.5) * 18,
        ocLerp(organs.siphon.y, jetTarget.y, k)
      );
      ctx.stroke();
    }
    ctx.restore();
  }
  // Ch 1 shell drill: a tiny glinting hole on the crab's shell (C3 visual)
  if (ep.scene === 'reef' && storyT > 19 && storyT < 30) {
    const g = 0.5 + 0.5 * Math.sin(time * 6);
    ctx.save();
    ctx.globalAlpha *= Math.min(1, (storyT - 19) / 1.5) * (1 - Math.max(0, (storyT - 28.5) / 1.5));
    ctx.fillStyle = `rgba(255, 244, 207, ${0.6 + 0.4 * g})`;
    ctx.beginPath();
    ctx.arc(layout.crabX - s * 0.05, layout.crabY - s * 0.12, 1.8 + g, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  endHeroInspect(ctx, inspect);

  // Ch 4 hatchlings: rising spiral of paralarvae from one cached sprite (C14)
  if (ep.scene === 'release') {
    const sprite = getOctopusBabySprite();
    const N = 260;
    const visible = Math.floor(N * Math.min(1, ep.hatch * 2.5));
    const mob = w < 700;
    const fromY = layout.denMouthY;
    const toY = layout.surfaceY + 30;
    if (sprite) {
      for (let i = 0; i < visible; i++) {
        const life = (time * 0.05 + i / N) % 1;
        const r = life * w * (mob ? 0.32 : 0.22);
        const bx = layout.denMouthX + Math.sin(life * 9 + i * 0.7) * r;
        const by = ocLerp(fromY, toY, life);
        ctx.globalAlpha = Math.min(1, (1 - life) * 1.6) * (0.6 + 0.4 * Math.sin(time * 3 + i));
        ctx.drawImage(sprite, bx - 6, by - 6, 12, 12);
      }
      ctx.globalAlpha = 1;
    }
  }

  // Hover rings for the 4 clickable targets
  const ring = (p: OcPt, rad: number, color: string) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };
  if (hoveredFeature === 'octopus_mother' || hoveredFeature === 'octopus_optic_glands') {
    const ringInspect = beginHeroInspect(ctx, rctx, false);
    if (hoveredFeature === 'octopus_mother') ring({ x: layout.mantleX, y: layout.mantleY }, Math.max(30, s * 0.7), '#e9805f');
    else ring(organs.optic, Math.max(18, s * 0.16), '#fbbf24');
    endHeroInspect(ctx, ringInspect);
  }
  if (hoveredFeature === 'octopus_egg_strings') ring({ x: layout.eggsX, y: layout.eggsY }, Math.max(30, layout.denRx * 0.45), '#f4efe2');
  if (hoveredFeature === 'octopus_hatchlings') ring({ x: layout.spiralX, y: layout.spiralY }, Math.max(34, s * 1.2), '#ffe9b8');

  // Tier 2 environmental callouts (DESIGN.md §9)
  if (ep.chapter === 0) {
    labelRects.push(
      drawOctopusEnvLabel(ctx, rctx, layout.middenX - 20, layout.middenY - 70, { x: layout.middenX, y: layout.middenY - 3 }, 'Shell midden', '#e7dccb', w, h, exclusions)
    );
  } else if (ep.chapter === 1 && ep.eggStrings > 3) {
    labelRects.push(
      drawOctopusEnvLabel(ctx, rctx, layout.denCx + layout.denRx * 0.35, layout.denCy - layout.denRy * 0.05, { x: layout.frontStringX, y: layout.frontStringY }, 'Egg strings • ~250 each', '#f4efe2', w, h, exclusions)
    );
  } else if (ep.chapter === 2 && ep.embryoEyes > 0.3) {
    labelRects.push(
      drawOctopusEnvLabel(ctx, rctx, layout.denCx + layout.denRx * 0.35, layout.denCy - layout.denRy * 0.05, { x: layout.frontStringX, y: layout.frontStringY }, 'Tiny eyes appear', '#f4efe2', w, h, exclusions)
    );
  } else if (ep.chapter === 3 && ep.hatch > 0.1) {
    labelRects.push(
      drawOctopusEnvLabel(ctx, rctx, layout.spiralX - s * 2.4, layout.spiralY - s * 0.6, { x: layout.spiralX, y: layout.spiralY }, 'Babies swim to the light', '#ffe9b8', w, h, exclusions)
    );
  }

  // Tier 3 story-beat badges (≤ 5 words, < 4 s)
  const badgeEx = [...exclusions, ...labelRects];
  const badges: (HudRect | null)[] = [
    drawOctopusBadge(ctx, rctx, layout.crabX, layout.crabY - s * 1.9, 'Web pounce!', '#e9805f', ep.pounceBadgeAlpha, w, h, badgeEx),
    drawOctopusBadge(ctx, rctx, layout.denCx - layout.denRx * 0.6, layout.denCy - layout.denRy * 0.2, 'Hunting stops', '#fbbf24', ep.huntingStopsBadgeAlpha, w, h, badgeEx),
    drawOctopusBadge(ctx, rctx, layout.thiefX + s * 0.4, layout.thiefY - s * 0.9, 'Egg thief chased off', '#fb7185', ep.thiefBadgeAlpha, w, h, badgeEx),
    drawOctopusBadge(ctx, rctx, w * 0.45, 0, 'Hatching night', '#ffe9b8', ep.hatchBadgeAlpha, w, h, badgeEx),
  ];
  for (const b of badges) if (b) labelRects.push(b);

  // Tier 4 Brood Card
  drawOctopusBroodCard(ctx, rctx, ep, w, h);

  // Layer 5: upright museum pills (DESIGN.md §8), HUD-safe via layoutXrayOrganPills
  if (xa > 0.04) {
    const pills =
      ep.chapter === 0
        ? [
            { organ: organs.gut, slot: { x: organs.gut.x - 110, y: organs.gut.y - 30 }, text: 'Stomach • filling', color: '#4ade80' },
            { organ: organs.beak, slot: { x: organs.beak.x + 110, y: organs.beak.y + 50 }, text: 'Beak • shell driller', color: '#e2f4ff' },
            { organ: organs.brain, slot: { x: organs.brain.x + 110, y: organs.brain.y - 40 }, text: 'Brain', color: '#f472b6' },
            { organ: organs.heart, slot: { x: organs.heart.x - 120, y: organs.heart.y + 34 }, text: '3 hearts • blue blood', color: '#ff5c7c' },
          ]
        : ep.chapter === 1
          ? [
              { organ: organs.gut, slot: { x: organs.gut.x - 110, y: organs.gut.y - 20 }, text: 'Stomach • emptying', color: '#4ade80' },
              { organ: organs.optic, slot: { x: organs.optic.x + 110, y: organs.optic.y - 40 }, text: 'Optic glands', color: '#fbbf24' },
              { organ: organs.siphon, slot: { x: organs.siphon.x + 100, y: organs.siphon.y + 40 }, text: 'Siphon • fresh water', color: '#7dd3fc' },
            ]
          : ep.chapter === 2
            ? [
                { organ: organs.gut, slot: { x: organs.gut.x - 110, y: organs.gut.y - 20 }, text: 'Stomach • empty', color: '#4ade80' },
                { organ: organs.optic, slot: { x: organs.optic.x + 110, y: organs.optic.y - 40 }, text: 'Optic glands', color: '#fbbf24' },
                { organ: organs.nerve, slot: { x: organs.nerve.x + 90, y: organs.nerve.y + 30 }, text: 'Arm nerves • cleaning', color: '#7dd3fc' },
              ]
            : [
                { organ: organs.optic, slot: { x: organs.optic.x - 120, y: organs.optic.y - 50 }, text: 'Optic glands', color: '#fbbf24' },
                { organ: organs.gut, slot: { x: organs.gut.x + 120, y: organs.gut.y - 40 }, text: 'Stomach • empty', color: '#4ade80' },
              ];
    drawXrayOrganPills(ctx, rctx, pills, w, h, xa, { exclusions: [...exclusions, ...labelRects], onHero: true });
  }
}
// Episode 22: Humboldt Squid — "The Red Devil's Double Life"
// ============================================================================

let _lanternfishSprite: HTMLCanvasElement | null = null;
function getLanternfishSprite(): HTMLCanvasElement | null {
  if (_lanternfishSprite || typeof document === 'undefined') return _lanternfishSprite;
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 24;
  const g = c.getContext('2d');
  if (!g) return null;
  // Shaded body (lit top / darker belly)
  const bg = g.createLinearGradient(0, 5, 0, 19);
  bg.addColorStop(0, '#64748b');
  bg.addColorStop(1, '#1e293b');
  g.fillStyle = bg;
  g.beginPath();
  g.ellipse(22, 12, 14, 5.5, 0, 0, Math.PI * 2);
  g.fill();
  // Tail fork
  g.beginPath();
  g.moveTo(35, 12);
  g.lineTo(44, 6);
  g.lineTo(41, 12);
  g.lineTo(44, 18);
  g.closePath();
  g.fill();
  // Eye + specular
  g.fillStyle = '#0f172a';
  g.beginPath();
  g.arc(13, 11, 2.2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#e0f2fe';
  g.beginPath();
  g.arc(12.4, 10.4, 0.7, 0, Math.PI * 2);
  g.fill();
  // Belly photophores
  g.fillStyle = '#7dd3fc';
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.arc(15 + i * 4.5, 16, 1.1, 0, Math.PI * 2);
    g.fill();
  }
  _lanternfishSprite = c;
  return _lanternfishSprite;
}

function drawHumboldtSquidActor(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  cx: number,
  cy: number,
  L: number,
  pitchRad: number,
  time: number,
  mantlePulse: number,
  xrayAlpha: number,
  options: {
    isHero: boolean;
    backlitGlow: number;
    flicker: number;
    flashRedWhite: number;
    oxygenLevel: number;
    stomachFill: number;
    strikeU: number;
    beakGape: number;
    alpha?: number;
    hovered?: boolean;
  }
): {
  heart: { x: number; y: number };
  beak: { x: number; y: number };
  nerve: { x: number; y: number };
  photophores: { x: number; y: number };
} {
  const k = L / 180;
  const xa = Math.max(0, Math.min(1, xrayAlpha));
  const skinAlpha = (1 - 0.74 * xa) * (options.alpha ?? 1);
  const cos = Math.cos(pitchRad);
  const sin = Math.sin(pitchRad);
  const toScreen = (u: number, v: number) => ({
    x: cx + (u * cos - v * sin) * k,
    y: cy + (u * sin + v * cos) * k,
  });

  const strike = evaluateTentacleStrike(options.strikeU);
  const squeeze = 1 - 0.22 * mantlePulse;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(pitchRad);
  ctx.scale(k, k);

  if (options.hovered) {
    ctx.save();
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(10, 0, 78, 30, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Far fin & far arms (Tier A near/far appendages)
  ctx.save();
  ctx.globalAlpha = skinAlpha * 0.72;
  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath();
  ctx.moveTo(46, -6 * squeeze);
  ctx.quadraticCurveTo(72, -34, 86, -4);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const wy = -8 + i * 5;
    const wave = Math.sin(time * 2.4 + i * 1.1) * 4;
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-28, wy);
    ctx.quadraticCurveTo(-56, wy + wave, -82, wy - wave * 0.7);
    ctx.stroke();
  }
  ctx.restore();

  // Natural skin body (mantle + head)
  if (skinAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = skinAlpha;

    // Backlit deep glow (Ch1)
    if (options.backlitGlow > 0.05) {
      rctx.drawGlowSprite(ctx, 22, 0, 68, 28, 'humboldt_backlit', 253, 164, 175, 0.28 * options.backlitGlow);
    }

    // Flashing red-white-red (Ch3) or crimson countershading
    const isWhiteFlash = options.flashRedWhite > 0.5 && Math.sin(time * 18) > 0;
    const mGrad = ctx.createLinearGradient(0, -24 * squeeze, 0, 24 * squeeze);
    if (isWhiteFlash) {
      mGrad.addColorStop(0, '#fde8e8');
      mGrad.addColorStop(0.55, '#fca5a5');
      mGrad.addColorStop(1, '#fecaca');
    } else {
      mGrad.addColorStop(0, '#dc2626');
      mGrad.addColorStop(0.5, '#991b1b');
      mGrad.addColorStop(1, '#450a0a');
    }

    // Torpedo mantle
    ctx.fillStyle = mGrad;
    ctx.beginPath();
    ctx.moveTo(-14, -18 * squeeze);
    ctx.quadraticCurveTo(36, -24 * squeeze, 84, 0);
    ctx.quadraticCurveTo(36, 24 * squeeze, -14, 18 * squeeze);
    ctx.closePath();
    ctx.fill();

    // Dorsal rim highlight (consistent top-down light)
    ctx.strokeStyle = 'rgba(254, 202, 202, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -16 * squeeze);
    ctx.quadraticCurveTo(34, -21 * squeeze, 78, -2);
    ctx.stroke();

    // Wrapping chromatophore speckle / Ch2 flicker waves
    ctx.fillStyle = isWhiteFlash ? 'rgba(220,38,38,0.35)' : 'rgba(254,226,226,0.22)';
    for (let i = 0; i < 8; i++) {
      const sx = -2 + i * 9;
      const sy = Math.sin(i * 1.9 + time * (options.flicker > 0.1 ? 6 : 0)) * 10 * squeeze;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 2.2, 1.3, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Head & funnel
    ctx.fillStyle = isWhiteFlash ? '#fca5a5' : '#991b1b';
    ctx.beginPath();
    ctx.ellipse(-24, 0, 14, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Funnel tube
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(-12, 11);
    ctx.lineTo(-22, 18);
    ctx.lineTo(-4, 16);
    ctx.closePath();
    ctx.fill();

    // Intake ("suck") water streamlines into the mantle collar when mantle expands
    if (options.isHero && mantlePulse < -0.06) {
      const intakeA = Math.min(1, (-mantlePulse - 0.06) / 0.3) * 0.55;
      ctx.save();
      ctx.strokeStyle = `rgba(125, 211, 252, ${intakeA.toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-26, side * 28);
        ctx.quadraticCurveTo(-18, side * 24, -10, side * 16 * squeeze);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Squirt ("spit") jet plume & vortex ring shooting out of the funnel
    if (options.isHero && mantlePulse > 0.35) {
      const jetA = Math.min(1, (mantlePulse - 0.35) / 0.65);
      ctx.save();
      const jg = ctx.createLinearGradient(-18, 17, -64, 34);
      jg.addColorStop(0, `rgba(186, 230, 253, ${(0.55 * jetA).toFixed(2)})`);
      jg.addColorStop(1, 'rgba(56, 232, 255, 0)');
      ctx.fillStyle = jg;
      ctx.beginPath();
      ctx.moveTo(-16, 15);
      ctx.lineTo(-64 - 22 * jetA, 28 + 8 * jetA);
      ctx.lineTo(-56 - 20 * jetA, 40 + 10 * jetA);
      ctx.lineTo(-14, 19);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `rgba(186, 230, 253, ${(0.45 * jetA).toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(-44 - 16 * jetA, 29 + 5 * jetA, 4, 8, 0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Near fin (translucent outer rim)
    ctx.fillStyle = isWhiteFlash ? 'rgba(254,202,202,0.85)' : 'rgba(185,28,28,0.88)';
    ctx.beginPath();
    ctx.moveTo(46, 5 * squeeze);
    ctx.quadraticCurveTo(72, 34, 86, 3);
    ctx.closePath();
    ctx.fill();

    // Eye + specular
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(-24, -4, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(-25.5, -5.5, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Near arms
    for (let i = 0; i < 4; i++) {
      const wy = -7 + i * 4.8;
      const wave = Math.sin(time * 2.8 + i * 0.9) * 4.5;
      ctx.strokeStyle = isWhiteFlash ? '#fecaca' : '#b91c1c';
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-34, wy);
      ctx.quadraticCurveTo(-60, wy + wave, -86, wy + wave * 0.6);
      ctx.stroke();
    }

    // Shooting tentacles (Ch3 replay)
    if (strike.tentacleExt > 0.02) {
      const reach = -34 - 76 * strike.tentacleExt;
      for (const ty of [-3, 3]) {
        ctx.strokeStyle = '#fca5a5';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-34, ty);
        ctx.lineTo(reach, ty * (1 - 0.5 * strike.clubGrip));
        ctx.stroke();
        // Club + toothed suckerin rings
        ctx.fillStyle = '#fecaca';
        ctx.beginPath();
        ctx.ellipse(reach, ty * (1 - 0.5 * strike.clubGrip), 7, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        if (options.isHero && strike.clubGrip > 0.2) {
          ctx.fillStyle = '#fde047';
          for (let s = -4; s <= 4; s += 4) {
            ctx.beginPath();
            ctx.arc(reach + s, ty * (1 - 0.5 * strike.clubGrip), 1.1, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
    ctx.restore();
  }

  // Layers 2–4: 5-Layer Radiographic Glass X-Ray
  if (options.isHero && xa > 0.02) {
    ctx.save();
    ctx.globalAlpha = xa;

    // Optional O2 wash inside glass (<= 0.28)
    ctx.fillStyle = `rgba(129, 140, 248, ${(0.10 + 0.12 * options.oxygenLevel).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(-14, -18 * squeeze);
    ctx.quadraticCurveTo(36, -24 * squeeze, 84, 0);
    ctx.quadraticCurveTo(36, 24 * squeeze, -14, 18 * squeeze);
    ctx.closePath();
    ctx.fill();

    // Glass shell cyan rim
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Structural layer (gladius pen + cartilage cranium + beak + arm rods)
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, -10 * squeeze);
    ctx.quadraticCurveTo(34, -12 * squeeze, 78, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-24, 0, 9.5, 0, Math.PI * 2);
    ctx.stroke();
    // Hard-to-soft beak
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-33, -2 - 3 * options.beakGape);
    ctx.lineTo(-40, 0);
    ctx.lineTo(-33, 2 + 3 * options.beakGape);
    ctx.closePath();
    ctx.fill();

    // Violet-blue hemocyanin vessels (saturation tied to O2, C17)
    const vAlpha = 0.28 + 0.58 * options.oxygenLevel;
    ctx.strokeStyle = `rgba(129, 140, 248, ${vAlpha.toFixed(2)})`;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(16, 2);
    ctx.lineTo(-18, 0);
    ctx.moveTo(16, 2);
    ctx.lineTo(54, 0);
    ctx.stroke();

    // Gills & 2 branchial hearts (#fb7185)
    ctx.fillStyle = '#fb7185';
    for (const gy of [-7, 7]) {
      ctx.beginPath();
      ctx.ellipse(8, gy, 8, 3, gy > 0 ? 0.25 : -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(13, gy * 0.7, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Systemic heart (#ff3b5c + glow)
    const hb = 1 + 0.14 * Math.sin(time * 5);
    rctx.drawGlowSprite(ctx, 18, 2, 14 * hb, 12 * hb, 'hb_heart', 255, 59, 92, 0.45);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.arc(18, 2, 4.2 * hb, 0, Math.PI * 2);
    ctx.fill();

    // Brain (#f472b6)
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.ellipse(-24, 0, 4.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stomach (#4ade80, fills after Ch3 catch)
    ctx.fillStyle = options.stomachFill > 0.3 ? '#4ade80' : 'rgba(74, 222, 128, 0.35)';
    ctx.beginPath();
    ctx.ellipse(38, 4, 8 + 4 * options.stomachFill, 4.2 + 2 * options.stomachFill, 0, 0, Math.PI * 2);
    ctx.fill();

    // Giant nerve fibres (#facc15, flash on jet pulse)
    const nerveGlow = 0.55 + 0.45 * mantlePulse;
    ctx.strokeStyle = `rgba(250, 204, 21, ${nerveGlow.toFixed(2)})`;
    ctx.lineWidth = 1.6 + 1.2 * mantlePulse;
    ctx.beginPath();
    ctx.moveTo(-18, -2);
    ctx.lineTo(14, -7 * squeeze);
    ctx.lineTo(54, -4 * squeeze);
    ctx.stroke();

    // Photophores (#fda4af)
    ctx.fillStyle = '#fda4af';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(12 + i * 10, (i % 2 === 0 ? -5 : 6) * squeeze, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  ctx.restore();
  return {
    heart: toScreen(18, 2),
    beak: toScreen(-35, 0),
    nerve: toScreen(24, -7),
    photophores: toScreen(42, 4),
  };
}

function drawHumboldtSquidCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: HumboldtSquidState,
  w: number,
  h: number
): void {
  const rect = humboldtCardRect(w, h);
  ctx.save();
  ctx.fillStyle = 'rgba(8, 22, 38, 0.78)';
  ctx.strokeStyle = 'rgba(248, 113, 113, 0.38)';
  ctx.lineWidth = 1;
  rctx.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.stroke();

  const pad = 10;
  ctx.font = '700 9.5px "Outfit", sans-serif';
  ctx.fillStyle = '#fda4af';
  ctx.fillText('OXYGEN (TREND)', rect.x + pad, rect.y + 18);

  // Qualitative trend bar (no %, C4)
  const barW = rect.w - pad * 2;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  rctx.roundRect(ctx, rect.x + pad, rect.y + 24, barW, 7, 3.5);
  ctx.fill();
  ctx.fillStyle = ep.oxygenLevel < 0.35 ? '#818cf8' : '#38e8ff';
  rctx.roundRect(ctx, rect.x + pad, rect.y + 24, Math.max(6, barW * ep.oxygenLevel), 7, 3.5);
  ctx.fill();

  ctx.font = '600 10px "Nunito", sans-serif';
  ctx.fillStyle = '#e2f4ff';
  ctx.fillText(ep.oxygenLabel, rect.x + pad, rect.y + 44);

  ctx.font = '700 9.5px "Outfit", sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('DEPTH BAND', rect.x + pad, rect.y + 64);
  ctx.font = '700 12px "Outfit", sans-serif';
  ctx.fillStyle = '#f8fafc';
  const depthBand =
    ep.chapter === 0
      ? '~300 m'
      : ep.chapter === 1
        ? '300 → 25 m'
        : ep.chapter === 2
          ? '~20 m'
          : '20 → 300 m';
  ctx.fillText(depthBand, rect.x + pad, rect.y + 80);

  ctx.font = '700 9.5px "Outfit", sans-serif';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText('LANTERNFISH', rect.x + pad, rect.y + 100);
  ctx.font = '700 13px "Outfit", sans-serif';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText(`${ep.catchesCount} / 1`, rect.x + pad, rect.y + 116);
  ctx.restore();
}

export function drawHumboldtSquidEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: HumboldtSquidState,
  w: number,
  h: number,
  time: number,
  xrayAlpha: number,
  hoveredFeature: EpisodeFeatureId | null
): void {
  const coords = computeHumboldtActorScreenCoords(ep, w, h);
  const climbProgress = ep.chapter === 1 ? Math.max(0, Math.min(1, (295 - ep.depthM) / 270)) : 1;
  const targetSurfaceY = Math.max(58, h * 0.14);
  let waterTopY = 0;
  let surfaceShows = false;
  if (ep.chapter === 1) {
    if (climbProgress > 0.72) {
      surfaceShows = true;
      const u = (climbProgress - 0.72) / 0.28;
      waterTopY = targetSurfaceY * (u * u * (3 - 2 * u));
    }
  } else if (ep.chapter === 2 || ep.chapter === 3) {
    surfaceShows = true;
    waterTopY = targetSurfaceY;
  }

  // 1. Sky + Water column (depth gradient, light shafts / night stars, waterline meniscus)
  if (surfaceShows && waterTopY > 1) {
    const sky = ctx.createLinearGradient(0, 0, 0, waterTopY);
    if (ep.chapter === 1) {
      sky.addColorStop(0, '#1e293b');
      sky.addColorStop(1, '#d97706');
    } else if (ep.chapter === 2) {
      sky.addColorStop(0, '#070b14');
      sky.addColorStop(1, '#0b1220');
    } else {
      sky.addColorStop(0, '#64748b');
      sky.addColorStop(1, '#f3d9b1');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, waterTopY);

    // Stars above waterline in night chapter (Ch3)
    if (ep.chapter === 2) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.7)';
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 193) % 97) * 0.01 * w;
        const sy = ((i * 71) % 85) * 0.01 * (waterTopY - 6);
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }
    }
  }

  const wg = ctx.createLinearGradient(0, waterTopY, 0, h);
  if (ep.chapter === 0) {
    wg.addColorStop(0, '#0f2a3d');
    wg.addColorStop(0.55, '#0a1e2e');
    wg.addColorStop(1, '#06121d');
  } else if (ep.chapter === 1) {
    const lerp = (a: number, b: number) => Math.round(a + (b - a) * climbProgress);
    wg.addColorStop(0, `rgb(${lerp(15, 22)}, ${lerp(42, 74)}, ${lerp(61, 102)})`);
    wg.addColorStop(1, `rgb(${lerp(6, 10)}, ${lerp(18, 34)}, ${lerp(29, 54)})`);
  } else if (ep.chapter === 2) {
    wg.addColorStop(0, '#071a2b');
    wg.addColorStop(1, '#030c16');
  } else {
    wg.addColorStop(0, '#1a5d78');
    wg.addColorStop(0.5, '#0f2a3d');
    wg.addColorStop(1, '#06121d');
  }
  ctx.fillStyle = wg;
  ctx.fillRect(0, waterTopY, w, h - waterTopY);

  // Waterline reflection band + weak dusk/dawn shafts (Ch2 shafts fade in as squid nears surface)
  if (surfaceShows && waterTopY > 2) {
    ctx.strokeStyle = ep.chapter === 2 ? 'rgba(56, 232, 255, 0.35)' : 'rgba(253, 224, 171, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, waterTopY);
    for (let x = 0; x <= w; x += 24) {
      ctx.lineTo(x, waterTopY + Math.sin(x * 0.03 + time * 1.8) * 2.5);
    }
    ctx.stroke();
  }

  if ((ep.chapter === 1 && climbProgress > 0.45) || ep.chapter === 3) {
    const shaftA = ep.chapter === 1 ? Math.min(1, (climbProgress - 0.45) / 0.4) * 0.06 : 0.045;
    ctx.save();
    ctx.fillStyle = `rgba(253, 224, 171, ${shaftA.toFixed(3)})`;
    for (let i = 0; i < 4; i++) {
      const sx = w * (0.18 + i * 0.22);
      ctx.beginPath();
      ctx.moveTo(sx, waterTopY);
      ctx.lineTo(sx + 60, waterTopY);
      ctx.lineTo(sx - 20, h);
      ctx.lineTo(sx - 110, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Ch2 scrolling depth ticks (250 m -> 50 m) sweeping downward at true climb speed
  if (ep.chapter === 1) {
    ctx.save();
    ctx.font = '600 10.5px "Outfit", sans-serif';
    for (const d of [250, 200, 150, 100, 50]) {
      const dy = h * 0.5 + (d - ep.depthM) * 4.5;
      if (dy > waterTopY + 12 && dy < h - 24) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.moveTo(20, dy);
        ctx.lineTo(w - 20, dy);
        ctx.stroke();
        ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.fillText(`${d} m`, 22, dy - 5);
      }
    }
    ctx.restore();
  }

  // Low-O2 gradient band in Ch1 & Ch4 (gradient, never a hard line, C15)
  const envLabelRects: HudRect[] = [];
  if (ep.chapter === 0 || ep.chapter === 3) {
    const o2Top = h * 0.50;
    const o2Grad = ctx.createLinearGradient(0, o2Top, 0, h);
    o2Grad.addColorStop(0, 'rgba(100, 116, 139, 0)');
    o2Grad.addColorStop(0.45, 'rgba(100, 116, 139, 0.14)');
    o2Grad.addColorStop(1, 'rgba(15, 23, 42, 0.26)');
    ctx.fillStyle = o2Grad;
    ctx.fillRect(0, o2Top, w, h - o2Top);

    ctx.save();
    ctx.font = '700 10.5px "Outfit", sans-serif';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
    const lx = 18;
    const ly = o2Top + 14;
    ctx.fillText('LESS OXYGEN ↓', lx, ly);
    envLabelRects.push({ x: lx - 4, y: ly - 14, w: 112, h: 20 });
    ctx.restore();
  }

  // Ambient marine snow + Ch2 fast downward water-rush parallax (driven by state.time)
  if (ep.chapter === 1) {
    const rushSpeed = 165 + 160 * Math.max(0, ep.mantlePulse);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.24)';
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 32; i++) {
      const sx = ((i * 151) % (w - 40)) + 20;
      const sy = ((i * 97 + time * rushSpeed) % (h - waterTopY)) + waterTopY;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, Math.min(h, sy + 18 + 14 * Math.max(0, ep.mantlePulse)));
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(203, 213, 225, 0.28)';
    for (let i = 0; i < 36; i++) {
      const sx = ((i * 137 + time * (4 + (i % 5))) % (w + 40)) - 20;
      const sy = ((i * 89 + time * (6 + (i % 4))) % (h - waterTopY)) + waterTopY;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.2 + (i % 2) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Tier C: distant hazed squid shoal
  ctx.save();
  ctx.globalAlpha = 0.24;
  for (let i = 0; i < 4; i++) {
    const bx = w * (0.14 + i * 0.19) + Math.sin(time * 0.7 + i) * 14;
    const by = h * (0.28 + (i % 2) * 0.14);
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(bx, by, 26, 7, -0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Tier B: Neighbour squid (Ch1 backlit glow, Ch3 red-white-red flashing)
  if (ep.chapter === 0 || ep.chapter === 2) {
    drawHumboldtSquidActor(ctx, rctx, coords.neighbourX, coords.neighbourY, coords.L * 0.62, 0.08, time + 1.2, 0.18, 0, {
      isHero: false,
      backlitGlow: ep.chapter === 0 ? 1 : 0,
      flicker: 0,
      flashRedWhite: ep.chapter === 2 ? 1 : 0,
      oxygenLevel: ep.oxygenLevel,
      stomachFill: 0,
      strikeU: 0,
      beakGape: 0,
      alpha: 0.88,
    });
  }

  // Tier B: Lanternfish column (> 20 cached sprites in Ch2; target in Ch3)
  const lfSprite = getLanternfishSprite();
  if (ep.chapter === 1 && lfSprite) {
    for (let i = 0; i < 24; i++) {
      const fx = w * 0.16 + (i % 5) * 34 + Math.sin(time * 1.6 + i) * 8;
      const fy = waterTopY + 60 + ((i * 22 + time * 18) % Math.max(120, h * 0.56));
      ctx.drawImage(lfSprite, fx - 24, fy - 12);
    }
    ctx.save();
    ctx.font = '600 11px "Nunito", sans-serif';
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('Lanternfish rising', w * 0.14, Math.max(waterTopY + 38, h * 0.28));
    ctx.restore();
  } else if (ep.chapter === 2 && lfSprite && ep.catchesCount === 0) {
    ctx.save();
    if (hoveredFeature === 'humboldt_lanternfish') {
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(coords.lanternfishX, coords.lanternfishY, 24, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.drawImage(lfSprite, coords.lanternfishX - 24, coords.lanternfishY - 12);
    ctx.restore();
  }

  // Ch4: Tuna lingering higher (Tier B) + Sperm whale (Tier B) + escape effects
  if (ep.chapter === 3) {
    // Tuna higher up
    ctx.save();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(w * 0.24, h * 0.28, 36, 11, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(203, 213, 225, 0.45)';
    ctx.beginPath();
    ctx.ellipse(w * 0.24, h * 0.28 + 4, 28, 4, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Sperm whale (Tier B)
    if (ep.whaleApproach > 0.02) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, ep.whaleApproach * 1.6);
      const wx = coords.whaleX;
      const wy = coords.whaleY;
      const wgWhale = ctx.createLinearGradient(wx, wy - 36, wx, wy + 36);
      wgWhale.addColorStop(0, '#475569');
      wgWhale.addColorStop(1, '#1e293b');
      ctx.fillStyle = wgWhale;
      ctx.beginPath();
      ctx.moveTo(wx - 110, wy - 28);
      ctx.quadraticCurveTo(wx, wy - 36, wx + 135, wy - 12);
      ctx.lineTo(wx + 135, wy + 12);
      ctx.quadraticCurveTo(wx, wy + 34, wx - 110, wy + 22);
      ctx.closePath();
      ctx.fill();
      // Lower jaw opening near missed ink
      const jawOpen = ep.missedBadgeAlpha > 0.1 ? 0.28 : 0.06;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(wx - 45, wy + 16);
      ctx.lineTo(wx - 102, wy + 18 + 26 * jawOpen);
      ctx.stroke();
      // Whale eye + specular
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(wx - 58, wy + 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(wx - 59, wy + 1, 1.1, 0, Math.PI * 2);
      ctx.fill();
      // Plankton sparkles around whale head (C24, visual only)
      ctx.fillStyle = 'rgba(125, 211, 252, 0.65)';
      for (let i = 0; i < 8; i++) {
        const px = wx - 116 + Math.sin(time * 5 + i) * 14;
        const py = wy - 24 + i * 7;
        ctx.fillRect(px, py, 2, 2);
      }
      if (hoveredFeature === 'humboldt_sperm_whale') {
        ctx.strokeStyle = 'rgba(56, 232, 255, 0.7)';
        ctx.lineWidth = 2;
        ctx.strokeRect(wx - 120, wy - 42, 260, 84);
      }
      ctx.restore();
    }

    // Water-push ripple rings (C20, near-field only)
    if (ep.waterPushAlpha > 0.02) {
      ctx.save();
      ctx.strokeStyle = `rgba(56, 232, 255, ${(0.65 * ep.waterPushAlpha).toFixed(2)})`;
      ctx.lineWidth = 2;
      for (let r = 0; r < 3; r++) {
        ctx.beginPath();
        ctx.arc(coords.heroX + 26, coords.heroY, 22 + r * 18 + (1 - ep.waterPushAlpha) * 20, -0.8, 0.8);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Ink cloud (C22)
    if (ep.inkAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = ep.inkAlpha * 0.82;
      ctx.fillStyle = '#090d16';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(
          coords.inkX + Math.sin(i * 1.7) * 24,
          coords.inkY + Math.cos(i * 2.1) * 16,
          24 + (i % 3) * 10,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Tier A Hero Humboldt Squid (with 2x Inspect Zoom; Ch4 dims & fades 17-24 s)
  const ch4Fade =
    ep.chapter === 3 ? Math.max(0.18, 1 - Math.max(0, getEpisodeStoryTime(ep) - 89) / 7) : 1;
  const heroGroupInspected = beginHeroInspect(ctx, rctx);
  const heroOrgans = drawHumboldtSquidActor(
    ctx,
    rctx,
    coords.heroX,
    coords.heroY,
    coords.L,
    ep.heroPitchRad,
    time,
    ep.mantlePulse,
    xrayAlpha,
    {
      isHero: true,
      backlitGlow: ep.chapter === 0 ? 1 : 0,
      flicker: ep.chapter === 1 ? 1 : 0,
      flashRedWhite: ep.chapter === 2 ? 1 : 0,
      oxygenLevel: ep.oxygenLevel,
      stomachFill: ep.stomachFill,
      strikeU: ep.chapter === 2 ? ep.strikeU : 0,
      beakGape: ep.beakGape,
      alpha: ch4Fade,
      hovered: hoveredFeature === 'humboldt_squid' || hoveredFeature === 'humboldt_beak',
    }
  );
  endHeroInspect(ctx, heroGroupInspected);

  // Ch3 Rewind cyan flash & Slow-Mo vignette
  if (ep.rewindFlash > 0.02) {
    ctx.save();
    ctx.fillStyle = `rgba(56, 232, 255, ${(0.18 * ep.rewindFlash).toFixed(2)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  if (ep.slowMoBlend > 0.02) {
    ctx.save();
    ctx.strokeStyle = `rgba(56, 232, 255, ${(0.28 * ep.slowMoBlend).toFixed(2)})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.restore();
  }

  // Tier 3 Story-beat badges (top-centre band, y >= 136)
  let tier3Text: string | null = null;
  if (ep.chapter === 2) {
    if (ep.ch3Beat === 'real_speed') tier3Text = 'REAL SPEED';
    else if (ep.ch3Beat === 'rewind') tier3Text = '↺ REWIND';
    else if (ep.ch3Beat === 'slow_mo') tier3Text = '↺ SLOW-MO REPLAY';
  } else if (ep.chapter === 3) {
    if (ep.waterPushAlpha > 0.2) tier3Text = 'Water push!';
    else if (ep.escapeJetAlpha > 0.2) tier3Text = 'Ink + jet!';
    else if (ep.missedBadgeAlpha > 0.2) tier3Text = 'Missed!';
  }
  if (tier3Text) {
    ctx.save();
    ctx.font = '800 12px "Outfit", sans-serif';
    const tw = ctx.measureText(tier3Text).width + 26;
    const bx = (w - tw) / 2;
    const by = 140;
    ctx.fillStyle = 'rgba(8, 22, 38, 0.86)';
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.72)';
    ctx.lineWidth = 1.4;
    rctx.roundRect(ctx, bx, by, tw, 28, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.textAlign = 'center';
    ctx.fillText(tier3Text, w / 2, by + 18);
    ctx.restore();
  }

  // Tier 4 Squid Card (right edge)
  drawHumboldtSquidCard(ctx, rctx, ep, w, h);

  // Layer 5: 4 Upright Museum-Diagram Organ Pills (<= 32 chars, HUD-safe via layoutXrayOrganPills)
  if (xrayAlpha > 0.04) {
    const exclusions: HudRect[] = [...getEpisodeCanvasExclusions(ep, w, h), ...envLabelRects];
    drawXrayOrganPills(
      ctx,
      rctx,
      [
        { organ: heroOrgans.heart, slot: { x: heroOrgans.heart.x + 28, y: heroOrgans.heart.y + 60 }, text: '3 hearts • copper blood', color: '#ff5c7c' },
        { organ: heroOrgans.beak, slot: { x: heroOrgans.beak.x - 42, y: heroOrgans.beak.y + 58 }, text: 'Beak • hard tip, soft base', color: '#e2f4ff' },
        { organ: heroOrgans.nerve, slot: { x: heroOrgans.nerve.x + 22, y: heroOrgans.nerve.y - 56 }, text: 'Giant nerve • jet trigger', color: '#facc15' },
        { organ: heroOrgans.photophores, slot: { x: heroOrgans.photophores.x + 48, y: heroOrgans.photophores.y - 44 }, text: 'Light organs • glowing skin', color: '#fda4af' },
      ],
      w,
      h,
      xrayAlpha,
      { exclusions, onHero: true }
    );
  }
}


// ============================================================================
// Episode 10: Giant Larvacean — "The 1-Meter Mucus Palace"
// ============================================================================

/** Deterministic 0..1 hash for scattered particles (stable across frames). */
function lvHash(i: number): number {
  const x = Math.sin(i * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Water column (dimensional-rendering-spec.md): dim blue twilight grade at ~100 m with a soft glow from
 * above and **no sun shafts**, fading to the abyssal dark as the sinker falls (Ch 4).
 */
function drawLarvaceanWater(ctx: CanvasRenderingContext2D, ep: LarvaceanState, w: number, h: number, time: number): void {
  const tw = ctx.createLinearGradient(0, 0, 0, h);
  tw.addColorStop(0, '#1a5a8c');
  tw.addColorStop(0.45, '#0e3a66');
  tw.addColorStop(1, '#062347');
  ctx.fillStyle = tw;
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(w * 0.5, -h * 0.2, 0, w * 0.5, -h * 0.2, h * 0.95);
  glow.addColorStop(0, `rgba(125, 211, 252, ${0.32 * (1 - ep.darkness)})`);
  glow.addColorStop(1, 'rgba(59, 130, 196, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  if (ep.darkness > 0.01) {
    const deep = ctx.createLinearGradient(0, 0, 0, h);
    deep.addColorStop(0, '#061a33');
    deep.addColorStop(0.6, '#030a18');
    deep.addColorStop(1, '#01040b');
    ctx.save();
    ctx.globalAlpha = ep.darkness;
    ctx.fillStyle = deep;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  // Ch 4 time-lapse: depth streaks rush upward past the falling camera.
  const streak = ep.fall > 0 && ep.fall < 1 ? Math.min(1, ep.fall * 8, (1 - ep.fall) * 8) : 0;
  if (streak > 0.01) {
    ctx.save();
    ctx.strokeStyle = `rgba(103, 232, 249, ${0.22 * streak})`;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 14; i++) {
      const x = w * (0.08 + i * 0.065);
      const y = h - ((time * 220 + i * 97) % (h + 60));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 46);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** Tier C: distant houses hazed toward the water colour (smaller, lower contrast). */
function drawLarvaceanFarHouses(ctx: CanvasRenderingContext2D, ep: LarvaceanState, w: number, h: number, time: number): void {
  const a = 1 - ep.darkness;
  if (a <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = a;
  for (let k = 0; k < 4; k++) {
    const x = (((lvHash(k) * 1.2 + time * 0.004 * (k + 1)) % 1.2) - 0.1) * w;
    const y = h * (0.2 + lvHash(k + 7) * 0.45);
    const r = 40 + lvHash(k + 3) * 40;
    ctx.fillStyle = 'rgba(103, 232, 249, 0.05)';
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.12)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** Tier B: drifting marine snow in a dim back layer and a crisp front layer (one flat colour each; no gradients). */
function drawLarvaceanSnow(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, front: boolean, fall: number): void {
  ctx.save();
  ctx.fillStyle = front ? 'rgba(226, 232, 240, 0.72)' : 'rgba(186, 230, 253, 0.28)';
  for (let k = 0; k < 40; k++) {
    if ((k % 2 === 0) !== front) continue;
    const x = ((lvHash(k) * w + time * (front ? 9 : 5) * (0.5 + lvHash(k + 1))) % (w + 40)) - 20;
    // Snow sinks in Ch 1–3; during the fall the camera outruns it, so it streams upward with the fall's progress.
    const drift = larvaceanSnowDrift(time, fall, h, front);
    const y = (((lvHash(k + 2) * h + drift) % h) + h) % h;
    ctx.beginPath();
    ctx.ellipse(x, y, front ? 3 : 2, front ? 2 : 1.4, lvHash(k) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * The palace (Tier A structure): coarse outer screens + fluted inner filter (C4). Clog cakes marine snow on
 * the screens (C10); `flow` drives blue water in and gold food to the mouth (C5, C8). In Ch 4 the same
 * shape, collapsed (C13), is the sinker. X-Ray adds the flow vectors.
 */
function drawLarvaceanHouse(
  ctx: CanvasRenderingContext2D,
  L: LarvaceanActorScreenCoords,
  ep: LarvaceanState,
  time: number,
  xa: number
): void {
  const cx = L.sinkerX;
  const cy = L.sinkerY + Math.sin(time * 0.5) * 3;
  const rx = L.houseRx;
  const ry = L.houseRy;
  const ix = L.innerCx + (cx - L.houseCx);
  const iy = L.innerCy + (cy - L.houseCy);
  const irx = L.innerRx;
  const iry = L.innerRy;
  ctx.save();
  // Outer screens: translucent cyan-violet glass with a rim light from above (one light source).
  const og = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
  og.addColorStop(0, 'rgba(167, 139, 250, 0.08)');
  og.addColorStop(0.75, 'rgba(103, 232, 249, 0.13)');
  og.addColorStop(1, `rgba(103, 232, 249, ${0.26 - ep.clog * 0.08})`);
  ctx.fillStyle = og;
  ctx.strokeStyle = `rgba(103, 232, 249, ${0.55 - ep.clog * 0.25})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(224, 247, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.98, ry * 0.97, 0, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
  // Wall ribs, gently breathing on state.time
  ctx.strokeStyle = 'rgba(167, 139, 250, 0.26)';
  ctx.lineWidth = 1;
  for (let k = -3; k <= 3; k++) {
    const f = Math.abs(Math.cos(k * 0.35 + Math.sin(time * 0.3) * 0.03));
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(1, rx * f), ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Clog: marine snow caked on the screens (Ch 3; stays packed on the sinker)
  const n = Math.floor(ep.clog * 70);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.75)';
  for (let k = 0; k < n; k++) {
    const a = Math.PI * (0.55 + lvHash(k) * 0.9);
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * rx * 0.97, cy + Math.sin(a) * ry * 0.97, 1.5 + lvHash(k + 9) * 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Inner house: fine filter with fluted chambers
  const ig = ctx.createRadialGradient(ix, iy, 0, ix, iy, Math.max(1, irx));
  ig.addColorStop(0, 'rgba(94, 234, 212, 0.42)');
  ig.addColorStop(1, 'rgba(94, 234, 212, 0.1)');
  ctx.fillStyle = ig;
  ctx.strokeStyle = 'rgba(94, 234, 212, 0.85)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(ix, iy, irx, iry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(94, 234, 212, 0.55)';
  for (let k = -2; k <= 2; k++) {
    ctx.beginPath();
    ctx.moveTo(ix - irx * 0.85, iy + k * iry * 0.3);
    ctx.quadraticCurveTo(ix, iy + k * iry * 0.3 - iry * 0.25, ix + irx * 0.85, iy + k * iry * 0.3);
    ctx.stroke();
  }
  // Flow: blue water in through the screens, gold food to the mouth; big flakes bounce off the outer wall.
  if (ep.flow > 0.01) {
    const startX = cx - rx - 40;
    const endX = L.mouthX;
    for (let k = 0; k < 46; k++) {
      // Constant-speed phase (never runs backwards as flow ramps); strength shows as count and brightness.
      // Each particle fades in over a short band of `flow`, so none pops on or off.
      const show = Math.min(1, Math.max(0, (0.25 + 0.75 * ep.flow - lvHash(k + 60)) / 0.15));
      if (show <= 0) continue;
      const u = (larvaceanFlowPhase(time) + lvHash(k)) % 1;
      const lane = (lvHash(k + 3) - 0.5) * 1.6;
      const gold = u > 0.55;
      const sx = startX + u * (endX - startX);
      const sy = cy + lane * ry * 0.76 * (1 - u * 0.85) + (L.mouthY - cy) * u;
      ctx.fillStyle = gold ? `rgba(251, 191, 36, ${0.9 * ep.flow * show})` : `rgba(96, 165, 250, ${0.75 * ep.flow * show})`;
      ctx.beginPath();
      ctx.arc(sx, sy, gold ? 2.2 : 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = `rgba(226, 232, 240, ${0.8 * ep.flow})`;
    for (let k = 0; k < 5; k++) {
      const u = (time * 0.12 + lvHash(k + 40)) % 1;
      const a = Math.PI * (0.75 + lvHash(k + 50) * 0.5);
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * rx - Math.sin(u * Math.PI) * 24, cy + Math.sin(a) * ry, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // X-Ray: laminar flow vectors (blue in → gold filtered → clean water out)
  if (xa > 0.02 && ep.collapse < 0.5) {
    // Dashed lanes that march on state.time with an arrowhead, so they read as moving water, not stray lines.
    ctx.globalAlpha = xa * (0.3 + 0.4 * ep.flow) * (1 - ep.collapse * 2);
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.setLineDash([7, 7]);
    ctx.lineDashOffset = -larvaceanFlowPhase(time) * 140;
    const lanes: [string, number][] = [['#60a5fa', 0], ['#fbbf24', 1], ['#93c5fd', 2]];
    for (const [col, q] of lanes) {
      const x0 = cx - rx * 0.9;
      const y0 = cy + (q - 1) * ry * 0.4;
      const x1 = q === 2 ? cx + rx * 0.82 : ix - irx * 0.2;
      const y1 = q === 2 ? cy - ry * 0.42 : iy + (q - 1) * iry * 0.3;
      const c2x = q === 2 ? ix + irx * 1.4 : ix - irx * 1.1;
      const c2y = q === 2 ? iy - iry * 1.2 : iy + (q - 1) * iry * 0.5;
      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(cx - rx * 0.45, y0 * 0.9 + cy * 0.1, c2x, c2y, x1, y1);
      ctx.stroke();
      // Arrowhead along the final tangent
      const ang = Math.atan2(y1 - c2y, x1 - c2x);
      ctx.setLineDash([]);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x1 + Math.cos(ang) * 7, y1 + Math.sin(ang) * 7);
      ctx.lineTo(x1 + Math.cos(ang + 2.5) * 7, y1 + Math.sin(ang + 2.5) * 7);
      ctx.lineTo(x1 + Math.cos(ang - 2.5) * 7, y1 + Math.sin(ang - 2.5) * 7);
      ctx.closePath();
      ctx.fill();
      ctx.setLineDash([7, 7]);
    }
    ctx.setLineDash([]);
  }
  ctx.restore();
}

interface LarvaceanOrganPoints {
  heart: { x: number; y: number };
  gut: { x: number; y: number };
  noto: { x: number; y: number };
  skin: { x: number; y: number };
}

/**
 * Tier A hero: peach trunk (form shading, rim light, house-making skin sheen) and the notochord tail with its
 * iridescent blue margin (C25), beating at ~0.8 beats/s (C9). X-Ray: glass shell + cyan rim, notochord with
 * muscle bands, gill openings, heart wired to a vessel, stomach with food specks, brain node (C2, C26).
 * Organ points are pure math (no getTransform), so pills follow the Inspect Zoom via `onHero`.
 */
function drawLarvaceanHero(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  ep: LarvaceanState,
  xa: number
): LarvaceanOrganPoints {
  const skin = 1 - 0.74 * xa;
  const tail = (u: number) => ({
    x: x - 0.22 * s - u * 0.72 * s,
    y: y + Math.sin(ep.tailPhase - u * 4) * u * 0.09 * s,
  });
  ctx.save();
  ctx.lineCap = 'round';
  const strip = (lw: number, col: string, a: number) => {
    ctx.globalAlpha = a * skin;
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let k = 0; k <= 16; k++) {
      const p = tail(k / 16);
      if (k === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  };
  // Tail: blue margin halo → body → bright rim (transmitted light through a thin translucent tail)
  strip(s * 0.11, 'rgba(56, 189, 248, 0.55)', 1);
  strip(s * 0.07, '#fdba74', 0.95);
  strip(Math.max(1, s * 0.018), '#e0e7ff', 1);
  // Trunk: form shading with the light from above
  ctx.globalAlpha = skin;
  const g = ctx.createRadialGradient(x - 0.02 * s, y - 0.05 * s, s * 0.01, x, y, s * 0.2);
  g.addColorStop(0, '#fff1dc');
  g.addColorStop(0.5, '#fdba74');
  g.addColorStop(1, '#9a3412');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, 0.2 * s, 0.12 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.7)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(x, y, 0.2 * s, 0.12 * s, 0, 3.6, 5.8);
  ctx.stroke();
  // House-making skin sheen over the front of the trunk (C12, C26)
  ctx.fillStyle = 'rgba(103, 232, 249, 0.25)';
  ctx.beginPath();
  ctx.ellipse(x + 0.04 * s, y - 0.02 * s, 0.13 * s, 0.08 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // Start of a new house on the trunk (Ch 3, C12)
  if (ep.bud > 0.01) {
    ctx.globalAlpha = skin * ep.bud;
    ctx.fillStyle = 'rgba(103, 232, 249, 0.35)';
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x + 0.02 * s, y - 0.15 * s, 0.13 * s * (0.6 + 0.4 * ep.bud), 0.07 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (xa > 0.02) {
    ctx.globalAlpha = xa;
    // Layer 1–2: glass shell + cyan rim
    ctx.fillStyle = 'rgba(92, 132, 172, 0.26)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, 0.2 * s, 0.12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Layer 3: notochord (the skeleton of a tunicate) flanked by muscle bands, bending with the beat
    for (const [off, col, lw] of [[-0.025, 'rgba(244, 114, 182, 0.45)', 2], [0.025, 'rgba(244, 114, 182, 0.45)', 2], [0, 'rgba(226, 244, 255, 0.85)', 2.4]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.setLineDash(off === 0 ? [5, 3] : []);
      ctx.beginPath();
      for (let k = 0; k <= 16; k++) {
        const p = tail(k / 16);
        const yy = p.y + off * s * (1 - (k / 16) * 0.6);
        if (k === 0) ctx.moveTo(p.x, yy);
        else ctx.lineTo(p.x, yy);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // Layer 4: organs. Gill openings (no count shown), heart + vessel, stomach with specks, brain node.
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.5;
    for (const v of [-0.03, 0.03]) {
      ctx.beginPath();
      ctx.arc(x + 0.09 * s, y + v * s, 0.022 * s, 0, Math.PI * 2);
      ctx.stroke();
    }
    const beat = 0.5 + 0.5 * Math.sin(ep.heartPhase);
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - 0.06 * s, y + 0.05 * s);
    ctx.quadraticCurveTo(x + 0.02 * s, y + 0.06 * s, x + 0.09 * s, y + 0.01 * s);
    ctx.stroke();
    ctx.fillStyle = `rgba(255, 59, 92, ${0.45 + beat * 0.3})`;
    ctx.beginPath();
    ctx.arc(x - 0.06 * s, y + 0.05 * s, 0.03 * s + beat * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.arc(x - 0.06 * s, y + 0.05 * s, 0.018 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(74, 222, 128, 0.5)';
    ctx.strokeStyle = '#4ade80';
    ctx.beginPath();
    ctx.ellipse(x - 0.08 * s, y - 0.02 * s, 0.07 * s, 0.045 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    const specks = Math.round(2 + 8 * ep.stomachFill);
    for (let k = 0; k < specks; k++) {
      ctx.beginPath();
      ctx.arc(x + (-0.12 + (k % 5) * 0.018) * s, y + (-0.035 + lvHash(k) * 0.03) * s, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(244, 114, 182, 0.9)';
    ctx.beginPath();
    ctx.arc(x + 0.13 * s, y - 0.05 * s, 0.018 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  const mid = tail(0.5);
  return {
    heart: { x: x - 0.06 * s, y: y + 0.05 * s },
    gut: { x: x - 0.08 * s, y: y - 0.02 * s },
    noto: { x: mid.x, y: mid.y },
    skin: { x: x + 0.04 * s, y: y - 0.08 * s },
  };
}

/** Tier B (Ch 4): vampire squid passing the sinker, unnamed on screen (C15 visual only). */
function drawLarvaceanVampire(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, time: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const g = ctx.createLinearGradient(0, -12, 0, 12);
  g.addColorStop(0, '#991b1b');
  g.addColorStop(1, '#3f0d12');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, -8, 9, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8, 2);
  ctx.quadraticCurveTo(-12 - Math.sin(time) * 3, 20, 0, 26);
  ctx.quadraticCurveTo(12 + Math.sin(time) * 3, 20, 8, 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(254, 202, 202, 0.35)';
  ctx.lineWidth = 1 / s;
  ctx.beginPath();
  ctx.ellipse(0, -8, 9, 14, 0, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  ctx.fillStyle = '#60a5fa';
  ctx.beginPath();
  ctx.arc(-4, -2, 2.1, 0, Math.PI * 2);
  ctx.arc(4, -2, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Ch 4 canyon floor with a sea cucumber moving in (C15, unnamed on screen). */
function drawLarvaceanSeafloor(ctx: CanvasRenderingContext2D, L: LarvaceanActorScreenCoords, w: number, h: number, time: number, rise: number, approach: number): void {
  if (rise <= 0.001 || L.floorY >= h + 20) return;
  const fy = L.floorY;
  ctx.save();
  const g = ctx.createLinearGradient(0, fy, 0, h);
  g.addColorStop(0, '#334155');
  g.addColorStop(1, '#0f172a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, fy + 6);
  for (let x = 0; x <= w + 40; x += 40) ctx.lineTo(x, fy + Math.sin(x * 0.02) * 5);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  const cx = L.cucumberX + Math.sin(time * 0.4) * 2 * approach;
  const cy = L.cucumberY;
  const cg = ctx.createLinearGradient(0, cy - 10, 0, cy + 6);
  cg.addColorStop(0, '#fbcfe8');
  cg.addColorStop(1, '#be185d');
  ctx.globalAlpha = 0.85 * rise;
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 4, 22, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f9a8d4';
  ctx.lineWidth = 2;
  for (let k = -1; k <= 1; k++) {
    ctx.beginPath();
    ctx.moveTo(cx + k * 8, cy - 11);
    ctx.lineTo(cx + k * 9, cy - 19 - Math.sin(time * 2 + k) * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Tier 4 card (DESIGN.md §9): HOUSE & FLOW in Ch 1–3, SINKER in Ch 4. Hedged wording only. */
function drawLarvaceanCard(ctx: CanvasRenderingContext2D, rctx: EpisodeRenderContext, ep: LarvaceanState, w: number, h: number): void {
  const { x, y, w: cw, h: ch } = larvaceanCardRect(w, h);
  const compact = w < 700;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 12, 28, 0.78)';
  ctx.strokeStyle = 'rgba(138, 232, 255, 0.36)';
  ctx.lineWidth = 1.2;
  rctx.roundRect(ctx, x, y, cw, ch, 14);
  ctx.fill();
  ctx.stroke();
  const sinker = ep.chapter === 3;
  ctx.fillStyle = sinker ? '#a78bfa' : '#38bdf8';
  rctx.roundRect(ctx, x + 10, y + 8, cw - 20, 2.5, 1.25);
  ctx.fill();
  const pad = compact ? 8 : 12;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e2e8f0';
  ctx.font = compact ? '800 9px Outfit, sans-serif' : '800 10.5px Outfit, sans-serif';
  ctx.fillText(sinker ? 'SINKER' : 'HOUSE & FLOW', x + pad, y + 24);
  // C6 readout: `typical ~43 L/h` with `best measured ~76 L/h` under it (never a steady 76).
  const flowText = ep.chapter === 0 ? '—' : ep.chapter === 2 ? 'slowing…' : 'typical ~43 L/h';
  const flowSub = ep.chapter === 1 ? 'best measured ~76 L/h' : null;
  const rows: [string, string][] = sinker
    ? [['Sinks', 'can reach ~800 m/day'], ['Trip', '~100 m → canyon floor'], ['Clock', 'time-lapse: days']]
    : [['Depth', '~100 m · ~11 atm'], ['Water', '~9 °C'], ['Flow', flowText]];
  let ry = y + (compact ? 40 : 44);
  const step = compact ? 30 : 34;
  for (const [label, value] of rows) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = compact ? '600 9px Outfit, sans-serif' : '600 10.5px Outfit, sans-serif';
    ctx.fillText(label, x + pad, ry);
    ctx.fillStyle = '#f8fafc';
    ctx.font = compact ? '800 9px Nunito, sans-serif' : '800 11.5px Nunito, sans-serif';
    ctx.fillText(value, x + pad, ry + (compact ? 12 : 14), cw - pad * 2);
    if (label === 'Flow' && flowSub) {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = compact ? '700 8px Nunito, sans-serif' : '700 9.5px Nunito, sans-serif';
      ctx.fillText(flowSub, x + pad, ry + (compact ? 23 : 27), cw - pad * 2);
    }
    ry += step;
  }
  ctx.restore();
}

/**
 * Renders Episode 10: Giant Larvacean — "The 1-Meter Mucus Palace"
 * (Ch 1 palace at ~100 m, Ch 2 tail pump, Ch 3 clog & getaway, Ch 4 time-lapsed sinker fall to the floor).
 */
export function drawLarvaceanEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: LarvaceanState,
  w: number,
  h: number,
  time: number,
  xrayAlpha: number,
  hoveredFeature: string | null
): void {
  ep.sceneWidthPx = Math.max(320, w);
  ep.sceneHeightPx = Math.max(320, h);
  const xa = Math.max(0, Math.min(1, xrayAlpha));
  const L = computeLarvaceanActorScreenCoords(ep, w, h);
  const exclusions: HudRect[] = [larvaceanCardRect(w, h)];
  const labelRects: HudRect[] = [];

  drawLarvaceanWater(ctx, ep, w, h, time);
  drawLarvaceanFarHouses(ctx, ep, w, h, time);
  drawLarvaceanSnow(ctx, w, h, time, false, ep.fall);
  drawLarvaceanSeafloor(ctx, L, w, h, time, ep.floorRise, ep.cucumberApproach);
  drawLarvaceanHouse(ctx, L, ep, time, xa);
  if (ep.diverPass > 0 && ep.diverPass < 1) {
    drawLarvaceanVampire(ctx, L.diverX, L.diverY + Math.sin(time * 0.6) * 6, L.mob ? 1.1 : 1.6, time);
  }

  // Tier A hero (inside the 2× Inspect Zoom)
  let organs: LarvaceanOrganPoints | null = null;
  const heroVisible = ep.chapter < 3 && L.heroX - L.heroL < w;
  if (heroVisible) {
    const inspect = beginHeroInspect(ctx, rctx);
    organs = drawLarvaceanHero(ctx, L.heroX, L.heroY + Math.sin(time * 1.3) * 3, L.heroL, ep, xa);
    endHeroInspect(ctx, inspect);
  }
  drawLarvaceanSnow(ctx, w, h, time, true, ep.fall);

  // Hover rings for the 3 clickable targets
  const ring = (px: number, py: number, rad: number, color: string) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };
  if (hoveredFeature === 'larvacean_hero' && heroVisible) {
    const ringInspect = beginHeroInspect(ctx, rctx, false);
    ring(L.heroX, L.heroY, Math.max(26, L.heroL * 0.45), '#38bdf8');
    endHeroInspect(ctx, ringInspect);
  }
  if (hoveredFeature === 'larvacean_house') ring(L.houseCx, L.houseCy, Math.max(40, L.houseRx * 1.02), '#67e8f9');
  if (hoveredFeature === 'larvacean_sinker') ring(L.sinkerX, L.sinkerY, Math.max(30, L.sinkerRx * 1.1), '#a78bfa');

  // Tier 2 environmental callouts (DESIGN.md §9)
  if (ep.chapter === 0) {
    // Phones: below the house, since the Ch 1 spotlight badge opens above it there
    labelRects.push(
      L.mob
        ? drawOctopusEnvLabel(ctx, rctx, L.houseCx, L.houseCy + L.houseRy + 22, { x: L.houseCx, y: L.houseCy + L.houseRy * 0.9 }, '~100 m • dim blue light', '#7dd3fc', w, h, exclusions)
        : drawOctopusEnvLabel(ctx, rctx, L.houseCx - L.houseRx * 0.55, L.houseCy - L.houseRy - 18, { x: L.houseCx - L.houseRx * 0.5, y: L.houseCy - L.houseRy * 0.86 }, '~100 m • dim blue light', '#7dd3fc', w, h, exclusions)
    );
  } else if (ep.chapter === 2 && ep.clog > 0.3) {
    labelRects.push(drawOctopusEnvLabel(ctx, rctx, L.screenX - 10, L.houseCy + L.houseRy + 14, { x: L.screenX + 6, y: L.houseCy + L.houseRy * 0.4 }, 'Marine snow piling up', '#e2e8f0', w, h, exclusions));
  } else if (ep.chapter === 3 && ep.floorRise > 0.5) {
    labelRects.push(drawOctopusEnvLabel(ctx, rctx, L.sinkerX - L.sinkerRx * 1.6, L.floorY - 50, { x: L.sinkerX - L.sinkerRx * 1.2, y: L.floorY + 4 }, 'Canyon floor', '#cbd5e1', w, h, exclusions));
  }

  // Tier 3 story-beat badges (≤ 5 words, < 4 s) and the Ch 4 time-lapse pill
  const badgeEx = [...exclusions, ...labelRects];
  const badges: (HudRect | null)[] = [
    drawOctopusBadge(ctx, rctx, L.houseCx, L.houseCy - L.houseRy - 30, 'A 1 m palace!', '#67e8f9', ep.palaceBadgeAlpha, w, h, badgeEx),
    drawOctopusBadge(ctx, rctx, L.houseCx - L.houseRx * 0.6, L.houseCy - L.houseRy * 0.9, 'Pump on!', '#38bdf8', ep.pumpBadgeAlpha, w, h, badgeEx),
    // Below the hero: the getaway spotlight badge opens above it half a second later
    drawOctopusBadge(ctx, rctx, Math.min(w * 0.7, L.heroX), L.heroY + L.heroL * 0.8, 'Wriggle out!', '#38bdf8', ep.wriggleBadgeAlpha, w, h, badgeEx),
    drawOctopusBadge(ctx, rctx, w * 0.45, 0, '⏩ Time-lapse: days', '#cbd5e1', ep.timeLapseAlpha, w, h, badgeEx),
  ];
  for (const b of badges) if (b) labelRects.push(b);

  drawLarvaceanCard(ctx, rctx, ep, w, h);

  // Layer 5: upright museum pills (DESIGN.md §8), HUD-safe via layoutXrayOrganPills
  if (xa > 0.04) {
    const heroF = ['larvacean_hero'] as const;
    if (organs) {
      const pills = [
        { organ: organs.noto, slot: { x: organs.noto.x - 30, y: organs.noto.y + 70 }, text: 'Notochord • early backbone', color: '#e2f4ff' },
        { organ: organs.heart, slot: { x: organs.heart.x - 60, y: organs.heart.y + 60 }, text: 'Heart', color: '#ff5c7c' },
        { organ: organs.gut, slot: { x: organs.gut.x - 70, y: organs.gut.y - 50 }, text: 'Stomach • full of specks', color: '#4ade80' },
        { organ: organs.skin, slot: { x: organs.skin.x + 20, y: organs.skin.y - 70 }, text: 'House-making skin', color: '#67e8f9' },
        { organ: { x: L.innerCx + L.innerRx * 0.7, y: L.innerCy - L.innerRy * 0.6 }, slot: { x: L.innerCx + L.innerRx * 0.7 + 60, y: L.innerCy - L.innerRy * 0.6 - 60 }, text: 'Inner filter • fine sieve', color: '#5eead4' },
      ];
      drawXrayOrganPills(ctx, rctx, pills, w, h, xa, { exclusions: [...exclusions, ...labelRects], onHero: [heroF, heroF, heroF, heroF, null] });
    } else if (ep.chapter === 3) {
      // Ch 4: anchored on the sinker's outer edge so the pill sits over open water (1b carry-over), below-right so
      // it never sits under the spotlight badge, which opens above the sinker.
      // Once it lands, the sea cucumber arrives on the right, so the pill moves to the sinker's upper-left side.
      const landed = ep.floorRise > 0.5;
      const edge = landed
        ? { x: L.sinkerX - L.sinkerRx * 0.7, y: L.sinkerY - L.sinkerRy * 0.7 }
        : { x: L.sinkerX + L.sinkerRx * 0.95, y: L.sinkerY - L.sinkerRy * 0.2 };
      // The spotlight badge opens above the sinker on desktop and below it on phones, so the falling pill takes the other side.
      const slot = landed ? { x: edge.x - 40, y: edge.y - 60 } : { x: edge.x + 70, y: L.mob ? edge.y - 70 : edge.y + 55 };
      drawXrayOrganPills(ctx, rctx, [{ organ: edge, slot, text: 'Sinker • food for the deep', color: '#c4b5fd' }], w, h, xa, { exclusions: [...exclusions, ...labelRects] });
    }
  }
}

// ============================================================================
// Episode 23: Great Barrier Reef Mass Coral Spawning — "The Inverted Lunar Snowstorm"
// ============================================================================

let coralBundleSprite: HTMLCanvasElement | null = null;
function getCoralBundleSprite(): HTMLCanvasElement | null {
  if (coralBundleSprite) return coralBundleSprite;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 24;
  const g = c.getContext('2d');
  if (!g) return null;
  const grad = g.createRadialGradient(12, 12, 1, 12, 12, 11);
  grad.addColorStop(0, 'rgba(255, 232, 163, 0.96)');
  grad.addColorStop(0.45, 'rgba(251, 113, 133, 0.85)');
  grad.addColorStop(1, 'rgba(251, 113, 133, 0)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(12, 12, 11, 0, Math.PI * 2);
  g.fill();
  coralBundleSprite = c;
  return coralBundleSprite;
}

function drawCoralSpawningCard(
  ctx: CanvasRenderingContext2D,
  _rctx: EpisodeRenderContext,
  ep: CoralSpawningState,
  w: number,
  h: number
): void {
  const rect = coralSpawningCardRect(w, h);
  const mob = w < 700;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 13, 33, 0.78)';
  ctx.strokeStyle = 'rgba(251, 113, 133, 0.48)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.stroke();

  const pad = mob ? 8 : 11;
  ctx.fillStyle = '#fda4af';
  ctx.font = `700 ${mob ? 9 : 10}px Nunito, system-ui, sans-serif`;
  ctx.fillText('LUNAR & SPAWN', rect.x + pad, rect.y + (mob ? 17 : 20));

  const row = (y: number, k: string, v: string, color: string) => {
    ctx.fillStyle = 'rgba(203, 213, 225, 0.75)';
    ctx.font = `600 ${mob ? 9 : 10}px Nunito, system-ui, sans-serif`;
    ctx.fillText(k, rect.x + pad, y);
    ctx.fillStyle = color;
    ctx.font = `700 ${mob ? 11 : 12.5}px Nunito, system-ui, sans-serif`;
    ctx.fillText(v, rect.x + pad, y + (mob ? 13 : 15));
  };
  const dy = mob ? 28 : 32;
  row(rect.y + (mob ? 34 : 40), 'Spring water', '~27°C', '#fbbf24');
  row(rect.y + (mob ? 34 : 40) + dy, 'Ascent speed', '~0.5 cm/s', '#ffd166');
  row(rect.y + (mob ? 34 : 40) + dy * 2, 'Lunar window', 'Nights 1–6', '#7dd3fc');

  ctx.fillStyle = 'rgba(226, 232, 240, 0.86)';
  ctx.font = `600 ${mob ? 8.5 : 9.5}px Nunito, system-ui, sans-serif`;
  ctx.fillText(ep.phaseLabel, rect.x + pad, rect.y + rect.h - (mob ? 8 : 10), rect.w - pad * 2);
  ctx.restore();
}

export function drawCoralSpawningEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: CoralSpawningState,
  w: number,
  h: number,
  time: number,
  xrayAlpha: number,
  hoveredFeature: EpisodeFeatureId | null
): void {
  const xa = Math.max(0, Math.min(1, xrayAlpha));
  const skinAlpha = 1 - 0.74 * xa;
  const L = computeCoralSpawningActorScreenCoords(ep, w, h);
  const card = coralSpawningCardRect(w, h);
  const exclusions: HudRect[] = [card];
  const labelRects: HudRect[] = [];

  // 1. Night sky + ocean water depth gradient (consistent top-right moonlight)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, L.waterlineY);
  skyGrad.addColorStop(0, '#020617');
  skyGrad.addColorStop(1, '#081838');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, L.waterlineY);

  // Stars
  ctx.fillStyle = 'rgba(219, 234, 254, 0.55)';
  for (let i = 0; i < 18; i++) {
    const sx = ((i * 197 + 41) % 97) / 100 * w;
    const sy = ((i * 83 + 17) % 80) / 100 * (L.waterlineY - 12);
    const twinkle = 0.4 + 0.6 * Math.sin(time * 1.4 + i);
    ctx.globalAlpha = twinkle * 0.65;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Full moon & glow
  const moonR = L.mob ? 18 : 26;
  const moonHalo = ctx.createRadialGradient(L.moonX, L.moonY, moonR * 0.4, L.moonX, L.moonY, moonR * 3.8);
  moonHalo.addColorStop(0, `rgba(147, 197, 253, ${0.38 * ep.moonGlow})`);
  moonHalo.addColorStop(1, 'rgba(147, 197, 253, 0)');
  ctx.fillStyle = moonHalo;
  ctx.beginPath();
  ctx.arc(L.moonX, L.moonY, moonR * 3.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#dbeafe';
  ctx.beginPath();
  ctx.arc(L.moonX, L.moonY, moonR, 0, Math.PI * 2);
  ctx.fill();

  // Ocean water column
  const waterGrad = ctx.createLinearGradient(0, L.waterlineY, 0, h);
  waterGrad.addColorStop(0, '#0c2d5e');
  waterGrad.addColorStop(0.55, '#071b3d');
  waterGrad.addColorStop(1, '#040d21');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, L.waterlineY, w, h - L.waterlineY);

  // Diagonal 475 nm blue moonlight shafts
  ctx.save();
  ctx.globalAlpha = 0.08 + 0.14 * ep.moonGlow;
  for (let i = 0; i < 4; i++) {
    const sx = L.moonX - i * (L.mob ? 65 : 115);
    const shaft = ctx.createLinearGradient(sx, L.waterlineY, sx - 120, h * 0.85);
    shaft.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
    shaft.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(sx - 18, L.waterlineY);
    ctx.lineTo(sx + 26, L.waterlineY);
    ctx.lineTo(sx - 95, h * 0.88);
    ctx.lineTo(sx - 175, h * 0.88);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Calm waterline reflection band
  ctx.save();
  ctx.strokeStyle = 'rgba(191, 219, 254, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 18) {
    const wy = L.waterlineY + Math.sin(x * 0.03 + time * 1.6) * 2.2;
    if (x === 0) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();
  ctx.restore();

  // 2. Tier C background reef silhouettes (hazed)
  ctx.save();
  ctx.fillStyle = 'rgba(12, 31, 68, 0.42)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, L.colonyY + 28);
  ctx.quadraticCurveTo(w * 0.18, L.colonyY - 26, w * 0.34, L.colonyY + 18);
  ctx.quadraticCurveTo(w * 0.58, L.colonyY - 12, w * 0.78, L.colonyY + 24);
  ctx.lineTo(w, L.colonyY + 10);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 3. Tier B neighboring coral mounds & coralline algae settlement patch
  ctx.save();
  ctx.fillStyle = `rgba(38, 17, 53, ${0.85 * skinAlpha})`;
  ctx.beginPath();
  ctx.ellipse(L.colonyX - L.colonyRx * 1.05, L.colonyY + 24, L.colonyRx * 0.45, 34, 0, Math.PI, 0);
  ctx.fill();
  // Coralline algae rock on right flank (Ch 4 settlement)
  ctx.fillStyle = '#3b1c47';
  ctx.beginPath();
  ctx.ellipse(L.basalPlateX, L.basalPlateY + 8, 42, 16, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
  ctx.beginPath();
  ctx.ellipse(L.basalPlateX, L.basalPlateY + 2, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4. Tier A Hero Acropora staghorn colony + zoomed polyp inside inspect transform
  const inspect = beginHeroInspect(ctx, rctx);
  const branches: readonly { dx: number; dy: number; tipX: number; tipY: number; w: number }[] = [
    { dx: -0.62, dy: 0.1, tipX: -0.82, tipY: -0.58, w: 15 },
    { dx: -0.28, dy: 0.06, tipX: -0.44, tipY: -0.84, w: 17 },
    { dx: 0.0, dy: 0.04, tipX: 0.14, tipY: -0.86, w: 19 },
    { dx: 0.32, dy: 0.08, tipX: 0.52, tipY: -0.72, w: 16 },
    { dx: 0.58, dy: 0.14, tipX: 0.78, tipY: -0.46, w: 14 },
  ];

  // Natural countershaded coral branches (fading in X-Ray)
  ctx.save();
  for (let i = 0; i < branches.length; i++) {
    const b = branches[i]!;
    const x0 = L.colonyX + b.dx * L.colonyRx;
    const y0 = L.colonyY + b.dy * L.colonyRy;
    const x1 = L.colonyX + b.tipX * L.colonyRx;
    const y1 = L.colonyY + b.tipY * L.colonyRy;
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(104, 34, 72, ${skinAlpha})`;
    ctx.lineWidth = b.w;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 14, x1, y1);
    ctx.stroke();

    // Moonlit top-right rim light
    ctx.strokeStyle = `rgba(251, 113, 133, ${0.42 * skinAlpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0 + 3, y0 - 2);
    ctx.quadraticCurveTo((x0 + x1) * 0.5 + 3, (y0 + y1) * 0.5 + 11, x1 + 3, y1 - 2);
    ctx.stroke();

    // Translucent cyan glass shell rim in X-Ray
    if (xa > 0.02) {
      ctx.strokeStyle = `rgba(138, 232, 255, ${0.78 * xa})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 14, x1, y1);
      ctx.stroke();

      // Layer 3: Axial branch canal (dashed aragonite skeleton)
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = `rgba(226, 244, 255, ${0.55 * xa})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 14, x1, y1);
      ctx.stroke();
      ctx.restore();
    }

    // Small colony polyps along tips + setting pearls in Ch 2 (driven by state.time so holds never freeze)
    const sway = Math.sin(time * 1.4 + i * 1.1) * 2.5 * ep.polypExtend;
    ctx.fillStyle = `rgba(253, 164, 175, ${0.65 * skinAlpha})`;
    ctx.beginPath();
    ctx.arc(x1 + sway, y1, 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (ep.bundleSet > 0.05) {
      ctx.fillStyle = `rgba(255, 209, 102, ${0.9 * ep.bundleSet})`;
      ctx.beginPath();
      ctx.arc(x1 + sway, y1 - 4, 3.8 * ep.bundleSet, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hero close-up Polyp at (L.polypX, L.polypY)
  const px = L.polypX;
  const py = L.polypY;
  const cupR = L.mob ? 13 : 17;

  // Tentacles (continuous state.time-driven sway)
  for (let t = 0; t < 8; t++) {
    const ang = -Math.PI + (t / 7) * Math.PI;
    const len = (10 + 11 * ep.polypExtend) * (L.mob ? 0.85 : 1);
    const sw = Math.sin(time * 1.82 + t * 0.8) * 3.5;
    const tx = px + Math.cos(ang) * (cupR * 0.7) + sw;
    const ty = py + Math.sin(ang) * len - 6;
    ctx.strokeStyle = `rgba(${Math.round(253 + (138 - 253) * xa)}, ${Math.round(164 + (232 - 164) * xa)}, ${Math.round(175 + (255 - 175) * xa)}, ${0.85 - 0.1 * xa})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(px + Math.cos(ang) * (cupR * 0.45), py - 4);
    ctx.quadraticCurveTo(px + Math.cos(ang) * (cupR * 0.65), ty + 4, tx, ty);
    ctx.stroke();
  }

  // Natural polyp cup body
  ctx.fillStyle = `rgba(131, 24, 67, ${0.9 * skinAlpha})`;
  ctx.beginPath();
  ctx.ellipse(px, py + 6, cupR, cupR * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();

  // X-Ray Layers 3 & 4 inside Hero Polyp
  if (xa > 0.02) {
    // Aragonite corallite cup & septa
    ctx.strokeStyle = `rgba(226, 244, 255, ${0.72 * xa})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py + 6, cupR, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Gastrovascular cavity (#4ade80)
    ctx.fillStyle = `rgba(74, 222, 128, ${0.55 * xa})`;
    ctx.beginPath();
    ctx.ellipse(px, py + 6, cupR * 0.52, cupR * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cryptochrome blue-light sensor ring (#38bdf8)
    const pulse = 0.65 + 0.35 * Math.sin(time * 3.2);
    ctx.strokeStyle = `rgba(56, 189, 248, ${(0.55 + 0.4 * pulse) * ep.moonGlow * xa})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(px, py - 2, cupR * 0.72, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Setting bundle at polyp mouth (Ch 2)
  if (ep.bundleSet > 0.05) {
    ctx.fillStyle = `rgba(251, 113, 133, ${0.92 * ep.bundleSet})`;
    ctx.beginPath();
    ctx.arc(px, py - 6, 7.5 * ep.bundleSet, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 209, 102, ${0.92 * ep.bundleSet})`;
    ctx.beginPath();
    ctx.arc(px - 2, py - 8, 3.2 * ep.bundleSet, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  endHeroInspect(ctx, inspect);

  // 5. Tier B Inverted Snowstorm (cached glow sprite for > 20 rising bundles!)
  const sprite = getCoralBundleSprite();
  if (ep.spawnSnow > 0.03) {
    const count = 48;
    const spanH = Math.max(80, L.colonyY - L.waterlineY);
    for (let i = 0; i < count; i++) {
      const seedX = ((i * 73 + 19) % 100) / 100;
      const bx = L.colonyX - L.colonyRx * 0.95 + seedX * (L.colonyRx * 1.9) + Math.sin(time * 0.9 + i) * 7;
      const cycle = ((i * 0.137 + time * 0.14) % 1);
      const by = L.colonyY - 12 - cycle * spanH;
      const sz = 10 + (i % 3) * 4;
      ctx.globalAlpha = ep.spawnSnow * (0.55 + 0.45 * Math.sin(i + time * 2));
      if (sprite) {
        ctx.drawImage(sprite, bx - sz / 2, by - sz / 2, sz, sz);
      } else {
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(bx, by, sz * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Featured inspectable bundle (clickable target `coral_egg_bundle`)
  if (ep.bundleSet > 0.1 || ep.spawnSnow > 0.1) {
    const bAlpha = Math.max(ep.bundleSet, ep.spawnSnow);
    ctx.save();
    ctx.globalAlpha = bAlpha;
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(L.bundleX, L.bundleY, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(L.bundleX - 2.2, L.bundleY - 2.5, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Nocturnal reef cardinalfish (Ch 3, Tier B two-tone shading + dark dorsal edge)
  if (ep.fishSweep > 0.03) {
    ctx.save();
    ctx.globalAlpha = ep.fishSweep;
    ctx.translate(L.fishX, L.fishY);
    const fishGrad = ctx.createLinearGradient(0, -9, 0, 9);
    fishGrad.addColorStop(0, '#334155');
    fishGrad.addColorStop(0.55, '#64748b');
    fishGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = fishGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(28, -7);
    ctx.lineTo(28, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(-11, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 6. Chapter 4 Surface Pink Slick & Settling Planula Larva
  if (ep.surfaceSlick > 0.03) {
    ctx.save();
    const sg = ctx.createRadialGradient(L.slickX, L.slickY, 10, L.slickX, L.slickY, L.colonyRx * 1.1);
    sg.addColorStop(0, `rgba(251, 113, 133, ${0.55 * ep.surfaceSlick})`);
    sg.addColorStop(0.6, `rgba(253, 164, 175, ${0.28 * ep.surfaceSlick})`);
    sg.addColorStop(1, 'rgba(251, 113, 133, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(L.slickX, L.slickY, L.colonyRx * 1.1, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (ep.planulaSettle > 0.03) {
    ctx.save();
    // Planula body (smoothly crossfades with X-Ray)
    ctx.fillStyle = `rgba(${Math.round(253 + (74 - 253) * xa)}, ${Math.round(164 + (222 - 164) * xa)}, ${Math.round(175 + (128 - 175) * xa)}, ${0.9 - 0.08 * xa})`;
    ctx.beginPath();
    ctx.ellipse(L.planulaX, L.planulaY, 9, 5, Math.PI * 0.45, 0, Math.PI * 2);
    ctx.fill();
    // Ciliated rim
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.ellipse(L.planulaX, L.planulaY, 12, 8, Math.PI * 0.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Basal plate + primary polyp bud in X-Ray / late Ch 4
    if (ep.newPolypBud > 0.05) {
      ctx.fillStyle = `rgba(${Math.round(251 + (226 - 251) * xa)}, ${Math.round(113 + (244 - 113) * xa)}, ${Math.round(133 + (255 - 133) * xa)}, 0.92)`;
      ctx.beginPath();
      ctx.roundRect(L.basalPlateX - 10, L.basalPlateY - 4, 20, 6, 3);
      ctx.fill();
    }
    ctx.restore();
  }

  // Hover rings for the 4 clickable targets
  const drawHoverRing = (px: number, py: number, rad: number, color: string) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };
  if (hoveredFeature === 'coral_polyp_colony') {
    const rInspect = beginHeroInspect(ctx, rctx, false);
    drawHoverRing(L.colonyX, L.colonyY - L.colonyRy * 0.35, Math.max(48, L.colonyRx * 0.68), '#fb7185');
    endHeroInspect(ctx, rInspect);
  }
  if (hoveredFeature === 'coral_cryptochrome') {
    const rInspect = beginHeroInspect(ctx, rctx, false);
    drawHoverRing(L.polypX, L.polypY, 26, '#38bdf8');
    endHeroInspect(ctx, rInspect);
  }
  if (hoveredFeature === 'coral_egg_bundle') {
    drawHoverRing(L.bundleX, L.bundleY, 22, '#ffd166');
  }
  if (hoveredFeature === 'coral_planula' && ep.planulaSettle > 0.05) {
    drawHoverRing(L.planulaX, L.planulaY, 22, '#4ade80');
  }

  // Tier 2 environmental callouts (DESIGN.md §9)
  if (ep.chapter === 0) {
    labelRects.push(
      drawOctopusEnvLabel(
        ctx,
        rctx,
        L.moonX - 130,
        L.waterlineY + 46,
        { x: L.moonX - 65, y: L.waterlineY + 74 },
        'Moonlight: 475 nm Blue',
        '#7dd3fc',
        w,
        h,
        exclusions
      )
    );
  } else if (ep.chapter === 1) {
    labelRects.push(
      drawOctopusEnvLabel(
        ctx,
        rctx,
        L.polypX - 95,
        L.polypY - 46,
        { x: L.polypX, y: L.polypY - 8 },
        'Setting: Polyp Mouth',
        '#fda4af',
        w,
        h,
        exclusions
      )
    );
  } else if (ep.chapter === 2) {
    labelRects.push(
      drawOctopusEnvLabel(
        ctx,
        rctx,
        L.bundleX - 90,
        L.bundleY - 36,
        { x: L.bundleX, y: L.bundleY },
        'F_buoy > F_grav (~0.5 cm/s)',
        '#ffd166',
        w,
        h,
        exclusions
      )
    );
  } else if (ep.chapter === 3 && ep.surfaceSlick > 0.15) {
    labelRects.push(
      drawOctopusEnvLabel(
        ctx,
        rctx,
        L.slickX - 60,
        L.slickY + 34,
        { x: L.slickX, y: L.slickY + 4 },
        'Surface Slick • Cross-Mix',
        '#fda4af',
        w,
        h,
        exclusions
      )
    );
  }

  // Tier 3 story-beat badges (≤ 5 words, < 3.5 s) + Ch 4 time-lapse pill
  const badgeEx = [...exclusions, ...labelRects];
  const badges: (HudRect | null)[] = [
    drawOctopusBadge(ctx, rctx, L.polypX, L.polypY - 64, 'LUNAR CUE', '#38bdf8', ep.lunarCueBadgeAlpha, w, h, badgeEx),
    drawOctopusBadge(ctx, rctx, L.polypX, L.polypY - 64, 'BUNDLES SET', '#fb7185', ep.bundlesSetBadgeAlpha, w, h, badgeEx),
    drawOctopusBadge(ctx, rctx, L.colonyX, L.waterlineY + 58, 'UPWARD SNOW!', '#ffd166', ep.upwardSnowBadgeAlpha, w, h, badgeEx),
    drawOctopusBadge(ctx, rctx, L.basalPlateX - 24, L.basalPlateY - 56, 'NEW REEF', '#4ade80', ep.newReefBadgeAlpha, w, h, badgeEx),
    drawOctopusBadge(ctx, rctx, w * 0.45, 0, '⏩ Time-lapse: days', '#cbd5e1', ep.timeLapseAlpha, w, h, badgeEx),
  ];
  for (const b of badges) if (b) labelRects.push(b);

  // Tier 4 Lunar & Spawn card
  drawCoralSpawningCard(ctx, rctx, ep, w, h);

  // Layer 5: Upright museum pills (DESIGN.md §8) via drawXrayOrganPills
  if (xa > 0.04) {
    const heroF = ['coral_polyp_colony', 'coral_cryptochrome'] as const;
    const pills: { organ: { x: number; y: number }; slot: { x: number; y: number }; text: string; color: string }[] = [
      { organ: { x: L.polypX, y: L.polypY - 2 }, slot: { x: L.polypX - 135, y: L.polypY - 68 }, text: 'Cryptochrome Sensor', color: '#38bdf8' },
      { organ: { x: L.bundleX - 2, y: L.bundleY - 2 }, slot: { x: L.bundleX - 140, y: L.bundleY + 14 }, text: 'Lipid Buoyancy ↑', color: '#ffd166' },
      { organ: { x: L.bundleX + 2, y: L.bundleY + 2 }, slot: { x: L.bundleX + 112, y: L.bundleY + 8 }, text: 'Egg–Sperm Bundle', color: '#fb7185' },
      { organ: { x: L.polypX, y: L.polypY + 12 }, slot: { x: L.polypX - 120, y: L.polypY + 46 }, text: 'Aragonite Cup', color: '#e2f4ff' },
    ];
    const onHeroFlags: (readonly EpisodeFeatureId[] | null)[] = [heroF, null, null, heroF];
    if (ep.chapter === 3 && ep.planulaSettle > 0.15) {
      pills.push({
        organ: { x: L.planulaX, y: L.planulaY },
        slot: { x: L.planulaX + 125, y: L.planulaY + 14 },
        text: 'Planula Larva',
        color: '#4ade80',
      });
      onHeroFlags.push(null);
    }
    drawXrayOrganPills(ctx, rctx, pills, w, h, xa, {
      exclusions: [...exclusions, ...labelRects],
      onHero: onHeroFlags,
    });
  }
}
