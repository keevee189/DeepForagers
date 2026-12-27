import { isUprightPhone, seabedAnimalStripPx } from '../render/hudLayout.js';
import { gnClamp, gnLerp, gnSmoothstep } from './shared.js';
import { storyClockDuration, getEpisodeStoryTime } from './storyClock.js';
import type { ElectricRayBatteryState, ElectricRayCh3Beat } from '../types.js';

// ============================================================================
// Episode 18: Marbled Electric Ray — "The 200-Volt Living Battery"
// ============================================================================

export const ELECTRIC_RAY_DURATION_SEC = 96;

export interface ElectricRayDischargeSample {
  strikeU: number;
  strikeMs: number;
  liftY: number;
  discArch: number;
  sandBurst: number;
  sandCloak: number;
  nerveWave: number;
  voltageV: number;
  eodFreqHz: number;
  dipoleAlpha: number;
  mulletStunned: number;
  chargePct: number;
}

/**
 * Pure zero-buffer parametric evaluator (`strikeU ∈ [0, 1]`) shared by Beat 3a
 * (`1.0×` Real-Speed 0.35 s ambush) and Beat 3c (`↺ 25× Slow-Mo Replay`), guaranteeing
 * deterministic pause, speed toggle, Chapter Jumper, and C0 continuity.
 */
export function evaluateElectricRayDischarge(strikeU: number): ElectricRayDischargeSample {
  const u = gnClamp(strikeU, 0, 1);
  const strikeMs = u * 300;
  // Electric lobe fires synchronous nerve impulse down 4 paired electromotor nerves
  const nerveWave = gnSmoothstep(0.02, 0.24, u) * (1 - gnSmoothstep(0.74, 0.92, u));
  // Ray bursts clear of sand cloak and arches pectoral disc above prey
  const burstUp = gnSmoothstep(0.06, 0.3, u);
  const liftY = burstUp * 0.055;
  const discArch = gnSmoothstep(0.08, 0.34, u) * (1 - gnSmoothstep(0.76, 1.0, u) * 0.72);
  const sandBurst = gnSmoothstep(0.05, 0.2, u) * (1 - gnSmoothstep(0.28, 0.62, u));
  const sandCloak = 0.92 * (1 - gnSmoothstep(0.05, 0.25, u));

  // Synchronous series volley across ~450 electrocytes per column (~200 V at 200+ Hz)
  const volleyEnv = gnSmoothstep(0.2, 0.34, u) * (1 - gnSmoothstep(0.72, 0.92, u));
  const pulseRipple = 0.88 + 0.12 * Math.sin(u * Math.PI * 12);
  const voltageV = Math.round(200 * volleyEnv * pulseRipple);
  const eodFreqHz = Math.round(215 * volleyEnv);
  const dipoleAlpha = volleyEnv;
  const mulletStunned = gnSmoothstep(0.28, 0.56, u);
  const chargePct = gnLerp(100, 24, gnSmoothstep(0.22, 0.85, u));

  return {
    strikeU: u,
    strikeMs,
    liftY,
    discArch,
    sandBurst,
    sandCloak,
    nerveWave,
    voltageV,
    eodFreqHz,
    dipoleAlpha,
    mulletStunned,
    chargePct,
  };
}

export interface ElectricRayKinematics {
  chapter: 0 | 1 | 2 | 3;
  rayX: number;
  rayY: number;
  pitchRad: number;
  discArch: number;
  sandCloak: number;
  sandBurst: number;
  lorenziniGlow: number;
  preyBioMicroV: number;
  chargePct: number;
  voltageV: number;
  eodFreqHz: number;
  dipoleAlpha: number;
  nerveWave: number;
  stomachFill: number;
  bpm: number;
  depthM: number;
  mulletX: number;
  mulletY: number;
  mulletStunned: number;
  mulletSwallowed: number;
  wrasseActive: boolean;
  wrasseX: number;
  wrasseY: number;
  wrasseDir: 1 | -1;
  ch3Beat: ElectricRayCh3Beat;
  strikeU: number;
  strikeMs: number;
  replayActive: boolean;
  rewindFlash: number;
  inBulletTime: boolean;
  bulletBlend: number;
  phaseLabel: string;
}

/**
 * Pure deterministic, C0-continuous kinematics for Episode 18 (Marbled Electric Ray).
 * Evaluates electroreception, series battery charge, Real-Speed -> Rewind -> 25x Slow-Mo Replay,
 * and whole-prey swallowing purely from storyboard time `storyT` (0..96 s).
 */
export function computeElectricRayKinematics(storyT: number): ElectricRayKinematics {
  const t = gnClamp(storyT, 0, ELECTRIC_RAY_DURATION_SEC);
  const chapter: 0 | 1 | 2 | 3 = t < 24 ? 0 : t < 48 ? 1 : t < 72 ? 2 : 3;

  const baseRayX = 0.42;
  const baseRayY = 0.745;
  let rayX = baseRayX;
  let rayY = baseRayY;
  let pitchRad = 0.0;
  let discArch = 0.0;
  let sandCloak = 0.92;
  let sandBurst = 0.0;
  let lorenziniGlow = 0.0;
  let preyBioMicroV = 1.5;
  let chargePct = 92;
  let voltageV = 0;
  let eodFreqHz = 0;
  let dipoleAlpha = 0.0;
  let nerveWave = 0.0;
  let stomachFill = 0.0;
  let bpm = 36;
  const depthM = 12.0;
  let mulletX = 0.455;
  let mulletY = 0.675;
  let mulletStunned = 0.0;
  let mulletSwallowed = 0.0;
  let wrasseX = 1.15;
  let wrasseY = 0.42;
  const wrasseDir: 1 | -1 = -1;
  let ch3Beat: ElectricRayCh3Beat = 'real_speed';
  let strikeU = 0.0;
  let strikeMs = 0.0;
  let replayActive = false;
  let rewindFlash = 0.0;
  let inBulletTime = false;
  let bulletBlend = 0.0;
  let phaseLabel = 'Sand Cloak • 15 µV Sense';

  if (t < 24) {
    // Ch 1: Buried under Sicilian sand, sensing approaching red mullet (~15 µV)
    sandCloak = gnLerp(1.0, 0.92, gnSmoothstep(10.0, 24.0, t));
    lorenziniGlow = gnSmoothstep(6.0, 14.0, t);
    const swimIn = gnSmoothstep(1.5, 22.5, t);
    mulletX = gnLerp(0.84, 0.455, swimIn);
    mulletY = gnLerp(0.695, 0.675, swimIn);
    preyBioMicroV = gnLerp(1.5, 16.2, gnSmoothstep(4.0, 22.0, t));
    bpm = Math.round(gnLerp(34, 42, gnSmoothstep(10.0, 24.0, t)));
    phaseLabel = lorenziniGlow > 0.4 ? '15 µV Prey Locked' : 'Sand-Cloak Ambush';
  } else if (t < 48) {
    // Ch 2: Mullet hovers over buried snout; ray charges paired 500-cell electric organs
    sandCloak = 0.92;
    lorenziniGlow = 1.0;
    preyBioMicroV =
      16.2 + Math.sin((t - 24) * 1.8) * 0.4 * gnSmoothstep(24.0, 26.0, t) * (1 - gnSmoothstep(46.0, 48.0, t));
    chargePct = gnLerp(92, 100, gnSmoothstep(25.0, 44.0, t));
    nerveWave = 0.16 * gnSmoothstep(36.0, 42.0, t) * (1 - gnSmoothstep(45.0, 48.0, t));
    bpm = Math.round(gnLerp(42, 54, gnSmoothstep(26.0, 45.0, t)));
    phaseLabel = chargePct > 98.5 ? 'Battery 100% Primed' : 'Charging 500-Cell Stack';
  } else if (t < 72) {
    // Ch 3: 4-Beat Forensic Replay (high-speed-replay-spec.md)
    // Beat 3a: 48.0..51.5 (1.0x Real Speed 0.35 s ambush + aftermath)
    // Beat 3b: 51.5..52.5 (Rewind Scrub u: 1 -> 0 + cyan flash)
    // Beat 3c: 52.5..68.2 (25x Slow-Mo Instant Replay u: 0 -> 1)
    // Beat 3d: 68.2..72.0 (Live Settle into Ch 4)
    lorenziniGlow = 1.0 * (1 - gnSmoothstep(49.0, 51.0, t));
    preyBioMicroV = 16.2 * (1 - gnSmoothstep(48.6, 51.0, t));

    if (t < 51.5) {
      ch3Beat = 'real_speed';
      const u = t < 48.6 ? 0 : t < 48.95 ? (t - 48.6) / 0.35 : 1;
      const k = evaluateElectricRayDischarge(u);
      strikeU = k.strikeU;
      strikeMs = k.strikeMs;
      rayY = baseRayY - k.liftY;
      discArch = k.discArch;
      sandBurst = k.sandBurst;
      sandCloak = k.sandCloak;
      nerveWave = k.nerveWave;
      voltageV = k.voltageV;
      eodFreqHz = k.eodFreqHz;
      dipoleAlpha = k.dipoleAlpha;
      mulletStunned = k.mulletStunned;
      chargePct = k.chargePct;
      pitchRad = -0.05 * discArch;
      bpm = Math.round(gnLerp(54, 66, gnSmoothstep(48.6, 50.2, t)));
      phaseLabel = t < 48.6 ? 'Ambush Poised…' : '1.0× Real Speed • 200 V!';
    } else if (t < 52.5) {
      ch3Beat = 'rewind';
      const rewindP = gnSmoothstep(51.5, 52.5, t);
      rewindFlash = Math.sin(rewindP * Math.PI);
      const k = evaluateElectricRayDischarge(1 - rewindP);
      strikeU = k.strikeU;
      strikeMs = k.strikeMs;
      rayY = baseRayY - k.liftY;
      discArch = k.discArch;
      sandBurst = k.sandBurst;
      sandCloak = k.sandCloak;
      nerveWave = k.nerveWave;
      voltageV = k.voltageV;
      eodFreqHz = k.eodFreqHz;
      dipoleAlpha = k.dipoleAlpha;
      mulletStunned = k.mulletStunned;
      chargePct = k.chargePct;
      pitchRad = -0.05 * discArch;
      bpm = Math.round(gnLerp(66, 54, rewindP));
      phaseLabel = '↺ Rewinding 200 V Strike…';
    } else if (t < 68.2) {
      ch3Beat = 'slow_mo';
      replayActive = true;
      inBulletTime = true;
      bulletBlend = gnSmoothstep(52.5, 53.2, t) * (1 - gnSmoothstep(67.4, 68.2, t));
      const u = gnClamp((t - 52.5) / (68.2 - 52.5), 0, 1);
      const k = evaluateElectricRayDischarge(u);
      strikeU = k.strikeU;
      strikeMs = k.strikeMs;
      rayY = baseRayY - k.liftY;
      discArch = k.discArch;
      sandBurst = k.sandBurst;
      sandCloak = k.sandCloak;
      nerveWave = k.nerveWave;
      voltageV = k.voltageV;
      eodFreqHz = k.eodFreqHz;
      dipoleAlpha = k.dipoleAlpha;
      mulletStunned = k.mulletStunned;
      chargePct = k.chargePct;
      pitchRad = -0.05 * discArch;
      bpm = Math.round(gnLerp(54, 68, gnSmoothstep(52.5, 62.0, t)));
      phaseLabel =
        u < 0.26
          ? '↺ 25× Slow-Mo • Nerve Sync'
          : u < 0.74
            ? '↺ 200 V • 200 Hz Volley'
            : '↺ Prey Immobilized';
    } else {
      ch3Beat = 'live_after';
      const settle = gnSmoothstep(68.2, 72.0, t);
      const k = evaluateElectricRayDischarge(1);
      strikeU = 1;
      strikeMs = k.strikeMs;
      rayY = baseRayY - k.liftY;
      discArch = k.discArch;
      sandBurst = 0;
      sandCloak = 0;
      nerveWave = 0;
      voltageV = 0;
      eodFreqHz = 0;
      dipoleAlpha = 0;
      mulletStunned = 1;
      chargePct = 24;
      pitchRad = -0.05 * discArch * (1 - settle * 0.35);
      bpm = Math.round(gnLerp(68, 52, settle));
      phaseLabel = 'Live • Mullet Stunned';
    }
  } else {
    // Ch 4: Descend over immobilized mullet, swallow whole, recharge battery, re-cloak in sand
    ch3Beat = 'live_after';
    strikeU = 1;
    strikeMs = 300;
    const descend = gnSmoothstep(72.0, 77.0, t);
    rayY = gnLerp(baseRayY - 0.055, baseRayY, descend);
    discArch = gnLerp(0.28, 0.0, gnSmoothstep(72.0, 76.5, t));
    pitchRad = gnLerp(-0.05 * 0.28 * 0.65, 0.0, descend);

    mulletStunned = 1.0;
    mulletSwallowed = gnSmoothstep(74.5, 79.5, t);
    mulletX = gnLerp(0.455, baseRayX, mulletSwallowed);
    mulletY = gnLerp(0.675, baseRayY - 0.008, mulletSwallowed);
    stomachFill = gnSmoothstep(76.5, 83.0, t) * 0.94;

    chargePct = gnLerp(24, 100, gnSmoothstep(78.0, 92.0, t));
    sandCloak = gnSmoothstep(82.5, 92.5, t) * 0.96;
    preyBioMicroV = 0;
    bpm = Math.round(gnLerp(52, 36, gnSmoothstep(78.0, 93.0, t)));

    const wrasseSweep = gnSmoothstep(79.0, 94.5, t);
    wrasseX = gnLerp(1.16, -0.16, wrasseSweep);
    wrasseY = 0.42 - Math.sin(wrasseSweep * Math.PI) * 0.05;

    phaseLabel =
      mulletSwallowed < 0.95
        ? 'Whole-Prey Capture'
        : chargePct < 96
          ? 'Recharging Electrocytes'
          : 'Sand Cloak Restored';
  }

  return {
    chapter,
    rayX,
    rayY,
    pitchRad,
    discArch,
    sandCloak,
    sandBurst,
    lorenziniGlow,
    preyBioMicroV,
    chargePct,
    voltageV,
    eodFreqHz,
    dipoleAlpha,
    nerveWave,
    stomachFill,
    bpm,
    depthM,
    mulletX,
    mulletY,
    mulletStunned,
    mulletSwallowed,
    wrasseActive: t >= 79.0 && t <= 94.5,
    wrasseX,
    wrasseY,
    wrasseDir,
    ch3Beat,
    strikeU,
    strikeMs,
    replayActive,
    rewindFlash,
    inBulletTime,
    bulletBlend,
    phaseLabel,
  };
}

export function createElectricRayBatteryState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): ElectricRayBatteryState {
  const k = computeElectricRayKinematics(0);
  return {
    kind: 'electric_ray_battery',
    elapsed: 0,
    duration: storyClockDuration('electric_ray_battery', ELECTRIC_RAY_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    rayX: k.rayX,
    rayY: k.rayY,
    pitchRad: k.pitchRad,
    discArch: k.discArch,
    sandCloak: k.sandCloak,
    sandBurst: k.sandBurst,
    lorenziniGlow: k.lorenziniGlow,
    preyBioMicroV: k.preyBioMicroV,
    chargePct: k.chargePct,
    voltageV: k.voltageV,
    eodFreqHz: k.eodFreqHz,
    dipoleAlpha: k.dipoleAlpha,
    nerveWave: k.nerveWave,
    stomachFill: k.stomachFill,
    bpm: k.bpm,
    depthM: k.depthM,
    pressureAtm: 1 + k.depthM / 10,
    localTempC: 19.0,
    mulletX: k.mulletX,
    mulletY: k.mulletY,
    mulletStunned: k.mulletStunned,
    mulletSwallowed: k.mulletSwallowed,
    wrasseActive: k.wrasseActive,
    wrasseX: k.wrasseX,
    wrasseY: k.wrasseY,
    wrasseDir: k.wrasseDir,
    ch3Beat: k.ch3Beat,
    strikeU: k.strikeU,
    strikeMs: k.strikeMs,
    replayActive: k.replayActive,
    rewindFlash: k.rewindFlash,
    inBulletTime: k.inBulletTime,
    bulletBlend: k.bulletBlend,
    lorenziniPingTriggered: false,
    chargeHumTriggered: false,
    realSpeedShockTriggered: false,
    rewindTriggered: false,
    slowMoVolleyTriggered: false,
    sandBuryTriggered: false,
    phaseLabel: k.phaseLabel,
  };
}

export interface ElectricRayStepResult {
  chapterChanged: boolean;
  lorenziniPingFired: boolean;
  chargeHumStarted: boolean;
  realSpeedShockFired: boolean;
  rewindStarted: boolean;
  slowMoVolleyFired: boolean;
  sandBuryStarted: boolean;
}

export function stepElectricRayBatteryEpisode(
  ep: ElectricRayBatteryState,
  dt: number
): ElectricRayStepResult {
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const storyT = getEpisodeStoryTime(ep);
  const k = computeElectricRayKinematics(storyT);

  ep.chapter = k.chapter;
  ep.rayX = k.rayX;
  ep.rayY = k.rayY;
  ep.pitchRad = k.pitchRad;
  ep.discArch = k.discArch;
  ep.sandCloak = k.sandCloak;
  ep.sandBurst = k.sandBurst;
  ep.lorenziniGlow = k.lorenziniGlow;
  ep.preyBioMicroV = k.preyBioMicroV;
  ep.chargePct = k.chargePct;
  ep.voltageV = k.voltageV;
  ep.eodFreqHz = k.eodFreqHz;
  ep.dipoleAlpha = k.dipoleAlpha;
  ep.nerveWave = k.nerveWave;
  ep.stomachFill = k.stomachFill;
  ep.bpm = k.bpm;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + k.depthM / 10;
  ep.localTempC = 19.0;
  ep.mulletX = k.mulletX;
  ep.mulletY = k.mulletY;
  ep.mulletStunned = k.mulletStunned;
  ep.mulletSwallowed = k.mulletSwallowed;
  ep.wrasseActive = k.wrasseActive;
  ep.wrasseX = k.wrasseX;
  ep.wrasseY = k.wrasseY;
  ep.wrasseDir = k.wrasseDir;
  ep.ch3Beat = k.ch3Beat;
  ep.strikeU = k.strikeU;
  ep.strikeMs = k.strikeMs;
  ep.replayActive = k.replayActive;
  ep.rewindFlash = k.rewindFlash;
  ep.inBulletTime = k.inBulletTime;
  ep.bulletBlend = k.bulletBlend;
  ep.phaseLabel = k.phaseLabel;
  ep.completed = ep.elapsed >= ep.duration;

  let lorenziniPingFired = false;
  if (!ep.lorenziniPingTriggered && storyT >= 8.0) {
    ep.lorenziniPingTriggered = true;
    lorenziniPingFired = true;
  }
  let chargeHumStarted = false;
  if (!ep.chargeHumTriggered && storyT >= 26.0) {
    ep.chargeHumTriggered = true;
    chargeHumStarted = true;
  }
  let realSpeedShockFired = false;
  if (!ep.realSpeedShockTriggered && storyT >= 48.62) {
    ep.realSpeedShockTriggered = true;
    realSpeedShockFired = true;
  }
  let rewindStarted = false;
  if (!ep.rewindTriggered && storyT >= 51.5) {
    ep.rewindTriggered = true;
    rewindStarted = true;
  }
  let slowMoVolleyFired = false;
  if (!ep.slowMoVolleyTriggered && storyT >= 56.2) {
    ep.slowMoVolleyTriggered = true;
    slowMoVolleyFired = true;
  }
  let sandBuryStarted = false;
  if (!ep.sandBuryTriggered && storyT >= 82.8) {
    ep.sandBuryTriggered = true;
    sandBuryStarted = true;
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    lorenziniPingFired,
    chargeHumStarted,
    realSpeedShockFired,
    rewindStarted,
    slowMoVolleyFired,
    sandBuryStarted,
  };
}

export interface ElectricRayActorScreenCoords {
  L: number;
  floorY: number;
  arenaCenterX: number;
  rayX: number;
  rayY: number;
  snoutX: number;
  snoutY: number;
  organX: number;
  organY: number;
  spiracleX: number;
  spiracleY: number;
  mulletX: number;
  mulletY: number;
  zoom: number;
  zoomPivotX: number;
  zoomPivotY: number;
}

/**
 * Projects Marbled Electric Ray and Red Mullet anatomy into screen coordinates,
 * reserving right-edge clearance (`rightMargin = 180 px`) for the Tier 4 Oscilloscope card.
 * Upright phones have that card at the top, so there the whole ray, tail included, sits in the middle.
 */
export function computeElectricRayActorScreenCoords(
  ep: Pick<ElectricRayBatteryState, 'rayX' | 'rayY' | 'mulletX' | 'mulletY' | 'bulletBlend'>,
  w: number,
  h: number
): ElectricRayActorScreenCoords {
  const safeW = Math.max(320, w);
  const safeH = Math.max(320, h);
  const L = Math.min(safeW, safeH) * 0.5;
  const floorY = safeH - seabedAnimalStripPx(safeW, safeH);
  const arenaCenterX = isUprightPhone(safeW, safeH) ? safeW * 0.5 + L * 0.13 : Math.min(safeW * 0.43, (safeW - 180) * 0.5);
  const rayX = arenaCenterX + (ep.rayX - 0.42) * L * 1.8;
  const rayY = floorY - L * 0.02 + (ep.rayY - 0.745) * L * 1.6;
  const snoutX = rayX + 0.34 * L;
  const snoutY = rayY + 0.01 * L;
  const organX = rayX + 0.14 * L;
  const organY = rayY - 0.02 * L;
  const spiracleX = rayX + 0.18 * L;
  const spiracleY = rayY - 0.075 * L;
  const mulletX = arenaCenterX + (ep.mulletX - 0.42) * L * 2.25;
  const mulletY = floorY - L * 0.02 + (ep.mulletY - 0.745) * L * 1.6;
  const zoom = 1 + 0.12 * ep.bulletBlend;
  const zoomPivotX = rayX + 0.12 * L;
  const zoomPivotY = rayY - 0.04 * L;

  return {
    L,
    floorY,
    arenaCenterX,
    rayX,
    rayY,
    snoutX,
    snoutY,
    organX,
    organY,
    spiracleX,
    spiracleY,
    mulletX,
    mulletY,
    zoom,
    zoomPivotX,
    zoomPivotY,
  };
}
