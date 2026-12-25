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
  type XrayOrganPillInput,
} from "../../episodesShared.js";
import {
  computeMantisActorScreenCoords,
  getEpisodeStoryTime,
} from "../../../episodes.js";
import {
  drawDorsalCaustics,
  drawEpisodeWaterColumn25d,
} from "../../depth25d.js";
import {
  replayBadgeY,
} from "../../hudLayout.js";
import {
  computeBodyRepulsionOffset,
  computeBurstPlumePuffs,
  computeFluidBendImpulse,
  computeTurbulentPlumePuffs,
  computeWakeTrailPoints,
  type FluidImpulseSource,
  type RepulsorActor,
} from "../../../episodePhysics.js";
import type {
  HoveredTarget,
  MantisShrimpStrikeState,
} from "../../../types.js";
import { drawCuttlefishHeartShape } from "./shared.js";
import { drawMantisTelemetryCard } from "./mantisShrimpStrikeCard.js";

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
  backLayer: boolean,
  shockSources: readonly FluidImpulseSource[] = []
): void {
  ctx.save();
  for (const f of MANTIS_SEA_FANS) {
    if (f.back !== backLayer) continue;
    const bx = f.xFrac * w;
    const by = h * 0.8;
    const fh = f.heightFrac * h;
    const imp = computeFluidBendImpulse(bx, shockSources, t, by);
    const sway = Math.sin(t * 0.95 + f.phase) * 14 + imp.bendRad * 46 + imp.flutter * 6;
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
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time: t,
    pass: 'bg',
    preset: 'reefMacro',
    xrayAlpha: xa,
    surfaceY: surfaceBaseY,
  });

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

  const mantisShockSources: FluidImpulseSource[] = [];
  if (ep.hit1Wave > 0.01 || ep.hit2Wave > 0.01) {
    const wavePeak = Math.max(ep.hit1Wave, ep.hit2Wave);
    mantisShockSources.push({
      x: layout.contactX,
      y: layout.contactY,
      radius: w * 0.72,
      strength: 0.9 * Math.sin(Math.min(1, wavePeak) * Math.PI),
    });
  }
  drawMantisSeaFans(ctx, w, h, t, true, mantisShockSources);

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
  const moteWave = Math.max(ep.hit1Wave, ep.hit2Wave);
  const moteShockRepulsor: RepulsorActor[] =
    moteWave > 0.01
      ? [{ x: layout.contactX, y: layout.contactY, rx: 40 + moteWave * L * 0.95, ry: 40 + moteWave * L * 0.95, strength: 38 * (1 - moteWave * 0.5) }]
      : [];
  for (const m of MANTIS_MOTES) {
    let mxM = ((m.x + t * m.sp) % 1) * w;
    let myM = motesTop + m.y * motesSpan + Math.sin(t * 0.95 + m.ph) * 6;
    if (moteShockRepulsor.length > 0) {
      const rep = computeBodyRepulsionOffset(mxM, myM, moteShockRepulsor, 1.0);
      mxM += rep.dx;
      myM += rep.dy;
    }
    ctx.fillStyle = 'rgba(207, 250, 254, 0.25)';
    ctx.beginPath();
    ctx.arc(mxM, myM, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Ch 4 shell-drag sand furrow & trailing silt puffs as the shrimp pulls the snail to its burrow
  if (ep.chapter === 3 && ep.stomachFill < 0.72) {
    ctx.save();
    ctx.strokeStyle = 'rgba(34, 48, 52, 0.55)';
    ctx.lineWidth = Math.max(6, L * 0.045);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(layout.snailX + L * 0.08, layout.floorY + 6);
    ctx.lineTo(layout.snailX + L * 0.34, layout.floorY + 10);
    ctx.stroke();
    const dragSilt = computeTurbulentPlumePuffs(
      (st) => ({
        x: layout.snailX + L * 0.06 + Math.sin(st * 3) * 6,
        y: layout.floorY + 4,
        vx: 18,
        vy: -8,
        baseRadius: L * 0.025,
        intensity: 0.52 * (1 - ep.stomachFill),
      }),
      t,
      10,
      L * 0.08,
      1.6
    );
    for (const p of dragSilt) {
      ctx.fillStyle = `rgba(196, 188, 168, ${(0.34 * p.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.radius * 1.3, p.radius * 0.72, p.rotation, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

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
  const bg = rctx.getCachedGradient('ep_sensoryReef_3678_bg', () => {
    const g = ctx.createLinearGradient(0, -0.15, 0, 0.08);
    g.addColorStop(0, '#34d399');
    g.addColorStop(0.45, '#059669');
    g.addColorStop(1, '#064e3b');
    return g;
  });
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

  // Shallow-reef sunlit dorsal caustics (~10 m depth, < 65 m daylight gate)
  const mantisCausticA = Math.max(0, 1 - 10 / 65) * 0.28 * (1 - 0.74 * xa);
  if (mantisCausticA > 0.02) {
    ctx.save();
    traceBodyPath();
    ctx.clip();
    ctx.globalAlpha = 1;
    ctx.scale(1 / L, 1 / L);
    drawDorsalCaustics(ctx, t, -0.46 * L, 0.34 * L, -0.15 * L, 0.02 * L, mantisCausticA, 2.0);
    ctx.restore();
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

  // 500x Slow-Mo & Rewind parity: drive Hit #1 shell chips + Hit #2 shatter shards & sand puff directly from strikeU
  if (ep.replayActive && ep.strikeU > 0.32) {
    ctx.save();
    // Hit #1 (u >= 0.32): crisp initial calcium-carbonate chips flying off contact point
    const u1 = Math.min(1, (ep.strikeU - 0.32) / 0.68);
    for (let c = 0; c < 4; c++) {
      const ang = -2.1 + c * 0.85;
      const spd = L * (0.22 + (c % 2) * 0.12);
      const cxS = layout.contactX + Math.cos(ang) * spd * u1;
      const cyS = layout.contactY + Math.sin(ang) * spd * u1 + u1 * u1 * L * 0.06;
      const a1 = (1 - u1 * 0.75) * 0.92;
      ctx.fillStyle = `rgba(248, 250, 252, ${a1.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(cxS, cyS - 2.6);
      ctx.lineTo(cxS + 3.4, cyS + 1.8);
      ctx.lineTo(cxS - 2.6, cyS + 2.4);
      ctx.closePath();
      ctx.fill();
    }
    // Hit #2 (u >= 0.62): cavitation-collapse shatter shards + radial coral-sand puff
    if (ep.strikeU > 0.62) {
      const u2 = Math.min(1, (ep.strikeU - 0.62) / 0.38);
      const replaySand = computeBurstPlumePuffs(layout.snailX, layout.snailY + L * 0.04, 0, u2 * 1.4, 10, L * 0.28, 1.8, L * 0.035);
      for (const p of replaySand) {
        ctx.fillStyle = `rgba(196, 188, 168, ${(0.38 * p.alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.radius * 1.3, p.radius * 0.75, p.rotation, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let sIdx = 0; sIdx < 8; sIdx++) {
        const ang = -2.4 + (sIdx / 7) * 3.2;
        const spd = L * (0.28 + (sIdx % 3) * 0.14);
        const sxF = layout.contactX + Math.cos(ang) * spd * u2;
        const syF = layout.contactY + Math.sin(ang) * spd * u2 + u2 * u2 * L * 0.08;
        ctx.fillStyle = `rgba(254, 249, 195, ${(0.94 * (1 - u2 * 0.45)).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(sxF, syF - 3);
        ctx.lineTo(sxF + 4.2, syF + 2);
        ctx.lineTo(sxF - 3, syF + 3);
        ctx.closePath();
        ctx.fill();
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

    // Triggerfish startle tail-flick bubble puff when fleeing the mantis meral-spread
    if (ep.fishDir > 0) {
      const tailX = fx - fL * 0.56;
      const tailY = fy;
      const trigBubbles = computeWakeTrailPoints(
        (st) => {
          const dt = t - st;
          return {
            x: tailX - dt * 52,
            y: tailY + Math.sin(st * 12) * 5 - dt * 14,
            radius: 1.8 + dt * 1.6,
            intensity: 0.62,
          };
        },
        t,
        6,
        0.09
      );
      ctx.save();
      for (const b of trigBubbles) {
        ctx.strokeStyle = `rgba(207, 250, 254, ${(0.58 * b.alpha).toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  ctx.restore(); // end camera zoom + micro-shake wrapper

  drawMantisSeaFans(ctx, w, h, t, false, mantisShockSources);
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time: t,
    pass: 'fg',
    preset: 'reefMacro',
    xrayAlpha: xa,
    surfaceY: surfaceBaseY,
  });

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
    drawXrayOrganPills(ctx, rctx, pills, w, h, xa, { exclusions: [sideCardRect(ep, w, h)], onHero: true });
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
  const signHud = hudBelowSideCard(rctx.hudLayout, ep, w, h);
  if (ep.chapter === 2 && ep.ch3Beat === 'rewind') {
    drawReplayPill(ctx, rctx, '↺  REWINDING 2.7 ms STRIKE…', replayCenterX, w, h, {
      ...REWIND_PILL_STYLE,
      hud: signHud,
      minW: 210,
    });
  } else if (ep.replayActive) {
    drawReplayPill(ctx, rctx, `↺  SLOW-MO REPLAY • 500× SLOWER  (${ep.strikeMs.toFixed(2)} ms)`, replayCenterX, w, h, {
      ...SLOW_MO_PILL_STYLE,
      hud: signHud,
      minW: 280,
      pulseDot: { color: 'rgb(245, 185, 66)', phase: t * 5.2 },
    });
  }

  // Tier 3 Transient Kinetic Story-Beat Badges (respects measured top HUD inset on mobile so banner never clips)
  const mantisSafeTopY = realSpeedBadgeY(signHud);
  if (ep.chapter === 2 && ep.ch3Beat === 'real_speed' && storyT >= 49.05 && storyT < 51.65) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      replayCenterX,
      mantisSafeTopY,
      w < 500 ? '1.0× REAL SPEED • 2.7 ms!' : '1.0× REAL SPEED • 2.7 ms (50× FASTER THAN A BLINK!)',
      '#38e8ff',
      w,
      h
    );
  } else if (ep.replayActive && ep.flashAlpha > 0.25) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      replayCenterX,
      mantisSafeTopY + 30,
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
      replayBadgeY(signHud, w, h),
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
  drawSideCard(ctx, rctx, ep, xa, w, h, () => drawMantisTelemetryCard(ctx, rctx, ep, storyT, w, h));
}
