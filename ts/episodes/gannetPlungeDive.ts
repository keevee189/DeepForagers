import { gnClamp, gnLerp, gnSmoothstep } from './shared.js';
import { storyClockDuration, getEpisodeStoryTime } from './storyClock.js';
import type { GannetCh2Beat, GannetPlungeState } from '../types.js';

// ============================================================================
// Episode 14: Cape Gannet & The Sardine Run — "The 100 km/h Plunge-Dive"
// ============================================================================

export const GANNET_DURATION_SEC = 96;
export const GANNET_SLOW_START_SEC = 37.0;
export const GANNET_IMPACT_SEC = 43.57;
export const GANNET_SLOW_END_SEC = 46.8;


export interface GannetImpactEval {
  impactU: number;
  altM: number;
  speedKmh: number;
  gForce: number;
  impactPulse: number;
  airbagInflate: number;
  bpm: number;
  pitchRad: number;
  splashProg: number;
  bubbleConeAlpha: number;
  cameraAltM: number;
  scenePxPerM: number;
}

/**
 * Pure parametric water-entry evaluator shared identically by Beat 2a (1.0x Real-Speed Plunge),
 * Beat 2b (Rewind Scrub), and Beat 2c (0.22x Slow-Mo Replay) so zero frame-recording buffer
 * is needed (per `rules/standards/high-speed-replay-spec.md`).
 *   impactU ∈ [0.00, 0.67]: +4.5 m -> 0.0 m aerial spear rush at 98 km/h
 *   impactU ≈ 0.67:         0.0 m surface breach -> 19.0 g deceleration peak
 *   impactU ∈ [0.67, 1.00]: 0.0 m -> -2.2 m silver bubble-cone spear & bradycardia
 */
export function evaluateGannetImpact(impactU: number, viewportHeight = 800): GannetImpactEval {
  const H = Math.max(420, viewportHeight);
  const u = gnClamp(impactU, 0, 1);
  const altM = gnLerp(4.5, -2.2, u);
  const dImpact = u - 0.67;
  const impactPulse =
    Math.exp(-(dImpact * dImpact) / 0.025) *
    gnSmoothstep(0.05, 0.35, u) *
    (1 - gnSmoothstep(0.92, 1.0, u));
  const gForce = 1.4 + impactPulse * 17.6;
  const speedKmh = gnLerp(98, 56, gnSmoothstep(0.65, 1.0, u));
  const airbagInflate = gnLerp(0.94, 0.8, gnSmoothstep(0.75, 1.0, u)) + impactPulse * 0.06;
  const bpm = gnLerp(184, 72, gnSmoothstep(0.68, 1.0, u));
  const pitchRad = Math.PI * 0.5;
  const splashProg = gnSmoothstep(0.62, 1.0, u);
  const bubbleConeAlpha = gnSmoothstep(0.66, 0.86, u);
  const cameraAltM = gnLerp(0.6, 0.3, gnSmoothstep(0.0, 0.35, u));
  const scenePxPerM = gnLerp(H / 14, H / 12.5, gnSmoothstep(0.0, 0.35, u));

  return {
    impactU: u,
    altM,
    speedKmh,
    gForce,
    impactPulse,
    airbagInflate,
    bpm,
    pitchRad,
    splashProg,
    bubbleConeAlpha,
    cameraAltM,
    scenePxPerM,
  };
}

export interface GannetKinematicsSample {
  altM: number;
  xNorm: number;
  pitchRad: number;
  facing: 1 | -1;
  speedKmh: number;
  gForce: number;
  wingFold: number;
  flapPhase: number;
  flapAmp: number;
  airbagInflate: number;
  impactPulse: number;
  bpm: number;
  slowMoAmt: number;
  ch2Beat: GannetCh2Beat;
  impactU: number;
  splashProg: number;
  bubbleConeAlpha: number;
  replayActive: boolean;
  rewindFlash: number;
  caughtSardine: number;
  stomachFill: number;
  cameraAltM: number;
  scenePxPerM: number;
  chapter: 0 | 1 | 2 | 3;
  phaseLabel: string;
}

/**
 * Pure deterministic kinematics for Episode 14 (Cape Gannet & The Sardine Run).
 * Altitude is in meters: `+30 m` sky -> `0 m` waterline -> `-12 m` underwater.
 */
export function computeGannetPlungeKinematics(
  elapsed: number,
  viewportHeight = 800
): GannetKinematicsSample {
  const t = gnClamp(elapsed, 0, GANNET_DURATION_SEC);
  const H = Math.max(420, viewportHeight);

  let altM = 27.5;
  let xNorm = 0;
  let pitchRad = 0;
  let facing: 1 | -1 = 1;
  let speedKmh = 46;
  let gForce = 1.0;
  let wingFold = 0;
  let flapPhase = t * 5.5;
  let flapAmp = 0.25;
  let airbagInflate = 0.08;
  let impactPulse = 0;
  let bpm = 162;
  let slowMoAmt = 0;
  let ch2Beat: GannetCh2Beat = t < 48 ? 'plunge' : 'live_after';
  let impactU = t < 48 ? 0 : 1;
  let splashProg = 0;
  let bubbleConeAlpha = 0;
  let replayActive = false;
  let rewindFlash = 0;
  let caughtSardine = 0;
  let stomachFill = 0;
  let cameraAltM = 10;
  let scenePxPerM = H / 44;
  let chapter: 0 | 1 | 2 | 3 = 0;
  let phaseLabel = 'Soaring over the Cold Corridor';

  if (t < 24) {
    chapter = 0;
    const loop = t * 0.55;
    const soarFade = 1 - gnSmoothstep(19, 24, t);
    xNorm = gnLerp(0.14, Math.sin(loop) * 0.22, soarFade);
    facing = soarFade < 0.05 || Math.cos(loop) >= 0 ? 1 : -1;
    altM = gnLerp(25.0, 27.5 + Math.sin(t * 0.9) * 1.4, soarFade);
    pitchRad = gnSmoothstep(20, 24, t) * 0.55;
    speedKmh = gnLerp(48, 44 + Math.sin(t * 0.8) * 5, soarFade);
    wingFold = gnSmoothstep(21, 24, t) * 0.15;
    flapAmp = gnLerp(0.75, 0.3 + 0.15 * Math.sin(t * 1.1), soarFade);
    airbagInflate = gnLerp(0.08, 0.1, gnSmoothstep(20, 24, t));
    cameraAltM = gnLerp(15, 7.5, gnSmoothstep(3, 18, t));
    scenePxPerM = H / 44;
    phaseLabel = t < 14 ? 'Soaring at +30 m' : 'Binocular Target Lock';
  } else if (t < 33.4) {
    chapter = 1;
    ch2Beat = 'plunge';
    const u = (t - 24) / 9.4;
    altM = gnLerp(25.0, 4.5, Math.pow(u, 1.48));
    xNorm = gnLerp(0.14, 0, gnSmoothstep(0, 0.6, u));
    facing = 1;
    pitchRad = gnLerp(0.55, Math.PI * 0.5, gnSmoothstep(0, 0.25, u));
    speedKmh = gnLerp(48, 98, Math.pow(u, 0.85));
    if (u < 0.42) {
      wingFold = gnLerp(0.15, 0.48, u / 0.42);
      flapAmp = gnLerp(0.75, 0.25, u / 0.42);
      flapPhase = 24 * 5.5 + (t - 24) * 14;
      phaseLabel = 'Powered Plunge Acceleration';
    } else if (u < 0.78) {
      wingFold = gnLerp(0.48, 0.62, (u - 0.42) / 0.36);
      flapAmp = gnLerp(0.25, 0.08, gnSmoothstep(0.42, 0.56, u));
      phaseLabel = 'M-Tuck Mid-Air Steering';
    } else {
      wingFold = gnLerp(0.62, 1.0, (u - 0.78) / 0.22);
      flapAmp = gnLerp(0.08, 0.0, gnSmoothstep(0.78, 0.92, u));
      phaseLabel = 'Needle-Spear Lock • Airbags Ready';
    }
    airbagInflate = gnLerp(0.1, 0.94, gnSmoothstep(0.55, 0.98, u));
    gForce = 1.0 + gnSmoothstep(0.6, 1.0, u) * 0.4;
    bpm = gnLerp(162, 184, gnSmoothstep(0, 0.7, u));
    cameraAltM = gnLerp(7.5, 0.6, gnSmoothstep(0.15, 1.0, u));
    scenePxPerM = gnLerp(H / 44, H / 14, gnSmoothstep(0.2, 1.0, u));
  } else if (t < 36.0) {
    // Beat 2a: 1.0x Real-Speed 98 km/h plunge splash (0.26 s entry + 2.34 s aftermath)
    chapter = 1;
    ch2Beat = 'real_speed';
    const u = t < 33.66 ? (t - 33.4) / 0.26 : 1;
    const k = evaluateGannetImpact(u, H);
    impactU = k.impactU;
    altM = k.altM;
    xNorm = 0;
    facing = 1;
    pitchRad = k.pitchRad;
    wingFold = 1.0;
    flapAmp = 0;
    speedKmh = k.speedKmh;
    gForce = k.gForce;
    impactPulse = k.impactPulse;
    airbagInflate = k.airbagInflate;
    bpm = k.bpm;
    splashProg = k.splashProg;
    bubbleConeAlpha = k.bubbleConeAlpha;
    cameraAltM = k.cameraAltM;
    scenePxPerM = k.scenePxPerM;
    phaseLabel = '1.0× Real Speed • 98 km/h!';
  } else if (t < GANNET_SLOW_START_SEC) {
    // Beat 2b: Rewind scrub (impactU: 1 -> 0 + cyan rewind flash)
    chapter = 1;
    ch2Beat = 'rewind';
    const rewindP = gnSmoothstep(36.0, GANNET_SLOW_START_SEC, t);
    rewindFlash = Math.sin(rewindP * Math.PI);
    const k = evaluateGannetImpact(1 - rewindP, H);
    impactU = k.impactU;
    altM = k.altM;
    xNorm = 0;
    facing = 1;
    pitchRad = k.pitchRad;
    wingFold = 1.0;
    flapAmp = 0;
    speedKmh = k.speedKmh;
    gForce = k.gForce;
    impactPulse = k.impactPulse;
    airbagInflate = k.airbagInflate;
    bpm = k.bpm;
    splashProg = k.splashProg;
    bubbleConeAlpha = k.bubbleConeAlpha;
    cameraAltM = k.cameraAltM;
    scenePxPerM = k.scenePxPerM;
    phaseLabel = '↺ Rewinding 98 km/h Entry…';
  } else if (t < GANNET_SLOW_END_SEC) {
    // Beat 2c: 0.22x Slow-Mo Forensic Replay
    chapter = 1;
    ch2Beat = 'slow_mo';
    replayActive = true;
    slowMoAmt = gnSmoothstep(37.0, 37.8, t) * (1 - gnSmoothstep(46.0, 46.8, t));
    const u = gnClamp((t - GANNET_SLOW_START_SEC) / (GANNET_SLOW_END_SEC - GANNET_SLOW_START_SEC), 0, 1);
    const k = evaluateGannetImpact(u, H);
    impactU = k.impactU;
    altM = k.altM;
    xNorm = 0;
    facing = 1;
    pitchRad = k.pitchRad;
    wingFold = 1.0;
    flapAmp = 0;
    speedKmh = k.speedKmh;
    gForce = k.gForce;
    impactPulse = k.impactPulse;
    airbagInflate = k.airbagInflate;
    bpm = k.bpm;
    splashProg = k.splashProg;
    bubbleConeAlpha = k.bubbleConeAlpha;
    cameraAltM = k.cameraAltM;
    scenePxPerM = k.scenePxPerM;
    phaseLabel = '0.22× Impact Slow-Mo • Airbags Cushioning';
  } else if (t < 48) {
    // Beat 2d: Live Settle into Ch 3
    chapter = 1;
    ch2Beat = 'live_after';
    const settle = gnSmoothstep(GANNET_SLOW_END_SEC, 48, t);
    const k = evaluateGannetImpact(1, H);
    impactU = 1;
    altM = k.altM;
    xNorm = 0;
    facing = 1;
    pitchRad = k.pitchRad;
    wingFold = 1.0;
    flapAmp = gnLerp(0, 0.05, settle);
    speedKmh = k.speedKmh;
    gForce = gnLerp(k.gForce, 1.0, settle);
    impactPulse = 0;
    airbagInflate = gnLerp(k.airbagInflate, 0.72 / (1 + 2.2 / 10), settle);
    bpm = k.bpm;
    splashProg = 1.0;
    bubbleConeAlpha = 1.0;
    cameraAltM = k.cameraAltM;
    scenePxPerM = k.scenePxPerM;
    phaseLabel = 'Live • Silver Bubble Spear';
  } else if (t < 72) {
    chapter = 2;
    splashProg = 1 - gnSmoothstep(48, 50.5, t);
    bubbleConeAlpha = 1 - gnSmoothstep(56, 64, t);
    const u = (t - 48) / 24;
    if (u < 0.28) {
      const v = u / 0.28;
      altM = gnLerp(-2.2, -6.5, gnSmoothstep(0, 1, v));
      pitchRad = gnLerp(Math.PI * 0.5, Math.PI * 0.34, v);
      xNorm = gnLerp(0, -0.09, v);
      wingFold = gnLerp(1.0, 0.65, gnSmoothstep(0.5, 1.0, v));
      flapAmp = 0.05;
      speedKmh = gnLerp(56, 20, v);
      phaseLabel = 'Silver Bubble-Cone Spear Glide';
    } else {
      const v = (u - 0.28) / 0.72;
      const oscFade = 1 - gnSmoothstep(0.82, 1.0, v);
      // Swoop slightly beneath the -9.0 m baitball (-10.4 m) and arc up right into its center (-9.0 m)
      altM = gnLerp(-6.5, -9.0, gnSmoothstep(0, 0.55, v)) - Math.sin(v * Math.PI) * 1.45;
      xNorm = gnLerp(-0.09, 0.015, gnSmoothstep(0, 0.92, v)) + Math.sin(v * Math.PI * 1.5) * 0.03 * oscFade;
      pitchRad = gnLerp(0.62, -0.06, gnSmoothstep(0, 0.65, v)) + Math.cos(v * Math.PI) * 0.14 * oscFade;
      wingFold = gnLerp(0.65, 0.18, gnSmoothstep(0, 0.22, v));
      flapPhase = t * 8.5;
      flapAmp = gnLerp(0.05, 0.92, gnSmoothstep(0, 0.18, v));
      speedKmh = 18 + Math.sin(t * 8.5) * 3.5 * oscFade;
      phaseLabel = 'Underwater Wing-Propelled Pursuit';
    }
    facing = 1;
    gForce = 1.0;
    airbagInflate = gnClamp(0.72 / (1 + Math.max(0, -altM) / 10), 0.28, 0.72);
    bpm = gnLerp(72, 48, gnSmoothstep(48, 56, t));
    cameraAltM = gnLerp(0.3, -8.2, gnSmoothstep(48, 56, t));
    scenePxPerM = gnLerp(H / 12.5, H / 17.5, gnSmoothstep(48, 54, t));
  } else {
    chapter = 3;
    const u = (t - 72) / 24;
    if (u < 0.36) {
      const v = u / 0.36;
      // Catch occurs right inside the -9.0 m baitball, then tilt slightly upward to swallow whole
      altM = gnLerp(-9.0, -8.4, gnSmoothstep(0.2, 1.0, v));
      xNorm = gnLerp(0.015, 0.03, v);
      pitchRad = gnLerp(-0.06, -0.42, gnSmoothstep(0.18, 0.85, v));
      wingFold = gnLerp(0.18, 0.72, gnSmoothstep(0.4, 1.0, v));
      flapAmp = gnLerp(0.92, 0.12, v);
      speedKmh = gnLerp(18, 9, v);
      caughtSardine = gnSmoothstep(0.06, 0.86, v);
      stomachFill = gnSmoothstep(0.45, 0.95, v);
      bpm = 48;
      cameraAltM = gnLerp(-8.2, -8.5, v);
      scenePxPerM = gnLerp(H / 17.5, H / 16.5, gnSmoothstep(0, 0.35, v));
      phaseLabel = 'Swallowing Sardine Underwater';
    } else if (u < 0.74) {
      const v = (u - 0.36) / 0.38;
      altM = gnLerp(-8.4, 0.4, gnSmoothstep(0, 1, v));
      xNorm = gnLerp(0.03, -0.02, v);
      pitchRad = gnLerp(-0.42, -Math.PI * 0.44, gnSmoothstep(0, 0.35, v));
      wingFold = gnLerp(0.72, 0.88, gnSmoothstep(0, 0.25, v));
      flapAmp = 0.06;
      speedKmh = gnLerp(9, 26, Math.sin(v * Math.PI * 0.8));
      caughtSardine = 1;
      stomachFill = 1;
      bpm = gnLerp(48, 125, gnSmoothstep(0.55, 1.0, v));
      cameraAltM = gnLerp(-8.5, 2.0, gnSmoothstep(0.15, 1.0, v));
      scenePxPerM = gnLerp(H / 16.5, H / 20, v);
      phaseLabel = 'Buoyant Trapped-Air Ascent';
    } else {
      const v = (u - 0.74) / 0.26;
      altM = gnLerp(0.4, 10.5, gnSmoothstep(0, 1, v));
      xNorm = gnLerp(-0.02, 0.2, gnSmoothstep(0, 1, v));
      pitchRad = gnLerp(-Math.PI * 0.44, -0.22, gnSmoothstep(0, 0.6, v));
      wingFold = gnLerp(0.88, 0.05, gnSmoothstep(0, 0.35, v));
      flapPhase = t * 10.5;
      flapAmp = gnLerp(0.06, 0.95, gnSmoothstep(0, 0.25, v));
      speedKmh = gnLerp(24, 48, v);
      caughtSardine = 1;
      stomachFill = 1;
      bpm = gnLerp(125, 165, v);
      cameraAltM = gnLerp(2.0, 6.2, v);
      scenePxPerM = gnLerp(H / 20, H / 24, v);
      phaseLabel = 'Bursting Back into the Wild Coast Sky';
    }
    facing = 1;
    gForce = 1.0;
    airbagInflate = gnClamp(gnLerp(0.72, 0.65, gnSmoothstep(72, 76, t)) / (1 + Math.max(0, -altM) / 10), 0.15, 0.72);
  }

  return {
    altM,
    xNorm,
    pitchRad,
    facing,
    speedKmh,
    gForce,
    wingFold,
    flapPhase,
    flapAmp,
    airbagInflate,
    impactPulse,
    bpm,
    slowMoAmt,
    ch2Beat,
    impactU,
    splashProg,
    bubbleConeAlpha,
    replayActive,
    rewindFlash,
    caughtSardine,
    stomachFill,
    cameraAltM,
    scenePxPerM,
    chapter,
    phaseLabel,
  };
}

/**
 * Maps an Episode 14 altitude (`+30 m` sky -> `-12 m` underwater) into global world depth
 * coordinates aligned with `OceanRenderer`'s camera (`cameraDepth = 10`, anchor ~`0.52 * H`).
 */
export function gannetAltToWorldDepth(
  altM: number,
  cameraAltM: number,
  pxPerMeter: number,
  scenePxPerM: number
): number {
  const safePxPerM = Math.max(0.25, pxPerMeter);
  // Global renderer puts `cameraDepth = 10` at `surfaceY + 10 * pxPerMeter` (~viewport center).
  return 10 - ((altM - cameraAltM) * scenePxPerM) / safePxPerM;
}

/** Highest place of the bird over the middle line (44 % down) on a sideways phone: clear of the top bar, wings included. */
const GANNET_SHORT_SCREEN_MAX_H = 500;
const GANNET_TOP_CLEARANCE_PX = 100;

/** On a sideways phone the camera follows the bird up, or it would fly above the top edge in chapters 1 and 2. */
export function gannetCameraAltM(cameraAltM: number, altM: number, scenePxPerM: number, sceneHeightPx: number): number {
  if (sceneHeightPx > GANNET_SHORT_SCREEN_MAX_H) return cameraAltM;
  const roomPx = Math.max(30, sceneHeightPx * 0.44 - GANNET_TOP_CLEARANCE_PX);
  return Math.max(cameraAltM, altM - roomPx / scenePxPerM);
}

/** Tells the story how high the window is; a change takes effect at once, also while paused. */
export function setGannetSceneHeight(ep: GannetPlungeState, sceneHeightPx: number): void {
  if (ep.sceneHeightPx === sceneHeightPx) return;
  ep.sceneHeightPx = sceneHeightPx;
  const k = computeGannetPlungeKinematics(getEpisodeStoryTime(ep));
  ep.cameraAltM = gannetCameraAltM(k.cameraAltM, k.altM, k.scenePxPerM, sceneHeightPx);
}

export function createGannetPlungeState(
  anchorX: number,
  sceneWidthPx = 1280,
  viewportHeight = 800
): GannetPlungeState {
  const k = computeGannetPlungeKinematics(0, viewportHeight);
  return {
    kind: 'gannet_plunge_dive',
    elapsed: 0,
    duration: storyClockDuration('gannet_plunge_dive', GANNET_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: viewportHeight,
    scenePxPerM: k.scenePxPerM,
    cameraAltM: k.cameraAltM,
    altM: k.altM,
    birdOffsetX: k.xNorm * Math.max(320, sceneWidthPx),
    pitchRad: k.pitchRad,
    facing: k.facing,
    speedKmh: k.speedKmh,
    gForce: k.gForce,
    wingFold: k.wingFold,
    flapPhase: k.flapPhase,
    flapAmp: k.flapAmp,
    airbagInflate: k.airbagInflate,
    impactPulse: k.impactPulse,
    slowMoAmt: k.slowMoAmt,
    ch2Beat: k.ch2Beat,
    impactU: k.impactU,
    splashProg: k.splashProg,
    bubbleConeAlpha: k.bubbleConeAlpha,
    replayActive: k.replayActive,
    rewindFlash: k.rewindFlash,
    bpm: k.bpm,
    caughtSardine: k.caughtSardine,
    stomachFill: k.stomachFill,
    pressureAtm: 1.0,
    localTempC: 17.2,
    plungeTriggered: false,
    realImpactTriggered: false,
    rewindTriggered: false,
    slowMoTriggered: false,
    splashTriggered: false,
    underwaterFlightTriggered: false,
    gulpTriggered: false,
    launchTriggered: false,
    phaseLabel: k.phaseLabel,
  };
}

export interface GannetPlungeStepResult {
  chapterChanged: boolean;
  plungeStarted: boolean;
  realImpactStarted: boolean;
  rewindStarted: boolean;
  slowMoStarted: boolean;
  splashHit: boolean;
  underwaterFlightStarted: boolean;
  gulpStarted: boolean;
  skyLaunchStarted: boolean;
}

export function stepGannetPlungeEpisode(
  ep: GannetPlungeState,
  dt: number,
  sceneWidthPx = ep.sceneWidthPx,
  viewportHeight = 800
): GannetPlungeStepResult {
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  ep.sceneWidthPx = Math.max(320, sceneWidthPx);
  const storyT = getEpisodeStoryTime(ep);
  const k = computeGannetPlungeKinematics(storyT, viewportHeight);

  ep.chapter = k.chapter;
  ep.cameraAltM = gannetCameraAltM(k.cameraAltM, k.altM, k.scenePxPerM, ep.sceneHeightPx);
  ep.scenePxPerM = k.scenePxPerM;
  ep.altM = k.altM;
  ep.birdOffsetX = k.xNorm * ep.sceneWidthPx;
  ep.pitchRad = k.pitchRad;
  ep.facing = k.facing;
  ep.speedKmh = k.speedKmh;
  ep.gForce = k.gForce;
  ep.wingFold = k.wingFold;
  ep.flapPhase = k.flapPhase;
  ep.flapAmp = k.flapAmp;
  ep.airbagInflate = k.airbagInflate;
  ep.impactPulse = k.impactPulse;
  ep.slowMoAmt = k.slowMoAmt;
  ep.ch2Beat = k.ch2Beat;
  ep.impactU = k.impactU;
  ep.splashProg = k.splashProg;
  ep.bubbleConeAlpha = k.bubbleConeAlpha;
  ep.replayActive = k.replayActive;
  ep.rewindFlash = k.rewindFlash;
  ep.bpm = k.bpm;
  ep.caughtSardine = k.caughtSardine;
  ep.stomachFill = k.stomachFill;
  ep.pressureAtm = ep.altM < 0 ? 1 + Math.abs(ep.altM) / 10 : 1.0;
  ep.localTempC = ep.altM < 0 ? 17.2 : 19.4;
  ep.phaseLabel = k.phaseLabel;
  ep.completed = ep.elapsed >= ep.duration;

  let plungeStarted = false;
  if (!ep.plungeTriggered && storyT >= 24.2) {
    ep.plungeTriggered = true;
    plungeStarted = true;
  }
  let realImpactStarted = false;
  if (!ep.realImpactTriggered && storyT >= 33.57) {
    ep.realImpactTriggered = true;
    realImpactStarted = true;
  }
  let rewindStarted = false;
  if (!ep.rewindTriggered && storyT >= 36.0) {
    ep.rewindTriggered = true;
    rewindStarted = true;
  }
  let slowMoStarted = false;
  if (!ep.slowMoTriggered && storyT >= GANNET_SLOW_START_SEC) {
    ep.slowMoTriggered = true;
    slowMoStarted = true;
  }
  let splashHit = false;
  if (!ep.splashTriggered && storyT >= GANNET_IMPACT_SEC) {
    ep.splashTriggered = true;
    splashHit = true;
  }
  let underwaterFlightStarted = false;
  if (!ep.underwaterFlightTriggered && storyT >= 54.5) {
    ep.underwaterFlightTriggered = true;
    underwaterFlightStarted = true;
  }
  let gulpStarted = false;
  if (!ep.gulpTriggered && storyT >= 73.2) {
    ep.gulpTriggered = true;
    gulpStarted = true;
  }
  let skyLaunchStarted = false;
  if (!ep.launchTriggered && storyT >= 89.2) {
    ep.launchTriggered = true;
    skyLaunchStarted = true;
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    plungeStarted,
    realImpactStarted,
    rewindStarted,
    slowMoStarted,
    splashHit,
    underwaterFlightStarted,
    gulpStarted,
    skyLaunchStarted,
  };
}
