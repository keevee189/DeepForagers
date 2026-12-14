import {
  EpisodeRenderContext,
  beginHeroInspect,
  heroInspectT,
  endHeroInspect,
  drawXrayOrganPills,
  drawIconicXrayHeart,
  drawCuttlefishKineticBadge,
  iguanaThermalRgb,
  iguanaThermometerRect,
  igClamp01,
  igLerp,
  igHash,
  cuttlefishTelemetryCardRect,
  cuttlefishCardLayout,
  mantisTelemetryCardRect,
  mantaTelemetryCardRect,
  electricRayTelemetryCardRect,
  type XrayOrganPillInput,
} from "../episodesShared.js";
import {
  computeElectricRayActorScreenCoords,
  computeIguanaGroundDepthM,
  computeMantaActorScreenCoords,
  computeMantisActorScreenCoords,
  getEpisodeStoryTime,
  IGUANA_SHORE_XF,
} from "../../episodes.js";
import {
  computeEpisodeActorDepth,
  createBioCloudParticles,
  drawBioBloomLayer,
  drawDorsalCaustics,
  drawEpisodeWaterColumn25d,
} from "../depth25d.js";
import {
  HUD_FALLBACK_TOP_INSET,
  HUD_PILL_PAD,
  cuttlefishStageLift,
  hudFallbackBottomInset,
  isCompactCanvas,
  isLandscapePhone,
  replayBadgeY,
  replayPillTopY,
} from "../hudLayout.js";
import {
  computeBodyRepulsionOffset,
  computeBurstPlumePuffs,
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
  BarreleyeState,
  CuttlefishHypnosisState,
  ElectricRayBatteryState,
  HoveredTarget,
  IguanaColdDiveState,
  MantisShrimpStrikeState,
  MantaRicochetState,
} from "../../types.js";



const BARRELEYE_SPARK_SEEDS = Array.from({ length: 18 }, (_, i) => ({
  angleFrac: i / 18,
  phase: (i * 0.37) % 1,
  radial: 6 + (i % 5) * 4,
}));


/**
 * Renders Episode 8: Deep-Sea Barreleye Fish ("The Glass-Domed Thief").
 * Choreographs all 4 harmonized WOW beats at 700 m:
 *   1. Nostril misdirection -> 475 nm skylight dome sweep
 *   2. Ghostly 10 m colonial siphonophore chandelier + copepod snare ripple
 *   3. Emerald 475 nm filter cone + X-Ray "Through the Emerald Lens" split PiP inset
 *   4. Gimbal eye-lock (90° -> 0°), parting-tentacle snatch & nematocyst dome sparks
 */
const BARRELEYE_SIPH_BLOOM = createBioCloudParticles(18);

export function drawBarreleyeEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: BarreleyeState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number,
  viewportWidth: number,
  viewportHeight: number,
  xrayAlpha: number
): void {
  const fishSx = ep.fishX - cameraX;
  const fishSy = rctx.depthToY(ep.fishDepthM, cameraDepth, pxPerMeter);
  const siphSx = ep.siphonophoreX - cameraX;
  const siphSy = rctx.depthToY(ep.siphonophoreDepthM, cameraDepth, pxPerMeter);
  const preySx = ep.preyX - cameraX;
  const preySy = rctx.depthToY(ep.preyDepthM, cameraDepth, pxPerMeter);

  ctx.save();

  // 1. Subtle 475 nm narrow-band downwelling blue shafts (swell in Beat 1B & Ch 2)
  const shaftBoost =
    0.045 + ep.domeSweep * 0.1 + (ep.scanConeAlpha > 0 ? 0.05 : 0) + xrayAlpha * 0.04;
  for (let i = 0; i < 5; i++) {
    const rx = viewportWidth * (0.14 + i * 0.18) + Math.sin(ep.elapsed * 0.25 + i) * 24;
    const rg = ctx.createLinearGradient(rx, 0, rx, viewportHeight * 0.78);
    rg.addColorStop(0, `rgba(56, 189, 248, ${shaftBoost.toFixed(3)})`);
    rg.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(rx - 22, 0);
    ctx.lineTo(rx + 22, 0);
    ctx.lineTo(rx + 85, viewportHeight * 0.78);
    ctx.lineTo(rx - 85, viewportHeight * 0.78);
    ctx.fill();
  }

  // 2. Living 10 m Colonial Siphonophore Chandelier (tentacles bend around dome + elastic snare snap-back)
  const domeScreenX = fishSx + Math.cos(ep.bodyPitchRad) * 32 * 1.25;
  const domeScreenY = fishSy + Math.sin(ep.bodyPitchRad) * 32 * 1.25 - 12;
  const domeRepulsor: RepulsorActor[] = [
    { x: domeScreenX, y: domeScreenY, rx: 48, ry: 38, strength: 44 },
  ];
  const siphStartX = siphSx - ep.siphSpanPx * 0.5;
  if (siphStartX <= viewportWidth + 140 && siphStartX + ep.siphSpanPx >= -140) {
    ctx.save();
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < ep.bellCount; i++) {
      const f = i / (ep.bellCount - 1);
      const bx = siphStartX + f * ep.siphSpanPx;
      const by = siphSy + Math.sin(f * 4.6 + ep.elapsed * 0.85) * 14;
      if (i === 0) ctx.moveTo(bx, by);
      else ctx.lineTo(bx, by);
    }
    ctx.stroke();

    for (let i = 0; i < ep.bellCount; i++) {
      const f = i / (ep.bellCount - 1);
      const bx = siphStartX + f * ep.siphSpanPx;
      const by = siphSy + Math.sin(f * 4.6 + ep.elapsed * 0.85) * 14;
      const isSnare = i === ep.snareBellIdx;
      const isGuard = i === ep.guardBellIdx;
      const bellDepth = isSnare || isGuard
        ? { z: 0, scale: 1, alpha: 1, foreground: false }
        : computeEpisodeActorDepth('barreleye_thief', i, 18, 'support');
      const len = (isSnare ? 132 : 92 + (i % 4) * 28) * bellDepth.scale;

      // Damped parting + circular dome-contact deflection around the Barreleye's fluid dome
      let partOffset = 0;
      const dxFish = bx - fishSx;
      if (ep.strikePos > 0.04 && Math.abs(dxFish) < 95) {
        partOffset = Math.sign(dxFish || 1) * (1 - Math.abs(dxFish) / 95) * 30 * ep.strikePos;
      }
      const midRep = computeBodyRepulsionOffset(bx, by + len * 0.62, domeRepulsor, 1.0);
      const tipRep = computeBodyRepulsionOffset(bx, by + len, domeRepulsor, 1.0);
      const snareSnapBack = isSnare && ep.captureGlint > 0.02 ? Math.sin(time * 22) * ep.captureGlint * 18 : 0;

      // Guard tentacle recoil sweep across dome in Beat 3C (64..70.8 s)
      const recoilWave =
        ep.storyTimeSec >= 64 && ep.storyTimeSec <= 70.5
          ? Math.sin(((ep.storyTimeSec - 64) / 6.5) * Math.PI)
          : 0;
      const recoilSweep = isGuard && ep.shieldHit > 0.02 ? recoilWave * 56 : 0;

      const activePulse = isSnare ? ep.snareAlarm : isGuard ? ep.shieldHit : 0;
      const baseAlpha = 0.16 + ep.scanConeAlpha * 0.13 + activePulse * 0.56;
      ctx.strokeStyle =
        activePulse > 0.08
          ? `rgba(244, 114, 182, ${Math.min(0.88, baseAlpha)})`
          : `rgba(192, 132, 252, ${baseAlpha})`;
      ctx.lineWidth = activePulse > 0.08 ? 2.1 : 1.15;

      const tipX = bx + partOffset + tipRep.dx + snareSnapBack + recoilSweep + Math.sin(ep.elapsed * 1.1 + i) * 14;
      const tipY = by + len + tipRep.dy * 0.5 - (isSnare && ep.captureGlint > 0.02 ? ep.captureGlint * 14 : 0);
      ctx.beginPath();
      ctx.moveTo(bx, by + 4);
      ctx.bezierCurveTo(
        bx - 10 + partOffset * 0.4 + midRep.dx * 0.6 + Math.sin(ep.elapsed + i) * 9,
        by + len * 0.36 + midRep.dy * 0.3,
        bx + 12 + partOffset * 0.8 + midRep.dx + snareSnapBack * 0.6 + recoilSweep * 0.6 + Math.cos(ep.elapsed + i) * 10,
        by + len * 0.72 + midRep.dy * 0.5,
        tipX,
        tipY
      );
      ctx.stroke();

      // Traveling bioluminescent snare / alarm node down filament + real siphonophore bloom
      if (activePulse > 0.08) {
        const waveFrac = (ep.elapsed * 1.6) % 1;
        const wx = bx + (tipX - bx) * waveFrac;
        const wy = by + 6 + (tipY - (by + 6)) * waveFrac;
        rctx.drawGlowSprite(ctx, wx, wy, 14, 14, 'siph_alarm', 244, 114, 182, activePulse * 0.78);
        drawBioBloomLayer(ctx, BARRELEYE_SIPH_BLOOM, wx, wy, 24, time, 'front', activePulse * 0.42 * (1 - 0.55 * xrayAlpha));
      }

      // Peristaltic translucent nectophore swimming bell
      const jetPulse = 0.5 + 0.5 * Math.sin(ep.elapsed * 3.1 - i * 0.55);
      const bellR = (11 + jetPulse * 2.4) * bellDepth.scale;
      const fgBellFade = bellDepth.foreground ? 1 - 0.45 * xrayAlpha : 1;
      ctx.fillStyle = `rgba(167, 139, 250, ${(0.18 + jetPulse * 0.14) * bellDepth.alpha * fgBellFade})`;
      ctx.beginPath();
      ctx.ellipse(
        bx,
        by,
        bellR,
        (7.5 - jetPulse * 1.2) * bellDepth.scale,
        Math.sin(ep.elapsed * 0.7 + i) * 0.14,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.strokeStyle = `rgba(224, 242, 254, ${0.22 + jetPulse * 0.2})`;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = `rgba(224, 242, 254, ${0.32 + jetPulse * 0.26})`;
      ctx.beginPath();
      ctx.arc(bx, by - 1, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Directional nematocyst spark ricochets glancing off the upper fluid skull dome
  if (ep.shieldHit > 0.04) {
    ctx.save();
    for (let k = 0; k < 8; k++) {
      const sp = (time * 2.6 + k * 0.19) % 1;
      const side = k % 2 === 0 ? 1 : -1;
      const sx = domeScreenX + side * (10 + sp * 34);
      const sy = domeScreenY - 18 - Math.sin(sp * Math.PI) * 14 + sp * 8;
      const alpha = (1 - sp) * ep.shieldHit * 0.92;
      ctx.strokeStyle = k % 2 === 0 ? `rgba(253, 224, 71, ${alpha.toFixed(3)})` : `rgba(244, 114, 182, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - side * 7, sy + 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Snared Twilight Copepod (mouth-proximity snatch pull + capture glint)
  if (!ep.preyEaten || ep.captureGlint > 0.02) {
    if (ep.preyEaten) {
      ctx.save();
      ctx.strokeStyle = `rgba(167, 243, 208, ${ep.captureGlint})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(preySx, preySy, 10 + (1 - ep.captureGlint) * 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else {
      const mouthSx = fishSx + Math.cos(ep.bodyPitchRad) * 56 * 1.25;
      const mouthSy = fishSy + Math.sin(ep.bodyPitchRad) * 56 * 1.25;
      const snatchPull = ep.strikePos > 0.65 ? Math.min(1, (ep.strikePos - 0.65) / 0.35) : 0;
      const drawPreyX = preySx + (mouthSx - preySx) * snatchPull * 0.82;
      const drawPreyY = preySy + (mouthSy - preySy) * snatchPull * 0.82;
      const filterBoost = Math.max(ep.scanConeAlpha, xrayAlpha * 0.85);
      const glowAlpha = Math.min(0.92, 0.26 + filterBoost * 0.62 + ep.snareAlarm * 0.35);
      rctx.drawGlowSprite(
        ctx,
        drawPreyX,
        drawPreyY,
        18 + filterBoost * 10,
        18 + filterBoost * 10,
        'barreleye_prey_glow',
        110,
        231,
        183,
        glowAlpha * 0.55
      );
      ctx.save();
      ctx.translate(drawPreyX, drawPreyY);
      ctx.scale(1 - snatchPull * 0.35, 1 - snatchPull * 0.35);
      ctx.rotate(Math.sin(time * 4) * 0.18);
      ctx.fillStyle = filterBoost > 0.3 ? '#ecfdf5' : 'rgba(186, 230, 253, 0.74)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.8, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(167, 243, 208, 0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(4, -1);
      ctx.lineTo(10, -5);
      ctx.moveTo(4, 1);
      ctx.lineTo(10, 5);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 4. Macropinna microstoma (Barreleye Fish at 1.25x scale so eye pivot aligns with (30, -10)),
  // magnified under the 2× X-Ray Inspect Zoom
  const barreleyeInspect = beginHeroInspect(ctx, rctx);
  const fishScale = 1.25;
  ctx.save();
  ctx.translate(fishSx, fishSy);
  ctx.rotate(ep.bodyPitchRad);
  ctx.scale(fishScale, fishScale);

  // 4a. Upward / Gimbal Emerald Optical Filter Cone
  const coneAlpha = Math.max(ep.scanConeAlpha * 0.3, xrayAlpha * 0.26);
  if (coneAlpha > 0.01) {
    ctx.save();
    ctx.translate(24, -8);
    ctx.rotate(ep.eyeLocalAngleRad);
    const cg = ctx.createLinearGradient(0, 0, 265, 0);
    cg.addColorStop(0, `rgba(52, 211, 153, ${coneAlpha.toFixed(3)})`);
    cg.addColorStop(0.65, `rgba(52, 211, 153, ${(coneAlpha * 0.35).toFixed(3)})`);
    cg.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(270, -70);
    ctx.lineTo(270, 70);
    ctx.closePath();
    ctx.fill();
    if (xrayAlpha > 0.05) {
      ctx.strokeStyle = `rgba(56, 232, 255, ${(0.72 * xrayAlpha).toFixed(2)})`;
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // 4b. Broad Translucent Hovering Pectoral & Pelvic Fins
  const finRow = Math.sin(time * 3.0) * 3.5;
  ctx.fillStyle = 'rgba(148, 163, 184, 0.26)';
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.34)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(-18, 22 + finRow, 40, 12, 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.beginPath();
  ctx.ellipse(-54, 19 - finRow * 0.4, 20, 7, 0.42, 0, Math.PI * 2);
  ctx.fill();

  // 4c. Forked Tail Fin & Velvety Dark Mesopelagic Body
  ctx.fillStyle = 'rgba(100, 116, 139, 0.5)';
  ctx.beginPath();
  ctx.moveTo(-96, 0);
  ctx.lineTo(-128, -24);
  ctx.lineTo(-116, 0);
  ctx.lineTo(-128, 24);
  ctx.closePath();
  ctx.fill();

  const bodyGrad = rctx.getCachedGradient('ep_sensoryReef_294_bodyGrad', () => {
    const g = ctx.createLinearGradient(-100, -24, 62, 24);
    g.addColorStop(0, '#0f172a');
    g.addColorStop(0.55, '#1e293b');
    g.addColorStop(1, '#334155');
    return g;
  });
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-100, -3);
  ctx.quadraticCurveTo(-56, -24, 4, -22);
  ctx.quadraticCurveTo(36, -18, 60, 2);
  ctx.quadraticCurveTo(56, 12, 42, 16);
  ctx.quadraticCurveTo(8, 23, -10, 22);
  ctx.quadraticCurveTo(-58, 21, -100, 4);
  ctx.closePath();
  ctx.fill();

  // 4d. X-Ray Internal Skull Brain & Pivoting Optic Stalks
  if (xrayAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha *= xrayAlpha;
    ctx.fillStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.beginPath();
    ctx.ellipse(2, -4, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(56, 232, 255, 0.88)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(6, -5);
    ctx.lineTo(24 + Math.cos(ep.eyeLocalAngleRad) * 2, -8 + Math.sin(ep.eyeLocalAngleRad) * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 4e. Transparent Fluid-Filled Skull Dome
  const domeGrad = ctx.createRadialGradient(22, -16, 4, 22, -4, 48);
  domeGrad.addColorStop(0, `rgba(224, 242, 254, ${0.22 + ep.domeSweep * 0.2})`);
  domeGrad.addColorStop(0.68, `rgba(56, 232, 255, ${0.12 + ep.domeSweep * 0.1})`);
  domeGrad.addColorStop(1, 'rgba(56, 232, 255, 0.03)');
  ctx.fillStyle = domeGrad;
  ctx.beginPath();
  ctx.ellipse(23, -8, 43, 33, -0.06, Math.PI, Math.PI * 2.14);
  ctx.lineTo(59, 4);
  ctx.lineTo(-17, 4);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = `rgba(186, 230, 253, ${0.65 + ep.domeSweep * 0.35})`;
  ctx.lineWidth = 1.85 + ep.domeSweep * 1.1;
  ctx.stroke();

  // Specular crescent rim
  ctx.strokeStyle = `rgba(240, 249, 255, ${0.28 + ep.domeSweep * 0.48})`;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.ellipse(21, -12, 33, 22, -0.08, Math.PI * 1.15, Math.PI * 1.72);
  ctx.stroke();

  // 4f. Paired 2.5D Emerald Tubular Eyes Rotating Inside the Dome
  ctx.save();
  ctx.translate(24, -8);
  ctx.rotate(ep.eyeLocalAngleRad);
  ctx.fillStyle = '#022c22';
  ctx.fillRect(-5, -13, 18, 8);
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(-6, -10, 20, 20);
  ctx.strokeStyle = 'rgba(110, 231, 183, 0.42)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-6, -10, 20, 20);

  const eg = rctx.getCachedGradient('ep_sensoryReef_363_eg', () => {
    const g = ctx.createRadialGradient(14, 0, 2, 14, 0, 15);
    g.addColorStop(0, '#a7f3d0');
    g.addColorStop(0.55, '#10b981');
    g.addColorStop(1, 'rgba(16, 185, 129, 0)');
    return g;
  });
  ctx.fillStyle = eg;
  ctx.beginPath();
  ctx.arc(14, 0, 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#6ee7b7';
  ctx.beginPath();
  ctx.ellipse(14, 0, 6, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ecfdf5';
  ctx.beginPath();
  ctx.ellipse(15.5, -2.5, 2, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4g. Dark Olfactory Nares (Nostrils — NOT eyes!) above the mouth
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(49, 2.5, 2.6, 0, Math.PI * 2);
  ctx.arc(54, 4.0, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(49, 2.5, 2.8, 0, Math.PI * 2);
  ctx.stroke();

  // 4h. Nematocyst Deflection Sparks Along Outer Dome Meniscus (Beat 3C)
  if (ep.shieldHit > 0.02) {
    ctx.save();
    ctx.strokeStyle = `rgba(244, 114, 182, ${(ep.shieldHit * 0.92).toFixed(2)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(23, -8, 45, 35, -0.06, Math.PI * 1.4, Math.PI * 1.98);
    ctx.stroke();

    for (let i = 0; i < BARRELEYE_SPARK_SEEDS.length; i++) {
      const sp = BARRELEYE_SPARK_SEEDS[i]!;
      const a = Math.PI * (1.35 + sp.angleFrac * 0.65);
      const dist = ((ep.elapsed * 2.8 + sp.phase) % 1) * sp.radial;
      const sx = 23 + Math.cos(a) * (44 + dist);
      const sy = -8 + Math.sin(a) * (34 + dist);
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(253, 244, 255, ${ep.shieldHit.toFixed(2)})`
          : `rgba(244, 114, 182, ${ep.shieldHit.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 3 === 0 ? 2.1 : 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (xrayAlpha > 0.1) {
    // Under the 2× Inspect Zoom these labels keep their on-screen text size and hug the magnified dome.
    const inv = 1 / (rctx.heroInspect?.s ?? 1);
    const domeLabelY = -62 - 2 * inv;
    const pitchLabelY = 24 + 36 * inv;
    ctx.save();
    ctx.globalAlpha *= xrayAlpha;
    ctx.font = `700 ${12 * inv}px "Outfit", "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(4, 12, 28, 0.92)';
    ctx.lineWidth = 3.6 * inv;
    ctx.strokeText('FLUID SHIELD DOME', 18, domeLabelY);
    ctx.fillStyle = '#e0faff';
    ctx.fillText('FLUID SHIELD DOME', 18, domeLabelY);

    const pitchLabel = `EYE PITCH: ${ep.eyePitchDeg}° • 475nm FILTER`;
    ctx.strokeText(pitchLabel, 18, pitchLabelY);
    ctx.fillStyle = '#a7f3d0';
    ctx.fillText(pitchLabel, 18, pitchLabelY);
    ctx.restore();
  }

  ctx.restore();
  endHeroInspect(ctx, barreleyeInspect);

  // 5. X-Ray Circular "Through the Emerald Lens" Split PiP Inset (Upper-Right cleanly below Expedition Mini-Globe)
  if (xrayAlpha > 0.05) {
    const r = 74;
    const cx = Math.min(viewportWidth - 102, Math.max(r + 24, viewportWidth - 98));
    const globeClearCy = viewportHeight > 580 ? 316 : 216;
    const cy = Math.min(viewportHeight - 175, Math.max(globeClearCy, Math.min(viewportHeight * 0.44, 336)));

    ctx.save();
    // The PiP inset steps aside while the hero is under the 2× X-Ray Inspect Zoom.
    ctx.globalAlpha *= xrayAlpha * (1 - (rctx.heroInspect?.t ?? 0));
    ctx.fillStyle = 'rgba(3, 14, 32, 0.92)';
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    ctx.clip();

    // Left half: Raw 475 nm blue glare (low contrast)
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(cx - r, cy - r, r, r * 2);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx - 18, cy - 24, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.2)';
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy - 13);
    ctx.lineTo(cx - 18, cy + 34);
    ctx.stroke();

    // Right half: Emerald lens filter (blue glare stripped -> sharp silhouette)
    ctx.fillStyle = '#021b18';
    ctx.fillRect(cx, cy - r, r, r * 2);
    ctx.fillStyle = 'rgba(52, 211, 153, 0.72)';
    ctx.beginPath();
    ctx.ellipse(cx + 18, cy - 24, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + 18, cy - 13);
    ctx.lineTo(cx + 18, cy + 34);
    ctx.stroke();

    const cg = ctx.createRadialGradient(cx + 18, cy + 16, 2, cx + 18, cy + 16, 17);
    cg.addColorStop(0, '#ecfdf5');
    cg.addColorStop(0.5, 'rgba(52, 211, 153, 0.85)');
    cg.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx + 18, cy + 16, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx + 18, cy + 16, 5.5, 2.8, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Split divider & labels
    ctx.strokeStyle = 'rgba(240, 247, 255, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();

    ctx.font = '700 11.5px "Outfit", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText('475nm', cx - 54, cy + 52);
    ctx.fillStyle = '#a7f3d0';
    ctx.fillText('FILTER', cx + 10, cy + 52);
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#f0faff';
    ctx.font = '700 12px "Outfit", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THROUGH THE EMERALD LENS', cx, cy + r + 18);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  // 6. Hover Highlight Rings for the 4 Clickable Barreleye Targets (hero rings follow the inspect zoom)
  if (hoveredTarget?.kind === 'episode_feature') {
    const ringInspect =
      (hoveredTarget.featureId === 'barreleye_eyes' || hoveredTarget.featureId === 'barreleye_dome') &&
      beginHeroInspect(ctx, rctx, false);
    ctx.save();
    ctx.strokeStyle = 'rgba(110, 231, 183, 0.92)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    if (hoveredTarget.featureId === 'barreleye_eyes') {
      const ex = ep.eyeWorldX - cameraX;
      const ey = rctx.depthToY(ep.eyeWorldDepthM, cameraDepth, pxPerMeter);
      ctx.beginPath();
      ctx.arc(ex, ey, 26, 0, Math.PI * 2);
      ctx.stroke();
    } else if (hoveredTarget.featureId === 'barreleye_dome') {
      ctx.save();
      ctx.translate(fishSx, fishSy);
      ctx.rotate(ep.bodyPitchRad);
      rctx.roundRect(ctx, -36, -62, 118, 86, 36);
      ctx.stroke();
      ctx.restore();
    } else if (hoveredTarget.featureId === 'barreleye_prey' && !ep.preyEaten) {
      ctx.beginPath();
      ctx.arc(preySx, preySy, 26, 0, Math.PI * 2);
      ctx.stroke();
    } else if (hoveredTarget.featureId === 'barreleye_siphonophore') {
      rctx.roundRect(ctx, siphStartX - 10, siphSy - 30, ep.siphSpanPx + 20, 165, 22);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
    endHeroInspect(ctx, ringInspect);
  }

  ctx.restore();
}

function igThermal(tempC: number, alpha = 1): string {
  const [r, g, b] = iguanaThermalRgb(tempC);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}


const IG_STREAKS = Array.from({ length: 34 }, (_, i) => ({ x: igHash(i, 1), y: igHash(i, 2), s: 0.5 + igHash(i, 3), l: 60 + igHash(i, 4) * 90 }));

const IG_MOTES = Array.from({ length: 80 }, (_, i) => ({ x: igHash(i, 5), y: igHash(i, 6), s: 0.6 + igHash(i, 7) * 1.4 }));

const IG_TUFTS = Array.from({ length: 46 }, (_, i) => ({
  xf: 0.65 + igHash(i, 8) * 0.22,
  h: 0.35 + igHash(i, 9) * 0.55,
  ph: igHash(i, 10) * 6.28,
  red: igHash(i, 11) > 0.25,
  hue: igHash(i, 12),
  order: igHash(i, 13),
}));

const IG_SPRAY = Array.from({ length: 56 }, (_, i) => ({ v: 110 + igHash(i, 14) * 230, up: 30 + igHash(i, 15) * 130, s: 1.2 + igHash(i, 16) * 2.2, d: igHash(i, 17) * 0.25 }));

const IG_MOTTLE = Array.from({ length: 22 }, (_, i) => ({ x: -0.2 + igHash(i, 18) * 0.38, y: -0.05 + igHash(i, 19) * 0.09, r: 0.01 + igHash(i, 20) * 0.018, red: igHash(i, 21) > 0.5 }));

const IG_CRUST = Array.from({ length: 16 }, (_, i) => ({ x: igHash(i, 22) * 0.12, y: -0.06 + igHash(i, 23) * 0.02, r: 0.004 + igHash(i, 24) * 0.005 }));

const IG_ENCRUST = Array.from({ length: 70 }, (_, i) => ({ xf: 0.455 + igHash(i, 70) * 0.54, dy: 3 + igHash(i, 71) * 10, r: 1.5 + igHash(i, 72) * 2.5 }));

const IG_ENCRUST_COLORS = ['rgba(244, 114, 182, 0.55)', 'rgba(250, 204, 21, 0.4)', 'rgba(167, 139, 250, 0.45)', 'rgba(255, 255, 255, 0.25)'];

const IG_BACK: readonly { x: number; y: number }[] = [
  { x: 0.19, y: -0.04 },
  { x: 0.1, y: -0.07 },
  { x: -0.12, y: -0.065 },
  { x: -0.22, y: -0.035 },
];


function igCubic(u: number): { x: number; y: number } {
  const P = IG_BACK;
  const m = 1 - u;
  const a = m * m * m;
  const b = 3 * m * m * u;
  const c = 3 * m * u * u;
  const d = u * u * u;
  return { x: a * P[0]!.x + b * P[1]!.x + c * P[2]!.x + d * P[3]!.x, y: a * P[0]!.y + b * P[1]!.y + c * P[2]!.y + d * P[3]!.y };
}


interface IgLegPose {
  knee: { dx: number; dy: number };
  foot: { dx: number; dy: number };
  clawA: number;
}


function igLegPose(pose: IguanaColdDiveState['pose'], front: boolean, time: number, far: boolean): IgLegPose {
  const side = front ? 1 : -1;
  const ph = time * 7 + (front ? 0 : Math.PI) + (far ? Math.PI : 0);
  if (pose === 'swim') return { knee: { dx: -0.04, dy: 0.022 }, foot: { dx: -0.09, dy: 0.028 }, clawA: Math.PI };
  if (pose === 'walk') {
    const sw = Math.sin(ph) * 0.04;
    const lift = Math.max(0, Math.cos(ph)) * 0.016;
    return { knee: { dx: side * 0.02 + sw * 0.5, dy: 0.028 - lift * 0.5 }, foot: { dx: side * 0.03 + sw, dy: 0.058 - lift }, clawA: 0 };
  }
  if (pose === 'grip') {
    return {
      knee: { dx: side * 0.035 + (front ? 0.01 : 0), dy: 0.03 },
      foot: { dx: side * 0.06 + (front ? 0.015 : 0), dy: 0.054 },
      clawA: 0.5,
    };
  }
  return { knee: { dx: side * 0.035, dy: 0.032 }, foot: { dx: side * 0.055, dy: 0.048 }, clawA: 0 };
}


function igDrawLeg(
  ctx: CanvasRenderingContext2D,
  hip: { x: number; y: number },
  lp: IgLegPose,
  color: string,
  clawColor: string,
  xrayAlpha = 0,
  px = 0.004
): void {
  const k = { x: hip.x + lp.knee.dx, y: hip.y + lp.knee.dy };
  const f = { x: hip.x + lp.foot.dx, y: hip.y + lp.foot.dy };
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.026;
  ctx.beginPath();
  ctx.moveTo(hip.x, hip.y);
  ctx.lineTo(k.x, k.y);
  ctx.stroke();
  ctx.lineWidth = 0.02;
  ctx.beginPath();
  ctx.moveTo(k.x, k.y);
  ctx.lineTo(f.x, f.y);
  ctx.stroke();
  if (xrayAlpha > 0.04) {
    ctx.save();
    ctx.globalAlpha *= xrayAlpha;
    // Translucent cyan radiographic outline + pale ice-white limb bones (femur/humerus + tibia/radius)
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.65)';
    ctx.lineWidth = 1.3 * px;
    ctx.beginPath();
    ctx.moveTo(hip.x, hip.y);
    ctx.lineTo(k.x, k.y);
    ctx.lineTo(f.x, f.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.72)';
    ctx.lineWidth = 2.6 * px;
    ctx.beginPath();
    ctx.moveTo(hip.x, hip.y);
    ctx.lineTo(k.x, k.y);
    ctx.lineTo(f.x, f.y);
    ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = clawColor;
  ctx.lineWidth = 0.004;
  for (let i = 0; i < 4; i++) {
    const ang = lp.clawA + (i - 1.5) * 0.22;
    const ex = f.x + Math.cos(ang) * 0.03;
    const ey = f.y + Math.sin(ang) * 0.012 + 0.004;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.quadraticCurveTo((f.x + ex) / 2, f.y + 0.012, ex, ey + 0.006);
    ctx.stroke();
  }
}


/**
 * Draws the articulated marine iguana in body-length units (facing +x).
 * When `xrayAlpha > 0.02`, smoothly fades the charcoal skin into a Hero-Diver-style translucent cyan
 * glass shell with a subtle inner thermal wash, full reptilian skeleton, vasoconstricting vessels
 * (warm crimson ↔ icy blue), lungs & trachea, iconic beating heart, brain, stomach, and salt gland.
 */
function igDrawIguana(
  ctx: CanvasRenderingContext2D,
  ep: IguanaColdDiveState,
  sx: number,
  sy: number,
  xrayAlpha: number,
  time: number
): void {
  const T = ep.bodyTempC;
  const L = ep.bodyLengthPx;
  const px = 1 / Math.max(1, L);
  const xa = igClamp01(xrayAlpha);
  const skinT = ep.submerged ? T - 2.8 : ep.warming ? T + 1.6 : T;
  const vaso = ep.submerged ? 0.15 : ep.warming ? 1 : 0.6;
  const swimming = ep.pose === 'swim';
  const tailAmp = swimming ? 1 : 0.15;
  const tailPh = time * 7;
  const rim = 'rgba(205, 255, 240, 0.3)';
  const skinFade = 1 - xa * 0.74;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ep.pitchRad);
  ctx.scale(ep.dirScale * L, L);
  ctx.lineJoin = 'round';

  const limbColor = (far: boolean): string =>
    xa > 0.02
      ? `rgba(${far ? '42, 74, 110' : '64, 108, 152'}, ${igLerp(1, far ? 0.26 : 0.36, xa)})`
      : far
        ? '#15181b'
        : '#2b3036';
  const clawColor = xa > 0.3 ? 'rgba(226, 244, 255, 0.72)' : '#d6d3d1';
  const FRONT_HIP = { x: 0.11, y: 0.048 };
  const HIND_HIP = { x: -0.13, y: 0.048 };

  // Far-side legs (behind the body)
  igDrawLeg(ctx, { x: FRONT_HIP.x - 0.012, y: FRONT_HIP.y - 0.006 }, igLegPose(ep.pose, true, time, true), limbColor(true), clawColor, xa * 0.65, px);
  igDrawLeg(ctx, { x: HIND_HIP.x - 0.012, y: HIND_HIP.y - 0.006 }, igLegPose(ep.pose, false, time, true), limbColor(true), clawColor, xa * 0.65, px);

  // Tail: a tall, laterally flattened paddle. Its side-to-side sweep is seen from the side as
  // foreshortening + shading, not an up-down wave (that would be whale-style motion).
  const sweep = Math.sin(tailPh);
  const foreshorten = 1 - 0.14 * tailAmp * sweep * sweep;
  const N = 16;
  const top: { x: number; y: number }[] = [];
  const bot: { x: number; y: number }[] = [];
  for (let i = 0; i <= N; i++) {
    const f = i / N;
    const x = -0.2 - 0.46 * f * foreshorten;
    const y = 0.004 * f * tailAmp * Math.sin(tailPh * 2 - f * 4) + 0.01 * f * (swimming ? 0 : 1);
    const hh = 0.032 * (1 - f) + 0.004;
    top.push({ x, y: y - hh });
    bot.push({ x, y: y + hh * 0.9 });
  }
  const tail = new Path2D();
  tail.moveTo(top[0]!.x, top[0]!.y);
  for (const p of top) tail.lineTo(p.x, p.y);
  for (let i = bot.length - 1; i >= 0; i--) tail.lineTo(bot[i]!.x, bot[i]!.y);
  tail.closePath();

  // Natural tail skin (fades cleanly under X-Ray)
  ctx.save();
  ctx.globalAlpha *= skinFade;
  ctx.fillStyle = '#22262b';
  ctx.fill(tail);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.004;
  ctx.stroke(tail);
  if (swimming) {
    ctx.fillStyle = `rgba(0, 0, 0, ${0.25 * Math.abs(sweep)})`;
    ctx.fill(tail);
  }
  ctx.fillStyle = '#1a1d21';
  for (let i = 1; i < N - 2; i++) {
    const p = top[i]!;
    const h = 0.012 * (1 - i / N);
    ctx.beginPath();
    ctx.moveTo(p.x + 0.008, p.y + 0.002);
    ctx.lineTo(p.x - 0.006, p.y - h);
    ctx.lineTo(p.x - 0.012, p.y + 0.002);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Radiographic glass shell + articulated caudal vertebrae along the swimming tail
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.fillStyle = 'rgba(68, 118, 168, 0.24)';
    ctx.fill(tail);
    ctx.fillStyle = igThermal(skinT - 1.5, 0.16);
    ctx.fill(tail);
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.72)';
    ctx.lineWidth = 1.7 * px;
    ctx.stroke(tail);
    // Articulated caudal spine bending live with the tail
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.62)';
    ctx.lineWidth = 2.1 * px;
    ctx.setLineDash([0.014, 0.007]);
    ctx.beginPath();
    for (let i = 0; i <= N - 1; i++) {
      const mx = (top[i]!.x + bot[i]!.x) * 0.5;
      const my = (top[i]!.y + bot[i]!.y) * 0.5;
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  if (swimming) {
    const tip = top[N]!;
    ctx.lineWidth = 0.003;
    for (let k = 0; k < 6; k++) {
      const age = (time * 1.4 + k / 6) % 1;
      const side = k % 2 ? 1 : -1;
      ctx.strokeStyle = `rgba(220, 255, 245, ${(1 - age) * 0.35})`;
      ctx.beginPath();
      ctx.arc(tip.x - 0.02 - age * 0.22, tip.y + 0.02 + side * 0.035 * age, 0.008 + age * 0.025, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Torso (stocky; pressed flatter while basking)
  const flat = ep.pose === 'bask' ? 0.85 : 1;
  ctx.save();
  ctx.scale(1, flat * 1.3);
  const body = new Path2D();
  body.moveTo(IG_BACK[0]!.x, IG_BACK[0]!.y);
  body.bezierCurveTo(IG_BACK[1]!.x, IG_BACK[1]!.y, IG_BACK[2]!.x, IG_BACK[2]!.y, IG_BACK[3]!.x, IG_BACK[3]!.y);
  body.lineTo(-0.22, 0.035);
  body.bezierCurveTo(-0.1, 0.065, 0.1, 0.07, 0.19, 0.035);
  body.closePath();

  // Natural torso skin (fades into glass under X-Ray)
  ctx.save();
  ctx.globalAlpha *= skinFade;
  const gr = ctx.createLinearGradient(0, -0.07, 0, 0.07);
  gr.addColorStop(0, '#1a1d21');
  gr.addColorStop(0.6, '#262b31');
  gr.addColorStop(1, '#3b4148');
  ctx.fillStyle = gr;
  ctx.fill(body);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.004;
  ctx.stroke(body);
  ctx.save();
  ctx.clip(body);
  for (const m of IG_MOTTLE) {
    ctx.fillStyle = m.red ? 'rgba(160, 64, 40, 0.38)' : 'rgba(58, 128, 104, 0.3)';
    ctx.beginPath();
    ctx.ellipse(m.x, m.y, m.r * 1.6, m.r, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#16191c';
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    const p = igCubic(u);
    const h = 0.026 * (1 - u * 0.55);
    ctx.beginPath();
    ctx.moveTo(p.x + 0.009, p.y + 0.004);
    ctx.lineTo(p.x - 0.004, p.y - h);
    ctx.lineTo(p.x - 0.011, p.y + 0.004);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Radiographic X-Ray Torso: cyan glass shell, low-alpha thermal wash, skeleton, vessels, lungs, stomach & heart
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;

    // Layer 1: Translucent cyan glass shell + subtle inner thermal wash (never opaque FLIR)
    ctx.fillStyle = 'rgba(72, 126, 178, 0.22)';
    ctx.fill(body);
    const innerTherm = ctx.createRadialGradient(0.02, 0.005, 0.01, 0, 0, 0.24);
    innerTherm.addColorStop(0, igThermal(T + 0.5, 0.26));
    innerTherm.addColorStop(1, igThermal(skinT, 0.12));
    ctx.fillStyle = innerTherm;
    ctx.fill(body);
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 1.9 * px;
    ctx.stroke(body);

    // Subtle radiographic crest outline
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.36)';
    ctx.lineWidth = 1.1 * px;
    for (let i = 0; i <= 16; i += 2) {
      const u = i / 16;
      const p = igCubic(u);
      const h = 0.024 * (1 - u * 0.55);
      ctx.beginPath();
      ctx.moveTo(p.x + 0.007, p.y + 0.002);
      ctx.lineTo(p.x - 0.004, p.y - h);
      ctx.lineTo(p.x - 0.009, p.y + 0.002);
      ctx.stroke();
    }

    // Layer 3: Articulated thoracic spine & 6 curved reptilian ribs
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.62)';
    ctx.lineWidth = 2.1 * px;
    ctx.setLineDash([0.014, 0.006]);
    ctx.beginPath();
    ctx.moveTo(0.18, -0.014);
    ctx.quadraticCurveTo(0.0, -0.044, -0.21, -0.008);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = 'rgba(226, 244, 255, 0.52)';
    ctx.lineWidth = 1.45 * px;
    for (let r = 0; r < 6; r++) {
      const rx = -0.095 + r * 0.036;
      ctx.beginPath();
      ctx.moveTo(rx, -0.038 + Math.abs(r - 2.5) * 0.002);
      ctx.quadraticCurveTo(rx - 0.014, 0.004, rx + 0.006, 0.044);
      ctx.stroke();
    }

    // Layer 4a: Peripheral Vasoconstricting Vessels (Elephant-Seal grammar: warm crimson ↔ icy blue!)
    const heart = { x: 0.088, y: 0.014 };
    const periphR = Math.round(igLerp(76, 239, vaso));
    const periphG = Math.round(igLerp(175, 68, vaso));
    const periphB = Math.round(igLerp(255, 98, vaso));
    ctx.strokeStyle = `rgba(${periphR}, ${periphG}, ${periphB}, ${0.55 + 0.35 * vaso})`;
    ctx.lineWidth = (1.35 + 1.85 * vaso) * px;
    for (const end of [
      FRONT_HIP,
      HIND_HIP,
      { x: -0.21, y: 0.005 },
      { x: -0.01, y: -0.05 },
      { x: -0.1, y: 0.048 },
    ]) {
      ctx.beginPath();
      ctx.moveTo(heart.x, heart.y);
      ctx.quadraticCurveTo((heart.x + end.x) / 2, (heart.y + end.y) / 2 - 0.016, end.x, end.y);
      ctx.stroke();
    }

    // Layer 4b: Core Aorta (Heart -> Brain & Viscera stays vivid warm crimson)
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.28)';
    ctx.lineWidth = 5.5 * px;
    ctx.beginPath();
    ctx.moveTo(0.185, -0.014);
    ctx.quadraticCurveTo(0.13, -0.002, heart.x, heart.y);
    ctx.quadraticCurveTo(0.0, 0.004, -0.1, 0.012);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.9)';
    ctx.lineWidth = 2.4 * px;
    ctx.stroke();

    // Layer 4c: Segmented Trachea + Paired Reptilian Sac-Like Lungs
    const breathPulse = ep.submerged ? 0 : Math.sin(time * 2.6) * 0.003;
    const lungScale = ep.submerged ? 0.84 : 1;
    ctx.strokeStyle = 'rgba(147, 230, 255, 0.72)';
    ctx.lineWidth = 2.2 * px;
    ctx.setLineDash([0.007, 0.005]);
    ctx.beginPath();
    ctx.moveTo(0.185, -0.008);
    ctx.quadraticCurveTo(0.12, -0.014, 0.045, -0.018);
    ctx.stroke();
    ctx.setLineDash([]);

    const lw = 0.056 * lungScale;
    const lh = (0.02 + breathPulse) * lungScale;
    const lungGlow = ctx.createRadialGradient(0.01, -0.018, 0, 0.01, -0.018, lw * 1.4);
    lungGlow.addColorStop(0, 'rgba(255, 118, 152, 0.42)');
    lungGlow.addColorStop(1, 'rgba(255, 118, 152, 0)');
    ctx.fillStyle = lungGlow;
    ctx.beginPath();
    ctx.ellipse(0.01, -0.018, lw * 1.4, lh * 1.9, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 154, 182, 0.82)';
    ctx.strokeStyle = 'rgba(255, 228, 236, 0.9)';
    ctx.lineWidth = 1.15 * px;
    ctx.beginPath();
    ctx.ellipse(0.01, -0.018, lw, lh, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Layer 4d: Algae-filling stomach
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(-0.06, 0.022, 0.056, 0.022, 0.05, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(74, 222, 128, ${0.14 + ep.grazeProgress * 0.42})`;
    ctx.fill();
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.85)';
    ctx.lineWidth = 1.2 * px;
    ctx.stroke();
    if (ep.grazeProgress > 0.02) {
      ctx.clip();
      ctx.fillStyle = `rgba(248, 113, 113, ${0.4 + ep.grazeProgress * 0.5})`;
      for (let i = 0; i < Math.round(ep.grazeProgress * 14); i++) {
        ctx.fillRect(-0.11 + igHash(i, 30) * 0.1, 0.005 + igHash(i, 31) * 0.03, 0.008, 0.004);
      }
    }
    ctx.restore();

    // Layer 4e: Iconic Beating Heart (matching Hero Divers & Blue Whale)
    const beatFrac = ep.heartBeatPhase - Math.floor(ep.heartBeatPhase);
    const beat = beatFrac < 0.15 ? Math.sin((beatFrac / 0.15) * Math.PI) : 0;
    drawIconicXrayHeart(ctx, heart.x, heart.y, 0.017, beat, px);

    ctx.restore();
  }
  ctx.restore();

  // Near-side legs (in front of the body)
  igDrawLeg(ctx, FRONT_HIP, igLegPose(ep.pose, true, time, false), limbColor(false), clawColor, xa, px);
  igDrawLeg(ctx, HIND_HIP, igLegPose(ep.pose, false, time, false), limbColor(false), clawColor, xa, px);

  // Head (pivots at the neck): blunt snout, conical tubercles, salt crust
  ctx.save();
  ctx.translate(0.18, 0);
  ctx.rotate(ep.headTilt);
  ctx.scale(1.2, 1.25);
  const head = new Path2D();
  head.moveTo(-0.02, -0.045);
  head.bezierCurveTo(0.04, -0.068, 0.1, -0.062, 0.135, -0.032);
  head.quadraticCurveTo(0.158, -0.006, 0.14, 0.012);
  head.lineTo(0.03, 0.022);
  head.quadraticCurveTo(0, 0.05, -0.03, 0.04);
  head.closePath();

  // Natural head skin (fades under X-Ray)
  ctx.save();
  ctx.globalAlpha *= skinFade;
  ctx.fillStyle = '#272c32';
  ctx.fill(head);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.004;
  ctx.stroke(head);
  ctx.save();
  ctx.translate(0.03, 0.02);
  ctx.rotate(ep.jawOpen);
  ctx.fillStyle = '#30363d';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0.105, -0.006);
  ctx.quadraticCurveTo(0.11, 0.008, 0.095, 0.012);
  ctx.quadraticCurveTo(0.04, 0.022, 0, 0.018);
  ctx.closePath();
  ctx.fill();
  if (ep.jawOpen > 0.05) {
    ctx.fillStyle = '#f5f5f4';
    for (let i = 0; i < 6; i++) ctx.fillRect(0.05 + i * 0.009, -0.006, 0.004, 0.005);
  }
  ctx.restore();
  ctx.fillStyle = '#5b6168';
  for (let i = 0; i < 9; i++) {
    const x = 0.01 + i * 0.013;
    const y = -0.058 + Math.abs(i - 4) * 0.002 + (i > 6 ? (i - 6) * 0.006 : 0);
    ctx.beginPath();
    ctx.arc(x, y, 0.006, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Radiographic glass head + skull/jawbone + brain + nasal salt gland
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.fillStyle = 'rgba(72, 126, 178, 0.24)';
    ctx.fill(head);
    ctx.fillStyle = igThermal(T, 0.16);
    ctx.fill(head);
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 1.6 * px;
    ctx.stroke(head);

    // Cranial skull outline
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.68)';
    ctx.lineWidth = 1.5 * px;
    ctx.beginPath();
    ctx.moveTo(0.0, -0.032);
    ctx.quadraticCurveTo(0.065, -0.052, 0.132, -0.012);
    ctx.lineTo(0.035, 0.012);
    ctx.stroke();

    // Articulated lower jawbone
    ctx.save();
    ctx.translate(0.03, 0.02);
    ctx.rotate(ep.jawOpen);
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.75)';
    ctx.lineWidth = 1.8 * px;
    ctx.beginPath();
    ctx.moveTo(0.002, 0.008);
    ctx.lineTo(0.098, 0.002);
    ctx.stroke();
    ctx.restore();

    // Brain highlight
    ctx.fillStyle = 'rgba(255, 130, 160, 0.85)';
    ctx.beginPath();
    ctx.ellipse(0.038, -0.026, 0.022, 0.013, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Nasal salt gland (fills bright icy-white with cyan halo as seaweed salt builds)
    const sgGlow = ctx.createRadialGradient(0.105, -0.022, 0, 0.105, -0.022, 0.03);
    sgGlow.addColorStop(0, `rgba(56, 232, 255, ${0.28 + ep.saltGland * 0.45})`);
    sgGlow.addColorStop(1, 'rgba(56, 232, 255, 0)');
    ctx.fillStyle = sgGlow;
    ctx.beginPath();
    ctx.arc(0.105, -0.022, 0.03, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(248, 250, 252, ${0.22 + ep.saltGland * 0.75})`;
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.92)';
    ctx.lineWidth = 1.4 * px;
    ctx.beginPath();
    ctx.ellipse(0.105, -0.022, 0.018, 0.011, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Salt crust, eye, and nostril sit cleanly on top
  ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
  for (let i = 0; i < Math.round(IG_CRUST.length * ep.saltCrust); i++) {
    const c = IG_CRUST[i]!;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e7c86a';
  ctx.beginPath();
  ctx.arc(0.075, -0.026, 0.009, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0b0b0c';
  ctx.beginPath();
  ctx.arc(0.076, -0.026, 0.005, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0.128, -0.02, 0.004, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}


function igArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, w: number): void {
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
  ctx.lineTo(x2 - Math.cos(a - 0.45) * 9, y2 - Math.sin(a - 0.45) * 9);
  ctx.lineTo(x2 - Math.cos(a + 0.45) * 9, y2 - Math.sin(a + 0.45) * 9);
  ctx.closePath();
  ctx.fill();
}


function igDrawCrab(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, i: number): void {
  const sx = x + Math.sin(time * 0.6 + i * 2) * 14;
  ctx.save();
  ctx.translate(sx, y - 4);
  ctx.strokeStyle = '#ea580c';
  ctx.lineWidth = 1.4;
  for (let k = -2; k <= 2; k++) {
    if (!k) continue;
    const kick = Math.sin(time * 9 + k) * 1.2;
    ctx.beginPath();
    ctx.moveTo(k * 2, 1);
    ctx.lineTo(k * 5, 5 + kick);
    ctx.stroke();
  }
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.ellipse(0, -1, 4, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.arc(-7, -3, 2, 0, Math.PI * 2);
  ctx.arc(7, -3, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}


/** Iguana body-local point → screen (ignores head tilt; good for labels, halos and the sneeze origin). */
function igLocalToScreen(ep: IguanaColdDiveState, sx: number, sy: number, lx: number, ly: number): { x: number; y: number } {
  const L = ep.bodyLengthPx;
  const x = ep.dirScale * lx * L;
  const y = ly * L;
  const c = Math.cos(ep.pitchRad);
  const s = Math.sin(ep.pitchRad);
  return { x: sx + x * c - y * s, y: sy + x * s + y * c };
}


/**
 * Episode 12 full-frame renderer (dedicated pipeline: draws its own sky, shore and water).
 * `xrayAlpha` crossfades the thermal camera over the natural iguana.
 */
export function drawIguanaColdDiveEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: IguanaColdDiveState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number,
  width: number,
  height: number,
  xrayAlpha: number
): void {
  // Storyboard clock (Ch 4 stretched to fit its narration; see EPISODE_STORY_CLOCKS)
  const t = ep.storyTimeSec;
  const W = ep.sceneWidthPx;
  const PXM = ep.scenePxPerM;
  const L = ep.bodyLengthPx;
  const surfaceY = rctx.depthToY(0, cameraDepth, pxPerMeter);
  const sceneY = (depthM: number): number => surfaceY + depthM * PXM;
  const sceneX = (xf: number): number => xf * W - cameraX;
  const groundY = (xf: number): number => sceneY(computeIguanaGroundDepthM(xf));
  const shoreX = sceneX(IGUANA_SHORE_XF);

  ctx.save();

  // 1. Sky, sun and Fernandina's shield volcano
  const sky = ctx.createLinearGradient(0, 0, 0, Math.max(1, surfaceY));
  sky.addColorStop(0, '#6fb8df');
  sky.addColorStop(1, '#e3f3ee');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, surfaceY);
  const sunX = width * 0.52;
  const sunY = height * 0.08;
  const sun = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, height * 0.22);
  sun.addColorStop(0, 'rgba(255, 252, 220, 1)');
  sun.addColorStop(0.15, 'rgba(255, 236, 160, 0.7)');
  sun.addColorStop(1, 'rgba(255, 236, 160, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, width, surfaceY);
  ctx.fillStyle = 'rgba(96, 100, 124, 0.55)';
  ctx.beginPath();
  ctx.moveTo(width * 0.48, surfaceY);
  ctx.quadraticCurveTo(width * 0.68, surfaceY - height * 0.1, width * 0.76, surfaceY - height * 0.125);
  ctx.lineTo(width * 0.82, surfaceY - height * 0.122);
  ctx.quadraticCurveTo(width * 0.92, surfaceY - height * 0.08, width, surfaceY - height * 0.05);
  ctx.lineTo(width, surfaceY);
  ctx.closePath();
  ctx.fill();

  // 2. Emerald cold-current water column, sun shafts, current streaks and plankton motes
  const wg = ctx.createLinearGradient(0, surfaceY, 0, height);
  wg.addColorStop(0, '#16907f');
  wg.addColorStop(0.45, '#0c5a52');
  wg.addColorStop(1, '#05302d');
  ctx.fillStyle = wg;
  ctx.fillRect(0, surfaceY, width, height - surfaceY);
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width,
    height,
    time,
    pass: 'bg',
    preset: 'reefMacro',
    xrayAlpha,
    surfaceY,
  });
  for (let i = 0; i < 6; i++) {
    const sx = width * (0.38 + i * 0.12) + Math.sin(time * 0.3 + i) * 24;
    const sg = ctx.createLinearGradient(sx, surfaceY, sx + 60, height);
    sg.addColorStop(0, 'rgba(210, 255, 230, 0.16)');
    sg.addColorStop(1, 'rgba(210, 255, 230, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(sx - 20, surfaceY);
    ctx.lineTo(sx + 20, surfaceY);
    ctx.lineTo(sx + 100, height);
    ctx.lineTo(sx - 36, height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(200, 255, 245, 0.07)';
  const span = width + 300;
  for (const st of IG_STREAKS) {
    const x = (((st.x * span - time * 22 * st.s) % span) + span) % span - 150;
    const y = surfaceY + 10 + st.y * (height - surfaceY - 20);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + st.l / 2, y - 3, x + st.l, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(200, 250, 220, 0.3)';
  for (const m of IG_MOTES) {
    const mx = (((m.x * width - time * 8 * m.s) % width) + width) % width;
    const my = surfaceY + m.y * (height - surfaceY) + Math.sin(time * 0.6 + m.x * 9) * 6;
    ctx.fillRect(mx, my, m.s, m.s);
  }

  // 3. Black lava shore above water, green-tinted rocky slope below
  const rock = new Path2D();
  rock.moveTo(0, height);
  for (let x = 0; x <= width + 6; x += 6) {
    const jag = (igHash(Math.floor((x + cameraX) / 6), 40) - 0.5) * 5;
    rock.lineTo(x, groundY((x + cameraX) / W) + jag);
  }
  rock.lineTo(width, height);
  rock.closePath();
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, surfaceY);
  ctx.clip();
  const lg = ctx.createLinearGradient(0, sceneY(-1.8), 0, surfaceY);
  lg.addColorStop(0, '#24272c');
  lg.addColorStop(1, '#0b0c0e');
  ctx.fillStyle = lg;
  ctx.fill(rock);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke(rock);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, surfaceY, width, height - surfaceY);
  ctx.clip();
  const rg = ctx.createLinearGradient(0, surfaceY, 0, height);
  rg.addColorStop(0, '#1f3f3a');
  rg.addColorStop(1, '#0b1d1b');
  ctx.fillStyle = rg;
  ctx.fill(rock);
  ctx.restore();
  IG_ENCRUST.forEach((e, i) => {
    ctx.fillStyle = IG_ENCRUST_COLORS[i % IG_ENCRUST_COLORS.length]!;
    ctx.beginPath();
    ctx.arc(sceneX(e.xf), groundY(e.xf) + e.dy, e.r, 0, Math.PI * 2);
    ctx.fill();
  });
  const ix = ep.iguanaX - cameraX;
  const iy = sceneY(ep.iguanaDepthM);
  const igDir = ep.dirScale >= 0 ? 1 : -1;
  const jawX = ix + Math.cos(ep.pitchRad) * L * 0.34 * igDir;
  const jawY = iy + Math.sin(ep.pitchRad) * L * 0.34;

  // Lava crabs scuttle & crouch as the iguana walks past (fixed retreat direction prevents sign-flip teleport)
  for (let ci = 0; ci < 2; ci++) {
    const cxf = ci === 0 ? 0.22 : 0.4;
    const baseCx = sceneX(cxf);
    const baseCy = groundY(cxf);
    const dist = ix - baseCx;
    const nearShore = !ep.submerged && Math.abs(dist) < L * 1.15;
    const alarm = nearShore ? Math.max(0, 1 - Math.abs(dist) / (L * 1.15)) : 0;
    const fleeDir = ci === 0 ? -1 : 1;
    const scuttleX = fleeDir * alarm * 22 + (alarm > 0.1 ? Math.sin(time * 22 + ci) * 2.2 * alarm : 0);
    ctx.save();
    ctx.translate(baseCx + scuttleX, baseCy);
    ctx.scale(1, 1 - alarm * 0.2);
    igDrawCrab(ctx, 0, 0, time * (1 + alarm * 2.2), ci);
    ctx.restore();
  }

  // 4. Red algae garden (monotonic cropping, jaw-proximity bend recoil & drifting scraps)
  const algaeSources: FluidImpulseSource[] = ep.submerged
    ? [{ x: ix, y: iy, vx: igDir * 48, radius: L * 0.9, strength: 0.56 }]
    : [];
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  for (const tf of IG_TUFTS) {
    const bx = sceneX(tf.xf);
    const by = groundY(tf.xf);
    const jawDist = Math.hypot(bx - jawX, by - jawY);
    const jawCrop = ep.submerged && ep.grazeProgress > 0.02 && jawDist < L * 0.42 ? 1 - jawDist / (L * 0.42) : 0;
    const eatenBlend =
      tf.xf < 0.77 ? Math.max(0, Math.min(1, (ep.grazeProgress - tf.order) / 0.08 + 0.5)) : 0;
    const h = tf.h * PXM * 0.9 * (1 - eatenBlend * 0.78) * (1 - jawCrop * 0.14);
    const imp = computeFluidBendImpulse(bx, algaeSources, time, by);
    const bend = Math.sin(time * 0.9 + tf.ph) * 0.35 + Math.sin((t - 40) * 0.9) * 0.2 + imp.bendRad * 0.65;
    ctx.strokeStyle = tf.red ? (tf.hue > 0.5 ? '#dc2626' : '#be123c') : '#22c55e';
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(bx + k * 3, by);
      ctx.quadraticCurveTo(bx + k * 6 + bend * h * 0.4, by - h * 0.5, bx + k * 4 + bend * h, by - h);
      ctx.stroke();
    }
    // Drifting algae scraps detached while actively grazing
    if (jawCrop > 0.25 && ep.grazeProgress < 0.98) {
      ctx.fillStyle = tf.red ? 'rgba(220, 38, 38, 0.72)' : 'rgba(34, 197, 94, 0.72)';
      for (let s = 0; s < 2; s++) {
        const sp = ((time * 1.4 + tf.ph + s * 0.5) % 1);
        const sx = bx + Math.sin(time * 3 + s + tf.ph) * 8 - sp * 18;
        const sy = by - h - sp * 22;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 2.2, 1.1, sp * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 5. Iguana (+ thermal X-Ray crossfade and heat-flow arrows), magnified under the 2× X-Ray Inspect Zoom
  const iguanaInspect = beginHeroInspect(ctx, rctx);
  // Underwater tail-scull micro-bubbles while swimming
  if (ep.submerged && (ep.grazeProgress < 0.08 || ep.grazeProgress > 0.92)) {
    const tailBaseX = ix - Math.cos(ep.pitchRad) * L * 0.45 * igDir;
    const tailBaseY = iy - Math.sin(ep.pitchRad) * L * 0.45;
    const tailBubbles = computeWakeTrailPoints(
      (st) => {
        const dt = time - st;
        return {
          x: tailBaseX - igDir * dt * 44,
          y: tailBaseY + Math.sin(st * 8) * 5 - dt * 18,
          radius: 1.5 + dt * 1.2,
          intensity: 0.6,
        };
      },
      time,
      7,
      0.1
    );
    ctx.save();
    for (const b of tailBubbles) {
      if (b.y < surfaceY + 4) continue;
      ctx.strokeStyle = `rgba(210, 250, 245, ${(0.55 * b.alpha).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  const xa = igClamp01(xrayAlpha);
  if (xa > 0.01) {
    ctx.save();
    ctx.globalAlpha = xa;
    if (!ep.submerged) {
      const strong = ep.warming || t < 24;
      for (let i = 0; i < 4; i++) {
        const ax = ix + (i - 1.5) * L * 0.14;
        const off = ((time * 0.8 + i * 0.25) % 1) * 18;
        igArrow(ctx, ax - 14, iy - L * 0.32 + off, ax, iy - L * 0.12 + off * 0.3, `rgba(251, 146, 60, ${strong ? 0.85 : 0.4})`, 3);
      }
    } else {
      const strength = igClamp01((ep.bodyTempC - ep.waterTempC) / 18);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + 0.2;
        const r0 = L * 0.22;
        const r1 = r0 + 14 + 30 * strength;
        igArrow(
          ctx,
          ix + Math.cos(ang) * r0,
          iy + Math.sin(ang) * r0 * 0.55,
          ix + Math.cos(ang) * r1,
          iy + Math.sin(ang) * r1 * 0.55,
          'rgba(56, 189, 248, 0.75)',
          2.5
        );
      }
    }
    ctx.restore();
  }
  igDrawIguana(ctx, ep, ix, iy, xa, time);

  // Heat shimmer over a hot iguana on land
  if (!ep.submerged && ep.bodyTempC > 33 && xa < 0.5) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      const sx = ix + (i - 1) * L * 0.15;
      const base = iy - L * 0.08;
      const rise = ((time * 0.7 + i * 0.33) % 1) * L * 0.25;
      ctx.beginPath();
      for (let k = 0; k <= 10; k++) {
        const yy = base - rise - k * 3;
        const xx = sx + Math.sin(time * 6 + k * 0.9 + i) * 3;
        if (k === 0) ctx.moveTo(xx, yy);
        else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    }
  }
  endHeroInspect(ctx, iguanaInspect);

  // 6. Plunge splash rings & droplets (deterministic on elapsed)
  if (t > 24.4 && t < 27.5) {
    const tau = t - 24.4;
    const sx = 0.47 * W - cameraX;
    const fade = 1 - tau / 3.1;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.8 * fade})`;
    ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      const rr = 10 + tau * 40 + k * 14;
      ctx.beginPath();
      ctx.ellipse(sx, surfaceY, rr, rr * 0.18, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(255, 255, 255, ${0.85 * fade})`;
    for (let i = 0; i < 18; i++) {
      const vx = (igHash(i, 50) - 0.5) * 160;
      const vy = -(80 + igHash(i, 51) * 140);
      const px = sx + vx * tau;
      const py = surfaceY + vy * tau + 260 * tau * tau;
      if (py < surfaceY) {
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 7. Sea surface line deformed by exact depth = 0 entry/exit splashes + surf foam against the lava
  const igCrossEvents: WaterlineCrossEvent[] = [
    { x: 0.47 * W - cameraX, tCross: 24.4, strength: 1.35, radius: 52, direction: 'down' },
    { x: shoreX + 18, tCross: 67.5, strength: 1.05, radius: 44, direction: 'up' },
  ];
  // Ch 4 haul-out exit splash crown & droplets
  const exitCrown = computeSplashCrown(igCrossEvents[1]!, surfaceY, t, 10);
  if (exitCrown.active) {
    ctx.save();
    if (exitCrown.ringAlpha > 0.02) {
      ctx.strokeStyle = `rgba(240, 253, 255, ${exitCrown.ringAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(igCrossEvents[1]!.x, surfaceY + 1, exitCrown.ringRadiusX, exitCrown.ringRadiusY, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const d of exitCrown.droplets) {
      ctx.fillStyle = `rgba(248, 253, 255, ${d.alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  let started = false;
  for (let x = Math.max(0, shoreX - 6); x <= width + 10; x += 10) {
    const pkt = computeWaterlineSplashPacket(x, igCrossEvents, t);
    const y = surfaceY + Math.sin(x * 0.018 + time * 1.8) * 3 + Math.sin(x * 0.05 - time * 2.6) * 1.5 + pkt.waveDy;
    if (!started) {
      ctx.moveTo(x, y);
      started = true;
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.stroke();
  const surge = (Math.sin(time * 0.9) + 1) / 2;
  ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + surge * 0.45})`;
  for (let i = 0; i < 9; i++) {
    const fx = shoreX - 8 + igHash(i, 60) * 30 + surge * 10;
    const fy = surfaceY - 2 - igHash(i, 61) * 10 * surge;
    ctx.beginPath();
    ctx.arc(fx, fy, 2 + igHash(i, 62) * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // 8. Salt sneeze spray, mist puff and the "ACHOO!" pop (leaves the nose, so it follows the inspect zoom)
  const sneezeInspect = beginHeroInspect(ctx, rctx, false);
  if (ep.sneezeAgeSec >= 0 && ep.sneezeAgeSec < 2.3) {
    const tau = ep.sneezeAgeSec;
    const nose = igLocalToScreen(ep, ix, iy, 0.33, -0.03);
    const fwd = ep.dirScale < 0 ? -1 : 1;
    for (const sp of IG_SPRAY) {
      const tt = tau - sp.d;
      if (tt < 0 || tt > 1.6) continue;
      ctx.fillStyle = `rgba(240, 249, 255, ${0.9 * (1 - tt / 1.6)})`;
      ctx.beginPath();
      ctx.arc(nose.x + fwd * sp.v * tt, nose.y - sp.up * tt + 300 * tt * tt, sp.s, 0, Math.PI * 2);
      ctx.fill();
    }
    const mx = nose.x + fwd * 30;
    const mist = ctx.createRadialGradient(mx, nose.y - 6, 2, mx, nose.y - 6, Math.max(3, 50 * Math.min(1, tau * 3)));
    mist.addColorStop(0, `rgba(255,255,255,${0.5 * (1 - tau / 2.3)})`);
    mist.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = mist;
    ctx.beginPath();
    ctx.arc(mx, nose.y - 6, 50, 0, Math.PI * 2);
    ctx.fill();
    const pop = Math.min(1, tau * 5);
    ctx.save();
    ctx.translate(nose.x + fwd * 120, nose.y - L * 0.14);
    ctx.rotate(fwd * -0.12);
    ctx.scale(0.6 + pop * 0.5, 0.6 + pop * 0.5);
    ctx.globalAlpha = 1 - igClamp01((tau - 1.6) / 0.7);
    ctx.font = '900 30px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0f172a';
    ctx.strokeText('ACHOO!', 0, 0);
    ctx.fillStyle = '#fef9c3';
    ctx.fillText('ACHOO!', 0, 0);
    ctx.restore();
  }
  endHeroInspect(ctx, sneezeInspect);
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width,
    height,
    time,
    pass: 'fg',
    preset: 'reefMacro',
    xrayAlpha: xa,
    surfaceY,
  });

  // 9. Hero-Diver-style X-Ray organ callout pills (clamped clear of right-side Body Heat thermometer)
  if (xa > 0.05) {
    const flat = ep.pose === 'bask' ? 0.85 : 1;
    const tyScale = flat * 1.3;
    const vaso = ep.submerged ? 0.15 : ep.warming ? 1 : 0.6;
    const P = (lx: number, ly: number): { x: number; y: number } => igLocalToScreen(ep, ix, iy, lx, ly);
    const dir = ep.dirScale < 0 ? -1 : 1;
    const fanLeft = isLandscapePhone(width, height) && ix > width * 0.45;
    const pills: XrayOrganPillInput[] = [
      {
        organ: P(0.088, 0.014 * tyScale),
        slot: fanLeft
          ? { x: Math.min(ix - L * 0.35, width * 0.45), y: Math.min(iy + L * 0.1, height - 60) }
          : { x: ix + dir * L * 0.24, y: iy + L * 0.26 },
        text: `♥ ${ep.heartBpm} bpm`,
        color: '#ff5c7c',
      },
      {
        organ: P(-0.08, 0.03 * tyScale),
        slot: fanLeft
          ? { x: Math.max(210, ix - L * 0.65), y: Math.min(iy + L * 0.25, height - 92) }
          : { x: ix - dir * L * 0.28, y: iy + L * 0.26 },
        text:
          vaso < 0.35
            ? 'Vessels: Constricted • Saving Heat'
            : ep.warming
              ? 'Vessels: Wide Open • Warming 2×'
              : 'Vessels: Open • Soaking Sun',
        color: vaso < 0.35 ? '#5ce1ff' : '#fb7185',
      },
      {
        organ: P(0.01, -0.018 * tyScale),
        slot: fanLeft
          ? { x: Math.max(210, ix - L * 0.55), y: Math.max(84, iy - L * 0.38) }
          : { x: ix - dir * L * 0.22, y: iy - L * 0.32 },
        text: ep.submerged ? 'Lungs • Breath-Hold' : 'Lungs • Breathing',
        color: '#ff9ab6',
      },
      {
        organ: P(0.305, -0.028),
        slot: fanLeft
          ? { x: Math.min(width - 135, ix - L * 0.15), y: Math.max(84, iy - L * 0.32) }
          : { x: ix + dir * L * 0.32, y: iy - L * 0.3 },
        text: `Salt Gland • ${Math.round(ep.saltGland * 100)}%`,
        color: '#38e8ff',
      },
    ];
    if (ep.grazeProgress > 0.05) {
      pills.push({
        organ: P(-0.06, 0.022 * tyScale),
        slot: fanLeft
          ? { x: Math.max(210, ix - L * 0.7), y: Math.max(120, iy - L * 0.12) }
          : { x: ix - dir * L * 0.34, y: iy - L * 0.06 },
        text: `Stomach • Algae ${Math.round(ep.grazeProgress * 100)}%`,
        color: '#4ade80',
      });
    }
    drawXrayOrganPills(ctx, rctx, pills, width, height, xa, {
      exclusions: [iguanaThermometerRect(width, height)],
      onHero: true,
    });
  }

  // 10. Body-heat thermometer: the story's ticking clock (always visible)
  igDrawThermometer(ctx, rctx, ep, width, height);

  // 11. Hover halos for the 4 clickable features
  if (hoveredTarget?.kind === 'episode_feature') {
    const haloInspect = hoveredTarget.featureId !== 'iguana_algae' && beginHeroInspect(ctx, rctx, false);
    ctx.save();
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    if (hoveredTarget.featureId === 'iguana_body') {
      ctx.ellipse(ix, iy, L * 0.4, L * 0.16, ep.pitchRad, 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'iguana_claws') {
      ctx.arc(ep.clawX - cameraX, sceneY(ep.clawDepthM), 24, 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'iguana_salt_gland') {
      ctx.arc(ep.headX - cameraX, sceneY(ep.headDepthM), 24, 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'iguana_algae') {
      ctx.ellipse(ep.algaeX - cameraX, sceneY(ep.algaeDepthM), W * 0.12, PXM * 0.7, 0.08, 0, Math.PI * 2);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    endHeroInspect(ctx, haloInspect);
  }

  ctx.restore();
}


function igDrawThermometer(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: IguanaColdDiveState,
  width: number,
  height: number
): void {
  const T_MIN = 20;
  const T_MAX = 38;
  const compact = isCompactCanvas(width, height);
  const { x: bx, y: by, w: boxW, h: boxH } = iguanaThermometerRect(width, height);
  const tubeH = boxH - 92;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 26, 24, 0.82)';
  rctx.roundRect(ctx, bx, by, boxW, boxH, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180, 240, 225, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#a9d6cc';
  ctx.font = '800 10px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BODY HEAT', bx + boxW / 2, by + 18);

  const tw = 22;
  const tx = bx + boxW / 2 - tw / 2;
  const ty = by + 28;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  rctx.roundRect(ctx, tx, ty, tw, tubeH, 11);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.stroke();
  const frac = igClamp01((ep.bodyTempC - T_MIN) / (T_MAX - T_MIN));
  const fillH = Math.max(4, (tubeH - 4) * frac);
  const fg = ctx.createLinearGradient(0, ty + tubeH, 0, ty + tubeH - fillH);
  fg.addColorStop(0, igThermal(ep.bodyTempC - 4));
  fg.addColorStop(1, igThermal(ep.bodyTempC));
  ctx.fillStyle = fg;
  rctx.roundRect(ctx, tx + 2, ty + tubeH - 2 - fillH, tw - 4, fillH, 9);
  ctx.fill();

  const markY = ty + tubeH - ((ep.turnBackTempC - T_MIN) / (T_MAX - T_MIN)) * tubeH;
  ctx.strokeStyle = '#f87171';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(tx - 7, markY);
  ctx.lineTo(tx + tw + 7, markY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.save();
  ctx.translate(tx + tw + 12, markY);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#fca5a5';
  ctx.font = '800 9px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TURN BACK', 0, 3);
  ctx.restore();

  const cold = ep.bodyTempC < ep.turnBackTempC + 0.5;
  ctx.fillStyle = cold ? '#93c5fd' : igThermal(ep.bodyTempC);
  ctx.font = `800 ${compact ? 15 : 18}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(`${ep.bodyTempC.toFixed(1)}°C`, bx + boxW / 2, ty + tubeH + 26);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '700 10px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Water ${ep.waterTempC}°C`, bx + boxW / 2, ty + tubeH + 44);
  ctx.restore();
}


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


function drawCuttlefishHeartShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  glow: string
): void {
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 2.4);
  g.addColorStop(0, glow);
  g.addColorStop(1, 'rgba(255,59,92,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.85);
  ctx.bezierCurveTo(-r * 1.25, r * 0.1, -r * 1.15, -r * 1.05, 0, -r * 0.35);
  ctx.bezierCurveTo(r * 1.15, -r * 1.05, r * 1.25, r * 0.1, 0, r * 0.85);
  ctx.closePath();
  ctx.fill();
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
          ['3 Hearts', `${Math.round(ep.bpm)} bpm`, false],
        ]
      : [
          ['3D Papillae', `${papPct}%`, false],
          ['Cuttlebone', `${ep.cuttleboneGasPct}% Gas`, false],
          ...(C.showDepth ? [['Depth', `${ep.depthM.toFixed(1)} m`, false] as [string, string, boolean]] : []),
          ['3 Hearts', `${Math.round(ep.bpm)} bpm`, false],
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
    const card = cuttlefishTelemetryCardRect(w, h);
    const bandTop = HUD_FALLBACK_TOP_INSET + HUD_PILL_PAD;
    const bandBottom = h - hudFallbackBottomInset(w, h) - HUD_PILL_PAD;
    const o0 = toScreen(-0.12, -0.11); // Cuttlebone
    const o1 = toScreen(0.12, -0.05); // Brain / nerves
    const o2 = toScreen(-0.08, 0.042); // 3 Hearts
    const o3 = toScreen(0.25, 0.065); // Tentacles
    const o4 = toScreen(-0.18, 0.115); // Ink Sac
    const rightY = Math.min(bandBottom - 118, Math.max(card.y + card.h + 18, o1.y - 36));
    const lowerY = Math.min(bandBottom - 40, Math.max(o4.y + 44, o3.y + 92, rightY + 128));
    return [
      {
        organ: o0,
        slot: { x: Math.min(card.x - 82, Math.max(82, o0.x)), y: Math.max(bandTop + 14, o0.y - 62) },
        color: '#e2f4ff',
        text: `Cuttlebone • ${ep.cuttleboneGasPct}% Gas`,
      },
      {
        organ: o1,
        slot: { x: w - 68, y: rightY },
        color: '#fde047',
        text: ep.cloudAmp > 0.1 ? 'Skin Nerves 2.5 Hz' : 'Brain & Nerves',
      },
      {
        organ: o2,
        slot: { x: Math.round(w * 0.45), y: lowerY },
        color: '#ff5c7c',
        text: `3 Hearts ${Math.round(ep.bpm)} bpm`,
      },
      {
        organ: o3,
        slot: { x: w - 70, y: lowerY },
        color: '#38bdf8',
        text: ep.tentacleExt > 0.2 ? 'Tentacles 25 ms' : 'Coiled Tentacles',
      },
      {
        organ: o4,
        slot: { x: 54, y: lowerY },
        color: '#a78bfa',
        text: ep.inkSacFill < 0.5 ? 'Ink • Fired!' : 'Ink • Ready',
      },
    ];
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
  const lift = cuttlefishStageLift(w, h);
  if (kind === 'crab') {
    return anchorY - lift + (lift > 0 ? 34 : -54);
  }
  if (lift > 0) {
    return h - hudFallbackBottomInset(w, h) - HUD_PILL_PAD - 12;
  }
  return anchorY - 58;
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
  if (stageLift > 0) ctx.translate(0, -stageLift);

  // 1. Temperate Upper Spencer Gulf 2–8 m Kelp Reef Stage (Air Band + Waves + Light Gradient)
  const surfaceBaseY = Math.max(58, h * 0.12) - (zoom - 1) * h * 0.26;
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
  const skyGrad = ctx.createLinearGradient(0, 0, 0, surfaceBaseY + 18);
  skyGrad.addColorStop(0, '#4986b0');
  skyGrad.addColorStop(0.42, '#82c1de');
  skyGrad.addColorStop(0.78, '#cfeaf4');
  skyGrad.addColorStop(1, '#efeede');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, surfaceBaseY + 28);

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
    ctx.fillRect(0, 0, w, surfaceBaseY + 24);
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
    surfaceY: surfaceBaseY,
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

  // Sandy seafloor
  const sandGrad = ctx.createLinearGradient(0, h * 0.75, 0, h);
  sandGrad.addColorStop(0, '#1e353d');
  sandGrad.addColorStop(0.35, '#152831');
  sandGrad.addColorStop(1, '#09151d');
  ctx.fillStyle = sandGrad;
  ctx.beginPath();
  ctx.moveTo(-80, h * 0.77);
  ctx.quadraticCurveTo(w * 0.35, h * 0.81, w * 0.68, h * 0.785);
  ctx.quadraticCurveTo(w * 0.86, h * 0.77, w + 80, h * 0.8);
  ctx.lineTo(w + 80, h + 80);
  ctx.lineTo(-80, h + 80);
  ctx.closePath();
  ctx.fill();

  // Left limestone reef ledge (camouflage rock home)
  const rx = w * 0.255;
  const ry = h * 0.77;
  const rockGrad = ctx.createLinearGradient(rx - 140, ry - 55, rx + 140, ry + 70);
  rockGrad.addColorStop(0, '#4d4a44');
  rockGrad.addColorStop(0.45, '#3b3c36');
  rockGrad.addColorStop(1, '#1d2426');
  ctx.fillStyle = rockGrad;
  ctx.beginPath();
  ctx.moveTo(rx - w * 0.26 - 80, h + 80);
  ctx.lineTo(rx - w * 0.26 - 80, ry + 8);
  ctx.quadraticCurveTo(rx - 95, ry - 42, rx + 15, ry - 34);
  ctx.quadraticCurveTo(rx + 115, ry - 26, rx + 155, ry + 18);
  ctx.quadraticCurveTo(rx + 185, ry + 48, rx + 200, h + 80);
  ctx.closePath();
  ctx.fill();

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

  // Lifted stage ends here. Cover the strip the lift uncovers (behind the phone Story Dock) with seabed.
  if (stageLift > 0) {
    ctx.fillStyle = '#09151d';
    ctx.fillRect(0, h - 1, w, stageLift + 1);
  }
  ctx.restore();
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time: t,
    pass: 'fg',
    preset: 'reefMacro',
    xrayAlpha: xa,
    surfaceY: surfaceBaseY,
  });

  // Layer 5: Museum-diagram X-Ray Organ Pills (Tier 4 card passed as a rect exclusion)
  if (xa > 0.08) {
    const pills = cuttlefishXrayPillInputs(ep, w, h, shakeX, shakeY);
    drawXrayOrganPills(ctx, rctx, pills, w, h, xa, { exclusions: [cuttlefishTelemetryCardRect(w, h)], onHero: true });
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
  if (ep.chapter === 2 && ep.ch3Beat === 'rewind') {
    ctx.save();
    ctx.font = '800 11.5px Outfit, Nunito, sans-serif';
    const label = '↺  REWINDING 25 ms STRIKE…';
    const pillW = Math.max(210, ctx.measureText(label).width + 28);
    const pillH = 26;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = replayPillTopY(rctx.hudLayout, w, h);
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
    const label = `↺  SLOW-MO REPLAY • 50× SLOWER  (${ep.strikeMs.toFixed(1)} ms)`;
    const pillW = Math.max(270, ctx.measureText(label).width + 38);
    const pillH = 28;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = replayPillTopY(rctx.hudLayout, w, h);
    ctx.fillStyle = 'rgba(6, 20, 38, 0.88)';
    ctx.strokeStyle = 'rgba(245, 185, 66, 0.85)';
    ctx.lineWidth = 1.4;
    rctx.roundRect(ctx, pillX, pillY, pillW, pillH, 14);
    ctx.fill();
    ctx.stroke();

    const pulse = 0.55 + 0.45 * Math.sin(t * 5.2);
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

  // Tier 3 Transient Kinetic Story-Beat Badges (stacked cleanly below replay pill at y >= 138!)
  if (ep.chapter === 2 && ep.ch3Beat === 'real_speed' && storyT >= 49.6 && storyT < 52.1) {
    drawCuttlefishKineticBadge(ctx, rctx, replayCenterX, 108, '1.0× REAL SPEED • 25 ms STRIKE!', '#38e8ff', w, h);
  } else if (ep.replayActive && ep.strikeU >= 0.22 && ep.strikeU <= 0.52) {
    drawCuttlefishKineticBadge(ctx, rctx, replayCenterX, replayBadgeY(rctx.hudLayout, w, h), 'SUCKER-PAD LOCK • 25 ms', '#fbbf24', w, h);
  } else if (ep.crabFrozen > 0.8 && storyT >= 34 && storyT < 44 && ep.crabX >= 0) {
    // On phones the X-Ray pills sit above the crab, so the badge goes under it instead (Tier 3 never covers Tier 1).
    drawCuttlefishKineticBadge(ctx, rctx, ep.crabX * w, cuttlefishKineticBadgeY('crab', ep.crabY * h, w, h), 'CRAB HYPNOTIZED', '#38e8ff', w, h);
  } else if (ep.inkActive && ep.inkAge < 4.2) {
    drawCuttlefishKineticBadge(ctx, rctx, ep.inkX * w, cuttlefishKineticBadgeY('ink', ep.inkY * h, w, h), 'INK PSEUDOMORPH DECOY', '#a78bfa', w, h);
  }

  // Tier 4 Persistent Right-Edge Skin & Buoyancy Telemetry Card
  drawCuttlefishTelemetryCard(ctx, rctx, ep, t, w, h);
}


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


function drawMantisTelemetryCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: MantisShrimpStrikeState,
  storyT: number,
  w: number,
  h: number
): void {
  const { x: bx, y: by, w: boxW, h: boxH } = mantisTelemetryCardRect(w, h);

  ctx.save();
  ctx.fillStyle = 'rgba(4, 14, 28, 0.80)';
  ctx.strokeStyle = 'rgba(110, 231, 224, 0.24)';
  ctx.lineWidth = 1;
  rctx.roundRect(ctx, bx, by, boxW, boxH, 14);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#38e8ff';
  ctx.font = '800 9.5px Outfit, Nunito, sans-serif';
  ctx.fillText('STRIKE & STRAIN', bx + boxW * 0.5, by + 17);

  // Live Saddle Strain + Double-Impact Waveform Plot
  const sx = bx + 11;
  const sy = by + 25;
  const sw = boxW - 22;
  const sh = 38;
  ctx.save();
  rctx.roundRect(ctx, sx, sy, sw, sh, 8);
  ctx.clip();
  ctx.fillStyle = '#071826';
  ctx.fillRect(sx, sy, sw, sh);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx, sy + sh - 5);
  ctx.lineTo(sx + sw, sy + sh - 5);
  ctx.stroke();

  // Amber saddle load curve (24..68 s story)
  const sm = (a: number, b: number, x: number): number => {
    const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  for (let pxOff = 0; pxOff <= sw; pxOff += 2) {
    const u = pxOff / sw;
    let load = 0;
    if (u <= 0.45) {
      const ch2T = 24 + (u / 0.45) * 24;
      load = sm(27, 43, ch2T);
    } else {
      const su = (u - 0.45) / 0.55;
      load = 1 - sm(0.02, 0.3, su);
    }
    const py = sy + sh - 5 - load * (sh - 13);
    if (pxOff === 0) ctx.moveTo(sx + pxOff, py);
    else ctx.lineTo(sx + pxOff, py);
  }
  ctx.stroke();

  // Twin impact peaks (Hit #1 direct @ su=0.30 + Hit #2 cavitation @ su=0.62)
  ctx.strokeStyle = '#38e8ff';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  for (let pxOff = 0; pxOff <= sw; pxOff += 2) {
    const u = pxOff / sw;
    let peak = 0;
    if (u >= 0.45) {
      const su = (u - 0.45) / 0.55;
      const h1 = Math.exp(-Math.pow((su - 0.3) / 0.055, 2));
      const h2 = 0.48 * Math.exp(-Math.pow((su - 0.62) / 0.05, 2));
      peak = Math.max(h1, h2);
    }
    const py = sy + sh - 5 - peak * (sh - 10);
    if (pxOff === 0) ctx.moveTo(sx + pxOff, py);
    else ctx.lineTo(sx + pxOff, py);
  }
  ctx.stroke();

  // Live cursor snaps right in Beat 3a, rewinds left in Beat 3b, glides in Beat 3c
  if (ep.chapter === 1 || ep.chapter === 2) {
    const curU =
      ep.chapter === 1
        ? ((storyT - 24) / 24) * 0.45
        : 0.45 + ep.strikeU * 0.55;
    const curX = sx + Math.max(0, Math.min(1, curU)) * sw;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(curX, sy + 2);
    ctx.lineTo(curX, sy + sh - 2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  rctx.roundRect(ctx, sx, sy, sw, sh, 8);
  ctx.stroke();

  const loadPct = Math.round(ep.saddleLoad * 100);
  const peakHold = ep.chapter === 2 && ep.ch3Beat === 'real_speed' && ep.strikeU >= 0.95;
  const rows: ReadonlyArray<[string, string, boolean]> = [
    ['Saddle Load', `${loadPct}%`, false],
    ['Club Speed', peakHold ? '23.0 m/s PK' : `${ep.clubSpeedMps.toFixed(1)} m/s`, peakHold],
    ['Impact Force', peakHold ? '1,500 N PK' : `${Math.round(ep.impactForceN).toLocaleString()} N`, peakHold],
    ['Cavitation', peakHold ? '4,700°C PK' : `${Math.round(ep.cavTempC).toLocaleString()}°C`, peakHold],
  ];
  let ry = sy + sh + 17;
  for (const [label, val, isPeak] of rows) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9ec2dc';
    ctx.font = '700 10px Nunito, sans-serif';
    ctx.fillText(label, bx + 11, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = isPeak ? '#fde047' : '#f8fbff';
    ctx.font = '800 11px Nunito, sans-serif';
    ctx.fillText(val, bx + boxW - 11, ry);
    ry += 17;
  }

  const barY = ry - 6;
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  rctx.roundRect(ctx, bx + 11, barY, boxW - 22, 5, 3);
  ctx.fill();
  ctx.fillStyle = ep.saddleLoad > 0.6 ? '#fbbf24' : '#34d399';
  rctx.roundRect(ctx, bx + 11, barY, Math.max(4, (boxW - 22) * ep.saddleLoad), 5, 3);
  ctx.fill();

  const isFlash = ep.flashAlpha > 0.25;
  const isHot = ep.inBulletTime || ep.latchLocked > 0.5 || ep.meralSpread > 0.25;
  const badgeY = barY + 13;
  ctx.fillStyle = isFlash
    ? 'rgba(196, 181, 253, 0.26)'
    : isHot
      ? 'rgba(251, 191, 36, 0.22)'
      : 'rgba(56, 232, 255, 0.14)';
  ctx.strokeStyle = isFlash
    ? 'rgba(253, 224, 71, 0.85)'
    : isHot
      ? 'rgba(251, 191, 36, 0.72)'
      : 'rgba(56, 232, 255, 0.35)';
  rctx.roundRect(ctx, bx + 10, badgeY, boxW - 20, 22, 8);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = isFlash ? '#fefce8' : isHot ? '#fef3c7' : '#cffafe';
  ctx.font = '800 9.2px Nunito, sans-serif';
  ctx.fillText(ep.phaseLabel.toUpperCase(), bx + boxW * 0.5, badgeY + 14);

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
    drawXrayOrganPills(ctx, rctx, pills, w, h, xa, { exclusions: [mantisTelemetryCardRect(w, h)], onHero: true });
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
  if (ep.chapter === 2 && ep.ch3Beat === 'rewind') {
    ctx.save();
    ctx.font = '800 11.5px Outfit, Nunito, sans-serif';
    const label = '↺  REWINDING 2.7 ms STRIKE…';
    const pillW = Math.max(210, ctx.measureText(label).width + 28);
    const pillH = 26;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = replayPillTopY(rctx.hudLayout, w, h);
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
    const label = `↺  SLOW-MO REPLAY • 500× SLOWER  (${ep.strikeMs.toFixed(2)} ms)`;
    const pillW = Math.max(280, ctx.measureText(label).width + 38);
    const pillH = 28;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = replayPillTopY(rctx.hudLayout, w, h);
    ctx.fillStyle = 'rgba(6, 20, 38, 0.88)';
    ctx.strokeStyle = 'rgba(245, 185, 66, 0.85)';
    ctx.lineWidth = 1.4;
    rctx.roundRect(ctx, pillX, pillY, pillW, pillH, 14);
    ctx.fill();
    ctx.stroke();

    const pulse = 0.55 + 0.45 * Math.sin(t * 5.2);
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

  // Tier 3 Transient Kinetic Story-Beat Badges (respects measured top HUD inset on mobile so banner never clips)
  const mantisSafeTopY = Math.max(108, (rctx.hudLayout?.topInset ?? 108) + 22);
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
      replayBadgeY(rctx.hudLayout, w, h),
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
  drawMantisTelemetryCard(ctx, rctx, ep, storyT, w, h);
}


// ============================================================================
// Episode 17: Reef Manta Ray — "The Ricochet Cyclone" (Hanifaru Bay, Maldives)
// ============================================================================

const MANTA_AMBIENT_PLANKTON = Array.from({ length: 140 }, (_, i) => ({
  seed: i * 1.6180339,
  xFrac: (i * 0.0731) % 1,
  yOff: Math.sin(i * 12.9898) * 0.5,
  size: 1.4 + ((i * 17) % 10) * 0.22,
  hue: i % 3 === 0 ? '#ffd166' : i % 3 === 1 ? '#fde68a' : '#6ee7b7',
}));


const MANTA_MICRO_PARTICLES = Array.from({ length: 22 }, (_, i) => ({
  phase: i / 22,
  lane: (i % 5) / 4,
  size: 2.3 + (i % 3) * 0.7,
}));


function drawReefMantaActor(
  ctx: CanvasRenderingContext2D,
  opts: {
    cx: number;
    cy: number;
    scale: number;
    pitch: number;
    facing: 1 | -1;
    wingPhase: number;
    lobeUnfurl: number;
    mouthGape: number;
    bellyFlash: number;
    xa: number;
    stomachFill: number;
    heartPhase: number;
    time: number;
    alpha: number;
    isHero: boolean;
    hoveredFeature: string | null;
  }
): void {
  const {
    cx,
    cy,
    scale,
    pitch,
    facing,
    wingPhase,
    lobeUnfurl,
    mouthGape,
    bellyFlash,
    xa,
    stomachFill,
    heartPhase,
    time,
    alpha,
    isHero,
    hoveredFeature,
  } = opts;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(pitch);
  // Smooth 3D barrel-roll foreshortening as the manta turns edge-on mid-loop (zero instant flip)
  const bf = Math.max(0, Math.min(1, bellyFlash));
  const bellyBlend = bf * bf * (3 - 2 * bf);
  const edgeOn = Math.sin(bf * Math.PI);
  const rollSpanScale = 1 - 0.34 * edgeOn * edgeOn;
  ctx.scale(facing * scale, scale * rollSpanScale);

  const flap = Math.sin(wingPhase);
  const wingLift = flap * 26;
  const tipLag = Math.sin(wingPhase - 0.85) * 18;
  const skinAlpha = isHero ? 1 - xa * 0.74 : 1;

  const traceSilhouette = (): void => {
    ctx.beginPath();
    ctx.moveTo(76, -8 - mouthGape * 6);
    ctx.bezierCurveTo(46, -24, 16, -68 + wingLift * 0.6, -22, -92 + wingLift + tipLag);
    ctx.bezierCurveTo(-36, -62 + wingLift * 0.4, -38, -28, -68, -11);
    ctx.lineTo(-148, -2 + Math.sin(wingPhase - 1.4) * 7);
    ctx.lineTo(-68, 7);
    ctx.bezierCurveTo(-38, 22, -34, 54 - wingLift * 0.35, -18, 78 - wingLift * 0.85 - tipLag * 0.7);
    ctx.bezierCurveTo(18, 56 - wingLift * 0.5, 48, 24, 74, 10 + mouthGape * 8);
    ctx.closePath();
  };

  const lerpRgb = (a: [number, number, number], b: [number, number, number], k: number): string => {
    const r = Math.round(a[0] + (b[0] - a[0]) * k);
    const g = Math.round(a[1] + (b[1] - a[1]) * k);
    const bl = Math.round(a[2] + (b[2] - a[2]) * k);
    return `rgb(${r}, ${g}, ${bl})`;
  };

  // 1. Natural exterior Reef Manta rendering (smooth continuous dorsal <-> ventral roll blend)
  ctx.save();
  ctx.globalAlpha = alpha * skinAlpha;
  traceSilhouette();
  const bodyGrad = ctx.createLinearGradient(0, -85, 0, 75);
  bodyGrad.addColorStop(0, lerpRgb([15, 29, 50], [200, 228, 242], bellyBlend));
  bodyGrad.addColorStop(0.48, lerpRgb([29, 54, 87], [236, 248, 255], bellyBlend));
  bodyGrad.addColorStop(0.76, lerpRgb([43, 77, 115], [212, 234, 246], bellyBlend));
  bodyGrad.addColorStop(1, lerpRgb([217, 238, 248], [159, 195, 217], bellyBlend));
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle =
    isHero && hoveredFeature === 'manta_pectoral_wings'
      ? 'rgba(56, 232, 255, 0.92)'
      : `rgba(${Math.round(130 + 60 * edgeOn)}, ${Math.round(210 + 35 * edgeOn)}, 245, ${(0.36 + 0.24 * edgeOn).toFixed(2)})`;
  ctx.lineWidth = isHero && hoveredFeature === 'manta_pectoral_wings' ? 2.4 / scale : 1.4 / scale;
  ctx.stroke();

  // Iconic pale Reef Manta dorsal shoulder chevrons (fade out smoothly as belly turns toward camera)
  const chevronAlpha = 0.42 * (1 - bellyBlend);
  if (chevronAlpha > 0.02) {
    ctx.fillStyle = `rgba(216, 238, 250, ${chevronAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(46, -12);
    ctx.quadraticCurveTo(22, -32, 4, -22);
    ctx.quadraticCurveTo(20, -14, 38, -6);
    ctx.closePath();
    ctx.fill();
  }

  // 5 paired ventral gill slits (smoothly intensify as the pale belly rolls into view)
  const gillAlpha = 0.34 + 0.48 * bellyBlend;
  ctx.strokeStyle = `rgba(${Math.round(15 + 15 * bellyBlend)}, ${Math.round(34 + 28 * bellyBlend)}, ${Math.round(56 + 36 * bellyBlend)}, ${gillAlpha.toFixed(3)})`;
  ctx.lineWidth = 2.0 / scale;
  for (let g = 0; g < 5; g++) {
    const gx = 36 - g * 9.5;
    ctx.beginPath();
    ctx.moveTo(gx, 9 + g * 0.8);
    ctx.quadraticCurveTo(gx - 3, 18 + g * 0.6, gx + 1, 25 - g * 0.7);
    ctx.stroke();
  }

  // Terminal mouth cavity
  if (mouthGape > 0.05) {
    ctx.fillStyle = '#071b2d';
    ctx.beginPath();
    ctx.ellipse(73, 1, 9 + mouthGape * 5, 6 + mouthGape * 9, 0, 0, Math.PI * 2);
    ctx.fill();
    if (isHero && hoveredFeature === 'manta_ricochet_lobes') {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.2 / scale;
      ctx.stroke();
    }
  }

  // Unfurling Cephalic Lobes ("devil horns")
  const lobeLen = 22 + lobeUnfurl * 20;
  const lobeSpread = 8 + lobeUnfurl * 16;
  ctx.strokeStyle =
    isHero && hoveredFeature === 'manta_cephalic_lobes' ? '#38e8ff' : '#1d385a';
  ctx.fillStyle = '#2c537d';
  ctx.lineWidth = isHero && hoveredFeature === 'manta_cephalic_lobes' ? 2.2 / scale : 1.5 / scale;
  ctx.beginPath();
  ctx.moveTo(72, -10);
  ctx.quadraticCurveTo(
    72 + lobeLen * 0.6,
    -10 - lobeSpread * 0.7,
    72 + lobeLen,
    -8 - lobeSpread * (1 - lobeUnfurl * 0.35)
  );
  ctx.quadraticCurveTo(72 + lobeLen * 0.5, -5, 68, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(72, 10);
  ctx.quadraticCurveTo(
    72 + lobeLen * 0.6,
    10 + lobeSpread * 0.85,
    72 + lobeLen,
    9 + lobeSpread * (1 - lobeUnfurl * 0.35)
  );
  ctx.quadraticCurveTo(72 + lobeLen * 0.5, 5, 68, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lateral eye
  ctx.fillStyle = '#071320';
  ctx.beginPath();
  ctx.arc(63, -10, 3.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.arc(64, -11, 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Five-Layer Cartilaginous Radiographic X-Ray (strictly per x-ray-spec.md)
  if (isHero && xa > 0.02) {
    ctx.save();
    ctx.globalAlpha = alpha * xa;

    // Layer 1: Translucent cyan glass hull + bright cyan contour rim
    traceSilhouette();
    ctx.fillStyle = 'rgba(68, 126, 166, 0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.82)';
    ctx.lineWidth = 2.0 / scale;
    ctx.stroke();

    // Layer 2: Soft buccal ram-inflow wash (<= 0.22 alpha)
    const flowWash = ctx.createLinearGradient(78, 0, -10, 0);
    flowWash.addColorStop(0, 'rgba(56, 232, 255, 0.22)');
    flowWash.addColorStop(0.55, 'rgba(255, 209, 102, 0.16)');
    flowWash.addColorStop(1, 'rgba(56, 232, 255, 0)');
    ctx.fillStyle = flowWash;
    ctx.beginPath();
    ctx.ellipse(34, 1, 44, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Layer 3: Articulated Calcified Cartilage Skeleton (ice-white)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.62)';
    ctx.lineWidth = 1.7 / scale;
    ctx.beginPath();
    ctx.moveTo(52, 0);
    ctx.quadraticCurveTo(-20, 0, -142, -2 + Math.sin(wingPhase - 1.4) * 7);
    ctx.stroke();
    for (let v = 42; v >= -110; v -= 10) {
      ctx.beginPath();
      ctx.moveTo(v, -3.5);
      ctx.lineTo(v, 3.5);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.78)';
    ctx.beginPath();
    ctx.ellipse(54, -1, 14, 9, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Radiating Pectoral Wing Radials (cartilaginous struts flexing with wingLift)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.48)';
    ctx.lineWidth = 1.3 / scale;
    for (let r = 0; r < 9; r++) {
      const frac = r / 8;
      const bx = 38 + (-42 - 38) * frac;
      const tx = 18 + (-26 - 18) * frac;
      const bend = Math.sin(frac * Math.PI * 0.85 + 0.2);
      const tyUp = -24 + (-84 + wingLift + tipLag * frac - -24) * bend;
      const tyDn = 22 + (70 - wingLift * 0.85 - tipLag * 0.6 * frac - 22) * bend;
      ctx.beginPath();
      ctx.moveTo(bx, -5);
      ctx.quadraticCurveTo((bx + tx) * 0.5, tyUp * 0.55, tx, tyUp);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx, 5);
      ctx.quadraticCurveTo((bx + tx) * 0.5, tyDn * 0.55, tx, tyDn);
      ctx.stroke();
    }

    // Layer 4: Functional Organ Systems
    // 4a. Large Manta Brain (#f472b6)
    ctx.fillStyle = 'rgba(244, 114, 182, 0.85)';
    ctx.beginPath();
    ctx.ellipse(54, -4, 7.5, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4b. 5 Paired Branchial Gill Arches (#38bdf8) + Angled Ricochet Filter Lobes (#ffd166)
    for (let g = 0; g < 5; g++) {
      const gx = 39 - g * 9.5;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.1 / scale;
      ctx.beginPath();
      ctx.moveTo(gx, -11);
      ctx.quadraticCurveTo(gx - 5, 0, gx, 13);
      ctx.stroke();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.3 / scale;
      ctx.beginPath();
      ctx.moveTo(gx + 3, -5);
      ctx.lineTo(gx - 3, 4);
      ctx.stroke();
    }

    // Live ricocheting golden plankton bouncing down the buccal throat
    for (let p = 0; p < 6; p++) {
      const u = (time * 0.9 + p / 6) % 1;
      const px = 70 + (-14 - 70) * u;
      const py = Math.abs(Math.sin(u * Math.PI * 5)) * -7 + 1;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4c. Dorsal Aorta (#f43f5e) connecting Heart -> Brain & Spine
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.85)';
    ctx.lineWidth = 2.0 / scale;
    ctx.beginPath();
    ctx.moveTo(50, -3);
    ctx.lineTo(-6, 5);
    ctx.lineTo(-56, 0);
    ctx.stroke();

    // 4d. Iconic 2-Chambered Elasmobranch Heart (#ff3b5c + radial glow)
    const pulse = 1 + 0.16 * Math.pow(Math.max(0, Math.sin(heartPhase)), 4);
    const hx = -6;
    const hy = 5;
    const hGlow = ctx.createRadialGradient(hx, hy, 1, hx, hy, 15 * pulse);
    hGlow.addColorStop(0, 'rgba(255, 59, 92, 0.55)');
    hGlow.addColorStop(1, 'rgba(255, 59, 92, 0)');
    ctx.fillStyle = hGlow;
    ctx.beginPath();
    ctx.arc(hx, hy, 15 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-7, 0, -7, -6, 0, -2.5);
    ctx.bezierCurveTo(7, -6, 7, 0, 0, 5);
    ctx.fill();
    ctx.restore();

    // 4e. Spiral-Valve Stomach (#4ade80) filling live
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.6 / scale;
    ctx.fillStyle = `rgba(74, 222, 128, ${0.18 + stomachFill * 0.55})`;
    ctx.beginPath();
    ctx.ellipse(-28, 2, 14, 8, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  ctx.restore();
}


function drawMantaRicochetLens(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: MantaRicochetState,
  mouthX: number,
  mouthY: number,
  time: number,
  w: number,
  h: number
): void {
  const baseAlpha = ctx.globalAlpha; // callers fade insets during the 2× Inspect Zoom
  if (ep.ricochetLensAlpha <= 0.02) return;
  const a = ep.ricochetLensAlpha;
  const boxW = Math.min(340, Math.max(248, w * 0.32));
  const boxH = 186;
  const lx = 18;
  const ly = Math.max(356, Math.min(h - boxH - 144, h * 0.48));

  ctx.save();
  ctx.globalAlpha = baseAlpha * a;

  // Dotted zoom leader from manta mouth to cutaway inset
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.6)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(mouthX, mouthY);
  ctx.lineTo(lx + boxW, ly + boxH * 0.55);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(mouthX, mouthY, 3.8, 0, Math.PI * 2);
  ctx.fill();

  // Glass frame
  rctx.roundRect(ctx, lx, ly, boxW, boxH, 16);
  ctx.fillStyle = 'rgba(4, 15, 28, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 232, 255, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '800 10.5px Outfit, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('MICRO CROSS-SECTION • RICOCHET FILTER', lx + 12, ly + 19);
  ctx.textAlign = 'right';
  ctx.font = '700 10px Nunito, sans-serif';
  ctx.fillStyle = '#4ade80';
  ctx.fillText('0.0% CLOG', lx + boxW - 12, ly + 19);

  ctx.save();
  rctx.roundRect(ctx, lx + 8, ly + 28, boxW - 16, boxH - 54, 10);
  ctx.clip();

  ctx.fillStyle = 'rgba(7, 36, 58, 0.88)';
  ctx.fillRect(lx + 8, ly + 28, boxW - 16, boxH - 54);

  const topY = ly + 36;
  const lobeY = ly + 106;
  const throatX = lx + boxW - 16;
  const lobeCount = 5;
  const lobeStartX = lx + 42;
  const lobeSpacing = (boxW - 96) / (lobeCount - 1);

  for (let i = 0; i < lobeCount; i++) {
    const gx = lobeStartX + i * lobeSpacing;
    // Diverging water streamlines: incoming flow splits around airfoil lobe and dives sharply out gill slits
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.58)';
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(gx - 30, topY + 22 + i * 2.5);
    ctx.bezierCurveTo(gx - 6, lobeY - 22, gx + 10, lobeY - 8, gx + 16, lobeY + 34);
    ctx.stroke();

    // Secondary diverging bypass stream bending tightly through the inter-lobe gap
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.34)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 4]);
    ctx.lineDashOffset = -time * 28;
    ctx.beginPath();
    ctx.moveTo(gx - 22, topY + 32 + i * 2);
    ctx.quadraticCurveTo(gx + 6, lobeY - 4, gx + 10, lobeY + 34);
    ctx.stroke();
    ctx.setLineDash([]);

    // Spinning inter-lobe micro-vortex
    const vx = gx + lobeSpacing * 0.44;
    const vy = lobeY + 6;
    const vRot = time * 5.6 + i;
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(vx, vy, 7.2, vRot, vRot + Math.PI * 1.45);
    ctx.stroke();

    // Angled airfoil gill filter lobe
    ctx.save();
    ctx.translate(gx, lobeY);
    ctx.rotate(-0.55);
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Asymmetric vortex-lift ricochet: steep inertia kick off each airfoil lobe followed by flatter forward glide
  for (const mp of MANTA_MICRO_PARTICLES) {
    const u = (mp.phase + time * 0.42) % 1;
    const px = lx + 14 + (throatX - (lx + 14)) * u;
    const lobePhase = (u * lobeCount) % 1;
    // Asymmetric lift curve: rapid rise (0..0.28) then gentle aerodynamic glide (0.28..1.0)
    const asymLift =
      lobePhase < 0.28
        ? Math.sin((lobePhase / 0.28) * (Math.PI * 0.5))
        : Math.pow(Math.cos(((lobePhase - 0.28) / 0.72) * (Math.PI * 0.5)), 0.72);
    const bounce = asymLift * (26 + mp.lane * 14);
    const py = lobeY - 12 - bounce * (1 - u * 0.28) - u * 10;
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(px, py, mp.size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'left';
  ctx.font = '700 9.5px Nunito, sans-serif';
  ctx.fillStyle = '#38e8ff';
  ctx.fillText('Water Out → Gill Slits', lx + 14, ly + boxH - 32);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#4ade80';
  ctx.fillText('Plankton → Throat', lx + boxW - 14, topY + 14);
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.font = '700 9.6px Nunito, sans-serif';
  ctx.fillStyle = '#a9cbe0';
  ctx.fillText('0.5 mm gaps catch 0.2 mm prey via inertia bounce', lx + 12, ly + boxH - 9);
  ctx.restore();
}


function drawMantaTelemetryCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: MantaRicochetState,
  w: number,
  h: number
): void {
  const { x, y, w: cardW, h: cardH } = mantaTelemetryCardRect(w, h);

  ctx.save();
  rctx.roundRect(ctx, x, y, cardW, cardH, 14);
  ctx.fillStyle = 'rgba(4, 12, 28, 0.80)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(110, 231, 224, 0.30)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '800 9.5px Outfit, sans-serif';
  ctx.fillStyle = '#38e8ff';
  ctx.fillText('HANIFARU TELEMETRY', x + 12, y + 19);

  const rows: ReadonlyArray<{ label: string; val: string; color: string; frac: number }> = [
    { label: 'RAM SPEED', val: `${ep.ramSpeedMps.toFixed(2)} m/s`, color: '#38e8ff', frac: ep.ramSpeedMps / 2.0 },
    { label: 'BUCCAL FLOW', val: `${ep.buccalFlowLps} L/s`, color: '#60a5fa', frac: ep.buccalFlowLps / 300 },
    { label: 'RICOCHET CAPTURE', val: `${ep.capturePct}%`, color: '#ffd166', frac: ep.capturePct / 100 },
    { label: 'FILTER CLOG', val: '0.0% • CLEAN', color: '#4ade80', frac: 0.04 },
    { label: 'STOMACH FILL', val: `${Math.round(ep.stomachFill * 100)}%`, color: '#34d399', frac: ep.stomachFill },
  ];

  rows.forEach((r, idx) => {
    const ry = y + 39 + idx * 36.5;
    ctx.font = '700 8.8px Outfit, sans-serif';
    ctx.fillStyle = '#94b8cf';
    ctx.fillText(r.label, x + 12, ry);
    ctx.font = '800 11px Nunito, sans-serif';
    ctx.fillStyle = r.color;
    ctx.fillText(r.val, x + 12, ry + 13);

    rctx.roundRect(ctx, x + 12, ry + 17.5, cardW - 24, 4.5, 2.5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.fill();
    rctx.roundRect(
      ctx,
      x + 12,
      ry + 17.5,
      Math.max(4, (cardW - 24) * Math.max(0, Math.min(1, r.frac))),
      4.5,
      2.5
    );
    ctx.fillStyle = r.color;
    ctx.fill();
  });

  ctx.restore();
}


/**
 * Renders Episode 17: Reef Manta Ray — "The Ricochet Cyclone" (Hanifaru Bay, Maldives).
 * Continuous living motions (sunbeams, plankton drift, wingbeats, micro-vortices, heart pulse)
 * run on wall-clock `time` so chapter boundary narration holds never freeze the bay.
 */
export function drawMantaRicochetEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: MantaRicochetState,
  hoveredTarget: HoveredTarget | null,
  _cameraX: number,
  _cameraDepth: number,
  _pxPerMeter: number,
  time: number,
  w: number,
  h: number,
  xrayAlpha: number
): void {
  ep.sceneWidthPx = Math.max(320, w);
  ep.sceneHeightPx = Math.max(320, h);
  const xa = Math.max(0, Math.min(1, xrayAlpha));
  const hoveredFeature = hoveredTarget?.kind === 'episode_feature' ? hoveredTarget.featureId : null;

  // 1. Sunlit tropical Hanifaru Bay turquoise-to-indigo water column
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#13a8be');
  bg.addColorStop(0.24, '#0a7194');
  bg.addColorStop(0.62, '#063d5e');
  bg.addColorStop(1, '#031d32');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'bg',
    preset: 'pelagicSunlit',
    xrayAlpha: xa,
  });

  // Diagonal sunlit caustic shafts
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const bx = w * (0.12 + i * 0.16) + Math.sin(time * 0.5 + i * 1.4) * 26;
    const bw = w * (0.06 + (i % 2) * 0.03);
    const grad = ctx.createLinearGradient(bx, 0, bx + 90, h * 0.85);
    grad.addColorStop(0, 'rgba(186, 250, 255, 0.16)');
    grad.addColorStop(0.55, 'rgba(125, 232, 245, 0.05)');
    grad.addColorStop(1, 'rgba(56, 232, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx - bw * 0.5, 0);
    ctx.lineTo(bx + bw * 0.5, 0);
    ctx.lineTo(bx + bw * 1.6 + 90, h * 0.88);
    ctx.lineTo(bx - bw * 0.2 + 90, h * 0.88);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Outer coral reef lip (left) & sandy cul-de-sac floor
  ctx.save();
  const reefGrad = ctx.createLinearGradient(0, h * 0.68, 0, h);
  reefGrad.addColorStop(0, '#0a3d56');
  reefGrad.addColorStop(1, '#031626');
  ctx.fillStyle = reefGrad;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.72);
  ctx.quadraticCurveTo(w * 0.12, h * 0.66, w * 0.23, h * 0.82);
  ctx.quadraticCurveTo(w * 0.48, h * 0.94, w * 0.78, h * 0.86);
  ctx.quadraticCurveTo(w * 0.92, h * 0.76, w, h * 0.79);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(14, 72, 96, 0.65)';
  for (let i = 0; i < 7; i++) {
    const rx = w * (0.02 + i * 0.032);
    const ry = h * (0.72 + Math.sin(i * 1.3) * 0.025);
    ctx.beginPath();
    ctx.arc(rx, ry, 12 + (i % 3) * 6, Math.PI, 0);
    ctx.fill();
  }
  ctx.restore();

  // Spring-tide current streamlines pouring over reef lip
  ctx.save();
  ctx.strokeStyle = 'rgba(130, 240, 255, 0.14)';
  ctx.lineWidth = 1.6;
  for (let s = 0; s < 5; s++) {
    const y0 = h * (0.36 + s * 0.075);
    ctx.beginPath();
    for (let x = 0; x <= w * 0.88; x += 24) {
      const wave = Math.sin(x * 0.008 - time * 1.4 + s * 0.9) * 14;
      const dip = Math.sin((x / w) * Math.PI) * 18;
      const y = y0 + wave + dip;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Precompute hero & companion manta geometry so plankton physically respond to mouth intake, wing repulsion & cyclone swirl
  const layout = computeMantaActorScreenCoords(ep, w, h);
  const cosH = Math.cos(ep.pitchRad);
  const sinH = Math.sin(ep.pitchRad);
  const intakePower = ep.lobeUnfurl * ep.mouthGape;
  const mantaRepulsors: RepulsorActor[] = [
    {
      x: layout.cx - cosH * 18 * layout.scale,
      y: layout.cy - sinH * 18 * layout.scale,
      rx: 68 * layout.scale,
      ry: 46 * layout.scale,
      angle: ep.pitchRad,
      strength: 32 * layout.scale,
    },
  ];
  const companions: Array<{ cx: number; cy: number; cScale: number; theta: number; depthLayer: number; facing: 1 | -1 }> = [];
  if (ep.companionAlpha > 0.02) {
    for (let i = 1; i <= 6; i++) {
      const theta = ep.cycTheta + (i / 7) * Math.PI * 2;
      const depthLayer = Math.sin(theta);
      const cx = w * (0.46 + Math.cos(theta) * 0.24);
      const cy = h * (0.5 + depthLayer * 0.16 - 0.05 * Math.cos(theta * 0.5));
      const cScale = (0.55 + (depthLayer + 1) * 0.2) * (Math.min(w, h) / 760);
      const facing: 1 | -1 = Math.sin(theta) > 0 ? -1 : 1;
      companions.push({ cx, cy, cScale, theta, depthLayer, facing });
      mantaRepulsors.push({
        x: cx,
        y: cy,
        rx: 56 * cScale,
        ry: 34 * cScale,
        strength: 22 * cScale * ep.companionAlpha,
      });
    }
  }

  // 2. Luminous trapped zooplankton ribbon -> corralled cyclone column (coupled to mouth funnel, swirl & depleted gill wake)
  ctx.save();
  const centerX = w * 0.47;
  const centerY = h * 0.5;
  const cloudR = w * (0.28 - 0.07 * ep.cycloneBlend);
  const cloudGrad = ctx.createRadialGradient(centerX, centerY, 20, centerX, centerY, cloudR);
  cloudGrad.addColorStop(
    0,
    hoveredFeature === 'manta_plankton_bloom'
      ? 'rgba(255, 224, 120, 0.34)'
      : 'rgba(255, 214, 102, 0.22)'
  );
  cloudGrad.addColorStop(0.45, 'rgba(110, 231, 183, 0.11)');
  cloudGrad.addColorStop(1, 'rgba(56, 232, 255, 0)');
  ctx.fillStyle = cloudGrad;
  ctx.beginPath();
  ctx.arc(centerX, centerY, w * 0.3, 0, Math.PI * 2);
  ctx.fill();

  const funnelR = 135 * layout.scale;
  for (const p of MANTA_AMBIENT_PLANKTON) {
    const drift = (p.xFrac + time * 0.032) % 1;
    const ribX = w * (0.12 + drift * 0.72);
    const ribY =
      h * 0.49 + Math.sin(drift * Math.PI * 2.4 - time * 0.9 + p.seed) * 46 + p.yOff * 90;

    // Advect plankton swirl from barrel-roll & cyclone momentum
    const swirlBoost = 0.85 + ep.cycloneBlend * 0.9 + Math.abs(ep.pitchRad) * 0.25;
    const colAngle = p.seed * 3.1 + time * swirlBoost;
    const colR = (32 + (p.seed % 1) * 95) * (1 - 0.16 * ep.cycloneBlend);
    const colX = centerX + Math.cos(colAngle) * colR;
    const colY = centerY + Math.sin(colAngle) * (colR * 0.55) + Math.sin(time * 1.1 + p.seed) * 28;

    let px = ribX + (colX - ribX) * ep.cycloneBlend;
    let py = ribY + (colY - ribY) * ep.cycloneBlend;

    // Mouth-funnel suction field ahead of unfurled cephalic lobes + depleted gill wake behind
    const relMx = px - layout.mouthX;
    const relMy = py - layout.mouthY;
    const fwdDist = relMx * cosH + relMy * sinH;
    const latDist = -relMx * sinH + relMy * cosH;
    let wakeDepletion = 1;

    if (intakePower > 0.08 && fwdDist > -12 && fwdDist < funnelR && Math.abs(latDist) < funnelR * 0.58) {
      const pull = (1 - Math.max(0, fwdDist) / funnelR) * (1 - Math.abs(latDist) / (funnelR * 0.58)) * intakePower;
      px += (layout.mouthX - px) * pull * 0.58;
      py += (layout.mouthY - py) * pull * 0.58;
      if (fwdDist < 12 && Math.abs(latDist) < 22 * layout.scale) {
        wakeDepletion = 0.15;
      }
    } else if (intakePower > 0.08 && fwdDist < -16 && fwdDist > -140 * layout.scale && Math.abs(latDist) < 42 * layout.scale) {
      // Filtered plankton-depleted gill wake trailing behind the manta
      const wakeU = 1 - Math.abs(fwdDist + 16) / (124 * layout.scale);
      wakeDepletion = Math.max(0.08, 1 - wakeU * 0.88 * intakePower);
    }

    // Wing-body repulsion so plankton part around bodies instead of passing through
    const rep = computeBodyRepulsionOffset(px, py, mantaRepulsors, 0.92);
    px += rep.dx;
    py += rep.dy;

    const twinkle = 0.5 + 0.5 * Math.sin(time * 3.2 + p.seed * 7);
    ctx.globalAlpha = (0.35 + twinkle * 0.55) * wakeDepletion;
    ctx.fillStyle = p.hue;
    ctx.beginPath();
    ctx.arc(px, py, p.size, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle converging mouth-funnel intake streamlines + wingtip vortex wakes
  if (intakePower > 0.15) {
    ctx.globalAlpha = 0.34 * intakePower;
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = time * 42;
    for (const side of [-1, 0, 1]) {
      const startX = layout.mouthX + (cosH * 92 - sinH * side * 34) * layout.scale;
      const startY = layout.mouthY + (sinH * 92 + cosH * side * 34) * layout.scale;
      const ctrlX = layout.mouthX + (cosH * 46 - sinH * side * 14) * layout.scale;
      const ctrlY = layout.mouthY + (sinH * 46 + cosH * side * 14) * layout.scale;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, layout.mouthX, layout.mouthY);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // Wingtip hydrodynamic wake ribbons (seek-safe backward sample)
  for (const wingSide of [-1, 1]) {
    const tipWake = computeWakeTrailPoints(
      (st) => {
        const dt = time - st;
        const wingFlap = Math.sin(st * 2.75) * 14 * layout.scale;
        const tipLx = -12 * layout.scale - dt * 52 * layout.scale;
        const tipLy = wingSide * (62 * layout.scale + wingFlap);
        return {
          x: layout.cx + tipLx * cosH - tipLy * sinH,
          y: layout.cy + tipLx * sinH + tipLy * cosH,
          radius: 2.2 * layout.scale,
          intensity: 0.36,
        };
      },
      time,
      8,
      0.11
    );
    if (tipWake.length > 1) {
      ctx.strokeStyle = 'rgba(186, 244, 255, 0.24)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      tipWake.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
    }
  }
  ctx.restore();

  // 3. Six Companion Cyclone Mantas (Ch 4 layered depth orbit)
  if (ep.companionAlpha > 0.02) {
    for (let i = 0; i < companions.length; i++) {
      const comp = companions[i];
      drawReefMantaActor(ctx, {
        cx: comp.cx,
        cy: comp.cy,
        scale: comp.cScale,
        pitch: Math.cos(comp.theta) * 0.15 * comp.facing,
        facing: comp.facing,
        wingPhase: time * 2.5 + (i + 1) * 1.1,
        lobeUnfurl: 1,
        mouthGape: 0.9,
        bellyFlash: 0,
        xa: 0,
        stomachFill: 0.5,
        heartPhase: 0,
        time,
        alpha: ep.companionAlpha * (0.55 + (comp.depthLayer + 1) * 0.22),
        isHero: false,
        hoveredFeature: null,
      });
    }
  }

  // 4. Hero Reef Manta Ray
  const heartPhase = time * (ep.bpm / 60) * Math.PI * 2;
  const mantaInspect = beginHeroInspect(ctx, rctx);
  drawReefMantaActor(ctx, {
    cx: layout.cx,
    cy: layout.cy,
    scale: layout.scale,
    pitch: ep.pitchRad,
    facing: 1,
    wingPhase: time * 2.75,
    lobeUnfurl: ep.lobeUnfurl,
    mouthGape: ep.mouthGape,
    bellyFlash: ep.bellyFlash,
    xa,
    stomachFill: ep.stomachFill,
    heartPhase,
    time,
    alpha: 1,
    isHero: true,
    hoveredFeature,
  });
  endHeroInspect(ctx, mantaInspect);
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'fg',
    preset: 'pelagicSunlit',
    xrayAlpha: xa,
  });

  // 5. Chapter 3 Micro-Scale Ricochet Cross-Section Lens (an inset: fades while the hero is magnified)
  const lensFade = 1 - heroInspectT(rctx);
  if (lensFade > 0.02) {
    ctx.save();
    ctx.globalAlpha *= lensFade;
    drawMantaRicochetLens(ctx, rctx, ep, layout.mouthX, layout.mouthY, time, w, h);
    ctx.restore();
  }

  // 6. Tier 1 Upright Museum-Diagram Organ Pills (X-Ray ON)
  if (xa > 0.04) {
    const cosP = Math.cos(ep.pitchRad);
    const sinP = Math.sin(ep.pitchRad);
    const toScreen = (lx: number, ly: number) => ({
      x: layout.cx + (lx * cosP - ly * sinP) * layout.scale,
      y: layout.cy + (lx * sinP + ly * cosP) * layout.scale,
    });
    const heartPt = toScreen(-6, 5);
    const lobePt = toScreen(24, 0);
    const gillPt = toScreen(14, 10);
    const wingPt = toScreen(-8, -46);
    const stomachPt = toScreen(-28, 2);

    const pills: XrayOrganPillInput[] = [
      {
        organ: heartPt,
        slot: { x: heartPt.x - 20, y: heartPt.y + 78 },
        text: `♥ ${ep.bpm} bpm • Ram Ventilating`,
        color: '#ff5c7c',
      },
      {
        organ: lobePt,
        slot: { x: lobePt.x + 68, y: lobePt.y - 72 },
        text: 'Gill Lobes • 0% Clog (Ricochet)',
        color: '#ffd166',
      },
      {
        organ: gillPt,
        slot: { x: gillPt.x + 92, y: gillPt.y + 56 },
        text: `5 Gill Slits • ${ep.ramSpeedMps.toFixed(1)} m/s Flow`,
        color: '#38bdf8',
      },
      {
        organ: wingPt,
        slot: { x: wingPt.x - 72, y: wingPt.y - 82 },
        text: 'Pectoral Radials • Cartilage',
        color: '#e2f4ff',
      },
      {
        organ: stomachPt,
        slot: { x: stomachPt.x - 120, y: stomachPt.y + 34 },
        text: `Stomach • ${Math.round(ep.stomachFill * 100)}% Plankton`,
        color: '#4ade80',
      },
    ];
    drawXrayOrganPills(ctx, rctx, pills, w, h, xa, { exclusions: [mantaTelemetryCardRect(w, h)], onHero: true });
  }

  // 7. Tier 4 Right-Edge Hanifaru Telemetry Card
  drawMantaTelemetryCard(ctx, rctx, ep, w, h);
}


// ============================================================================
// Episode 18: Marbled Electric Ray — "The 200-Volt Living Battery" (Sicily)
// ============================================================================

const RAY_SAND_PARTICLES = Array.from({ length: 28 }, (_, i) => ({
  angle: ((i * 137.5) % 360) * (Math.PI / 180),
  dist: 0.25 + ((i * 29) % 100) / 115,
  size: 1.8 + (i % 4) * 0.9,
  phase: ((i * 41) % 100) / 100,
}));


const RAY_ROSETTE_SPOTS: ReadonlyArray<{ x: number; y: number; r: number }> = [
  { x: 0.08, y: -0.055, r: 0.032 },
  { x: -0.04, y: -0.042, r: 0.038 },
  { x: -0.14, y: -0.025, r: 0.03 },
  { x: 0.16, y: -0.028, r: 0.028 },
  { x: 0.02, y: 0.012, r: 0.036 },
  { x: -0.09, y: 0.024, r: 0.033 },
  { x: 0.22, y: 0.008, r: 0.024 },
  { x: -0.2, y: 0.005, r: 0.026 },
  { x: 0.11, y: 0.045, r: 0.029 },
  { x: -0.01, y: 0.058, r: 0.027 },
];


function drawElectricRayTelemetryCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: ElectricRayBatteryState,
  time: number,
  w: number,
  h: number
): void {
  const { x: bx, y: by, w: boxW, h: boxH } = electricRayTelemetryCardRect(w, h);

  ctx.save();
  rctx.roundRect(ctx, bx, by, boxW, boxH, 14);
  ctx.fillStyle = 'rgba(4, 12, 28, 0.82)';
  ctx.fill();
  ctx.strokeStyle =
    ep.voltageV > 40 ? 'rgba(253, 224, 71, 0.52)' : 'rgba(110, 231, 224, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '800 9.5px Outfit, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('BIOELECTRIC SCOPE', bx + boxW * 0.5, by + 17);

  // Mini live oscilloscope trace driven by wall-clock `time` + live EOD voltage
  const sx = bx + 11;
  const sy = by + 24;
  const sw = boxW - 22;
  const sh = 38;
  ctx.save();
  rctx.roundRect(ctx, sx, sy, sw, sh, 8);
  ctx.clip();
  ctx.fillStyle = '#061422';
  ctx.fillRect(sx, sy, sw, sh);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx, sy + sh - 7);
  ctx.lineTo(sx + sw, sy + sh - 7);
  ctx.stroke();

  const amp = ep.voltageV / 200;
  ctx.strokeStyle = amp > 0.2 ? '#fde047' : '#38e8ff';
  ctx.lineWidth = 1.55;
  ctx.beginPath();
  for (let i = 0; i <= 44; i++) {
    const u = i / 44;
    const px = sx + u * sw;
    const wave =
      amp > 0.05
        ? Math.max(0, Math.sin(u * Math.PI * 16 - time * 18)) * amp * (sh - 13)
        : Math.sin(u * Math.PI * 5 - time * 4) * (ep.preyBioMicroV / 18) * 3.5;
    const py = sy + sh - 7 - Math.max(0, wave);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();

  const rows: ReadonlyArray<{ label: string; val: string; color: string; frac: number }> = [
    {
      label: 'DISCHARGE VOLTAGE',
      val: `${Math.round(ep.voltageV)} V`,
      color: ep.voltageV > 40 ? '#fde047' : '#38e8ff',
      frac: ep.voltageV / 200,
    },
    {
      label: 'PULSE RATE (EOD)',
      val: `${Math.round(ep.eodFreqHz)} Hz`,
      color: '#38e8ff',
      frac: ep.eodFreqHz / 220,
    },
    {
      label: 'BATTERY CHARGE',
      val: `${Math.round(ep.chargePct)}%`,
      color: ep.chargePct > 65 ? '#4ade80' : '#fbbf24',
      frac: ep.chargePct / 100,
    },
    {
      label: 'PREY BIO-SIGNAL',
      val: `${ep.preyBioMicroV.toFixed(1)} µV`,
      color: '#f472b6',
      frac: ep.preyBioMicroV / 18,
    },
  ];

  rows.forEach((r, idx) => {
    const ry = by + 79 + idx * 35.5;
    ctx.textAlign = 'left';
    ctx.font = '700 8.6px Outfit, sans-serif';
    ctx.fillStyle = '#94b8cf';
    ctx.fillText(r.label, bx + 12, ry);
    ctx.font = '800 11px Nunito, sans-serif';
    ctx.fillStyle = r.color;
    ctx.fillText(r.val, bx + 12, ry + 12.5);

    rctx.roundRect(ctx, bx + 12, ry + 16.5, boxW - 24, 4.2, 2.2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.fill();
    rctx.roundRect(
      ctx,
      bx + 12,
      ry + 16.5,
      Math.max(4, (boxW - 24) * Math.max(0, Math.min(1, r.frac))),
      4.2,
      2.2
    );
    ctx.fillStyle = r.color;
    ctx.fill();
  });

  ctx.restore();
}


/**
 * Renders Episode 18: Marbled Electric Ray — "The 200-Volt Living Battery" (Sicily).
 * Continuous ambient motions (caustic sunbeams, Posidonia seagrass sway, sand motes,
 * breathing spiracles, Lorenzini pulse, heart beat, fin flutter) run on wall-clock `time`
 * so boundary holds while waiting for narration never freeze the seabed.
 */
export function drawElectricRayBatteryEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: ElectricRayBatteryState,
  w: number,
  h: number,
  time: number,
  xrayAlpha: number,
  hoveredFeature: string | null = null
): void {
  const xa = Math.max(0, Math.min(1, xrayAlpha));
  const storyT = getEpisodeStoryTime(ep);
  const layout = computeElectricRayActorScreenCoords(ep, w, h);
  const L = layout.L;
  const px = 1 / L;
  const floorY = layout.floorY;

  // 1. Sunlit Mediterranean water column (Sicily Cyclops Coast • 12 m • 19°C)
  ctx.save();
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#1485a3');
  bg.addColorStop(0.45, '#0b4a69');
  bg.addColorStop(0.84, '#06263c');
  bg.addColorStop(1, '#041422');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'bg',
    preset: 'reefMacro',
    xrayAlpha: xa,
  });

  // Continuous sunlit caustic sunbeams driven by `time`
  for (let i = 0; i < 6; i++) {
    const sway = Math.sin(time * 0.55 + i * 1.15) * 28;
    const beamX = w * (0.08 + i * 0.16) + sway;
    const beamGrad = ctx.createLinearGradient(beamX, 0, beamX + 75, floorY);
    beamGrad.addColorStop(0, 'rgba(186, 244, 255, 0.12)');
    beamGrad.addColorStop(0.65, 'rgba(110, 224, 245, 0.04)');
    beamGrad.addColorStop(1, 'rgba(110, 224, 245, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(beamX - 24, 0);
    ctx.lineTo(beamX + 36, 0);
    ctx.lineTo(beamX + 120, floorY);
    ctx.lineTo(beamX + 18, floorY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Camera zoom wrapper during 25x Slow-Mo Replay
  ctx.save();
  ctx.translate(layout.zoomPivotX, layout.zoomPivotY);
  ctx.scale(layout.zoom, layout.zoom);
  ctx.translate(-layout.zoomPivotX, -layout.zoomPivotY);

  // 2. Distant Sicilian basalt outcrops & swaying Posidonia oceanica seagrass
  ctx.save();
  ctx.fillStyle = '#0c2335';
  ctx.beginPath();
  ctx.moveTo(0, floorY + 10);
  ctx.lineTo(w * 0.08, floorY - L * 0.42);
  ctx.lineTo(w * 0.17, floorY - L * 0.3);
  ctx.lineTo(w * 0.26, floorY + 10);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w * 0.72, floorY + 10);
  ctx.lineTo(w * 0.81, floorY - L * 0.36);
  ctx.lineTo(w * 0.91, floorY - L * 0.48);
  ctx.lineTo(w, floorY + 10);
  ctx.closePath();
  ctx.fill();

  const rayGrassSources: FluidImpulseSource[] = [];
  if (ep.sandBurst > 0.04 || ep.discArch > 0.08) {
    rayGrassSources.push({
      x: layout.rayX + 0.06 * L,
      y: floorY,
      radius: L * 0.95,
      strength: 0.65 * Math.max(ep.sandBurst, ep.discArch),
    });
  }
  if (ep.wrasseActive) {
    rayGrassSources.push({
      x: w * ep.wrasseX,
      y: h * ep.wrasseY,
      vx: ep.wrasseDir * 80,
      radius: L * 0.55,
      strength: 0.42,
    });
  }

  for (let c = 0; c < 14; c++) {
    const baseX = c < 7 ? w * (0.04 + c * 0.032) : w * (0.64 + (c - 7) * 0.04);
    const bladeH = L * (0.22 + (c % 3) * 0.07);
    const imp = computeFluidBendImpulse(baseX, rayGrassSources, time, floorY);
    const sway = Math.sin(time * 1.45 + c * 0.7) * 12 + imp.bendRad * 34 + imp.flutter * 5;
    ctx.strokeStyle = c % 2 === 0 ? 'rgba(22, 118, 96, 0.72)' : 'rgba(34, 148, 112, 0.62)';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(baseX, floorY + 8);
    ctx.quadraticCurveTo(baseX + sway * 0.55, floorY - bladeH * 0.5, baseX + sway, floorY - bladeH);
    ctx.stroke();
  }
  ctx.restore();

  // 3. Golden-ochre Mediterranean sandy seabed with subtle ripple bands
  ctx.save();
  const sandGrad = ctx.createLinearGradient(0, floorY - 12, 0, h);
  sandGrad.addColorStop(0, '#c8a56d');
  sandGrad.addColorStop(0.28, '#9f7d4d');
  sandGrad.addColorStop(1, '#4b3822');
  ctx.fillStyle = sandGrad;
  ctx.beginPath();
  ctx.moveTo(0, floorY + 4);
  for (let sx = 0; sx <= w; sx += 48) {
    const ripple = Math.sin(sx * 0.025 + 1.2) * 3.5;
    ctx.lineTo(sx, floorY + ripple);
  }
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Drifting sand motes & ambient plankton
  for (let i = 0; i < 24; i++) {
    const mx = ((i * 97 + time * (10 + (i % 4) * 3)) % (w + 40)) - 20;
    const my = floorY - L * 0.05 - ((i * 53) % Math.max(80, floorY * 0.65)) + Math.sin(time * 1.3 + i) * 5;
    ctx.fillStyle = 'rgba(236, 224, 196, 0.22)';
    ctx.beginPath();
    ctx.arc(mx, my, 1.4 + (i % 3) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 4. Ch 1 Prey Bioelectric Field Ripples (15 µV) & Lorenzini Lock Beam
  if (ep.preyBioMicroV > 2.0 && ep.mulletSwallowed < 0.35) {
    ctx.save();
    const pulseCount = 3;
    for (let i = 0; i < pulseCount; i++) {
      const rp = (time * 1.15 + i / pulseCount) % 1;
      const rad = (14 + rp * 48) * (0.6 + 0.4 * (ep.preyBioMicroV / 16));
      ctx.strokeStyle = `rgba(244, 114, 182, ${(1 - rp) * 0.42 * (ep.preyBioMicroV / 16)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(layout.mulletX + 0.03 * L, layout.mulletY, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (ep.lorenziniGlow > 0.25) {
      ctx.strokeStyle = `rgba(56, 232, 255, ${0.46 * ep.lorenziniGlow})`;
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(layout.snoutX, layout.snoutY);
      ctx.quadraticCurveTo(
        (layout.snoutX + layout.mulletX) * 0.5,
        layout.snoutY - 0.06 * L,
        layout.mulletX,
        layout.mulletY
      );
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // 5. Marbled Electric Ray (Torpedo marmorata) — Natural + 5-Layer Radiographic X-Ray
  // (ray, sand plume and its dipole field magnify together under the 2× X-Ray Inspect Zoom)
  const rayInspect = beginHeroInspect(ctx, rctx);
  const rx = layout.rayX;
  const ry = layout.rayY;
  const tailWag = Math.sin(time * 2.5) * 0.024 * (1 - ep.sandCloak * 0.75);
  const discRipple = Math.sin(time * 4.0) * 0.012 * (1 - ep.sandCloak * 0.6);
  const spiraclePulse = 0.5 + 0.5 * Math.sin(time * 3.1);
  const heartPulse = 1 + 0.16 * Math.pow(Math.max(0, Math.sin(time * (ep.bpm / 60) * Math.PI * 2)), 3);
  const archLift = ep.discArch * 0.075;

  // Motion-blur upward ambush ghost during Beat 3a real-speed snap
  if (ep.chapter === 2 && ep.ch3Beat === 'real_speed' && ep.strikeU > 0.05 && ep.strikeU < 0.9) {
    ctx.save();
    ctx.translate(rx, ry + 0.04 * L);
    ctx.scale(L, L);
    ctx.fillStyle = 'rgba(212, 180, 131, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0.06, 0.02, 0.31, 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(rx, ry);
  ctx.rotate(ep.pitchRad);
  ctx.scale(L, L);

  const traceRayBody = (): void => {
    ctx.beginPath();
    ctx.moveTo(0.36, 0.004);
    ctx.bezierCurveTo(0.34, -0.095 - archLift, 0.16, -0.145 - archLift, -0.08, -0.105 - archLift * 0.4);
    ctx.quadraticCurveTo(-0.22, -0.065, -0.31, -0.032 + tailWag * 0.5);
    ctx.lineTo(-0.53, -0.022 + tailWag);
    ctx.quadraticCurveTo(-0.6, -0.06 + tailWag, -0.63, -0.015 + tailWag);
    ctx.quadraticCurveTo(-0.61, 0.045 + tailWag, -0.53, 0.025 + tailWag);
    ctx.lineTo(-0.31, 0.038 + tailWag * 0.5);
    ctx.quadraticCurveTo(-0.2, 0.072, -0.06, 0.085 + discRipple);
    ctx.bezierCurveTo(0.16, 0.098 + discRipple, 0.34, 0.068, 0.36, 0.004);
    ctx.closePath();
  };

  // Layer 1a: Natural Exterior (smoothly dims 1 - 0.74 * xa in X-Ray)
  ctx.save();
  ctx.globalAlpha = 1 - xa * 0.74;

  // Tail dorsal fins
  ctx.fillStyle = '#8b6233';
  ctx.beginPath();
  ctx.moveTo(-0.32, -0.03 + tailWag * 0.5);
  ctx.quadraticCurveTo(-0.35, -0.095 + tailWag * 0.7, -0.39, -0.028 + tailWag * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-0.42, -0.025 + tailWag * 0.8);
  ctx.quadraticCurveTo(-0.45, -0.075 + tailWag * 0.9, -0.48, -0.022 + tailWag * 0.9);
  ctx.closePath();
  ctx.fill();

  traceRayBody();
  const bodyGrad = rctx.getCachedGradient('ep_sensoryReef_5499_bodyGrad', () => {
    const g = ctx.createLinearGradient(0, -0.14, 0, 0.09);
    g.addColorStop(0, '#c8a368');
    g.addColorStop(0.55, '#9d7643');
    g.addColorStop(1, '#e8dcc4');
    return g;
  });
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = '#6f4e28';
  ctx.lineWidth = 2.0 * px;
  ctx.stroke();

  // Marbled rosettes across dorsal pectoral disc
  ctx.save();
  traceRayBody();
  ctx.clip();
  for (const spot of RAY_ROSETTE_SPOTS) {
    ctx.fillStyle = 'rgba(84, 52, 24, 0.52)';
    ctx.beginPath();
    ctx.ellipse(spot.x, spot.y - archLift * 0.5, spot.r, spot.r * 0.55, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(232, 206, 162, 0.35)';
    ctx.beginPath();
    ctx.arc(spot.x + 0.008, spot.y - archLift * 0.5 - 0.003, spot.r * 0.34, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shallow-reef sunlit dorsal caustics (~14 m depth, < 65 m daylight gate)
  const rayCausticA = Math.max(0, 1 - 14 / 65) * 0.28 * (1 - 0.74 * xa);
  if (rayCausticA > 0.02) {
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.scale(1 / L, 1 / L);
    drawDorsalCaustics(ctx, time, -0.32 * L, 0.36 * L, -0.15 * L, 0.04 * L, rayCausticA, 2.2);
    ctx.restore();
  }
  ctx.restore();

  // Dorsal eyes + pulsing breathing spiracles
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.ellipse(0.245, -0.058 - archLift * 0.65, 0.018, 0.011, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(0.25, -0.06 - archLift * 0.65, 0.004, 0, Math.PI * 2);
  ctx.fill();

  const spHover = hoveredFeature === 'electric_ray_spiracles';
  ctx.fillStyle = '#1c1917';
  ctx.strokeStyle = spHover ? '#38e8ff' : '#d6b47c';
  ctx.lineWidth = (spHover ? 2.6 : 1.5) * px;
  ctx.beginPath();
  ctx.ellipse(
    0.19,
    -0.064 - archLift * 0.65,
    0.018 * (0.85 + 0.25 * spiraclePulse),
    0.011 * (0.8 + 0.3 * spiraclePulse),
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.stroke();

  // Camouflage Sand Cloak blanket when buried on seabed
  if (ep.sandCloak > 0.03) {
    ctx.save();
    ctx.globalAlpha = ep.sandCloak * (1 - xa * 0.78);
    ctx.fillStyle = '#c5a066';
    ctx.beginPath();
    ctx.moveTo(-0.36, 0.045);
    ctx.quadraticCurveTo(-0.08, -0.045, 0.16, -0.035);
    ctx.quadraticCurveTo(0.32, -0.025, 0.38, 0.035);
    ctx.lineTo(0.38, 0.11);
    ctx.lineTo(-0.38, 0.11);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore(); // end natural exterior

  // Layer 1b–4: 5-Layer Radiographic Glass X-Ray (`X`)
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha = xa;

    // Layer 1: Translucent Cyan Glass Hull + Bright Rim
    traceRayBody();
    ctx.fillStyle = 'rgba(72, 128, 168, 0.24)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 2.0 * px;
    ctx.stroke();

    // Layer 2: Localized Low-Alpha Electric Charge Wash inside Paired Electric Organs
    const chargeGlowAlpha = (0.1 + 0.16 * (ep.chargePct / 100) + (ep.voltageV / 200) * 0.14) * xa;
    const drawKidneyShape = (ox: number, oy: number, rot: number) => {
      ctx.beginPath();
      ctx.ellipse(ox, oy, 0.095, 0.042, rot, 0, Math.PI * 2);
    };
    ctx.fillStyle =
      ep.voltageV > 40
        ? `rgba(253, 224, 71, ${Math.min(0.28, chargeGlowAlpha)})`
        : `rgba(251, 191, 36, ${chargeGlowAlpha})`;
    drawKidneyShape(0.14, -0.035 - archLift * 0.55, -0.14);
    ctx.fill();
    drawKidneyShape(0.13, 0.032, 0.12);
    ctx.fill();

    // Layer 3: Articulated Cartilaginous Skeleton (Chondrocranium, Spine, Pectoral Radials)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.62)';
    ctx.lineWidth = 1.9 * px;
    ctx.beginPath();
    ctx.ellipse(0.22, -0.015 - archLift * 0.45, 0.055, 0.032, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Segmented vertebral spine into tail
    ctx.setLineDash([4 * px, 3 * px]);
    ctx.beginPath();
    ctx.moveTo(0.16, -0.01 - archLift * 0.35);
    ctx.quadraticCurveTo(-0.08, -0.005, -0.31, 0.003 + tailWag * 0.5);
    ctx.lineTo(-0.56, 0.002 + tailWag);
    ctx.stroke();
    ctx.setLineDash([]);

    // Radiating cartilaginous pectoral disc radials
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.45)';
    ctx.lineWidth = 1.2 * px;
    for (let r = 0; r < 9; r++) {
      const ang = -0.7 + r * 0.18;
      ctx.beginPath();
      ctx.moveTo(0.06, -0.015 - archLift * 0.3);
      ctx.lineTo(0.06 + Math.cos(ang) * 0.18, -0.02 - archLift * 0.65 - Math.abs(Math.sin(ang)) * 0.08);
      ctx.stroke();
    }

    // Layer 4a: Ampullae of Lorenzini Snout Electroreceptors (#38e8ff)
    const lorHover = hoveredFeature === 'electric_ray_lorenzini';
    ctx.fillStyle = lorHover || ep.lorenziniGlow > 0.2 ? '#38e8ff' : 'rgba(56, 232, 255, 0.72)';
    for (let p = 0; p < 8; p++) {
      const py = -0.045 + p * 0.013;
      const pxPos = 0.335 - Math.abs(p - 3.5) * 0.009;
      ctx.beginPath();
      ctx.arc(pxPos, py - archLift * 0.25, 2.2 * px, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layer 4b: Fatty Brain Insulation Shield + Rose-Pink Electric Lobe (#f472b6)
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.55)';
    ctx.lineWidth = 1.4 * px;
    ctx.setLineDash([2.5 * px, 2.5 * px]);
    ctx.beginPath();
    ctx.ellipse(0.215, -0.02 - archLift * 0.48, 0.042, 0.024, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.ellipse(0.215, -0.02 - archLift * 0.48, 0.024, 0.014, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4 Paired Electromotor Nerves connecting Electric Lobe -> Paired Kidney Organs
    const nerveLit = ep.nerveWave > 0.05;
    ctx.strokeStyle = nerveLit ? '#fde047' : 'rgba(253, 224, 71, 0.62)';
    ctx.lineWidth = (nerveLit ? 2.2 : 1.3) * px;
    for (let n = 0; n < 4; n++) {
      const targetX = 0.09 + n * 0.032;
      ctx.beginPath();
      ctx.moveTo(0.205, -0.02 - archLift * 0.48);
      ctx.quadraticCurveTo(0.17, -0.055 - archLift * 0.5, targetX, -0.035 - archLift * 0.55);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0.205, -0.012 - archLift * 0.4);
      ctx.quadraticCurveTo(0.17, 0.018, targetX, 0.032);
      ctx.stroke();
    }

    // Layer 4c: Paired Kidney-Shaped Electric Organs (500 Stacked Electrocyte Columns)
    const orgHover = hoveredFeature === 'electric_ray_organs';
    const drawElectricOrgan = (ox: number, oy: number, rot: number) => {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(rot);
      ctx.strokeStyle = orgHover || ep.voltageV > 40 ? '#fde047' : '#fbbf24';
      ctx.lineWidth = (orgHover ? 2.6 : 1.7) * px;
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.095, 0.042, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Stacked hexagonal electrocyte columns in series
      for (let col = -3; col <= 3; col++) {
        const cx = col * 0.022;
        const colH = 0.026 * Math.sqrt(Math.max(0.25, 1 - (col / 3.8) ** 2));
        ctx.strokeStyle =
          ep.voltageV > 40 ? 'rgba(254, 240, 138, 0.95)' : 'rgba(251, 191, 36, 0.72)';
        ctx.lineWidth = 1.15 * px;
        ctx.beginPath();
        ctx.moveTo(cx, -colH);
        ctx.lineTo(cx, colH);
        ctx.stroke();
        for (let wIdx = -2; wIdx <= 2; wIdx++) {
          const wy = (wIdx / 2.5) * colH;
          ctx.beginPath();
          ctx.moveTo(cx - 0.006, wy);
          ctx.lineTo(cx + 0.006, wy);
          ctx.stroke();
        }
      }
      ctx.restore();
    };
    drawElectricOrgan(0.14, -0.035 - archLift * 0.55, -0.14);
    drawElectricOrgan(0.13, 0.032, 0.12);

    // Layer 4d: 5 Gill Arches (#38bdf8) + Pulsing 2-Chambered Heart (#ff3b5c) + Aorta + Spiral Stomach (#4ade80)
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5 * px;
    for (let g = 0; g < 5; g++) {
      const gx = 0.11 - g * 0.018;
      ctx.beginPath();
      ctx.arc(gx, 0.002, 0.016, -0.8, 0.8);
      ctx.stroke();
    }

    // Dorsal Aorta connecting Heart -> Brain & Spine
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.84)';
    ctx.lineWidth = 1.9 * px;
    ctx.beginPath();
    ctx.moveTo(0.205, -0.018 - archLift * 0.42);
    ctx.lineTo(0.06, 0.006);
    ctx.lineTo(-0.24, 0.004);
    ctx.stroke();

    // Iconic Heart silhouette
    ctx.save();
    ctx.translate(0.065, 0.008);
    ctx.scale(heartPulse, heartPulse);
    rctx.drawGlowSprite(ctx, 0, 0, 0.032, 0.032, 'heart_glow_rose', 255, 59, 92, 0.45);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.moveTo(0, 0.014);
    ctx.bezierCurveTo(-0.018, 0.002, -0.02, -0.014, -0.006, -0.014);
    ctx.bezierCurveTo(0, -0.014, 0, -0.006, 0, -0.006);
    ctx.bezierCurveTo(0, -0.006, 0, -0.014, 0.006, -0.014);
    ctx.bezierCurveTo(0.02, -0.014, 0.018, 0.002, 0, 0.014);
    ctx.fill();
    ctx.restore();

    // Spiral-valve stomach behind heart
    ctx.save();
    ctx.fillStyle = `rgba(74, 222, 128, ${0.18 + ep.stomachFill * 0.62})`;
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.6 * px;
    ctx.beginPath();
    ctx.ellipse(-0.045, 0.012, 0.048, 0.024, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore(); // end X-Ray stack
  }

  // Hover highlight halo for Lorenzini / Electric Organs
  if (hoveredFeature === 'electric_ray_organs' && xa <= 0.05) {
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
    ctx.lineWidth = 2.0 * px;
    ctx.beginPath();
    ctx.ellipse(0.14, -0.035 - archLift * 0.55, 0.095, 0.042, -0.14, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore(); // end ray local transform

  // 6. Explosive Ambush Sand Plume when sand cloak breaks in Ch 3 (replay-safe radial silt clouds)
  if (ep.sandBurst > 0.02) {
    ctx.save();
    const burstPuffs = computeBurstPlumePuffs(rx + 0.06 * L, floorY - 4, 0, ep.sandBurst * 1.5, 18, L * 0.34, 1.8, L * 0.055);
    for (const p of burstPuffs) {
      ctx.fillStyle = `rgba(216, 182, 124, ${(0.42 * p.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.radius * 1.35, p.radius * 0.78, p.rotation, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const sp of RAY_SAND_PARTICLES) {
      const r = L * (0.14 + sp.dist * 0.36 * ep.sandBurst);
      const sx = rx + 0.08 * L + Math.cos(sp.angle) * r;
      const sy = floorY - Math.abs(Math.sin(sp.angle)) * r * 0.55;
      ctx.fillStyle = `rgba(228, 198, 144, ${(1 - ep.sandBurst * 0.55) * 0.75})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sp.size * (1 + ep.sandBurst * 0.55), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Ch 4 Wing-shimmer sand dusting as the ray settles back under its sand cloak
  if (ep.chapter === 3 && ep.sandCloak > 0.08 && ep.sandCloak < 0.94) {
    const dustPower = Math.sin(ep.sandCloak * Math.PI);
    const dustPuffs = computeTurbulentPlumePuffs(
      (st) => {
        const side = Math.sin(st * 11) > 0 ? 1 : -1;
        return {
          x: rx + side * 0.22 * L,
          y: floorY - 4,
          vx: -side * 24,
          vy: -14,
          baseRadius: L * 0.026,
          intensity: dustPower * 0.72,
        };
      },
      time,
      12,
      L * 0.09,
      1.35
    );
    ctx.save();
    for (const p of dustPuffs) {
      ctx.fillStyle = `rgba(214, 178, 120, ${(0.36 * p.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.radius * 1.2, p.radius * 0.72, p.rotation, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 7. 200-Volt Seawater Dipole Field (Ventral − → Dorsal +) & Crackling Arcs
  if (ep.dipoleAlpha > 0.02 || hoveredFeature === 'electric_ray_dipole') {
    const da = Math.max(ep.dipoleAlpha, hoveredFeature === 'electric_ray_dipole' ? 0.55 : 0);
    ctx.save();
    const dipX = rx + 0.14 * L;
    const dipY = ry - 0.015 * L;
    const loopCount = 4;
    for (let i = 1; i <= loopCount; i++) {
      const rxLoop = L * (0.12 + i * 0.085);
      const ryLoop = L * (0.08 + i * 0.068);
      ctx.strokeStyle =
        i % 2 === 0
          ? `rgba(253, 224, 71, ${da * (0.85 - i * 0.14)})`
          : `rgba(56, 232, 255, ${da * (0.85 - i * 0.14)})`;
      ctx.lineWidth = (2.4 - i * 0.35);
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -time * 42 * (i % 2 === 0 ? 1 : -1);
      ctx.beginPath();
      ctx.ellipse(dipX, dipY, rxLoop, ryLoop, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Crackling lightning arcs toward the stunned mullet
    if (ep.dipoleAlpha > 0.25) {
      ctx.strokeStyle = `rgba(254, 249, 195, ${ep.dipoleAlpha * 0.92})`;
      ctx.lineWidth = 2.0;
      for (let b = 0; b < 3; b++) {
        ctx.beginPath();
        ctx.moveTo(dipX + (b - 1) * 14, dipY - 8);
        const midX = (dipX + layout.mulletX) * 0.5 + Math.sin(time * 37 + b * 2.1) * 14;
        const midY = (dipY + layout.mulletY) * 0.5 + Math.cos(time * 43 + b * 1.7) * 12;
        ctx.lineTo(midX, midY);
        ctx.lineTo(layout.mulletX, layout.mulletY);
        ctx.stroke();
      }
    }

    // Polarity signs (+ dorsal / - ventral)
    ctx.font = '800 12px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(253, 224, 71, ${da})`;
    ctx.fillText('+', dipX, dipY - L * 0.14);
    ctx.fillStyle = `rgba(56, 232, 255, ${da})`;
    ctx.fillText('−', dipX, dipY + L * 0.15);
    ctx.restore();
  }
  endHeroInspect(ctx, rayInspect);

  // 8. Red Mullet Prey (Mullus barbatus) — swims, 200 Hz tetanic stun-twitch, physical mouth-suction swallow in Ch 4
  if (ep.mulletSwallowed < 0.96) {
    ctx.save();
    const mouthX = rx + 0.22 * L;
    const mouthY = ry + 0.045 * L;
    const swallowPull = ep.mulletSwallowed * ep.mulletSwallowed;
    const drawMx = layout.mulletX + (mouthX - layout.mulletX) * swallowPull;
    const drawMy = layout.mulletY + (mouthY - layout.mulletY) * swallowPull;
    const isShocked = ep.mulletStunned > 0.25 && ep.voltageV > 30;
    const stunJitterX = isShocked ? Math.sin(time * 92) * 3.2 : 0;
    const stunJitterY = isShocked ? Math.cos(time * 84) * 2.4 : 0;

    // Visible mouth-suction inflow streamlines pulling the stunned mullet under the ray's disc in Ch 4
    if (ep.mulletSwallowed > 0.04 && ep.mulletSwallowed < 0.9) {
      const sucA = Math.sin(ep.mulletSwallowed * Math.PI) * 0.55;
      ctx.strokeStyle = `rgba(186, 240, 255, ${sucA.toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = time * 36;
      for (const dy of [-8, 0, 8]) {
        ctx.beginPath();
        ctx.moveTo(drawMx, drawMy + dy);
        ctx.quadraticCurveTo((drawMx + mouthX) * 0.5, (drawMy + mouthY) * 0.5 + dy * 0.4, mouthX, mouthY);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    ctx.globalAlpha = Math.max(0, 1 - swallowPull * 0.96);
    ctx.translate(drawMx + stunJitterX, drawMy + stunJitterY);
    ctx.rotate(ep.mulletStunned * 0.26 + (isShocked ? Math.sin(time * 110) * 0.08 : 0));
    const swallowScale = 1 - swallowPull * 0.48;
    const mScale = L * 0.135 * swallowScale;
    const mTail = isShocked
      ? Math.sin(time * 95) * 0.14
      : Math.sin(time * 7.5) * 0.22 * (1 - ep.mulletStunned * 0.85);

    // Coral-crimson dorsal / silver-rose flank body (facing left toward ray)
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.ellipse(0, 0, mScale, mScale * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.ellipse(0, mScale * 0.08, mScale * 0.88, mScale * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Golden lateral stripe
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-mScale * 0.68, -mScale * 0.02);
    ctx.lineTo(mScale * 0.65, -mScale * 0.02);
    ctx.stroke();

    // Forked caudal tail
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(mScale * 0.86, 0);
    ctx.lineTo(mScale * 1.24, -mScale * 0.3 + mTail * mScale);
    ctx.lineTo(mScale * 1.1, mTail * mScale * 0.4);
    ctx.lineTo(mScale * 1.24, mScale * 0.3 + mTail * mScale);
    ctx.closePath();
    ctx.fill();

    // Twin sand-sifting chin barbels
    const barbelWag = Math.sin(time * 9) * 3 * (1 - ep.mulletStunned);
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-mScale * 0.82, mScale * 0.18);
    ctx.quadraticCurveTo(-mScale * 0.92, mScale * 0.42 + barbelWag, -mScale * 0.78, mScale * 0.52 + barbelWag);
    ctx.stroke();

    // Eye (X-ed/wide when stunned)
    ctx.fillStyle = ep.mulletStunned > 0.5 ? '#fde047' : '#0f172a';
    ctx.beginPath();
    ctx.arc(-mScale * 0.56, -mScale * 0.08, mScale * 0.095, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 9. Ch 4 Mediterranean Rainbow Wrasse Cameo (Coris julis — 2.5D countershaded anatomy)
  if (ep.wrasseActive) {
    ctx.save();
    const wx = w * ep.wrasseX;
    const wy = h * ep.wrasseY;
    const wL = L * 0.24;
    const wag = Math.sin(time * 6.0) * 0.14;
    ctx.translate(wx, wy);
    ctx.scale(ep.wrasseDir < 0 ? 1 : -1, 1);

    // Translucent dorsal & anal fins
    ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.beginPath();
    ctx.moveTo(-wL * 0.18, -wL * 0.13);
    ctx.quadraticCurveTo(wL * 0.08, -wL * 0.23, wL * 0.34, -wL * 0.09);
    ctx.lineTo(wL * 0.3, -wL * 0.06);
    ctx.lineTo(-wL * 0.18, -wL * 0.09);
    ctx.closePath();
    ctx.fill();

    // Articulated flexing caudal fin
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(wL * 0.44, 0);
    ctx.quadraticCurveTo(wL * 0.56, -wL * 0.09 + wag * wL * 0.5, wL * 0.68, -wL * 0.14 + wag * wL);
    ctx.quadraticCurveTo(wL * 0.61, wag * wL * 0.6, wL * 0.68, wL * 0.14 + wag * wL);
    ctx.quadraticCurveTo(wL * 0.56, wL * 0.09 + wag * wL * 0.5, wL * 0.44, 0);
    ctx.closePath();
    ctx.fill();

    // Countershaded fusiform wrasse body (teal-blue dorsum -> turquoise flank -> silver belly)
    const wrasseGrad = rctx.getCachedGradient('ep_electricRay_wrasseGrad', () => {
      const g = ctx.createLinearGradient(0, -0.16, 0, 0.16);
      g.addColorStop(0, '#0c4a6e');
      g.addColorStop(0.45, '#0ea5e9');
      g.addColorStop(0.75, '#7dd3fc');
      g.addColorStop(1, '#e0f2fe');
      return g;
    });
    ctx.save();
    ctx.scale(wL, wL);
    ctx.fillStyle = wrasseGrad;
    ctx.beginPath();
    ctx.moveTo(-0.52, 0.01);
    ctx.quadraticCurveTo(-0.34, -0.15, 0.0, -0.16);
    ctx.quadraticCurveTo(0.28, -0.14, 0.48, -0.03);
    ctx.lineTo(0.48, 0.03);
    ctx.quadraticCurveTo(0.28, 0.14, 0.0, 0.15);
    ctx.quadraticCurveTo(-0.34, 0.14, -0.52, 0.01);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Signature zigzag bright orange lateral band + dark opercular spot
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = Math.max(2.2, wL * 0.055);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-wL * 0.34, -wL * 0.01);
    ctx.lineTo(-wL * 0.16, wL * 0.03);
    ctx.lineTo(wL * 0.02, -wL * 0.03);
    ctx.lineTo(wL * 0.2, wL * 0.02);
    ctx.lineTo(wL * 0.36, -wL * 0.01);
    ctx.stroke();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.beginPath();
    ctx.ellipse(-wL * 0.2, 0.01 * wL, wL * 0.05, wL * 0.032, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pectoral fin
    ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-wL * 0.12, wL * 0.08, wL * 0.09, wL * 0.038, 0.45, 0, Math.PI * 2);
    ctx.fill();

    // Eye with iris ring and specular highlight
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-wL * 0.33, -wL * 0.03, wL * 0.044, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(-wL * 0.33, -wL * 0.03, wL * 0.028, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-wL * 0.34, -wL * 0.038, wL * 0.011, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore(); // end camera zoom wrapper
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'fg',
    preset: 'reefMacro',
    xrayAlpha: xa,
  });

  // Layer 5: Upright Museum-Diagram Organ Pills (Tier 4 card passed as a rect exclusion)
  if (xa > 0.08) {
    const cosP = Math.cos(ep.pitchRad);
    const sinP = Math.sin(ep.pitchRad);
    const toScreen = (lx: number, ly: number) => ({
      x: rx + (lx * cosP - ly * sinP) * L,
      y: ry + (lx * sinP + ly * cosP) * L,
    });
    const lorWorld = toScreen(0.33, -0.01);
    const orgWorld = toScreen(0.14, -0.035 - archLift * 0.55);
    const brainWorld = toScreen(0.215, -0.02 - archLift * 0.48);
    const heartWorld = toScreen(0.065, 0.008);
    const stomWorld = toScreen(-0.045, 0.012);

    const pills: XrayOrganPillInput[] = [
      {
        organ: lorWorld,
        slot: { x: lorWorld.x + 56, y: lorWorld.y - 68 },
        color: '#38e8ff',
        text: `Lorenzini • ${ep.preyBioMicroV.toFixed(1)} µV`,
      },
      {
        organ: orgWorld,
        slot: { x: orgWorld.x - 16, y: orgWorld.y - 102 },
        color: '#fde047',
        text:
          ep.voltageV > 40
            ? `Electric Organs • ${Math.round(ep.voltageV)} V`
            : `Electric Organs • ${Math.round(ep.chargePct)}%`,
      },
      {
        organ: brainWorld,
        slot: { x: brainWorld.x + 62, y: brainWorld.y - 116 },
        color: '#f472b6',
        text: 'Brain • Fatty Insulated',
      },
      {
        organ: heartWorld,
        slot: { x: heartWorld.x - 68, y: heartWorld.y - 66 },
        color: '#ff5c7c',
        text: `♥ ${Math.round(ep.bpm)} bpm • 5 Gill Arches`,
      },
      {
        organ: stomWorld,
        slot: { x: stomWorld.x - 84, y: stomWorld.y + 52 },
        color: '#4ade80',
        text: `Stomach • ${Math.round(ep.stomachFill * 100)}%`,
      },
    ];
    drawXrayOrganPills(ctx, rctx, pills, w, h, xa, { exclusions: [electricRayTelemetryCardRect(w, h)], onHero: true });
  }

  // Subtle radial vignette during 25x Slow-Mo Instant Replay
  if (ep.replayActive && ep.bulletBlend > 0.02) {
    ctx.save();
    const vg = ctx.createRadialGradient(
      w * 0.46,
      h * 0.56,
      Math.min(w, h) * 0.24,
      w * 0.46,
      h * 0.56,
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
  const replayCenterX = Math.min(w * 0.48, w - 180 - 140);
  if (ep.chapter === 2 && ep.ch3Beat === 'rewind') {
    ctx.save();
    ctx.font = '800 11.5px Outfit, Nunito, sans-serif';
    const label = '↺  REWINDING 200 V STRIKE…';
    const pillW = Math.max(210, ctx.measureText(label).width + 28);
    const pillH = 26;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = replayPillTopY(rctx.hudLayout, w, h);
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
    const label = `↺  SLOW-MO REPLAY • 25× SLOWER  (${ep.strikeMs.toFixed(0)} ms)`;
    const pillW = Math.max(280, ctx.measureText(label).width + 38);
    const pillH = 28;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = replayPillTopY(rctx.hudLayout, w, h);
    ctx.fillStyle = 'rgba(6, 20, 38, 0.88)';
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.88)';
    ctx.lineWidth = 1.4;
    rctx.roundRect(ctx, pillX, pillY, pillW, pillH, 14);
    ctx.fill();
    ctx.stroke();

    const pulse = 0.55 + 0.45 * Math.sin(time * 5.2);
    ctx.fillStyle = `rgba(253, 224, 71, ${pulse})`;
    ctx.beginPath();
    ctx.arc(pillX + 16, pillY + pillH * 0.5, 4.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + pillW * 0.5 + 7, pillY + pillH * 0.5 + 0.5);
    ctx.restore();
  }

  // Tier 3 Transient Kinetic Story-Beat Badges (stacked cleanly at y >= 138 under replay pill)
  if (ep.chapter === 2 && ep.ch3Beat === 'real_speed' && storyT >= 48.75 && storyT < 51.45) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      replayCenterX,
      108,
      '1.0× REAL SPEED • 200 V AMBUSH!',
      '#38e8ff',
      w,
      h
    );
  } else if (ep.replayActive && ep.voltageV > 100) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      replayCenterX,
      replayBadgeY(rctx.hudLayout, w, h),
      '200 V • 200 Hz TETANIC VOLLEY',
      '#fde047',
      w,
      h
    );
  } else if (ep.replayActive && ep.nerveWave > 0.2 && ep.strikeU < 0.25) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      replayCenterX,
      replayBadgeY(rctx.hudLayout, w, h),
      'SYNC ELECTRIC LOBE COMMAND',
      '#f472b6',
      w,
      h
    );
  } else if (ep.lorenziniGlow > 0.65 && storyT >= 11 && storyT < 22) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      layout.mulletX,
      layout.mulletY - 58,
      '15 µV PREY HEARTBEAT LOCKED',
      '#38e8ff',
      w,
      h
    );
  }

  // Tier 4 Persistent Right-Edge Bioelectric Oscilloscope Card
  drawElectricRayTelemetryCard(ctx, rctx, ep, time, w, h);
}
