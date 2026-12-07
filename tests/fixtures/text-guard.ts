/**
 * Hand-kept identity & claims table for `tests/runtime-text.test.ts` (`plans/fixes/runtime-text-guard`).
 *
 * - IDENTITY_TOKENS: words tied to one kind of animal or place, with the experiences allowed to show them.
 * - BANNED_CLAIMS: each experience's Cut / Refuted wording from its DESIGN.md Science Claims Table. When a
 *   design marks a claim Cut or Refuted, the same change adds its phrase here.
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

/** Cut / Refuted wording per experience, from each DESIGN.md Science Claims Table (case-insensitive). */
export const BANNED_CLAIMS: Partial<Record<ExperienceId, readonly string[]>> = {
  // diver-c-cuviers-beaked-whale C8 (Refuted: lung collapse does not prevent the bends); -50% O₂ has no source.
  [d('beaked_whale')]: ['No Bends', 'prevents the bends', '-50% O₂'],
  // episode-24-bottlenose-dolphin C4 / C5 (Weakened → Hedge); 20261206 review Fix 3.
  [e('dolphin_mud_ring')]: ['refuse to swim', 'intercept them in mid-air', 'division of labor', 'panic', '< 0.4 s'],
  // episode-10-giant-larvacean C11 (Cut: no escape door or hatch).
  [e('larvacean_mucus_palace')]: ['through an escape door', 'escape hatch'],
  // episode-20-sailfish C6 (Refuted as first worded).
  [e('sailfish_invisible_sword')]: ['slash lasts'],
};

/**
 * Leaks already shipping on 2026-12-07, each as `<experience> | <token label> | <masked line>`, so the guard starts
 * green without hiding new ones. Fix them under their own fix spec and delete the entries in the same change.
 * Groups found on 2026-12-07:
 * - Gemini response rule 5 says "the polar ocean creature" for every experience (`ts/chatContext.ts`).
 * - The Gemini live-scene card names the surface zone "Antarctic Surface" (`OCEAN_ZONES[0]`) for every hero,
 *   and says "climbing back toward the polar surface for fresh air" on ascent, also for the bluefin tuna.
 * - The narwhal's prey list includes the Antarctic Deep-Sea Octopus.
 * - The glide tooltip says "Fluke Effort" / "strokes flukes or flippers" for seals, penguin, turtle and tuna.
 * - The leatherback's HUD sonar line shows the sperm whale's click rate and kHz.
 */
export const KNOWN_LEAKS: readonly string[] = [
  "diver:beaked_whale | Antarctic | gemini.depthLabel: Antarctic Surface • # m",
  "diver:beaked_whale | Antarctic | gemini.desc: Our Cuvier’s Beaked Whale (Ziphius cavirostris) is currently gliding through the Antarctic Surface at # m. Ask anything about the dive, the ocean physics, or the creatures around you!",
  "diver:beaked_whale | Antarctic | gemini.prompt: - Exhibit Notes: Our Cuvier’s Beaked Whale (Ziphius cavirostris) is currently gliding through the Antarctic Surface at # m. Ask anything about the dive, the ocean physics, or the creatures around you!",
  "diver:beaked_whale | Antarctic | gemini.prompt: - Habitat / Zone: Antarctic Surface • # m",
  "diver:beaked_whale | Polar | gemini.desc: Our Cuvier’s Beaked Whale (Ziphius cavirostris) is currently climbing back toward the polar surface for fresh air. Ask anything about the dive, the ocean physics, or the creatures around you!",
  "diver:beaked_whale | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "diver:beaked_whale | Polar | gemini.prompt: - Exhibit Notes: Our Cuvier’s Beaked Whale (Ziphius cavirostris) is currently climbing back toward the polar surface for fresh air. Ask anything about the dive, the ocean physics, or the creatures around you!",
  "diver:bluefin_tuna | Air breathing | gemini.desc: Our Pacific Bluefin Tuna (Thunnus orientalis) is currently climbing back toward the polar surface for fresh air. Ask anything about the dive, the ocean physics, or the creatures around you!",
  "diver:bluefin_tuna | Air breathing | gemini.prompt: - Exhibit Notes: Our Pacific Bluefin Tuna (Thunnus orientalis) is currently climbing back toward the polar surface for fresh air. Ask anything about the dive, the ocean physics, or the creatures around you!",
  "diver:bluefin_tuna | Flukes | hud.glide.body: Above # m (or while hunting and ascending), the diver actively strokes flukes or flippers against buoyancy and gravity.",
  "diver:bluefin_tuna | Flukes | hud.glide.title: Active Swimming • #% Fluke Effort",
  "diver:bluefin_tuna | Polar | gemini.desc: Our Pacific Bluefin Tuna (Thunnus orientalis) is currently climbing back toward the polar surface for fresh air. Ask anything about the dive, the ocean physics, or the creatures around you!",
  "diver:bluefin_tuna | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "diver:bluefin_tuna | Polar | gemini.prompt: - Exhibit Notes: Our Pacific Bluefin Tuna (Thunnus orientalis) is currently climbing back toward the polar surface for fresh air. Ask anything about the dive, the ocean physics, or the creatures around you!",
  "diver:leatherback | Antarctic | gemini.depthLabel: Antarctic Surface • # m",
  "diver:leatherback | Antarctic | gemini.desc: Our Leatherback Sea Turtle (Dermochelys coriacea) is currently gliding through the Antarctic Surface at # m. Ask anything about the dive, the ocean physics, or the creatures around you!",
  "diver:leatherback | Antarctic | gemini.prompt: - Exhibit Notes: Our Leatherback Sea Turtle (Dermochelys coriacea) is currently gliding through the Antarctic Surface at # m. Ask anything about the dive, the ocean physics, or the creatures around you!",
  "diver:leatherback | Antarctic | gemini.prompt: - Habitat / Zone: Antarctic Surface • # m",
  "diver:leatherback | Click sonar | hud.sonar: #/s • # kHz",
  "diver:leatherback | Flukes | hud.glide.body: Above # m (or while hunting and ascending), the diver actively strokes flukes or flippers against buoyancy and gravity.",
  "diver:leatherback | Flukes | hud.glide.title: Active Swimming • #% Fluke Effort",
  "diver:leatherback | Flukes | hud.glide.title: Sleep Mode • #% Fluke Effort",
  "diver:leatherback | Polar | gemini.desc: Our Leatherback Sea Turtle (Dermochelys coriacea) is currently climbing back toward the polar surface for fresh air. Ask anything about the dive, the ocean physics, or the creatures around you!",
  "diver:leatherback | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "diver:leatherback | Polar | gemini.prompt: - Exhibit Notes: Our Leatherback Sea Turtle (Dermochelys coriacea) is currently climbing back toward the polar surface for fresh air. Ask anything about the dive, the ocean physics, or the creatures around you!",
  "diver:narwhal | Antarctic | gemini.depthLabel: Antarctic Surface • # m",
  "diver:narwhal | Antarctic | gemini.desc: Our Arctic Narwhal (Monodon monoceros) is currently diving down through the Antarctic Surface toward # m. Ask anything about the dive, the ocean physics, or the creatures around you!",
  "diver:narwhal | Antarctic | gemini.desc: Our Arctic Narwhal (Monodon monoceros) is currently gliding through the Antarctic Surface at # m. Ask anything about the dive, the ocean physics, or the creatures around you!",
  "diver:narwhal | Antarctic | gemini.desc: Our Arctic Narwhal (Monodon monoceros) is currently repositioning to # m for the next prey (Antarctic Deep-Sea Octopus). Ask anything about the dive, the ocean physics, or the creatures around you!",
  "diver:narwhal | Antarctic | gemini.prompt: - Exhibit Notes: Our Arctic Narwhal (Monodon monoceros) is currently diving down through the Antarctic Surface toward # m. Ask anything about the dive, the ocean physics, or the creatures around you!",
  "diver:narwhal | Antarctic | gemini.prompt: - Exhibit Notes: Our Arctic Narwhal (Monodon monoceros) is currently gliding through the Antarctic Surface at # m. Ask anything about the dive, the ocean physics, or the creatures around you!",
  "diver:narwhal | Antarctic | gemini.prompt: - Exhibit Notes: Our Arctic Narwhal (Monodon monoceros) is currently repositioning to # m for the next prey (Antarctic Deep-Sea Octopus). Ask anything about the dive, the ocean physics, or the creatures around you!",
  "diver:narwhal | Antarctic | gemini.prompt: - Habitat / Zone: Antarctic Surface • # m",
  "diver:narwhal | Antarctic | story.text: Climbing upward from # m closer toward the surface, our Arctic Narwhal scans shallower waters for an Antarctic Deep-Sea Octopus!",
  "diver:narwhal | Antarctic | story.text: Our agile Arctic Narwhal returns to the open Arctic ice lead for fresh air after catching # prey (Greenland Halibut, Antarctic Deep-Sea Octopus, Arctic Cod) down to # meters!",
  "diver:narwhal | Antarctic | story.title: Rising to # m for Antarctic Deep-Sea Octopus!",
  "diver:penguin | Flukes | hud.glide.body: Above # m (or while hunting and ascending), the diver actively strokes flukes or flippers against buoyancy and gravity.",
  "diver:penguin | Flukes | hud.glide.title: Active Swimming • #% Fluke Effort",
  "diver:penguin | Flukes | hud.glide.title: Sleep Mode • #% Fluke Effort",
  "diver:penguin | Flukes | spotlight.text: Below # m, beating flukes stir bioluminescent plankton into a glowing cyan wake—which is why deep divers switch to silent Glide Mode to stay hidden!",
  "diver:penguin | Flukes | story.text: Below # m, beating flukes stir bioluminescent plankton into a glowing cyan wake—which is why deep divers switch to silent Glide Mode to stay hidden!",
  "diver:seal | Flukes | gemini.prompt: - Locomotion: GLIDE MODE (negative-buoyancy freefall after lung collapse • #% Fluke Effort • ~#% O₂ savings)",
  "diver:seal | Flukes | hud.glide.body: Above # m (or while hunting and ascending), the diver actively strokes flukes or flippers against buoyancy and gravity.",
  "diver:seal | Flukes | hud.glide.title: Active Swimming • #% Fluke Effort",
  "diver:seal | Flukes | hud.glide.title: Negative Buoyancy • #% Fluke Effort • -#% O₂",
  "diver:seal | Flukes | hud.glide.title: Sleep Mode • #% Fluke Effort",
  "diver:seal | Flukes | spotlight.text: Below # m, beating flukes stir bioluminescent plankton into a glowing cyan wake—which is why deep divers switch to silent Glide Mode to stay hidden!",
  "diver:seal | Flukes | story.text: Below # m, beating flukes stir bioluminescent plankton into a glowing cyan wake—which is why deep divers switch to silent Glide Mode to stay hidden!",
  "diver:weddell | Flukes | gemini.prompt: - Locomotion: GLIDE MODE (negative-buoyancy freefall after lung collapse • #% Fluke Effort • ~#% O₂ savings)",
  "diver:weddell | Flukes | hud.glide.body: Above # m (or while hunting and ascending), the diver actively strokes flukes or flippers against buoyancy and gravity.",
  "diver:weddell | Flukes | hud.glide.title: Active Swimming • #% Fluke Effort",
  "diver:weddell | Flukes | hud.glide.title: Negative Buoyancy • #% Fluke Effort • -#% O₂",
  "diver:weddell | Flukes | hud.glide.title: Sleep Mode • #% Fluke Effort",
  "episode:barreleye_thief | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "episode:blue_whale_gulp | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "episode:brine_pool | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "episode:coral_spawning | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "episode:cuttlefish_hypnosis | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "episode:dolphin_mud_ring | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "episode:electric_ray_battery | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "episode:gannet_plunge_dive | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "episode:hammerhead_breath_hold | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "episode:humboldt_squid_double_life | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "episode:iguana_cold_dive | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "episode:larvacean_mucus_palace | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "episode:manta_ricochet | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "episode:mantis_shrimp_strike | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "episode:octopus_long_watch | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "episode:sailfish_invisible_sword | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "episode:swordfish_bullet_time | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
  "episode:thresher_whip | Polar | gemini.prompt: #. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the polar ocean creature or phenomenon on screen.",
];
