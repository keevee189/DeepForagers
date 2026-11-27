/**
 * @fileoverview Pure marine physics models and 4-chapter state-machine steppers for
 * DeepForagers Rare Ocean Episodes (`brinicle`, `hydrothermal`, `whalefall`, `dvm`, and `bubble_net`).
 * All functions are deterministic and DOM-free so they can be unit-tested directly in Node.
 */

import { DIVER_SPECS } from './divers.js';
import type {
  BrinicleState,
  BubbleNetState,
  DiveMode,
  DivePhase,
  DiverSpecies,
  DvmState,
  EpisodeHazard,
  EpisodeSpotlightFeatureKey,
  EpisodeState,
  HydrothermalState,
  RareEpisodeId,
  SimulationState,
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
  bubble_net: {
    id: 'bubble_net',
    title: 'Humpback Bubble-Net Feeding',
    shortTitle: 'Bubble Net',
    emoji: '🫧',
    depthLabel: '0–60 m',
    durationLabel: '~90 s',
    accentColor: '#38bdf8',
    recommendedDiver: 'whale',
    chapters: ['Spiral Dive', 'Bubble Curtain', 'Vertical Lunge', 'Baleen Filter'],
    chapterBoundariesSec: [22, 50, 74],
    scienceHook:
      'Humpbacks blow a rising 50 m spiral of air that expands by Boyle’s Law—pod mates seal the net floor while the lead giant surges skyward with an 80° scoop jaw, submerges, and filters 15,000 gallons through keratin baleen!',
    featureFact: {
      emoji: '🫧',
      name: 'Cooperative Humpback Pod & Bubble-Net Trap',
      depthLabel: 'Antarctic Peninsula • 0–60 m',
      desc: 'Three cooperating humpbacks herd scattered Antarctic krill by diving to 50 m and exhaling a rising curtain of air. Under Boyle’s Law (r ∝ (1 + d/10)⁻¹/³), every bubble swells as pressure drops on its climb, weaving an acoustic cage. A 120 dB trumpet call pins the swarm while pod mates guard the net floor and the lead giant rockets upward with an 80° gaping jaw—engulfing the krill and 15,000 gallons of water before clamping shut, submerging, and pressing seawater out through keratin baleen.',
      interaction:
        'Toggle X-Ray (X) during the lunge and filter chapters to inspect the pleated ventral throat pouch, krill swirl, and keratin baleen sieve—or click the pod anytime to ask Gemini about whale acoustics!',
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

/**
 * Computes expanding bubble radius under Boyle's Law (`P(d) = 1 + d / 10` atm)
 * as an exhaled bubble ascends from `releaseDepthM` to `currentDepthM`.
 */
export function computeBubbleExpansionRadius(
  initialRadius: number,
  releaseDepthM: number,
  currentDepthM: number
): number {
  const r0 = Math.max(0.1, initialRadius);
  const pRelease = 1 + Math.max(0, releaseDepthM) / 10;
  const pCurrent = 1 + Math.max(0, currentDepthM) / 10;
  return Number((r0 * Math.cbrt(pRelease / pCurrent)).toFixed(4));
}

/**
 * Keeps krill herded inside the tightening bubble-net curtain: any krill offset
 * beyond `curtainRadius * 0.9` is nudged inward toward the core by up to `maxStepPx`.
 */
export function applyBubbleNetHerding(
  offsetFromCenter: number,
  curtainRadius: number,
  maxStepPx: number
): number {
  const safeLimit = Math.max(8, curtainRadius * 0.9);
  const absOff = Math.abs(offsetFromCenter);
  if (absOff <= safeLimit) return offsetFromCenter;
  const excess = absOff - safeLimit;
  const nudge = Math.min(excess, Math.max(0.5, maxStepPx));
  return Math.sign(offsetFromCenter) * (absOff - nudge);
}

/** Initializes a fresh 4-chapter Humpback Bubble-Net Feeding episode (`0–60 m`). */
export function createBubbleNetEpisodeState(anchorX: number): BubbleNetState {
  return {
    kind: 'bubble_net',
    elapsed: 0,
    duration: 90,
    chapter: 0,
    completed: false,
    anchorX,
    baitballDepthM: 18,
    baitballRadiusPx: 120,
    spiralAngleRad: 0,
    leadWhaleDepthM: 8,
    spiralRadiusPx: 145,
    flankerDepthM: 42,
    curtainStrength: 0,
    trumpetPulse: 0,
    trumpetCooldown: 0.4,
    lungeProgress: 0,
    throatExpansion: 0,
    jawGape: 0,
    tonguePress: 0,
    krillInPouch: 0,
    baleenFilterPhase: 0,
    boyleExpansionFactor: 6,
    phaseLabel: 'Spiral Approach • 8 m',
    localTempC: -1.1,
    lastChapterAnnounced: 0,
  };
}

/**
 * Advances the 4-chapter (~90 s) Humpback Bubble-Net Feeding episode:
 * - Ch 0 (0–22s): Spiral Dive — 3 whales circle and dive around scattered krill (`8 -> 52 m`).
 * - Ch 1 (22–50s): Bubble Curtain — lead whale blows rising Boyle's-Law spiral net (`52 -> 34 m`).
 * - Ch 2 (50–74s): Vertical Lunge — 120 dB trumpet, flankers guard floor, hero 80° scoop surge + clamp.
 * - Ch 3 (74–90s): Baleen Filter — full submersion (`~20 m`) & pressurized water filtration with krill trapped inside.
 */
export function stepBubbleNetEpisode(
  ep: BubbleNetState,
  dt: number
): {
  chapterChanged: boolean;
  trumpetTriggered: boolean;
  breachedNow: boolean;
  justCompleted: boolean;
} {
  if (ep.completed) {
    return {
      chapterChanged: false,
      trumpetTriggered: false,
      breachedNow: false,
      justCompleted: false,
    };
  }
  const prevChapter = ep.chapter;
  const prevLeadDepth = ep.leadWhaleDepthM;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const t = ep.elapsed;
  let trumpetTriggered = false;

  if (t < 22) {
    ep.chapter = 0;
    const p = t / 22;
    ep.spiralAngleRad = p * Math.PI * 3.4;
    ep.leadWhaleDepthM = 8 + p * 44;
    ep.spiralRadiusPx = 145 - p * 35;
    ep.baitballDepthM = 18 - p * 2;
    ep.baitballRadiusPx = 120 - p * 24;
    ep.flankerDepthM = 40 + Math.sin(t * 0.8) * 3;
    ep.curtainStrength = p * 0.2;
    ep.lungeProgress = 0;
    ep.throatExpansion = 0;
    ep.jawGape = 0;
    ep.tonguePress = 0;
    ep.krillInPouch = 0;
    ep.baleenFilterPhase = 0;
    ep.trumpetPulse = 0;
    ep.boyleExpansionFactor = Number((1 + ep.leadWhaleDepthM / 10).toFixed(1));
    ep.phaseLabel = `Spiral Dive • ${Math.round(ep.leadWhaleDepthM)} m`;
  } else if (t < 50) {
    ep.chapter = 1;
    const p = (t - 22) / 28;
    ep.spiralAngleRad = Math.PI * 3.4 + p * Math.PI * 5.2;
    ep.leadWhaleDepthM = 52 - p * 18;
    ep.spiralRadiusPx = 110 - p * 48;
    ep.baitballDepthM = 16 - p * 5;
    ep.baitballRadiusPx = 96 - p * 48;
    ep.flankerDepthM = 44 - p * 4;
    ep.curtainStrength = Math.min(1, 0.25 + p * 1.15);
    ep.lungeProgress = 0;
    ep.throatExpansion = 0;
    ep.jawGape = 0;
    ep.tonguePress = 0;
    ep.krillInPouch = 0;
    ep.baleenFilterPhase = 0;
    ep.trumpetPulse = Math.max(0, ep.trumpetPulse - dt * 1.2);
    ep.boyleExpansionFactor = Number((1 + 52 / 10).toFixed(1));
    ep.phaseLabel = `Boyle Net • ${ep.boyleExpansionFactor.toFixed(1)}× Vol Gain`;
  } else if (t < 74) {
    ep.chapter = 2;
    const p = (t - 50) / 24;
    if (prevChapter < 2) {
      ep.trumpetCooldown = 0.05;
    }
    ep.trumpetCooldown -= Math.max(0, dt);
    if (p < 0.55 && ep.trumpetCooldown <= 0) {
      ep.trumpetCooldown = 6.2;
      ep.trumpetPulse = 1.0;
      trumpetTriggered = true;
    } else {
      ep.trumpetPulse = Math.max(0, ep.trumpetPulse - dt * 0.7);
    }

    // Pod mates remain down at the base of the bubble cylinder guarding the net floor
    ep.flankerDepthM = 43 + Math.sin(t * 1.1) * 2.5;

    if (p < 0.22) {
      const stageP = p / 0.22;
      ep.leadWhaleDepthM = 34 + stageP * 4;
      ep.baitballDepthM = 11 - stageP * 2;
      ep.baitballRadiusPx = 48 - stageP * 14;
      ep.lungeProgress = 0;
      ep.jawGape = stageP * 0.22;
      ep.throatExpansion = stageP * 0.08;
      ep.tonguePress = 0;
      ep.krillInPouch = 0;
      ep.phaseLabel = '120 dB Trumpet • Krill Pinned';
    } else if (p < 0.88) {
      const lungeP = (p - 0.22) / 0.66;
      const easeOut = 1 - Math.pow(1 - lungeP, 2.0);
      const startD = 38;
      const peakD = -4.5;
      ep.leadWhaleDepthM = startD + (peakD - startD) * easeOut;
      ep.baitballDepthM = Math.max(2, 9 - easeOut * 7);
      ep.baitballRadiusPx = Math.max(12, 34 * (1 - lungeP * 0.65));
      ep.lungeProgress = lungeP;
      ep.jawGape =
        lungeP < 0.45
          ? 0.22 + (lungeP / 0.45) * 0.78
          : lungeP < 0.84
            ? 1.0
            : 1.0 - ((lungeP - 0.84) / 0.16) * 0.45;
      ep.throatExpansion = Math.min(1, 0.08 + Math.pow(lungeP, 1.15) * 0.96);
      ep.krillInPouch = Math.min(1, Math.max(0, (lungeP - 0.18) / 0.62));
      ep.tonguePress = 0;
      ep.phaseLabel =
        ep.leadWhaleDepthM <= 0
          ? 'Surface Breach • 15k Gal Engulfed'
          : '80° Scoop Lunge • Engulfing Krill';
    } else {
      const clampP = (p - 0.88) / 0.12;
      ep.leadWhaleDepthM = -4.5 + clampP * 3.0;
      ep.baitballDepthM = 2;
      ep.baitballRadiusPx = 12;
      ep.lungeProgress = 1.0;
      ep.jawGape = Math.max(0, 0.55 * (1 - clampP));
      ep.throatExpansion = 1.0;
      ep.krillInPouch = 1.0;
      ep.tonguePress = 0;
      ep.phaseLabel = 'Jaws Clamped • 15,000 Gal Locked';
    }
    ep.curtainStrength = Math.max(0.25, 1 - p * 0.65);
    ep.spiralRadiusPx = 62 - p * 12;
    ep.baleenFilterPhase = 0;
  } else {
    ep.chapter = 3;
    const p = (t - 74) / 16;
    ep.flankerDepthM = 43 - p * 8;
    ep.baitballDepthM = 2 + p * 6;
    ep.baitballRadiusPx = 12;
    ep.curtainStrength = Math.max(0, 0.35 * (1 - p * 1.4));
    ep.trumpetPulse = Math.max(0, ep.trumpetPulse - dt * 1.5);
    ep.jawGape = 0;

    if (p < 0.28) {
      // Submerge fully beneath surface waves before squeezing water out
      const subP = p / 0.28;
      const ease = subP * subP * (3 - 2 * subP);
      ep.leadWhaleDepthM = -1.5 + ease * 21.0; // -1.5 m -> 19.5 m
      ep.lungeProgress = 1 - ease;
      ep.throatExpansion = 1.0 - subP * 0.04;
      ep.tonguePress = subP * 0.12;
      ep.baleenFilterPhase = subP * 0.12;
      ep.krillInPouch = 1.0;
      ep.phaseLabel = 'Fully Submerged • Pouch Full';
    } else if (p < 0.88) {
      // Pressurized underwater filtration: water forced out while krill pack onto inner baleen
      const fP = (p - 0.28) / 0.6;
      ep.leadWhaleDepthM = 19.5 + Math.sin(fP * Math.PI) * 1.5;
      ep.lungeProgress = 0;
      ep.tonguePress = 0.12 + fP * 0.88;
      ep.throatExpansion = Math.max(0.08, 0.96 - fP * 0.88);
      ep.baleenFilterPhase = 0.12 + fP * 0.82;
      ep.krillInPouch = 1.0 - fP * 0.12;
      ep.phaseLabel = 'Keratin Baleen • Filtering Water';
    } else {
      const swP = (p - 0.88) / 0.12;
      ep.leadWhaleDepthM = 19.5 + swP * 2.5;
      ep.lungeProgress = 0;
      ep.tonguePress = 1.0 - swP * 0.4;
      ep.throatExpansion = Math.max(0.05, 0.08 - swP * 0.03);
      ep.baleenFilterPhase = Math.min(1, 0.94 + swP * 0.06);
      ep.krillInPouch = Math.max(0.15, 0.88 - swP * 0.73);
      ep.phaseLabel = 'Krill Trapped & Swallowed';
    }
  }

  if (ep.elapsed >= ep.duration) {
    ep.completed = true;
  }
  const breachedNow = prevLeadDepth > 0 && ep.leadWhaleDepthM <= 0;
  return {
    chapterChanged: ep.chapter !== prevChapter,
    trumpetTriggered,
    breachedNow,
    justCompleted: ep.completed,
  };
}

/** Returns the active physical obstacle corridor for wildlife avoidance during an episode. */
export function getEpisodeHazard(ep: EpisodeState): EpisodeHazard | null {
  if (ep.kind === 'dvm' || ep.kind === 'bubble_net') {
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

/** Canonical list of all 60 Rare Episode spotlight feature keys (12 per episode, 3 per chapter). */
export const EPISODE_SPOTLIGHT_KEYS_BY_EPISODE: Record<
  RareEpisodeId,
  readonly EpisodeSpotlightFeatureKey[]
> = {
  brinicle: [
    'brinicle_sea_ice_rejection',
    'brinicle_supercooled_brine',
    'brinicle_density_plunge',
    'brinicle_ice_chimney',
    'brinicle_crystal_tip',
    'brinicle_icefish_dodge',
    'brinicle_seabed_touchdown',
    'brinicle_frost_web',
    'brinicle_benthic_encase',
    'brinicle_icefish_escape',
    'brinicle_haline_halo',
    'brinicle_freezing_physics',
  ],
  hydrothermal: [
    'vent_rift_crack',
    'vent_sulfide_chimney',
    'vent_pressure_wall',
    'vent_supercritical_plume',
    'vent_black_smoke',
    'vent_thermal_gradient',
    'vent_yeti_farming',
    'vent_goldilocks_zone',
    'vent_bacteria_snow',
    'vent_chemosynthesis',
    'vent_ghost_octopus',
    'vent_europa_blueprint',
  ],
  whalefall: [
    'whalefall_pod_vigil',
    'whalefall_final_breath',
    'whalefall_abyssal_sink',
    'whalefall_scent_plume',
    'whalefall_scavengers',
    'whalefall_giant_isopods',
    'whalefall_ivory_skeleton',
    'whalefall_osedax',
    'whalefall_lipid_harvest',
    'whalefall_sulfide_mats',
    'whalefall_reef',
    'whalefall_stepping_stone',
  ],
  dvm: [
    'dvm_polar_dusk',
    'dvm_isolume_elevator',
    'dvm_krill_vanguard',
    'dvm_counter_illum',
    'dvm_jellies_squids',
    'dvm_largest_migration',
    'dvm_phantom_seafloor',
    'dvm_swim_bladders',
    'dvm_sleeping_predators',
    'dvm_dawn_alarm',
    'dvm_predawn_retreat',
    'dvm_carbon_pump',
  ],
  bubble_net: [
    'bubblenet_spiral_dive',
    'bubblenet_krill_baitball',
    'bubblenet_flanker_guard',
    'bubblenet_boyle_curtain',
    'bubblenet_acoustic_wall',
    'bubblenet_tightening_net',
    'bubblenet_trumpet_call',
    'bubblenet_jaw_gape',
    'bubblenet_trumpet_lunge',
    'bubblenet_clamped_pouch',
    'bubblenet_baleen_sieve',
    'bubblenet_tongue_press',
  ],
};

/**
 * Pure single-source-of-truth world coordinate resolver for all 60 Rare Ocean Episode
 * spotlight features across Brinicle, Hydrothermal, Whale Fall, DVM, and Bubble-Net.
 * Shared by `simEngine` viewport checks, `OceanRenderer`, and unit tests.
 */
export function resolveEpisodeFeatureWorldPos(
  state: SimulationState,
  episode: RareEpisodeId,
  featureKey: EpisodeSpotlightFeatureKey
): { x: number; depth: number; visible: boolean } {
  const ep = state.episode;
  if (!ep || ep.kind !== episode) {
    return { x: 0, depth: 0, visible: false };
  }

  const findNearest = (kinds: readonly string[]): { x: number; depth: number } | null => {
    let best: { x: number; depth: number } | null = null;
    let bestDist = Infinity;
    for (const c of state.creatures) {
      if (!kinds.includes(c.data.kind)) continue;
      const dist = Math.abs(c.x - ep.anchorX);
      if (dist < bestDist) {
        bestDist = dist;
        best = { x: c.x, depth: c.depth };
      }
    }
    return best;
  };

  if (ep.kind === 'brinicle') {
    switch (featureKey) {
      case 'brinicle_sea_ice_rejection':
        return { x: ep.anchorX, depth: ep.ceilingDepth + 2, visible: true };
      case 'brinicle_supercooled_brine':
      case 'brinicle_density_plunge':
      case 'brinicle_crystal_tip':
        return { x: ep.anchorX, depth: ep.tipDepth, visible: true };
      case 'brinicle_ice_chimney':
      case 'brinicle_freezing_physics':
        return {
          x: ep.anchorX,
          depth: ep.ceilingDepth + (ep.tipDepth - ep.ceilingDepth) * 0.52,
          visible: true,
        };
      case 'brinicle_seabed_touchdown':
        return { x: ep.anchorX, depth: ep.shelfDepth - 3, visible: true };
      case 'brinicle_frost_web':
        return {
          x: ep.anchorX + Math.min(Math.max(40, ep.webRadiusPx * 0.65), 125),
          depth: ep.shelfDepth - 2,
          visible: true,
        };
      case 'brinicle_benthic_encase':
      case 'brinicle_haline_halo': {
        const benthic = findNearest(['sea_star', 'sea_urchin']);
        return benthic
          ? { x: benthic.x, depth: benthic.depth, visible: true }
          : { x: ep.anchorX - 88, depth: ep.shelfDepth - 2, visible: true };
      }
      case 'brinicle_icefish_dodge':
      case 'brinicle_icefish_escape': {
        const fish = findNearest(['icefish']);
        return fish
          ? { x: fish.x, depth: fish.depth, visible: true }
          : { x: ep.anchorX + 120, depth: ep.shelfDepth - 14, visible: true };
      }
    }
  }

  if (ep.kind === 'hydrothermal') {
    const primary = ep.chimneys.find((c) => c.isPrimary) ?? ep.chimneys[0];
    const secondary = ep.chimneys.find((c) => !c.isPrimary) ?? primary;
    const primaryDx = primary?.dx ?? 0;
    const primaryHeightM = (primary?.heightPx ?? 148) / Math.max(1, state.pxPerMeter);
    const plumeHeightM = ep.plumeHeightPx / Math.max(1, state.pxPerMeter);
    switch (featureKey) {
      case 'vent_rift_crack':
        return { x: ep.anchorX + (secondary?.dx ?? -95), depth: ep.seafloorDepth - 4, visible: true };
      case 'vent_sulfide_chimney':
      case 'vent_pressure_wall':
        return {
          x: ep.anchorX + primaryDx,
          depth: ep.seafloorDepth - primaryHeightM * 0.45,
          visible: true,
        };
      case 'vent_supercritical_plume':
      case 'vent_thermal_gradient':
        return {
          x: ep.anchorX + primaryDx,
          depth: ep.seafloorDepth - primaryHeightM,
          visible: true,
        };
      case 'vent_black_smoke':
        return {
          x: ep.anchorX + primaryDx,
          depth: ep.seafloorDepth - primaryHeightM - plumeHeightM * 0.48,
          visible: true,
        };
      case 'vent_yeti_farming':
      case 'vent_goldilocks_zone': {
        const crab = findNearest(['yeti_crab']);
        return crab
          ? { x: crab.x, depth: crab.depth, visible: true }
          : { x: ep.anchorX - 75, depth: ep.seafloorDepth - 4, visible: true };
      }
      case 'vent_bacteria_snow':
        return { x: ep.anchorX + 42, depth: ep.seafloorDepth - 15, visible: true };
      case 'vent_chemosynthesis':
      case 'vent_europa_blueprint': {
        const worm = findNearest(['giant_tube_worm']);
        return worm
          ? { x: worm.x, depth: worm.depth, visible: true }
          : { x: ep.anchorX + 85, depth: ep.seafloorDepth - 8, visible: true };
      }
      case 'vent_ghost_octopus': {
        const octo = findNearest(['octopus', 'shrimp']);
        return octo
          ? { x: octo.x, depth: octo.depth, visible: true }
          : { x: ep.anchorX + 135, depth: ep.seafloorDepth - 12, visible: true };
      }
    }
  }

  if (ep.kind === 'whalefall') {
    switch (featureKey) {
      case 'whalefall_pod_vigil':
      case 'whalefall_abyssal_sink':
        return { x: ep.anchorX, depth: ep.carcassDepth, visible: true };
      case 'whalefall_final_breath':
        return { x: ep.anchorX + 75, depth: Math.max(2, ep.carcassDepth - 3), visible: true };
      case 'whalefall_scent_plume':
        return { x: ep.anchorX + 125, depth: ep.seafloorDepth - 18, visible: true };
      case 'whalefall_scavengers': {
        const scav = findNearest(['shark', 'hagfish']);
        return scav
          ? { x: scav.x, depth: scav.depth, visible: true }
          : { x: ep.anchorX - 65, depth: ep.seafloorDepth - 12, visible: true };
      }
      case 'whalefall_giant_isopods': {
        const iso = findNearest(['isopod', 'rattail']);
        return iso
          ? { x: iso.x, depth: iso.depth, visible: true }
          : { x: ep.anchorX + 60, depth: ep.seafloorDepth - 5, visible: true };
      }
      case 'whalefall_ivory_skeleton':
      case 'whalefall_stepping_stone':
        return { x: ep.anchorX - 24, depth: ep.seafloorDepth - 6, visible: true };
      case 'whalefall_osedax':
      case 'whalefall_lipid_harvest':
        return { x: ep.anchorX + 14, depth: ep.seafloorDepth - 7, visible: true };
      case 'whalefall_sulfide_mats':
      case 'whalefall_reef':
        return { x: ep.anchorX + 42, depth: ep.seafloorDepth - 8, visible: true };
    }
  }

  if (ep.kind === 'dvm') {
    switch (featureKey) {
      case 'dvm_polar_dusk':
      case 'dvm_sleeping_predators':
      case 'dvm_dawn_alarm':
        return { x: ep.anchorX - 90, depth: Math.max(8, ep.isolumeDepthM - 34), visible: true };
      case 'dvm_isolume_elevator':
      case 'dvm_largest_migration':
      case 'dvm_predawn_retreat':
      case 'dvm_carbon_pump':
        return { x: ep.anchorX, depth: ep.isolumeDepthM, visible: true };
      case 'dvm_krill_vanguard': {
        const krill = findNearest(['krill']);
        return krill
          ? { x: krill.x, depth: krill.depth, visible: true }
          : { x: ep.anchorX + 68, depth: Math.max(12, ep.isolumeDepthM - 20), visible: true };
      }
      case 'dvm_counter_illum':
      case 'dvm_swim_bladders': {
        const lant = findNearest(['lanternfish']);
        return lant
          ? { x: lant.x, depth: lant.depth, visible: true }
          : { x: ep.anchorX - 42, depth: ep.isolumeDepthM + 4, visible: true };
      }
      case 'dvm_jellies_squids': {
        const gel = findNearest(['comb_jelly', 'jellyfish']);
        return gel
          ? { x: gel.x, depth: gel.depth, visible: true }
          : { x: ep.anchorX + 85, depth: ep.isolumeDepthM + 22, visible: true };
      }
      case 'dvm_phantom_seafloor':
        return { x: ep.sonarEchoWaveX, depth: ep.isolumeDepthM, visible: true };
    }
  }

  if (ep.kind === 'bubble_net') {
    switch (featureKey) {
      case 'bubblenet_spiral_dive':
      case 'bubblenet_krill_baitball':
        return { x: ep.anchorX, depth: ep.baitballDepthM, visible: true };
      case 'bubblenet_flanker_guard':
        return { x: ep.anchorX - 78, depth: ep.flankerDepthM, visible: true };
      case 'bubblenet_boyle_curtain':
      case 'bubblenet_acoustic_wall':
        return {
          x: ep.anchorX + ep.spiralRadiusPx * 0.72,
          depth: (ep.baitballDepthM + ep.leadWhaleDepthM) * 0.5,
          visible: true,
        };
      case 'bubblenet_tightening_net':
        return {
          x: ep.anchorX - ep.spiralRadiusPx * 0.68,
          depth: ep.baitballDepthM + 4,
          visible: true,
        };
      case 'bubblenet_trumpet_call':
      case 'bubblenet_jaw_gape':
      case 'bubblenet_trumpet_lunge':
        return { x: ep.anchorX, depth: Math.max(2, ep.leadWhaleDepthM), visible: true };
      case 'bubblenet_clamped_pouch':
      case 'bubblenet_baleen_sieve':
      case 'bubblenet_tongue_press':
        return { x: ep.anchorX + 24, depth: Math.max(4, ep.leadWhaleDepthM), visible: true };
    }
  }

  return { x: 0, depth: 0, visible: false };
}

export type ExperienceCycleItem =
  | { kind: 'diver'; diver: DiverSpecies }
  | { kind: 'episode'; episode: RareEpisodeId };

/** Ordered 9-experience cycle (`4 Hero Hunters -> 5 Rare Ocean Episodes`) used by shortcut `E`. */
export const EXPERIENCE_CYCLE_ORDER: readonly ExperienceCycleItem[] = [
  { kind: 'diver', diver: 'whale' },
  { kind: 'diver', diver: 'seal' },
  { kind: 'diver', diver: 'weddell' },
  { kind: 'diver', diver: 'narwhal' },
  { kind: 'episode', episode: 'brinicle' },
  { kind: 'episode', episode: 'hydrothermal' },
  { kind: 'episode', episode: 'whalefall' },
  { kind: 'episode', episode: 'dvm' },
  { kind: 'episode', episode: 'bubble_net' },
];

/** Returns the next experience after the active diver/episode across the full 9-item loop. */
export function getNextExperienceInCycle(
  activeDiver: DiverSpecies,
  activeEpisode: RareEpisodeId | null
): ExperienceCycleItem {
  const curIdx = activeEpisode
    ? EXPERIENCE_CYCLE_ORDER.findIndex(
        (item) => item.kind === 'episode' && item.episode === activeEpisode
      )
    : EXPERIENCE_CYCLE_ORDER.findIndex(
        (item) => item.kind === 'diver' && item.diver === activeDiver
      );
  const nextIdx = curIdx >= 0 ? (curIdx + 1) % EXPERIENCE_CYCLE_ORDER.length : 0;
  return EXPERIENCE_CYCLE_ORDER[nextIdx]!;
}

/** Resolves the target mode for a user-initiated Replay action (hover Replay chip or `R` hotkey). */
export function resolveReplayMode(activeEpisodeKind: RareEpisodeId | null): {
  mode: DiveMode;
  allowSurpriseEpisode: boolean;
} {
  if (activeEpisodeKind !== null) {
    return { mode: activeEpisodeKind, allowSurpriseEpisode: false };
  }
  return { mode: 'random', allowSurpriseEpisode: false };
}
