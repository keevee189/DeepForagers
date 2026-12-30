import {
  EpisodeRenderContext,
  beginHeroInspect,
  heroInspectFor,
  endHeroInspect,
  drawDottedCalloutLeader,
  drawCuttlefishKineticBadge,
} from "../../episodesShared.js";
import { computeHaloclineWaveOffsetPx } from "../../../episodes.js";
import { computeEpisodeActorDepth } from "../../depth25d.js";
import {
  computeBodyRepulsionOffset,
  computeBurstPlumePuffs,
} from "../../../episodePhysics.js";
import { isLandscapePhone, isUprightPhone, sideCardAlpha, type HudRect } from "../../hudLayout.js";
import { shownCanvasExclusions } from "../../sideCards.js";
import type {
  BrineEelAgent,
  BrinePoolState,
  BrinePredatorAgent,
  HoveredTarget,
} from "../../../types.js";

export interface BrinePoolXrayCardLayout {
  readonly compact: boolean;
  readonly seaTitle: string;
  readonly seaStats: string;
  readonly brineTitle: string;
  readonly brineStats: string;
  readonly seaCard: HudRect;
  readonly brineCard: HudRect;
}

/** Pure text + placement layout for Brine Pool's right-side X-Ray callout cards. */
export function brinePoolXrayCardLayout(
  ep: BrinePoolState,
  viewportWidth: number,
  viewportHeight: number,
  centerX: number,
  rightShoreX: number,
  haloclineY: number,
  topInset: number,
  obstacles: ReadonlyArray<HudRect>,
  sideCardShown: boolean,
  measureText: (text: string, font: 'title' | 'stats') => number = (text, font) =>
    text.length * (font === 'title' ? 8.2 : 6.8)
): BrinePoolXrayCardLayout {
  const longSeaTitle = 'OCEAN SEAWATER (ABOVE FRONTIER)';
  const longSeaStats = `${ep.ambientSalinityPsu} PSU · ${ep.ambientTempC.toFixed(1)}°C · ${ep.ambientDensityKgM3} kg/m³ · O₂ OK`;
  const longBrineTitle = 'ANOXIC BRINE LAKE · SALT BEATS HEAT';
  const longBrineStats = `${ep.brineSalinityPsu} PSU · ${ep.brineTempC.toFixed(1)}°C · ${ep.brineDensityKgM3} kg/m³ · 0% O₂`;

  const longTitleW = Math.max(measureText(longSeaTitle, 'title'), measureText(longBrineTitle, 'title'));
  const longStatsW = Math.max(measureText(longSeaStats, 'stats'), measureText(longBrineStats, 'stats'));
  const longCardW = Math.ceil(Math.max(longTitleW, longStatsW) + 28);
  const cardH = 54;
  const longRightPanelX = Math.max(centerX + 132, Math.min(viewportWidth - longCardW - 24, rightShoreX + 52));
  const longFits = longRightPanelX + longCardW <= viewportWidth - 6;

  let compact = false;
  let seaTitle = longSeaTitle;
  let seaStats = longSeaStats;
  let brineTitle = longBrineTitle;
  let brineStats = longBrineStats;
  let cardW = longCardW;
  let rightPanelX = longRightPanelX;

  if (!longFits) {
    compact = true;
    seaTitle = 'OCEAN';
    seaStats = `${ep.ambientSalinityPsu} PSU · O₂ OK`;
    brineTitle = 'BRINE';
    brineStats = `${ep.brineSalinityPsu} PSU · 0% O₂`;
    const shortTitleW = Math.max(measureText(seaTitle, 'title'), measureText(brineTitle, 'title'));
    const shortStatsW = Math.max(measureText(seaStats, 'stats'), measureText(brineStats, 'stats'));
    cardW = Math.ceil(Math.max(shortTitleW, shortStatsW) + 28);
    const preferredShortX = Math.max(centerX + 132, Math.min(viewportWidth - cardW - 24, rightShoreX + 52));
    rightPanelX = Math.max(12, Math.min(viewportWidth - cardW - 12, preferredShortX));
  }

  const { seaCard, brineCard } = brinePoolXrayCardRects(
    ep,
    viewportWidth,
    viewportHeight,
    rightPanelX,
    cardW,
    cardH,
    haloclineY,
    topInset,
    obstacles,
    sideCardShown
  );
  return { compact, seaTitle, seaStats, brineTitle, brineStats, seaCard, brineCard };
}

/** Pure placement for Brine Pool's right-side X-Ray callout cards, clear of HUD obstacles and phone panels. */
export function brinePoolXrayCardRects(
  ep: BrinePoolState,
  viewportWidth: number,
  viewportHeight: number,
  rightPanelX: number,
  cardW: number,
  cardH: number,
  haloclineY: number,
  topInset: number,
  obstacles: ReadonlyArray<HudRect>,
  sideCardShown: boolean
): { seaCard: HudRect; brineCard: HudRect } {
  let topRightClearY = Math.max(92, topInset + 8);
  const allObstacles: ReadonlyArray<HudRect> = [
    ...obstacles,
    ...shownCanvasExclusions(ep, viewportWidth, viewportHeight, sideCardShown),
  ];
  for (const obs of allObstacles) {
    if (obs.x < rightPanelX + cardW && obs.x + obs.w > rightPanelX && obs.y < viewportHeight * 0.45) {
      topRightClearY = Math.max(topRightClearY, obs.y + obs.h + 12);
    }
  }
  if (viewportWidth > 768 && !sideCardShown) {
    // Fallback clearance below top-right EXPEDITION mini-globe card if HUD obstacles haven't measured yet
    topRightClearY = Math.max(topRightClearY, 224);
  } else if (viewportWidth > 768 && viewportHeight > 500) {
    topRightClearY = Math.max(topRightClearY, 224);
  }
  let brineCardY = Math.min(viewportHeight - 172, haloclineY + 96);
  let seaCardY = Math.min(brineCardY - cardH - 14, Math.max(topRightClearY, haloclineY - 228));
  if (seaCardY < topRightClearY) {
    seaCardY = topRightClearY;
    brineCardY = Math.min(viewportHeight - cardH - 14, Math.max(brineCardY, seaCardY + cardH + 10));
  }
  return {
    seaCard: { x: rightPanelX, y: seaCardY, w: cardW, h: cardH },
    brineCard: { x: rightPanelX, y: brineCardY, w: cardW, h: cardH },
  };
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

  // 2. Sample reduced-gravity internal wave points + local eel plunge/recoil internal-wave ripple packets
  const waveSamples = 44;
  const wavePts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= waveSamples; i++) {
    const frac = i / waveSamples;
    const dx = -halfW + frac * halfW * 2;
    let dy = computeHaloclineWaveOffsetPx(dx, ep.wavePhase, ep.waveDisturbance, halfW);
    for (const eel of ep.eels) {
      const distD = Math.abs(eel.depthM - ep.haloclineDepthM);
      if (distD < 4.5) {
        const distX = dx - eel.x;
        const env = (1 - distD / 4.5) * Math.exp(-((distX * distX) / (46 * 46)));
        dy += env * (4.5 + eel.shockLevel * 5.5) * Math.cos(distX * 0.16 - time * 9.5);
      }
    }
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

  // 3b. Suspended hypersaline salt-shimmer motes & X-Ray halophilic archaea (2.5D depth-layered)
  for (let i = 0; i < 34; i++) {
    const depth = computeEpisodeActorDepth('brine_pool', i, 8, 'background');
    const mx = leftShoreX + 18 + ((i * 73 + time * (4 + (i % 3)) * depth.scale) % Math.max(40, halfW * 2 - 36));
    const my = haloclineY + 14 + ((i * 37) % Math.max(24, Math.min(130, floorY - haloclineY + 12)));
    const shimmer = (0.22 + 0.2 * Math.sin(time * 2.1 + i)) * depth.alpha;
    ctx.fillStyle =
      xrayAlpha > 0.25 && i % 3 === 0
        ? `rgba(251, 191, 36, ${(0.35 + xrayAlpha * 0.45) * depth.alpha})`
        : `rgba(167, 243, 208, ${shimmer})`;
    ctx.beginPath();
    ctx.arc(mx, my, (xrayAlpha > 0.25 && i % 3 === 0 ? 2.1 : 1.3) * depth.scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3c. Preserved / pickled shells resting eerily intact along the anoxic submerged banks (2.5D depth-hazed)
  const pickledOffsets = [-halfW + 34, -halfW + 74, halfW - 38, halfW - 82];
  for (let i = 0; i < pickledOffsets.length; i++) {
    const depth = computeEpisodeActorDepth('brine_pool', 100 + i, 12, 'background');
    const px = centerX + pickledOffsets[i]!;
    const py = haloclineY + 28 + (i % 2) * 18;
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(depth.scale, depth.scale);
    ctx.rotate((i % 2 === 0 ? 1 : -1) * 0.28);
    ctx.fillStyle = `rgba(214, 211, 209, ${(0.52 * depth.alpha).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(163, 230, 53, ${(0.25 * depth.alpha).toFixed(3)})`;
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
  // Precompute eel screen positions once to avoid N^2 allocations inside drawEel
  const eelCoords = ep.eels.map((e) => ({
    eel: e,
    x: centerX + e.x,
    y: rctx.depthToY(e.depthM, cameraDepth, pxPerMeter),
  }));
  const drawEel = (eel: BrineEelAgent): void => {
    const self = eelCoords.find((c) => c.eel === eel);
    let ex = self ? self.x : centerX + eel.x;
    let ey = self ? self.y : rctx.depthToY(eel.depthM, cameraDepth, pxPerMeter);
    // Soft eel-to-eel spacing so patrolling eels never overlap
    for (let i = 0; i < eelCoords.length; i++) {
      const other = eelCoords[i]!;
      if (other.eel === eel) continue;
      const rep = computeBodyRepulsionOffset(ex, ey, [{ x: other.x, y: other.y, rx: 34, ry: 16, strength: 18 }], 1.0);
      ex += rep.dx;
      ey += rep.dy;
    }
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
      // Carcass bounce brine-rim silt puffs
      const bouncePuffs = computeBurstPlumePuffs(fx, haloclineY + 2, 0, (1 - f.ripplePulse) * 1.4, 6, 32, 1.6, 5);
      for (const p of bouncePuffs) {
        ctx.fillStyle = `rgba(167, 243, 208, ${(0.28 * p.alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.radius * 1.2, p.radius * 0.65, p.rotation, 0, Math.PI * 2);
        ctx.fill();
      }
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

  // 7. Rim-Grazing Squat Lobsters / Crabs (Munidopsis) — rim-anchored & stepping back from lapping brine waves
  for (const crab of ep.rimCrabs) {
    const localWaveDy = computeHaloclineWaveOffsetPx(crab.side * halfW, ep.wavePhase, ep.waveDisturbance, halfW);
    const lapRecoil = Math.max(0, -localWaveDy) * 1.8;
    const cx = centerX + crab.x + crab.side * lapRecoil;
    const rawCy = rctx.depthToY(crab.depthM, cameraDepth, pxPerMeter);
    const cy = Math.min(rawCy, haloclineY + localWaveDy - 12);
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
      const bodyGrad = rctx.getCachedGradient('ep_polarAbyssal_1841_bodyGrad', () => {
        const g = ctx.createLinearGradient(0, -12, 0, 12);
        g.addColorStop(0, '#475569');
        g.addColorStop(0.55, '#334155');
        g.addColorStop(1, '#64748b');
        return g;
      });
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
        if (xrayAlpha > 0.1 && (!shockSplash || pred.shockFlash > shockSplash.alpha)) {
          shockSplash = { text: 'JOLT!', alpha: pred.shockFlash, targetCircle: { x: px, y: py, r: 46 } };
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
        if (xrayAlpha > 0.1 && (!shockSplash || pred.shockFlash > shockSplash.alpha)) {
          shockSplash = { text: 'Salt shock!', alpha: pred.shockFlash, targetCircle: { x: px, y: py, r: 34 } };
        }
      }
    }
    ctx.restore();
  };
  let shockSplash: { text: string; alpha: number; targetCircle?: { x: number; y: number; r: number } } | null = null;
  const shockedEel = xrayAlpha > 0.1 ? ep.eels.find((eel) => eel.shockLevel > 0.25) : undefined;
  if (shockedEel) {
    shockSplash = {
      text: 'Salt shock!',
      alpha: xrayAlpha,
      targetCircle: { x: centerX + shockedEel.x, y: rctx.depthToY(shockedEel.depthM, cameraDepth, pxPerMeter), r: 30 },
    };
  }
  for (const pred of ep.predators) {
    drawPredator(pred);
  }
  const symText = 'CH₄ + O₂ → Mussel Symbiosis';
  const xrayCardLayout = xrayAlpha > 0.04
    ? (() => {
        ctx.save();
        const layout = brinePoolXrayCardLayout(
          ep,
          viewportWidth,
          viewportHeight,
          centerX,
          rightShoreX,
          haloclineY,
          rctx.hudLayout?.topInset ?? 92,
          rctx.hudLayout?.obstacles ?? [],
          sideCardAlpha(xrayAlpha, viewportWidth, viewportHeight) > 0.02,
          (text, font) => {
            ctx.font =
              font === 'title'
                ? '700 12.5px "Outfit", "Plus Jakarta Sans", sans-serif'
                : '600 12.5px "Plus Jakarta Sans", "Outfit", sans-serif';
            return ctx.measureText(text).width;
          }
        );
        ctx.font = '700 13px "Outfit", "Plus Jakarta Sans", sans-serif';
        const symW = Math.ceil(ctx.measureText(symText).width + 28);
        const symH = 32;
        const symX = Math.max(
          viewportWidth > 1060 ? 278 : 20,
          Math.min(centerX - symW - 36, leftShoreX - symW - 24)
        );
        const symY = Math.max(92, haloclineY - 216);
        ctx.restore();
        rctx.addSceneExclusion?.(layout.seaCard);
        rctx.addSceneExclusion?.(layout.brineCard);
        return { ...layout, symRect: { x: symX, y: symY, w: symW, h: symH } };
      })()
    : null;

  if (shockSplash) {
    const splashExclusions = xrayCardLayout
      ? [...shownCanvasExclusions(ep, viewportWidth, viewportHeight), xrayCardLayout.seaCard, xrayCardLayout.brineCard, xrayCardLayout.symRect]
      : shownCanvasExclusions(ep, viewportWidth, viewportHeight);
    let splashBlockedOnPhone = false;
    if (xrayCardLayout && (isLandscapePhone(viewportWidth, viewportHeight) || isUprightPhone(viewportWidth, viewportHeight))) {
      const sideways = isLandscapePhone(viewportWidth, viewportHeight);
      const fontPx = sideways ? 32 : 22;
      const maxW = sideways ? Math.max(120, viewportWidth * 0.5 - 72) : Math.max(120, viewportWidth - 48);
      ctx.save();
      ctx.font = `400 ${fontPx}px Chewy, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      const estW = Math.min(maxW, ctx.measureText(shockSplash.text).width);
      ctx.restore();
      const boxH = fontPx * 1.15;
      const corners: HudRect[] = [
        {
          x: viewportWidth - (sideways ? 72 : 24) - estW,
          y: (sideways ? viewportHeight - 100 : viewportHeight - 200) - boxH * 0.5,
          w: estW,
          h: boxH,
        },
        {
          x: 24,
          y: (sideways ? 100 : 350) - boxH * 0.5,
          w: estW,
          h: boxH,
        },
      ];
      const cards: HudRect[] = [xrayCardLayout.seaCard, xrayCardLayout.brineCard, xrayCardLayout.symRect];
      const hitsAnyCard = (box: HudRect) =>
        cards.some((r) => box.x < r.x + r.w && box.x + box.w > r.x && box.y < r.y + r.h && box.y + box.h > r.y);
      splashBlockedOnPhone = corners.every(hitsAnyCard);
    }
    if (!splashBlockedOnPhone) {
      drawCuttlefishKineticBadge(ctx, rctx, viewportWidth * 0.5, 100, shockSplash.text, '#ffd166', viewportWidth, viewportHeight, splashExclusions, rctx.hudLayout, shockSplash.targetCircle);
    }
  }

  // 10. X-Ray Mode: High-Contrast Margin Callout Cards + Longer Dotted Leaders Clear of Action
  if (xrayCardLayout) {
    ctx.save();
    ctx.globalAlpha = xrayAlpha;

    const { seaTitle, seaStats, brineTitle, brineStats, seaCard, brineCard } = xrayCardLayout;
    const rightPanelX = seaCard.x;
    const cardW = seaCard.w;
    const cardH = seaCard.h;
    const seaCardY = seaCard.y;
    const brineCardY = brineCard.y;
    const seaTargetX = Math.min(centerX + halfW * 0.42, rightPanelX - 24);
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
    const brineTargetX = Math.min(centerX + halfW * 0.45, rightPanelX - 24);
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
    const { x: symX, y: symY, w: symW, h: symH } = xrayCardLayout.symRect;
    ctx.font = '700 13px "Outfit", "Plus Jakarta Sans", sans-serif';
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
