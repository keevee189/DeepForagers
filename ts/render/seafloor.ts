/**
 * @fileoverview Continental-slope and volcanic-rift seafloor layer extracted from `OceanRenderer`.
 */

import { computeBathymetryBaseDepthAtX, computeSeafloorRidgeOffsetPx } from '../data.js';
import type { BathymetryNode } from '../types.js';
import type { LayerDeps } from './layerDeps.js';

/** Renders the contiguous continental-slope seabed (or volcanic rift floor) with anchored sponges and brittle stars. */
export function drawSeafloor(
  deps: LayerDeps,
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  seafloorDepth: number,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number,
  isHydrothermal = false,
  bathymetry?: readonly BathymetryNode[] | null
): void {
  const floorYAt = (worldX: number): number => {
    const localBaseDepth = computeBathymetryBaseDepthAtX(bathymetry, seafloorDepth, worldX);
    return deps.depthToY(localBaseDepth, cameraDepth, pxPerMeter);
  };

  // Sample across viewport to find highest (shallowest) visible crest before culling
  let minFloorY = Infinity;
  for (let sx = 0; sx <= width + 24; sx += 96) {
    const y = floorYAt(cameraX + sx);
    if (y < minFloorY) minFloorY = y;
  }
  if (minFloorY > height + 40) return;

  const floorY = floorYAt(cameraX + width * 0.5);

  ctx.save();

  // ---- LAYER 1: Far Background Canyon Ridge (0.55x parallax, atmospheric depth haze) ----
  const farCameraX = cameraX * 0.55;
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let sx = 0; sx <= width + 32; sx += 32) {
    const fx = farCameraX + sx;
    const farWave =
      Math.sin(fx * 0.0042 + 1.1) * 18 +
      Math.cos(fx * 0.0095 - 0.6) * 9;
    const fy = floorYAt(cameraX + sx) - 24 + farWave;
    ctx.lineTo(sx, fy);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fillStyle = isHydrothermal ? 'rgba(20, 15, 26, 0.72)' : 'rgba(13, 24, 44, 0.72)';
  ctx.fill();

  // Soft hazy rim on the far ridge
  ctx.strokeStyle = isHydrothermal ? 'rgba(249, 115, 22, 0.12)' : 'rgba(125, 185, 232, 0.14)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let sx = 0; sx <= width + 32; sx += 32) {
    const fx = farCameraX + sx;
    const farWave = Math.sin(fx * 0.0042 + 1.1) * 18 + Math.cos(fx * 0.0095 - 0.6) * 9;
    const fy = floorYAt(cameraX + sx) - 24 + farWave;
    if (sx === 0) ctx.moveTo(sx, fy);
    else ctx.lineTo(sx, fy);
  }
  ctx.stroke();

  // ---- LAYER 2: Main Hero Seabed (1.0x parallax; exact physics contour untouched) ----
  const traceMainFloor = (offsetY = 0): void => {
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let sx = 0; sx <= width + 24; sx += 24) {
      const worldX = cameraX + sx;
      const ridge = computeSeafloorRidgeOffsetPx(worldX);
      ctx.lineTo(sx, floorYAt(worldX) + ridge + offsetY);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
  };

  traceMainFloor(0);

  const gradTopY = Math.min(minFloorY, floorY) - 18;
  const gradH = Math.max(140, Math.round((Math.max(gradTopY + 140, height) - gradTopY) / 16) * 16);
  ctx.save();
  ctx.translate(0, gradTopY);
  const bedGrad = deps.getCachedGradient(`seafloor_bed_25d_${isHydrothermal ? 'hydro' : 'std'}_${gradH}`, () => {
    const g = ctx.createLinearGradient(0, 0, 0, gradH);
    if (isHydrothermal) {
      g.addColorStop(0, '#261d2c');
      g.addColorStop(0.28, '#16111c');
      g.addColorStop(1, '#060509');
    } else {
      g.addColorStop(0, '#233654');
      g.addColorStop(0.26, '#152238');
      g.addColorStop(0.65, '#0d1626');
      g.addColorStop(1, '#060b14');
    }
    return g;
  });
  ctx.fillStyle = bedGrad;
  ctx.fill();
  ctx.restore();

  // Perspective-foreshortened bathymetric contour ripples & sediment bands receding down the slope
  ctx.save();
  traceMainFloor(0);
  ctx.clip();
  const contourOffsets = [10, 26, 48, 78, 118] as const;
  for (let cIdx = 0; cIdx < contourOffsets.length; cIdx++) {
    const dy = contourOffsets[cIdx]!;
    const alpha = Math.max(0.04, 0.16 - cIdx * 0.025);
    ctx.strokeStyle = isHydrothermal
      ? `rgba(251, 146, 60, ${(alpha * 0.85).toFixed(3)})`
      : `rgba(148, 205, 245, ${alpha.toFixed(3)})`;
    ctx.lineWidth = cIdx < 2 ? 1.2 : 1.0;
    ctx.beginPath();
    for (let sx = 0; sx <= width + 24; sx += 24) {
      const worldX = cameraX + sx;
      const ridge = computeSeafloorRidgeOffsetPx(worldX);
      const ripple = Math.sin(worldX * (0.018 - cIdx * 0.002) + cIdx * 1.9) * (3.2 + cIdx * 1.1);
      const y = floorYAt(worldX) + ridge + dy + ripple;
      if (sx === 0) ctx.moveTo(sx, y);
      else ctx.lineTo(sx, y);
    }
    ctx.stroke();
  }

  // Subtle cross-slope sediment texture ticks (organic micro-contours, never a rigid wireframe)
  const pebbleSpacing = 88;
  const pFirst = Math.floor((cameraX - 40) / pebbleSpacing);
  const pLast = Math.ceil((cameraX + width + 40) / pebbleSpacing);
  for (let p = pFirst; p <= pLast; p++) {
    const h1 = Math.abs(Math.sin(p * 37.13) * 43758.5453) % 1;
    const h2 = Math.abs(Math.sin(p * 91.77) * 43758.5453) % 1;
    const wx = p * pebbleSpacing + (h1 - 0.5) * 46;
    const sx = wx - cameraX;
    const baseSy = floorYAt(wx) + computeSeafloorRidgeOffsetPx(wx);
    const sy = baseSy + 14 + h2 * 72;
    if (sy > height + 10 || sy < -20) continue;

    const rx = 5 + h1 * 10;
    const ry = 2.4 + h2 * 4.2;
    // Soft underside shadow + faceted sunlit/ambient top rim (glacial dropstone)
    ctx.fillStyle = 'rgba(4, 8, 16, 0.45)';
    ctx.beginPath();
    ctx.ellipse(sx + 2, sy + ry * 0.7, rx * 1.1, ry * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isHydrothermal ? '#2a2130' : h1 > 0.5 ? '#263a57' : '#1d2d45';
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, (h2 - 0.5) * 0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isHydrothermal ? 'rgba(251, 146, 60, 0.22)' : 'rgba(176, 220, 250, 0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(sx, sy - 0.5, rx * 0.85, ry * 0.72, (h2 - 0.5) * 0.25, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
  ctx.restore();

  // Soft benthic nepheloid silt haze & pale rim light along shelf sediment crest
  ctx.strokeStyle = isHydrothermal ? 'rgba(251, 146, 60, 0.30)' : 'rgba(156, 210, 245, 0.30)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let sx = 0; sx <= width + 24; sx += 24) {
    const worldX = cameraX + sx;
    const ridge = computeSeafloorRidgeOffsetPx(worldX);
    const y = floorYAt(worldX) + ridge;
    if (sx === 0) ctx.moveTo(sx, y);
    else ctx.lineTo(sx, y);
  }
  ctx.stroke();

  if (isHydrothermal) {
    // Subtle geothermal orange fissures on basalt rift floor
    ctx.strokeStyle = `rgba(249, 115, 22, ${0.28 + 0.14 * Math.sin(time * 2.2)})`;
    ctx.lineWidth = 1.6;
    for (let f = -2; f <= 2; f++) {
      const fx = width * 0.5 + f * 115;
      ctx.beginPath();
      ctx.moveTo(fx - 26, floorY + 26 + (f % 2) * 8);
      ctx.lineTo(fx, floorY + 14);
      ctx.lineTo(fx + 22, floorY + 24);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // ---- 2.5D Benthic Garden: Sponges, Sea Pens, Soft Corals, Anemones & Brittle Stars ----
  const spacing = 145;
  const firstTile = Math.floor((cameraX - 80) / spacing);
  const lastTile = Math.ceil((cameraX + width + 80) / spacing);
  for (let tile = firstTile; tile <= lastTile; tile++) {
    const h1 = Math.abs(Math.sin(tile * 41.3 + 1.7) * 43758.5453) % 1;
    const h2 = Math.abs(Math.sin(tile * 83.9 + 5.2) * 43758.5453) % 1;
    const worldX = tile * spacing + (h1 - 0.5) * 64;
    const sx = worldX - cameraX;
    const ridge = computeSeafloorRidgeOffsetPx(worldX);
    // Slight slope offset so organisms sit across the 3D shelf, not on a single flat line
    const slopeY = 4 + h2 * 18;
    const sy = floorYAt(worldX) + ridge + slopeY;
    if (sy < -40 || sy > height + 26) continue;

    const kind = Math.abs(tile) % 5;
    const depthScale = 0.84 + h2 * 0.28; // slightly larger lower/closer on the slope

    // Soft contact shadow grounding each organism to the sediment
    ctx.fillStyle = 'rgba(4, 8, 16, 0.42)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 1.5, 9 * depthScale, 3 * depthScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (kind === 0) {
      // 3D Cylindrical Glass Sponge Chimney with glowing osculum rim
      const h = (24 + h1 * 16) * depthScale;
      const w = 6.2 * depthScale;
      const spGrad = ctx.createLinearGradient(sx - w, sy, sx + w, sy);
      spGrad.addColorStop(0, 'rgba(100, 175, 225, 0.22)');
      spGrad.addColorStop(0.42, 'rgba(210, 244, 255, 0.44)');
      spGrad.addColorStop(1, 'rgba(72, 138, 192, 0.20)');
      ctx.fillStyle = spGrad;
      ctx.strokeStyle = 'rgba(148, 224, 255, 0.58)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(sx - w, sy);
      ctx.quadraticCurveTo(sx - w * 1.4, sy - h * 0.55, sx - w * 0.78, sy - h);
      ctx.lineTo(sx + w * 0.78, sy - h);
      ctx.quadraticCurveTo(sx + w * 1.4, sy - h * 0.55, sx + w, sy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Top osculum opening
      ctx.fillStyle = 'rgba(15, 35, 58, 0.55)';
      ctx.beginPath();
      ctx.ellipse(sx, sy - h, w * 0.78, 2.3 * depthScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (kind === 1) {
      // Swaying Deep-Sea Sea Pen (gentle current motion)
      const sway = Math.sin(time * 1.4 + tile) * 4.5;
      const h = (26 + h1 * 12) * depthScale;
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.78)';
      ctx.lineWidth = 1.8 * depthScale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + sway * 0.5, sy - h * 0.5, sx + sway, sy - h);
      ctx.stroke();
      // Delicate lateral polyp plumes
      ctx.strokeStyle = 'rgba(254, 215, 170, 0.62)';
      ctx.lineWidth = 1.2 * depthScale;
      for (let b = 2; b <= 6; b++) {
        const u = b / 7;
        const bx = sx + sway * u * u;
        const by = sy - h * u;
        const span = (1 - Math.abs(u - 0.6) * 1.4) * 7.5 * depthScale;
        ctx.beginPath();
        ctx.moveTo(bx - span, by - 2);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx + span, by - 2);
        ctx.stroke();
      }
    } else if (kind === 2) {
      // Branching Deep-Sea Soft Coral / Gorgonian Fan
      const sway = Math.sin(time * 1.15 + tile * 1.7) * 3.5;
      const h = (22 + h1 * 11) * depthScale;
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.68)';
      ctx.lineWidth = 1.7 * depthScale;
      ctx.lineCap = 'round';
      for (const dir of [-1, 0, 1]) {
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(
          sx + dir * 6 * depthScale + sway * 0.4,
          sy - h * 0.55,
          sx + dir * 13 * depthScale + sway,
          sy - h * (dir === 0 ? 1.05 : 0.85)
        );
        ctx.stroke();
      }
    } else if (kind === 3) {
      // Sculpted Deep-Sea Anemone (fleshy stalk + pulsing tentacles)
      const pulse = Math.sin(time * 2.1 + tile) * 1.4;
      const r = 6.5 * depthScale;
      ctx.fillStyle = 'rgba(190, 90, 130, 0.65)';
      ctx.beginPath();
      ctx.ellipse(sx, sy - 3 * depthScale, r * 0.85, 4.2 * depthScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(253, 186, 204, 0.78)';
      ctx.lineWidth = 1.5 * depthScale;
      for (let a = 0; a < 7; a++) {
        const ang = -Math.PI + (a / 6) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(sx + Math.cos(ang) * r * 0.4, sy - 4 * depthScale);
        ctx.lineTo(sx + Math.cos(ang) * (r * 1.65 + pulse), sy - 5 * depthScale + Math.sin(ang) * (6.5 * depthScale));
        ctx.stroke();
      }
    } else {
      // 5-Armed Brittle Star hugging the sediment slope
      const pulse = Math.sin(time * 1.9 + tile) * 1.1;
      ctx.strokeStyle = 'rgba(253, 164, 175, 0.72)';
      ctx.lineWidth = 1.8 * depthScale;
      ctx.lineCap = 'round';
      for (let a = 0; a < 5; a++) {
        const ang = -Math.PI + (a / 4) * Math.PI;
        const len = (10 + pulse) * depthScale;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(
          sx + Math.cos(ang) * len * 0.5,
          sy + Math.sin(ang) * len * 0.25 - 1.5,
          sx + Math.cos(ang) * len,
          sy + Math.sin(ang) * len * 0.45
        );
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(254, 205, 211, 0.82)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 2.8 * depthScale, 1.8 * depthScale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- LAYER 3: Foreground Silhouette Shelf Lip (1.22x parallax near bottom edge) ----
  if (minFloorY < height - 55) {
    const fgCameraX = cameraX * 1.22;
    ctx.fillStyle = 'rgba(4, 8, 16, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let sx = 0; sx <= width + 32; sx += 32) {
      const fx = fgCameraX + sx;
      const swell = Math.sin(fx * 0.007 + 2.4) * 14 + Math.cos(fx * 0.015) * 6;
      const fy = Math.max(height - 36, floorYAt(cameraX + sx) + 88) + swell;
      ctx.lineTo(sx, fy);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}
