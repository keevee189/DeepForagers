import type { EpisodeState, RareEpisodeId } from '../types.js';

/**
 * Narration-fitted "story clocks". Episodes are storyboarded with fixed beat times, but some chapters' voiceover
 * runs longer than the chapter. Rather than freezing at a chapter boundary while the narrator finishes
 * (`clampEpisodeDtForNarration`), each such episode maps real `elapsed` onto its storyboard time piecewise
 * linearly between knots (chapter starts + end), stretching only the chapters that need it. Every beat constant,
 * spotlight `minElapsedSec` and renderer story check stays on the story clock; `duration` and
 * `chapterBoundariesSec` are real seconds.
 */
export interface EpisodeStoryClock {
  /** Real seconds: 0, chapter starts, duration (strictly increasing). */
  elapsedKnots: readonly number[];
  /** Matching storyboard seconds (strictly increasing). */
  storyKnots: readonly number[];
}

function mapKnots(from: readonly number[], to: readonly number[], x: number): number {
  const n = from.length - 1;
  const v = Math.max(from[0]!, Math.min(from[n]!, x));
  let c = 0;
  while (c < n - 1 && v >= from[c + 1]!) c++;
  return to[c]! + ((v - from[c]!) * (to[c + 1]! - to[c]!)) / (from[c + 1]! - from[c]!);
}

/** Real elapsed seconds → storyboard seconds (monotonic and exact at the knots). */
export function episodeStoryTime(clock: EpisodeStoryClock, elapsed: number): number {
  return mapKnots(clock.elapsedKnots, clock.storyKnots, elapsed);
}

/** Inverse of `episodeStoryTime`: the real elapsed second at which a storyboard beat plays. */
export function episodeElapsedForStory(clock: EpisodeStoryClock, storySec: number): number {
  return mapKnots(clock.storyKnots, clock.elapsedKnots, storySec);
}

/**
 * Chapter stretches (real chapter length ≥ narration clip + ~1.5 s, checked by tests/narration.test.ts):
 *   - Swordfish: 24/24/24/24 → 30/28/24/26 s (storyboard 96 s + a 2 s longer final cruise)
 *   - Barreleye: Ch 1 24 → 26 s, Ch 3 24 → 27 s, Ch 4 24 s → 101 s
 *   - Bubble Net: Ch 4 Baleen Filter 16 → 20 s → 94 s
 *   - Orca Wave-Wash: Ch 1 Pack-Ice Scout 16 → 19 s → 115 s
 *   - Marine Iguana: 24/24/24/24 → 25/26/25/26 s (Ch 4 overran; the others had < 1.5 s spare) → 102 s
 */
export const EPISODE_STORY_CLOCKS: Partial<Record<RareEpisodeId, EpisodeStoryClock>> = {
  hydrothermal: { elapsedKnots: [0, 19, 41, 67, 87], storyKnots: [0, 16, 38, 64, 84] },
  blue_whale_gulp: { elapsedKnots: [0, 24, 49, 75, 101], storyKnots: [0, 22, 44, 70, 96] },
  swordfish_bullet_time: { elapsedKnots: [0, 30, 58, 82, 108], storyKnots: [0, 24, 48, 72, 98] },
  barreleye_thief: { elapsedKnots: [0, 26, 50, 77, 101], storyKnots: [0, 24, 48, 72, 96] },
  bubble_net: { elapsedKnots: [0, 22, 50, 74, 94], storyKnots: [0, 22, 50, 74, 90] },
  orca_wave_wash: { elapsedKnots: [0, 19, 51, 91, 115], storyKnots: [0, 16, 48, 88, 112] },
  iguana_cold_dive: { elapsedKnots: [0, 25, 51, 76, 102], storyKnots: [0, 24, 48, 72, 96] },
  gannet_plunge_dive: { elapsedKnots: [0, 28, 56, 82, 106], storyKnots: [0, 24, 48, 72, 96] },
  cuttlefish_hypnosis: { elapsedKnots: [0, 32, 61, 90, 116], storyKnots: [0, 24, 48, 72, 96] },
  mantis_shrimp_strike: { elapsedKnots: [0, 33, 63, 96, 126], storyKnots: [0, 24, 48, 72, 96] },
  manta_ricochet: { elapsedKnots: [0, 31, 62, 95, 129], storyKnots: [0, 24, 48, 72, 96] },
  electric_ray_battery: { elapsedKnots: [0, 32, 66, 100, 132], storyKnots: [0, 24, 48, 72, 96] },
  hammerhead_breath_hold: { elapsedKnots: [0, 30, 59, 87, 116], storyKnots: [0, 24, 48, 72, 96] },
  humboldt_squid_double_life: { elapsedKnots: [0, 32, 58, 94, 133], storyKnots: [0, 24, 48, 72, 96] },
  coral_spawning: { elapsedKnots: [0, 28, 56, 90, 122], storyKnots: [0, 28, 56, 90, 122] },
  dolphin_mud_ring: { elapsedKnots: [0, 40, 80, 118, 156], storyKnots: [0, 40, 80, 118, 156] },
};

/** Real duration (s) of a story-clocked episode: the last real knot. */
export function storyClockDuration(kind: RareEpisodeId, fallback: number): number {
  const k = EPISODE_STORY_CLOCKS[kind]?.elapsedKnots;
  return k ? k[k.length - 1]! : fallback;
}

/** Storyboard time for an episode at real `elapsed` (identity for episodes without a story clock). */
export function getEpisodeStoryTime(ep: Pick<EpisodeState, 'kind' | 'elapsed'>): number {
  const clock = EPISODE_STORY_CLOCKS[ep.kind];
  return clock ? episodeStoryTime(clock, ep.elapsed) : ep.elapsed;
}
