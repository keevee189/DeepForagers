/**
 * @fileoverview Pure marine physics models and 4-chapter state-machine steppers for
 * DeepForagers Rare Ocean Episodes (`brinicle`, `hydrothermal`, `whalefall`, and `dvm`).
 * All functions are deterministic and DOM-free so they can be unit-tested directly in Node.
 */

import { DIVER_SPECS } from './divers.js';
import type {
  BrinicleState,
  DivePhase,
  DiverSpecies,
  DvmState,
  EpisodeHazard,
  EpisodeState,
  HydrothermalState,
  RareEpisodeId,
  WhaleFallState,
} from './types.js';

export interface EpisodeFeatureFact {
  emoji: string;
  name: string;
  depthLabel: string;
  desc: string;
  interaction: string;
}

export interface EpisodeMeta {
  id: RareEpisodeId;
  title: string;
  shortTitle: string;
  emoji: string;
  depthLabel: string;
  durationLabel: string;
  accentColor: string;
  recommendedDiver: DiverSpecies;
  chapters: readonly [string, string, string, string];
  chapterBoundariesSec: readonly [number, number, number];
  scienceHook: string;
  featureFact: EpisodeFeatureFact;
}

export const EPISODE_CATALOG: Record<RareEpisodeId, EpisodeMeta> = {
  brinicle: {
    id: 'brinicle',
    title: 'The Antarctic Brinicle',
    shortTitle: 'Antarctic Brinicle',
    emoji: '🧊',
    depthLabel: '0–85 m',
    durationLabel: '~90 s',
    accentColor: '#74f2ff',
    recommendedDiver: 'weddell',
    chapters: ['Brine Reject', 'Ice Chimney', 'Seabed Touch', 'Frost Web'],
    chapterBoundariesSec: [18, 44, 62],
    scienceHook:
      'Salt lowers water’s freezing point! Super-cold -6.2°C brine sinks and flash-freezes an underwater icicle to the seabed.',
    featureFact: {
      emoji: '🧊',
      name: 'Antarctic Brinicle ("Icicle of Death")',
      depthLabel: 'Polar Fast-Ice Shelf • 0–85 m',
      desc: 'When -22°C polar air freezes ocean water into sea ice, pure ice pushes out the salt! The leftover ~115 PSU brine stays liquid down past -6°C and sinks faster than surrounding -1.9°C water—flash-freezing a hollow tube of ice straight down to the seabed.',
      interaction:
        'Our Weddell Seal glides swiftly around the brittle ice column, while slow benthic sea stars and urchins stay clear of the spreading seabed frost web!',
    },
  },
  hydrothermal: {
    id: 'hydrothermal',
    title: 'Black Smokers & Yeti Crabs',
    shortTitle: 'Black Smokers',
    emoji: '🌋',
    depthLabel: '2,400 m',
    durationLabel: '~90 s',
    accentColor: '#f59e0b',
    recommendedDiver: 'seal',
    chapters: ['Rift Descent', '380°C Plume', 'Yeti Farm', 'No-Sun Life'],
    chapterBoundariesSec: [16, 38, 64],
    scienceHook:
      'Under 241 atm crushing weight, 380°C volcanic water cannot boil! Fluffy Yeti Crabs farm bacteria with zero sunlight.',
    featureFact: {
      emoji: '🌋',
      name: 'Antarctic Black Smokers & East Scotia Ridge Vents',
      depthLabel: 'Abyssal Volcanic Rift • 2,400 m (241 atm)',
      desc: 'Discovered deep beneath Antarctica’s icy Southern Ocean in 2010, volcanic mineral chimneys blast out 380°C iron-sulfide plumes. Crushing 241 atm deep-sea pressure suppresses steam bubbles so 380°C water never boils!',
      interaction:
        'Elephant Seals and Sperm Whales cruise near the warm 20°C mixing halo where fluffy white Yeti Crabs wave hairy claws to farm chemosynthetic bacteria without any sunlight!',
    },
  },
  whalefall: {
    id: 'whalefall',
    title: 'Abyssal Whale Fall',
    shortTitle: 'Whale Fall',
    emoji: '🦴',
    depthLabel: '0 → 2,200 m',
    durationLabel: '~96 s',
    accentColor: '#f472b6',
    recommendedDiver: 'whale',
    chapters: ['Pod Vigil', 'Weeks: Feast', 'Months: Osedax', 'Year 5: Reef'],
    chapterBoundariesSec: [24, 48, 72],
    scienceHook:
      'After a pod’s final farewell at the surface, one sinking whale delivers 2,000 years of food to the abyss—feeding a hidden reef for 50+ years!',
    featureFact: {
      emoji: '🦴',
      name: 'Abyssal Whale Fall — 5-Year Deep-Sea Reef',
      depthLabel: 'Abyssal Plain • 2,200 m (221 atm)',
      desc: 'After cetacean pod mates gently prop up a weak elder at the surface, its 40-ton body sinks into the pitch-black abyss—delivering ~2,000 years of normal marine snow in one afternoon. Over 5 to 50+ years, it fuels sleeper sharks, hagfish, mouthless crimson Osedax bone-eating worms, and sulfur-powered microbial reefs!',
      interaction:
        'Passing deep-diving whales and elephant seals glide respectfully above the glowing sulfophilic bone reef while sleeper sharks, hagfish, rattails, and crimson Osedax worms thrive below.',
    },
  },
  dvm: {
    id: 'dvm',
    title: 'The Great Vertical Migration',
    shortTitle: 'Vertical Migration',
    emoji: '🌌',
    depthLabel: '580 → 38 m',
    durationLabel: '~100 s',
    accentColor: '#818cf8',
    recommendedDiver: 'whale',
    chapters: ['Polar Dusk', 'The Rising Wave', 'Phantom Seafloor', 'Pre-Dawn Retreat'],
    chapterBoundariesSec: [22, 50, 78],
    scienceHook:
      'Every night at dusk, daytime hunters snooze while a hidden city of glowing deep-sea creatures rides a 540 m light elevator to the surface—fooling sonar into seeing a fake ocean floor!',
    featureFact: {
      emoji: '🌌',
      name: 'Deep Scattering Layer ("Phantom Seafloor")',
      depthLabel: 'Polar Equinox Twilight • 38–580 m',
      desc: 'Every evening, billions of tons of lanternfish, krill, glass squids, and comb jellies track a dim comfort-light contour (isolume) 500+ meters up to the surface to feast while visual daytime predators like penguins and leopard seals sleep on the ice. Their packed gas-filled swim bladders bounce sonar waves back so strongly that WWII operators mistook the living cloud for a moving seafloor!',
      interaction:
        'Sperm Whales and Narwhals bounce echolocation clicks off the dense rising layer like a false seabed, while Elephant and Weddell Seals use giant night-vision eyes and whiskers to glide through the glowing shoals as surface predators catch some Zs above.',
    },
  },
};

/**
 * UNESCO/Millero seawater freezing-point depression (°C) as a function of salinity (PSU).
 * At normal polar seawater (~34 PSU), Tf ≈ -1.87°C. In expelled winter sea-ice brine (~115 PSU), Tf < -6°C!
 */
export function computeFreezingPointDepressionC(salinityPsu: number): number {
  const s = Math.max(0, salinityPsu);
  return Number((-0.0575 * s + 1.710523e-3 * Math.pow(s, 1.5) - 2.154996e-4 * s * s).toFixed(2));
}

/**
 * Positive density surplus (kg/m³) of concentrated cold brine relative to 34 PSU ambient polar seawater,
 * driving downward convective plume acceleration.
 */
export function computeBrineDensityExcess(salinityPsu: number, tempC: number): number {
  const dS = Math.max(0, salinityPsu - 34);
  const dT = Math.max(0, -1.9 - tempC);
  return Number((0.78 * dS + 0.04 * dT).toFixed(2));
}

/**
 * High-pressure water boiling curve up to water's critical pressure (~218 atm, 374°C).
 * Above ~218 atm (such as 241 atm at 2,400 m), water enters the supercritical regime and never boils into steam!
 */
export function computeWaterBoilingPoint(pressureAtm: number): {
  boilingPointC: number;
  isSupercritical: boolean;
} {
  const p = Math.max(1, pressureAtm);
  if (p >= 218) {
    return { boilingPointC: 374, isSupercritical: true };
  }
  if (p <= 1) {
    return { boilingPointC: 100, isSupercritical: false };
  }
  const frac = Math.log(p) / Math.log(218);
  const boilingPointC = Math.round(100 + 274 * Math.pow(frac, 1.25));
  return { boilingPointC, isSupercritical: false };
}

/**
 * Models turbulent hydrothermal plume temperature (°C) and upward buoyancy speed (px/s)
 * from the 380°C chimney orifice out to the ~20°C Yeti Crab Goldilocks zone and +1.1°C abyss.
 */
export function computeVentThermalProfile(
  distFromOrificePx: number,
  heightAboveOrificePx: number
): { tempC: number; buoyancyVelPx: number } {
  const d = Math.max(0, distFromOrificePx);
  const h = Math.max(0, heightAboveOrificePx);
  const ambientC = 1.1;

  if (d <= 12 && h <= 22) {
    return { tempC: 380, buoyancyVelPx: 88 };
  }

  // Mixing cone cools exponentially upward & laterally via cold abyssal seawater entrainment
  const radSpread = 16 + h * 0.42;
  const latFactor = Math.exp(-(d * d) / (2 * radSpread * radSpread));
  const axialCool = Math.exp(-h / 46);
  const flankWarmth = Math.exp(-(Math.max(0, d - 18) * Math.max(0, d - 18)) / (2 * 44 * 44)) * (h < 80 ? 1 : 0.3);

  const orificeContribution = 378.9 * axialCool * latFactor;
  const mixingZoneWarmth = 24 * flankWarmth;
  const tempC = Number(Math.min(380, ambientC + orificeContribution + mixingZoneWarmth).toFixed(1));

  // Upward plume slows toward neutral buoyancy ~190 px above the chimney orifice
  const neutralDecay = Math.max(0.08, 1 - h / 215);
  const buoyancyVelPx = Number((85 * neutralDecay * Math.max(0.15, latFactor)).toFixed(1));

  return { tempC, buoyancyVelPx };
}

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

/** Initializes a fresh 4-chapter Black Smokers & Yeti Crabs episode on the 2,400 m volcanic rift floor. */
export function createHydrothermalEpisodeState(
  anchorX: number,
  seafloorDepth = 2400
): HydrothermalState {
  return {
    kind: 'hydrothermal',
    elapsed: 0,
    duration: 84,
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
  const t = ep.elapsed;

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

/**
 * Computes the isolume comfort-light depth (m) tracked by the Deep Scattering Layer (DSL)
 * as a function of polar equinox solar elevation angle (`+6°` dusk/dawn to `-14°` starlight midnight).
 * Follows a smooth logistic phototaxis response between `~38 m` (midnight) and `~580 m` (day/dusk).
 */
export function computeIsolumeDepth(solarElevationDeg: number): number {
  const minDepth = 38;
  const maxDepth = 580;
  // Inflection around -3.5° (civil/nautical polar twilight) where surface visual risk collapses
  const logistic = 1 / (1 + Math.exp(-(solarElevationDeg + 3.5) * 0.42));
  return Number((minDepth + (maxDepth - minDepth) * logistic).toFixed(1));
}

/**
 * Computes downward-facing ventral photophore counter-illumination intensity (0..1)
 * for migrating lanternfish and glass squids matching downwelling twilight/starlight.
 */
export function computeDvmCounterIllumination(
  depthMeters: number,
  solarElevationDeg: number
): number {
  const depthFactor = Math.exp(-Math.max(0, depthMeters - 30) / 165);
  // Under bright sunlight (> 4°), bioluminescence cannot match skylight; under twilight/starlight (-14°..+1°), it peaks!
  const skyMatch =
    solarElevationDeg <= 0
      ? 0.85 + 0.13 * Math.min(1, Math.abs(solarElevationDeg) / 12)
      : Math.max(0.15, 0.85 - solarElevationDeg * 0.12);
  return Number(Math.max(0.08, Math.min(0.98, depthFactor * skyMatch)).toFixed(2));
}

/** Initializes a fresh 4-chapter Great Diel Vertical Migration episode (`0–580 m`). */
export function createDvmEpisodeState(anchorX: number): DvmState {
  const initialSolar = 6.0;
  const initialIsolume = computeIsolumeDepth(initialSolar);
  return {
    kind: 'dvm',
    elapsed: 0,
    duration: 100,
    chapter: 0,
    completed: false,
    anchorX,
    solarElevationDeg: initialSolar,
    twilightFactor: 0.15,
    isolumeDepthM: initialIsolume,
    layerThicknessM: 86,
    counterIllumAlpha: computeDvmCounterIllumination(initialIsolume, initialSolar),
    sonarEchoStrength: 0,
    sonarEchoWaveX: anchorX,
    sonarEchoCooldown: 2.2,
    predatorSleepFactor: 0,
    timeOfDayLabel: 'Polar Dusk (20:30)',
    localTempC: 0.4,
    lastChapterAnnounced: -1,
  };
}

/**
 * Advances the Great Diel Vertical Migration episode by `dt` seconds across:
 * Ch 0 (`0–22 s` Polar Dusk), Ch 1 (`22–50 s` The Rising Wave),
 * Ch 2 (`50–78 s` Phantom Seafloor), and Ch 3 (`78–100 s` Pre-Dawn Retreat).
 */
export function stepDvmEpisode(
  ep: DvmState,
  dt: number
): { chapterChanged: boolean; sonarEchoTriggered: boolean; justCompleted: boolean } {
  if (ep.completed) {
    return { chapterChanged: false, sonarEchoTriggered: false, justCompleted: false };
  }

  const prevChapter = ep.chapter;
  const safeDt = Math.max(0, dt);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + safeDt);
  const t = ep.elapsed;
  let sonarEchoTriggered = false;

  // Decay active sonar backscatter ripple smoothly
  ep.sonarEchoStrength = Math.max(0, ep.sonarEchoStrength - safeDt * 0.48);

  if (t < 22) {
    const f = t / 22;
    ep.chapter = 0;
    ep.solarElevationDeg = Number((6.0 - f * 8.2).toFixed(2)); // +6° -> -2.2°
    ep.twilightFactor = Number((0.15 + f * 0.35).toFixed(2));
    ep.predatorSleepFactor = Number((Math.max(0, (f - 0.35) / 0.65) * 0.5).toFixed(2));
    ep.timeOfDayLabel = f < 0.5 ? 'Polar Dusk (20:30)' : 'Civil Twilight (21:15)';
  } else if (t < 50) {
    const f = (t - 22) / 28;
    ep.chapter = 1;
    ep.solarElevationDeg = Number((-2.2 - f * 10.6).toFixed(2)); // -2.2° -> -12.8°
    ep.twilightFactor = Number((0.5 + f * 0.46).toFixed(2));
    ep.predatorSleepFactor = Number((0.5 + f * 0.5).toFixed(2)); // 0.5 -> 1.0 (full ZZZ!)
    ep.timeOfDayLabel = f < 0.5 ? 'Rising Wave (22:10)' : 'Nautical Night (23:15)';
  } else if (t < 78) {
    const f = (t - 50) / 28;
    ep.chapter = 2;
    // Starlight midnight trough around -14°
    ep.solarElevationDeg = Number((-12.8 - Math.sin(f * Math.PI) * 1.4).toFixed(2));
    ep.twilightFactor = 0.98;
    ep.predatorSleepFactor = 1.0;
    ep.timeOfDayLabel = f < 0.5 ? 'Starlight Midnight (00:30)' : 'Phantom Seafloor (02:00)';

    ep.sonarEchoCooldown -= safeDt;
    if (ep.sonarEchoCooldown <= 0) {
      ep.sonarEchoCooldown = 5.4;
      ep.sonarEchoStrength = 1.0;
      ep.sonarEchoWaveX = ep.anchorX + Math.sin(t * 0.7) * 90;
      sonarEchoTriggered = true;
    }
  } else {
    const f = Math.min(1, (t - 78) / 22);
    ep.chapter = 3;
    ep.solarElevationDeg = Number((-12.8 + f * 18.0).toFixed(2)); // -12.8° -> +5.2°
    ep.twilightFactor = Number(Math.max(0.14, 0.98 - f * 0.84).toFixed(2));
    // Predators wake up early in Pre-Dawn Retreat, triggering the living wave's rapid plunge!
    ep.predatorSleepFactor = Number(Math.max(0, 1.0 - f * 2.2).toFixed(2));
    ep.timeOfDayLabel = f < 0.5 ? 'Pre-Dawn Glow (04:15)' : 'Polar Dawn (05:30)';
    if (ep.elapsed >= ep.duration) {
      ep.completed = true;
    }
  }

  ep.isolumeDepthM = computeIsolumeDepth(ep.solarElevationDeg);
  ep.layerThicknessM = Number((54 + (ep.isolumeDepthM / 580) * 34).toFixed(1));
  ep.counterIllumAlpha = computeDvmCounterIllumination(ep.isolumeDepthM, ep.solarElevationDeg);
  // Cold polar surface (-1.6°C) to slightly warmer Circumpolar Deep Water (+0.5°C) at 580 m
  ep.localTempC = Number((-1.6 + (ep.isolumeDepthM / 580) * 2.1).toFixed(1));

  return {
    chapterChanged: ep.chapter !== prevChapter,
    sonarEchoTriggered,
    justCompleted: ep.completed,
  };
}

/** Returns the active physical obstacle corridor for wildlife avoidance during an episode. */
export function getEpisodeHazard(ep: EpisodeState): EpisodeHazard | null {
  if (ep.kind === 'dvm') {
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
  if (diver === 'whale') return rng() < 0.5 ? 'whalefall' : 'hydrothermal';
  return null;
}

export interface EpisodeProgressSnapshot {
  fraction: number;
  percent: number;
  chapterTicksPct: readonly [number, number, number];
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

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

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
