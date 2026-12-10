/**
 * Shared 2.5D Depth, Perspective Parallax, Water Optics & Cached Bokeh/Bloom Helpers
 *
 * Pure Canvas 2D primitives engineered for 60 fps across desktop and mobile:
 *  - Zero per-frame `ctx.filter = 'blur(...)'` (uses once-cached offscreen soft sprites)
 *  - Deterministic `(x, y, z)` perspective projection (`scale = focal / (focal + z)`)
 *  - Clean X-Ray handoff (`globalAlpha` fades smoothly with `xrayAlpha`)
 *  - Automatic mobile particle throttling (`width <= 640`)
 */

import type { RareEpisodeId } from '../types.js';

export interface DepthSnowParticle {
  readonly x: number;
  readonly y: number;
  /** Depth relative to hero plane: negative = foreground (closer to lens), positive = background. */
  readonly z: number;
  readonly phase: number;
  readonly size: number;
  readonly fg: boolean;
  readonly glow: boolean;
  readonly hue: number;
}

export interface BioCloudParticle {
  readonly angle: number;
  readonly radius: number;
  /** Depth offset relative to prey plane: negative = in front of prey, positive = behind prey. */
  readonly zOff: number;
  readonly hue: 'cyan' | 'amber';
  readonly size: number;
  readonly speed: number;
}

export interface RollForeshortening {
  readonly scaleY: number;
  readonly lightShift: number;
  readonly cosR: number;
  readonly sinR: number;
}

export interface CreatureDepthPlacement {
  readonly z: number;
  readonly scale: number;
  readonly alpha: number;
  readonly foreground: boolean;
}

export interface DepthSnowPassOptions {
  readonly width: number;
  readonly height: number;
  readonly cameraX: number;
  readonly cameraDepth: number;
  readonly pxPerMeter: number;
  readonly surfaceY: number;
  readonly thermoclineY: number;
  readonly time: number;
  readonly pass: 'bg' | 'fg';
  readonly xrayAlpha: number;
}

const DEFAULT_FOCAL = 1.0;

/**
 * Perspective scale factor `focal / (focal + z)` clamped so near-lens particles
 * never blow up to infinity.
 */
export function projectZ(z: number, focal = DEFAULT_FOCAL): number {
  const denom = Math.max(0.25, focal + z);
  return focal / denom;
}

/**
 * Distance-haze opacity for background particles (`z >= 0`), fading smoothly toward
 * ambient water color as `z` grows.
 */
export function depthHazeAlpha(z: number, nearAlpha = 0.72, farAlpha = 0.14): number {
  const t = Math.min(1, Math.max(0, z / 2.2));
  return nearAlpha + (farAlpha - nearAlpha) * t;
}

/**
 * Sinusoidal 3D longitudinal roll foreshortening used when a hero banks/rolls
 * around its body axis (e.g., Sperm Whale jaw-alignment roll on Colossal Squid).
 */
export function computeRollForeshortening(rollRad: number): RollForeshortening {
  const cosR = Math.cos(rollRad);
  const sinR = Math.sin(rollRad);
  return {
    scaleY: 0.86 + 0.14 * Math.abs(cosR),
    lightShift: sinR * 0.16,
    cosR,
    sinR,
  };
}

const LARGE_WILDLIFE_KINDS: ReadonlySet<string> = new Set([
  'orca',
  'sperm_whale',
  'bottlenose_whale',
  'elephant_seal',
  'leopard_seal',
  'crabeater_seal',
  'seal',
  'ringed_seal',
  'penguin',
  'shark',
  'greenland_shark',
  'beluga',
]);

/**
 * Deterministic 3D depth-plane assignment for ambient wildlife creatures.
 * Large predators/mammals stay in mid-to-far planes (`foreground = false`) so they never
 * obscure the hero, while ~22% of small creatures (krill, lanternfish, jellies, etc.)
 * drift slightly in front of the hero (`z < 0`, `foreground = true`).
 */
export function computeCreatureDepth(uid: number, size: number, kind: string): CreatureDepthPlacement {
  const s = Math.sin(uid * 127.1 + 311.7) * 43758.5453;
  const u = s - Math.floor(s);
  const isLarge = size >= 34 || LARGE_WILDLIFE_KINDS.has(kind);

  if (isLarge) {
    const z = 0.04 + u * 0.78;
    return {
      z,
      scale: projectZ(z),
      alpha: depthHazeAlpha(z, 0.98, 0.58),
      foreground: false,
    };
  }

  if (u < 0.22) {
    const t = u / 0.22;
    const z = -0.18 + t * 0.12; // [-0.18, -0.06]
    return {
      z,
      scale: projectZ(z),
      alpha: 0.96,
      foreground: true,
    };
  }

  if (u < 0.60) {
    const t = (u - 0.22) / 0.38;
    const z = -0.02 + t * 0.20; // [-0.02, 0.18]
    return {
      z,
      scale: projectZ(z),
      alpha: 0.94 + (1 - t) * 0.06,
      foreground: false,
    };
  }

  const t = (u - 0.60) / 0.40;
  const z = 0.34 + t * 0.70; // [0.34, 1.04]
  return {
    z,
    scale: projectZ(z),
    alpha: depthHazeAlpha(z, 0.84, 0.50),
    foreground: false,
  };
}

/**
 * Projects a creature's horizontal screen X with subtle 2.5D perspective parallax
 * around viewport center. Shared identically by renderer and click/hover hit-testing.
 */
export function projectCreatureScreenX(
  worldX: number,
  cameraX: number,
  viewportWidth: number,
  scale: number
): number {
  const baseX = worldX - cameraX;
  const parallax = 0.72 + 0.28 * scale;
  return viewportWidth * 0.5 + (baseX - viewportWidth * 0.5) * parallax;
}

export type EpisodeActorRole = 'hero' | 'target' | 'support' | 'background';

/** Deterministic 32-bit FNV-1a hash of an episode ID combined with actor index -> [0, 1). */
function hashEpisodeActor01(kind: RareEpisodeId, actorIndex: number): number {
  let h = 2166136261;
  for (let i = 0; i < kind.length; i++) {
    h ^= kind.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const idx = Math.floor(actorIndex);
  h ^= idx & 0xffff;
  h = Math.imul(h, 16777619);
  const s = Math.sin((h >>> 0) * 0.001 + idx * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Deterministic 3D depth-plane assignment for local episode actors.
 * Hero and clickable targets stay on the `z = 0` stage plane (Decision Q2);
 * large support actors never enter the foreground (`z < 0`).
 */
export function computeEpisodeActorDepth(
  kind: RareEpisodeId,
  actorIndex: number,
  size: number,
  role: EpisodeActorRole
): CreatureDepthPlacement {
  if (role === 'hero' || role === 'target') {
    return { z: 0, scale: 1, alpha: 1, foreground: false };
  }

  const u = hashEpisodeActor01(kind, actorIndex);

  if (role === 'background') {
    const z = 0.38 + u * 0.77; // [0.38, 1.15]
    return {
      z,
      scale: projectZ(z),
      alpha: depthHazeAlpha(z, 0.78, 0.42),
      foreground: false,
    };
  }

  // role === 'support': mirror computeCreatureDepth plane rules
  if (size >= 34) {
    const z = 0.04 + u * 0.78;
    return {
      z,
      scale: projectZ(z),
      alpha: depthHazeAlpha(z, 0.98, 0.58),
      foreground: false,
    };
  }

  if (u < 0.22) {
    const t = u / 0.22;
    const z = -0.18 + t * 0.12;
    return {
      z,
      scale: projectZ(z),
      alpha: 0.96,
      foreground: true,
    };
  }

  if (u < 0.60) {
    const t = (u - 0.22) / 0.38;
    const z = -0.02 + t * 0.20;
    return {
      z,
      scale: projectZ(z),
      alpha: 0.94 + (1 - t) * 0.06,
      foreground: false,
    };
  }

  const t = (u - 0.60) / 0.40;
  const z = 0.34 + t * 0.70;
  return {
    z,
    scale: projectZ(z),
    alpha: depthHazeAlpha(z, 0.84, 0.50),
    foreground: false,
  };
}

/**
 * Generates a deterministic `(x, y, z)` marine-snow / bubble field with a reserved
 * foreground bokeh slice (`fgRatio`) closer to the lens than the hero plane.
 */
export function createDepthSnowField(count = 115, fgRatio = 0.15): DepthSnowParticle[] {
  const clampedCount = Math.max(1, Math.floor(count));
  const fgCount = Math.max(0, Math.min(clampedCount, Math.round(clampedCount * fgRatio)));
  return Array.from({ length: clampedCount }, (_, i) => {
    const s1 = Math.sin(i * 12.9898 + 1.3) * 43758.5453;
    const r1 = s1 - Math.floor(s1);
    const s2 = Math.sin(i * 78.233 + 2.7) * 43758.5453;
    const r2 = s2 - Math.floor(s2);
    const s3 = Math.sin(i * 39.425 + 4.1) * 43758.5453;
    const r3 = s3 - Math.floor(s3);
    const fg = i < fgCount;
    const z = fg ? -0.42 + r3 * 0.32 : 0.12 + r3 * 2.05;
    return {
      x: r1,
      y: r2,
      z,
      phase: r1 * Math.PI * 2,
      size: fg ? 14 + r2 * 20 : 1.1 + r2 * 2.2,
      fg,
      glow: !fg && i % 5 === 0,
      hue: 185 + Math.round(r2 * 45),
    };
  });
}

/**
 * Generates a deterministic 3D bioluminescent ink/photophore particle ring
 * with particles distributed both behind (`zOff >= 0`) and in front (`zOff < 0`) of a target.
 */
export function createBioCloudParticles(count = 38): BioCloudParticle[] {
  const n = Math.max(1, Math.floor(count));
  return Array.from({ length: n }, (_, i) => ({
    angle: i * 2.39996,
    radius: 0.22 + (i % 8) * 0.11,
    zOff: Math.sin(i * 1.7) * 0.55,
    hue: i % 3 === 0 ? 'amber' : 'cyan',
    size: 12 + (i % 5) * 7,
    speed: 0.42 + (i % 4) * 0.16,
  }));
}

interface SoftSpriteAtlas {
  readonly snowSoft: HTMLCanvasElement;
  readonly bubbleSoft: HTMLCanvasElement;
  readonly detritusSoft: HTMLCanvasElement;
  readonly bioCyan: HTMLCanvasElement;
  readonly bioAmber: HTMLCanvasElement;
}

let cachedAtlas: SoftSpriteAtlas | null = null;

function makeSoftSprite(size: number, stops: readonly (readonly [number, string])[]): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return null;
  const r = size / 2;
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

function getSoftSpriteAtlas(): SoftSpriteAtlas | null {
  if (cachedAtlas) return cachedAtlas;
  const snowSoft = makeSoftSprite(48, [
    [0, 'rgba(224, 242, 254, 0.52)'],
    [0.42, 'rgba(186, 230, 253, 0.20)'],
    [1, 'rgba(186, 230, 253, 0)'],
  ]);
  const bubbleSoft = makeSoftSprite(56, [
    [0, 'rgba(224, 249, 255, 0.10)'],
    [0.55, 'rgba(165, 243, 252, 0.24)'],
    [0.76, 'rgba(240, 253, 255, 0.42)'],
    [0.88, 'rgba(125, 211, 252, 0.12)'],
    [1, 'rgba(125, 211, 252, 0)'],
  ]);
  const detritusSoft = makeSoftSprite(48, [
    [0, 'rgba(232, 216, 178, 0.46)'],
    [0.45, 'rgba(196, 178, 134, 0.18)'],
    [1, 'rgba(166, 148, 108, 0)'],
  ]);
  const bioCyan = makeSoftSprite(64, [
    [0, 'rgba(165, 243, 252, 0.90)'],
    [0.28, 'rgba(56, 189, 248, 0.46)'],
    [0.65, 'rgba(14, 165, 233, 0.13)'],
    [1, 'rgba(14, 165, 233, 0)'],
  ]);
  const bioAmber = makeSoftSprite(64, [
    [0, 'rgba(254, 240, 138, 0.88)'],
    [0.32, 'rgba(251, 146, 60, 0.42)'],
    [0.7, 'rgba(244, 63, 94, 0.11)'],
    [1, 'rgba(244, 63, 94, 0)'],
  ]);
  if (!snowSoft || !bubbleSoft || !detritusSoft || !bioCyan || !bioAmber) return null;
  cachedAtlas = { snowSoft, bubbleSoft, detritusSoft, bioCyan, bioAmber };
  return cachedAtlas;
}

/**
 * Renders either the background (`pass === 'bg'`) or foreground lens-DOF (`pass === 'fg'`)
 * 3D perspective marine-snow / surface-bubble pass.
 */
export function drawDepthSnowPass(
  ctx: CanvasRenderingContext2D,
  particles: readonly DepthSnowParticle[],
  opts: DepthSnowPassOptions
): void {
  const { width, height, cameraX, cameraDepth, pxPerMeter, surfaceY, thermoclineY, time, pass, xrayAlpha } = opts;
  const fgFade = pass === 'fg' ? Math.max(0, 1 - 0.85 * xrayAlpha) : 1;
  if (fgFade <= 0.02) return;

  const atlas = pass === 'fg' ? getSoftSpriteAtlas() : null;
  if (pass === 'fg' && !atlas) return;

  const deepFactor = Math.min(1, Math.max(0, (cameraDepth - 220) / 700));
  const sunlitFactor = Math.max(0, 1 - cameraDepth / 90);
  // Throttle particle count ~35% on narrow mobile viewports to keep 3x Retina phones at 60 fps
  const step = width <= 640 ? 3 : 1;

  ctx.save();
  for (let i = 0; i < particles.length; i++) {
    if (step > 1 && i % step === 2) continue;
    const p = particles[i]!;
    if (pass === 'bg' && p.fg) continue;
    if (pass === 'fg' && !p.fg) continue;

    const scale = projectZ(p.z);
    const speedX = 0.55 * scale;
    const speedY = 0.52 * scale;
    const sway = 8 * scale;

    const rawY = (p.y * height * 2 - cameraDepth * pxPerMeter * speedY + time * (sunlitFactor > 0.4 ? -12 : 8) * scale) % height;
    const py = (rawY + height) % height;
    if (py < surfaceY + 6) continue;

    const shearT = Math.min(1, Math.max(0, (py - (thermoclineY - 35)) / 70));
    const shearDrift = shearT * (time * (14 * scale) + Math.sin(time * 0.7 + p.phase) * 10 * scale);
    const rawX =
      (p.x * width - cameraX * speedX + shearDrift + Math.sin(time * (0.35 + 0.12 * scale) + p.phase) * sway) % width;
    const px = (rawX + width) % width;

    if (pass === 'fg' && atlas) {
      const sprite = sunlitFactor > 0.35 ? atlas.bubbleSoft : atlas.snowSoft;
      const d = p.size * Math.min(2.1, scale);
      ctx.globalAlpha = (sunlitFactor > 0.35 ? 0.52 : deepFactor > 0.5 ? 0.28 : 0.38) * fgFade;
      ctx.drawImage(sprite, px - d / 2, py - d / 2, d, d);
    } else if (p.glow && deepFactor > 0.14) {
      const pulse = 0.42 + 0.58 * Math.sin(time * 2.2 + p.phase);
      const haze = depthHazeAlpha(p.z);
      const a = haze * deepFactor * pulse;
      const r = Math.max(0.9, p.size * scale);
      ctx.fillStyle = `hsla(${p.hue}, 100%, 68%, ${a * 0.24})`;
      ctx.beginPath();
      ctx.arc(px, py, r * 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `hsla(${p.hue}, 100%, 78%, ${a})`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const haze = depthHazeAlpha(p.z);
      const r = Math.max(0.8, p.size * scale);
      ctx.fillStyle = `rgba(204, 238, 255, ${haze * (deepFactor > 0.6 ? 0.42 : 0.58)})`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Draws procedural sunlit caustic ribbons clipped inside the currently active hero path.
 * Caller is responsible for `ctx.save(); traceBody(); ctx.clip(); ... ctx.restore();`.
 */
export function drawDorsalCaustics(
  ctx: CanvasRenderingContext2D,
  time: number,
  x0: number,
  x1: number,
  yTop: number,
  yBot: number,
  alpha: number,
  lineWidth = 2.6
): void {
  if (alpha <= 0.02) return;
  const span = x1 - x0;
  const spacing = span / 9;
  const drift = ((time * 18) % spacing + spacing) % spacing;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.strokeStyle = `rgba(175, 245, 255, ${Math.min(0.45, alpha)})`;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  for (let i = -1; i <= 10; i++) {
    const cx = x0 + i * spacing + drift;
    const midY = (yTop + yBot) * 0.5;
    const w1 = Math.sin(time * 2.1 + i * 1.15) * 7;
    const w2 = Math.cos(time * 1.8 + i * 0.95) * 6;
    ctx.beginPath();
    ctx.moveTo(cx, yTop - 4);
    ctx.bezierCurveTo(cx + 8 + w1, yTop + (midY - yTop) * 0.65, cx - 6 + w2, midY + (yBot - midY) * 0.4, cx + 3, yBot);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Computes foreshortened 3D elliptical ring radii inscribed within a sonar beam of half-angle
 * `halfSpread`, supporting both narrow 5° laser beams (Narwhal) and wide cones (Sperm/Beaked Whale).
 */
export function computeSonarRingRadii(dist: number, halfSpread: number): { rx: number; ry: number } {
  const safeDist = Math.max(0, dist);
  const safeTan = Math.max(0.02, Math.tan(Math.max(0.02, Math.min(Math.PI * 0.45, halfSpread))));
  const ry = Math.max(3.2, safeDist * safeTan * 0.9);
  const rx = Math.max(1.4, ry * 0.26);
  return { rx, ry };
}

/**
 * Draws a 3D perspective volumetric echolocation sonar cone with foreshortened elliptical
 * acoustic rings (bright front arc + subtle back arc for cylinder depth).
 */
export function drawVolumetricSonarCone(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  coneLen: number,
  halfSpread: number,
  time: number,
  intensity: number,
  isBuzz: boolean,
  xrayAlpha: number
): void {
  const effIntensity = intensity * (1 - 0.5 * xrayAlpha);
  if (effIntensity <= 0.005) return;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  const grad = ctx.createRadialGradient(originX, originY, 8, originX, originY, coneLen);
  if (isBuzz) {
    grad.addColorStop(0, `rgba(245, 185, 66, ${effIntensity * 1.2})`);
    grad.addColorStop(0.5, `rgba(56, 232, 255, ${effIntensity * 0.42})`);
    grad.addColorStop(1, 'rgba(56, 232, 255, 0)');
  } else {
    grad.addColorStop(0, `rgba(56, 232, 255, ${effIntensity * 1.25})`);
    grad.addColorStop(0.5, `rgba(34, 211, 238, ${effIntensity * 0.38})`);
    grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
  }

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(originX, originY);
  ctx.arc(originX, originY, coneLen, -halfSpread, halfSpread);
  ctx.closePath();
  ctx.fill();

  // Foreshortened 3D elliptical acoustic rings sweeping outward along the beam
  const ringCount = isBuzz ? 6 : 4;
  const speed = isBuzz ? 1.45 : 0.78;
  for (let i = 0; i < ringCount; i++) {
    const u = (time * speed + i / ringCount) % 1;
    const dist = 24 + u * Math.max(8, coneLen - 28);
    const { rx, ry } = computeSonarRingRadii(dist, halfSpread);
    const fade = (1 - u) * Math.min(1, effIntensity * 3.4);

    // Bright front half of the 3D cone ring
    ctx.strokeStyle = isBuzz
      ? `rgba(254, 224, 130, ${fade * 0.72})`
      : `rgba(125, 230, 255, ${fade * 0.68})`;
    ctx.lineWidth = Math.max(0.8, 2.2 - u * 1.2);
    ctx.beginPath();
    ctx.ellipse(originX + dist, originY, rx, ry, 0, -Math.PI * 0.52, Math.PI * 0.52);
    ctx.stroke();

    // Subtle back half for 3D volumetric cylinder depth
    ctx.strokeStyle = isBuzz
      ? `rgba(245, 185, 66, ${fade * 0.22})`
      : `rgba(56, 189, 248, ${fade * 0.22})`;
    ctx.beginPath();
    ctx.ellipse(originX + dist, originY, rx, ry, 0, Math.PI * 0.52, Math.PI * 1.48);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws depth-sorted additive bioluminescent glow particles either behind (`layer === 'back'`)
 * or in front of (`layer === 'front'`) a deep-sea prey target (e.g., Colossal Squid).
 */
export function drawBioBloomLayer(
  ctx: CanvasRenderingContext2D,
  particles: readonly BioCloudParticle[],
  cx: number,
  cy: number,
  radiusPx: number,
  time: number,
  layer: 'back' | 'front',
  alpha: number
): void {
  if (alpha <= 0.02) return;
  const atlas = getSoftSpriteAtlas();
  if (!atlas) return;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = Math.min(1, alpha);
  for (const p of particles) {
    const isFront = p.zOff < 0;
    if ((layer === 'front') !== isFront) continue;
    const ang = p.angle + time * p.speed;
    const sc = projectZ(p.zOff);
    const r = p.radius * radiusPx;
    const bx = cx + Math.cos(ang) * r * sc * 1.15;
    const by = cy + Math.sin(ang) * r * sc * 0.72;
    const d = p.size * sc * (0.85 + 0.25 * Math.sin(time * 3.1 + p.angle));
    const spr = p.hue === 'amber' ? atlas.bioAmber : atlas.bioCyan;
    ctx.drawImage(spr, bx - d / 2, by - d / 2, d, d);
  }
  ctx.restore();
}

export interface UnderIceCrystalPlacement {
  readonly xFrac: number;
  readonly yOffsetPx: number;
  readonly z: number;
  readonly scale: number;
  readonly alpha: number;
  readonly phase: number;
  readonly size: number;
}

/**
 * Deterministic 3D depth-plane placement for drifting under-ice platelet crystals
 * beneath fast-ice ceilings (Weddell Seal, Arctic Narwhal, Emperor Penguin).
 */
export function computeUnderIceCrystalDepth(index: number): UnderIceCrystalPlacement {
  const idx = Math.max(0, Math.floor(index));
  const s1 = Math.sin(idx * 23.17 + 4.9) * 43758.5453;
  const r1 = s1 - Math.floor(s1);
  const s2 = Math.sin(idx * 61.33 + 1.7) * 43758.5453;
  const r2 = s2 - Math.floor(s2);
  const s3 = Math.sin(idx * 97.11 + 8.3) * 43758.5453;
  const r3 = s3 - Math.floor(s3);

  const isForeground = r3 < 0.28;
  const z = isForeground ? -0.22 + (r3 / 0.28) * 0.16 : 0.08 + ((r3 - 0.28) / 0.72) * 1.07;
  const scale = projectZ(z);
  const alpha = isForeground ? 0.48 : depthHazeAlpha(z, 0.56, 0.16);
  return {
    xFrac: r1,
    yOffsetPx: 18 + r2 * 147,
    z,
    scale,
    alpha,
    phase: r1 * Math.PI * 2,
    size: isForeground ? 10 + r2 * 16 : 1.4 + r2 * 1.8,
  };
}

const UNDER_ICE_CRYSTAL_COUNT = 22;
const UNDER_ICE_CRYSTALS: readonly UnderIceCrystalPlacement[] = Array.from(
  { length: UNDER_ICE_CRYSTAL_COUNT },
  (_, i) => computeUnderIceCrystalDepth(i)
);

/**
 * Renders refracted turquoise under-ice caustic shafts fanning from a fast-ice breathing hole
 * or ice lead, plus 2.5D-depth drifting platelet ice crystals (zero live blur filters).
 */
export function drawIceCeilingCaustics(
  ctx: CanvasRenderingContext2D,
  width: number,
  surfaceY: number,
  holeX: number,
  holeHalfW: number,
  time: number,
  xrayAlpha: number
): void {
  const fade = Math.max(0, 1 - 0.78 * xrayAlpha);
  if (fade <= 0.02) return;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  // 1. Refracted secondary under-ice caustic shafts fanning from the hole / lead
  for (let i = 0; i < 4; i++) {
    const u = (i - 1.5) / 1.5;
    const sway = Math.sin(time * 0.95 + i * 1.4) * 18;
    const topX = holeX + u * holeHalfW * 0.58;
    const botX = holeX + u * holeHalfW * 2.25 + sway;
    const halfTop = 10 + (i % 2) * 5;
    const halfBot = 36 + (i % 2) * 12;
    const lenY = 185 + (i % 2) * 35;

    const beamGrad = ctx.createLinearGradient(topX, surfaceY + 4, botX, surfaceY + lenY);
    beamGrad.addColorStop(0, `rgba(145, 248, 255, ${(0.22 * fade).toFixed(3)})`);
    beamGrad.addColorStop(0.55, `rgba(56, 224, 255, ${(0.08 * fade).toFixed(3)})`);
    beamGrad.addColorStop(1, 'rgba(56, 224, 255, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(topX - halfTop, surfaceY + 4);
    ctx.lineTo(topX + halfTop, surfaceY + 4);
    ctx.lineTo(botX + halfBot, surfaceY + lenY);
    ctx.lineTo(botX - halfBot, surfaceY + lenY);
    ctx.closePath();
    ctx.fill();
  }

  // 2. Drifting 2.5D under-ice platelet ice crystals (cached sprite for foreground bokeh; mobile-throttled)
  const atlas = getSoftSpriteAtlas();
  const step = width <= 640 ? 3 : 1;
  for (let i = 0; i < UNDER_ICE_CRYSTALS.length; i++) {
    if (step > 1 && i % step === 2) continue;
    const cr = UNDER_ICE_CRYSTALS[i]!;
    const px = (((cr.xFrac * width + Math.sin(time * 0.42 + cr.phase) * 14 * cr.scale + time * 4 * cr.scale) % width) + width) % width;
    const py = surfaceY + cr.yOffsetPx + Math.cos(time * 0.75 + cr.phase) * 4 * cr.scale;

    if (cr.z < 0 && atlas) {
      const d = cr.size * Math.min(1.6, cr.scale);
      ctx.globalAlpha = cr.alpha * fade;
      ctx.drawImage(atlas.snowSoft, px - d / 2, py - d / 2, d, d);
    } else {
      ctx.globalAlpha = cr.alpha * fade;
      const r = cr.size * cr.scale;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(cr.phase + time * 0.25);
      ctx.fillStyle = 'rgba(224, 250, 255, 0.85)';
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.4);
      ctx.lineTo(r * 0.9, 0);
      ctx.lineTo(0, r * 1.4);
      ctx.lineTo(-r * 0.9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

export interface SonarWaveEchoInput {
  readonly x: number;
  readonly depth: number;
  readonly radius: number;
  readonly maxRadius: number;
  readonly isCoda?: boolean;
}

/**
 * Computes `[0, 1]` acoustic echo-return shimmer intensity on a prey target when a non-coda
 * echolocation wavefront intersects or sweeps past `(preyX, preyDepth)`.
 */
export function computeAcousticEchoIntensity(
  preyX: number,
  preyDepth: number,
  sonarWaves: readonly SonarWaveEchoInput[],
  pxPerMeter: number
): number {
  const safePxPerMeter = Math.max(0.01, pxPerMeter);
  const bandHalfWidthPx = 55;
  let peak = 0;

  for (const w of sonarWaves) {
    if (w.isCoda) continue;
    const distPx = Math.hypot(preyX - w.x, (preyDepth - w.depth) * safePxPerMeter);
    const delta = Math.abs(distPx - w.radius);
    if (delta >= bandHalfWidthPx) continue;
    const waveLife = Math.max(0, 1 - w.radius / Math.max(1, w.maxRadius));
    const bandFalloff = 1 - delta / bandHalfWidthPx;
    const strength = Math.min(1, bandFalloff * (0.45 + 0.55 * waveLife));
    if (strength > peak) peak = strength;
  }

  return Math.max(0, Math.min(1, peak));
}

export type EpisodeWaterColumnPreset =
  | 'pelagicSunlit'
  | 'reefMacro'
  | 'turbidShallow'
  | 'twilight'
  | 'midnight'
  | 'underIce';

export interface EpisodeWaterPresetConfig {
  readonly density: number;
  readonly sizeScale: number;
  readonly bgRgb: readonly [number, number, number];
  readonly bgAlpha: number;
  readonly fgAlpha: number;
  readonly fgSprite: 'bubble' | 'snow' | 'detritus';
  readonly driftY: number;
  readonly allowGlow: boolean;
}

export const EPISODE_WATER_PRESETS: Readonly<Record<EpisodeWaterColumnPreset, EpisodeWaterPresetConfig>> = {
  pelagicSunlit: {
    density: 0.78,
    sizeScale: 0.95,
    bgRgb: [204, 242, 255],
    bgAlpha: 0.56,
    fgAlpha: 0.48,
    fgSprite: 'bubble',
    driftY: -12,
    allowGlow: false,
  },
  reefMacro: {
    density: 0.58,
    sizeScale: 1.38,
    bgRgb: [232, 218, 182],
    bgAlpha: 0.48,
    fgAlpha: 0.36,
    fgSprite: 'detritus',
    driftY: 4,
    allowGlow: false,
  },
  turbidShallow: {
    density: 1.0,
    sizeScale: 1.25,
    bgRgb: [194, 184, 152],
    bgAlpha: 0.62,
    fgAlpha: 0.46,
    fgSprite: 'detritus',
    driftY: 5,
    allowGlow: false,
  },
  twilight: {
    density: 0.72,
    sizeScale: 0.95,
    bgRgb: [192, 232, 255],
    bgAlpha: 0.46,
    fgAlpha: 0.34,
    fgSprite: 'snow',
    driftY: 8,
    allowGlow: true,
  },
  midnight: {
    density: 0.64,
    sizeScale: 0.88,
    bgRgb: [176, 218, 246],
    bgAlpha: 0.38,
    fgAlpha: 0.26,
    fgSprite: 'snow',
    driftY: 9,
    allowGlow: true,
  },
  underIce: {
    density: 0.68,
    sizeScale: 0.9,
    bgRgb: [214, 246, 255],
    bgAlpha: 0.52,
    fgAlpha: 0.42,
    fgSprite: 'snow',
    driftY: 5,
    allowGlow: false,
  },
};

export interface EpisodeWaterColumnOptions {
  readonly width: number;
  readonly height: number;
  readonly time: number;
  readonly pass: 'bg' | 'fg';
  readonly preset: EpisodeWaterColumnPreset;
  readonly xrayAlpha: number;
  readonly cameraX?: number;
  readonly cameraDepth?: number;
  readonly pxPerMeter?: number;
  readonly surfaceY?: number;
  readonly thermoclineY?: number;
}

let defaultEpisodeSnowField: readonly DepthSnowParticle[] | null = null;
function getDefaultEpisodeSnowField(): readonly DepthSnowParticle[] {
  if (!defaultEpisodeSnowField) {
    defaultEpisodeSnowField = createDepthSnowField(115, 0.15);
  }
  return defaultEpisodeSnowField;
}

/**
 * Water-column 2.5D suspended-particle / marine-snow pass for takeover episode drawers.
 * Reuses cached soft sprites (zero live blur filters), throttles on mobile (`width <= 640`),
 * and fades foreground bokeh cleanly in X-Ray (`1 - 0.85 * xrayAlpha`).
 */
export function drawEpisodeWaterColumn25d(
  ctx: CanvasRenderingContext2D,
  rctx: { readonly depthSnow?: readonly DepthSnowParticle[] },
  opts: EpisodeWaterColumnOptions
): void {
  const { width, height, time, pass, preset, xrayAlpha } = opts;
  const fgFade = pass === 'fg' ? Math.max(0, 1 - 0.85 * xrayAlpha) : 1;
  if (fgFade <= 0.02) return;

  const atlas = pass === 'fg' ? getSoftSpriteAtlas() : null;
  if (pass === 'fg' && !atlas) return;

  const cfg = EPISODE_WATER_PRESETS[preset];
  const particles = rctx.depthSnow ?? getDefaultEpisodeSnowField();
  const cameraX = opts.cameraX ?? 0;
  const cameraDepth = opts.cameraDepth ?? 0;
  const pxPerMeter = opts.pxPerMeter ?? 1;
  const surfaceY = opts.surfaceY ?? -20;
  const thermoclineY = opts.thermoclineY;
  const step = width <= 640 ? 3 : 1;
  const maxCount = Math.max(1, Math.round(particles.length * cfg.density));

  ctx.save();
  for (let i = 0; i < maxCount; i++) {
    if (step > 1 && i % step === 2) continue;
    const p = particles[i]!;
    if (pass === 'bg' && p.fg) continue;
    if (pass === 'fg' && !p.fg) continue;

    const scale = projectZ(p.z);
    const speedX = 0.55 * scale;
    const speedY = 0.52 * scale;
    const sway = 8 * scale;

    const rawY = (p.y * height * 2 - cameraDepth * pxPerMeter * speedY + time * cfg.driftY * scale) % height;
    const py = (rawY + height) % height;
    if (py < surfaceY + 6) continue;

    let shearDrift = 0;
    if (thermoclineY !== undefined) {
      const shearT = Math.min(1, Math.max(0, (py - (thermoclineY - 35)) / 70));
      shearDrift = shearT * (time * (14 * scale) + Math.sin(time * 0.7 + p.phase) * 10 * scale);
    }
    const rawX =
      (p.x * width - cameraX * speedX + shearDrift + Math.sin(time * (0.35 + 0.12 * scale) + p.phase) * sway) % width;
    const px = (rawX + width) % width;

    if (pass === 'fg' && atlas) {
      const sprite =
        cfg.fgSprite === 'bubble'
          ? atlas.bubbleSoft
          : cfg.fgSprite === 'detritus'
            ? atlas.detritusSoft
            : atlas.snowSoft;
      const d = p.size * cfg.sizeScale * Math.min(2.1, scale);
      ctx.globalAlpha = cfg.fgAlpha * fgFade;
      ctx.drawImage(sprite, px - d / 2, py - d / 2, d, d);
    } else if (p.glow && cfg.allowGlow) {
      const pulse = 0.42 + 0.58 * Math.sin(time * 2.2 + p.phase);
      const haze = depthHazeAlpha(p.z);
      const a = haze * (preset === 'midnight' ? 0.78 : 0.48) * pulse;
      const r = Math.max(0.9, p.size * cfg.sizeScale * scale);
      ctx.fillStyle = `hsla(${p.hue}, 100%, 68%, ${a * 0.24})`;
      ctx.beginPath();
      ctx.arc(px, py, r * 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `hsla(${p.hue}, 100%, 78%, ${a})`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const haze = depthHazeAlpha(p.z);
      const r = Math.max(0.8, p.size * cfg.sizeScale * scale);
      ctx.fillStyle = `rgba(${cfg.bgRgb[0]}, ${cfg.bgRgb[1]}, ${cfg.bgRgb[2]}, ${haze * cfg.bgAlpha})`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export interface ThermalPlumePuffInput {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly alpha: number;
  readonly ageFrac: number;
  readonly rotation: number;
  readonly intensity: number;
}

/**
 * Deterministic 2.5D depth placement for billowing hydrothermal plume puffs
 * (`z ∈ [-0.14, 0.55]`), spanning both foreground and background planes.
 */
export function computeThermalPlumePuffDepth(seedIndex: number, puffIndex: number): CreatureDepthPlacement {
  const s = Math.sin((seedIndex * 31.7 + puffIndex * 127.1) + 19.3) * 43758.5453123;
  const u = s - Math.floor(s);
  const z = -0.14 + u * 0.69; // [-0.14, 0.55]
  return {
    z,
    scale: projectZ(z),
    alpha: depthHazeAlpha(z, 0.92, 0.44),
    foreground: z < 0,
  };
}

/**
 * Renders a 2.5D depth-sorted hydrothermal mineral smoke plume built on
 * `computeTurbulentPlumePuffs` with thermal orifice under-glow (not bio bloom)
 * and zero `ctx.filter` blurs.
 */
export function drawThermalPlume3D(
  ctx: CanvasRenderingContext2D,
  puffs: readonly ThermalPlumePuffInput[],
  opts: {
    readonly cx: number;
    readonly topY: number;
    readonly halfTop: number;
    readonly time: number;
    readonly seedIndex: number;
    readonly xrayAlpha: number;
  }
): void {
  const { cx, topY, halfTop, time, seedIndex, xrayAlpha } = opts;
  const thermalFade = Math.max(0.26, 1 - 0.74 * xrayAlpha);

  const sorted = puffs
    .map((p, idx) => ({ p, depth: computeThermalPlumePuffDepth(seedIndex, idx) }))
    .sort((a, b) => b.depth.z - a.depth.z);

  ctx.save();
  for (const { p, depth } of sorted) {
    const capSpread = p.ageFrac > 0.65 ? (p.ageFrac - 0.65) * 185 * (p.rotation % 2 > 1 ? 1 : -1) : 0;
    const capFlatten = p.ageFrac > 0.65 ? 1 - (p.ageFrac - 0.65) * 0.85 : 1;
    const rx = p.radius * depth.scale * (1 + (1 - capFlatten) * 0.95);
    const ry = p.radius * depth.scale * capFlatten;
    const px = p.x + capSpread * depth.scale;

    // Dark mineral-rich hydrothermal smoke
    ctx.fillStyle = `rgba(38, 44, 58, ${(p.alpha * depth.alpha * 0.92).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(px, p.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle warm thermal under-glow near the 380°C orifice (thermal, not bioluminescence)
    if (p.ageFrac < 0.25) {
      const heat = (1 - p.ageFrac / 0.25) * 0.34 * p.alpha * depth.alpha * thermalFade;
      ctx.fillStyle = `rgba(251, 146, 60, ${heat.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(px, p.y + ry * 0.18, rx * 0.72, ry * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft thermal orifice glow
  const glow = 0.65 + 0.35 * Math.sin(time * 4.5 + seedIndex);
  ctx.fillStyle = `rgba(255, 138, 42, ${(0.42 * glow * thermalFade).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx, topY + 1, halfTop * 1.15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

