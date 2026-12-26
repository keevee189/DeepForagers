import { isLandscapePhone, isUprightPhone } from '../render/hudLayout.js';
import { gnSmoothstep } from './shared.js';
import type { WhaleFallState } from '../types.js';

/** Initializes a fresh 4-chapter Abyssal Whale Fall episode starting at the surface pod vigil (`6 m`) above `seafloorDepth` (m). */
export function createWhaleFallEpisodeState(
  anchorX: number,
  seafloorDepth = 2200
): WhaleFallState {
  return {
    kind: 'whalefall',
    elapsed: 0,
    duration: 96,
    chapter: 0,
    completed: false,
    anchorX,
    seafloorDepth,
    carcassDepth: 6,
    podSeparation: 0,
    breathSpoutProgress: 0,
    fleshAlpha: 1,
    skeletonAlpha: 0,
    osedaxBloom: 0,
    sulfideMatGlow: 0,
    scentPlumeStrength: 0,
    biomassRemainingPct: 100,
    timeLapseLabel: 'Day 1 • Surface Vigil',
    localTempC: -1.3,
    lastChapterAnnounced: -1,
  };
}

/**
 * Advances the 4-chapter (~96 s) Abyssal Whale Fall living time-lapse:
 * - Ch 0 (0..24s): Surface epimeletic pod vigil -> tender farewell -> serene descent to 2,200 m
 * - Ch 1 (24..48s): Weeks 1–6 Mobile Scavenger Stage (scent plume, sharks, hagfish, rattails, isopods)
 * - Ch 2 (48..72s): Months 2–12 Enrichment Opportunist Stage (clean skeleton + crimson Osedax plumes)
 * - Ch 3 (72..96s): Years 2–5+ Sulfophilic Reef Stage (hydrogen sulfide bacterial mats + abyssal reef)
 */
export function stepWhaleFallEpisode(
  ep: WhaleFallState,
  dt: number
): { chapterChanged: boolean; settledNow: boolean; justCompleted: boolean } {
  if (ep.completed) {
    return { chapterChanged: false, settledNow: false, justCompleted: false };
  }

  const prevChapter = ep.chapter;
  const wasSettled = ep.carcassDepth >= ep.seafloorDepth - 1;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const t = ep.elapsed;

  if (t < 24) {
    ep.chapter = 0;
    if (t < 11) {
      // Epimeletic pod care near the surface: propping up for a final misty breath
      const f = t / 11;
      ep.carcassDepth = 6 - Math.sin(f * Math.PI) * 3.2;
      ep.podSeparation = Math.max(0, (f - 0.65) / 0.35) * 0.25;
      ep.breathSpoutProgress = f > 0.22 && f < 0.72 ? Math.sin(((f - 0.22) / 0.5) * Math.PI) : 0;
      ep.timeLapseLabel = 'Day 1 • Surface Vigil';
      ep.localTempC = -1.3;
    } else {
      // Pod parts gently; elder whale glides peacefully down to the 2,200 m abyssal plain
      const f = (t - 11) / 13;
      const eased = f * f * (3 - 2 * f);
      ep.carcassDepth = 6 + eased * (ep.seafloorDepth - 6);
      ep.podSeparation = Math.min(1, 0.25 + f * 1.15);
      ep.breathSpoutProgress = 0;
      ep.timeLapseLabel = f < 0.85 ? 'Day 1 • Sinking to Abyss' : 'Day 1 • Abyssal Settlement';
      ep.localTempC = Number((-1.3 + eased * 2.4).toFixed(1));
    }
    ep.fleshAlpha = 1;
    ep.skeletonAlpha = 0;
    ep.osedaxBloom = 0;
    ep.sulfideMatGlow = 0;
    ep.scentPlumeStrength = t > 21 ? (t - 21) / 3 : 0;
    ep.biomassRemainingPct = 100;
  } else if (t < 48) {
    // Chapter 1: Mobile Scavenger Stage (Weeks 1–6)
    const f = (t - 24) / 24;
    ep.chapter = 1;
    ep.carcassDepth = ep.seafloorDepth;
    ep.podSeparation = 1;
    ep.breathSpoutProgress = 0;
    ep.fleshAlpha = Number((1 - f * 0.68).toFixed(3));
    ep.skeletonAlpha = Number((f * 0.78).toFixed(3));
    ep.osedaxBloom = 0;
    ep.sulfideMatGlow = 0;
    ep.scentPlumeStrength = Number((0.85 + Math.sin(f * Math.PI) * 0.15).toFixed(3));
    ep.biomassRemainingPct = Math.round(100 - f * 58);
    const week = Math.max(1, Math.min(6, Math.round(1 + f * 5)));
    ep.timeLapseLabel = `Week ${week} • Mobile Scavengers`;
    ep.localTempC = 1.1;
  } else if (t < 72) {
    // Chapter 2: Enrichment Opportunist Stage (Months 2–12)
    const f = (t - 48) / 24;
    ep.chapter = 2;
    ep.carcassDepth = ep.seafloorDepth;
    ep.podSeparation = 1;
    ep.fleshAlpha = Number(Math.max(0, 0.32 * (1 - f * 1.4)).toFixed(3));
    ep.skeletonAlpha = Number(Math.min(1, 0.78 + f * 0.22).toFixed(3));
    ep.osedaxBloom = Number(Math.min(1, f * 1.15).toFixed(3));
    ep.sulfideMatGlow = Number((Math.max(0, f - 0.55) / 0.45 * 0.25).toFixed(3));
    ep.scentPlumeStrength = Number((0.65 - f * 0.3).toFixed(3));
    ep.biomassRemainingPct = Math.round(42 - f * 16);
    const month = Math.max(2, Math.min(12, Math.round(2 + f * 10)));
    ep.timeLapseLabel = `Month ${month} • Osedax Bone-Eaters`;
    ep.localTempC = 1.1;
  } else {
    // Chapter 3: Sulfophilic Reef Stage (Years 2–5+)
    const f = Math.min(1, (t - 72) / 24);
    ep.chapter = 3;
    ep.carcassDepth = ep.seafloorDepth;
    ep.podSeparation = 1;
    ep.fleshAlpha = 0;
    ep.skeletonAlpha = 1;
    ep.osedaxBloom = Number((1 - f * 0.22).toFixed(3));
    ep.sulfideMatGlow = Number((0.25 + f * 0.75).toFixed(3));
    ep.scentPlumeStrength = Number((0.35 - f * 0.15).toFixed(3));
    ep.biomassRemainingPct = Math.round(26 - f * 8);
    const year = Math.max(2, Math.min(5, Math.round(2 + f * 3)));
    ep.timeLapseLabel = year >= 5 ? 'Year 5+ • Sulfophilic Reef' : `Year ${year} • Sulfophilic Reef`;
    ep.localTempC = 1.1;
    if (ep.elapsed >= ep.duration) {
      ep.completed = true;
    }
  }

  const settledNow = !wasSettled && ep.carcassDepth >= ep.seafloorDepth - 1;
  return {
    chapterChanged: ep.chapter !== prevChapter,
    settledNow,
    justCompleted: ep.completed,
  };
}

/** Fluke to snout of the carcass at size 1, with a little air. */
const WHALE_SPAN_PX = 288;

/** Size of the whale at rest on the seafloor: as big as the screen allows, and always whole in view. */
export function whaleFallRestScale(w: number, h: number): number {
  if (isLandscapePhone(w, h)) return 1.3;
  if (isUprightPhone(w, h)) return Math.max(1, Math.min(1.46, (w - 48) / WHALE_SPAN_PX));
  return Math.min(2, w / 440);
}

/** Size of the whale right now: life-size among its pod at the surface, growing on the way down, so nothing jumps on landing. */
export function whaleFallScale(ep: Pick<WhaleFallState, 'chapter' | 'carcassDepth' | 'seafloorDepth'>, w: number, h: number): number {
  const rest = whaleFallRestScale(w, h);
  if (ep.chapter > 0) return rest;
  return 1 + (rest - 1) * gnSmoothstep(200, ep.seafloorDepth - 200, ep.carcassDepth);
}
