import { DIVER_SPECS } from '../divers.js';
import { EPISODE_CATALOG } from '../episodeData.js';
import { clamp01 } from './shared.js';
import type {
  DivePhase,
  DiverSpecies,
  EpisodeHazard,
  EpisodeState,
  RareEpisodeId,
} from '../types.js';

/** Returns the active physical obstacle corridor for wildlife avoidance during an episode. */
export function getEpisodeHazard(ep: EpisodeState): EpisodeHazard | null {
  if (
    ep.kind === 'dvm' ||
    ep.kind === 'bubble_net' ||
    ep.kind === 'orca_wave_wash' ||
    ep.kind === 'barreleye_thief' ||
    ep.kind === 'thresher_whip' ||
    ep.kind === 'blue_whale_gulp' ||
    ep.kind === 'iguana_cold_dive' ||
    ep.kind === 'swordfish_bullet_time' ||
    ep.kind === 'gannet_plunge_dive' ||
    ep.kind === 'cuttlefish_hypnosis' ||
    ep.kind === 'mantis_shrimp_strike' ||
    ep.kind === 'manta_ricochet' ||
    ep.kind === 'electric_ray_battery' ||
    ep.kind === 'hammerhead_breath_hold' ||
    ep.kind === 'sailfish_invisible_sword' ||
    ep.kind === 'octopus_long_watch' ||
    ep.kind === 'humboldt_squid_double_life' ||
    ep.kind === 'larvacean_mucus_palace' ||
    ep.kind === 'coral_spawning' ||
    ep.kind === 'dolphin_mud_ring'
  ) {
    return null;
  }
  if (ep.kind === 'brinicle') {
    if (ep.tipDepth <= 10) return null;
    return {
      x: ep.anchorX,
      minDepth: ep.ceilingDepth,
      maxDepth: ep.tipDepth,
      halfWidthPx: ep.chimneyRadiusPx + 24,
    };
  }
  if (ep.kind === 'whalefall') {
    if (ep.chapter < 1) return null;
    return {
      x: ep.anchorX,
      minDepth: ep.seafloorDepth - 24,
      maxDepth: ep.seafloorDepth,
      halfWidthPx: 145,
    };
  }
  if (ep.chapter < 1) return null;
  return {
    x: ep.anchorX,
    minDepth: ep.seafloorDepth - 68,
    maxDepth: ep.seafloorDepth,
    halfWidthPx: 62,
  };
}

/**
 * Occasionally surfaces a region-matched Rare Ocean Episode (~12% probability) during Random Adventure:
 * - Weddell Seal -> Antarctic Brinicle
 * - Elephant Seal -> Antarctic Hydrothermal Black Smokers
 * - Sperm Whale -> Abyssal Whale Fall or Hydrothermal Black Smokers
 * - Arctic Narwhal -> null (preserves Arctic Baffin Bay ecosystem authenticity)
 */
export function maybePickRareEpisode(
  diver: DiverSpecies,
  rng: () => number = Math.random
): RareEpisodeId | null {
  if (rng() >= 0.12) return null;
  if (diver === 'weddell') return 'brinicle';
  if (diver === 'seal') return 'hydrothermal';
  if (diver === 'whale') {
    const pick = rng();
    if (pick < 0.34) return 'whalefall';
    if (pick < 0.67) return 'bubble_net';
    return 'hydrothermal';
  }
  return null;
}

export interface EpisodeProgressSnapshot {
  fraction: number;
  percent: number;
  chapterTicksPct: readonly [number, number, number];
}

/**
 * Returns the canonical start timestamp (in seconds) for `chapterIndex` (`0`..`3`)
 * of the given `episodeId`, derived directly from `EPISODE_CATALOG[episodeId].chapterBoundariesSec`.
 */
export function getEpisodeChapterStartSec(
  episodeId: RareEpisodeId,
  chapterIndex: 0 | 1 | 2 | 3
): number {
  if (chapterIndex === 0) return 0;
  const boundaries = EPISODE_CATALOG[episodeId].chapterBoundariesSec;
  return boundaries[chapterIndex - 1] ?? 0;
}

/** Formats an episode timestamp in seconds as `M:SS` (e.g. `0` -> `"0:00"`, `72` -> `"1:12"`). */
export function formatEpisodeTimestamp(sec: number): string {
  const clamped = Math.max(0, Math.round(sec));
  const mins = Math.floor(clamped / 60);
  const rem = clamped % 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
}

/**
 * Computes clamped episode completion progress (0..1 / 0..100%) and normalized
 * chapter boundary percentages for the full-width bottom timeline bar.
 */
export function computeEpisodeProgress(ep: EpisodeState): EpisodeProgressSnapshot {
  const duration = ep.duration > 0 ? ep.duration : 1;
  const fraction = Math.max(0, Math.min(1, ep.elapsed / duration));
  const [c1, c2, c3] = EPISODE_CATALOG[ep.kind].chapterBoundariesSec;
  return {
    fraction,
    percent: Number((fraction * 100).toFixed(2)),
    chapterTicksPct: [
      Number(((c1 / duration) * 100).toFixed(2)),
      Number(((c2 / duration) * 100).toFixed(2)),
      Number(((c3 / duration) * 100).toFixed(2)),
    ],
  };
}

export interface DiveProgressInput {
  diver: DiverSpecies;
  phase: DivePhase;
  phaseTimer: number;
  depth: number;
  targetDepth: number;
  maxDepthReached: number;
  sleepDepth: number;
  isSleepDive: boolean;
  huntDuration: number;
  foragingDuration?: number;
  currentStopIndex: number;
  totalStops: number;
}



/**
 * Computes clamped completion progress (0..1 / 0..100%) across any regular
 * Polar Deep Diver expedition (foraging dives and REM sleep dives) aligned
 * with the phase bands: Surface Prep [0..16%], Descent [16..42%],
 * Foraging/Sleep [42..80%], and Ascent & Recovery [80..100%].
 */
export function computeDiveProgress(input: DiveProgressInput): EpisodeProgressSnapshot {
  const {
    diver,
    phase,
    phaseTimer,
    depth,
    targetDepth,
    maxDepthReached,
    sleepDepth,
    isSleepDive,
    huntDuration,
    foragingDuration = 4.0,
    currentStopIndex,
    totalStops,
  } = input;

  const spec = DIVER_SPECS[diver];
  let fraction = 0;
  if (phase === 'IDLE') {
    fraction = 0;
  } else if (phase === 'COMPLETE') {
    fraction = 1;
  } else if (phase === 'BREACHING') {
    fraction = 0.05 * clamp01(phaseTimer / spec.kinematics.breachDurationSec);
  } else if (phase === 'BREATHING') {
    const skipsBreaching = !spec.breachesAtStart || (isSleepDive && spec.calmSleepStart);
    const start = skipsBreaching ? 0 : 0.05;
    const isCalmSleep = isSleepDive && spec.calmSleepStart;
    const dur = isCalmSleep
      ? spec.kinematics.calmSleepBreathingDurationSec
      : spec.kinematics.breathingDurationSec;
    fraction = start + (0.12 - start) * clamp01(phaseTimer / dur);
  } else if (phase === 'FLUKING') {
    fraction = 0.12 + 0.04 * clamp01(phaseTimer / spec.kinematics.flukingDurationSec);
  } else if (phase === 'DESCENDING') {
    const goalDepth = Math.max(
      10,
      isSleepDive ? sleepDepth : targetDepth > 0 ? targetDepth : maxDepthReached
    );
    fraction = 0.16 + 0.26 * clamp01(depth / goalDepth);
  } else if (phase === 'SLEEPING') {
    fraction = 0.42 + 0.38 * clamp01(phaseTimer / spec.kinematics.sleepDurationSec);
  } else if (phase === 'REPOSITIONING' || phase === 'FORAGING' || phase === 'HUNTING') {
    const stopCount = Math.max(1, totalStops);
    const stopIdx = Math.min(stopCount - 1, Math.max(0, currentStopIndex));
    const sliceStart = 0.42 + (0.38 * stopIdx) / stopCount;
    const sliceSpan = 0.38 / stopCount;
    const withinStop =
      phase === 'REPOSITIONING'
        ? 0.25 * clamp01(phaseTimer / 3.5)
        : phase === 'FORAGING'
          ? 0.25 + 0.30 * clamp01(phaseTimer / Math.max(1, foragingDuration))
          : 0.55 + 0.45 * clamp01(phaseTimer / Math.max(1, huntDuration));
    fraction = sliceStart + sliceSpan * withinStop;
  } else if (phase === 'ASCENDING') {
    const peakDepth = Math.max(10, maxDepthReached, sleepDepth);
    fraction = 0.8 + 0.14 * clamp01(1 - Math.max(0, depth) / peakDepth);
  } else if (phase === 'SURFACING') {
    const dur = isSleepDive ? 2.6 : 3.8;
    fraction = 0.94 + 0.06 * clamp01(phaseTimer / dur);
  }

  fraction = clamp01(fraction);
  return {
    fraction,
    percent: Number((fraction * 100).toFixed(2)),
    chapterTicksPct: [16, 42, 80],
  };
}
