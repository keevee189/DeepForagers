import { lowFloorStripPx } from '../render/hudLayout.js';
import type { BrinicleState } from '../types.js';

// ==================== EPISODE STATE FACTORIES & STEPPERS ====================

/** Initializes a fresh 4-chapter Antarctic Brinicle episode anchored at `anchorX` above `shelfDepth` (m). */
export function createBrinicleEpisodeState(anchorX: number, shelfDepth = 85): BrinicleState {
  return {
    kind: 'brinicle',
    elapsed: 0,
    duration: 82,
    chapter: 0,
    completed: false,
    anchorX,
    ceilingDepth: 3,
    shelfDepth,
    brineSalinityPsu: 34,
    brineTempC: -1.9,
    tipDepth: 3,
    chimneyRadiusPx: 8,
    touchedDown: false,
    webRadiusPx: 0,
    localTempC: -1.9,
    lastChapterAnnounced: -1,
  };
}

/** Advances the Antarctic Brinicle episode by `dt` seconds, updating brine salinity, chimney tip depth, and frost web. */
export function stepBrinicleEpisode(
  ep: BrinicleState,
  dt: number
): { chapterChanged: boolean; touchedDownNow: boolean; justCompleted: boolean } {
  if (ep.completed) {
    return { chapterChanged: false, touchedDownNow: false, justCompleted: false };
  }

  const prevChapter = ep.chapter;
  const prevTouched = ep.touchedDown;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const t = ep.elapsed;

  if (t < 18) {
    const f = t / 18;
    ep.chapter = 0;
    ep.brineSalinityPsu = Number((34 + f * 81).toFixed(1)); // 34 -> 115 PSU
    ep.brineTempC = Number((-1.9 - f * 4.3).toFixed(1)); // -1.9 -> -6.2°C
    ep.tipDepth = 3 + f * 13;
    ep.chimneyRadiusPx = 8 + f * 3;
    ep.localTempC = Number((-1.9 - f * 4.3).toFixed(1));
  } else if (t < 44) {
    const f = (t - 18) / 26;
    ep.chapter = 1;
    ep.brineSalinityPsu = 115;
    ep.brineTempC = -6.2;
    ep.tipDepth = 16 + f * (ep.shelfDepth - 16);
    ep.chimneyRadiusPx = 11 + f * 11;
    ep.localTempC = -6.2;
  } else if (t < 62) {
    const f = (t - 44) / 18;
    ep.chapter = 2;
    ep.brineSalinityPsu = 115;
    ep.brineTempC = -6.2;
    ep.tipDepth = ep.shelfDepth;
    ep.chimneyRadiusPx = 22 + Math.sin(f * Math.PI * 0.5) * 2;
    ep.touchedDown = true;
    ep.webRadiusPx = f * 265;
    ep.localTempC = -5.6;
  } else {
    const f = Math.min(1, (t - 62) / 20);
    ep.chapter = 3;
    ep.brineSalinityPsu = 115;
    ep.brineTempC = -6.2;
    ep.tipDepth = ep.shelfDepth;
    ep.chimneyRadiusPx = 24;
    ep.touchedDown = true;
    ep.webRadiusPx = 265 + f * 25;
    ep.localTempC = Number((-5.6 + f * 3.7).toFixed(1));
    if (ep.elapsed >= ep.duration) {
      ep.completed = true;
    }
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    touchedDownNow: !prevTouched && ep.touchedDown,
    justCompleted: ep.completed,
  };
}

/** Depths and place of the ice above the shelf. The ice stays put on every screen; only the floor follows the screen. */
const BRINICLE_CEILING_M = 3;
const BRINICLE_SHELF_M = 85;
const BRINICLE_CEILING_ABOVE_CENTRE_PX = 157.5;

/** Camera for this story: more pixels per meter on high screens, so that ice and floor both keep their place. */
export function brinicleView(w: number, h: number): { pxPerMeter: number; cameraDepth: number } {
  const ceilingY = h * 0.44 - BRINICLE_CEILING_ABOVE_CENTRE_PX;
  const pxPerMeter = Math.max(1, (h - lowFloorStripPx(w, h) - ceilingY) / (BRINICLE_SHELF_M - BRINICLE_CEILING_M));
  return { pxPerMeter, cameraDepth: BRINICLE_CEILING_M + BRINICLE_CEILING_ABOVE_CENTRE_PX / pxPerMeter };
}
