import { drawSideCard, hudBelowSideCard, sideCardRect } from "../../sideCards.js";
import {
  EpisodeRenderContext,
  beginHeroInspect,
  endHeroInspect,
  drawXrayOrganPills,
  drawCuttlefishKineticBadge,
  realSpeedBadgeY,
  drawReplayPill,
  REWIND_PILL_STYLE,
  SLOW_MO_PILL_STYLE,
  gannetTelemetryCardRect,
  type XrayOrganPillInput,
} from "../../episodesShared.js";
import {
  computeBubbleExpansionRadius,
  gannetAltToWorldDepth,
  setGannetSceneHeight,
  getEpisodeStoryTime,
} from "../../../episodes.js";
import { drawEpisodeWaterColumn25d } from "../../depth25d.js";
import { replayBadgeY, isLandscapePhone } from "../../hudLayout.js";
import {
  computeBodyRepulsionOffset,
  computeSplashCrown,
  computeWakeTrailPoints,
  computeWaterlineSplashPacket,
  type RepulsorActor,
  type WaterlineCrossEvent,
} from "../../../episodePhysics.js";
import type {
  GannetPlungeState,
  HoveredTarget,
} from "../../../types.js";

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
  setGannetSceneHeight(ep, height);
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
    // A sideways phone has room for the special organs only: the side card shows the heart rate.
    if (isLandscapePhone(width, height)) pills.splice(pills.findIndex((p) => p.organ === heartPos), 1);
    if (ep.stomachFill > 0.2) {
      pills.push({
        organ: stomachPos,
        slot: { x: stomachPos.x - 122, y: stomachPos.y + 62 },
        text: 'Sardine Swallowed Underwater',
        color: '#4ade80',
      });
    }
    drawXrayOrganPills(ctx, rctx, pills, width, height, xa, {
      exclusions: [sideCardRect(ep, width, height)],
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
    drawReplayPill(ctx, rctx, '↺  REWINDING 98 km/h ENTRY…', replayCenterX, width, height, {
      ...REWIND_PILL_STYLE,
      hud: hudBelowSideCard(rctx.hudLayout, ep, width, height),
      minW: 216,
    });
  } else if (ep.replayActive) {
    drawReplayPill(ctx, rctx, '↺  SLOW-MO REPLAY • 0.22× IMPACT', replayCenterX, width, height, {
      ...SLOW_MO_PILL_STYLE,
      hud: hudBelowSideCard(rctx.hudLayout, ep, width, height),
      minW: 246,
      pulseDot: { color: 'rgb(245, 185, 66)', phase: liveT * 5.2 },
    });
  }

  // Tier 3 Kinetic Story-Beat Badges (stacked cleanly below replay pill at y >= 138!)
  if (ep.chapter === 1 && ep.ch2Beat === 'real_speed' && t >= 33.6 && t < 35.9) {
    drawCuttlefishKineticBadge(ctx, rctx, replayCenterX, realSpeedBadgeY(hudBelowSideCard(rctx.hudLayout, ep, width, height)), '1.0× REAL SPEED • 98 km/h IMPACT!', '#38e8ff', width, height);
  } else if (ep.replayActive && ep.impactPulse > 0.28) {
    drawCuttlefishKineticBadge(ctx, rctx, replayCenterX, replayBadgeY(hudBelowSideCard(rctx.hudLayout, ep, width, height), width, height), '19 g IMPACT • CHEST AIRBAGS CUSHION', '#fde047', width, height);
  }

  // 8. Tier 4 Right-Edge Ballistic Telemetry Card
  drawSideCard(ctx, rctx, ep, xa, width, height, () => gnDrawBallisticTelemetryCard(ctx, rctx, ep, width, height));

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
  // The compact card has no room for both words beside the value, so it names the one that applies.
  const altLabel = boxW >= 140 ? 'Alt / Depth' : ep.altM >= 0 ? 'Altitude' : 'Depth';
  const rows: ReadonlyArray<[string, string, boolean]> = [
    [altLabel, `${ep.altM >= 0 ? '+' : ''}${ep.altM.toFixed(1)} m`, false],
    ['Speed', peakHold ? '98 km/h PK' : `${Math.round(ep.speedKmh)} km/h`, peakHold],
    ['Impact', peakHold ? '19.0 g PK' : `${ep.gForce.toFixed(1)} g`, peakHold],
    [isLandscapePhone(width, height) ? '♥ Heart' : 'Heart', `${Math.round(ep.bpm)} bpm`, false],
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
  // The longest message is 98 px wide, so the compact card leaves less room beside the badge.
  const badgePad = boxW >= 140 ? 10 : 3;
  rctx.roundRect(ctx, bx + badgePad, ry - 4, boxW - badgePad * 2, 20, 7);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = hot ? '#fef3c7' : '#cffafe';
  ctx.font = '800 9.5px Nunito, sans-serif';
  ctx.fillText(badgeText, bx + boxW * 0.5, ry + 9.5);
  ctx.restore();
}
