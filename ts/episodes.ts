// Pure marine physics & state-machine progression for Rare Ocean Episodes

import type {
  BrinicleState,
  DiverSpecies,
  EpisodeHazard,
  EpisodeState,
  HydrothermalState,
  RareEpisodeId,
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

/** Returns the active physical obstacle corridor for wildlife avoidance during an episode. */
export function getEpisodeHazard(ep: EpisodeState): EpisodeHazard | null {
  if (ep.kind === 'brinicle') {
    if (ep.tipDepth <= 10) return null;
    return {
      x: ep.anchorX,
      minDepth: ep.ceilingDepth,
      maxDepth: ep.tipDepth,
      halfWidthPx: ep.chimneyRadiusPx + 24,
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
 * - Elephant Seal / Sperm Whale -> Antarctic Hydrothermal Black Smokers
 * - Arctic Narwhal -> null (preserves Arctic Baffin Bay ecosystem authenticity)
 */
export function maybePickRareEpisode(
  diver: DiverSpecies,
  rng: () => number = Math.random
): RareEpisodeId | null {
  if (rng() >= 0.12) return null;
  if (diver === 'weddell') return 'brinicle';
  if (diver === 'seal' || diver === 'whale') return 'hydrothermal';
  return null;
}
