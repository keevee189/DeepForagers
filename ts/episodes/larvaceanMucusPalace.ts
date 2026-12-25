import { isLandscapePhone, landscapePhoneRightCardY, topRightOnUprightPhone } from '../render/hudLayout.js';
import { sfClamp, sfSmooth } from './shared.js';
import { storyClockDuration, getEpisodeStoryTime } from './storyClock.js';
import type { LarvaceanState } from '../types.js';

// ============================================================================
// Episode 10: Giant Larvacean — "The 1-Meter Mucus Palace"
// ============================================================================

/** One 132 s storyboard; chapters [33, 68, 96] (DESIGN.md §10). No story clock. */
export const LARVACEAN_DURATION_SEC = 132;
/** Story time (s) when the animal wriggles out of its clogged house (Ch 3, C11). */
export const LARVACEAN_GETAWAY_SEC = 86;
/** Hero depth (m) in Ch 1–3 (B. mcnutti mostly 90–120 m, C17) and the floor depth shown at landing (Ch 4). */
export const LARVACEAN_HERO_DEPTH_M = 100;
// Just past the shared 1,000 m twilight/midnight boundary, so the zone pill reads Midnight on the floor
// (1,000–3,600 m, C13). Never shown as a number: the landing reads LARVACEAN_FLOOR_DEPTH_TEXT.
export const LARVACEAN_FLOOR_DEPTH_M = 1001;
/** The canyon floor is `1,000–3,600 m` (C13), so the landing never shows a bare floor depth (DESIGN.md §9). */
export const LARVACEAN_FLOOR_DEPTH_TEXT = '1,000+ m';
export const LARVACEAN_FLOOR_PRESSURE_TEXT = '100+ atm';

/** True once the sinker has reached the canyon floor (end of the Ch 4 fall). */
export function larvaceanOnFloor(ep: Pick<LarvaceanState, 'fall'>): boolean {
  return ep.fall >= 0.999;
}

/** Ch 4 marine-snow drift (px): slow sinking on `state.time`, plus a continuous upward stream while the camera falls. */
export function larvaceanSnowDrift(time: number, fall: number, h: number, front: boolean): number {
  return time * (front ? 6 : 3) - fall * h * (front ? 9 : 6);
}

/**
 * Phase (cycles) of the flow particles and X-Ray flow lanes: a constant speed on `state.time`, so the water
 * never runs backwards while `flow` ramps; pump strength shows through brightness and particle count instead.
 */
export function larvaceanFlowPhase(time: number): number {
  return time * 0.16;
}

export interface LarvaceanStateEval {
  chapter: 0 | 1 | 2 | 3;
  depthM: number;
  houseZoom: number;
  flow: number;
  clog: number;
  stomachFill: number;
  exit: number;
  bud: number;
  collapse: number;
  fall: number;
  darkness: number;
  diverPass: number;
  floorRise: number;
  cucumberApproach: number;
  palaceBadgeAlpha: number;
  pumpBadgeAlpha: number;
  wriggleBadgeAlpha: number;
  timeLapseAlpha: number;
  phaseLabel: string;
}

/** Short Tier 3 badge envelope: fades in over 0.4 s, holds, fades out by `start + len` (len < 4 s). */
function lvBadge(t: number, start: number, len: number): number {
  return sfSmooth(start, start + 0.4, t) * (1 - sfSmooth(start + len - 0.5, start + len, t));
}

/**
 * Deterministic, C0-continuous storyboard evaluator for Episode 10 (Giant Larvacean). Every value is a
 * sum or product of smoothsteps, so nothing jumps at the 33 / 68 / 96 s seams: the hero has swum out of
 * frame before the Ch 3 → 4 seam, and the empty house collapses in place across it before it falls.
 */
export function evaluateLarvaceanState(storyT: number): LarvaceanStateEval {
  const t = sfClamp(storyT, 0, LARVACEAN_DURATION_SEC);
  const chapter: 0 | 1 | 2 | 3 = t < 33 ? 0 : t < 68 ? 1 : t < 96 ? 2 : 3;
  // Ch 1 push-in, Ch 2 closer on the pump, Ch 3 wider so the getaway fits.
  const houseZoom = 0.45 * sfSmooth(0, 24, t) + 0.55 * sfSmooth(33, 40, t) - 0.4 * sfSmooth(68, 76, t);
  const clog = sfSmooth(70, 88, t);
  const flow = (0.45 * sfSmooth(3, 12, t) + 0.55 * sfSmooth(33, 38, t)) * (1 - 0.85 * sfSmooth(72, 86, t)) * (1 - sfSmooth(86, 92, t));
  const stomachFill = 0.3 * sfSmooth(5, 30, t) + 0.7 * sfSmooth(36, 64, t);
  const exit = sfSmooth(84, 93, t);
  const bud = sfSmooth(78, 88, t);
  const collapse = sfSmooth(93, 101, t);
  const fall = sfSmooth(99, 124, t);
  const darkness = sfSmooth(95, 110, t);
  const diverPass = sfClamp((t - 103) / 14, 0, 1);
  const floorRise = sfSmooth(116, 124, t);
  const cucumberApproach = sfSmooth(123, 130, t);
  const depthM = LARVACEAN_HERO_DEPTH_M + (LARVACEAN_FLOOR_DEPTH_M - LARVACEAN_HERO_DEPTH_M) * fall;

  const palaceBadgeAlpha = lvBadge(t, 7, 3.5);
  const pumpBadgeAlpha = lvBadge(t, 36, 3.5);
  const wriggleBadgeAlpha = lvBadge(t, LARVACEAN_GETAWAY_SEC, 3.5);
  const timeLapseAlpha = sfSmooth(99, 100.5, t) * (1 - sfSmooth(124, 126, t));

  const phaseLabel =
    chapter === 0
      ? 'Palace at ~100 m'
      : chapter === 1
        ? 'Tail Pump On'
        : chapter === 2
          ? exit < 0.5
            ? 'Screens Clogging'
            : 'Swimming Free'
          : floorRise < 0.5
            ? 'Sinker Falling • Time-lapse'
            : 'Landed • Canyon Floor';

  return {
    chapter,
    depthM,
    houseZoom,
    flow,
    clog,
    stomachFill,
    exit,
    bud,
    collapse,
    fall,
    darkness,
    diverPass,
    floorRise,
    cucumberApproach,
    palaceBadgeAlpha,
    pumpBadgeAlpha,
    wriggleBadgeAlpha,
    timeLapseAlpha,
    phaseLabel,
  };
}

export interface LarvaceanRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Pure Tier 4 card rect for Episode 10 (HOUSE & FLOW / SINKER), shared by rendering, `layoutXrayOrganPills`
 * exclusions and spotlight badges (no full-height `rightMargin` strip; DESIGN.md §9).
 */
export function larvaceanCardRect(w: number, h: number): LarvaceanRect {
  if (isLandscapePhone(w, h)) {
    const cw = 120;
    const ch = 136;
    return { x: w - cw - 12, y: landscapePhoneRightCardY(h, ch), w: cw, h: ch };
  }
  const mob = w < 700;
  const cw = mob ? 104 : 148;
  return topRightOnUprightPhone({ x: w - cw - (mob ? 12 : 16), y: mob ? 116 : 264, w: cw, h: mob ? 132 : 150 }, w, h);
}

/** Fallback HUD insets (canvas-callouts-spec.md §2) used by the pure layout so sim, hit tests and renderer agree. */
function larvaceanStageInsets(w: number): { top: number; bottom: number } {
  return { top: 104, bottom: w > 768 ? 190 : 380 };
}

export interface LarvaceanActorScreenCoords {
  mob: boolean;
  /** Outer house (coarse screens) ellipse, already collapsed by `collapse`. */
  houseCx: number;
  houseCy: number;
  houseRx: number;
  houseRy: number;
  /** Inner house (fine filter). */
  innerCx: number;
  innerCy: number;
  innerRx: number;
  innerRy: number;
  /** Left outer screen point (where the water and the marine snow arrive). */
  screenX: number;
  screenY: number;
  /** Hero trunk centre, total length (trunk + tail) and mouth (front of the trunk). */
  heroX: number;
  heroY: number;
  heroL: number;
  mouthX: number;
  mouthY: number;
  /** Start of a new house on the trunk (C12). */
  budX: number;
  budY: number;
  /** Ch 4 sinker, seafloor line, passing vampire squid and the sea cucumber. */
  sinkerX: number;
  sinkerY: number;
  sinkerRx: number;
  sinkerRy: number;
  floorY: number;
  diverX: number;
  diverY: number;
  /** Mid-screen rest point of the passing squid (spotlight anchor). */
  diverRestY: number;
  cucumberX: number;
  cucumberY: number;
}

/**
 * Pure screen-space layout for Episode 10 (shared by the renderer, hit tests, spotlights and tests).
 * The house fits between the top chrome and the Story card and stays left of the Tier 4 card; on phones it
 * is drawn at 0.8× and shifted left (DESIGN.md §9, mobile framing).
 */
export function computeLarvaceanActorScreenCoords(
  ep: Pick<LarvaceanState, 'houseZoom' | 'exit' | 'collapse' | 'floorRise' | 'diverPass' | 'cucumberApproach'>,
  w: number,
  h: number
): LarvaceanActorScreenCoords {
  const W = Math.max(320, w);
  const H = Math.max(320, h);
  const mob = W < 640;
  const ins = larvaceanStageInsets(W);
  const card = larvaceanCardRect(W, H);
  const bandTop = ins.top;
  const bandBot = H - ins.bottom;
  const bandH = Math.max(120, bandBot - bandTop);

  const base = Math.min(W * 0.36, bandH * 0.62, 430);
  const fullRx = base * (0.82 + 0.3 * ep.houseZoom) * (mob ? 0.8 : 1);
  const fullRy = Math.min(fullRx * 0.66, bandH / 2 - 8);
  const houseCx = mob ? W * 0.38 : Math.min(W * 0.45, card.x - 24 - fullRx * 0.6);
  const houseCy = bandTop + bandH / 2;
  const houseRx = fullRx * (1 - 0.55 * ep.collapse);
  const houseRy = fullRy * (1 - 0.62 * ep.collapse);
  const innerCx = houseCx + fullRx * 0.06;
  const innerCy = houseCy;
  const innerRx = fullRx * 0.3 * (1 - 0.4 * ep.collapse);
  const innerRy = fullRy * 0.36 * (1 - 0.5 * ep.collapse);

  // Hero: ~6–7 cm in a ~1 m house (C1, C3, C23); swims out to the right in Ch 3 (C11).
  const heroL = Math.max(30, fullRx * 0.3);
  const heroX = innerCx - heroL * 0.05 + ep.exit * W * 0.75;
  // Swims out down-right, under the Tier 4 card and the Expedition panel rather than behind them.
  const heroY = innerCy + ep.exit * fullRy * 0.5;
  const mouthX = heroX + heroL * 0.2;
  const mouthY = heroY;
  const budX = heroX + heroL * 0.02;
  const budY = heroY - heroL * 0.15;

  // Ch 4: the camera follows the sinker; the floor rises to meet it at the end (time-lapse).
  const sinkerRx = houseRx;
  const sinkerRy = houseRy;
  const floorY = H + 60 + (bandBot - 14 - (H + 60)) * ep.floorRise;
  const sinkerX = houseCx;
  const sinkerY = houseCy + (floorY - sinkerRy * 0.7 - houseCy) * ep.floorRise;
  const diverX = Math.min(card.x - 40, houseCx + fullRx * 1.05);
  const diverRestY = houseCy - fullRy * 0.2;
  const diverY = bandBot + 40 + (bandTop - 40 - (bandBot + 40)) * ep.diverPass;
  const cucumberX = Math.min(card.x - 30, sinkerX + sinkerRx * (2.2 - 1.2 * ep.cucumberApproach));
  const cucumberY = floorY - 4;

  return {
    mob,
    houseCx,
    houseCy,
    houseRx,
    houseRy,
    innerCx,
    innerCy,
    innerRx,
    innerRy,
    screenX: houseCx - houseRx * 0.92,
    screenY: houseCy - houseRy * 0.2,
    heroX,
    heroY,
    heroL,
    mouthX,
    mouthY,
    budX,
    budY,
    sinkerX,
    sinkerY,
    sinkerRx,
    sinkerRy,
    floorY,
    diverX,
    diverY,
    diverRestY,
    cucumberX,
    cucumberY,
  };
}

function applyLarvaceanEval(ep: LarvaceanState, k: LarvaceanStateEval): void {
  ep.chapter = k.chapter;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + (k.depthM * 1025 * 9.81) / 101325;
  ep.houseZoom = k.houseZoom;
  ep.flow = k.flow;
  ep.clog = k.clog;
  ep.stomachFill = k.stomachFill;
  ep.exit = k.exit;
  ep.bud = k.bud;
  ep.collapse = k.collapse;
  ep.fall = k.fall;
  ep.darkness = k.darkness;
  ep.diverPass = k.diverPass;
  ep.floorRise = k.floorRise;
  ep.cucumberApproach = k.cucumberApproach;
  ep.palaceBadgeAlpha = k.palaceBadgeAlpha;
  ep.pumpBadgeAlpha = k.pumpBadgeAlpha;
  ep.wriggleBadgeAlpha = k.wriggleBadgeAlpha;
  ep.timeLapseAlpha = k.timeLapseAlpha;
  ep.phaseLabel = k.phaseLabel;
}

export function createLarvaceanState(anchorX: number, sceneWidthPx = 1280, sceneHeightPx = 800): LarvaceanState {
  const ep: LarvaceanState = {
    kind: 'larvacean_mucus_palace',
    elapsed: 0,
    duration: storyClockDuration('larvacean_mucus_palace', LARVACEAN_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    depthM: LARVACEAN_HERO_DEPTH_M,
    pressureAtm: 1,
    localTempC: 9,
    houseZoom: 0,
    flow: 0,
    clog: 0,
    stomachFill: 0,
    exit: 0,
    bud: 0,
    collapse: 0,
    fall: 0,
    darkness: 0,
    diverPass: 0,
    floorRise: 0,
    cucumberApproach: 0,
    palaceBadgeAlpha: 0,
    pumpBadgeAlpha: 0,
    wriggleBadgeAlpha: 0,
    timeLapseAlpha: 0,
    tailPhase: 0,
    heartPhase: 0,
    getawayTriggered: false,
    phaseLabel: '',
  };
  applyLarvaceanEval(ep, evaluateLarvaceanState(0));
  return ep;
}

export interface LarvaceanStepResult {
  chapterChanged: boolean;
  getawayFired: boolean;
}

export function stepLarvaceanEpisode(ep: LarvaceanState, dt: number): LarvaceanStepResult {
  const prevChapter = ep.chapter;
  const step = Math.max(0, dt);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + step);
  const storyT = getEpisodeStoryTime(ep);
  applyLarvaceanEval(ep, evaluateLarvaceanState(storyT));
  // C9: slow tail beat (~0.8 beats/s); no number on screen.
  ep.tailPhase += step * 0.8 * Math.PI * 2;
  ep.heartPhase += step * 1.1 * Math.PI * 2;
  ep.completed = ep.elapsed >= ep.duration;
  let getawayFired = false;
  if (!ep.getawayTriggered && storyT >= LARVACEAN_GETAWAY_SEC) {
    ep.getawayTriggered = true;
    getawayFired = true;
  }
  return { chapterChanged: ep.chapter !== prevChapter, getawayFired };
}
