/**
 * @fileoverview Water-column ambient and acoustic layers extracted from `OceanRenderer`.
 * Includes depth ruler markers, parallax marine snow, refractive thermocline/halocline band,
 * and 2.5D foreshortened sonar/coda wavefront rings.
 */

import { THERMOCLINE_CENTER_DEPTH_M, THERMOCLINE_HALF_BAND_M } from '../data.js';
import type { DiverSpecies, SonarWave } from '../types.js';
import { computeSonarRingRadii } from './depth25d.js';
import { depthMarkerLabels } from './sceneMath.js';
import type { LayerDeps } from './layerDeps.js';

/**
 * Returns the horizontal center X for a depth-zone marker label so it stays clear of
 * any Tier 4 canvas exclusion rects (such as fixed side cards), or `null` when no clear slot fits.
 */
export function depthMarkerLabelX(
  width: number,
  y: number,
  labelW: number,
  exclusions: readonly { x: number; y: number; w: number; h: number }[]
): number | null {
  const halfW = labelW * 0.5;
  const top = y - 18;
  const bottom = y - 2;
  const padX = 6;
  const padY = 4;
  const hitsAny = (cx: number): boolean =>
    exclusions.some(
      (ex) =>
        cx + halfW > ex.x - padX &&
        cx - halfW < ex.x + ex.w + padX &&
        bottom > ex.y - padY &&
        top < ex.y + ex.h + padY
    );
  const center = width * 0.5;
  if (!hitsAny(center)) return center;
  const overlapping = exclusions.filter((ex) => bottom > ex.y - padY && top < ex.y + ex.h + padY);
  const minLeft = Math.min(...overlapping.map((ex) => ex.x));
  const leftCx = minLeft - 10 - halfW;
  if (leftCx - halfW >= 14 && !hitsAny(leftCx)) return leftCx;
  const maxRight = Math.max(...overlapping.map((ex) => ex.x + ex.w));
  const rightCx = maxRight + 10 + halfW;
  if (rightCx + halfW <= width - 14 && !hitsAny(rightCx)) return rightCx;
  return null;
}

/** Draws subtle horizontal depth grid lines and meter labels scrolling vertically with `cameraDepth`. */
export function drawDepthMarkers(
  deps: LayerDeps,
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cameraDepth: number,
  pxPerMeter: number,
  diver: DiverSpecies | null = 'whale',
  exclusions: readonly { x: number; y: number; w: number; h: number }[] = []
): void {
  const markers = depthMarkerLabels(diver);

  ctx.save();
  ctx.font = '600 12.5px "Outfit", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  const margin = Math.min(240, width * 0.16);
  if (!deps.cachedZoneLineGrad || deps.cachedZoneLineWidth !== width) {
    const lineGrad = ctx.createLinearGradient(margin, 0, width - margin, 0);
    lineGrad.addColorStop(0, 'rgba(176, 224, 255, 0)');
    lineGrad.addColorStop(0.2, 'rgba(176, 224, 255, 0.18)');
    lineGrad.addColorStop(0.8, 'rgba(176, 224, 255, 0.18)');
    lineGrad.addColorStop(1, 'rgba(176, 224, 255, 0)');
    deps.cachedZoneLineGrad = lineGrad;
    deps.cachedZoneLineWidth = width;
  }
  const lineGrad = deps.cachedZoneLineGrad;

  for (const m of markers) {
    const y = deps.depthToY(m.depth, cameraDepth, pxPerMeter);
    if (y < -20 || y > height + 20) continue;
    ctx.strokeStyle = lineGrad;
    ctx.setLineDash([5, 8]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(margin, y);
    ctx.lineTo(width - margin, y);
    ctx.stroke();
    ctx.setLineDash([]);

    const labelX = exclusions.length > 0 ? depthMarkerLabelX(width, y, ctx.measureText(m.label).width, exclusions) : width * 0.5;
    if (labelX !== null) {
      ctx.fillStyle = 'rgba(186, 232, 255, 0.44)';
      ctx.fillText(m.label, labelX, y - 6);
    }
  }
  ctx.restore();
}

/** Draws parallax organic marine-snow flecks (and deep bioluminescent bokeh) drifting through the water column. */
export function drawMarineSnow(
  deps: LayerDeps,
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  surfaceY: number,
  time: number
): void {
  const deepFactor = Math.min(1, Math.max(0, (cameraDepth - 220) / 700));
  const thermY = deps.depthToY(THERMOCLINE_CENTER_DEPTH_M, cameraDepth, pxPerMeter);
  const parallaxX = [0.22, 0.52, 0.92] as const;
  const parallaxY = [0.24, 0.48, 0.82] as const;

  ctx.save();
  for (const p of deps.marineSnow) {
    const speedX = parallaxX[p.plane];
    const speedY = parallaxY[p.plane];
    const sway = (p.plane + 1) * 6;
    const scrollY = (p.y * height * 2 - cameraDepth * pxPerMeter * speedY) % height;
    const py = (scrollY + height) % height;
    if (py < surfaceY + 6) continue;

    // Sideways current shear as sinking marine snow crosses the 200–260 m halocline
    const shearT = Math.min(1, Math.max(0, (py - (thermY - 35)) / 70));
    const shearDrift = shearT * (time * (14 + p.plane * 5) + Math.sin(time * 0.7 + p.phase) * 12);
    const px =
      (((p.x * width - cameraX * speedX + shearDrift + Math.sin(time * (0.35 + p.plane * 0.15) + p.phase) * sway) % width) + width) %
      width;

    if (p.glow && deepFactor > 0.12) {
      const pulse = 0.42 + 0.58 * Math.sin(time * 2.2 + p.phase);
      const a = p.alpha * deepFactor * pulse;
      // Soft bokeh halo (fast radial approximation without shadowBlur overhead)
      ctx.fillStyle = `hsla(${p.hue}, 100%, 68%, ${a * 0.24})`;
      ctx.beginPath();
      ctx.arc(px, py, p.r * 3.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `hsla(${p.hue}, 100%, 78%, ${a})`;
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(204, 238, 255, ${p.alpha * (p.plane === 0 ? 0.32 : 0.46)})`;
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Renders the 2.5D undulating refractive "glass lens" optical shimmer across the 200–260 m thermocline/halocline. */
export function drawThermoclineBand(
  deps: LayerDeps,
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number
): void {
  const topY = deps.depthToY(THERMOCLINE_CENTER_DEPTH_M - THERMOCLINE_HALF_BAND_M, cameraDepth, pxPerMeter);
  const botY = deps.depthToY(THERMOCLINE_CENTER_DEPTH_M + THERMOCLINE_HALF_BAND_M, cameraDepth, pxPerMeter);
  if (botY < -20 || topY > height + 20) return;

  const midY = (topY + botY) * 0.5;
  const bandH = Math.max(24, botY - topY);
  const xrayFade = Math.max(0.25, 1 - 0.65 * deps.xrayAlpha);

  ctx.save();
  ctx.globalAlpha *= xrayFade;
  const qBandH = Math.max(24, Math.round(bandH / 8) * 8);
  ctx.translate(0, topY);
  const grad = deps.getCachedGradient(`thermocline_band_${qBandH}`, () => {
    const g = ctx.createLinearGradient(0, 0, 0, qBandH);
    g.addColorStop(0, 'rgba(56, 232, 255, 0)');
    g.addColorStop(0.45, 'rgba(92, 225, 255, 0.11)');
    g.addColorStop(0.55, 'rgba(129, 140, 248, 0.12)');
    g.addColorStop(1, 'rgba(129, 140, 248, 0)');
    return g;
  });
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, bandH);
  ctx.translate(0, -topY);

  // Subtle schlieren-like undulating glass-lens caustic ribbons & prismatic top/bottom edges
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const lensSpan = width + 240;
  const lensCount = width <= 640 ? 5 : 8;
  for (let i = 0; i < lensCount; i++) {
    const lx =
      ((((i * 195 + time * 16 - cameraX * 0.62) % lensSpan) + lensSpan) % lensSpan) - 120;
    const ly = midY + Math.sin(time * 1.15 + i * 1.7) * (bandH * 0.18);
    const lw = 56 + (i % 3) * 28;
    const lh = 4.2 + (i % 2) * 2.2;
    const pulse = 0.08 + 0.08 * Math.sin(time * 2.2 + i * 1.3);
    ctx.fillStyle = `rgba(165, 243, 252, ${pulse.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(lx, ly, lw, lh, Math.sin(time * 0.8 + i) * 0.03, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(165, 180, 252, ${(pulse * 0.72).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(lx + 8, ly + 3.2, lw * 0.82, lh * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 3 parallaxed density-shear filaments with faint cyan/indigo chromatic highlights
  const shearPlanes: ReadonlyArray<{ dy: number; parallax: number; stroke: string; lw: number }> = [
    { dy: -bandH * 0.18, parallax: 0.4, stroke: 'rgba(125, 211, 252, 0.22)', lw: 1.1 },
    { dy: 0, parallax: 0.7, stroke: 'rgba(186, 246, 255, 0.26)', lw: 1.35 },
    { dy: bandH * 0.18, parallax: 1.0, stroke: 'rgba(165, 180, 252, 0.20)', lw: 1.15 },
  ];
  for (let layer = 0; layer < shearPlanes.length; layer++) {
    const sp = shearPlanes[layer]!;
    const yBase = midY + sp.dy;
    ctx.strokeStyle = sp.stroke;
    ctx.lineWidth = sp.lw;
    ctx.beginPath();
    const step = 32;
    for (let x = 0; x <= width + step; x += step) {
      const wave =
        Math.sin((x + cameraX * sp.parallax) * 0.011 + time * 1.1 + layer * 2.1) * 4.5 +
        Math.cos((x + cameraX * (sp.parallax * 0.55)) * 0.023 - time * 0.7) * 2.0;
      if (x === 0) ctx.moveTo(x, yBase + wave);
      else ctx.lineTo(x, yBase + wave);
    }
    ctx.stroke();
  }

  ctx.font = '600 10.5px "Space Grotesk", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(165, 232, 255, 0.52)';
  ctx.textAlign = 'right';
  ctx.fillText('Thermocline / Halocline • -1.3°C → +0.7°C', width - 24, midY - 10);
  ctx.restore();
}

/** Renders expanding 2.5D foreshortened echolocation wavefront ellipses and golden Sperm Whale coda dialect rings. */
export function drawSonarWaves(
  deps: LayerDeps,
  ctx: CanvasRenderingContext2D,
  sonarWaves: readonly SonarWave[],
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number
): void {
  const thermY = deps.depthToY(THERMOCLINE_CENTER_DEPTH_M, cameraDepth, pxPerMeter);
  ctx.save();
  for (const w of sonarWaves) {
    const wx = w.x - cameraX;
    const wy = deps.depthToY(w.depth, cameraDepth, pxPerMeter);
    const alpha = Math.max(0, 1 - w.radius / w.maxRadius);
    const span = w.isCoda ? 0.62 : 0.52;
    const { rx, ry } = computeSonarRingRadii(w.radius, span);
    const cx = wx + Math.cos(w.angle) * w.radius;
    const cy = wy + Math.sin(w.angle) * w.radius;

    if (w.isCoda) {
      ctx.strokeStyle = `rgba(251, 191, 36, ${alpha * 0.28})`;
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, w.angle, -Math.PI * 0.54, Math.PI * 0.54);
      ctx.stroke();
    }

    // Bright front arc of the 3D foreshortened acoustic wavefront
    ctx.strokeStyle = w.isCoda
      ? `rgba(251, 191, 36, ${alpha * 0.88})`
      : w.isBuzz
        ? `rgba(255, 209, 102, ${alpha * 0.85})`
        : `rgba(56, 232, 255, ${alpha * 0.72})`;
    ctx.lineWidth = w.isCoda ? 3.5 : w.isBuzz ? 2.8 : 2.3;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, w.angle, -Math.PI * 0.54, Math.PI * 0.54);
    ctx.stroke();

    // Subtle back arc for volumetric 3D beam cylinder depth
    ctx.strokeStyle = w.isCoda
      ? `rgba(251, 191, 36, ${alpha * 0.22})`
      : w.isBuzz
        ? `rgba(255, 209, 102, ${alpha * 0.22})`
        : `rgba(56, 189, 248, ${alpha * 0.22})`;
    ctx.lineWidth = Math.max(0.9, (w.isCoda ? 2.2 : 1.4) * (1 - w.radius / (w.maxRadius * 1.6)));
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, w.angle, Math.PI * 0.54, Math.PI * 1.46);
    ctx.stroke();

    // Subtle Snell's-Law acoustic refraction shimmer where sonar crosses the 230 m thermocline
    if (!w.isCoda && Math.abs(wy - thermY) < w.radius) {
      const refractDir = wy < thermY ? 1 : -1;
      const bend = refractDir * 0.11;
      ctx.strokeStyle = `rgba(165, 180, 252, ${alpha * 0.42})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(
        cx,
        cy + refractDir * 4,
        rx * 1.03,
        ry * 1.03,
        w.angle + bend,
        -Math.PI * 0.44,
        Math.PI * 0.44
      );
      ctx.stroke();
    }

    if (w.isCoda && w.radius > 10) {
      ctx.strokeStyle = `rgba(254, 243, 199, ${alpha * 0.94})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(1, rx - 1.5), Math.max(2, ry - 2), w.angle, -Math.PI * 0.44, Math.PI * 0.44);
      ctx.stroke();
    }
  }
  ctx.restore();
}
