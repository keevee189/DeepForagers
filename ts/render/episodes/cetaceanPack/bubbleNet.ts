import {
  EpisodeRenderContext,
  beginHeroInspect,
  heroInspectFor,
  endHeroInspect,
  drawDottedCalloutLeader,
  computeBubbleNetLeadPose,
} from "../../episodesShared.js";
import {
  computeBubbleExpansionRadius,
} from "../../../episodes.js";
import {
  computeEpisodeActorDepth,
  drawDorsalCaustics,
} from "../../depth25d.js";
import { applyHeroInspect } from "../../../data.js";
import {
  computeBodyRepulsionOffset,
  computeSplashCrown,
  type RepulsorActor,
  type WaterlineCrossEvent,
} from "../../../episodePhysics.js";
import type {
  BubbleNetState,
  HoveredTarget,
} from "../../../types.js";

/**
 * Draws a distinct Humpback Whale (*Megaptera novaeangliae*) with knobby rostrum tubercles,
 * long scalloped white-underside pectoral flippers, an articulated ~80° scoop jaw with
 * ballooning accordion ventral throat pleats, pressurized baleen filtration plumes,
 * and an optional live Baleen & Tongue-Press X-Ray cutaway when `xrayAlpha > 0.05`.
 */
function drawHumpbackWhale(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angle: number,
  facing: 1 | -1,
  t: number,
  throatExpansion: number,
  jawGape: number,
  tonguePress: number,
  krillInPouch: number,
  baleenPhase: number,
  xrayAlpha: number,
  isLead: boolean
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(facing * scale, scale);

  const flukeBeat = Math.sin(t * 2.9 + (isLead ? 0 : 1.4)) * 7;
  const expand = Math.max(0, Math.min(1, throatExpansion));
  const gape = Math.max(0, Math.min(1, jawGape));
  const tongue = Math.max(0, Math.min(1, tonguePress));
  const pouchKrill = Math.max(0, Math.min(1, krillInPouch));
  const pleatBulge = expand * 36;

  // Tail fluke (notched trailing edge with bright white underside flash)
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(-78, 0);
  ctx.quadraticCurveTo(-96, -15 + flukeBeat, -108, -22 + flukeBeat);
  ctx.quadraticCurveTo(-96, -4 + flukeBeat * 0.5, -92, flukeBeat * 0.3);
  ctx.quadraticCurveTo(-96, 6 + flukeBeat * 0.5, -106, 20 + flukeBeat);
  ctx.quadraticCurveTo(-94, 14 + flukeBeat, -78, 2);
  ctx.closePath();
  ctx.fill();

  const hingeX = 14;
  const hingeY = 1;
  const jawAngle = gape * 1.28; // drops lower mandible up to ~73-80 deg open!
  const jawLen = 62;
  const lowerTipX = hingeX + Math.cos(jawAngle) * jawLen;
  const lowerTipY = hingeY + Math.sin(jawAngle) * jawLen + pleatBulge * 0.18;

  // 1. Gaping Oral Parachute Cavity & Suction Lines (drawn behind upper/lower jaws when open)
  if (gape > 0.03) {
    const mouthGrad = ctx.createLinearGradient(74, -4, hingeX - 4, lowerTipY + 6);
    mouthGrad.addColorStop(0, 'rgba(15, 23, 42, 0.94)');
    mouthGrad.addColorStop(0.55, 'rgba(12, 74, 110, 0.88)');
    mouthGrad.addColorStop(1, 'rgba(30, 41, 59, 0.95)');
    ctx.fillStyle = mouthGrad;
    ctx.beginPath();
    ctx.moveTo(75, -1);
    ctx.lineTo(hingeX - 4, hingeY + 2);
    ctx.quadraticCurveTo(hingeX + 18, lowerTipY * 0.82 + 6, lowerTipX - 3, lowerTipY - 2);
    ctx.quadraticCurveTo(68, Math.max(10, lowerTipY * 0.45), 75, -1);
    ctx.closePath();
    ctx.fill();

    // Hydrodynamic suction flow streamlines rushing into the open net
    ctx.save();
    ctx.strokeStyle = `rgba(125, 211, 252, ${(0.42 * gape).toFixed(2)})`;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 4]);
    for (const frac of [0.22, 0.5, 0.78] as const) {
      const startX = 96;
      const startY = -6 + lowerTipY * frac;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(68, startY * 0.75, 26, 2 + lowerTipY * frac * 0.35);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 2. Main Dorsal Body + Upper Rostrum
  const bodyGrad = ctx.createLinearGradient(-75, -24, 76, 28 + pleatBulge);
  bodyGrad.addColorStop(0, '#1e293b');
  bodyGrad.addColorStop(0.55, '#334155');
  bodyGrad.addColorStop(1, '#263449');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(76, -2);
  ctx.quadraticCurveTo(54, -14, 24, -16);
  ctx.quadraticCurveTo(-18, -19, -28, -23);
  ctx.quadraticCurveTo(-34, -17, -42, -14);
  ctx.quadraticCurveTo(-64, -10, -82, -1);
  // Belly curves down along inflated throat pouch to the articulated lower mandible tip
  ctx.quadraticCurveTo(-56, 11, -18, 14 + pleatBulge * 0.35);
  ctx.quadraticCurveTo(22, 24 + pleatBulge, lowerTipX, lowerTipY);
  if (gape > 0.03) {
    // Follow inner rim of dropped lower jaw back into hinge & palate
    ctx.quadraticCurveTo(hingeX + (lowerTipX - hingeX) * 0.45, hingeY + (lowerTipY - hingeY) * 0.55 - 4, hingeX, hingeY + 2);
    ctx.lineTo(76, -1);
  } else {
    ctx.quadraticCurveTo(46, 5 + pleatBulge * 0.25, 76, -1);
  }
  ctx.closePath();
  ctx.fill();

  // Articulated Lower Mandible Rim Highlight (helps separate gaping jaw cleanly)
  if (gape > 0.04) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(hingeX, hingeY + 2);
    ctx.quadraticCurveTo(
      hingeX + (lowerTipX - hingeX) * 0.52,
      hingeY + (lowerTipY - hingeY) * 0.58 - 2,
      lowerTipX,
      lowerTipY
    );
    ctx.stroke();
  }

  // Rostrum sensory tubercles (knobby bumps along upper head)
  ctx.fillStyle = '#475569';
  for (const [tx, ty] of [
    [66, -5.5],
    [55, -8.5],
    [43, -11.5],
    [31, -13],
  ] as const) {
    ctx.beginPath();
    ctx.arc(tx, ty, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expandable ventral accordion throat pleats (stretching from belly up toward lower jaw tip)
  ctx.save();
  ctx.strokeStyle =
    pleatBulge > 3 ? `rgba(125, 211, 252, ${0.48 + expand * 0.4})` : 'rgba(148, 163, 184, 0.36)';
  ctx.lineWidth = pleatBulge > 3 ? 1.5 : 1.0;
  for (let i = 0; i < 7; i++) {
    const frac = i / 6;
    const anchorTipX = lowerTipX - frac * 14;
    const anchorTipY = Math.max(4, lowerTipY - frac * 2);
    const midY = 12 + pleatBulge * (0.25 + frac * 0.72);
    ctx.beginPath();
    ctx.moveTo(anchorTipX, anchorTipY);
    ctx.quadraticCurveTo(18, midY, -16 - i * 2, 12 + i * 0.65);
    ctx.stroke();
  }
  ctx.restore();

  // Always-visible Hanging Keratin Baleen Comb when jaw gapes OR during active underwater filtration
  const isFiltering = gape <= 0.08 && baleenPhase >= 0.1 && expand > 0.06;
  if (gape > 0.08 || isFiltering) {
    ctx.save();
    ctx.strokeStyle = gape > 0.08 ? 'rgba(254, 240, 138, 0.85)' : 'rgba(253, 230, 138, 0.92)';
    ctx.lineWidth = 1.45;
    for (let b = 0; b < 14; b++) {
      const bx = 22 + b * 3.8;
      const combLen = 6 + (b < 9 ? b * 0.85 : (13 - b) * 1.1) + gape * 8;
      ctx.beginPath();
      ctx.moveTo(bx, -3.5);
      ctx.lineTo(bx - 1.5, -3.5 + combLen);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Exterior & Clear Pressurized Seawater Filtration Plumes (always visible when filtering!)
  if (isFiltering && baleenPhase < 0.94) {
    const streamStrength = Math.max(0.25, Math.sin(Math.min(1, baleenPhase) * Math.PI)) * Math.min(1, expand * 1.35);
    ctx.save();
    // Glowing mist sheath along the baleen lip
    ctx.fillStyle = `rgba(186, 230, 253, ${(0.28 * streamStrength).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(46, 8, 28, 7 + streamStrength * 6, 0.12, 0, Math.PI * 2);
    ctx.fill();

    // 7 fanning pressurized seawater jets squirting OUT between the baleen plates
    for (let j = 0; j < 7; j++) {
      const jx = 24 + j * 7.2;
      const sway = Math.sin(t * 11 + j * 1.1) * 4;
      const jetLen = 18 + streamStrength * 26 + ((j % 2) * 6);
      ctx.strokeStyle = j % 2 === 0 ? `rgba(224, 242, 254, ${(0.88 * streamStrength).toFixed(2)})` : `rgba(125, 211, 252, ${(0.82 * streamStrength).toFixed(2)})`;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 4]);
      ctx.lineDashOffset = -t * 36 - j * 4;
      ctx.beginPath();
      ctx.moveTo(jx, 2);
      ctx.quadraticCurveTo(jx + 6 + sway * 0.4, 12 + jetLen * 0.45, jx + 14 + sway, 6 + jetLen);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Live Baleen, Tongue Press & Krill Retention X-Ray Cutaway (when X-Ray mode is ON)
  if (xrayAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha = xrayAlpha;

    // 15,000-gal water cavern shrinking smoothly as tongue presses water out
    if (expand > 0.05 || pouchKrill > 0.05) {
      const cavernY = Math.max(6, 9 + pleatBulge * 0.42);
      const cavernGrad = ctx.createRadialGradient(34, cavernY, 4, 34, cavernY, 38 + pleatBulge * 0.55);
      cavernGrad.addColorStop(0, `rgba(56, 189, 248, ${(0.64 * Math.max(0.15, expand)).toFixed(2)})`);
      cavernGrad.addColorStop(1, 'rgba(14, 116, 144, 0.08)');
      ctx.fillStyle = cavernGrad;
      ctx.beginPath();
      ctx.ellipse(34, cavernY, 36, 8 + pleatBulge * 0.62, 0.05, 0, Math.PI * 2);
      ctx.fill();
    }

    // Muscular rose-pink tongue arching upward as tonguePress increases during filtration
    if (tongue > 0.04 || isFiltering) {
      const tongueLift = tongue * (14 + pleatBulge * 0.55);
      const baseSacY = 14 + pleatBulge * 0.72;
      const archY = Math.max(3, baseSacY - tongueLift);
      ctx.fillStyle = 'rgba(244, 114, 182, 0.72)';
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.9)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(6, 14 + pleatBulge * 0.35);
      ctx.quadraticCurveTo(34, archY, 64, 5 + pleatBulge * 0.15);
      ctx.quadraticCurveTo(36, baseSacY + 4, 6, 14 + pleatBulge * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Upward tongue-press force chevrons
      if (isFiltering && baleenPhase < 0.92) {
        ctx.strokeStyle = 'rgba(251, 207, 232, 0.9)';
        ctx.lineWidth = 1.5;
        for (const ax of [24, 38, 52] as const) {
          const ay = archY + 6 - ((t * 14) % 5);
          ctx.beginPath();
          ctx.moveTo(ax - 3.5, ay + 3);
          ctx.lineTo(ax, ay);
          ctx.lineTo(ax + 3.5, ay + 3);
          ctx.stroke();
        }
      }
    }

    // Golden keratin baleen comb plates inside palate
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.7;
    for (let b = 0; b < 13; b++) {
      const bx = 22 + b * 4.0;
      const len = 8 + (b < 8 ? b * 0.9 : (12 - b) * 1.1) + gape * 7;
      ctx.beginPath();
      ctx.moveTo(bx, -5);
      ctx.lineTo(bx - 1.5, -5 + len);
      ctx.stroke();
    }

    // Trapped bright orange krill plastered along inner wall of keratin baleen (water escapes, krill stay!)
    if (pouchKrill > 0.05) {
      const krillCount = Math.max(4, Math.round(pouchKrill * 26));
      ctx.fillStyle = '#fb923c';
      const swallowShift = isFiltering && baleenPhase > 0.86 ? (baleenPhase - 0.86) / 0.14 : 0;
      for (let k = 0; k < krillCount; k++) {
        let kx: number;
        let ky: number;
        if (isFiltering) {
          // Packed right against the inside edge of the baleen bristles, then sliding back to swallow!
          const slotX = 24 + ((k * 3.1) % 42);
          kx = slotX - swallowShift * 26;
          ky = 1 + (k % 3) * 2.2 + swallowShift * 5;
        } else {
          // Swirling deep inside the expanding 15,000-gal sac during the lunge
          kx = 14 + ((k * 17) % 50);
          ky = 6 + ((k * 11) % Math.max(7, 10 + pleatBulge * 0.72));
        }
        ctx.beginPath();
        ctx.ellipse(kx, ky, 2.7, 1.15, (k % 3) * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // Long, wing-like white-underside scalloped pectoral flipper (~1/3 body length)
  const finWave = Math.sin(t * 2.2) * 3;
  const finGrad = ctx.createLinearGradient(12, 8, -32, 38 + finWave);
  finGrad.addColorStop(0, '#334155');
  finGrad.addColorStop(0.45, '#e2e8f0');
  finGrad.addColorStop(1, '#f8fafc');
  ctx.fillStyle = finGrad;
  ctx.beginPath();
  ctx.moveTo(14, 7 + pleatBulge * 0.2);
  ctx.quadraticCurveTo(-4, 24 + pleatBulge * 0.25, -30, 38 + pleatBulge * 0.25 + finWave);
  ctx.quadraticCurveTo(-24, 26 + pleatBulge * 0.2, -6, 14 + pleatBulge * 0.2);
  ctx.closePath();
  ctx.fill();

  // Gentle eye shine
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(46, -4.5, 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}


/**
 * Renders Episode 5: Cooperative Humpback Whale Bubble-Net Feeding (`0–60 m`).
 * Features a 3-whale coordinated pod, depth-sorted spiral & rising Boyle's-Law
 * bubble curtain, pod mates sealing the net floor while the lead humpback surges
 * larger into the foreground with an 80° scoop jaw, engulfs the krill, submerges
 * underwater, and filters seawater out through keratin baleen.
 */
export function drawBubbleNetEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: BubbleNetState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  t: number,
  viewportWidth: number,
  xrayAlpha: number
): void {
  const anchorSx = ep.anchorX - cameraX;
  const baitballY = rctx.depthToY(ep.baitballDepthM, cameraDepth, pxPerMeter);
  const surfaceY = rctx.depthToY(0, cameraDepth, pxPerMeter);
  const leadY = rctx.depthToY(ep.leadWhaleDepthM, cameraDepth, pxPerMeter);
  const flankerY = rctx.depthToY(ep.flankerDepthM, cameraDepth, pxPerMeter);

  ctx.save();

  const isLunging = ep.chapter >= 2 && ep.lungeProgress > 0.01;
  const leadBehindBaitball = !isLunging && ep.chapter < 2 && Math.sin(ep.spiralAngleRad) < 0;
  const leadPose = computeBubbleNetLeadPose(ep, anchorSx, leadY);
  const leadRepulsor: RepulsorActor[] = [
    {
      x: leadPose.wx,
      y: leadPose.wy,
      rx: 88 * leadPose.scale,
      ry: 42 * leadPose.scale,
      angle: leadPose.angle,
      strength: 44 * leadPose.scale,
      z: 0,
    },
  ];

  // Helper to draw either the far back semicircle or near front semicircle of rising Boyle's-Law bubbles
  const drawCurtainHalf = (frontHalf: boolean): void => {
    if (ep.curtainStrength <= 0.03) return;
    const cols = 12;
    const topDepth = Math.max(0.4, ep.baitballDepthM - 6);
    const botDepth = Math.max(topDepth + 8, 52);
    for (let i = 0; i < cols; i++) {
      const baseTheta = (i / cols) * Math.PI * 2 + ep.spiralAngleRad * 0.25;
      const sinT = Math.sin(baseTheta);
      const isFront = sinT >= 0;
      if (isFront !== frontHalf) continue;

      const colX = anchorSx + Math.cos(baseTheta) * ep.spiralRadiusPx;
      const levels = 7;
      for (let lv = 0; lv < levels; lv++) {
        const risePhase = ((lv / levels + t * 0.28 + i * 0.07) % 1 + 1) % 1;
        const curDepth = botDepth - risePhase * (botDepth - topDepth);
        const by = rctx.depthToY(curDepth, cameraDepth, pxPerMeter);
        if (by < surfaceY - 4) continue;
        // Real Boyle's-Law visual expansion as each bubble climbs from 52 m toward 0 m
        const r = computeBubbleExpansionRadius(2.4, 52, curDepth);
        const alpha = ep.curtainStrength * (isFront ? 0.62 : 0.34) * (0.65 + 0.35 * (1 - risePhase));
        let bx = colX + Math.sin(t * 3 + lv + i) * 3;
        let bby = by;
        if (isLunging) {
          const defl = computeBodyRepulsionOffset(bx, bby, leadRepulsor, 1.05);
          bx += defl.dx;
          bby += defl.dy * 0.45;
        }

        ctx.fillStyle = `rgba(186, 230, 253, ${alpha.toFixed(2)})`;
        ctx.strokeStyle = `rgba(224, 242, 254, ${(alpha * 1.15).toFixed(2)})`;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.arc(bx, bby, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  };

  // Subtle vertical cylinder shimmer glow centered on the bubble net
  if (ep.curtainStrength > 0.05) {
    const cylTopY = Math.max(surfaceY, baitballY - 24);
    const cylBotY = rctx.depthToY(52, cameraDepth, pxPerMeter);
    const cylGrad = ctx.createLinearGradient(anchorSx - ep.spiralRadiusPx, 0, anchorSx + ep.spiralRadiusPx, 0);
    cylGrad.addColorStop(0, `rgba(125, 211, 252, ${(0.04 * ep.curtainStrength).toFixed(2)})`);
    cylGrad.addColorStop(0.5, `rgba(186, 230, 253, ${(0.12 * ep.curtainStrength).toFixed(2)})`);
    cylGrad.addColorStop(1, `rgba(125, 211, 252, ${(0.04 * ep.curtainStrength).toFixed(2)})`);
    ctx.fillStyle = cylGrad;
    ctx.fillRect(anchorSx - ep.spiralRadiusPx, cylTopY, ep.spiralRadiusPx * 2, Math.max(40, cylBotY - cylTopY));
  }

  // 1. Back half of Boyle's-Law spiral bubble curtain
  drawCurtainHalf(false);

  if (leadBehindBaitball) {
    // 2× X-Ray Inspect Zoom: only the lead humpback (the X-Ray hero) is magnified, not the flankers.
    const leadInspect = beginHeroInspect(ctx, rctx);
    drawHumpbackWhale(
      ctx,
      leadPose.wx,
      leadPose.wy,
      leadPose.scale,
      leadPose.angle,
      leadPose.facing,
      t,
      ep.throatExpansion,
      ep.jawGape,
      ep.tonguePress,
      ep.krillInPouch,
      ep.baleenFilterPhase,
      xrayAlpha,
      true
    );
    if (ep.leadWhaleDepthM < 65) {
      const causticA = Math.max(0, 1 - ep.leadWhaleDepthM / 65) * 0.32 * (1 - 0.74 * xrayAlpha);
      if (causticA > 0.02) {
        ctx.save();
        ctx.translate(leadPose.wx, leadPose.wy);
        ctx.rotate(leadPose.angle);
        ctx.scale(leadPose.facing * leadPose.scale, leadPose.scale);
        ctx.beginPath();
        ctx.ellipse(6, -8, 86, 22, 0, 0, Math.PI * 2);
        ctx.clip();
        drawDorsalCaustics(ctx, t, -80, 92, -32, 6, causticA, 2.2);
        ctx.restore();
      }
    }
    endHeroInspect(ctx, leadInspect);
  }

  // 2. Swirling Antarctic Krill Baitball — physically streams into the gaping scoop jaw & vanishes when engulfed!
  const remainingFraction = Math.max(0, 1 - ep.krillInPouch);
  if (remainingFraction > 0.03) {
    rctx.drawGlowSprite(
      ctx,
      anchorSx,
      baitballY,
      ep.baitballRadiusPx * 1.15,
      46,
      'krill_baitball',
      251,
      146,
      60,
      0.28 * remainingFraction
    );

    const krillCount = Math.max(2, Math.round(36 * remainingFraction));
    // Mouth entrance point in screen space so krill funnel directly into the gaping jaw
    const mouthX = leadPose.wx + Math.cos(leadPose.angle) * 52 * leadPose.scale;
    const mouthY = leadPose.wy + Math.sin(leadPose.angle) * 52 * leadPose.scale;
    const suckPull = ep.chapter === 2 && ep.jawGape > 0.1 ? Math.min(1, ep.krillInPouch * 1.25) : 0;

    ctx.fillStyle = `rgba(251, 146, 60, ${Math.min(0.95, 0.55 + remainingFraction * 0.4).toFixed(2)})`;
    for (let k = 0; k < krillCount; k++) {
      const a = k * 1.73 + t * (2.6 + (k % 3) * 0.45);
      const radFrac = ((k * 0.618) % 1) * 0.88;
      const baseKx = anchorSx + Math.cos(a) * ep.baitballRadiusPx * radFrac;
      const baseKy = baitballY + Math.sin(a * 1.3) * Math.min(28, ep.baitballRadiusPx * 0.32) * radFrac;
      const individualPull = suckPull * ((k % 4 === 0 ? 0.92 : 0.48 + ((k % 3) * 0.16)));
      let kx = baseKx + (mouthX - baseKx) * individualPull;
      let ky = baseKy + (mouthY - baseKy) * individualPull;
      if (ep.chapter < 2) {
        // Ch 1–2 bow-repulsion compresses krill ahead of the circling whale
        const rep = computeBodyRepulsionOffset(kx, ky, leadRepulsor, 1.0);
        kx += rep.dx;
        ky += rep.dy;
      }
      ctx.beginPath();
      ctx.ellipse(kx, ky, 3.2, 1.3, Math.sin(a) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Cooperative Flanking Pair (guarding the bottom of the bubble cylinder ~40–45 m on deterministic depth planes)
  const flankSpread = ep.chapter >= 2 ? 124 : 96;
  const sides = [-1, 1] as const;
  for (let sIdx = 0; sIdx < sides.length; sIdx++) {
    const side = sides[sIdx]!;
    const fDepth = computeEpisodeActorDepth('bubble_net', sIdx, 48, 'support');
    const patrolX = Math.sin(t * 0.65 + side) * (ep.chapter >= 2 ? 22 : 8);
    const baseFx = anchorSx + side * flankSpread + patrolX;
    const baseFy = flankerY + (side < 0 ? 4 : -4);
    const flRep = computeBodyRepulsionOffset(baseFx, baseFy, leadRepulsor, 1.35, fDepth.z);
    const fx = baseFx + flRep.dx * 0.75;
    const fy = baseFy + flRep.dy * 0.5;
    const fFacing: 1 | -1 = side < 0 ? 1 : -1;
    ctx.save();
    ctx.globalAlpha = fDepth.alpha;
    drawHumpbackWhale(
      ctx,
      fx,
      fy,
      0.78 * fDepth.scale,
      0.04,
      fFacing,
      t + side * 0.9,
      0,
      0,
      0,
      0,
      0,
      xrayAlpha * 0.4,
      false
    );
    ctx.restore();
  }

  // 4. Front half of Boyle's-Law spiral bubble curtain
  drawCurtainHalf(true);

  // 5. Front Lead Humpback (scaled larger in foreground during Lunge & Submerged Baleen Filter)
  if (!leadBehindBaitball) {
    // 2× X-Ray Inspect Zoom: only the lead humpback (the X-Ray hero) is magnified, not the flankers.
    const leadInspect = beginHeroInspect(ctx, rctx);
    drawHumpbackWhale(
      ctx,
      leadPose.wx,
      leadPose.wy,
      leadPose.scale,
      leadPose.angle,
      leadPose.facing,
      t,
      ep.throatExpansion,
      ep.jawGape,
      ep.tonguePress,
      ep.krillInPouch,
      ep.baleenFilterPhase,
      xrayAlpha,
      true
    );
    if (ep.leadWhaleDepthM < 65) {
      const causticA = Math.max(0, 1 - ep.leadWhaleDepthM / 65) * 0.32 * (1 - 0.74 * xrayAlpha);
      if (causticA > 0.02) {
        ctx.save();
        ctx.translate(leadPose.wx, leadPose.wy);
        ctx.rotate(leadPose.angle);
        ctx.scale(leadPose.facing * leadPose.scale, leadPose.scale);
        ctx.beginPath();
        ctx.ellipse(6, -8, 86, 22, 0, 0, Math.PI * 2);
        ctx.clip();
        drawDorsalCaustics(ctx, t, -80, 92, -32, 6, causticA, 2.2);
        ctx.restore();
      }
    }
    endHeroInspect(ctx, leadInspect);
  }

  // Ch 3 Waterline Heave & Breach Spray Crown when the lead humpback erupts at the surface
  if (ep.chapter === 2 && ep.lungeProgress > 0.25 && ep.leadWhaleDepthM < 9.5 && surfaceY > -40) {
    const breachClock = Math.max(0, (ep.lungeProgress - 0.35) * 2.1);
    const breachEv: WaterlineCrossEvent = { x: leadPose.wx, tCross: 0, strength: 1.9, radius: 74, direction: 'up' };
    const crown = computeSplashCrown(breachEv, surfaceY, breachClock, 16);
    if (crown.active) {
      ctx.save();
      // Heaved turquoise-white water mound beneath breach
      if (crown.crownAlpha > 0.02 && crown.crownHeight > 1) {
        ctx.fillStyle = `rgba(224, 247, 255, ${(crown.crownAlpha * 0.65).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(leadPose.wx - crown.crownWidth * 0.65, surfaceY + 6);
        ctx.quadraticCurveTo(leadPose.wx - crown.crownWidth * 0.3, surfaceY - crown.crownHeight, leadPose.wx, surfaceY - crown.crownHeight * 0.68);
        ctx.quadraticCurveTo(leadPose.wx + crown.crownWidth * 0.3, surfaceY - crown.crownHeight, leadPose.wx + crown.crownWidth * 0.65, surfaceY + 6);
        ctx.closePath();
        ctx.fill();
      }
      if (crown.ringAlpha > 0.02) {
        ctx.strokeStyle = `rgba(240, 252, 255, ${crown.ringAlpha.toFixed(3)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(leadPose.wx, surfaceY + 2, crown.ringRadiusX, crown.ringRadiusY, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const d of crown.droplets) {
        ctx.fillStyle = `rgba(240, 252, 255, ${d.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.radius * 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // 6. 120 dB Acoustic Trumpet Wall Rings (Ch 2)
  if (ep.trumpetPulse > 0.03) {
    ctx.save();
    for (let ring = 0; ring < 3; ring++) {
      const rRad = 34 + (1 - ep.trumpetPulse + ring * 0.24) * 120;
      const rAlpha = ep.trumpetPulse * Math.max(0.15, 0.72 - ring * 0.2);
      ctx.strokeStyle = `rgba(56, 189, 248, ${rAlpha.toFixed(2)})`;
      ctx.lineWidth = 2.4 - ring * 0.5;
      ctx.beginPath();
      ctx.arc(anchorSx, Math.max(baitballY + 26, leadY - 12), rRad, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 7. Live Baleen & Tongue-Press X-Ray Callouts parked in clear right margin with dotted leader
  if (xrayAlpha > 0.15 && (ep.chapter >= 2 || ep.throatExpansion > 0.15)) {
    ctx.save();
    ctx.globalAlpha = xrayAlpha;
    const callout =
      ep.chapter === 2
        ? ep.jawGape > 0.25
          ? '🧬 80° SCOOP GAPE • ENGULFING KRILL & 15,000 GAL'
          : '🧬 JAWS CLAMPED • 15,000 GAL TRAPPED INSIDE'
        : ep.baleenFilterPhase < 0.14
          ? '🧬 JAWS CLAMPED • SUBMERGING WITH 15,000 GAL'
          : '🧬 TONGUE PRESS • WATER OUT, KRILL TRAPPED ON BALEEN';
    ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif';
    const cw = ctx.measureText(callout).width + 18;
    const boxLeft = Math.max(16, Math.min(viewportWidth - cw - 16, anchorSx + 176));
    const cy = Math.max(84, Math.min(leadPose.wy - 72, 195));
    const leadMark = applyHeroInspect(heroInspectFor(rctx), leadPose.wx + 16, leadPose.wy - 4);
    drawDottedCalloutLeader(
      ctx,
      boxLeft,
      cy,
      leadMark.x,
      leadMark.y,
      'rgba(253, 230, 138, 0.78)',
      '#fde68a'
    );
    ctx.fillStyle = 'rgba(8, 18, 42, 0.9)';
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.85)';
    ctx.lineWidth = 1.2;
    rctx.roundRect(ctx, boxLeft, cy - 12, cw, 24, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'left';
    ctx.fillText(callout, boxLeft + 9, cy + 4);
    ctx.restore();
  }

  // 8. Hover dashed outline when pointer hovers the cooperative bubble-net pod
  if (hoveredTarget?.kind === 'episode_feature' && hoveredTarget.featureId === 'bubble_net_pod') {
    const topHalo = Math.min(baitballY, leadY) - 42;
    const botHalo = Math.max(leadY, flankerY) + 46;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 5]);
    rctx.roundRect(ctx, anchorSx - 154, topHalo, 308, Math.max(96, botHalo - topHalo), 24);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 9. Compact Episode Physics Status Pill parked safely below flankers with dotted leader
  const badgeText = `🫧 ${ep.phaseLabel} • Net Ø ${Math.round(ep.spiralRadiusPx * 2)} px • ${ep.boyleExpansionFactor.toFixed(1)}× Boyle Vol`;
  ctx.font = '700 13px "Outfit", "Plus Jakarta Sans", sans-serif';
  const boxW = ctx.measureText(badgeText).width + 26;
  const boxX = Math.max(18, Math.min(viewportWidth - boxW - 18, anchorSx - boxW * 0.5));
  const badgeY = Math.max(92, Math.max(baitballY + 114, flankerY + 104));
  drawDottedCalloutLeader(
    ctx,
    boxX + boxW * 0.5,
    badgeY - 16,
    anchorSx,
    Math.max(baitballY + 26, flankerY + 14),
    'rgba(56, 189, 248, 0.82)',
    '#38bdf8'
  );
  ctx.fillStyle = 'rgba(6, 14, 34, 0.94)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.86)';
  ctx.lineWidth = 1.5;
  rctx.roundRect(ctx, boxX, badgeY - 16, boxW, 32, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f0f9ff';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, boxX + boxW * 0.5, badgeY + 4.5);

  ctx.restore();
}

