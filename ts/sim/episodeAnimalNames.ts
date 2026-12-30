/**
 * @fileoverview Fixed per-story animal highlight name lists and pure timing/screen rules.
 * Replaces automatic encounter names in stories that declare a list (Vertical Migration first).
 */

import { ANIMAL_NAME_SPOTLIGHT_GAP_SEC, depthToScreenY } from '../data.js';
import { isLandscapePhone, isUprightPhone } from '../render/hudLayout.js';
import { projectCreature25d } from '../render/sceneMath.js';
import { isAnimalCenterOnScreen } from './animalNames.js';
import type { AnimalNameHighlight, RareEpisodeId, SimulationState } from '../types.js';

export { ANIMAL_NAME_SPOTLIGHT_GAP_SEC };

export type EpisodeAnimalNamePhoneMode = 'yes' | 'upright' | 'no';

export interface EpisodeAnimalNameBeat {
  readonly key: string;
  readonly episode: RareEpisodeId;
  readonly text: string;
  readonly color: string;
  readonly earliestSec: number;
  readonly latestSec: number;
  readonly phones: EpisodeAnimalNamePhoneMode;
  readonly target:
    | { readonly kind: 'creature'; readonly creatureId: string }
    | { readonly kind: 'story'; readonly key: string; readonly radiusPx: number };
}

/** Synthetic negative UID base so story-drawn animals never collide with real creature UIDs. */
const STORY_TARGET_UID_BASE = -1000;

/**
 * Curated animal-name lists per story, keyed by seconds of `ep.elapsed`.
 * Plain names replace dive shorthand so viewers know which animal is highlighted.
 */
export const EPISODE_ANIMAL_NAME_BEATS: readonly EpisodeAnimalNameBeat[] = [
  // Vertical Migration (dvm)
  {
    key: 'dvm_lanternfish',
    episode: 'dvm',
    text: 'Lanternfish',
    color: '#38e8ff',
    earliestSec: 18.1,
    latestSec: 18.5,
    phones: 'yes',
    target: { kind: 'creature', creatureId: 'lanternfish' },
  },
  {
    key: 'dvm_sleeping_sperm_whale',
    episode: 'dvm',
    text: 'Sleeping sperm whale',
    color: '#c4b5fd',
    earliestSec: 41.2,
    latestSec: 41.7,
    phones: 'upright',
    target: { kind: 'story', key: 'sperm_whale_deep', radiusPx: 44 },
  },
  {
    key: 'dvm_sleeping_penguins',
    episode: 'dvm',
    text: 'Sleeping penguins',
    color: '#74f2ff',
    earliestSec: 47.7,
    latestSec: 48.2,
    phones: 'no',
    target: { kind: 'story', key: 'penguins', radiusPx: 40 },
  },
  {
    key: 'dvm_sleeping_leopard_seal',
    episode: 'dvm',
    text: 'Sleeping leopard seal',
    color: '#ffd166',
    earliestSec: 63.6,
    latestSec: 68.0,
    phones: 'no',
    target: { kind: 'story', key: 'leopard_seal', radiusPx: 44 },
  },
  {
    key: 'dvm_sleeping_orca',
    episode: 'dvm',
    text: 'Sleeping orca',
    color: '#93c5fd',
    earliestSec: 70.1,
    latestSec: 74.5,
    phones: 'no',
    target: { kind: 'story', key: 'orca', radiusPx: 46 },
  },
];

const EPISODES_WITH_LIST: ReadonlySet<RareEpisodeId> = new Set(
  EPISODE_ANIMAL_NAME_BEATS.map((b) => b.episode)
);

/** True when `episodeId` declares a fixed animal-name list (disabling automatic encounter names). */
export function hasEpisodeAnimalNameList(episodeId: RareEpisodeId | null | undefined): boolean {
  return episodeId !== null && episodeId !== undefined && EPISODES_WITH_LIST.has(episodeId);
}

/** True when a story animal-name beat is allowed on the current viewport size. */
export function isEpisodeAnimalNameAllowedOnScreen(
  beat: Pick<EpisodeAnimalNameBeat, 'phones'>,
  viewportW: number,
  viewportH: number
): boolean {
  if (beat.phones === 'yes') return true;
  if (beat.phones === 'upright') return !isLandscapePhone(viewportW, viewportH);
  return !isUprightPhone(viewportW, viewportH) && !isLandscapePhone(viewportW, viewportH);
}

/**
 * Advances fixed story animal names for `state.episode`:
 * - drops inactive entries whose time window has passed,
 * - queues beats whose `[earliestSec, latestSec]` window is open on this screen size.
 */
export function stepEpisodeAnimalNames(
  state: SimulationState,
  viewportW: number,
  viewportH: number
): void {
  const ep = state.episode;
  if (!ep || !hasEpisodeAnimalNameList(ep.kind)) return;

  const list = (state.animalNames ??= []);
  const shown = (state.highlightedSpecies ??= new Set<string>());
  const elapsed = ep.elapsed;

  // Drop waiting story entries whose window has already closed.
  for (let i = list.length - 1; i >= 0; i--) {
    const entry = list[i]!;
    if (!entry.active && entry.latestSec !== undefined && elapsed > entry.latestSec) {
      list.splice(i, 1);
    }
  }

  for (let idx = 0; idx < EPISODE_ANIMAL_NAME_BEATS.length; idx++) {
    const beat = EPISODE_ANIMAL_NAME_BEATS[idx]!;
    if (beat.episode !== ep.kind) continue;
    if (!isEpisodeAnimalNameAllowedOnScreen(beat, viewportW, viewportH)) continue;
    if (elapsed < beat.earliestSec || elapsed > beat.latestSec) continue;
    if (shown.has(beat.key)) continue;
    if (beat.target.kind === 'creature' && shown.has(beat.target.creatureId)) continue;
    if (list.some((e) => e.storyKey === beat.key)) continue;

    if (beat.target.kind === 'creature') {
      const targetId = beat.target.creatureId;
      const midWorldX = state.cameraX + viewportW * 0.5;
      let bestVisible = null;
      let bestVisibleDist = Infinity;
      let bestAny = null;
      let bestAnyDist = Infinity;
      for (const c of state.creatures) {
        if (c.data.id !== targetId || c.uid === undefined) continue;
        const dx = Math.abs(c.x - midWorldX);
        if (dx < bestAnyDist) {
          bestAnyDist = dx;
          bestAny = c;
        }
        const { sx } = projectCreature25d(c, state.cameraX, viewportW);
        const sy = depthToScreenY(c.depth, state.cameraDepth, state.pxPerMeter, viewportH);
        if (isAnimalCenterOnScreen(sx, sy, viewportW, viewportH) && dx < bestVisibleDist) {
          bestVisibleDist = dx;
          bestVisible = c;
        }
      }
      const best = bestVisible ?? bestAny;
      const bestDist = bestVisible ? bestVisibleDist : bestAnyDist;
      if (!best || best.uid === undefined) continue;
      const entry: AnimalNameHighlight = {
        creatureUid: best.uid,
        creatureId: targetId,
        storyKey: beat.key,
        earliestSec: beat.earliestSec,
        latestSec: beat.latestSec,
        text: beat.text,
        color: beat.color,
        rarity: 1,
        active: false,
        waitSec: 0,
        elapsedSec: 0,
        distPx: bestDist,
      };
      list.push(entry);
    } else {
      const entry: AnimalNameHighlight = {
        creatureUid: STORY_TARGET_UID_BASE - idx,
        creatureId: beat.key,
        storyKey: beat.key,
        storyTarget: {
          episode: beat.episode,
          key: beat.target.key,
          radiusPx: beat.target.radiusPx,
        },
        earliestSec: beat.earliestSec,
        latestSec: beat.latestSec,
        text: beat.text,
        color: beat.color,
        rarity: 1,
        active: false,
        waitSec: 0,
        elapsedSec: 0,
        distPx: 0,
      };
      list.push(entry);
    }
  }
}

/**
 * Updates `highlightedSpecies` after a chapter jump so beats whose window already ended
 * stay skipped while beats at or after `elapsedSec` can show again.
 */
export function resetEpisodeAnimalNamesAfterSeek(
  state: SimulationState,
  elapsedSec: number
): void {
  const ep = state.episode;
  if (!ep || !hasEpisodeAnimalNameList(ep.kind)) return;
  const shown = (state.highlightedSpecies ??= new Set<string>());
  for (const beat of EPISODE_ANIMAL_NAME_BEATS) {
    if (beat.episode !== ep.kind) continue;
    if (beat.latestSec >= elapsedSec) {
      shown.delete(beat.key);
      if (beat.target.kind === 'creature') shown.delete(beat.target.creatureId);
    } else {
      shown.add(beat.key);
      if (beat.target.kind === 'creature') shown.add(beat.target.creatureId);
    }
  }
}
