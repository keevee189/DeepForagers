/**
 * @fileoverview Prey & polar wildlife sprite renderers for Living Ocean Atlas.
 * Dispatches all 29 ambient/episode `WildlifeKind` variants through an exhaustive
 * compile-time `CREATURE_RENDERERS` table plus bioluminescent alarm-ring overlays.
 */

import {
  computeBurglarAlarmPhase,
  computeCounterIlluminationIntensity,
  computeIcefishXrayAlpha,
} from '../data.js';
import { computeSpringLagOffset } from './depth25d.js';
import type {
  BurglarAlarmPhase,
  CreatureInstance,
  PreyInstance,
  WildlifeKind,
} from '../types.js';

export interface CreatureRenderContext {
  getCachedGradient(key: string, factory: () => CanvasGradient): CanvasGradient;
  drawGlowSprite(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radiusX: number,
    radiusY: number,
    colorKey: string,
    r: number,
    g: number,
    b: number,
    alpha?: number
  ): void;
}

export interface CreatureDrawArgs {
  ctx: CanvasRenderingContext2D;
  rctx: CreatureRenderContext;
  c: CreatureInstance;
  t: number;
  pitch: number;
  xrayMode: boolean;
  heroDistPx: number;
}

export type CreatureDrawFn = (args: CreatureDrawArgs) => void;

// Radial/benthic invertebrates & swarming sprites keep vertical orientation regardless of drift vector.
const UPRIGHT_OR_RADIAL_KINDS: ReadonlySet<WildlifeKind> = new Set<WildlifeKind>([
  'jellyfish',
  'comb_jelly',
  'sea_spider',
  'krill',
  'dumbo',
  'sea_star',
  'sea_urchin',
  'yeti_crab',
  'giant_isopod',
  'osedax_worm',
]);

/** Renders the active target prey (Colossal Squid, Toothfish, Lanternfish, Octopus, Halibut, etc.) with jet/escape motion. */
export function drawPrey(
  ctx: CanvasRenderingContext2D,
  rctx: CreatureRenderContext,
  prey: PreyInstance,
  x: number,
  y: number,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);
  if (prey.facing < 0) ctx.scale(-1, 1);
  if (prey.angle) ctx.rotate(prey.angle);

  const bob = prey.data.habitat === 'benthic' ? 0 : Math.sin(time * 3.5) * 4;
  ctx.translate(0, bob);

  const deepBoost = prey.depth > 600 ? Math.min(1, (prey.depth - 600) / 500) : 0;
  const haloRadius = (68 + deepBoost * 24) * prey.data.size;
  const isColossalPrey = prey.data.type === 'colossal';
  rctx.drawGlowSprite(
    ctx,
    0,
    0,
    haloRadius,
    haloRadius,
    isColossalPrey ? 'prey_colossal' : 'prey_cyan',
    isColossalPrey ? 255 : 76,
    isColossalPrey ? 68 : 230,
    isColossalPrey ? 112 : 194,
    (isColossalPrey ? 0.38 : 0.3) + deepBoost * 0.16
  );

  const id = prey.data.id;
  const s = prey.data.size;
  ctx.scale(s, s);

  if (
    id === 'colossal_squid' ||
    id === 'warty_squid' ||
    id === 'glass_squid' ||
    id === 'armhook_squid' ||
    id === 'hatteras_squid' ||
    id === 'japanese_flying_squid'
  ) {
    const isColossal = id === 'colossal_squid';
    const isGlass = id === 'glass_squid';
    const swell = 0.88 + (prey.mantleExpand ?? 0.5) * 0.3;

    // Back/front tentacle separation for ALL squids (back layer darker/receding behind mantle)
    ctx.lineCap = 'round';
    const drawTentacles = (pass: 'back' | 'front'): void => {
      const total = isColossal ? 8 : 6;
      for (let i = 0; i < total; i++) {
        const isBack = i % 2 === 0;
        if ((pass === 'back') !== isBack) continue;
        const offset = (i - (isColossal ? 3.5 : 2.5)) * 2.5;
        const isFeedingTentacle = isColossal && (i === 1 || i === 6);
        const len = isFeedingTentacle ? 86 : isColossal ? 48 : 38;
        ctx.strokeStyle = isGlass
          ? pass === 'back'
            ? 'rgba(120, 210, 232, 0.42)'
            : 'rgba(192, 252, 255, 0.82)'
          : pass === 'back'
            ? isColossal
              ? 'rgba(110, 24, 46, 0.78)'
              : 'rgba(30, 41, 59, 0.52)'
            : prey.data.color;
        ctx.lineWidth = isFeedingTentacle ? 2.2 : isColossal ? (pass === 'back' ? 2.2 : 2.7) : pass === 'back' ? 1.7 : 2.1;
        const lag = computeSpringLagOffset(28, 0, time, i, isFeedingTentacle ? 1.15 : 0.85);
        const tipX = -14 - len + lag.dx * 0.65;
        const tipY = offset + Math.sin(time * 6 + i * 1.3) * 8 + lag.dy * 0.7;
        ctx.beginPath();
        ctx.moveTo(-14, offset);
        ctx.bezierCurveTo(
          -14 - len * 0.4,
          offset + Math.sin(time * 5 + i) * 9 + lag.dy * 0.25,
          -14 - len * 0.75 + lag.dx * 0.35,
          offset - Math.cos(time * 4.5 + i) * 11 + lag.dy * 0.45,
          tipX,
          tipY
        );
        ctx.stroke();

        if (isFeedingTentacle) {
          ctx.fillStyle = '#ffe066';
          ctx.beginPath();
          ctx.arc(tipX + 4, tipY, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    drawTentacles('back');

    // Shaded lateral fins
    const finGrad = ctx.createLinearGradient(14, -14 * swell, 42, 14 * swell);
    if (isGlass) {
      finGrad.addColorStop(0, 'rgba(175, 250, 255, 0.52)');
      finGrad.addColorStop(1, 'rgba(92, 215, 240, 0.24)');
    } else {
      finGrad.addColorStop(0, prey.data.accent);
      finGrad.addColorStop(1, 'rgba(15, 23, 42, 0.55)');
    }
    ctx.fillStyle = finGrad;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(34, -14 * swell);
    ctx.lineTo(42, 0);
    ctx.lineTo(34, 14 * swell);
    ctx.closePath();
    ctx.fill();

    // 3D cylindrical shading on ALL squid mantles
    if (isColossal) {
      const mGrad = ctx.createLinearGradient(0, -12 * swell, 0, 12 * swell);
      mGrad.addColorStop(0, '#7f1d1d');
      mGrad.addColorStop(0.34, '#e11d48');
      mGrad.addColorStop(0.72, '#9f1239');
      mGrad.addColorStop(1, '#450a18');
      ctx.fillStyle = mGrad;
    } else if (isGlass) {
      const gGrad = ctx.createLinearGradient(0, -12 * swell, 0, 12 * swell);
      gGrad.addColorStop(0, 'rgba(218, 252, 255, 0.58)');
      gGrad.addColorStop(0.42, 'rgba(138, 238, 255, 0.26)');
      gGrad.addColorStop(1, 'rgba(72, 184, 224, 0.44)');
      ctx.fillStyle = gGrad;
    } else {
      const mGrad = ctx.createLinearGradient(0, -12 * swell, 0, 12 * swell);
      mGrad.addColorStop(0, prey.data.accent);
      mGrad.addColorStop(0.38, prey.data.color);
      mGrad.addColorStop(1, '#1e1b2e');
      ctx.fillStyle = mGrad;
    }
    ctx.strokeStyle = isGlass ? 'rgba(232, 254, 255, 0.85)' : 'rgba(255, 255, 255, 0.30)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(40, 0);
    ctx.quadraticCurveTo(16, -12 * swell, -14, -8 * swell);
    ctx.lineTo(-14, 8 * swell);
    ctx.quadraticCurveTo(16, 12 * swell, 40, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dorsal rim highlight along rounded mantle
    ctx.strokeStyle = isColossal
      ? 'rgba(253, 164, 175, 0.55)'
      : isGlass
        ? 'rgba(255, 255, 255, 0.65)'
        : 'rgba(226, 232, 240, 0.44)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(34, -2);
    ctx.quadraticCurveTo(14, -10.5 * swell, -10, -6.5 * swell);
    ctx.stroke();

    drawTentacles('front');

    const eyeR = isColossal ? 6.2 : 4.2;
    rctx.drawGlowSprite(ctx, -8, -2.5, isColossal ? 15 : 8.5, isColossal ? 15 : 8.5, 'sonar_gold', 255, 209, 102, 0.65);
    ctx.fillStyle = '#fff59d';
    ctx.beginPath();
    ctx.arc(-8, -2.5, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(-9, -2.5, eyeR * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-10.2, -3.7, eyeR * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'starry_skate') {
    const flap = Math.sin(time * 4.5) * 6;
    // Cylindrical disc shading (darker far wing margin -> lit central ridge)
    const skateGrad = ctx.createLinearGradient(0, -24 + flap, 0, 24 - flap);
    skateGrad.addColorStop(0, '#303c4a');
    skateGrad.addColorStop(0.38, '#6e7f91');
    skateGrad.addColorStop(0.68, prey.data.color);
    skateGrad.addColorStop(1, '#263240');
    ctx.fillStyle = skateGrad;
    ctx.beginPath();
    ctx.moveTo(34, 0);
    ctx.quadraticCurveTo(6, -24 + flap, -16, -5);
    ctx.lineTo(-42, 0);
    ctx.lineTo(-16, 5);
    ctx.quadraticCurveTo(6, 24 - flap, 34, 0);
    ctx.closePath();
    ctx.fill();
    // Dorsal ridge highlight
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.44)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.quadraticCurveTo(4, -3, -24, 0);
    ctx.stroke();
    // Raised star spots with specular centers
    const spots: ReadonlyArray<readonly [number, number]> = [
      [-4, -7],
      [8, -5],
      [4, 6],
      [-6, 8],
      [14, 0],
    ];
    for (const [sx, sy] of spots) {
      ctx.fillStyle = prey.data.accent;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.beginPath();
      ctx.arc(sx - 0.5, sy - 0.6, 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
    // Eye/spiracle speculars
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(18, -3, 1.8, 0, Math.PI * 2);
    ctx.arc(18, 3, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(18.6, -3.6, 0.65, 0, Math.PI * 2);
    ctx.arc(18.6, 2.4, 0.65, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'deep_octopus') {
    if (prey.hopJetting) {
      ctx.lineCap = 'round';
      // Back-layer dimmer trailing arms
      ctx.strokeStyle = 'rgba(131, 56, 86, 0.68)';
      ctx.lineWidth = 3.0;
      for (let i = 0; i < 6; i += 2) {
        const yOff = (i - 2.5) * 3.2;
        const wave = Math.sin(time * 9 + i * 0.9) * 5;
        ctx.beginPath();
        ctx.moveTo(-10, yOff * 0.6);
        ctx.quadraticCurveTo(-24, yOff + wave, -40, yOff * 1.1 - wave * 0.8);
        ctx.stroke();
      }
      // Radial-shaded 3D mantle dome
      const mGrad = ctx.createRadialGradient(8, -5, 2, 4, 0, 22);
      mGrad.addColorStop(0, prey.data.accent);
      mGrad.addColorStop(0.55, prey.data.color);
      mGrad.addColorStop(1, '#4c1d33');
      ctx.fillStyle = mGrad;
      ctx.beginPath();
      ctx.ellipse(4, 0, 21, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 228, 236, 0.38)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(4, -1, 18, 9.2, 0, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      // Front-layer brighter arms
      ctx.strokeStyle = prey.data.color;
      ctx.lineWidth = 3.5;
      for (let i = 1; i < 6; i += 2) {
        const yOff = (i - 2.5) * 3.2;
        const wave = Math.sin(time * 9 + i * 0.9) * 5;
        ctx.beginPath();
        ctx.moveTo(-10, yOff * 0.6);
        ctx.quadraticCurveTo(-24, yOff + wave, -40, yOff * 1.1 - wave * 0.8);
        ctx.stroke();
      }
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(11, -4, 3.1, 0, Math.PI * 2);
      ctx.arc(11, 4, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(11.8, -4, 1.6, 0, Math.PI * 2);
      ctx.arc(11.8, 4, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(12.3, -4.5, 0.6, 0, Math.PI * 2);
      ctx.arc(12.3, 3.5, 0.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const swell = 0.92 + (prey.mantleExpand ?? 0.7) * 0.16;
      ctx.lineCap = 'round';
      // Back-layer dimmer resting arms
      ctx.strokeStyle = 'rgba(131, 56, 86, 0.68)';
      ctx.lineWidth = 3.4;
      for (let i = 0; i < 6; i += 2) {
        const ang = (i / 5 - 0.5) * 1.4;
        ctx.beginPath();
        ctx.moveTo(-4, 6);
        ctx.quadraticCurveTo(
          -18 + Math.cos(ang) * 8,
          16 + Math.sin(time * 4.5 + i) * 4,
          -26 + i * 9.5,
          22 + Math.cos(time * 3.8 + i) * 3
        );
        ctx.stroke();
      }
      // Radial-shaded 3D dome mantle
      const domeGrad = ctx.createRadialGradient(-5, -11, 2, 0, -4, 19);
      domeGrad.addColorStop(0, prey.data.accent);
      domeGrad.addColorStop(0.55, prey.data.color);
      domeGrad.addColorStop(1, '#4c1d33');
      ctx.fillStyle = domeGrad;
      ctx.beginPath();
      ctx.ellipse(0, -4, 17 * swell, 18 / Math.sqrt(swell), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 228, 236, 0.36)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, -5, 14.5 * swell, 15 / Math.sqrt(swell), 0, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      // Front-layer brighter arms
      ctx.strokeStyle = prey.data.color;
      ctx.lineWidth = 4.0;
      for (let i = 1; i < 6; i += 2) {
        const ang = (i / 5 - 0.5) * 1.4;
        ctx.beginPath();
        ctx.moveTo(-4, 6);
        ctx.quadraticCurveTo(
          -18 + Math.cos(ang) * 8,
          16 + Math.sin(time * 4.5 + i) * 4,
          -26 + i * 9.5,
          22 + Math.cos(time * 3.8 + i) * 3
        );
        ctx.stroke();
      }
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-6, 0, 3.5, 0, Math.PI * 2);
      ctx.arc(6, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(-6, 0, 1.8, 0, Math.PI * 2);
      ctx.arc(6, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-5.4, -0.6, 0.65, 0, Math.PI * 2);
      ctx.arc(6.6, -0.6, 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'halibut') {
    const tail = Math.sin(time * 5.2) * 5;
    const hGrad = ctx.createLinearGradient(0, -20, 0, 20);
    hGrad.addColorStop(0, '#525c44');
    hGrad.addColorStop(0.38, '#8a9274');
    hGrad.addColorStop(0.75, prey.data.color);
    hGrad.addColorStop(1, '#3a4230');
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.moveTo(32, 0);
    ctx.quadraticCurveTo(10, -20, -20, -6);
    ctx.lineTo(-34, -12 + tail);
    ctx.lineTo(-29, tail * 0.3);
    ctx.lineTo(-34, 12 + tail);
    ctx.lineTo(-20, 6);
    ctx.quadraticCurveTo(10, 20, 32, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = prey.data.accent;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Camouflage mottles + dorsal rim
    ctx.fillStyle = 'rgba(218, 228, 196, 0.25)';
    for (const [mx, my, mr] of [[-4, -5, 2.4], [8, 4, 2.8], [-12, 3, 2.0]] as const) {
      ctx.beginPath();
      ctx.ellipse(mx, my, mr * 1.3, mr * 0.8, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(226, 236, 208, 0.36)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(28, -2);
    ctx.quadraticCurveTo(8, -18, -18, -5);
    ctx.stroke();
    // Double eyes with speculars
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(20, -4, 2.2, 0, Math.PI * 2);
    ctx.arc(16, -7, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(20.7, -4.7, 0.75, 0, Math.PI * 2);
    ctx.arc(16.6, -7.6, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (
    id === 'arctic_cod' ||
    id === 'silverfish' ||
    id === 'abyssal_grenadier' ||
    id === 'japanese_anchovy' ||
    id === 'japanese_sardine' ||
    id === 'chub_mackerel'
  ) {
    // Tier B 2-layer school: shared countershaded gradient for front layer + dimmer smaller back layer
    const frontGrad = ctx.createLinearGradient(0, -6.5, 0, 6.5);
    frontGrad.addColorStop(0, '#334e6e');
    frontGrad.addColorStop(0.36, '#9ad4f0');
    frontGrad.addColorStop(0.68, '#f0f9ff');
    frontGrad.addColorStop(1, '#9ab8cc');

    const backOffsets: ReadonlyArray<readonly [number, number]> = [
      [-26, -18],
      [25, -16],
      [-2, 19],
    ];
    const frontOffsets: ReadonlyArray<readonly [number, number]> = [
      [0, 0],
      [-20, -14],
      [18, -11],
      [-14, 14],
      [14, 12],
    ];

    const drawSchoolFish = (ox: number, oy: number, idx: number, isBack: boolean): void => {
      ctx.save();
      ctx.translate(ox, oy + Math.sin(time * 6.5 + idx * 1.1) * 3.5);
      if (isBack) {
        ctx.scale(0.78, 0.78);
        ctx.globalAlpha *= 0.56;
        ctx.fillStyle = '#689cc0';
      } else {
        ctx.fillStyle = frontGrad;
      }
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.quadraticCurveTo(4, -6.5, -14, -2);
      ctx.lineTo(-20, -5.5);
      ctx.lineTo(-17, 0);
      ctx.lineTo(-20, 5.5);
      ctx.lineTo(-14, 2);
      ctx.quadraticCurveTo(4, 6.5, 15, 0);
      ctx.closePath();
      ctx.fill();
      if (!isBack) {
        ctx.strokeStyle = 'rgba(30, 58, 95, 0.52)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(14, -0.5);
        ctx.quadraticCurveTo(4, -6.3, -13, -2);
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(9.5, -1.2, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(10.0, -1.7, 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    backOffsets.forEach(([ox, oy], idx) => drawSchoolFish(ox, oy, idx + 10, true));
    frontOffsets.forEach(([ox, oy], idx) => drawSchoolFish(ox, oy, idx, false));
  } else if (id === 'antarctic_krill') {
    const backOffsets: ReadonlyArray<readonly [number, number]> = [
      [-26, -18],
      [24, -16],
      [-22, 6],
      [2, 20],
    ];
    const frontOffsets: ReadonlyArray<readonly [number, number]> = [
      [0, 0],
      [-22, -13],
      [18, -10],
      [-15, 14],
      [16, 13],
      [-4, -20],
    ];
    const drawKrill = (ox: number, oy: number, idx: number, isBack: boolean): void => {
      ctx.save();
      ctx.translate(ox, oy + Math.sin(time * 7.2 + idx * 1.3) * 3.2);
      if (isBack) {
        ctx.scale(0.76, 0.76);
        ctx.globalAlpha *= 0.54;
      }
      ctx.fillStyle = isBack ? '#d96a7a' : idx % 2 === 0 ? '#ff7b89' : '#fda4af';
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 3.2, -0.06, 0, Math.PI * 2);
      ctx.fill();
      if (!isBack) {
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.ellipse(2.5, -0.5, 4.5, 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 241, 242, 0.65)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.ellipse(0, -1, 8, 2.2, -0.06, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 228, 230, 0.75)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(9, -1);
        ctx.lineTo(15, -4);
        ctx.moveTo(9, 1);
        ctx.lineTo(14, 3.5);
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(8.2, -0.8, 1.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(8.5, -1.1, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };
    backOffsets.forEach(([ox, oy], idx) => drawKrill(ox, oy, idx + 8, true));
    frontOffsets.forEach(([ox, oy], idx) => drawKrill(ox, oy, idx, false));
  } else if (id === 'antarctic_lanternfish') {
    const frontGrad = ctx.createLinearGradient(0, -6.5, 0, 6.5);
    frontGrad.addColorStop(0, '#1e3a8a');
    frontGrad.addColorStop(0.42, '#60a5fa');
    frontGrad.addColorStop(0.75, '#dbeafe');
    frontGrad.addColorStop(1, '#64748b');

    const backOffsets: ReadonlyArray<readonly [number, number]> = [
      [-26, -18],
      [25, -16],
      [-2, 19],
    ];
    const frontOffsets: ReadonlyArray<readonly [number, number]> = [
      [0, 0],
      [-21, -13],
      [19, -11],
      [-14, 15],
      [16, 12],
    ];
    const drawLantern = (ox: number, oy: number, idx: number, isBack: boolean): void => {
      ctx.save();
      ctx.translate(ox, oy + Math.sin(time * 6.0 + idx * 1.15) * 3.6);
      if (isBack) {
        ctx.scale(0.78, 0.78);
        ctx.globalAlpha *= 0.56;
        ctx.fillStyle = '#3b6cb5';
      } else {
        ctx.fillStyle = frontGrad;
      }
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.quadraticCurveTo(4, -6.5, -14, -2);
      ctx.lineTo(-20, -5.5);
      ctx.lineTo(-17, 0);
      ctx.lineTo(-20, 5.5);
      ctx.lineTo(-14, 2);
      ctx.quadraticCurveTo(4, 6.5, 15, 0);
      ctx.closePath();
      ctx.fill();
      if (!isBack) {
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(13, -0.8);
        ctx.quadraticCurveTo(3, -6, -12, -1.8);
        ctx.stroke();
        // Glowing cyan ventral photophores
        ctx.fillStyle = '#7ef9ff';
        for (const px of [-6, -1, 4, 8]) {
          ctx.beginPath();
          ctx.arc(px, 3.3, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(9.5, -1.2, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(10.0, -1.7, 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };
    backOffsets.forEach(([ox, oy], idx) => drawLantern(ox, oy, idx + 8, true));
    frontOffsets.forEach(([ox, oy], idx) => drawLantern(ox, oy, idx, false));
  } else if (id === 'lions_mane_jelly') {
    const pulse = Math.sin(time * 2.6) * 0.12;
    const bellR = 24 * (1 + pulse * 0.35);
    const bellH = 14 * (1 - pulse * 0.4);
    // Back tentacle layer (Tier B depth layering)
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.42)';
    ctx.lineWidth = 1.6;
    for (let i = -3; i <= 3; i++) {
      const ox = i * 5.2;
      ctx.beginPath();
      ctx.moveTo(ox, 2);
      ctx.bezierCurveTo(
        ox - 6 + Math.sin(time * 2.2 + i) * 5,
        18,
        ox + 7 + Math.cos(time * 1.9 + i) * 6,
        34,
        ox - 2 + Math.sin(time * 2.4 + i) * 7,
        48
      );
      ctx.stroke();
    }
    // Shaded bell
    const bellGrad = ctx.createRadialGradient(-4, -bellH * 0.55, 2, 0, -2, bellR);
    bellGrad.addColorStop(0, '#fed7aa');
    bellGrad.addColorStop(0.45, '#f97316');
    bellGrad.addColorStop(1, 'rgba(194, 65, 12, 0.78)');
    ctx.fillStyle = bellGrad;
    ctx.beginPath();
    ctx.ellipse(0, -2, bellR, bellH, 0, Math.PI, 0);
    ctx.quadraticCurveTo(bellR * 0.5, 4, 0, 2);
    ctx.quadraticCurveTo(-bellR * 0.5, 4, -bellR, -2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 237, 213, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Front oral arms
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
    ctx.lineWidth = 2.1;
    for (let i = -1; i <= 1; i++) {
      const ox = i * 6;
      ctx.beginPath();
      ctx.moveTo(ox, 2);
      ctx.quadraticCurveTo(ox + Math.sin(time * 2.8 + i) * 6, 18, ox + Math.cos(time * 2.3 + i) * 5, 34);
      ctx.stroke();
    }
  } else if (id === 'moon_jelly') {
    const pulse = Math.sin(time * 3.0 + 0.8) * 0.13;
    const bellR = 20 * (1 + pulse * 0.35);
    const bellH = 12 * (1 - pulse * 0.4);
    // Back fine fringe
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.38)';
    ctx.lineWidth = 1;
    for (let i = -4; i <= 4; i++) {
      const ox = i * 4.2;
      ctx.beginPath();
      ctx.moveTo(ox, 1);
      ctx.quadraticCurveTo(ox + Math.sin(time * 3.1 + i) * 3, 10, ox + Math.cos(time * 2.4 + i) * 4, 19);
      ctx.stroke();
    }
    // Translucent dome
    const moonGrad = ctx.createRadialGradient(-3, -bellH * 0.5, 2, 0, -2, bellR);
    moonGrad.addColorStop(0, 'rgba(240, 249, 255, 0.88)');
    moonGrad.addColorStop(0.6, 'rgba(147, 197, 253, 0.55)');
    moonGrad.addColorStop(1, 'rgba(56, 189, 248, 0.32)');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.ellipse(0, -2, bellR, bellH, 0, Math.PI, 0);
    ctx.quadraticCurveTo(0, 3, -bellR, -2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.78)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // 4-leaf-clover horseshoe gonads
    ctx.strokeStyle = 'rgba(249, 168, 212, 0.78)';
    ctx.lineWidth = 1.5;
    for (const [gx, gy] of [[-5, -5], [5, -5], [-3, -2], [3, -2]] as const) {
      ctx.beginPath();
      ctx.arc(gx, gy, 2.4, 0.3, Math.PI * 1.7);
      ctx.stroke();
    }
  } else if (id === 'pyrosome') {
    const bob = Math.sin(time * 1.8) * 2.5;
    ctx.save();
    ctx.translate(0, bob);
    ctx.rotate(-0.18);
    // Self-lit bioluminescent halo
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
    glow.addColorStop(0, 'rgba(56, 232, 255, 0.42)');
    glow.addColorStop(0.55, 'rgba(125, 211, 252, 0.16)');
    glow.addColorStop(1, 'rgba(56, 232, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(0, 0, 38, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    // Colonial tube body (distinct cylindrical tunicate, never a bell jelly)
    const tubeGrad = ctx.createLinearGradient(0, -8, 0, 8);
    tubeGrad.addColorStop(0, 'rgba(224, 242, 254, 0.9)');
    tubeGrad.addColorStop(0.5, 'rgba(56, 232, 255, 0.65)');
    tubeGrad.addColorStop(1, 'rgba(14, 116, 144, 0.72)');
    ctx.fillStyle = tubeGrad;
    ctx.beginPath();
    ctx.moveTo(-26, -6);
    ctx.lineTo(20, -7.5);
    ctx.quadraticCurveTo(28, 0, 20, 7.5);
    ctx.lineTo(-26, 6);
    ctx.ellipse(-26, 0, 3.2, 6, 0, Math.PI * 0.5, Math.PI * 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Zooid rings along colony wall
    ctx.fillStyle = '#e0f2fe';
    for (let x = -20; x <= 16; x += 6) {
      for (const y of [-3.2, 0, 3.2]) {
        ctx.beginPath();
        ctx.arc(x + (y === 0 ? 3 : 0), y, 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  } else if (id === 'grenadier') {
    const frontGrad = ctx.createLinearGradient(0, -9, 0, 9);
    frontGrad.addColorStop(0, '#334155');
    frontGrad.addColorStop(0.42, prey.data.color);
    frontGrad.addColorStop(0.75, prey.data.accent);
    frontGrad.addColorStop(1, '#1e293b');
    const backOffsets: ReadonlyArray<readonly [number, number]> = [
      [-26, -20],
      [22, 16],
    ];
    const frontOffsets: ReadonlyArray<readonly [number, number]> = [
      [0, 0],
      [-22, -16],
      [18, -14],
      [-14, 16],
    ];
    const drawRattail = (ox: number, oy: number, idx: number, isBack: boolean): void => {
      ctx.save();
      ctx.translate(ox, oy + Math.sin(time * 5 + idx) * 4);
      if (isBack) {
        ctx.scale(0.78, 0.78);
        ctx.globalAlpha *= 0.55;
        ctx.fillStyle = '#475569';
      } else {
        ctx.fillStyle = frontGrad;
      }
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.quadraticCurveTo(4, -9, -22, 0);
      ctx.quadraticCurveTo(4, 9, 16, 0);
      ctx.closePath();
      ctx.fill();
      if (!isBack) {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(14, -1);
        ctx.quadraticCurveTo(3, -8, -16, -1.5);
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(9, -2, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(9.5, -2, 1.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(10.0, -2.5, 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };
    backOffsets.forEach(([ox, oy], idx) => drawRattail(ox, oy, idx + 8, true));
    frontOffsets.forEach(([ox, oy], idx) => drawRattail(ox, oy, idx, false));
  } else {
    const tail = Math.sin(time * 6) * 6;
    // Far darkened pectoral fin
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(8, 6);
    ctx.lineTo(0, 17);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.fill();

    // Cylindrical countershaded body (dark back -> rich midtone -> pale belly bounce)
    const bodyGrad = ctx.createLinearGradient(0, -18, 0, 18);
    bodyGrad.addColorStop(0, '#273549');
    bodyGrad.addColorStop(0.38, prey.data.color);
    bodyGrad.addColorStop(0.75, prey.data.accent);
    bodyGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(34, 0);
    ctx.quadraticCurveTo(10, -18, -24, -7);
    ctx.lineTo(-38, -14 + tail);
    ctx.lineTo(-34, tail * 0.4);
    ctx.lineTo(-38, 14 + tail);
    ctx.lineTo(-24, 7);
    ctx.quadraticCurveTo(10, 18, 34, 0);
    ctx.closePath();
    ctx.fill();

    // Dorsal fin + sunlit dorsal rim light
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(2, -13);
    ctx.lineTo(-10, -22);
    ctx.lineTo(-16, -10);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.44)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(30, -2);
    ctx.quadraticCurveTo(8, -16.5, -22, -6.5);
    ctx.stroke();

    // Near lit pectoral fin
    ctx.fillStyle = prey.data.accent;
    ctx.beginPath();
    ctx.moveTo(6, 5);
    ctx.lineTo(-4, 16);
    ctx.lineTo(-8, 5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(20, -4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(21, -4, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(21.7, -4.7, 0.75, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/** Draws a spinning bioluminescent cyan/violet "burglar alarm" ring fired by startled Crown and Comb Jellies. */
export function drawBurglarAlarmRing(
  ctx: CanvasRenderingContext2D,
  rctx: CreatureRenderContext,
  cy: number,
  alarm: BurglarAlarmPhase,
  flipUpright: boolean
): void {
  if (!alarm.active || alarm.intensity <= 0.02) return;
  ctx.save();
  ctx.translate(0, cy);

  const ring1 = 20 * alarm.ringRadiusScale;
  const ring2Phase = (alarm.ringRadiusScale - 1 + 0.82) % 1.65;
  const ring2 = 16 * (1 + ring2Phase);
  ctx.strokeStyle = `rgba(34, 211, 238, ${0.72 * alarm.intensity})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, ring1, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `rgba(192, 132, 252, ${0.58 * alarm.intensity})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, ring2, 0, Math.PI * 2);
  ctx.stroke();

  const orbitR = 21;
  for (let i = 0; i < 8; i++) {
    const a = alarm.spinRad + (i * Math.PI * 2) / 8;
    const trail = a - 0.34;
    const isEven = i % 2 === 0;
    ctx.strokeStyle = isEven
      ? `rgba(56, 232, 255, ${0.9 * alarm.intensity})`
      : `rgba(216, 180, 254, ${0.86 * alarm.intensity})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, orbitR, trail, a);
    ctx.stroke();

    const nx = Math.cos(a) * orbitR;
    const ny = Math.sin(a) * orbitR;
    rctx.drawGlowSprite(
      ctx,
      nx,
      ny,
      8,
      8,
      isEven ? 'alarm_cyan' : 'alarm_purple',
      isEven ? 34 : 192,
      isEven ? 211 : 132,
      isEven ? 238 : 252,
      0.65 * alarm.intensity
    );
    ctx.fillStyle = `rgba(255, 255, 255, ${0.95 * alarm.intensity})`;
    ctx.beginPath();
    ctx.arc(nx, ny, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  if (alarm.intensity > 0.32) {
    ctx.save();
    if (flipUpright) ctx.scale(-1, 1);
    ctx.font = '700 11.5px "Outfit", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = `rgba(4, 12, 28, ${0.9 * alarm.intensity})`;
    ctx.lineWidth = 3.4;
    ctx.strokeText('BURGLAR ALARM', 0, -38);
    ctx.fillStyle = `rgba(224, 249, 255, ${0.96 * alarm.intensity})`;
    ctx.fillText('BURGLAR ALARM', 0, -38);
    ctx.restore();
  }

  ctx.restore();
}

const COMB_GLOW_PALETTE: ReadonlyArray<readonly [number, number, number]> = [
  [255, 77, 77], [255, 166, 77], [255, 255, 77], [166, 255, 77],
  [77, 255, 77], [77, 255, 166], [77, 255, 255], [77, 166, 255],
  [77, 77, 255], [166, 77, 255], [255, 77, 255], [255, 77, 166],
];

/**
 * Exhaustive compile-time lookup table mapping every `WildlifeKind` to its canvas sprite drawer.
 * Using `Record<WildlifeKind, CreatureDrawFn>` ensures TypeScript rejects any missing species variant.
 */
export const CREATURE_RENDERERS: Record<WildlifeKind, CreatureDrawFn> = {
  penguin: ({ ctx, t }) => {
    const flap = Math.sin(t * 10) * 6;
    // Far flipper (behind body, darker)
    ctx.fillStyle = '#090f1d';
    ctx.beginPath();
    ctx.ellipse(5, 4 - flap * 0.25, 9, 3, 0.55, 0, Math.PI * 2);
    ctx.fill();
    // Cylindrical countershaded body
    const g = ctx.createLinearGradient(0, -10, 0, 10);
    g.addColorStop(0, '#0f172a');
    g.addColorStop(0.45, '#334155');
    g.addColorStop(1, '#1e293b');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Dorsal rim highlight
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, -1, 19, 8.2, 0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    // Shaded white belly
    const bg = ctx.createLinearGradient(0, -1, 0, 9.5);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(0, 3.5, 17, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(12, 1, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(21, -1);
    ctx.lineTo(29, 1);
    ctx.lineTo(21, 3);
    ctx.closePath();
    ctx.fill();
    // Eye + specular
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(16, -2.2, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(16.6, -2.8, 0.65, 0, Math.PI * 2);
    ctx.fill();
    // Near flipper (lighter, overlapping body)
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(2, 5 + flap * 0.35, 10, 3.5, 0.4, 0, Math.PI * 2);
    ctx.fill();
  },

  krill: ({ ctx, t }) => {
    // Tier B 3D school volume: dimmer, smaller back layer + crisp shaded front layer with antennae & tail fan
    for (let pass = 0; pass < 2; pass++) {
      const isFront = pass === 1;
      for (let i = 0; i < 9; i++) {
        if ((i % 2 === 1) !== isFront) continue;
        const kx = Math.cos(i * 1.7 + t) * (isFront ? 20 : 23);
        const ky = Math.sin(i * 2.1 + t * 1.4) * (isFront ? 12 : 14);
        const sc = isFront ? 1 : 0.72;
        if (isFront) {
          const kg = ctx.createLinearGradient(kx, ky - 2.6, kx, ky + 2.6);
          kg.addColorStop(0, '#ffd1d7');
          kg.addColorStop(0.5, '#ff8e9c');
          kg.addColorStop(1, 'rgba(204, 86, 106, 0.72)');
          ctx.fillStyle = kg;
        } else {
          ctx.fillStyle = 'rgba(204, 86, 106, 0.64)';
        }
        ctx.beginPath();
        ctx.ellipse(kx, ky, 5.2 * sc, 2.3 * sc, 0.15, 0, Math.PI * 2);
        ctx.fill();
        if (isFront) {
          // Tail fan
          ctx.fillStyle = 'rgba(255, 175, 185, 0.72)';
          ctx.beginPath();
          ctx.moveTo(kx - 4.4, ky + 0.4);
          ctx.lineTo(kx - 7.8, ky - 1.5);
          ctx.lineTo(kx - 7.4, ky + 1.8);
          ctx.closePath();
          ctx.fill();
          // Dorsal carapace rim + delicate antennae
          ctx.strokeStyle = 'rgba(255, 232, 236, 0.55)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(kx - 3.5, ky - 1.2);
          ctx.quadraticCurveTo(kx, ky - 2.3, kx + 3.5, ky - 0.8);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255, 214, 222, 0.46)';
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(kx + 4.4, ky - 0.3);
          ctx.quadraticCurveTo(kx + 7.5, ky - 2.4, kx + 9.2, ky - 1.5);
          ctx.moveTo(kx + 4.4, ky + 0.2);
          ctx.quadraticCurveTo(kx + 7.2, ky + 1.4, kx + 8.6, ky + 1.8);
          ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(kx + 4.1, ky - 0.3, 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  },

  seal: ({ ctx, t }) => {
    const wag = Math.sin(t * 5) * 4;
    const g = ctx.createLinearGradient(0, -12, 0, 12);
    g.addColorStop(0, '#5a6e86');
    g.addColorStop(0.45, '#8fa2ba');
    g.addColorStop(1, '#475569');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 238, 250, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, -1, 22, 9.8, 0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(20, -2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(-34, -8 + wag);
    ctx.lineTo(-34, 8 + wag);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(23, -4, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(23.7, -4.7, 0.75, 0, Math.PI * 2);
    ctx.fill();
  },

  crabeater_seal: ({ ctx, t }) => {
    const wag = Math.sin(t * 5.2) * 4;
    const g = ctx.createLinearGradient(0, -11, 0, 11);
    g.addColorStop(0, '#a6a095');
    g.addColorStop(0.45, '#d8d3c9');
    g.addColorStop(1, '#8c867c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ebe6dc';
    ctx.beginPath();
    ctx.ellipse(4, 3, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#bfb9ae';
    ctx.beginPath();
    ctx.arc(22, -2, 8.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(-34, -7 + wag);
    ctx.lineTo(-34, 7 + wag);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(25, -3.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(25.7, -4.2, 0.75, 0, Math.PI * 2);
    ctx.fill();
  },

  leopard_seal: ({ ctx, t }) => {
    const wag = Math.sin(t * 4.4) * 5;
    const g = ctx.createLinearGradient(0, -12, 0, 12);
    g.addColorStop(0, '#334155');
    g.addColorStop(0.42, '#64748b');
    g.addColorStop(1, '#334155');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 32, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.ellipse(2, 4, 24, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    for (const [sx, sy] of [[-10, 2], [-2, 4], [8, 3], [16, 2]] as const) {
      ctx.beginPath();
      ctx.arc(sx, sy, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(30, -2, 12, 7.5, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-28, 0);
    ctx.lineTo(-42, -9 + wag);
    ctx.lineTo(-42, 9 + wag);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(32, -4, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(32.7, -4.7, 0.75, 0, Math.PI * 2);
    ctx.fill();
  },

  orca: ({ ctx, t }) => {
    const tail = Math.sin(t * 4.5) * 6;
    // Far pectoral flipper behind body
    ctx.fillStyle = '#070d19';
    ctx.beginPath();
    ctx.ellipse(14, 15, 9, 4.5, 0.65, 0, Math.PI * 2);
    ctx.fill();
    // Cylindrical glossy black-slate body
    const g = ctx.createLinearGradient(0, -16, 0, 16);
    g.addColorStop(0, '#09101f');
    g.addColorStop(0.36, '#233550');
    g.addColorStop(0.74, '#0f172a');
    g.addColorStop(1, '#060a14');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 42, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    // Curved dorsal fin
    ctx.beginPath();
    ctx.moveTo(7, -14);
    ctx.quadraticCurveTo(-5, -24, -14, -38);
    ctx.quadraticCurveTo(-11, -24, -8, -14);
    ctx.closePath();
    ctx.fill();
    // 3/4 horizontal tail flukes (darker foreshortened far lobe + shaded near lobe)
    ctx.fillStyle = '#070d19';
    ctx.beginPath();
    ctx.moveTo(-34, -2);
    ctx.quadraticCurveTo(-40, -10 + tail * 0.6, -50, -9 + tail * 0.9);
    ctx.quadraticCurveTo(-45, -2 + tail * 0.3, -42, tail * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#142034';
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.quadraticCurveTo(-42, 0 + tail * 0.25, -43, tail * 0.25);
    ctx.quadraticCurveTo(-47, 7 + tail * 0.6, -55, 13 + tail);
    ctx.quadraticCurveTo(-42, 10 + tail * 0.45, -34, 2.5);
    ctx.closePath();
    ctx.fill();
    // Dorsal rim highlight
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, -1.5, 37, 13.5, 0, Math.PI * 1.15, Math.PI * 1.88);
    ctx.stroke();
    // Countershaded white belly & eye patch
    const wg = ctx.createLinearGradient(0, 2, 0, 14);
    wg.addColorStop(0, '#f8fafc');
    wg.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.ellipse(6, 8, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(24, -4, 6, 3, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Near pectoral flipper
    ctx.fillStyle = '#162338';
    ctx.beginPath();
    ctx.ellipse(8, 14, 10, 5, 0.45, 0, Math.PI * 2);
    ctx.fill();
  },

  comb_jelly: ({ ctx, rctx, c, t }) => {
    const hue = (t * 80) % 360;
    const hueIdx = Math.round(hue / 30) % 12;
    const [cr, cg, cb] = COMB_GLOW_PALETTE[hueIdx]!;
    rctx.drawGlowSprite(ctx, 0, 0, 26, 31, `comb_${hueIdx}`, cr, cg, cb, 0.50);
    // Translucent 3D glass bell with inner crown highlight + trailing velocity-lagged ribbons
    const dome = ctx.createRadialGradient(-4, -7, 2, 0, 0, 19);
    dome.addColorStop(0, 'rgba(255, 255, 255, 0.50)');
    dome.addColorStop(0.45, 'rgba(186, 244, 255, 0.24)');
    dome.addColorStop(0.85, 'rgba(56, 189, 248, 0.14)');
    dome.addColorStop(1, 'rgba(186, 244, 255, 0.34)');
    ctx.fillStyle = dome;
    ctx.strokeStyle = `hsla(${hue}, 100%, 72%, 0.85)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let tIdx = -1; tIdx <= 1; tIdx += 2) {
      const lag = computeSpringLagOffset(c.vx, c.vy, t, tIdx, 1.1);
      ctx.strokeStyle = `hsla(${(hue + tIdx * 40 + 360) % 360}, 95%, 76%, 0.45)`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(tIdx * 4, 17);
      ctx.quadraticCurveTo(tIdx * 5 + lag.dx * 0.5, 25 + lag.dy * 0.4, tIdx * 6 + lag.dx, 34 + lag.dy);
      ctx.stroke();
    }
    for (let r = -1; r <= 1; r++) {
      ctx.strokeStyle = `hsla(${(hue + r * 70 + 360) % 360}, 100%, 72%, 0.92)`;
      ctx.beginPath();
      ctx.moveTo(r * 6, -14);
      ctx.quadraticCurveTo(r * 7.5, 0, r * 6, 14);
      ctx.stroke();
    }
    const alarm = computeBurglarAlarmPhase(c.alarmTimer ?? 0);
    drawBurglarAlarmRing(ctx, rctx, 0, alarm, c.vx < 0);
  },

  lanternfish: ({ ctx, rctx, c, t }) => {
    const ci = computeCounterIlluminationIntensity(c.depth);
    const boost = c.flashTimer > 0 ? Math.min(1, ci + c.flashTimer * 0.6) : ci;
    // Back/front school volume layering (idx 1 & 2 slightly smaller/dimmer in back)
    const pts: ReadonlyArray<readonly [number, number, number]> = [
      [-18, -10, 0.78],
      [16, -9, 0.82],
      [0, 0, 1.0],
      [-10, 12, 0.96],
    ];
    pts.forEach(([ox, oy, sc], idx) => {
      const isBack = sc < 0.9;
      ctx.save();
      ctx.translate(ox, oy + Math.sin(t * 6 + idx) * 3);
      ctx.scale(sc, sc);
      if (isBack) ctx.globalAlpha *= 0.68;
      if (boost > 0.2) {
        const veil = ctx.createLinearGradient(0, 2, 0, 15);
        veil.addColorStop(0, `rgba(126, 249, 255, ${0.36 * boost})`);
        veil.addColorStop(1, 'rgba(56, 232, 255, 0)');
        ctx.fillStyle = veil;
        ctx.beginPath();
        ctx.ellipse(0, 8, 9.5, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Two-tone countershaded silver-blue body
      const fg = ctx.createLinearGradient(0, -4.5, 0, 4.5);
      fg.addColorStop(0, '#1e3a8a');
      fg.addColorStop(0.45, '#60a5fa');
      fg.addColorStop(1, '#dbeafe');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      rctx.drawGlowSprite(ctx, -0.5, 3, 10, 5.5, 'cyan_glow', 56, 232, 255, 0.36 * (0.4 + 0.6 * boost));
      ctx.fillStyle = `rgba(126, 249, 255, ${0.35 + 0.65 * boost})`;
      for (let p = -5; p <= 4; p += 3) {
        ctx.beginPath();
        ctx.arc(p, 3, 1.15 + boost * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(6.5, -0.8, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(6.9, -1.2, 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  },

  icefish: ({ ctx, rctx, c, t, pitch, xrayMode, heroDistPx }) => {
    const xrayAlpha = computeIcefishXrayAlpha(xrayMode, heroDistPx);
    const bodyAlpha = xrayAlpha > 0 ? 0.24 : 0.48;
    const glassGrad = ctx.createLinearGradient(0, -10, 0, 10);
    glassGrad.addColorStop(0, `rgba(235, 250, 255, ${(bodyAlpha * 1.18).toFixed(2)})`);
    glassGrad.addColorStop(0.5, `rgba(175, 230, 252, ${(bodyAlpha * 0.65).toFixed(2)})`);
    glassGrad.addColorStop(1, `rgba(120, 198, 236, ${(bodyAlpha * 0.92).toFixed(2)})`);
    ctx.fillStyle = glassGrad;
    ctx.strokeStyle = `rgba(230, 250, 255, ${xrayAlpha > 0 ? 0.92 : 0.85})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.quadraticCurveTo(4, -10, -24, -4);
    ctx.lineTo(-32, -10);
    ctx.lineTo(-32, 10);
    ctx.lineTo(-24, 4);
    ctx.quadraticCurveTo(4, 10, 28, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Transmitted light dorsal rim + translucent dorsal & pectoral fins
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(24, -2);
    ctx.quadraticCurveTo(4, -8.5, -20, -3.5);
    ctx.stroke();

    ctx.fillStyle = `rgba(224, 242, 254, ${xrayAlpha > 0 ? 0.28 : 0.36})`;
    ctx.beginPath();
    ctx.moveTo(2, -7);
    ctx.lineTo(-9, -15);
    ctx.lineTo(-14, -6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = `rgba(186, 230, 253, ${xrayAlpha > 0 ? 0.25 : 0.34})`;
    ctx.beginPath();
    ctx.moveTo(7, 2);
    ctx.quadraticCurveTo(2, 9, -6, 10);
    ctx.quadraticCurveTo(-2, 4, 2, 1);
    ctx.closePath();
    ctx.fill();

    if (xrayAlpha > 0) {
      ctx.strokeStyle = `rgba(224, 242, 254, ${0.72 * xrayAlpha})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-25, 0);
      ctx.lineTo(14, -1);
      for (let rx = -14; rx <= 4; rx += 4.5) {
        ctx.moveTo(rx, -1);
        ctx.lineTo(rx - 1.5, 4.5);
        ctx.moveTo(rx, -1);
        ctx.lineTo(rx - 1.5, -5.5);
      }
      ctx.stroke();

      ctx.strokeStyle = `rgba(248, 250, 252, ${0.92 * xrayAlpha})`;
      ctx.lineWidth = 1.3;
      for (let g = 0; g < 3; g++) {
        ctx.beginPath();
        ctx.arc(10 - g * 2.2, 0, 4.2, -0.75, 0.75);
        ctx.stroke();
      }

      ctx.strokeStyle = `rgba(125, 211, 252, ${0.78 * xrayAlpha})`;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(4, 2.5);
      ctx.lineTo(-22, 1.5);
      ctx.stroke();

      const beat = 1 + 0.16 * Math.sin(t * 7.2);
      ctx.save();
      ctx.translate(4.5, 2.2);
      ctx.scale(beat, beat);
      rctx.drawGlowSprite(ctx, 0, 0, 9, 9, 'ice_heart', 186, 230, 253, 0.58 * xrayAlpha);
      ctx.fillStyle = `rgba(186, 230, 253, ${0.88 * xrayAlpha})`;
      ctx.strokeStyle = `rgba(240, 249, 255, ${0.95 * xrayAlpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = `rgba(255, 255, 255, ${0.92 * xrayAlpha})`;
      ctx.beginPath();
      ctx.arc(-0.9, -0.9, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (heroDistPx >= 78 && heroDistPx <= 240) {
        ctx.save();
        if (Math.abs(pitch) > 0.005) ctx.rotate(-pitch);
        if (c.vx < 0) ctx.scale(-1, 1);
        ctx.font = '700 11.5px "Outfit", "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = `rgba(4, 12, 28, ${0.9 * xrayAlpha})`;
        ctx.lineWidth = 3.4;
        ctx.strokeText('Clear Blood • 0% Hemoglobin', 0, -24);
        ctx.fillStyle = `rgba(240, 249, 255, ${0.98 * xrayAlpha})`;
        ctx.fillText('Clear Blood • 0% Hemoglobin', 0, -24);
        ctx.restore();
      }
    }

    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(17, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(17.3, -2, 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(17.8, -2.6, 0.55, 0, Math.PI * 2);
    ctx.fill();
  },

  shark: ({ ctx, t }) => {
    const wag = Math.sin(t * 2.5) * 6;
    // Far pectoral fin (behind body)
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(8, 9);
    ctx.lineTo(-4, 21);
    ctx.lineTo(-10, 9);
    ctx.closePath();
    ctx.fill();
    // Cylindrical countershaded body
    const g = ctx.createLinearGradient(0, -18, 0, 16);
    g.addColorStop(0, '#1e293b');
    g.addColorStop(0.38, '#5b6c82');
    g.addColorStop(0.76, '#334155');
    g.addColorStop(1, '#172030');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(46, 0);
    ctx.quadraticCurveTo(10, -18, -36, -6);
    ctx.lineTo(-56, -16 + wag);
    ctx.lineTo(-46, wag * 0.4);
    ctx.lineTo(-52, 12 + wag);
    ctx.lineTo(-36, 7);
    ctx.quadraticCurveTo(10, 16, 46, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(-10, -24);
    ctx.lineTo(-16, -12);
    ctx.closePath();
    ctx.fill();
    // Dorsal rim highlight & subtle gill slits
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.36)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(42, -2);
    ctx.quadraticCurveTo(10, -16.5, -32, -5.5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.48)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 4; i++) {
      const gx = 18 - i * 3.5;
      ctx.beginPath();
      ctx.moveTo(gx, -4);
      ctx.lineTo(gx - 1, 5);
      ctx.stroke();
    }
    // Near pectoral fin
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(4, 7);
    ctx.lineTo(-9, 19);
    ctx.lineTo(-14, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(30, -3, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(30.6, -3, 1.1, 0, Math.PI * 2);
    ctx.fill();
  },

  bottlenose_whale: ({ ctx, t }) => {
    const tail = Math.sin(t * 3.5) * 5;
    // Far pectoral flipper behind torso
    ctx.fillStyle = '#253548';
    ctx.beginPath();
    ctx.moveTo(14, 9);
    ctx.quadraticCurveTo(9, 17, 1, 17);
    ctx.quadraticCurveTo(3, 11, 9, 8);
    ctx.closePath();
    ctx.fill();
    // Continuous smooth bezier body contour (domed melon -> rostrum, falcate dorsal, curved flukes)
    const g = ctx.createLinearGradient(0, -16, 0, 14);
    g.addColorStop(0, '#2c4057');
    g.addColorStop(0.38, '#738eab');
    g.addColorStop(0.75, '#465d78');
    g.addColorStop(1, '#223142');
    // 3/4 horizontal notchless ziphiid flukes (darker far blade + shaded near blade)
    ctx.fillStyle = '#243447';
    ctx.beginPath();
    ctx.moveTo(-34, -2);
    ctx.quadraticCurveTo(-40, -8 + tail * 0.6, -48, -8 + tail * 0.9);
    ctx.quadraticCurveTo(-44, -1 + tail * 0.3, -41, tail * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-35, -2.5 + tail * 0.4);
    ctx.bezierCurveTo(-18, 12, 8, 15, 28, 9);
    ctx.quadraticCurveTo(38, 6, 46, 2.2);
    ctx.quadraticCurveTo(47, -0.5, 42, -1.8);
    ctx.quadraticCurveTo(35, -3, 30, -10);
    ctx.bezierCurveTo(22, -16, 8, -15, -6, -12);
    ctx.quadraticCurveTo(-12, -23, -19, -24);
    ctx.quadraticCurveTo(-15, -15, -18, -10);
    ctx.quadraticCurveTo(-27, -7, -35, -2.5 + tail * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4f6682';
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.quadraticCurveTo(-41, 0 + tail * 0.25, -42, tail * 0.25);
    ctx.quadraticCurveTo(-45, 6 + tail * 0.6, -52, 11 + tail);
    ctx.quadraticCurveTo(-41, 9 + tail * 0.45, -34, 2.5);
    ctx.closePath();
    ctx.fill();
    // Dorsal rim highlight
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.44)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-4, -12.2);
    ctx.bezierCurveTo(10, -15.2, 22, -15.6, 29, -9.8);
    ctx.stroke();
    // Near shaded pectoral flipper
    const nf = ctx.createLinearGradient(12, 8, 0, 18);
    nf.addColorStop(0, '#6a84a2');
    nf.addColorStop(1, '#364b63');
    ctx.fillStyle = nf;
    ctx.beginPath();
    ctx.moveTo(12, 8);
    ctx.quadraticCurveTo(6, 17, -2, 17);
    ctx.quadraticCurveTo(1, 10, 7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(28, -2, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(28.7, -2.7, 0.7, 0, Math.PI * 2);
    ctx.fill();
  },

  dragonfish: ({ ctx, rctx, t }) => {
    const swish = Math.sin(t * 5) * 3;
    const g = ctx.createLinearGradient(0, -9, 0, 9);
    g.addColorStop(0, '#090e1a');
    g.addColorStop(0.4, '#24344d');
    g.addColorStop(1, '#050810');
    ctx.fillStyle = g;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(26, -2);
    ctx.quadraticCurveTo(0, -9, -32, -3);
    ctx.lineTo(-40, -9 + swish);
    ctx.lineTo(-37, swish * 0.4);
    ctx.lineTo(-40, 8 + swish);
    ctx.lineTo(-32, 3);
    ctx.quadraticCurveTo(0, 8, 26, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(18, 4);
    ctx.quadraticCurveTo(26, 15, 32, 11);
    ctx.stroke();
    rctx.drawGlowSprite(ctx, 32, 11, 10, 10, 'dragon_barbel', 251, 113, 133, 0.72);
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.arc(32, 11, 2.8, 0, Math.PI * 2);
    ctx.fill();
    rctx.drawGlowSprite(ctx, 19, 1, 11, 11, 'dragon_cheek', 244, 63, 94, 0.78);
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(19, 1, 2.8, 0, Math.PI * 2);
    ctx.fill();
  },

  sea_spider: ({ ctx, t }) => {
    const step = Math.sin(t * 2.8) * 3;
    ctx.lineCap = 'round';
    const drawLegs = (side: -1 | 1, isBack: boolean): void => {
      ctx.strokeStyle = isBack ? 'rgba(190, 88, 114, 0.56)' : '#fda4af';
      ctx.lineWidth = isBack ? 1.7 : 2.2;
      for (let leg = 0; leg < 4; leg++) {
        const angleOffset = (leg - 1.5) * 0.42;
        const kneeX = Math.cos(angleOffset) * 14 * (leg < 2 ? 1 : -1);
        const kneeY = side * (10 + leg * 2) + (leg % 2 === 0 ? step : -step) * 0.4;
        const footX = kneeX * 1.9;
        const footY = side * (16 + Math.abs(leg - 1.5) * 3) + (leg % 2 === 0 ? -step : step);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(kneeX, kneeY);
        ctx.lineTo(footX, footY);
        ctx.stroke();
        if (!isBack) {
          ctx.fillStyle = '#fff1f2';
          ctx.beginPath();
          ctx.arc(kneeX, kneeY, 1.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    // Back-layer legs behind body
    drawLegs(-1, true);

    // Radial-shaded segmented cephalothorax
    const bodyGrad = ctx.createRadialGradient(-2, -1.5, 1, 0, 0, 8);
    bodyGrad.addColorStop(0, '#ffe4e6');
    bodyGrad.addColorStop(0.55, '#fb7185');
    bodyGrad.addColorStop(1, '#9f1239');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.2, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 241, 242, 0.45)';
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // Front-layer legs with joint specular highlights
    drawLegs(1, false);
  },

  dumbo: ({ ctx, t }) => {
    const flap = Math.sin(t * 5) * 6;
    const dome = ctx.createRadialGradient(-4, -6, 2, 0, 2, 18);
    dome.addColorStop(0, '#fbcfe8');
    dome.addColorStop(0.5, '#f472b6');
    dome.addColorStop(1, '#9d174d');
    ctx.fillStyle = dome;
    ctx.beginPath();
    ctx.ellipse(-12, -8 + flap * 0.4, 9, 4.5, -0.4, 0, Math.PI * 2);
    ctx.ellipse(12, -8 + flap * 0.4, 9, 4.5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 14, Math.PI, 0);
    ctx.lineTo(14, 10);
    ctx.quadraticCurveTo(7, 16, 0, 10);
    ctx.quadraticCurveTo(-7, 16, -14, 10);
    ctx.closePath();
    ctx.fill();
    // Soft underside umbrella shadow + top-left rim light on mantle bell and ear fins
    ctx.fillStyle = 'rgba(80, 7, 36, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 12, 3.5, 0, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(253, 242, 248, 0.5)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.arc(0, 0, 13.2, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-12, -8 + flap * 0.4, 8.6, 4.1, -0.4, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(12, -8 + flap * 0.4, 8.6, 4.1, 0.4, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-5, 0, 2.2, 0, Math.PI * 2);
    ctx.arc(5, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-5.6, -0.7, 0.75, 0, Math.PI * 2);
    ctx.arc(4.4, -0.7, 0.75, 0, Math.PI * 2);
    ctx.fill();
  },

  jellyfish: ({ ctx, rctx, c, t }) => {
    const pulse = Math.sin(t * 4) * 3;
    rctx.drawGlowSprite(ctx, 0, 2, 26, 28, 'alarm_purple', 192, 132, 252, 0.46);
    // Back tentacles (dimmer, behind bell)
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.45)';
    ctx.lineWidth = 1.4;
    for (const i of [-1.5, 0.5, 1.5]) {
      ctx.beginPath();
      ctx.moveTo(i * 5, -3);
      ctx.quadraticCurveTo(i * 5 - Math.sin(t * 3.8 + i) * 5, 13, i * 4.5, 25);
      ctx.stroke();
    }
    // 3D translucent glowing bell dome
    const bellR = 15 + pulse * 0.4;
    const bell = ctx.createRadialGradient(-4, -12, 2, 0, -4, bellR);
    bell.addColorStop(0, 'rgba(245, 208, 254, 0.85)');
    bell.addColorStop(0.55, 'rgba(192, 132, 252, 0.62)');
    bell.addColorStop(1, 'rgba(107, 33, 168, 0.35)');
    ctx.fillStyle = bell;
    ctx.beginPath();
    ctx.arc(0, -4, bellR, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-bellR, -4);
    ctx.lineTo(bellR, -4);
    ctx.stroke();
    // Front tentacles (brighter)
    ctx.strokeStyle = 'rgba(232, 121, 249, 0.78)';
    ctx.lineWidth = 1.7;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 5, -3);
      ctx.quadraticCurveTo(i * 5 + Math.sin(t * 4 + i) * 6, 12, i * 4, 24);
      ctx.stroke();
    }
    const alarm = computeBurglarAlarmPhase(c.alarmTimer ?? 0);
    drawBurglarAlarmRing(ctx, rctx, -4, alarm, c.vx < 0);
  },

  elephant_seal: ({ ctx, t }) => {
    const wag = Math.sin(t * 4) * 5;
    // Far flipper
    ctx.fillStyle = '#473c32';
    ctx.beginPath();
    ctx.ellipse(10, 11, 8, 3.4, 0.55, 0, Math.PI * 2);
    ctx.fill();
    // Cylindrical warm-brown torpedo body
    const g = ctx.createLinearGradient(0, -13, 0, 13);
    g.addColorStop(0, '#5c4e41');
    g.addColorStop(0.38, '#a6937e');
    g.addColorStop(0.75, '#786857');
    g.addColorStop(1, '#3f352c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Dorsal rim highlight
    ctx.strokeStyle = 'rgba(235, 224, 210, 0.36)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, -1.5, 24, 10.5, 0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    // Sculpted head & proboscis
    const hg = ctx.createRadialGradient(22, -4, 2, 24, -1, 11);
    hg.addColorStop(0, '#9a8874');
    hg.addColorStop(1, '#54473b');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(24, -1, 10, 0, Math.PI * 2);
    ctx.fill();
    // Twin hind flippers
    ctx.fillStyle = '#5a4d41';
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.lineTo(-38, -9 + wag);
    ctx.lineTo(-38, 9 + wag);
    ctx.closePath();
    ctx.fill();
    // Near flipper
    ctx.fillStyle = '#857463';
    ctx.beginPath();
    ctx.ellipse(6, 10, 8.5, 3.6, 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(27, -3, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(27.8, -3.8, 0.85, 0, Math.PI * 2);
    ctx.fill();
  },

  sperm_whale: ({ ctx, c, t }) => {
    const tail = Math.sin(t * 3) * 5;
    // Far flipper
    ctx.fillStyle = '#111d2f';
    ctx.beginPath();
    ctx.ellipse(8, 14, 9, 4, 0.55, 0, Math.PI * 2);
    ctx.fill();
    // Cylindrical countershaded body matching Spermy
    const g = ctx.createLinearGradient(0, -18, 0, 17);
    g.addColorStop(0, '#1e3452');
    g.addColorStop(0.35, '#47688f');
    g.addColorStop(0.75, '#2b4260');
    g.addColorStop(1, '#142134');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 52, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(14, -17, 38, 28, [4, 7, 5, 3]);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, -15);
    ctx.quadraticCurveTo(-24, -22, -34, -13);
    ctx.closePath();
    ctx.fill();
    // 3/4 horizontal flukes (darker foreshortened far lobe + shaded near lobe)
    ctx.fillStyle = '#152438';
    ctx.beginPath();
    ctx.moveTo(-46, -2);
    ctx.quadraticCurveTo(-53, -11 + tail * 0.6, -63, -10 + tail * 0.9);
    ctx.quadraticCurveTo(-58, -3 + tail * 0.3, -54, tail * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2d4563';
    ctx.beginPath();
    ctx.moveTo(-46, 0);
    ctx.quadraticCurveTo(-54, 0 + tail * 0.25, -55, tail * 0.25);
    ctx.quadraticCurveTo(-59, 7 + tail * 0.6, -68, 14 + tail);
    ctx.quadraticCurveTo(-54, 11 + tail * 0.45, -46, 3);
    ctx.closePath();
    ctx.fill();
    // Dorsal rim highlight
    ctx.strokeStyle = 'rgba(147, 215, 252, 0.42)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(49, -15.5);
    ctx.lineTo(14, -15.5);
    ctx.quadraticCurveTo(-10, -17, -36, -10);
    ctx.stroke();
    // Near flipper
    ctx.fillStyle = '#3b567a';
    ctx.beginPath();
    ctx.ellipse(4, 13, 9.5, 4.2, 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(16, 11);
    ctx.lineTo(48, 11);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(28, 3, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(28.7, 2.3, 0.85, 0, Math.PI * 2);
    ctx.fill();

    if (c.codaGlow && c.codaGlow > 0.02) {
      const gAlpha = Math.min(1, c.codaGlow);
      const rad = ctx.createRadialGradient(48, -5, 2, 48, -5, 24);
      rad.addColorStop(0, `rgba(254, 243, 199, ${gAlpha * 0.95})`);
      rad.addColorStop(0.45, `rgba(251, 191, 36, ${gAlpha * 0.7})`);
      rad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = rad;
      ctx.beginPath();
      ctx.arc(48, -5, 24, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  beluga: ({ ctx, t }) => {
    const tail = Math.sin(t * 4) * 5;
    // Far cool-blue shadowed flipper
    ctx.fillStyle = '#9ec5e0';
    ctx.beginPath();
    ctx.ellipse(9, 10, 7, 3, 0.5, 0, Math.PI * 2);
    ctx.fill();
    // 3/4 horizontal shaded beluga flukes (darker far lobe + convex near lobe)
    ctx.fillStyle = '#8db8d8';
    ctx.beginPath();
    ctx.moveTo(-29, -2);
    ctx.quadraticCurveTo(-34, -8 + tail * 0.6, -42, -7 + tail * 0.9);
    ctx.quadraticCurveTo(-38, -2 + tail * 0.3, -36, tail * 0.25);
    ctx.closePath();
    ctx.fill();
    const flukeGrad = ctx.createLinearGradient(-46, -2, -30, 11);
    flukeGrad.addColorStop(0, '#c6e3f7');
    flukeGrad.addColorStop(0.5, '#f0f8ff');
    flukeGrad.addColorStop(1, '#a9cfe8');
    ctx.fillStyle = flukeGrad;
    ctx.beginPath();
    ctx.moveTo(-29, 0);
    ctx.quadraticCurveTo(-36, 0 + tail * 0.25, -37, tail * 0.25);
    ctx.quadraticCurveTo(-40, 5 + tail * 0.55, -46, 10 + tail);
    ctx.quadraticCurveTo(-35, 9 + tail * 0.45, -29, 2.5);
    ctx.closePath();
    ctx.fill();
    // Cylindrical luminous snow-white -> ice-blue countershaded body
    const bodyGrad = ctx.createLinearGradient(0, -13, 0, 13);
    bodyGrad.addColorStop(0, '#f4fbff');
    bodyGrad.addColorStop(0.35, '#ffffff');
    bodyGrad.addColorStop(0.76, '#dbeefe');
    bodyGrad.addColorStop(1, '#a7cde8');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Dorsal ridge rim light
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, -1, 30, 10.5, 0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    // Sculpted bulbous melon head
    const melonGrad = ctx.createRadialGradient(25, -5, 1.5, 27, -2, 10);
    melonGrad.addColorStop(0, '#ffffff');
    melonGrad.addColorStop(0.65, '#e8f5fe');
    melonGrad.addColorStop(1, '#b5d8f0');
    ctx.fillStyle = melonGrad;
    ctx.beginPath();
    ctx.arc(27, -2, 10, 0, Math.PI * 2);
    ctx.fill();
    // Near lit flipper
    ctx.fillStyle = '#d8eefc';
    ctx.beginPath();
    ctx.ellipse(5, 9, 7.5, 3.2, 0.38, 0, Math.PI * 2);
    ctx.fill();
    // Eye + specular
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(29, -1, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(29.7, -1.7, 0.75, 0, Math.PI * 2);
    ctx.fill();
  },

  greenland_shark: ({ ctx, t }) => {
    const tail = Math.sin(t * 1.8) * 5;
    // Far darkened pectoral fin
    ctx.fillStyle = '#26303b';
    ctx.beginPath();
    ctx.moveTo(10, 8);
    ctx.lineTo(0, 19);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.fill();
    // Shaded asymmetric caudal fin
    const tailGrad = ctx.createLinearGradient(-58, -14, -40, 12);
    tailGrad.addColorStop(0, '#2c3744');
    tailGrad.addColorStop(0.5, '#596878');
    tailGrad.addColorStop(1, '#232d38');
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(-40, 0);
    ctx.lineTo(-58, -14 + tail);
    ctx.lineTo(-50, 2 + tail * 0.4);
    ctx.lineTo(-55, 11 + tail);
    ctx.closePath();
    ctx.fill();
    // Cylindrical deep-slate countershaded torso + small dorsal fin
    const bodyGrad = ctx.createLinearGradient(0, -13, 0, 13);
    bodyGrad.addColorStop(0, '#34404d');
    bodyGrad.addColorStop(0.36, '#627284');
    bodyGrad.addColorStop(0.74, '#414f5e');
    bodyGrad.addColorStop(1, '#242e38');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 44, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4, -11);
    ctx.lineTo(-14, -22);
    ctx.lineTo(-18, -10);
    ctx.closePath();
    ctx.fill();
    // Dorsal rim highlight
    ctx.strokeStyle = 'rgba(186, 212, 232, 0.34)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, -1, 40, 10.5, 0, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    // 5 subtle gill slits
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 1.0;
    for (let g = 0; g < 5; g++) {
      ctx.beginPath();
      ctx.moveTo(19 - g * 2.6, -4);
      ctx.lineTo(18.2 - g * 2.6, 4);
      ctx.stroke();
    }
    // Near pectoral fin
    ctx.fillStyle = '#4b5a69';
    ctx.beginPath();
    ctx.moveTo(12, 7);
    ctx.lineTo(-1, 20);
    ctx.lineTo(-9, 8);
    ctx.closePath();
    ctx.fill();
    // Characteristic pale cloudy Arctic eye + specular dot
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(32, -2, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(32.7, -2.7, 0.8, 0, Math.PI * 2);
    ctx.fill();
  },

  ringed_seal: ({ ctx, t }) => {
    const swim = Math.sin(t * 5) * 3.5;
    // Far darkened flipper
    ctx.fillStyle = '#435161';
    ctx.beginPath();
    ctx.ellipse(7, 7.5, 5, 2.2, 0.5, 0, Math.PI * 2);
    ctx.fill();
    // Shaded hind flippers
    ctx.fillStyle = '#4d5c6c';
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(-30, -5 + swim);
    ctx.lineTo(-30, 5 + swim);
    ctx.closePath();
    ctx.fill();
    // Cylindrical silver-slate countershaded torso
    const bodyGrad = ctx.createLinearGradient(0, -9, 0, 9);
    bodyGrad.addColorStop(0, '#4f5e6e');
    bodyGrad.addColorStop(0.38, '#8a9bad');
    bodyGrad.addColorStop(0.75, '#b6c6d6');
    bodyGrad.addColorStop(1, '#586778');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Dorsal rim highlight
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(0, -0.8, 19, 7.2, 0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    // Sculpted head
    const headGrad = ctx.createRadialGradient(18.5, -2.5, 1, 20, -1, 6.5);
    headGrad.addColorStop(0, '#96a7b8');
    headGrad.addColorStop(1, '#546474');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.arc(20, -1, 6.2, 0, Math.PI * 2);
    ctx.fill();
    // Curved pale ring markings wrapping flank
    ctx.strokeStyle = 'rgba(232, 244, 255, 0.60)';
    ctx.lineWidth = 1.15;
    for (const [rx, ry, rr, tilt] of [
      [-6, -1.5, 3.2, -0.25],
      [4, 1.0, 2.8, 0.12],
      [-12, 1.5, 2.5, 0.18],
    ] as const) {
      ctx.beginPath();
      ctx.ellipse(rx, ry, rr, rr * 0.72, tilt, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Delicate whiskers
    ctx.strokeStyle = 'rgba(226, 240, 252, 0.52)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(25, 0);
    ctx.lineTo(29.5, 1.5);
    ctx.moveTo(24.5, 1.4);
    ctx.lineTo(28.5, 3.2);
    ctx.stroke();
    // Near lit flipper
    ctx.fillStyle = '#6e8094';
    ctx.beginPath();
    ctx.ellipse(5, 7, 5.5, 2.3, 0.38, 0, Math.PI * 2);
    ctx.fill();
    // Eye + specular
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(22, -2, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(22.6, -2.6, 0.65, 0, Math.PI * 2);
    ctx.fill();
  },

  sea_star: ({ ctx, rctx, c, t }) => {
    const sway = Math.sin(t * 1.4) * 0.04;
    const starGrad = rctx.getCachedGradient('sea_star_body', () => {
      const g = ctx.createLinearGradient(0, -10, 0, 10);
      g.addColorStop(0, '#fda4af');
      g.addColorStop(0.45, '#fb7185');
      g.addColorStop(1, '#9f1239');
      return g;
    });
    ctx.fillStyle = starGrad;
    ctx.strokeStyle = 'rgba(255, 228, 230, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = (i * Math.PI) / 5 - Math.PI / 2 + sway;
      const r = i % 2 === 0 ? 15 : 6.2;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r * 0.56;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dorsal rim highlight & central disc
    ctx.fillStyle = 'rgba(254, 205, 211, 0.9)';
    ctx.beginPath();
    ctx.ellipse(0, -0.5, 3.2, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();

    const frozen = c.frozenProgress ?? 0;
    if (frozen > 0.05) {
      ctx.strokeStyle = `rgba(186, 246, 255, ${0.85 * frozen})`;
      ctx.fillStyle = `rgba(190, 246, 255, ${0.28 * frozen})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  },

  sea_urchin: ({ ctx, rctx, c }) => {
    // Far-side spines (darker)
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 6; i++) {
      const ang = -Math.PI * 0.9 + (i / 5) * Math.PI * 0.8;
      const len = 14 + (i % 2) * 2.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 4, Math.sin(ang) * 2.5);
      ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len * 0.68);
      ctx.stroke();
    }
    // Near-side spines (brighter)
    ctx.strokeStyle = '#e9d5ff';
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 11; i++) {
      const ang = -Math.PI + (i / 10) * Math.PI;
      const len = 13 + (i % 2) * 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 5, Math.sin(ang) * 3);
      ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len * 0.72);
      ctx.stroke();
    }
    const testGrad = rctx.getCachedGradient('sea_urchin_test', () => {
      const g = ctx.createLinearGradient(0, -5, 0, 3);
      g.addColorStop(0, '#c084fc');
      g.addColorStop(0.5, '#9333ea');
      g.addColorStop(1, '#4c1d95');
      return g;
    });
    ctx.fillStyle = testGrad;
    ctx.beginPath();
    ctx.ellipse(0, 1, 7.5, 5.2, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    const frozen = c.frozenProgress ?? 0;
    if (frozen > 0.05) {
      ctx.strokeStyle = `rgba(186, 246, 255, ${0.85 * frozen})`;
      ctx.fillStyle = `rgba(190, 246, 255, ${0.26 * frozen})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, -1, 16, 10.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  },

  yeti_crab: ({ ctx, rctx, t }) => {
    const wave = Math.sin(t * 4.2) * 3.5;
    // Far legs (darker)
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    for (let side = -1; side <= 1; side += 2) {
      for (let leg = 0; leg < 3; leg++) {
        ctx.beginPath();
        ctx.moveTo(side * 5, leg * 2 - 2);
        ctx.lineTo(side * 12, leg * 3 + 2);
        ctx.stroke();
      }
    }
    const carapaceGrad = rctx.getCachedGradient('yeti_carapace', () => {
      const g = ctx.createLinearGradient(0, -7, 0, 7);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.55, '#f1f5f9');
      g.addColorStop(1, '#cbd5e1');
      return g;
    });
    ctx.fillStyle = carapaceGrad;
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.5, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Dorsal rim highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, -2.4, 5.8, 2.2, 0, Math.PI, 0);
    ctx.stroke();

    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.6;
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.moveTo(side * 5, -3);
      ctx.quadraticCurveTo(side * 14, -9 + wave, side * 12, -16 - wave * 0.4);
      ctx.stroke();
      ctx.fillStyle = 'rgba(251, 191, 36, 0.72)';
      ctx.beginPath();
      ctx.arc(side * 12, -14 - wave * 0.3, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-2.5, -2.5, 1.2, 0, Math.PI * 2);
    ctx.arc(2.5, -2.5, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(-2.8, -2.8, 0.45, 0, Math.PI * 2);
    ctx.arc(2.2, -2.8, 0.45, 0, Math.PI * 2);
    ctx.fill();
  },

  vent_octopus: ({ ctx, rctx, t }) => {
    const pulse = Math.sin(t * 3.5) * 2.5;
    // Far arms behind mantle
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
    ctx.lineWidth = 1.4;
    for (let arm = -1; arm <= 1; arm += 2) {
      ctx.beginPath();
      ctx.moveTo(-2, arm * 2.8);
      ctx.quadraticCurveTo(-13, arm * 4.4 - pulse * 0.3, -22, arm * 5.2 + pulse * 0.5);
      ctx.stroke();
    }
    const mantleGrad = rctx.getCachedGradient('vent_octo_mantle', () => {
      const g = ctx.createLinearGradient(6, -12, 6, 7);
      g.addColorStop(0, 'rgba(248, 250, 252, 0.92)');
      g.addColorStop(0.55, 'rgba(226, 232, 240, 0.84)');
      g.addColorStop(1, 'rgba(148, 163, 184, 0.78)');
      return g;
    });
    ctx.fillStyle = mantleGrad;
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.78)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(6, -3, 12, 9, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Near arms
    for (let arm = -1.5; arm <= 1.5; arm += 1) {
      ctx.beginPath();
      ctx.moveTo(-2, arm * 2.4);
      ctx.quadraticCurveTo(-14, arm * 4 + pulse * 0.4, -24, arm * 5 - pulse * 0.6);
      ctx.stroke();
    }
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(10, -4, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(9.4, -4.6, 0.65, 0, Math.PI * 2);
    ctx.fill();
  },

  vent_shrimp: ({ ctx, rctx, t }) => {
    const kick = Math.sin(t * 7) * 2.2;
    const shrimpGrad = rctx.getCachedGradient('vent_shrimp_body', () => {
      const g = ctx.createLinearGradient(0, -4.5, 0, 4.5);
      g.addColorStop(0, 'rgba(248, 250, 252, 0.88)');
      g.addColorStop(0.5, 'rgba(226, 232, 240, 0.76)');
      g.addColorStop(1, 'rgba(148, 163, 184, 0.65)');
      return g;
    });
    ctx.fillStyle = shrimpGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(0, -1.6, 9, 1.5, 0, Math.PI, 0);
    ctx.stroke();
    rctx.drawGlowSprite(ctx, 4, -2.1, 9, 6, 'vent_orange', 251, 146, 60, 0.62);
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.ellipse(4, -2.1, 4.5, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.75)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(11, -1);
    ctx.lineTo(20, -5 + kick * 0.4);
    ctx.moveTo(-11, 0);
    ctx.lineTo(-17, -4 + kick);
    ctx.lineTo(-17, 4 + kick);
    ctx.stroke();
  },

  hagfish: ({ ctx, rctx, t }) => {
    const hagGrad = rctx.getCachedGradient('hagfish_body', () => {
      const g = ctx.createLinearGradient(0, -6, 0, 6);
      g.addColorStop(0, '#e2a3b7');
      g.addColorStop(0.5, '#c08497');
      g.addColorStop(1, '#7c3f58');
      return g;
    });
    ctx.strokeStyle = hagGrad;
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const px = -24 + i * 4.8;
      const py = Math.sin(t * 4.2 + i * 0.65) * 4.2;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(253, 205, 220, 0.62)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const px = -24 + i * 4.8;
      const py = Math.sin(t * 4.2 + i * 0.65) * 4.2 - 1.7;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    const headY = Math.sin(t * 4.2 + 6.5) * 4.2;
    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 1.1;
    for (let b = -1; b <= 1; b++) {
      ctx.beginPath();
      ctx.moveTo(24, headY);
      ctx.lineTo(30, headY + b * 3.2);
      ctx.stroke();
    }
  },

  giant_isopod: ({ ctx, rctx, t }) => {
    const scuttle = Math.sin(t * 6.5) * 1.4;
    // Far legs (dimmer)
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    for (let leg = -3; leg <= 3; leg++) {
      const lx = leg * 4.6 + 1.2;
      ctx.beginPath();
      ctx.moveTo(lx, 3);
      ctx.lineTo(lx - 1.5, 9 + (leg % 2 === 0 ? -scuttle : scuttle));
      ctx.stroke();
    }
    // Near legs
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.4;
    for (let leg = -3; leg <= 3; leg++) {
      const lx = leg * 4.6;
      ctx.beginPath();
      ctx.moveTo(lx, 4);
      ctx.lineTo(lx - 1.5, 10 + (leg % 2 === 0 ? scuttle : -scuttle));
      ctx.stroke();
    }
    const plateGrad = rctx.getCachedGradient('isopod_plate', () => {
      const g = ctx.createLinearGradient(0, -9, 0, 9);
      g.addColorStop(0, '#e2e8f0');
      g.addColorStop(0.5, '#cbd5e1');
      g.addColorStop(1, '#64748b');
      return g;
    });
    for (let seg = -3; seg <= 3; seg++) {
      const sx = seg * 4.4;
      const h = 8.5 - Math.abs(seg) * 0.75;
      ctx.fillStyle = seg % 2 === 0 ? plateGrad : '#94a3b8';
      ctx.beginPath();
      ctx.ellipse(sx, 0, 4.4, h, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(14, -1.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(13.5, -2.0, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.quadraticCurveTo(23, -5 + scuttle, 28, -2);
    ctx.moveTo(16, 1.5);
    ctx.quadraticCurveTo(22, 5 - scuttle, 26, 4);
    ctx.stroke();
  },

  rattail_fish: ({ ctx, rctx, t }) => {
    const wave = Math.sin(t * 4.6) * 4.5;
    const bodyGrad = rctx.getCachedGradient('rattail_body_25d', () => {
      const g = ctx.createLinearGradient(0, -11, 0, 9);
      g.addColorStop(0, '#cbd5e1');
      g.addColorStop(0.42, '#64748b');
      g.addColorStop(1, '#334155');
      return g;
    });
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(18, -1);
    ctx.quadraticCurveTo(14, -11, 2, -9);
    ctx.quadraticCurveTo(-12, -5, -34, wave);
    ctx.quadraticCurveTo(-12, 5, 4, 8);
    ctx.quadraticCurveTo(15, 7, 18, -1);
    ctx.closePath();
    ctx.fill();
    // Dorsal rim highlight
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(16, -2.5);
    ctx.quadraticCurveTo(12, -9.5, 2, -8.2);
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(10, -2.5, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(10.6, -2.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(9.8, -3.3, 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(13, 6);
    ctx.lineTo(15, 11);
    ctx.stroke();
  },

  osedax_worm: ({ ctx, rctx, t }) => {
    const sway = Math.sin(t * 2.4) * 3.5;
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.6;
    for (let r = -1; r <= 1; r++) {
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.quadraticCurveTo(r * 5, 10, r * 8, 13);
      ctx.stroke();
    }
    const trunkGrad = rctx.getCachedGradient('osedax_trunk', () => {
      const g = ctx.createLinearGradient(-4, 0, 4, 0);
      g.addColorStop(0, 'rgba(253, 164, 175, 0.85)');
      g.addColorStop(0.5, 'rgba(254, 205, 211, 0.92)');
      g.addColorStop(1, 'rgba(225, 29, 72, 0.72)');
      return g;
    });
    ctx.strokeStyle = trunkGrad;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.quadraticCurveTo(sway * 0.5, -2, sway, -10);
    ctx.stroke();
    // Back plumes (darker)
    ctx.strokeStyle = '#be123c';
    ctx.lineWidth = 1.8;
    for (let p = -1; p <= 1; p += 2) {
      ctx.beginPath();
      ctx.moveTo(sway, -10);
      ctx.quadraticCurveTo(sway + p * 4.5, -15, sway + p * 7, -19.5);
      ctx.stroke();
    }
    // Front plumes (brighter)
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2.1;
    for (let p = -1.5; p <= 1.5; p += 1) {
      ctx.beginPath();
      ctx.moveTo(sway, -10);
      ctx.quadraticCurveTo(sway + p * 6, -16, sway + p * 8.5, -21 + Math.abs(p) * 1.5);
      ctx.stroke();
    }
  },
};

/** Renders any of the 29 polar wildlife neighbor sprites (including Icefish clear-blood X-Ray and Whale Fall species). */
export function drawCreature(
  ctx: CanvasRenderingContext2D,
  rctx: CreatureRenderContext,
  c: CreatureInstance,
  x: number,
  y: number,
  time: number,
  pxPerMeter = 4.5,
  xrayMode = false,
  heroDistPx = Infinity
): void {
  ctx.save();
  ctx.translate(x, y);
  if (c.vx < 0) ctx.scale(-1, 1);

  const k = c.data.kind;
  const pitch = UPRIGHT_OR_RADIAL_KINDS.has(k)
    ? 0
    : c.visualPitch ??
      Math.max(
        -0.55,
        Math.min(0.55, Math.atan2(c.vy * pxPerMeter, Math.max(28, Math.abs(c.vx) * (c.yieldFactor ?? 1))))
      );
  if (Math.abs(pitch) > 0.005) {
    ctx.rotate(pitch);
  }

  const t = time + c.phase;

  if (c.clickRingTimer && c.clickRingTimer > 0) {
    ctx.strokeStyle = `rgba(91, 245, 200, ${c.clickRingTimer})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, c.data.size + 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  const renderer = CREATURE_RENDERERS[k];
  renderer({ ctx, rctx, c, t, pitch, xrayMode, heroDistPx });

  ctx.restore();
}
