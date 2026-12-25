import { drawSideCard, sideCardRect } from "../../sideCards.js";
import {
  EpisodeRenderContext,
  beginHeroInspect,
  endHeroInspect,
  drawXrayOrganPills,
  drawIconicXrayHeart,
} from "../../episodesShared.js";
import {
  computeOctopusActorScreenCoords,
  octopusBroodCardRect,
  OCTOPUS_EGG_STRING_COUNT,
  OCTOPUS_POUNCE_SEC,
  OCTOPUS_THIEF_CHASED_SEC,
  getEpisodeStoryTime,
} from "../../../episodes.js";
import {
  drawEpisodeWaterColumn25d,
  type EpisodeWaterColumnPreset,
} from "../../depth25d.js";
import type { OctopusActorScreenCoords } from "../../../episodes.js";
import { type HudRect } from "../../hudLayout.js";
import {
  computeBurstPlumePuffs,
  computeFluidBendImpulse,
  type FluidImpulseSource,
} from "../../../episodePhysics.js";
import type { OctopusLongWatchState } from "../../../types.js";
import { type OcPt, drawOctopusEnvLabel, drawOctopusBadge } from "./shared.js";

// ============================================================================
// Episode 21: Giant Pacific Octopus — "The Hunter Who Stopped Eating"
// ============================================================================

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
  // Physically sway & flutter when the mother's Ch 3 siphon jet sweeps fresh water across them
  const eggJetSources: FluidImpulseSource[] = [];
  if (ep.siphonJet > 0.02) {
    eggJetSources.push({
      x: layout.heroX + layout.s * 0.32,
      y: layout.heroY - layout.s * 0.27,
      vx: 115 * ep.siphonJet,
      vy: -65 * ep.siphonJet,
      radius: rx * 1.35,
      strength: 0.78 * ep.siphonJet,
    });
  }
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
      const bend = computeFluidBendImpulse(sx, eggJetSources, time, top + count * egg);
      const jetDeflect = bend.bendRad * (back ? 16 : 24);
      const jetFlutter = bend.flutter * (back ? 2.4 : 4.2);
      ctx.save();
      ctx.globalAlpha = strAlpha * (back ? 0.55 : 1);
      ctx.strokeStyle = 'rgba(230, 220, 190, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, top - 8);
      ctx.lineTo(sx + Math.sin(time * 0.9 + i) * 1.5 + jetDeflect * 0.14, top);
      ctx.stroke();
      for (let kk = 0; kk < count; kk++) {
        const frac = (kk + 1) / count;
        const pendulum = frac * frac;
        const wave = Math.sin(time * (0.9 + bend.intensity * 3.8) + i + kk * 0.5) * (1.5 + bend.intensity * 2.6) * (1 + kk * 0.12);
        const ex = sx + wave + jetDeflect * pendulum + jetFlutter * frac;
        const ey = top + kk * egg * 2.3 + (back ? 4 : 0) - Math.abs(jetDeflect) * pendulum * 0.14;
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
  const exclusions: HudRect[] = [sideCardRect(ep, w, h)];
  if (ep.scene === 'reef') {
    // Ch 1: keep labels, badges and X-Ray pills off the crab so the web pounce stays visible (esp. on phones).
    const cr = s * 0.26;
    exclusions.push({ x: layout.crabX - cr * 1.7, y: layout.crabY - cr * 1.2, w: cr * 3.4, h: cr * 2.4 });
  }
  const labelRects: HudRect[] = [];
  const octoPreset: EpisodeWaterColumnPreset = ep.scene === 'reef' ? 'reefMacro' : 'twilight';

  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'bg',
    preset: octoPreset,
    xrayAlpha: xa,
  });

  if (ep.scene === 'reef') drawOctopusReefStage(ctx, layout, w, h, time);
  else if (ep.scene === 'den') drawOctopusDenStage(ctx, ep, layout, w, h, time, xa);
  else drawOctopusReleaseStage(ctx, layout, w, h, time);

  // Supporting actors behind the hero
  if (ep.scene === 'reef') {
    // Ch 1 crab: active lateral scuttle before pounce, then engulfed under parachute web with seabed silt puff
    const crabAlpha = 1 - 0.55 * ep.crabCaught;
    const scuttleAmp = (1 - ep.crabCaught) * s * 0.14;
    const crabScuttleX = Math.sin(time * 6.5) * scuttleAmp;
    const crabScuttleY = Math.abs(Math.sin(time * 13)) * (1 - ep.crabCaught) * 2.5;
    drawOctopusCrab(ctx, layout.crabX + crabScuttleX, layout.crabY - crabScuttleY, s * 0.26, time * (1.8 - ep.crabCaught * 0.9), crabAlpha);

    // Seabed silt puff erupting on parachute-web pounce contact (deterministic on storyT)
    const pouncePuffs = computeBurstPlumePuffs(layout.crabX, layout.floorY - 4, OCTOPUS_POUNCE_SEC, storyT, 14, 34, 2.2, s * 0.12);
    if (pouncePuffs.length > 0) {
      ctx.save();
      for (const p of pouncePuffs) {
        ctx.fillStyle = `rgba(186, 174, 152, ${(0.34 * p.alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.radius * 1.25, p.radius * 0.78, p.rotation, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  } else if (ep.scene === 'den' && ep.thiefApproach > 0.02) {
    const retreat = storyT > OCTOPUS_THIEF_CHASED_SEC ? 1 : 0;
    const recoilAge = Math.max(0, storyT - OCTOPUS_THIEF_CHASED_SEC);
    const tumble = retreat ? Math.sin(recoilAge * 14) * Math.exp(-recoilAge * 1.2) * 0.45 : 0;
    ctx.save();
    ctx.translate(layout.thiefX, layout.thiefY);
    ctx.rotate(tumble);
    drawOctopusCrab(ctx, 0, 0, s * 0.25, time * (retreat ? 2.4 : 1.3), Math.min(1, ep.thiefApproach * 1.7));
    ctx.restore();

    // Swat recoil silt/bubble burst right when mother pushes the egg thief back
    const swatPuffs = computeBurstPlumePuffs(layout.thiefX, layout.thiefY, OCTOPUS_THIEF_CHASED_SEC, storyT, 10, 30, 1.5, s * 0.08);
    if (swatPuffs.length > 0) {
      ctx.save();
      for (const p of swatPuffs) {
        ctx.fillStyle = `rgba(186, 230, 253, ${(0.42 * p.alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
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
  // Ch 1 parachute-web engulfment canopy draping over the crab during pounce
  if (ep.scene === 'reef' && ep.webSpread > 0.25 && ep.crabCaught < 0.92) {
    const canopyA = Math.min(1, (ep.webSpread - 0.25) / 0.45) * (1 - Math.max(0, (ep.crabCaught - 0.65) / 0.35)) * (1 - 0.55 * xa);
    if (canopyA > 0.02) {
      ctx.save();
      ctx.fillStyle = `rgba(198, 92, 62, ${(0.34 * canopyA).toFixed(3)})`;
      ctx.strokeStyle = `rgba(244, 165, 130, ${(0.52 * canopyA).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(layout.crabX, layout.crabY - s * 0.14, s * 0.56 * ep.webSpread, s * 0.32 * ep.webSpread, 0, Math.PI, Math.PI * 2);
      ctx.quadraticCurveTo(layout.crabX, layout.crabY + s * 0.12, layout.crabX - s * 0.56 * ep.webSpread, layout.crabY - s * 0.14);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
  // Ch 3 active arm swat + repel jet when chasing off the intruding egg thief
  if (ep.scene === 'den' && ep.thiefApproach > 0.15) {
    const swatDt = storyT - OCTOPUS_THIEF_CHASED_SEC;
    if (swatDt > -1.0 && swatDt < 1.8) {
      const swatEnv = Math.exp(-Math.pow((swatDt - 0.15) / 0.65, 2));
      ctx.save();
      // Extended swatting arm reaching toward thief
      ctx.strokeStyle = `rgba(218, 126, 98, ${(0.78 * swatEnv * (1 - 0.5 * xa)).toFixed(3)})`;
      ctx.lineWidth = Math.max(3, s * 0.09);
      ctx.lineCap = 'round';
      const tipX = ocLerp(layout.heroX, layout.thiefX, 0.78 * swatEnv);
      const tipY = ocLerp(layout.heroY, layout.thiefY, 0.78 * swatEnv);
      ctx.beginPath();
      ctx.moveTo(layout.heroX - s * 0.15, layout.heroY + s * 0.08);
      ctx.quadraticCurveTo(
        ocLerp(layout.heroX, tipX, 0.5),
        ocLerp(layout.heroY, tipY, 0.5) - s * 0.25 * swatEnv,
        tipX,
        tipY
      );
      ctx.stroke();
      // Repel jet burst toward thief
      ctx.strokeStyle = `rgba(186, 230, 253, ${(0.68 * swatEnv).toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(organs.siphon.x, organs.siphon.y);
      ctx.lineTo(ocLerp(organs.siphon.x, layout.thiefX, 0.9), ocLerp(organs.siphon.y, layout.thiefY, 0.9));
      ctx.stroke();
      ctx.restore();
    }
  }
  if (ep.siphonJet > 0.02 && ep.scene !== 'reef') {
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const k = (time * 0.95 + i / 6) % 1;
      const spread = (i - 2.5) * 15;
      const mx = ocLerp(organs.siphon.x, jetTarget.x, 0.5) + spread * 0.85;
      const my = ocLerp(organs.siphon.y, jetTarget.y, 0.5) + 16 + Math.sin(time * 4 + i) * 5;
      const ex = ocLerp(organs.siphon.x, jetTarget.x, k) + spread * (0.4 + 0.9 * k);
      const ey = ocLerp(organs.siphon.y, jetTarget.y, k);
      ctx.globalAlpha = Math.sin(k * Math.PI) * ep.siphonJet * 0.82;
      ctx.strokeStyle = 'rgba(186, 238, 248, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(organs.siphon.x, organs.siphon.y);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();
      // Aeration micro-bubble traveling along the jet streamline
      ctx.fillStyle = 'rgba(224, 247, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(ex, ey, 1.5 + (i % 2) * 0.9, 0, Math.PI * 2);
      ctx.fill();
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

  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'fg',
    preset: octoPreset,
    xrayAlpha: xa,
  });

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
  drawSideCard(ctx, rctx, ep, xa, w, h, () => drawOctopusBroodCard(ctx, rctx, ep, w, h));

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
