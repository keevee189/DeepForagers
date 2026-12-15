import {
  EpisodeRenderContext,
  drawDottedCalloutLeader,
} from "../../episodesShared.js";
import { computeEpisodeActorDepth } from "../../depth25d.js";
import {
  computeTurbulentPlumePuffs,
  computeWakeTrailPoints,
} from "../../../episodePhysics.js";
import type {
  BrinicleState,
  HoveredTarget,
} from "../../../types.js";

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

  // Tier B benthic sea stars on deterministic 2.5D planes (shaded 5-arm body + central disc)
  {
    const starOffsets = [-115, -62, 68, 128];
    for (let si = 0; si < starOffsets.length; si++) {
      const baseOff = starOffsets[si]!;
      const side = Math.sign(baseOff);
      const distFromCenter = Math.abs(baseOff);
      const webR = ep.touchedDown ? ep.webRadiusPx : 0;
      const frozen = webR >= distFromCenter - 4;
      const approach = webR > 4 ? Math.min(1, Math.max(0, 1 - (distFromCenter - webR) / 72)) : 0;
      const crawlOut = approach * 16;
      const depth = computeEpisodeActorDepth('brinicle', si, 14, 'support');
      const sx = cx + baseOff + side * crawlOut;
      const sy = floorY + 2 + (si % 2) * 3;
      const freezeDamp = Math.max(0, Math.min(1, (distFromCenter - 4 - webR) / 14));
      const curl = Math.sin(time * 4.2 + si) * 0.25 * approach * freezeDamp;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(depth.scale, depth.scale);
      ctx.globalAlpha = depth.alpha;
      ctx.strokeStyle = frozen ? 'rgba(204, 248, 255, 0.90)' : '#fb7185';
      ctx.lineWidth = 3.0;
      ctx.lineCap = 'round';
      for (let arm = 0; arm < 5; arm++) {
        const a = (arm / 5) * Math.PI * 2 + curl;
        const armLen = 8.5 * (1 - approach * 0.16);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * armLen, Math.sin(a) * armLen * 0.48 - approach * 2.5);
        ctx.stroke();
      }
      ctx.fillStyle = frozen ? '#e0f2fe' : '#fecdd3';
      ctx.beginPath();
      ctx.ellipse(0, -0.5, 2.6, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Swirling descending dense-brine filaments split back/front around the ice chimney
  const brineEndY = ep.touchedDown ? floorY + 4 : Math.min(floorY, tipY + 24);
  const brineFilaments = computeTurbulentPlumePuffs(
    (st) => ({
      x: cx + Math.sin(st * 4.4) * 5,
      y: ceilY + 8,
      vx: Math.cos(st * 3.1) * 4,
      vy: Math.max(26, (brineEndY - ceilY) * 0.42),
      baseRadius: 3.5,
      intensity: 0.65,
    }),
    time,
    12,
    6,
    2.2
  );
  for (let i = 0; i < brineFilaments.length; i += 2) {
    const p = brineFilaments[i]!;
    if (p.y > brineEndY) continue;
    ctx.fillStyle = `rgba(165, 243, 252, ${(0.28 * p.alpha).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.radius * 0.7, p.radius * 1.45, p.rotation * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle Weddell seal fluke bubbles drifting beneath the sea-ice ceiling
  const sealBubbles = computeWakeTrailPoints(
    (st) => {
      const dt = time - st;
      return {
        x: cx - 120 + ((st * 28) % 240),
        y: ceilY + 14 - dt * 5 + Math.sin(st * 3) * 3,
        radius: 1.6 + dt * 1.1,
        intensity: 0.45,
      };
    },
    time,
    6,
    0.18
  );
  for (const b of sealBubbles) {
    ctx.strokeStyle = `rgba(224, 248, 255, ${(0.48 * b.alpha).toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(116, 242, 255, 0.62)';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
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

  for (let i = 1; i < brineFilaments.length; i += 2) {
    const p = brineFilaments[i]!;
    if (p.y > brineEndY) continue;
    ctx.fillStyle = `rgba(186, 246, 255, ${(0.38 * p.alpha).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.radius * 0.75, p.radius * 1.5, p.rotation * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const badgeY = Math.min(floorY - 48, Math.max(92, ceilY + colH * 0.32));
  const labelText = `${ep.brineTempC.toFixed(1)}°C Brine • ${Math.round(ep.brineSalinityPsu)} PSU`;
  ctx.font = '700 13px "Outfit", "Plus Jakarta Sans", sans-serif';
  const boxW = ctx.measureText(labelText).width + 26;
  const boxX = cx + baseW + 124;
  drawDottedCalloutLeader(
    ctx,
    boxX,
    badgeY,
    cx + baseW * 0.65,
    ceilY + colH * 0.48,
    'rgba(116, 242, 255, 0.78)',
    '#74f2ff'
  );
  ctx.fillStyle = 'rgba(5, 16, 36, 0.94)';
  ctx.strokeStyle = 'rgba(116, 242, 255, 0.82)';
  ctx.lineWidth = 1.5;
  rctx.roundRect(ctx, boxX, badgeY - 16, boxW, 32, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f0faff';
  ctx.textAlign = 'left';
  ctx.fillText(labelText, boxX + 13, badgeY + 4.5);

  ctx.restore();
}
