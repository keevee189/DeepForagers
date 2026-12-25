import { drawSideCard, sideCardRect } from "../../sideCards.js";
import {
  EpisodeRenderContext,
  beginHeroInspect,
  endHeroInspect,
  drawXrayOrganPills,
} from "../../episodesShared.js";
import {
  computeLarvaceanActorScreenCoords,
  larvaceanCardRect,
  larvaceanFlowPhase,
  larvaceanSnowDrift,
} from "../../../episodes.js";
import {
  drawEpisodeWaterColumn25d,
  type EpisodeWaterColumnPreset,
} from "../../depth25d.js";
import type { LarvaceanActorScreenCoords } from "../../../episodes.js";
import { type HudRect } from "../../hudLayout.js";
import type { LarvaceanState } from "../../../types.js";
import { drawOctopusEnvLabel, drawOctopusBadge } from "./shared.js";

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
  const exclusions: HudRect[] = [sideCardRect(ep, w, h)];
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

  drawSideCard(ctx, rctx, ep, xa, w, h, () => drawLarvaceanCard(ctx, rctx, ep, w, h));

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

