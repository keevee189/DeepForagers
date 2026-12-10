/**
 * @fileoverview Shared pure, deterministic, zero-DOM micro-physics primitives for
 * Rare Ocean Episodes.
 *
 * Every function in this module is stateless and depends solely on explicit inputs
 * (`t`, positions, radii, pure pose callbacks) so `1–4` chapter jumping
 * (`seekEpisodeToChapter`) and zero-buffer slow-mo replay (`evaluate<Action>(strikeU)`)
 * produce identical, C0-continuous results with zero NaNs and bounded particle counts.
 */

export interface RepulsorActor {
  x: number;
  y: number;
  /** Semi-major repulsion radius (px). */
  rx: number;
  /** Semi-minor repulsion radius (px); defaults to `rx`. */
  ry?: number;
  /** Body rotation in radians; defaults to `0`. */
  angle?: number;
  /** Peak displacement scale in px; defaults to `0.65 * Math.min(rx, ry)`. */
  strength?: number;
  /** Optional actor velocity x (px/s) for bow-wave bias. */
  vx?: number;
  /** Optional actor velocity y (px/s) for bow-wave bias. */
  vy?: number;
  /** Optional 2.5D depth plane `z` for depth-gated repulsion. */
  z?: number;
}

export interface RepulsionOffset {
  dx: number;
  dy: number;
  /** Peak normalized proximity intensity in [0, 1]. */
  intensity: number;
}

export interface WaterlineCrossEvent {
  /** Horizontal crossing coordinate (px). */
  x: number;
  /** Simulation/story time when the crossing occurred (s). */
  tCross: number;
  /** Relative energy multiplier (default 1.0). */
  strength?: number;
  /** Horizontal spread scale in px (default 54). */
  radius?: number;
  /** Crossing direction: downward plunge or upward breach/leap. */
  direction?: 'down' | 'up';
}

export interface WaterlineSplashPacket {
  /** Vertical displacement to add to the baseline waterline y (px; positive = downward). */
  waveDy: number;
  /** Local white-water foam intensity in [0, 1]. */
  foamAlpha: number;
}

export interface SplashCrownDroplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
}

export interface SplashCrownResult {
  active: boolean;
  ageSec: number;
  crownHeight: number;
  crownWidth: number;
  crownAlpha: number;
  ringRadiusX: number;
  ringRadiusY: number;
  ringAlpha: number;
  droplets: SplashCrownDroplet[];
}

export interface FluidImpulseSource {
  x: number;
  y?: number;
  /** Passing-body or jet velocity x (px/s). */
  vx?: number;
  /** Passing-body or jet velocity y (px/s). */
  vy?: number;
  /** Influence radius (px). */
  radius: number;
  /** Peak bend contribution (rad, typically 0.15–0.85). */
  strength: number;
  /** Optional origin time (s) for expanding shockwave/pulse impulses. */
  tOrigin?: number;
  /** Optional radial propagation speed (px/s) when `tOrigin` is set. */
  waveSpeed?: number;
  /** Optional decay duration (s) when `tOrigin` is set (default 1.4). */
  decaySec?: number;
}

export interface FluidBendResult {
  /** Total bend angle in radians, clamped to [-1.05, 1.05]. */
  bendRad: number;
  /** High-frequency flutter modulation in [-1, 1]. */
  flutter: number;
  /** Combined impulse intensity in [0, 1]. */
  intensity: number;
}

export interface WakePoseSample {
  x: number;
  y: number;
  radius?: number;
  intensity?: number;
}

export interface WakeTrailPoint {
  x: number;
  y: number;
  ageSec: number;
  /** Normalized age in [0, 1] (0 = freshest, 1 = oldest). */
  ageFrac: number;
  radius: number;
  alpha: number;
  intensity: number;
  /** Approximate backward tangent unit vector. */
  dx: number;
  dy: number;
}

export interface PlumeOriginSample {
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  baseRadius?: number;
  intensity?: number;
}

export interface TurbulentPlumePuff {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  ageFrac: number;
  rotation: number;
  intensity: number;
}

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const u = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return u * u * (3 - 2 * u);
}

/** Deterministic unit hash in [0, 1) from an integer or float seed. */
function hash01(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * 1. Stateless distance-field body repulsion.
 * Displaces a point `(ptX, ptY)` smoothly outside each actor's elliptical envelope so
 * baitballs, schools, plankton, and ink clouds part around moving bodies identically
 * during live playback, `1–4` chapter seeks, and slow-mo replay.
 */
export function computeBodyRepulsionOffset(
  ptX: number,
  ptY: number,
  actors: readonly RepulsorActor[],
  radiusScale = 1,
  ptZ?: number
): RepulsionOffset {
  if (!Number.isFinite(ptX) || !Number.isFinite(ptY) || actors.length === 0) {
    return { dx: 0, dy: 0, intensity: 0 };
  }
  const scale = Math.max(0.05, Number.isFinite(radiusScale) ? radiusScale : 1);
  const hasPtZ = ptZ !== undefined && Number.isFinite(ptZ);
  let totalDx = 0;
  let totalDy = 0;
  let maxIntensity = 0;

  for (let i = 0; i < actors.length; i++) {
    const a = actors[i];
    if (!a || !Number.isFinite(a.x) || !Number.isFinite(a.y)) continue;
    let zWeight = 1;
    if (hasPtZ && a.z !== undefined && Number.isFinite(a.z)) {
      const dz = Math.abs((ptZ as number) - a.z);
      zWeight = 1 - smoothstep(0.08, 0.36, dz);
      if (zWeight <= 1e-4) continue;
    }
    const rx = Math.max(1e-3, (Number.isFinite(a.rx) ? a.rx : 0) * scale);
    const ry = Math.max(1e-3, (Number.isFinite(a.ry ?? a.rx) ? (a.ry ?? a.rx) : 0) * scale);
    const angle = Number.isFinite(a.angle) ? (a.angle as number) : 0;

    const relX = ptX - a.x;
    const relY = ptY - a.y;
    const cosA = angle === 0 ? 1 : Math.cos(-angle);
    const sinA = angle === 0 ? 0 : Math.sin(-angle);
    const lx = relX * cosA - relY * sinA;
    const ly = relX * sinA + relY * cosA;

    const nx = lx / rx;
    const ny = ly / ry;
    const distNorm = Math.hypot(nx, ny);
    if (distNorm >= 1) continue;

    // Smooth C1 falloff: 1 at center, 0 at boundary with zero slope at boundary.
    const oneMinus = 1 - distNorm;
    const falloff = oneMinus * oneMinus * (1 + 2 * distNorm) * zWeight;
    if (falloff > maxIntensity) maxIntensity = falloff;

    // Outward direction in local space; deterministic lateral fallback at exact center.
    let dirLx: number;
    let dirLy: number;
    if (distNorm > 1e-4) {
      dirLx = nx / distNorm;
      dirLy = ny / distNorm;
    } else {
      const sign = ((Math.floor(ptX + ptY) + i) & 1) === 0 ? 1 : -1;
      dirLx = 0;
      dirLy = sign;
    }

    // Rotate outward normal back to world space.
    const wCos = angle === 0 ? 1 : Math.cos(angle);
    const wSin = angle === 0 ? 0 : Math.sin(angle);
    const dirWx = dirLx * wCos - dirLy * wSin;
    const dirWy = dirLx * wSin + dirLy * wCos;

    const defaultStrength = 0.65 * Math.min(rx, ry);
    const strength =
      a.strength !== undefined && Number.isFinite(a.strength) ? Math.max(0, a.strength) : defaultStrength;

    let pushX = dirWx * strength * falloff;
    let pushY = dirWy * strength * falloff;

    // Optional bow-wave bias when actor velocity is supplied.
    if (a.vx !== undefined && a.vy !== undefined && Number.isFinite(a.vx) && Number.isFinite(a.vy)) {
      const speed = Math.hypot(a.vx, a.vy);
      if (speed > 1e-3) {
        const vux = a.vx / speed;
        const vuy = a.vy / speed;
        const ahead = clamp(dirWx * vux + dirWy * vuy, 0, 1);
        const bowBoost = 0.22 * strength * falloff * ahead;
        pushX += vux * bowBoost;
        pushY += vuy * bowBoost;
      }
    }

    totalDx += pushX;
    totalDy += pushY;
  }

  // Cap net displacement so stacked actors never launch particles off-screen.
  const maxPush = 140 * scale;
  const mag = Math.hypot(totalDx, totalDy);
  if (mag > maxPush && mag > 1e-6) {
    const s = maxPush / mag;
    totalDx *= s;
    totalDy *= s;
  }

  return { dx: totalDx, dy: totalDy, intensity: clamp(maxIntensity, 0, 1) };
}

/**
 * 2a. Deterministic damped surface-wave displacement packet for waterline crossings.
 * Superimpose `waveDy` onto an episode's baseline `waterY(x)` for splash-reactive waterlines.
 */
export function computeWaterlineSplashPacket(
  x: number,
  crossEvents: readonly WaterlineCrossEvent[],
  t: number
): WaterlineSplashPacket {
  if (!Number.isFinite(x) || !Number.isFinite(t) || crossEvents.length === 0) {
    return { waveDy: 0, foamAlpha: 0 };
  }

  let waveDy = 0;
  let foamAlpha = 0;

  for (let i = 0; i < crossEvents.length; i++) {
    const ev = crossEvents[i];
    if (!ev || !Number.isFinite(ev.x) || !Number.isFinite(ev.tCross)) continue;
    const dt = t - ev.tCross;
    if (dt < 0 || dt > 3.2) continue;

    const strength = clamp(ev.strength ?? 1, 0, 3);
    const radius = Math.max(12, ev.radius ?? 54);
    const dx = Math.abs(x - ev.x);
    const frontR = radius * (0.45 + dt * 1.45);
    if (dx > frontR * 2.4) continue;

    const onset = smoothstep(0, 0.08, dt);
    const decay = Math.exp(-dt * 1.55);
    const env = Math.exp(-((dx * dx) / (frontR * frontR * 0.72)));
    const phase = dx * (Math.PI * 2 / Math.max(24, radius * 0.85)) - dt * 11.5;
    const sign = ev.direction === 'up' ? -1 : 1;

    waveDy += sign * 9.5 * strength * onset * decay * env * Math.cos(phase);
    const localFoam = strength * onset * Math.exp(-dt * 2.1) * Math.exp(-((dx * dx) / (radius * radius * 0.38)));
    if (localFoam > foamAlpha) foamAlpha = localFoam;
  }

  return {
    waveDy: clamp(waveDy, -26, 26),
    foamAlpha: clamp(foamAlpha, 0, 1),
  };
}

/**
 * 2b. Deterministic ballistic splash crown, expanding ring, and droplets for a single
 * `depth = 0 m` crossing event at time `t`.
 */
export function computeSplashCrown(
  event: WaterlineCrossEvent,
  waterY: number,
  t: number,
  dropletCount = 10
): SplashCrownResult {
  const empty: SplashCrownResult = {
    active: false,
    ageSec: 0,
    crownHeight: 0,
    crownWidth: 0,
    crownAlpha: 0,
    ringRadiusX: 0,
    ringRadiusY: 0,
    ringAlpha: 0,
    droplets: [],
  };
  if (!Number.isFinite(t) || !Number.isFinite(waterY) || !Number.isFinite(event.x) || !Number.isFinite(event.tCross)) {
    return empty;
  }
  const dt = t - event.tCross;
  if (dt < 0 || dt > 1.35) return empty;

  const strength = clamp(event.strength ?? 1, 0.15, 2.5);
  const radius = Math.max(14, event.radius ?? 46);
  const count = clamp(Math.floor(dropletCount), 0, 24);

  const crownDur = 0.52;
  const crownU = clamp(dt / crownDur, 0, 1);
  const crownRise = Math.sin(crownU * Math.PI);
  const crownHeight = (16 + 18 * strength) * crownRise * (event.direction === 'up' ? 0.85 : 1.0);
  const crownWidth = radius * (0.42 + 0.55 * crownU);
  const crownAlpha = dt < crownDur ? clamp((1 - crownU * 0.85) * smoothstep(0, 0.04, dt) * 0.82, 0, 0.9) : 0;

  const ringU = clamp(dt / 1.25, 0, 1);
  const ringRadiusX = radius * (0.35 + 1.55 * ringU);
  const ringRadiusY = ringRadiusX * 0.22;
  const ringAlpha = clamp((1 - ringU) * (1 - ringU) * smoothstep(0, 0.05, dt) * 0.72 * Math.min(1.2, strength), 0, 0.85);

  const gravity = 260; // px/s^2
  const droplets: SplashCrownDroplet[] = [];
  for (let i = 0; i < count; i++) {
    const seed = event.x * 0.13 + event.tCross * 17.3 + i * 3.71;
    const spreadFrac = count > 1 ? (i / (count - 1)) * 2 - 1 : 0;
    const jitter = (hash01(seed) - 0.5) * 0.28;
    const vx = (spreadFrac + jitter) * (48 + 42 * strength);
    const vy0 = -(75 + (55 + 40 * hash01(seed + 11.3)) * strength) * (1 - 0.28 * Math.abs(spreadFrac));
    const dx = vx * dt;
    const dy = vy0 * dt + 0.5 * gravity * dt * dt;
    if (dy > 10) continue; // fell back into water
    const fade = clamp(1 - dt / 1.15, 0, 1) * smoothstep(0, 0.03, dt);
    droplets.push({
      x: event.x + dx,
      y: waterY + dy,
      vx,
      vy: vy0 + gravity * dt,
      radius: (1.4 + hash01(seed + 5.1) * 2.2) * Math.min(1.4, 0.75 + 0.35 * strength),
      alpha: clamp(fade * 0.88, 0, 0.9),
    });
  }

  return {
    active: true,
    ageSec: dt,
    crownHeight,
    crownWidth,
    crownAlpha,
    ringRadiusX,
    ringRadiusY,
    ringAlpha,
    droplets,
  };
}

/**
 * 3. Deterministic fluid bend & flutter impulse for environmental props
 * (seagrass, kelp, sea fans, algae tufts, siphonophore tentacles, octopus egg strings).
 */
export function computeFluidBendImpulse(
  propX: number,
  sources: readonly FluidImpulseSource[],
  t: number,
  propY?: number
): FluidBendResult {
  if (!Number.isFinite(propX) || !Number.isFinite(t)) {
    return { bendRad: 0, flutter: 0, intensity: 0 };
  }

  let bendRad = 0;
  let maxIntensity = 0;
  let flutterPhase = propX * 0.035 + t * 5.2;

  for (let i = 0; i < sources.length; i++) {
    const s = sources[i];
    if (!s || !Number.isFinite(s.x) || !Number.isFinite(s.radius) || s.radius <= 1e-3) continue;

    const dx = propX - s.x;
    const dy = propY !== undefined && s.y !== undefined && Number.isFinite(propY) && Number.isFinite(s.y)
      ? propY - s.y
      : 0;
    const dist = Math.hypot(dx, dy);

    let env: number;
    if (s.tOrigin !== undefined && Number.isFinite(s.tOrigin)) {
      // Expanding wave / jet / shockwave pulse
      const dt = t - s.tOrigin;
      const decaySec = Math.max(0.15, s.decaySec ?? 1.4);
      if (dt < 0 || dt > decaySec * 2.5) continue;
      const waveSpeed = Math.max(20, s.waveSpeed ?? 160);
      const frontR = dt * waveSpeed;
      const bandWidth = Math.max(16, s.radius * 0.45);
      const waveMatch = Math.exp(-(((dist - frontR) * (dist - frontR)) / (bandWidth * bandWidth)));
      const radialCap = clamp(1 - dist / Math.max(s.radius * 2.2, 1), 0, 1);
      const timeDecay = Math.exp(-dt / decaySec) * smoothstep(0, 0.05, dt);
      env = waveMatch * radialCap * timeDecay;
    } else {
      // Passing body or steady current/jet zone
      if (dist >= s.radius) continue;
      const u = 1 - dist / s.radius;
      env = u * u * (3 - 2 * u);
    }

    if (env <= 1e-4) continue;
    if (env > maxIntensity) maxIntensity = env;

    // Bend direction: follow source vx if provided, otherwise push away from source.x
    let dir: number;
    if (s.vx !== undefined && Number.isFinite(s.vx) && Math.abs(s.vx) > 1e-2) {
      dir = Math.sign(s.vx);
    } else {
      dir = Math.abs(dx) > 1e-3 ? Math.sign(dx) : ((i & 1) === 0 ? 1 : -1);
    }

    bendRad += dir * s.strength * env;
    flutterPhase += env * 2.4;
  }

  const intensity = clamp(maxIntensity, 0, 1);
  const flutter = Math.sin(flutterPhase) * intensity;

  return {
    bendRad: clamp(bendRad + flutter * 0.12, -1.05, 1.05),
    flutter,
    intensity,
  };
}

/**
 * 4. Seek-safe backward wake trail sampling.
 * Evaluates a pure pose callback backward in time over `count` samples separated by `stepSec`
 * to produce fluke/wing/tail vortex trails, bubble ribbons, and dark-zone bioluminescent streaks.
 */
export function computeWakeTrailPoints(
  poseAtTimeFn: (sampleT: number) => WakePoseSample | null,
  t: number,
  count: number,
  stepSec: number
): WakeTrailPoint[] {
  if (!Number.isFinite(t) || !Number.isFinite(stepSec) || stepSec <= 0 || count <= 0) {
    return [];
  }
  const n = clamp(Math.floor(count), 1, 24);
  const raw: { sample: WakePoseSample; ageSec: number; ageFrac: number }[] = [];

  for (let i = 0; i < n; i++) {
    const ageSec = i * stepSec;
    const sampleT = t - ageSec;
    if (sampleT < 0) break;
    const sample = poseAtTimeFn(sampleT);
    if (!sample || !Number.isFinite(sample.x) || !Number.isFinite(sample.y)) continue;
    const ageFrac = n > 1 ? i / (n - 1) : 0;
    raw.push({ sample, ageSec, ageFrac });
  }

  const out: WakeTrailPoint[] = [];
  for (let i = 0; i < raw.length; i++) {
    const cur = raw[i];
    const prev = i > 0 ? raw[i - 1].sample : cur.sample;
    const next = i + 1 < raw.length ? raw[i + 1].sample : cur.sample;
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const tMag = Math.hypot(tx, ty);
    const dx = tMag > 1e-4 ? tx / tMag : -1;
    const dy = tMag > 1e-4 ? ty / tMag : 0;

    const baseR = Math.max(1, cur.sample.radius ?? 4);
    const intensity = clamp(cur.sample.intensity ?? 1, 0, 1);
    const fadeIn = smoothstep(0, 0.12, cur.ageFrac + 0.08);
    const fadeOut = (1 - cur.ageFrac) * (1 - cur.ageFrac);

    out.push({
      x: cur.sample.x,
      y: cur.sample.y,
      ageSec: cur.ageSec,
      ageFrac: cur.ageFrac,
      radius: baseR * (1 + cur.ageFrac * 1.15),
      alpha: clamp(fadeIn * fadeOut * intensity, 0, 1),
      intensity,
      dx,
      dy,
    });
  }

  return out;
}

/**
 * 5a. Continuous deterministic turbulent plume puffs (silt wakes, hydrothermal smoke,
 * mud-ring curtains) driven purely by `(t - spawnT)`.
 */
export function computeTurbulentPlumePuffs(
  originFn: (spawnT: number) => PlumeOriginSample | null,
  t: number,
  count: number,
  spreadRate: number,
  lifetimeSec = 2.6
): TurbulentPlumePuff[] {
  if (!Number.isFinite(t) || !Number.isFinite(spreadRate) || count <= 0 || lifetimeSec <= 0.05) {
    return [];
  }
  const n = clamp(Math.floor(count), 1, 40);
  const spread = Math.max(0, spreadRate);
  const puffs: TurbulentPlumePuff[] = [];

  for (let i = 0; i < n; i++) {
    const phaseOffset = (i / n) * lifetimeSec;
    const cycleT = t + phaseOffset;
    const cycleIdx = Math.floor(cycleT / lifetimeSec);
    const age = cycleT - cycleIdx * lifetimeSec;
    const spawnT = t - age;
    if (spawnT < 0) continue;

    const origin = originFn(spawnT);
    if (!origin || !Number.isFinite(origin.x) || !Number.isFinite(origin.y)) continue;

    const ageFrac = clamp(age / lifetimeSec, 0, 1);
    const seed = cycleIdx * 19.37 + i * 7.13;
    const swirlAngle = hash01(seed) * Math.PI * 2 + age * (1.2 + hash01(seed + 2.1) * 1.4);
    const swirlR = (0.35 + 0.65 * hash01(seed + 4.7)) * spread * age * 0.55;

    const vx = Number.isFinite(origin.vx) ? (origin.vx as number) : 0;
    const vy = Number.isFinite(origin.vy) ? (origin.vy as number) : 0;
    const baseRadius = Math.max(2, origin.baseRadius ?? 10);
    const intensity = clamp(origin.intensity ?? 1, 0, 1);

    const fadeIn = smoothstep(0, 0.14, ageFrac);
    const fadeOut = 1 - smoothstep(0.55, 1.0, ageFrac);
    const alpha = clamp(fadeIn * fadeOut * intensity, 0, 1);
    if (alpha <= 1e-3) continue;

    puffs.push({
      x: origin.x + vx * age + Math.cos(swirlAngle) * swirlR,
      y: origin.y + vy * age + Math.sin(swirlAngle) * swirlR * 0.72,
      radius: baseRadius + age * spread * (0.65 + 0.55 * hash01(seed + 9.3)),
      alpha,
      ageFrac,
      rotation: swirlAngle,
      intensity,
    });
  }

  return puffs;
}

/**
 * 5b. One-shot radial turbulent burst plume (e.g., electric ray breaking its sand cloak,
 * octopus pounce silt puff, mantis shrimp impact sand cloud).
 */
export function computeBurstPlumePuffs(
  originX: number,
  originY: number,
  tBurst: number,
  t: number,
  count: number,
  spreadRate: number,
  lifetimeSec = 1.8,
  baseRadius = 8
): TurbulentPlumePuff[] {
  if (
    !Number.isFinite(originX) ||
    !Number.isFinite(originY) ||
    !Number.isFinite(tBurst) ||
    !Number.isFinite(t) ||
    lifetimeSec <= 0.05 ||
    count <= 0
  ) {
    return [];
  }
  const age = t - tBurst;
  if (age < 0 || age > lifetimeSec) return [];

  const n = clamp(Math.floor(count), 1, 32);
  const spread = Math.max(0, spreadRate);
  const ageFrac = clamp(age / lifetimeSec, 0, 1);
  const fadeIn = smoothstep(0, 0.08, ageFrac);
  const fadeOut = 1 - smoothstep(0.45, 1.0, ageFrac);
  const baseAlpha = clamp(fadeIn * fadeOut, 0, 1);
  if (baseAlpha <= 1e-3) return [];

  const puffs: TurbulentPlumePuff[] = [];
  for (let i = 0; i < n; i++) {
    const seed = originX * 0.07 + tBurst * 13.1 + i * 5.23;
    const theta = (i / n) * Math.PI * 2 + (hash01(seed) - 0.5) * 0.45;
    const speedScale = 0.65 + 0.7 * hash01(seed + 3.1);
    const dist = Math.sqrt(ageFrac) * spread * lifetimeSec * 0.65 * speedScale;
    const rise = -ageFrac * spread * 0.35 * (0.5 + 0.5 * hash01(seed + 6.7));

    puffs.push({
      x: originX + Math.cos(theta) * dist,
      y: originY + Math.sin(theta) * dist * 0.48 + rise,
      radius: Math.max(2, baseRadius) * (0.7 + 1.35 * ageFrac) * (0.75 + 0.5 * hash01(seed + 8.9)),
      alpha: clamp(baseAlpha * (0.65 + 0.35 * hash01(seed + 1.9)), 0, 1),
      ageFrac,
      rotation: theta + ageFrac * 1.4,
      intensity: baseAlpha,
    });
  }

  return puffs;
}
