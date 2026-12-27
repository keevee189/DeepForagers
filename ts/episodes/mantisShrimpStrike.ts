import { isUprightPhone, seabedAnimalStripPx, type HudRect } from '../render/hudLayout.js';
import { gnClamp, gnLerp, gnSmoothstep } from './shared.js';
import { storyClockDuration, getEpisodeStoryTime } from './storyClock.js';
import type { MantisCh3Beat, MantisShrimpStrikeState } from '../types.js';

// ============================================================================
// Episode 16: Peacock Mantis Shrimp — "The Crossbow Cavitation Boxer"
// ============================================================================

export const MANTIS_DURATION_SEC = 96;
export const MANTIS_BULLET_START_SEC = 52.7;
export const MANTIS_BULLET_END_SEC = 68.2;

export interface MantisStrikeEval {
  strikeU: number;
  strikeMs: number;
  latchLocked: number;
  saddleLoad: number;
  clubExt: number;
  clubSpeedMps: number;
  impactForceN: number;
  cavTempC: number;
  cavBubbleR: number;
  flashAlpha: number;
  hit1Wave: number;
  hit2Wave: number;
  shellCrack: number;
  shellBroken: number;
  operculumShut: number;
  snailRecoil: number;
  bodyRecoilX: number;
  pitchOffset: number;
}

/**
 * Pure parametric strike evaluator shared identically by Beat 3a (1.0× Real-Speed Snap),
 * Beat 3b (Rewind Scrub), and Beat 3c (500× Slow-Mo Replay) so zero frame-recording
 * buffer is needed (per `rules/standards/high-speed-replay-spec.md`).
 *   strikeU ∈ [0.00, 0.30]: sclerite latch pops, Pringle saddle snaps, club reaches 23 m/s -> Hit #1 (1,500 N)
 *   strikeU ∈ [0.30, 0.62]: rebound + boiling vapor cavitation bubble -> Hit #2 (4,700°C flash + 650 N)
 *   strikeU ∈ [0.62, 1.00]: shell shatters open and club tucks smoothly
 */
export function evaluateMantisStrike(strikeU: number): MantisStrikeEval {
  const u = gnClamp(strikeU, 0, 1);
  const strikeMs = Number((u * 5.0).toFixed(2));
  const latchLocked = 1 - gnSmoothstep(0.0, 0.04, u);
  const saddleLoad = 1 - gnSmoothstep(0.02, 0.3, u);

  const shootRaw = gnClamp((u - 0.02) / 0.26, 0, 1);
  const shoot = 1 - Math.pow(1 - shootRaw, 2.2);
  const rebound = gnSmoothstep(0.32, 0.56, u);
  const tuck = gnSmoothstep(0.64, 0.94, u);
  const clubExt = gnClamp(shoot - rebound * 0.52 - tuck * 0.48, 0, 1);

  const clubSpeedMps = gnSmoothstep(0.02, 0.28, u) * (1 - gnSmoothstep(0.29, 0.35, u)) * 23.0;

  const h1Pulse = Math.exp(-Math.pow((u - 0.3) / 0.055, 2));
  const h2Pulse = Math.exp(-Math.pow((u - 0.62) / 0.05, 2));
  const impactForceN = Math.round(1500 * h1Pulse + 650 * h2Pulse);

  const hit1Wave = gnSmoothstep(0.29, 0.57, u) * (1 - gnSmoothstep(0.54, 0.61, u));
  const shellCrack = gnSmoothstep(0.3, 0.42, u);

  const cavBubbleR = gnSmoothstep(0.32, 0.55, u) * (1 - gnSmoothstep(0.57, 0.62, u));
  const flashAlpha = Math.exp(-Math.pow((u - 0.62) / 0.045, 2));
  const cavTempC = Math.round(26 + (4700 - 26) * Math.exp(-Math.pow((u - 0.62) / 0.06, 2)));

  const hit2Wave = gnSmoothstep(0.61, 0.9, u) * (1 - gnSmoothstep(0.86, 0.96, u));
  const shellBroken = gnSmoothstep(0.62, 0.78, u);
  const operculumShut = 1 - shellBroken * 0.5;
  const snailRecoil = gnSmoothstep(0.3, 0.38, u) * 0.008 + gnSmoothstep(0.62, 0.7, u) * 0.014;
  const bodyRecoilX = -gnSmoothstep(0.25, 0.34, u) * 0.012 + gnSmoothstep(0.74, 0.98, u) * 0.012;
  const pitchOffset = gnSmoothstep(0.0, 0.14, u) * 0.03 - gnSmoothstep(0.7, 1.0, u) * 0.03;

  return {
    strikeU: u,
    strikeMs,
    latchLocked,
    saddleLoad,
    clubExt,
    clubSpeedMps,
    impactForceN,
    cavTempC,
    cavBubbleR,
    flashAlpha,
    hit1Wave,
    hit2Wave,
    shellCrack,
    shellBroken,
    operculumShut,
    snailRecoil,
    bodyRecoilX,
    pitchOffset,
  };
}

export interface MantisShrimpKinematics {
  chapter: 0 | 1 | 2 | 3;
  mx: number;
  my: number;
  pitchRad: number;
  eyeScanAngle: number;
  scanAlpha: number;
  saddleLoad: number;
  latchLocked: number;
  clubExt: number;
  clubSpeedMps: number;
  impactForceN: number;
  cavTempC: number;
  cavBubbleR: number;
  flashAlpha: number;
  hit1Wave: number;
  hit2Wave: number;
  shellCrack: number;
  shellBroken: number;
  operculumShut: number;
  meralSpread: number;
  stomachFill: number;
  bpm: number;
  depthM: number;
  snailX: number;
  snailY: number;
  fishActive: boolean;
  fishX: number;
  fishY: number;
  fishDir: 1 | -1;
  ch3Beat: MantisCh3Beat;
  strikeU: number;
  strikeMs: number;
  replayActive: boolean;
  rewindFlash: number;
  inBulletTime: boolean;
  bulletBlend: number;
  phaseLabel: string;
}

/**
 * Pure deterministic, C0-continuous kinematics for Episode 16 (Peacock Mantis Shrimp).
 * Evaluates all LaMSA spring-latch, Real-Speed -> Rewind -> 500x Slow-Mo Replay,
 * and meral display state purely from storyboard time `storyT` (0..96 s).
 */
export function computeMantisShrimpKinematics(storyT: number): MantisShrimpKinematics {
  const t = gnClamp(storyT, 0, MANTIS_DURATION_SEC);
  const chapter: 0 | 1 | 2 | 3 = t < 24 ? 0 : t < 48 ? 1 : t < 72 ? 2 : 3;

  let mx = 0.24;
  let my = 0.745;
  let pitchRad = 0.0;
  let eyeScanAngle = 0.0;
  let scanAlpha = 0.0;
  let saddleLoad = 0.0;
  let latchLocked = 0.0;
  let clubExt = 0.0;
  let clubSpeedMps = 0.0;
  let impactForceN = 0.0;
  let cavTempC = 26;
  let cavBubbleR = 0.0;
  let flashAlpha = 0.0;
  let hit1Wave = 0.0;
  let hit2Wave = 0.0;
  let shellCrack = 0.0;
  let shellBroken = 0.0;
  let operculumShut = 0.0;
  let meralSpread = 0.0;
  let stomachFill = 0.0;
  let bpm = 86;
  const depthM = 8.0;
  let snailX = 0.635;
  const snailY = 0.755;
  let fishX = 1.18;
  let fishY = 0.42;
  let fishDir: 1 | -1 = -1;
  let ch3Beat: MantisCh3Beat = 'real_speed';
  let strikeU = 0.0;
  let strikeMs = 0.0;
  let replayActive = false;
  let rewindFlash = 0.0;
  let inBulletTime = false;
  let bulletBlend = 0.0;
  let phaseLabel = '16-Ch Reef Scan';

  if (t < 24) {
    const emerge = gnSmoothstep(2.0, 12.0, t);
    const stepForward = gnSmoothstep(12.0, 24.0, t);
    mx = gnLerp(0.19, 0.34, emerge) + stepForward * 0.04;
    my = gnLerp(0.758, 0.742, emerge);
    // Taper pitch back to -0.02 at t=24 for exact C0 seam into Ch 2
    pitchRad = gnLerp(-0.04, -0.02, emerge);

    const scanWin = gnSmoothstep(7.5, 11.0, t) * (1 - gnSmoothstep(22.2, 24.0, t));
    scanAlpha = scanWin;
    eyeScanAngle = Math.sin((t - 7.5) * 2.2) * 0.32 * scanWin;

    const crawl = gnSmoothstep(0, 18.0, t);
    snailX = gnLerp(0.71, 0.635, crawl);
    bpm = Math.round(gnLerp(84, 102, emerge));
    phaseLabel = scanAlpha > 0.2 ? '3-Pupil Lock • 16 Ch' : 'Burrow Emergence';
  } else if (t < 48) {
    const stance = gnSmoothstep(24.0, 31.0, t);
    mx = gnLerp(0.38, 0.44, stance);
    my = gnLerp(0.742, 0.736, stance);
    pitchRad = gnLerp(-0.02, 0.04, stance);

    saddleLoad = gnSmoothstep(27.0, 43.0, t);
    latchLocked = gnSmoothstep(41.5, 44.0, t);
    operculumShut = gnSmoothstep(33.0, 39.0, t);
    bpm = Math.round(gnLerp(102, 134, saddleLoad));
    phaseLabel = latchLocked > 0.5 ? 'Latch Locked • 100%' : 'Loading Saddle Spring';
  } else if (t < 72) {
    // Ch 3: 4-Beat Forensic Replay (high-speed-replay-spec.md)
    // Beat 3a: 48.0..51.7 (1.0x Real Speed Snap + aftermath pause)
    // Beat 3b: 51.7..52.7 (Rewind Scrub u: 1 -> 0 + cyan flash)
    // Beat 3c: 52.7..68.2 (500x Slow-Mo Instant Replay u: 0 -> 1)
    // Beat 3d: 68.2..72.0 (Live Settle into Ch 4)
    my = 0.736;
    if (t < 51.7) {
      ch3Beat = 'real_speed';
      const u = t < 48.8 ? 0 : t < 48.98 ? (t - 48.8) / 0.18 : 1;
      const k = evaluateMantisStrike(u);
      strikeU = k.strikeU;
      strikeMs = k.strikeMs;
      latchLocked = k.latchLocked;
      saddleLoad = k.saddleLoad;
      clubExt = k.clubExt;
      clubSpeedMps = k.clubSpeedMps;
      impactForceN = k.impactForceN;
      cavTempC = k.cavTempC;
      cavBubbleR = k.cavBubbleR;
      flashAlpha = k.flashAlpha;
      hit1Wave = k.hit1Wave;
      hit2Wave = k.hit2Wave;
      shellCrack = k.shellCrack;
      shellBroken = k.shellBroken;
      operculumShut = k.operculumShut;
      snailX = 0.635 + k.snailRecoil;
      mx = 0.44 + k.bodyRecoilX;
      pitchRad = 0.04 + k.pitchOffset;
      bpm = Math.round(gnLerp(134, 150, gnSmoothstep(48.8, 50.2, t)));
      phaseLabel = t < 48.8 ? 'Latch Ready…' : '1.0× Real Speed • 2.7 ms!';
    } else if (t < 52.7) {
      ch3Beat = 'rewind';
      const rewindP = gnSmoothstep(51.7, 52.7, t);
      rewindFlash = Math.sin(rewindP * Math.PI);
      const k = evaluateMantisStrike(1 - rewindP);
      strikeU = k.strikeU;
      strikeMs = k.strikeMs;
      latchLocked = k.latchLocked;
      saddleLoad = k.saddleLoad;
      clubExt = k.clubExt;
      clubSpeedMps = k.clubSpeedMps;
      impactForceN = k.impactForceN;
      cavTempC = k.cavTempC;
      cavBubbleR = k.cavBubbleR;
      flashAlpha = k.flashAlpha;
      hit1Wave = k.hit1Wave;
      hit2Wave = k.hit2Wave;
      shellCrack = k.shellCrack;
      shellBroken = k.shellBroken;
      operculumShut = k.operculumShut;
      snailX = 0.635 + k.snailRecoil;
      mx = 0.44 + k.bodyRecoilX;
      pitchRad = 0.04 + k.pitchOffset;
      bpm = Math.round(gnLerp(150, 136, rewindP));
      phaseLabel = '↺ Rewinding 2.7 ms Strike…';
    } else if (t < 68.2) {
      ch3Beat = 'slow_mo';
      replayActive = true;
      inBulletTime = true;
      bulletBlend = gnSmoothstep(52.7, 53.3, t) * (1 - gnSmoothstep(67.6, 68.2, t));
      const u = gnClamp((t - 52.7) / (68.2 - 52.7), 0, 1);
      const k = evaluateMantisStrike(u);
      strikeU = k.strikeU;
      strikeMs = k.strikeMs;
      latchLocked = k.latchLocked;
      saddleLoad = k.saddleLoad;
      clubExt = k.clubExt;
      clubSpeedMps = k.clubSpeedMps;
      impactForceN = k.impactForceN;
      cavTempC = k.cavTempC;
      cavBubbleR = k.cavBubbleR;
      flashAlpha = k.flashAlpha;
      hit1Wave = k.hit1Wave;
      hit2Wave = k.hit2Wave;
      shellCrack = k.shellCrack;
      shellBroken = k.shellBroken;
      operculumShut = k.operculumShut;
      snailX = 0.635 + k.snailRecoil;
      mx = 0.44 + k.bodyRecoilX;
      pitchRad = 0.04 + k.pitchOffset;
      bpm = Math.round(gnLerp(136, 152, gnSmoothstep(52.7, 62.5, t)));
      phaseLabel =
        u < 0.28
          ? '↺ 500× Slow-Mo • 23 m/s'
          : u < 0.56
            ? '↺ Hit #1 • 1,500 N'
            : u < 0.86
              ? '↺ Hit #2 • 4,700°C Flash'
              : '↺ Shell Shattered';
    } else {
      ch3Beat = 'live_after';
      const settle = gnSmoothstep(68.2, 72.0, t);
      const k = evaluateMantisStrike(1);
      strikeU = 1;
      strikeMs = k.strikeMs;
      latchLocked = 0;
      saddleLoad = 0;
      clubExt = k.clubExt;
      clubSpeedMps = 0;
      impactForceN = 0;
      cavTempC = 26;
      cavBubbleR = 0;
      flashAlpha = 0;
      hit1Wave = 0;
      hit2Wave = 0;
      shellCrack = 1;
      shellBroken = 1;
      operculumShut = 0.5;
      snailX = 0.635 + k.snailRecoil;
      mx = 0.44;
      pitchRad = gnLerp(0.04, 0.0, settle);
      bpm = Math.round(gnLerp(152, 132, settle));
      phaseLabel = 'Live • Shell Shattered';
    }
  } else {
    ch3Beat = 'live_after';
    strikeU = 1;
    strikeMs = 5.0;
    const returnHome = gnSmoothstep(72.0, 80.5, t);
    mx = gnLerp(0.44, 0.255, returnHome);
    my = gnLerp(0.736, 0.748, returnHome);
    pitchRad = gnLerp(0.0, -0.03, returnHome) * (1 - gnSmoothstep(90.0, 95.0, t));

    shellCrack = 1.0;
    shellBroken = 1.0;
    operculumShut = 0.5;
    snailX = gnLerp(0.657, 0.41, gnSmoothstep(72.5, 79.5, t));
    stomachFill = gnSmoothstep(77.5, 84.5, t);

    const fishEnter = gnSmoothstep(78.5, 84.0, t);
    const fishRetreat = gnSmoothstep(86.2, 92.5, t);
    if (t >= 78.5 && t <= 93.5) {
      fishX = gnLerp(1.16, 0.56, fishEnter) + fishRetreat * 0.62;
      fishY = gnLerp(0.36, 0.54, fishEnter) - fishRetreat * 0.22;
      fishDir = fishRetreat > 0.12 ? 1 : -1;
    }

    meralSpread = gnSmoothstep(82.0, 84.2, t) * (1 - gnSmoothstep(89.2, 92.2, t));
    bpm = Math.round(gnLerp(132, 92, gnSmoothstep(85, 95, t)));
    phaseLabel =
      meralSpread > 0.25
        ? 'Meral Threat Display'
        : stomachFill > 0.3 && t < 82.5
          ? 'Burrow Feast'
          : 'Bouligand Armor Intact';
  }

  return {
    chapter,
    mx,
    my,
    pitchRad,
    eyeScanAngle,
    scanAlpha,
    saddleLoad,
    latchLocked,
    clubExt,
    clubSpeedMps,
    impactForceN,
    cavTempC,
    cavBubbleR,
    flashAlpha,
    hit1Wave,
    hit2Wave,
    shellCrack,
    shellBroken,
    operculumShut,
    meralSpread,
    stomachFill,
    bpm,
    depthM,
    snailX,
    snailY,
    fishActive: t >= 78.5 && t <= 93.5,
    fishX,
    fishY,
    fishDir,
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

export function createMantisShrimpState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): MantisShrimpStrikeState {
  const k = computeMantisShrimpKinematics(0);
  return {
    kind: 'mantis_shrimp_strike',
    elapsed: 0,
    duration: storyClockDuration('mantis_shrimp_strike', MANTIS_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    mx: k.mx,
    my: k.my,
    pitchRad: k.pitchRad,
    eyeScanAngle: k.eyeScanAngle,
    scanAlpha: k.scanAlpha,
    saddleLoad: k.saddleLoad,
    latchLocked: k.latchLocked,
    clubExt: k.clubExt,
    clubSpeedMps: k.clubSpeedMps,
    impactForceN: k.impactForceN,
    cavTempC: k.cavTempC,
    cavBubbleR: k.cavBubbleR,
    flashAlpha: k.flashAlpha,
    hit1Wave: k.hit1Wave,
    hit2Wave: k.hit2Wave,
    shellCrack: k.shellCrack,
    shellBroken: k.shellBroken,
    operculumShut: k.operculumShut,
    meralSpread: k.meralSpread,
    stomachFill: k.stomachFill,
    bpm: k.bpm,
    depthM: k.depthM,
    pressureAtm: 1 + k.depthM / 10,
    localTempC: 26.0,
    snailX: k.snailX,
    snailY: k.snailY,
    fishActive: k.fishActive,
    fishX: k.fishX,
    fishY: k.fishY,
    fishDir: k.fishDir,
    ch3Beat: k.ch3Beat,
    strikeU: k.strikeU,
    strikeMs: k.strikeMs,
    replayActive: k.replayActive,
    rewindFlash: k.rewindFlash,
    inBulletTime: k.inBulletTime,
    bulletBlend: k.bulletBlend,
    saddleLoadTriggered: false,
    realSpeedSnapTriggered: false,
    rewindTriggered: false,
    hit1Triggered: false,
    hit2Triggered: false,
    meralDisplayTriggered: false,
    phaseLabel: k.phaseLabel,
  };
}

export interface MantisShrimpStepResult {
  chapterChanged: boolean;
  saddleLoadStarted: boolean;
  realSpeedSnapFired: boolean;
  rewindStarted: boolean;
  hit1ImpactFired: boolean;
  hit2CavitationFired: boolean;
  meralDisplayStarted: boolean;
}

export function stepMantisShrimpEpisode(
  ep: MantisShrimpStrikeState,
  dt: number
): MantisShrimpStepResult {
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const storyT = getEpisodeStoryTime(ep);
  const k = computeMantisShrimpKinematics(storyT);

  ep.chapter = k.chapter;
  ep.mx = k.mx;
  ep.my = k.my;
  ep.pitchRad = k.pitchRad;
  ep.eyeScanAngle = k.eyeScanAngle;
  ep.scanAlpha = k.scanAlpha;
  ep.saddleLoad = k.saddleLoad;
  ep.latchLocked = k.latchLocked;
  ep.clubExt = k.clubExt;
  ep.clubSpeedMps = k.clubSpeedMps;
  ep.impactForceN = k.impactForceN;
  ep.cavTempC = k.cavTempC;
  ep.cavBubbleR = k.cavBubbleR;
  ep.flashAlpha = k.flashAlpha;
  ep.hit1Wave = k.hit1Wave;
  ep.hit2Wave = k.hit2Wave;
  ep.shellCrack = k.shellCrack;
  ep.shellBroken = k.shellBroken;
  ep.operculumShut = k.operculumShut;
  ep.meralSpread = k.meralSpread;
  ep.stomachFill = k.stomachFill;
  ep.bpm = k.bpm;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + k.depthM / 10;
  ep.localTempC = 26.0;
  ep.snailX = k.snailX;
  ep.snailY = k.snailY;
  ep.fishActive = k.fishActive;
  ep.fishX = k.fishX;
  ep.fishY = k.fishY;
  ep.fishDir = k.fishDir;
  ep.ch3Beat = k.ch3Beat;
  ep.strikeU = k.strikeU;
  ep.strikeMs = k.strikeMs;
  ep.replayActive = k.replayActive;
  ep.rewindFlash = k.rewindFlash;
  ep.inBulletTime = k.inBulletTime;
  ep.bulletBlend = k.bulletBlend;
  ep.phaseLabel = k.phaseLabel;
  ep.completed = ep.elapsed >= ep.duration;

  let saddleLoadStarted = false;
  if (!ep.saddleLoadTriggered && storyT >= 28.0) {
    ep.saddleLoadTriggered = true;
    saddleLoadStarted = true;
  }
  let realSpeedSnapFired = false;
  if (!ep.realSpeedSnapTriggered && storyT >= 48.85) {
    ep.realSpeedSnapTriggered = true;
    realSpeedSnapFired = true;
  }
  let rewindStarted = false;
  if (!ep.rewindTriggered && storyT >= 51.7) {
    ep.rewindTriggered = true;
    rewindStarted = true;
  }
  let hit1ImpactFired = false;
  if (!ep.hit1Triggered && storyT >= 57.3) {
    ep.hit1Triggered = true;
    hit1ImpactFired = true;
  }
  let hit2CavitationFired = false;
  if (!ep.hit2Triggered && storyT >= 62.25) {
    ep.hit2Triggered = true;
    hit2CavitationFired = true;
  }
  let meralDisplayStarted = false;
  if (!ep.meralDisplayTriggered && storyT >= 82.5) {
    ep.meralDisplayTriggered = true;
    meralDisplayStarted = true;
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    saddleLoadStarted,
    realSpeedSnapFired,
    rewindStarted,
    hit1ImpactFired,
    hit2CavitationFired,
    meralDisplayStarted,
  };
}

export interface MantisActorScreenCoords {
  L: number;
  floorY: number;
  arenaCenterX: number;
  shrimpX: number;
  shrimpY: number;
  snailX: number;
  snailY: number;
  burrowX: number;
  burrowY: number;
  contactX: number;
  contactY: number;
  zoom: number;
  zoomPivotX: number;
  zoomPivotY: number;
}

/**
 * Computes aspect-ratio-locked screen coordinates (in pixels, scaled by `L = min(w, h) * 0.44`)
 * so the Peacock Mantis Shrimp and Turban Snail stay at authentic close-quarters boxing range
 * across 16:9 desktops and narrow mobile viewports alike.
 */
export function computeMantisActorScreenCoords(
  ep: Pick<MantisShrimpStrikeState, 'mx' | 'my' | 'snailX' | 'snailY' | 'bulletBlend'>,
  w: number,
  h: number
): MantisActorScreenCoords {
  const safeW = Math.max(320, w);
  const safeH = Math.max(320, h);
  const L = Math.min(safeW, safeH) * 0.44;
  const floorY = safeH - seabedAnimalStripPx(safeW, safeH, true);
  // Upright phones have the side card at the top: shrimp, club and snail share the middle there.
  const arenaCenterX = isUprightPhone(safeW, safeH) ? safeW * 0.5 - L * 0.2 : Math.min(safeW * 0.44, (safeW - 178) * 0.5);
  const shrimpX = arenaCenterX + (ep.mx - 0.44) * L * 1.85;
  const shrimpY = floorY - L * 0.045 + (ep.my - 0.736) * L * 1.4;
  const snailX = arenaCenterX + (ep.snailX - 0.44) * L * 3.18;
  const snailY = floorY + L * 0.01 + (ep.snailY - 0.755) * L * 1.4;
  const burrowX = arenaCenterX - 0.56 * L;
  const burrowY = floorY + L * 0.02;
  const contactX = shrimpX + 0.48 * L;
  const contactY = shrimpY + 0.02 * L;
  const zoom = 1 + 0.14 * ep.bulletBlend;
  const zoomPivotX = contactX - 0.12 * L;
  const zoomPivotY = shrimpY;

  return {
    L,
    floorY,
    arenaCenterX,
    shrimpX,
    shrimpY,
    snailX,
    snailY,
    burrowX,
    burrowY,
    contactX,
    contactY,
    zoom,
    zoomPivotX,
    zoomPivotY,
  };
}

/** What this story is about, on screen as drawn: the shrimp, from its body to the clubs, and the snail. Labels keep off both. */
export function mantisFocusRects(c: MantisActorScreenCoords): HudRect[] {
  const box = (x: number, y: number, left: number, right: number, half: number): HudRect => ({
    x: c.zoomPivotX + (x - left * c.L - c.zoomPivotX) * c.zoom,
    y: c.zoomPivotY + (y - half * c.L - c.zoomPivotY) * c.zoom,
    w: (left + right) * c.L * c.zoom,
    h: 2 * half * c.L * c.zoom,
  });
  return [box(c.shrimpX, c.shrimpY, 0.45, 0.5, 0.13), box(c.snailX, c.snailY, 0.14, 0.14, 0.14)];
}
