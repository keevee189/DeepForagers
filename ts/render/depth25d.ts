/**
 * Shared 2.5D Depth, Perspective Parallax, Water Optics & Cached Bokeh/Bloom Helpers
 *
 * Pure Canvas 2D primitives engineered for 60 fps across desktop and mobile:
 *  - Zero per-frame `ctx.filter = 'blur(...)'` (uses once-cached offscreen soft sprites)
 *  - Deterministic `(x, y, z)` perspective projection (`scale = focal / (focal + z)`)
 *  - Clean X-Ray handoff (`globalAlpha` fades smoothly with `xrayAlpha`)
 *  - Automatic mobile particle throttling (`width <= 640`)
 */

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
  if (!snowSoft || !bubbleSoft || !bioCyan || !bioAmber) return null;
  cachedAtlas = { snowSoft, bubbleSoft, bioCyan, bioAmber };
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
  const tanHalf = Math.tan(halfSpread);
  for (let i = 0; i < ringCount; i++) {
    const u = (time * speed + i / ringCount) % 1;
    const dist = 24 + u * (coneLen - 28);
    const ry = Math.max(8, dist * tanHalf * 0.88);
    const rx = ry * 0.25;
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
