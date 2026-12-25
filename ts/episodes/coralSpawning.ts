import { isLandscapePhone, landscapePhoneRightCardY, topRightOnUprightPhone } from '../render/hudLayout.js';
import { storyClockDuration, getEpisodeStoryTime } from './storyClock.js';
import type { CoralSpawningState } from '../types.js';

// ============================================================================
// Episode 23: Great Barrier Reef Mass Coral Spawning — "The Inverted Lunar Snowstorm"
// ============================================================================

export const CORAL_SPAWNING_DURATION_SEC = 122;
export const CORAL_ERUPT_SEC = 58.0;

function csClamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function csLerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function csSmoothstep(a: number, b: number, x: number): number {
  const t = csClamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

export interface CoralSpawningStateEval {
  chapter: 0 | 1 | 2 | 3;
  depthM: number;
  moonGlow: number;
  polypExtend: number;
  bundleSet: number;
  spawnSnow: number;
  fishSweep: number;
  surfaceSlick: number;
  planulaSettle: number;
  newPolypBud: number;
  lunarCueBadgeAlpha: number;
  bundlesSetBadgeAlpha: number;
  upwardSnowBadgeAlpha: number;
  newReefBadgeAlpha: number;
  timeLapseAlpha: number;
  phaseLabel: string;
}

/**
 * Pure C^0 state evaluator for Episode 23 at story-clock time `storyT` (0..122 s).
 * Chapters: Ch 0 [0..28), Ch 1 [28..56), Ch 2 [56..90), Ch 3 [90..122].
 */
export function evaluateCoralSpawningState(storyT: number): CoralSpawningStateEval {
  const t = csClamp(storyT, 0, CORAL_SPAWNING_DURATION_SEC);
  const chapter: 0 | 1 | 2 | 3 = t < 28 ? 0 : t < 56 ? 1 : t < 90 ? 2 : 3;

  const moonGlow = csSmoothstep(0.5, 9.0, t);
  const polypExtend = csLerp(0.18, 1.0, csSmoothstep(2.0, 14.0, t));
  const bundleSet =
    csSmoothstep(28.0, 44.0, t) * (1 - 0.85 * csSmoothstep(57.0, 68.0, t));
  const spawnSnow =
    csSmoothstep(56.5, 65.0, t) * (1 - 0.88 * csSmoothstep(92.0, 102.0, t));
  const fishSweep =
    csSmoothstep(68.0, 74.0, t) * (1 - csSmoothstep(84.0, 89.5, t));
  const surfaceSlick =
    csSmoothstep(88.0, 96.0, t) * (1 - 0.6 * csSmoothstep(106.0, 118.0, t));
  const timeLapseAlpha = csSmoothstep(98.0, 102.0, t);
  const planulaSettle = csSmoothstep(100.0, 113.0, t);
  const newPolypBud = csSmoothstep(112.0, 120.0, t);

  // Depth telemetry (0–12 m shallow reef): follows camera focus smoothly across chapters.
  let depthM = 8;
  if (t < 28) {
    depthM = csLerp(8, 7.5, csSmoothstep(0, 28, t));
  } else if (t < 56) {
    depthM = csLerp(7.5, 7, csSmoothstep(28, 56, t));
  } else if (t < 90) {
    depthM = csLerp(7, 2, csSmoothstep(58, 88, t));
  } else if (t < 103) {
    depthM = csLerp(2, 1, csSmoothstep(90, 98, t));
  } else {
    depthM = csLerp(1, 6, csSmoothstep(103, 115, t));
  }

  // Tier 3 transient story-beat badges (< 3.5 s each)
  const lunarCueBadgeAlpha = csSmoothstep(2.0, 2.5, t) * (1 - csSmoothstep(4.8, 5.4, t));
  const bundlesSetBadgeAlpha = csSmoothstep(30.0, 30.5, t) * (1 - csSmoothstep(32.8, 33.4, t));
  const upwardSnowBadgeAlpha = csSmoothstep(58.0, 58.5, t) * (1 - csSmoothstep(60.8, 61.4, t));
  const newReefBadgeAlpha = csSmoothstep(113.0, 113.5, t) * (1 - csSmoothstep(115.8, 116.4, t));

  const phaseLabel =
    chapter === 0
      ? 'Lunar Cue • 475 nm'
      : chapter === 1
        ? 'Setting • ~15–30 min'
        : chapter === 2
          ? 'Upward Snow • ~0.5 cm/s'
          : planulaSettle > 0.35
            ? 'Planula Settlement'
            : 'Surface Pink Slick';

  return {
    chapter,
    depthM,
    moonGlow,
    polypExtend,
    bundleSet,
    spawnSnow,
    fishSweep,
    surfaceSlick,
    planulaSettle,
    newPolypBud,
    lunarCueBadgeAlpha,
    bundlesSetBadgeAlpha,
    upwardSnowBadgeAlpha,
    newReefBadgeAlpha,
    timeLapseAlpha,
    phaseLabel,
  };
}

export interface CoralSpawningRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Pure Tier 4 card rect for Episode 23 (`Lunar & Spawn`, 136 px on desktop), shared by
 * rendering, `layoutXrayOrganPills` exclusions, and spotlight clearance.
 */
export function coralSpawningCardRect(w: number, h: number): CoralSpawningRect {
  if (isLandscapePhone(w, h)) {
    const cw = 116;
    const ch = 132;
    return { x: w - cw - 12, y: landscapePhoneRightCardY(h, ch), w: cw, h: ch };
  }
  const mob = w < 700;
  const cw = mob ? 104 : 136;
  return topRightOnUprightPhone({ x: w - cw - (mob ? 12 : 16), y: mob ? 116 : 264, w: cw, h: mob ? 128 : 146 }, w, h);
}

export interface CoralSpawningActorScreenCoords {
  mob: boolean;
  waterlineY: number;
  moonX: number;
  moonY: number;
  colonyX: number;
  colonyY: number;
  colonyRx: number;
  colonyRy: number;
  polypX: number;
  polypY: number;
  bundleX: number;
  bundleY: number;
  fishX: number;
  fishY: number;
  slickX: number;
  slickY: number;
  planulaX: number;
  planulaY: number;
  basalPlateX: number;
  basalPlateY: number;
}

/**
 * Pure screen-space layout for Episode 23 (shared by renderer, hit-testing, spotlights, and tests).
 */
export function computeCoralSpawningActorScreenCoords(
  ep: Pick<CoralSpawningState, 'chapter' | 'spawnSnow' | 'fishSweep' | 'planulaSettle'>,
  w: number,
  h: number
): CoralSpawningActorScreenCoords {
  const W = Math.max(320, w);
  const H = Math.max(320, h);
  const mob = W < 640;
  const card = coralSpawningCardRect(W, H);
  const topInset = 104;
  const landscape = isLandscapePhone(W, H);
  // Upright phones: the scene starts below the small side card and ends just above the Story Panel.
  const upright = W <= 640 && H > 500;
  // Upright tablets (e.g. 768×1024): drop the reef closer to the Story Panel instead of keeping the 380 px band.
  const uprightTablet = !upright && !landscape && W <= 768 && H > W;
  const bottomInset = landscape ? 26 : upright ? 120 : uprightTablet ? 162 : W > 768 ? 190 : 380;
  const bandBot = Math.max(topInset + 140, H - bottomInset);

  const waterlineY = Math.round(
    landscape ? 96 : upright ? Math.max(186, H * 0.26) : topInset + (bandBot - topInset) * 0.14
  );
  const moonX = Math.round(W * (mob ? 0.54 : 0.62));
  const moonY = Math.round(Math.max(54, waterlineY - 48));

  const colonyX = Math.round(mob ? W * 0.42 : Math.min(W * 0.46, card.x - 180));
  const colonyY = Math.round(bandBot - (mob ? 34 : 44));
  const colonyRx = Math.round(Math.min(W * 0.34, mob ? 135 : 220));
  const colonyRy = Math.round(mob || landscape ? 66 : 92);

  // Hero close-up polyp perched on the upper-center staghorn tip
  const polypX = colonyX + Math.round(colonyRx * 0.14);
  const polypY = colonyY - Math.round(colonyRy * 0.86);

  // Featured rising egg-sperm bundle (moves up cleanly in Ch 3)
  const bundleX = polypX - Math.round(colonyRx * 0.16);
  const bundleY = Math.round(
    csLerp(polypY - 12, waterlineY + (polypY - waterlineY) * 0.36, ep.spawnSnow)
  );

  // Nocturnal reef fish (cardinalfish) darting in during Ch 3
  const fishX = Math.round(
    csLerp(card.x - 42, colonyX + colonyRx * 0.55, ep.fishSweep)
  );
  const fishY = Math.round(csLerp(polypY - 38, waterlineY + 62, 0.45));

  // Surface pink slick (Ch 4)
  const slickX = colonyX;
  const slickY = waterlineY + 6;

  // Settling ciliated planula larva (Ch 4)
  const basalPlateX = Math.round(colonyX + colonyRx * 0.52);
  const basalPlateY = Math.round(bandBot - 16);
  const planulaX = Math.round(csLerp(colonyX + colonyRx * 0.28, basalPlateX, ep.planulaSettle));
  const planulaY = Math.round(
    csLerp(waterlineY + 26, basalPlateY - 14, ep.planulaSettle)
  );

  return {
    mob,
    waterlineY,
    moonX,
    moonY,
    colonyX,
    colonyY,
    colonyRx,
    colonyRy,
    polypX,
    polypY,
    bundleX,
    bundleY,
    fishX,
    fishY,
    slickX,
    slickY,
    planulaX,
    planulaY,
    basalPlateX,
    basalPlateY,
  };
}

function applyCoralSpawningEval(ep: CoralSpawningState, k: CoralSpawningStateEval): void {
  ep.chapter = k.chapter;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + k.depthM / 10;
  ep.moonGlow = k.moonGlow;
  ep.polypExtend = k.polypExtend;
  ep.bundleSet = k.bundleSet;
  ep.spawnSnow = k.spawnSnow;
  ep.fishSweep = k.fishSweep;
  ep.surfaceSlick = k.surfaceSlick;
  ep.planulaSettle = k.planulaSettle;
  ep.newPolypBud = k.newPolypBud;
  ep.lunarCueBadgeAlpha = k.lunarCueBadgeAlpha;
  ep.bundlesSetBadgeAlpha = k.bundlesSetBadgeAlpha;
  ep.upwardSnowBadgeAlpha = k.upwardSnowBadgeAlpha;
  ep.newReefBadgeAlpha = k.newReefBadgeAlpha;
  ep.timeLapseAlpha = k.timeLapseAlpha;
  ep.phaseLabel = k.phaseLabel;
}

export function createCoralSpawningState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): CoralSpawningState {
  const ep: CoralSpawningState = {
    kind: 'coral_spawning',
    elapsed: 0,
    duration: storyClockDuration('coral_spawning', CORAL_SPAWNING_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    depthM: 8,
    pressureAtm: 1.8,
    localTempC: 27,
    moonGlow: 0,
    polypExtend: 0.18,
    bundleSet: 0,
    spawnSnow: 0,
    fishSweep: 0,
    surfaceSlick: 0,
    planulaSettle: 0,
    newPolypBud: 0,
    lunarCueBadgeAlpha: 0,
    bundlesSetBadgeAlpha: 0,
    upwardSnowBadgeAlpha: 0,
    newReefBadgeAlpha: 0,
    timeLapseAlpha: 0,
    polypPhase: 0,
    eruptTriggered: false,
    phaseLabel: '',
  };
  applyCoralSpawningEval(ep, evaluateCoralSpawningState(0));
  return ep;
}

export interface CoralSpawningStepResult {
  chapterChanged: boolean;
  eruptFired: boolean;
}

export function stepCoralSpawningEpisode(
  ep: CoralSpawningState,
  dt: number
): CoralSpawningStepResult {
  const prevChapter = ep.chapter;
  const step = Math.max(0, dt);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + step);
  const storyT = getEpisodeStoryTime(ep);
  applyCoralSpawningEval(ep, evaluateCoralSpawningState(storyT));
  ep.polypPhase += step * 1.4;
  ep.completed = ep.elapsed >= ep.duration;
  let eruptFired = false;
  if (!ep.eruptTriggered && storyT >= CORAL_ERUPT_SEC) {
    ep.eruptTriggered = true;
    eruptFired = true;
  }
  return { chapterChanged: ep.chapter !== prevChapter, eruptFired };
}
