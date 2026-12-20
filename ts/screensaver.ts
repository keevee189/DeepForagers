import { DIVER_SPECS } from './divers.js';
import { EPISODE_CATALOG } from './episodeData.js';
import type { DiverSpecies, RareEpisodeId } from './types.js';

export const SCREENSAVER_PILL_VISIBLE_MS = 3_000;
export const SCREENSAVER_CROSSFADE_SEC = 0.6;
/** Touch prompt auto-resumes the reel after this long with no answer (kiosk-safe). */
export const SCREENSAVER_TOUCH_PROMPT_MS = 10_000;
/** Prompt buttons ignore activations this soon after opening, so the opening tap cannot press one. */
export const SCREENSAVER_TOUCH_PROMPT_ARM_MS = 300;

export type ScreensaverClipId = RareEpisodeId | DiverSpecies;

/** Curated highlight clip window for one Rare Ocean Episode in Ocean Reel screensaver mode. */
export interface ScreensaverClipSpec {
  readonly episodeId: RareEpisodeId;
  /** Episode `elapsed` seconds to fast-step to before starting the clip. */
  readonly startSec: number;
  /** Clip duration in seconds (`7–9 s`; up to `12 s` for replay-touching clips). */
  readonly durationSec: number;
  /** Whether Radiographic X-Ray is auto-enabled for this anatomy-star clip. */
  readonly xray: boolean;
  /** Short internal highlight tag (debug / tests only; never shown on canvas). */
  readonly label: string;
}

/** Curated highlight clip spec for one Hero Forager dive in Ocean Reel screensaver mode. */
export interface ScreensaverDiverClipSpec {
  readonly diver: DiverSpecies;
  readonly mode: 'typical' | 'deep';
  readonly stepIndex: 0 | 1 | 2 | 3;
  readonly durationSec: number;
  readonly xray: boolean;
  readonly label: string;
}

/**
 * Curated highlight registry for every Rare Ocean Episode.
 * Typed against `RareEpisodeId` so TypeScript enforces coverage for every shipped episode.
 */
export const SCREENSAVER_CLIPS: Readonly<Record<RareEpisodeId, ScreensaverClipSpec>> = {
  brinicle: {
    episodeId: 'brinicle',
    startSec: 22,
    durationSec: 8,
    xray: false,
    label: 'Sinking brine icicle freezing sea stars',
  },
  hydrothermal: {
    episodeId: 'hydrothermal',
    startSec: 21,
    durationSec: 8,
    xray: false,
    label: 'Black smoker plume & vent shrimp',
  },
  whalefall: {
    episodeId: 'whalefall',
    startSec: 26,
    durationSec: 8,
    xray: false,
    label: 'Deep-sea scavengers on a whale fall',
  },
  dvm: {
    episodeId: 'dvm',
    startSec: 24,
    durationSec: 8,
    xray: false,
    label: 'Twilight-zone vertical migration swarm',
  },
  bubble_net: {
    episodeId: 'bubble_net',
    startSec: 52,
    durationSec: 8,
    xray: false,
    label: 'Humpback spiral bubble-net lunge',
  },
  orca_wave_wash: {
    episodeId: 'orca_wave_wash',
    startSec: 53,
    durationSec: 8,
    xray: false,
    label: 'Pod synchronized wave-wash off ice floe',
  },
  brine_pool: {
    episodeId: 'brine_pool',
    startSec: 26,
    durationSec: 8,
    xray: false,
    label: 'Underwater brine-lake shoreline & eel',
  },
  barreleye_thief: {
    episodeId: 'barreleye_thief',
    startSec: 28,
    durationSec: 8,
    xray: true,
    label: 'Rotating green tubular eyes in glass dome',
  },
  thresher_whip: {
    episodeId: 'thresher_whip',
    startSec: 42,
    durationSec: 9,
    xray: false,
    label: 'Overhead tail-whip & stun',
  },
  blue_whale_gulp: {
    episodeId: 'blue_whale_gulp',
    startSec: 51,
    durationSec: 8,
    xray: false,
    label: 'Ventral-pleat lunge gulp through krill',
  },
  iguana_cold_dive: {
    episodeId: 'iguana_cold_dive',
    startSec: 27,
    durationSec: 8,
    xray: false,
    label: 'Underwater algae grazing in cold surge',
  },
  swordfish_bullet_time: {
    episodeId: 'swordfish_bullet_time',
    startSec: 58,
    durationSec: 9,
    xray: true,
    label: 'Heated-eye X-Ray hunt',
  },
  gannet_plunge_dive: {
    episodeId: 'gannet_plunge_dive',
    startSec: 56,
    durationSec: 8,
    xray: false,
    label: 'Plunge dive into sardine ball',
  },
  cuttlefish_hypnosis: {
    episodeId: 'cuttlefish_hypnosis',
    startSec: 34,
    durationSec: 8,
    xray: false,
    label: 'Travelling chromatophore hypnosis bands',
  },
  mantis_shrimp_strike: {
    episodeId: 'mantis_shrimp_strike',
    startSec: 63,
    durationSec: 9,
    xray: true,
    label: 'Saddle-spring latch & strike',
  },
  manta_ricochet: {
    episodeId: 'manta_ricochet',
    startSec: 33,
    durationSec: 8,
    xray: false,
    label: 'Cyclone filter-feeding spiral',
  },
  electric_ray_battery: {
    episodeId: 'electric_ray_battery',
    startSec: 34,
    durationSec: 8,
    xray: true,
    label: 'Electric-organ column discharge',
  },
  hammerhead_breath_hold: {
    episodeId: 'hammerhead_breath_hold',
    startSec: 61,
    durationSec: 8,
    xray: true,
    label: 'Cold-water deep-dive X-Ray',
  },
  sailfish_invisible_sword: {
    episodeId: 'sailfish_invisible_sword',
    startSec: 60,
    durationSec: 9,
    xray: false,
    label: 'Bill slash through baitball',
  },
  octopus_long_watch: {
    episodeId: 'octopus_long_watch',
    startSec: 106,
    durationSec: 8,
    xray: false,
    label: 'The Release — hatchlings drift away',
  },
  humboldt_squid_double_life: {
    episodeId: 'humboldt_squid_double_life',
    startSec: 62,
    durationSec: 8,
    xray: false,
    label: 'Flash & Strike — red-white flashing hunt',
  },
  larvacean_mucus_palace: {
    episodeId: 'larvacean_mucus_palace',
    startSec: 40,
    durationSec: 8,
    xray: false,
    label: 'The Pump — water through a mucus palace',
  },
  coral_spawning: {
    episodeId: 'coral_spawning',
    startSec: 60,
    durationSec: 8,
    xray: false,
    label: 'The Inverted Snowstorm — upward rose-gold coral bundles',
  },
  dolphin_mud_ring: {
    episodeId: 'dolphin_mud_ring',
    startSec: 94,
    durationSec: 8,
    xray: false,
    label: 'Airborne Leap — silver mullet arcing over the mud ring',
  },
};

/** Curated highlight registry for every Hero Forager (typed against `DiverSpecies`, so a new diver needs a clip). */
export const SCREENSAVER_DIVER_CLIPS: Readonly<Record<DiverSpecies, ScreensaverDiverClipSpec>> = {
  whale: {
    diver: 'whale',
    mode: 'deep',
    stepIndex: 2,
    durationSec: 8,
    xray: false,
    label: 'Sperm Whale — abyssal giant-squid hunt',
  },
  seal: {
    diver: 'seal',
    mode: 'deep',
    stepIndex: 2,
    durationSec: 8,
    xray: true,
    label: 'Elephant Seal — deep-dive spleen & bradycardia X-Ray',
  },
  weddell: {
    diver: 'weddell',
    mode: 'typical',
    stepIndex: 2,
    durationSec: 8,
    xray: false,
    label: 'Weddell Seal — under-ice foraging',
  },
  narwhal: {
    diver: 'narwhal',
    mode: 'typical',
    stepIndex: 2,
    durationSec: 8,
    xray: false,
    label: 'Arctic Narwhal — pack-ice tusk & sonar hunt',
  },
  penguin: {
    diver: 'penguin',
    mode: 'typical',
    stepIndex: 2,
    durationSec: 8,
    xray: false,
    label: 'Emperor Penguin — micro-bubble speed chase',
  },
  leatherback: {
    diver: 'leatherback',
    mode: 'deep',
    stepIndex: 2,
    durationSec: 8,
    xray: false,
    label: 'Leatherback Sea Turtle — twilight-zone jellyfish hunt',
  },
  beaked_whale: {
    diver: 'beaked_whale',
    mode: 'deep',
    stepIndex: 2,
    durationSec: 8,
    xray: true,
    label: 'Cuvier’s Beaked Whale — 3,000 m piston-tongue suction',
  },
  bluefin_tuna: {
    diver: 'bluefin_tuna',
    mode: 'deep',
    stepIndex: 2,
    durationSec: 8,
    xray: true,
    label: 'Pacific Bluefin Tuna — hot muscle engine & cold heart',
  },
};

export function isScreensaverDiver(id: ScreensaverClipId): id is DiverSpecies {
  return Object.prototype.hasOwnProperty.call(SCREENSAVER_DIVER_CLIPS, id);
}

export interface ScreensaverEditorialTitle {
  readonly eyebrow: 'HERO FORAGER' | 'DEEP-SEA STORY';
  readonly title: string;
}

/** Candidate C top-left documentary title copy for an Episode Highlights clip. */
export function getScreensaverEditorialTitle(clipId: ScreensaverClipId): ScreensaverEditorialTitle {
  if (isScreensaverDiver(clipId)) {
    return {
      eyebrow: 'HERO FORAGER',
      title: DIVER_SPECS[clipId].chatLabel,
    };
  }
  return {
    eyebrow: 'DEEP-SEA STORY',
    title: EPISODE_CATALOG[clipId].title,
  };
}

/**
 * Pure Fisher–Yates shuffle-bag of every screensaver clip (all Rare Ocean Episodes + all Hero Foragers).
 * Guarantees the first entry is never `avoidFirst` so consecutive bags never back-to-back repeat.
 */
export function createScreensaverBag(
  rng: () => number,
  avoidFirst: ScreensaverClipId | null
): ScreensaverClipId[] {
  const keys: ScreensaverClipId[] = [
    ...(Object.keys(SCREENSAVER_CLIPS) as RareEpisodeId[]),
    ...(Object.keys(SCREENSAVER_DIVER_CLIPS) as DiverSpecies[]),
  ];
  for (let i = keys.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = keys[i]!;
    keys[i] = keys[j]!;
    keys[j] = tmp;
  }
  if (avoidFirst !== null && keys.length > 1 && keys[0] === avoidFirst) {
    const swapIdx = 1 + Math.floor(rng() * (keys.length - 1));
    const tmp = keys[0]!;
    keys[0] = keys[swapIdx]!;
    keys[swapIdx] = tmp;
  }
  return keys;
}

export type ReelTapAction = 'ignore' | 'reveal_pill' | 'open_prompt';

/**
 * Decides what a pointer release on the running reel does.
 * Mouse keeps the desktop behaviour (reveal the pill); a touch or pen tap off the pill's buttons opens the
 * "Leave the Ocean Reel?" prompt; taps on a pill button are left to that button; nothing reacts while the prompt is open.
 */
export function classifyReelTap(input: {
  readonly pointerType: string;
  readonly onPillControl: boolean;
  readonly promptOpen: boolean;
}): ReelTapAction {
  if (input.promptOpen) return 'ignore';
  if (input.pointerType !== 'touch' && input.pointerType !== 'pen') return 'reveal_pill';
  return input.onPillControl ? 'ignore' : 'open_prompt';
}
