import { gnClamp, gnLerp, gnSmoothstep } from './shared.js';
import { storyClockDuration, getEpisodeStoryTime } from './storyClock.js';
import type { MantaRicochetState } from '../types.js';

// ============================================================================
// Episode 17: Reef Manta Ray — "The Ricochet Cyclone"
// ============================================================================

export const MANTA_DURATION_SEC = 96;

/** Where Chapter 3 puts the manta, as a fraction of the width, to leave room for the close-up. */
const CLOSE_UP_MANTA_X = 0.58;

export interface MantaRicochetKinematics {
  chapter: 0 | 1 | 2 | 3;
  mantaX: number;
  mantaY: number;
  pitchRad: number;
  bellyFlash: number;
  lobeUnfurl: number;
  mouthGape: number;
  ramSpeedMps: number;
  buccalFlowLps: number;
  capturePct: number;
  clogPct: number;
  stomachFill: number;
  bpm: number;
  depthM: number;
  closeUpBlend: number;
  ricochetLensAlpha: number;
  companionAlpha: number;
  cycloneBlend: number;
  cycTheta: number;
  phaseLabel: string;
}

/**
 * Pure C0-continuous parametric kinematics for Episode 17 (Reef Manta Ray — Hanifaru Bay).
 * Every channel uses smoothstep envelopes across chapter boundaries (24, 48, 72 s) so
 * there are zero position, pitch, or morph blips when stepping or seeking.
 */
export function computeMantaRicochetKinematics(storyT: number): MantaRicochetKinematics {
  const t = gnClamp(storyT, 0, MANTA_DURATION_SEC);
  const chapter: 0 | 1 | 2 | 3 = t < 24 ? 0 : t < 48 ? 1 : t < 72 ? 2 : 3;

  const ch1In = gnSmoothstep(0, 18, t);
  const ch2Env = gnSmoothstep(24, 27, t) * (1 - gnSmoothstep(45, 48, t));
  const ch3Env = gnSmoothstep(48, 52, t) * (1 - gnSmoothstep(68, 72, t));
  const ch4Env = gnSmoothstep(72, 76, t);
  const ch4Exit = gnSmoothstep(90, 96, t);

  // Two continuous 360-deg vertical barrel-roll loops across 25.5..46.5 s (0 -> 4*PI)
  const rollProgress = gnSmoothstep(25.5, 46.5, t);
  const rollAngle = rollProgress * Math.PI * 4;

  let mantaX = gnLerp(0.18, 0.48, ch1In);
  let mantaY = gnLerp(0.62, 0.52, ch1In);

  // At rollAngle = 0 and 4*PI, sin=0 and 1-cos=0 -> exact C0 continuity
  mantaX += Math.sin(rollAngle) * 0.105 * ch2Env;
  mantaY -= (1 - Math.cos(rollAngle)) * 0.145 * ch2Env;

  // Ch 3 shifts hero slightly right so the upper-left Micro Ricochet Lens has breathing room
  mantaX = gnLerp(mantaX, CLOSE_UP_MANTA_X, ch3Env);
  mantaY = gnLerp(mantaY, 0.56, ch3Env);

  // Ch 4 cyclone spiral herding wall -> graceful exit glide
  const cycTheta = Math.max(0, t - 72) * 0.55;
  const cycX = 0.46 + Math.cos(cycTheta) * 0.21;
  const cycY = 0.52 + Math.sin(cycTheta) * 0.13;
  const cycloneBlend = ch4Env * (1 - ch4Exit);
  mantaX = gnLerp(mantaX, cycX, cycloneBlend);
  mantaY = gnLerp(mantaY, cycY, cycloneBlend);
  mantaX = gnLerp(mantaX, 0.84, ch4Exit);
  mantaY = gnLerp(mantaY, 0.34, ch4Exit);

  let pitchRad = -0.14 * (1 - ch1In) * Math.sin(ch1In * Math.PI);
  pitchRad -= rollAngle * ch2Env;
  pitchRad += Math.cos(cycTheta) * 0.14 * cycloneBlend;

  const bellyFlash = ((1 - Math.cos(rollAngle)) * 0.5) * ch2Env;
  const lobeUnfurl = gnSmoothstep(11, 18, t) * (1 - gnSmoothstep(91, 96, t));
  const mouthGape = gnSmoothstep(14, 21, t) * (1 - gnSmoothstep(91, 96, t));

  const ramSpeedMps = Number(
    (0.95 + 0.52 * lobeUnfurl + 0.18 * ch2Env + 0.12 * ch3Env - 0.35 * ch4Exit).toFixed(2)
  );
  const buccalFlowLps = Math.round(ramSpeedMps * 165 * (0.25 + 0.75 * mouthGape));
  const capturePct = Math.round((88 + 6 * ch3Env) * mouthGape);
  const stomachFill = gnClamp(
    0.08 +
      0.12 * gnSmoothstep(16, 24, t) +
      0.28 * gnSmoothstep(24, 48, t) +
      0.28 * gnSmoothstep(48, 72, t) +
      0.22 * gnSmoothstep(72, 92, t),
    0,
    1
  );
  const bpm = Math.round(32 + 12 * ch2Env + 6 * ch3Env + 8 * cycloneBlend);
  const depthM = Number((8.0 + (mantaY - 0.52) * 14).toFixed(1));

  const ricochetLensAlpha = gnSmoothstep(49.5, 52.5, t) * (1 - gnSmoothstep(69.0, 71.8, t));
  const companionAlpha = gnSmoothstep(72.5, 76.5, t) * (1 - gnSmoothstep(92, 96, t));

  let phaseLabel = 'Lunar Tidal Plankton Trap';
  if (chapter === 0) {
    phaseLabel = lobeUnfurl > 0.5 ? 'Cephalic Lobes Unfurled' : 'Lunar Tidal Plankton Trap';
  } else if (chapter === 1) {
    phaseLabel = '360° Barrel-Roll Somersaults';
  } else if (chapter === 2) {
    phaseLabel = 'Ricochet Filter';
  } else {
    phaseLabel = ch4Exit > 0.35 ? 'Tide Slackens • Open Blue' : 'Living Feeding Cyclone';
  }

  return {
    chapter,
    mantaX,
    mantaY,
    pitchRad,
    bellyFlash,
    lobeUnfurl,
    mouthGape,
    ramSpeedMps,
    buccalFlowLps,
    capturePct,
    clogPct: 0.0,
    stomachFill,
    bpm,
    depthM,
    closeUpBlend: ch3Env,
    ricochetLensAlpha,
    companionAlpha,
    cycloneBlend,
    cycTheta,
    phaseLabel,
  };
}

export function createMantaRicochetState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): MantaRicochetState {
  const k = computeMantaRicochetKinematics(0);
  return {
    kind: 'manta_ricochet',
    anchorX,
    elapsed: 0,
    duration: storyClockDuration('manta_ricochet', MANTA_DURATION_SEC),
    chapter: 0,
    completed: false,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    mantaX: k.mantaX,
    mantaY: k.mantaY,
    pitchRad: k.pitchRad,
    bellyFlash: k.bellyFlash,
    lobeUnfurl: k.lobeUnfurl,
    mouthGape: k.mouthGape,
    ramSpeedMps: k.ramSpeedMps,
    buccalFlowLps: k.buccalFlowLps,
    capturePct: k.capturePct,
    clogPct: 0.0,
    stomachFill: k.stomachFill,
    bpm: k.bpm,
    depthM: k.depthM,
    pressureAtm: 1 + k.depthM / 10,
    localTempC: 28.0,
    closeUpBlend: k.closeUpBlend,
    ricochetLensAlpha: k.ricochetLensAlpha,
    companionAlpha: k.companionAlpha,
    cycloneBlend: k.cycloneBlend,
    cycTheta: k.cycTheta,
    lobeUnfurlTriggered: false,
    barrelRollTriggered: false,
    ricochetLensTriggered: false,
    cycloneJoinedTriggered: false,
    phaseLabel: k.phaseLabel,
  };
}

/** 0..1 how visible the close-up is on an upright phone: what the player opened or shrank wins over the story. */
export function mantaLensShown(ep: Pick<MantaRicochetState, 'ricochetLensAlpha' | 'phonePanel' | 'lensShrunk'>): number {
  if (ep.phonePanel) return ep.phonePanel === 'lens' ? 1 : 0;
  return ep.lensShrunk ? 0 : ep.ricochetLensAlpha;
}

/** A tap on the numbers card (or the full card), or on the plankton icon (or the close-up). */
export function toggleMantaPanel(ep: MantaRicochetState, panel: 'card' | 'lens'): void {
  const open = panel === 'card' ? ep.phonePanel === 'card' : mantaLensShown(ep) >= 0.5;
  ep.phonePanel = open ? null : panel;
  if (panel === 'lens') ep.lensShrunk = open;
}

/** Shrinks what the player opened. Returns `false` when nothing was open. */
export function shrinkMantaPanel(ep: MantaRicochetState): boolean {
  if (!ep.phonePanel) return false;
  toggleMantaPanel(ep, ep.phonePanel);
  return true;
}

/** Chapter 3 opens the close-up by itself, over whatever was open; afterwards its icon stays. */
function stepMantaPhonePanels(ep: MantaRicochetState, nextLensAlpha: number, dt: number): void {
  if (ep.ricochetLensAlpha <= 0.02 && nextLensAlpha > 0.02) {
    ep.phonePanel = null;
    ep.lensShrunk = false;
  }
  if (nextLensAlpha > 0.5) ep.lensSeen = true;
  if (ep.lensSeen && mantaLensShown(ep) < 0.5) ep.lensIconSec = (ep.lensIconSec ?? 0) + Math.max(0, dt);
}

export interface MantaRicochetStepResult {
  chapterChanged: boolean;
  lobeUnfurlStarted: boolean;
  barrelRollStarted: boolean;
  ricochetLensOpened: boolean;
  cycloneJoined: boolean;
}

export function stepMantaRicochetEpisode(
  ep: MantaRicochetState,
  dt: number
): MantaRicochetStepResult {
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const storyT = getEpisodeStoryTime(ep);
  const k = computeMantaRicochetKinematics(storyT);

  ep.chapter = k.chapter;
  ep.mantaX = k.mantaX;
  ep.mantaY = k.mantaY;
  ep.pitchRad = k.pitchRad;
  ep.bellyFlash = k.bellyFlash;
  ep.lobeUnfurl = k.lobeUnfurl;
  ep.mouthGape = k.mouthGape;
  ep.ramSpeedMps = k.ramSpeedMps;
  ep.buccalFlowLps = k.buccalFlowLps;
  ep.capturePct = k.capturePct;
  ep.clogPct = 0.0;
  ep.stomachFill = k.stomachFill;
  ep.bpm = k.bpm;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + k.depthM / 10;
  ep.localTempC = 28.0;
  ep.closeUpBlend = k.closeUpBlend;
  stepMantaPhonePanels(ep, k.ricochetLensAlpha, dt);
  ep.ricochetLensAlpha = k.ricochetLensAlpha;
  ep.companionAlpha = k.companionAlpha;
  ep.cycloneBlend = k.cycloneBlend;
  ep.cycTheta = k.cycTheta;
  ep.phaseLabel = k.phaseLabel;
  ep.completed = ep.elapsed >= ep.duration;

  let lobeUnfurlStarted = false;
  if (!ep.lobeUnfurlTriggered && storyT >= 11.5) {
    ep.lobeUnfurlTriggered = true;
    lobeUnfurlStarted = true;
  }
  let barrelRollStarted = false;
  if (!ep.barrelRollTriggered && storyT >= 25.5) {
    ep.barrelRollTriggered = true;
    barrelRollStarted = true;
  }
  let ricochetLensOpened = false;
  if (!ep.ricochetLensTriggered && storyT >= 49.8) {
    ep.ricochetLensTriggered = true;
    ricochetLensOpened = true;
  }
  let cycloneJoined = false;
  if (!ep.cycloneJoinedTriggered && storyT >= 73.0) {
    ep.cycloneJoinedTriggered = true;
    cycloneJoined = true;
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    lobeUnfurlStarted,
    barrelRollStarted,
    ricochetLensOpened,
    cycloneJoined,
  };
}

export interface MantaActorScreenCoords {
  cx: number;
  cy: number;
  scale: number;
  mouthX: number;
  mouthY: number;
  lobesX: number;
  lobesY: number;
  wingX: number;
  wingY: number;
  stomachX: number;
  stomachY: number;
  planktonX: number;
  planktonY: number;
}

/** Projects hero Reef Manta Ray anatomy into screen pixel coordinates. */
export function computeMantaActorScreenCoords(
  ep: Pick<MantaRicochetState, 'mantaX' | 'mantaY' | 'pitchRad'>,
  w: number,
  h: number
): MantaActorScreenCoords {
  const safeW = Math.max(320, w);
  const safeH = Math.max(320, h);
  const scale = Math.min(safeW, safeH) / 480;
  const cx = safeW * ep.mantaX;
  const cy = safeH * ep.mantaY;
  const cos = Math.cos(ep.pitchRad);
  const sin = Math.sin(ep.pitchRad);
  const toScreen = (lx: number, ly: number) => ({
    x: cx + (lx * cos - ly * sin) * scale,
    y: cy + (lx * sin + ly * cos) * scale,
  });
  const mouth = toScreen(62, 0);
  const lobes = toScreen(88, -10);
  const wing = toScreen(-8, -56);
  const stomach = toScreen(-28, 2);
  return {
    cx,
    cy,
    scale,
    mouthX: mouth.x,
    mouthY: mouth.y,
    lobesX: lobes.x,
    lobesY: lobes.y,
    wingX: wing.x,
    wingY: wing.y,
    stomachX: stomach.x,
    stomachY: stomach.y,
    planktonX: safeW * 0.34,
    planktonY: safeH * 0.5,
  };
}
