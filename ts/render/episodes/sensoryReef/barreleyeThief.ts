import {
  EpisodeRenderContext,
  barreleyeLensGeometry,
  beginHeroInspect,
  endHeroInspect,
  heroInspectFor,
  tiltedLabelRects,
} from "../../episodesShared.js";
import { applyHeroInspect } from "../../../data.js";
import {
  computeEpisodeActorDepth,
  createBioCloudParticles,
  drawBioBloomLayer,
} from "../../depth25d.js";
import {
  computeBodyRepulsionOffset,
  type RepulsorActor,
} from "../../../episodePhysics.js";
import type {
  BarreleyeState,
  HoveredTarget,
} from "../../../types.js";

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

    // Eye pitch ° removed: already shown in left card (per text-labels §4 Group A). Keep fixed filter label.
    const pitchLabel = '475nm FILTER';
    ctx.strokeText(pitchLabel, 18, pitchLabelY);
    ctx.fillStyle = '#a7f3d0';
    ctx.fillText(pitchLabel, 18, pitchLabelY);

    // Badges and pop-ups keep clear of both labels where they appear on screen (tilted with the fish, zoomed).
    const cos = Math.cos(ep.bodyPitchRad);
    const sin = Math.sin(ep.bodyPitchRad);
    for (const [text, baseY] of [['FLUID SHIELD DOME', domeLabelY], [pitchLabel, pitchLabelY]] as const) {
      const lx = 18 * fishScale;
      const ly = (baseY - 4 * inv) * fishScale;
      const mid = applyHeroInspect(heroInspectFor(rctx), fishSx + lx * cos - ly * sin, fishSy + lx * sin + ly * cos);
      const textW = (ctx.measureText(text).width / inv) * fishScale;
      for (const rect of tiltedLabelRects(mid.x, mid.y, textW, 13 * fishScale, ep.bodyPitchRad)) {
        rctx.recordXrayPillRect?.(rect);
      }
    }
    ctx.restore();
  }

  ctx.restore();
  endHeroInspect(ctx, barreleyeInspect);

  // 5. X-Ray Circular "Through the Emerald Lens" Split PiP Inset (top left on upright phones, else right below the Mini-Globe)
  if (xrayAlpha > 0.05) {
    const { cx, cy, r, upright, rect } = barreleyeLensGeometry(viewportWidth, viewportHeight);

    ctx.save();
    // The PiP inset steps aside while the hero is under the 2× X-Ray Inspect Zoom.
    const lensAlpha = xrayAlpha * (1 - (rctx.heroInspect?.t ?? 0));
    ctx.globalAlpha *= lensAlpha;
    // Badges and pop-ups keep clear of the inset while it shows.
    if (lensAlpha > 0.1) rctx.recordXrayPillRect?.(rect);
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

    // The picture is drawn for a 74 px disc and scaled to this one; the text below keeps its size.
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(r / 74, r / 74);
    ctx.translate(-cx, -cy);

    // Left half: Raw 475 nm blue glare (low contrast)
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(cx - 74, cy - 74, 74, 148);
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
    ctx.fillRect(cx, cy - 74, 74, 148);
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
    ctx.restore();

    // Split divider & labels
    ctx.strokeStyle = 'rgba(240, 247, 255, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();

    ctx.font = '700 11.5px "Outfit", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText('475nm', cx - (upright ? 41 : 47), cy + (upright ? 37 : 52));
    ctx.fillStyle = '#a7f3d0';
    ctx.fillText('FILTER', cx + (upright ? 4 : 10), cy + (upright ? 37 : 52));
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#f0faff';
    ctx.font = '700 12px "Outfit", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    if (upright) {
      ctx.fillText('THROUGH THE', cx, cy + r + 17);
      ctx.fillText('EMERALD LENS', cx, cy + r + 31);
    } else {
      ctx.fillText('THROUGH THE EMERALD LENS', cx, cy + r + 18);
    }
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
