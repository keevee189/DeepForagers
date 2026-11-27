/**
 * @fileoverview Rare Ocean Episode stage renderers:
 *   1. Antarctic Brinicle ("Icicle of Death" descending brine chimney & spreading seabed anchor ice)
 *   2. Hydrothermal Black Smokers (2,400 m volcanic chimneys, 380°C orifices & sulfide plumes)
 *   3. Abyssal Whale Fall (surface epimeletic pod vigil & 5-year skeleton/Osedax/sulfophilic time-lapse)
 *   4. Great Diel Vertical Migration (polar twilight isolume, Deep Scattering Layer, Phantom Seafloor & sleeping predators)
 */

import type {
  BrinicleState,
  DvmState,
  HoveredTarget,
  HydrothermalState,
  WhaleFallState,
} from '../types.js';

export interface EpisodeRenderContext {
  depthToY(depthMeters: number, cameraDepth: number, pxPerMeter: number): number;
  drawGlowSprite(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radiusX: number,
    radiusY: number,
    colorKey: string,
    r: number,
    g: number,
    b: number,
    alpha?: number
  ): void;
  roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void;
}

/** Renders a sleek caring Sperm Whale pod companion flanking the elder whale. */
function drawPodCompanion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  t: number,
  alpha: number,
  tilt = 0
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);

  const flukeWave = Math.sin(t * 2.8) * 6;
  const grad = ctx.createLinearGradient(-95, -24, 95, 20);
  grad.addColorStop(0, '#334155');
  grad.addColorStop(0.5, '#475569');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(92, -3);
  ctx.quadraticCurveTo(91, -24, 58, -24);
  ctx.quadraticCurveTo(14, -22, -26, -15);
  ctx.quadraticCurveTo(-34, -19, -42, -14);
  ctx.quadraticCurveTo(-68, -9, -90, flukeWave * 0.4 - 2);
  ctx.lineTo(-104, flukeWave - 13);
  ctx.lineTo(-95, flukeWave);
  ctx.lineTo(-104, flukeWave + 13);
  ctx.lineTo(-90, flukeWave * 0.4 + 4);
  ctx.quadraticCurveTo(-52, 13, 12, 16);
  ctx.quadraticCurveTo(48, 16, 62, 8);
  ctx.quadraticCurveTo(80, 7, 92, -3);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(224, 248, 255, 0.24)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(76, -21);
  ctx.quadraticCurveTo(28, -24, -22, -16);
  ctx.stroke();

  ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.beginPath();
  ctx.ellipse(24, -12, 44, 6.5, -0.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 1;
  for (const cx of [-8, 8, 24, 40]) {
    ctx.beginPath();
    ctx.moveTo(cx, -12);
    ctx.quadraticCurveTo(cx - 2, -2, cx + 1, 7);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(86, 4);
  ctx.quadraticCurveTo(68, 9, 50, 7);
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(25, 9);
  ctx.quadraticCurveTo(10, 23, -2, 19);
  ctx.quadraticCurveTo(6, 12, 17, 7);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(58, -3, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(58.5, -3, 1.0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Renders the serene elder whale body (used at the surface vigil and fading cleanly on the abyssal seafloor). */
function drawElderWhaleBody(
  ctx: CanvasRenderingContext2D,
  alpha: number,
  time: number,
  gentleSwim: boolean
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  const fluke = gentleSwim ? Math.sin(time * 1.4) * 5 : 0;

  const grad = ctx.createLinearGradient(-130, -34, 130, 26);
  grad.addColorStop(0, '#334155');
  grad.addColorStop(0.5, '#475569');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(128, -4);
  ctx.quadraticCurveTo(126, -32, 82, -32);
  ctx.quadraticCurveTo(18, -30, -48, -20);
  ctx.quadraticCurveTo(-96, -12, -124, fluke * 0.4 - 2);
  ctx.lineTo(-144, fluke - 18);
  ctx.lineTo(-132, fluke);
  ctx.lineTo(-144, fluke + 18);
  ctx.lineTo(-124, fluke * 0.4 + 6);
  ctx.quadraticCurveTo(-70, 18, 18, 22);
  ctx.quadraticCurveTo(96, 22, 128, -4);
  ctx.closePath();
  ctx.fill();

  if (gentleSwim) {
    ctx.strokeStyle = 'rgba(224, 248, 255, 0.28)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(110, -28);
    ctx.quadraticCurveTo(44, -33, -38, -21);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.beginPath();
  ctx.ellipse(32, -16, 62, 9, -0.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.lineWidth = 1.2;
  for (const cx of [-20, 4, 26, 48]) {
    ctx.beginPath();
    ctx.moveTo(cx, -18);
    ctx.quadraticCurveTo(cx - 3, -4, cx + 2, 11);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.38)';
  ctx.lineWidth = 1.1;
  for (const [sx, sy, ang] of [
    [104, -18, -0.35],
    [94, -12, 0.28],
    [112, -10, -0.15],
    [62, -10, 0.4],
  ] as const) {
    ctx.beginPath();
    ctx.arc(sx, sy, 3.6, ang, ang + 2.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx + 4, sy + 2.5, 2.2, ang + 0.5, ang + 2.6);
    ctx.stroke();
  }

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(34, 12);
  ctx.quadraticCurveTo(12, 34, -8, 28);
  ctx.quadraticCurveTo(6, 16, 22, 10);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(82, -4, 3.5, 0.1, Math.PI - 0.1);
  ctx.stroke();

  ctx.restore();
}

/** Renders Episode 1: The Antarctic Brinicle ice chimney, supercooled brine stream, and creeping frost web. */
export function drawBrinicleEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: BrinicleState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number
): void {
  const cx = ep.anchorX - cameraX;
  const ceilY = rctx.depthToY(ep.ceilingDepth, cameraDepth, pxPerMeter);
  const tipY = rctx.depthToY(ep.tipDepth, cameraDepth, pxPerMeter);
  const floorY = rctx.depthToY(ep.shelfDepth, cameraDepth, pxPerMeter);
  const colH = Math.max(12, tipY - ceilY);
  const baseW = ep.chimneyRadiusPx;

  ctx.save();

  if (ep.touchedDown && ep.webRadiusPx > 2) {
    const webR = ep.webRadiusPx;
    const webGrad = ctx.createRadialGradient(cx, floorY + 2, 6, cx, floorY + 2, webR);
    webGrad.addColorStop(0, 'rgba(226, 252, 255, 0.85)');
    webGrad.addColorStop(0.55, 'rgba(125, 226, 255, 0.42)');
    webGrad.addColorStop(1, 'rgba(56, 232, 255, 0)');
    ctx.fillStyle = webGrad;
    ctx.beginPath();
    ctx.ellipse(cx, floorY + 4, webR, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(220, 252, 255, 0.72)';
    ctx.lineWidth = 1.7;
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.moveTo(cx, floorY + 2);
      for (let s = 1; s <= 6; s++) {
        const dist = (webR * s) / 6;
        const jagY = floorY + 2 + Math.sin(s * 2.1 + side + time * 0.4) * 5;
        ctx.lineTo(cx + side * dist, jagY);
      }
      ctx.stroke();
    }
  }

  ctx.strokeStyle = 'rgba(116, 242, 255, 0.62)';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  const brineEndY = ep.touchedDown ? floorY + 4 : Math.min(floorY, tipY + 24);
  for (let py = ceilY; py <= brineEndY; py += 8) {
    const wave = Math.sin(py * 0.08 - time * 5.2) * 3.2;
    if (py === ceilY) ctx.moveTo(cx + wave, py);
    else ctx.lineTo(cx + wave, py);
  }
  ctx.stroke();

  if (ep.chapter >= 1 || ep.tipDepth > 6) {
    const iceGrad = ctx.createLinearGradient(cx - baseW, ceilY, cx + baseW, tipY);
    iceGrad.addColorStop(0, 'rgba(224, 250, 255, 0.78)');
    iceGrad.addColorStop(0.5, 'rgba(146, 224, 248, 0.56)');
    iceGrad.addColorStop(1, 'rgba(204, 248, 255, 0.74)');
    ctx.fillStyle = iceGrad;
    ctx.strokeStyle = 'rgba(235, 253, 255, 0.88)';
    ctx.lineWidth = 1.6;

    const segs = 12;
    ctx.beginPath();
    ctx.moveTo(cx - baseW * 1.15, ceilY);
    for (let i = 1; i <= segs; i++) {
      const frac = i / segs;
      const wAt = baseW * (1 - frac * 0.55) + Math.sin(i * 2.7) * 3;
      ctx.lineTo(cx - wAt, ceilY + colH * frac);
    }
    ctx.lineTo(cx, tipY + (ep.touchedDown ? 2 : 7));
    for (let i = segs; i >= 1; i--) {
      const frac = i / segs;
      const wAt = baseW * (1 - frac * 0.55) + Math.cos(i * 2.3) * 3;
      ctx.lineTo(cx + wAt, ceilY + colH * frac);
    }
    ctx.lineTo(cx + baseW * 1.15, ceilY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (hoveredTarget?.kind === 'episode_feature' && hoveredTarget.featureId === 'brinicle_chimney') {
    ctx.strokeStyle = 'rgba(91, 245, 200, 0.88)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(cx, ceilY + colH * 0.5, baseW + 18, Math.max(40, colH * 0.52), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const badgeY = Math.min(floorY - 24, ceilY + colH * 0.45);
  const labelText = `${ep.brineTempC.toFixed(1)}°C Brine • ${Math.round(ep.brineSalinityPsu)} PSU`;
  ctx.font = '700 11px Plus Jakarta Sans, sans-serif';
  const boxW = ctx.measureText(labelText).width + 18;
  const boxX = cx + baseW + 18;
  ctx.fillStyle = 'rgba(6, 20, 42, 0.86)';
  ctx.strokeStyle = 'rgba(116, 242, 255, 0.65)';
  ctx.lineWidth = 1.2;
  rctx.roundRect(ctx, boxX, badgeY - 12, boxW, 24, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e0faff';
  ctx.textAlign = 'left';
  ctx.fillText(labelText, boxX + 9, badgeY + 4);

  ctx.restore();
}

/** Renders Episode 2: 2,400m volcanic Black Smoker chimneys, buoyant sulfide plumes & golden chemosynthesis motes. */
export function drawHydrothermalEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: HydrothermalState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number
): void {
  const baseScreenX = ep.anchorX - cameraX;
  const floorY = rctx.depthToY(ep.seafloorDepth, cameraDepth, pxPerMeter);

  ctx.save();

  for (let cIdx = 0; cIdx < ep.chimneys.length; cIdx++) {
    const ch = ep.chimneys[cIdx];
    const cx = baseScreenX + ch.dx;
    const topY = floorY - ch.heightPx;
    const halfBase = ch.baseWidthPx * 0.5;
    const halfTop = halfBase * 0.42;

    const puffCount = 12;
    for (let p = 0; p < puffCount; p++) {
      const phase = (time * 0.38 + p / puffCount + cIdx * 0.27) % 1;
      const rise = phase * ep.plumeHeightPx;
      const py = topY - rise;
      const sway = Math.sin(time * 2.1 + p * 1.4 + cIdx) * (6 + phase * 18);
      const spread = phase > 0.72 ? (phase - 0.72) * 85 * (p % 2 === 0 ? 1 : -1) : 0;
      const r = 10 + phase * 34;
      const alpha = (1 - phase) * (ch.isPrimary ? 0.62 : 0.45);
      ctx.fillStyle = `rgba(38, 44, 58, ${alpha})`;
      ctx.beginPath();
      ctx.arc(cx + sway + spread, py, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const chGrad = ctx.createLinearGradient(cx, topY, cx, floorY + 12);
    chGrad.addColorStop(0, '#57534e');
    chGrad.addColorStop(0.5, '#332f3a');
    chGrad.addColorStop(1, '#1c1923');
    ctx.fillStyle = chGrad;
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - halfBase, floorY + 10);
    ctx.lineTo(cx - halfBase * 0.78, topY + ch.heightPx * 0.48);
    ctx.lineTo(cx - halfTop, topY);
    ctx.lineTo(cx + halfTop, topY);
    ctx.lineTo(cx + halfBase * 0.76, topY + ch.heightPx * 0.44);
    ctx.lineTo(cx + halfBase, floorY + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const glow = 0.65 + 0.35 * Math.sin(time * 4.5 + cIdx);
    ctx.fillStyle = `rgba(255, 138, 42, ${0.42 * glow})`;
    ctx.beginPath();
    ctx.ellipse(cx, topY + 1, halfTop * 1.15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (ep.bacteriaIntensity > 0.1) {
    const moteAlpha = 0.55 * ep.bacteriaIntensity;
    for (let m = 0; m < 18; m++) {
      const mx = baseScreenX + Math.sin(m * 1.9 + time * 0.7) * 145;
      const my = floorY - 12 - ((m * 17 + time * 14) % 92);
      ctx.fillStyle = `rgba(251, 191, 36, ${moteAlpha})`;
      ctx.beginPath();
      ctx.arc(mx, my, 1.8 + (m % 3) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (hoveredTarget?.kind === 'episode_feature' && hoveredTarget.featureId === 'black_smoker') {
    ctx.strokeStyle = 'rgba(91, 245, 200, 0.88)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(baseScreenX, floorY - 72, 54, 86, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const badgeText = `${ep.orificeTempC}°C • ${ep.pressureAtm} atm (No Boil!)`;
  ctx.font = '700 11px Plus Jakarta Sans, sans-serif';
  const boxW = ctx.measureText(badgeText).width + 18;
  const boxX = baseScreenX + 52;
  const boxY = floorY - 135;
  ctx.fillStyle = 'rgba(20, 14, 24, 0.88)';
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
  ctx.lineWidth = 1.2;
  rctx.roundRect(ctx, boxX, boxY - 12, boxW, 24, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.textAlign = 'left';
  ctx.fillText(badgeText, boxX + 9, boxY + 4);

  ctx.restore();
}

/**
 * Renders Episode 3: Abyssal Whale Fall —
 * Ch 0: Surface epimeletic pod vigil & serene descent
 * Ch 1–3: 5-year abyssal time-lapse (scent plume -> intact silhouette fading to ivory skeleton -> crimson Osedax plumes -> sulfophilic reef)
 */
export function drawWhaleFallEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: WhaleFallState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number
): void {
  const baseScreenX = ep.anchorX - cameraX;
  const carcassY = rctx.depthToY(ep.carcassDepth, cameraDepth, pxPerMeter);
  const floorY = rctx.depthToY(ep.seafloorDepth, cameraDepth, pxPerMeter);

  ctx.save();

  if (ep.chapter === 0 && ep.carcassDepth < ep.seafloorDepth - 10) {
    if (ep.carcassDepth < 50) {
      const beamAlpha = Math.max(0, 1 - Math.max(0, ep.carcassDepth - 6) / 44) * 0.13;
      if (beamAlpha > 0.005) {
        for (let ray = 0; ray < 4; ray++) {
          const rx = baseScreenX - 180 + ray * 115 + Math.sin(time * 0.4 + ray) * 14;
          const beamGrad = ctx.createLinearGradient(rx, carcassY - 95, rx + 65, carcassY + 135);
          beamGrad.addColorStop(0, `rgba(186, 244, 255, ${beamAlpha})`);
          beamGrad.addColorStop(0.6, `rgba(125, 211, 252, ${beamAlpha * 0.45})`);
          beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = beamGrad;
          ctx.beginPath();
          ctx.moveTo(rx - 22, carcassY - 95);
          ctx.lineTo(rx + 22, carcassY - 95);
          ctx.lineTo(rx + 96, carcassY + 135);
          ctx.lineTo(rx + 28, carcassY + 135);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    if (ep.carcassDepth > 12) {
      for (let b = 0; b < 14; b++) {
        const bx = baseScreenX + Math.sin(b * 2.1 + time * 1.4) * 58;
        const by = carcassY - 14 - ((b * 19 + time * 26) % 130);
        const alpha = Math.max(0.08, 0.42 - ((carcassY - by) / 140) * 0.35);
        ctx.fillStyle = `rgba(186, 230, 253, ${alpha})`;
        ctx.beginPath();
        ctx.arc(bx, by, 1.5 + (b % 3) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const podAlpha = Math.max(0, 1 - ep.podSeparation * 1.05);
    if (podAlpha > 0.03) {
      const sep = ep.podSeparation;
      const companions = [
        { dx: -92 - sep * 210, dy: 30 - sep * 52, scale: 0.72, phase: 0.0, tilt: -0.07 - sep * 0.14 },
        { dx: 72 + sep * 220, dy: 32 - sep * 44, scale: 0.74, phase: 1.8, tilt: -0.05 - sep * 0.12 },
        { dx: -152 - sep * 175, dy: -22 - sep * 38, scale: 0.64, phase: 3.1, tilt: 0.02 - sep * 0.1 },
      ];
      for (const mate of companions) {
        drawPodCompanion(
          ctx,
          baseScreenX + mate.dx,
          carcassY + mate.dy + Math.sin(time * 1.8 + mate.phase) * 3.5,
          mate.scale,
          time + mate.phase,
          podAlpha,
          mate.tilt
        );
      }
    }

    if (ep.breathSpoutProgress > 0.05) {
      const sp = ep.breathSpoutProgress;
      for (let ring = 0; ring < 2; ring++) {
        const ringPhase = Math.min(1, sp * (ring === 0 ? 1.0 : 0.72));
        ctx.strokeStyle = `rgba(224, 248, 255, ${(1 - ringPhase * 0.65) * 0.42 * sp})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(
          baseScreenX + 94,
          carcassY - 12,
          24 + ringPhase * 46,
          4.5 + ringPhase * 7.5,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }
    }

    const sinkTilt = ep.carcassDepth > 12 ? Math.min(0.24, (ep.carcassDepth - 12) / 220) : -0.04;
    ctx.save();
    ctx.translate(baseScreenX, carcassY);
    ctx.rotate(sinkTilt);
    drawElderWhaleBody(ctx, 1, time, true);

    if (ep.breathSpoutProgress > 0.05) {
      const sp = ep.breathSpoutProgress;
      const bx = 104;
      const by = -26;
      const mistGrad = ctx.createRadialGradient(
        bx + sp * 18,
        by - sp * 34,
        3,
        bx + sp * 18,
        by - sp * 34,
        28 + sp * 24
      );
      mistGrad.addColorStop(0, `rgba(240, 249, 255, ${0.65 * sp})`);
      mistGrad.addColorStop(0.55, `rgba(186, 230, 253, ${0.3 * sp})`);
      mistGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = mistGrad;
      ctx.beginPath();
      ctx.ellipse(bx + sp * 18, by - sp * 34, 15 + sp * 20, 24 + sp * 26, 0.42, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(240, 249, 255, ${0.62 * sp})`;
      for (let d = 0; d < 6; d++) {
        const frac = (d + 1) / 6;
        ctx.beginPath();
        ctx.arc(
          bx + sp * (12 + frac * 22) + Math.sin(time * 5 + d) * 3,
          by - sp * (16 + frac * 38),
          1.4 + (1 - frac) * 1.4,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
    ctx.restore();
  } else {
    const restY = floorY - 12;

    if (ep.scentPlumeStrength > 0.04) {
      const sAlpha = ep.scentPlumeStrength * 0.24;
      for (let r = 0; r < 4; r++) {
        ctx.strokeStyle =
          r % 2 === 0
            ? `rgba(251, 191, 36, ${sAlpha * (1 - r * 0.16)})`
            : `rgba(94, 234, 212, ${sAlpha * (1 - r * 0.14)})`;
        ctx.lineWidth = 10 - r * 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const startY = restY - 12 - r * 14;
        ctx.moveTo(baseScreenX - 60, startY);
        ctx.bezierCurveTo(
          baseScreenX + 90,
          startY - 18 + Math.sin(time * 0.9 + r) * 10,
          baseScreenX + 240,
          startY + 14 + Math.cos(time * 0.8 + r) * 12,
          baseScreenX + 410,
          startY - 6 + Math.sin(time * 0.7 + r * 1.4) * 14
        );
        ctx.stroke();
      }
    }

    const haloGrad = ctx.createRadialGradient(baseScreenX, floorY + 2, 14, baseScreenX, floorY + 2, 215);
    if (ep.sulfideMatGlow > 0.15) {
      haloGrad.addColorStop(0, `rgba(253, 224, 71, ${0.22 * ep.sulfideMatGlow})`);
      haloGrad.addColorStop(0.5, `rgba(45, 212, 191, ${0.14 * ep.sulfideMatGlow})`);
      haloGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    } else {
      haloGrad.addColorStop(0, 'rgba(180, 120, 72, 0.22)');
      haloGrad.addColorStop(0.6, 'rgba(71, 85, 105, 0.12)');
      haloGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    }
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.ellipse(baseScreenX, floorY + 2, 215, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    if (ep.fleshAlpha > 0.02) {
      ctx.save();
      ctx.translate(baseScreenX, restY - 6);
      drawElderWhaleBody(ctx, ep.fleshAlpha, time, false);
      ctx.restore();
    }

    if (ep.skeletonAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = ep.skeletonAlpha;
      ctx.translate(baseScreenX, restY);

      if (ep.sulfideMatGlow > 0.08) {
        rctx.drawGlowSprite(ctx, -10, -4, 158, 46, 'sulfide_gold', 253, 224, 71, 0.34 * ep.sulfideMatGlow);
      }

      for (let v = 0; v < 13; v++) {
        const frac = v / 12;
        const vx = -124 + frac * 176;
        const vy = -6 - Math.sin(frac * Math.PI) * 14;
        const vw = 4.2 + frac * 4.5;
        const vh = 3.5 + frac * 4.8;
        ctx.fillStyle = ep.sulfideMatGlow > 0.35 ? '#fef9c3' : '#e2e8f0';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(vx, vy, vw, vh, 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.lineCap = 'round';
      for (let r = 0; r < 11; r++) {
        const frac = r / 10;
        const rx = -58 + frac * 106;
        const archH = 26 + Math.sin(frac * Math.PI) * 20;
        ctx.strokeStyle = ep.sulfideMatGlow > 0.4 ? '#fef3c7' : '#f1f5f9';
        ctx.lineWidth = 4.4 - Math.abs(frac - 0.5) * 1.4;
        ctx.beginPath();
        ctx.moveTo(rx, -14 - Math.sin(frac * Math.PI) * 8);
        ctx.quadraticCurveTo(rx + 10, -16 - archH * 0.55, rx + 4, 8);
        ctx.stroke();
      }

      ctx.fillStyle = ep.sulfideMatGlow > 0.4 ? '#fef3c7' : '#f1f5f9';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(48, -22);
      ctx.quadraticCurveTo(86, -34, 134, -10);
      ctx.quadraticCurveTo(100, -4, 52, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(54, 4);
      ctx.quadraticCurveTo(92, 11, 128, 3);
      ctx.stroke();

      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(72, -16, 6.5, 4.5, -0.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    if (ep.osedaxBloom > 0.03) {
      const bloom = ep.osedaxBloom;
      const plumeAnchors = [
        { dx: -82, dy: -12, h: 16 },
        { dx: -54, dy: -24, h: 21 },
        { dx: -32, dy: -31, h: 24 },
        { dx: -10, dy: -34, h: 26 },
        { dx: 14, dy: -33, h: 24 },
        { dx: 36, dy: -28, h: 22 },
        { dx: 64, dy: -22, h: 18 },
        { dx: 96, dy: -14, h: 15 },
      ];
      for (let i = 0; i < plumeAnchors.length; i++) {
        const a = plumeAnchors[i]!;
        const px = baseScreenX + a.dx;
        const py = restY + a.dy;
        const h = a.h * bloom;
        const sway = Math.sin(time * 2.2 + i * 0.9) * (3.5 * bloom);

        ctx.fillStyle = `rgba(52, 211, 153, ${0.55 * bloom})`;
        ctx.beginPath();
        ctx.arc(px, py + 1, 2.4 * bloom, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(244, 63, 94, ${0.92 * bloom})`;
        ctx.lineWidth = 1.9;
        ctx.lineCap = 'round';
        for (let f = -1.5; f <= 1.5; f += 1) {
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.quadraticCurveTo(px + sway * 0.5 + f * 3.5, py - h * 0.6, px + sway + f * 6.5, py - h);
          ctx.stroke();
        }
      }
    }

    if (ep.sulfideMatGlow > 0.08) {
      const sg = ep.sulfideMatGlow;

      for (let w = 0; w < 14; w++) {
        const wx = baseScreenX - 95 + w * 15 + Math.sin(time * 1.3 + w) * 6;
        const wy = restY - 10 - ((w * 17 + time * 15) % 68);
        ctx.fillStyle =
          w % 2 === 0
            ? `rgba(253, 224, 71, ${0.42 * sg})`
            : `rgba(94, 234, 212, ${0.34 * sg})`;
        ctx.beginPath();
        ctx.arc(wx, wy, 1.7 + (w % 3) * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }

      const clamSpots = [-78, -46, -18, 12, 42, 74, 108];
      for (let c = 0; c < clamSpots.length; c++) {
        const cx = baseScreenX + clamSpots[c]!;
        const cy = restY + 6 + (c % 2) * 3;
        ctx.fillStyle = `rgba(248, 250, 252, ${0.88 * sg})`;
        ctx.strokeStyle = `rgba(148, 163, 184, ${0.75 * sg})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 7.5, 4.2, c % 2 === 0 ? -0.18 : 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    if (hoveredTarget?.kind === 'episode_feature' && hoveredTarget.featureId === 'whalefall_reef') {
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.9)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(baseScreenX, restY - 12, 148, 52, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  const badgeY = ep.chapter === 0 ? Math.max(92, carcassY - 82) : floorY - 122;
  const badgeText =
    ep.chapter === 0
      ? `🐋 ${ep.timeLapseLabel}`
      : `🦴 TIME-LAPSE • ${ep.timeLapseLabel} • ${ep.biomassRemainingPct}% Biomass`;
  ctx.font = '700 11px Plus Jakarta Sans, sans-serif';
  const boxW = ctx.measureText(badgeText).width + 20;
  const boxX = baseScreenX - boxW * 0.5;
  ctx.fillStyle = 'rgba(14, 12, 26, 0.88)';
  ctx.strokeStyle = ep.chapter === 3 ? 'rgba(253, 224, 71, 0.78)' : 'rgba(244, 114, 182, 0.74)';
  ctx.lineWidth = 1.25;
  rctx.roundRect(ctx, boxX, badgeY - 13, boxW, 26, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ep.chapter === 3 ? '#fef08a' : '#fbcfe8';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, baseScreenX, badgeY + 4);

  ctx.restore();
}

/** Draws 3 gently rising, bobbing `z Z z` sleep letters above a resting predator. */
function drawFloatingZzz(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  sleepFactor: number,
  color = 'rgba(199, 210, 254, 0.92)',
  scale = 1
): void {
  if (sleepFactor <= 0.15) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const glyphs = ['z', 'Z', 'z'] as const;
  for (let i = 0; i < 3; i++) {
    const cycle = (time * 0.42 + i * 0.33) % 1;
    const gx = x + Math.sin(time * 1.6 + i * 2.1) * 5 * scale + i * 7 * scale;
    const gy = y - cycle * 34 * scale;
    const alpha = Math.sin(cycle * Math.PI) * sleepFactor;
    const fontSize = Math.round((10 + i * 2.2) * scale);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.font = `800 ${fontSize}px Plus Jakarta Sans, sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(glyphs[i]!, gx, gy);
  }
  ctx.restore();
}

/**
 * Draws the snoozing "feared" polar predators near the surface & sea-ice floes during nightfall:
 * - Huddled Penguins on a left sea-ice floe (`0 m`)
 * - Hauled-out Leopard Seal on a right sea-ice floe (`0 m`)
 * - Vertical "pillar-sleeping" Sperm Whales bobbing nose-up (`14–22 m`)
 * - Slow-logging unihemispheric-sleeping Orca (`8 m`)
 */
function drawDvmSleepingPredators(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: DvmState,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number
): void {
  const surfaceY = rctx.depthToY(0, cameraDepth, pxPerMeter);
  if (surfaceY < -160) return;

  const sf = ep.predatorSleepFactor;
  const anchorSx = ep.anchorX - cameraX;

  ctx.save();

  // 1. Left Sea-Ice Floe + Huddled Sleeping Penguins (daytime visual krill/fish hunters!)
  const leftFloeX = anchorSx - 270;
  const leftFloeY = surfaceY + Math.sin(time * 1.2) * 2.2;
  ctx.fillStyle = 'rgba(203, 232, 255, 0.88)';
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(leftFloeX - 64, leftFloeY + 5);
  ctx.quadraticCurveTo(leftFloeX - 54, leftFloeY - 8, leftFloeX - 24, leftFloeY - 7);
  ctx.lineTo(leftFloeX + 38, leftFloeY - 6);
  ctx.quadraticCurveTo(leftFloeX + 60, leftFloeY - 5, leftFloeX + 66, leftFloeY + 6);
  ctx.quadraticCurveTo(leftFloeX, leftFloeY + 13, leftFloeX - 64, leftFloeY + 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const penguinOffsets = [-30, -8, 16] as const;
  for (let i = 0; i < penguinOffsets.length; i++) {
    const px = leftFloeX + penguinOffsets[i]!;
    const py = leftFloeY - 7;
    const h = i === 1 ? 23 : 19;
    ctx.save();
    ctx.translate(px, py);
    // Tuck head slightly forward when snoozing
    ctx.rotate(sf * (i === 0 ? 0.1 : i === 2 ? -0.1 : 0.06));
    // Dark penguin back & head
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.48, 6.2, h * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -h * 0.94, 4.6, 0, Math.PI * 2);
    ctx.fill();
    // White belly patch
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(1.4, -h * 0.44, 3.6, h * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tiny orange beak
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(3.6, -h * 0.96);
    ctx.lineTo(7.4, -h * 0.91 + sf * 1.4);
    ctx.lineTo(3.6, -h * 0.85);
    ctx.closePath();
    ctx.fill();
    // Closed sleeping eye arc vs awake eye dot
    if (sf > 0.3) {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(1.8, -h * 0.96, 1.5, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(1.8, -h * 0.97, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  drawFloatingZzz(ctx, leftFloeX - 4, leftFloeY - 34, time, sf, 'rgba(199, 210, 254, 0.94)', 0.95);

  // 2. Right Sea-Ice Floe + Hauled-Out Sleeping Leopard Seal
  const rightFloeX = anchorSx + 265;
  const rightFloeY = surfaceY + Math.cos(time * 1.05) * 2.2;
  ctx.fillStyle = 'rgba(203, 232, 255, 0.86)';
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.62)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(rightFloeX - 62, rightFloeY + 6);
  ctx.quadraticCurveTo(rightFloeX - 48, rightFloeY - 7, rightFloeX, rightFloeY - 7);
  ctx.quadraticCurveTo(rightFloeX + 52, rightFloeY - 6, rightFloeX + 64, rightFloeY + 6);
  ctx.quadraticCurveTo(rightFloeX, rightFloeY + 13, rightFloeX - 62, rightFloeY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lounging Leopard Seal silhouette
  ctx.save();
  ctx.translate(rightFloeX, rightFloeY - 8);
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.ellipse(0, -3, 30, 8.5, -0.04, 0, Math.PI * 2);
  ctx.fill();
  // Head resting low when asleep
  ctx.beginPath();
  ctx.ellipse(-26, -6 + sf * 2.8, 9.5, 5.5, 0.14, 0, Math.PI * 2);
  ctx.fill();
  // Tail flippers
  ctx.beginPath();
  ctx.moveTo(26, -3);
  ctx.lineTo(39, -8);
  ctx.lineTo(37, 1);
  ctx.closePath();
  ctx.fill();
  // Subtle leopard spots
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  for (const [sx, sy] of [
    [-10, -4],
    [-2, -2],
    [7, -5],
    [15, -3],
  ] as const) {
    ctx.beginPath();
    ctx.arc(sx, sy, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  if (sf > 0.3) {
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-29, -6.5 + sf * 2.8, 1.6, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  ctx.restore();
  drawFloatingZzz(ctx, rightFloeX - 28, rightFloeY - 22, time + 0.9, sf, 'rgba(165, 243, 252, 0.92)', 0.95);

  // 3. Vertical "Pillar-Sleeping" Sperm Whales (10–15 min nose-up power-naps just below surface!)
  const pillarWhales = [
    { dx: -145, depthM: 17, scale: 0.46, phase: 0.2 },
    { dx: -95, depthM: 23, scale: 0.38, phase: 1.9 },
  ] as const;
  for (const pw of pillarWhales) {
    const wy = rctx.depthToY(pw.depthM, cameraDepth, pxPerMeter) + Math.sin(time * 0.9 + pw.phase) * 4;
    const wx = anchorSx + pw.dx;
    // Rotate smoothly from horizontal (0) to vertical nose-up (-PI/2) as predatorSleepFactor -> 1
    const sleepTilt = -Math.PI * 0.48 * sf + Math.sin(time * 0.7 + pw.phase) * 0.04;
    drawPodCompanion(ctx, wx, wy, pw.scale, time * 0.35 + pw.phase, 0.58 + sf * 0.18, sleepTilt);
    if (sf > 0.35) {
      drawFloatingZzz(ctx, wx + 4, wy - 48 * pw.scale - 6, time + pw.phase, sf, 'rgba(196, 181, 253, 0.92)', 0.9);
    }
  }

  // 4. Slow-Logging Orca (Unihemispheric half-brain sleep near the surface)
  const orcaX = anchorSx + 128 + Math.sin(time * 0.22) * 18;
  const orcaY = rctx.depthToY(9.5, cameraDepth, pxPerMeter) + Math.sin(time * 1.1) * 2.5;
  ctx.save();
  ctx.translate(orcaX, orcaY);
  ctx.globalAlpha = 0.72;
  // Sleek Orca body
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 32, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tall dorsal fin
  ctx.beginPath();
  ctx.moveTo(-4, -8);
  ctx.quadraticCurveTo(3, -27, 9, -8);
  ctx.closePath();
  ctx.fill();
  // Iconic white eye patch & belly saddle
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.ellipse(-18, -2, 5.5, 2.3, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(4, 5.5, 16, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail fluke
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(42, -7);
  ctx.lineTo(40, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (sf > 0.4) {
    drawFloatingZzz(ctx, orcaX - 18, orcaY - 16, time + 1.5, sf * 0.85, 'rgba(147, 197, 253, 0.88)', 0.82);
  }

  // Subtle educational micro-label when predators are visibly snoozing at midnight
  if (sf > 0.55) {
    const labelY = Math.max(24, surfaceY - 38);
    ctx.font = '700 10px Plus Jakarta Sans, sans-serif';
    ctx.fillStyle = `rgba(224, 231, 255, ${(0.82 * sf).toFixed(2)})`;
    ctx.textAlign = 'center';
    ctx.fillText('💤 Surface Hunters Snoozing (Penguins, Leopard Seal & Pillar-Sleeping Whales)', anchorSx, labelY);
  }

  ctx.restore();
}

/**
 * Renders Episode 4 — The Great Diel Vertical Migration ("Earth's Largest Living Wave"):
 *   - Moving isolume comfort-light contour band (`580 m -> 38 m -> 580 m`)
 *   - Stratified living elevator (krill cloud, counter-illuminating lanternfish core, glass squids & comb jellies)
 *   - "Phantom Seafloor" acoustic backscatter ripple across the dense swim-bladder band
 *   - Snoozing daytime/surface predators (`z z z`) above the rising wave
 */
export function drawDvmEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: DvmState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number,
  viewportWidth: number
): void {
  const isolumeY = rctx.depthToY(ep.isolumeDepthM, cameraDepth, pxPerMeter);
  const halfBandPx = Math.max(46, (ep.layerThicknessM * 0.5) * pxPerMeter);
  const anchorSx = ep.anchorX - cameraX;

  ctx.save();

  // 1. Soft bioluminescent Deep Scattering Layer ambient ribbon across the full viewport
  const bandGrad = ctx.createLinearGradient(0, isolumeY - halfBandPx * 1.4, 0, isolumeY + halfBandPx * 1.5);
  const coreGlowAlpha = 0.14 + ep.counterIllumAlpha * 0.14 + ep.sonarEchoStrength * 0.12;
  bandGrad.addColorStop(0, 'rgba(99, 102, 241, 0)');
  bandGrad.addColorStop(0.28, `rgba(129, 140, 248, ${(coreGlowAlpha * 0.65).toFixed(3)})`);
  bandGrad.addColorStop(0.5, `rgba(56, 232, 255, ${coreGlowAlpha.toFixed(3)})`);
  bandGrad.addColorStop(0.75, `rgba(129, 140, 248, ${(coreGlowAlpha * 0.55).toFixed(3)})`);
  bandGrad.addColorStop(1, 'rgba(30, 27, 75, 0)');
  ctx.fillStyle = bandGrad;
  ctx.fillRect(0, isolumeY - halfBandPx * 1.4, viewportWidth, halfBandPx * 2.9);

  // Subtle undulating isolume comfort-light contour line
  ctx.save();
  ctx.strokeStyle = `rgba(165, 180, 252, ${(0.28 + ep.twilightFactor * 0.18).toFixed(2)})`;
  ctx.lineWidth = 1.25;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  for (let x = 0; x <= viewportWidth; x += 28) {
    const wy = isolumeY + Math.sin(x * 0.011 + time * 1.4) * 5;
    if (x === 0) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Vertical motion direction streak cue (+1 rising in Ch 1, -1 plunging in Ch 3)
  const verticalDir = ep.chapter === 1 ? -1 : ep.chapter === 3 ? 1 : 0;

  // 2. Upper Tier: Dense Swirling Antarctic Krill Cloud
  for (let i = 0; i < 92; i++) {
    const seed = i * 97.3;
    const kx =
      (((seed * 13.7 + time * (24 + (i % 5) * 7) * (i % 2 === 0 ? 1 : -1)) % (viewportWidth + 80)) +
        (viewportWidth + 80)) %
        (viewportWidth + 80) -
      40;
    const ky =
      isolumeY -
      halfBandPx * (0.18 + ((i * 37) % 100) / 135) +
      Math.sin(time * 2.4 + seed) * 8;
    ctx.fillStyle = `rgba(253, 186, 116, ${(0.42 + (i % 4) * 0.13).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(kx, ky, 3.2, 1.35, verticalDir * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Core Tier: Dense Lanternfish Shoal with Downward Counter-Illumination Photophores!
  const fishCount = 78;
  for (let i = 0; i < fishCount; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const speed = 28 + (i % 6) * 8;
    const rawX = i * 53.7 + time * speed * dir;
    const fx = ((rawX % (viewportWidth + 100)) + (viewportWidth + 100)) % (viewportWidth + 100) - 50;
    const fy =
      isolumeY +
      (((i * 47) % 100) / 100 - 0.44) * halfBandPx * 1.15 +
      Math.sin(time * 2.0 + i * 1.3) * 6;

    ctx.save();
    ctx.translate(fx, fy);
    ctx.scale(dir, 1);
    ctx.rotate(verticalDir * 0.24);

    // Sleek dark-silver lanternfish body
    ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.2, 3.1, 0, 0, Math.PI * 2);
    ctx.fill();
    // Forked tail
    ctx.beginPath();
    ctx.moveTo(-7.5, 0);
    ctx.lineTo(-12.5, -3.5);
    ctx.lineTo(-10.5, 0);
    ctx.lineTo(-12.5, 3.5);
    ctx.closePath();
    ctx.fill();

    // Downward-facing ventral photophores (Counter-Illumination!)
    const pAlpha = ep.counterIllumAlpha;
    if (pAlpha > 0.45) {
      ctx.fillStyle = `rgba(125, 211, 252, ${(pAlpha * 0.22).toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(-5, 3);
      ctx.lineTo(5, 3);
      ctx.lineTo(8, 13);
      ctx.lineTo(-8, 13);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = `rgba(224, 242, 254, ${Math.min(1, pAlpha + 0.1).toFixed(2)})`;
    for (const px of [-3.5, 0, 3.5] as const) {
      ctx.beginPath();
      ctx.arc(px, 2.8, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Lower Tier: Translucent Glass Squids & Iridescent Comb Jellies
  for (let i = 0; i < 18; i++) {
    const sx =
      (((i * 143 + time * 14 * (i % 2 === 0 ? 1 : -1)) % (viewportWidth + 120)) +
        (viewportWidth + 120)) %
        (viewportWidth + 120) -
      60;
    const sy =
      isolumeY +
      halfBandPx * (0.45 + (i % 4) * 0.18) +
      Math.sin(time * 1.5 + i * 2.1) * 9;
    ctx.save();
    ctx.translate(sx, sy);
    // Translucent bell
    ctx.fillStyle = i % 2 === 0 ? 'rgba(165, 243, 252, 0.28)' : 'rgba(196, 181, 253, 0.30)';
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(56, 232, 255, 0.65)' : 'rgba(216, 180, 254, 0.65)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Ventral photophore glint
    ctx.fillStyle = `rgba(186, 230, 253, ${ep.counterIllumAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(0, 5.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 5. "Phantom Seafloor" Acoustic Backscatter Ripple across the packed swim-bladder band
  if (ep.sonarEchoStrength > 0.02) {
    const echoA = ep.sonarEchoStrength;
    const echoCenterX = ep.sonarEchoWaveX - cameraX;
    const rippleHalfW = 70 + (1 - echoA) * Math.max(380, viewportWidth * 0.45);

    ctx.save();
    // Horizontal false-seabed echo wave crest
    ctx.strokeStyle = `rgba(56, 232, 255, ${(echoA * 0.92).toFixed(2)})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let dx = -rippleHalfW; dx <= rippleHalfW; dx += 18) {
      const env = Math.cos((dx / rippleHalfW) * Math.PI * 0.5);
      const ry = isolumeY + Math.sin(dx * 0.06 - time * 8) * 6 * env;
      if (dx === -rippleHalfW) ctx.moveTo(echoCenterX + dx, ry);
      else ctx.lineTo(echoCenterX + dx, ry);
    }
    ctx.stroke();

    // Secondary golden swim-bladder reflection harmonic
    ctx.strokeStyle = `rgba(253, 224, 71, ${(echoA * 0.58).toFixed(2)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let dx = -rippleHalfW * 0.85; dx <= rippleHalfW * 0.85; dx += 20) {
      const env = Math.cos((dx / (rippleHalfW * 0.85)) * Math.PI * 0.5);
      const ry = isolumeY + 11 + Math.cos(dx * 0.05 + time * 7) * 4 * env;
      if (dx === -rippleHalfW * 0.85) ctx.moveTo(echoCenterX + dx, ry);
      else ctx.lineTo(echoCenterX + dx, ry);
    }
    ctx.stroke();

    // Crisp floating callout over the acoustic reflection
    const echoLabel = '📡 PHANTOM SEAFLOOR ECHO • 100% LIVING SWIM BLADDERS';
    ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif';
    const lw = ctx.measureText(echoLabel).width + 18;
    const lx = Math.max(lw * 0.5 + 14, Math.min(viewportWidth - lw * 0.5 - 14, echoCenterX));
    const ly = isolumeY - halfBandPx - 14;
    ctx.globalAlpha = Math.min(1, echoA * 1.4);
    ctx.fillStyle = 'rgba(7, 16, 36, 0.88)';
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.82)';
    ctx.lineWidth = 1.2;
    rctx.roundRect(ctx, lx - lw * 0.5, ly - 12, lw, 24, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#bae6fd';
    ctx.textAlign = 'center';
    ctx.fillText(echoLabel, lx, ly + 4);
    ctx.restore();
  }

  // Hover halo when pointer hovers the Deep Scattering Layer
  if (hoveredTarget?.kind === 'episode_feature' && hoveredTarget.featureId === 'dvm_layer') {
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.9)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(24, isolumeY - halfBandPx, viewportWidth - 48, halfBandPx * 2);
    ctx.setLineDash([]);
  }

  // 6. Snoozing "Feared" Polar Predators above the rising wave
  drawDvmSleepingPredators(ctx, rctx, ep, cameraX, cameraDepth, pxPerMeter, time);

  // 7. Compact Isolume & Time-of-Day Scientific Pill
  const badgeText = `🌌 ${ep.timeOfDayLabel} • Isolume ${Math.round(ep.isolumeDepthM)} m • Counter-Illum ${Math.round(ep.counterIllumAlpha * 100)}%`;
  ctx.font = '700 11px Plus Jakarta Sans, sans-serif';
  const boxW = ctx.measureText(badgeText).width + 20;
  const boxX = Math.max(16, Math.min(viewportWidth - boxW - 16, anchorSx - boxW * 0.5));
  const badgeY = Math.max(82, isolumeY + halfBandPx + 22);
  ctx.fillStyle = 'rgba(10, 12, 32, 0.86)';
  ctx.strokeStyle = 'rgba(129, 140, 248, 0.78)';
  ctx.lineWidth = 1.25;
  rctx.roundRect(ctx, boxX, badgeY - 13, boxW, 26, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e0e7ff';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, boxX + boxW * 0.5, badgeY + 4);

  ctx.restore();
}
