import { isLandscapePhone, isUprightPhone } from '../render/hudLayout.js';
import { storyClockDuration, getEpisodeStoryTime } from './storyClock.js';
import type { HydrothermalState } from '../types.js';

/** Initializes a fresh 4-chapter Black Smokers & Yeti Crabs episode on the 2,400 m volcanic rift floor. */
export function createHydrothermalEpisodeState(
  anchorX: number,
  seafloorDepth = 2400
): HydrothermalState {
  return {
    kind: 'hydrothermal',
    elapsed: 0,
    duration: storyClockDuration('hydrothermal', 84),
    chapter: 0,
    completed: false,
    anchorX,
    seafloorDepth,
    chimneys: [
      { dx: -125, heightPx: 98, baseWidthPx: 44, tempC: 310, isPrimary: false },
      { dx: 0, heightPx: 148, baseWidthPx: 62, tempC: 380, isPrimary: true },
      { dx: 118, heightPx: 112, baseWidthPx: 48, tempC: 340, isPrimary: false },
    ],
    orificeTempC: 380,
    pressureAtm: Math.round(1 + seafloorDepth / 10),
    plumeHeightPx: 65,
    bacteriaIntensity: 0.25,
    localTempC: 1.1,
    lastChapterAnnounced: -1,
  };
}

/** Advances the Hydrothermal Vent episode by `dt` seconds, growing mineral plumes and Yeti Crab bacterial shimmer. */
export function stepHydrothermalEpisode(
  ep: HydrothermalState,
  dt: number
): { chapterChanged: boolean; justCompleted: boolean } {
  if (ep.completed) {
    return { chapterChanged: false, justCompleted: false };
  }

  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const t = getEpisodeStoryTime(ep);

  if (t < 16) {
    const f = t / 16;
    ep.chapter = 0;
    ep.plumeHeightPx = 65 + f * 85;
    ep.bacteriaIntensity = 0.25 + f * 0.2;
    ep.localTempC = Number((1.1 + f * 3.8).toFixed(1));
  } else if (t < 38) {
    const f = (t - 16) / 22;
    ep.chapter = 1;
    ep.plumeHeightPx = 150 + f * 65;
    ep.bacteriaIntensity = 0.45 + f * 0.25;
    // Highlights chimney throat peak before settling cleanly into Yeti Crab warm halo
    ep.localTempC = f < 0.65 ? Number((140 + f * 360).toFixed(0)) : 380;
  } else if (t < 64) {
    const f = (t - 38) / 26;
    ep.chapter = 2;
    ep.plumeHeightPx = 215;
    ep.bacteriaIntensity = 0.7 + f * 0.3;
    ep.localTempC = Number((22 - Math.sin(f * Math.PI) * 4.5).toFixed(1));
  } else {
    const f = Math.min(1, (t - 64) / 20);
    ep.chapter = 3;
    ep.plumeHeightPx = 215;
    ep.bacteriaIntensity = 1.0;
    ep.localTempC = Number((18 - f * 12).toFixed(1));
    if (ep.elapsed >= ep.duration) {
      ep.completed = true;
    }
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    justCompleted: ep.completed,
  };
}

/** How much wider and higher than their base size the vents are drawn. All three are always in view. */
export function ventScale(w: number, h: number): { sx: number; sy: number } {
  if (isLandscapePhone(w, h)) return { sx: 1.15, sy: 1.15 };
  if (isUprightPhone(w, h)) return { sx: Math.min(1.5, (w - 24) / 312), sy: 1.75 };
  return { sx: 1.5, sy: w < h ? 1.9 : 1.5 };
}

/** Where each yeti crab holds on: which vent, which flank, how far up (0 foot, 1 top). */
const YETI_CRAB_PERCHES = [
  { vent: 0, side: -1, up: 0.14 },
  { vent: 0, side: 1, up: 0.5 },
  { vent: 1, side: -1, up: 0.62 },
  { vent: 1, side: 1, up: 0.36 },
  { vent: 2, side: 1, up: 0.2 },
] as const;

/** Pixel offset of yeti crab `index` from the foot of the middle vent. It creeps up and down its flank. */
export function yetiCrabPerch(
  ep: Pick<HydrothermalState, 'chimneys'>,
  index: number,
  time: number,
  scale: { sx: number; sy: number }
): { dx: number; upPx: number; side: 1 | -1 } {
  const p = YETI_CRAB_PERCHES[index % YETI_CRAB_PERCHES.length]!;
  const vent = ep.chimneys[p.vent]!;
  const up = p.up + Math.sin(time * 0.22 + index * 1.7) * 0.05;
  // Half width of the drawn vent at this height: wide foot, a bend near the middle, narrow top.
  const half = up < 0.54 ? 1.04 - (up / 0.54) * 0.27 : 0.77 - ((up - 0.54) / 0.46) * 0.35;
  return {
    dx: (vent.dx + p.side * half * vent.baseWidthPx * 0.5) * scale.sx,
    upPx: up * vent.heightPx * scale.sy,
    side: p.side,
  };
}
