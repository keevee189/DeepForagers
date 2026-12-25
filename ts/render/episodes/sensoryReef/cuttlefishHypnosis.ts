import { drawSideCard, hudBelowSideCard, sideCardRect } from "../../sideCards.js";
import {
  EpisodeRenderContext,
  beginHeroInspect,
  endHeroInspect,
  drawXrayOrganPills,
  drawCuttlefishKineticBadge,
  realSpeedBadgeY,
  drawReplayPill,
  REWIND_PILL_STYLE,
  SLOW_MO_PILL_STYLE,
  cuttlefishTelemetryCardRect,
  cuttlefishCardLayout,
  type XrayOrganPillInput,
} from "../../episodesShared.js";
import {
  getEpisodeStoryTime,
} from "../../../episodes.js";
import {
  drawDorsalCaustics,
  drawEpisodeWaterColumn25d,
} from "../../depth25d.js";
import {
  HUD_FALLBACK_TOP_INSET,
  HUD_PILL_PAD,
  cuttlefishStageLift,
  isCompactCanvas,
  replayBadgeY,
  isLandscapePhone,
} from "../../hudLayout.js";
import {
  computeBodyRepulsionOffset,
  computeBurstPlumePuffs,
  computeFluidBendImpulse,
  computeTurbulentPlumePuffs,
  type FluidImpulseSource,
  type RepulsorActor,
} from "../../../episodePhysics.js";
import type {
  CuttlefishHypnosisState,
  HoveredTarget,
} from "../../../types.js";
import { drawCuttlefishHeartShape } from "./shared.js";
import { drawCuttlefishSeabed } from "./cuttlefishSeabed.js";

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


/** Beat C slow-mo pill label and minimum width; phones drop "• 50× SLOWER" so the pill clears the Tier 4 card. */
export function cuttlefishSlowMoPill(w: number, h: number, strikeMs: number): { label: string; minW: number } {
  if (isCompactCanvas(w, h)) {
    return { label: `↺  SLOW-MO REPLAY  (${strikeMs.toFixed(1)} ms)`, minW: 190 };
  }
  return { label: `↺  SLOW-MO REPLAY • 50× SLOWER  (${strikeMs.toFixed(1)} ms)`, minW: 270 };
}


function drawCuttlefishKelpLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  backLayer: boolean,
  fluidSources: readonly FluidImpulseSource[] = []
): void {
  ctx.save();
  for (const k of CUTTLEFISH_KELP) {
    if (k.back !== backLayer) continue;
    const baseX = k.xFrac * w;
    const baseY = h * 0.84;
    const kh = k.heightFrac * h;
    const imp = computeFluidBendImpulse(baseX, fluidSources, t, baseY);
    const sway = Math.sin(t * 0.9 + k.phase) * 22 + imp.bendRad * 54 + imp.flutter * 7;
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

function drawCuttlefishTelemetryCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: CuttlefishHypnosisState,
  t: number,
  w: number,
  h: number
): void {
  const C = cuttlefishCardLayout(w, h);
  const { x: bx, y: by, w: boxW, h: boxH } = cuttlefishTelemetryCardRect(w, h);
  const pad = C.pad;

  ctx.save();
  ctx.fillStyle = 'rgba(4, 14, 28, 0.80)';
  ctx.strokeStyle = 'rgba(110, 231, 224, 0.24)';
  ctx.lineWidth = 1;
  rctx.roundRect(ctx, bx, by, boxW, boxH, C.radius);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#38e8ff';
  ctx.font = C.titleFont;
  ctx.fillText('SKIN & BUOYANCY', bx + boxW * 0.5, by + C.titleY);

  // Live miniature Passing Cloud / Camo strip
  const sx = bx + pad;
  const sy = by + C.stripY;
  const sw = boxW - pad * 2;
  const sh = C.stripH;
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
  ctx.font = C.waveFont;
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
          [isLandscapePhone(w, h) ? '♥ 3 Hearts' : '3 Hearts', `${Math.round(ep.bpm)} bpm`, false],
        ]
      : [
          ['3D Papillae', `${papPct}%`, false],
          ['Cuttlebone', `${ep.cuttleboneGasPct}% Gas`, false],
          ...(C.showDepth ? [['Depth', `${ep.depthM.toFixed(1)} m`, false] as [string, string, boolean]] : []),
          [isLandscapePhone(w, h) ? '♥ 3 Hearts' : '3 Hearts', `${Math.round(ep.bpm)} bpm`, false],
        ];
  let ry = sy + sh + C.rowsGap;
  for (const [label, val, isPeak] of rows) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9ec2dc';
    ctx.font = C.labelFont;
    ctx.fillText(label, bx + pad, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = isPeak ? '#fde047' : '#f8fbff';
    ctx.font = C.valueFont;
    ctx.fillText(val, bx + boxW - pad, ry);
    ry += C.rowStep;
  }

  // Papillae progress bar
  const barY = ry - C.barOffset;
  const barH = C.barH;
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  rctx.roundRect(ctx, bx + pad, barY, boxW - pad * 2, barH, 3);
  ctx.fill();
  ctx.fillStyle = '#34d399';
  rctx.roundRect(ctx, bx + pad, barY, Math.max(4, (boxW - pad * 2) * ep.papillaeAmount), barH, 3);
  ctx.fill();

  // Status badge
  const isHot = ep.inBulletTime || ep.cloudAmp > 0.35 || peakHold;
  const isAlert = ep.inkActive && ep.inkAge < 6;
  const badgeY = barY + C.badgeGap;
  const badgeH = C.badgeH;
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
  rctx.roundRect(ctx, bx + C.badgeInset, badgeY, boxW - C.badgeInset * 2, badgeH, 8);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = isAlert ? '#f5f3ff' : isHot ? '#fef3c7' : '#cffafe';
  ctx.font = C.badgeFont;
  ctx.fillText(ep.phaseLabel.toUpperCase(), bx + boxW * 0.5, badgeY + C.badgeTextY);

  ctx.restore();
}


/** 0 = room for a row of labels below the animal, 1 = it rests so low (phones only) that they all go above it. */
export function cuttlefishLabelsAboveBlend(ep: CuttlefishHypnosisState, w: number, h: number): number {
  if (!isCompactCanvas(w, h)) return 0;
  const rowBottom = h - (isLandscapePhone(w, h) ? 24 : 120) - HUD_PILL_PAD - 92; // clear of the crab's badge
  const wanted = ep.cy * h - cuttlefishStageLift(w, h) + Math.min(w, h) * 0.32 * 0.115 + 44;
  return Math.max(0, Math.min(1, (wanted - rowBottom - 14) / 36));
}

/**
 * The 5 Layer-5 X-Ray pill inputs for the Giant Cuttlefish hero, in screen space: stage geometry, bullet-time
 * camera zoom and micro-shake, then the compact stage lift. Shared by the renderer and the layout tests so
 * the tests check real hero geometry (plans/fixed/xray-pill-followup §2.3).
 */
export function cuttlefishXrayPillInputs(
  ep: CuttlefishHypnosisState,
  w: number,
  h: number,
  shakeX = 0,
  shakeY = 0
): XrayOrganPillInput[] {
  const cx = ep.cx * w;
  const cy = ep.cy * h;
  const L = Math.min(w, h) * 0.32;
  const zoom = 1 + ep.bulletBlend * 0.13;
  const zoomPivotX = w * 0.54;
  const zoomPivotY = h * 0.68;
  const lift = cuttlefishStageLift(w, h);
  const cos = Math.cos(ep.pitchRad);
  const sin = Math.sin(ep.pitchRad);
  const toScreen = (lx: number, ly: number): { x: number; y: number } => {
    const sx = cx + (lx * cos - ly * sin) * L;
    const sy = cy + (lx * sin + ly * cos) * L;
    return {
      x: zoomPivotX + (sx - zoomPivotX) * zoom + shakeX,
      y: zoomPivotY + (sy - zoomPivotY) * zoom + shakeY - lift,
    };
  };

  if (isCompactCanvas(w, h)) {
    const card = cuttlefishTelemetryCardRect(w, h); // also while the card is small: the labels keep their places
    const bandTop = HUD_FALLBACK_TOP_INSET + HUD_PILL_PAD;
    const bandBottom = h - (isLandscapePhone(w, h) ? 24 : 120) - HUD_PILL_PAD; // above the progress bar or the Story Panel
    const o0 = toScreen(-0.12, -0.11); // Cuttlebone
    const o1 = toScreen(0.12, -0.05); // Brain / nerves
    const o2 = toScreen(-0.08, 0.042); // 3 Hearts
    const o3 = toScreen(0.25, 0.065); // Tentacles
    const o4 = toScreen(-0.18, 0.115); // Ink Sac
    const rightY = Math.min(bandBottom - 118, Math.max(card.y + card.h + 18, o1.y - 36));
    const lowerY = Math.min(bandBottom - 92, Math.max(o4.y + 44, o3.y + 92, rightY + 128));
    // Resting low on the rock, the animal leaves no room for a row below it: the labels fan out above it instead.
    const low = cuttlefishLabelsAboveBlend(ep, w, h);
    const sideX = Math.min(w - 68, o1.x + 210);
    const place = (x: number, y: number, lowX: number, lowY: number): { x: number; y: number } => ({
      x: x + (lowX - x) * low,
      y: y + (lowY - y) * low,
    });
    const pills: XrayOrganPillInput[] = [
      {
        organ: o0,
        slot: place(Math.min(card.x - 82, Math.max(82, o0.x)), Math.max(bandTop + 14, o0.y - 62), Math.max(150, o0.x + 64), o0.y - 62),
        color: '#e2f4ff',
        text: `Cuttlebone • ${ep.cuttleboneGasPct}% Gas`,
      },
      {
        organ: o1,
        slot: place(w - 68, rightY, sideX, o1.y - 70),
        color: '#fde047',
        text: ep.cloudAmp > 0.1 ? 'Skin Nerves 2.5 Hz' : 'Brain & Nerves',
      },
      {
        organ: o2,
        slot: place(Math.round(w * 0.45), lowerY, sideX, o2.y - 40),
        color: '#ff5c7c',
        text: `3 Hearts ${Math.round(ep.bpm)} bpm`,
      },
      {
        organ: o3,
        slot: place(w - 70, lowerY, sideX, o3.y - 4),
        color: '#38bdf8',
        text: ep.tentacleExt > 0.2 ? 'Tentacles 25 ms' : 'Coiled Tentacles',
      },
      {
        organ: o4,
        slot: isLandscapePhone(w, h) // sideways the replay signs hang low, so this label stays beside the Cuttlebone one
          ? place(54, lowerY, Math.max(54, o4.x - 72), o0.y - 46)
          : place(54, lowerY, Math.max(54, o4.x - 26), o0.y - 102),
        color: '#a78bfa',
        text: ep.inkSacFill < 0.5 ? 'Ink • Fired!' : 'Ink • Ready',
      },
    ];
    // A sideways phone has room for the special organs only: the side card shows the heart rate.
    return isLandscapePhone(w, h) ? pills.filter((p) => p.organ !== o2) : pills;
  }

  const slot = (lx: number, ly: number): { x: number; y: number } => toScreen(lx, ly);
  return [
    {
      organ: toScreen(-0.12, -0.11),
      slot: slot(-0.22, -0.34),
      color: '#e2f4ff',
      text: `Cuttlebone • ${ep.cuttleboneGasPct}% Gas`,
    },
    {
      organ: toScreen(0.12, -0.05),
      slot: slot(0.26, -0.34),
      color: '#fde047',
      text: ep.cloudAmp > 0.1 ? 'Brain -> Skin Nerves • 2.5 Hz' : 'Donut Brain & Nerve Grid',
    },
    {
      organ: toScreen(-0.08, 0.042),
      slot: slot(-0.26, 0.34),
      color: '#ff5c7c',
      text: `3 Hearts • ${Math.round(ep.bpm)} bpm (Blue Blood)`,
    },
    {
      organ: toScreen(0.25, 0.065),
      slot: slot(0.32, 0.32),
      color: '#38bdf8',
      text: ep.tentacleExt > 0.2 ? 'Ballistic Tentacles • 25 ms' : 'Coiled Cheek-Pouch Tentacles',
    },
    {
      organ: toScreen(-0.18, 0.115),
      slot: slot(-0.02, 0.38),
      color: '#a78bfa',
      text: ep.inkSacFill < 0.5 ? 'Ink Sac • Decoy Fired!' : 'Ink Sac • Pseudomorph Ready',
    },
  ];
}


/** Screen-space Y center for Cuttlefish Ch 2 / Ch 4 Tier 3 kinetic badges, keeping Tier 1 pills clear on phones. */
export function cuttlefishKineticBadgeY(
  kind: 'crab' | 'ink',
  anchorY: number,
  w: number,
  h: number
): number {
  const y = anchorY - cuttlefishStageLift(w, h);
  if (kind === 'crab') return y - 54;
  if (!isCompactCanvas(w, h) || isLandscapePhone(w, h)) return y - 58;
  return y - 40; // upright phones: into the gap between the labels above and below the animal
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

  // Compact (phone) stage lift: the whole reef stage moves up by one constant amount per viewport so the
  // hero and crab sit above the phone Story Dock (plans/fixed/xray-pill-followup §2.3). Screen-space
  // overlays (pills, replay badges, Tier 4 card) are drawn after the restore below.
  const stageLift = cuttlefishStageLift(w, h);
  ctx.save();
  ctx.translate(0, -stageLift);

  // 1. Temperate Upper Spencer Gulf 2–8 m Kelp Reef Stage (Air Band + Waves + Light Gradient)
  const surfaceBaseY = Math.max(58, h * 0.12) - (zoom - 1) * h * 0.26 + stageLift; // the water surface does not move with the scene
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
  const skyGrad = ctx.createLinearGradient(0, stageLift, 0, surfaceBaseY + 18);
  skyGrad.addColorStop(0, '#4986b0');
  skyGrad.addColorStop(0.42, '#82c1de');
  skyGrad.addColorStop(0.78, '#cfeaf4');
  skyGrad.addColorStop(1, '#efeede');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, stageLift, w, surfaceBaseY + 28 - stageLift);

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
    ctx.fillRect(0, stageLift, w, surfaceBaseY + 24 - stageLift);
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
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time: t,
    pass: 'bg',
    preset: 'reefMacro',
    xrayAlpha: xa,
    surfaceY: surfaceBaseY - stageLift,
  });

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

  const cuttleFluidSources: FluidImpulseSource[] = [];
  if (ep.jetBurst > 0.05) {
    cuttleFluidSources.push({
      x: ep.cx * w + Math.min(w, h) * 0.1,
      y: ep.cy * h,
      vx: 140 * ep.jetBurst,
      radius: w * 0.55,
      strength: 0.82 * ep.jetBurst,
    });
  }
  if (ep.dolphinActive) {
    cuttleFluidSources.push({
      x: ep.dolphinX * w,
      y: ep.dolphinY * h,
      vx: -120,
      radius: w * 0.36,
      strength: 0.55,
    });
  }
  drawCuttlefishKelpLayer(ctx, w, h, t, true, cuttleFluidSources);

  // Camera zoom + micro-shake wrapper for reef floor & actors
  ctx.save();
  ctx.translate(zoomPivotX + shakeX, zoomPivotY + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-zoomPivotX, -zoomPivotY);

  // Seabed and limestone reef ledge (camouflage rock home)
  drawCuttlefishSeabed(ctx, w, h);
  const rx = w * 0.255;
  const ry = h * 0.77;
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

    // Shear & swirl ink decoy lobes around the lunging dolphin's nose and fluke wake
    const inkDolphinRepulsors: RepulsorActor[] = ep.dolphinActive
      ? [
          {
            x: ep.dolphinX * w,
            y: ep.dolphinY * h,
            rx: Math.min(w, h) * 0.24,
            ry: Math.min(w, h) * 0.11,
            angle: ep.dolphinAngle,
            vx: -140,
            vy: 12,
            strength: 54,
          },
        ]
      : [];

    ctx.save();
    ctx.translate(ix, iy);
    ctx.globalAlpha = ep.inkAlpha;
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2 + t * 0.2;
      let ox = (i - 3) * inkL * 0.085 * spread + Math.cos(ang) * 5 * spread;
      let oy = Math.sin(ang) * 7 * spread;
      let shearStretch = 1;
      if (inkDolphinRepulsors.length > 0) {
        const rep = computeBodyRepulsionOffset(ix + ox, iy + oy, inkDolphinRepulsors, 1.15);
        ox += rep.dx;
        oy += rep.dy;
        shearStretch = 1 + rep.intensity * 0.45;
      }
      const rxI = inkL * (0.16 + (i === 3 ? 0.08 : 0)) * spread * shearStretch;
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

  // 3. Blue Swimmer Crab (Portunus armatus) + strikeU-driven sand-kick (50x slow-mo replay parity)
  if (ep.crabX >= 0) {
    const crx = ep.crabX * w;
    const cry = ep.crabY * h;
    const cs = Math.min(w, h) * 0.042;
    if (ep.chapter === 2 && ep.strikeU > 0.22) {
      const kickPuffs = computeBurstPlumePuffs(crx, cry + cs * 0.45, 0.22, ep.strikeU, 10, cs * 3.4, 0.78, cs * 0.42);
      if (kickPuffs.length > 0) {
        ctx.save();
        for (const p of kickPuffs) {
          ctx.fillStyle = `rgba(176, 186, 178, ${(0.36 * p.alpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.radius * 1.25, p.radius * 0.72, p.rotation, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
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

  // Siphon jet burst vortex & kicked-up seafloor sand plume in Ch 4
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

    const jetSand = computeTurbulentPlumePuffs(
      (st) => ({
        x: cx + L * 0.24 + Math.sin(st * 5) * 8,
        y: Math.min(h * 0.8, cy + L * 0.24),
        vx: 72 * ep.jetBurst,
        vy: -16,
        baseRadius: L * 0.04,
        intensity: 0.58 * ep.jetBurst,
      }),
      t,
      12,
      L * 0.12,
      1.3
    );
    ctx.save();
    for (const p of jetSand) {
      ctx.fillStyle = `rgba(154, 174, 172, ${(0.36 * p.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.radius * 1.35, p.radius * 0.72, p.rotation, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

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
  const finGrad = rctx.getCachedGradient('ep_sensoryReef_2387_finGrad', () => {
    const g = ctx.createLinearGradient(-0.5, -0.25, 0.2, 0.24);
    g.addColorStop(0, ep.camoAmount > 0.5 ? 'rgba(92, 95, 76, 0.65)' : 'rgba(56, 214, 218, 0.45)');
    g.addColorStop(0.5, ep.camoAmount > 0.5 ? 'rgba(115, 110, 88, 0.52)' : 'rgba(198, 178, 146, 0.58)');
    g.addColorStop(1, 'rgba(34, 211, 238, 0.36)');
    return g;
  });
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
  // Shallow-reef sunlit dorsal caustics (~5 m depth, < 65 m daylight gate)
  const cuttleCausticA = Math.max(0, 1 - 5 / 65) * 0.28 * (1 - 0.74 * xa);
  if (cuttleCausticA > 0.02) {
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.scale(1 / L, 1 / L);
    drawDorsalCaustics(ctx, t, -0.48 * L, 0.36 * L, -0.22 * L, 0.04 * L, cuttleCausticA, 2.2);
    ctx.restore();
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
  drawCuttlefishKelpLayer(ctx, w, h, t, false, cuttleFluidSources);

  ctx.restore(); // the shifted scene ends here
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time: t,
    pass: 'fg',
    preset: 'reefMacro',
    xrayAlpha: xa,
    surfaceY: surfaceBaseY - stageLift,
  });

  // Layer 5: Museum-diagram X-Ray Organ Pills (Tier 4 card passed as a rect exclusion)
  if (xa > 0.08) {
    const pills = cuttlefishXrayPillInputs(ep, w, h, shakeX, shakeY);
    drawXrayOrganPills(ctx, rctx, pills, w, h, xa, { exclusions: [sideCardRect(ep, w, h)], onHero: true });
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
  const signHud = ep.sideCardOpen ? rctx.hudLayout : hudBelowSideCard(rctx.hudLayout, ep, w, h);
  if (ep.chapter === 2 && ep.ch3Beat === 'rewind') {
    drawReplayPill(ctx, rctx, '↺  REWINDING 25 ms STRIKE…', replayCenterX, w, h, {
      ...REWIND_PILL_STYLE,
      hud: signHud,
      minW: 210,
    });
  } else if (ep.replayActive) {
    const pill = cuttlefishSlowMoPill(w, h, ep.strikeMs);
    drawReplayPill(ctx, rctx, pill.label, replayCenterX, w, h, {
      ...SLOW_MO_PILL_STYLE,
      hud: signHud,
      minW: pill.minW,
      pulseDot: { color: 'rgb(245, 185, 66)', phase: t * 5.2 },
    });
  }

  // Tier 3 Transient Kinetic Story-Beat Badges (stacked cleanly below replay pill at y >= 138!)
  if (ep.chapter === 2 && ep.ch3Beat === 'real_speed' && storyT >= 49.6 && storyT < 52.1) {
    drawCuttlefishKineticBadge(ctx, rctx, replayCenterX, realSpeedBadgeY(signHud), '1.0× REAL SPEED • 25 ms STRIKE!', '#38e8ff', w, h);
  } else if (ep.replayActive && ep.strikeU >= 0.22 && ep.strikeU <= 0.52) {
    // Sideways phones have no room for it above the labels, and the tentacles' label shows the 25 ms
    if (!isLandscapePhone(w, h))
    drawCuttlefishKineticBadge(ctx, rctx, replayCenterX, replayBadgeY(signHud, w, h), 'SUCKER-PAD LOCK • 25 ms', '#fbbf24', w, h);
  } else if (ep.crabFrozen > 0.8 && storyT >= 34 && storyT < 44 && ep.crabX >= 0) {
    drawCuttlefishKineticBadge(ctx, rctx, ep.crabX * w, cuttlefishKineticBadgeY('crab', ep.crabY * h, w, h), 'CRAB HYPNOTIZED', '#38e8ff', w, h);
  } else if (ep.inkActive && ep.inkAge < 4.2) {
    drawCuttlefishKineticBadge(ctx, rctx, ep.inkX * w, cuttlefishKineticBadgeY('ink', ep.inkY * h, w, h), 'INK PSEUDOMORPH DECOY', '#a78bfa', w, h);
  }

  // Tier 4 Persistent Right-Edge Skin & Buoyancy Telemetry Card
  drawSideCard(ctx, rctx, ep, xa, w, h, () => drawCuttlefishTelemetryCard(ctx, rctx, ep, t, w, h));
}
