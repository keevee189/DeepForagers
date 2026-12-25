import { smoothstep01 } from './shared.js';
import { storyClockDuration, getEpisodeStoryTime } from './storyClock.js';
import type { OrcaAgentState, OrcaWaveWashState, WaveWashOutcome } from '../types.js';

// ==================== EPISODE 6: ANTARCTIC ORCA WAVE-WASHING (AERIAL) ====================

export const AERIAL_TILT_Y_SCALE = 0.86;
export const AERIAL_Z_LIFT_PX_PER_M = 4.2;

/**
 * Projects horizontal aerial coordinates `(surfaceX, surfaceY)` relative to `anchorX` and vertical
 * elevation `zMeters` (+ above water, - below water) into ~75°-tilted screen coordinates.
 * Uses `viewportHeight * 0.44` as centerY so it aligns 1-to-1 with `depthToScreenY(..., cameraDepth=0)`.
 */
export function projectAerialToScreen(
  surfaceX: number,
  surfaceY: number,
  zMeters: number,
  anchorX: number,
  cameraX: number,
  viewportHeight: number
): { x: number; y: number } {
  return {
    x: anchorX + surfaceX - cameraX,
    y: viewportHeight * 0.44 + surfaceY * AERIAL_TILT_Y_SCALE - zMeters * AERIAL_Z_LIFT_PX_PER_M,
  };
}

/**
 * Deterministic Ch 1 camera blend for `orca_wave_wash`:
 * `0` (~75° aerial) → smooth ramp (`1.8–3.4 s`) → `1` (eye-level side-view spy-hop, `3.4–11.4 s`)
 * → smooth ramp (`11.4–13.4 s`) → `0` (aerial for Ch 2–4).
 */
export function computeOrcaSpyCamMix(storyT: number): number {
  if (storyT < 1.8) return 0;
  if (storyT < 3.4) return smoothstep01((storyT - 1.8) / 1.6);
  if (storyT < 11.4) return 1;
  if (storyT < 13.4) return 1 - smoothstep01((storyT - 11.4) / 2.0);
  return 0;
}

export interface OrcaSpyhopSideLayout {
  readonly surfaceY: number;
  readonly floeLeft: number;
  readonly floeRight: number;
  readonly freeboardH: number;
  readonly keelH: number;
  readonly spyBell: number;
  readonly leadX: number;
  readonly leadY: number;
  readonly leadLength: number;
  readonly sealX: number;
  readonly sealY: number;
  readonly sealScale: number;
  readonly leadAnchor: { readonly x: number; readonly y: number };
  readonly sealAnchor: { readonly x: number; readonly y: number };
  readonly apronAnchor: { readonly x: number; readonly y: number };
  readonly floeRect: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly companions: ReadonlyArray<{
    readonly x: number;
    readonly y: number;
    readonly length: number;
    readonly alpha: number;
  }>;
}

const ORCA_SPYHOP_COMPANION_SLOTS: readonly {
  readonly rx: number;
  readonly ry: number;
  readonly scale: number;
  readonly alpha: number;
}[] = [
  { rx: 0.14, ry: 0.62, scale: 0.62, alpha: 0.48 },
  { rx: 0.26, ry: 0.72, scale: 0.52, alpha: 0.38 },
  { rx: 0.36, ry: 0.58, scale: 0.68, alpha: 0.56 },
];

/**
 * Shared pure screen-space layout for the Ch 1 eye-level side-view spy-hop cutaway.
 * Used identically by `cetaceanPack.ts` rendering, `resolveEpisodeFeatureWorldPos` spotlights,
 * and `OceanRenderer` hit-testing.
 */
export function computeOrcaSpyhopSideLayout(
  ep: OrcaWaveWashState,
  viewportWidth: number,
  viewportHeight: number
): OrcaSpyhopSideLayout {
  const surfaceY = viewportHeight * 0.44;
  const floeLeft = viewportWidth * 0.54;
  const floeRight = viewportWidth * 0.94;
  const freeboardH = 24;
  const keelH = Math.min(240, Math.max(96, viewportHeight - surfaceY - (viewportWidth < 700 ? 345 : 190)));
  const spyBell = Math.max(0, Math.min(1, ep.pod[0]?.spyHop ?? 0));
  const leadX = floeLeft - Math.min(viewportWidth * 0.08, 58);
  const submergedY = surfaceY + 58;
  const peakY = surfaceY - freeboardH - 4;
  const leadY = submergedY + (peakY - submergedY) * spyBell;
  const leadLength = Math.min(viewportWidth * 0.34, 230);
  const sealX = floeLeft + (floeRight - floeLeft) * 0.46;
  const sealY = surfaceY - freeboardH - 4;
  const sealScale = Math.min(viewportWidth * 0.12, 84);
  const companionBase = Math.min(viewportWidth * 0.18, 125);

  return {
    surfaceY,
    floeLeft,
    floeRight,
    freeboardH,
    keelH,
    spyBell,
    leadX,
    leadY,
    leadLength,
    sealX,
    sealY,
    sealScale,
    leadAnchor: { x: leadX + 10, y: leadY - leadLength * 0.22 },
    sealAnchor: { x: sealX, y: sealY - 6 },
    apronAnchor: { x: (floeLeft + floeRight) * 0.5, y: surfaceY + keelH * 0.52 },
    floeRect: {
      x: floeLeft,
      y: surfaceY - freeboardH,
      w: floeRight - floeLeft,
      h: freeboardH + keelH,
    },
    companions: ORCA_SPYHOP_COMPANION_SLOTS.map((slot) => ({
      x: viewportWidth * slot.rx,
      y: viewportHeight * slot.ry,
      length: companionBase * slot.scale,
      alpha: slot.alpha,
    })),
  };
}

/**
 * Pure constructive-wave superposition model for a pod of `podCount` orcas swimming abreast.
 * As `syncFactor -> 1` and `speedNorm -> 1`, individual Kelvin bow wakes merge in phase
 * (`podCount^0.85` amplification) into a single coherent ~1.8–2.4 m wash crest.
 */
export function computeConstructiveWaveHeight(
  syncFactor: number,
  podCount: number,
  speedNorm: number
): number {
  const n = Math.max(1, podCount);
  const sync = Math.max(0, Math.min(1, syncFactor));
  const spd = Math.max(0, Math.min(1.2, speedNorm));
  const incoherentGain = Math.sqrt(n);
  const coherentGain = Math.pow(n, 0.85);
  const combinedGain = incoherentGain + (coherentGain - incoherentGain) * sync;
  const baseBowWakeM = 0.72 * Math.pow(spd, 1.25);
  return Number(Math.min(2.5, Math.max(0, baseBowWakeM * combinedGain)).toFixed(2));
}

/**
 * Pure flexural floe tilt, overwash foam, and fracture-threshold model when a wave crest
 * sweeps across a drifting pack-ice floe of remaining percentage `floeRemainingPct`.
 */
export function computeFloeTiltAndFracture(
  waveCrestX: number,
  floeX: number,
  floeHalfW: number,
  waveAmpM: number,
  floeRemainingPct: number
): { tiltDeg: number; overwash: number; shouldFracture: boolean } {
  const safeHalfW = Math.max(20, floeHalfW);
  const leftEdge = floeX - safeHalfW;
  const rightEdge = floeX + safeHalfW;
  if (waveCrestX < leftEdge - 36 || waveCrestX > rightEdge + 54 || waveAmpM <= 0.2) {
    return { tiltDeg: 0, overwash: 0, shouldFracture: false };
  }

  const spanProgress = Math.max(0, Math.min(1.15, (waveCrestX - leftEdge) / (safeHalfW * 2)));
  const crestProximity = Math.sin(Math.min(1, spanProgress) * Math.PI);
  const sizeFactor = 1 + (100 - Math.max(25, Math.min(100, floeRemainingPct))) / 90;
  const tiltDeg = Number(
    Math.min(27, Math.max(0, waveAmpM * 6.8 * crestProximity * sizeFactor)).toFixed(1)
  );
  const overwash = Number(
    Math.min(1, Math.max(0, spanProgress * 0.88 * Math.min(1.15, waveAmpM / 1.7))).toFixed(2)
  );
  const stressIndex = waveAmpM * (0.75 + 0.35 * crestProximity);
  const shouldFracture = spanProgress >= 0.24 && spanProgress <= 0.78 && stressIndex >= 1.45;
  return { tiltDeg, overwash, shouldFracture };
}

/**
 * Generates a deterministic, organic non-rectangular polygon contour around `(0, 0)`
 * scaled to `(rx, ry)` for drifting pack-ice floes and calved ice shards.
 */
export function generateOrganicIcePolygon(
  rx: number,
  ry: number,
  seed: number,
  vertices = 14
): ReadonlyArray<{ x: number; y: number }> {
  const n = Math.max(6, Math.floor(vertices));
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < n; i++) {
    const theta = (i / n) * Math.PI * 2;
    const rawHash = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    const jitter = rawHash - Math.floor(rawHash);
    const harmonic =
      Math.sin(theta * 2 + seed * 0.13) * 0.08 +
      Math.cos(theta * 3 - seed * 0.07) * 0.06;
    const rScale = Math.max(0.76, Math.min(1.15, 0.96 + harmonic + (jitter - 0.5) * 0.18));
    pts.push({
      x: Number((Math.cos(theta) * rx * rScale).toFixed(2)),
      y: Number((Math.sin(theta) * ry * rScale).toFixed(2)),
    });
  }
  return pts;
}

/**
 * Builds 15 jagged glacial coastline vertices spanning `y = -20..viewportHeight + 20`
 * around `baseX`, leaving a gentle snowy cove near the aerial center (`0.44 * H`) for haul-out.
 */
export function buildJaggedCoastlinePoints(
  baseX: number,
  viewportHeight: number,
  seed: number
): ReadonlyArray<{ x: number; y: number }> {
  const count = 15;
  const minY = -20;
  const maxY = viewportHeight + 20;
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < count; i++) {
    const frac = i / (count - 1);
    const y = Number((minY + frac * (maxY - minY)).toFixed(1));
    const rawHash = Math.sin(seed * 19.31 + i * 91.7) * 43758.5453;
    const h = rawHash - Math.floor(rawHash);
    const inLandingCove = Math.abs(frac - 0.44) < 0.12;
    const offset = inLandingCove
      ? 6 + h * 12
      : (h - 0.48) * 42 + Math.sin(i * 1.9 + seed * 0.11) * 7;
    pts.push({
      x: Number((baseX + Math.max(-22, Math.min(26, offset))).toFixed(1)),
      y,
    });
  }
  return pts;
}

/** Edge of the land ice, right of the story's centre; at least 290 px so that the seal's floe keeps clear of it. */
export function computeOrcaFastIceEdgeX(viewportWidth: number, anchorX: number): number {
  return Math.max(290, Math.round(viewportWidth * 0.85 - anchorX));
}

/** Initializes a fresh 4-chapter aerial Antarctic Orca Wave-Washing episode (`0–40 m`, ~112 s). */
export function createOrcaWaveWashEpisodeState(
  anchorX: number,
  rng: () => number = Math.random,
  viewportWidth = 1280
): OrcaWaveWashState {
  const totalPasses: 2 | 3 = rng() < 0.5 ? 2 : 3;
  const outcome: WaveWashOutcome = rng() < 0.5 ? 'escape' : 'capture';
  const floeSeed = Math.floor(rng() * 100_000);
  const fastIceEdgeX = computeOrcaFastIceEdgeX(viewportWidth, anchorX);
  const pod: OrcaAgentState[] = [
    { id: 0, x: -126, y: -16, z: -2.6, headingRad: 0.12, speedNorm: 0.35, flukePhase: 0.0, spyHop: 0, underIce: false },
    { id: 1, x: -235, y: -96, z: -3.8, headingRad: 0.18, speedNorm: 0.32, flukePhase: 1.2, spyHop: 0, underIce: false },
    { id: 2, x: -258, y: 34, z: -4.2, headingRad: -0.1, speedNorm: 0.3, flukePhase: 2.4, spyHop: 0, underIce: false },
    { id: 3, x: -238, y: 112, z: -3.5, headingRad: -0.22, speedNorm: 0.34, flukePhase: 3.6, spyHop: 0, underIce: false },
  ];

  return {
    kind: 'orca_wave_wash',
    elapsed: 0,
    duration: storyClockDuration('orca_wave_wash', 112),
    storyTimeSec: 0,
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    localTempC: -1.8,
    totalPasses,
    outcome,
    currentPass: 0,
    pod,
    syncFactor: 0,
    callPulse: 0,
    callCooldown: 1.5,
    waveActive: false,
    waveCrestX: -280,
    waveAmplitudeM: 0,
    waveEnergy: 0,
    overwashProgress: 0,
    floeX: 46,
    floeY: 0,
    floeHalfW: 146,
    floeHalfH: 104,
    floeRemainingPct: 100,
    floeTiltDeg: 0,
    floeSeed,
    fractureCount: 0,
    fractureGlow: 0,
    calvedSlabs: [],
    fastIceEdgeX,
    sealX: 54,
    sealY: -4,
    sealZ: 0.9,
    sealHeadingRad: -0.25,
    sealState: 'resting',
    captureProgress: 0,
    bloodPlumeRadius: 0,
    captureX: 0,
    captureY: 0,
    bubbleTurbulence: 0,
    bubbleRings: [],
    phaseLabel: 'Pack-Ice Scout • Spy-Hop',
  };
}

const ABREAST_LANE_Y: readonly [number, number, number, number] = [-124, -41, 41, 124];


function stepHeadingToward(currentRad: number, targetRad: number, dt: number, rate = 7.0): number {
  const diff = ((targetRad - currentRad + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return currentRad + diff * Math.min(1, dt * rate);
}

/** Shared pass stepper for synchronized formation surge, sub-ice dive, east emergence, and ~10 s swim-around loop. */
function updateWaveWashPass(
  ep: OrcaWaveWashState,
  passNumber: number,
  isFinalPass: boolean,
  u: number,
  dt: number,
  out: { waveCrestHit: boolean; fracturedNow: boolean; sealWashedOff: boolean }
): void {
  ep.currentPass = passNumber;
  const floeLeft = ep.floeX - ep.floeHalfW;
  const surgeStartX = -325;
  const diveStartX = floeLeft - 66;
  const passExitX = 46 + (passNumber === 1 ? 196 : passNumber === 2 ? 162 : 136);

  if (u < 0.1) {
    const r = smoothstep01(u / 0.1);
    ep.syncFactor = Number((0.28 + r * 0.72).toFixed(2));
    ep.waveActive = false;
    ep.waveAmplitudeM = Math.max(0, ep.waveAmplitudeM - dt * 1.4);
    ep.waveEnergy = Math.max(0, ep.waveEnergy - dt * 1.2);
    ep.overwashProgress = Math.max(0, ep.overwashProgress - dt * 0.9);
    ep.floeTiltDeg = Math.max(0, ep.floeTiltDeg - dt * 18);

    for (let i = 0; i < ep.pod.length; i++) {
      const orca = ep.pod[i]!;
      const laneY = ABREAST_LANE_Y[i]!;
      orca.x += (surgeStartX - orca.x) * Math.min(1, dt * 6 + r * 0.4);
      orca.y += (laneY - orca.y) * Math.min(1, dt * 6 + r * 0.4);
      orca.z += (-1.0 - orca.z) * Math.min(1, dt * 5 + r * 0.4);
      orca.headingRad = stepHeadingToward(orca.headingRad, 0, dt, 9.0);
      orca.speedNorm = 0.45 + r * 0.2;
      orca.spyHop = 0;
      orca.underIce = false;
    }
    ep.sealState = ep.fractureCount > 0 ? 'bracing' : 'resting';
    ep.phaseLabel = `Pass ${passNumber}/${ep.totalPasses} • Abreast Align`;
    return;
  }

  if (u < 0.36) {
    const s = (u - 0.1) / 0.26;
    const ease = s * s * (1.6 - 0.6 * s);
    const lineX = surgeStartX + (diveStartX - surgeStartX) * ease;
    ep.syncFactor = 1.0;
    const speedNorm = 0.64 + s * 0.36 + (isFinalPass ? 0.08 : 0);

    for (let i = 0; i < ep.pod.length; i++) {
      const orca = ep.pod[i]!;
      orca.x = lineX;
      orca.y = ABREAST_LANE_Y[i]!;
      orca.z = -0.95;
      orca.headingRad = 0;
      orca.speedNorm = speedNorm;
      orca.spyHop = 0;
      orca.underIce = false;
    }

    const prevWaveX = ep.waveCrestX;
    ep.waveActive = true;
    ep.waveCrestX = lineX + 54 + s * 8;
    if (prevWaveX < floeLeft - 6 && ep.waveCrestX >= floeLeft - 6) {
      out.waveCrestHit = true;
    }
    ep.waveAmplitudeM = computeConstructiveWaveHeight(ep.syncFactor, 4, speedNorm);
    ep.waveEnergy = Number(Math.min(1, 0.35 + s * 0.65).toFixed(2));
    ep.overwashProgress = 0;
    ep.floeTiltDeg = 0;
    ep.sealState = 'bracing';
    ep.phaseLabel = `Pass ${passNumber}/${ep.totalPasses} • ${ep.waveAmplitudeM.toFixed(1)} m Crest`;
    return;
  }

  if (u < 0.58) {
    // Sub-ice dive underneath floe -> emerge cleanly on the far east side!
    const d = (u - 0.36) / 0.22;
    const prevWaveX = ep.waveCrestX;
    ep.waveActive = true;
    ep.waveCrestX = diveStartX + 62 + d * (ep.floeHalfW * 2 + 120);
    if (prevWaveX < floeLeft - 6 && ep.waveCrestX >= floeLeft - 6) {
      out.waveCrestHit = true;
    }

    const diveCurve = Math.sin(d * Math.PI);
    for (let i = 0; i < ep.pod.length; i++) {
      const orca = ep.pod[i]!;
      const sideSign = i < 2 ? -1 : 1;
      orca.x = diveStartX + d * (passExitX - diveStartX);
      orca.y = ABREAST_LANE_Y[i]! + (d > 0.72 ? ((d - 0.72) / 0.28) * sideSign * 22 : 0);
      orca.z = -1.0 - diveCurve * 8.2;
      const bankTarget = d > 0.72 && !isFinalPass ? sideSign * -0.45 : 0;
      orca.headingRad = stepHeadingToward(orca.headingRad, bankTarget, dt, 7.0);
      orca.speedNorm = 0.92 - d * 0.22;
      orca.spyHop = 0;
      orca.underIce =
        orca.z < -2.2 &&
        orca.x >= ep.floeX - ep.floeHalfW - 14 &&
        orca.x <= ep.floeX + ep.floeHalfW + 14 &&
        Math.abs(orca.y - ep.floeY) <= ep.floeHalfH + 16;
    }

    const waveEval = computeFloeTiltAndFracture(
      ep.waveCrestX,
      ep.floeX,
      ep.floeHalfW,
      ep.waveAmplitudeM,
      ep.floeRemainingPct
    );
    ep.floeTiltDeg = waveEval.tiltDeg;
    ep.overwashProgress = isFinalPass
      ? Math.max(ep.overwashProgress, waveEval.overwash)
      : Number((waveEval.overwash * 0.72).toFixed(2));
    ep.waveEnergy = Number(Math.max(0.1, 1 - d * 0.78).toFixed(2));

    // Trigger one progressive ice fracture per pass once the crest reaches the floe stress zone
    if (ep.fractureCount < passNumber && (waveEval.shouldFracture || d >= 0.34)) {
      ep.fractureCount = passNumber;
      ep.fractureGlow = 1.0;
      out.fracturedNow = true;

      const side = passNumber % 2 === 1 ? -1 : 1;
      const chunkW = isFinalPass ? 30 : 34;
      const chunkH = Math.max(32, ep.floeHalfH * 0.44);
      ep.calvedSlabs.push({
        id: passNumber,
        x: ep.floeX - ep.floeHalfW * 0.65,
        y: ep.floeY + side * (ep.floeHalfH * 0.56),
        vx: -14 - passNumber * 4,
        vy: side * (16 + passNumber * 3),
        halfW: chunkW,
        halfH: chunkH,
        rotationRad: side * 0.18,
        vRot: side * 0.14,
        alpha: 1,
      });

      ep.floeHalfW = Math.max(66, Math.round(ep.floeHalfW * (isFinalPass ? 0.8 : 0.77)));
      ep.floeHalfH = Math.max(58, Math.round(ep.floeHalfH * (isFinalPass ? 0.86 : 0.85)));
      ep.floeX = Math.min(72, ep.floeX + 8);
      ep.floeRemainingPct = Math.max(36, Math.round(ep.floeRemainingPct * 0.72));
    }

    if (!isFinalPass) {
      ep.sealState = 'bracing';
      ep.sealX = ep.floeX + 6;
      ep.sealY = ep.floeY - 2;
      ep.sealZ = 0.9 + Math.sin(d * Math.PI) * 0.35;
      ep.phaseLabel = `Pass ${passNumber}/${ep.totalPasses} • Sub-Ice Pass`;
    } else if (d < 0.42) {
      ep.sealState = 'bracing';
      ep.sealX = ep.floeX + 8;
      ep.sealY = ep.floeY;
      ep.sealZ = 0.9 + (d / 0.42) * 0.45;
      ep.phaseLabel = `Pass ${passNumber}/${ep.totalPasses} • Crest Wash!`;
    } else if (d < 0.78) {
      const slideP = (d - 0.42) / 0.36;
      ep.sealState = 'sliding';
      ep.sealX = ep.floeX + 8 + slideP * (ep.floeHalfW + 18);
      ep.sealY = ep.floeY + slideP * 14;
      ep.sealZ = Math.max(-0.6, 1.35 - slideP * 1.95);
      ep.sealHeadingRad = 0.15;
      ep.phaseLabel = `Pass ${passNumber}/${ep.totalPasses} • Seal Washed Off!`;
    } else {
      if (ep.sealState !== 'swimming' && ep.sealState !== 'escaped') {
        out.sealWashedOff = true;
      }
      const swimP = (d - 0.78) / 0.22;
      ep.sealState = 'swimming';
      ep.sealX = ep.floeX + ep.floeHalfW + 24 + swimP * 20;
      ep.sealY = ep.floeY + 14 + Math.sin(swimP * Math.PI) * 14;
      ep.sealZ = -0.8;
      ep.sealHeadingRad = 0.08;
      ep.phaseLabel = 'Seal Into Open Lead!';
    }
    return;
  }

  // u >= 0.58: Clear ~10 s split-pod swim-around loop on non-final passes, or hold lead on final pass
  ep.waveActive = false;
  ep.waveEnergy = Math.max(0, ep.waveEnergy - dt * 1.4);
  ep.waveAmplitudeM = Math.max(0, ep.waveAmplitudeM - dt * 1.8);
  ep.floeTiltDeg = Math.max(0, ep.floeTiltDeg - dt * 18);
  ep.overwashProgress = isFinalPass ? Math.max(0.25, ep.overwashProgress - dt * 0.4) : Math.max(0, ep.overwashProgress - dt * 0.9);

  if (!isFinalPass) {
    const tau = smoothstep01((u - 0.58) / 0.42);
    const theta = tau * Math.PI;
    const cx = (passExitX + surgeStartX) * 0.5;
    const rx = (passExitX - surgeStartX) * 0.5;
    const startYOffset = 22;

    for (let i = 0; i < ep.pod.length; i++) {
      const orca = ep.pod[i]!;
      const laneY = ABREAST_LANE_Y[i]!;
      const sideSign = i < 2 ? -1 : 1;
      const startY = laneY + sideSign * startYOffset;
      const apexY = sideSign * (ep.floeHalfH + 66 + (i === 0 || i === 3 ? 34 : 0));

      orca.x = cx + rx * Math.cos(theta);
      orca.y =
        startY * (1 - tau) +
        laneY * tau +
        (apexY - (startY * (1 - tau) + laneY * tau)) * Math.sin(theta);
      orca.z = -1.4 - Math.sin(theta) * 0.8;
      orca.speedNorm = 0.62;
      orca.spyHop = 0;
      orca.underIce = false;

      const dxDt = -rx * Math.sin(theta);
      const dyDt = (apexY - laneY) * Math.cos(theta);
      const tangent = tau > 0.86 ? 0 : Math.atan2(dyDt, dxDt);
      orca.headingRad = stepHeadingToward(orca.headingRad, tangent, dt, 7.5);
    }

    ep.sealState = 'bracing';
    ep.sealX = ep.floeX + 6;
    ep.sealY = ep.floeY - 2;
    ep.sealZ = 0.9;
    ep.phaseLabel = `Pass ${passNumber}/${ep.totalPasses} • Circling Around`;
    return;
  }

  // Final pass exit (u >= 0.58): seal sprints away in an S-curve while pod peels into active forward-swimming herding arcs
  const tailP = Math.max(0, Math.min(1, (u - 0.58) / 0.42));
  if (ep.sealState !== 'swimming' && ep.sealState !== 'escaped') {
    out.sealWashedOff = true;
  }
  ep.sealState = 'swimming';
  const sealStartX = ep.floeX + ep.floeHalfW + 44;
  ep.sealX = sealStartX + tailP * 40;
  ep.sealY = ep.floeY + 14 * (1 - tailP) + Math.sin(tailP * Math.PI * 2.0) * 26 * Math.sin(tailP * Math.PI);
  ep.sealZ = -0.8 + 0.1 * tailP - Math.sin(tailP * Math.PI) * 0.45;
  const dSealX = 40;
  const dSealY =
    -14 +
    26 *
      (2 * Math.PI * Math.cos(2 * Math.PI * tailP) * Math.sin(Math.PI * tailP) +
        Math.PI * Math.sin(2 * Math.PI * tailP) * Math.cos(Math.PI * tailP));
  ep.sealHeadingRad = Math.atan2(dSealY, dSealX);

  for (let i = 0; i < ep.pod.length; i++) {
    const orca = ep.pod[i]!;
    const sideSign = i < 2 ? -1 : 1;
    const isInner = i === 1 || i === 2;
    const startY = ABREAST_LANE_Y[i]! + sideSign * 22;
    const rx = isInner ? 68 : 82;
    const flareY = isInner ? 28 : 36;
    const sweepInY = isInner ? 32 : 42;
    const xPhase = tailP * Math.PI * 0.88;
    orca.x = passExitX + rx * Math.sin(xPhase);
    orca.y = startY + sideSign * (flareY * Math.sin(tailP * Math.PI) - sweepInY * smoothstep01(tailP));
    orca.z = -1.0 - Math.sin(tailP * Math.PI) * 1.4;
    const vx = rx * Math.PI * 0.88 * Math.cos(xPhase);
    const vy = sideSign * (flareY * Math.PI * Math.cos(tailP * Math.PI) - sweepInY * 6 * tailP * (1 - tailP));
    orca.headingRad = Math.atan2(vy, vx);
    orca.speedNorm = 0.72 + 0.06 * Math.sin(tailP * Math.PI);
    orca.spyHop = 0;
    orca.underIce = false;
  }
  ep.phaseLabel = 'Seal Into Open Lead!';
}

/**
 * Advances the 4-chapter (~112 s) aerial Antarctic Orca Wave-Washing episode:
 * - Ch 0 (`0–16 s`): Pack-Ice Scout — Spy-hop beside the floe & pulsed pod coordination calls.
 * - Ch 1 (`16–48 s`): Formation Surge — Pass 1 wave surge, sub-ice pass, east emergence & ~13 s swim-around loop.
 * - Ch 2 (`48–88 s`): Wash & Fracture — Pass 2 (and Pass 3 on 3-pass runs) shrinks the floe & washes the seal off.
 * - Ch 3 (`88–112 s`): Bubble Escape — Fluke-slap bubble bursts & agile S-turn Weddell Seal haul-out on Antarctic coast.
 */
export function stepOrcaWaveWashEpisode(
  ep: OrcaWaveWashState,
  dt: number
): {
  chapterChanged: boolean;
  callTriggered: boolean;
  waveCrestHit: boolean;
  fracturedNow: boolean;
  sealWashedOff: boolean;
  bubbleBurstTriggered: boolean;
  sealEscapedNow: boolean;
  sealCapturedNow: boolean;
  justCompleted: boolean;
} {
  if (ep.completed) {
    return {
      chapterChanged: false,
      callTriggered: false,
      waveCrestHit: false,
      fracturedNow: false,
      sealWashedOff: false,
      bubbleBurstTriggered: false,
      sealEscapedNow: false,
      sealCapturedNow: false,
      justCompleted: false,
    };
  }

  const prevChapter = ep.chapter;
  const safeDt = Math.max(0, dt);
  // Beats below are on the storyboard clock (Ch 1 stretched to fit its narration; see EPISODE_STORY_CLOCKS)
  const prevT = getEpisodeStoryTime(ep);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + safeDt);
  const t = getEpisodeStoryTime(ep);
  ep.storyTimeSec = t;

  let callTriggered = false;
  let waveCrestHit = false;
  let fracturedNow = false;
  let sealWashedOff = false;
  let bubbleBurstTriggered = false;
  let sealEscapedNow = false;
  let sealCapturedNow = false;

  // Decay visual pulses & advance continuous fluke swimming phases
  ep.callPulse = Math.max(0, ep.callPulse - safeDt * 0.9);
  ep.fractureGlow = Math.max(0, ep.fractureGlow - safeDt * 0.55);
  for (const orca of ep.pod) {
    orca.flukePhase += safeDt * (2.6 + orca.speedNorm * 4.2);
  }
  for (const slab of ep.calvedSlabs) {
    slab.x += slab.vx * safeDt;
    slab.y += slab.vy * safeDt;
    slab.vx *= Math.max(0, 1 - safeDt * 0.35);
    slab.vy *= Math.max(0, 1 - safeDt * 0.35);
    slab.rotationRad += slab.vRot * safeDt;
    slab.vRot *= Math.max(0, 1 - safeDt * 0.45);
  }
  for (let i = ep.bubbleRings.length - 1; i >= 0; i--) {
    const ring = ep.bubbleRings[i]!;
    ring.radiusPx += safeDt * 42;
    ring.alpha = Math.max(0, 1 - ring.radiusPx / Math.max(1, ring.maxRadiusPx));
    if (ring.alpha <= 0.02) {
      ep.bubbleRings.splice(i, 1);
    }
  }

  if (t < 16) {
    ep.chapter = 0;
    ep.currentPass = 0;
    const p = t / 16;
    ep.syncFactor = 0;
    ep.waveActive = false;
    ep.waveAmplitudeM = 0;
    ep.waveEnergy = 0;
    ep.overwashProgress = 0;
    ep.floeTiltDeg = 0;
    ep.bubbleTurbulence = 0;

    // Lead orca approaches floe west edge & spy-hops vertically (z: -2.4 -> +2.4 -> -1.4 m)
    const spyBell = Math.sin(smoothstep01(Math.max(0, Math.min(1, (t - 2) / 11))) * Math.PI);
    const lead = ep.pod[0]!;
    lead.x = ep.floeX - ep.floeHalfW - 26 + Math.sin(p * Math.PI) * 10;
    lead.y = -16 + Math.sin(t * 0.5) * 8;
    lead.z = -2.2 + spyBell * 4.6;
    lead.spyHop = Number(spyBell.toFixed(2));
    lead.headingRad = 0.08 * Math.cos(t * 0.7);
    lead.speedNorm = 0.25;
    lead.underIce = false;

    const restOffsets: readonly [number, number, number][] = [
      [-235, -96, -3.6],
      [-258, 34, -4.4],
      [-238, 112, -3.4],
    ];
    for (let i = 1; i < ep.pod.length; i++) {
      const orca = ep.pod[i]!;
      const [bx, by, bz] = restOffsets[i - 1]!;
      orca.x = bx - p * 65 + Math.sin(t * 0.6 + i) * 10;
      orca.y = by + Math.cos(t * 0.55 + i * 1.3) * 12;
      orca.z = bz + p * 1.4;
      orca.headingRad = p < 0.6 ? 0.25 - i * 0.15 : 0.08;
      orca.speedNorm = 0.35;
      orca.spyHop = 0;
      orca.underIce = false;
    }

    ep.sealState = 'resting';
    ep.sealX = ep.floeX + 8;
    ep.sealY = -4;
    ep.sealZ = 0.9;
    ep.phaseLabel = spyBell > 0.35 ? 'Spy-Hopping • Size-Up' : 'Pack-Ice Scout';

    for (const callTime of [4.2, 9.2, 13.5]) {
      if (prevT < callTime && t >= callTime) {
        ep.callPulse = 1.0;
        callTriggered = true;
      }
    }
  } else if (t < 48) {
    ep.chapter = 1;
    const u = (t - 16) / 32;
    const passOut = { waveCrestHit: false, fracturedNow: false, sealWashedOff: false };
    updateWaveWashPass(ep, 1, false, u, safeDt, passOut);
    waveCrestHit = passOut.waveCrestHit;
    fracturedNow = passOut.fracturedNow;
    sealWashedOff = passOut.sealWashedOff;
  } else if (t < 88) {
    ep.chapter = 2;
    const passOut = { waveCrestHit: false, fracturedNow: false, sealWashedOff: false };
    if (ep.totalPasses === 2) {
      const u = (t - 48) / 40;
      updateWaveWashPass(ep, 2, true, u, safeDt, passOut);
    } else if (t < 70) {
      const u = (t - 48) / 22;
      updateWaveWashPass(ep, 2, false, u, safeDt, passOut);
    } else {
      const u = (t - 70) / 18;
      updateWaveWashPass(ep, 3, true, u, safeDt, passOut);
    }
    waveCrestHit = passOut.waveCrestHit;
    fracturedNow = passOut.fracturedNow;
    sealWashedOff = passOut.sealWashedOff;
  } else {
    ep.chapter = 3;
    const p = (t - 88) / 24;
    ep.waveActive = false;
    ep.waveEnergy = Math.max(0, ep.waveEnergy - safeDt * 1.1);
    ep.waveAmplitudeM = Math.max(0, ep.waveAmplitudeM - safeDt * 1.5);
    ep.overwashProgress = Math.max(0, ep.overwashProgress - safeDt * 0.7);
    ep.floeTiltDeg = Math.max(0, ep.floeTiltDeg - safeDt * 16);

    if (ep.outcome === 'capture') {
      // Capture branch: bubble pincer blocks the seal before it reaches the coast, then cooperative pod feast!
      ep.bubbleTurbulence = t < 95 ? Number(Math.sin(Math.min(1, (t - 88) / 7) * Math.PI).toFixed(2)) : 0;
      if (t < 94.5) {
        for (const burstTime of [89.4, 92.0]) {
          if (prevT < burstTime && t >= burstTime) {
            bubbleBurstTriggered = true;
            ep.bubbleRings.push(
              {
                x: ep.floeX + ep.floeHalfW + 102,
                y: -22,
                radiusPx: 14,
                maxRadiusPx: 88,
                alpha: 1,
              },
              {
                x: ep.floeX + ep.floeHalfW + 106,
                y: 22,
                radiusPx: 12,
                maxRadiusPx: 82,
                alpha: 1,
              }
            );
          }
        }

        const chaseFrac = Math.min(1, (t - 88) / 6.5);
        const startX = ep.floeX + ep.floeHalfW + 84;
        const targetX = Math.min(ep.fastIceEdgeX - 28, ep.floeX + ep.floeHalfW + 122);
        const ease = smoothstep01(chaseFrac);
        ep.sealState = 'swimming';
        ep.sealX = startX + (targetX - startX) * ease;
        ep.sealY = Math.sin(chaseFrac * Math.PI * 3.0) * 34 * (1 - chaseFrac * 0.5);
        ep.sealZ = -0.7;
        ep.sealHeadingRad = stepHeadingToward(ep.sealHeadingRad, Math.cos(chaseFrac * Math.PI * 3.0) * 0.6, safeDt, 7.5);

        const pincerAngles = [-Math.PI * 0.72, -Math.PI * 0.25, Math.PI * 0.25, Math.PI * 0.72];
        const pincerDist = 115 - ease * 68;
        const ch4Ramp = smoothstep01((t - 88) / 0.7);
        const ch4Gain = Math.min(1, safeDt * 4.2 * ch4Ramp);
        for (let i = 0; i < ep.pod.length; i++) {
          const orca = ep.pod[i]!;
          const ang = pincerAngles[i]!;
          const tx = ep.sealX + Math.cos(ang) * pincerDist;
          const ty = ep.sealY + Math.sin(ang) * pincerDist * 0.78;
          orca.x += (tx - orca.x) * ch4Gain;
          orca.y += (ty - orca.y) * ch4Gain;
          orca.z += (-0.9 - orca.z) * ch4Gain;
          orca.headingRad = stepHeadingToward(
            orca.headingRad,
            Math.atan2(ep.sealY - orca.y, ep.sealX - orca.x),
            safeDt,
            8.0
          );
          orca.speedNorm = 0.85;
          orca.spyHop = 0;
          orca.underIce = false;
        }
        ep.phaseLabel = 'Pod Closing In • Pincer!';
      } else {
        if (ep.sealState !== 'captured') {
          sealCapturedNow = true;
          ep.sealState = 'captured';
          ep.captureX = ep.sealX;
          ep.captureY = ep.sealY;
        }
        const feedFrac = Math.min(1, (t - 94.5) / 17.5);
        ep.captureProgress = feedFrac;
        ep.bloodPlumeRadius = Number((18 + smoothstep01(Math.min(1, feedFrac * 1.55)) * 96).toFixed(1));
        ep.sealX = ep.captureX;
        ep.sealY = ep.captureY;
        ep.sealZ = -1.4;

        for (const callTime of [97.5, 104.5]) {
          if (prevT < callTime && t >= callTime) {
            ep.callPulse = 1.0;
            callTriggered = true;
          }
        }
        for (const splashTime of [94.6, 98.2, 102.5]) {
          if (prevT < splashTime && t >= splashTime) {
            bubbleBurstTriggered = true;
            ep.bubbleRings.push({
              x: ep.captureX + (Math.sin(splashTime * 3.1) * 14),
              y: ep.captureY + (Math.cos(splashTime * 2.7) * 12),
              radiusPx: 14,
              maxRadiusPx: 78,
              alpha: 0.9,
            });
          }
        }

        for (let i = 0; i < ep.pod.length; i++) {
          const orca = ep.pod[i]!;
          const orbitAngle = i * (Math.PI * 0.5) + feedFrac * Math.PI * 2.8;
          const lungeWave = Math.sin(feedFrac * Math.PI * 3 + i);
          const orbitRx = 62 - lungeWave * 16;
          const orbitRy = 48 - lungeWave * 12;
          const tx = ep.captureX + Math.cos(orbitAngle) * orbitRx;
          const ty = ep.captureY + Math.sin(orbitAngle) * orbitRy;
          const tz = -0.55 - (0.5 + 0.5 * Math.cos(feedFrac * Math.PI * 4 + i * 1.4)) * 1.35;
          orca.x += (tx - orca.x) * Math.min(1, safeDt * 4.5);
          orca.y += (ty - orca.y) * Math.min(1, safeDt * 4.5);
          orca.z += (tz - orca.z) * Math.min(1, safeDt * 4.0);
          orca.headingRad = stepHeadingToward(orca.headingRad, orbitAngle + Math.PI * 0.5, safeDt, 7.5);
          orca.speedNorm = 0.65;
          orca.spyHop = 0;
          orca.underIce = false;
        }
        ep.phaseLabel = feedFrac < 0.35 ? 'Pod Capture • Crimson Churn!' : 'Happy Meal • Pod Sharing!';
      }
    } else {
      // Escape branch: Trigger underwater fluke-slap bubble bursts in early Ch 3
      ep.bubbleTurbulence = p < 0.65 ? Number((Math.sin((p / 0.65) * Math.PI)).toFixed(2)) : 0;
      for (const burstTime of [89.4, 92.8, 96.4]) {
        if (prevT < burstTime && t >= burstTime) {
          bubbleBurstTriggered = true;
          ep.bubbleRings.push(
            {
              x: ep.floeX + ep.floeHalfW + 32,
              y: -22,
              radiusPx: 12,
              maxRadiusPx: 86,
              alpha: 1,
            },
            {
              x: ep.floeX + ep.floeHalfW + 48,
              y: 28,
              radiusPx: 10,
              maxRadiusPx: 76,
              alpha: 1,
            }
          );
        }
      }

      // Pod patrols smoothly in lead & glides away as seal escapes onto coastal land
      const podOffsets: readonly [number, number][] = [
        [-65, -96],
        [-28, -32],
        [-32, 34],
        [-68, 98],
      ];
      const ch4EscGain = Math.min(1, safeDt * 2.5 * smoothstep01((t - 88) / 0.7));
      for (let i = 0; i < ep.pod.length; i++) {
        const orca = ep.pod[i]!;
        const [ox, oy] = podOffsets[i]!;
        const targetX = p < 0.55 ? ep.floeX + ox + p * 75 : ep.floeX + ox + 42 - (p - 0.55) * 165;
        const targetY = oy + Math.sin(t * 0.8 + i) * 14;
        orca.x += (targetX - orca.x) * ch4EscGain;
        orca.y += (targetY - orca.y) * ch4EscGain;
        orca.z += (-3.4 - orca.z) * ch4EscGain;
        orca.headingRad = stepHeadingToward(orca.headingRad, p < 0.55 ? 0.15 : Math.PI * 0.78, safeDt, 4.5);
        orca.speedNorm = 0.52;
        orca.spyHop = 0;
        orca.underIce = false;
      }

      // Weddell Seal weaves agile S-turns across the lead & hauls out onto jagged coastal land at t ≈ 100.5 s
      const escapeFrac = Math.min(1, (t - 88) / 12.5);
      if (escapeFrac < 1) {
        const startX = ep.floeX + ep.floeHalfW + 84;
        const targetX = ep.fastIceEdgeX + 26;
        const ease = smoothstep01(escapeFrac);
        ep.sealState = 'swimming';
        ep.sealX = startX + (targetX - startX) * ease;
        ep.sealY = Math.sin(escapeFrac * Math.PI * 2.4) * 52 * (1 - escapeFrac * 0.45);
        ep.sealZ = escapeFrac > 0.86 ? -0.6 + ((escapeFrac - 0.86) / 0.14) * 1.6 : -0.7;
        ep.sealHeadingRad = stepHeadingToward(ep.sealHeadingRad, Math.cos(escapeFrac * Math.PI * 2.4) * 0.55, safeDt, 7.5);
        ep.phaseLabel = 'Bubble Bursts • Seal Weaving';
      } else {
        if (ep.sealState !== 'escaped') {
          sealEscapedNow = true;
        }
        ep.sealState = 'escaped';
        ep.sealX = ep.fastIceEdgeX + 28;
        ep.sealY = 6;
        ep.sealZ = 1.05;
        ep.sealHeadingRad = -0.3;
        ep.phaseLabel = 'Safe on Antarctic Coast!';
      }
    }
  }

  if (ep.elapsed >= ep.duration) {
    ep.completed = true;
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    callTriggered,
    waveCrestHit,
    fracturedNow,
    sealWashedOff,
    bubbleBurstTriggered,
    sealEscapedNow,
    sealCapturedNow,
    justCompleted: ep.completed,
  };
}
