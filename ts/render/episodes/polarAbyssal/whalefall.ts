import {
  EpisodeRenderContext,
  drawDottedCalloutLeader,
} from "../../episodesShared.js";
import {
  computeEpisodeActorDepth,
  drawDorsalCaustics,
} from "../../depth25d.js";
import { computeTurbulentPlumePuffs } from "../../../episodePhysics.js";
import type {
  HoveredTarget,
  WhaleFallState,
} from "../../../types.js";
import { drawPodCompanion } from "./shared.js";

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
      const surfaceY = rctx.depthToY(0, cameraDepth, pxPerMeter);
      const companions = [
        { dx: -156 - sep * 200, dy: 42 - sep * 52, scale: 0.72, phase: 0.0, tilt: -0.07 - sep * 0.14 },
        { dx: 158 + sep * 210, dy: 38 - sep * 44, scale: 0.74, phase: 1.8, tilt: -0.05 - sep * 0.12 },
        { dx: -228 - sep * 175, dy: -26 - sep * 38, scale: 0.64, phase: 3.1, tilt: 0.02 - sep * 0.1 },
      ];
      for (let idx = 0; idx < companions.length; idx++) {
        const mate = companions[idx]!;
        const cDepth = computeEpisodeActorDepth('whalefall', idx, 44, 'support');
        const mx = baseScreenX + mate.dx;
        const my = carcassY + mate.dy + Math.sin(time * 1.8 + mate.phase) * 3.5;
        // Surface wake rings & gentle blow mist for flanking pod companions near the surface
        if (ep.carcassDepth < 24 && surfaceY > -30) {
          const ringU = (time * 0.45 + mate.phase * 0.3) % 1;
          ctx.strokeStyle = `rgba(210, 244, 255, ${((1 - ringU) * 0.34 * podAlpha * cDepth.alpha).toFixed(3)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(mx + 42 * mate.scale * cDepth.scale, surfaceY + 2, 14 + ringU * 38, 3 + ringU * 6, 0, 0, Math.PI * 2);
          ctx.stroke();
          // Subtle blow mist puff
          const mistPulse = Math.max(0, Math.sin(time * 1.2 + mate.phase));
          if (mistPulse > 0.65) {
            const mp = (mistPulse - 0.65) / 0.35;
            ctx.fillStyle = `rgba(224, 247, 255, ${(0.28 * mp * podAlpha * cDepth.alpha).toFixed(3)})`;
            ctx.beginPath();
            ctx.ellipse(mx + 52 * mate.scale * cDepth.scale, surfaceY - 12 * mp, 6 + mp * 8, 10 + mp * 12, 0.35, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        drawPodCompanion(
          ctx,
          mx,
          my,
          mate.scale * cDepth.scale,
          time + mate.phase,
          podAlpha * cDepth.alpha,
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
    if (ep.carcassDepth < 65) {
      const causticA = Math.max(0, 1 - ep.carcassDepth / 65) * 0.32;
      if (causticA > 0.02) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(14, -6, 98, 28, 0, 0, Math.PI * 2);
        ctx.clip();
        drawDorsalCaustics(ctx, time, -84, 112, -34, 8, causticA, 2.2);
        ctx.restore();
      }
    }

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

    // Ch 2 mobile-scavenger physics: latched hagfish/isopods with bite-tug recoil, tissue flecks & benthic shark-tail silt
    if (ep.chapter === 1 && ep.fleshAlpha > 0.12) {
      const scvAlpha = Math.min(1, ep.fleshAlpha * 1.35);
      // Benthic silt puffs stirred off the abyssal floor by sleeper-shark tail beats
      const siltPuffs = computeTurbulentPlumePuffs(
        (st) => {
          const sx = baseScreenX + Math.sin(st * 0.75) * 165;
          return {
            x: sx,
            y: floorY - 3,
            vx: Math.cos(st * 0.75) * 18,
            vy: -9,
            baseRadius: 10,
            intensity: 0.55 * scvAlpha,
          };
        },
        time,
        14,
        14,
        2.6
      );
      ctx.save();
      for (const p of siltPuffs) {
        ctx.fillStyle = `rgba(148, 134, 118, ${(0.28 * p.alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.radius * 1.35, p.radius * 0.72, p.rotation, 0, Math.PI * 2);
        ctx.fill();
      }

      // Latched hagfish wriggling with rhythmic bite-tug recoil + detached tissue flecks
      const latchPts = [
        { dx: -52, dy: -16, side: -1 },
        { dx: 18, dy: -22, side: 1 },
        { dx: 74, dy: -12, side: 1 },
      ];
      for (let i = 0; i < latchPts.length; i++) {
        const lp = latchPts[i]!;
        const tug = Math.sin(time * 5.2 + i * 2.1);
        const hx = baseScreenX + lp.dx;
        const hy = restY - 6 + lp.dy;
        ctx.strokeStyle = `rgba(219, 146, 162, ${(0.88 * scvAlpha).toFixed(3)})`;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.bezierCurveTo(
          hx + lp.side * 14,
          hy - 10 + tug * 7,
          hx + lp.side * 28,
          hy - 4 - tug * 8,
          hx + lp.side * 42,
          hy - 12 + tug * 6
        );
        ctx.stroke();

        // Detached tissue flecks drifting from the bite site
        ctx.fillStyle = `rgba(244, 162, 152, ${(0.65 * scvAlpha).toFixed(3)})`;
        for (let f = 0; f < 3; f++) {
          const fp = (time * 0.65 + i * 0.27 + f * 0.33) % 1;
          ctx.beginPath();
          ctx.arc(hx + lp.side * fp * 22 + Math.sin(time * 3 + f) * 4, hy - fp * 26, 1.5 * (1 - fp * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Two latched giant deep-sea isopods gripping the carcass flank
      for (const ixOff of [-22, 46]) {
        const ix = baseScreenX + ixOff;
        const iy = restY - 4 + Math.sin(time * 3.5 + ixOff) * 1.2;
        ctx.fillStyle = `rgba(214, 198, 178, ${(0.9 * scvAlpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(ix, iy, 7.5, 4.2, 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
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

  const badgeY = ep.chapter === 0 ? Math.max(92, carcassY - 160) : Math.max(92, floorY - 216);
  const badgeText =
    ep.chapter === 0
      ? `🐋 ${ep.timeLapseLabel}`
      : `🦴 TIME-LAPSE • ${ep.timeLapseLabel} • ${ep.biomassRemainingPct}% Biomass`;
  ctx.font = '700 13px "Outfit", "Plus Jakarta Sans", sans-serif';
  const boxW = ctx.measureText(badgeText).width + 26;
  const boxX = baseScreenX + 136;
  const targetY = ep.chapter === 0 ? carcassY - 12 : floorY - 26;
  drawDottedCalloutLeader(
    ctx,
    boxX,
    badgeY,
    baseScreenX + 24,
    targetY,
    ep.chapter === 3 ? 'rgba(253, 224, 71, 0.82)' : 'rgba(244, 114, 182, 0.82)',
    ep.chapter === 3 ? '#fde047' : '#f472b6'
  );
  ctx.fillStyle = 'rgba(10, 10, 24, 0.94)';
  ctx.strokeStyle = ep.chapter === 3 ? 'rgba(253, 224, 71, 0.88)' : 'rgba(244, 114, 182, 0.85)';
  ctx.lineWidth = 1.5;
  rctx.roundRect(ctx, boxX, badgeY - 16, boxW, 32, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ep.chapter === 3 ? '#fef9c3' : '#fdf2f8';
  ctx.textAlign = 'left';
  ctx.fillText(badgeText, boxX + 13, badgeY + 4.5);

  ctx.restore();
}
