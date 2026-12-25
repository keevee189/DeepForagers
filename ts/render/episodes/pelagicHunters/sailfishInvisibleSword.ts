import { drawSideCard, shownCanvasExclusions } from "../../sideCards.js";
import {
  EpisodeRenderContext,
  beginHeroInspect,
  heroInspectFor,
  heroInspectT,
  endHeroInspect,
  drawDottedCalloutLeader,
  drawXrayOrganPills,
  drawCuttlefishKineticBadge,
} from "../../episodesShared.js";
import {
  computeSailfishActorScreenCoords,
  evaluateSailfishSlash,
  SAILFISH_PACK_SIDES,
  sailfishHuntCardAlpha,
  sailfishHuntCardRect,
  sailfishTopViewRect,
} from "../../../episodes.js";
import { applyHeroInspect } from "../../../data.js";
import { drawEpisodeWaterColumn25d } from "../../depth25d.js";
import {
  isLandscapePhone,
  type HudRect,
} from "../../hudLayout.js";
import {
  computeBodyRepulsionOffset,
  computeWakeTrailPoints,
  type RepulsorActor,
} from "../../../episodePhysics.js";
import type { SailfishInvisibleSwordState } from "../../../types.js";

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
  opts: { calm?: boolean; woundFrac?: number; haze?: number; repulsors?: readonly RepulsorActor[] } = {}
): void {
  const sprite = getSailfishSardineSprite();
  const haze = opts.haze ?? 1;
  const speed = opts.calm ? 0.12 : 0.45;
  const woundStep = opts.woundFrac && opts.woundFrac > 0 ? Math.max(2, Math.round(1 / opts.woundFrac)) : 0;
  const repulsors = opts.repulsors ?? [];

  ctx.save();
  // Two passes so the dimmer, smaller back layer always sits behind the crisp front layer (Tier B)
  for (let pass = 0; pass < 2; pass++)
  for (let i = pass === 0 ? 0 : 1; i < count; i += 2) {
    const a = i * 2.399 + time * speed;
    const rr = r * Math.sqrt((i + 0.5) / count);
    let sx = cx + Math.cos(a) * rr;
    let sy = cy + Math.sin(a) * rr * 0.72;
    if (repulsors.length > 0 && !opts.calm) {
      const rep = computeBodyRepulsionOffset(sx, sy, repulsors, 1.0);
      sx += rep.dx;
      sy += rep.dy;
    }
    const isWounded = woundStep > 0 && i % woundStep === 0;
    if (isWounded) {
      sx += Math.sin(time * 8.5 + i * 1.7) * 2.4;
      sy += Math.cos(time * 7.2 + i * 1.3) * 1.8;
    }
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
    // Mirror peeled silver scales onto main-view clipped sardines
    if (isWounded && !back) {
      ctx.save();
      ctx.fillStyle = `rgba(240, 249, 255, ${(0.72 * haze).toFixed(3)})`;
      for (let sc = 0; sc < 2; sc++) {
        const scPhase = (time * 0.9 + i * 0.23 + sc * 0.5) % 1;
        ctx.beginPath();
        ctx.ellipse(
          sx + Math.cos(i + sc * 2) * (6 + scPhase * 14),
          sy + scPhase * 12,
          1.7,
          0.85,
          time * 3 + sc,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.restore();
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
  const hdrLabel = rect.w < 160 || (w < 700 && !isLandscapePhone(w, h)) ? 'TOP VIEW' : 'TOP VIEW • ±40° SLASH';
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
  const compact = w < 700 || isLandscapePhone(w, h);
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

  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'bg',
    preset: 'pelagicSunlit',
    xrayAlpha,
    surfaceY: sY,
  });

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

  // Herded Tier B sardine ball (with Ch 3 slash & Ch 4 active-attacker repulsion; Ch 2 stealth stays calm)
  const ballCount = ep.chapter === 0 ? 44 : ep.chapter === 1 ? 66 : ep.chapter === 2 ? 56 : 26;
  const woundFrac = ep.chapter === 2 ? (ep.strikeU > 0.36 ? 0.15 : 0) : ep.chapter === 3 ? 0.3 : 0;
  const sailfishRepulsors: RepulsorActor[] = [];
  if (ep.chapter === 2 && ep.strikeU > 0.28) {
    const slashRamp = Math.max(0, Math.min(1, (ep.strikeU - 0.28) / 0.14));
    const smoothRamp = slashRamp * slashRamp * (3 - 2 * slashRamp);
    sailfishRepulsors.push({ x: layout.billTipX, y: layout.billTipY, rx: ballR * 0.65, ry: ballR * 0.55, strength: 28 * smoothRamp });
  } else if (ep.chapter === 3) {
    sailfishRepulsors.push({ x: layout.heroX + L * 0.18, y: layout.heroY, rx: ballR * 0.72, ry: ballR * 0.5, strength: 24 });
  }
  drawSailfishSardineBall(ctx, layout.ballX, layout.ballY, ballR, ballCount, time, {
    calm: ep.chapter === 1,
    woundFrac,
    repulsors: sailfishRepulsors,
  });

  // Bill-tip vortex streaks during Ch 3 ±40° slash + subtle hero tail wake
  if (ep.chapter === 2 && ep.strikeU > 0.16 && ep.strikeU < 0.88) {
    const slashIntensity = Math.sin(((ep.strikeU - 0.16) / 0.72) * Math.PI);
    ctx.save();
    for (let v = 0; v < 3; v++) {
      const vo = (v - 1) * 7;
      ctx.strokeStyle = `rgba(224, 247, 255, ${(0.55 * slashIntensity).toFixed(3)})`;
      ctx.lineWidth = 1.6 - v * 0.3;
      ctx.beginPath();
      ctx.moveTo(layout.billTipX - 36, layout.billTipY + vo - 10 * slashIntensity);
      ctx.quadraticCurveTo(layout.billTipX - 12, layout.billTipY + vo + 8 * slashIntensity, layout.billTipX + 8, layout.billTipY + vo);
      ctx.stroke();
    }
    ctx.restore();
  }
  const sfTailWake = computeWakeTrailPoints(
    (st) => {
      const dt = time - st;
      return {
        x: layout.heroX - L * 0.42 - dt * 52,
        y: layout.heroY + Math.sin(st * 7) * 5,
        radius: 2.2 + dt * 2.6,
        intensity: 0.32,
      };
    },
    time,
    6,
    0.1
  );
  ctx.save();
  for (const pt of sfTailWake) {
    ctx.strokeStyle = `rgba(207, 250, 254, ${(0.36 * pt.alpha).toFixed(3)})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Ch 4 pack rotation & wounded straggler
  let deferredCh4Badge: { x: number; y: number; text: string; color: string } | null = null;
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
    let ch4ActiveBadge: { x: number; y: number; text: string; color: string } | null = null;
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
        ch4ActiveBadge = {
          x: hx,
          y: f.y - L * 0.28,
          text: side === 'L' ? 'LEFTY' : 'RIGHTY',
          color: side === 'L' ? '#fde047' : '#5ce1ff',
        };
      }
    }
    if (ch4ActiveBadge) {
      deferredCh4Badge = ch4ActiveBadge;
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
    deferredCh4Badge = { x: layout.heroX, y: layout.heroY - L * 0.28, text: 'LEFTY', color: '#fde047' };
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

  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'fg',
    preset: 'pelagicSunlit',
    xrayAlpha,
    surfaceY: sY,
  });

  if (deferredCh4Badge) {
    ctx.save();
    ctx.globalAlpha = ep.attackerBadgeAlpha;
    drawCuttlefishKineticBadge(ctx, rctx, deferredCh4Badge.x, deferredCh4Badge.y, deferredCh4Badge.text, deferredCh4Badge.color, w, h);
    ctx.restore();
  }

  // Tier 2 Environmental Callouts (DESIGN.md §9), clear of the Hunt Card / Top-View Inset rects
  // Same rects the spotlight badges avoid (Hunt Card while visible, Top-View Inset while visible)
  const calloutExclusions: HudRect[] = shownCanvasExclusions(ep, w, h);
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
  drawSideCard(ctx, rctx, ep, xrayAlpha, w, h, () => drawSailfishHuntCard(ctx, rctx, ep, w, h));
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
