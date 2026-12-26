/**
 * @fileoverview Hero-specific canvas overlay layers extracted from `OceanRenderer`.
 * Includes volumetric sonar cones, Leatherback HUD callouts, Bluefin Thermal Engine card
 * and schoolmates, Emperor Penguin micro-bubble ribbons and Leopard Seal, prey acoustic echo,
 * and Sperm Whale logging pod companions.
 */

import type { HeroState, SimulationState } from '../types.js';
import { HUD_FALLBACK_TOP_INSET, hudFallbackBottomInset, usableHudLayout, type HudRect } from './hudLayout.js';
import { bluefinEngineCardRects, bluefinHeartStatus } from './divers.js';
import { drawDorsalCaustics, drawVolumetricSonarCone } from './depth25d.js';
import { computeSubmergedWhaleY } from './sceneMath.js';
import type { LayerDeps } from './layerDeps.js';

/** Draws the hero diver’s forward 3D volumetric echolocation sonar cone. */
export function drawSonarCone(
  deps: LayerDeps,
  ctx: CanvasRenderingContext2D,
  whale: HeroState,
  x: number,
  y: number,
  isBuzz: boolean,
  time: number
): void {
  const intensity = Math.min(1, whale.sonarFlash) * (isBuzz ? 0.22 : 0.15);
  if (intensity <= 0.005) return;

  const scale = whale.scale || 1;
  const coneLen = (isBuzz ? 320 : 400) * scale;
  const halfSpread = isBuzz ? 0.34 : 0.46;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(whale.angle);
  if (whale.facing < 0) ctx.scale(-1, 1);
  if (whale.upsideDown) ctx.scale(1, -1);

  drawVolumetricSonarCone(ctx, 104 * scale, -6 * scale, coneLen, halfSpread, time, intensity, isBuzz, deps.xrayAlpha);
  ctx.restore();
}

/** Razor-narrow (~5°) surgical cyan laser-beam echolocation cone for the Arctic Narwhal. */
export function drawLeatherbackHudCallouts(
  deps: LayerDeps,
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  width: number,
  height: number,
  onPillRect?: (rect: HudRect) => void
): void {
  const hud = usableHudLayout(deps.hudLayout, width, height);
  const topInset = hud?.topInset ?? HUD_FALLBACK_TOP_INSET;
  const bottomInset = hud?.bottomInset ?? hudFallbackBottomInset(width, height);
  const obstacles = hud?.obstacles ?? [];
  const drawPill = (cx: number, cy: number, text: string, accent: string, bold = false): void => {
    ctx.save();
    ctx.font = `${bold ? 800 : 700} 11px Nunito, sans-serif`;
    const bw = ctx.measureText(text).width + 18;
    const bh = 22;
    let clampedX = Math.max(bw * 0.5 + 12, Math.min(width - bw * 0.5 - 12, cx));
    let clampedY = Math.max(topInset + bh * 0.5 + 8, Math.min(height - bottomInset - bh * 0.5 - 8, cy));
    for (const obs of obstacles) {
      const left = clampedX - bw * 0.5;
      const right = clampedX + bw * 0.5;
      const top = clampedY - bh * 0.5;
      const bottom = clampedY + bh * 0.5;
      if (right > obs.x - 8 && left < obs.x + obs.w + 8 && bottom > obs.y - 8 && top < obs.y + obs.h + 8) {
        clampedY = Math.min(height - bottomInset - bh * 0.5 - 8, obs.y + obs.h + bh * 0.5 + 8);
      }
    }
    ctx.fillStyle = 'rgba(4, 14, 32, 0.84)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(clampedX - bw * 0.5, clampedY - bh * 0.5, bw, bh, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8f6ff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, clampedX, clampedY + 0.5);
    onPillRect?.({ x: clampedX - bw * 0.5, y: clampedY - bh * 0.5, w: bw, h: bh });
    ctx.restore();
  };

  const isDeep = !state.isSleepDive && state.targetDepth >= 500;
  const regionLabel = isDeep ? 'Open Atlantic • on migration' : 'Nova Scotia shelf';
  const hasThermalPill = state.whale.depth >= 10 && !state.isSleepDive;
  const hasBeatBadge = (state.whale.gulpProgress ?? 0) > 0.1 || state.phase === 'SLEEPING';
  const caughtCount = state.caughtPreyThisTrip.length;

  // Top-center lane clears both side HUD cards and Tier 1 X-Ray organ pills
  let nextTopY = topInset + 18;
  if (hasBeatBadge) {
    const beatText = state.phase === 'SLEEPING' ? 'Resting drift' : 'Spiky throat locks it!';
    const beatColor = state.phase === 'SLEEPING' ? '#a5f3fc' : '#ffd166';
    drawPill(width * 0.5, nextTopY, beatText, beatColor, true);
    nextTopY += 26;
  }
  drawPill(width * 0.5, nextTopY, regionLabel, '#38e8ff');
  nextTopY += 26;
  if (hasThermalPill) {
    drawPill(width * 0.5, nextTopY, 'Core up to +18°C vs sea', '#fb7185');
    nextTopY += 26;
  }
  if (!state.isSleepDive && caughtCount > 0) {
    drawPill(width * 0.5, nextTopY, `Jellies today: ${caughtCount} of ~200`, '#ffd166');
  }
}

/** Draws the 4-row Thermal Engine card body inside `rect`. */
export function drawBluefinThermalEngineCardBody(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  rect: { x: number; y: number; w: number; h: number }
): void {
  const w = state.whale;
  const heartTemp = w.heartTempC ?? 18;
  const heartStatus = bluefinHeartStatus(heartTemp, state.phase === 'ASCENDING');
  const heartColor = heartStatus === 'ambient cold' ? '#38bdf8' : heartStatus === 'rewarming' ? '#fbbf24' : '#5bf5c8';
  const finLocked = (w.finLockProgress ?? 0) > 0.35;

  ctx.save();
  ctx.fillStyle = 'rgba(4, 14, 32, 0.84)';
  ctx.strokeStyle = 'rgba(138, 232, 255, 0.38)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = '800 9.5px Outfit, sans-serif';
  ctx.fillStyle = '#8ae8ff';
  ctx.fillText('THERMAL ENGINE', rect.x + 10, rect.y + 9);

  ctx.font = '700 10.5px Nunito, sans-serif';
  ctx.fillStyle = '#ff6b35';
  ctx.fillText('Muscle: +10–20°C', rect.x + 10, rect.y + 27);

  ctx.fillStyle = heartColor;
  ctx.fillText(`Heart: ${heartStatus}`, rect.x + 10, rect.y + 44);

  ctx.fillStyle = finLocked ? '#38e8ff' : '#cbd5e1';
  ctx.fillText(`2nd Dorsal: ${finLocked ? 'LOCKED' : 'CRUISE'}`, rect.x + 10, rect.y + 61);

  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('Swim: 24/7 Ram', rect.x + 10, rect.y + 78);
  ctx.restore();
}

/** Tier 4 right-edge Thermal Engine telemetry card for Pacific Bluefin Tuna (matches `bluefinEngineCardRects`). */
export function drawBluefinThermalEngineCard(
  deps: LayerDeps,
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  width: number,
  height: number
): void {
  const [rect] = bluefinEngineCardRects(width, height, deps.hudLayout, state.xrayMode);
  if (!rect) return;
  drawBluefinThermalEngineCardBody(ctx, state, rect);
}

/** Razor-narrow (~5°) surgical cyan 3D volumetric laser-beam echolocation cone for the Arctic Narwhal. */
export function drawNarwhalLaserCone(
  deps: LayerDeps,
  ctx: CanvasRenderingContext2D,
  whale: HeroState,
  x: number,
  y: number,
  isBuzz: boolean,
  time: number
): void {
  const intensity = Math.min(1, whale.sonarFlash) * (isBuzz ? 0.34 : 0.24);
  if (intensity <= 0.005) return;

  const scale = whale.scale || 1;
  const coneLen = (isBuzz ? 360 : 440) * scale;
  const halfSpread = isBuzz ? 0.085 : 0.105; // ultra-narrow ~5°–6° beam!

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(whale.angle);
  if (whale.facing < 0) ctx.scale(-1, 1);
  if (whale.upsideDown) ctx.scale(1, -1);

  drawVolumetricSonarCone(ctx, 78 * scale, -6 * scale, coneLen, halfSpread, time, intensity, isBuzz, deps.xrayAlpha);
  ctx.restore();
}

/** Forward 3D volumetric echolocation sonar cone for Cuvier's Beaked Whale (active strictly below ~475 m). */
export function drawBeakedSonarCone(
  deps: LayerDeps,
  ctx: CanvasRenderingContext2D,
  whale: HeroState,
  x: number,
  y: number,
  isBuzz: boolean,
  time: number
): void {
  const intensity = Math.min(1, whale.sonarFlash) * (isBuzz ? 0.24 : 0.16);
  if (intensity <= 0.005) return;

  const scale = whale.scale || 1;
  const coneLen = (isBuzz ? 290 : 360) * scale;
  const halfSpread = isBuzz ? 0.22 : 0.28;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(whale.angle);
  if (whale.facing < 0) ctx.scale(-1, 1);
  if (whale.upsideDown) ctx.scale(1, -1);

  drawVolumetricSonarCone(ctx, 96 * scale, -5 * scale, coneLen, halfSpread, time, intensity, isBuzz, deps.xrayAlpha);
  ctx.restore();
}

/** Renders back/front depth-layered shimmering micro-bubble ribbons trailing the Emperor Penguin during 2× turbo boost. */
export function drawPenguinMicroBubbleRibbons(
  _deps: LayerDeps,
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  angle: number,
  intensity: number,
  time: number
): void {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  ctx.save();
  // Back layer (smaller, dimmer bubbles) then front layer (crisp bubbles with specular glints)
  for (const layer of ['back', 'front'] as const) {
    for (let i = 0; i < 48; i++) {
      const isFront = i % 3 !== 0;
      if ((layer === 'front') !== isFront) continue;
      const prog = ((i / 48) + time * 1.15) % 1;
      const lane = i % 2 === 0 ? -1 : 1;
      const spread = (((i * 37) % 15) - 7) * (0.4 + prog * 0.9);
      const backDist = 36 + prog * 230;
      const lat = lane * (6 + prog * 15) + spread;
      const bx = px - cos * backDist - sin * lat;
      const by = py - sin * backDist + cos * lat;
      const layerScale = isFront ? 1.05 : 0.72;
      const layerAlpha = isFront ? 0.85 : 0.44;
      const r = (1.2 + (i % 3) * 0.55) * (0.65 + prog * 0.7) * layerScale;
      const alpha = (1 - prog) * layerAlpha * intensity;
      ctx.fillStyle = isFront
        ? `rgba(224, 245, 255, ${alpha.toFixed(2)})`
        : `rgba(148, 212, 242, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
      if (isFront && i % 4 === 1 && r > 1.3) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.75).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(bx - r * 0.3, by - r * 0.3, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

/** Renders the Tier B 2.5D spotted Leopard Seal patrolling beneath fast ice or lunging during Emperor Penguin ascent. */
export function drawPenguinLeopardSeal(
  _deps: LayerDeps,
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  jawOpen: number,
  time: number
): void {
  const kick = Math.sin(time * 7.5) * 8;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (Math.cos(angle) < 0) {
    ctx.scale(1, -1);
  }

  // Far darkened pectoral flipper behind torso
  ctx.fillStyle = '#152030';
  ctx.beginPath();
  ctx.moveTo(22, 7);
  ctx.lineTo(1, 24 + kick * 0.35);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();

  // Shaded hind flippers
  const tailGrad = ctx.createLinearGradient(-94, -14, -66, 14);
  tailGrad.addColorStop(0, '#1e293b');
  tailGrad.addColorStop(0.5, '#475569');
  tailGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(-68, 0);
  ctx.lineTo(-94, -12 + kick * 0.5);
  ctx.lineTo(-86, 0);
  ctx.lineTo(-94, 12 + kick * 0.5);
  ctx.closePath();
  ctx.fill();

  // Cylindrical countershaded torso
  const bodyGrad = ctx.createLinearGradient(0, -21, 0, 21);
  bodyGrad.addColorStop(0, '#273549');
  bodyGrad.addColorStop(0.36, '#52647a');
  bodyGrad.addColorStop(0.68, '#cbd5e1');
  bodyGrad.addColorStop(1, '#7a8a9c');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 74, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dorsal sunlit rim light
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.38)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, -1, 68, 18.5, 0, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();

  // Body-wrapping leopard spots
  for (const [sx, sy, sr, sa] of [
    [-42, 0, 3.0, 0.54],
    [-28, 4, 2.7, 0.48],
    [-12, 6, 2.5, 0.52],
    [6, 1, 3.2, 0.58],
    [24, 6, 2.4, 0.46],
    [38, 1, 2.9, 0.56],
    [16, -6, 2.2, 0.42],
  ] as const) {
    ctx.fillStyle = `rgba(15, 23, 42, ${sa})`;
    ctx.beginPath();
    ctx.ellipse(sx, sy, sr * 1.15, sr * 0.85, -0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sculpted reptilian head
  const headGrad = ctx.createRadialGradient(66, -6, 2, 70, -2, 22);
  headGrad.addColorStop(0, '#5a6d82');
  headGrad.addColorStop(0.6, '#334155');
  headGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.ellipse(70, -2, 22, 12, 0.08, 0, Math.PI * 2);
  ctx.fill();

  if (jawOpen > 0.05) {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(72, 1);
    ctx.lineTo(92, -4 * jawOpen);
    ctx.lineTo(90, 9 * jawOpen);
    ctx.closePath();
    ctx.fill();
    // Sharp leopard seal canines
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(82, 0.5 - jawOpen * 1.2);
    ctx.lineTo(84.5, 3.2);
    ctx.lineTo(86.5, 0.5 - jawOpen * 1.2);
    ctx.closePath();
    ctx.fill();
  }

  // Eye + specular dot
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(78, -5.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(78.9, -6.3, 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Near lit pectoral flipper with rim
  const finGrad = ctx.createLinearGradient(14, 5, -6, 26);
  finGrad.addColorStop(0, '#3e4f63');
  finGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = finGrad;
  ctx.beginPath();
  ctx.moveTo(22, 5);
  ctx.lineTo(-3, 25 + kick * 0.4);
  ctx.lineTo(-10, 7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.restore();
}

/** Renders subtle Tier C hazy distant Pacific Bluefin Tuna schoolmates cruising in the background depth plane. */
export function drawBluefinSchoolmates(
  deps: LayerDeps,
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  heroDepth: number,
  time: number
): void {
  const fade = Math.max(0.05, 1 - 0.85 * deps.xrayAlpha);
  const school: ReadonlyArray<readonly [number, number, number, number]> = [
    [-160, -18, 0.42, 0.0],
    [-70, -34, 0.36, 1.4],
    [95, -26, 0.45, 2.6],
    [185, 22, 0.38, 3.8],
    [-115, 28, 0.40, 5.1],
  ];
  const span = width + 360;
  ctx.save();
  for (let i = 0; i < school.length; i++) {
    const [baseOffsetX, depthOff, sc, phaseOff] = school[i]!;
    const sy = deps.depthToY(Math.max(4, heroDepth + depthOff), cameraDepth, pxPerMeter);
    if (sy < 12 || sy > height - 20) continue;
    const sx =
      ((((width * 0.5 + baseOffsetX - cameraX * 0.38 + time * (18 + i * 2.5)) % span) + span) % span) - 180;
    const tail = Math.sin(time * 5.2 + phaseOff) * 5;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(sc, sc);
    ctx.globalAlpha = 0.26 * fade;
    ctx.fillStyle = '#5f8cb8';
    ctx.beginPath();
    ctx.moveTo(-78, -2 + tail * 0.6);
    ctx.lineTo(-96, -20 + tail);
    ctx.quadraticCurveTo(-84, -2 + tail * 0.4, -96, 20 + tail);
    ctx.lineTo(-78, 3 + tail * 0.6);
    ctx.bezierCurveTo(-40, 15, 12, 18, 66, 2);
    ctx.quadraticCurveTo(34, -18, -78, -2 + tail * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** Renders B2 #1: brief golden-cyan 3D contour echo-return shimmer on prey when a toothed-whale sonar pulse strikes it. */
export function drawPreyAcousticEcho(
  deps: LayerDeps,
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  preySize: number,
  echoIntensity: number,
  time: number
): void {
  const r = Math.max(24, 38 * preySize);
  const pulse = 0.88 + 0.12 * Math.sin(time * 12);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  deps.drawGlowSprite(ctx, px, py, r * 1.45, r * 1.05, 'echo_shimmer', 103, 232, 249, echoIntensity * 0.42);
  ctx.strokeStyle = `rgba(254, 224, 130, ${(echoIntensity * 0.72 * pulse).toFixed(3)})`;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(px, py, r * 1.08, r * 0.66, 0, -Math.PI * 0.78, Math.PI * 0.78);
  ctx.stroke();
  ctx.strokeStyle = `rgba(56, 232, 255, ${(echoIntensity * 0.56 * pulse).toFixed(3)})`;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(px, py, r * 1.24, r * 0.78, 0, Math.PI * 0.55, Math.PI * 1.45);
  ctx.stroke();
  ctx.restore();
}

/** Renders vertical nose-up Sperm Whale pod companions during a Logging Sleep Dive. */
export function drawLoggingPodCompanions(
  deps: LayerDeps,
  ctx: CanvasRenderingContext2D,
  hero: HeroState,
  heroVisualY: number,
  surfaceY: number,
  cameraX: number,
  _cameraDepth: number,
  pxPerMeter: number,
  time: number,
  podFade: number
): void {
  const offsets: ReadonlyArray<{
    dx: number;
    dDepth: number;
    scale: number;
    phase: number;
    tilt: number;
    clearance: number;
    alpha: number;
  }> = [
    { dx: -195, dDepth: 2.5, scale: 0.76, phase: 0.9, tilt: -1.44, clearance: 34, alpha: 0.48 },
    { dx: 195, dDepth: 3.5, scale: 0.68, phase: 2.3, tilt: -1.53, clearance: 42, alpha: 0.42 },
    { dx: -335, dDepth: 4.5, scale: 0.56, phase: 4.1, tilt: -1.41, clearance: 52, alpha: 0.30 },
  ];
  const motionScale = deps.prefersReducedMotion ? 0 : 1;
  ctx.save();
  for (const o of offsets) {
    const cx = hero.x + o.dx - cameraX;
    const bobPx = Math.sin(time * 0.45 + o.phase) * 3.5 * motionScale;
    const compAngle = o.tilt + Math.sin(time * 0.35 + o.phase) * 0.04 * motionScale;
    const rawCy = heroVisualY + o.dDepth * pxPerMeter + bobPx;
    const cy = computeSubmergedWhaleY(rawCy, surfaceY, compAngle, o.scale, o.clearance);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(compAngle);
    ctx.scale(o.scale, o.scale);
    ctx.globalAlpha = o.alpha * podFade;

    // Companion vertical drift-sleep 2.5D body (nose cleanly underwater, motionless flukes)
    const traceCompanion = (): void => {
      ctx.beginPath();
      ctx.moveTo(106, -26);
      ctx.quadraticCurveTo(109, 8, 92, 22);
      ctx.quadraticCurveTo(38, 25, -45, 16);
      ctx.quadraticCurveTo(-96, 8, -118, 2);
      ctx.lineTo(-142, -18);
      ctx.lineTo(-132, 0);
      ctx.lineTo(-142, 18);
      ctx.lineTo(-118, -2);
      ctx.quadraticCurveTo(-84, -22, -25, -28);
      ctx.quadraticCurveTo(45, -34, 106, -26);
      ctx.closePath();
    };

    // Depth-graded cylindrical shading (farther companions blend more into sunlit teal haze)
    const nearness = Math.min(1, Math.max(0, (o.scale - 0.52) / 0.28));
    const bodyGrad = ctx.createLinearGradient(0, -34, 0, 26);
    bodyGrad.addColorStop(0, nearness > 0.45 ? '#1b3554' : '#134366');
    bodyGrad.addColorStop(0.36, nearness > 0.45 ? '#355c82' : '#1e5b7d');
    bodyGrad.addColorStop(0.76, nearness > 0.45 ? '#1f3b5c' : '#134263');
    bodyGrad.addColorStop(1, '#0d263e');
    ctx.fillStyle = bodyGrad;
    traceCompanion();
    ctx.fill();

    // Subtle sunlit caustics on the two nearer companions
    if (nearness > 0.3) {
      ctx.save();
      traceCompanion();
      ctx.clip();
      drawDorsalCaustics(ctx, time + o.phase, -90, 108, -34, 12, 0.24 * nearness, 2.2);
      ctx.restore();
    }

    // Sunlit crown & dorsal rim highlight (from water surface above nose)
    ctx.strokeStyle = `rgba(186, 240, 255, ${0.26 + nearness * 0.24})`;
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(104, -24);
    ctx.quadraticCurveTo(45, -32, -24, -26);
    ctx.quadraticCurveTo(-68, -22, -96, -12);
    ctx.stroke();

    // Subtle sunlit nose-top sheen
    ctx.strokeStyle = `rgba(210, 248, 255, ${0.22 + nearness * 0.22})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(105, -22);
    ctx.quadraticCurveTo(108, 2, 95, 18);
    ctx.stroke();

    // Relaxed pectoral flipper + peacefully closed eye on nearer companions
    if (nearness > 0.25) {
      ctx.fillStyle = nearness > 0.55 ? '#2e5173' : '#1d4b6e';
      ctx.beginPath();
      ctx.moveTo(14, 15);
      ctx.quadraticCurveTo(6, 33, -10, 38);
      ctx.quadraticCurveTo(-12, 23, 2, 13);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(12, 24, 40, 0.72)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(46, 4, 3.6, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}
