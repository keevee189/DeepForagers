import { isLandscapePhone, landscapePhoneRightCardY, topRightOnUprightPhone } from '../render/hudLayout.js';
import { sfClamp, sfSmooth } from './shared.js';
import { storyClockDuration, getEpisodeStoryTime } from './storyClock.js';
import type { OctopusLongWatchState, OctopusScene } from '../types.js';

// ============================================================================
// Episode 21: Giant Pacific Octopus — "The Hunter Who Stopped Eating"
// ============================================================================

export const OCTOPUS_DURATION_SEC = 138;

export interface OctopusStateEval {
  chapter: 0 | 1 | 2 | 3;
  scene: OctopusScene;
  webSpread: number;
  crabCaught: number;
  stomachFill: number;
  eggStrings: number;
  denSealed: number;
  broodProgress: number;
  fade: number;
  thiefApproach: number;
  embryoEyes: number;
  siphonJet: number;
  opticGlow: number;
  hatch: number;
  heartRate: number;
  pounceBadgeAlpha: number;
  huntingStopsBadgeAlpha: number;
  thiefBadgeAlpha: number;
  hatchBadgeAlpha: number;
  phaseLabel: string;
}

/** Number of egg strings in the finished chandelier (back + front layers, DESIGN.md §11.6). */
export const OCTOPUS_EGG_STRING_COUNT = 14;

/** Story time (s) of the Ch 1 web pounce (crab captured, Tier 3 badge, SFX). */
export const OCTOPUS_POUNCE_SEC = 11.5;
/** Story time (s) at which the Ch 3 egg thief is pushed away (Tier 3 badge, SFX). */
export const OCTOPUS_THIEF_CHASED_SEC = 82.5;

/** Short Tier 3 badge envelope: fades in over 0.4 s, holds, fades out by `start + len` (len < 4 s). */
function ocBadge(t: number, start: number, len: number): number {
  return sfSmooth(start, start + 0.4, t) * (1 - sfSmooth(start + len - 0.5, start + len, t));
}

/**
 * Deterministic, C0-continuous storyboard evaluator for Episode 21 (Giant Pacific Octopus).
 * Chapter boundaries: [33, 65, 103], end 138 s (1:1 with DESIGN.md §10). Ch 1 → 2 (reef → den) and
 * Ch 3 → 4 (den → night water column) are scene cuts; every morph value below is continuous across all
 * seams, and the den geometry is identical at the Ch 2/3 seam.
 */
export function evaluateOctopusState(storyT: number): OctopusStateEval {
  const t = sfClamp(storyT, 0, OCTOPUS_DURATION_SEC);
  const chapter: 0 | 1 | 2 | 3 = t < 33 ? 0 : t < 65 ? 1 : t < 103 ? 2 : 3;
  const scene: OctopusScene = t < 33 ? 'reef' : t < 103 ? 'den' : 'release';

  // Ch 1: the web billows over the crab (C3 visual), then relaxes back to a walking pose before the cut.
  const webSpread =
    sfSmooth(8, OCTOPUS_POUNCE_SEC, t) * (1 - 0.75 * sfSmooth(17, 24, t)) * (1 - sfSmooth(29, 32.5, t));
  const crabCaught = sfSmooth(10.5, 15, t);
  // Stomach (C9): fills after the crab, drains through Ch 2 while she lays, empty from Ch 3 on.
  const stomachFill = sfSmooth(14, 26, t) * (1 - sfSmooth(38, 62, t));
  // Ch 2 chandelier (C7): strings appear one by one, then she closes the entrance with stones.
  const eggStrings = OCTOPUS_EGG_STRING_COUNT * sfSmooth(34, 52, t);
  const denSealed = sfSmooth(52, 60, t);
  // Ch 3 calendar ring (Q4: no month numbers) runs across the whole chapter and stays full after.
  const broodProgress = sfClamp((t - 65) / 37, 0, 1);
  // C12: thinner and paler over the brood; continuous across Ch 3 → 4.
  const fade = 0.08 * sfSmooth(33, 65, t) + 0.77 * broodProgress + 0.07 * sfSmooth(103, 120, t);
  // C11: one unnamed scavenger creeps in and is pushed away.
  const thiefApproach = sfSmooth(73, 80, t) * (1 - sfSmooth(OCTOPUS_THIEF_CHASED_SEC, 88, t));
  // C25: tiny eyes appear late in the brood and stay until the eggs hatch.
  const hatch = sfClamp((t - 103.5) / 30, 0, 1);
  const embryoEyes = sfSmooth(86, 92, t) * (1 - sfSmooth(104, 112, t));
  // C10 siphon jets over the eggs from Ch 2; in Ch 4 only a soft puff in the first seconds (C22 visual only).
  const siphonJet = sfSmooth(38, 44, t) * (1 - sfSmooth(105, 108, t));
  // C16 (hedged): optic glands steady in Ch 1–2, slow pulse from Ch 3.
  const opticGlow = sfSmooth(64, 68, t);
  // Visual-only heart slowdown from Ch 1 to Ch 3 (no number shown).
  const heartRate = 1 - 0.45 * sfSmooth(33, 100, t);

  const pounceBadgeAlpha = ocBadge(t, OCTOPUS_POUNCE_SEC - 0.3, 3.4);
  const huntingStopsBadgeAlpha = ocBadge(t, 56, 3.5);
  const thiefBadgeAlpha = ocBadge(t, OCTOPUS_THIEF_CHASED_SEC, 3.5);
  const hatchBadgeAlpha = ocBadge(t, 104, 3.5);

  const phaseLabel =
    chapter === 0
      ? t < 8
        ? 'Night Hunt • Reef'
        : t < 18
          ? 'Web Pounce • Crab'
          : 'Shell Drill • Midden'
      : chapter === 1
        ? eggStrings < OCTOPUS_EGG_STRING_COUNT - 0.5
          ? 'Laying Egg Strings'
          : 'Hunting Stops'
        : chapter === 2
          ? 'Months Pass • No Meals'
          : 'Hatching Night';

  return {
    chapter,
    scene,
    webSpread,
    crabCaught,
    stomachFill,
    eggStrings,
    denSealed,
    broodProgress,
    fade,
    thiefApproach,
    embryoEyes,
    siphonJet,
    opticGlow,
    hatch,
    heartRate,
    pounceBadgeAlpha,
    huntingStopsBadgeAlpha,
    thiefBadgeAlpha,
    hatchBadgeAlpha,
    phaseLabel,
  };
}

export interface OctopusRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Pure Tier 4 Brood Card rect for Episode 21, shared by rendering, `layoutXrayOrganPills` exclusions and
 * spotlight badges (no full-height `rightMargin` strip; canvas-callouts-spec.md §2 rule 2).
 */
export function octopusBroodCardRect(w: number, h: number): OctopusRect {
  if (isLandscapePhone(w, h)) {
    const cw = 114;
    const ch = 136;
    return { x: w - cw - 12, y: landscapePhoneRightCardY(h, ch), w: cw, h: ch };
  }
  const mob = w < 700;
  const cw = mob ? 104 : 136;
  return topRightOnUprightPhone({ x: w - cw - (mob ? 12 : 16), y: mob ? 116 : 264, w: cw, h: mob ? 132 : 150 }, w, h);
}

/**
 * Room kept free above and below the scene, used by the pure layout so sim, hit tests and renderer agree.
 * The bottom is a thin strip of seabed: it only has to clear the Story Panel.
 */
function octopusStageInsets(w: number, h: number): { top: number; bottom: number } {
  if (h <= 500) return { top: 62, bottom: Math.round(h * 0.1) - 4 };
  return { top: 104, bottom: w > 640 ? 146 : Math.max(100, Math.round(h * 0.125) - 4) };
}

export interface OctopusActorScreenCoords {
  /** Hero size unit (px): the mantle is ~1.1·s tall, arms reach ~2.3·s. */
  s: number;
  heroX: number;
  heroY: number;
  /** Mantle tilt (rad) for the current pose. */
  tilt: number;
  mantleX: number;
  mantleY: number;
  opticX: number;
  opticY: number;
  siphonX: number;
  siphonY: number;
  /** Ch 1 reef: crab and shell midden; seabed line. */
  crabX: number;
  crabY: number;
  middenX: number;
  middenY: number;
  floorY: number;
  /** Ch 2–3 den cutaway (ellipse) and the egg chandelier anchor. */
  denCx: number;
  denCy: number;
  denRx: number;
  denRy: number;
  eggsX: number;
  eggsY: number;
  /** Longest (front) egg string anchor for the Tier 2 callout. */
  frontStringX: number;
  frontStringY: number;
  /** Ch 3 egg thief. */
  thiefX: number;
  thiefY: number;
  /** Ch 4 night water column: surface line, den mouth, hatchling spiral centre, moon shaft. */
  surfaceY: number;
  denMouthX: number;
  denMouthY: number;
  spiralX: number;
  spiralY: number;
  moonX: number;
  moonY: number;
}

/** Ch 1 hunt pose tilt and the brooding pose tilt (radians, before the `state.time` sway). */
export const OCTOPUS_HUNT_TILT = -0.35;
export const OCTOPUS_BROOD_TILT = -0.12;

/**
 * Pure screen-space layout for Episode 21 (shared by the renderer, hit tests, spotlights and tests).
 * The den fits between the top chrome and the Story card and stays left of the Brood Card.
 */
export function computeOctopusActorScreenCoords(
  ep: Pick<OctopusLongWatchState, 'scene' | 'crabCaught' | 'thiefApproach' | 'hatch'>,
  w: number,
  h: number
): OctopusActorScreenCoords {
  const W = Math.max(320, w);
  const H = Math.max(320, h);
  const mob = W < 700;
  const short = H <= 500;
  const ins = octopusStageInsets(W, H);
  const card = octopusBroodCardRect(W, H);
  const bandTop = ins.top;
  const bandBot = H - ins.bottom;
  const baseS = Math.max(34, Math.min(W * (mob && !short ? 0.17 : 0.11), H * (short ? 0.165 : 0.13), 150));

  // Den cutaway geometry (Ch 2–3; Ch 4 reuses the den floor line)
  const left = 12;
  const right = card.x - 12;
  const rxWanted = Math.min(W * 0.34, 420);
  let denRx = rxWanted;
  let denCx = W * 0.5;
  if (right - left < 2 * rxWanted) {
    denRx = (right - left) / 2;
    denCx = (left + right) / 2;
  } else {
    denCx = Math.max(left + rxWanted, Math.min(right - rxWanted, denCx));
  }
  const denRy = Math.max(60, Math.min((bandBot - bandTop) / 2 - 10, denRx * (mob ? 1.15 : 0.72)));
  const denCy = (bandTop + bandBot) / 2;

  let s = baseS;
  let heroX: number;
  let heroY: number;
  let tilt: number;
  if (ep.scene === 'reef') {
    heroX = W * (mob ? 0.46 : 0.42);
    heroY = mob ? Math.min(H * (short ? 0.42 : 0.58), bandBot - s * 2.4) : Math.min(H * 0.44, bandBot - s * 2.35);
    tilt = OCTOPUS_HUNT_TILT;
  } else if (ep.scene === 'den') {
    s = Math.min(baseS * 1.05, denRy * 0.62);
    heroX = denCx;
    heroY = denCy + denRy * 0.55;
    tilt = OCTOPUS_BROOD_TILT;
  } else {
    s = baseS * 0.7;
    heroX = W * (mob ? 0.42 : 0.5);
    heroY = bandBot - 14 - s * 0.55;
    tilt = OCTOPUS_BROOD_TILT;
  }

  const local = (u: number, v: number) => {
    const c = Math.cos(tilt);
    const sn = Math.sin(tilt);
    return { x: heroX + (u * c - v * sn) * s, y: heroY + (u * sn + v * c) * s };
  };
  const mantle = local(0, -0.72);
  const optic = local(0.09, -0.24);
  const siphon = local(0.32, -0.27);

  // Ch 1 reef: crab starts beside her and is pulled under the web (C3); seabed sits just above the Story card.
  const floorY = bandBot - 4;
  const crabX = heroX + s * (0.4 + 0.9 * (1 - ep.crabCaught));
  const crabY = heroY + s * 1.05 + s * 0.15 * (1 - ep.crabCaught);
  const middenX = Math.min(card.x - 30, heroX + s * (mob ? 1.6 : 2.4));
  const middenY = floorY - 8;

  // Ch 2–3: chandelier anchor under the den ceiling; front string = middle of the front layer.
  const eggsX = denCx;
  const eggsY = denCy - denRy * 0.55;
  const frontStringX = denCx - denRx * 0.62 + 7 * ((denRx * 1.24) / 13);
  const ceil = denCy - denRy * Math.sqrt(Math.max(0, 1 - ((frontStringX - denCx) / denRx) ** 2));
  const frontStringY = ceil + 8 + denRy * 0.18;
  const thiefK = ep.thiefApproach;
  const thiefX = denCx - denRx * (1.05 - 0.5 * thiefK);
  const thiefY = denCy + denRy * 0.75;

  // Ch 4: night water column above the den
  const surfaceY = Math.max(70, H * 0.14);
  const denMouthX = heroX;
  const denMouthY = heroY - s * 0.6;
  const spiralX = heroX;
  const spiralY = denMouthY + (surfaceY + 30 - denMouthY) * (0.35 + 0.25 * ep.hatch);
  const moonX = W * 0.8;
  const moonY = surfaceY + (bandBot - surfaceY) * 0.3;

  return {
    s,
    heroX,
    heroY,
    tilt,
    mantleX: mantle.x,
    mantleY: mantle.y,
    opticX: optic.x,
    opticY: optic.y,
    siphonX: siphon.x,
    siphonY: siphon.y,
    crabX,
    crabY,
    middenX,
    middenY,
    floorY,
    denCx,
    denCy,
    denRx,
    denRy,
    eggsX,
    eggsY,
    frontStringX,
    frontStringY,
    thiefX,
    thiefY,
    surfaceY,
    denMouthX,
    denMouthY,
    spiralX,
    spiralY,
    moonX,
    moonY,
  };
}

export function createOctopusLongWatchState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): OctopusLongWatchState {
  const k = evaluateOctopusState(0);
  return {
    kind: 'octopus_long_watch',
    elapsed: 0,
    duration: storyClockDuration('octopus_long_watch', OCTOPUS_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    depthM: OCTOPUS_CAMERA_DEPTH_M,
    pressureAtm: 1 + OCTOPUS_CAMERA_DEPTH_M / 10,
    localTempC: 10,
    scene: k.scene,
    webSpread: k.webSpread,
    crabCaught: k.crabCaught,
    stomachFill: k.stomachFill,
    eggStrings: k.eggStrings,
    denSealed: k.denSealed,
    broodProgress: k.broodProgress,
    fade: k.fade,
    thiefApproach: k.thiefApproach,
    embryoEyes: k.embryoEyes,
    siphonJet: k.siphonJet,
    opticGlow: k.opticGlow,
    hatch: k.hatch,
    heartRate: k.heartRate,
    heartPhase: 0,
    pounceBadgeAlpha: k.pounceBadgeAlpha,
    huntingStopsBadgeAlpha: k.huntingStopsBadgeAlpha,
    thiefBadgeAlpha: k.thiefBadgeAlpha,
    hatchBadgeAlpha: k.hatchBadgeAlpha,
    pounceTriggered: false,
    thiefTriggered: false,
    phaseLabel: k.phaseLabel,
  };
}

/**
 * Internal camera depth (m) for the sim only (placing the stage, zone colour). Never printed: the HUD
 * shows `Shallow den` instead (C24 Weakened: no sourced den depth; DESIGN.md Decision Log 2026-12-04).
 */
export const OCTOPUS_CAMERA_DEPTH_M = 12;

/** Mission HUD depth text for Episode 21 (C24; DESIGN.md §9). */
export const OCTOPUS_HUD_DEPTH_TEXT = 'Shallow den';

export interface OctopusStepResult {
  chapterChanged: boolean;
  pounceFired: boolean;
  thiefChasedFired: boolean;
}

export function stepOctopusLongWatchEpisode(ep: OctopusLongWatchState, dt: number): OctopusStepResult {
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const storyT = getEpisodeStoryTime(ep);
  const k = evaluateOctopusState(storyT);

  ep.chapter = k.chapter;
  ep.scene = k.scene;
  ep.webSpread = k.webSpread;
  ep.crabCaught = k.crabCaught;
  ep.stomachFill = k.stomachFill;
  ep.eggStrings = k.eggStrings;
  ep.denSealed = k.denSealed;
  ep.broodProgress = k.broodProgress;
  ep.fade = k.fade;
  ep.thiefApproach = k.thiefApproach;
  ep.embryoEyes = k.embryoEyes;
  ep.siphonJet = k.siphonJet;
  ep.opticGlow = k.opticGlow;
  ep.hatch = k.hatch;
  ep.heartRate = k.heartRate;
  ep.pounceBadgeAlpha = k.pounceBadgeAlpha;
  ep.huntingStopsBadgeAlpha = k.huntingStopsBadgeAlpha;
  ep.thiefBadgeAlpha = k.thiefBadgeAlpha;
  ep.hatchBadgeAlpha = k.hatchBadgeAlpha;
  ep.phaseLabel = k.phaseLabel;
  ep.heartPhase += Math.max(0, dt) * 0.9 * k.heartRate * Math.PI * 2;
  ep.completed = ep.elapsed >= ep.duration;

  let pounceFired = false;
  if (!ep.pounceTriggered && storyT >= OCTOPUS_POUNCE_SEC) {
    ep.pounceTriggered = true;
    pounceFired = true;
  }
  let thiefChasedFired = false;
  if (!ep.thiefTriggered && storyT >= OCTOPUS_THIEF_CHASED_SEC) {
    ep.thiefTriggered = true;
    thiefChasedFired = true;
  }
  return { chapterChanged: ep.chapter !== prevChapter, pounceFired, thiefChasedFired };
}
