/**
 * Hand-kept identity & claims table for `tests/runtime-text.test.ts` (`plans/fixed/runtime-text-guard`).
 *
 * - IDENTITY_TOKENS: words tied to one kind of animal or place, with the experiences allowed to show them.
 * - BANNED_CLAIMS: each experience's Cut / Refuted wording from its DESIGN.md Science Claims Table. Stage 2a
 *   (`/build`) adds each experience's Cut/Refuted phrases here once its ExperienceId exists.
 * - KNOWN_LEAKS: leaks that already ship, listed line by line so the guard starts green without hiding new
 *   ones. Each entry fails the test once the text is gone, so the list only shrinks.
 */
import type { DiverSpecies, RareEpisodeId } from '../../ts/types.js';

export type ExperienceId = `diver:${DiverSpecies}` | `episode:${RareEpisodeId}`;

export function experienceId(kind: 'diver', id: DiverSpecies): ExperienceId;
export function experienceId(kind: 'episode', id: RareEpisodeId): ExperienceId;
export function experienceId(kind: 'diver' | 'episode', id: string): ExperienceId {
  return `${kind}:${id}` as ExperienceId;
}

const d = (id: DiverSpecies): ExperienceId => `diver:${id}`;
const e = (id: RareEpisodeId): ExperienceId => `episode:${id}`;

/** Southern Ocean / Antarctic experiences. */
const ANTARCTIC: readonly ExperienceId[] = [
  d('whale'),
  d('seal'),
  d('weddell'),
  d('penguin'),
  e('brinicle'),
  e('hydrothermal'),
  e('whalefall'),
  e('dvm'),
  e('bubble_net'),
  e('orca_wave_wash'),
];
const ARCTIC: readonly ExperienceId[] = [d('narwhal')];
const POLAR: readonly ExperienceId[] = [...ANTARCTIC, ...ARCTIC];

/**
 * Experiences whose visible animals breathe air. Episodes whose hero is a polar diver (`createEpisodeTripState`
 * hands them `whale` / `seal` / `weddell`) count too, since that diver is on screen.
 */
const AIR_BREATHERS: readonly ExperienceId[] = [
  d('whale'),
  d('seal'),
  d('weddell'),
  d('narwhal'),
  d('penguin'),
  d('leatherback'),
  d('beaked_whale'),
  e('brinicle'),
  e('hydrothermal'),
  e('whalefall'),
  e('dvm'),
  e('bubble_net'),
  e('orca_wave_wash'),
  e('blue_whale_gulp'),
  e('iguana_cold_dive'),
  e('gannet_plunge_dive'),
  e('dolphin_mud_ring'),
];

/** Whales and dolphins: the only animals here with flukes. */
const CETACEANS: readonly ExperienceId[] = [
  d('whale'),
  d('narwhal'),
  d('beaked_whale'),
  e('whalefall'),
  e('dvm'),
  e('hydrothermal'),
  e('bubble_net'),
  e('orca_wave_wash'),
  e('blue_whale_gulp'),
  e('dolphin_mud_ring'),
];

/** Toothed whales that echolocate, plus episodes where the sperm whale diver or one of them is on screen. */
const ECHOLOCATORS: readonly ExperienceId[] = [
  d('whale'),
  d('narwhal'),
  d('beaked_whale'),
  e('dvm'),
  e('hydrothermal'),
  e('whalefall'),
  e('dolphin_mud_ring'),
  e('orca_wave_wash'),
  e('humboldt_squid_double_life'),
];

export interface IdentityToken {
  label: string;
  /** Tested against the text only (after the `source: ` prefix). */
  pattern: RegExp;
  allowed: readonly ExperienceId[];
  why: string;
}

export const IDENTITY_TOKENS: readonly IdentityToken[] = [
  {
    label: 'Antarctic',
    pattern: /\bAntarctic(a)?\b|\bSouthern Ocean\b/i,
    allowed: ANTARCTIC,
    why: 'Antarctic / Southern Ocean experiences only',
  },
  {
    label: 'Arctic',
    pattern: /(?<!Ant)\bArctic\b/i,
    allowed: ARCTIC,
    why: 'Arctic experiences only',
  },
  {
    label: 'Polar',
    pattern: /\bpolar\b/i,
    allowed: POLAR,
    why: 'polar experiences only',
  },
  {
    label: 'Sperm whale',
    pattern: /\bsperm whales?\b|\bspermaceti\b/i,
    allowed: [d('whale'), e('dvm'), e('hydrothermal'), e('whalefall'), e('humboldt_squid_double_life')],
    why: 'the sperm whale diver, or episodes where a sperm whale is on screen',
  },
  {
    label: 'Click sonar',
    pattern: /\d\s*kHz\b|\becholocation clicks?\b|\bbiosonar\b|\bclicks?\/s\b|\/s • Click\b/i,
    allowed: ECHOLOCATORS,
    why: 'toothed whales that echolocate',
  },
  {
    label: 'Air breathing',
    pattern: /\bfresh air\b|\blung volume\b|\bblowhole\b|\bexhaled\b/i,
    allowed: AIR_BREATHERS,
    why: 'air-breathing animals only',
  },
  {
    label: 'Gills',
    pattern: /\bgills?\b/i,
    allowed: [
      d('bluefin_tuna'),
      e('thresher_whip'),
      e('swordfish_bullet_time'),
      e('manta_ricochet'),
      e('electric_ray_battery'),
      e('hammerhead_breath_hold'),
      e('sailfish_invisible_sword'),
      e('barreleye_thief'),
      e('octopus_long_watch'),
      e('humboldt_squid_double_life'),
      e('cuttlefish_hypnosis'),
      e('mantis_shrimp_strike'),
      e('brine_pool'),
    ],
    why: 'gill-breathing animals only (brine pool: the rim mussels\' gill symbionts)',
  },
  {
    label: 'Flukes',
    pattern: /\bflukes?\b/i,
    allowed: CETACEANS,
    why: 'only whales and dolphins have flukes',
  },
  {
    label: 'Whiskers',
    pattern: /\bwhiskers?\b/i,
    allowed: [d('seal'), d('weddell'), e('dvm'), e('hydrothermal'), e('brinicle'), e('orca_wave_wash')],
    why: 'seals only',
  },
  {
    label: 'Elephant seal',
    pattern: /\belephant seals?\b/i,
    allowed: [d('seal'), e('dvm'), e('hydrothermal'), e('whalefall')],
    why: 'the elephant seal diver, or episodes where it is on screen',
  },
];

/**
 * `index.html` elements whose own text the guard skips (`plans/fixed/known-text-leaks` Group 7): placeholders the
 * app overwrites for the active hero before anyone sees them, and the landing intro, which names the whole app's
 * range ("From sunlit polar ice shelves to pitch-black abyssal trenches…"). Everything else in `index.html` is shown
 * for every experience, so it may not carry any identity token.
 */
export const INDEX_HTML_ALLOWED: readonly string[] = [
  'id="brand-title"',
  'id="brand-subtitle"',
  'id="zone-name"',
  'id="glide-tooltip-title"',
  'id="globe-place"',
  'id="globe-tooltip-title"',
  'id="globe-tooltip-region"',
  'id="globe-tooltip-why"',
  'id="label-lungs-text"',
  'class="hero-copy"',
];

/** Absolute "no bends" wording that `plans/fixed/no-bends-claim` replaced with "N₂ Limited" / "lowers the risk of the bends". */
const NO_BENDS_CLAIMS: readonly string[] = [
  'No Bends',
  'prevents the bends',
  'never gets "the bends"',
  'never suffers the bends',
  'preventing decompression sickness',
  'cannot enter blood',
  'prevent nitrogen bubbles',
  // plans/fixed/xray-pill-followup: the house short label is "N₂ Limited"; "Low N₂" reads as "little nitrogen in the lungs".
  'Low N₂',
];

/** Cut / Refuted wording per experience, from each DESIGN.md Science Claims Table (case-insensitive). */
export const BANNED_CLAIMS: Partial<Record<ExperienceId, readonly string[]>> = {
  // diver-c-cuviers-beaked-whale C8 (Refuted: lung collapse does not prevent the bends); -50% O₂ has no source.
  [d('beaked_whale')]: ['No Bends', 'prevents the bends', '-50% O₂'],
  // plans/fixed/no-bends-claim (Moore & Early 2004; Hooker et al. 2012): lung collapse lowers, but does not remove, bends risk.
  [d('whale')]: NO_BENDS_CLAIMS,
  [d('seal')]: NO_BENDS_CLAIMS,
  [d('weddell')]: NO_BENDS_CLAIMS,
  [d('narwhal')]: NO_BENDS_CLAIMS,
  [d('leatherback')]: NO_BENDS_CLAIMS,
  // episode-24-bottlenose-dolphin C4 / C5 (Weakened → Hedge); 20261206 review Fix 3.
  [e('dolphin_mud_ring')]: ['refuse to swim', 'intercept them in mid-air', 'division of labor', 'panic', '< 0.4 s'],
  // episode-10-giant-larvacean C11 (Cut: no escape door or hatch).
  [e('larvacean_mucus_palace')]: ['through an escape door', 'escape hatch'],
  // episode-20-sailfish C6 (Refuted as first worded).
  [e('sailfish_invisible_sword')]: ['slash lasts'],
};

/**
 * Leaks already shipping, each as `<experience> | <token label> | <masked line>`, so the guard can start green
 * without hiding new ones. Fix them under their own fix spec and delete the entries in the same change.
 * The 71 entries found on 2026-12-07 were all fixed by `plans/fixed/known-text-leaks`; keep it empty.
 */
export const KNOWN_LEAKS: readonly string[] = [];
