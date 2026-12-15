import { gnClamp, gnLerp, gnSmoothstep } from './shared.js';
import { storyClockDuration, getEpisodeStoryTime } from './storyClock.js';
import type { CuttlefishCh3Beat, CuttlefishHypnosisState } from '../types.js';

// ============================================================================
// Episode 15: Giant Australian Cuttlefish — "The Living Hypnotic Billboard"
// ============================================================================

export const CUTTLEFISH_DURATION_SEC = 96;
export const CUTTLEFISH_BULLET_START_SEC = 53.2;
export const CUTTLEFISH_BULLET_END_SEC = 67.6;

export interface CuttlefishStrikeEval {
  strikeU: number;
  strikeMs: number;
  tentacleExt: number;
  clubSpeedMps: number;
  armFlare: number;
  crabHeld: boolean;
  reel: number;
  bodyRecoilX: number;
  pitchOffset: number;
  stomachFill: number;
}

/**
 * Pure parametric strike evaluator shared identically by Beat 3a (1.0x Real-Speed Snap),
 * Beat 3b (Rewind Scrub), and Beat 3c (50x Slow-Mo Replay) so zero frame-recording
 * buffer is needed (per `rules/standards/high-speed-replay-spec.md`).
 */
export function evaluateCuttlefishStrike(strikeU: number): CuttlefishStrikeEval {
  const u = gnClamp(strikeU, 0, 1);
  const strikeMs = Number((u * 80.0).toFixed(1));
  const shootRaw = gnClamp((u - 0.04) / 0.26, 0, 1);
  const extend = 1 - Math.pow(1 - shootRaw, 2.2);
  const reel = gnSmoothstep(0.34, 0.88, u);
  const tentacleExt = gnClamp(extend * (1 - reel), 0, 1);
  const clubSpeedMps = Number(
    (gnSmoothstep(0.04, 0.16, u) * (1 - gnSmoothstep(0.26, 0.33, u)) * 15.0).toFixed(1)
  );
  const armFlare = 1 - gnSmoothstep(0.86, 1.0, u);
  const crabHeld = u >= 0.30;
  const bodyRecoilX =
    -gnSmoothstep(0.04, 0.30, u) * 0.012 + gnSmoothstep(0.34, 0.88, u) * 0.015;
  const pitchOffset = -gnSmoothstep(0.34, 0.88, u) * 0.16;
  const stomachFill = gnSmoothstep(0.84, 1.0, u) * 0.6;

  return {
    strikeU: u,
    strikeMs,
    tentacleExt,
    clubSpeedMps,
    armFlare,
    crabHeld,
    reel,
    bodyRecoilX,
    pitchOffset,
    stomachFill,
  };
}

export interface CuttlefishKinematics {
  chapter: 0 | 1 | 2 | 3;
  cx: number;
  cy: number;
  pitchRad: number;
  camoAmount: number;
  papillaeAmount: number;
  cloudAmp: number;
  cloudHz: number;
  armFlare: number;
  tentacleExt: number;
  clubSpeedMps: number;
  ch3Beat: CuttlefishCh3Beat;
  strikeU: number;
  strikeMs: number;
  replayActive: boolean;
  rewindFlash: number;
  inBulletTime: boolean;
  bulletBlend: number;
  crabHeld: boolean;
  stomachFill: number;
  inkSacFill: number;
  jetBurst: number;
  skirtDir: 1 | -1;
  bpm: number;
  depthM: number;
  crabX: number;
  crabY: number;
  crabFrozen: number;
  crabLegPhase: number;
  inkActive: boolean;
  inkAge: number;
  inkX: number;
  inkY: number;
  inkAlpha: number;
  dolphinActive: boolean;
  dolphinX: number;
  dolphinY: number;
  dolphinAngle: number;
  phaseLabel: string;
}

/**
 * Pure deterministic kinematics for Episode 15 (Giant Australian Cuttlefish).
 * Every visual and physiological parameter is a pure function of story time `t` (0..96 s).
 */
export function computeCuttlefishHypnosisKinematics(storyT: number): CuttlefishKinematics {
  const t = gnClamp(storyT, 0, CUTTLEFISH_DURATION_SEC);
  const chapter: 0 | 1 | 2 | 3 = t < 24 ? 0 : t < 48 ? 1 : t < 72 ? 2 : 3;

  let ch3Beat: CuttlefishCh3Beat = t < 72 ? 'real_speed' : 'live_after';
  let strikeU = t < 72 ? 0.0 : 1.0;
  let strikeMs = t < 72 ? 0.0 : 80.0;
  let clubSpeedMps = 0.0;
  let replayActive = false;
  let rewindFlash = 0.0;
  let inBulletTime = false;
  let bulletBlend = 0.0;

  let cx = 0.28;
  let cy = 0.72;
  let pitchRad = -0.04;
  let camoAmount = 1.0;
  let papillaeAmount = 1.0;
  let cloudAmp = 0.0;
  let cloudHz = 0.0;
  let armFlare = 0.0;
  let tentacleExt = 0.0;
  let crabHeld = false;
  let stomachFill = 0.0;
  let inkSacFill = 1.0;
  let jetBurst = 0.0;
  let skirtDir: 1 | -1 = 1;
  let bpm = 38;
  let depthM = 5.8;
  let phaseLabel = 'Camouflaged Rock';

  let crabX = 0.78;
  let crabY = 0.785;
  let crabFrozen = 0;
  let crabLegPhase = t * 8;

  if (t < 24) {
    const p = gnSmoothstep(0, 22, t);
    crabX = gnLerp(0.84, 0.69, p);
    // Taper crab scuttle bob to 0 before t = 24 for C0 continuity into Ch 2
    crabY = 0.785 + Math.sin(t * 5) * 0.003 * (1 - gnSmoothstep(21, 24, t));
    const reveal = gnSmoothstep(8.5, 16.5, t);
    camoAmount = 1 - reveal * 0.85;
    papillaeAmount = 1 - reveal;
    cy = gnLerp(0.72, 0.56, gnSmoothstep(11, 21, t));
    cx = gnLerp(0.26, 0.31, gnSmoothstep(13, 24, t));
    pitchRad = gnLerp(-0.05, 0.06, gnSmoothstep(11, 22, t));
    depthM = gnLerp(5.8, 4.9, gnSmoothstep(11, 21, t));
    bpm = Math.round(gnLerp(36, 48, reveal));
    phaseLabel = t < 8.5 ? 'Invisible Rock' : t < 15 ? '3D Papillae Flat' : 'Cuttlebone Hover';
  } else if (t < 48) {
    const stalk = gnSmoothstep(24, 46, t);
    const hoverEnv = gnSmoothstep(24, 26, t) * (1 - gnSmoothstep(46, 48, t));
    cx = gnLerp(0.31, 0.44, stalk);
    cy = gnLerp(0.56, 0.62, stalk) + Math.sin(t * 1.4) * 0.008 * hoverEnv;
    pitchRad = gnLerp(0.06, 0.14, stalk);
    camoAmount = gnLerp(0.15, 0.0, gnSmoothstep(24, 28, t));
    papillaeAmount = 0.0;
    cloudAmp = gnSmoothstep(25.5, 30, t);
    cloudHz = gnLerp(0.0, 2.5, cloudAmp);
    crabX = gnLerp(0.69, 0.655, gnSmoothstep(24, 33, t));
    crabFrozen = gnSmoothstep(31, 36, t);
    crabLegPhase = t < 33 ? 192 + (t - 24) * 7 : 255;
    depthM = gnLerp(4.9, 5.3, stalk);
    bpm = Math.round(gnLerp(48, 62, cloudAmp));
    phaseLabel = cloudAmp > 0.35 ? 'Passing Cloud 2.5 Hz' : 'Silent Skirt-Fin Stalk';
  } else if (t < 72) {
    // Ch 3: 4-Beat Forensic Replay (high-speed-replay-spec.md)
    //   48.0..49.4: Lead-in arm-crown flare
    //   49.4..52.2: Beat 3a — 1.0x Real-Speed 25 ms snap (0.28 s) + aftermath hold
    //   52.2..53.2: Beat 3b — Rewind scrub (u: 1 -> 0 + cyan flash)
    //   53.2..67.6: Beat 3c — 50x Slow-Mo Instant Replay (u: 0 -> 1)
    //   67.6..72.0: Beat 3d — Live settle & swallow into Ch 4
    camoAmount = 0.0;
    papillaeAmount = 0.0;
    depthM = 5.3;
    crabFrozen = 1;
    crabLegPhase = 255;

    if (t < 49.4) {
      ch3Beat = 'real_speed';
      const pLead = gnSmoothstep(48.0, 49.4, t);
      cloudAmp = 1 - pLead;
      cloudHz = 2.5 * cloudAmp;
      armFlare = pLead;
      cx = 0.44;
      cy = 0.62;
      pitchRad = gnLerp(0.14, 0.22, pLead);
      crabX = 0.655;
      crabY = 0.785;
      crabHeld = false;
      bpm = Math.round(gnLerp(62, 74, pLead));
      phaseLabel = 'Arm Crown Flare';
    } else if (t < 52.2) {
      ch3Beat = 'real_speed';
      cloudAmp = 0;
      cloudHz = 0;
      const u = t < 49.68 ? (t - 49.4) / 0.28 : 1;
      const k = evaluateCuttlefishStrike(u);
      strikeU = k.strikeU;
      strikeMs = k.strikeMs;
      armFlare = k.armFlare;
      tentacleExt = k.tentacleExt;
      clubSpeedMps = k.clubSpeedMps;
      cx = 0.44 + k.bodyRecoilX;
      cy = 0.62;
      pitchRad = 0.22 + k.pitchOffset;
      const mouthX = cx + 0.09;
      const mouthY = cy + 0.045;
      crabHeld = k.crabHeld;
      crabX = gnLerp(0.655, mouthX, k.reel);
      crabY = gnLerp(0.785, mouthY, k.reel);
      stomachFill = k.stomachFill;
      bpm = Math.round(gnLerp(74, 86, gnSmoothstep(49.4, 50.6, t)));
      phaseLabel = '1.0× Real Speed • 25 ms!';
    } else if (t < 53.2) {
      ch3Beat = 'rewind';
      cloudAmp = 0;
      cloudHz = 0;
      const rewindP = gnSmoothstep(52.2, 53.2, t);
      rewindFlash = Math.sin(rewindP * Math.PI);
      const k = evaluateCuttlefishStrike(1 - rewindP);
      strikeU = k.strikeU;
      strikeMs = k.strikeMs;
      armFlare = k.armFlare;
      tentacleExt = k.tentacleExt;
      clubSpeedMps = k.clubSpeedMps;
      cx = 0.44 + k.bodyRecoilX;
      cy = 0.62;
      pitchRad = 0.22 + k.pitchOffset;
      const mouthX = cx + 0.09;
      const mouthY = cy + 0.045;
      crabHeld = k.crabHeld;
      crabX = gnLerp(0.655, mouthX, k.reel);
      crabY = gnLerp(0.785, mouthY, k.reel);
      stomachFill = k.stomachFill;
      bpm = Math.round(gnLerp(86, 74, rewindP));
      phaseLabel = '↺ Rewinding 25 ms Strike…';
    } else if (t < 67.6) {
      ch3Beat = 'slow_mo';
      replayActive = true;
      inBulletTime = true;
      bulletBlend = gnSmoothstep(53.2, 53.8, t) * (1 - gnSmoothstep(67.0, 67.6, t));
      cloudAmp = 0;
      cloudHz = 0;
      const u = gnClamp((t - 53.2) / 14.4, 0, 1);
      const k = evaluateCuttlefishStrike(u);
      strikeU = k.strikeU;
      strikeMs = k.strikeMs;
      armFlare = k.armFlare;
      tentacleExt = k.tentacleExt;
      clubSpeedMps = k.clubSpeedMps;
      cx = 0.44 + k.bodyRecoilX;
      cy = 0.62;
      pitchRad = 0.22 + k.pitchOffset;
      const mouthX = cx + 0.09;
      const mouthY = cy + 0.045;
      crabHeld = k.crabHeld;
      crabX = gnLerp(0.655, mouthX, k.reel);
      crabY = gnLerp(0.785, mouthY, k.reel);
      stomachFill = k.stomachFill;
      bpm = Math.round(gnLerp(74, 86, gnSmoothstep(53.2, 62.0, t)));
      phaseLabel =
        u < 0.34
          ? '↺ 50× Slow-Mo • 25 ms'
          : u < 0.85
            ? '↺ Tentacle Reel-In'
            : '↺ Parrot Beak Lock';
    } else {
      ch3Beat = 'live_after';
      cloudAmp = 0;
      cloudHz = 0;
      const settle = gnSmoothstep(67.6, 71.4, t);
      strikeU = 1.0;
      strikeMs = 80.0;
      armFlare = 0.0;
      tentacleExt = 0.0;
      cx = 0.443;
      cy = 0.62;
      pitchRad = 0.06;
      stomachFill = gnLerp(0.6, 1.0, settle);
      crabHeld = settle < 0.45;
      crabX = settle < 0.45 ? cx + 0.09 : -1;
      crabY = cy + 0.045;
      bpm = 86;
      phaseLabel = 'Live • Crab Captured';
    }
  } else {
    stomachFill = 1.0;
    crabHeld = false;
    crabX = -1;

    const jetP = gnSmoothstep(75.5, 81.5, t);
    jetBurst = gnSmoothstep(75.2, 76.4, t) * (1 - gnSmoothstep(79.5, 82.0, t));
    inkSacFill = 1 - gnSmoothstep(75.5, 77.5, t) * 0.78;
    skirtDir = jetBurst > 0.1 ? -1 : 1;

    const settle = gnSmoothstep(81.5, 86.5, t);
    cx = gnLerp(0.443, 0.23, jetP) + settle * 0.02;
    cy = gnLerp(0.62, 0.52, Math.sin(jetP * Math.PI)) * (1 - settle) + 0.72 * settle;
    pitchRad = gnLerp(0.06, -0.18, jetBurst) * (1 - settle) + -0.04 * settle;
    depthM = gnLerp(5.3, 5.8, settle);

    const vanish = gnSmoothstep(85.2, 87.2, t);
    camoAmount = vanish;
    papillaeAmount = vanish;
    const adrenaline = gnSmoothstep(72, 76, t);
    const calmDown = gnSmoothstep(82, 92, t);
    bpm = Math.round(gnLerp(gnLerp(86, 94, adrenaline), 42, calmDown));
    phaseLabel =
      t < 75.5
        ? 'Dolphin Ambush!'
        : t < 83
          ? 'Ink Pseudomorph!'
          : t < 88
            ? 'Vanishing (< 1 s)'
            : 'Invisible Rock';
  }

  const inkAge = Math.max(0, t - 75.8);
  const inkActive = t >= 75.8;
  const inkX = 0.46 + Math.min(inkAge, 14) * 0.004;
  const inkY = 0.61 - Math.min(inkAge, 14) * 0.002;
  const inkAlpha = inkActive
    ? gnClamp(gnSmoothstep(0, 0.6, inkAge) * (1 - gnSmoothstep(9.5, 18.5, inkAge)), 0, 1)
    : 0;

  const dolphinActive = t >= 72 && t <= 89;
  const dp = gnClamp((t - 72) / 16, 0, 1);
  let dolphinX = 1.15;
  let dolphinY = 0.2;
  let dolphinAngle = 2.65;
  if (dolphinActive) {
    if (dp < 0.45) {
      const s = gnSmoothstep(0, 0.45, dp);
      dolphinX = gnLerp(1.12, 0.54, s);
      dolphinY = gnLerp(0.19, 0.56, s);
      dolphinAngle = gnLerp(2.58, 2.75, s);
    } else {
      const s = gnSmoothstep(0.45, 1.0, dp);
      dolphinX = gnLerp(0.54, -0.22, s);
      dolphinY = gnLerp(0.56, 0.21, s);
      dolphinAngle = gnLerp(2.75, 3.62, s);
    }
  }

  return {
    chapter,
    cx,
    cy,
    pitchRad,
    camoAmount,
    papillaeAmount,
    cloudAmp,
    cloudHz,
    armFlare,
    tentacleExt,
    clubSpeedMps,
    ch3Beat,
    strikeU,
    strikeMs,
    replayActive,
    rewindFlash,
    inBulletTime,
    bulletBlend,
    crabHeld,
    stomachFill,
    inkSacFill,
    jetBurst,
    skirtDir,
    bpm,
    depthM,
    crabX,
    crabY,
    crabFrozen,
    crabLegPhase,
    inkActive,
    inkAge,
    inkX,
    inkY,
    inkAlpha,
    dolphinActive,
    dolphinX,
    dolphinY,
    dolphinAngle,
    phaseLabel,
  };
}

export function createCuttlefishHypnosisState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): CuttlefishHypnosisState {
  const k = computeCuttlefishHypnosisKinematics(0);
  return {
    kind: 'cuttlefish_hypnosis',
    elapsed: 0,
    duration: storyClockDuration('cuttlefish_hypnosis', CUTTLEFISH_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    cx: k.cx,
    cy: k.cy,
    pitchRad: k.pitchRad,
    camoAmount: k.camoAmount,
    papillaeAmount: k.papillaeAmount,
    cloudAmp: k.cloudAmp,
    cloudHz: k.cloudHz,
    armFlare: k.armFlare,
    tentacleExt: k.tentacleExt,
    clubSpeedMps: k.clubSpeedMps,
    ch3Beat: k.ch3Beat,
    strikeU: k.strikeU,
    strikeMs: k.strikeMs,
    replayActive: k.replayActive,
    rewindFlash: k.rewindFlash,
    inBulletTime: k.inBulletTime,
    bulletBlend: k.bulletBlend,
    crabHeld: k.crabHeld,
    stomachFill: k.stomachFill,
    inkSacFill: k.inkSacFill,
    jetBurst: k.jetBurst,
    skirtDir: k.skirtDir,
    bpm: k.bpm,
    depthM: k.depthM,
    pressureAtm: 1 + k.depthM / 10,
    localTempC: 14.0,
    cuttleboneGasPct: 78,
    crabX: k.crabX,
    crabY: k.crabY,
    crabFrozen: k.crabFrozen,
    crabLegPhase: k.crabLegPhase,
    inkActive: k.inkActive,
    inkAge: k.inkAge,
    inkX: k.inkX,
    inkY: k.inkY,
    inkAlpha: k.inkAlpha,
    dolphinActive: k.dolphinActive,
    dolphinX: k.dolphinX,
    dolphinY: k.dolphinY,
    dolphinAngle: k.dolphinAngle,
    passingCloudTriggered: false,
    realStrikeTriggered: false,
    rewindTriggered: false,
    bulletStrikeTriggered: false,
    siphonInkTriggered: false,
    vanishTriggered: false,
    phaseLabel: k.phaseLabel,
  };
}

export interface CuttlefishHypnosisStepResult {
  chapterChanged: boolean;
  passingCloudStarted: boolean;
  realStrikeStarted: boolean;
  rewindStarted: boolean;
  slowMoStarted: boolean;
  bulletStrikeStarted: boolean;
  siphonInkFired: boolean;
  vanishStarted: boolean;
}

export function stepCuttlefishHypnosisEpisode(
  ep: CuttlefishHypnosisState,
  dt: number
): CuttlefishHypnosisStepResult {
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const storyT = getEpisodeStoryTime(ep);
  const k = computeCuttlefishHypnosisKinematics(storyT);

  ep.chapter = k.chapter;
  ep.cx = k.cx;
  ep.cy = k.cy;
  ep.pitchRad = k.pitchRad;
  ep.camoAmount = k.camoAmount;
  ep.papillaeAmount = k.papillaeAmount;
  ep.cloudAmp = k.cloudAmp;
  ep.cloudHz = k.cloudHz;
  ep.armFlare = k.armFlare;
  ep.tentacleExt = k.tentacleExt;
  ep.clubSpeedMps = k.clubSpeedMps;
  ep.ch3Beat = k.ch3Beat;
  ep.strikeU = k.strikeU;
  ep.strikeMs = k.strikeMs;
  ep.replayActive = k.replayActive;
  ep.rewindFlash = k.rewindFlash;
  ep.inBulletTime = k.inBulletTime;
  ep.bulletBlend = k.bulletBlend;
  ep.crabHeld = k.crabHeld;
  ep.stomachFill = k.stomachFill;
  ep.inkSacFill = k.inkSacFill;
  ep.jetBurst = k.jetBurst;
  ep.skirtDir = k.skirtDir;
  ep.bpm = k.bpm;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + k.depthM / 10;
  ep.localTempC = 14.0;
  ep.cuttleboneGasPct = 78;
  ep.crabX = k.crabX;
  ep.crabY = k.crabY;
  ep.crabFrozen = k.crabFrozen;
  ep.crabLegPhase = k.crabLegPhase;
  ep.inkActive = k.inkActive;
  ep.inkAge = k.inkAge;
  ep.inkX = k.inkX;
  ep.inkY = k.inkY;
  ep.inkAlpha = k.inkAlpha;
  ep.dolphinActive = k.dolphinActive;
  ep.dolphinX = k.dolphinX;
  ep.dolphinY = k.dolphinY;
  ep.dolphinAngle = k.dolphinAngle;
  ep.phaseLabel = k.phaseLabel;
  ep.completed = ep.elapsed >= ep.duration;

  let passingCloudStarted = false;
  if (!ep.passingCloudTriggered && storyT >= 26.0) {
    ep.passingCloudTriggered = true;
    passingCloudStarted = true;
  }
  let realStrikeStarted = false;
  if (!ep.realStrikeTriggered && storyT >= 49.42) {
    ep.realStrikeTriggered = true;
    realStrikeStarted = true;
  }
  let rewindStarted = false;
  if (!ep.rewindTriggered && storyT >= 52.2) {
    ep.rewindTriggered = true;
    rewindStarted = true;
  }
  let slowMoStarted = false;
  if (!ep.bulletStrikeTriggered && storyT >= CUTTLEFISH_BULLET_START_SEC) {
    ep.bulletStrikeTriggered = true;
    slowMoStarted = true;
  }
  let siphonInkFired = false;
  if (!ep.siphonInkTriggered && storyT >= 75.5) {
    ep.siphonInkTriggered = true;
    siphonInkFired = true;
  }
  let vanishStarted = false;
  if (!ep.vanishTriggered && storyT >= 85.2) {
    ep.vanishTriggered = true;
    vanishStarted = true;
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    passingCloudStarted,
    realStrikeStarted,
    rewindStarted,
    slowMoStarted,
    bulletStrikeStarted: slowMoStarted,
    siphonInkFired,
    vanishStarted,
  };
}
