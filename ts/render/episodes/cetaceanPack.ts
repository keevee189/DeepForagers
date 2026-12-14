import {
  EpisodeRenderContext,
  beginHeroInspect,
  heroInspectFor,
  heroInspectT,
  endHeroInspect,
  drawDottedCalloutLeader,
  drawXrayOrganPills,
  drawIconicXrayHeart,
  drawCuttlefishKineticBadge,
  computeBubbleNetLeadPose,
  gannetTelemetryCardRect,
  type XrayOrganPillInput,
} from "../episodesShared.js";
import {
  AERIAL_TILT_Y_SCALE,
  computeBlueWhaleJawGeometry,
  computeBubbleExpansionRadius,
  computeDolphinMudRingActorScreenCoords,
  computeOrcaSpyCamMix,
  computeOrcaSpyhopSideLayout,
  dolphinHuntCardRect,
  evaluateDolphinSnap,
  gannetAltToWorldDepth,
  generateOrganicIcePolygon,
  getEpisodeStoryTime,
  projectAerialToScreen,
} from "../../episodes.js";
import { computeEpisodeActorDepth, drawDorsalCaustics, drawEpisodeWaterColumn25d, drawIceCeilingCaustics } from "../depth25d.js";
import { applyHeroInspect } from "../../data.js";
import { isLandscapePhone, replayBadgeY, replayPillTopY } from "../hudLayout.js";
import {
  computeBodyRepulsionOffset,
  computeFluidBendImpulse,
  computeSplashCrown,
  computeTurbulentPlumePuffs,
  computeWakeTrailPoints,
  computeWaterlineSplashPacket,
  type FluidImpulseSource,
  type RepulsorActor,
  type WaterlineCrossEvent,
} from "../../episodePhysics.js";
import type {
  DolphinMudRingState,
  EpisodeFeatureId,
  BlueWhaleGulpState,
  BubbleNetState,
  GannetPlungeState,
  HoveredTarget,
  OrcaAgentState,
  OrcaWaveWashState,
} from "../../types.js";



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


// ==================== EPISODE 6: ANTARCTIC ORCA WAVE-WASHING (~75° AERIAL) ====================

/** Deterministic 0..1 hash helper for organic Antarctic terrain & sunlit sea glints. */
function orcaSceneHash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}


/** Draws a single Type B1 Antarctic Orca from the ~75° tilted aerial perspective. */
function drawAerialOrca(
  ctx: CanvasRenderingContext2D,
  orca: OrcaAgentState,
  sx: number,
  sy: number,
  time: number,
  options: { xraySubIce?: boolean; xrayAlpha?: number; callPulse?: number } = {}
): void {
  const depthAbs = Math.max(0, -orca.z);
  const submergeT = Math.min(1, Math.max(0, depthAbs / 3.5));
  const flukeSwing = Math.sin(orca.flukePhase) * (3.6 + orca.speedNorm * 3.8);
  const xa = options.xraySubIce ? 1 : (options.xrayAlpha ?? 0);

  ctx.save();
  ctx.translate(sx, sy);

  // Dramatic 3/4-tilted Spy-Hop emergence with foaming collar, cascading droplets & pulsed calls
  if (!options.xraySubIce && orca.spyHop > 0.08) {
    const hop = orca.spyHop;
    for (let r = 0; r < 3; r++) {
      const phase = (time * 0.65 + r * 0.33) % 1;
      const rippleR = 20 + phase * 76;
      ctx.strokeStyle = `rgba(125, 232, 255, ${Math.max(0, (1 - phase) * 0.55 * hop)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 5, rippleR * 1.18, rippleR * 0.84, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if ((options.callPulse ?? 0) > 0.05) {
      const cp = options.callPulse!;
      for (let arc = 0; arc < 2; arc++) {
        ctx.strokeStyle = `rgba(246, 229, 179, ${(0.72 - arc * 0.25) * cp})`;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(0, 0, 28 + (1 - cp) * 48 + arc * 18, -0.88, 0.88);
        ctx.stroke();
      }
    }

    ctx.save();
    ctx.scale(1.68, 1.68);
    // Foaming white water collar splash
    ctx.fillStyle = `rgba(235, 250, 255, ${0.78 * hop})`;
    ctx.beginPath();
    ctx.ellipse(0, 5, 14 * hop, 8.2 * hop, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle cast shadow toward nearby ice
    ctx.fillStyle = `rgba(5, 22, 42, ${0.28 * hop})`;
    ctx.beginPath();
    ctx.ellipse(10, -4, 9.5, 4.8, -0.28, 0, Math.PI * 2);
    ctx.fill();

    // Angled 3/4 vertical rostrum & head rising cleanly out of the water
    const rise = 24 * (0.45 + hop * 0.55);
    ctx.fillStyle = '#07111e';
    ctx.beginPath();
    ctx.moveTo(-8.5, 5);
    ctx.quadraticCurveTo(-9.5, -rise * 0.65, -1.8, -rise);
    ctx.quadraticCurveTo(7.5, -rise * 0.92, 9.2, 3.5);
    ctx.closePath();
    ctx.fill();

    // Warm diatom-cream chin/throat patch
    ctx.fillStyle = '#f6e5b3';
    ctx.beginPath();
    ctx.ellipse(2.6, -rise * 0.38, 4.1, 7.2, 0.14, 0, Math.PI * 2);
    ctx.fill();

    // Large slanted Type B1 diatom-gold eye patch
    ctx.fillStyle = '#f8ebc2';
    ctx.beginPath();
    ctx.ellipse(-3.8, -rise * 0.56, 2.5, 5.4, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Wet specular highlight along dorsal/rostrum edge
    ctx.strokeStyle = 'rgba(255, 248, 228, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-5.8, -rise * 0.25);
    ctx.quadraticCurveTo(-5.0, -rise * 0.74, -0.8, -rise * 0.94);
    ctx.stroke();

    // Cascading water droplets off the rising head
    ctx.fillStyle = 'rgba(224, 247, 255, 0.85)';
    for (let d = 0; d < 6; d++) {
      const dropT = (time * 1.85 + d * 0.17) % 1;
      const dx = -6 + d * 2.5;
      const dy = -rise * 0.55 + dropT * rise * 0.72;
      ctx.beginPath();
      ctx.arc(dx, dy, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  // Glassy fluke-print rings trailing behind active swimming tail beats
  if (!options.xraySubIce && orca.speedNorm > 0.35 && submergeT < 0.55) {
    for (let k = 1; k <= 3; k++) {
      const dist = 54 + k * 28 + ((time * 28) % 16);
      const fx = -Math.cos(orca.headingRad) * dist;
      const fy = -Math.sin(orca.headingRad) * dist * AERIAL_TILT_Y_SCALE;
      ctx.strokeStyle = `rgba(186, 242, 255, ${(0.30 - k * 0.08) * orca.speedNorm})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 7 + k * 4.2, (5 + k * 3.0) * AERIAL_TILT_Y_SCALE, orca.headingRad, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.rotate(orca.headingRad);
  const scale = 1.66 + Math.min(0.18, Math.max(-0.14, orca.z * 0.02));
  ctx.scale(scale, scale);

  // Sleek ~4.3:1 torpedo body + narrow peduncle + broad curved center-notched horizontal whale flukes
  const traceBodyAndFlukes = (): void => {
    ctx.beginPath();
    ctx.moveTo(40, 0);
    ctx.bezierCurveTo(36, -9.2, 18, -11.6, -3, -8.4);
    ctx.bezierCurveTo(-18, -5.8, -28, -2.9, -32, -1.9 + flukeSwing * 0.45);
    ctx.bezierCurveTo(-35, -8.4 + flukeSwing * 0.7, -40, -13.2 + flukeSwing * 0.9, -44, -13.8 + flukeSwing);
    ctx.quadraticCurveTo(-40, -5.2 + flukeSwing * 0.85, -36.8, flukeSwing * 0.8);
    ctx.quadraticCurveTo(-40, 5.2 + flukeSwing * 0.85, -44, 13.8 + flukeSwing);
    ctx.bezierCurveTo(-40, 13.2 + flukeSwing * 0.9, -35, 8.4 + flukeSwing * 0.7, -32, 1.9 + flukeSwing * 0.45);
    ctx.bezierCurveTo(-28, 2.9, -18, 5.8, -3, 8.4);
    ctx.bezierCurveTo(18, 11.6, 36, 9.2, 40, 0);
    ctx.closePath();
  };

  // Broad, rounded, swept-back orca pectoral paddles merged seamlessly into shoulders
  const drawSweptPectorals = (fillStyle: string | null, strokeStyle: string | null): void => {
    for (const side of [-1, 1] as const) {
      ctx.beginPath();
      ctx.moveTo(16.8, side * 8.0);
      ctx.bezierCurveTo(12.0, side * 17.2, 2.4, side * 18.8, -1.6, side * 14.0);
      ctx.bezierCurveTo(-3.2, side * 10.8, 1.6, side * 8.0, 5.6, side * 7.6);
      ctx.closePath();
      if (fillStyle) {
        ctx.fillStyle = fillStyle;
        ctx.fill();
      }
      if (strokeStyle) {
        ctx.strokeStyle = strokeStyle;
        ctx.stroke();
      }
    }
  };

  // Natural Type B1 Exterior (fades smoothly 1 - 0.74 * xa when X-Ray is enabled)
  if (!options.xraySubIce) {
    ctx.save();
    ctx.globalAlpha = (1 - xa * 0.74) * (1 - submergeT * 0.14);

    // Flipped underwater contrast: crisp charcoal-ink silhouette against sunlit glacial-teal sea
    const bodyColor = submergeT > 0.35 ? '#061524' : '#08121e';
    drawSweptPectorals(bodyColor, null);
    traceBodyAndFlukes();
    ctx.fillStyle = bodyColor;
    ctx.fill();

    // Clip Type B1 markings cleanly inside the body silhouette
    ctx.save();
    traceBodyAndFlukes();
    ctx.clip();

    // Subtle two-tone charcoal-slate dorsal cape
    ctx.fillStyle = 'rgba(38, 60, 82, 0.48)';
    ctx.beginPath();
    ctx.moveTo(19, 0);
    ctx.bezierCurveTo(11, -7.6, -14, -6.0, -29, 0);
    ctx.bezierCurveTo(-14, 6.0, 11, 7.6, 19, 0);
    ctx.closePath();
    ctx.fill();

    // Authentic Type B1 sleek elongated slanted diatom-gold eye patches
    ctx.fillStyle = submergeT > 0.45 ? 'rgba(245, 228, 178, 0.76)' : '#f5e4b2';
    for (const side of [-1, 1] as const) {
      ctx.beginPath();
      ctx.ellipse(21.6, side * 5.8, 6.6, 1.8, -side * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Swept-back chevron saddle patch behind the dorsal fin
    ctx.fillStyle = submergeT > 0.45 ? 'rgba(232, 224, 198, 0.30)' : 'rgba(238, 228, 200, 0.50)';
    ctx.beginPath();
    ctx.moveTo(-2.4, 0);
    ctx.quadraticCurveTo(-6.4, -6.8, -16.0, -4.6);
    ctx.quadraticCurveTo(-9.6, -1.8, -10.4, 0);
    ctx.quadraticCurveTo(-9.6, 1.8, -16.0, 4.6);
    ctx.quadraticCurveTo(-6.4, 6.8, -2.4, 0);
    ctx.closePath();
    ctx.fill();

    // Soft glacial-teal water-column veil & dappled caustic shimmer when submerged
    if (submergeT > 0.32) {
      ctx.fillStyle = `rgba(18, 138, 172, ${0.24 * submergeT})`;
      ctx.fillRect(-48, -24, 96, 48);

      const shimmerX = Math.sin(time * 1.8 + orca.id * 1.7) * 9.5;
      const caustGrad = ctx.createRadialGradient(shimmerX, -1.5, 1.5, shimmerX, -1.5, 22);
      caustGrad.addColorStop(0, `rgba(125, 232, 255, ${0.22 * submergeT})`);
      caustGrad.addColorStop(1, 'rgba(125, 232, 255, 0)');
      ctx.fillStyle = caustGrad;
      ctx.fillRect(-42, -18, 84, 36);
    }
    ctx.restore();

    // 3/4 Aerial Falcate Dorsal Fin + subtle cast shadow & wet leading-edge highlight
    const finLean = -4.6;
    ctx.fillStyle = 'rgba(2, 8, 16, 0.32)';
    ctx.beginPath();
    ctx.moveTo(4.8, 1.2);
    ctx.quadraticCurveTo(-2.4, 5.2, -9.6, 2.4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#040b14';
    ctx.beginPath();
    ctx.moveTo(6.4, 0);
    ctx.quadraticCurveTo(-1.6, finLean * 1.35, -8.8, finLean * 0.95);
    ctx.quadraticCurveTo(-4.0, finLean * 0.25, -5.6, 0.4);
    ctx.closePath();
    ctx.fill();

    if (submergeT < 0.35) {
      ctx.strokeStyle = 'rgba(255, 246, 222, 0.58)';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(28.8, -1.8);
      ctx.quadraticCurveTo(14.4, -3.0, 4.8, -0.6);
      ctx.moveTo(5.6, -0.4);
      ctx.quadraticCurveTo(-0.8, finLean * 1.12, -7.6, finLean * 0.9);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Radiographic Glass X-Ray Layers (Layers 1, 3, 4 per x-ray-spec.md)
  if (xa > 0.03) {
    ctx.save();
    ctx.globalAlpha = options.xraySubIce ? 0.88 : xa;

    ctx.lineWidth = 1.05;
    drawSweptPectorals('rgba(34, 211, 238, 0.18)', 'rgba(138, 232, 255, 0.72)');

    ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.85)';
    ctx.lineWidth = 1.3;
    traceBodyAndFlukes();
    ctx.fill();
    ctx.stroke();

    // Articulated dashed vertebral spine + flexing ribs
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.65)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([2.8, 2.4]);
    ctx.beginPath();
    ctx.moveTo(27, 0);
    ctx.quadraticCurveTo(-4, flukeSwing * 0.25, -35, flukeSwing * 0.75);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.lineWidth = 0.85;
    for (let r = 0; r < 5; r++) {
      const rx = 16 - r * 5.6;
      ctx.beginPath();
      ctx.moveTo(rx, -6.5);
      ctx.quadraticCurveTo(rx - 1.5, 0, rx, 6.5);
      ctx.stroke();
    }

    // Connected beating iconic heart + dorsal aorta
    const pulse = 1 + 0.22 * Math.sin(time * 5.2 + orca.id);
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.82)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(14.5, 0);
    ctx.lineTo(-13, 0);
    ctx.stroke();

    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.arc(13, 0, 2.4 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Forward hydrodynamic thrust vector arrow
    if (options.xraySubIce || orca.speedNorm > 0.35) {
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.92)';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(43, 0);
      ctx.lineTo(61, 0);
      ctx.lineTo(55, -3.8);
      ctx.moveTo(61, 0);
      ctx.lineTo(55, 3.8);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}


/** Draws the Weddell Seal from above (on floe, sliding, agile S-turn swimming, or hauled out). */
function drawAerialWeddellSeal(
  ctx: CanvasRenderingContext2D,
  ep: OrcaWaveWashState,
  sx: number,
  sy: number,
  time: number,
  xrayAlpha = 0
): void {
  if (ep.sealState === 'captured' && ep.captureProgress >= 0.14) {
    return;
  }

  ctx.save();
  if (ep.sealState === 'captured') {
    ctx.globalAlpha = Math.max(0, 1 - ep.captureProgress / 0.14);
  }
  ctx.translate(sx, sy);

  const isSwimming = ep.sealState === 'swimming';

  ctx.rotate(ep.sealHeadingRad);

  // Energetic frothy V-wake & rapid bubble trail behind fast-swimming Weddell Seal
  if (isSwimming) {
    ctx.save();
    const wakeFade = Math.max(0, 1 - xrayAlpha * 0.65);
    // Animated V-arm bubble streams: dense close to the seal, diminishing in density & opacity with distance
    if (wakeFade > 0.02) {
      for (const side of [-1, 1] as const) {
        for (let k = 0; k < 14; k++) {
          const t = (time * 1.15 + k / 14) % 1;
          if (t > 0.68 && k % 2 === 1) continue;
          const d = Math.pow(t, 1.55);
          const bx = 4 - d * 60;
          const by = side * (9 + d * 17) + Math.sin(time * 5.5 + k * 2.3 + side) * (0.9 + d * 2.8);
          const r = Math.max(0.85, (2.3 - t * 1.15) * (0.8 + (k % 3) * 0.16));
          const a = Math.pow(1 - t, 1.6) * 0.66 * wakeFade;
          ctx.fillStyle = `rgba(224, 248, 255, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(bx, by, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Soft trailing curved foam ripple arcs behind the sculling hind flippers
      for (let r = 0; r < 2; r++) {
        const rx = -34 - r * 12;
        const ra = (0.24 - r * 0.08) * wakeFade;
        ctx.strokeStyle = `rgba(224, 248, 255, ${ra.toFixed(3)})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(rx, 0, 7 + r * 3.5, Math.PI * 0.65, Math.PI * 1.35);
        ctx.stroke();
      }
    }

    // Rapid churning bubble stream from sculling hind flippers
    for (let i = 1; i <= 7; i++) {
      const drift = ((time * 42 + i * 11) % 56);
      const alpha = Math.max(0, 0.72 - drift / 64);
      ctx.fillStyle = `rgba(214, 246, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(
        -22 - drift,
        Math.sin(time * 16 + i * 1.4) * (3.5 + drift * 0.1),
        Math.max(1.1, 3.6 - drift * 0.04),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  }

  // Sleek streamlined swimming posture vs plump hauled-out posture
  ctx.scale(isSwimming ? 1.74 : 1.66, isSwimming ? 1.48 : 1.66);
  const wiggle = isSwimming ? Math.sin(time * 16) * 5.2 : 0;

  // Soft contact shadow on snow
  if (!isSwimming) {
    ctx.fillStyle = 'rgba(65, 105, 145, 0.28)';
    ctx.beginPath();
    ctx.ellipse(1.5, 3, 19, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dark mottled dorsal silhouette (never belly-up!) + swept fore-flippers + sculling hind flippers
  ctx.save();
  ctx.globalAlpha *= 1 - xrayAlpha * 0.7;

  // Swept-back fore-flippers (tucked for speed while swimming)
  ctx.fillStyle = isSwimming ? '#2b3a4a' : '#3d4c5c';
  for (const side of [-1, 1] as const) {
    ctx.beginPath();
    ctx.moveTo(7, side * 5.2);
    ctx.quadraticCurveTo(2, side * (isSwimming ? 11.2 : 9.4), -4, side * (isSwimming ? 8.8 : 7.8));
    ctx.quadraticCurveTo(0, side * 6.0, 2, side * 5.2);
    ctx.closePath();
    ctx.fill();
  }

  // Dorsal body gradient: deep charcoal-slate along spine -> softer silver-gray flanks
  const bodyGrad = ctx.createLinearGradient(0, -8, 0, 8);
  bodyGrad.addColorStop(0, isSwimming ? '#55687a' : '#647789');
  bodyGrad.addColorStop(0.45, isSwimming ? '#2c3c4c' : '#3a4a5a');
  bodyGrad.addColorStop(0.55, isSwimming ? '#263544' : '#354555');
  bodyGrad.addColorStop(1, isSwimming ? '#55687a' : '#647789');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.quadraticCurveTo(10, -7.8, -6, -5.8);
  ctx.lineTo(-20.5, wiggle - 5.4);
  ctx.lineTo(-16.5, wiggle);
  ctx.lineTo(-20.5, wiggle + 5.4);
  ctx.lineTo(-6, 5.8);
  ctx.quadraticCurveTo(10, 7.8, 17, 0);
  ctx.closePath();
  ctx.fill();

  // Subtle Weddell silver-gray mottling along flanks (keeps dark dorsal spine clearly right-side-up)
  ctx.fillStyle = isSwimming ? 'rgba(186, 206, 224, 0.36)' : 'rgba(203, 218, 232, 0.44)';
  for (const [mx, my, rx, ry] of [
    [-4, -4.1, 2.8, 1.2],
    [3, -4.4, 2.4, 1.1],
    [-2, 4.2, 2.7, 1.2],
    [4, 4.0, 2.2, 1.0],
    [-8, -2.8, 2.0, 1.0],
    [-7, 3.0, 2.1, 1.0],
  ] as const) {
    ctx.beginPath();
    ctx.ellipse(mx, my, rx, ry, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wet glistening dorsal highlight when cutting through the water
  if (isSwimming) {
    ctx.strokeStyle = 'rgba(235, 248, 255, 0.24)';
    ctx.lineWidth = 0.85;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(10, -1.6);
    ctx.quadraticCurveTo(1, -2.5, -8, -1.2);
    ctx.stroke();
  }

  // Rounded dark-backed head & alert eyes
  ctx.fillStyle = isSwimming ? '#314152' : '#3f4f60';
  ctx.beginPath();
  ctx.arc(14.5, 0, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a121e';
  ctx.beginPath();
  ctx.arc(16.2, -1.9, 1.0, 0, Math.PI * 2);
  ctx.arc(16.2, 1.9, 1.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Radiographic Glass X-Ray inside Weddell Seal
  if (xrayAlpha > 0.04) {
    ctx.save();
    ctx.globalAlpha = xrayAlpha;
    ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.85)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 6.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const sealRate = ep.sealState === 'swimming' ? 8.2 : 3.8;
    const hb = 1 + 0.24 * Math.sin(time * sealRate);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.arc(4.5, 0, 2.3 * hb, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Soft frosty breath-mist puff in cold -1.8°C Antarctic air while on ice
  if (ep.sealState !== 'swimming') {
    const puff = (time * 0.45) % 1;
    if (puff < 0.65) {
      const pa = Math.sin((puff / 0.65) * Math.PI) * 0.46;
      ctx.fillStyle = `rgba(240, 249, 255, ${pa})`;
      ctx.beginPath();
      ctx.arc(20 + puff * 12, -puff * 4.5, 2.0 + puff * 4.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}


/** Draws the Ch 2–3 Left-Docked Side-Profile X-Ray Wave-Lift inset cleanly below the Mission Card. */
function drawSideProfileWaveInset(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: OrcaWaveWashState,
  viewportWidth: number,
  viewportHeight: number,
  xrayAlpha: number
): void {
  const baseAlpha = ctx.globalAlpha; // callers fade insets during the 2× Inspect Zoom
  const insetW = 248;
  const insetH = 118;
  const x = 16;
  const y = isLandscapePhone(viewportWidth, viewportHeight) ? 54 : Math.min(302, Math.max(250, viewportHeight - 280));

  ctx.save();
  ctx.globalAlpha = baseAlpha * 0.96;

  ctx.fillStyle = 'rgba(4, 15, 34, 0.88)';
  ctx.strokeStyle = xrayAlpha > 0.12 ? 'rgba(56, 232, 255, 0.78)' : 'rgba(125, 226, 248, 0.45)';
  ctx.lineWidth = 1.25;
  rctx.roundRect(ctx, x, y, insetW, insetH, 14);
  ctx.fill();
  ctx.stroke();

  // Header label
  ctx.font = '700 9.5px "Outfit", Plus Jakarta Sans, sans-serif';
  ctx.fillStyle = xrayAlpha > 0.12 ? '#38e8ff' : '#93e6ff';
  ctx.textAlign = 'left';
  ctx.fillText(
    xrayAlpha > 0.12 ? 'SIDE-VIEW X-RAY • WAVE LIFT' : 'SIDE-VIEW • WAVE LIFT',
    x + 11,
    y + 16
  );

  const waterY = y + 60;
  const leftX = x + 12;
  const rightX = x + insetW - 12;

  // Water fill below surface line
  ctx.fillStyle = 'rgba(14, 116, 144, 0.24)';
  ctx.fillRect(leftX, waterY, rightX - leftX, y + insetH - waterY - 10);

  // Constructive wave profile curve
  const waveNormX = Math.max(0.15, Math.min(0.85, (ep.waveCrestX + 260) / 480));
  const crestScreenX = leftX + waveNormX * (rightX - leftX);
  const ampPx = ep.waveActive ? Math.min(22, ep.waveAmplitudeM * 8.5) : 2;
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = leftX; px <= rightX; px += 4) {
    const dist = (px - crestScreenX) / 22;
    const wy = waterY - ampPx * Math.exp(-dist * dist);
    if (px === leftX) ctx.moveTo(px, wy);
    else ctx.lineTo(px, wy);
  }
  ctx.stroke();

  // Miniature tilting & shrinking tabular floe in cross-section
  const floeCenterX = x + insetW * 0.68;
  const floeW = Math.max(30, 68 * (ep.floeRemainingPct / 100));
  const tiltRad = (ep.floeTiltDeg * Math.PI) / 180;
  ctx.save();
  ctx.translate(floeCenterX, waterY - 2);
  ctx.rotate(-tiltRad * 0.65);
  ctx.fillStyle = '#0891b2';
  ctx.fillRect(-floeW * 0.5, 0, floeW, 11);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-floeW * 0.5, -5, floeW, 6);
  if (ep.sealState !== 'swimming' && ep.sealState !== 'escaped') {
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.ellipse(2, -8, 6.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Diving sub-ice orca silhouette in the inset
  const leadZ = ep.pod[0]?.z ?? -1.5;
  const orcaX = leftX + Math.max(0.12, Math.min(0.82, ((ep.pod[0]?.x ?? -120) + 310) / 520)) * (rightX - leftX);
  const orcaY = waterY + Math.min(34, Math.max(6, -leadZ * 3.5));
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath();
  ctx.ellipse(orcaX, orcaY, 13, 4.2, leadZ < -3 ? 0.25 : 0, 0, Math.PI * 2);
  ctx.fill();

  // Footer metric readout
  ctx.font = '600 9.5px Plus Jakarta Sans, sans-serif';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText(
    `Crest +${ep.waveAmplitudeM.toFixed(1)} m  •  Tilt ${Math.round(ep.floeTiltDeg)}°  •  Floe ${Math.round(ep.floeRemainingPct)}%`,
    x + 11,
    y + insetH - 12
  );

  ctx.restore();
}


/** Traces a closed polygon path from `(x, y)` vertices with optional translation offsets. */
function tracePolygon(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<{ x: number; y: number }>,
  offsetX = 0,
  offsetY = 0
): void {
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x + offsetX, pts[0]!.y + offsetY);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i]!.x + offsetX, pts[i]!.y + offsetY);
  }
  ctx.closePath();
}


/** Draws an organic undulating Antarctic Peninsula shoreline, sastrugi fast ice, continuous mountain massif & Adélie penguins. */
function drawOrganicAntarcticCoast(
  ctx: CanvasRenderingContext2D,
  coastBaseX: number,
  viewportWidth: number,
  viewportHeight: number,
  seed: number,
  time: number
): void {
  const pts: Array<{ x: number; y: number; ny: number }> = [];
  const steps = 34;
  for (let i = 0; i <= steps; i++) {
    const ny = i / steps;
    const coves =
      Math.sin(ny * 6.8 + 0.7 + seed * 0.01) * 24 +
      Math.sin(ny * 15.5 + 2.3) * 10 +
      Math.sin(ny * 31.0 + 4.1) * 4.2;
    pts.push({ x: coastBaseX + coves, y: -28 + ny * (viewportHeight + 56), ny });
  }

  const traceSmoothCoast = (oxFn: (pt: { x: number; y: number; ny: number }) => number, oy = 0): void => {
    ctx.beginPath();
    ctx.moveTo(pts[0]!.x + oxFn(pts[0]!), pts[0]!.y + oy);
    for (let i = 1; i < pts.length - 1; i++) {
      const p1 = pts[i]!;
      const p2 = pts[i + 1]!;
      const x1 = p1.x + oxFn(p1);
      const y1 = p1.y + oy;
      const mx = (x1 + p2.x + oxFn(p2)) * 0.5;
      const my = (y1 + p2.y + oy) * 0.5;
      ctx.quadraticCurveTo(x1, y1, mx, my);
    }
    const last = pts[pts.length - 1]!;
    ctx.lineTo(last.x + oxFn(last), last.y + oy);
    ctx.lineTo(viewportWidth + 48, viewportHeight + 48);
    ctx.lineTo(viewportWidth + 48, -48);
    ctx.closePath();
  };

  // 2-tier organic underwater turquoise shelves (wider in sheltered coves, tighter at headlands)
  ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
  traceSmoothCoast((pt) => -28 - Math.sin(pt.ny * 9.5 + 1.2) * 10, 9);
  ctx.fill();

  ctx.fillStyle = 'rgba(34, 211, 238, 0.36)';
  traceSmoothCoast((pt) => -13 - Math.sin(pt.ny * 11.2 + 0.4) * 5, 4);
  ctx.fill();

  // Subtle shoreline foam rim
  ctx.strokeStyle = `rgba(224, 247, 255, ${0.34 + Math.sin(time * 2.1) * 0.08})`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x - 7, pts[0]!.y + 2);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i]!.x + pts[i + 1]!.x) * 0.5 - 7;
    const my = (pts[i]!.y + pts[i + 1]!.y) * 0.5 + 2;
    ctx.quadraticCurveTo(pts[i]!.x - 7, pts[i]!.y + 2, mx, my);
  }
  ctx.stroke();

  // ~75° icy-blue glacial cliff freeboard
  ctx.fillStyle = '#79bddf';
  traceSmoothCoast(() => -3, 7);
  ctx.fill();

  // Sunlit warm-to-cool undulating fast-ice plateau
  const landGrad = ctx.createLinearGradient(coastBaseX - 18, 0, viewportWidth, viewportHeight * 0.72);
  landGrad.addColorStop(0, '#fffaf0');
  landGrad.addColorStop(0.28, '#e6f2fc');
  landGrad.addColorStop(0.68, '#c9e0f4');
  landGrad.addColorStop(1, '#aacae8');
  ctx.fillStyle = landGrad;
  traceSmoothCoast(() => 0, 0);
  ctx.fill();

  // Clip inside fast-ice plateau for sastrugi snowdrifts, glacial crevasses & continuous mountain massif
  ctx.save();
  traceSmoothCoast(() => 0, 0);
  ctx.clip();

  // Sweeping wind-carved snowdrifts across the coastal shelf
  for (let d = 0; d < 7; d++) {
    const dy = viewportHeight * (0.06 + d * 0.145);
    const driftGrad = ctx.createLinearGradient(coastBaseX, dy - 24, coastBaseX + 170, dy + 32);
    driftGrad.addColorStop(0, 'rgba(255, 250, 240, 0.48)');
    driftGrad.addColorStop(0.55, 'rgba(165, 198, 230, 0.20)');
    driftGrad.addColorStop(1, 'rgba(128, 168, 210, 0)');
    ctx.fillStyle = driftGrad;
    ctx.beginPath();
    ctx.moveTo(coastBaseX - 24, dy);
    ctx.bezierCurveTo(
      coastBaseX + 42,
      dy - 20 + Math.sin(d * 2.1) * 10,
      coastBaseX + 120,
      dy + 22 + Math.cos(d * 1.7) * 10,
      viewportWidth + 20,
      dy - 8
    );
    ctx.lineTo(viewportWidth + 20, dy + 34);
    ctx.bezierCurveTo(
      coastBaseX + 115,
      dy + 50,
      coastBaseX + 44,
      dy + 14,
      coastBaseX - 24,
      dy + 26
    );
    ctx.closePath();
    ctx.fill();
  }

  // Subtle curved glacial crevasse seams near the calving edge
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.30)';
  ctx.lineWidth = 1.4;
  for (let c = 0; c < 5; c++) {
    const cy = viewportHeight * (0.14 + c * 0.18);
    const cx0 = coastBaseX + 16 + (c % 2) * 14;
    ctx.beginPath();
    ctx.moveTo(cx0, cy - 20);
    ctx.quadraticCurveTo(cx0 + 13, cy, cx0 + 4, cy + 26);
    ctx.stroke();
  }

  // Continuous undulating Antarctic Peninsula mountain massif (flowing organic ridges)
  const drawOrganicMassif = (
    baseX: number,
    cy: number,
    spanY: number,
    reliefX: number,
    mSeed: number
  ): void => {
    const crest: Array<{ x: number; y: number; arch: number }> = [];
    const nSeg = 9;
    for (let i = 0; i <= nSeg; i++) {
      const u = i / nSeg;
      const arch = Math.sin(u * Math.PI);
      const skew = Math.sin(u * Math.PI * 2 + mSeed) * 0.18;
      const jag = (orcaSceneHash(mSeed * 37 + i * 11) - 0.5) * 15;
      const px = baseX - arch * reliefX * (0.85 + skew) + jag * 0.5;
      const py = cy + (u - 0.5) * spanY + jag * 0.35;
      crest.push({ x: px, y: py, arch });
    }
    const cLast = crest[crest.length - 1]!;

    // Soft SE cast shadow onto the snow shelf
    ctx.fillStyle = 'rgba(72, 108, 150, 0.16)';
    ctx.beginPath();
    ctx.moveTo(crest[0]!.x + 12, crest[0]!.y + 8);
    for (let i = 1; i < crest.length; i++) {
      ctx.lineTo(crest[i]!.x + 26 + crest[i]!.arch * 24, crest[i]!.y + 16);
    }
    ctx.lineTo(viewportWidth + 40, cy + spanY * 0.62);
    ctx.lineTo(viewportWidth + 40, cy - spanY * 0.55);
    ctx.closePath();
    ctx.fill();

    // Sunlit NW snow-covered slope (warm golden-hour rose-cream blending softly into fast ice)
    const nwGrad = ctx.createLinearGradient(
      baseX - reliefX * 1.45,
      cy - spanY * 0.3,
      baseX + 10,
      cy + spanY * 0.25
    );
    nwGrad.addColorStop(0, 'rgba(234, 245, 255, 0.10)');
    nwGrad.addColorStop(0.35, '#fae7d4');
    nwGrad.addColorStop(0.78, '#fdecdb');
    nwGrad.addColorStop(1, '#f3d2b6');
    ctx.fillStyle = nwGrad;
    ctx.beginPath();
    ctx.moveTo(crest[0]!.x, crest[0]!.y);
    for (let i = 1; i < crest.length; i++) {
      const prev = crest[i - 1]!;
      const cur = crest[i]!;
      ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
    }
    ctx.lineTo(cLast.x, cLast.y);
    for (let i = crest.length - 1; i >= 0; i--) {
      const cur = crest[i]!;
      const footPush = cur.arch * (reliefX * 0.92) + 16 + Math.sin(i * 1.7 + mSeed) * 9;
      ctx.lineTo(cur.x - footPush, cur.y + (i === crest.length - 1 ? 12 : i === 0 ? -10 : 4));
    }
    ctx.closePath();
    ctx.fill();

    // Shadowed SE glacial face (cool slate-cobalt-indigo following the meandering ridge spine)
    const seGrad = ctx.createLinearGradient(
      baseX - reliefX,
      cy - spanY * 0.2,
      viewportWidth + 20,
      cy + spanY * 0.45
    );
    seGrad.addColorStop(0, '#5a7ea8');
    seGrad.addColorStop(0.45, '#42648c');
    seGrad.addColorStop(0.85, '#6d91b8');
    seGrad.addColorStop(1, '#9ab9d8');
    ctx.fillStyle = seGrad;
    ctx.beginPath();
    ctx.moveTo(crest[0]!.x, crest[0]!.y);
    for (let i = 1; i < crest.length; i++) {
      const prev = crest[i - 1]!;
      const cur = crest[i]!;
      ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
    }
    ctx.lineTo(cLast.x, cLast.y);
    for (let i = crest.length - 1; i >= 0; i--) {
      const cur = crest[i]!;
      const seSpread = 32 + cur.arch * (reliefX * 1.2) + Math.cos(i * 1.9 + mSeed) * 12;
      ctx.lineTo(cur.x + seSpread, cur.y + 10);
    }
    ctx.closePath();
    ctx.fill();

    // Exposed dark Antarctic basalt / granite nunatak rock ribs on wind-scoured faces
    for (let r = 2; r <= 6; r += 2) {
      const pt = crest[r];
      if (!pt || pt.arch < 0.45) continue;
      ctx.fillStyle = r === 4 ? '#2e4057' : '#3d536d';
      ctx.beginPath();
      ctx.moveTo(pt.x + 1, pt.y - 5);
      ctx.lineTo(pt.x + 12 + pt.arch * 11, pt.y + 4);
      ctx.lineTo(pt.x + 19 + pt.arch * 13, pt.y + 15);
      ctx.lineTo(pt.x + 7, pt.y + 11);
      ctx.lineTo(pt.x + 2, pt.y + 3);
      ctx.closePath();
      ctx.fill();
    }

    // Crisp warm sunlit rim along the meandering ridge crest
    ctx.strokeStyle = 'rgba(255, 249, 238, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(crest[0]!.x, crest[0]!.y);
    for (let i = 1; i < crest.length; i++) {
      const prev = crest[i - 1]!;
      const cur = crest[i]!;
      ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
    }
    ctx.stroke();
  };

  const landStripW = Math.max(96, viewportWidth - coastBaseX);
  const ridgeAnchorX = Math.min(viewportWidth - 10, coastBaseX + Math.min(126, landStripW * 0.68));
  drawOrganicMassif(ridgeAnchorX + 10, viewportHeight * 0.14, viewportHeight * 0.36, Math.min(44, landStripW * 0.34), 1.4);
  drawOrganicMassif(ridgeAnchorX - 4, viewportHeight * 0.48, viewportHeight * 0.44, Math.min(54, landStripW * 0.40), 3.7);
  drawOrganicMassif(ridgeAnchorX + 8, viewportHeight * 0.84, viewportHeight * 0.38, Math.min(46, landStripW * 0.35), 6.2);

  ctx.restore();

  // Crisp sunlit calving-edge highlight along the organic shoreline
  ctx.strokeStyle = 'rgba(255, 249, 235, 0.90)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i]!.x + pts[i + 1]!.x) * 0.5;
    const my = (pts[i]!.y + pts[i + 1]!.y) * 0.5;
    ctx.quadraticCurveTo(pts[i]!.x, pts[i]!.y, mx, my);
  }
  ctx.stroke();

  // Tiny Adélie penguins watching safely from sheltered coves on the coastal fast ice
  const penguinSpots: ReadonlyArray<readonly [number, number, number]> = [
    [coastBaseX + 34, viewportHeight * 0.25, 0.4],
    [coastBaseX + 46, viewportHeight * 0.28, 2.1],
    [coastBaseX + 36, viewportHeight * 0.72, 3.7],
  ];
  for (const [px, py, phase] of penguinSpots) {
    if (px > viewportWidth - 20) continue;
    const waddle = Math.sin(time * 2.2 + phase) * 0.14;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(waddle);
    ctx.fillStyle = 'rgba(65, 105, 145, 0.35)';
    ctx.beginPath();
    ctx.ellipse(3, 3, 4.8, 2.1, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.1, 5.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(-1.0, 0.5, 1.7, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}


/** The orca episode's two inspect heroes (`EPISODE_INSPECT_GROUPS`): the lead orca and the Weddell seal. */
const ORCA_POD_HERO: readonly EpisodeFeatureId[] = ['orca_wave_pod'];

const ORCA_SEAL_HERO: readonly EpisodeFeatureId[] = ['orca_wave_seal'];

function drawSideProfileOrca(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  lengthPx: number,
  pitchRad: number,
  time: number,
  xrayAlpha: number,
  tier: 'A' | 'B',
  alpha = 1,
  surfaceY?: number
): {
  melon: { x: number; y: number };
  skull: { x: number; y: number };
  heart: { x: number; y: number };
  spine: { x: number; y: number };
} {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pitchRad);
  ctx.scale(lengthPx, lengthPx);
  ctx.globalAlpha *= alpha;

  const px = 1 / Math.max(1, lengthPx);
  const sw = Math.sin(time * 3.2) * 0.028;

  // Authentic side-profile orca silhouette: blunt rounded melon + lower jaw,
  // tall curved falcate dorsal fin, tapered peduncle, and 3/4-side horizontal flukes
  const traceBody = (): void => {
    ctx.beginPath();
    ctx.moveTo(0.45, 0.045);
    ctx.bezierCurveTo(0.495, 0.015, 0.49, -0.065, 0.4, -0.105);
    ctx.bezierCurveTo(0.28, -0.155, 0.12, -0.175, 0.01, -0.165);
    ctx.bezierCurveTo(-0.025, -0.255, -0.07, -0.345, -0.115, -0.355);
    ctx.bezierCurveTo(-0.13, -0.285, -0.125, -0.2, -0.145, -0.145);
    ctx.bezierCurveTo(-0.25, -0.11, -0.37, -0.065, -0.455, -0.022 + sw * 0.55);
    ctx.bezierCurveTo(-0.485, -0.062 + sw * 0.8, -0.525, -0.088 + sw, -0.555, -0.082 + sw);
    ctx.quadraticCurveTo(-0.525, -0.032 + sw * 0.85, -0.495, sw * 0.85);
    ctx.quadraticCurveTo(-0.525, 0.048 + sw * 0.9, -0.545, 0.095 + sw);
    ctx.bezierCurveTo(-0.505, 0.088 + sw * 0.85, -0.475, 0.052 + sw * 0.65, -0.45, 0.022 + sw * 0.55);
    ctx.bezierCurveTo(-0.34, 0.075, -0.18, 0.135, 0.02, 0.145);
    ctx.bezierCurveTo(0.2, 0.15, 0.36, 0.115, 0.45, 0.045);
    ctx.closePath();
  };

  const skinAlpha = tier === 'A' ? 1 - 0.74 * xrayAlpha : 1 - 0.65 * xrayAlpha;
  if (skinAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha *= skinAlpha;

    // Far swept-back paddle pectoral flipper (darker, behind body)
    ctx.fillStyle = '#050c16';
    ctx.beginPath();
    ctx.moveTo(0.22, 0.08);
    ctx.bezierCurveTo(0.2, 0.18, 0.11, 0.22, 0.06, 0.18);
    ctx.bezierCurveTo(0.03, 0.15, 0.08, 0.1, 0.14, 0.08);
    ctx.closePath();
    ctx.fill();

    // Base charcoal-ink body silhouette matching drawAerialOrca
    ctx.fillStyle = tier === 'A' ? '#08121e' : '#061524';
    traceBody();
    ctx.fill();

    // Body-clipped Type B1 Antarctic Orca markings & waterline shading
    ctx.save();
    traceBody();
    ctx.clip();

    // Subtle two-tone charcoal-slate dorsal cape
    ctx.fillStyle = 'rgba(38, 60, 82, 0.48)';
    ctx.beginPath();
    ctx.moveTo(0.38, -0.1);
    ctx.bezierCurveTo(0.2, -0.16, -0.05, -0.16, -0.38, -0.05);
    ctx.quadraticCurveTo(-0.18, -0.015, -0.1, -0.02);
    ctx.quadraticCurveTo(0.12, -0.015, 0.28, -0.02);
    ctx.closePath();
    ctx.fill();

    // Crisp ventral diatom-cream patch (chin -> throat -> swept-up rear flank lobe)
    ctx.fillStyle = tier === 'A' ? '#f5ebd0' : 'rgba(235, 226, 198, 0.52)';
    ctx.beginPath();
    ctx.moveTo(0.45, 0.045);
    ctx.quadraticCurveTo(0.35, 0.055, 0.26, 0.065);
    ctx.quadraticCurveTo(0.2, 0.085, 0.14, 0.095);
    ctx.quadraticCurveTo(0.03, 0.092, -0.08, 0.085);
    ctx.bezierCurveTo(-0.18, 0.04, -0.26, -0.01, -0.31, 0.015);
    ctx.quadraticCurveTo(-0.25, 0.08, -0.18, 0.125);
    ctx.bezierCurveTo(-0.02, 0.15, 0.2, 0.155, 0.45, 0.045);
    ctx.closePath();
    ctx.fill();

    // Subtle lower-edge countershading rim for 3D cylindrical roundness
    ctx.fillStyle = 'rgba(12, 32, 54, 0.24)';
    ctx.beginPath();
    ctx.moveTo(0.45, 0.045);
    ctx.bezierCurveTo(0.22, 0.145, -0.1, 0.145, -0.36, 0.06);
    ctx.lineTo(-0.36, 0.18);
    ctx.lineTo(0.5, 0.18);
    ctx.closePath();
    ctx.fill();

    // Subtle mouthline
    ctx.strokeStyle = 'rgba(4, 10, 18, 0.65)';
    ctx.lineWidth = 1.15 * px;
    ctx.beginPath();
    ctx.moveTo(0.45, 0.042);
    ctx.quadraticCurveTo(0.37, 0.048, 0.29, 0.05);
    ctx.stroke();

    // Type B1 elongated slanted diatom-gold eye patch
    ctx.fillStyle = tier === 'A' ? '#f5e4b2' : 'rgba(245, 228, 178, 0.62)';
    ctx.beginPath();
    ctx.ellipse(0.285, -0.042, 0.072, 0.024, -0.22, 0, Math.PI * 2);
    ctx.fill();

    if (tier === 'A') {
      // Small dark eye + specular dot tucked ahead/below the eye patch
      ctx.fillStyle = '#020617';
      ctx.beginPath();
      ctx.arc(0.365, 0.015, 0.01, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0.368, 0.011, 0.0038, 0, Math.PI * 2);
      ctx.fill();
    }

    // Swept-back chevron saddle patch behind the dorsal fin
    ctx.fillStyle = tier === 'A' ? 'rgba(238, 228, 200, 0.50)' : 'rgba(238, 228, 200, 0.28)';
    ctx.beginPath();
    ctx.moveTo(-0.125, -0.14);
    ctx.quadraticCurveTo(-0.19, -0.125, -0.26, -0.09);
    ctx.quadraticCurveTo(-0.225, -0.07, -0.2, -0.055);
    ctx.quadraticCurveTo(-0.24, -0.04, -0.28, -0.025);
    ctx.quadraticCurveTo(-0.205, -0.022, -0.155, -0.03);
    ctx.quadraticCurveTo(-0.14, -0.085, -0.125, -0.14);
    ctx.closePath();
    ctx.fill();

    // Submerged underwater glacial-teal veil & caustic shimmer below surfaceY (Tier A)
    if (tier === 'A' && surfaceY !== undefined) {
      ctx.save();
      ctx.scale(1 / lengthPx, 1 / lengthPx);
      ctx.rotate(-pitchRad);
      ctx.translate(-x, -y);
      ctx.beginPath();
      ctx.rect(x - lengthPx * 0.7, surfaceY, lengthPx * 1.4, lengthPx * 1.2);
      ctx.clip();
      ctx.fillStyle = 'rgba(14, 116, 144, 0.30)';
      ctx.fillRect(x - lengthPx * 0.7, surfaceY, lengthPx * 1.4, lengthPx * 1.2);
      drawDorsalCaustics(
        ctx,
        time,
        x - lengthPx * 0.5,
        x + lengthPx * 0.5,
        surfaceY,
        y + lengthPx * 0.55,
        0.28,
        2.0
      );
      ctx.restore();
    } else if (tier === 'B') {
      // Water-column depth-haze wash for submerged companion pod members
      ctx.fillStyle = 'rgba(7, 67, 99, 0.34)';
      ctx.fillRect(-0.6, -0.4, 1.2, 0.8);
    }

    ctx.restore();

    // Wet sunlit dorsal/rostrum rim highlight (top-left low golden sun)
    if (tier === 'A') {
      ctx.strokeStyle = 'rgba(255, 246, 222, 0.55)';
      ctx.lineWidth = 1.4 * px;
      ctx.beginPath();
      ctx.moveTo(0.455, -0.02);
      ctx.bezierCurveTo(0.35, -0.125, 0.16, -0.165, 0.01, -0.162);
      ctx.bezierCurveTo(-0.025, -0.245, -0.068, -0.33, -0.11, -0.348);
      ctx.stroke();
    }

    // Near swept-back paddle pectoral flipper (lighter than far, merged into shoulder)
    ctx.fillStyle = tier === 'A' ? '#08121e' : '#061524';
    ctx.beginPath();
    ctx.moveTo(0.21, 0.065);
    ctx.bezierCurveTo(0.18, 0.185, 0.06, 0.225, 0.005, 0.175);
    ctx.bezierCurveTo(-0.025, 0.14, 0.035, 0.085, 0.115, 0.06);
    ctx.closePath();
    ctx.fill();

    if (tier === 'A') {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.lineWidth = 1.15 * px;
      ctx.beginPath();
      ctx.moveTo(0.205, 0.072);
      ctx.bezierCurveTo(0.17, 0.172, 0.07, 0.21, 0.015, 0.172);
      ctx.stroke();
    }

    ctx.restore();
  }

  // 5-Layer Radiographic X-Ray (Tier A hero)
  if (tier === 'A' && xrayAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xrayAlpha;
    ctx.fillStyle = 'rgba(92, 132, 172, 0.26)';
    traceBody();
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.82)';
    ctx.lineWidth = 2.0 * px;
    ctx.stroke();

    // Articulated spine & rib cage
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.68)';
    ctx.lineWidth = 1.9 * px;
    ctx.setLineDash([4 * px, 2 * px]);
    ctx.beginPath();
    ctx.moveTo(0.32, -0.02);
    ctx.quadraticCurveTo(0, -0.04, -0.48, sw);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.lineWidth = 1.4 * px;
    for (let i = 0; i < 6; i++) {
      const rx = 0.18 - i * 0.055;
      ctx.beginPath();
      ctx.moveTo(rx, -0.03);
      ctx.quadraticCurveTo(rx - 0.02, 0.05, rx - 0.01, 0.09);
      ctx.stroke();
    }

    // Skull & echolocation melon
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.78)';
    ctx.beginPath();
    ctx.ellipse(0.36, 0, 0.1, 0.065, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(56, 232, 255, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0.4, -0.035, 0.05, 0.035, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Lungs & trachea
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.72)';
    ctx.lineWidth = 1.6 * px;
    ctx.beginPath();
    ctx.moveTo(0.28, -0.01);
    ctx.lineTo(0.14, 0.01);
    ctx.stroke();
    ctx.fillStyle = 'rgba(167, 139, 250, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0.08, 0.01, 0.09, 0.045, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // Dorsal/cranial aorta connecting Heart -> Brain & Spine
    ctx.strokeStyle = 'rgba(255, 92, 124, 0.72)';
    ctx.lineWidth = 1.5 * px;
    ctx.beginPath();
    ctx.moveTo(0.35, -0.01);
    ctx.quadraticCurveTo(0.27, 0.02, 0.2, 0.04);
    ctx.quadraticCurveTo(0.05, -0.01, -0.25, -0.03);
    ctx.stroke();

    // Pulsing iconic heart (beatPulse in [0, 1])
    const heartBeat = 0.5 + 0.5 * Math.sin(time * 6);
    drawIconicXrayHeart(ctx, 0.2, 0.04, 0.022, heartBeat, px);
    ctx.restore();
  }

  ctx.restore();

  const cos = Math.cos(pitchRad);
  const sin = Math.sin(pitchRad);
  const toScreen = (u: number, v: number): { x: number; y: number } => ({
    x: x + (u * cos - v * sin) * lengthPx,
    y: y + (u * sin + v * cos) * lengthPx,
  });

  return {
    melon: toScreen(0.4, -0.04),
    skull: toScreen(0.35, 0),
    heart: toScreen(0.2, 0.04),
    spine: toScreen(-0.12, -0.03),
  };
}

function drawSideProfileSeal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scalePx: number,
  alertness: number,
  time: number,
  xrayAlpha: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scalePx, scalePx);

  const px = 1 / Math.max(1, scalePx);
  const lift = alertness * 0.18;
  const skinAlpha = 1 - 0.74 * xrayAlpha;

  if (skinAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha *= skinAlpha;
    const sealGrad = ctx.createLinearGradient(0, -0.2, 0, 0.15);
    sealGrad.addColorStop(0, '#475569');
    sealGrad.addColorStop(0.55, '#64748b');
    sealGrad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = sealGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.48, 0.16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Raised head & snout looking left toward the spy-hopping orca
    ctx.save();
    ctx.translate(-0.36, -0.08 - lift * 0.35);
    ctx.rotate(-lift);
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(-0.06, 0, 0.16, 0.11, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(-0.12, -0.02, 0.024, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-0.125, -0.027, 0.008, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Mottled Weddell coat spots
    ctx.fillStyle = 'rgba(226, 244, 255, 0.45)';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * 0.11, -0.04 + (i % 2) * 0.05, 0.03, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (xrayAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xrayAlpha;
    ctx.fillStyle = 'rgba(92, 132, 172, 0.24)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 1.8 * px;
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.48, 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Articulated skull
    ctx.save();
    ctx.translate(-0.36, -0.08 - lift * 0.35);
    ctx.rotate(-lift);
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.78)';
    ctx.lineWidth = 1.5 * px;
    ctx.beginPath();
    ctx.ellipse(-0.05, 0, 0.12, 0.075, 0.1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Spine & rib cage
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.68)';
    ctx.lineWidth = 1.7 * px;
    ctx.setLineDash([4 * px, 2 * px]);
    ctx.beginPath();
    ctx.moveTo(-0.32, -0.07 - lift * 0.25);
    ctx.quadraticCurveTo(0, -0.04, 0.42, 0.02);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.lineWidth = 1.3 * px;
    for (let i = 0; i < 5; i++) {
      const rx = -0.18 + i * 0.065;
      ctx.beginPath();
      ctx.moveTo(rx, -0.04);
      ctx.quadraticCurveTo(rx + 0.015, 0.04, rx, 0.09);
      ctx.stroke();
    }

    // Lungs
    ctx.fillStyle = 'rgba(167, 139, 250, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0.04, 0.01, 0.11, 0.05, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dorsal/cranial aorta connecting Heart -> Skull & Spine
    ctx.strokeStyle = 'rgba(255, 92, 124, 0.72)';
    ctx.lineWidth = 1.4 * px;
    ctx.beginPath();
    ctx.moveTo(-0.34, -0.05);
    ctx.quadraticCurveTo(-0.22, 0, -0.1, 0.02);
    ctx.quadraticCurveTo(0.08, -0.01, 0.28, 0.01);
    ctx.stroke();

    // Pulsing iconic heart
    const sealBeat = 0.5 + 0.5 * Math.sin(time * 2.6);
    drawIconicXrayHeart(ctx, -0.1, 0.02, 0.026, sealBeat, px);
    ctx.restore();
  }

  ctx.restore();
}

function drawOrcaSpyhopSideStage(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: OrcaWaveWashState,
  hoveredTarget: HoveredTarget | null,
  viewportWidth: number,
  viewportHeight: number,
  time: number,
  xrayAlpha: number,
  cinemaMode: boolean,
  suppressPills: boolean
): void {
  const layout = computeOrcaSpyhopSideLayout(ep, viewportWidth, viewportHeight);
  const { surfaceY, floeLeft, floeRight, freeboardH, keelH } = layout;
  const waveY = (x: number): number =>
    surfaceY + Math.sin(x * 0.015 + time * 1.4) * 4 + Math.cos(x * 0.03 - time * 1.1) * 2;

  ctx.save();

  // 1. Polar Golden-Hour Sky, Soft Cloud Strata & Tier C Hazed Horizon Icebergs
  const skyGrad = ctx.createLinearGradient(0, 0, 0, surfaceY + 12);
  skyGrad.addColorStop(0, '#2b5876');
  skyGrad.addColorStop(0.55, '#6fa3c7');
  skyGrad.addColorStop(0.88, '#dbeafe');
  skyGrad.addColorStop(1, '#fef3c7');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, viewportWidth, surfaceY + 14);

  const sunGlow = ctx.createRadialGradient(
    viewportWidth * 0.18,
    surfaceY * 0.52,
    6,
    viewportWidth * 0.18,
    surfaceY * 0.52,
    viewportWidth * 0.28
  );
  sunGlow.addColorStop(0, 'rgba(255, 247, 214, 0.65)');
  sunGlow.addColorStop(1, 'rgba(255, 247, 214, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, viewportWidth, surfaceY + 10);

  // Soft polar cloud strata
  for (let c = 0; c < 3; c++) {
    const cy = surfaceY * (0.28 + c * 0.17);
    const cx = viewportWidth * (0.26 + c * 0.25) + Math.sin(time * 0.08 + c) * 14;
    ctx.fillStyle = `rgba(255, 248, 232, ${(0.22 - c * 0.04).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, viewportWidth * (0.18 - c * 0.025), 11 - c * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tier C Distant Atmospheric-Hazed Tabular Icebergs along the horizon
  const horizonBergs = [
    { xFrac: 0.04, wFrac: 0.17, h: Math.min(34, surfaceY * 0.15), alpha: 0.34 },
    { xFrac: 0.27, wFrac: 0.12, h: Math.min(22, surfaceY * 0.1), alpha: 0.42 },
    { xFrac: 0.68, wFrac: 0.22, h: Math.min(38, surfaceY * 0.17), alpha: 0.32 },
  ] as const;
  for (const berg of horizonBergs) {
    const bx = viewportWidth * berg.xFrac;
    const bw = viewportWidth * berg.wFrac;
    const by = surfaceY + 4;
    ctx.save();
    ctx.globalAlpha *= berg.alpha;
    // Main tabular face (cool pale blue-white)
    ctx.fillStyle = '#dbeafe';
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + bw * 0.08, by - berg.h * 0.88);
    ctx.lineTo(bx + bw * 0.74, by - berg.h);
    ctx.lineTo(bx + bw * 0.96, by - berg.h * 0.38);
    ctx.lineTo(bx + bw, by);
    ctx.closePath();
    ctx.fill();
    // Sunlit left bevel
    ctx.fillStyle = 'rgba(255, 251, 235, 0.72)';
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + bw * 0.08, by - berg.h * 0.88);
    ctx.lineTo(bx + bw * 0.24, by - berg.h * 0.92);
    ctx.lineTo(bx + bw * 0.18, by);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 2. Clipped Glacial Water Column + 2.5D Background Layer
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, viewportHeight);
  for (let x = 0; x <= viewportWidth + 24; x += 24) {
    ctx.lineTo(x, waveY(x));
  }
  ctx.lineTo(viewportWidth, viewportHeight);
  ctx.closePath();
  ctx.clip();

  const waterGrad = ctx.createLinearGradient(0, surfaceY, 0, viewportHeight);
  waterGrad.addColorStop(0, '#0e7490');
  waterGrad.addColorStop(0.35, '#074363');
  waterGrad.addColorStop(0.75, '#042138');
  waterGrad.addColorStop(1, '#02101f');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, surfaceY - 10, viewportWidth, viewportHeight - surfaceY + 14);

  // Tier C Deep-Hazed Submerged Ice Keels (far underwater depth planes)
  const submergedKeels = [
    { x: viewportWidth * 0.08, w: viewportWidth * 0.2, h: keelH * 0.68, alpha: 0.22 },
    { x: viewportWidth * 0.34, w: viewportWidth * 0.16, h: keelH * 0.52, alpha: 0.16 },
  ] as const;
  for (const sk of submergedKeels) {
    ctx.fillStyle = `rgba(10, 84, 115, ${sk.alpha})`;
    ctx.beginPath();
    ctx.moveTo(sk.x, surfaceY - 2);
    ctx.lineTo(sk.x + sk.w * 0.14, surfaceY + sk.h * 0.72);
    ctx.lineTo(sk.x + sk.w * 0.52, surfaceY + sk.h);
    ctx.lineTo(sk.x + sk.w * 0.88, surfaceY + sk.h * 0.62);
    ctx.lineTo(sk.x + sk.w, surfaceY - 2);
    ctx.closePath();
    ctx.fill();
  }

  // Angled Sunlit Golden-Teal God-Ray Light Shafts from top-left Antarctic sun
  const shaftFade = Math.max(0, 1 - 0.75 * xrayAlpha);
  if (shaftFade > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let s = 0; s < 4; s++) {
      const sway = Math.sin(time * 0.55 + s * 1.3) * 16;
      const topX = viewportWidth * (0.08 + s * 0.11);
      const botX = topX + viewportWidth * 0.16 + sway;
      const topHalf = 14 + (s % 2) * 8;
      const botHalf = 48 + (s % 2) * 18;
      const lenY = Math.max(220, (viewportHeight - surfaceY) * 0.82);
      const shaftGrad = ctx.createLinearGradient(topX, surfaceY, botX, surfaceY + lenY);
      shaftGrad.addColorStop(0, `rgba(254, 243, 199, ${(0.16 * shaftFade).toFixed(3)})`);
      shaftGrad.addColorStop(0.42, `rgba(125, 232, 255, ${(0.09 * shaftFade).toFixed(3)})`);
      shaftGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = shaftGrad;
      ctx.beginPath();
      ctx.moveTo(topX - topHalf, surfaceY - 2);
      ctx.lineTo(topX + topHalf, surfaceY - 2);
      ctx.lineTo(botX + botHalf, surfaceY + lenY);
      ctx.lineTo(botX - botHalf, surfaceY + lenY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: viewportWidth,
    height: viewportHeight,
    time,
    pass: 'bg',
    preset: 'underIce',
    xrayAlpha,
    surfaceY,
  });

  // Refracted under-ice caustic beams + drifting 2.5D platelet ice crystals
  drawIceCeilingCaustics(
    ctx,
    viewportWidth,
    surfaceY,
    floeLeft * 0.5,
    Math.max(90, floeLeft * 0.42),
    time,
    xrayAlpha
  );

  // Waterline underside reflection band (air-water boundary 3D cue)
  ctx.fillStyle = 'rgba(186, 238, 255, 0.22)';
  ctx.beginPath();
  ctx.moveTo(0, waveY(0));
  for (let x = 24; x <= viewportWidth + 24; x += 24) {
    ctx.lineTo(x, waveY(x));
  }
  for (let x = viewportWidth + 24; x >= 0; x -= 24) {
    ctx.lineTo(x, waveY(x) + 14);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Waterline ripple crest
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.88)';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  for (let x = 0; x <= viewportWidth + 24; x += 24) {
    const wy = waveY(x);
    if (x === 0) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();

  // 3. 2.5D Sculpted Tabular Ice Floe Cross-Section (90% Underwater Ice Apron/Keel + 10% Snow-White Freeboard)
  const traceKeel = (): void => {
    ctx.beginPath();
    ctx.moveTo(floeLeft + 6, surfaceY);
    ctx.lineTo(floeLeft - 18, surfaceY + keelH * 0.48);
    ctx.lineTo(floeLeft + 22, surfaceY + keelH);
    ctx.lineTo(floeRight - 24, surfaceY + keelH * 0.92);
    ctx.lineTo(floeRight, surfaceY + keelH * 0.4);
    ctx.lineTo(floeRight - 6, surfaceY);
    ctx.closePath();
  };

  const keelGrad = ctx.createLinearGradient(floeLeft, surfaceY, floeRight, surfaceY + keelH);
  keelGrad.addColorStop(0, 'rgba(103, 232, 249, 0.68)');
  keelGrad.addColorStop(0.45, 'rgba(14, 165, 233, 0.48)');
  keelGrad.addColorStop(1, 'rgba(7, 89, 133, 0.36)');
  ctx.fillStyle = keelGrad;
  traceKeel();
  ctx.fill();

  // Sunlit left facet + deeper shaded right facet + animated caustic mottling on keel
  ctx.save();
  traceKeel();
  ctx.clip();
  ctx.fillStyle = 'rgba(186, 242, 255, 0.20)';
  ctx.beginPath();
  ctx.moveTo(floeLeft + 6, surfaceY);
  ctx.lineTo(floeLeft - 18, surfaceY + keelH * 0.48);
  ctx.lineTo((floeLeft + floeRight) * 0.48, surfaceY + keelH * 0.44);
  ctx.closePath();
  ctx.fill();
  drawDorsalCaustics(
    ctx,
    time,
    floeLeft - 18,
    floeRight,
    surfaceY,
    surfaceY + keelH * 0.72,
    0.24 * (1 - 0.74 * xrayAlpha),
    2.2
  );
  ctx.restore();

  traceKeel();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.62)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Crystalline keel facets
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.24)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(floeLeft + 6, surfaceY);
  ctx.lineTo((floeLeft + floeRight) * 0.48, surfaceY + keelH * 0.44);
  ctx.lineTo(floeRight - 24, surfaceY + keelH * 0.92);
  ctx.moveTo(floeLeft - 18, surfaceY + keelH * 0.48);
  ctx.lineTo((floeLeft + floeRight) * 0.48, surfaceY + keelH * 0.44);
  ctx.lineTo(floeRight - 6, surfaceY);
  ctx.stroke();

  // Snow-white 10% top freeboard ledge with sunlit warm-cream top rim & cool underside shadow bevel
  const snowGrad = ctx.createLinearGradient(0, surfaceY - freeboardH, 0, surfaceY + 4);
  snowGrad.addColorStop(0, '#fffdf7');
  snowGrad.addColorStop(0.65, '#f1f5f9');
  snowGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = snowGrad;
  rctx.roundRect(ctx, floeLeft, surfaceY - freeboardH, floeRight - floeLeft, freeboardH + 4, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 253, 245, 0.85)';
  ctx.fillRect(floeLeft + 8, surfaceY - freeboardH, floeRight - floeLeft - 16, 2.5);
  ctx.fillStyle = 'rgba(148, 184, 214, 0.58)';
  ctx.fillRect(floeLeft + 4, surfaceY - 4, floeRight - floeLeft - 8, 5);

  // Tier 2 Environmental Callout: 90% Underwater Ice Apron (HUD-safe, cinemaMode-gated)
  if (!cinemaMode && xrayAlpha <= 0.25) {
    const label = '90% Underwater Ice Apron';
    ctx.font = '700 11.5px "Nunito", sans-serif';
    const pillW = ctx.measureText(label).width + 18;
    const pillH = 22;
    const hudBottom = rctx.hudLayout?.bottomInset ?? (viewportWidth < 700 ? 330 : 175);
    const hudTop = rctx.hudLayout?.topInset ?? 74;
    const maxPillY = viewportHeight - hudBottom - pillH * 0.5 - 10;
    const minPillY = hudTop + pillH * 0.5 + 10;
    const rawPillY = surfaceY + keelH * 0.55;
    const pillCy = Math.max(minPillY, Math.min(maxPillY, rawPillY));
    const pillCx = Math.max(
      14 + pillW * 0.5,
      Math.min(viewportWidth - 14 - pillW * 0.5, (floeLeft + floeRight) * 0.5)
    );
    drawDottedCalloutLeader(
      ctx,
      pillCx,
      pillCy,
      layout.apronAnchor.x,
      Math.min(layout.apronAnchor.y, viewportHeight - hudBottom - 8),
      'rgba(125, 211, 252, 0.78)',
      '#7dd3fc'
    );
    ctx.fillStyle = 'rgba(4, 12, 28, 0.86)';
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.1;
    rctx.roundRect(ctx, pillCx - pillW * 0.5, pillCy - pillH * 0.5, pillW, pillH, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.textAlign = 'center';
    ctx.fillText(label, pillCx, pillCy + 4);
  }

  // 4. 3 Companion Pod Members (Tier B underwater on 2.5D depth planes) + acoustic call rings
  for (let i = 0; i < layout.companions.length; i++) {
    const comp = layout.companions[i]!;
    const depthMeta = computeEpisodeActorDepth('orca_wave_wash', i, 18, 'support');
    const cx = comp.x + Math.sin(time * 0.7 + i) * 10;
    const cy = comp.y + Math.cos(time * 0.6 + i) * 6;
    const podInspect = beginHeroInspect(ctx, rctx, false, ORCA_POD_HERO);
    drawSideProfileOrca(
      ctx,
      cx,
      cy,
      comp.length,
      -0.08,
      time + i,
      xrayAlpha * 0.4,
      'B',
      Math.max(0.28, comp.alpha * depthMeta.alpha)
    );
    endHeroInspect(ctx, podInspect);

    const pulse = (time * 0.55 + i * 0.33) % 1;
    const ringAlpha = (1 - pulse) * (0.28 + ep.callPulse * 0.42);
    ctx.strokeStyle = `rgba(125, 211, 252, ${ringAlpha.toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx + comp.length * 0.32, cy, 10 + pulse * 36, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 5. Weddell Seal (Tier A/B) atop the ice ledge
  const sealInspect = beginHeroInspect(ctx, rctx, true, ORCA_SEAL_HERO);
  drawSideProfileSeal(ctx, layout.sealX, layout.sealY, layout.sealScale, layout.spyBell, time, xrayAlpha);
  endHeroInspect(ctx, sealInspect);

  // 6. Lead Type B1 Orca (Tier A + 5-layer X-Ray) peering over the ice ledge
  const leadInspect = beginHeroInspect(ctx, rctx, true, ORCA_POD_HERO);
  const organs = drawSideProfileOrca(
    ctx,
    layout.leadX,
    layout.leadY,
    layout.leadLength,
    -1.24,
    time,
    xrayAlpha,
    'A',
    1,
    surfaceY
  );
  endHeroInspect(ctx, leadInspect);

  // Physical surface break: foaming waterline collar, animated ripple rings & cascading droplets
  const breakStrength = 0.45 + 0.55 * layout.spyBell;
  const breakFade = Math.max(0, 1 - 0.7 * xrayAlpha);
  if (breakFade > 0.02) {
    ctx.save();
    ctx.globalAlpha *= breakFade;
    const collarX = layout.leadX + 10;
    const collarY = surfaceY + 2;

    // Foaming white splash collar around emerging torso
    ctx.fillStyle = `rgba(235, 250, 255, ${(0.68 * breakStrength).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(collarX, collarY, 26 + layout.spyBell * 10, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2 animated expanding elliptical ripple rings driven by time
    for (let r = 0; r < 2; r++) {
      const rp = (time * 0.65 + r * 0.5) % 1;
      const rx = 30 + rp * (28 + layout.spyBell * 16);
      const ry = 5.5 + rp * 5.2;
      ctx.strokeStyle = `rgba(224, 248, 255, ${((1 - rp) * 0.62 * breakStrength).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(collarX, collarY, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Cascading water droplets sliding from emerging head/rostrum back to surfaceY
    const riseTop = Math.min(surfaceY - 12, layout.leadY - layout.leadLength * 0.34);
    ctx.fillStyle = `rgba(224, 248, 255, ${(0.82 * breakStrength).toFixed(3)})`;
    for (let d = 0; d < 7; d++) {
      const dt = (time * 1.45 + d * 0.143) % 1;
      const dx = collarX - 18 + d * 6.2 + Math.sin(d * 2.1 + time * 2) * 2.2;
      const dy = riseTop + dt * (surfaceY - riseTop + 2);
      ctx.beginPath();
      ctx.arc(dx, dy, 1.3 + (1 - dt) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 7. Clipped 2.5D Foreground Water Column (strictly below waterline, before pills)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, viewportHeight);
  for (let x = 0; x <= viewportWidth + 24; x += 24) {
    ctx.lineTo(x, waveY(x));
  }
  ctx.lineTo(viewportWidth, viewportHeight);
  ctx.closePath();
  ctx.clip();
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: viewportWidth,
    height: viewportHeight,
    time,
    pass: 'fg',
    preset: 'underIce',
    xrayAlpha,
    surfaceY,
  });
  ctx.restore();

  // 8. Layer 5 Upright Museum Pills (respecting HUD exclusions)
  if (!suppressPills && !cinemaMode && xrayAlpha > 0.05) {
    const pills: XrayOrganPillInput[] = [
      {
        organ: organs.melon,
        slot: { x: organs.melon.x - 84, y: organs.melon.y - 46 },
        text: 'Melon (sonar)',
        color: '#38e8ff',
      },
      {
        organ: organs.skull,
        slot: { x: organs.skull.x - 76, y: organs.skull.y - 8 },
        text: 'Skull',
        color: '#e2f4ff',
      },
      {
        organ: organs.heart,
        slot: { x: organs.heart.x - 84, y: organs.heart.y + 34 },
        text: '♥ Heart',
        color: '#ff5c7c',
      },
      {
        organ: organs.spine,
        slot: { x: organs.spine.x - 72, y: organs.spine.y + 78 },
        text: 'Spine',
        color: '#e2f4ff',
      },
      {
        organ: layout.sealAnchor,
        slot: { x: layout.sealAnchor.x + 18, y: layout.sealAnchor.y - 54 },
        text: 'Weddell Seal • ♥ 38 bpm',
        color: '#ff5c7c',
      },
    ];
    const pillHeroes: Array<readonly EpisodeFeatureId[] | null> = [
      ORCA_POD_HERO,
      ORCA_POD_HERO,
      ORCA_POD_HERO,
      ORCA_POD_HERO,
      ORCA_SEAL_HERO,
    ];
    drawXrayOrganPills(ctx, rctx, pills, viewportWidth, viewportHeight, xrayAlpha, {
      rightMargin: 28,
      onHero: pillHeroes,
    });
  }

  // 9. Hover Outlines in Side View
  if (hoveredTarget?.kind === 'episode_feature') {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.92)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 5]);
    if (hoveredTarget.featureId === 'orca_wave_seal') {
      const ringInspect = beginHeroInspect(ctx, rctx, false, ORCA_SEAL_HERO);
      ctx.beginPath();
      ctx.ellipse(layout.sealAnchor.x, layout.sealAnchor.y, 44, 24, 0, 0, Math.PI * 2);
      ctx.stroke();
      endHeroInspect(ctx, ringInspect);
    } else if (hoveredTarget.featureId === 'orca_wave_pod') {
      const ringInspect = beginHeroInspect(ctx, rctx, false, ORCA_POD_HERO);
      ctx.beginPath();
      ctx.ellipse(layout.leadX, layout.leadY, 34, layout.leadLength * 0.48, -0.25, 0, Math.PI * 2);
      ctx.stroke();
      for (const comp of layout.companions) {
        ctx.beginPath();
        ctx.ellipse(comp.x, comp.y, comp.length * 0.48, 22, -0.08, 0, Math.PI * 2);
        ctx.stroke();
      }
      endHeroInspect(ctx, ringInspect);
    } else if (hoveredTarget.featureId === 'orca_wave_floe') {
      rctx.roundRect(ctx, layout.floeRect.x - 4, layout.floeRect.y - 4, layout.floeRect.w + 8, layout.floeRect.h + 8, 12);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.restore();
}


/**
 * Renders Episode 6: Antarctic Orca Wave-Washing from a ~75° tilted aerial drone perspective.
 */
export function drawOrcaWaveWashEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: OrcaWaveWashState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  viewportWidth: number,
  viewportHeight: number,
  time: number,
  xrayAlpha: number,
  cinemaMode: boolean
): void {
  const spyCamMix = computeOrcaSpyCamMix(ep.storyTimeSec);
  if (spyCamMix >= 0.999) {
    drawOrcaSpyhopSideStage(
      ctx,
      rctx,
      ep,
      hoveredTarget,
      viewportWidth,
      viewportHeight,
      time,
      xrayAlpha,
      cinemaMode,
      false
    );
    return;
  }

  const proj = (sx: number, sy: number, zm: number): { x: number; y: number } =>
    projectAerialToScreen(sx, sy, zm, ep.anchorX, cameraX, viewportHeight);

  ctx.save();
  if (spyCamMix > 0.001) {
    ctx.translate(0, -spyCamMix * 26);
  }

  // 1. Sunlit Glacial Teal-Indigo Aerial Ocean + Golden-Hour Sun Glints & Faceted Brash Ice
  const seaGrad = ctx.createLinearGradient(0, 0, viewportWidth, viewportHeight);
  seaGrad.addColorStop(0, '#11628b');
  seaGrad.addColorStop(0.52, '#093e62');
  seaGrad.addColorStop(1, '#05223b');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, 0, viewportWidth, viewportHeight);

  // Q9: Aerial ~75° camera uses below-surface depth attenuation/haze (no horizontal parallax or fg bokeh over ice floes)
  const subSurfaceHazeA = 0.24 * (1 - 0.74 * xrayAlpha);
  if (subSurfaceHazeA > 0.01) {
    const deepHaze = ctx.createRadialGradient(
      viewportWidth * 0.56,
      viewportHeight * 0.62,
      Math.min(viewportWidth, viewportHeight) * 0.08,
      viewportWidth * 0.52,
      viewportHeight * 0.55,
      Math.max(viewportWidth, viewportHeight) * 0.72
    );
    deepHaze.addColorStop(0, `rgba(14, 116, 144, ${(subSurfaceHazeA * 0.55).toFixed(3)})`);
    deepHaze.addColorStop(0.55, `rgba(6, 48, 78, ${(subSurfaceHazeA * 0.85).toFixed(3)})`);
    deepHaze.addColorStop(1, `rgba(3, 19, 36, ${subSurfaceHazeA.toFixed(3)})`);
    ctx.fillStyle = deepHaze;
    ctx.fillRect(0, 0, viewportWidth, viewportHeight);
  }

  // Soft low-angle NW polar golden-hour sun wash
  const sunGlow = ctx.createRadialGradient(
    viewportWidth * 0.12,
    viewportHeight * 0.08,
    24,
    viewportWidth * 0.12,
    viewportHeight * 0.08,
    viewportWidth * 0.65
  );
  sunGlow.addColorStop(0, 'rgba(255, 240, 204, 0.14)');
  sunGlow.addColorStop(0.45, 'rgba(125, 226, 248, 0.06)');
  sunGlow.addColorStop(1, 'rgba(5, 34, 59, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, viewportWidth, viewportHeight);

  // Directional glacial swell ridges (time-driven so boundary holds stay fluid)
  ctx.strokeStyle = 'rgba(138, 232, 255, 0.10)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 10; row++) {
    const baseY = ((row + 0.4) / 10) * viewportHeight;
    ctx.beginPath();
    for (let px = 0; px <= viewportWidth; px += 34) {
      const wy = baseY + Math.sin(px * 0.014 - time * 1.05 + row * 0.9) * 8;
      if (px === 0) ctx.moveTo(px, wy);
      else ctx.lineTo(px, wy);
    }
    ctx.stroke();
  }

  // Champagne-gold polar sun sparkles twinkling across swell crests
  for (let i = 0; i < 36; i++) {
    const speed = 1.4 + orcaSceneHash(i * 61 + 3) * 1.8;
    const phase = orcaSceneHash(i * 53 + 4) * Math.PI * 2;
    const twinkle = Math.max(0, Math.sin(time * speed + phase));
    if (twinkle < 0.35) continue;
    const gx = orcaSceneHash(i * 31 + 2) * viewportWidth * 0.82;
    const gy = orcaSceneHash(i * 41 + 9) * viewportHeight;
    const sz = 1.4 + orcaSceneHash(i * 71 + 5) * 2.2;
    ctx.fillStyle = `rgba(255, 244, 214, ${(twinkle - 0.35) * 0.82})`;
    ctx.beginPath();
    ctx.ellipse(gx, gy, sz * 2.2, sz * 0.65, -0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Faceted mini brash-ice cubes (turquoise underwater skirt + sunlit cream top)
  for (let i = 0; i < 24; i++) {
    const fx = orcaSceneHash(i * 11 + ep.floeSeed * 0.01 + 1);
    const fy = orcaSceneHash(i * 17 + ep.floeSeed * 0.02 + 3);
    const bx = -420 + fx * 650 + Math.sin(time * 0.45 + i) * 5;
    const by = -245 + fy * 490 + Math.cos(time * 0.38 + i) * 3;
    const bp = proj(bx, by, 0);
    if (bp.x < -30 || bp.x > viewportWidth + 30) continue;
    const r = 4.5 + (i % 4) * 2.2;
    const rot = fx * Math.PI * 2;
    const shardPts = generateOrganicIcePolygon(r, r * 0.78, ep.floeSeed + i * 19, 6);
    ctx.save();
    ctx.translate(bp.x, bp.y);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.30)';
    tracePolygon(ctx, shardPts, -1, 2.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(248, 252, 255, 0.88)';
    tracePolygon(ctx, shardPts);
    ctx.fill();
    ctx.restore();
  }

  // 2. Crisp 2-Tier Faceted Underwater Turquoise Ice Shelves (replacing blurry radial glow)
  const coastBaseX = proj(ep.fastIceEdgeX, 0, 0).x;
  const floeScreen = proj(ep.floeX, ep.floeY, 0);
  const floeTiltShift = (ep.floeTiltDeg / 26) * 10;
  const floeRx = ep.floeHalfW;
  const floeRy = ep.floeHalfH * AERIAL_TILT_Y_SCALE;
  const floePts = generateOrganicIcePolygon(floeRx, floeRy, ep.floeSeed, 14);
  const outerShelfPts = generateOrganicIcePolygon(floeRx * 1.22, floeRy * 1.22, ep.floeSeed, 14);
  const innerShelfPts = generateOrganicIcePolygon(floeRx * 1.11, floeRy * 1.11, ep.floeSeed, 14);

  ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
  tracePolygon(ctx, outerShelfPts, floeScreen.x - 6, floeScreen.y + 10);
  ctx.fill();

  ctx.fillStyle = 'rgba(34, 211, 238, 0.36)';
  tracePolygon(ctx, innerShelfPts, floeScreen.x - 3, floeScreen.y + 6);
  ctx.fill();

  for (const slab of ep.calvedSlabs) {
    const sp = proj(slab.x, slab.y, 0);
    const slabApron = generateOrganicIcePolygon(
      slab.halfW * 1.16,
      slab.halfH * AERIAL_TILT_Y_SCALE * 1.16,
      ep.floeSeed + slab.id * 31,
      8
    );
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.rotate(slab.rotationRad);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.34)';
    tracePolygon(ctx, slabApron, -2, 5);
    ctx.fill();
    ctx.restore();
  }

  // 3. Deep Submerged Orcas (high-contrast charcoal silhouettes gliding visibly beneath the teal water)
  for (const orca of ep.pod) {
    if (orca.underIce || orca.z < -2.2) {
      const op = proj(orca.x, orca.y, orca.z);
      const leadInspect = orca === ep.pod[0] && beginHeroInspect(ctx, rctx, true, ORCA_POD_HERO);
      drawAerialOrca(ctx, orca, op.x, op.y, time, { xrayAlpha });
      endHeroInspect(ctx, leadInspect);
    }
  }

  // 4. Kelvin V-Wake Bubble Streams & Twin Fluke Vortices (during active Ch 1–2 abreast surge)
  if (ep.waveActive && ep.syncFactor > 0.3 && (ep.chapter === 1 || ep.chapter === 2)) {
    const wakeFade = Math.max(0, 1 - 0.68 * xrayAlpha);
    if (wakeFade > 0.02) {
      ctx.save();
      for (const orca of ep.pod) {
        if (orca.underIce || orca.speedNorm < 0.4 || Math.abs(orca.headingRad) > 0.35) continue;
        const op = proj(orca.x, orca.y, 0);

        // Dense-near -> sparse-far vanishing V-arm bubble streams
        for (const side of [-1, 1] as const) {
          for (let k = 0; k < 18; k++) {
            const t = (time * (0.95 + orca.speedNorm * 0.35) + k / 18 + orca.id * 0.13) % 1;
            if (t > 0.64 && k % 2 === 1) continue;
            const d = Math.pow(t, 1.55);
            const bx = op.x + 42 - d * 128;
            const by =
              op.y +
              side * (7 + d * 37) +
              Math.sin(k * 3.7 + time * 4.2 + orca.id) * (1.2 + d * 4.2);
            const r = Math.max(
              0.95,
              (1.5 + (k % 3) * 0.72) * (1 - t * 0.45) * (0.75 + ep.syncFactor * 0.35)
            );
            const a = Math.pow(1 - t, 1.5) * (0.36 + ep.syncFactor * 0.42) * wakeFade;
            ctx.fillStyle = `rgba(204, 244, 255, ${a.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(bx, by, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.strokeStyle = `rgba(103, 232, 249, ${(0.34 * orca.speedNorm * wakeFade).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        for (const side of [-1, 1] as const) {
          ctx.beginPath();
          ctx.arc(op.x - 78, op.y + side * 12, 7.5 + Math.sin(time * 8 + orca.id) * 2, 0, Math.PI * 1.6);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  // 5. Organic Undulating Antarctic Peninsula Coast & Continuous Mountain Massif
  drawOrganicAntarcticCoast(ctx, coastBaseX, viewportWidth, viewportHeight, ep.floeSeed + 101, time);

  // Calved drifting organic ice shards — pushed, lifted & tumbled by the soliton wave crest and orca pod
  if (ep.calvedSlabs.length > 0) {
    const orcaSlabRepulsors: RepulsorActor[] = [];
    for (let oi = 0; oi < ep.pod.length; oi++) {
      const o = ep.pod[oi]!;
      if (!o.underIce && o.z >= -2.2) {
        const op = proj(o.x, o.y, o.z);
        orcaSlabRepulsors.push({ x: op.x, y: op.y, rx: 56, ry: 26, strength: 34 });
      }
    }
    const crestScreenX = ep.waveActive ? proj(ep.waveCrestX, 0, ep.waveAmplitudeM).x : -9999;

    for (const slab of ep.calvedSlabs) {
      const sp = proj(slab.x, slab.y, 0.35);
      const rep = computeBodyRepulsionOffset(sp.x, sp.y, orcaSlabRepulsors, 1.0);
      let waveDx = 0;
      let waveLift = 0;
      let waveTumble = 0;
      if (ep.waveActive && ep.waveAmplitudeM > 0.25) {
        const distCrest = sp.x - crestScreenX;
        const crestEnv = Math.exp(-((distCrest * distCrest) / (82 * 82))) * ep.waveEnergy;
        waveDx = crestEnv * 22;
        waveLift = crestEnv * ep.waveAmplitudeM * 5.2;
        waveTumble = crestEnv * Math.sin(time * 5.5 + slab.id * 1.7) * 0.55;
      }
      const slabPts = generateOrganicIcePolygon(
        slab.halfW,
        slab.halfH * AERIAL_TILT_Y_SCALE,
        ep.floeSeed + slab.id * 31,
        6
      );
      ctx.save();
      ctx.translate(sp.x + rep.dx + waveDx, sp.y + rep.dy - waveLift);
      ctx.rotate(slab.rotationRad + waveTumble);
      ctx.fillStyle = '#79bddf';
      tracePolygon(ctx, slabPts, 2, 5);
      ctx.fill();
      ctx.fillStyle = '#eef7ff';
      tracePolygon(ctx, slabPts);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 249, 235, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Main Sculpted Tabular Pack-Ice Floe (warm NW sunlit cream -> cool sapphire-periwinkle SE shadow)
  ctx.save();
  ctx.translate(floeScreen.x, floeScreen.y - floeTiltShift * 0.4);
  ctx.fillStyle = '#79bddf';
  tracePolygon(ctx, floePts, 3, 8);
  ctx.fill();

  const floeGrad = ctx.createLinearGradient(-floeRx, -floeRy, floeRx, floeRy);
  floeGrad.addColorStop(0, '#fffaf0');
  floeGrad.addColorStop(0.45, '#eef7ff');
  floeGrad.addColorStop(1, '#b7d4ee');
  ctx.fillStyle = floeGrad;
  tracePolygon(ctx, floePts);
  ctx.fill();

  ctx.save();
  tracePolygon(ctx, floePts);
  ctx.clip();

  // Wind-carved sastrugi snow ridges
  ctx.strokeStyle = 'rgba(148, 190, 226, 0.44)';
  ctx.lineWidth = 1.6;
  for (let r = -2; r <= 2; r++) {
    ctx.beginPath();
    ctx.moveTo(-floeRx * 0.78, r * floeRy * 0.28 - 7);
    ctx.quadraticCurveTo(0, r * floeRy * 0.28 + 7, floeRx * 0.76, r * floeRy * 0.28 - 4);
    ctx.stroke();
  }

  // Soft recessed snow hollow beneath the Weddell seal
  const hollowGrad = ctx.createRadialGradient(8, 0, 4, 8, 0, Math.min(36, floeRx * 0.42));
  hollowGrad.addColorStop(0, 'rgba(130, 175, 214, 0.34)');
  hollowGrad.addColorStop(1, 'rgba(130, 175, 214, 0)');
  ctx.fillStyle = hollowGrad;
  ctx.beginPath();
  ctx.arc(8, 0, Math.min(36, floeRx * 0.42), 0, Math.PI * 2);
  ctx.fill();

  // Branching turquoise flexural fracture cracks right before/after calving
  if (ep.fractureGlow > 0.04) {
    ctx.strokeStyle = `rgba(14, 165, 233, ${Math.min(0.95, ep.fractureGlow)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-floeRx * 0.72, floeRy * 0.18);
    ctx.lineTo(-floeRx * 0.28, floeRy * 0.24);
    ctx.lineTo(-floeRx * 0.06, floeRy * 0.68);
    ctx.moveTo(-floeRx * 0.28, floeRy * 0.24);
    ctx.lineTo(floeRx * 0.20, -floeRy * 0.14);
    ctx.lineTo(floeRx * 0.64, -floeRy * 0.42);
    ctx.stroke();
  }

  // Foaming emerald-white overwash sweeping over the tilting snow slab
  if (ep.overwashProgress > 0.05) {
    const washW = floeRx * 2.15 * Math.min(1, ep.overwashProgress);
    const washGrad = ctx.createLinearGradient(-floeRx, 0, -floeRx + washW, 0);
    washGrad.addColorStop(0, 'rgba(20, 184, 166, 0.56)');
    washGrad.addColorStop(0.6, 'rgba(165, 243, 252, 0.68)');
    washGrad.addColorStop(1, 'rgba(255, 255, 255, 0.90)');
    ctx.fillStyle = washGrad;
    ctx.fillRect(-floeRx - 18, -floeRy - 18, washW + 18, (floeRy + 18) * 2);
  }
  ctx.restore();

  // Warm champagne-cream NW sunlit rim around the floe
  ctx.strokeStyle = 'rgba(255, 249, 235, 0.92)';
  ctx.lineWidth = 1.8;
  tracePolygon(ctx, floePts);
  ctx.stroke();
  ctx.restore();

  // 5b. Crimson Feeding Plume & Choppy Surface Churn (Capture Outcome in Ch 3)
  if (ep.sealState === 'captured' && ep.bloodPlumeRadius > 2) {
    const cp = proj(ep.captureX, ep.captureY, 0);
    const rx = ep.bloodPlumeRadius;
    const ry = rx * AERIAL_TILT_Y_SCALE;

    ctx.save();
    const eddies: readonly [number, number, number][] = [
      [0, 0, 1.0],
      [18 + Math.sin(time * 0.6) * 8, -12 + Math.cos(time * 0.5) * 6, 0.72],
      [26 + Math.cos(time * 0.55) * 10, 14 + Math.sin(time * 0.65) * 7, 0.66],
      [-14 + Math.sin(time * 0.7) * 6, 8, 0.58],
    ];
    for (const [ox, oy, scale] of eddies) {
      const ex = cp.x + ox;
      const ey = cp.y + oy;
      const erx = Math.max(6, rx * scale);
      const ery = Math.max(5, ry * scale);
      ctx.save();
      ctx.translate(ex, ey);
      ctx.scale(1, AERIAL_TILT_Y_SCALE);
      const grad = ctx.createRadialGradient(0, 0, erx * 0.08, 0, 0, erx);
      grad.addColorStop(0, 'rgba(153, 27, 27, 0.78)');
      grad.addColorStop(0.42, 'rgba(220, 38, 38, 0.54)');
      grad.addColorStop(0.75, 'rgba(239, 68, 68, 0.24)');
      grad.addColorStop(1, 'rgba(248, 113, 113, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, erx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      void ery;
    }

    ctx.strokeStyle = 'rgba(254, 202, 202, 0.72)';
    ctx.lineWidth = 2.0;
    for (let k = 0; k < 5; k++) {
      const arcAng = time * 1.45 + k * ((Math.PI * 2) / 5);
      const arcR = Math.min(rx * 0.72, 46);
      ctx.beginPath();
      ctx.ellipse(
        cp.x,
        cp.y,
        arcR,
        arcR * AERIAL_TILT_Y_SCALE,
        0,
        arcAng,
        arcAng + 0.52
      );
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(254, 226, 226, 0.75)';
    for (let d = 0; d < 10; d++) {
      const a = time * 1.15 + d * 0.63;
      const dist = rx * (0.25 + (d % 4) * 0.14);
      const dx = cp.x + Math.cos(a) * dist;
      const dy = cp.y + Math.sin(a) * dist * AERIAL_TILT_Y_SCALE;
      ctx.beginPath();
      ctx.arc(dx, dy, 1.8 + (d % 3) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 6. Surface & Near-Surface Type B1 Orcas
  for (const orca of ep.pod) {
    if (!orca.underIce && orca.z >= -2.2) {
      const op = proj(orca.x, orca.y, orca.z);
      const leadInspect = orca === ep.pod[0] && beginHeroInspect(ctx, rctx, true, ORCA_POD_HERO);
      drawAerialOrca(ctx, orca, op.x, op.y, time, {
        xrayAlpha,
        callPulse: orca.id === 0 ? ep.callPulse : 0,
      });
      endHeroInspect(ctx, leadInspect);
    }
  }

  // 7. Constructive Soliton Wave Crest (emerald-teal trough -> turquoise shoulder -> frothy whitecap + spray)
  if (ep.waveActive && ep.waveAmplitudeM > 0.25) {
    const crestCenter = proj(ep.waveCrestX, 0, ep.waveAmplitudeM);
    const crestHalfSpan = 168;
    const crestHeightPx = ep.waveAmplitudeM * 11.5;

    ctx.save();
    const crestGrad = ctx.createLinearGradient(
      crestCenter.x - 42,
      0,
      crestCenter.x + 16,
      0
    );
    crestGrad.addColorStop(0, 'rgba(6, 78, 99, 0)');
    crestGrad.addColorStop(0.38, `rgba(13, 148, 136, ${0.44 * ep.waveEnergy})`);
    crestGrad.addColorStop(0.75, `rgba(56, 232, 255, ${0.68 * ep.waveEnergy})`);
    crestGrad.addColorStop(0.95, `rgba(248, 253, 255, ${0.94 * ep.waveEnergy})`);
    crestGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = crestGrad;
    ctx.beginPath();
    ctx.moveTo(crestCenter.x - 42, crestCenter.y - crestHalfSpan);
    ctx.quadraticCurveTo(
      crestCenter.x + 16,
      crestCenter.y,
      crestCenter.x - 42,
      crestCenter.y + crestHalfSpan
    );
    ctx.lineTo(crestCenter.x + 10, crestCenter.y + crestHalfSpan - 8);
    ctx.quadraticCurveTo(
      crestCenter.x + 28,
      crestCenter.y - crestHeightPx * 0.25,
      crestCenter.x + 10,
      crestCenter.y - crestHalfSpan + 8
    );
    ctx.closePath();
    ctx.fill();

    // Crisp whitecap crest line
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.95 * ep.waveEnergy})`;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(crestCenter.x + 4, crestCenter.y - crestHalfSpan + 10);
    ctx.quadraticCurveTo(
      crestCenter.x + 24,
      crestCenter.y - crestHeightPx * 0.3,
      crestCenter.x + 4,
      crestCenter.y + crestHalfSpan - 10
    );
    ctx.stroke();

    // Flying spray droplets ahead of the crest
    ctx.fillStyle = `rgba(240, 252, 255, ${0.84 * ep.waveEnergy})`;
    for (let d = 0; d < 16; d++) {
      const ny = (d / 15) * 2 - 1;
      const curveX = (1 - ny * ny) * 16;
      const jitter = Math.sin(time * 9 + d * 2.1) * 5;
      ctx.beginPath();
      ctx.arc(
        crestCenter.x + 12 + curveX + jitter,
        crestCenter.y + ny * crestHalfSpan * 0.82,
        1.5 + (d % 3) * 0.75,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  }

  // 8. Fluke-Slap Bubble-Burst Rings (Ch 3)
  for (const ring of ep.bubbleRings) {
    const rp = proj(ring.x, ring.y, 0);
    ctx.strokeStyle = `rgba(186, 246, 255, ${ring.alpha * 0.78})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(rp.x, rp.y, ring.radiusPx, ring.radiusPx * AERIAL_TILT_Y_SCALE, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = `rgba(224, 247, 255, ${ring.alpha * 0.25})`;
    ctx.beginPath();
    ctx.ellipse(rp.x, rp.y, ring.radiusPx * 0.68, ring.radiusPx * 0.68 * AERIAL_TILT_Y_SCALE, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 9. Weddell Seal (on floe with tilt-synced brace/scramble, washed off, or fast-ice haul-out splash)
  const sealPos = proj(ep.sealX, ep.sealY, ep.sealZ);
  const sealInspect = beginHeroInspect(ctx, rctx, true, ORCA_SEAL_HERO);
  const floeStress = Math.min(1, Math.abs(ep.floeTiltDeg) / 16 + ep.overwashProgress * 0.8);
  const isBracingOnFloe =
    (ep.sealState === 'resting' || ep.sealState === 'bracing' || ep.sealState === 'sliding') && floeStress > 0.12;
  ctx.save();
  if (isBracingOnFloe) {
    const scrambleX = Math.sin(time * 16) * 2.4 * floeStress;
    const scrambleY = Math.cos(time * 19) * 1.4 * floeStress;
    ctx.translate(sealPos.x + scrambleX, sealPos.y + scrambleY);
    ctx.rotate((ep.floeTiltDeg / 26) * 0.28 + Math.sin(time * 14) * 0.08 * floeStress);
    drawAerialWeddellSeal(ctx, ep, 0, 0, time, xrayAlpha);
    // Scrambling snow-spray flecks kicked up by foreflippers as the floe tilts/fractures
    ctx.fillStyle = `rgba(240, 250, 255, ${(0.65 * floeStress).toFixed(3)})`;
    for (let k = 0; k < 5; k++) {
      const ka = time * 8 + k * 1.3;
      ctx.beginPath();
      ctx.arc(-8 + Math.cos(ka) * (10 + k * 2.5), 4 + Math.sin(ka) * 6, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    drawAerialWeddellSeal(ctx, ep, sealPos.x, sealPos.y, time, xrayAlpha);
  }
  ctx.restore();
  endHeroInspect(ctx, sealInspect);

  // Fast-ice haul-out splash ring & droplets when the Weddell seal climbs onto anchored coastal ice
  if (ep.chapter === 3 && ep.sealX > ep.fastIceEdgeX - 38) {
    const haulPos = proj(ep.fastIceEdgeX - 4, ep.sealY, 0);
    const haulProg = Math.max(0, Math.min(1.2, (ep.sealX - (ep.fastIceEdgeX - 30)) / 52));
    const haulEv: WaterlineCrossEvent = { x: haulPos.x, tCross: 0, strength: 1.1, radius: 42, direction: 'up' };
    const haulCrown = computeSplashCrown(haulEv, haulPos.y, haulProg, 10);
    if (haulCrown.active) {
      ctx.save();
      if (haulCrown.ringAlpha > 0.02) {
        ctx.strokeStyle = `rgba(224, 248, 255, ${haulCrown.ringAlpha.toFixed(3)})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(haulPos.x, haulPos.y, haulCrown.ringRadiusX, haulCrown.ringRadiusX * AERIAL_TILT_Y_SCALE, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const d of haulCrown.droplets) {
        ctx.fillStyle = `rgba(248, 253, 255, ${d.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Subtle gliding Antarctic Petrel overhead with soft cast shadow (aerial scale cue)
  {
    const petrelU = ((time * 0.042) % 1.35) - 0.15;
    const bx = petrelU * viewportWidth;
    const by = viewportHeight * 0.20 + Math.sin(time * 0.7) * 24;
    const flap = Math.sin(time * 3.8) * 4.5;

    ctx.save();
    ctx.translate(bx + 26, by + 56);
    ctx.fillStyle = 'rgba(4, 18, 34, 0.16)';
    ctx.beginPath();
    ctx.moveTo(-13, 0);
    ctx.quadraticCurveTo(0, -4, 13, 0);
    ctx.quadraticCurveTo(0, 3, -13, 0);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(0.08);
    ctx.strokeStyle = '#fef6e4';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-15, flap);
    ctx.quadraticCurveTo(-5, -4.5, 0, 0);
    ctx.quadraticCurveTo(5, -4.5, 15, flap);
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.2, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle refuge caption on anchored coastal land in Ch 3
  if (ep.chapter === 3) {
    const labelPos = proj(ep.fastIceEdgeX + 46, -42, 1.2);
    if (labelPos.x < viewportWidth - 45) {
      ctx.font = '700 11.5px "Outfit", "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = 'rgba(14, 116, 144, 0.94)';
      ctx.textAlign = 'center';
      ctx.fillText('ANTARCTIC COAST', labelPos.x, labelPos.y);
    }
  }

  // 10. Hydrodynamic & Sub-Ice Radiographic X-Ray Overlay + Layer 5 Upright Museum Pills
  if (xrayAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha = xrayAlpha;

    // Reveal sub-ice orcas glowing right through the opaque white snow cap!
    for (const orca of ep.pod) {
      if (orca.underIce) {
        const op = proj(orca.x, orca.y, orca.z);
        const leadInspect = orca === ep.pod[0] && beginHeroInspect(ctx, rctx, false, ORCA_POD_HERO);
        drawAerialOrca(ctx, orca, op.x, op.y, time, { xraySubIce: true });
        endHeroInspect(ctx, leadInspect);
      }
    }

    // Constructive phase-alignment dashed link + forward energy vectors during Ch 1–2 surge
    if (ep.waveActive && ep.syncFactor > 0.4 && (ep.chapter === 1 || ep.chapter === 2)) {
      const p0 = proj(ep.pod[0]!.x, ep.pod[0]!.y, ep.pod[0]!.z);
      const p3 = proj(ep.pod[3]!.x, ep.pod[3]!.y, ep.pod[3]!.z);
      ctx.strokeStyle = 'rgba(56, 232, 255, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.stroke();
      ctx.setLineDash([]);

      for (const orca of ep.pod) {
        if (orca.underIce || Math.abs(orca.headingRad) > 0.35) continue;
        const op = proj(orca.x, orca.y, orca.z);
        ctx.strokeStyle = 'rgba(165, 243, 252, 0.92)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(op.x + 62, op.y);
        ctx.lineTo(op.x + 96, op.y);
        ctx.lineTo(op.x + 88, op.y - 5);
        ctx.moveTo(op.x + 96, op.y);
        ctx.lineTo(op.x + 88, op.y + 5);
        ctx.stroke();
      }
    }

    ctx.restore();

    // Layer 5 Upright Museum-Diagram Pills (canvas-callouts-spec.md)
    if (!cinemaMode && spyCamMix <= 0.5) {
      const pills: XrayOrganPillInput[] = [];
      const pillHeroes: Array<readonly EpisodeFeatureId[] | null> = [];
      const lead = ep.pod[0];
      if (lead) {
        const lp = proj(lead.x, lead.y, lead.z);
        pills.push({
          organ: { x: lp.x, y: lp.y },
          slot: { x: lp.x - 42, y: lp.y - 46 },
          text: `Type B1 Pod • ${Math.round(ep.syncFactor * 100)}% Sync`,
          color: '#38e8ff',
        });
        pillHeroes.push(ORCA_POD_HERO);
      }
      if (ep.sealState !== 'captured') {
        const sealBpm = ep.sealState === 'swimming' ? 84 : ep.sealState === 'escaped' ? 62 : 38;
        pills.push({
          organ: { x: sealPos.x, y: sealPos.y },
          slot: { x: sealPos.x + 18, y: sealPos.y - 48 },
          text: `Weddell Seal • ♥ ${sealBpm} bpm`,
          color: '#ff5c7c',
        });
        pillHeroes.push(ORCA_SEAL_HERO);
      }
      if (ep.waveActive && ep.waveAmplitudeM > 0.35) {
        const wp = proj(ep.waveCrestX, -20, ep.waveAmplitudeM);
        pills.push({
          organ: { x: wp.x, y: wp.y },
          slot: { x: wp.x - 16, y: wp.y + 54 },
          text: `Soliton Crest • +${ep.waveAmplitudeM.toFixed(1)} m`,
          color: '#f6e5b3',
        });
      }
      pills.push({
        organ: { x: floeScreen.x, y: floeScreen.y + 18 },
        slot: { x: floeScreen.x + 28, y: floeScreen.y + 58 },
        text: `Ice Floe • ${Math.round(ep.floeRemainingPct)}% Area`,
        color: '#7dd3fc',
      });
      while (pillHeroes.length < pills.length) pillHeroes.push(null);
      drawXrayOrganPills(ctx, rctx, pills, viewportWidth, viewportHeight, xrayAlpha, {
        rightMargin: 28,
        onHero: pillHeroes,
      });
    }
  }

  // 10b. Left-docked Side-Profile Wave-Lift Inset (always visible during Ch 2–3 passes, enhanced in X-Ray)
  // Fades while a hero is magnified (Decision 4) so the 2× view has the whole frame.
  const insetFade = 1 - heroInspectT(rctx);
  if ((ep.chapter === 1 || ep.chapter === 2) && viewportWidth >= 720 && !cinemaMode && insetFade > 0.02) {
    ctx.save();
    ctx.globalAlpha *= insetFade;
    drawSideProfileWaveInset(ctx, rctx, ep, viewportWidth, viewportHeight, xrayAlpha);
    ctx.restore();
  }

  // 11. Hover Outlines for all 4 Independent Clickable Targets
  if (hoveredTarget?.kind === 'episode_feature') {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.92)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 5]);
    if (hoveredTarget.featureId === 'orca_wave_seal' && ep.sealState !== 'captured') {
      const ringInspect = beginHeroInspect(ctx, rctx, false, ORCA_SEAL_HERO);
      ctx.beginPath();
      ctx.ellipse(sealPos.x, sealPos.y, 38, 24, 0, 0, Math.PI * 2);
      ctx.stroke();
      endHeroInspect(ctx, ringInspect);
    } else if (hoveredTarget.featureId === 'orca_wave_pod') {
      for (const orca of ep.pod) {
        const op = proj(orca.x, orca.y, orca.z);
        const ringInspect = orca === ep.pod[0] && beginHeroInspect(ctx, rctx, false, ORCA_POD_HERO);
        ctx.beginPath();
        ctx.ellipse(op.x, op.y, 64, 30, orca.headingRad, 0, Math.PI * 2);
        ctx.stroke();
        endHeroInspect(ctx, ringInspect);
      }
    } else if (hoveredTarget.featureId === 'orca_wave_crest' && ep.waveActive) {
      const cp = proj(ep.waveCrestX, 0, ep.waveAmplitudeM);
      rctx.roundRect(ctx, cp.x - 32, cp.y - 162, 64, 324, 24);
      ctx.stroke();
    } else if (hoveredTarget.featureId === 'orca_wave_floe') {
      const hoverFloePts = generateOrganicIcePolygon(floeRx + 8, floeRy + 8, ep.floeSeed, 14);
      tracePolygon(ctx, hoverFloePts, floeScreen.x, floeScreen.y - floeTiltShift * 0.4);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 12. Aerial 10 m Drone Scale Bar (left-aligned cleanly without floating clutter)
  if (!cinemaMode) {
    const scaleBarX = 20;
    const scaleBarY = viewportHeight - 144;
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(scaleBarX, scaleBarY - 4);
    ctx.lineTo(scaleBarX, scaleBarY);
    ctx.lineTo(scaleBarX + 68, scaleBarY);
    ctx.lineTo(scaleBarX + 68, scaleBarY - 4);
    ctx.stroke();
    ctx.font = '700 12px "Outfit", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = 'rgba(240, 249, 255, 0.92)';
    ctx.textAlign = 'left';
    ctx.fillText('10 m • ~75° Aerial Drone', scaleBarX, scaleBarY - 9);
    ctx.restore();
  }

  ctx.restore();

  if (spyCamMix > 0.001) {
    ctx.save();
    ctx.globalAlpha *= spyCamMix;
    ctx.translate(0, (1 - spyCamMix) * 26);
    drawOrcaSpyhopSideStage(
      ctx,
      rctx,
      ep,
      hoveredTarget,
      viewportWidth,
      viewportHeight,
      time,
      xrayAlpha,
      cinemaMode,
      spyCamMix <= 0.5
    );
    ctx.restore();
  }
}


// ---------------------------------------------------------------------------
// Episode 11: Blue Whale — "The Biggest Gulp on Earth"
// ---------------------------------------------------------------------------

/** Deterministic hash in [0, 1) so krill, speckles, and motes never shimmer between frames. */
function bwHash(i: number, k: number): number {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
}


const BLUE_WHALE_KRILL = Array.from({ length: 280 }, (_, i) => {
  const a = bwHash(i, 1) * Math.PI * 2;
  const r = Math.sqrt(bwHash(i, 2));
  return {
    ox: Math.cos(a) * r,
    oy: Math.sin(a) * r * 0.62,
    ph: bwHash(i, 3) * Math.PI * 2,
    sp: 0.6 + bwHash(i, 4),
    th: bwHash(i, 5),
    shade: bwHash(i, 6),
  };
});


const BLUE_WHALE_SPECKLES = Array.from({ length: 76 }, (_, i) => ({
  x: -0.44 + bwHash(i, 7) * 0.86,
  y: -0.05 + bwHash(i, 8) * 0.09,
  r: 0.004 + bwHash(i, 9) * 0.007,
}));


const BLUE_WHALE_MOTES = Array.from({ length: 80 }, (_, i) => ({
  x: bwHash(i, 10),
  y: bwHash(i, 11),
  s: 0.6 + bwHash(i, 12) * 1.6,
}));


function bwLerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}


function bwClamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}


/** Rotates a body-local point by `pitch` and scales by `L`, returning screen coordinates around (cx, cy). */
function bwToScreen(
  cx: number,
  cy: number,
  L: number,
  pitch: number,
  lx: number,
  ly: number
): { x: number; y: number } {
  const c = Math.cos(pitch);
  const s = Math.sin(pitch);
  return { x: cx + (lx * c - ly * s) * L, y: cy + (lx * s + ly * c) * L };
}


function bwArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  w: number
): void {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(a - 0.45) * 11, y2 - Math.sin(a - 0.45) * 11);
  ctx.lineTo(x2 - Math.cos(a + 0.45) * 11, y2 - Math.sin(a + 0.45) * 11);
  ctx.closePath();
  ctx.fill();
}


/**
 * Draws the side-view blue whale in body-length units: edge-on beating flukes, mottled body,
 * articulated lower jaw with baleen comb, ballooning ventral-pleat pouch (translucent with
 * swirling krill in X-Ray), rolling pectoral flipper, and the X-Ray heart beating at live bpm.
 */
function drawBlueWhaleBody(
  ctx: CanvasRenderingContext2D,
  ep: BlueWhaleGulpState,
  cx: number,
  cy: number,
  time: number,
  xrayAlpha: number
): void {
  const L = ep.bodyLengthPx;
  const geo = computeBlueWhaleJawGeometry(ep.gape, ep.pouchInflation);
  const { hinge, jawTip: J, navel: B, pouchCtrl: C } = geo;
  const xa = bwClamp01(xrayAlpha);
  const px = 1 / L; // one screen pixel in body units

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ep.pitchRad);
  ctx.scale(L, L);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Body silhouette with the articulated lower jaw and inflatable pouch outline
  const body = new Path2D();
  body.moveTo(-0.48, -0.008);
  body.bezierCurveTo(-0.36, -0.03, -0.2, -0.064, 0.02, -0.066);
  body.bezierCurveTo(0.2, -0.066, 0.36, -0.05, 0.5, -0.004);
  body.quadraticCurveTo(0.505, 0.004, 0.495, 0.008);
  body.lineTo(hinge.x + 0.02, 0.012);
  body.lineTo(hinge.x, hinge.y);
  body.lineTo(J.x, J.y);
  body.quadraticCurveTo(C.x, C.y, B.x, B.y);
  body.bezierCurveTo(-0.2, 0.06, -0.38, 0.03, -0.48, 0.008);
  body.closePath();

  const innerStart = { x: hinge.x - 0.01, y: 0.03 };
  const innerEnd = { x: B.x + 0.01, y: 0.045 };
  const pouchPath = new Path2D();
  pouchPath.moveTo(innerStart.x, innerStart.y);
  pouchPath.lineTo(J.x, J.y);
  pouchPath.quadraticCurveTo(C.x, C.y, B.x, B.y);
  pouchPath.lineTo(innerEnd.x, innerEnd.y);
  pouchPath.closePath();
  const stretch = bwClamp01(ep.pouchInflation);

  const flukeA = Math.sin(time * ep.flukeRate * 2.2) * 0.32;
  const flukePath = new Path2D();
  flukePath.moveTo(0.02, 0);
  flukePath.quadraticCurveTo(-0.04, -0.012, -0.1, -0.006);
  flukePath.quadraticCurveTo(-0.07, 0, -0.1, 0.008);
  flukePath.quadraticCurveTo(-0.04, 0.014, 0.02, 0);

  // ---- Exterior skin: fades to a translucent glass shell as X-Ray turns on (like the Hero Divers) ----
  ctx.save();
  ctx.globalAlpha = 1 - xa * 0.74;

  ctx.save();
  ctx.translate(-0.47, 0);
  ctx.rotate(flukeA);
  ctx.fillStyle = '#3f5c78';
  ctx.fill(flukePath);
  ctx.restore();

  const grad = ctx.createLinearGradient(0, -0.07, 0, 0.09);
  grad.addColorStop(0, '#2f4a66');
  grad.addColorStop(0.45, '#5b7a99');
  grad.addColorStop(1, '#9fb4c8');
  ctx.fillStyle = grad;
  ctx.fill(body);

  ctx.save();
  ctx.clip(body);
  ctx.fillStyle = 'rgba(203, 213, 225, 0.22)';
  for (const sp of BLUE_WHALE_SPECKLES) {
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y, sp.r * 1.6, sp.r, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (ep.roll > 0.02) {
    // Belly side turning toward the camera as the whale rolls
    ctx.fillStyle = `rgba(226, 236, 245, ${ep.roll * 0.16})`;
    ctx.fillRect(-0.5, -0.02, 1, 0.2);
  }
  ctx.restore();

  ctx.fillStyle = '#2f4a66';
  ctx.beginPath();
  ctx.moveTo(-0.27, -0.05);
  ctx.quadraticCurveTo(-0.3, -0.07, -0.325, -0.066);
  ctx.lineTo(-0.335, -0.044);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#26405a';
  ctx.beginPath();
  ctx.ellipse(0.33, -0.05, 0.022, 0.006, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Glass tint + bright cyan outline (X-Ray shell)
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha = xa;
    ctx.fillStyle = 'rgba(92, 148, 200, 0.2)';
    ctx.fill(body);
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 2 * px;
    ctx.stroke(body);
    ctx.save();
    ctx.translate(-0.47, 0);
    ctx.rotate(flukeA);
    ctx.fillStyle = 'rgba(66, 114, 158, 0.35)';
    ctx.fill(flukePath);
    ctx.stroke(flukePath);
    ctx.restore();
    ctx.restore();
  }

  // Open mouth: dark interior + baleen comb with pale fringe
  if (ep.gape > 0.02) {
    ctx.fillStyle = `rgba(26, 15, 20, ${1 - xa * 0.55})`;
    ctx.beginPath();
    ctx.moveTo(0.495, 0.008);
    ctx.lineTo(hinge.x, hinge.y);
    ctx.lineTo(J.x, J.y);
    ctx.closePath();
    ctx.fill();

    const bl = 0.012 + ep.gape * 0.03;
    ctx.lineWidth = 2.2 * px;
    for (let i = 0; i < 26; i++) {
      const f = i / 25;
      const bx = bwLerp(hinge.x + 0.025, 0.485, f);
      const len = bl * (1 - Math.abs(f - 0.4) * 0.9);
      ctx.strokeStyle = i % 2 ? '#111827' : '#374151';
      ctx.beginPath();
      ctx.moveTo(bx, 0.012);
      ctx.lineTo(bx - 0.004, 0.012 + len);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(241, 228, 200, 0.65)';
    ctx.lineWidth = 1.6 * px;
    ctx.beginPath();
    for (let i = 0; i <= 25; i++) {
      const f = i / 25;
      const bx = bwLerp(hinge.x + 0.025, 0.485, f) - 0.004;
      const by = 0.012 + bl * (1 - Math.abs(f - 0.4) * 0.9);
      if (i === 0) ctx.moveTo(bx, by);
      else ctx.lineTo(bx, by);
    }
    ctx.stroke();
  }

  // Pleated pouch: pale stretched skin, then water + krill visible inside in X-Ray, then the fan of grooves
  const skinAlpha = bwLerp(0.92, 0.22, xa);
  const pg = ctx.createLinearGradient(0, 0.02, 0, C.y);
  pg.addColorStop(0, `rgba(201, 214, 227, ${skinAlpha})`);
  pg.addColorStop(1, `rgba(241, 212, 212, ${skinAlpha})`);
  ctx.fillStyle = pg;
  ctx.fill(pouchPath);

  if (xa > 0.05 && ep.engulfProgress > 0 && stretch > 0.02) {
    ctx.save();
    ctx.clip(pouchPath);
    ctx.globalAlpha = xa;
    ctx.fillStyle = `rgba(56, 189, 248, ${0.3 * stretch})`;
    ctx.fill(pouchPath);
    const n = Math.round(110 * ep.engulfProgress * (1 - ep.filterProgress * 0.85));
    ctx.fillStyle = '#fb7185';
    for (let i = 0; i < n; i++) {
      const k = BLUE_WHALE_KRILL[i]!;
      const kx = bwLerp(innerEnd.x, J.x, 0.12 + k.th * 0.8) + Math.sin(time * 1.3 + k.ph) * 0.012;
      const ky = bwLerp(0.04, bwLerp(0.04, C.y, 0.85), k.shade) + Math.cos(time * 1.1 + k.ph) * 0.008;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 3.2 * px, 1.6 * px, Math.sin(time + k.ph), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.strokeStyle = `rgba(${xa > 0.5 ? '138, 232, 255' : '90, 110, 135'}, ${0.5 + stretch * 0.3})`;
  ctx.lineWidth = (1.5 + stretch * 0.7) * px;
  const PLEATS = 16;
  for (let i = 1; i < PLEATS; i++) {
    const k = i / PLEATS;
    const st = { x: bwLerp(innerStart.x, J.x, k), y: bwLerp(innerStart.y, J.y, k) };
    const en = { x: bwLerp(innerEnd.x, B.x, k), y: bwLerp(innerEnd.y, B.y, k) };
    const midX = (st.x + en.x) / 2;
    const midY = (st.y + en.y) / 2;
    ctx.beginPath();
    ctx.moveTo(st.x, st.y);
    ctx.quadraticCurveTo(bwLerp(midX, C.x, k), bwLerp(midY, C.y, k), en.x, en.y);
    ctx.stroke();
  }

  // ---- X-Ray internal organs ----
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha = xa;
    drawBlueWhaleOrgans(ctx, ep, geo, time, px);
    ctx.restore();
  }

  // Eye and pectoral flipper sit on top of everything
  ctx.fillStyle = '#0b1220';
  ctx.beginPath();
  ctx.arc(hinge.x - 0.008, 0, 0.0055, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(0.17, 0.05);
  ctx.rotate(0.55 - ep.roll * 1.25);
  ctx.fillStyle = xa > 0.5 ? 'rgba(92, 148, 200, 0.32)' : '#7d97b2';
  ctx.beginPath();
  ctx.ellipse(-0.045, 0, 0.05, 0.009, 0, 0, Math.PI * 2);
  ctx.fill();
  if (xa > 0.05) {
    ctx.save();
    ctx.globalAlpha = xa;
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.72)';
    ctx.lineWidth = 1.4 * px;
    ctx.stroke();
    // Subtle pentadactyl whale flipper bones (humerus + radius/ulna + phalange rays)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.58)';
    ctx.lineWidth = 1.15 * px;
    ctx.beginPath();
    ctx.moveTo(-0.004, 0);
    ctx.lineTo(-0.032, 0);
    for (const dy of [-0.0045, -0.0015, 0.0015, 0.0045]) {
      ctx.moveTo(-0.032, 0);
      ctx.lineTo(-0.082 + Math.abs(dy) * 2.5, dy);
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  ctx.restore();
}


/** Lung volume fraction from Boyle's law (V ∝ 1 / P): ~7% of surface volume at 140 m (15 atm). */
function blueWhaleLungFraction(depthM: number): number {
  return 1 / (1 + Math.max(0, depthM) / 10);
}


/** Fraction of the stomach filled with krill: rises while the baleen filters, full after the gulp. */
function blueWhaleStomachFill(ep: BlueWhaleGulpState): number {
  return ep.chapter >= 3 ? 1 : ep.filterProgress;
}


/**
 * X-Ray organs in body-length units (drawn inside the whale's transform): myoglobin muscle band,
 * spine & flexible ribs, Boyle's-law compressed lungs, the car-sized beating heart, the krill-filling
 * stomach, and the glowing jawbone (largest single bone of any animal) that swings open with the gape.
 */
function drawBlueWhaleOrgans(
  ctx: CanvasRenderingContext2D,
  ep: BlueWhaleGulpState,
  geo: ReturnType<typeof computeBlueWhaleJawGeometry>,
  time: number,
  px: number
): void {
  const lungFrac = blueWhaleLungFraction(ep.whaleDepthM);

  // 1. Myoglobin-rich swimming muscle along the back (dark crimson O₂ store)
  ctx.save();
  ctx.strokeStyle = 'rgba(159, 18, 57, 0.75)';
  ctx.lineWidth = 0.018;
  ctx.beginPath();
  ctx.moveTo(-0.43, -0.006);
  ctx.quadraticCurveTo(-0.2, -0.058, 0.08, -0.048);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.85)';
  ctx.lineWidth = 0.007;
  ctx.stroke();
  ctx.restore();

  // 1.5 Core aorta & cranial brain highlight (wires heart -> brain & spine, matching Hero Divers)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.24)';
  ctx.lineWidth = 0.011;
  ctx.beginPath();
  ctx.moveTo(0.25, -0.024);
  ctx.quadraticCurveTo(0.17, -0.005, 0.1, 0.03);
  ctx.quadraticCurveTo(-0.08, -0.018, -0.34, -0.008);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.72)';
  ctx.lineWidth = 0.004;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 130, 160, 0.82)';
  ctx.beginPath();
  ctx.ellipse(0.255, -0.025, 0.018, 0.011, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Spine & flexible ribs (ribs fold inward as the lungs compress)
  ctx.save();
  ctx.strokeStyle = 'rgba(226, 244, 255, 0.55)';
  ctx.lineWidth = 2 * px;
  ctx.setLineDash([0.012, 0.006]);
  ctx.beginPath();
  ctx.moveTo(0.24, -0.028);
  ctx.quadraticCurveTo(-0.1, -0.04, -0.46, -0.004);
  ctx.stroke();
  ctx.setLineDash([]);
  const ribFlex = (1 - lungFrac) * 0.012;
  ctx.strokeStyle = 'rgba(226, 244, 255, 0.5)';
  ctx.lineWidth = 1.6 * px;
  for (let r = 0; r < 8; r++) {
    const rx = -0.08 + r * 0.03;
    ctx.beginPath();
    ctx.moveTo(rx, -0.04);
    ctx.quadraticCurveTo(rx - 0.012, 0.004, rx + 0.004, 0.046 - ribFlex);
    ctx.stroke();
  }
  ctx.restore();

  // 3. Rigid trachea air shunt + Lungs: squeezed by pressure on the dive, full again at the surface
  const lungH = Math.max(0.006, 0.03 * Math.sqrt(lungFrac));
  const lungW = 0.085 + (1 - lungFrac) * 0.01;
  const lungY = -0.016 + (1 - lungFrac) * 0.01;
  ctx.save();
  // Segmented rigid trachea connecting blowhole passage to lungs
  ctx.strokeStyle = 'rgba(147, 230, 255, 0.68)';
  ctx.lineWidth = 3.2 * px;
  ctx.setLineDash([0.007, 0.005]);
  ctx.beginPath();
  ctx.moveTo(0.32, -0.044);
  ctx.quadraticCurveTo(0.21, -0.03, 0.095, lungY);
  ctx.stroke();
  ctx.setLineDash([]);
  const lg = ctx.createRadialGradient(0.02, lungY, 0, 0.02, lungY, lungW * 1.3);
  lg.addColorStop(0, 'rgba(255, 118, 152, 0.45)');
  lg.addColorStop(1, 'rgba(255, 118, 152, 0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.ellipse(0.02, lungY, lungW * 1.3, lungH * 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 154, 182, 0.88)';
  ctx.strokeStyle = 'rgba(255, 228, 236, 0.9)';
  ctx.lineWidth = 1.2 * px;
  ctx.beginPath();
  ctx.ellipse(0.02, lungY, lungW, lungH, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 4. Stomach filling with krill after the baleen filter
  const fill = blueWhaleStomachFill(ep);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(-0.09, 0.034, 0.05, 0.02, 0.05, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.8)';
  ctx.lineWidth = 1.3 * px;
  ctx.stroke();
  if (fill > 0.01) {
    ctx.clip();
    ctx.fillStyle = 'rgba(251, 113, 133, 0.85)';
    ctx.fillRect(-0.14, 0.054 - 0.04 * fill, 0.1, 0.04 * fill);
  }
  ctx.restore();

  // 5. Jawbone: largest single bone of any animal, glowing along the lower jaw
  ctx.save();
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.92)';
  ctx.lineWidth = 3.2 * px;
  ctx.beginPath();
  ctx.moveTo(geo.hinge.x - 0.004, geo.hinge.y + 0.004);
  ctx.quadraticCurveTo(
    (geo.hinge.x + geo.jawTip.x) / 2 + Math.sin(geo.gapeRad) * 0.01,
    (geo.hinge.y + geo.jawTip.y) / 2 + Math.cos(geo.gapeRad) * 0.008,
    geo.jawTip.x,
    geo.jawTip.y
  );
  ctx.stroke();
  // Skull / rostrum bone along the upper jaw
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.6)';
  ctx.lineWidth = 2.2 * px;
  ctx.beginPath();
  ctx.moveTo(geo.hinge.x - 0.03, -0.024);
  ctx.quadraticCurveTo(0.38, -0.03, 0.49, -0.002);
  ctx.stroke();
  ctx.restore();

  // 5.5 Muscular tongue pressing upward during Ch 3 baleen filtering
  if (ep.filterProgress > 0.02 && ep.filterProgress < 0.99) {
    const press = Math.sin(ep.filterProgress * Math.PI);
    ctx.save();
    ctx.fillStyle = `rgba(255, 146, 176, ${0.32 + press * 0.34})`;
    ctx.strokeStyle = `rgba(255, 228, 236, ${0.5 + press * 0.3})`;
    ctx.lineWidth = 1.2 * px;
    ctx.beginPath();
    ctx.ellipse(0.32, 0.046 - press * 0.016, 0.095, 0.02 + press * 0.014, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 6. Car-sized heart beating at the live bpm (pulse driven by the deterministic beat phase)
  const ph = ep.heartBeatPhase - Math.floor(ep.heartBeatPhase);
  const beat = ph < 0.14 ? Math.sin((ph / 0.14) * Math.PI) : 0;
  const hs = 0.022;
  drawIconicXrayHeart(ctx, 0.1, 0.03, hs, beat, px);
  if (ph < 0.6) {
    ctx.save();
    ctx.translate(0.1, 0.03);
    ctx.strokeStyle = `rgba(252, 165, 165, ${0.8 * (1 - ph / 0.6)})`;
    ctx.lineWidth = 1.8 * px;
    ctx.beginPath();
    ctx.arc(0, 0, hs * (1.4 + ph * 3), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  void time;
}


/**
 * Draws Hero-Diver-style X-Ray organ pills (dark rounded pill, colored border, dotted leader and
 * pinpoint dot) around the blue whale, clamped clear of the top bar and the bottom story dock.
 */
function drawBlueWhaleOrganPills(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: BlueWhaleGulpState,
  wx: number,
  wy: number,
  width: number,
  height: number,
  xrayAlpha: number
): void {
  const L = ep.bodyLengthPx;
  const P = (lx: number, ly: number): { x: number; y: number } => bwToScreen(wx, wy, L, ep.pitchRad, lx, ly);
  const geo = computeBlueWhaleJawGeometry(ep.gape, ep.pouchInflation);
  const lungPct = Math.round(blueWhaleLungFraction(ep.whaleDepthM) * 100);
  const stomachPct = Math.round(blueWhaleStomachFill(ep) * 100);
  const jawMid = { x: (geo.hinge.x + geo.jawTip.x) / 2, y: (geo.hinge.y + geo.jawTip.y) / 2 };

  const pills: Array<{ organ: { x: number; y: number }; slot: { x: number; y: number }; text: string; color: string }> = [
    { organ: P(-0.3, -0.036), slot: P(-0.42, 0.13), text: 'Myoglobin O₂ Muscles', color: '#fb7185' },
    {
      organ: P(0.02, -0.016),
      slot: P(-0.03, -0.27),
      text: `Lungs ${lungPct}%${ep.whaleDepthM > 20 ? ` • ${Math.round(ep.pressureAtm)} atm squeeze` : ''}`,
      color: '#ff9ab6',
    },
    { organ: P(0.1, 0.03), slot: P(0.24, -0.2), text: `♥ ${ep.heartBpm} bpm • Car-Sized Heart`, color: '#ff5c7c' },
    { organ: P(jawMid.x, jawMid.y), slot: P(0.62, 0.14), text: 'Jawbone • Biggest Bone on Earth', color: '#fde68a' },
    { organ: P(-0.09, 0.034), slot: P(-0.12, 0.2), text: `Stomach • Krill ${stomachPct}%`, color: '#facc15' },
  ];
  if (ep.engulfProgress > 0.02 && ep.chapter === 2) {
    const pouch = P((geo.jawTip.x + geo.navel.x) / 2, (0.04 + geo.pouchCtrl.y) / 2);
    pills.push({
      organ: pouch,
      slot: P(0.1, 0.4),
      text:
        ep.elapsed < 54
          ? `Ram Pressure Fills Pouch (No Suction!) • ${ep.engulfedWaterT} t`
          : `Pouch ${ep.engulfedWaterT} t water • ${ep.speedMps.toFixed(1)} m/s`,
      color: '#7dd3fc',
    });
  } else if (ep.chapter === 1 && ep.gape > 0.35) {
    const pouch = P((geo.jawTip.x + geo.navel.x) / 2, (0.04 + geo.pouchCtrl.y) / 2);
    pills.push({ organ: pouch, slot: P(0.1, 0.36), text: `Parachute Drag • ${ep.speedMps.toFixed(1)} m/s`, color: '#f5b942' });
  }
  if (ep.bowWave > 0.3) {
    pills.push({ organ: P(0.56, (0.008 + geo.jawTip.y) / 2), slot: P(0.7, -0.2), text: 'Bow Wave Pushes Krill Ahead', color: '#fdba74' });
  }
  if (ep.filterProgress > 0.02 && ep.filterProgress < 0.99) {
    pills.push({ organ: P(0.4, 0.02), slot: P(0.64, -0.08), text: 'Baleen & Tongue: Water Out', color: '#bae6fd' });
  }

  drawXrayOrganPills(ctx, rctx, pills, width, height, xrayAlpha, { onHero: true });
}


/**
 * Renders Episode 11: Blue Whale ("The Biggest Gulp on Earth") in the Santa Barbara Channel:
 * teal upwelling water with drifting plankton motes, a 280-krill crimson swarm that flinches and is
 * swallowed, the heroically scaled whale with ballooning pleated pouch, baleen filter jets, X-Ray
 * heart / parachute-drag / sieve overlays, the Ch 1 scale bar, and the Ch 4 surface spout.
 */
export function drawBlueWhaleGulpEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: BlueWhaleGulpState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number,
  width: number,
  height: number,
  xrayAlpha: number
): void {
  ctx.save();
  const L = ep.bodyLengthPx;
  const surfaceY = rctx.depthToY(0, cameraDepth, pxPerMeter);
  const waterTopY = Math.max(0, surfaceY);

  // 1. California Current tint: productive teal-green near the surface, deep blue at the krill layer
  const deep = bwClamp01(cameraDepth / 140);
  const tint = ctx.createLinearGradient(0, waterTopY, 0, height);
  tint.addColorStop(0, `rgba(${Math.round(bwLerp(22, 8, deep))}, ${Math.round(bwLerp(96, 54, deep))}, ${Math.round(bwLerp(100, 80, deep))}, 0.55)`);
  tint.addColorStop(1, `rgba(${Math.round(bwLerp(8, 4, deep))}, ${Math.round(bwLerp(50, 26, deep))}, ${Math.round(bwLerp(72, 44, deep))}, 0.6)`);
  ctx.fillStyle = tint;
  ctx.fillRect(0, waterTopY, width, Math.max(0, height - waterTopY));

  const wx = ep.whaleX - cameraX;
  const wy = rctx.depthToY(ep.whaleDepthM, cameraDepth, pxPerMeter);
  const mouthSx = ep.mouthX - cameraX;
  const mouthSy = rctx.depthToY(ep.mouthDepthM, cameraDepth, pxPerMeter);
  const flukePt = bwToScreen(wx, wy, L, ep.pitchRad, -0.52, 0.01);
  const jetPt = bwToScreen(wx, wy, L, ep.pitchRad, 0.4, 0.02);
  const baleenActive = ep.filterProgress > 0.02 && ep.filterProgress < 0.99;

  // Ambient motes coupled to fluke-stroke wake & baleen outflow jet (2.5D depth-gated)
  const moteRepulsors: RepulsorActor[] = [
    { x: flukePt.x, y: flukePt.y, rx: 85, ry: 44, vx: -90, vy: Math.sin(time * 4.5) * 35, strength: 36, z: 0 },
  ];
  if (baleenActive) {
    moteRepulsors.push({ x: jetPt.x + 65, y: jetPt.y + 18, rx: 120, ry: 52, vx: 130, vy: 32, strength: 48, z: 0 });
  }
  for (let mIdx = 0; mIdx < BLUE_WHALE_MOTES.length; mIdx++) {
    const m = BLUE_WHALE_MOTES[mIdx]!;
    const depth = computeEpisodeActorDepth('blue_whale_gulp', mIdx, 6, 'background');
    const baseMx = (((m.x * width + time * 6 * m.s * depth.scale) % width) + width) % width;
    const baseMy = m.y * height + Math.sin(time * 0.5 + m.x * 9) * 8;
    const rep = computeBodyRepulsionOffset(baseMx, baseMy, moteRepulsors, 1.0, depth.z);
    const mx = baseMx + rep.dx;
    const my = baseMy + rep.dy;
    if (my > surfaceY + 4) {
      ctx.fillStyle = `rgba(190, 242, 220, ${(0.34 * depth.alpha).toFixed(3)})`;
      ctx.fillRect(mx, my, m.s * depth.scale, m.s * depth.scale);
    }
  }

  // Seek-safe fluke vortex wake trail behind the blue whale's tail
  const bwFlukeWake = computeWakeTrailPoints(
    (st) => {
      const dt = time - st;
      return {
        x: flukePt.x - Math.cos(ep.pitchRad) * dt * 68,
        y: flukePt.y - Math.sin(ep.pitchRad) * dt * 68 + Math.sin(st * 4.2) * 8,
        radius: 6 + dt * 7,
        intensity: 0.32,
      };
    },
    time,
    7,
    0.12
  );
  for (const pt of bwFlukeWake) {
    if (pt.y <= surfaceY + 2) continue;
    ctx.strokeStyle = `rgba(186, 240, 255, ${(0.34 * pt.alpha).toFixed(3)})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Waterline wave rings synced to surface approach & spout
  if (ep.whaleDepthM < 14 && surfaceY > -30 && surfaceY < height + 40) {
    const blowX = bwToScreen(wx, wy, L, ep.pitchRad, 0.24, -0.04).x;
    const prox = Math.max(0, Math.min(1, 1 - ep.whaleDepthM / 14));
    ctx.save();
    for (let r = 0; r < 3; r++) {
      const u = (time * 0.55 + r / 3) % 1;
      const radX = 28 + u * 115;
      const radY = radX * 0.14;
      ctx.strokeStyle = `rgba(224, 247, 255, ${((1 - u) * 0.55 * prox).toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(blowX, surfaceY + 2, radX, radY, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Krill swarm: shimmering cloud that flinches from the open jaw and is swallowed during engulfment
  const swarmSx = ep.swarmX - cameraX;
  const swarmSy = rctx.depthToY(ep.swarmDepthM, cameraDepth, pxPerMeter);
  const swarmR = ep.swarmRadiusPx;
  const spread = 1 + ep.swarmDispersal * 0.8;
  const sweepStartSx = ep.sweepStartX - cameraX;
  const sweepEndSx = ep.sweepEndX - cameraX;
  const apTopSy = rctx.depthToY(ep.apertureTopDepthM, cameraDepth, pxPerMeter);
  const apBotSy = rctx.depthToY(ep.apertureBottomDepthM, cameraDepth, pxPerMeter);
  const bowAnchor = bwToScreen(wx, wy, L, ep.pitchRad, 0.5, 0.02);
  const bowSx = bowAnchor.x;
  if (swarmSy > -swarmR * 2 && swarmSy < height + swarmR * 2) {
    const bright = new Path2D();
    const dark = new Path2D();
    for (let i = 0; i < BLUE_WHALE_KRILL.length; i++) {
      const k = BLUE_WHALE_KRILL[i]!;
      let kx = swarmSx + (k.ox * swarmR + Math.sin(time * k.sp + k.ph) * 10) * spread;
      let ky = swarmSy + (k.oy * swarmR + Math.cos(time * k.sp * 0.8 + k.ph) * 7) * spread;
      // Ram engulfment: krill inside the band swept by the open mouth are overtaken and scooped up
      const inBand = ky >= apTopSy - 3 && ky <= apBotSy + 3;
      if (ep.engulfProgress > 0 && inBand && kx <= sweepEndSx && kx >= sweepStartSx - L * 0.3) {
        continue;
      }
      // Bow wave: positive pressure ahead of the fast, open mouth nudges krill forward and aside
      if (ep.bowWave > 0.02) {
        const dx = kx - bowSx;
        if (dx > -6 && dx < 90) {
          const fall = (1 - Math.max(0, dx) / 90) * ep.bowWave;
          kx += fall * 26;
          if (!inBand && ky > apTopSy - 60 && ky < apBotSy + 60) {
            ky += (ky < (apTopSy + apBotSy) / 2 ? -1 : 1) * fall * 14;
          }
        }
      }
      if (ep.gape > 0.1 && ep.engulfProgress <= 0) {
        const dx = kx - mouthSx;
        const dy = ky - mouthSy;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 140) {
          kx += (dx / d) * (140 - d) * 0.25 * ep.gape;
          ky += (dy / d) * (140 - d) * 0.25 * ep.gape;
        }
      }
      const a = Math.sin(time * 2 + k.ph) * 0.6;
      const ca = Math.cos(a) * 2.4;
      const sa = Math.sin(a) * 2.4;
      const path = k.shade > 0.5 ? bright : dark;
      path.moveTo(kx - ca, ky - sa);
      path.lineTo(kx + ca, ky + sa);
    }
    const tw = 0.75 + 0.25 * Math.sin(time * 3.1);
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = `rgba(251, 113, 133, ${0.85 * tw})`;
    ctx.stroke(bright);
    ctx.strokeStyle = `rgba(244, 63, 94, ${0.8 * tw})`;
    ctx.stroke(dark);
  }

  // 3. The whale (sections 3–4 and the drag arrow follow the 2× X-Ray Inspect Zoom around the inspected point)
  const whaleInspect = beginHeroInspect(ctx, rctx);
  drawBlueWhaleBody(ctx, ep, wx, wy, time, xrayAlpha);
  if (ep.whaleDepthM < 65) {
    const causticA = Math.max(0, 1 - ep.whaleDepthM / 65) * 0.30 * (1 - 0.74 * xrayAlpha);
    if (causticA > 0.02) {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(ep.pitchRad);
      ctx.beginPath();
      ctx.ellipse(0, -L * 0.02, L * 0.42, L * 0.07, 0, 0, Math.PI * 2);
      ctx.clip();
      drawDorsalCaustics(ctx, time, -L * 0.42, L * 0.42, -L * 0.09, L * 0.05, causticA, 2.2);
      ctx.restore();
    }
  }

  // 3a. Advected engulfed krill swirling inside the inflating ventral pouch & concentrating against the baleen sieve
  if (ep.pouchInflation > 0.08 && ep.filterProgress < 0.94) {
    const gPouch = computeBlueWhaleJawGeometry(ep.gape, ep.pouchInflation);
    const pouchAlpha = Math.min(1, ep.pouchInflation * 1.4) * (1 - Math.max(0, (ep.filterProgress - 0.65) / 0.35)) * (0.45 + 0.55 * xrayAlpha);
    if (pouchAlpha > 0.02) {
      ctx.save();
      ctx.fillStyle = `rgba(251, 113, 133, ${(0.82 * pouchAlpha).toFixed(3)})`;
      const sieveShift = ep.filterProgress * 0.14;
      for (let i = 0; i < 24; i++) {
        const swirlA = time * (2.4 + (i % 3) * 0.5) + i * 1.13;
        const rxFrac = (0.15 + ((i * 0.37) % 0.72)) * (1 - ep.filterProgress * 0.45);
        const lx = bwLerp(gPouch.navel.x + 0.08, gPouch.jawTip.x - 0.04, rxFrac) + sieveShift + Math.cos(swirlA) * 0.018;
        const ly = bwLerp(0.03, gPouch.pouchCtrl.y * 0.68, 0.3 + ((i * 0.618) % 0.6)) * (1 - ep.filterProgress * 0.52) + Math.sin(swirlA) * 0.014;
        const pt = bwToScreen(wx, wy, L, ep.pitchRad, lx, ly);
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y, 2.8, 1.2, ep.pitchRad + Math.sin(swirlA) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // 3b. Bow wave: arcs of higher pressure pushed ahead of the open mouth (warm = positive pressure)
  if (ep.bowWave > 0.02) {
    const geoNow = computeBlueWhaleJawGeometry(ep.gape, ep.pouchInflation);
    const top = bwToScreen(wx, wy, L, ep.pitchRad, 0.495, 0.008);
    const bot = bwToScreen(wx, wy, L, ep.pitchRad, geoNow.jawTip.x, geoNow.jawTip.y);
    const cxBow = (top.x + bot.x) / 2;
    const cyBow = (top.y + bot.y) / 2;
    const half = Math.max(24, Math.abs(bot.y - top.y) / 2);
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const phase = (time * 0.9 + i / 3) % 1;
      const r = half * (0.9 + phase * 0.9);
      const a = (1 - phase) * ep.bowWave * (0.35 + xrayAlpha * 0.4);
      ctx.strokeStyle = `rgba(253, 186, 116, ${a})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(cxBow + 6 + phase * 30, cyBow, r * 0.45, r, 0, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3c. X-Ray ram pressure: arrows inside the pouch pushing OUTWARD on the pleats (no suction!)
  if (xrayAlpha > 0.05 && ep.engulfProgress > 0.03 && ep.elapsed < 54) {
    const g2 = computeBlueWhaleJawGeometry(ep.gape, ep.pouchInflation);
    const src = { x: (g2.hinge.x + g2.jawTip.x) / 2 - 0.04, y: (0.03 + g2.jawTip.y) / 2 };
    const strength = bwClamp01(ep.pouchInflation * 1.2);
    ctx.save();
    ctx.globalAlpha = xrayAlpha;
    for (let i = 0; i < 5; i++) {
      const u = 0.18 + i * 0.16;
      // Point on the pouch outline (quadratic jaw tip → control → navel)
      const qx = (1 - u) * (1 - u) * g2.jawTip.x + 2 * (1 - u) * u * g2.pouchCtrl.x + u * u * g2.navel.x;
      const qy = (1 - u) * (1 - u) * g2.jawTip.y + 2 * (1 - u) * u * g2.pouchCtrl.y + u * u * g2.navel.y;
      const from = bwToScreen(wx, wy, L, ep.pitchRad, bwLerp(src.x, qx, 0.35), bwLerp(src.y, qy, 0.35));
      const to = bwToScreen(wx, wy, L, ep.pitchRad, bwLerp(src.x, qx, 0.35 + 0.55 * strength), bwLerp(src.y, qy, 0.35 + 0.55 * strength));
      if (Math.hypot(to.x - from.x, to.y - from.y) > 8) {
        bwArrow(ctx, from.x, from.y, to.x, to.y, 'rgba(224, 242, 254, 0.9)', 2.4);
      }
    }
    ctx.restore();
  }

  // 4. Filter jets: sheets of water streaming out between the baleen while the pouch squeezes
  if (ep.filterProgress > 0.02 && ep.filterProgress < 0.99) {
    const jet = bwToScreen(wx, wy, L, ep.pitchRad, 0.4, 0.02);
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const f = (time * 1.2 + i / 16) % 1;
      const jx = jet.x + 20 + f * 130 + (i % 3) * 10;
      const jy = jet.y + 6 + (i - 8) * 3 + f * 40;
      ctx.strokeStyle = `rgba(214, 240, 255, ${(1 - f) * 0.7})`;
      ctx.beginPath();
      ctx.moveTo(jx, jy);
      ctx.lineTo(jx + 16, jy + 4);
      ctx.stroke();
    }
  }

  // Parachute drag arrow trails behind the flukes, pulling against the lunge (X-Ray)
  const drag = Math.max(ep.gape, ep.pouchInflation);
  if (xrayAlpha > 0.05 && ep.chapter >= 1 && ep.chapter <= 2 && drag > 0.35) {
    const t0 = bwToScreen(wx, wy, L, ep.pitchRad, -0.56, 0.02);
    ctx.save();
    ctx.globalAlpha = xrayAlpha;
    bwArrow(ctx, t0.x, t0.y, t0.x - 130 * drag, t0.y, 'rgba(245, 185, 66, 0.92)', 4);
    ctx.restore();
  }
  endHeroInspect(ctx, whaleInspect);

  // 5. X-Ray organ pills (same museum-diagram style as the Hero Divers)
  if (xrayAlpha > 0.05) {
    drawBlueWhaleOrganPills(ctx, rctx, ep, wx, wy, width, height, xrayAlpha);
  }

  // 6. Ch 1 scale bar: 25 m ≈ 2 school buses
  // Hidden while the whale is magnified: a 1× ruler beside a 2× whale would misstate its length.
  if (ep.chapter === 0 && ep.elapsed > 8 && heroInspectT(rctx) < 0.98) {
    const a =
      bwClamp01((ep.elapsed - 8) / 2) * (1 - bwClamp01((ep.elapsed - 20) / 2)) * (1 - heroInspectT(rctx));
    const b0 = bwToScreen(wx, wy, L, ep.pitchRad, -0.5, 0.13);
    const b1 = bwToScreen(wx, wy, L, ep.pitchRad, 0.5, 0.13);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b0.x, b0.y);
    ctx.lineTo(b1.x, b1.y);
    ctx.moveTo(b0.x, b0.y - 6);
    ctx.lineTo(b0.x, b0.y + 6);
    ctx.moveTo(b1.x, b1.y - 6);
    ctx.lineTo(b1.x, b1.y + 6);
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '700 13px "Outfit", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('25 m  ≈  2 school buses', (b0.x + b1.x) / 2, (b0.y + b1.y) / 2 + 22);
    ctx.restore();
  }

  // 7. Ch 4 surface spout (~9 m column of mist): shaded column + billowing puffs so it reads against bright sky
  if (ep.spoutAlpha > 0.01) {
    const bh = bwToScreen(wx, wy, L, ep.pitchRad, 0.33, -0.06);
    const s = ep.spoutAlpha;
    const colH = 9 * pxPerMeter * 2.2 * s;
    const top = surfaceY - colH;
    ctx.save();
    const sp = ctx.createLinearGradient(0, surfaceY, 0, top);
    sp.addColorStop(0, 'rgba(241, 245, 249, 0.95)');
    sp.addColorStop(1, 'rgba(203, 213, 225, 0.35)');
    ctx.fillStyle = sp;
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bh.x - 6, surfaceY);
    ctx.quadraticCurveTo(bh.x - 26 * s, (surfaceY + top) / 2, bh.x - 20 * s, top + 8);
    ctx.lineTo(bh.x + 20 * s, top + 8);
    ctx.quadraticCurveTo(bh.x + 26 * s, (surfaceY + top) / 2, bh.x + 6, surfaceY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2 + time * 0.6;
      const r = (12 + (i % 3) * 5) * (0.6 + s * 0.6);
      const px = bh.x + Math.cos(ang) * 22 * s;
      const py = top + Math.sin(ang) * 10 * s - 4;
      const mist = ctx.createRadialGradient(px, py, r * 0.15, px, py, r * 1.4);
      mist.addColorStop(0, `rgba(248, 250, 252, ${0.7 + s * 0.25})`);
      mist.addColorStop(0.6, `rgba(203, 213, 225, ${0.35 + s * 0.2})`);
      mist.addColorStop(1, 'rgba(203, 213, 225, 0)');
      ctx.fillStyle = mist;
      ctx.beginPath();
      ctx.arc(px, py, r * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 8. Hover halos for the 4 clickable features
  if (hoveredTarget?.kind === 'episode_feature') {
    ctx.save();
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    const haloInspect = hoveredTarget.featureId !== 'bluewhale_krill' && beginHeroInspect(ctx, rctx, false);
    ctx.beginPath();
    if (hoveredTarget.featureId === 'bluewhale_pouch') {
      ctx.arc(ep.pouchX - cameraX, rctx.depthToY(ep.pouchDepthM, cameraDepth, pxPerMeter), Math.max(46, L * 0.12), 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'bluewhale_baleen') {
      ctx.arc(ep.baleenX - cameraX, rctx.depthToY(ep.baleenDepthM, cameraDepth, pxPerMeter), 40, 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'bluewhale_krill') {
      ctx.arc(swarmSx, swarmSy, swarmR * spread, 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'bluewhale_heart') {
      ctx.arc(ep.heartX - cameraX, rctx.depthToY(ep.heartDepthM, cameraDepth, pxPerMeter), 34, 0, Math.PI * 2);
    }
    ctx.stroke();
    endHeroInspect(ctx, haloInspect);
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.restore();
}


// ============================================================================
// 14. Cape Gannet & The Sardine Run — "The 100 km/h Plunge-Dive"
// Split sky-to-sea tracking scene: Wild Coast, South Africa (+30 m -> -12 m).
// ============================================================================

function gnRand(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}


function gnClamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}


function gnLerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}


function gnSmoothstep(a: number, b: number, x: number): number {
  const t = gnClamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}


const GANNET_SARDINES = Array.from({ length: 88 }, (_, i) => ({
  angle: gnRand(i * 3.1) * Math.PI * 2,
  radX: 30 + gnRand(i * 7.3) * 115,
  radY: 16 + gnRand(i * 11.7) * 58,
  speed: 0.75 + gnRand(i * 5.9) * 0.7,
  phase: gnRand(i * 13.1) * Math.PI * 2,
  size: 6.5 + gnRand(i * 17.3) * 4.5,
  scatterAngle: gnRand(i * 19.7) * Math.PI * 2,
  scatterDist: 60 + gnRand(i * 23.3) * 160,
}));


const GANNET_CLOUDS = Array.from({ length: 7 }, (_, i) => ({
  x: gnRand(i * 41.3),
  altM: 12 + gnRand(i * 53.7) * 20,
  w: 110 + gnRand(i * 61.1) * 140,
  h: 24 + gnRand(i * 71.9) * 24,
  spd: 0.005 + gnRand(i * 83.3) * 0.006,
}));


const GANNET_SQUAD_DIVERS = [
  { xOff: -210, startT: 50.5, depthMax: 7.5 },
  { xOff: 195, startT: 53.2, depthMax: 8.8 },
  { xOff: -125, startT: 56.8, depthMax: 7.0 },
  { xOff: 255, startT: 59.5, depthMax: 6.5 },
] as const;


/** Renders Episode 14 (Cape Gannet & The Sardine Run — The 100 km/h Plunge-Dive). */
export function drawGannetPlungeEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: GannetPlungeState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number,
  width: number,
  height: number,
  xrayAlpha: number
): void {
  const t = getEpisodeStoryTime(ep);
  // Drive all continuous living/ambient motion from `state.time` so boundary holds never freeze the ocean
  const liveT = Number.isFinite(time) && time > 0 ? time : t;
  const xa = Math.max(0, Math.min(1, xrayAlpha));
  const anchorScreenX = ep.anchorX - cameraX;
  const altToY = (altM: number): number =>
    rctx.depthToY(
      gannetAltToWorldDepth(altM, ep.cameraAltM, pxPerMeter, ep.scenePxPerM),
      cameraDepth,
      pxPerMeter
    );

  const waterY = altToY(0);
  const birdX = anchorScreenX + ep.birdOffsetX;
  const birdY = altToY(ep.altM);

  // Damped 4.5 px camera micro-shake on Beat 2a 98 km/h water breach
  let shakeX = 0;
  let shakeY = 0;
  if (ep.chapter === 1 && ep.ch2Beat === 'real_speed' && t >= 33.54 && t <= 34.0) {
    const kS = 1 - (t - 33.54) / 0.46;
    shakeX = Math.sin((t - 33.54) * 95) * 4.5 * kS;
    shakeY = Math.cos((t - 33.54) * 120) * 4.5 * kS;
  }

  ctx.save();
  ctx.save(); // world-stage micro-shake wrapper
  ctx.translate(shakeX, shakeY);

  // 1. Split Sky & Indian Ocean Upwelling Stage
  if (waterY > -20) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(12, waterY));
    skyGrad.addColorStop(0, '#0a2548');
    skyGrad.addColorStop(0.55, '#1d6fa5');
    skyGrad.addColorStop(0.88, '#7dd3fc');
    skyGrad.addColorStop(1, '#dbeafe');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-16, -16, width + 32, Math.min(height + 32, waterY + 22));

    for (const c of GANNET_CLOUDS) {
      const cx = (((c.x + liveT * c.spd) % 1.25) - 0.12) * width;
      const cy = altToY(c.altM);
      if (cy > waterY - 12 || cy < -60) continue;
      const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, c.w * 0.6);
      cg.addColorStop(0, 'rgba(248, 252, 255, 0.42)');
      cg.addColorStop(1, 'rgba(248, 252, 255, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, c.w * 0.6, c.h * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (waterY > 20 && waterY < height + 40) {
      ctx.fillStyle = 'rgba(18, 52, 76, 0.34)';
      ctx.beginPath();
      ctx.moveTo(-16, waterY + 2);
      ctx.lineTo(width * 0.14, waterY - 22);
      ctx.lineTo(width * 0.28, waterY - 14);
      ctx.lineTo(width * 0.38, waterY + 2);
      ctx.closePath();
      ctx.fill();
    }
  }

  if (waterY < height + 20) {
    const topY = Math.max(-16, waterY);
    const seaGrad = ctx.createLinearGradient(0, waterY, 0, Math.max(waterY + 420, height));
    seaGrad.addColorStop(0, '#0e7490');
    seaGrad.addColorStop(0.28, '#0b4a6f');
    seaGrad.addColorStop(0.68, '#062644');
    seaGrad.addColorStop(1, '#020e1f');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(-16, topY, width + 32, height + 32 - topY);

    drawEpisodeWaterColumn25d(ctx, rctx, {
      width,
      height,
      time: liveT,
      pass: 'bg',
      preset: 'pelagicSunlit',
      xrayAlpha: xa,
      surfaceY: waterY,
    });

    ctx.save();
    ctx.beginPath();
    ctx.rect(-16, topY, width + 32, height + 32 - topY);
    ctx.clip();
    for (let i = 0; i < 6; i++) {
      const bx = width * (0.12 + i * 0.16) + Math.sin(liveT * 0.35 + i) * 28;
      const bw = 44 + (i % 3) * 26;
      const beam = ctx.createLinearGradient(bx, waterY, bx - 60, waterY + 380);
      beam.addColorStop(0, 'rgba(125, 211, 252, 0.15)');
      beam.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(bx - bw * 0.4, waterY);
      ctx.lineTo(bx + bw * 0.4, waterY);
      ctx.lineTo(bx + bw * 1.1 - 75, waterY + 420);
      ctx.lineTo(bx - bw * 0.7 - 75, waterY + 420);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Build deterministic waterline crossing events (hero entry, squadron plunges, Ch 4 sky-launch exit)
  const gannetCrossEvents: WaterlineCrossEvent[] = [
    { x: anchorScreenX, tCross: 33.54, strength: 1.85, radius: 66, direction: 'down' },
    { x: anchorScreenX - width * 0.02, tCross: 89.16, strength: 1.25, radius: 52, direction: 'up' },
  ];
  for (const sq of GANNET_SQUAD_DIVERS) {
    gannetCrossEvents.push({
      x: anchorScreenX + sq.xOff,
      tCross: sq.startT + 0.62,
      strength: 1.05,
      radius: 44,
      direction: 'down',
    });
  }
  const gannetWaveClock =
    ep.chapter === 1 && (ep.ch2Beat === 'slow_mo' || ep.ch2Beat === 'rewind')
      ? 33.54 + Math.max(0, ep.impactU - 0.67) * 2.2
      : t;

  if (waterY > -30 && waterY < height + 30) {
    ctx.beginPath();
    for (let x = -12; x <= width + 12; x += 12) {
      const pkt = computeWaterlineSplashPacket(x, gannetCrossEvents, gannetWaveClock);
      const wy =
        waterY + Math.sin(x * 0.018 + liveT * 2.4) * 3.6 + Math.cos(x * 0.041 - liveT * 1.7) * 1.8 + pkt.waveDy;
      if (x === -12) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.strokeStyle = 'rgba(224, 247, 255, 0.82)';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Waterline spray crowns & ballistic droplets for squadron plunges and Ch 4 sky-launch exit
    for (let ei = 1; ei < gannetCrossEvents.length; ei++) {
      const ev = gannetCrossEvents[ei]!;
      const crown = computeSplashCrown(ev, waterY, gannetWaveClock, 10);
      if (!crown.active) continue;
      ctx.save();
      if (crown.ringAlpha > 0.02) {
        ctx.strokeStyle = `rgba(224, 247, 255, ${crown.ringAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(ev.x, waterY + 1, crown.ringRadiusX, crown.ringRadiusY, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (crown.crownAlpha > 0.02 && crown.crownHeight > 1) {
        ctx.fillStyle = `rgba(240, 252, 255, ${(crown.crownAlpha * 0.68).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(ev.x - crown.crownWidth * 0.5, waterY + 2);
        ctx.quadraticCurveTo(ev.x - crown.crownWidth * 0.25, waterY - crown.crownHeight, ev.x, waterY - crown.crownHeight * 0.55);
        ctx.quadraticCurveTo(ev.x + crown.crownWidth * 0.25, waterY - crown.crownHeight, ev.x + crown.crownWidth * 0.5, waterY + 2);
        ctx.closePath();
        ctx.fill();
      }
      for (const d of crown.droplets) {
        ctx.fillStyle = `rgba(240, 252, 255, ${d.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // 2. Swirling Sardine Run Baitball & 2 Patrolling Common Dolphins
  const ballX = anchorScreenX;
  const ballY = altToY(-9.0);
  if (ballY > -200 && ballY < height + 220) {
    // Keep the baitball tight around the hero gannet until the catch at t ~ 72.5 s, then burst-scatter!
    const mildPart = gnSmoothstep(54, 70, t) * 0.26 * (1 - gnSmoothstep(72.4, 75, t));
    const catchScatter = gnSmoothstep(72.5, 76.5, t) * (1 - gnSmoothstep(85, 93, t));
    const scatter = Math.max(mildPart, catchScatter);
    const tAnim = t * (ep.slowMoAmt > 0.1 ? 0.84 : 1);

    const aura = ctx.createRadialGradient(ballX, ballY, 12, ballX, ballY, 165);
    aura.addColorStop(0, 'rgba(186, 230, 253, 0.16)');
    aura.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(ballX, ballY, 175, 95, 0, 0, Math.PI * 2);
    ctx.fill();

    const LHero = Math.max(88, Math.min(138, width * 0.11));
    const beakTipX = birdX + Math.cos(ep.pitchRad) * (0.86 * LHero * ep.facing);
    const beakTipY = birdY + Math.sin(ep.pitchRad) * (0.86 * LHero * ep.facing);

    // Precompute multi-predator repulsion envelopes (hero gannet, 2 herding dolphins, active squadron divers)
    const gannetPredators: RepulsorActor[] = [];
    if (ep.altM < -0.5) {
      gannetPredators.push({
        x: birdX,
        y: birdY,
        rx: LHero * 0.72,
        ry: LHero * 0.42,
        angle: ep.pitchRad,
        strength: 46,
      });
    }
    for (let d = 0; d < 2; d++) {
      const orbit = t * 0.42 + d * Math.PI;
      gannetPredators.push({
        x: ballX + Math.cos(orbit) * 235,
        y: ballY + Math.sin(orbit) * 74 + 22,
        rx: 78,
        ry: 42,
        strength: 44,
      });
    }
    if (t > 49 && t < 70) {
      for (const sq of GANNET_SQUAD_DIVERS) {
        const dtSq = t - sq.startT;
        if (dtSq < 0.6 || dtSq > 7.2) continue;
        const depthM =
          dtSq < 1.4
            ? gnLerp(6, -sq.depthMax, gnSmoothstep(0, 1.4, dtSq))
            : gnLerp(-sq.depthMax, -1.5, gnSmoothstep(2.4, 7.5, dtSq));
        if (depthM < -0.5) {
          gannetPredators.push({
            x: anchorScreenX + sq.xOff,
            y: altToY(depthM),
            rx: 46,
            ry: 46,
            strength: 36,
          });
        }
      }
    }

    for (let idx = 0; idx < GANNET_SARDINES.length; idx++) {
      const s = GANNET_SARDINES[idx]!;
      // Index 0 is the exact target sardine intercepted by the beak at t = 72.5 s!
      if (idx === 0 && ep.caughtSardine > 0.05) continue;

      const ang = s.angle + tAnim * s.speed * 0.55;
      let sx = ballX + Math.cos(ang) * s.radX;
      let sy = ballY + Math.sin(ang) * s.radY + Math.sin(tAnim * 2 + s.phase) * 5;
      if (idx === 0) {
        const lock = gnSmoothstep(65, 72.5, t);
        sx = gnLerp(sx, beakTipX + (1 - lock) * 44, lock);
        sy = gnLerp(sy, beakTipY + (1 - lock) * 14, lock);
      } else {
        if (scatter > 0.01) {
          // Push sardines away from the gannet's strike point so the school parts around it
          const awayAng = Math.atan2(sy - birdY, sx - birdX);
          sx += (Math.cos(awayAng) * 0.65 + Math.cos(s.scatterAngle) * 0.35) * s.scatterDist * scatter;
          sy += (Math.sin(awayAng) * 0.65 + Math.sin(s.scatterAngle) * 0.35) * s.scatterDist * 0.68 * scatter;
        }
        const rep = computeBodyRepulsionOffset(sx, sy, gannetPredators, 1.0);
        sx += rep.dx;
        sy += rep.dy;
      }
      const dir = idx === 0 && t > 65 ? 1 : -Math.sin(ang) >= 0 ? 1 : -1;
      const glint = 0.55 + 0.45 * Math.sin(t * 6 + s.phase);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(dir, 1);
      ctx.fillStyle = idx === 0 && t > 66 ? 'rgba(255, 251, 235, 0.96)' : `rgba(218, 242, 255, ${0.42 + glint * 0.48})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, s.size, s.size * 0.27, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-s.size * 0.85, 0);
      ctx.lineTo(-s.size * 1.35, -s.size * 0.34);
      ctx.lineTo(-s.size * 1.35, s.size * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Brief silver scale-flash sparkle right at the moment the beak clamps Target Sardine #0 (t ~ 72.4..73.8 s)
    const snapFlash = gnSmoothstep(72.3, 72.6, t) * (1 - gnSmoothstep(72.8, 73.9, t));
    if (snapFlash > 0.02) {
      ctx.save();
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + 0.3;
        const dist = (10 + (1 - snapFlash) * 26) * (0.7 + (k % 2) * 0.45);
        ctx.fillStyle = `rgba(240, 252, 255, ${0.9 * snapFlash})`;
        ctx.beginPath();
        ctx.arc(beakTipX + Math.cos(a) * dist, beakTipY + Math.sin(a) * dist, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (let d = 0; d < 2; d++) {
      const orbit = t * 0.42 + d * Math.PI;
      const dx = ballX + Math.cos(orbit) * 235;
      const dy = ballY + Math.sin(orbit) * 74 + 22;
      const vx = -Math.sin(orbit);
      const vy = Math.cos(orbit) * 0.35;
      const dir = vx >= 0 ? 1 : -1;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.scale(dir, 1);
      ctx.rotate(dir * Math.atan2(vy, Math.abs(vx)) * 0.4);
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = '#1e3a5f';
      ctx.beginPath();
      ctx.moveTo(42, 2);
      ctx.quadraticCurveTo(18, -14, -18, -10);
      ctx.quadraticCurveTo(-40, -5, -52, 2);
      ctx.quadraticCurveTo(-36, 10, -10, 11);
      ctx.quadraticCurveTo(22, 12, 42, 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(254, 243, 199, 0.55)';
      ctx.beginPath();
      ctx.ellipse(4, 2, 20, 5.5, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#172c4a';
      ctx.beginPath();
      ctx.moveTo(2, -11);
      ctx.quadraticCurveTo(-4, -24, -12, -10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // 3. Background Soaring Flock (Ch 1) & Squadron Plunging Spears (Ch 3)
  if (t < 26) {
    const alpha = 1 - gnSmoothstep(22, 26, t);
    ctx.save();
    ctx.globalAlpha = 0.55 * alpha;
    for (let i = 0; i < 6; i++) {
      const bx = width * (0.15 + i * 0.14) + Math.sin(t * 0.45 + i * 1.7) * 42;
      const by = altToY(24 + (i % 3) * 3.2);
      if (by < -20 || by > waterY - 10) continue;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx - 16, by + 3);
      ctx.quadraticCurveTo(bx - 6, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 6, by - 5, bx + 16, by + 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (t > 49 && t < 70) {
    for (const sq of GANNET_SQUAD_DIVERS) {
      const dtSq = t - sq.startT;
      if (dtSq < 0 || dtSq > 7.5) continue;
      const sx = anchorScreenX + sq.xOff;
      const depthM =
        dtSq < 1.4
          ? gnLerp(6, -sq.depthMax, gnSmoothstep(0, 1.4, dtSq))
          : gnLerp(-sq.depthMax, -1.5, gnSmoothstep(2.4, 7.5, dtSq));
      const sy = altToY(depthM);
      const alpha = (1 - gnSmoothstep(6.0, 7.5, dtSq)) * 0.72;

      if (depthM < 0) {
        const coneGrad = ctx.createLinearGradient(sx, waterY, sx, sy);
        coneGrad.addColorStop(0, `rgba(224, 247, 255, ${0.42 * alpha})`);
        coneGrad.addColorStop(1, `rgba(125, 211, 252, ${0.12 * alpha})`);
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(sx - 18, waterY);
        ctx.lineTo(sx + 18, waterY);
        ctx.lineTo(sx + 4, sy);
        ctx.lineTo(sx - 4, sy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.save();
      ctx.translate(sx, sy);
      ctx.globalAlpha = alpha;
      ctx.rotate(dtSq < 2.2 ? Math.PI * 0.5 : -Math.PI * 0.45);
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(14, 0, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 4. Beat 2a Speed Smear, Water-Entry Splash Crown & Trailing Silver Air-Cavity Bubble Cone
  if (ep.chapter === 1 && ep.ch2Beat === 'real_speed' && t >= 33.4 && t <= 33.76) {
    const smearFade = 1 - Math.max(0, Math.min(1, (t - 33.4) / 0.36));
    const smearGrad = ctx.createLinearGradient(birdX, birdY - 190, birdX, birdY + 12);
    smearGrad.addColorStop(0, 'rgba(186, 244, 255, 0)');
    smearGrad.addColorStop(0.55, `rgba(186, 244, 255, ${0.42 * smearFade})`);
    smearGrad.addColorStop(1, `rgba(255, 255, 235, ${0.78 * smearFade})`);
    ctx.fillStyle = smearGrad;
    ctx.beginPath();
    ctx.moveTo(birdX - 16, birdY - 190);
    ctx.lineTo(birdX + 16, birdY - 190);
    ctx.lineTo(birdX + 5, birdY + 12);
    ctx.lineTo(birdX - 5, birdY + 12);
    ctx.closePath();
    ctx.fill();
  }

  const realAfterFade =
    ep.chapter === 1 && ep.ch2Beat === 'real_speed'
      ? 1 - gnSmoothstep(35.0, 36.0, t)
      : 1;
  const entrySplash =
    ep.chapter === 1
      ? gnSmoothstep(0.0, 0.25, ep.splashProg) * realAfterFade
      : ep.chapter === 2
        ? ep.splashProg
        : 0;
  if (entrySplash > 0.01 && waterY > -40 && waterY < height + 40) {
    ctx.save();
    const isRealBurst = ep.chapter === 1 && ep.ch2Beat === 'real_speed';
    const crownH = (isRealBurst ? 76 : 54) * entrySplash;
    const crownW = (isRealBurst ? 34 : 24) + 44 * ep.splashProg;
    ctx.strokeStyle = `rgba(240, 250, 255, ${0.9 * entrySplash})`;
    ctx.fillStyle = `rgba(224, 247, 255, ${0.38 * entrySplash})`;
    ctx.lineWidth = isRealBurst ? 3.0 : 2.5;
    ctx.beginPath();
    ctx.moveTo(birdX - crownW, waterY + 2);
    ctx.quadraticCurveTo(birdX - crownW * 0.72, waterY - crownH, birdX - crownW * 0.4, waterY - crownH * 0.78);
    ctx.quadraticCurveTo(birdX, waterY - crownH * 0.25, birdX + crownW * 0.4, waterY - crownH * 0.78);
    ctx.quadraticCurveTo(birdX + crownW * 0.72, waterY - crownH, birdX + crownW, waterY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 18; i++) {
      const ang = -Math.PI * (0.12 + (i / 17) * 0.76);
      const dist = (26 + gnRand(i * 9.1) * (isRealBurst ? 105 : 75)) * Math.max(0.2, ep.splashProg);
      ctx.fillStyle = `rgba(240, 252, 255, ${0.88 * entrySplash})`;
      ctx.beginPath();
      ctx.arc(birdX + Math.cos(ang) * dist, waterY + Math.sin(ang) * dist * 1.18, 2 + gnRand(i * 3.7) * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (ep.altM < -0.2 && ep.bubbleConeAlpha > 0.01) {
    const coneAlpha = ep.bubbleConeAlpha;
    ctx.save();
    const topX = anchorScreenX;
    const coneGrad = ctx.createLinearGradient(topX, waterY, birdX, birdY);
    coneGrad.addColorStop(0, `rgba(224, 247, 255, ${0.52 * coneAlpha})`);
    coneGrad.addColorStop(0.65, `rgba(125, 211, 252, ${0.26 * coneAlpha})`);
    coneGrad.addColorStop(1, `rgba(224, 247, 255, ${0.46 * coneAlpha})`);
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(topX - 28, waterY);
    ctx.lineTo(topX + 28, waterY);
    ctx.lineTo(birdX + 10, birdY - 12);
    ctx.lineTo(birdX - 10, birdY - 12);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 28; i++) {
      const f = ((i / 28) + liveT * 0.28) % 1;
      const bx = gnLerp(birdX, topX, f) + Math.sin(i * 5.1 + liveT * 4) * (6 + f * 22);
      const by = gnLerp(birdY, waterY, f);
      const releaseDepth = Math.max(0, -ep.altM);
      const curDepth = Math.max(0, releaseDepth * (1 - f));
      const r = computeBubbleExpansionRadius(2.2, releaseDepth, curDepth) * (0.7 + gnRand(i * 4.3) * 0.7);
      ctx.strokeStyle = `rgba(224, 247, 255, ${0.65 * coneAlpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Wingtip micro-bubbles trailing behind the gannet during Ch 3–4 underwater wing-propelled flight
  if (ep.chapter >= 2 && ep.altM < -0.5) {
    const LHeroWing = Math.max(88, Math.min(138, width * 0.11));
    const cosP = Math.cos(ep.pitchRad);
    const sinP = Math.sin(ep.pitchRad);
    ctx.save();
    for (const side of [-1, 1]) {
      const tipTrail = computeWakeTrailPoints(
        (st) => {
          const dt = liveT - st;
          const flapW = Math.sin(st * 8.5) * LHeroWing * 0.24 * Math.max(0.25, ep.flapAmp);
          const lx = -LHeroWing * 0.12 - dt * 62;
          const ly = side * (LHeroWing * 0.38 * (1 - ep.wingFold * 0.65)) + flapW;
          return {
            x: birdX + (lx * cosP - ly * sinP) * ep.facing,
            y: birdY + (lx * sinP + ly * cosP) - dt * 16,
            radius: 1.6 + (side > 0 ? 0.4 : 0.2),
            intensity: 0.68,
          };
        },
        liveT,
        8,
        0.09
      );
      for (const pt of tipTrail) {
        if (pt.y < waterY + 2) continue;
        ctx.strokeStyle = `rgba(224, 247, 255, ${(0.55 * pt.alpha).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 5. Hero Cape Gannet (+ 5-Layer Radiographic X-Ray Stack), under the 2× X-Ray Inspect Zoom when inspected
  const gannetInspect = beginHeroInspect(ctx, rctx);
  const L = Math.max(88, Math.min(138, width * 0.11));
  const px = 1 / L;
  const beat = Math.sin(liveT * (ep.bpm / 60) * Math.PI * 2);
  const heartPulse = 1 + 0.14 * Math.max(0, beat);

  const flap = Math.sin(ep.flapPhase) * ep.flapAmp;
  const wingSpan = gnLerp(0.92, 0.1, ep.wingFold);
  const wingSweepBack = gnLerp(-0.08, -0.82, ep.wingFold);
  const elbowY = (1 - ep.wingFold) * (0.28 + flap * 0.34) + ep.wingFold * 0.12;
  const tipX = wingSweepBack - (1 - ep.wingFold) * 0.25;
  const tipY = wingSpan * (0.9 + flap * 0.38);

  const cosP = Math.cos(ep.pitchRad);
  const sinP = Math.sin(ep.pitchRad);
  const toScreen = (nx: number, ny: number): { x: number; y: number } => {
    const sx = nx * L * ep.facing;
    const sy = ny * L;
    return {
      x: birdX + sx * cosP - sy * sinP + shakeX,
      y: birdY + sx * sinP + sy * cosP + shakeY,
    };
  };

  ctx.save();
  ctx.translate(birdX, birdY);
  ctx.rotate(ep.pitchRad);
  ctx.scale(ep.facing * L, L);

  // Natural plumage (fades smoothly to 1 - 0.74 * xa)
  ctx.save();
  ctx.globalAlpha = 1 - xa * 0.74;

  // Far wing
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(0.14, -0.06);
  ctx.quadraticCurveTo(-0.08, -elbowY * 0.9, tipX, -tipY * 0.85);
  ctx.quadraticCurveTo(-0.28, -elbowY * 0.45, -0.26, -0.05);
  ctx.closePath();
  ctx.fill();

  // Main snow-white fuselage
  const bodyGrad = rctx.getCachedGradient('ep_cetaceanPack_3497_bodyGrad', () => {
    const g = ctx.createLinearGradient(0, -0.18, 0, 0.2);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.65, '#f1f5f9');
    g.addColorStop(1, '#cbd5e1');
    return g;
  });
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(0.56, 0);
  ctx.quadraticCurveTo(0.32, -0.17, -0.08, -0.15);
  ctx.quadraticCurveTo(-0.46, -0.11, -0.74, 0);
  ctx.quadraticCurveTo(-0.46, 0.11, -0.08, 0.16);
  ctx.quadraticCurveTo(0.32, 0.17, 0.56, 0);
  ctx.closePath();
  ctx.fill();

  // Tail with black trailing edge
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(-0.56, -0.06);
  ctx.lineTo(-0.82, -0.09);
  ctx.lineTo(-0.76, 0);
  ctx.lineTo(-0.82, 0.09);
  ctx.lineTo(-0.56, 0.06);
  ctx.closePath();
  ctx.fill();

  // Saffron-gold crown & nape
  const headGrad = rctx.getCachedGradient('ep_cetaceanPack_3523_headGrad', () => {
    const g = ctx.createLinearGradient(0.28, -0.14, 0.62, 0.08);
    g.addColorStop(0, '#f59e0b');
    g.addColorStop(0.55, '#fde047');
    g.addColorStop(1, '#fef9c3');
    return g;
  });
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.ellipse(0.46, -0.015, 0.17, 0.115, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // Conical slate-blue spear-beak + black gular line
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.moveTo(0.57, -0.068);
  ctx.lineTo(0.92, 0);
  ctx.lineTo(0.57, 0.068);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.6 * px;
  ctx.beginPath();
  ctx.moveTo(0.57, 0.005);
  ctx.lineTo(0.9, 0);
  ctx.stroke();

  // Eye + dark ring
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(0.56, -0.032, 0.034, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.arc(0.564, -0.034, 0.017, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(0.567, -0.034, 0.008, 0, Math.PI * 2);
  ctx.fill();

  // Near wing (white inner + black primary tips)
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(0.16, 0.04);
  ctx.quadraticCurveTo(-0.06, elbowY, tipX, tipY);
  ctx.quadraticCurveTo(-0.28, elbowY * 0.45, -0.26, 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(gnLerp(0, tipX, 0.52), gnLerp(elbowY * 0.6, tipY, 0.52));
  ctx.lineTo(tipX, tipY);
  ctx.lineTo(gnLerp(-0.22, tipX, 0.52), gnLerp(elbowY * 0.35, tipY, 0.52));
  ctx.closePath();
  ctx.fill();

  // Caught sardine in beak during early Ch 4
  if (ep.caughtSardine > 0.05 && ep.caughtSardine < 0.72) {
    const sProg = gnSmoothstep(0.05, 0.72, ep.caughtSardine);
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.ellipse(gnLerp(0.84, 0.52, sProg), 0.02, 0.12, 0.032, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Radiographic X-Ray Layers 1–4 (x-ray-spec.md)
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha = xa;

    // Layer 1: Translucent cyan glass shell + bright cyan contour rim
    ctx.fillStyle = 'rgba(78, 134, 174, 0.26)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.80)';
    ctx.lineWidth = 2.0 * px;
    ctx.beginPath();
    ctx.moveTo(0.92, 0);
    ctx.lineTo(0.57, -0.07);
    ctx.quadraticCurveTo(0.32, -0.17, -0.08, -0.15);
    ctx.quadraticCurveTo(-0.46, -0.11, -0.78, 0);
    ctx.quadraticCurveTo(-0.46, 0.11, -0.08, 0.16);
    ctx.quadraticCurveTo(0.32, 0.17, 0.57, 0.07);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Layer 3: Articulated Avian Skeleton (skull, braced spine, ribs, wing bones)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.68)';
    ctx.lineWidth = 1.9 * px;
    ctx.beginPath();
    ctx.moveTo(0.9, 0);
    ctx.lineTo(0.58, -0.055);
    ctx.arc(0.49, -0.015, 0.075, -0.9, 1.0);
    ctx.lineTo(0.9, 0);
    ctx.stroke();

    ctx.setLineDash([4 * px, 3 * px]);
    ctx.beginPath();
    ctx.moveTo(0.42, -0.01);
    ctx.lineTo(-0.62, -0.01);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.lineWidth = 1.45 * px;
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.54)';
    for (let r = 0; r < 5; r++) {
      const rx = 0.12 - r * 0.085;
      ctx.beginPath();
      ctx.moveTo(rx, -0.02);
      ctx.quadraticCurveTo(rx - 0.03, 0.09, rx + 0.01, 0.115);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0.1, 0.02);
    ctx.lineTo(-0.04, elbowY * 0.72);
    ctx.lineTo(tipX * 0.85, tipY * 0.82);
    ctx.stroke();

    // Layer 4: Connected Organs
    // 4a. Subcutaneous Air-Sac Airbags (throat, neck, chest)
    const abScale = 0.45 + ep.airbagInflate * 0.72;
    ctx.fillStyle =
      ep.impactPulse > 0.2
        ? `rgba(253, 224, 71, ${0.42 + ep.impactPulse * 0.45})`
        : `rgba(56, 232, 255, ${0.28 + ep.airbagInflate * 0.34})`;
    ctx.strokeStyle = ep.impactPulse > 0.2 ? '#fde047' : '#38e8ff';
    ctx.lineWidth = 1.6 * px;
    const sacs = [
      { x: 0.34, y: 0.055, rx: 0.1 * abScale, ry: 0.058 * abScale },
      { x: 0.19, y: 0.085, rx: 0.13 * abScale, ry: 0.064 * abScale },
      { x: 0.38, y: -0.075, rx: 0.075 * abScale, ry: 0.035 * abScale },
    ];
    for (const sac of sacs) {
      ctx.beginPath();
      ctx.ellipse(sac.x, sac.y, sac.rx, sac.ry, 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 4b. Sealed Nostrils & Nictitating Goggle highlight
    ctx.fillStyle = '#a5f3fc';
    ctx.beginPath();
    ctx.arc(0.63, -0.028, 0.022, 0, Math.PI * 2);
    ctx.fill();

    // 4c. Dorsal Aorta
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.82)';
    ctx.lineWidth = 1.7 * px;
    ctx.beginPath();
    ctx.moveTo(0.48, -0.02);
    ctx.quadraticCurveTo(0.24, 0.01, 0.06, 0.03);
    ctx.lineTo(-0.34, 0);
    ctx.stroke();

    // 4d. Lungs compressing smoothly with water pressure
    const lungScale = 1 / (1 + Math.max(0, -ep.altM) / 14);
    ctx.fillStyle = 'rgba(255, 154, 182, 0.56)';
    ctx.strokeStyle = 'rgba(255, 228, 236, 0.88)';
    ctx.lineWidth = 1.2 * px;
    ctx.beginPath();
    ctx.ellipse(-0.08, -0.045, 0.105 * lungScale, 0.048 * lungScale, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4e. Iconic Beating Heart
    const hx = 0.06;
    const hy = 0.032;
    const hGlow = ctx.createRadialGradient(hx, hy, 0.005, hx, hy, 0.095 * heartPulse);
    hGlow.addColorStop(0, 'rgba(255, 59, 92, 0.58)');
    hGlow.addColorStop(1, 'rgba(255, 59, 92, 0)');
    ctx.fillStyle = hGlow;
    ctx.beginPath();
    ctx.arc(hx, hy, 0.095 * heartPulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(0.052 * heartPulse, 0.052 * heartPulse);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.moveTo(0, 0.65);
    ctx.bezierCurveTo(-0.95, 0.15, -0.95, -0.85, 0, -0.25);
    ctx.bezierCurveTo(0.95, -0.85, 0.95, 0.15, 0, 0.65);
    ctx.fill();
    ctx.restore();

    // 4f. Stomach / Crop filling live with swallowed sardine in Ch 4
    ctx.strokeStyle = '#4ade80';
    ctx.fillStyle = `rgba(74, 222, 128, ${0.15 + ep.stomachFill * 0.52})`;
    ctx.lineWidth = 1.3 * px;
    ctx.beginPath();
    ctx.ellipse(-0.26, 0.042, 0.11, 0.048, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
  ctx.restore();
  endHeroInspect(ctx, gannetInspect);

  ctx.restore(); // end world-stage micro-shake wrapper

  drawEpisodeWaterColumn25d(ctx, rctx, {
    width,
    height,
    time: liveT,
    pass: 'fg',
    preset: 'pelagicSunlit',
    xrayAlpha: xa,
    surfaceY: waterY,
  });

  // 6. Layer 5 Upright Museum-Diagram Organ Pills (shared helper + right-edge telemetry clearance)
  const compact = width < 640;
  const cardW = compact ? 112 : 140;
  const rightMargin = cardW + 26;
  if (xa > 0.04) {
    const airbagPos = toScreen(0.24, 0.08);
    const nostrilPos = toScreen(0.64, -0.025);
    const heartPos = toScreen(0.06, 0.032);
    const lungsPos = toScreen(-0.08, -0.045);
    const stomachPos = toScreen(-0.26, 0.042);

    const airText =
      ep.impactPulse > 0.25
        ? `Airbags: CUSHIONING (${ep.gForce.toFixed(0)} g)`
        : ep.airbagInflate > 0.65
          ? 'Chest Airbags: INFLATED'
          : 'Chest Airbags: Ready';

    const pills: XrayOrganPillInput[] = [
      {
        organ: airbagPos,
        slot: { x: airbagPos.x + 114, y: airbagPos.y - 34 },
        text: airText,
        color: ep.impactPulse > 0.25 ? '#fde047' : '#38e8ff',
      },
      {
        organ: nostrilPos,
        slot: { x: nostrilPos.x + 118, y: nostrilPos.y - 72 },
        text: 'Sealed Nostrils • Goggles ON',
        color: '#a5f3fc',
      },
      {
        organ: heartPos,
        slot: { x: heartPos.x - 124, y: heartPos.y + 28 },
        text: `♥ ${Math.round(ep.bpm)} bpm${ep.bpm < 80 ? ' • Bradycardia' : ''}`,
        color: '#ff5c7c',
      },
      {
        organ: lungsPos,
        slot: { x: lungsPos.x - 124, y: lungsPos.y - 26 },
        text: `Lungs • ${ep.pressureAtm.toFixed(1)} atm`,
        color: '#ff9ab6',
      },
    ];
    if (ep.stomachFill > 0.2) {
      pills.push({
        organ: stomachPos,
        slot: { x: stomachPos.x - 122, y: stomachPos.y + 62 },
        text: 'Sardine Swallowed Underwater',
        color: '#4ade80',
      });
    }
    drawXrayOrganPills(ctx, rctx, pills, width, height, xa, {
      exclusions: [gannetTelemetryCardRect(width, height)],
      onHero: true,
    });
  }

  // 7. Documentary Forensic Replay Vignette, Rewind Flash, Top-Center Pills & Stacked Badges
  if (ep.replayActive && ep.slowMoAmt > 0.02) {
    ctx.save();
    const vg = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.26,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.74
    );
    vg.addColorStop(0, 'rgba(3, 14, 28, 0)');
    vg.addColorStop(1, `rgba(2, 10, 22, ${0.38 * ep.slowMoAmt})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  if (ep.rewindFlash > 0.01) {
    ctx.fillStyle = `rgba(214, 244, 255, ${ep.rewindFlash * 0.24})`;
    ctx.fillRect(0, 0, width, height);
  }

  const replayCenterX = Math.min(width * 0.48, width - rightMargin - 140);
  if (ep.chapter === 1 && ep.ch2Beat === 'rewind') {
    ctx.save();
    ctx.font = '800 11.5px Outfit, Nunito, sans-serif';
    const label = '↺  REWINDING 98 km/h ENTRY…';
    const pillW = Math.max(216, ctx.measureText(label).width + 28);
    const pillH = 26;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = replayPillTopY(rctx.hudLayout, width, height);
    ctx.fillStyle = 'rgba(6, 20, 38, 0.88)';
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.85)';
    ctx.lineWidth = 1.4;
    rctx.roundRect(ctx, pillX, pillY, pillW, pillH, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#cffafe';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + pillW * 0.5, pillY + pillH * 0.5 + 0.5);
    ctx.restore();
  } else if (ep.replayActive) {
    ctx.save();
    ctx.font = '800 11.5px Outfit, Nunito, sans-serif';
    const label = '↺  SLOW-MO REPLAY • 0.22× IMPACT';
    const pillW = Math.max(246, ctx.measureText(label).width + 38);
    const pillH = 28;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = replayPillTopY(rctx.hudLayout, width, height);
    ctx.fillStyle = 'rgba(6, 20, 38, 0.88)';
    ctx.strokeStyle = 'rgba(245, 185, 66, 0.85)';
    ctx.lineWidth = 1.4;
    rctx.roundRect(ctx, pillX, pillY, pillW, pillH, 14);
    ctx.fill();
    ctx.stroke();

    const pulse = 0.55 + 0.45 * Math.sin(liveT * 5.2);
    ctx.fillStyle = `rgba(245, 185, 66, ${pulse})`;
    ctx.beginPath();
    ctx.arc(pillX + 16, pillY + pillH * 0.5, 4.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + pillW * 0.5 + 7, pillY + pillH * 0.5 + 0.5);
    ctx.restore();
  }

  // Tier 3 Kinetic Story-Beat Badges (stacked cleanly below replay pill at y >= 138!)
  if (ep.chapter === 1 && ep.ch2Beat === 'real_speed' && t >= 33.6 && t < 35.9) {
    drawCuttlefishKineticBadge(ctx, rctx, replayCenterX, 108, '1.0× REAL SPEED • 98 km/h IMPACT!', '#38e8ff', width, height);
  } else if (ep.replayActive && ep.impactPulse > 0.28) {
    drawCuttlefishKineticBadge(ctx, rctx, replayCenterX, replayBadgeY(rctx.hudLayout, width, height), '19 g IMPACT • CHEST AIRBAGS CUSHION', '#fde047', width, height);
  }

  // 8. Tier 4 Right-Edge Ballistic Telemetry Card
  gnDrawBallisticTelemetryCard(ctx, rctx, ep, width, height);

  // 9. Interactive Hover Highlight Ring
  if (hoveredTarget?.kind === 'episode_feature') {
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    const haloInspect = hoveredTarget.featureId !== 'gannet_baitball' && beginHeroInspect(ctx, rctx, false);
    ctx.beginPath();
    if (hoveredTarget.featureId === 'gannet_beak_skull') {
      const p = toScreen(0.66, -0.01);
      ctx.arc(p.x, p.y, Math.max(22, L * 0.24), 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'gannet_airbags') {
      const p = toScreen(0.24, 0.06);
      ctx.arc(p.x, p.y, Math.max(26, L * 0.26), 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'gannet_wings') {
      const p = toScreen(-0.12, elbowY * 0.65);
      ctx.arc(p.x, p.y, Math.max(30, L * 0.34), 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'gannet_baitball') {
      ctx.ellipse(ballX, ballY, 155, 78, 0, 0, Math.PI * 2);
    }
    ctx.stroke();
    endHeroInspect(ctx, haloInspect);
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.restore();
}


function gnDrawBallisticTelemetryCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: GannetPlungeState,
  width: number,
  height: number
): void {
  const { x: bx, y: by, w: boxW, h: boxH } = gannetTelemetryCardRect(width, height);
  const trackH = boxH - 122;

  ctx.save();
  ctx.fillStyle = 'rgba(4, 12, 28, 0.82)';
  rctx.roundRect(ctx, bx, by, boxW, boxH, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 226, 255, 0.24)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#38e8ff';
  ctx.font = '800 9.5px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BALLISTIC TELEMETRY', bx + boxW * 0.5, by + 16);

  // Altitude / Depth vertical gauge (+30 m -> 0 m -> -12 m)
  const tx = bx + 12;
  const ty = by + 24;
  const tw = boxW - 24;
  const tg = ctx.createLinearGradient(0, ty, 0, ty + trackH);
  tg.addColorStop(0, 'rgba(56, 189, 248, 0.32)');
  tg.addColorStop(0.7, 'rgba(186, 230, 253, 0.24)');
  tg.addColorStop(0.72, 'rgba(14, 116, 144, 0.52)');
  tg.addColorStop(1, 'rgba(4, 20, 40, 0.84)');
  ctx.fillStyle = tg;
  rctx.roundRect(ctx, tx, ty, tw, trackH, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.stroke();

  const waterLineY = ty + trackH * (30 / 42);
  ctx.strokeStyle = 'rgba(224, 247, 255, 0.82)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(tx + 2, waterLineY);
  ctx.lineTo(tx + tw - 2, waterLineY);
  ctx.stroke();

  const altFrac = gnClamp01((30 - ep.altM) / 42);
  const markerY = ty + 4 + altFrac * (trackH - 8);
  ctx.fillStyle = '#fbbf24';
  rctx.roundRect(ctx, tx + 6, markerY - 2.5, tw - 12, 5, 2.5);
  ctx.fill();

  const peakHold = ep.chapter === 1 && ep.ch2Beat === 'real_speed' && ep.impactU >= 0.95;
  const rows: ReadonlyArray<[string, string, boolean]> = [
    ['Alt / Depth', `${ep.altM >= 0 ? '+' : ''}${ep.altM.toFixed(1)} m`, false],
    ['Speed', peakHold ? '98 km/h PK' : `${Math.round(ep.speedKmh)} km/h`, peakHold],
    ['Impact', peakHold ? '19.0 g PK' : `${ep.gForce.toFixed(1)} g`, peakHold],
    ['Heart', `${Math.round(ep.bpm)} bpm`, false],
  ];
  let ry = ty + trackH + 17;
  for (const [label, val, isPeak] of rows) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9ec2dc';
    ctx.font = '700 10px Nunito, sans-serif';
    ctx.fillText(label, bx + 11, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = isPeak ? '#fde047' : '#f8fbff';
    ctx.font = '800 11px Nunito, sans-serif';
    ctx.fillText(val, bx + boxW - 11, ry);
    ry += 16;
  }

  const hot = ep.impactPulse > 0.25 || ep.airbagInflate > 0.68 || peakHold;
  const badgeText =
    ep.impactPulse > 0.25
      ? 'Airbags: CUSHIONING'
      : ep.airbagInflate > 0.68
        ? 'Airbags: INFLATED'
        : ep.altM < 0
          ? 'Airbags: Compressed'
          : 'Airbags: Standby';
  ctx.fillStyle = hot ? 'rgba(251, 191, 36, 0.22)' : 'rgba(56, 232, 255, 0.14)';
  ctx.strokeStyle = hot ? 'rgba(251, 191, 36, 0.72)' : 'rgba(56, 232, 255, 0.35)';
  rctx.roundRect(ctx, bx + 10, ry - 4, boxW - 20, 20, 7);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = hot ? '#fef3c7' : '#cffafe';
  ctx.font = '800 9.5px Nunito, sans-serif';
  ctx.fillText(badgeText, bx + boxW * 0.5, ry + 9.5);
  ctx.restore();
}

// ============================================================================
// Episode 24: Bottlenose Dolphin — "The Mud-Ring Net"
// ============================================================================

function drawBottlenoseDolphinActor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angle: number,
  facing: 1 | -1,
  time: number,
  flukePhase: number,
  jawOpen: number,
  stomachFill: number,
  xa: number,
  isHero: boolean,
  hovered: boolean,
  outPills?: XrayOrganPillInput[]
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(facing * scale, scale);

  const skinAlpha = 1 - 0.74 * xa;
  const flukeY = Math.sin(flukePhase) * 9;
  const gape = Math.max(0, Math.min(1, jawOpen));

  // Far pectoral flipper (Tier A/B depth separation)
  ctx.save();
  ctx.globalAlpha = skinAlpha * 0.85;
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(14, 10);
  ctx.quadraticCurveTo(4, 24, -4, 26);
  ctx.quadraticCurveTo(-2, 16, 6, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Main body silhouette (countershaded slate-gray back -> lighter flank -> cream-white belly)
  ctx.save();
  ctx.globalAlpha = skinAlpha;
  const bodyGrad = ctx.createLinearGradient(0, -24, 0, 22);
  bodyGrad.addColorStop(0, '#3b4958');
  bodyGrad.addColorStop(0.55, '#6b7c8d');
  bodyGrad.addColorStop(1, '#eef2f6');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(64, 1); // rostrum tip
  ctx.quadraticCurveTo(48, -4, 38, -11); // melon forehead
  ctx.quadraticCurveTo(18, -22, -4, -18); // dorsal arch
  // Falcate dorsal fin
  ctx.quadraticCurveTo(-12, -38, -20, -35);
  ctx.quadraticCurveTo(-14, -22, -16, -15);
  ctx.quadraticCurveTo(-46, -10, -72, -3 + flukeY * 0.45);
  // Tail flukes
  ctx.quadraticCurveTo(-88, -15 + flukeY, -96, -18 + flukeY);
  ctx.quadraticCurveTo(-86, -3 + flukeY * 0.6, -84, flukeY * 0.4);
  ctx.quadraticCurveTo(-88, 6 + flukeY * 0.6, -94, 17 + flukeY);
  ctx.quadraticCurveTo(-84, 12 + flukeY, -70, 3 + flukeY * 0.45);
  // Ventral belly
  ctx.quadraticCurveTo(-36, 13, 0, 16);
  ctx.quadraticCurveTo(28, 16, 40, 8);
  ctx.lineTo(62, 5 + gape * 12); // lower jaw tip
  ctx.quadraticCurveTo(44, 4 + gape * 4, 38, 3);
  ctx.lineTo(64, 1);
  ctx.closePath();
  ctx.fill();

  // Upper-flank sunlit highlight
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.36)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(36, -10);
  ctx.quadraticCurveTo(10, -18, -26, -12);
  ctx.stroke();

  // Eye + specular glint
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(36, -2, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(36.7, -2.7, 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Conical teeth when mouth is open
  if (gape > 0.08) {
    ctx.fillStyle = '#f8fafc';
    for (let i = 0; i < 6; i++) {
      const tx = 43 + i * 3.1;
      ctx.beginPath();
      ctx.moveTo(tx, 2.5);
      ctx.lineTo(tx + 1.2, 5.2);
      ctx.lineTo(tx + 2.4, 2.5);
      ctx.fill();
    }
  }
  ctx.restore();

  // Near pectoral flipper
  ctx.save();
  ctx.globalAlpha = skinAlpha;
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(10, 10);
  ctx.quadraticCurveTo(-2, 26, -11, 29);
  ctx.quadraticCurveTo(-8, 16, 2, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (hovered) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-6, 0, 76, 24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 5-Layer Radiographic X-Ray (when xa > 0.02)
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha = xa;

    // Layer 1 & 2: Translucent cyan-glass hull fill + cyan radiographic rim
    ctx.fillStyle = 'rgba(86, 148, 178, 0.24)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(64, 1);
    ctx.quadraticCurveTo(48, -4, 38, -11);
    ctx.quadraticCurveTo(18, -22, -4, -18);
    ctx.quadraticCurveTo(-46, -10, -72, -3 + flukeY * 0.45);
    ctx.quadraticCurveTo(-36, 13, 0, 16);
    ctx.quadraticCurveTo(28, 16, 40, 8);
    ctx.lineTo(62, 5 + gape * 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Layer 3: Articulated cetacean skeleton (skull, rostrum, flexing spine, ribs, flipper)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.82)';
    ctx.lineWidth = 1.5;
    // Cranium & rostrum
    ctx.beginPath();
    ctx.ellipse(34, -3, 12, 8, 0, 0, Math.PI * 2);
    ctx.moveTo(45, -1);
    ctx.lineTo(62, 1);
    ctx.moveTo(41, 4);
    ctx.lineTo(60, 5 + gape * 10);
    ctx.stroke();

    // Segmented vertebral column
    ctx.beginPath();
    for (let i = 0; i <= 14; i++) {
      const vx = 22 - i * 6.5;
      const vy = -4 + Math.sin(i * 0.28) * 1.5 + (i / 14) * flukeY * 0.42;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.stroke();

    // Thoracic ribcage
    ctx.lineWidth = 1.1;
    for (let r = 0; r < 6; r++) {
      const rx = 18 - r * 5.2;
      ctx.beginPath();
      ctx.moveTo(rx, -4);
      ctx.quadraticCurveTo(rx - 2, 6, rx + 2, 11);
      ctx.stroke();
    }

    // Pentadactyl flipper bones
    ctx.beginPath();
    ctx.moveTo(7, 11);
    ctx.lineTo(-1, 20);
    ctx.lineTo(-7, 25);
    ctx.moveTo(-1, 20);
    ctx.lineTo(-4, 26);
    ctx.stroke();

    // Layer 4: Canonical Organs
    // Blowhole Nasal Plug (#a78bfa)
    ctx.fillStyle = '#a78bfa';
    ctx.beginPath();
    ctx.ellipse(31, -13, 3.6, 2.2, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Fatty Melon acoustic lens (#fbbf24)
    ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
    ctx.beginPath();
    ctx.ellipse(42, -5.5, 6.8, 4.2, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Mandibular Jaw Fats + Thin Pan Bone (#38bdf8)
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(35, 3.5);
    ctx.lineTo(54, 4.5 + gape * 7);
    ctx.stroke();

    // Lungs (#ff9ab6)
    ctx.fillStyle = 'rgba(255, 154, 182, 0.72)';
    ctx.beginPath();
    ctx.ellipse(6, -1.5, 12, 6.2, 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Dorsal aorta (#f43f5e) + Iconic Heart (#ff3b5c)
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(14, 3);
    ctx.lineTo(-22, -2);
    ctx.stroke();
    drawIconicXrayHeart(ctx, 13, 4.5, 0.28, time, 68);

    // Stomach (#4ade80) filling with caught mullet
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.4;
    ctx.fillStyle = `rgba(74, 222, 128, ${0.22 + stomachFill * 0.58})`;
    ctx.beginPath();
    ctx.ellipse(-9, 5, 7.5, 4.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Record CSS screen-space pill anchors for Hero Ring-Maker Dolphin (never ctx.getTransform() which bakes DPR + 2x inspect)
    if (isHero && outPills) {
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const pt = (lx: number, ly: number) => {
        const sx = lx * facing * scale;
        const sy = ly * scale;
        return {
          x: x + sx * cosA - sy * sinA,
          y: y + sx * sinA + sy * cosA,
        };
      };
      const pMelon = pt(42, -5.5);
      const pJaw = pt(45, 4.5 + gape * 5);
      const pPlug = pt(31, -13);
      const pHeart = pt(13, 4.5);
      const pLungs = pt(4, -2);
      outPills.push(
        { organ: pMelon, slot: { x: pMelon.x + 70, y: pMelon.y - 34 }, text: 'Melon • sound lens', color: '#fbbf24' },
        { organ: pJaw, slot: { x: pJaw.x + 70, y: pJaw.y + 30 }, text: 'Pan Bone + Jaw Fats', color: '#38bdf8' },
        { organ: pPlug, slot: { x: pPlug.x - 70, y: pPlug.y - 42 }, text: 'Blowhole Nasal Plug', color: '#a78bfa' },
        { organ: pHeart, slot: { x: pHeart.x - 70, y: pHeart.y + 34 }, text: 'Heart • steady', color: '#ff3b5c' },
        { organ: pLungs, slot: { x: pLungs.x - 70, y: pLungs.y - 12 }, text: 'Lungs • rapid breath', color: '#ff9ab6' }
      );
    }

    ctx.restore();
  }

  ctx.restore();
}

export function drawDolphinMudRingEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: DolphinMudRingState,
  w: number,
  h: number,
  time: number,
  xrayAlpha: number,
  hoveredFeature: EpisodeFeatureId | null
): void {
  const layout = computeDolphinMudRingActorScreenCoords(ep, w, h);
  const { waterlineY, seafloorY, ringX, ringY, ringRx, ringRy } = layout;
  const xa = Math.max(0, Math.min(1, xrayAlpha));
  const snap = evaluateDolphinSnap(ep.strikeU);

  // 1. Florida Bay Sky & Sunlit Turquoise Shallows
  const skyGrad = ctx.createLinearGradient(0, 0, 0, waterlineY);
  skyGrad.addColorStop(0, '#77abca');
  skyGrad.addColorStop(0.65, '#c8e4f1');
  skyGrad.addColorStop(1, '#dfeeed');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, waterlineY);

  const waterGrad = ctx.createLinearGradient(0, waterlineY, 0, h);
  waterGrad.addColorStop(0, '#38a3b6');
  waterGrad.addColorStop(0.42, '#1c8ca0');
  waterGrad.addColorStop(1, '#16697e');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, waterlineY, w, h - waterlineY);

  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'bg',
    preset: 'turbidShallow',
    xrayAlpha: xa,
    surfaceY: waterlineY,
  });

  // Tier C distant mangrove / mud bank haze
  ctx.fillStyle = 'rgba(22, 105, 126, 0.32)';
  ctx.beginPath();
  ctx.ellipse(w * 0.22, waterlineY - 4, 90, 12, 0, Math.PI, Math.PI * 2);
  ctx.ellipse(w * 0.78, waterlineY - 3, 110, 10, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Volumetric sunlit shafts (consistent top-left sun)
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const sx = w * (0.14 + i * 0.22) + Math.sin(time * 0.4 + i) * 12;
    const shaft = ctx.createLinearGradient(sx, waterlineY, sx + 55, seafloorY);
    shaft.addColorStop(0, 'rgba(224, 247, 250, 0.18)');
    shaft.addColorStop(1, 'rgba(224, 247, 250, 0.0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(sx, waterlineY);
    ctx.lineTo(sx + 48, waterlineY);
    ctx.lineTo(sx + 108, seafloorY);
    ctx.lineTo(sx + 38, seafloorY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Pale carbonate mud seafloor + swaying turtle-grass patches
  const floorGrad = ctx.createLinearGradient(0, seafloorY - 12, 0, h);
  floorGrad.addColorStop(0, '#f3ebd9');
  floorGrad.addColorStop(0.45, '#e7dcc6');
  floorGrad.addColorStop(1, '#cbb893');
  ctx.fillStyle = floorGrad;
  ctx.beginPath();
  ctx.moveTo(0, seafloorY);
  ctx.quadraticCurveTo(w * 0.5, seafloorY - 10, w, seafloorY + 4);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Turtle grass blades bent dynamically by ring-maker dolphin & expanding silt wave
  const dScale = layout.mob ? 0.82 : 1.05;
  const heroPitch = ep.ringSpin > 0.2 ? 0.14 : -0.05;
  const flukeTailX = layout.heroX - Math.cos(heroPitch) * 68 * dScale;
  const flukeTailY = layout.heroY - Math.sin(heroPitch) * 68 * dScale;
  const grassImpulses: FluidImpulseSource[] = [
    {
      x: layout.heroX,
      y: layout.heroY,
      vx: Math.cos(time * 0.9) * (32 + ep.ringSpin * 65),
      radius: 135 * dScale,
      strength: 0.42 + ep.ringSpin * 0.45,
    },
    {
      x: flukeTailX,
      y: flukeTailY,
      vx: -Math.cos(time * 0.9) * (24 + ep.ringSpin * 55),
      radius: 110 * dScale,
      strength: 0.35 + ep.ringSpin * 0.4,
    },
  ];
  if (ep.siltWall > 0.08) {
    grassImpulses.push({
      x: ringX,
      y: seafloorY,
      radius: ringRx * 1.45,
      strength: 0.28 * ep.siltWall,
    });
  }

  ctx.strokeStyle = '#5b8c5a';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 24; i++) {
    const gx = w * (0.04 + (i * 0.92) / 23);
    if (Math.abs(gx - ringX) < ringRx * 0.55) continue;
    const baseSway = Math.sin(time * 1.6 + i * 0.7) * 5;
    const imp = computeFluidBendImpulse(gx, grassImpulses, time, seafloorY);
    const bendOffset = imp.bendRad * 22 + imp.flutter * 3.5;
    const bladeH = 26 + (i % 3) * 4;
    ctx.beginPath();
    ctx.moveTo(gx, seafloorY + 4);
    ctx.quadraticCurveTo(
      gx + baseSway + bendOffset * 0.55,
      seafloorY - bladeH * 0.52,
      gx + baseSway * 1.4 + bendOffset,
      seafloorY - bladeH + Math.abs(bendOffset) * 0.18
    );
    ctx.stroke();
  }

  // Waterline splash events (synced deterministically to Ch 3 strikeU for 1x / rewind / slow-mo parity)
  const splashEvents: WaterlineCrossEvent[] = [];
  const splashClock = ep.chapter === 2 && ep.ch3Beat !== 'none' ? ep.strikeU * 1.4 : time;
  if (ep.chapter === 2 && ep.ch3Beat !== 'none') {
    splashEvents.push(
      { x: ringX + ringRx * 0.16, tCross: 0.14 * 1.4, strength: 0.95, radius: 44, direction: 'up' },
      { x: layout.catcherX - 22, tCross: 0.78 * 1.4, strength: 1.4, radius: 58, direction: 'down' }
    );
  } else if (ep.siltWall > 0.45 && ep.chapter <= 2) {
    // Periodic startled mullet skims breaking the surface inside the shrinking ring
    const cycle = Math.floor(time / 2.2);
    for (let k = 0; k < 2; k++) {
      const c = cycle - k;
      if (c < 0) continue;
      const lx = ringX + Math.sin(c * 2.7) * ringRx * 0.45;
      splashEvents.push({ x: lx, tCross: c * 2.2 + 0.4, strength: 0.52, radius: 30, direction: 'up' });
    }
  }

  // Waterline reflection band deformed by computeWaterlineSplashPacket
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.78)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let sx = 0; sx <= w; sx += 12) {
    const pkt = computeWaterlineSplashPacket(sx, splashEvents, splashClock);
    const wy = waterlineY + Math.sin(time * 2.1 + sx * 0.025) * 2.2 + pkt.waveDy;
    if (sx === 0) ctx.moveTo(sx, wy);
    else ctx.lineTo(sx, wy);
  }
  ctx.stroke();

  // 2. Carbonate Silt Curtain (multi-layered turbulent silt puffs spawned directly behind ring-maker's flukes)
  if (ep.siltWall > 0.03) {
    ctx.save();
    const wallH = (seafloorY - waterlineY) * Math.min(1, ep.siltWall * 1.15);
    const ringAngularVel = 0.55 + ep.ringSpin * 0.95;

    // Turbulent fluke-shed puffs orbiting behind the ring-maker
    const flukePuffs = computeTurbulentPlumePuffs(
      (spawnT) => {
        const a = spawnT * ringAngularVel;
        const fx = ringX + Math.cos(a) * ringRx;
        const fy = seafloorY - 8 + Math.sin(a) * (ringRy * 0.28);
        return {
          x: fx,
          y: fy,
          vx: -Math.sin(a) * 14,
          vy: -wallH * 0.34,
          baseRadius: 14 + ep.siltWall * 10,
          intensity: ep.siltWall,
        };
      },
      time,
      26,
      16,
      2.8
    );

    for (const p of flukePuffs) {
      const pyClamped = Math.max(waterlineY + 12, p.y);
      ctx.save();
      ctx.translate(p.x, pyClamped);
      ctx.rotate(p.rotation);
      ctx.fillStyle = `rgba(243, 235, 217, ${(0.38 * p.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.radius * 1.35, Math.max(12, p.radius * 0.88), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(217, 199, 163, ${(0.25 * p.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(p.radius * 0.22, p.radius * 0.14, p.radius * 0.95, Math.max(9, p.radius * 0.62), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Immediate swirling wake trail directly behind the hero's flukes
    const flukeWake = computeWakeTrailPoints(
      (st) => {
        const dt = time - st;
        const ang = dt * (1.2 + ep.ringSpin * 1.5);
        return {
          x: flukeTailX - Math.cos(heroPitch) * dt * 52 - Math.sin(ang) * 8,
          y: Math.min(seafloorY - 4, flukeTailY + Math.sin(ang * 2.4) * 6 + dt * 6),
          radius: 7 + ep.siltWall * 8,
          intensity: Math.min(1, 0.35 + ep.ringSpin * 0.65),
        };
      },
      time,
      8,
      0.11
    );
    for (const pt of flukeWake) {
      ctx.fillStyle = `rgba(246, 239, 224, ${(0.36 * pt.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (hoveredFeature === 'dolphin_mud_curtain') {
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(layout.siltX, layout.siltY, 64, 44, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Schooling Mullet (frantic schooling inside shrinking ring + body repulsion from dolphins)
  const mulletRepulsors: RepulsorActor[] = [
    { x: layout.heroX, y: layout.heroY, rx: 78 * dScale, ry: 32 * dScale, angle: heroPitch, strength: 36 },
    { x: layout.catcherX, y: layout.catcherY, rx: 64 * dScale, ry: 28 * dScale, angle: -0.3, strength: 32 },
  ];
  const panicBoost = 1 + ep.siltWall * 2.1;
  const tighten = 1 - ep.siltWall * 0.32;
  for (let i = 0; i < 10; i++) {
    const f1 = (1.4 + (i % 3) * 0.35) * panicBoost;
    const f2 = (1.9 + (i % 4) * 0.28) * panicBoost;
    const ph1 = time * f1 + i * 1.37;
    const ph2 = time * f2 + i * 0.93;
    const baseMx = ringX + Math.sin(ph1) * (ringRx * 0.42 * tighten);
    const baseMy = ringY + Math.cos(ph2) * (ringRy * 0.36 * tighten);
    const rep = computeBodyRepulsionOffset(baseMx, baseMy, mulletRepulsors, 1.0);
    const mx = baseMx + rep.dx;
    const my = Math.max(waterlineY + 10, Math.min(seafloorY - 10, baseMy + rep.dy));
    const vx = Math.cos(ph1) * f1 * ringRx * 0.42 * tighten + rep.dx * 2.2;
    const vy = -Math.sin(ph2) * f2 * ringRy * 0.36 * tighten + rep.dy * 2.2;
    const heading = Math.atan2(vy, vx);
    const tailWag = Math.sin(time * (14 + ep.siltWall * 18) + i * 2.1) * 2.4;

    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(heading);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tail fin
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(-14, -3 + tailWag);
    ctx.lineTo(-14, 3 + tailWag);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(0, -1.3, 9, 1.5, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Featured Leaping Mullet
  ctx.save();
  ctx.translate(layout.mulletX, layout.mulletY);
  ctx.rotate(ep.chapter === 2 && ep.ch3Beat !== 'none' ? snap.mulletPitchRad : -0.06);
  // Beat A motion-blur streak during 1.0x Real Speed
  if (ep.ch3Beat === 'real_speed' && ep.strikeU > 0.05 && ep.strikeU < 0.92) {
    ctx.fillStyle = 'rgba(248, 250, 252, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-20, 4, 24, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.ellipse(0, -1.8, 13, 2, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(7, -1, 1.3, 0, Math.PI * 2);
  ctx.fill();
  if (hoveredFeature === 'dolphin_leaping_mullet') {
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Perimeter Catcher Podmates (2 supporting background catchers + 1 featured foreground catcher = 4-dolphin pod)
  const flukePhase = time * (2.6 + ep.ringSpin * 2.4);
  const storyT = getEpisodeStoryTime(ep);
  const replayBlend = Math.max(
    0,
    Math.min(
      1,
      Math.min(Math.max(0, (storyT - 80) / 2), 1) *
        (1 - Math.min(Math.max(0, (storyT - 113.5) / 4.5), 1))
    )
  );

  // Two supporting perimeter catchers (Tier B depth layering)
  ctx.save();
  ctx.globalAlpha = 0.82;
  drawBottlenoseDolphinActor(
    ctx,
    ringX + ringRx * 0.25,
    waterlineY + (seafloorY - waterlineY) * 0.24,
    layout.mob ? 0.56 : 0.68,
    -0.08,
    -1,
    time,
    flukePhase + 2.1,
    ep.catcherReady * 0.35,
    0,
    xa * 0.25,
    false,
    false
  );
  drawBottlenoseDolphinActor(
    ctx,
    ringX - ringRx * 0.18,
    waterlineY + (seafloorY - waterlineY) * 0.20,
    layout.mob ? 0.52 : 0.64,
    -0.05,
    1,
    time,
    flukePhase + 4.0,
    ep.catcherReady * 0.35,
    0,
    xa * 0.25,
    false,
    false
  );
  ctx.restore();

  const catcherJaw = (ep.catcherReady * 0.45) * (1 - replayBlend) + snap.jawOpen * replayBlend;
  const catcherPitch = -0.18 * (1 - replayBlend) + -0.52 * replayBlend;
  drawBottlenoseDolphinActor(
    ctx,
    layout.catcherX,
    layout.catcherY,
    layout.mob ? 0.74 : 0.92,
    catcherPitch,
    -1,
    time,
    flukePhase + 1.2,
    catcherJaw,
    ep.stomachFill,
    xa * 0.45,
    false,
    hoveredFeature === 'dolphin_catcher'
  );

  // Waterline splash crowns, expanding rings & ballistic droplets on every mullet leap & jaw snap
  for (const ev of splashEvents) {
    const crown = computeSplashCrown(ev, waterlineY, splashClock, 10);
    if (!crown.active) continue;
    ctx.save();
    if (crown.ringAlpha > 0.02) {
      ctx.strokeStyle = `rgba(240, 249, 255, ${crown.ringAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(ev.x, waterlineY + 1, crown.ringRadiusX, crown.ringRadiusY, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (crown.crownAlpha > 0.02 && crown.crownHeight > 1) {
      ctx.fillStyle = `rgba(248, 250, 252, ${(crown.crownAlpha * 0.72).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(ev.x - crown.crownWidth * 0.5, waterlineY);
      ctx.quadraticCurveTo(ev.x - crown.crownWidth * 0.25, waterlineY - crown.crownHeight, ev.x, waterlineY - crown.crownHeight * 0.58);
      ctx.quadraticCurveTo(ev.x + crown.crownWidth * 0.25, waterlineY - crown.crownHeight, ev.x + crown.crownWidth * 0.5, waterlineY);
      ctx.closePath();
      ctx.fill();
    }
    for (const d of crown.droplets) {
      ctx.fillStyle = `rgba(248, 250, 252, ${d.alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. Tier A Hero Ring-Maker Dolphin (inside 2x Inspect Zoom block)
  const pillInputs: XrayOrganPillInput[] = [];
  const inspectPushed = beginHeroInspect(ctx, rctx, true, ['dolphin_ring_maker']);
  drawBottlenoseDolphinActor(
    ctx,
    layout.heroX,
    layout.heroY,
    dScale,
    heroPitch,
    1,
    time,
    flukePhase,
    0.05,
    ep.stomachFill,
    xa,
    true,
    hoveredFeature === 'dolphin_ring_maker',
    pillInputs
  );
  endHeroInspect(ctx, inspectPushed);

  // Beat C Slow-Mo subtle edge vignette
  if (ep.ch3Beat === 'slow_mo' && ep.slowMoBlend > 0.04) {
    ctx.save();
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.34, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(6, 20, 38, 0)');
    vig.addColorStop(1, `rgba(6, 20, 38, ${0.36 * ep.slowMoBlend})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Rewind cyan flash in Beat B
  if (ep.rewindFlash > 0.02) {
    ctx.save();
    ctx.fillStyle = `rgba(56, 232, 255, ${0.14 * ep.rewindFlash})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'fg',
    preset: 'turbidShallow',
    xrayAlpha: xa,
    surfaceY: waterlineY,
  });

  // Tier 1 X-Ray Organ Pills (exclude HUD card + top-center spotlight/replay band so mobile/desktop never collide)
  const cardRect = dolphinHuntCardRect(w, h);
  const topBadgeBand = { x: Math.round(w * 0.5 - 140), y: 96, w: 280, h: 72 };
  if (xa > 0.08 && pillInputs.length > 0) {
    drawXrayOrganPills(ctx, rctx, pillInputs, w, h, xa, {
      onHero: true,
      exclusions: [cardRect, topBadgeBand],
    });
  }

  // Tier 2 Environmental Callouts (700 10.5px Nunito, hidden when X-Ray pills are active on mobile to prevent overlap)
  const drawTier2Pill = (lx: number, ly: number, text: string, color: string, alpha: number) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 10.5px Nunito, sans-serif';
    const bw = Math.ceil(ctx.measureText(text).width) + 18;
    ctx.fillStyle = 'rgba(4, 12, 28, 0.78)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    rctx.roundRect(ctx, lx - bw / 2, ly - 9, bw, 18, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fbff';
    ctx.textAlign = 'center';
    ctx.fillText(text, lx, ly + 3.5);
    ctx.restore();
  };

  if (ep.chapter <= 1 && !(layout.mob && xa > 0.25)) {
    const sx = ringX - ringRx * 0.45;
    const lx = Math.max(108, sx);
    const ly = seafloorY - 24;
    drawDottedCalloutLeader(ctx, lx, ly + 9, sx, seafloorY - 4, 'rgba(243, 235, 217, 0.72)', '#f3ebd9');
    drawTier2Pill(lx, ly, 'CARBONATE MUD BANK · 0.6 M', '#f3ebd9', 0.92);
  }
  if (ep.chapter === 1 && ep.siltWall > 0.2) {
    const ly = Math.max(waterlineY + 26, layout.siltY - 48);
    drawDottedCalloutLeader(ctx, layout.siltX, ly + 9, layout.siltX, layout.siltY - 16, 'rgba(253, 230, 138, 0.72)', '#fde68a');
    drawTier2Pill(layout.siltX, ly, '~8 M SILT RING', '#fde68a', Math.min(1, ep.siltWall * 1.4));
  }

  // Tier 3 Story-Beat Badges & Ch 3 Replay Header (replay header sits below spotlight badge band so they never overlap)
  const topSafeY = Math.max((rctx.hudLayout?.topInset ?? 104) + 20, 124);
  const replayHeaderY = Math.max((rctx.hudLayout?.topInset ?? 104) + 52, 156);
  if (ep.ch3Beat === 'real_speed') {
    drawCuttlefishKineticBadge(ctx, rctx, w * 0.5, replayHeaderY, '1.0× REAL SPEED', '#f8fafc', w, h);
  } else if (ep.ch3Beat === 'rewind') {
    drawCuttlefishKineticBadge(ctx, rctx, w * 0.5, replayHeaderY, '↺ REWIND', '#38e8ff', w, h);
  } else if (ep.ch3Beat === 'slow_mo') {
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.5 * ep.slowMoBlend;
    drawCuttlefishKineticBadge(ctx, rctx, w * 0.5, replayHeaderY, '↺ SLOW-MO REPLAY', '#38bdf8', w, h);
    ctx.restore();
  } else if (ep.ringMakerBadgeAlpha > 0.04) {
    ctx.save();
    ctx.globalAlpha = ep.ringMakerBadgeAlpha;
    drawCuttlefishKineticBadge(ctx, rctx, w * 0.5, topSafeY, 'RING-MAKER CIRCLING', '#38bdf8', w, h);
    ctx.restore();
  } else if (ep.catcherReadyBadgeAlpha > 0.04) {
    ctx.save();
    ctx.globalAlpha = ep.catcherReadyBadgeAlpha;
    drawCuttlefishKineticBadge(ctx, rctx, w * 0.5, topSafeY, 'CATCHER JAWS READY', '#fde047', w, h);
    ctx.restore();
  } else if (ep.rareSkillBadgeAlpha > 0.04) {
    ctx.save();
    ctx.globalAlpha = ep.rareSkillBadgeAlpha;
    drawCuttlefishKineticBadge(ctx, rctx, w * 0.5, topSafeY, 'RARE LOCAL SKILL', '#e2f4ff', w, h);
    ctx.restore();
  }

  // Tier 4 MUD-RING HUNT Telemetry Card
  ctx.save();
  ctx.fillStyle = 'rgba(10, 26, 46, 0.84)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
  ctx.lineWidth = 1.2;
  rctx.roundRect(ctx, cardRect.x, cardRect.y, cardRect.w, cardRect.h, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 9.5px Outfit, sans-serif';
  ctx.fillText('MUD-RING HUNT', cardRect.x + 10, cardRect.y + 18);

  const tRows: [string, string][] = [
    ['Bank Depth', `${ep.depthM.toFixed(1)} m`],
    ['Ring Size', ep.ringStageLabel],
    ['Pod Role', ep.podRoleLabel],
    ['Mullet Caught', `${ep.mulletCaught}`],
  ];
  const rowStep = layout.mob ? 26 : 28;
  let ty = cardRect.y + (layout.mob ? 34 : 38);
  for (const [k, v] of tRows) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 9px Nunito, sans-serif';
    ctx.fillText(k, cardRect.x + 10, ty);
    ctx.fillStyle = '#f8fafc';
    ctx.font = layout.mob ? '800 9px Nunito, sans-serif' : '800 10px Nunito, sans-serif';
    ctx.fillText(v, cardRect.x + 10, ty + 12);
    ty += rowStep;
  }
  ctx.restore();
}
