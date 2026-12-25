import {
  EpisodeRenderContext,
  beginHeroInspect,
  heroInspectT,
  endHeroInspect,
  drawXrayOrganPills,
  drawIconicXrayHeart,
} from "../../episodesShared.js";
import { sideCardAlpha } from "../../hudLayout.js";
import { shownCanvasExclusions } from "../../sideCards.js";
import {
  computeBlueWhaleJawGeometry,
} from "../../../episodes.js";
import {
  computeEpisodeActorDepth,
  drawDorsalCaustics,
} from "../../depth25d.js";
import {
  computeBodyRepulsionOffset,
  computeWakeTrailPoints,
  type RepulsorActor,
} from "../../../episodePhysics.js";
import type {
  BlueWhaleGulpState,
  HoveredTarget,
} from "../../../types.js";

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

  drawXrayOrganPills(ctx, rctx, pills, width, height, xrayAlpha, {
    exclusions: shownCanvasExclusions(ep, width, height, sideCardAlpha(xrayAlpha, width, height) > 0.02),
    onHero: true,
  });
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

  const wx = ep.whaleX - cameraX;
  const wy = rctx.depthToY(ep.whaleDepthM, cameraDepth, pxPerMeter);
  const mouthSx = ep.mouthX - cameraX;
  const mouthSy = rctx.depthToY(ep.mouthDepthM, cameraDepth, pxPerMeter);
  const flukePt = bwToScreen(wx, wy, L, ep.pitchRad, -0.52, 0.01);
  const jetPt = bwToScreen(wx, wy, L, ep.pitchRad, 0.4, 0.02);
  const baleenActive = ep.filterProgress > 0.02 && ep.filterProgress < 0.99;

  // Ambient motes coupled to fluke-stroke wake & baleen outflow jet (2.5D depth-gated)
  const moteRepulsors: RepulsorActor[] = [
    { x: flukePt.x, y: flukePt.y, rx: 85, ry: 44, vx: -90, vy: Math.sin(time * 4.5) * 35, strength: 36, z: 0 },
  ];
  if (baleenActive) {
    moteRepulsors.push({ x: jetPt.x + 65, y: jetPt.y + 18, rx: 120, ry: 52, vx: 130, vy: 32, strength: 48, z: 0 });
  }
  for (let mIdx = 0; mIdx < BLUE_WHALE_MOTES.length; mIdx++) {
    const m = BLUE_WHALE_MOTES[mIdx]!;
    const depth = computeEpisodeActorDepth('blue_whale_gulp', mIdx, 6, 'background');
    const baseMx = (((m.x * width + time * 6 * m.s * depth.scale) % width) + width) % width;
    const baseMy = m.y * height + Math.sin(time * 0.5 + m.x * 9) * 8;
    const rep = computeBodyRepulsionOffset(baseMx, baseMy, moteRepulsors, 1.0, depth.z);
    const mx = baseMx + rep.dx;
    const my = baseMy + rep.dy;
    if (my > surfaceY + 4) {
      ctx.fillStyle = `rgba(190, 242, 220, ${(0.34 * depth.alpha).toFixed(3)})`;
      ctx.fillRect(mx, my, m.s * depth.scale, m.s * depth.scale);
    }
  }

  // Seek-safe fluke vortex wake trail behind the blue whale's tail
  const bwFlukeWake = computeWakeTrailPoints(
    (st) => {
      const dt = time - st;
      return {
        x: flukePt.x - Math.cos(ep.pitchRad) * dt * 68,
        y: flukePt.y - Math.sin(ep.pitchRad) * dt * 68 + Math.sin(st * 4.2) * 8,
        radius: 6 + dt * 7,
        intensity: 0.32,
      };
    },
    time,
    7,
    0.12
  );
  for (const pt of bwFlukeWake) {
    if (pt.y <= surfaceY + 2) continue;
    ctx.strokeStyle = `rgba(186, 240, 255, ${(0.34 * pt.alpha).toFixed(3)})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Waterline wave rings synced to surface approach & spout
  if (ep.whaleDepthM < 14 && surfaceY > -30 && surfaceY < height + 40) {
    const blowX = bwToScreen(wx, wy, L, ep.pitchRad, 0.24, -0.04).x;
    const prox = Math.max(0, Math.min(1, 1 - ep.whaleDepthM / 14));
    ctx.save();
    for (let r = 0; r < 3; r++) {
      const u = (time * 0.55 + r / 3) % 1;
      const radX = 28 + u * 115;
      const radY = radX * 0.14;
      ctx.strokeStyle = `rgba(224, 247, 255, ${((1 - u) * 0.55 * prox).toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(blowX, surfaceY + 2, radX, radY, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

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
  if (ep.whaleDepthM < 65) {
    const causticA = Math.max(0, 1 - ep.whaleDepthM / 65) * 0.30 * (1 - 0.74 * xrayAlpha);
    if (causticA > 0.02) {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(ep.pitchRad);
      ctx.beginPath();
      ctx.ellipse(0, -L * 0.02, L * 0.42, L * 0.07, 0, 0, Math.PI * 2);
      ctx.clip();
      drawDorsalCaustics(ctx, time, -L * 0.42, L * 0.42, -L * 0.09, L * 0.05, causticA, 2.2);
      ctx.restore();
    }
  }

  // 3a. Advected engulfed krill swirling inside the inflating ventral pouch & concentrating against the baleen sieve
  if (ep.pouchInflation > 0.08 && ep.filterProgress < 0.94) {
    const gPouch = computeBlueWhaleJawGeometry(ep.gape, ep.pouchInflation);
    const pouchAlpha = Math.min(1, ep.pouchInflation * 1.4) * (1 - Math.max(0, (ep.filterProgress - 0.65) / 0.35)) * (0.45 + 0.55 * xrayAlpha);
    if (pouchAlpha > 0.02) {
      ctx.save();
      ctx.fillStyle = `rgba(251, 113, 133, ${(0.82 * pouchAlpha).toFixed(3)})`;
      const sieveShift = ep.filterProgress * 0.14;
      for (let i = 0; i < 24; i++) {
        const swirlA = time * (2.4 + (i % 3) * 0.5) + i * 1.13;
        const rxFrac = (0.15 + ((i * 0.37) % 0.72)) * (1 - ep.filterProgress * 0.45);
        const lx = bwLerp(gPouch.navel.x + 0.08, gPouch.jawTip.x - 0.04, rxFrac) + sieveShift + Math.cos(swirlA) * 0.018;
        const ly = bwLerp(0.03, gPouch.pouchCtrl.y * 0.68, 0.3 + ((i * 0.618) % 0.6)) * (1 - ep.filterProgress * 0.52) + Math.sin(swirlA) * 0.014;
        const pt = bwToScreen(wx, wy, L, ep.pitchRad, lx, ly);
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y, 2.8, 1.2, ep.pitchRad + Math.sin(swirlA) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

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

