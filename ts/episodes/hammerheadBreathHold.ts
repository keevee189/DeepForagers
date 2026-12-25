import { smoothstep01, lerpNum } from './shared.js';
import { storyClockDuration, getEpisodeStoryTime } from './storyClock.js';
import type { HammerheadBreathHoldState } from '../types.js';

// ============================================================================
// Episode 19: Scalloped Hammerhead — "The Breath-Holding Shark"
// ============================================================================

export const HAMMERHEAD_DURATION_SEC = 96;

/** Expresses the hammerhead's heart rate in plain words (no primary source for the illustrative 44/18 bpm). */
export function hammerheadHeartWords(bpm: number): 'slow' | 'normal' {
  return bpm < 30 ? 'slow' : 'normal';
}

/** Oahu tropical ocean temperature profile: 26.0°C surface -> thermocline (80..280 m) -> 4.8°C at 800 m. */
export function computeHammerheadWaterTempC(depthM: number): number {
  const d = Math.max(0, Math.min(850, depthM));
  if (d <= 55) return 26.0;
  if (d <= 290) {
    const u = smoothstep01((d - 55) / (290 - 55));
    return lerpNum(26.0, 11.5, u);
  }
  const u = smoothstep01((d - 290) / (800 - 290));
  return lerpNum(11.5, 4.8, u);
}

export interface HammerheadKinematics {
  chapter: 0 | 1 | 2 | 3;
  sharkX: number;
  sharkY: number;
  pitchRad: number;
  depthM: number;
  waterTempC: number;
  coreTempC: number;
  gillOpenAmount: number;
  chillDip: number;
  oxygenPct: number;
  bpm: number;
  yawSweepRad: number;
  electroSweepAmp: number;
  squidX: number;
  squidY: number;
  squidDistM: number;
  squidBiolum: number;
  squidCaptured: number;
  schoolAlpha: number;
  thermoclineAlpha: number;
  phaseLabel: string;
}

/**
 * Pure C0-continuous storyboard evaluator for Episode 19 (`storyT ∈ [0, 96]`).
 * Drives both the side-profile main stage and the synchronized Top-Down Dorsal Inset 1:1.
 */
export function evaluateHammerheadState(storyT: number): HammerheadKinematics {
  const t = Math.max(0, Math.min(HAMMERHEAD_DURATION_SEC, storyT));
  const chapter: 0 | 1 | 2 | 3 = t < 24 ? 0 : t < 48 ? 1 : t < 72 ? 2 : 3;

  // Depth profile: 18 -> 45 m (Ch1) -> 800 m (Ch2) -> 780 m (Ch3) -> 290 m (t=82) -> 25 m (Ch4)
  let depthM = 18;
  if (t < 24) {
    depthM = lerpNum(18, 45, smoothstep01(t / 24));
  } else if (t < 48) {
    depthM = lerpNum(45, 800, smoothstep01((t - 24) / 24));
  } else if (t < 72) {
    depthM = lerpNum(800, 780, smoothstep01((t - 48) / 24));
  } else if (t < 82) {
    depthM = lerpNum(780, 290, smoothstep01((t - 72) / 10));
  } else {
    depthM = lerpNum(290, 25, smoothstep01((t - 82) / 14));
  }

  const waterTempC = computeHammerheadWaterTempC(depthM);

  // Gills open in Ch1 (1.0), clamp shut across 65..110 m in Ch2 (0.0), stay sealed in Ch3,
  // and reopen at ~290 m (t ≈ 80..83.5) on ascent!
  const sealDown = 1 - smoothstep01((t - 26) / 3.5);
  const openUp = smoothstep01((t - 80) / 3.0);
  const gillOpenAmount = t < 50 ? sealDown : openUp;

  // Chill dip peaks right after gills open in 11.5°C water at ~290 m (t ≈ 82..86)
  const chillRise = smoothstep01((t - 80.5) / 2.5);
  const chillFade = 1 - smoothstep01((t - 86.5) / 5.5);
  const chillDip = Math.max(0, Math.min(1, chillRise * chillFade));

  // Core muscle temperature: holds ~25.3°C at 800 m (+20.5°C ΔT), drops -2.9°C once gills open at 290 m,
  // plateaus through the cold lower thermocline, then rewarms in the upper thermocline via active swimming
  let coreTempC = 26.2;
  if (t < 24) {
    coreTempC = 26.2;
  } else if (t < 48) {
    coreTempC = lerpNum(26.2, 25.3, smoothstep01((t - 24) / 24));
  } else if (t < 72) {
    coreTempC = lerpNum(25.3, 24.7, smoothstep01((t - 48) / 24));
  } else if (t < 80.5) {
    coreTempC = 24.7;
  } else if (t < 84.5) {
    coreTempC = lerpNum(24.7, 21.8, smoothstep01((t - 80.5) / 4.0));
  } else if (t < 88.5) {
    coreTempC = 21.8;
  } else {
    coreTempC = lerpNum(21.8, 25.4, smoothstep01((t - 88.5) / 7.5));
  }

  // Oxygen reserve & heart rate (bradycardia 44 -> 18 bpm during deep breath-hold)
  let oxygenPct = 100;
  let bpm = 44;
  if (t < 24) {
    oxygenPct = 100;
    bpm = 44;
  } else if (t < 48) {
    const u = smoothstep01((t - 24) / 24);
    oxygenPct = lerpNum(100, 58, u);
    bpm = Math.round(lerpNum(44, 18, smoothstep01((t - 25) / 8)));
  } else if (t < 72) {
    const u = smoothstep01((t - 48) / 24);
    oxygenPct = lerpNum(58, 26, u);
    bpm = Math.round(lerpNum(18, 22, u));
  } else if (t < 82) {
    const u = smoothstep01((t - 72) / 10);
    oxygenPct = lerpNum(26, 22, u);
    bpm = Math.round(lerpNum(22, 34, smoothstep01((t - 78) / 4)));
  } else {
    const u = smoothstep01((t - 82) / 14);
    oxygenPct = lerpNum(22, 100, u);
    bpm = Math.round(lerpNum(34, 44, u));
  }

  // Shark screen-normalized position & pitch (C0 smooth)
  let sharkX = 0.42;
  let sharkY = 0.44;
  let pitchRad = 0.03;
  if (t < 24) {
    const u = smoothstep01((t - 16) / 8);
    sharkX = lerpNum(0.42, 0.44, u);
    sharkY = lerpNum(0.44, 0.47, u);
    pitchRad = lerpNum(0.03, 0.42, u);
  } else if (t < 48) {
    const uIn = smoothstep01((t - 24) / 5);
    const uOut = smoothstep01((t - 42) / 6);
    sharkX = lerpNum(0.44, 0.39, smoothstep01((t - 24) / 24));
    sharkY = lerpNum(0.47, 0.54, smoothstep01((t - 24) / 14)) * (1 - uOut) + 0.50 * uOut;
    pitchRad = lerpNum(0.42, 0.62, uIn) * (1 - uOut) + 0.06 * uOut;
  } else if (t < 72) {
    const u = smoothstep01((t - 48) / 24);
    const uAsc = smoothstep01((t - 69) / 3);
    const lungeEnv =
      smoothstep01((t - 65.5) / 1.2) * (1 - smoothstep01((t - 68.5) / 2.2));
    sharkX = lerpNum(0.39, 0.44, u) + 0.055 * lungeEnv;
    sharkY = lerpNum(0.50, 0.49, u);
    pitchRad = lerpNum(0.06, 0.02, u) * (1 - uAsc) + -0.52 * uAsc;
  } else {
    const uLevel = smoothstep01((t - 88) / 7);
    const uClimb = smoothstep01((t - 72) / 10);
    sharkX = lerpNum(0.44, 0.42, smoothstep01((t - 72) / 24));
    sharkY = lerpNum(0.49, 0.40, uClimb) * (1 - uLevel) + 0.43 * uLevel;
    pitchRad = lerpNum(-0.52, -0.58, smoothstep01((t - 72) / 4)) * (1 - uLevel) + -0.04 * uLevel;
  }

  // Ch 3 Jewel Squid & <1 m close-range electro-sweep (C0-continuous across t=48 and t=72)
  const squidApproach = smoothstep01((t - 49) / 10);
  const squidDistM =
    t < 48
      ? 6.0
      : t < 70
        ? lerpNum(6.0, 0.35, squidApproach)
        : lerpNum(0.35, 6.0, smoothstep01((t - 70) / 4));
  const electroEnvelope =
    smoothstep01((t - 54) / 3) * (1 - smoothstep01((t - 68) / 3));
  const electroSweepAmp = Math.max(0, Math.min(1, electroEnvelope));
  const yawSweepRad = Math.sin(t * 4.2) * 0.28 * electroSweepAmp;

  const squidX = lerpNum(0.78, 0.61, squidApproach);
  const squidY = 0.50;
  const squidBiolum =
    smoothstep01((t - 47) / 3) * (1 - smoothstep01((t - 68.8) / 1.6));
  const squidCaptured = smoothstep01((t - 66.0) / 2.2) * (1 - smoothstep01((t - 73) / 2));

  const schoolAlpha = 1 - smoothstep01((t - 20) / 4);
  const thermoclineAlpha =
    smoothstep01((depthM - 70) / 40) * (1 - smoothstep01((depthM - 240) / 70));

  const phaseLabel =
    chapter === 0
      ? 'Ch 1 · Seamount School (26.0°C)'
      : chapter === 1
        ? 'Ch 2 · Living Thermos (Gills Sealed)'
        : chapter === 2
          ? 'Ch 3 · Midnight Electro-Sweep (<1 m)'
          : gillOpenAmount < 0.35
            ? 'Ch 4 · Deep Ascent (Gills Sealed)'
            : chillDip > 0.25 || waterTempC < 18.0
              ? 'Ch 4 · 290 m Ascent Chill (-2.8°C!)'
              : 'Ch 4 · Surface Warm Recharge';

  return {
    chapter,
    sharkX,
    sharkY,
    pitchRad,
    depthM,
    waterTempC,
    coreTempC,
    gillOpenAmount,
    chillDip,
    oxygenPct,
    bpm,
    yawSweepRad,
    electroSweepAmp,
    squidX,
    squidY,
    squidDistM,
    squidBiolum,
    squidCaptured,
    schoolAlpha,
    thermoclineAlpha,
    phaseLabel,
  };
}

export function createHammerheadBreathHoldState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): HammerheadBreathHoldState {
  const k = evaluateHammerheadState(0);
  return {
    kind: 'hammerhead_breath_hold',
    elapsed: 0,
    duration: storyClockDuration('hammerhead_breath_hold', HAMMERHEAD_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    sharkX: k.sharkX,
    sharkY: k.sharkY,
    pitchRad: k.pitchRad,
    depthM: k.depthM,
    pressureAtm: 1 + k.depthM / 10,
    waterTempC: k.waterTempC,
    localTempC: k.waterTempC,
    coreTempC: k.coreTempC,
    gillOpenAmount: k.gillOpenAmount,
    chillDip: k.chillDip,
    oxygenPct: k.oxygenPct,
    bpm: k.bpm,
    heartPhase: 0,
    yawSweepRad: k.yawSweepRad,
    electroSweepAmp: k.electroSweepAmp,
    squidX: k.squidX,
    squidY: k.squidY,
    squidDistM: k.squidDistM,
    squidBiolum: k.squidBiolum,
    squidCaptured: k.squidCaptured,
    schoolAlpha: k.schoolAlpha,
    thermoclineAlpha: k.thermoclineAlpha,
    gillSealTriggered: false,
    electroLockTriggered: false,
    ascentChillTriggered: false,
    phaseLabel: k.phaseLabel,
  };
}

export interface HammerheadStepResult {
  chapterChanged: boolean;
  gillSealFired: boolean;
  electroLockFired: boolean;
  ascentChillFired: boolean;
}

export function stepHammerheadBreathHoldEpisode(
  ep: HammerheadBreathHoldState,
  dt: number
): HammerheadStepResult {
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const storyT = getEpisodeStoryTime(ep);
  const k = evaluateHammerheadState(storyT);

  ep.chapter = k.chapter;
  ep.sharkX = k.sharkX;
  ep.sharkY = k.sharkY;
  ep.pitchRad = k.pitchRad;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + k.depthM / 10;
  ep.waterTempC = k.waterTempC;
  ep.localTempC = k.waterTempC;
  ep.coreTempC = k.coreTempC;
  ep.gillOpenAmount = k.gillOpenAmount;
  ep.chillDip = k.chillDip;
  ep.oxygenPct = k.oxygenPct;
  ep.bpm = k.bpm;
  ep.heartPhase += Math.max(0, dt) * (ep.bpm / 60) * Math.PI * 2;
  ep.yawSweepRad = k.yawSweepRad;
  ep.electroSweepAmp = k.electroSweepAmp;
  ep.squidX = k.squidX;
  ep.squidY = k.squidY;
  ep.squidDistM = k.squidDistM;
  ep.squidBiolum = k.squidBiolum;
  ep.squidCaptured = k.squidCaptured;
  ep.schoolAlpha = k.schoolAlpha;
  ep.thermoclineAlpha = k.thermoclineAlpha;
  ep.phaseLabel = k.phaseLabel;
  ep.completed = ep.elapsed >= ep.duration;

  let gillSealFired = false;
  if (!ep.gillSealTriggered && storyT >= 27.5) {
    ep.gillSealTriggered = true;
    gillSealFired = true;
  }
  let electroLockFired = false;
  if (!ep.electroLockTriggered && ep.chapter === 2 && ep.squidDistM < 1.0 && ep.squidCaptured < 0.5) {
    ep.electroLockTriggered = true;
    electroLockFired = true;
  }
  let ascentChillFired = false;
  if (!ep.ascentChillTriggered && storyT >= 81.5) {
    ep.ascentChillTriggered = true;
    ascentChillFired = true;
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    gillSealFired,
    electroLockFired,
    ascentChillFired,
  };
}

export interface HammerheadActorScreenCoords {
  L: number;
  sharkX: number;
  sharkY: number;
  cephalofoilX: number;
  cephalofoilY: number;
  gillX: number;
  gillY: number;
  squidX: number;
  squidY: number;
}

export function computeHammerheadActorScreenCoords(
  ep: Pick<HammerheadBreathHoldState, 'sharkX' | 'sharkY' | 'pitchRad' | 'squidX' | 'squidY'>,
  w: number,
  h: number
): HammerheadActorScreenCoords {
  const safeW = Math.max(320, w);
  const safeH = Math.max(320, h);
  const stageW = safeW < 540 ? safeW - 24 : Math.max(220, safeW - 168);
  const L = Math.min(340, stageW * 0.40, safeH * 0.48);
  const sharkX = stageW * ep.sharkX + 18;
  const sharkY = safeH * ep.sharkY;
  const cos = Math.cos(ep.pitchRad);
  const sin = Math.sin(ep.pitchRad);
  const cephalofoilX = sharkX + 0.42 * L * cos;
  const cephalofoilY = sharkY + 0.42 * L * sin;
  const gillX = sharkX + 0.16 * L * cos;
  const gillY = sharkY + 0.16 * L * sin;
  const squidX = stageW * ep.squidX + 18;
  const squidY = safeH * ep.squidY;
  return { L, sharkX, sharkY, cephalofoilX, cephalofoilY, gillX, gillY, squidX, squidY };
}
