import {
  EpisodeRenderContext,
  beginHeroInspect,
  endHeroInspect,
  drawDottedCalloutLeader,
  drawXrayOrganPills,
  drawIconicXrayHeart,
} from "../episodesShared.js";
import {
  computeHumboldtActorScreenCoords,
  computeOctopusActorScreenCoords,
  octopusBroodCardRect,
  computeLarvaceanActorScreenCoords,
  larvaceanCardRect,
  larvaceanFlowPhase,
  larvaceanSnowDrift,
  computeCoralSpawningActorScreenCoords,
  coralSpawningCardRect,
  OCTOPUS_EGG_STRING_COUNT,
  OCTOPUS_POUNCE_SEC,
  OCTOPUS_THIEF_CHASED_SEC,
  evaluateTentacleStrike,
  getEpisodeStoryTime,
  humboldtCardRect,
  getEpisodeCanvasExclusions,
} from "../../episodes.js";
import {
  computeEpisodeActorDepth,
  createBioCloudParticles,
  drawBioBloomLayer,
  drawDorsalCaustics,
  drawEpisodeWaterColumn25d,
  type CreatureDepthPlacement,
  type EpisodeWaterColumnPreset,
} from "../depth25d.js";
import type { LarvaceanActorScreenCoords, OctopusActorScreenCoords } from "../../episodes.js";
import {
  HUD_FALLBACK_TOP_INSET,
  hudFallbackBottomInset,
  usableHudLayout,
  type HudRect,
} from "../hudLayout.js";
import {
  computeBodyRepulsionOffset,
  computeBurstPlumePuffs,
  computeFluidBendImpulse,
  computeWakeTrailPoints,
  type FluidImpulseSource,
  type RepulsorActor,
} from "../../episodePhysics.js";
import type {
  EpisodeFeatureId,
  CoralSpawningState,
  HumboldtSquidState,
  OctopusLongWatchState,
  LarvaceanState,
} from "../../types.js";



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
  const bottom = h - (hud?.bottomInset ?? hudFallbackBottomInset(w, h)) - 8;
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
  const exclusions: HudRect[] = [octopusBroodCardRect(w, h)];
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


const HUMBOLDT_BIO_CLOUD = createBioCloudParticles(20);

function humboldtWaterPreset(ep: HumboldtSquidState): EpisodeWaterColumnPreset {
  if (ep.chapter === 0) return 'twilight';
  if (ep.chapter === 1) return ep.depthM > 90 ? 'twilight' : 'pelagicSunlit';
  if (ep.chapter === 2) return 'twilight';
  return ep.depthM < 85 ? 'pelagicSunlit' : 'twilight';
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

  // 2.5D Water-column suspended particles / marine snow (bg pass) + Ch2 fast downward water-rush parallax
  const waterPreset = humboldtWaterPreset(ep);
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'bg',
    preset: waterPreset,
    xrayAlpha,
    surfaceY: waterTopY,
    cameraDepth: ep.depthM,
  });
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
  }

  // Pulsed funnel jet rings + bioluminescent wake synced to mantle contractions
  if (ep.mantlePulse > 0.12 || ep.chapter === 1 || ep.chapter === 3) {
    const jetPower = Math.max(0.25, ep.mantlePulse);
    const wakePts = computeWakeTrailPoints(
      (st) => {
        const dt = time - st;
        return {
          x: coords.heroX - Math.cos(ep.heroPitchRad) * (coords.L * 0.18 + dt * 62),
          y: coords.heroY - Math.sin(ep.heroPitchRad) * (coords.L * 0.18 + dt * 62) + Math.sin(st * 8) * 4,
          radius: 3.2 + dt * 7,
          intensity: jetPower * 0.65,
        };
      },
      time,
      7,
      0.1
    );
    ctx.save();
    for (let i = 0; i < wakePts.length; i++) {
      const pt = wakePts[i]!;
      ctx.strokeStyle = `rgba(125, 211, 252, ${(0.42 * pt.alpha).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, pt.radius * 0.6, pt.radius * 1.1, ep.heroPitchRad, 0, Math.PI * 2);
      ctx.stroke();
      // Bioluminescent plankton wake speck
      ctx.fillStyle = `rgba(56, 232, 255, ${(0.52 * pt.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pt.x + Math.sin(i * 2.3) * 5, pt.y + Math.cos(i * 1.9) * 5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Tier C: distant hazed squid shoal (deterministic 2.5D background planes)
  ctx.save();
  ctx.fillStyle = '#475569';
  for (let i = 0; i < 4; i++) {
    const d = computeEpisodeActorDepth('humboldt_squid_double_life', 100 + i, 18, 'background');
    const bx = w * (0.14 + i * 0.19) + Math.sin(time * 0.7 + i) * 14 * d.scale;
    const by = h * (0.28 + (i % 2) * 0.14);
    ctx.globalAlpha = d.alpha * 0.42;
    ctx.beginPath();
    ctx.ellipse(bx, by, 26 * d.scale, 7 * d.scale, -0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Tier B: Neighbour squid (Ch1 backlit glow, Ch3 red-white-red flashing; large support -> behind hero)
  if (ep.chapter === 0 || ep.chapter === 2) {
    const nDepth = computeEpisodeActorDepth('humboldt_squid_double_life', 1, 42, 'support');
    drawHumboldtSquidActor(
      ctx,
      rctx,
      coords.neighbourX,
      coords.neighbourY,
      coords.L * 0.62 * nDepth.scale,
      0.08,
      time + 1.2,
      0.18,
      0,
      {
        isHero: false,
        backlitGlow: ep.chapter === 0 ? 1 : 0,
        flicker: 0,
        flashRedWhite: ep.chapter === 2 ? 1 : 0,
        oxygenLevel: ep.oxygenLevel,
        stomachFill: 0,
        strikeU: 0,
        beakGape: 0,
        alpha: 0.88 * nDepth.alpha,
      }
    );
  }

  // Tier B: Lanternfish column (> 20 cached sprites in Ch2 with depth-gated radial evasion scatter; target in Ch3)
  const lfSprite = getLanternfishSprite();
  const fgLanternfish: Array<{ fx: number; fy: number; depth: CreatureDepthPlacement }> = [];
  if (ep.chapter === 1 && lfSprite) {
    const squidRepulsor: RepulsorActor[] = [
      { x: coords.heroX, y: coords.heroY, rx: coords.L * 0.72, ry: coords.L * 0.38, angle: ep.heroPitchRad, strength: 46, z: 0 },
    ];
    const bgFish: Array<{ fx: number; fy: number; depth: CreatureDepthPlacement }> = [];
    for (let i = 0; i < 24; i++) {
      const depth = computeEpisodeActorDepth('humboldt_squid_double_life', 10 + i, 14, 'support');
      let fx = w * 0.16 + (i % 5) * 34 + Math.sin(time * 1.6 + i) * 8 * depth.scale;
      let fy = waterTopY + 60 + ((i * 22 + time * 18) % Math.max(120, h * 0.56));
      const rep = computeBodyRepulsionOffset(fx, fy, squidRepulsor, 1.0, depth.z);
      fx += rep.dx;
      fy += rep.dy;
      if (depth.foreground) {
        fgLanternfish.push({ fx, fy, depth });
      } else {
        bgFish.push({ fx, fy, depth });
      }
    }
    bgFish.sort((a, b) => b.depth.z - a.depth.z);
    ctx.save();
    for (const f of bgFish) {
      ctx.globalAlpha = f.depth.alpha;
      const fw = 48 * f.depth.scale;
      const fh = 24 * f.depth.scale;
      ctx.drawImage(lfSprite, f.fx - fw * 0.5, f.fy - fh * 0.5, fw, fh);
    }
    ctx.restore();
    ctx.save();
    ctx.font = '600 11px "Nunito", sans-serif';
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('Lanternfish rising', w * 0.14, Math.max(waterTopY + 38, h * 0.28));
    ctx.restore();
  } else if (ep.chapter === 2 && lfSprite && ep.catchesCount === 0) {
    const lfBioAlpha = 0.42 * (1 - 0.55 * xrayAlpha);
    drawBioBloomLayer(ctx, HUMBOLDT_BIO_CLOUD, coords.lanternfishX, coords.lanternfishY, 26, time, 'back', lfBioAlpha);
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
    drawBioBloomLayer(ctx, HUMBOLDT_BIO_CLOUD, coords.lanternfishX, coords.lanternfishY, 26, time, 'front', lfBioAlpha);
  }

  // Ch4: Tuna lingering higher (Tier B) + Sperm whale (Tier B, z=0 clickable target) + escape effects
  let fgInkPuffs: ReturnType<typeof computeBurstPlumePuffs> = [];
  if (ep.chapter === 3) {
    // Tuna higher up (large support -> behind hero, 2.5D fusiform silhouette)
    const tunaDepth = computeEpisodeActorDepth('humboldt_squid_double_life', 2, 38, 'support');
    const tunaWag = Math.sin(time * 5.2) * 3.5;
    ctx.save();
    ctx.translate(w * 0.24, h * 0.28);
    ctx.rotate(0.06);
    ctx.scale(tunaDepth.scale, tunaDepth.scale);
    ctx.globalAlpha = tunaDepth.alpha;
    const tunaGrad = rctx.getCachedGradient('humboldt_bg_tuna_25d', () => {
      const g = ctx.createLinearGradient(0, -14, 0, 14);
      g.addColorStop(0, '#0f172a');
      g.addColorStop(0.38, '#1e3a5f');
      g.addColorStop(0.72, '#64748b');
      g.addColorStop(1, '#cbd5e1');
      return g;
    });
    // Dorsal fin
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(-4, -10);
    ctx.quadraticCurveTo(-14, -21, -18, -9);
    ctx.closePath();
    ctx.fill();
    // Crescent forked tail
    ctx.fillStyle = '#1e3a5f';
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.quadraticCurveTo(-44, -12 + tunaWag * 0.5, -50, -16 + tunaWag);
    ctx.quadraticCurveTo(-42, -3 + tunaWag * 0.25, -40, 0);
    ctx.quadraticCurveTo(-42, 3 + tunaWag * 0.25, -50, 16 + tunaWag);
    ctx.quadraticCurveTo(-44, 12 + tunaWag * 0.5, -34, 0);
    ctx.closePath();
    ctx.fill();
    // Fusiform body
    ctx.fillStyle = tunaGrad;
    ctx.beginPath();
    ctx.moveTo(38, 0);
    ctx.quadraticCurveTo(18, -14, -10, -10);
    ctx.quadraticCurveTo(-28, -6, -36, 0);
    ctx.quadraticCurveTo(-28, 6, -10, 10);
    ctx.quadraticCurveTo(18, 13, 38, 0);
    ctx.closePath();
    ctx.fill();
    // Dorsal rim highlight + pectoral fin + eye specular
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.48)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-26, -6);
    ctx.quadraticCurveTo(6, -12, 32, -2);
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(10, 2);
    ctx.quadraticCurveTo(-2, 12, -8, 14);
    ctx.quadraticCurveTo(-2, 6, 4, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(24, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(24.7, -2.6, 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Sperm whale (Tier B, z = 0 stage target — full 2.5D biological anatomy)
    if (ep.whaleApproach > 0.02) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, ep.whaleApproach * 1.6);
      const wx = coords.whaleX;
      const wy = coords.whaleY;
      ctx.translate(wx, wy);
      ctx.scale(-1.05, 1.05); // Face left toward the escaping squid (head at +x, tail at -x)

      const tailWag = Math.sin(time * 2.4) * 11;
      const finWag = 0.05 + Math.sin(time * 2.4 + 1.2) * 0.12;
      const skinFade = Math.max(0.26, 1 - 0.74 * xrayAlpha);

      // 1. Far pectoral flipper (behind body, darker)
      ctx.save();
      ctx.globalAlpha *= 0.9 * skinFade;
      ctx.translate(22, 19);
      ctx.rotate(0.62 + finWag * 0.75);
      ctx.fillStyle = '#111d2f';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-7, 20, -21, 25);
      ctx.quadraticCurveTo(-24, 11, -10, -2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 2. Articulated tail peduncle & horizontal triangular flukes
      ctx.save();
      ctx.translate(-74, 0);
      ctx.rotate(tailWag * 0.014);
      const peduncleGrad = rctx.getCachedGradient('humboldt_whale_peduncle_25d', () => {
        const g = ctx.createLinearGradient(0, -38, 0, 30);
        g.addColorStop(0, '#1e3452');
        g.addColorStop(0.32, '#43648a');
        g.addColorStop(0.72, '#2a415e');
        g.addColorStop(1, '#142134');
        return g;
      });
      ctx.fillStyle = peduncleGrad;
      ctx.beginPath();
      ctx.moveTo(28, -20);
      ctx.quadraticCurveTo(-20, -14, -64, -5 + tailWag * 0.3);
      ctx.lineTo(-64, 5 + tailWag * 0.3);
      ctx.quadraticCurveTo(-20, 15, 28, 18);
      ctx.closePath();
      ctx.fill();

      ctx.translate(-62, tailWag * 0.32);
      const flukePitch = Math.sin(time * 2.4) * 4.0;
      // Far fluke blade
      ctx.fillStyle = '#162436';
      ctx.beginPath();
      ctx.moveTo(6, -3);
      ctx.quadraticCurveTo(-4, -15 + flukePitch * 0.6, -24, -17 + flukePitch);
      ctx.quadraticCurveTo(-18, -7 + flukePitch * 0.4, -12, -1 + flukePitch * 0.2);
      ctx.closePath();
      ctx.fill();
      // Near fluke blade
      const flukeGrad = rctx.getCachedGradient('humboldt_whale_fluke_25d', () => {
        const g = ctx.createLinearGradient(6, -2, -26, 26);
        g.addColorStop(0, '#344f72');
        g.addColorStop(0.55, '#2a415e');
        g.addColorStop(1, '#172538');
        return g;
      });
      ctx.fillStyle = flukeGrad;
      ctx.beginPath();
      ctx.moveTo(7, -1);
      ctx.quadraticCurveTo(-6, 1 + flukePitch * 0.25, -11, 0 + flukePitch * 0.25);
      ctx.quadraticCurveTo(-18, 9 + flukePitch * 0.55, -30, 26 + flukePitch);
      ctx.quadraticCurveTo(-8, 20 + flukePitch * 0.5, 8, 5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(5, 0);
      ctx.quadraticCurveTo(-12, 10 + flukePitch * 0.5, -29, 25 + flukePitch);
      ctx.stroke();
      ctx.restore();

      // 3. Main body & iconic boxy spermaceti head (3D cylindrical countershading)
      const traceWhaleBody = (): void => {
        ctx.beginPath();
        ctx.moveTo(106, -24);
        ctx.quadraticCurveTo(96, -37, 68, -36);
        ctx.quadraticCurveTo(14, -36, -18, -28);
        ctx.quadraticCurveTo(-34, -36, -48, -24);
        ctx.quadraticCurveTo(-60, -23, -72, -14);
        ctx.quadraticCurveTo(-66, 0, -72, 14);
        ctx.quadraticCurveTo(-22, 29, 28, 26);
        ctx.quadraticCurveTo(56, 22, 74, 14);
        ctx.lineTo(104, 12);
        ctx.quadraticCurveTo(114, 6, 112, -10);
        ctx.quadraticCurveTo(112, -20, 106, -24);
        ctx.closePath();
      };
      const whaleBodyGrad = rctx.getCachedGradient('humboldt_whale_body_25d', () => {
        const g = ctx.createLinearGradient(0, -38, 0, 30);
        g.addColorStop(0, '#1e3452');
        g.addColorStop(0.32, '#43648a');
        g.addColorStop(0.72, '#2a415e');
        g.addColorStop(1, '#142134');
        return g;
      });
      ctx.fillStyle = whaleBodyGrad;
      traceWhaleBody();
      ctx.fill();

      // 4. Shallow dawn dorsal caustics ONLY when depth < 65 m
      if (ep.depthM < 65) {
        const causticA = Math.max(0, 1 - ep.depthM / 65) * 0.34 * skinFade;
        if (causticA > 0.02) {
          ctx.save();
          traceWhaleBody();
          ctx.clip();
          drawDorsalCaustics(ctx, time, -72, 114, -38, 4, causticA, 2.2);
          ctx.restore();
        }
      }

      // 5. Dorsal rim light, ventral sheen, corrugated skin wrinkles & squid-sucker scars
      ctx.strokeStyle = ep.depthM < 120 ? 'rgba(186, 238, 255, 0.56)' : 'rgba(125, 211, 252, 0.34)';
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(106, -22);
      ctx.quadraticCurveTo(95, -35, 68, -34);
      ctx.quadraticCurveTo(16, -34, -16, -26);
      ctx.quadraticCurveTo(-33, -33, -47, -23);
      ctx.stroke();

      ctx.fillStyle = 'rgba(176, 212, 240, 0.16)';
      ctx.beginPath();
      ctx.ellipse(2, 16, 56, 9, 0.05, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(20, 32, 50, 0.35)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 6; i++) {
        const rx = -26 + i * 14;
        ctx.beginPath();
        ctx.moveTo(rx, -16);
        ctx.quadraticCurveTo(rx + 4, 0, rx - 2, 14);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(215, 236, 255, 0.45)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(88, -10, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(76, -20, 3.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(92, 0);
      ctx.lineTo(103, -5);
      ctx.moveTo(89, 5);
      ctx.lineTo(101, 1);
      ctx.stroke();

      // 6. Articulated underslung lower jaw + conical teeth
      const jawOpen = ep.missedBadgeAlpha > 0.1 ? 0.38 : 0.08;
      ctx.save();
      ctx.translate(46, 15);
      ctx.rotate(jawOpen * 0.45);
      ctx.fillStyle = '#25354c';
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.lineTo(54, -2);
      ctx.quadraticCurveTo(58, 4, 48, 7);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e2f4ff';
      for (let tIdx = 0; tIdx < 5; tIdx++) {
        const tx = 14 + tIdx * 8;
        ctx.beginPath();
        ctx.moveTo(tx - 1.4, -2);
        ctx.lineTo(tx, -6.2);
        ctx.lineTo(tx + 1.4, -2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 7. Near pectoral flipper (lighter shaded + rim)
      ctx.save();
      ctx.translate(30, 17);
      ctx.rotate(0.54 + finWag);
      const nearFlipperGrad = rctx.getCachedGradient('humboldt_whale_flipper_25d', () => {
        const g = ctx.createLinearGradient(0, 0, -24, 24);
        g.addColorStop(0, '#3c5a80');
        g.addColorStop(1, '#1d2f49');
        return g;
      });
      ctx.fillStyle = nearFlipperGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-8, 22, -24, 27);
      ctx.quadraticCurveTo(-27, 12, -12, -3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
      ctx.lineWidth = 1.0;
      ctx.stroke();
      ctx.restore();

      // 8. Recessed dark eye + crisp white specular dot
      ctx.fillStyle = '#09111e';
      ctx.beginPath();
      ctx.arc(52, 4, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fbff';
      ctx.beginPath();
      ctx.arc(53, 2.8, 1.3, 0, Math.PI * 2);
      ctx.fill();

      // 9. Bow bioluminescent plankton sparkles (C24, visual only — soft cached glow sprites)
      for (let i = 0; i < 6; i++) {
        const px = 114 + Math.sin(time * 4.5 + i * 1.3) * 10;
        const py = -22 + i * 7.5 + Math.cos(time * 3.8 + i) * 3;
        rctx.drawGlowSprite(ctx, px, py, 6, 6, 'humboldt_whale_bio', 125, 211, 252, 0.42);
      }

      if (hoveredFeature === 'humboldt_sperm_whale') {
        ctx.strokeStyle = 'rgba(56, 232, 255, 0.72)';
        ctx.lineWidth = 2;
        ctx.strokeRect(-142, -42, 262, 84);
      }
      ctx.restore();
    }

    // Water-push ripple rings (C20, near-field only) + back half of escape ink puffs
    if (ep.waterPushAlpha > 0.02) {
      ctx.save();
      const inkPuffs = computeBurstPlumePuffs(coords.heroX + 24, coords.heroY, 0, (1 - ep.waterPushAlpha) * 1.5, 10, 48, 1.8, 12);
      const backPuffs: typeof inkPuffs = [];
      fgInkPuffs = [];
      for (let i = 0; i < inkPuffs.length; i++) {
        if (i % 2 === 0) backPuffs.push(inkPuffs[i]!);
        else fgInkPuffs.push(inkPuffs[i]!);
      }
      for (const p of backPuffs) {
        ctx.fillStyle = `rgba(12, 16, 30, ${(0.58 * p.alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.radius * 1.3, p.radius * 0.9, p.rotation, 0, Math.PI * 2);
        ctx.fill();
      }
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

  // Tier A Hero Humboldt Squid (z = 0 stage plane, with 2x Inspect Zoom; Ch4 dims & fades 17-24 s)
  const ch4Fade =
    ep.chapter === 3 ? Math.max(0.18, 1 - Math.max(0, getEpisodeStoryTime(ep) - 89) / 7) : 1;
  const heroBloomAlpha =
    (ep.chapter === 0 ? 0.36 : ep.chapter === 2 ? 0.48 : ep.chapter === 1 ? 0.24 : 0) *
    ch4Fade *
    (1 - 0.55 * xrayAlpha);
  if (heroBloomAlpha > 0.02) {
    drawBioBloomLayer(ctx, HUMBOLDT_BIO_CLOUD, coords.heroX, coords.heroY, coords.L * 0.52, time, 'back', heroBloomAlpha);
  }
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
  // Shallow dawn dorsal caustics ONLY in Ch4 dawn when depth < 65 m
  if (ep.chapter === 3 && ep.depthM < 65) {
    const causticA = Math.max(0, 1 - ep.depthM / 65) * 0.32 * ch4Fade * (1 - 0.74 * xrayAlpha);
    if (causticA > 0.02) {
      ctx.save();
      ctx.translate(coords.heroX, coords.heroY);
      ctx.rotate(ep.heroPitchRad);
      ctx.beginPath();
      ctx.ellipse(coords.L * 0.14, 0, coords.L * 0.36, coords.L * 0.12, 0, 0, Math.PI * 2);
      ctx.clip();
      drawDorsalCaustics(ctx, time, -coords.L * 0.24, coords.L * 0.5, -coords.L * 0.13, coords.L * 0.13, causticA, 2.2);
      ctx.restore();
    }
  }
  endHeroInspect(ctx, heroGroupInspected);
  if (heroBloomAlpha > 0.02) {
    drawBioBloomLayer(ctx, HUMBOLDT_BIO_CLOUD, coords.heroX, coords.heroY, coords.L * 0.52, time, 'front', heroBloomAlpha);
  }

  // Foreground actors & 2.5D bokeh (drawn after hero, before HUD badges/cards/pills)
  if (fgLanternfish.length > 0 && lfSprite) {
    const fgFishFade = 1 - 0.45 * xrayAlpha;
    if (fgFishFade > 0.02) {
      ctx.save();
      for (const f of fgLanternfish) {
        ctx.globalAlpha = f.depth.alpha * fgFishFade;
        const fw = 48 * f.depth.scale;
        const fh = 24 * f.depth.scale;
        ctx.drawImage(lfSprite, f.fx - fw * 0.5, f.fy - fh * 0.5, fw, fh);
      }
      ctx.restore();
    }
  }
  if (fgInkPuffs.length > 0) {
    const fgInkFade = 1 - 0.55 * xrayAlpha;
    if (fgInkFade > 0.02) {
      ctx.save();
      for (const p of fgInkPuffs) {
        ctx.fillStyle = `rgba(12, 16, 30, ${(0.56 * p.alpha * fgInkFade).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.radius * 1.3, p.radius * 0.9, p.rotation, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'fg',
    preset: waterPreset,
    xrayAlpha,
    surfaceY: waterTopY,
    cameraDepth: ep.depthM,
  });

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
  // Elastic membrane billowing driven by state.time (so boundary holds never freeze; damps as clog rises)
  const billow = Math.sin(time * 5.0) * (1 - ep.clog * 0.78) * (1 - ep.collapse) * 0.045;
  const bRx = Math.max(1, rx * (1 + billow));
  const bRy = Math.max(1, ry * (1 - billow * 0.65));
  ctx.fillStyle = og;
  ctx.strokeStyle = `rgba(103, 232, 249, ${0.55 - ep.clog * 0.25})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, bRx, bRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(224, 247, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, bRx * 0.98, bRy * 0.97, 0, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
  // Wall ribs, elastically breathing with tail beats
  ctx.strokeStyle = 'rgba(167, 139, 250, 0.26)';
  ctx.lineWidth = 1;
  for (let k = -3; k <= 3; k++) {
    const f = Math.abs(Math.cos(k * 0.35 + Math.sin(time * 0.3) * 0.03 + billow * 0.8));
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(1, bRx * f), bRy, 0, 0, Math.PI * 2);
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
  // Curved intake streamlines carrying food specks through the filter to the mouth (visible in natural view too)
  if (ep.flow > 0.04 && ep.collapse < 0.45) {
    ctx.save();
    ctx.strokeStyle = `rgba(125, 211, 252, ${(0.24 * ep.flow * (1 - ep.collapse * 2)).toFixed(3)})`;
    ctx.lineWidth = 1.3;
    ctx.setLineDash([6, 8]);
    ctx.lineDashOffset = -larvaceanFlowPhase(time) * 120;
    for (const lane of [-0.45, 0, 0.45]) {
      const sy = cy + lane * ry;
      ctx.beginPath();
      ctx.moveTo(cx - rx - 28, sy);
      ctx.quadraticCurveTo(cx - rx * 0.2, sy * 0.7 + L.mouthY * 0.3, L.mouthX, L.mouthY);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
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
  const lvPreset: EpisodeWaterColumnPreset = ep.darkness > 0.55 ? 'midnight' : 'twilight';
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'bg',
    preset: lvPreset,
    xrayAlpha: xa,
  });
  drawLarvaceanFarHouses(ctx, ep, w, h, time);
  drawLarvaceanSnow(ctx, w, h, time, false, ep.fall);
  drawLarvaceanSeafloor(ctx, L, w, h, time, ep.floorRise, ep.cucumberApproach);
  drawLarvaceanHouse(ctx, L, ep, time, xa);
  if (ep.diverPass > 0 && ep.diverPass < 1) {
    const vx = L.diverX;
    const vy = L.diverY + Math.sin(time * 0.6) * 6;
    drawLarvaceanVampire(ctx, vx, vy, L.mob ? 1.1 : 1.6, time);
    // Midwater feeder extending a fine mucus-collecting filament toward the sinking house
    const nibProx = Math.max(0, 1 - Math.hypot(vx - L.sinkerX, vy - L.sinkerY) / 260);
    if (nibProx > 0.1) {
      ctx.save();
      ctx.strokeStyle = `rgba(248, 250, 252, ${(0.42 * nibProx).toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(vx, vy + 6);
      ctx.quadraticCurveTo((vx + L.sinkerX) * 0.5, (vy + L.sinkerY) * 0.5 + 14, L.sinkerX, L.sinkerY);
      ctx.stroke();
      ctx.restore();
    }
  }
  // Seafloor sea cucumber extending feeding tentacles onto the landed mucus house
  if (ep.chapter === 3 && ep.floorRise > 0.55 && ep.cucumberApproach > 0.25) {
    const reach = Math.min(1, (ep.cucumberApproach - 0.25) / 0.65);
    const cucX = L.sinkerX + L.sinkerRx + 42 * (1 - reach * 0.55);
    const cucY = L.floorY - 8;
    ctx.save();
    ctx.strokeStyle = `rgba(253, 186, 116, ${(0.72 * reach).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    for (let tIdx = -2; tIdx <= 2; tIdx++) {
      const swayT = Math.sin(time * 3.4 + tIdx * 1.1) * 5;
      ctx.beginPath();
      ctx.moveTo(cucX - 10, cucY - 2);
      ctx.quadraticCurveTo(
        (cucX + L.sinkerX) * 0.5,
        cucY - 14 + tIdx * 3 + swayT,
        L.sinkerX + L.sinkerRx * 0.72,
        L.sinkerY + tIdx * 4
      );
      ctx.stroke();
    }
    ctx.restore();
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
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'fg',
    preset: lvPreset,
    xrayAlpha: xa,
  });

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

  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'bg',
    preset: 'twilight',
    xrayAlpha: xa,
    surfaceY: L.waterlineY,
  });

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

    // Small colony polyps along tips + rhythmic mouth contraction pulse on bundle detachment
    const sway = Math.sin(time * 1.4 + i * 1.1) * 2.5 * ep.polypExtend;
    const contract = ep.spawnSnow > 0.05 ? Math.max(0, Math.sin(time * 3.8 + i * 1.3)) * 0.26 * ep.spawnSnow : 0;
    ctx.fillStyle = `rgba(253, 164, 175, ${0.65 * skinAlpha})`;
    ctx.beginPath();
    ctx.arc(x1 + sway, y1, 4.5 * (1 - contract), 0, Math.PI * 2);
    ctx.fill();
    if (ep.bundleSet > 0.05) {
      ctx.fillStyle = `rgba(255, 209, 102, ${0.9 * ep.bundleSet})`;
      ctx.beginPath();
      ctx.arc(x1 + sway, y1 - 4 - contract * 4, 3.8 * ep.bundleSet, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hero close-up Polyp at (L.polypX, L.polypY)
  const px = L.polypX;
  const py = L.polypY;
  const heroContract = ep.spawnSnow > 0.05 ? Math.max(0, Math.sin(time * 3.8)) * 0.22 * ep.spawnSnow : 0;
  const cupR = (L.mob ? 13 : 17) * (1 - heroContract * 0.45);

  // Tentacles (continuous state.time-driven sway + detachment contraction recoil)
  for (let t = 0; t < 8; t++) {
    const ang = -Math.PI + (t / 7) * Math.PI;
    const len = (10 + 11 * ep.polypExtend) * (1 - heroContract * 0.5) * (L.mob ? 0.85 : 1);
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

  // Precompute darting nocturnal reef cardinalfish positions & repulsion envelopes once per frame (zero per-bundle allocs)
  const posMod = (v: number, m: number): number => ((v % m) + m) % m;
  const coralFishList =
    ep.fishSweep > 0.03
      ? [
          { x: L.fishX, y: L.fishY, sc: 1.0, dir: 1 },
          { x: posMod(L.fishX + w * 0.34, w), y: L.fishY - 46 + Math.sin(time * 2.4) * 8, sc: 0.82, dir: -1 },
          { x: posMod(L.fishX + w * 0.68, w), y: L.fishY + 38 + Math.cos(time * 2.1) * 7, sc: 0.78, dir: 1 },
        ]
      : [];
  const coralFishRepulsors: RepulsorActor[] = coralFishList.map((cf, idx) => ({
    x: cf.x,
    y: cf.y,
    rx: idx === 0 ? 38 : 32,
    ry: idx === 0 ? 22 : 18,
    strength: idx === 0 ? 22 : 18,
  }));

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
      // Shallow-water oscillatory wave-surge sway + scatter eddies around darting reef fish
      const waveSurge = Math.sin(time * 1.35 + by * 0.015) * 14;
      let bxW = bx + waveSurge;
      let byW = by;
      if (coralFishRepulsors.length > 0) {
        const rep = computeBodyRepulsionOffset(bxW, byW, coralFishRepulsors, 1.0);
        bxW += rep.dx;
        byW += rep.dy;
      }
      const sz = 10 + (i % 3) * 4;
      ctx.globalAlpha = ep.spawnSnow * (0.55 + 0.45 * Math.sin(i + time * 2));
      if (sprite) {
        ctx.drawImage(sprite, bxW - sz / 2, byW - sz / 2, sz, sz);
      } else {
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(bxW, byW, sz * 0.28, 0, Math.PI * 2);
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

  // 3 Darting Nocturnal Reef Cardinalfish snapping at rising bundles (Ch 3, Tier B shading)
  if (coralFishList.length > 0) {
    const fishGrad = rctx.getCachedGradient('ep_deepTinyLife_3041_fishGrad', () => {
      const g = ctx.createLinearGradient(0, -9, 0, 9);
      g.addColorStop(0, '#334155');
      g.addColorStop(0.55, '#64748b');
      g.addColorStop(1, '#94a3b8');
      return g;
    });
    for (const cf of coralFishList) {
      ctx.save();
      ctx.globalAlpha = ep.fishSweep;
      ctx.translate(cf.x, cf.y);
      ctx.scale(cf.dir * cf.sc, cf.sc);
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

  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'fg',
    preset: 'twilight',
    xrayAlpha: xa,
    surfaceY: L.waterlineY,
  });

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
