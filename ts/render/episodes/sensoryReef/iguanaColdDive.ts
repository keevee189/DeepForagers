import { drawSideCard, sideCardRect } from "../../sideCards.js";
import {
  EpisodeRenderContext,
  beginHeroInspect,
  endHeroInspect,
  drawXrayOrganPills,
  drawIconicXrayHeart,
  iguanaThermalRgb,
  iguanaThermometerRect,
  igClamp01,
  igLerp,
  igHash,
  type XrayOrganPillInput,
} from "../../episodesShared.js";
import {
  computeIguanaGroundDepthM,
  IGUANA_SHORE_XF,
} from "../../../episodes.js";
import { iguanaHeartWords, iguanaSaltGlandWords } from "../../../episodes/iguanaColdDive.js";
import {
  drawEpisodeWaterColumn25d,
} from "../../depth25d.js";
import {
  isCompactCanvas,
  isLandscapePhone,
} from "../../hudLayout.js";
import {
  computeFluidBendImpulse,
  computeSplashCrown,
  computeWakeTrailPoints,
  computeWaterlineSplashPacket,
  type FluidImpulseSource,
  type WaterlineCrossEvent,
} from "../../../episodePhysics.js";
import type {
  HoveredTarget,
  IguanaColdDiveState,
} from "../../../types.js";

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
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width,
    height,
    time,
    pass: 'bg',
    preset: 'reefMacro',
    xrayAlpha,
    surfaceY,
  });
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
  const ix = ep.iguanaX - cameraX;
  const iy = sceneY(ep.iguanaDepthM);
  const igDir = ep.dirScale >= 0 ? 1 : -1;
  const jawX = ix + Math.cos(ep.pitchRad) * L * 0.34 * igDir;
  const jawY = iy + Math.sin(ep.pitchRad) * L * 0.34;

  // Lava crabs scuttle & crouch as the iguana walks past (fixed retreat direction prevents sign-flip teleport)
  for (let ci = 0; ci < 2; ci++) {
    const cxf = ci === 0 ? 0.22 : 0.4;
    const baseCx = sceneX(cxf);
    const baseCy = groundY(cxf);
    const dist = ix - baseCx;
    const nearShore = !ep.submerged && Math.abs(dist) < L * 1.15;
    const alarm = nearShore ? Math.max(0, 1 - Math.abs(dist) / (L * 1.15)) : 0;
    const fleeDir = ci === 0 ? -1 : 1;
    const scuttleX = fleeDir * alarm * 22 + (alarm > 0.1 ? Math.sin(time * 22 + ci) * 2.2 * alarm : 0);
    ctx.save();
    ctx.translate(baseCx + scuttleX, baseCy);
    ctx.scale(1, 1 - alarm * 0.2);
    igDrawCrab(ctx, 0, 0, time * (1 + alarm * 2.2), ci);
    ctx.restore();
  }

  // 4. Red algae garden (monotonic cropping, jaw-proximity bend recoil & drifting scraps)
  const algaeSources: FluidImpulseSource[] = ep.submerged
    ? [{ x: ix, y: iy, vx: igDir * 48, radius: L * 0.9, strength: 0.56 }]
    : [];
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  for (const tf of IG_TUFTS) {
    const bx = sceneX(tf.xf);
    const by = groundY(tf.xf);
    const jawDist = Math.hypot(bx - jawX, by - jawY);
    const jawCrop = ep.submerged && ep.grazeProgress > 0.02 && jawDist < L * 0.42 ? 1 - jawDist / (L * 0.42) : 0;
    const eatenBlend =
      tf.xf < 0.77 ? Math.max(0, Math.min(1, (ep.grazeProgress - tf.order) / 0.08 + 0.5)) : 0;
    const h = tf.h * PXM * 0.9 * (1 - eatenBlend * 0.78) * (1 - jawCrop * 0.14);
    const imp = computeFluidBendImpulse(bx, algaeSources, time, by);
    const bend = Math.sin(time * 0.9 + tf.ph) * 0.35 + Math.sin((t - 40) * 0.9) * 0.2 + imp.bendRad * 0.65;
    ctx.strokeStyle = tf.red ? (tf.hue > 0.5 ? '#dc2626' : '#be123c') : '#22c55e';
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(bx + k * 3, by);
      ctx.quadraticCurveTo(bx + k * 6 + bend * h * 0.4, by - h * 0.5, bx + k * 4 + bend * h, by - h);
      ctx.stroke();
    }
    // Drifting algae scraps detached while actively grazing
    if (jawCrop > 0.25 && ep.grazeProgress < 0.98) {
      ctx.fillStyle = tf.red ? 'rgba(220, 38, 38, 0.72)' : 'rgba(34, 197, 94, 0.72)';
      for (let s = 0; s < 2; s++) {
        const sp = ((time * 1.4 + tf.ph + s * 0.5) % 1);
        const sx = bx + Math.sin(time * 3 + s + tf.ph) * 8 - sp * 18;
        const sy = by - h - sp * 22;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 2.2, 1.1, sp * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 5. Iguana (+ thermal X-Ray crossfade and heat-flow arrows), magnified under the 2× X-Ray Inspect Zoom
  const iguanaInspect = beginHeroInspect(ctx, rctx);
  // Underwater tail-scull micro-bubbles while swimming
  if (ep.submerged && (ep.grazeProgress < 0.08 || ep.grazeProgress > 0.92)) {
    const tailBaseX = ix - Math.cos(ep.pitchRad) * L * 0.45 * igDir;
    const tailBaseY = iy - Math.sin(ep.pitchRad) * L * 0.45;
    const tailBubbles = computeWakeTrailPoints(
      (st) => {
        const dt = time - st;
        return {
          x: tailBaseX - igDir * dt * 44,
          y: tailBaseY + Math.sin(st * 8) * 5 - dt * 18,
          radius: 1.5 + dt * 1.2,
          intensity: 0.6,
        };
      },
      time,
      7,
      0.1
    );
    ctx.save();
    for (const b of tailBubbles) {
      if (b.y < surfaceY + 4) continue;
      ctx.strokeStyle = `rgba(210, 250, 245, ${(0.55 * b.alpha).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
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

  // 7. Sea surface line deformed by exact depth = 0 entry/exit splashes + surf foam against the lava
  const igCrossEvents: WaterlineCrossEvent[] = [
    { x: 0.47 * W - cameraX, tCross: 24.4, strength: 1.35, radius: 52, direction: 'down' },
    { x: shoreX + 18, tCross: 67.5, strength: 1.05, radius: 44, direction: 'up' },
  ];
  // Ch 4 haul-out exit splash crown & droplets
  const exitCrown = computeSplashCrown(igCrossEvents[1]!, surfaceY, t, 10);
  if (exitCrown.active) {
    ctx.save();
    if (exitCrown.ringAlpha > 0.02) {
      ctx.strokeStyle = `rgba(240, 253, 255, ${exitCrown.ringAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(igCrossEvents[1]!.x, surfaceY + 1, exitCrown.ringRadiusX, exitCrown.ringRadiusY, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const d of exitCrown.droplets) {
      ctx.fillStyle = `rgba(248, 253, 255, ${d.alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  let started = false;
  for (let x = Math.max(0, shoreX - 6); x <= width + 10; x += 10) {
    const pkt = computeWaterlineSplashPacket(x, igCrossEvents, t);
    const y = surfaceY + Math.sin(x * 0.018 + time * 1.8) * 3 + Math.sin(x * 0.05 - time * 2.6) * 1.5 + pkt.waveDy;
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
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width,
    height,
    time,
    pass: 'fg',
    preset: 'reefMacro',
    xrayAlpha: xa,
    surfaceY,
  });

  // 9. Hero-Diver-style X-Ray organ callout pills (clamped clear of right-side Body Heat thermometer)
  if (xa > 0.05) {
    const flat = ep.pose === 'bask' ? 0.85 : 1;
    const tyScale = flat * 1.3;
    const vaso = ep.submerged ? 0.15 : ep.warming ? 1 : 0.6;
    const P = (lx: number, ly: number): { x: number; y: number } => igLocalToScreen(ep, ix, iy, lx, ly);
    const dir = ep.dirScale < 0 ? -1 : 1;
    const fanLeft = isLandscapePhone(width, height) && ix > width * 0.45;
    const pills: XrayOrganPillInput[] = [
      {
        organ: P(0.088, 0.014 * tyScale),
        slot: fanLeft
          ? { x: Math.min(ix - L * 0.35, width * 0.45), y: Math.min(iy + L * 0.1, height - 60) }
          : { x: ix + dir * L * 0.24, y: iy + L * 0.26 },
        text: `♥ ${ep.heartBpm} bpm`,
        color: '#ff5c7c',
      },
      {
        organ: P(-0.08, 0.03 * tyScale),
        slot: fanLeft
          ? { x: Math.max(210, ix - L * 0.65), y: Math.min(iy + L * 0.25, height - 92) }
          : { x: ix - dir * L * 0.28, y: iy + L * 0.26 },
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
        slot: fanLeft
          ? { x: Math.max(210, ix - L * 0.55), y: Math.max(84, iy - L * 0.38) }
          : { x: ix - dir * L * 0.22, y: iy - L * 0.32 },
        text: ep.submerged ? 'Lungs • Breath-Hold' : 'Lungs • Breathing',
        color: '#ff9ab6',
      },
      {
        organ: P(0.305, -0.028),
        slot: fanLeft
          ? { x: Math.min(width - 135, ix - L * 0.15), y: Math.max(84, iy - L * 0.32) }
          : { x: ix + dir * L * 0.32, y: iy - L * 0.3 },
        text: `Salt Gland • ${Math.round(ep.saltGland * 100)}%`,
        color: '#38e8ff',
      },
    ];
    if (ep.grazeProgress > 0.05) {
      pills.push({
        organ: P(-0.06, 0.022 * tyScale),
        slot: fanLeft
          ? { x: Math.max(210, ix - L * 0.7), y: Math.max(120, iy - L * 0.12) }
          : { x: ix - dir * L * 0.34, y: iy - L * 0.06 },
        text: `Stomach • Algae ${Math.round(ep.grazeProgress * 100)}%`,
        color: '#4ade80',
      });
    }
    drawXrayOrganPills(ctx, rctx, pills, width, height, xa, {
      exclusions: [sideCardRect(ep, width, height)],
      onHero: true,
    });
  }

  // 10. Body-heat thermometer: the story's ticking clock (always visible)
  drawSideCard(ctx, rctx, ep, xa, width, height, () => igDrawThermometer(ctx, rctx, ep, width, height));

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


function igDrawThermometer(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: IguanaColdDiveState,
  width: number,
  height: number
): void {
  const T_MIN = 20;
  const T_MAX = 38;
  const compact = isCompactCanvas(width, height);
  const { x: bx, y: by, w: boxW, h: boxH } = iguanaThermometerRect(width, height);
  const tubeH = boxH - 126;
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
  ctx.font = '800 9.5px system-ui, -apple-system, sans-serif';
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
  const heartWord = iguanaHeartWords(ep.submerged);
  ctx.fillStyle = heartWord === 'slow' ? '#93c5fd' : '#fca5a5';
  ctx.font = '700 10px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Heart: ${heartWord}`, bx + boxW / 2, ty + tubeH + 62);
  const saltWord = iguanaSaltGlandWords(ep.saltGland, ep.sneezeAgeSec);
  ctx.fillStyle = saltWord === 'full' ? '#fde047' : '#cbd5e1';
  ctx.fillText(`Salt gland: ${saltWord}`, bx + boxW / 2, ty + tubeH + 78);
  ctx.restore();
}
