import {
  EpisodeRenderContext,
  beginHeroInspect,
  heroInspectT,
  endHeroInspect,
  drawDottedCalloutLeader,
  drawXrayOrganPills,
  type XrayOrganPillInput,
} from "../../episodesShared.js";
import { aerialScaleBarY, sideCardAlpha } from "../../hudLayout.js";
import { shownCanvasExclusions } from "../../sideCards.js";
import {
  AERIAL_TILT_Y_SCALE,
  computeOrcaSpyCamMix,
  computeOrcaSpyhopSideLayout,
  generateOrganicIcePolygon,
  projectAerialToScreen,
} from "../../../episodes.js";
import {
  computeEpisodeActorDepth,
  drawDorsalCaustics,
  drawEpisodeWaterColumn25d,
  drawIceCeilingCaustics,
} from "../../depth25d.js";
import {
  computeBodyRepulsionOffset,
  computeSplashCrown,
  type RepulsorActor,
  type WaterlineCrossEvent,
} from "../../../episodePhysics.js";
import type {
  EpisodeFeatureId,
  HoveredTarget,
  OrcaWaveWashState,
} from "../../../types.js";
import {
  orcaSceneHash,
  drawAerialOrca,
  drawAerialWeddellSeal,
  drawSideProfileWaveInset,
  tracePolygon,
  drawOrganicAntarcticCoast,
  ORCA_POD_HERO,
  ORCA_SEAL_HERO,
  drawSideProfileOrca,
  drawSideProfileSeal,
} from "./orcaWaveWashActors.js";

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
      exclusions: shownCanvasExclusions(ep, viewportWidth, viewportHeight, sideCardAlpha(xrayAlpha, viewportWidth, viewportHeight) > 0.02),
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
        exclusions: shownCanvasExclusions(ep, viewportWidth, viewportHeight, sideCardAlpha(xrayAlpha, viewportWidth, viewportHeight) > 0.02),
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
    const scaleBarY = aerialScaleBarY(rctx.hudLayout, viewportWidth, viewportHeight);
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

