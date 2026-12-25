import { isLandscapePhone, isUprightPhone, landscapePhoneRightCardY, topRightOnUprightPhone } from '../render/hudLayout.js';
import { storyClockDuration, getEpisodeStoryTime } from './storyClock.js';
import type { HumboldtCh3Beat, HumboldtSquidState } from '../types.js';

// Episode 22: Humboldt Squid — "The Red Devil's Double Life"
// ============================================================================

export const HUMBOLDT_DURATION_SEC = 133;

export interface TentacleStrikeEval {
  /** 0..1 tentacle extension from resting head to target lanternfish. */
  tentacleExt: number;
  /** 0..1 club sucker-ring grip engagement. */
  clubGrip: number;
  /** 0..1 pull-back of prey toward the beak (0 = at target, 1 = at beak). */
  preyPull: number;
  /** True once prey is caught by the clubs. */
  preyCaught: boolean;
  /** 0..1 beak opening for the hand-off. */
  beakGape: number;
}

/**
 * Pure parametric evaluator for Chapter 3's tentacle strike (shared by Beat A
 * real-speed snap and Beat C slow-mo replay, per high-speed-replay-spec.md).
 */
export function evaluateTentacleStrike(strikeU: number): TentacleStrikeEval {
  const u = Math.max(0, Math.min(1, strikeU));
  // 0.00..0.32: rapid tentacle shoot-out
  // 0.32..0.48: club grip & suckerin lock
  // 0.48..0.88: arms pull lanternfish to the beak
  // 0.72..1.00: beak opens for hand-off
  const tentacleExt =
    u < 0.32
      ? 1 - Math.pow(1 - u / 0.32, 3)
      : u < 0.48
        ? 1
        : Math.max(0.15, 1 - ((u - 0.48) / 0.52) * 0.85);
  const clubGrip = u < 0.28 ? 0 : u < 0.44 ? (u - 0.28) / 0.16 : 1;
  const preyCaught = u >= 0.36;
  const preyPull = u < 0.48 ? 0 : Math.min(1, (u - 0.48) / 0.42);
  const beakGape =
    u < 0.68
      ? 0
      : u < 0.86
        ? Math.sin(((u - 0.68) / 0.18) * Math.PI * 0.5)
        : Math.max(0, 1 - (u - 0.86) / 0.14);
  return { tentacleExt, clubGrip, preyPull, preyCaught, beakGape };
}

/** Pure Tier 4 Squid Card rect for Episode 22, shared by rendering and `layoutXrayOrganPills` exclusions. */
export function humboldtCardRect(
  w: number,
  h: number
): { x: number; y: number; w: number; h: number } {
  if (isLandscapePhone(w, h)) {
    const ch = 128;
    return { x: w - 120 - 12, y: landscapePhoneRightCardY(h, ch), w: 120, h: ch };
  }
  const mob = w < 700;
  if (mob) {
    const card = topRightOnUprightPhone({ x: 12, y: 106, w: 96, h: 122 }, w, h);
    // 2 px further out than the others, so that it clears the squid's X-Ray circle in chapter 4
    return isUprightPhone(w, h) ? { ...card, x: card.x + 2 } : card;
  }
  const cw = 128;
  return {
    x: w - cw - 16,
    y: 264,
    w: cw,
    h: 144,
  };
}

interface HumboldtEval {
  chapter: 0 | 1 | 2 | 3;
  depthM: number;
  localTempC: number;
  oxygenLevel: number;
  oxygenLabel: 'Very low' | 'Low' | 'Rising' | 'High';
  heroX: number;
  heroY: number;
  heroPitchRad: number;
  heroZoom: number;
  mantlePulse: number;
  beakGape: number;
  ch3Beat: HumboldtCh3Beat;
  strikeU: number;
  rewindFlash: number;
  slowMoBlend: number;
  catchesCount: number;
  stomachFill: number;
  whaleApproach: number;
  waterPushAlpha: number;
  inkAlpha: number;
  inkX: number;
  inkY: number;
  escapeJetAlpha: number;
  missedBadgeAlpha: number;
  phaseLabel: string;
}

function hbSmooth(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function evaluateHumboldtState(storyT: number): HumboldtEval {
  const t = Math.max(0, Math.min(96, storyT));
  const chapter: 0 | 1 | 2 | 3 = t < 24 ? 0 : t < 48 ? 1 : t < 72 ? 2 : 3;

  let depthM = 300;
  let localTempC = 10.0;
  let oxygenLevel = 0.12;
  let oxygenLabel: 'Very low' | 'Low' | 'Rising' | 'High' = 'Very low';
  let heroX = 0.42;
  let heroY = 0.50;
  let heroPitchRad = 0;
  let heroZoom = 1.0;
  let mantlePulse = 0.14;
  let beakGape = 0;
  let ch3Beat: HumboldtCh3Beat = 'none';
  let strikeU = 0;
  let rewindFlash = 0;
  let slowMoBlend = 0;
  let catchesCount = 0;
  let stomachFill = 0;
  let whaleApproach = 0;
  let waterPushAlpha = 0;
  let inkAlpha = 0;
  const inkX = 0.50;
  const inkY = 0.48;
  let escapeJetAlpha = 0;
  let missedBadgeAlpha = 0;
  let phaseLabel = 'Ch 1/4 · Low-O₂ Refuge (~300 m)';

  if (chapter === 0) {
    const u = t / 24;
    depthM = 300 - 5 * hbSmooth(u);
    localTempC = 10.0;
    oxygenLevel = 0.12;
    oxygenLabel = 'Very low';
    heroX = 0.42;
    heroY = 0.50;
    heroPitchRad = 0;
    heroZoom = 1.0;
    mantlePulse = 0.14 + 0.04 * Math.sin(u * Math.PI * 2);
  } else if (chapter === 1) {
    const u = (t - 24) / 24;
    const s = hbSmooth(u);
    const climbEnv = Math.sin(u * Math.PI);
    // 8 Suck -> Squirt -> Surge jet cycles over the ascent
    const cyc = (u * 8) % 1;
    const pulseWave =
      cyc < 0.42
        ? -0.38 * Math.sin((cyc / 0.42) * Math.PI * 0.5) // Suck: mantle expands wide
        : cyc < 0.70
          ? -0.38 + 1.38 * hbSmooth((cyc - 0.42) / 0.28) // Squirt: rapid squeeze
          : 1.0 - hbSmooth((cyc - 0.70) / 0.30); // Coast: relax
    depthM = 295 - 270 * s;
    localTempC = 10.0 + 14.0 * s;
    oxygenLevel = 0.12 + 0.83 * s;
    oxygenLabel = s < 0.72 ? 'Rising' : 'High';
    heroX = 0.42 + 0.14 * s;
    mantlePulse = 0.14 + (pulseWave - 0.14) * climbEnv;
    // Steep vertical climb (mantle-tip up ~76°), easing smoothly from/to 0 at both seams (C0)
    heroPitchRad = -1.32 * climbEnv;
    heroY = 0.50 - 0.02 * s - 0.045 * Math.max(0, pulseWave) * climbEnv;
    heroZoom = 1.0 + 0.12 * s;
    phaseLabel = 'Ch 2/4 · Dusk Jet Ascent';
  } else if (chapter === 2) {
    const c = t - 48; // 0..24
    const approach = hbSmooth(Math.min(1, c / 5));
    const exit = c > 21 ? hbSmooth((c - 21) / 3) : 0;
    depthM = 25 - 5 * approach;
    localTempC = 24.0;
    oxygenLevel = 0.95;
    oxygenLabel = 'High';
    heroX = 0.56 + 0.04 * approach - 0.10 * exit;
    heroY = 0.48 - 0.02 * approach - 0.02 * exit;
    heroPitchRad = 0;
    heroZoom = 1.12 - 0.12 * exit;
    mantlePulse = 0.18;
    phaseLabel = 'Ch 3/4 · Flash & Strike';

    if (c < 6) {
      ch3Beat = 'none';
      strikeU = 0;
    } else if (c < 10) {
      ch3Beat = 'real_speed';
      strikeU = Math.max(0, Math.min(1, (c - 7.0) / 0.18));
    } else if (c < 11.5) {
      ch3Beat = 'rewind';
      const rw = (c - 10) / 1.5;
      strikeU = 1 - hbSmooth(rw);
      rewindFlash = Math.sin(rw * Math.PI);
    } else if (c < 20) {
      ch3Beat = 'slow_mo';
      strikeU = Math.max(0, Math.min(1, (c - 12.0) / 6.5));
      const fadeIn = hbSmooth((c - 11.5) / 0.6);
      const fadeOut = hbSmooth((20 - c) / 0.6);
      slowMoBlend = Math.min(fadeIn, fadeOut);
    } else {
      ch3Beat = 'live_settle';
      strikeU = 1;
      catchesCount = c >= 20.4 ? 1 : 0;
      stomachFill = hbSmooth((c - 20.4) / 2.2);
    }
    beakGape = evaluateTentacleStrike(strikeU).beakGape;
  } else {
    const c = t - 72; // 0..24
    const sink = hbSmooth(Math.min(1, c / 7));
    depthM = 20 + 280 * sink;
    localTempC = 24.0 - 14.0 * sink;
    oxygenLevel = 0.95 - 0.83 * sink;
    oxygenLabel = sink < 0.45 ? 'Low' : 'Very low';
    catchesCount = 1;
    stomachFill = 1;
    heroZoom = 1.0;

    // 0..7 sink; 7..12 whale closes; 12..13.5 water push; 13.5 ink; 14..15 jet+turn; 15.5..18 jaw miss; 17..24 fade
    const pitchDown = hbSmooth(Math.min(1, c / 4)) * (1 - (c > 13.5 ? hbSmooth(Math.min(1, (c - 13.5) / 1.2)) : 0));
    const turnAway = c > 13.8 ? hbSmooth(Math.min(1, (c - 13.8) / 1.0)) : 0;
    heroPitchRad = 0.95 * pitchDown - 0.45 * turnAway;

    const jetSlide = c > 14.0 ? hbSmooth(Math.min(1, (c - 14.0) / 1.8)) : 0;
    heroX = 0.50 - 0.26 * jetSlide;
    heroY = 0.44 + 0.04 * sink - 0.14 * jetSlide;
    mantlePulse = c >= 14.0 && c <= 15.6 ? 1.0 : 0.16;

    whaleApproach = c < 7 ? 0 : hbSmooth(Math.min(1, (c - 7) / 9));
    waterPushAlpha =
      c >= 12.0 && c <= 14.0 ? Math.sin(((c - 12.0) / 2.0) * Math.PI) : 0;
    inkAlpha =
      c < 13.5
        ? 0
        : c < 15.0
          ? hbSmooth((c - 13.5) / 0.5)
          : Math.max(0, 1 - (c - 15.0) / 5.5);
    escapeJetAlpha =
      c >= 14.0 && c <= 15.5 ? Math.sin(((c - 14.0) / 1.5) * Math.PI) : 0;
    missedBadgeAlpha =
      c >= 15.5 && c <= 18.5 ? Math.sin(((c - 15.5) / 3.0) * Math.PI) : 0;
    phaseLabel = 'Ch 4/4 · Dawn Dive — Escape';
  }

  return {
    chapter,
    depthM,
    localTempC,
    oxygenLevel,
    oxygenLabel,
    heroX,
    heroY,
    heroPitchRad,
    heroZoom,
    mantlePulse,
    beakGape,
    ch3Beat,
    strikeU,
    rewindFlash,
    slowMoBlend,
    catchesCount,
    stomachFill,
    whaleApproach,
    waterPushAlpha,
    inkAlpha,
    inkX,
    inkY,
    escapeJetAlpha,
    missedBadgeAlpha,
    phaseLabel,
  };
}

export interface HumboldtActorScreenCoords {
  L: number;
  heroX: number;
  heroY: number;
  mantleX: number;
  mantleY: number;
  funnelX: number;
  funnelY: number;
  beakX: number;
  beakY: number;
  heartX: number;
  heartY: number;
  gillsX: number;
  gillsY: number;
  nerveX: number;
  nerveY: number;
  photophoreX: number;
  photophoreY: number;
  neighbourX: number;
  neighbourY: number;
  lanternfishX: number;
  lanternfishY: number;
  whaleX: number;
  whaleY: number;
  whaleJawX: number;
  whaleJawY: number;
  inkX: number;
  inkY: number;
}

export function computeHumboldtActorScreenCoords(
  ep: Pick<
    HumboldtSquidState,
    'chapter' | 'heroX' | 'heroY' | 'heroPitchRad' | 'heroZoom' | 'strikeU' | 'whaleApproach' | 'inkX' | 'inkY'
  >,
  w: number,
  h: number
): HumboldtActorScreenCoords {
  const safeW = Math.max(320, w);
  const safeH = Math.max(320, h);
  const mob = safeW < 700;
  const baseL = Math.min(safeW * 0.24, mob ? 175 : 225);
  const L = baseL * ep.heroZoom;
  const k = L / 180;

  const heroX = safeW * ep.heroX;
  const heroY = safeH * (mob ? ep.heroY * 0.80 : ep.heroY);
  const cos = Math.cos(ep.heroPitchRad);
  const sin = Math.sin(ep.heroPitchRad);
  // Squid faces left (arms on -u, mantle/fins on +u)
  const pt = (u: number, v: number) => ({
    x: heroX + (u * cos - v * sin) * k,
    y: heroY + (u * sin + v * cos) * k,
  });

  const mantlePt = pt(24, 0);
  const funnelPt = pt(-8, 16);
  const beakPt = pt(-34, 0);
  const heartPt = pt(16, 2);
  const gillsPt = pt(8, -6);
  const nervePt = pt(26, -7);
  const photophorePt = pt(38, 4);

  const neighbourX = mob ? safeW * 0.72 : safeW * 0.74;
  const neighbourY = mob ? safeH * 0.30 : safeH * 0.42;

  const strike = evaluateTentacleStrike(ep.strikeU);
  const baseFishX = heroX - L * 0.62;
  const baseFishY = heroY;
  const lanternfishX =
    ep.chapter === 2
      ? baseFishX + (beakPt.x - baseFishX) * strike.preyPull
      : ep.chapter === 1
        ? safeW * 0.30
        : safeW * 0.70;
  const lanternfishY =
    ep.chapter === 2
      ? baseFishY + (beakPt.y - baseFishY) * strike.preyPull
      : ep.chapter === 1
        ? safeH * 0.38
        : safeH * 0.56;

  const whaleX = safeW * (0.94 - 0.34 * ep.whaleApproach);
  const whaleY = safeH * (mob ? 0.40 : 0.50);
  const whaleJawX = whaleX - (mob ? 62 : 95);
  const whaleJawY = whaleY + 6;

  return {
    L,
    heroX,
    heroY,
    mantleX: mantlePt.x,
    mantleY: mantlePt.y,
    funnelX: funnelPt.x,
    funnelY: funnelPt.y,
    beakX: beakPt.x,
    beakY: beakPt.y,
    heartX: heartPt.x,
    heartY: heartPt.y,
    gillsX: gillsPt.x,
    gillsY: gillsPt.y,
    nerveX: nervePt.x,
    nerveY: nervePt.y,
    photophoreX: photophorePt.x,
    photophoreY: photophorePt.y,
    neighbourX,
    neighbourY,
    lanternfishX,
    lanternfishY,
    whaleX,
    whaleY,
    whaleJawX,
    whaleJawY,
    inkX: safeW * ep.inkX,
    inkY: safeH * (mob ? ep.inkY * 0.80 : ep.inkY),
  };
}

export function createHumboldtSquidState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): HumboldtSquidState {
  const k = evaluateHumboldtState(0);
  return {
    kind: 'humboldt_squid_double_life',
    elapsed: 0,
    duration: storyClockDuration('humboldt_squid_double_life', HUMBOLDT_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    depthM: k.depthM,
    pressureAtm: 1 + k.depthM / 10,
    localTempC: k.localTempC,
    oxygenLevel: k.oxygenLevel,
    oxygenLabel: k.oxygenLabel,
    heroX: k.heroX,
    heroY: k.heroY,
    heroPitchRad: k.heroPitchRad,
    heroZoom: k.heroZoom,
    mantlePulse: k.mantlePulse,
    beakGape: k.beakGape,
    ch3Beat: k.ch3Beat,
    strikeU: k.strikeU,
    rewindFlash: k.rewindFlash,
    slowMoBlend: k.slowMoBlend,
    catchesCount: k.catchesCount,
    stomachFill: k.stomachFill,
    whaleApproach: k.whaleApproach,
    waterPushAlpha: k.waterPushAlpha,
    inkAlpha: k.inkAlpha,
    inkX: k.inkX,
    inkY: k.inkY,
    escapeJetAlpha: k.escapeJetAlpha,
    missedBadgeAlpha: k.missedBadgeAlpha,
    heartPhase: 0,
    realSnapTriggered: false,
    rewindTriggered: false,
    slowMoGripTriggered: false,
    inkPuffTriggered: false,
    escapeJetTriggered: false,
    whaleJawMissTriggered: false,
    phaseLabel: k.phaseLabel,
  };
}

export interface HumboldtStepResult {
  chapterChanged: boolean;
  realSnapFired: boolean;
  rewindFired: boolean;
  slowMoGripFired: boolean;
  inkPuffFired: boolean;
  escapeJetFired: boolean;
  whaleJawMissFired: boolean;
}

export function stepHumboldtSquidEpisode(
  ep: HumboldtSquidState,
  dt: number
): HumboldtStepResult {
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const storyT = getEpisodeStoryTime(ep);
  const k = evaluateHumboldtState(storyT);

  ep.chapter = k.chapter;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + k.depthM / 10;
  ep.localTempC = k.localTempC;
  ep.oxygenLevel = k.oxygenLevel;
  ep.oxygenLabel = k.oxygenLabel;
  ep.heroX = k.heroX;
  ep.heroY = k.heroY;
  ep.heroPitchRad = k.heroPitchRad;
  ep.heroZoom = k.heroZoom;
  ep.mantlePulse = k.mantlePulse;
  ep.beakGape = k.beakGape;
  ep.ch3Beat = k.ch3Beat;
  ep.strikeU = k.strikeU;
  ep.rewindFlash = k.rewindFlash;
  ep.slowMoBlend = k.slowMoBlend;
  ep.catchesCount = k.catchesCount;
  ep.stomachFill = k.stomachFill;
  ep.whaleApproach = k.whaleApproach;
  ep.waterPushAlpha = k.waterPushAlpha;
  ep.inkAlpha = k.inkAlpha;
  ep.inkX = k.inkX;
  ep.inkY = k.inkY;
  ep.escapeJetAlpha = k.escapeJetAlpha;
  ep.missedBadgeAlpha = k.missedBadgeAlpha;
  ep.phaseLabel = k.phaseLabel;
  ep.heartPhase += Math.max(0, dt) * (0.45 + 0.75 * ep.oxygenLevel) * Math.PI * 2;
  ep.completed = ep.elapsed >= ep.duration;

  let realSnapFired = false;
  if (!ep.realSnapTriggered && storyT >= 55.0) {
    ep.realSnapTriggered = true;
    realSnapFired = true;
  }
  let rewindFired = false;
  if (!ep.rewindTriggered && storyT >= 58.0) {
    ep.rewindTriggered = true;
    rewindFired = true;
  }
  let slowMoGripFired = false;
  if (!ep.slowMoGripTriggered && storyT >= 60.0) {
    ep.slowMoGripTriggered = true;
    slowMoGripFired = true;
  }
  let inkPuffFired = false;
  if (!ep.inkPuffTriggered && storyT >= 85.5) {
    ep.inkPuffTriggered = true;
    inkPuffFired = true;
  }
  let escapeJetFired = false;
  if (!ep.escapeJetTriggered && storyT >= 86.0) {
    ep.escapeJetTriggered = true;
    escapeJetFired = true;
  }
  let whaleJawMissFired = false;
  if (!ep.whaleJawMissTriggered && storyT >= 87.5) {
    ep.whaleJawMissTriggered = true;
    whaleJawMissFired = true;
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    realSnapFired,
    rewindFired,
    slowMoGripFired,
    inkPuffFired,
    escapeJetFired,
    whaleJawMissFired,
  };
}
