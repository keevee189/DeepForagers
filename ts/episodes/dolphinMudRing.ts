import { isLandscapePhone, landscapePhoneRightCardY, topRightOnUprightPhone } from '../render/hudLayout.js';
import { storyClockDuration, getEpisodeStoryTime } from './storyClock.js';
import type { DolphinMudRingCh3Beat, DolphinMudRingState } from '../types.js';

// ============================================================================
// Episode 24: Bottlenose Dolphin — "The Mud-Ring Net"
// ============================================================================

export const DOLPHIN_MUD_RING_DURATION_SEC = 156;
export const DOLPHIN_REAL_LEAP_START_SEC = 82.0;
export const DOLPHIN_REAL_LEAP_DURATION_SEC = 0.35;
export const DOLPHIN_REWIND_START_SEC = 86.5;
export const DOLPHIN_SLOWMO_START_SEC = 89.5;
export const DOLPHIN_SLOWMO_END_SEC = 113.5;

function dmClamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function dmLerp(a: number, b: number, t: number): number {
  return a + (b - a) * dmClamp(t, 0, 1);
}

function dmSmooth(a: number, b: number, x: number): number {
  const t = dmClamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

export interface DolphinSnapEval {
  strikeU: number;
  /** 0..1 horizontal progress across the silt curtain. */
  mulletArcX: number;
  /** 0..1 normalized parabolic height above the waterline (peaks at ~0.52). */
  mulletArcY: number;
  /** Mullet body pitch (rad; negative = climbing, positive = diving). */
  mulletPitchRad: number;
  /** 0..1 catcher surge above the surface. */
  catcherSurge: number;
  /** 0..1 catcher lower-jaw gape (opens wide then snaps shut at u ~0.78). */
  jawOpen: number;
  /** True once the mid-air snap has closed on the mullet (u >= 0.78). */
  caught: boolean;
  /** 0..1 surface-break splash intensity. */
  splashAmp: number;
}

/**
 * Pure zero-buffer parametric evaluator for the < 0.4 s airborne mullet leap & mid-air catcher jaw snap,
 * shared identically by Ch 3 Beat A (1.0x Real Speed), Beat B (Rewind Scrub), and Beat C (Slow-Mo Replay).
 */
export function evaluateDolphinSnap(strikeU: number): DolphinSnapEval {
  const u = dmClamp(strikeU, 0, 1);
  const easedX = u * u * (3 - 2 * u);
  const mulletArcX = dmClamp(easedX * 1.04, 0, 1);
  // Parabolic arc above the waterline, intercepted at u = 0.78 by the catcher's jaws
  const arcRaw = Math.max(0, 4 * u * (1 - u));
  const mulletArcY = u < 0.78 ? arcRaw : dmLerp(arcRaw, 0.28, dmSmooth(0.78, 1.0, u));
  const mulletPitchRad = dmLerp(-0.78, 0.56, u);

  // Catcher surges up from outside the wall to meet the mullet at u = 0.78, then drops cleanly back to waterline
  const surgeUp = dmSmooth(0.18, 0.74, u);
  const surgeBack = dmSmooth(0.84, 1.0, u);
  const catcherSurge = dmClamp(surgeUp * (1 - surgeBack), 0, 1);

  // Jaws open wide (0.95) on approach, then snap shut (0.95 -> 0.04) at u = 0.72..0.82
  const openRamp = dmSmooth(0.10, 0.42, u) * 0.95;
  const snapClose = dmSmooth(0.72, 0.82, u);
  const jawOpen = dmClamp(openRamp * (1 - 0.96 * snapClose), 0.04, 0.95);

  const exitSplash = Math.exp(-Math.pow((u - 0.14) / 0.09, 2));
  const snapSplash = Math.exp(-Math.pow((u - 0.78) / 0.10, 2));
  return {
    strikeU: u,
    mulletArcX,
    mulletArcY,
    mulletPitchRad,
    catcherSurge,
    jawOpen,
    caught: u >= 0.78,
    splashAmp: dmClamp(Math.max(exitSplash * 0.75, snapSplash), 0, 1),
  };
}

export interface DolphinMudRingStateEval {
  chapter: 0 | 1 | 2 | 3;
  depthM: number;
  ringSpin: number;
  siltWall: number;
  ringDiameterM: number;
  catcherReady: number;
  ch3Beat: DolphinMudRingCh3Beat;
  strikeU: number;
  rewindFlash: number;
  slowMoBlend: number;
  settleProgress: number;
  mulletCaught: number;
  stomachFill: number;
  podRoleLabel: string;
  ringStageLabel: string;
  ringMakerBadgeAlpha: number;
  catcherReadyBadgeAlpha: number;
  rareSkillBadgeAlpha: number;
  phaseLabel: string;
}

/**
 * Deterministic C0-continuous storyboard evaluator for Episode 24 (Bottlenose Dolphin).
 * Chapter boundaries: [40, 80, 118], end 156 s (1:1 with DESIGN.md §10).
 */
export function evaluateDolphinMudRingState(storyT: number): DolphinMudRingStateEval {
  const t = dmClamp(storyT, 0, DOLPHIN_MUD_RING_DURATION_SEC);
  const chapter: 0 | 1 | 2 | 3 = t < 40 ? 0 : t < 80 ? 1 : t < 118 ? 2 : 3;

  // Shallow Florida Bay carbonate bank depth: 0.7 m cruising -> 0.5 m circling/bank -> 0.6 m settle
  const depthM = dmLerp(
    dmLerp(0.7, 0.5, dmSmooth(36, 46, t)),
    0.6,
    dmSmooth(115, 126, t)
  );

  // Ch 2 ring-maker spin & rising silt wall (~8.0 m mean ring diameter)
  const spinUp = dmSmooth(40.5, 48.0, t);
  const spinDown = dmSmooth(80.0, 84.0, t);
  const ringSpin = dmClamp(spinUp * (1 - spinDown), 0, 1);

  const wallUp = dmSmooth(42.0, 74.0, t);
  const wallSettle = dmSmooth(118.0, 134.0, t);
  const siltWall = dmClamp(wallUp * (1 - 0.96 * wallSettle), 0, 1);
  const ringDiameterM = dmClamp(wallUp * 8.0, 0, 8.0);

  // Catcher readiness ramps at end of Ch 2 into Ch 3, eases in Ch 4
  const catcherReady = dmClamp(
    dmSmooth(64.0, 79.0, t) * (1 - dmSmooth(132.0, 146.0, t)),
    0,
    1
  );

  // Ch 3 High-Speed Replay (80..118 s)
  let ch3Beat: DolphinMudRingCh3Beat = 'none';
  let strikeU = 0;
  let rewindFlash = 0;
  let slowMoBlend = 0;

  if (t >= 80 && t < 118) {
    if (t < 82.0) {
      ch3Beat = 'none';
      strikeU = 0;
    } else if (t < 82.35) {
      // Beat A: 1.0x Real Speed (0.35 s)
      ch3Beat = 'real_speed';
      strikeU = dmClamp((t - 82.0) / 0.35, 0, 1);
    } else if (t < 86.5) {
      // Beat A aftermath hold (4.15 s >= 2.0 s)
      ch3Beat = 'real_speed';
      strikeU = 1;
    } else if (t < 89.5) {
      // Beat B: Smooth rewind scrub (u: 1 -> 0)
      ch3Beat = 'rewind';
      const rw = dmClamp((t - 86.5) / 3.0, 0, 1);
      strikeU = 1 - rw;
      rewindFlash = Math.sin(rw * Math.PI);
    } else if (t < 113.5) {
      // Beat C: Slow-Mo Replay (24.0 s)
      ch3Beat = 'slow_mo';
      strikeU = dmClamp((t - 89.5) / 24.0, 0, 1);
      slowMoBlend = dmSmooth(89.5, 90.4, t);
    } else {
      // Beat D: Clean C0 live settle (113.5..118.0 s)
      ch3Beat = 'live_settle';
      strikeU = 1;
      slowMoBlend = 1 - dmSmooth(113.5, 117.2, t);
    }
  } else if (t >= 118) {
    strikeU = 1;
  }

  const settleProgress = dmSmooth(118.0, 152.0, t);

  // Mullet caught count: 1 after Beat A/C snap, 2 more in Ch 4 -> total 3
  let mulletCaught = 0;
  if (t >= 82.27 && t < 86.5) mulletCaught = 1;
  else if (t >= 86.5 && t < 89.5) mulletCaught = strikeU >= 0.78 ? 1 : 0;
  else if (t >= 89.5 && t < 118) mulletCaught = strikeU >= 0.78 ? 1 : 0;
  else if (t >= 118) {
    mulletCaught = t >= 134 ? 3 : t >= 124 ? 2 : 1;
  }

  const stomachFill = dmClamp(mulletCaught / 3, 0, 1);

  const podRoleLabel =
    chapter === 0
      ? 'Scouting Pod'
      : chapter === 1
        ? 'Ring-Maker + 3'
        : chapter === 2
          ? 'Perimeter Catchers'
          : 'Pod Regrouping';

  const ringStageLabel =
    chapter === 0
      ? 'Forming'
      : chapter === 1
        ? ringDiameterM < 0.5
          ? 'Forming...'
          : `Whipped (~${ringDiameterM.toFixed(1)} m)`
        : chapter === 2
          ? 'Closed (~8.0 m)'
          : settleProgress > 0.45
            ? 'Settling'
            : 'Fading (~8.0 m)';

  // Tier 3 transient badges (< 4 s each) placed early in each chapter so chapter jumps see them
  const badgeWindow = (start: number, end: number) =>
    dmSmooth(start, start + 0.45, t) * (1 - dmSmooth(end - 0.55, end, t));

  const ringMakerBadgeAlpha = badgeWindow(40.5, 44.2);
  const catcherReadyBadgeAlpha = badgeWindow(46.5, 50.2);
  const rareSkillBadgeAlpha = badgeWindow(119.5, 123.3);

  const phaseLabel =
    chapter === 0
      ? '1 · The Chalky Shallows'
      : chapter === 1
        ? '2 · Whip Up the Wall'
        : chapter === 2
          ? ch3Beat === 'slow_mo'
            ? '3 · Airborne Leap! (Slow-Mo)'
            : '3 · Airborne Leap!'
          : '4 · Share & Settle';

  return {
    chapter,
    depthM,
    ringSpin,
    siltWall,
    ringDiameterM,
    catcherReady,
    ch3Beat,
    strikeU,
    rewindFlash,
    slowMoBlend,
    settleProgress,
    mulletCaught,
    stomachFill,
    podRoleLabel,
    ringStageLabel,
    ringMakerBadgeAlpha,
    catcherReadyBadgeAlpha,
    rareSkillBadgeAlpha,
    phaseLabel,
  };
}

export interface DolphinHuntRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Pure Tier 4 card rect for Episode 24 (`MUD-RING HUNT`, 148 px desktop / 108 px mobile),
 * shared by rendering, `layoutXrayOrganPills` exclusions, and spotlight clearance.
 */
export function dolphinHuntCardRect(w: number, h: number): DolphinHuntRect {
  if (isLandscapePhone(w, h)) {
    const cw = 120;
    const ch = 148;
    return { x: w - cw - 12, y: landscapePhoneRightCardY(h, ch), w: cw, h: ch };
  }
  const mob = w < 700;
  const cw = mob ? 112 : 148;
  return topRightOnUprightPhone({ x: w - cw - (mob ? 12 : 16), y: mob ? 116 : 264, w: cw, h: mob ? 148 : 156 }, w, h);
}

export interface DolphinMudRingActorScreenCoords {
  mob: boolean;
  waterlineY: number;
  seafloorY: number;
  ringX: number;
  ringY: number;
  ringRx: number;
  ringRy: number;
  heroX: number;
  heroY: number;
  catcherX: number;
  catcherY: number;
  mulletX: number;
  mulletY: number;
  siltX: number;
  siltY: number;
  /** Size of the animals, their reach and their hit areas: 1 on the smallest screens, up to 1.9 on tall ones. */
  k: number;
}

/**
 * Pure C0-continuous screen-space layout for Episode 24 (shared by renderer, hit-testing, spotlights, and tests).
 */
export function computeDolphinMudRingActorScreenCoords(
  ep: Pick<DolphinMudRingState, 'elapsed' | 'chapter' | 'ringSpin' | 'siltWall' | 'ch3Beat' | 'strikeU' | 'slowMoBlend' | 'settleProgress'>,
  w: number,
  h: number
): DolphinMudRingActorScreenCoords {
  const W = Math.max(320, w);
  const H = Math.max(320, h);
  const mob = W < 640;
  const card = dolphinHuntCardRect(W, H);

  // A thin strip of sand (it only has to clear the Story Panel), then tall water, then sky to leap into.
  // The water is drawn taller than its true 0.6 m, so that the animals have room; the label says 0.6 m.
  const short = H <= 500;
  const sandPx = Math.round(short ? H * 0.12 : W > 640 ? 150 : Math.max(104, H * 0.125));
  const waterPx = Math.max(mob || short ? 72 : 96, Math.round(H * 0.22));
  const seafloorY = H - sandPx;
  const waterlineY = seafloorY - waterPx;
  const k = Math.max(1, Math.min((waterPx / (mob ? 72 : 96)) * 0.92, W / (mob ? 290 : 640), 1.9));

  // Upright phones have the small card above the scene, so the pod can sit in the middle there.
  const ringX = Math.round(mob ? W * (short ? 0.44 : 0.52) : Math.min(W * 0.46, card.x - 190));
  const ringY = Math.round(dmLerp(waterlineY, seafloorY, 0.56));
  const ringRx = Math.round(Math.min(W * 0.30, mob ? 108 : 184 * k));
  const ringRy = Math.round(mob ? 30 : 44);

  // Hero Ring-Maker Dolphin: cruises left in Ch 1, circles the mud ring in Ch 2, regroups in Ch 4
  const heroBaseX = ringX - Math.round(ringRx * 0.56);
  const heroBaseY = Math.round(dmLerp(waterlineY, seafloorY, 0.54));
  const heroReplayX = ringX - Math.round(ringRx * 0.72);
  const heroReplayY = Math.round(dmLerp(waterlineY, seafloorY, 0.62));
  // Smooth C0 replayBlend (0 -> 1 over 80..82 s, 1 during 82..113.5 s, 1 -> 0 over 113.5..118 s)
  const storyT = getEpisodeStoryTime({ kind: 'dolphin_mud_ring', elapsed: ep.elapsed });
  const zoomT = dmClamp(dmSmooth(78.0, 80.5, storyT) * (1 - ep.settleProgress), 0, 1);
  const heroX = Math.round(dmLerp(heroBaseX, heroReplayX, zoomT));
  const heroY = Math.round(dmLerp(heroBaseY, heroReplayY, zoomT));
  const replayBlend = dmClamp(
    dmSmooth(80.0, 82.0, storyT) * (1 - dmSmooth(113.5, 118.0, storyT)),
    0,
    1
  );

  // Catcher Podmate: stationed on right perimeter, surges above waterline during Ch 3 replay
  const snap = evaluateDolphinSnap(ep.strikeU);
  const catcherBaseX = ringX + Math.round(ringRx * 0.74);
  const catcherBaseY = Math.round(dmLerp(waterlineY, seafloorY, 0.38));
  const catcherSnapY = waterlineY - snap.catcherSurge * (mob ? 34 : 52) * k;
  const catcherX = catcherBaseX;
  const catcherY = Math.round(dmLerp(catcherBaseY, catcherSnapY, replayBlend));

  // Leaping Mullet: inside the ring over the mud bank, arcing over the silt wall in Ch 3
  const mulletStartX = ringX + Math.round(ringRx * 0.16);
  const mulletEndX = catcherX - (mob ? 22 : 30);
  const mulletStartY = Math.round(dmLerp(waterlineY, seafloorY, 0.44));
  const mulletLeapPeak = (mob ? 56 : 86) * k;
  const mulletReplayX = dmLerp(mulletStartX, mulletEndX, snap.mulletArcX);
  const mulletReplayY =
    waterlineY - snap.mulletArcY * mulletLeapPeak + (1 - Math.min(1, snap.mulletArcY * 3)) * 14;
  const mulletX = Math.round(dmLerp(mulletStartX, mulletReplayX, replayBlend));
  const mulletY = Math.round(dmLerp(mulletStartY, mulletReplayY, replayBlend));

  // Carbonate Mud Curtain: rises between ring center and catcher
  const siltX = ringX + Math.round(ringRx * 0.34);
  const siltY = Math.round(dmLerp(seafloorY - 12, waterlineY + 18, Math.max(0.25, ep.siltWall)));

  return {
    mob,
    waterlineY,
    seafloorY,
    ringX,
    ringY,
    ringRx,
    ringRy,
    heroX,
    heroY,
    catcherX,
    catcherY,
    mulletX,
    mulletY,
    siltX,
    siltY,
    k,
  };
}

function applyDolphinMudRingEval(ep: DolphinMudRingState, k: DolphinMudRingStateEval): void {
  ep.chapter = k.chapter;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + k.depthM / 10;
  ep.ringSpin = k.ringSpin;
  ep.siltWall = k.siltWall;
  ep.ringDiameterM = k.ringDiameterM;
  ep.catcherReady = k.catcherReady;
  ep.ch3Beat = k.ch3Beat;
  ep.strikeU = k.strikeU;
  ep.rewindFlash = k.rewindFlash;
  ep.slowMoBlend = k.slowMoBlend;
  ep.settleProgress = k.settleProgress;
  ep.mulletCaught = k.mulletCaught;
  ep.stomachFill = k.stomachFill;
  ep.podRoleLabel = k.podRoleLabel;
  ep.ringStageLabel = k.ringStageLabel;
  ep.ringMakerBadgeAlpha = k.ringMakerBadgeAlpha;
  ep.catcherReadyBadgeAlpha = k.catcherReadyBadgeAlpha;
  ep.rareSkillBadgeAlpha = k.rareSkillBadgeAlpha;
  ep.phaseLabel = k.phaseLabel;
}

export function createDolphinMudRingState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): DolphinMudRingState {
  const ep: DolphinMudRingState = {
    kind: 'dolphin_mud_ring',
    elapsed: 0,
    duration: storyClockDuration('dolphin_mud_ring', DOLPHIN_MUD_RING_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    depthM: 0.7,
    pressureAtm: 1.07,
    localTempC: 26.0,
    ringSpin: 0,
    siltWall: 0,
    ringDiameterM: 0,
    catcherReady: 0,
    ch3Beat: 'none',
    strikeU: 0,
    rewindFlash: 0,
    slowMoBlend: 0,
    settleProgress: 0,
    mulletCaught: 0,
    stomachFill: 0,
    podRoleLabel: 'Scouting Pod',
    ringStageLabel: 'Forming',
    ringMakerBadgeAlpha: 0,
    catcherReadyBadgeAlpha: 0,
    rareSkillBadgeAlpha: 0,
    swimPhase: 0,
    realSnapTriggered: false,
    slowSnapTriggered: false,
    ch4CatchesTriggered: 0,
    phaseLabel: '',
  };
  applyDolphinMudRingEval(ep, evaluateDolphinMudRingState(0));
  return ep;
}

export interface DolphinMudRingStepResult {
  chapterChanged: boolean;
  realSnapFired: boolean;
  slowSnapFired: boolean;
  ch4CatchFired: boolean;
}

export function stepDolphinMudRingEpisode(
  ep: DolphinMudRingState,
  dt: number
): DolphinMudRingStepResult {
  const prevChapter = ep.chapter;
  const step = Math.max(0, dt);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + step);
  const storyT = getEpisodeStoryTime(ep);
  applyDolphinMudRingEval(ep, evaluateDolphinMudRingState(storyT));
  ep.swimPhase += step * (2.6 + ep.ringSpin * 2.4);
  ep.completed = ep.elapsed >= ep.duration;

  let realSnapFired = false;
  if (!ep.realSnapTriggered && ep.ch3Beat === 'real_speed' && ep.strikeU >= 0.78) {
    ep.realSnapTriggered = true;
    realSnapFired = true;
  }
  let slowSnapFired = false;
  if (!ep.slowSnapTriggered && ep.ch3Beat === 'slow_mo' && ep.strikeU >= 0.78) {
    ep.slowSnapTriggered = true;
    slowSnapFired = true;
  }
  let ch4CatchFired = false;
  if (ep.chapter === 3) {
    const expectedCh4 = ep.mulletCaught > 1 ? ep.mulletCaught - 1 : 0;
    if (expectedCh4 > ep.ch4CatchesTriggered) {
      ep.ch4CatchesTriggered = expectedCh4;
      ch4CatchFired = true;
    }
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    realSnapFired,
    slowSnapFired,
    ch4CatchFired,
  };
}
