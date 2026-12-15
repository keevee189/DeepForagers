import { smoothRange, lerpNum } from './shared.js';
import type { ThresherWhipState } from '../types.js';

/**
 * Plain dynamic pressure of a fin tip moving through seawater, q = ½ρv² (atm).
 * At the fastest tail-slap Oliver et al. (2013) filmed (21.8 m/s) this is ≈ 2.4 atm, *below* the
 * ≈ 3.2 atm ambient pressure at 22 m. The bubbles they saw at the tail tip therefore need a further,
 * unmeasured low-pressure drop in the tip vortex core; the paper only says pressure *may* fall below
 * vapour pressure. This value is used by tests and explainers only, never as a cavitation claim.
 */
export function computeTipDynamicPressureAtm(tipSpeedMps: number): number {
  const v = Math.max(0, tipSpeedMps);
  const rho = 1025; // kg/m^3 seawater
  return Number(((0.5 * rho * v * v) / 101325).toFixed(2));
}

/** Pelagic thresher total length drawn on screen (m): mean PCL 1.55 m × ~2 (Oliver et al., 2013, Table 1). */
export const THRESHER_SHARK_TL_M = 3.1;
/** In-situ sardine length (m): 11.588 ± 0.142 cm, n = 56 (Oliver et al., 2013, Methods). */
export const THRESHER_SARDINE_LEN_M = 0.116;
/** Shark sprite length in local drawing units (snout +76 → caudal base −66 → 9 × 17.5 tail ≈ 300). */
export const THRESHER_SHARK_LOCAL_TL = 300;
/** Fastest tail-tip speed filmed (m/s); strike-phase mean was 14.03 m/s (Oliver et al., 2013). */
export const THRESHER_PEAK_TIP_SPEED_MPS = 21.8;

/** Fixed stage positions (metres from the stage focus, +y = deeper). */
const THRESHER_BALL_XM = 1.3;
const THRESHER_BALL_YM = 0.2;
const THRESHER_STRIKE_XM = 0.0;
const THRESHER_STRIKE_YM = 0.45;
/**
 * Horizontal stage extent the lens must fit, measured over the whole episode: the Ch 1 tail tip
 * (≈ −4.3 m) → the Ch 4 tail tip when the shark turns back to face left (≈ +2.9 m).
 */
const THRESHER_STAGE_MIN_XM = -4.4;
const THRESHER_STAGE_MAX_XM = 2.95;
const THRESHER_TAIL_SEG_LEN = 17.5;
const THRESHER_TAIL_SEGS = 9;
const THRESHER_CAUDAL_BASE_LOCAL_X = -66;

export interface ThresherLens {
  /** Close-up lens scale (screen px per real metre). Independent of the global 4.5 px/m depth scale. */
  pxPerM: number;
  /** Screen position of the stage focus (the bait ball's home, at the episode's base depth). */
  focusX: number;
  focusY: number;
}

/**
 * Episode-local close-up lens: the shark fills ~38% of the width on desktop (≥ 768 px) and up to 55%
 * on mobile, capped so the whole stage (resting tail tip → far edge of the ball) stays on screen.
 */
export function computeThresherLens(viewportWidth: number, viewportHeight: number): ThresherLens {
  const w = Math.max(320, viewportWidth);
  const h = Math.max(320, viewportHeight);
  const frac = w >= 768 ? 0.38 : 0.55;
  const span = THRESHER_STAGE_MAX_XM - THRESHER_STAGE_MIN_XM;
  const pxPerM = Math.min((w * frac) / THRESHER_SHARK_TL_M, (w - 24) / span);
  const stageCenterXM = (THRESHER_STAGE_MIN_XM + THRESHER_STAGE_MAX_XM) * 0.5;
  // Desktop: focus a little below centre so the overhead whip arc clears the top HUD and replay pill.
  // Mobile: the Story Dock covers the lower third, so the stage sits higher.
  const focusY = h * (w >= 768 ? 0.53 : 0.42);
  return { pxPerM, focusX: w * 0.5 - stageCenterXM * pxPerM, focusY };
}

/**
 * Shared 9-segment scythe-tail chain in shark-local drawing units (caudal base first, tip last).
 * Used by the renderer (with ambient sway) and by hit-testing / spotlights (sway = 0), so they agree.
 */
export function computeThresherTailLocalPoints(
  coil: number,
  whipProgress: number,
  swimSway = 0
): Array<[number, number]> {
  let px = THRESHER_CAUDAL_BASE_LOCAL_X;
  let py = 0;
  const pts: Array<[number, number]> = [[px, py]];
  const baseAngle = Math.PI + coil * 0.18 + whipProgress * 1.72 + swimSway;
  for (let i = 1; i <= THRESHER_TAIL_SEGS; i++) {
    const f = i / THRESHER_TAIL_SEGS;
    const lag = whipProgress > 0 && whipProgress < 1 ? Math.sin(whipProgress * Math.PI) * f * 0.55 : 0;
    const ang = baseAngle + f * (0.34 + whipProgress * 0.42) - lag;
    px += Math.cos(ang) * THRESHER_TAIL_SEG_LEN;
    py += Math.sin(ang) * THRESHER_TAIL_SEG_LEN;
    pts.push([px, py]);
  }
  return pts;
}

/** Maps a shark-local point (drawing units) to stage metres for a given pose. */
function thresherLocalToStage(
  lx: number,
  ly: number,
  sharkXM: number,
  sharkYM: number,
  pitchRad: number,
  facing: 1 | -1
): { xM: number; yM: number } {
  const m = THRESHER_SHARK_TL_M / THRESHER_SHARK_LOCAL_TL;
  const c = Math.cos(pitchRad);
  const s = Math.sin(pitchRad);
  return {
    xM: sharkXM + (lx * c - ly * s) * m * facing,
    yM: sharkYM + (lx * s + ly * c) * m,
  };
}

export interface ThresherScreenLayout {
  lens: ThresherLens;
  /** Shark-local drawing units → screen px. */
  sharkScale: number;
  sharkX: number;
  sharkY: number;
  tipX: number;
  tipY: number;
  /** Middle of the scythe tail (segment 5 of 9): a spotlight anchor that stays on screen. */
  midTailX: number;
  midTailY: number;
  bubbleX: number;
  bubbleY: number;
  strikeX: number;
  strikeY: number;
  ballX: number;
  ballY: number;
  ballRadiusPx: number;
  sardineLenPx: number;
}

/** Single screen-space layout for drawing, hit-testing, spotlights, and popups. */
export function computeThresherScreenLayout(
  ep: Pick<
    ThresherWhipState,
    | 'sceneWidthPx'
    | 'sceneHeightPx'
    | 'sharkXM'
    | 'sharkYM'
    | 'sharkPitchRad'
    | 'sharkFacing'
    | 'coil'
    | 'whipProgress'
    | 'bubbleXM'
    | 'bubbleYM'
    | 'strikeZoneXM'
    | 'strikeZoneYM'
    | 'baitballXM'
    | 'baitballYM'
    | 'baitballRadiusM'
  >,
  swimSway = 0
): ThresherScreenLayout {
  const lens = computeThresherLens(ep.sceneWidthPx, ep.sceneHeightPx);
  const P = lens.pxPerM;
  const toX = (xM: number) => lens.focusX + xM * P;
  const toY = (yM: number) => lens.focusY + yM * P;
  const tail = computeThresherTailLocalPoints(ep.coil, ep.whipProgress, swimSway);
  const tipLocal = tail[tail.length - 1]!;
  const tip = thresherLocalToStage(tipLocal[0], tipLocal[1], ep.sharkXM, ep.sharkYM, ep.sharkPitchRad, ep.sharkFacing);
  const midLocal = tail[Math.floor(tail.length / 2)]!;
  const mid = thresherLocalToStage(midLocal[0], midLocal[1], ep.sharkXM, ep.sharkYM, ep.sharkPitchRad, ep.sharkFacing);
  return {
    lens,
    sharkScale: (THRESHER_SHARK_TL_M * P) / THRESHER_SHARK_LOCAL_TL,
    sharkX: toX(ep.sharkXM),
    sharkY: toY(ep.sharkYM),
    tipX: toX(tip.xM),
    tipY: toY(tip.yM),
    midTailX: toX(mid.xM),
    midTailY: toY(mid.yM),
    bubbleX: toX(ep.bubbleXM),
    bubbleY: toY(ep.bubbleYM),
    strikeX: toX(ep.strikeZoneXM),
    strikeY: toY(ep.strikeZoneYM),
    ballX: toX(ep.baitballXM),
    ballY: toY(ep.baitballYM),
    ballRadiusPx: ep.baitballRadiusM * P,
    sardineLenPx: THRESHER_SARDINE_LEN_M * P,
  };
}

/** Inverts the shared `depthToScreenY` mapping so lens screen points can feed world-space popups & spotlights. */
export function thresherScreenToWorld(
  sx: number,
  sy: number,
  camera: { cameraX: number; cameraDepth: number; pxPerMeter: number },
  viewportHeight: number
): { x: number; depth: number } {
  const ppm = Math.max(1e-6, camera.pxPerMeter);
  return { x: camera.cameraX + sx, depth: camera.cameraDepth + (sy - viewportHeight * 0.44) / ppm };
}

export interface ThresherStrikeKinematics {
  coil: number;
  whipProgress: number;
  post: number;
  pitchRad: number;
  pectoralFlare: number;
  tipSpeedMps: number;
  tipSpeedKmh: number;
  cavitationAlpha: number;
  shockwaveProgress: number;
  scatterAmt: number;
}

/**
 * Pure parametric strike evaluator shared identically by Ch 3a (1.0× Full-Speed)
 * and Ch 3b (0.25× Documentary Instant Replay) so zero frame-recording buffer is needed.
 *   strikeU ∈ [0.00, 0.30): pectoral brake, nose-down pitch, dorsal elastic coil
 *   strikeU ∈ [0.30, 0.46): explosive overhead bullwhip snap (~0.4 s at 1.0×; strike phase 0.39 s, Oliver et al. 2013)
 *   strikeU ∈ [0.46, 1.00]: tail-tip bubble plume, water ripple & baitball scatter
 */
export function evaluateThresherStrike(strikeU: number): ThresherStrikeKinematics {
  const u = Math.max(0, Math.min(1, strikeU));
  const coil = Math.max(0, Math.min(1, u / 0.3));
  const whipRaw = Math.max(0, Math.min(1, (u - 0.3) / 0.16));
  const whipProgress =
    whipRaw < 0.5 ? 2 * whipRaw * whipRaw : 1 - Math.pow(-2 * whipRaw + 2, 2) / 2;
  const post = Math.max(0, Math.min(1, (u - 0.44) / 0.56));
  const pitchRad = 0.18 + coil * 0.44 - post * 0.16;
  const pectoralFlare = Math.max(0, Math.min(1, coil * (1 - post * 0.65)));

  const tipSpeedMps =
    whipRaw > 0 && whipRaw < 1
      ? Number((9.5 + Math.sin(whipRaw * Math.PI) * (THRESHER_PEAK_TIP_SPEED_MPS - 9.5)).toFixed(1))
      : u >= 0.44
        ? THRESHER_PEAK_TIP_SPEED_MPS
        : 5.0;
  const tipSpeedKmh = Math.round(tipSpeedMps * 3.6);
  const cavitationAlpha =
    u > 0.36 ? Math.max(0, Math.sin(Math.max(0, Math.min(1, (u - 0.36) / 0.64)) * Math.PI)) : 0;
  const shockwaveProgress = u > 0.4 ? Math.max(0, Math.min(1, (u - 0.4) / 0.6)) : 0;
  const scatterAmt = u > 0.42 ? Math.max(0, Math.min(1, (u - 0.42) / 0.25)) : 0;

  return {
    coil,
    whipProgress,
    post,
    pitchRad,
    pectoralFlare,
    tipSpeedMps,
    tipSpeedKmh,
    cavitationAlpha,
    shockwaveProgress,
    scatterAmt,
  };
}

/**
 * Initializes Episode 9: Pelagic Thresher Shark ("The Underwater Bullwhip")
 * at 22 m (3.2 atm, 22.0°C), inside the 10–25 m water column where Oliver et al. (2013) filmed.
 * Actors live in stage metres around a fixed focus and are drawn through the close-up lens
 * (`computeThresherLens`), so the 3.1 m shark and 11.6 cm sardines keep their true proportions.
 */
export function createThresherWhipState(
  anchorX: number,
  baseDepthM = 22,
  viewportWidth?: number,
  viewportHeight?: number
): ThresherWhipState {
  const state: ThresherWhipState = {
    kind: 'thresher_whip',
    elapsed: 0,
    duration: 90,
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    baseDepthM,
    pressureAtm: Number((1 + baseDepthM / 10).toFixed(1)),
    localTempC: 22.0,
    sceneWidthPx: Math.round(Math.max(320, viewportWidth ?? anchorX / 0.56)),
    sceneHeightPx: Math.round(Math.max(320, viewportHeight ?? 800)),
    ch3Beat: 'none',
    replayActive: false,
    rewindFlash: 0,
    strikeU: 0,
    coil: 0,
    whipProgress: 0,
    pectoralFlare: 0,
    cavitationAlpha: 0,
    shockwaveProgress: 0,
    scatterAmt: 0,
    tipSpeedMps: 4.5,
    tipSpeedKmh: 16,
    sharkXM: -1.1,
    sharkYM: 0.3,
    sharkDepthM: baseDepthM,
    sharkPitchRad: 0.04,
    sharkFacing: 1,
    bubbleXM: 0,
    bubbleYM: 0,
    strikeZoneXM: 0,
    strikeZoneYM: 0,
    baitballXM: THRESHER_BALL_XM,
    baitballYM: THRESHER_BALL_YM,
    baitballRadiusM: 1.1,
    stunnedCount: 0,
    harvestedCount: 0,
    fullSpeedCrackTriggered: false,
    rewindTriggered: false,
    slowMoBoomTriggered: false,
    phaseLabel: 'Circling the Bait Ball • 22 m',
  };
  stepThresherWhipEpisode(state, 0);
  return state;
}

/** Ch 1 circling orbit around the bait ball (stage metres). */
function thresherCh1Pose(t: number): { xM: number; yM: number; pitch: number } {
  return {
    xM: -1.6 + Math.cos(t * 0.72) * 0.5,
    yM: 0.2 + Math.sin(t * 0.72) * 0.45,
    pitch: Math.cos(t * 0.72) * 0.16,
  };
}

/** Ch 4 harvest loop (stage metres); `harvestT` runs 0 → 1 over 68–90 s. */
function thresherCh4Pose(harvestT: number): { xM: number; yM: number; pitch: number; facing: 1 | -1 } {
  return {
    xM: -0.3 + Math.sin(harvestT * Math.PI * 1.45) * 0.9,
    yM: 0.1 + Math.cos(harvestT * Math.PI * 2.1) * 0.45,
    pitch: Math.sin(harvestT * Math.PI * 2.1) * -0.14,
    facing: Math.cos(harvestT * Math.PI * 1.45) >= 0 ? 1 : -1,
  };
}

/**
 * Stage position (m) of the tail tip at strike clock `u`, with the shark parked at its strike spot.
 * u = 0.38 is peak tip speed at the top of the arc (where Oliver et al. saw bubbles form);
 * u = 0.46 is the end of the whip, where the tip sweeps into the near edge of the ball.
 */
export function computeThresherStrikeTipStageM(u: number): { xM: number; yM: number } {
  const k = evaluateThresherStrike(u);
  const tail = computeThresherTailLocalPoints(k.coil, k.whipProgress);
  const tip = tail[tail.length - 1]!;
  return thresherLocalToStage(tip[0], tip[1], THRESHER_STRIKE_XM, THRESHER_STRIKE_YM, k.pitchRad, 1);
}

/** Bubble plume (top of the arc, peak speed) and strike zone (tip enters the ball): fixed, since the shark is parked. */
const THRESHER_BUBBLE_STAGE_M = computeThresherStrikeTipStageM(0.38);
const THRESHER_STRIKE_ZONE_STAGE_M = computeThresherStrikeTipStageM(0.46);

/** Fixed bait-ball home on the stage (m) and its compressed radius after Ch 1. */
export const THRESHER_BALL_STAGE_M = { xM: THRESHER_BALL_XM, yM: THRESHER_BALL_YM, compressedRadiusM: 0.8 };

/**
 * Advances Episode 9 across its 4 chapters & Ch 3 Full-Speed -> 0.25× Slow-Mo Replay sequence:
 *   - Ch 1 (0–20 s): Circling a dense sardine ball (1.1 m → 0.8 m radius)
 *   - Ch 2 (20–42 s): Lunge -> pectoral stall -> nose-down spine coil
 *   - Ch 3 (42–68 s): Beat 3a Full-Speed 1.0× Whip-Crack -> Rewind -> Beat 3b 0.25× Slow-Mo Replay -> Beat 3c Live
 *   - Ch 4 (68–90 s): Ball scatters while the shark loops back to collect stunned sardines
 */
export function stepThresherWhipEpisode(
  ep: ThresherWhipState,
  dt: number
): {
  chapterChanged: boolean;
  chapter: 0 | 1 | 2 | 3;
  fullSpeedCrackEvent: boolean;
  rewindStarted: boolean;
  slowMoBoomEvent: boolean;
  completed: boolean;
} {
  const prevChapter = ep.chapter;
  const safeDt = Math.max(0, dt);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + safeDt);
  const t = ep.elapsed;

  const newChapter: 0 | 1 | 2 | 3 = t < 20 ? 0 : t < 42 ? 1 : t < 68 ? 2 : 3;
  ep.chapter = newChapter;
  const chapterChanged = newChapter !== prevChapter;
  if (t >= ep.duration - 1e-6) {
    ep.elapsed = ep.duration;
    ep.completed = true;
  }

  ep.baitballXM = THRESHER_BALL_XM;
  ep.baitballYM = THRESHER_BALL_YM;
  ep.ch3Beat = 'none';
  ep.replayActive = false;
  ep.rewindFlash = 0;

  let fullSpeedCrackEvent = false;
  let rewindStarted = false;
  let slowMoBoomEvent = false;

  if (t < 20) {
    // Ch 1: Circling orbits while the sardine ball tightens
    const herdT = t / 20;
    const pose = thresherCh1Pose(t);
    ep.baitballRadiusM = lerpNum(1.1, 0.8, herdT);
    ep.sharkXM = pose.xM;
    ep.sharkYM = pose.yM;
    ep.sharkPitchRad = pose.pitch;
    ep.sharkFacing = 1;
    ep.strikeU = 0;
    ep.coil = 0;
    ep.whipProgress = 0;
    ep.pectoralFlare = 0;
    ep.cavitationAlpha = 0;
    ep.shockwaveProgress = 0;
    ep.scatterAmt = 0;
    ep.tipSpeedMps = 5.2;
    ep.tipSpeedKmh = 19;
    ep.stunnedCount = 0;
    ep.harvestedCount = 0;
    ep.phaseLabel = 'Circling the Bait Ball • 22 m';
  } else if (t < 42) {
    // Ch 2: Lunge toward the ball flank -> pectoral stall -> nose-down elastic coil
    // Exact C0 handoff from Ch 1 (t = 20 s) into Ch 3a (u = 0.28)
    const ch1End = thresherCh1Pose(20);
    const k28 = evaluateThresherStrike(0.28);

    const approachT = smoothRange(20, 29, t);
    const brakeT = smoothRange(29, 36, t);
    const coilT = smoothRange(34, 42, t);
    ep.baitballRadiusM = 0.8;
    ep.sharkXM = lerpNum(ch1End.xM, THRESHER_STRIKE_XM, approachT);
    ep.sharkYM = lerpNum(ch1End.yM, THRESHER_STRIKE_YM, approachT);
    ep.sharkPitchRad = lerpNum(ch1End.pitch, k28.pitchRad, brakeT);
    ep.sharkFacing = 1;
    ep.strikeU = coilT * 0.28;
    ep.coil = lerpNum(0, k28.coil, coilT);
    ep.whipProgress = 0;
    ep.pectoralFlare = lerpNum(0, k28.pectoralFlare, brakeT);
    ep.cavitationAlpha = 0;
    ep.shockwaveProgress = 0;
    ep.scatterAmt = 0;
    ep.tipSpeedMps = Number(lerpNum(9.5, k28.tipSpeedMps, brakeT).toFixed(1));
    ep.tipSpeedKmh = Math.round(ep.tipSpeedMps * 3.6);
    ep.stunnedCount = 0;
    ep.harvestedCount = 0;
    ep.phaseLabel = brakeT < 0.5 ? 'Lunge' : 'Pectoral Stall • Spine Coil';
  } else if (t < 68) {
    // Ch 3: 3-Beat Climax — Beat 3a Full-Speed 1.0x (42-49.5s) -> Rewind (49.5-50s) -> Beat 3b 0.25x Replay (50-62.8s) -> Beat 3c Live (62.8-68s)
    ep.baitballRadiusM = 0.8;
    ep.sharkXM = THRESHER_STRIKE_XM;
    ep.sharkYM = THRESHER_STRIKE_YM;
    ep.sharkFacing = 1;

    if (t < 49.5) {
      ep.ch3Beat = 'full_speed';
      const u = t < 43.5 ? 0.28 : Math.min(1, 0.28 + ((t - 43.5) / 2.6) * 0.72);
      const k = evaluateThresherStrike(u);
      ep.strikeU = u;
      ep.coil = k.coil;
      ep.whipProgress = k.whipProgress;
      ep.pectoralFlare = k.pectoralFlare;
      ep.sharkPitchRad = k.pitchRad;
      ep.tipSpeedMps = k.tipSpeedMps;
      ep.tipSpeedKmh = k.tipSpeedKmh;
      ep.cavitationAlpha = k.cavitationAlpha;
      ep.shockwaveProgress = k.shockwaveProgress;
      ep.scatterAmt = k.scatterAmt;
      ep.stunnedCount = u >= 0.44 ? 6 : 0;
      ep.phaseLabel = u < 0.36 ? '1.0× Full-Speed Strike!' : '~80 km/h Whip-Crack!';

      if (!ep.fullSpeedCrackTriggered && u >= 0.38) {
        ep.fullSpeedCrackTriggered = true;
        fullSpeedCrackEvent = true;
      }
    } else if (t < 50.0) {
      ep.ch3Beat = 'rewind';
      if (!ep.rewindTriggered) {
        ep.rewindTriggered = true;
        rewindStarted = true;
      }
      ep.rewindFlash = Math.sin(((t - 49.5) / 0.5) * Math.PI);
      const k = evaluateThresherStrike(0);
      ep.strikeU = 0;
      ep.coil = k.coil;
      ep.whipProgress = 0;
      ep.pectoralFlare = k.pectoralFlare;
      ep.sharkPitchRad = k.pitchRad;
      ep.tipSpeedMps = k.tipSpeedMps;
      ep.tipSpeedKmh = k.tipSpeedKmh;
      ep.cavitationAlpha = 0;
      ep.shockwaveProgress = 0;
      ep.scatterAmt = 0;
      ep.stunnedCount = 0;
      ep.phaseLabel = '↺ Rewinding Strike…';
    } else if (t < 62.8) {
      ep.ch3Beat = 'slow_mo';
      ep.replayActive = true;
      const u = Math.min(1, (t - 50.0) / 12.8);
      const k = evaluateThresherStrike(u);
      ep.strikeU = u;
      ep.coil = k.coil;
      ep.whipProgress = k.whipProgress;
      ep.pectoralFlare = k.pectoralFlare;
      ep.sharkPitchRad = k.pitchRad;
      ep.tipSpeedMps = k.tipSpeedMps;
      ep.tipSpeedKmh = k.tipSpeedKmh;
      ep.cavitationAlpha = k.cavitationAlpha;
      ep.shockwaveProgress = k.shockwaveProgress;
      ep.scatterAmt = k.scatterAmt;
      ep.stunnedCount = u >= 0.44 ? 6 : 0;
      ep.phaseLabel = '↺ Slow-Mo Replay • 0.25×';

      if (!ep.slowMoBoomTriggered && u >= 0.38) {
        ep.slowMoBoomTriggered = true;
        slowMoBoomEvent = true;
      }
    } else {
      ep.ch3Beat = 'back_to_live';
      const settleT = smoothRange(62.8, 68.0, t);
      const kEnd = evaluateThresherStrike(1);
      const ch4Start = thresherCh4Pose(0);
      ep.strikeU = 1;
      ep.sharkXM = lerpNum(THRESHER_STRIKE_XM, ch4Start.xM, settleT);
      ep.sharkYM = lerpNum(THRESHER_STRIKE_YM, ch4Start.yM, settleT);
      ep.coil = lerpNum(kEnd.coil, 0, settleT);
      ep.whipProgress = lerpNum(kEnd.whipProgress, 0, settleT);
      ep.pectoralFlare = lerpNum(kEnd.pectoralFlare, 0, settleT);
      ep.sharkPitchRad = lerpNum(kEnd.pitchRad, ch4Start.pitch, settleT);
      ep.tipSpeedMps = 4.6;
      ep.tipSpeedKmh = 17;
      ep.cavitationAlpha = 0;
      ep.shockwaveProgress = 1;
      ep.scatterAmt = 1;
      ep.stunnedCount = 6;
      ep.phaseLabel = 'Live • Stunned Sardines Sink';
    }
  } else {
    // Ch 4: Calm Harvest — ball disperses, shark loops back collecting stunned sardines
    const harvestT = (t - 68) / 22;
    const pose = thresherCh4Pose(harvestT);
    ep.baitballRadiusM = 0.8;
    ep.sharkXM = pose.xM;
    ep.sharkYM = pose.yM;
    ep.sharkPitchRad = pose.pitch;
    ep.sharkFacing = pose.facing;
    ep.strikeU = 0;
    ep.coil = 0;
    ep.whipProgress = 0;
    ep.pectoralFlare = 0;
    ep.cavitationAlpha = 0;
    ep.shockwaveProgress = 1;
    ep.scatterAmt = 1;
    ep.tipSpeedMps = 4.2;
    ep.tipSpeedKmh = 15;
    ep.stunnedCount = 6;
    ep.harvestedCount = Math.min(6, Math.floor(harvestT * 6.5));
    ep.phaseLabel = `Calm Harvest • ${ep.harvestedCount}/6 Stunned`;
  }

  // True depth: the stage focus sits at the episode's base depth; +y is deeper.
  ep.sharkDepthM = Number((ep.baseDepthM + ep.sharkYM).toFixed(2));
  ep.pressureAtm = Number((1 + ep.sharkDepthM / 10).toFixed(1));

  // Bubble plume at the top of the tail's arc (peak speed) and the strike zone where the tip enters the ball
  ep.bubbleXM = THRESHER_BUBBLE_STAGE_M.xM;
  ep.bubbleYM = THRESHER_BUBBLE_STAGE_M.yM;
  ep.strikeZoneXM = THRESHER_STRIKE_ZONE_STAGE_M.xM;
  ep.strikeZoneYM = THRESHER_STRIKE_ZONE_STAGE_M.yM;

  return {
    chapterChanged,
    chapter: newChapter,
    fullSpeedCrackEvent,
    rewindStarted,
    slowMoBoomEvent,
    completed: ep.completed,
  };
}
