import {
  EpisodeRenderContext,
  drawDottedCalloutLeader,
} from "../../episodesShared.js";
import {
  computeEpisodeActorDepth,
  createBioCloudParticles,
  drawBioBloomLayer,
} from "../../depth25d.js";
import {
  computeBodyRepulsionOffset,
  computeWakeTrailPoints,
  type RepulsorActor,
} from "../../../episodePhysics.js";
import { dvmCardRect, dvmEchoCalloutPos } from "../../../episodes/dvm.js";
import {
  HUD_FALLBACK_TOP_INSET,
  HUD_PILL_PAD,
  hudFallbackBottomInset,
  sideCardAlpha,
  usableHudLayout,
  xrayPillMetrics,
} from "../../hudLayout.js";
import type {
  DvmState,
  HoveredTarget,
} from "../../../types.js";
import { drawPodCompanion } from "./shared.js";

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

  // 3. Vertical "Pillar-Sleeping" Sperm Whales (separated cleanly so they never overlap)
  const pillarWhales = [
    { dx: -168, depthM: 15, scale: 0.46, phase: 0.2 },
    { dx: -74, depthM: 29, scale: 0.38, phase: 1.9 },
  ] as const;
  for (const pw of pillarWhales) {
    const wy = rctx.depthToY(pw.depthM, cameraDepth, pxPerMeter) + Math.sin(time * 0.9 + pw.phase) * 4;
    const wx = anchorSx + pw.dx;
    // Rotate smoothly from horizontal (0) to vertical nose-up (-PI/2) as predatorSleepFactor -> 1
    const sleepTilt = -Math.PI * 0.48 * sf + Math.sin(time * 0.7 + pw.phase) * 0.04;
    drawPodCompanion(ctx, wx, wy, pw.scale, time * 0.35 + pw.phase, 0.58 + sf * 0.18, sleepTilt);
    // Subtle bioluminescent wake specks when predators wake & dive at dawn (Ch 4)
    if (sf < 0.75) {
      const wakeInt = (1 - sf) * 0.55;
      const pwWake = computeWakeTrailPoints(
        (st) => {
          const dt = time - st;
          return {
            x: wx - dt * 28,
            y: wy - dt * 18 + Math.sin(st * 4 + pw.phase) * 3,
            radius: 1.5 + dt * 1.1,
            intensity: wakeInt,
          };
        },
        time,
        6,
        0.14
      );
      for (const pt of pwWake) {
        ctx.fillStyle = `rgba(56, 232, 255, ${(0.5 * pt.alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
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

  ctx.restore();
}


/**
 * Renders Episode 4 — The Great Diel Vertical Migration ("Earth's Largest Living Wave"):
 *   - Moving isolume comfort-light contour band (`580 m -> 38 m -> 580 m`)
 *   - Stratified living elevator (krill cloud, counter-illuminating lanternfish core, glass squids & comb jellies)
 *   - "Phantom Seafloor" acoustic backscatter ripple across the dense swim-bladder band
 *   - Snoozing daytime/surface predators (`z z z`) above the rising wave
 */
const DVM_BIO_CLOUD = createBioCloudParticles(22);

export function drawDvmEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: DvmState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number,
  viewportWidth: number,
  viewportHeight = 800,
  xrayAlpha = 1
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

  // 2. Upper Tier: Dense Swirling Antarctic Krill Cloud (2.5D depth-layered)
  for (let i = 0; i < 92; i++) {
    const depth = computeEpisodeActorDepth('dvm', i, 8, 'support');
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
    ctx.fillStyle = `rgba(253, 186, 116, ${((0.42 + (i % 4) * 0.13) * depth.alpha).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(kx, ky, 3.2 * depth.scale, 1.35 * depth.scale, verticalDir * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bioluminescent bloom on real light-makers (lanternfish & krill) in the isolume core
  if (ep.counterIllumAlpha > 0.12) {
    drawBioBloomLayer(ctx, DVM_BIO_CLOUD, anchorSx, isolumeY, halfBandPx * 1.15, time, 'back', ep.counterIllumAlpha * 0.36);
  }

  // 3. Core Tier: Dense Lanternfish Shoal with Downward Counter-Illumination Photophores!
  const fishCount = 78;
  for (let i = 0; i < fishCount; i++) {
    const depth = computeEpisodeActorDepth('dvm', 200 + i, 12, 'support');
    const dir = i % 2 === 0 ? 1 : -1;
    const speed = 28 + (i % 6) * 8;
    const rawX = i * 53.7 + time * speed * dir;
    const fx = ((rawX % (viewportWidth + 100)) + (viewportWidth + 100)) % (viewportWidth + 100) - 50;
    const fy =
      isolumeY +
      (((i * 47) % 100) / 100 - 0.44) * halfBandPx * 1.15 +
      Math.sin(time * 2.0 + i * 1.3) * 6;

    ctx.save();
    ctx.globalAlpha = depth.alpha;
    ctx.translate(fx, fy);
    ctx.scale(dir * depth.scale, depth.scale);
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

  // 4. Lower Tier: Translucent Glass Squids & Iridescent Comb Jellies (softly part around waking predators)
  const dvmPredRepulsors: RepulsorActor[] =
    ep.predatorSleepFactor < 0.85
      ? [
          { x: ep.anchorX - cameraX - 168, y: rctx.depthToY(15, cameraDepth, pxPerMeter), rx: 72, ry: 48, strength: 38 },
          { x: ep.anchorX - cameraX - 74, y: rctx.depthToY(29, cameraDepth, pxPerMeter), rx: 64, ry: 42, strength: 34 },
          { x: ep.anchorX - cameraX + 128, y: rctx.depthToY(9.5, cameraDepth, pxPerMeter), rx: 64, ry: 34, strength: 34 },
        ]
      : [];
  for (let i = 0; i < 18; i++) {
    let sx =
      (((i * 143 + time * 14 * (i % 2 === 0 ? 1 : -1)) % (viewportWidth + 120)) +
        (viewportWidth + 120)) %
        (viewportWidth + 120) -
      60;
    let sy =
      isolumeY +
      halfBandPx * (0.45 + (i % 4) * 0.18) +
      Math.sin(time * 1.5 + i * 2.1) * 9;
    if (dvmPredRepulsors.length > 0) {
      const rep = computeBodyRepulsionOffset(sx, sy, dvmPredRepulsors, 1.0);
      sx += rep.dx;
      sy += rep.dy;
    }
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

  const cardAlpha = sideCardAlpha(xrayAlpha, viewportWidth, viewportHeight);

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

    // Crisp floating callout routed through the 4-slot scene label manager so it never collides with the badge or status card.
    const echoLabel = 'Phantom Seafloor Echo';
    const echoTargetY = isolumeY - halfBandPx + 6;
    if (rctx.enqueueSceneLabel) {
      const pillMetrics = xrayPillMetrics(viewportWidth, viewportHeight);
      ctx.font = pillMetrics.font;
      const lw = ctx.measureText(echoLabel).width + pillMetrics.padX * 2;
      rctx.enqueueSceneLabel(
        {
          id: 'scene:dvm:phantom_echo',
          text: echoLabel,
          color: '#38e8ff',
          kind: 'scene',
          anchor: { x: echoCenterX, y: echoTargetY },
          bw: lw,
          bh: pillMetrics.height,
        },
        Math.min(1, echoA * 1.4),
        cardAlpha > 0.02 ? [dvmCardRect(viewportWidth, viewportHeight)] : undefined
      );
      ctx.restore();
    } else {
      ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif';
      const lw = ctx.measureText(echoLabel).width + 18;
      const { lx, ly } = dvmEchoCalloutPos(echoCenterX, isolumeY, halfBandPx, lw, viewportWidth, viewportHeight, cardAlpha > 0.02);
      ctx.globalAlpha = Math.min(1, echoA * 1.4);
      drawDottedCalloutLeader(
        ctx,
        lx,
        ly > echoTargetY ? ly - 12 : ly + 12,
        echoCenterX,
        echoTargetY,
        'rgba(56, 232, 255, 0.74)',
        '#38e8ff'
      );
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

  // 7. Static Isolume label parked below the DSL with dotted leader, clamped to visible HUD bounds
  const badgeText = 'Isolume • the light level they follow';
  ctx.font = '700 13px "Outfit", "Plus Jakarta Sans", sans-serif';
  const boxW = ctx.measureText(badgeText).width + 26;
  const boxX = Math.max(18, Math.min(viewportWidth - boxW - 18, anchorSx - boxW * 0.5));
  const badgeHalfH = 16;
  const liveHud = usableHudLayout(rctx.hudLayout, viewportWidth, viewportHeight);
  const topInset = liveHud ? liveHud.topInset : HUD_FALLBACK_TOP_INSET;
  const bottomInset = liveHud ? liveHud.bottomInset : hudFallbackBottomInset(viewportWidth, viewportHeight);
  const minBadgeY = Math.max(92, topInset + HUD_PILL_PAD + badgeHalfH);
  const maxBadgeY = Math.max(minBadgeY, viewportHeight - bottomInset - HUD_PILL_PAD - badgeHalfH);
  let badgeY = Math.max(minBadgeY, Math.min(maxBadgeY, isolumeY + halfBandPx + 84));
  if (liveHud && liveHud.obstacles.length > 0) {
    const minX = boxX;
    const maxX = boxX + boxW;
    for (let pass = 0; pass < 4; pass++) {
      let lifted = false;
      for (const o of liveHud.obstacles) {
        if (o.y + o.h <= viewportHeight * 0.5) continue;
        const overlapsX = maxX > o.x - HUD_PILL_PAD && minX < o.x + o.w + HUD_PILL_PAD;
        const overlapsY = badgeY + badgeHalfH > o.y - HUD_PILL_PAD && badgeY - badgeHalfH < o.y + o.h + HUD_PILL_PAD;
        if (overlapsX && overlapsY) {
          const nextY = o.y - HUD_PILL_PAD - badgeHalfH;
          if (nextY < badgeY) {
            badgeY = Math.max(minBadgeY, nextY);
            lifted = true;
          }
        }
      }
      if (!lifted) break;
    }
  }
  const leaderStartY = badgeY - badgeHalfH;
  const leaderTargetY =
    isolumeY + halfBandPx - 4 <= leaderStartY - 4
      ? isolumeY + halfBandPx - 4
      : isolumeY <= leaderStartY - 4
        ? isolumeY
        : null;
  if (leaderTargetY !== null) {
    drawDottedCalloutLeader(
      ctx,
      boxX + boxW * 0.5,
      leaderStartY,
      anchorSx,
      leaderTargetY,
      'rgba(129, 140, 248, 0.82)',
      '#818cf8'
    );
  }
  ctx.fillStyle = 'rgba(7, 11, 30, 0.94)';
  ctx.strokeStyle = 'rgba(129, 140, 248, 0.86)';
  ctx.lineWidth = 1.5;
  rctx.roundRect(ctx, boxX, badgeY - badgeHalfH, boxW, badgeHalfH * 2, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f1f5ff';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, boxX + boxW * 0.5, badgeY + 4.5);

  // Status card is drawn in OceanRenderer after step 10 (_drawSurfaceWaves) so the waterline never crosses it.

  ctx.restore();
}
