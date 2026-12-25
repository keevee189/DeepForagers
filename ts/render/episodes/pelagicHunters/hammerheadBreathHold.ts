import { drawSideCard, shownCanvasExclusions } from "../../sideCards.js";
import { sideCardAlpha } from "../../hudLayout.js";
import {
  EpisodeRenderContext,
  beginHeroInspect,
  heroInspectT,
  endHeroInspect,
  drawXrayOrganPills,
  realSpeedBadgeY,
  drawCuttlefishKineticBadge,
  hammerheadTelemetryCardRect,
  hammerheadTopDownInsetRect,
} from "../../episodesShared.js";
import {
  computeHammerheadActorScreenCoords,
  evaluateHammerheadState,
  getEpisodeStoryTime,
  HAMMERHEAD_DURATION_SEC,
} from "../../../episodes.js";
import { hammerheadHeartWords } from "../../../episodes/hammerheadBreathHold.js";
import {
  computeEpisodeActorDepth,
  createBioCloudParticles,
  drawBioBloomLayer,
  drawDorsalCaustics,
  drawEpisodeWaterColumn25d,
  type EpisodeWaterColumnPreset,
} from "../../depth25d.js";
import { type HudRect } from "../../hudLayout.js";
import {
  computeBurstPlumePuffs,
  computeWakeTrailPoints,
} from "../../../episodePhysics.js";
import type { HammerheadBreathHoldState } from "../../../types.js";

const HAMMERHEAD_BIO_CLOUD = createBioCloudParticles(18);
function hammerheadWaterPreset(depthM: number): EpisodeWaterColumnPreset {
  if (depthM < 80) return 'pelagicSunlit';
  if (depthM < 400) return 'twilight';
  return 'midnight';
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

  const heartWord = hammerheadHeartWords(ep.bpm);
  ctx.fillStyle = heartWord === 'slow' ? '#7dd3fc' : '#fda4af';
  ctx.font = '700 11px Nunito, sans-serif';
  ctx.fillText(`Heart: ${heartWord}`, x + 12, y + 96);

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
  ctx.roundRect(x + 12, y + 108, cw - 24, 22, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8fbff';
  ctx.font = '800 10px Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(gillText, x + cw / 2, y + 122.5);

  // O2 reserve bar
  ctx.textAlign = 'left';
  ctx.fillStyle = '#bae6fd';
  ctx.font = '700 10px Nunito, sans-serif';
  ctx.fillText(`O₂ Reserve · ${Math.round(ep.oxygenPct)}%`, x + 12, y + 148);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.roundRect(x + 12, y + 154, cw - 24, 8, 4);
  ctx.fill();
  ctx.fillStyle = ep.oxygenPct < 30 ? '#fb7185' : '#38e8ff';
  ctx.beginPath();
  ctx.roundRect(x + 12, y + 154, (cw - 24) * Math.max(0.03, ep.oxygenPct / 100), 8, 4);
  ctx.fill();

  // Mini Core-Temp Sparkline (flat warm hold + 290 m ascent chill dip)
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 9.5px Nunito, sans-serif';
  ctx.fillText('CORE TEMP PROFILE', x + 12, y + 180);
  const gx = x + 12;
  const gy = y + 188;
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
  ep.sceneHeightPx = Math.max(320, h);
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
  const hhPreset = hammerheadWaterPreset(ep.depthM);
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'bg',
    preset: hhPreset,
    xrayAlpha,
    cameraDepth: ep.depthM,
  });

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
      for (let s = 0; s < 5; s++) {
        const sDepth = computeEpisodeActorDepth('hammerhead_breath_hold', s, 44, 'support');
        const sx = ((w * (0.20 + s * 0.14) + time * 18 * sDepth.scale) % (w + 120)) - 60;
        const sy = h * (0.19 + (s % 3) * 0.06);
        const sc = (0.72 + (s % 3) * 0.18) * sDepth.scale;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(sc, sc);
        ctx.fillStyle = `rgba(8, 28, 44, ${(0.46 * ep.schoolAlpha * sDepth.alpha).toFixed(3)})`;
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

  // Ch 3 Deep-Sea Jewel Squid (Histioteuthis) — jet-evasion burst, defensive ink puff & mouth capture
  if (ep.squidBiolum > 0.02 && capU < 0.98) {
    const evadeBurst = capU > 0.04 && capU < 0.58 ? Math.sin(((capU - 0.04) / 0.54) * Math.PI) : 0;
    const hoverX = layout.squidX + Math.sin(time * 2.2) * 8 * (1 - capU) + evadeBurst * 18;
    const hoverY = layout.squidY + Math.cos(time * 2.6) * 6 * (1 - capU) - evadeBurst * 12;
    const pull = capU * (0.4 + 0.6 * capU);
    const qx = hoverX + (mouthX - hoverX) * pull;
    const qy = hoverY + (mouthY - hoverY) * pull;
    const squidScale = 1 - 0.62 * pull;
    const swallowFade = 1 - Math.max(0, (capU - 0.78) / 0.22);
    const pulse = 0.5 + 0.5 * Math.sin(time * 5);

    // Defensive bioluminescent ink/mucus puff when startled by the hammerhead's approach
    if (capU > 0.06 && capU < 0.78) {
      const inkPuffs = computeBurstPlumePuffs(layout.squidX + 8, layout.squidY, 0.06, capU, 8, 44, 0.75, 7);
      ctx.save();
      for (const p of inkPuffs) {
        ctx.fillStyle = `rgba(92, 225, 255, ${(0.34 * p.alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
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

  // Steep-plunge hydrodynamic slipstream lines + dark-zone (400–800 m) bioluminescent tail wake
  if (verticalIntensity > 0.18) {
    ctx.save();
    ctx.strokeStyle = `rgba(186, 240, 255, ${(0.28 * verticalIntensity).toFixed(3)})`;
    ctx.lineWidth = 1.3;
    for (const side of [-1, 1]) {
      const lx0 = L * 0.42;
      const ly0 = side * L * 0.08;
      const lx1 = -L * 0.55;
      const ly1 = side * L * 0.18;
      ctx.beginPath();
      ctx.moveTo(layout.sharkX + lx0 * cosS - ly0 * sinS, sharkCy + lx0 * sinS + ly0 * cosS);
      ctx.lineTo(layout.sharkX + lx1 * cosS - ly1 * sinS, sharkCy + lx1 * sinS + ly1 * cosS);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (ep.depthM > 360) {
    const bioAlpha = Math.min(1, (ep.depthM - 360) / 180);
    const tailTipX = layout.sharkX - cosS * L * 0.56;
    const tailTipY = sharkCy - sinS * L * 0.56;
    const bioWake = computeWakeTrailPoints(
      (st) => {
        const dt = time - st;
        return {
          x: tailTipX - cosS * dt * 66 + Math.sin(st * 5.2) * 8,
          y: tailTipY - sinS * dt * 66 + Math.cos(st * 5.2) * 6,
          radius: 1.8 + dt * 2.2,
          intensity: bioAlpha * 0.78,
        };
      },
      time,
      9,
      0.1
    );
    ctx.save();
    for (const pt of bioWake) {
      ctx.fillStyle = `rgba(56, 232, 255, ${(0.62 * pt.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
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
  if (ep.depthM < 65) {
    const causticA = Math.max(0, 1 - ep.depthM / 65) * 0.28 * (1 - 0.74 * xrayAlpha);
    if (causticA > 0.02) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(layout.sharkX, sharkCy, L * 0.36, L * 0.10, ep.pitchRad, 0, Math.PI * 2);
      ctx.clip();
      drawDorsalCaustics(ctx, time, layout.sharkX - L * 0.36, layout.sharkX + L * 0.36, sharkCy - L * 0.12, sharkCy + L * 0.08, causticA, 2.0);
      ctx.restore();
    }
  }
  if (ep.depthM > 250) {
    drawBioBloomLayer(ctx, HAMMERHEAD_BIO_CLOUD, layout.squidX, layout.squidY, 34, time, 'front', 0.42 * (1 - 0.55 * xrayAlpha));
  }
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'fg',
    preset: hhPreset,
    xrayAlpha,
    cameraDepth: ep.depthM,
  });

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
        exclusions: [
          ...shownCanvasExclusions(ep, w, h, sideCardAlpha(xrayAlpha, w, h) > 0.02),
          hammerheadTopDownInsetRect(w, h),
        ].filter((r): r is HudRect => r !== null),
        onHero: true,
      }
    );
  }

  // Tier 3 Transient Kinetic Badges
  const badgeY = Math.max(112, realSpeedBadgeY(rctx.hudLayout));
  const badgeCenterX = Math.min(w * 0.44, (w - (w >= 700 && h >= 620 ? 314 : 168)) * 0.5);
  if (storyT >= 27.5 && storyT < 33.5) {
    drawCuttlefishKineticBadge(ctx, rctx, badgeCenterX, badgeY, 'GILLS SEALED • THERMOS LOCKED', '#ffd166', w, h);
  } else if (storyT >= 56.0 && storyT < 62.5) {
    drawCuttlefishKineticBadge(ctx, rctx, badgeCenterX, badgeY, '< 1 m ELECTRO-LOCK', '#38e8ff', w, h);
  } else if (isChill && storyT >= 81.5 && storyT < 87.5) {
    drawCuttlefishKineticBadge(ctx, rctx, badgeCenterX, badgeY, '290 m ASCENT CHILL: -2.8°C!', '#38bdf8', w, h);
  }

  // Tier 4 Stacked Right-Edge Column (Thermos + Synchronized Top-Down Dorsal Inset)
  drawSideCard(ctx, rctx, ep, xrayAlpha, w, h, () => drawHammerheadTelemetryCard(ctx, ep, w, h));
  // The top-down inset fades while the hero is magnified (Decision 4).
  const insetFade = 1 - heroInspectT(rctx);
  if (insetFade > 0.02) {
    ctx.save();
    ctx.globalAlpha *= insetFade;
    drawHammerheadTopDownInset(ctx, ep, time, xrayAlpha, w, h);
    ctx.restore();
  }
}

