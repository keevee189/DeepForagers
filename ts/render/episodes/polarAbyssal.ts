import {
  EpisodeRenderContext,
  beginHeroInspect,
  heroInspectFor,
  endHeroInspect,
  drawDottedCalloutLeader,
} from "../episodesShared.js";
import {
  computeHaloclineWaveOffsetPx,
} from "../../episodes.js";
import {
  computeEpisodeActorDepth,
  createBioCloudParticles,
  drawBioBloomLayer,
  drawDorsalCaustics,
  drawThermalPlume3D,
} from "../depth25d.js";
import {
  computeBodyRepulsionOffset,
  computeBurstPlumePuffs,
  computeTurbulentPlumePuffs,
  computeWakeTrailPoints,
  type RepulsorActor,
} from "../../episodePhysics.js";
import type {
  BrineEelAgent,
  BrinePoolState,
  BrinePredatorAgent,
  BrinicleState,
  DvmState,
  HoveredTarget,
  HydrothermalState,
  WhaleFallState,
} from "../../types.js";



/** Renders a sleek caring Sperm Whale pod companion flanking the elder whale. */
function drawPodCompanion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  t: number,
  alpha: number,
  tilt = 0
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);

  const flukeWave = Math.sin(t * 2.8) * 6;
  const grad = ctx.createLinearGradient(-95, -24, 95, 20);
  grad.addColorStop(0, '#334155');
  grad.addColorStop(0.5, '#475569');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(92, -3);
  ctx.quadraticCurveTo(91, -24, 58, -24);
  ctx.quadraticCurveTo(14, -22, -26, -15);
  ctx.quadraticCurveTo(-34, -19, -42, -14);
  ctx.quadraticCurveTo(-68, -9, -90, flukeWave * 0.4 - 2);
  ctx.lineTo(-104, flukeWave - 13);
  ctx.lineTo(-95, flukeWave);
  ctx.lineTo(-104, flukeWave + 13);
  ctx.lineTo(-90, flukeWave * 0.4 + 4);
  ctx.quadraticCurveTo(-52, 13, 12, 16);
  ctx.quadraticCurveTo(48, 16, 62, 8);
  ctx.quadraticCurveTo(80, 7, 92, -3);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(224, 248, 255, 0.24)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(76, -21);
  ctx.quadraticCurveTo(28, -24, -22, -16);
  ctx.stroke();

  ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.beginPath();
  ctx.ellipse(24, -12, 44, 6.5, -0.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 1;
  for (const cx of [-8, 8, 24, 40]) {
    ctx.beginPath();
    ctx.moveTo(cx, -12);
    ctx.quadraticCurveTo(cx - 2, -2, cx + 1, 7);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(86, 4);
  ctx.quadraticCurveTo(68, 9, 50, 7);
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(25, 9);
  ctx.quadraticCurveTo(10, 23, -2, 19);
  ctx.quadraticCurveTo(6, 12, 17, 7);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(58, -3, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(58.5, -3, 1.0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}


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


/** Renders Episode 2: 2,400m volcanic Black Smoker chimneys, buoyant sulfide plumes & golden chemosynthesis motes. */
export function drawHydrothermalEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: HydrothermalState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number
): void {
  const baseScreenX = ep.anchorX - cameraX;
  const floorY = rctx.depthToY(ep.seafloorDepth, cameraDepth, pxPerMeter);

  ctx.save();

  const hotCoreRepulsors: RepulsorActor[] = [];
  for (let cIdx = 0; cIdx < ep.chimneys.length; cIdx++) {
    const ch = ep.chimneys[cIdx];
    const cx = baseScreenX + ch.dx;
    const topY = floorY - ch.heightPx;
    const halfBase = ch.baseWidthPx * 0.5;
    const halfTop = halfBase * 0.42;
    hotCoreRepulsors.push({ x: cx, y: topY - 34, rx: 38, ry: 52, strength: 34, z: 0 });

    // 2.5D depth-sorted turbulent rising plume with thermal orifice glow (not bio bloom)
    const plumePuffs = computeTurbulentPlumePuffs(
      (st) => ({
        x: cx + Math.sin(st * 3.4 + cIdx) * 4,
        y: topY - 4,
        vx: Math.sin(st * 1.7 + cIdx) * 14,
        vy: -ep.plumeHeightPx * 0.36,
        baseRadius: 11,
        intensity: ch.isPrimary ? 0.66 : 0.48,
      }),
      time + cIdx * 0.7,
      14,
      16,
      2.8
    );
    drawThermalPlume3D(ctx, plumePuffs, {
      cx,
      topY,
      halfTop,
      time,
      seedIndex: cIdx,
      xrayAlpha: 0,
    });

    // Subtle Yeti-crab flank jostle micro-silt puffs along warm ~20°C chimney base
    const flankSilt = computeTurbulentPlumePuffs(
      (st) => ({
        x: cx + (Math.sin(st * 5 + cIdx) > 0 ? 1 : -1) * halfBase * 0.75,
        y: floorY - 6,
        vx: Math.cos(st * 3 + cIdx) * 10,
        vy: -7,
        baseRadius: 5,
        intensity: 0.34,
      }),
      time + cIdx,
      6,
      8,
      1.8
    );
    for (const sp of flankSilt) {
      ctx.fillStyle = `rgba(180, 165, 146, ${(0.28 * sp.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(cx, topY);
    const chGrad = rctx.getCachedGradient(`hydro_chimney_${Math.round(ch.heightPx)}`, () => {
      const g = ctx.createLinearGradient(0, 0, 0, ch.heightPx + 12);
      g.addColorStop(0, '#57534e');
      g.addColorStop(0.5, '#332f3a');
      g.addColorStop(1, '#1c1923');
      return g;
    });
    ctx.fillStyle = chGrad;
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-halfBase * 1.08, ch.heightPx + 24);
    ctx.lineTo(-halfBase * 0.78, ch.heightPx * 0.48);
    ctx.lineTo(-halfTop, 0);
    ctx.lineTo(halfTop, 0);
    ctx.lineTo(halfBase * 0.76, ch.heightPx * 0.44);
    ctx.lineTo(halfBase * 1.08, ch.heightPx + 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (ep.bacteriaIntensity > 0.1) {
    const moteAlpha = 0.55 * ep.bacteriaIntensity;
    for (let m = 0; m < 18; m++) {
      const depth = computeEpisodeActorDepth('hydrothermal', m, 8, 'support');
      let mx = baseScreenX + Math.sin(m * 1.9 + time * 0.7) * 145 * depth.scale;
      let my = floorY - 12 - ((m * 17 + time * 14) % 92);
      // Depth-gated thermal-plume repulsion curves motes around superheated 380°C cores
      const rep = computeBodyRepulsionOffset(mx, my, hotCoreRepulsors, 1.0, depth.z);
      mx += rep.dx;
      my += rep.dy;
      ctx.fillStyle = `rgba(251, 191, 36, ${(moteAlpha * depth.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, (1.8 + (m % 3) * 0.6) * depth.scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (hoveredTarget?.kind === 'episode_feature' && hoveredTarget.featureId === 'black_smoker') {
    ctx.strokeStyle = 'rgba(91, 245, 200, 0.88)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(baseScreenX, floorY - 72, 54, 86, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const badgeText = `${ep.orificeTempC}°C • ${ep.pressureAtm} atm (No Boil!)`;
  ctx.font = '700 13px "Outfit", "Plus Jakarta Sans", sans-serif';
  const boxW = ctx.measureText(badgeText).width + 26;
  const viewW = rctx.hudLayout?.viewportW ?? (ctx.canvas.clientWidth || 1280);
  const viewH = rctx.hudLayout?.viewportH ?? (ctx.canvas.clientHeight || 800);
  const topInset = rctx.hudLayout?.topInset ?? 96;
  const bottomInset = rctx.hudLayout?.bottomInset ?? (viewW > 768 ? 190 : 380);
  const boxX = Math.max(14, Math.min(viewW - boxW - 14, baseScreenX + 178));
  const boxY = Math.max(topInset + 22, Math.min(viewH - bottomInset - 22, floorY - 216));
  const targetX = baseScreenX + 10;
  const leaderStartX = boxX + boxW < targetX ? boxX + boxW : boxX > targetX ? boxX : boxX + boxW * 0.5;
  drawDottedCalloutLeader(
    ctx,
    leaderStartX,
    boxY,
    targetX,
    floorY - 124,
    'rgba(245, 158, 11, 0.82)',
    '#fbbf24'
  );
  ctx.fillStyle = 'rgba(14, 10, 22, 0.94)';
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
  ctx.lineWidth = 1.5;
  rctx.roundRect(ctx, boxX, boxY - 16, boxW, 32, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.textAlign = 'left';
  ctx.fillText(badgeText, boxX + 13, boxY + 4.5);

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

  // Subtle educational micro-label when predators are visibly snoozing at midnight
  if (sf > 0.55) {
    const labelY = Math.max(30, surfaceY - 44);
    ctx.font = '700 12px "Outfit", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = `rgba(238, 242, 255, ${(0.92 * sf).toFixed(2)})`;
    ctx.textAlign = 'center';
    ctx.fillText('💤 Surface Hunters Snoozing (Penguins, Leopard Seal & Pillar-Sleeping Whales)', anchorSx, labelY);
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
  viewportWidth: number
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

    // Crisp floating callout parked safely above the acoustic reflection with dotted leader
    const echoLabel = '📡 PHANTOM SEAFLOOR ECHO • 100% LIVING SWIM BLADDERS';
    ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif';
    const lw = ctx.measureText(echoLabel).width + 18;
    const lx = Math.max(lw * 0.5 + 14, Math.min(viewportWidth - lw * 0.5 - 14, echoCenterX + 56));
    const ly = Math.max(80, isolumeY - halfBandPx - 68);
    ctx.globalAlpha = Math.min(1, echoA * 1.4);
    drawDottedCalloutLeader(
      ctx,
      lx,
      ly + 12,
      echoCenterX,
      isolumeY - halfBandPx + 6,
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

  // 7. Compact Isolume & Time-of-Day Scientific Pill parked well below the DSL with dotted leader
  const badgeText = `🌌 ${ep.timeOfDayLabel} • Isolume ${Math.round(ep.isolumeDepthM)} m • Counter-Illum ${Math.round(ep.counterIllumAlpha * 100)}%`;
  ctx.font = '700 13px "Outfit", "Plus Jakarta Sans", sans-serif';
  const boxW = ctx.measureText(badgeText).width + 26;
  const boxX = Math.max(18, Math.min(viewportWidth - boxW - 18, anchorSx - boxW * 0.5));
  const badgeY = Math.max(92, isolumeY + halfBandPx + 84);
  drawDottedCalloutLeader(
    ctx,
    boxX + boxW * 0.5,
    badgeY - 16,
    anchorSx,
    isolumeY + halfBandPx - 4,
    'rgba(129, 140, 248, 0.82)',
    '#818cf8'
  );
  ctx.fillStyle = 'rgba(7, 11, 30, 0.94)';
  ctx.strokeStyle = 'rgba(129, 140, 248, 0.86)';
  ctx.lineWidth = 1.5;
  rctx.roundRect(ctx, boxX, badgeY - 16, boxW, 32, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f1f5ff';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, boxX + boxW * 0.5, badgeY + 4.5);

  ctx.restore();
}


/** Draws an articulated multi-segment Cutthroat Eel (Synaphobranchus) with calm patrol or toxic spasm coil kinematics. */
function drawCutthroatEel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  eel: BrineEelAgent,
  xrayAlpha: number,
  time: number
): void {
  const segCount = 12;
  const segLen = 5.6 * eel.lengthScale;
  const spasm = eel.phase === 'spasm' ? 1 : eel.shockLevel * 0.45;
  const dirX = Math.cos(eel.headingRad);
  const dirY = Math.sin(eel.headingRad);
  const perpX = -dirY;
  const perpY = dirX;

  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < segCount; i++) {
    const frac = i / (segCount - 1);
    const waveAmp = (2.2 + frac * 6.4) * (1 + spasm * 2.1);
    const waveFreq = 0.72 + spasm * 0.65;
    const wave = Math.sin(eel.swimPhase - i * waveFreq) * waveAmp;
    const coilOffset = spasm > 0.5 ? Math.cos(eel.swimPhase * 0.8 + i * 0.9) * 5.2 * frac : 0;
    const distBack = i * segLen * (1 - spasm * 0.24);
    pts.push({
      x: x - dirX * distBack + perpX * (wave + coilOffset),
      y: y - dirY * distBack + perpY * (wave + coilOffset),
    });
  }

  ctx.save();
  // Soft toxic brine mist puff around a spasming eel
  if (spasm > 0.35) {
    const puffGrad = ctx.createRadialGradient(x, y, 4, x, y, 36 + spasm * 18);
    puffGrad.addColorStop(0, `rgba(163, 230, 53, ${0.22 * spasm})`);
    puffGrad.addColorStop(0.55, `rgba(16, 185, 129, ${0.14 * spasm})`);
    puffGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = puffGrad;
    ctx.beginPath();
    ctx.arc(x, y, 36 + spasm * 18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Translucent dorsal/anal fin ribbon
  ctx.beginPath();
  ctx.moveTo(pts[1]!.x, pts[1]!.y);
  for (let i = 2; i < pts.length; i++) {
    ctx.lineTo(pts[i]!.x, pts[i]!.y);
  }
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 10.5 * eel.lengthScale;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Tapered main eel body
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i]!;
    const p1 = pts[i + 1]!;
    const taper = 1 - (i / (pts.length - 1)) * 0.78;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.strokeStyle = i < 3 ? '#57534e' : '#78716c';
    ctx.lineWidth = 7.2 * eel.lengthScale * taper;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Pale lateral sheen
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length - 2; i++) {
    ctx.lineTo(pts[i]!.x, pts[i]!.y);
  }
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Head snout & eye
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(eel.headingRad);
  ctx.fillStyle = '#44403c';
  ctx.beginPath();
  ctx.ellipse(2.5, 0, 7.2 * eel.lengthScale, 3.8 * eel.lengthScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(5.2 * eel.lengthScale, -1.2, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(5.6 * eel.lengthScale, -1.2, 0.85, 0, Math.PI * 2);
  ctx.fill();

  // X-Ray Gill Arch Osmotic / Anoxic Shock Overlay
  if (xrayAlpha > 0.04) {
    const isShocked = eel.shockLevel > 0.25;
    const pulse = 0.65 + 0.35 * Math.sin(time * (isShocked ? 14 : 4));
    ctx.strokeStyle = isShocked
      ? `rgba(248, 113, 113, ${xrayAlpha * pulse})`
      : `rgba(56, 189, 248, ${xrayAlpha * 0.85})`;
    ctx.lineWidth = 1.6;
    for (let g = 0; g < 3; g++) {
      ctx.beginPath();
      ctx.arc(-1.8 - g * 2.4, 0, 2.6, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
    }
    if (isShocked) {
      ctx.font = '700 12px "Outfit", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = `rgba(10, 14, 26, ${xrayAlpha * 0.9})`;
      ctx.lineWidth = 3.5;
      ctx.strokeText('OSMOTIC SHOCK!', 0, -18);
      ctx.fillStyle = `rgba(254, 202, 202, ${xrayAlpha})`;
      ctx.fillText('OSMOTIC SHOCK!', 0, -18);
    }
  }
  ctx.restore();
  ctx.restore();
}


/**
 * Renders Episode 7: Abyssal Brine Pool ("The Underwater Lake") at 1,800 m (181 atm):
 * - Terraced abyssal caldera & rocky rim banks
 * - Crisp two-liquid halocline frontier with slow reduced-gravity internal waves & inverted mirror reflection
 * - White Beggiatoa microbial mats, Bathymodiolus methane mussel beds, rim-grazing Munidopsis squat lobsters,
 *   Alvinocaris cold-seep shrimp, and rising CH₄ seep bubble streams
 * - Halocline-bouncing carcasses/detritus, articulated Cutthroat Eels, and live X-Ray stratification overlays.
 */
export function drawBrinePoolEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: BrinePoolState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number,
  viewportWidth: number,
  viewportHeight: number,
  xrayAlpha: number
): void {
  const centerX = ep.anchorX - cameraX;
  const haloclineY = rctx.depthToY(ep.haloclineDepthM, cameraDepth, pxPerMeter);
  const floorY = rctx.depthToY(ep.seafloorDepth, cameraDepth, pxPerMeter);
  const halfW = ep.poolHalfWidthPx;
  const leftShoreX = centerX - halfW;
  const rightShoreX = centerX + halfW;
  const basinBottomY = Math.max(floorY + 64, viewportHeight + 30);

  ctx.save();

  // 1. Subtle abyssal cold-seep ambient glow radiating from the brine caldera
  rctx.drawGlowSprite(ctx, centerX, haloclineY + 18, halfW * 1.15, 115, 'brine_caldera', 16, 185, 129, 0.16);
  rctx.drawGlowSprite(ctx, centerX, haloclineY + 46, halfW * 0.85, 70, 'brine_warmth', 217, 119, 6, 0.11);

  // 2. Sample reduced-gravity internal wave points + local eel plunge/recoil internal-wave ripple packets
  const waveSamples = 44;
  const wavePts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= waveSamples; i++) {
    const frac = i / waveSamples;
    const dx = -halfW + frac * halfW * 2;
    let dy = computeHaloclineWaveOffsetPx(dx, ep.wavePhase, ep.waveDisturbance, halfW);
    for (const eel of ep.eels) {
      const distD = Math.abs(eel.depthM - ep.haloclineDepthM);
      if (distD < 4.5) {
        const distX = dx - eel.x;
        const env = (1 - distD / 4.5) * Math.exp(-((distX * distX) / (46 * 46)));
        dy += env * (4.5 + eel.shockLevel * 5.5) * Math.cos(distX * 0.16 - time * 9.5);
      }
    }
    wavePts.push({ x: centerX + dx, y: haloclineY + dy });
  }

  // 3. Dense Hypersaline Anoxic Brine Body (165 PSU, 12°C, 1,137 kg/m³, 0% O₂)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(wavePts[0]!.x, wavePts[0]!.y);
  for (let i = 1; i < wavePts.length; i++) {
    ctx.lineTo(wavePts[i]!.x, wavePts[i]!.y);
  }
  ctx.lineTo(rightShoreX + 28, basinBottomY);
  ctx.lineTo(leftShoreX - 28, basinBottomY);
  ctx.closePath();

  const brineGrad = ctx.createLinearGradient(0, haloclineY - 4, 0, Math.min(basinBottomY, haloclineY + 185));
  brineGrad.addColorStop(0, 'rgba(13, 66, 62, 0.90)');
  brineGrad.addColorStop(0.28, 'rgba(15, 52, 46, 0.95)');
  brineGrad.addColorStop(0.72, 'rgba(26, 44, 28, 0.98)');
  brineGrad.addColorStop(1, 'rgba(18, 26, 16, 0.99)');
  ctx.fillStyle = brineGrad;
  ctx.fill();

  // Clip inside the brine body for mirror reflections, pickled shells, salt motes & extremophiles
  ctx.clip();

  // 3a. Inverted Mirror Reflection of shoreline mussel glow & overhead eels
  const mirrorGrad = ctx.createLinearGradient(0, haloclineY, 0, haloclineY + 46);
  mirrorGrad.addColorStop(0, 'rgba(110, 231, 183, 0.24)');
  mirrorGrad.addColorStop(0.45, 'rgba(52, 211, 153, 0.08)');
  mirrorGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = mirrorGrad;
  ctx.fillRect(leftShoreX, haloclineY - 8, halfW * 2, 54);

  for (const eel of ep.eels) {
    if (eel.depthM < ep.haloclineDepthM && ep.haloclineDepthM - eel.depthM < 8) {
      const ex = centerX + eel.x;
      const ey = rctx.depthToY(eel.depthM, cameraDepth, pxPerMeter);
      const distAbove = haloclineY - ey;
      const mirrorY = haloclineY + distAbove * 0.55;
      ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.beginPath();
      ctx.ellipse(ex, mirrorY, 24, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3b. Suspended hypersaline salt-shimmer motes & X-Ray halophilic archaea (2.5D depth-layered)
  for (let i = 0; i < 34; i++) {
    const depth = computeEpisodeActorDepth('brine_pool', i, 8, 'background');
    const mx = leftShoreX + 18 + ((i * 73 + time * (4 + (i % 3)) * depth.scale) % Math.max(40, halfW * 2 - 36));
    const my = haloclineY + 14 + ((i * 37) % Math.max(24, Math.min(130, floorY - haloclineY + 12)));
    const shimmer = (0.22 + 0.2 * Math.sin(time * 2.1 + i)) * depth.alpha;
    ctx.fillStyle =
      xrayAlpha > 0.25 && i % 3 === 0
        ? `rgba(251, 191, 36, ${(0.35 + xrayAlpha * 0.45) * depth.alpha})`
        : `rgba(167, 243, 208, ${shimmer})`;
    ctx.beginPath();
    ctx.arc(mx, my, (xrayAlpha > 0.25 && i % 3 === 0 ? 2.1 : 1.3) * depth.scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3c. Preserved / pickled shells resting eerily intact along the anoxic submerged banks (2.5D depth-hazed)
  const pickledOffsets = [-halfW + 34, -halfW + 74, halfW - 38, halfW - 82];
  for (let i = 0; i < pickledOffsets.length; i++) {
    const depth = computeEpisodeActorDepth('brine_pool', 100 + i, 12, 'background');
    const px = centerX + pickledOffsets[i]!;
    const py = haloclineY + 28 + (i % 2) * 18;
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(depth.scale, depth.scale);
    ctx.rotate((i % 2 === 0 ? 1 : -1) * 0.28);
    ctx.fillStyle = `rgba(214, 211, 209, ${(0.52 * depth.alpha).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(163, 230, 53, ${(0.25 * depth.alpha).toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  // 2× X-Ray Inspect Zoom: every eel shows the same X-Ray, so the eel the user inspected is magnified.
  const inspectXf = heroInspectFor(rctx);
  let inspectEel: BrineEelAgent | null = null;
  if (inspectXf) {
    let best = Infinity;
    for (const eel of ep.eels) {
      const d = Math.hypot(centerX + eel.x - inspectXf.px, rctx.depthToY(eel.depthM, cameraDepth, pxPerMeter) - inspectXf.py);
      if (d < best) {
        best = d;
        inspectEel = eel;
      }
    }
  }
  // Precompute eel screen positions once to avoid N^2 allocations inside drawEel
  const eelCoords = ep.eels.map((e) => ({
    eel: e,
    x: centerX + e.x,
    y: rctx.depthToY(e.depthM, cameraDepth, pxPerMeter),
  }));
  const drawEel = (eel: BrineEelAgent): void => {
    const self = eelCoords.find((c) => c.eel === eel);
    let ex = self ? self.x : centerX + eel.x;
    let ey = self ? self.y : rctx.depthToY(eel.depthM, cameraDepth, pxPerMeter);
    // Soft eel-to-eel spacing so patrolling eels never overlap
    for (let i = 0; i < eelCoords.length; i++) {
      const other = eelCoords[i]!;
      if (other.eel === eel) continue;
      const rep = computeBodyRepulsionOffset(ex, ey, [{ x: other.x, y: other.y, rx: 34, ry: 16, strength: 18 }], 1.0);
      ex += rep.dx;
      ey += rep.dy;
    }
    const eelInspect = eel === inspectEel && beginHeroInspect(ctx, rctx);
    drawCutthroatEel(ctx, ex, ey, eel, xrayAlpha, time);
    endHeroInspect(ctx, eelInspect);
  };

  // 3d. Submerged Cutthroat Eels (rendered inside brine clip if below halocline)
  for (const eel of ep.eels) {
    if (eel.depthM > ep.haloclineDepthM - 0.2) drawEel(eel);
  }
  ctx.restore();

  // 4. Terraced Abyssal Seafloor & Carbonate Rim Banks (Left & Right Shores)
  const drawBank = (side: -1 | 1): void => {
    const shoreX = side < 0 ? leftShoreX : rightShoreX;
    const outerX = side < 0 ? Math.min(-40, shoreX - 420) : Math.max(viewportWidth + 40, shoreX + 420);

    const bankGrad = ctx.createLinearGradient(0, haloclineY - 64, 0, basinBottomY);
    bankGrad.addColorStop(0, '#1e293b');
    bankGrad.addColorStop(0.35, '#131d2a');
    bankGrad.addColorStop(1, '#090e16');

    ctx.fillStyle = bankGrad;
    ctx.beginPath();
    ctx.moveTo(outerX, basinBottomY);
    ctx.lineTo(outerX, haloclineY - 38);
    ctx.quadraticCurveTo(shoreX + side * 140, haloclineY - 52, shoreX + side * 64, haloclineY - 24);
    ctx.quadraticCurveTo(shoreX + side * 20, haloclineY - 12, shoreX - side * 8, haloclineY + 8);
    ctx.lineTo(shoreX - side * 48, basinBottomY);
    ctx.closePath();
    ctx.fill();

    // Mineral salt-crust rim highlight
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.26)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(outerX, haloclineY - 38);
    ctx.quadraticCurveTo(shoreX + side * 140, haloclineY - 52, shoreX + side * 64, haloclineY - 24);
    ctx.quadraticCurveTo(shoreX + side * 20, haloclineY - 12, shoreX - side * 8, haloclineY + 8);
    ctx.stroke();

    // 4a. White Filamentous Beggiatoa Bacterial Mats right at the two-liquid frontier!
    ctx.save();
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.58)';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(shoreX + side * 4, haloclineY - 2);
    ctx.quadraticCurveTo(shoreX + side * 24, haloclineY - 11, shoreX + side * 46, haloclineY - 16);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(209, 250, 229, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();

    // 4b. Dense Bathymodiolus Methane Mussel Reef (packed millimeters above the toxic shore!)
    const musselCount = 15;
    for (let i = 0; i < musselCount; i++) {
      const dist = 12 + i * 10.5;
      const row = i % 2;
      const mx = shoreX + side * (dist + row * 4);
      const slopeRise = Math.min(34, dist * 0.26) + row * 4.5;
      const my = haloclineY - 6 - slopeRise;
      const angle = side * (-0.38 + (i % 3) * 0.14);

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(angle);
      ctx.fillStyle = i % 3 === 0 ? '#92400e' : '#b45309';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8.2, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();

      const symAlpha = Math.max(ep.musselSymbiosisGlow * 0.45, xrayAlpha * 0.85);
      if (symAlpha > 0.12) {
        ctx.fillStyle = `rgba(52, 211, 153, ${symAlpha * (0.65 + 0.35 * Math.sin(time * 2.5 + i))})`;
        ctx.beginPath();
        ctx.ellipse(side * 2.2, -0.5, 3.6, 1.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 4c. Translucent White Cold-Seep Shrimp (Alvinocaris) darting over the mussel reef
    for (let s = 0; s < 3; s++) {
      const sx = shoreX + side * (36 + s * 36) + Math.sin(time * 2.2 + s * 2.1 + side) * 14;
      const sy = haloclineY - 24 - s * 8 + Math.cos(time * 3.1 + s) * 4.5;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.fillStyle = 'rgba(241, 245, 249, 0.78)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.8, 1.8, side * -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(side * -4, 0);
      ctx.lineTo(side * -10, -2.5);
      ctx.stroke();
      ctx.restore();
    }
  };
  drawBank(-1);
  drawBank(1);

  // 5. Crisp Luminous Two-Liquid Halocline Meniscus Line (The Frontier!)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(wavePts[0]!.x, wavePts[0]!.y);
  for (let i = 1; i < wavePts.length; i++) {
    ctx.lineTo(wavePts[i]!.x, wavePts[i]!.y);
  }
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.32)';
  ctx.lineWidth = 7.5;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(167, 243, 208, 0.88)';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(236, 253, 245, 0.92)';
  ctx.lineWidth = 1.2;
  for (let i = 3; i < wavePts.length - 3; i += 7) {
    const p0 = wavePts[i]!;
    const p1 = wavePts[i + 2]!;
    if (p0.y < haloclineY) {
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y - 0.5);
      ctx.lineTo(p1.x, p1.y - 0.5);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 6. Buoyancy-Bouncing Floaters (Crab Carcass, Detritus, Shell) + Impact Ripple Rings
  for (const f of ep.floaters) {
    if (!f.active) continue;
    const fx = centerX + f.x;
    const fy = rctx.depthToY(f.depthM, cameraDepth, pxPerMeter);

    if (f.ripplePulse > 0.02) {
      const rRx = 14 + (1 - f.ripplePulse) * 68;
      const rRy = 3.2 + (1 - f.ripplePulse) * 8.5;
      ctx.save();
      // Carcass bounce brine-rim silt puffs
      const bouncePuffs = computeBurstPlumePuffs(fx, haloclineY + 2, 0, (1 - f.ripplePulse) * 1.4, 6, 32, 1.6, 5);
      for (const p of bouncePuffs) {
        ctx.fillStyle = `rgba(167, 243, 208, ${(0.28 * p.alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.radius * 1.2, p.radius * 0.65, p.rotation, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = `rgba(167, 243, 208, ${f.ripplePulse * 0.78})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(fx, haloclineY, rRx, rRy, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(f.tiltRad);
    if (f.kind === 'crab_carcass') {
      ctx.fillStyle = '#e7d3c3';
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9a7b67';
      ctx.lineWidth = 1.4;
      for (const s of [-1, 1]) {
        for (let l = -1; l <= 1; l++) {
          ctx.beginPath();
          ctx.moveTo(s * 8, l * 2.4);
          ctx.lineTo(s * 14, l * 3.6 + 2);
          ctx.stroke();
        }
      }
    } else if (f.kind === 'pickled_shell') {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8.5, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#d6d3d1';
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 7. Rim-Grazing Squat Lobsters / Crabs (Munidopsis) — rim-anchored & stepping back from lapping brine waves
  for (const crab of ep.rimCrabs) {
    const localWaveDy = computeHaloclineWaveOffsetPx(crab.side * halfW, ep.wavePhase, ep.waveDisturbance, halfW);
    const lapRecoil = Math.max(0, -localWaveDy) * 1.8;
    const cx = centerX + crab.x + crab.side * lapRecoil;
    const rawCy = rctx.depthToY(crab.depthM, cameraDepth, pxPerMeter);
    const cy = Math.min(rawCy, haloclineY + localWaveDy - 12);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#fde6d2';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.2, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fdba74';
    ctx.lineWidth = 1.2;
    for (let leg = -1; leg <= 1; leg++) {
      const step = Math.sin(crab.walkPhase + leg * 1.4) * 2.0;
      ctx.beginPath();
      ctx.moveTo(leg * 3.2, 2.5);
      ctx.lineTo(leg * 5.2 + step, 7.2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(254, 215, 170, 0.72)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-crab.side * 6, -1.5);
    ctx.quadraticCurveTo(-crab.side * 14, -7, -crab.side * 20, -4 + Math.sin(time * 3 + crab.id) * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 8. Rising CH₄ Methane Seep Bubble Streams
  for (const b of ep.methaneBubbles) {
    const bx = centerX + b.x;
    const by = rctx.depthToY(b.depthM, cameraDepth, pxPerMeter);
    ctx.save();
    ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.arc(bx, by, b.radiusPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(bx - b.radiusPx * 0.3, by - b.radiusPx * 0.3, b.radiusPx * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 9. Cutthroat Eels swimming above the halocline frontier
  for (const eel of ep.eels) {
    if (eel.depthM <= ep.haloclineDepthM - 0.2) drawEel(eel);
  }

  // 9.5 Visiting Abyssal "Big Boys" (Sixgill/Sleeper Shark & "Head-Foot" Deep-Sea Squid)
  const drawPredator = (pred: BrinePredatorAgent): void => {
    // Draw lingering squid startle ink puff even after squid rockets offscreen
    if (pred.kind === 'squid' && pred.inkPuffAlpha > 0.03) {
      const ix = centerX + pred.inkPuffX;
      const iy = rctx.depthToY(pred.inkPuffDepthM, cameraDepth, pxPerMeter);
      const r = 14 + (1 - pred.inkPuffAlpha) * 44;
      const inkGrad = ctx.createRadialGradient(ix, iy, 3, ix, iy, r);
      inkGrad.addColorStop(0, `rgba(49, 46, 129, ${pred.inkPuffAlpha * 0.65})`);
      inkGrad.addColorStop(0.6, `rgba(15, 23, 42, ${pred.inkPuffAlpha * 0.42})`);
      inkGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = inkGrad;
      ctx.beginPath();
      ctx.arc(ix, iy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!pred.active) return;

    const px = centerX + pred.x;
    const py = rctx.depthToY(pred.depthM, cameraDepth, pxPerMeter);
    const facingLeft = Math.cos(pred.headingRad) < 0;

    ctx.save();
    ctx.translate(px, py);

    if (pred.kind === 'shark') {
      // Sleek Deep-Sea Sixgill / Sleeper Shark patrolling above the frontier
      const tailWag = Math.sin(pred.swimPhase) * (pred.shockFlash > 0.2 ? 12 : 6);
      ctx.save();
      ctx.rotate(pred.headingRad);
      if (facingLeft) ctx.scale(1, -1);

      // Pectoral & dorsal fins
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(4, 5);
      ctx.quadraticCurveTo(-8, 22, -22, 16);
      ctx.lineTo(-10, 6);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-20, -6);
      ctx.lineTo(-30, -16);
      ctx.lineTo(-36, -5);
      ctx.closePath();
      ctx.fill();

      // Heterocercal caudal tail fin
      ctx.beginPath();
      ctx.moveTo(-42, 0);
      ctx.lineTo(-68, -14 + tailWag * 0.7);
      ctx.lineTo(-56, 2 + tailWag * 0.4);
      ctx.lineTo(-62, 11 + tailWag * 0.5);
      ctx.closePath();
      ctx.fill();

      // Main fusiform shark body
      const bodyGrad = rctx.getCachedGradient('ep_polarAbyssal_1841_bodyGrad', () => {
        const g = ctx.createLinearGradient(0, -12, 0, 12);
        g.addColorStop(0, '#475569');
        g.addColorStop(0.55, '#334155');
        g.addColorStop(1, '#64748b');
        return g;
      });
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(46, 1);
      ctx.quadraticCurveTo(22, -14, -18, -9);
      ctx.quadraticCurveTo(-36, -5, -46, 0);
      ctx.quadraticCurveTo(-32, 8, -8, 10);
      ctx.quadraticCurveTo(22, 11, 46, 1);
      ctx.closePath();
      ctx.fill();

      // Pale green-glow deep-sea shark eye
      ctx.fillStyle = '#a7f3d0';
      ctx.beginPath();
      ctx.arc(31, -2.5, 2.3, 0, Math.PI * 2);
      ctx.fill();

      // 6 Sixgill slits (flare crimson on sensory shock or X-Ray)
      ctx.strokeStyle =
        pred.shockFlash > 0.15 || xrayAlpha > 0.25
          ? `rgba(248, 113, 113, ${Math.max(pred.shockFlash, xrayAlpha * 0.75)})`
          : 'rgba(15, 23, 42, 0.75)';
      ctx.lineWidth = 1.3;
      for (let g = 0; g < 6; g++) {
        ctx.beginPath();
        ctx.moveTo(16 - g * 3.1, -3.5);
        ctx.lineTo(15 - g * 3.1, 4.5);
        ctx.stroke();
      }
      ctx.restore();

      // Sensory/osmotic shock jolt ring when tail/fin grazes the 165 PSU brine
      if (pred.shockFlash > 0.08) {
        ctx.strokeStyle = `rgba(251, 191, 36, ${pred.shockFlash * 0.9})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 42 + (1 - pred.shockFlash) * 24, 0, Math.PI * 2);
        ctx.stroke();
        if (xrayAlpha > 0.1) {
          ctx.font = '700 12px "Outfit", "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = `rgba(10, 14, 26, ${pred.shockFlash * 0.9})`;
          ctx.lineWidth = 3.5;
          ctx.strokeText('AMPULLAE 165 PSU JOLT!', 0, -32);
          ctx.fillStyle = `rgba(254, 240, 138, ${pred.shockFlash})`;
          ctx.fillText('AMPULLAE 165 PSU JOLT!', 0, -32);
        }
      }
    } else {
      // Curious Deep-Sea Squid ("Head-Foot" lowering tentacles onto the shimmering halocline!)
      const strobe = pred.shockFlash > 0.1 ? 0.5 + 0.5 * Math.sin(time * 28) : 0;

      // Trailing feeding tentacles ("feet"!) reaching straight down to test the brine boundary
      if (pred.tentacleReachPx > 2) {
        ctx.save();
        ctx.strokeStyle =
          pred.shockFlash > 0.1
            ? `rgba(254, 202, 202, ${0.85})`
            : 'rgba(244, 114, 182, 0.72)';
        ctx.lineWidth = 1.8;
        for (const side of [-1, 1]) {
          const tipY = Math.min(haloclineY - py + 5, pred.tentacleReachPx);
          const sway = Math.sin(time * 6 + side) * 5;
          ctx.beginPath();
          ctx.moveTo(side * 4 - 8, 4);
          ctx.quadraticCurveTo(side * 10 - 12 + sway, tipY * 0.55, side * 5 - 10, tipY);
          ctx.stroke();
          // Tentacle club tip
          ctx.fillStyle = pred.shockFlash > 0.1 ? '#fef08a' : '#f9a8d4';
          ctx.beginPath();
          ctx.arc(side * 5 - 10, tipY, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.rotate(pred.headingRad);
      if (facingLeft) ctx.scale(1, -1);

      // Triangular mantle fins
      ctx.fillStyle = strobe > 0.5 ? '#fef08a' : '#be185d';
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(-34, -14);
      ctx.lineTo(-30, 0);
      ctx.lineTo(-34, 14);
      ctx.closePath();
      ctx.fill();

      // Torpedo mantle body (flashes startle chromatophore strobe on 165 PSU shock!)
      ctx.fillStyle = strobe > 0.5 ? '#fde047' : '#db2777';
      ctx.beginPath();
      ctx.ellipse(-6, 0, 22, 8.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(252, 231, 243, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Head & large abyssal eye
      ctx.fillStyle = '#9d174d';
      ctx.beginPath();
      ctx.arc(14, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(15.5, -2, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(16.2, -2, 1.3, 0, Math.PI * 2);
      ctx.fill();

      // 8 trailing arms
      ctx.strokeStyle = strobe > 0.5 ? '#fef9c3' : '#f472b6';
      ctx.lineWidth = 1.6;
      for (let a = -2; a <= 2; a++) {
        const wag = Math.sin(pred.swimPhase + a) * 3.5;
        ctx.beginPath();
        ctx.moveTo(19, a * 1.8);
        ctx.quadraticCurveTo(28, a * 3.2 + wag, 36, a * 2.6 - wag * 0.6);
        ctx.stroke();
      }
      ctx.restore();

      // Startle electric-jolt ring + X-Ray callout
      if (pred.shockFlash > 0.08) {
        ctx.strokeStyle = `rgba(253, 224, 71, ${pred.shockFlash * 0.95})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 30 + (1 - pred.shockFlash) * 28, 0, Math.PI * 2);
        ctx.stroke();
        if (xrayAlpha > 0.1) {
          ctx.font = '700 12px "Outfit", "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = `rgba(10, 14, 26, ${pred.shockFlash * 0.9})`;
          ctx.lineWidth = 3.5;
          ctx.strokeText('HEAD-FOOT 165 PSU SHOCK!', 0, -30);
          ctx.fillStyle = `rgba(254, 240, 138, ${pred.shockFlash})`;
          ctx.fillText('HEAD-FOOT 165 PSU SHOCK!', 0, -30);
        }
      }
    }
    ctx.restore();
  };
  for (const pred of ep.predators) {
    drawPredator(pred);
  }

  // 10. X-Ray Mode: High-Contrast Margin Callout Cards + Longer Dotted Leaders Clear of Action
  if (xrayAlpha > 0.04) {
    ctx.save();
    ctx.globalAlpha = xrayAlpha;

    const seaTitle = 'OCEAN SEAWATER (ABOVE FRONTIER)';
    const seaStats = `${ep.ambientSalinityPsu} PSU · ${ep.ambientTempC.toFixed(1)}°C · ${ep.ambientDensityKgM3} kg/m³ · O₂ OK`;
    const brineTitle = 'ANOXIC BRINE LAKE · SALT BEATS HEAT';
    const brineStats = `${ep.brineSalinityPsu} PSU · ${ep.brineTempC.toFixed(1)}°C · ${ep.brineDensityKgM3} kg/m³ · 0% O₂`;

    ctx.font = '700 12.5px "Outfit", "Plus Jakarta Sans", sans-serif';
    const maxTitleW = Math.max(ctx.measureText(seaTitle).width, ctx.measureText(brineTitle).width);
    ctx.font = '600 12.5px "Plus Jakarta Sans", "Outfit", sans-serif';
    const maxStatsW = Math.max(ctx.measureText(seaStats).width, ctx.measureText(brineStats).width);
    const cardW = Math.ceil(Math.max(maxTitleW, maxStatsW) + 28);
    const cardH = 54;
    const rightPanelX = Math.max(centerX + 132, Math.min(viewportWidth - cardW - 24, rightShoreX + 52));

    // 10a. Upper Seawater Card — parked below the top-right EXPEDITION globe card so nothing obscures it
    let topRightClearY = Math.max(92, (rctx.hudLayout?.topInset ?? 92) + 8);
    if (rctx.hudLayout?.obstacles) {
      for (const obs of rctx.hudLayout.obstacles) {
        if (obs.x < rightPanelX + cardW && obs.x + obs.w > rightPanelX && obs.y < viewportHeight * 0.45) {
          topRightClearY = Math.max(topRightClearY, obs.y + obs.h + 12);
        }
      }
    }
    if (viewportWidth > 768) {
      // Fallback clearance below top-right EXPEDITION mini-globe card if HUD obstacles haven't measured yet
      topRightClearY = Math.max(topRightClearY, 224);
    }
    const brineCardY = Math.min(viewportHeight - 172, haloclineY + 96);
    const seaCardY = Math.min(brineCardY - cardH - 14, Math.max(topRightClearY, haloclineY - 228));
    const seaTargetX = centerX + halfW * 0.42;
    const seaTargetY = haloclineY - 22;
    drawDottedCalloutLeader(
      ctx,
      rightPanelX,
      seaCardY + cardH * 0.5,
      seaTargetX,
      seaTargetY,
      'rgba(125, 211, 252, 0.8)',
      '#7dd3fc'
    );
    ctx.fillStyle = 'rgba(6, 16, 34, 0.94)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.88)';
    ctx.lineWidth = 1.5;
    rctx.roundRect(ctx, rightPanelX, seaCardY, cardW, cardH, 12);
    ctx.fill();
    ctx.stroke();
    ctx.font = '700 12.5px "Outfit", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#7dd3fc';
    ctx.textAlign = 'left';
    ctx.fillText(seaTitle, rightPanelX + 14, seaCardY + 22);
    ctx.font = '600 12.5px "Plus Jakarta Sans", "Outfit", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(seaStats, rightPanelX + 14, seaCardY + 42);

    // 10b. Lower Anoxic Brine Card — parked cleanly in lower-right margin, clear of center brine & floaters
    const brineTargetX = centerX + halfW * 0.45;
    const brineTargetY = haloclineY + 32;
    drawDottedCalloutLeader(
      ctx,
      rightPanelX,
      brineCardY + cardH * 0.5,
      brineTargetX,
      brineTargetY,
      'rgba(110, 231, 183, 0.8)',
      '#6ee7b7'
    );
    ctx.fillStyle = 'rgba(8, 22, 18, 0.94)';
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.88)';
    ctx.lineWidth = 1.5;
    rctx.roundRect(ctx, rightPanelX, brineCardY, cardW, cardH, 12);
    ctx.fill();
    ctx.stroke();
    ctx.font = '700 12.5px "Outfit", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#6ee7b7';
    ctx.fillText(brineTitle, rightPanelX + 14, brineCardY + 22);
    ctx.font = '600 12.5px "Plus Jakarta Sans", "Outfit", sans-serif';
    ctx.fillStyle = '#fef9c3';
    ctx.fillText(brineStats, rightPanelX + 14, brineCardY + 42);

    // 10c. Mussel Methanotroph Symbiosis Pill — parked high & clear above the left bank & swimming eels
    const symText = 'CH₄ + O₂ → Mussel Symbiosis';
    ctx.font = '700 13px "Outfit", "Plus Jakarta Sans", sans-serif';
    const symW = Math.ceil(ctx.measureText(symText).width + 28);
    const symH = 32;
    const symX = Math.max(
      viewportWidth > 1060 ? 278 : 20,
      Math.min(centerX - symW - 36, leftShoreX - symW - 24)
    );
    const symY = Math.max(92, haloclineY - 216);
    drawDottedCalloutLeader(
      ctx,
      symX + symW * 0.72,
      symY + symH,
      leftShoreX - 54,
      haloclineY - 22,
      'rgba(110, 231, 183, 0.82)',
      '#34d399'
    );
    ctx.fillStyle = 'rgba(7, 22, 18, 0.94)';
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.88)';
    ctx.lineWidth = 1.5;
    rctx.roundRect(ctx, symX, symY, symW, symH, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0fdf4';
    ctx.textAlign = 'center';
    ctx.fillText(symText, symX + symW * 0.5, symY + 20.5);

    ctx.restore();
  }

  // 11. Hover Highlight Ring for the 4 Clickable Brine Pool Targets
  if (hoveredTarget?.kind === 'episode_feature') {
    ctx.save();
    ctx.strokeStyle = 'rgba(110, 231, 183, 0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    if (hoveredTarget.featureId === 'brine_halocline') {
      rctx.roundRect(ctx, leftShoreX + 6, haloclineY - 18, halfW * 2 - 12, 36, 16);
      ctx.stroke();
    } else if (hoveredTarget.featureId === 'brine_eel') {
      const e = inspectEel ?? ep.eels[0];
      if (e) {
        const ex = centerX + e.x;
        const ey = rctx.depthToY(e.depthM, cameraDepth, pxPerMeter);
        const ringInspect = e === inspectEel && beginHeroInspect(ctx, rctx, false);
        ctx.beginPath();
        ctx.arc(ex, ey, 34, 0, Math.PI * 2);
        ctx.stroke();
        endHeroInspect(ctx, ringInspect);
      }
    } else if (hoveredTarget.featureId === 'brine_mussels') {
      rctx.roundRect(ctx, leftShoreX - 135, haloclineY - 56, 130, 56, 14);
      ctx.stroke();
    } else if (hoveredTarget.featureId === 'brine_seep') {
      rctx.roundRect(ctx, rightShoreX + 8, haloclineY - 120, 120, 120, 16);
      ctx.stroke();
    } else if (hoveredTarget.featureId === 'brine_predator') {
      const p = ep.predators.find((pr) => pr.active);
      if (p) {
        const px = centerX + p.x;
        const py = rctx.depthToY(p.depthM, cameraDepth, pxPerMeter);
        ctx.beginPath();
        ctx.arc(px, py, p.kind === 'shark' ? 54 : 38, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.restore();
}
