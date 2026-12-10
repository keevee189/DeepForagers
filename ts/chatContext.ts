/**
 * @fileoverview Pure shared Gemini Sidekick prompt grounding, starter chips, payload validation,
 * rate limiting, and Read-Aloud speech chunking. Zero DOM or Node dependencies so browser,
 * server, and unit tests share one source of truth.
 */

import { DIVER_SPECS, VALID_DIVER_SPECIES } from './divers.js';
import {
  EPISODE_CATALOG,
  LARVACEAN_FLOOR_DEPTH_M,
  LARVACEAN_FLOOR_DEPTH_TEXT,
  LARVACEAN_FLOOR_PRESSURE_TEXT,
} from './episodes.js';
import type { DiverSpecies, RareEpisodeId } from './types.js';

export type ChatEntityKind = 'diver' | 'prey' | 'creature' | 'episode_feature' | 'scene' | 'story_log';

export interface StoryLogEntry {
  icon?: string;
  timeLabel: string;
  title: string;
  text: string;
  phase?: string;
  depthMeters?: number;
  oxygenPct?: number;
  bpm?: number;
  chapter?: number;
  chapterCount?: number;
}

export type GeminiZoneTheme = 'sunlight' | 'twilight' | 'midnight';

export interface ScienceHighlightToken {
  text: string;
  highlight: boolean;
}

export interface ChatEntitySnapshot {
  entityKind: ChatEntityKind;
  entityId: string;
  name: string;
  depthLabel: string;
  description: string;
  interaction: string;
  huntFact?: string;
  activeDiver: DiverSpecies;
  phase: string;
  episodeKind?: RareEpisodeId | null;
  episodeChapter?: string | null;
  currentDepthMeters: number;
  pressureAtm: number;
  tempC: number;
  xrayMode: boolean;
  glideActive?: boolean;
  flukeEffortPct?: number;
}

/**
 * Water temperature as shown to the guide and in the chat header, or `null` where no sourced value exists:
 * Ep 10's only sourced temperature is ~9 °C at ~100 m (C19), so the falling sinker gets none (like the HUD).
 */
export function chatWaterTempText(snapshot: Pick<ChatEntitySnapshot, 'episodeKind' | 'currentDepthMeters' | 'tempC'>): string | null {
  if (snapshot.episodeKind === 'larvacean_mucus_palace' && snapshot.currentDepthMeters > 120) return null;
  return `${snapshot.tempC.toFixed(1)}°C`;
}

export type ChatScreenshotMimeType = 'image/jpeg' | 'image/webp' | 'image/png';

export interface ChatScreenshot {
  data: string;
  mimeType: ChatScreenshotMimeType;
}

export interface ChatRequestPayload {
  question: string;
  snapshot: ChatEntitySnapshot;
  previousInteractionId?: string;
  screenshot?: ChatScreenshot;
  storyLog?: StoryLogEntry[];
}

export type ValidationResult =
  | { ok: true; data: ChatRequestPayload }
  | { ok: false; error: string };

export interface RateLimitCheck {
  allowed: boolean;
  retryAfterSec: number;
  remaining: number;
}

export const DEFAULT_GEMINI_MODEL = 'gemini-4-hydrogen';
export const DEFAULT_FALLBACK_GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const MAX_QUESTION_LENGTH = 600;
export const MAX_SCREENSHOT_BASE64_LENGTH = 160_000;
export const MAX_BODY_BYTES = 196_608;
export const MAX_STORY_LOG_ENTRIES = 30;

export interface ModelGenerationConfig {
  thinking_level: 'minimal' | 'low';
  max_output_tokens: number;
}

/**
 * Selects safe thinking_level and token budget per Gemini model family.
 * Flash-Lite supports 'minimal' thinking; Gemini 4 models require 'low'+ with headroom for thinking tokens.
 */
export function getGenerationConfigForModel(model: string): ModelGenerationConfig {
  if (model.toLowerCase().includes('flash-lite')) {
    return {
      thinking_level: 'minimal',
      max_output_tokens: 1024,
    };
  }
  return {
    thinking_level: 'low',
    max_output_tokens: 2048,
  };
}

/**
 * Detects transient capacity or quota exhaustion errors (HTTP 429 / 503) safe for zero-delta fallback.
 */
export function isRetryableCapacityError(errOrMessage: unknown): boolean {
  let msg = '';
  if (errOrMessage && typeof errOrMessage === 'object') {
    const record = errOrMessage as { status?: unknown; message?: unknown };
    if (record.status === 429 || record.status === 503) {
      return true;
    }
    if (typeof record.message === 'string') {
      msg = record.message;
    } else {
      msg = String(errOrMessage);
    }
  } else if (errOrMessage !== undefined && errOrMessage !== null) {
    msg = String(errOrMessage);
  }

  return /(?:^|\D)(?:429|503)(?:\D|$)|high demand|overloaded|rate limit|quota|resource_exhausted|timed out/i.test(
    msg
  );
}

const VALID_ENTITY_KINDS: ReadonlySet<string> = new Set([
  'diver',
  'prey',
  'creature',
  'episode_feature',
  'scene',
  'story_log',
]);

const VALID_EPISODE_KINDS: ReadonlySet<string> = new Set([
  'brinicle',
  'hydrothermal',
  'whalefall',
  'dvm',
  'bubble_net',
  'orca_wave_wash',
  'brine_pool',
  'barreleye_thief',
  'thresher_whip',
  'blue_whale_gulp',
  'iguana_cold_dive',
  'swordfish_bullet_time',
  'gannet_plunge_dive',
  'cuttlefish_hypnosis',
  'mantis_shrimp_strike',
  'manta_ricochet',
  'electric_ray_battery',
  'hammerhead_breath_hold',
  'sailfish_invisible_sword',
  'octopus_long_watch',
  'humboldt_squid_double_life',
  'larvacean_mucus_palace',
  'coral_spawning',
  'dolphin_mud_ring',
]);

/**
 * Formats the live Living Ocean Atlas scene & clicked entity (and optional turn-by-turn dive story log)
 * into an information-dense, grounded system instruction.
 */
export function buildSystemInstruction(
  snapshot: ChatEntitySnapshot,
  storyLog?: readonly StoryLogEntry[]
): string {
  const diverSpec = DIVER_SPECS[snapshot.activeDiver];
  const diverName = diverSpec?.chatLabel ?? snapshot.activeDiver;
  const headerLabel =
    snapshot.entityKind === 'story_log'
      ? 'DIVE STORY DEBRIEF SESSION:'
      : snapshot.entityKind === 'scene'
        ? 'CURRENT LIVE OCEAN SCENE:'
        : 'CURRENT CLICKED SUBJECT:';
  const lines: string[] = [
    'You are the Gemini Marine Guide inside Living Ocean Atlas, an interactive ocean exhibit for curious explorers, students, and families.',
    '',
    'RESPONSE RULES (FOLLOW STRICTLY):',
    '1. Structure the first reply in a conversation into 2 clear paragraphs separated by a blank line: Paragraph 1 (Brief Scene Intro — 1–2 sentences max) briefly grounds the live subject and moment on screen (depth, pressure, temp, diver, or dive phase) without burying the answer; Paragraph 2 (Direct, Information-Dense Answer) begins immediately after the blank line with a direct, science-rich answer using **bold** highlights for key scientific terms, numbers, or mechanisms. On follow-up turns in the same conversation, jump straight into the direct answer unless live telemetry directly adds to it.',
    '2. Answer EVERY question in the user’s message: if the user asks 3 or more distinct sub-questions in one query, you may add a concise Paragraph 3 so every single sub-question is addressed thoroughly—avoid curt one-liners or long bulleted essays.',
    '3. Pack real marine biology, physiology, and deep-sea physics into your explanation (such as pressure in atmospheres, myoglobin, bradycardia, echolocation, or chemosynthesis), translating extreme numbers into vivid everyday comparisons without talking down to the reader.',
    '4. Anchor your explanation to the live telemetry and scene on screen right now (depth, pressure, temperature, dive phase, X-Ray physiology, or rare episode) whenever relevant. If a live canvas screenshot is attached, use it to identify visual features the user asks about (such as seafloor glass sponges, sonar arcs, X-Ray organs, or silhouettes), while relying on the telemetry below for exact numbers.',
    '5. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the animal or phenomenon on screen.',
    '',
    headerLabel,
    `- Name: ${snapshot.name} (${snapshot.entityKind}, id=${snapshot.entityId})`,
    `- Habitat / Zone: ${snapshot.depthLabel}`,
    `- Exhibit Notes: ${snapshot.description}`,
    `- Diver Interaction: ${snapshot.interaction}`,
  ];

  if (snapshot.huntFact && snapshot.huntFact.trim().length > 0) {
    lines.push(`- Hunting / Science Fact: ${snapshot.huntFact}`);
  }

  const epMeta = snapshot.episodeKind ? EPISODE_CATALOG[snapshot.episodeKind] : null;
  lines.push(
    '',
    'LIVE DIVE TELEMETRY RIGHT NOW:',
    epMeta
      ? `- Active Exhibit Subject: ${epMeta.featureFact.name} (${epMeta.location.name})`
      : `- Active Diver: ${diverName}`,
    `- Current Dive Phase: ${snapshot.phase}`,
    // Ep 21 has no sourced den depth (C24): never hand the guide the internal camera depth/pressure as numbers.
    snapshot.episodeKind === 'octopus_long_watch'
      ? '- Depth: shallow rocky den (exact depth unknown) | Water Temp: ~10°C'
      : // Ep 10 landing: the canyon floor is 1,000–3,600 m (C13), so never hand the guide a bare floor depth.
        snapshot.episodeKind === 'larvacean_mucus_palace' && snapshot.currentDepthMeters >= LARVACEAN_FLOOR_DEPTH_M
        ? `- Depth: canyon floor (${LARVACEAN_FLOOR_DEPTH_TEXT}; exact depth not shown) | Pressure: ${LARVACEAN_FLOOR_PRESSURE_TEXT} | Water Temp: no exact value shown`
        : `- Depth: ${snapshot.currentDepthMeters} m | Pressure: ${snapshot.pressureAtm} atm | Water Temp: ${chatWaterTempText(snapshot) ?? 'colder with depth (no exact value shown)'}`,
    `- X-Ray Physiology View: ${snapshot.xrayMode ? 'ON (internal organs visible)' : 'OFF'}`
  );

  if (snapshot.episodeKind && epMeta) {
    const epTitle = epMeta.title;
    lines.push(
      `- Active Rare Episode: ${epTitle}${snapshot.episodeChapter ? ` — Chapter: ${snapshot.episodeChapter}` : ''}`
    );
    if (snapshot.episodeKind === 'octopus_long_watch') {
      lines.push(...OCTOPUS_GUIDE_NOTES);
    }
    if (snapshot.episodeKind === 'larvacean_mucus_palace') {
      lines.push(...LARVACEAN_GUIDE_NOTES);
    }
    if (snapshot.episodeKind === 'dolphin_mud_ring') {
      lines.push(...DOLPHIN_GUIDE_NOTES);
    }
  }

  if (snapshot.xrayMode && diverSpec && !snapshot.episodeKind) {
    if (snapshot.activeDiver === 'bluefin_tuna') {
      lines.push(
        `- Ram-Ventilation & Regional Endothermy: Obligate 24/7 ram ventilator (continuous gill water flow, no breath-hold lung store); countercurrent retia mirabilia keep deep red swimming muscle up to +10–20°C warmer than ambient water while the gill-fed heart remains near ambient water temperature.`
      );
    } else {
      const stores = diverSpec.oxygenStores;
      lines.push(
        `- Oxygen Store Partitioning: ${stores.musclePct}% Muscle Myoglobin, ${stores.bloodPct}% Blood Hemoglobin, ${stores.lungPct}% ${snapshot.activeDiver === 'penguin' ? 'Rigid Lungs & Air Sacs' : 'Lungs'}`
      );
    }
    if (snapshot.activeDiver === 'leatherback') {
      lines.push(
        `- Leatherback Reptile Physics: ~600 kg gigantothermy (+18°C core vs cold Nova Scotia water from size, thick fat, and nonstop wing-flight swimming); countercurrent flipper-base heat exchangers; flexible 7-ridge dermal shell & folding windpipe; backward-pointing esophageal papillae throat ratchet gripping jellyfish while seawater squirts out.`
      );
    } else if (snapshot.activeDiver === 'penguin') {
      lines.push(
        `- Avian Deep-Diving Physics: Inhales before plunging; compressible air sacs + rigid lungs (45% O₂), crimson pectoral flight keel (25% O₂), flattened-cornea underwater vision, ~15 bpm bradycardia down to ~12 mmHg O₂, 4-second ice-shelf micro-naps, and a compressed plumage air-coat flushed into drag-cutting micro-bubbles at ~45 m to outrun Leopard seals and rocket +2 m onto fast ice.`
      );
    } else if (snapshot.currentDepthMeters >= diverSpec.negativeBuoyancyThresholdM) {
      lines.push(
        snapshot.activeDiver === 'beaked_whale'
          ? `- Alveolar Collapse: Progressive alveolar compression below ${diverSpec.negativeBuoyancyThresholdM} m sharply limits further N₂ uptake at depth (though panicked ascents can still trigger gas-bubble emboli)`
          : `- Alveolar Collapse Shield: Alveoli collapsed flat past ${diverSpec.negativeBuoyancyThresholdM} m — air shunted into rigid cartilage trachea sharply limiting N₂ uptake (lowers but does not remove bends risk)`
      );
    }
  }

  if (snapshot.glideActive) {
    const strokeEffort = diverSpec?.stroke.effort ?? 'Stroke';
    lines.push(
      snapshot.activeDiver === 'beaked_whale'
        ? `- Locomotion: GLIDE MODE (negative-buoyancy freefall after lung compression • ${snapshot.flukeEffortPct ?? 0}% ${strokeEffort} Effort)`
        : `- Locomotion: GLIDE MODE (negative-buoyancy freefall after lung collapse • ${snapshot.flukeEffortPct ?? 0}% ${strokeEffort} Effort • saves oxygen: gliding cut Weddell seals' dive energy cost by roughly 10–60%, depending on dive depth)`
    );
  }

  if (storyLog && storyLog.length > 0) {
    lines.push(
      '',
      'DIVE STORY LOG (CHRONOLOGICAL — TURN BY TURN):',
      'The user is reviewing this exact sequence of story beats from the current trip. Reference specific timestamps, depths, vitals, and causal connections across beats when answering:'
    );
    storyLog.slice(-MAX_STORY_LOG_ENTRIES).forEach((entry, idx) => {
      const metaParts: string[] = [entry.timeLabel];
      if (entry.depthMeters !== undefined) {
        metaParts.push(`Depth: ${entry.depthMeters} m`);
      }
      if (entry.oxygenPct !== undefined) {
        metaParts.push(`O₂: ${entry.oxygenPct}%`);
      }
      if (entry.bpm !== undefined) {
        metaParts.push(`Heart Rate: ${entry.bpm} bpm`);
      }
      if (entry.phase) {
        metaParts.push(`Phase: ${entry.phase}`);
      }
      lines.push(`${idx + 1}. [${metaParts.join(' | ')}] ${entry.title} — ${entry.text}`);
    });
  }

  return lines.join('\n');
}

/**
 * Episode 21 science guardrails for the Gemini guide: the approved wordings of the DESIGN.md §4 Science
 * Claims Table (Use / Hedge rows only), so the chat never overstates what the episode shows.
 */
/** Ep 10 guide notes: only DESIGN.md §4 claims marked Use / Hedge, with their hedges. */
export const LARVACEAN_GUIDE_NOTES: readonly string[] = [
  '- Episode Science Notes (blue-tailed giant larvacean, Bathochordaeus mcnutti; keep to these facts and hedges):',
  '  • Adults are about 3–10 cm long including the tail ("about the size of your finger"). The house of mucus can grow more than a metre across, more than ten times the animal’s length.',
  '  • Larvaceans are tunicates: they keep a notochord (a stiff rod, like an early backbone) in the tail as adults. Tunicates are among our closest relatives without a backbone.',
  '  • B. mcnutti was named in 2017 by MBARI scientists after Marcia McNutt; it has a shimmering blue tail margin (natural colour, not bioluminescence). It lives mostly at 90–120 m; the genus lives in the upper ~400 m.',
  '  • The tail beats slowly (about one beat a second) to pump water. A coarse outer wall keeps big bits out; a finer inner filter, roughly fist-sized, gathers bacteria and tiny specks of food for the mouth.',
  '  • Katija et al. 2017: about 43 L/h is typical for large animals; the best measured was about 76 L/h, from one big B. mcnutti, which beat the previous record for any zooplankton filter feeder (salps). Do not call it a trait of the whole species or "the fastest animal".',
  '  • At their busiest, giant larvaceans could filter their whole layer of Monterey Bay in about two weeks (about 500 days at average rates).',
  '  • Scientists think each house lasts about a day (inferred, not measured). When the filters clog, it wriggles out and swims free; there is no known escape door in giant larvaceans. A new house starts as a folded start on its trunk, made by a special house-making skin.',
  '  • The empty house ("sinker") collapses and can sink about 800 m a day; many midwater and seafloor animals feed on it. In Monterey Bay sinkers may carry up to a third of the carbon reaching the deep floor (regional, not ocean-wide).',
  '  • In tests they swallowed microplastic particles and packed them into fecal pellets. Scientists think the outer house may also act as a shield (hypothesis).',
  '  • Setting: ~100 m in outer Monterey Bay, ~9 °C, ~11 atm. MBARI studies them with ROVs and a laser instrument (DeepPIV) because the houses are too fragile to collect.',
];

export const DOLPHIN_GUIDE_NOTES: readonly string[] = [
  '- Episode Science Notes (coastal bottlenose dolphin mud-ring feeding, Tursiops truncatus; keep to these facts and hedges):',
  '  • Startled mullet leap into the air over the muddy curtain to escape; they do NOT aim for the dolphins’ mouths, and only some land within reach of waiting catchers.',
  '  • One ring-maker dolphin beats its tail against pale carbonate mud (< 1 m mud banks in Florida Bay; 3.4–14.1 m, mean ~8.0 m ring trails measured by Ramos et al. 2022 in Chetumal–Corozal Bay) while podmates line the perimeter.',
  '  • Dolphins focus clicks through the fatty melon and receive echoes via mandibular fats and the thin pan bone—but dense suspended mud clouds scatter high-frequency sound rather than letting sonar see cleanly through thick silt.',
  '  • Mud-ring feeding is a rare localized coastal skill (documented mainly in Florida Bay and Chetumal–Corozal Bay), not a behavior all bottlenose dolphins perform.',
];

export const OCTOPUS_GUIDE_NOTES: readonly string[] = [
  '- Episode Science Notes (giant Pacific octopus, Enteroctopus dofleini; keep to these facts and hedges):',
  '  • One of the biggest octopuses on Earth, usually about as heavy as a big dog (~15 kg). Do not quote arm-span records.',
  '  • Lives only a few years (about 3–5) and has babies just once. Hunts crabs, clams and more, often at night (it also hunts by day). It can drill a tiny hole through a shell and inject saliva.',
  '  • In an aquarium, one even caught a small shark (spiny dogfish); do not claim this happens in the wild.',
  '  • A mother lays tens of thousands of eggs (fifty thousand or more), each about the size of a grain of rice, in strings of a few hundred hung from the den ceiling.',
  '  • She broods for about 5–10 months (longer in colder water), never leaves, never eats, blows fresh water over the eggs and strokes them clean, and chases away egg thieves. She grows thinner and paler, and dies soon after the babies hatch. Tell this gently.',
  '  • Optic glands: in a small Caribbean octopus (Octopus hummelincki, Wodinsky 1977) removing the two optic glands made mothers stop brooding, eat again and live longer; in the California two-spot octopus (Wang et al. 2022) the glands change cholesterol-based steroid hormones after breeding. Always say "in octopuses" or name those species; never claim it was measured in this species.',
  '  • In octopuses, most nerve cells live in the arms (studied in the common octopus). Three hearts and copper-based blue blood.',
  '  • Hatchlings are tiny paralarvae that swim up toward the light and drift in the plankton for months; only a few grow up. Do not give a hatchling size or a survival percentage.',
  '  • Deep-sea record: one Graneledone boreopacifica mother brooded for 53 months (more than four years) at ~1,400 m in Monterey Canyon (Robison et al. 2014). At the Octopus Garden (~3,200 m, Davidson Seamount) pearl octopus mothers brood near warm seeps, cutting brooding to ~1.8 years (Barry et al. 2023).',
  '  • Setting: a shallow rocky den in cold (~10 °C) Puget Sound water. The exact den depth is not known: never state a depth in metres or a pressure in atm for her den.',
];

/**
 * Returns 3 tailored one-tap starter questions for the clicked creature, diver, prey, or episode phenomenon.
 */
export function getStarterChips(snapshot: ChatEntitySnapshot): readonly [string, string, string] {
  if (snapshot.entityKind === 'story_log') {
    if (snapshot.episodeKind) {
      return [
        'Summarize the full story of this episode!',
        'Why did these events unfold in this order?',
        'What was the most extreme physics moment here?',
      ];
    }
    return [
      'Summarize this dive story from start to finish!',
      'How did depth, O₂, and heart rate change together?',
      'Which adaptation saved the diver the most energy?',
    ];
  }

  if (snapshot.entityId === 'black_smoker') {
    return [
      "Why doesn't 380°C water boil down here?",
      'How do Yeti Crabs farm food without sun?',
      'What does 241 atm of pressure feel like?',
    ];
  }

  if (snapshot.entityId === 'brinicle_chimney') {
    return [
      'How can liquid water be colder than ice?',
      'Why does the super-salty brine sink?',
      'Can sea stars escape the freezing icicle?',
    ];
  }

  if (snapshot.entityId === 'whalefall_reef') {
    return [
      'Why do whales prop up weak pod members?',
      'How do Osedax worms eat solid bone?',
      'How can one whale feed the abyss for 50 years?',
    ];
  }

  if (snapshot.entityId === 'dvm_layer') {
    return [
      'Why did WWII sonar mistake this for a seafloor?',
      'How do belly lights erase a fish’s shadow?',
      'Why do Sperm Whales sleep standing straight up?',
    ];
  }

  if (snapshot.entityId === 'bubble_net_pod') {
    return [
      'How does Boyle’s Law turn rising air into a net?',
      'Why do humpbacks emit a 120 dB trumpet call?',
      'How do accordion pleats and keratin baleen filter 15,000 gallons?',
    ];
  }

  if (snapshot.entityId === 'orca_wave_pod') {
    return [
      'Why do Type B1 Antarctic orcas spy-hop beside ice floes?',
      'How do four orcas combine their wakes into one wave?',
      'Do mother orcas teach wave-washing to their calves?',
    ];
  }

  if (snapshot.entityId === 'orca_wave_seal') {
    return [
      'How does a Weddell seal escape wave-washing orcas?',
      'Why is thick anchored fast ice safer than a drifting floe?',
      'How long can a Weddell seal hold its breath under the ice?',
    ];
  }

  if (snapshot.entityId === 'orca_wave_crest') {
    return [
      'What is constructive wave interference in plain words?',
      'Why do the orcas dive right underneath the floe as the wave hits?',
      'How do fluke-slap bubble bursts help during the hunt?',
    ];
  }

  if (snapshot.entityId === 'orca_wave_floe') {
    return [
      'Why is that glowing turquoise shelf hiding underwater?',
      'Why does the pod make multiple passes to shrink the floe?',
      'What makes solid fast ice different from a drifting floe?',
    ];
  }

  if (snapshot.entityId === 'barreleye_dome') {
    return [
      'Why did scientists miss the glass dome for 70 years?',
      'How does a fluid-filled skull shield eyes from stings?',
      'Wait—are those two dark dots above its mouth nostrils?',
    ];
  }

  if (snapshot.entityId === 'barreleye_eyes') {
    return [
      'How do emerald lenses filter out 475 nm blue skylight?',
      'Why do its eyes swivel 90° upward to 0° forward?',
      'How does green vision break lanternfish camouflage?',
    ];
  }

  if (snapshot.entityId === 'barreleye_siphonophore') {
    return [
      'How can a 10 m siphonophore actually be hundreds of clones?',
      'Why do its tentacles flash pink when prey hits them?',
      'How does the barreleye steal food without getting stung?',
    ];
  }

  if (snapshot.entityId === 'barreleye_prey') {
    return [
      'Why is this copepod easier to spot through green lenses?',
      'What happens after a siphonophore tentacle snares a crustacean?',
      'How does the barreleye aim its tiny mouth upward to nip it?',
    ];
  }

  if (snapshot.entityId === 'thresher_tail') {
    return [
      'How fast does a thresher shark whip its scythe tail underwater?',
      'Why is its upper tail lobe as long as its whole body?',
      'How does spine recoil catapult the tail straight over its head?',
    ];
  }

  if (snapshot.entityId === 'thresher_cavitation') {
    return [
      'What is cavitation, and could a tail slap cause it?',
      'Why do bubbles sometimes appear at a thresher’s tail tip?',
      'Why does cavitation happen easier at 22 m than down deep?',
    ];
  }

  if (snapshot.entityId === 'thresher_pectorals') {
    return [
      'Why does the thresher stall on its pectoral fins before whipping?',
      'How does pitching nose-down store elastic energy in its spine?',
      'How quickly can the whole overhead tail strike finish?',
    ];
  }

  if (snapshot.entityId === 'thresher_baitball') {
    return [
      'Why do sardines pack into a tight spinning baitball?',
      'How many sardines can one overhead tail-whip stun at once?',
      'Why do glittering silver scales drift after a whip impact?',
    ];
  }

  if (snapshot.entityId === 'bluewhale_pouch') {
    return [
      'How can a whale’s throat hold its own body weight of water?',
      'Does a blue whale suck in its food, or ram it?',
      'Why does an open mouth slow the whale down like a parachute?',
    ];
  }

  if (snapshot.entityId === 'bluewhale_baleen') {
    return [
      'What is baleen made of, and how does it trap krill?',
      'How does the whale push the water back out of its mouth?',
      'How long does it take to filter one giant gulp?',
    ];
  }

  if (snapshot.entityId === 'bluewhale_krill') {
    return [
      'How can the biggest animal survive on krill only 2 cm long?',
      'Why do krill gather in such dense swarms here?',
      'How much krill does a blue whale eat in one day?',
    ];
  }

  if (snapshot.entityId === 'bluewhale_heart') {
    return [
      'How can a blue whale’s heart beat only 2 times a minute?',
      'How big is a blue whale’s heart?',
      'Why does its heart race when it reaches the surface?',
    ];
  }

  if (snapshot.entityId === 'iguana_body') {
    return [
      'How can a cold-blooded lizard survive diving in cold water?',
      'Why does it warm up faster than it cools down?',
      'Why is black skin so useful for a marine iguana?',
    ];
  }

  if (snapshot.entityId === 'iguana_claws') {
    return [
      'How do its claws stop the waves from washing it away?',
      'Does the marine iguana use its legs to swim?',
      'How deep can a marine iguana dive?',
    ];
  }

  if (snapshot.entityId === 'iguana_salt_gland') {
    return [
      'Why does a marine iguana sneeze out salt?',
      'Where does all that salt come from?',
      'What is the white crust on its head?',
    ];
  }

  if (snapshot.entityId === 'iguana_algae') {
    return [
      'What kind of seaweed do marine iguanas eat?',
      'Why does so much seaweed grow around Fernandina Island?',
      'What happens to marine iguanas when the seaweed dies off?',
    ];
  }

  if (snapshot.entityId === 'swordfish_heater') {
    return [
      'How can a muscle make heat instead of movement?',
      'Why does the swordfish only heat its eyes and brain?',
      'Do other fish have heaters too?',
    ];
  }

  if (snapshot.entityId === 'swordfish_eye') {
    return [
      'Why do warm eyes see fast motion better?',
      'How big is a swordfish eye?',
      'What does “bullet-time” vision really mean?',
    ];
  }

  if (snapshot.entityId === 'swordfish_bill') {
    return [
      'How does a swordfish use its sword?',
      'How is a swordfish’s bill different from a marlin’s?',
      'Why doesn’t an adult swordfish have teeth?',
    ];
  }

  if (snapshot.entityId === 'swordfish_squid') {
    return [
      'Why do deep-sea squid glow?',
      'How do squid swim so fast?',
      'Why is it so dark 500 m down?',
    ];
  }

  if (snapshot.entityId === 'gannet_airbags') {
    return [
      'How do air sacs under the skin work like airbags?',
      'Why doesn’t a gannet’s neck break at 100 km/h?',
      'What happens to the airbags as the gannet dives deeper?',
    ];
  }

  if (snapshot.entityId === 'gannet_beak_skull') {
    return [
      'How does a gannet breathe with sealed nostrils?',
      'Why does a conical beak slice into water so cleanly?',
      'How do its clear third eyelids work as underwater goggles?',
    ];
  }

  if (snapshot.entityId === 'gannet_wings') {
    return [
      'Why does a gannet fold its wings into an M-shape mid-dive?',
      'How can a flying bird also use its wings as underwater flippers?',
      'How fast can a Cape Gannet hit the water?',
    ];
  }

  if (snapshot.entityId === 'gannet_baitball') {
    return [
      'What causes South Africa’s giant Sardine Run?',
      'How do dolphins help Cape Gannets reach the sardines?',
      'Why do gannets swallow sardines underwater instead of at the surface?',
    ];
  }

  if (snapshot.entityId === 'cuttlefish_skin') {
    return [
      'How can a color-blind cuttlefish match a colorful reef?',
      'How does the Passing Cloud wave hypnotize a crab?',
      'How fast can a cuttlefish raise its 3D skin papillae?',
    ];
  }

  if (snapshot.entityId === 'cuttlefish_cuttlebone') {
    return [
      'How does a cuttlebone work like a buoyancy tank?',
      'Why do cuttlefish have three hearts and blue copper blood?',
      'What does the undulating ribbon skirt fin do?',
    ];
  }

  if (snapshot.entityId === 'cuttlefish_tentacles') {
    return [
      'How do cuttlefish tentacles shoot out in 25 milliseconds?',
      'Where do cuttlefish hide their two long feeding tentacles?',
      'What is a cuttlefish’s parrot-like beak made of?',
    ];
  }

  if (snapshot.entityId === 'cuttlefish_ink_decoy') {
    return [
      'How does a cuttlefish sculpt an ink decoy (“pseudomorph”)?',
      'How fast can a cuttlefish jet backward with its siphon?',
      'Why do hundreds of thousands of cuttlefish gather in Spencer Gulf?',
    ];
  }

  if (snapshot.entityId === 'mantis_saddle_spring') {
    return [
      'How does a mantis shrimp’s meral saddle work like a crossbow?',
      'Why can’t normal muscles punch at 23 m/s underwater?',
      'How does the calcified sclerite latch hold all that elastic energy?',
    ];
  }

  if (snapshot.entityId === 'mantis_dactyl_club') {
    return [
      'Why doesn’t the mantis shrimp’s own fist shatter at 1,500 N?',
      'How does spiral Bouligand armor stop micro-cracks from spreading?',
      'How fast does the dactyl club accelerate compared to a bullet?',
    ];
  }

  if (snapshot.entityId === 'mantis_cavitation_flash') {
    return [
      'How can a shrimp punch create a 4,700°C flash of light underwater?',
      'Why does a cavitation bubble deal a second hit 0.5 ms later?',
      'What happens to water pressure right behind a 23 m/s club?',
    ];
  }

  if (snapshot.entityId === 'mantis_trinocular_eyes') {
    return [
      'Why does a mantis shrimp have 16 photoreceptors instead of 3?',
      'How can a single stalked eye judge 3D distance with 3 pseudopupils?',
      'What is circularly polarized light and how do mantis shrimp use it?',
    ];
  }

  if (snapshot.entityId === 'manta_cephalic_lobes') {
    return [
      'Why do manta rays roll up their front “devil horns” when cruising?',
      'How do unfurled cephalic lobes funnel plankton into the mouth?',
      'Are manta ray cephalic lobes actually modified pectoral fins?',
    ];
  }

  if (snapshot.entityId === 'manta_ricochet_lobes') {
    return [
      'How does ricochet filtration catch plankton smaller than the filter gaps?',
      'Why would a normal fine-mesh sieve suffocate a ram-ventilating manta?',
      'What do the tiny micro-vortices between gill filter lobes actually do?',
    ];
  }

  if (snapshot.entityId === 'manta_pectoral_wings') {
    return [
      'How does a 4.2-meter manta ray do tight barrel-roll backflips?',
      'Why is a manta’s skeleton made of calcified cartilage instead of bone?',
      'How do mantas save energy by drafting in nose-to-tail chains?',
    ];
  }

  if (snapshot.entityId === 'manta_plankton_bloom') {
    return [
      'Why does Hanifaru Bay trap so much plankton during spring tides?',
      'Do manta cyclones really create a whirlpool, or do they corral trapped prey?',
      'Why are Maldives cyclone feeders Reef Mantas instead of Giant Oceanic Mantas?',
    ];
  }

  if (snapshot.entityId === 'electric_ray_organs') {
    return [
      'How do 450 stacked electrocytes in series generate 200 volts?',
      'Why are the ray’s electric organs wired both in series and in parallel?',
      'How does the ray recharge its biological battery after a 200 V shock?',
    ];
  }

  if (snapshot.entityId === 'electric_ray_lorenzini') {
    return [
      'How can Ampullae of Lorenzini sense a mullet’s 15-microvolt heartbeat?',
      'Why do sharks and electric rays both share these jelly-filled snout pores?',
      'Does sand block electrical signals from reaching the ray’s snout?',
    ];
  }

  if (snapshot.entityId === 'electric_ray_dipole') {
    return [
      'Why doesn’t a Marbled Electric Ray electrocute its own brain and heart?',
      'Why does seawater conduct a 200-volt dipole loop from belly to back?',
      'How does a 200 Hz electric pulse freeze a fish’s muscles instantly?',
    ];
  }

  if (snapshot.entityId === 'electric_ray_spiracles') {
    return [
      'How do dorsal spiracles let a buried electric ray breathe without inhaling sand?',
      'Where does water exit after flowing over the ray’s five ventral gill arches?',
      'Why is ambush camouflage worth the energy of staying hidden in sand?',
    ];
  }

  if (snapshot.entityId === 'sailfish_sail') {
    return [
      'How might a raised dorsal sail help a sailfish’s bill hit more accurately?',
      'How tall is a sailfish’s first dorsal fin compared to its body?',
      'Why do sailfish also flare their pelvic fins before an attack?',
    ];
  }

  if (snapshot.entityId === 'sailfish_bill') {
    return [
      'Why don’t sardines panic when a sailfish’s thin bill slips inside the school?',
      'What is the difference between a sailfish tap and a slash?',
      'Why are the tiny teeth on a sailfish’s bill worn down more on one side?',
    ];
  }

  if (snapshot.entityId === 'sailfish_pack') {
    return [
      'Why do sailfish take turns attacking a sardine ball instead of rushing all at once?',
      'How does having both lefty and righty hunters help a sailfish pack?',
      'Why do divers see sailfish flash darker just before they attack?',
    ];
  }

  if (snapshot.entityId === 'sailfish_sardines') {
    return [
      'Why do sailfish slashes wound sardines instead of killing them right away?',
      'How many attacks out of four actually end in a catch for a sailfish?',
      'What happens to wounded sardines that lag behind the baitball?',
    ];
  }

  if (snapshot.entityId === 'octopus_mother') {
    return [
      'How can such a big octopus squeeze into a small rocky den?',
      'How does an octopus drill a hole through a crab shell?',
      'Why does a giant Pacific octopus have babies only once?',
    ];
  }

  if (snapshot.entityId === 'octopus_optic_glands') {
    return [
      'What do the optic glands behind an octopus’s eyes do?',
      'What happened when scientists removed the optic glands in another octopus?',
      'Why would an octopus mother stop eating while she guards her eggs?',
    ];
  }

  if (snapshot.entityId === 'octopus_egg_strings') {
    return [
      'How does an octopus mother hang her eggs from the den ceiling?',
      'Why does she blow water over her eggs all the time?',
      'Which octopus mother guarded her eggs for more than four years?',
    ];
  }

  if (snapshot.entityId === 'octopus_hatchlings') {
    return [
      'Why do baby octopuses swim up toward the light?',
      'Why do only a few baby octopuses grow up?',
      'How long do the tiny babies drift in the plankton?',
    ];
  }

  if (snapshot.entityId === 'larvacean_hero') {
    return ['Why is its tail blue?', 'Is it related to us?', 'How big does it get?'];
  }

  if (snapshot.entityId === 'larvacean_house') {
    return ['How does the filter work?', 'How big is the house?', 'Why build it outside its body?'];
  }

  if (snapshot.entityId === 'larvacean_sinker') {
    return ['How fast does it sink?', 'Who eats it?', 'Why does it matter for carbon?'];
  }

  if (snapshot.entityId === 'humboldt_squid') {
    return [
      'How does a Humboldt squid turn its energy use down in low oxygen?',
      'Why does it have three hearts and blue copper blood?',
      'How does a giant nerve fibre fire its escape jet?',
    ];
  }

  if (snapshot.entityId === 'humboldt_beak') {
    return [
      'How can a beak be hard at the tip and soft at the base?',
      'What is suckerin?',
      'Could engineers copy the squid’s beak gradient?',
    ];
  }

  if (snapshot.entityId === 'humboldt_lanternfish') {
    return [
      'Why do lanternfish rise toward the surface at sunset?',
      'How do lanternfish make light along their bellies?',
      'Why are lanternfish the Humboldt squid’s main food in the Gulf?',
    ];
  }

  if (snapshot.entityId === 'humboldt_sperm_whale') {
    return [
      'Why doesn’t the low-oxygen layer stop a sperm whale?',
      'Why can’t squid hear most sperm whale clicks?',
      'Why doesn’t squid ink fool a sperm whale’s sonar?',
    ];
  }

  if (snapshot.entityId === 'coral_polyp_colony') {
    return [
      'How do millions of coral polyps spawn on the same nights across the reef?',
      'What is an aragonite corallite cup?',
      'Why does mass spawning overwhelm hungry reef fish?',
    ];
  }

  if (snapshot.entityId === 'coral_cryptochrome') {
    return [
      'How do cryptochrome proteins help corals detect blue moonlight?',
      'Why does rapid spring warming help pace coral spawning?',
      'Do corals only use moonlight, or sunset timing too?',
    ];
  }

  if (snapshot.entityId === 'coral_egg_bundle') {
    return [
      'Why do coral egg–sperm bundles float upward instead of sinking?',
      'What happens when bundles break open at the sea surface?',
      'Why do polyps hold bundles at their mouths before release?',
    ];
  }

  if (snapshot.entityId === 'coral_planula') {
    return [
      'How do swimming planula larvae find a good reef spot to settle?',
      'Why do planulae follow chemical cues from coralline algae?',
      'How does one settled polyp grow into a branching coral colony?',
    ];
  }

  if (snapshot.entityId === 'dolphin_ring_maker') {
    return [
      'How does one dolphin whip up an ~8-meter mud ring in Florida Bay?',
      'How do dolphins seal their blowhole underwater and choose every breath?',
      'How does echolocation work through the melon and jaw pan bone?',
    ];
  }

  if (snapshot.entityId === 'dolphin_catcher') {
    return [
      'How do the catcher dolphins coordinate around the mud ring?',
      'Why do catchers wait outside the silt wall with open mouths?',
      'Are mud-ring catches always successful, or do some mullet escape?',
    ];
  }

  if (snapshot.entityId === 'dolphin_leaping_mullet') {
    return [
      'Why do mullet leap into the air instead of swimming through the mud wall?',
      'How fast is the airborne mullet leap and mid-air snap?',
      'What happens to the mullet school once the mud curtain settles?',
    ];
  }

  if (snapshot.entityId === 'dolphin_mud_curtain') {
    return [
      'What is Florida Bay’s pale carbonate mud made of?',
      'Why does thick suspended mud scatter dolphin echolocation clicks?',
      'Why is mud-ring feeding seen mainly in Florida Bay and Belize?',
    ];
  }

  if (snapshot.entityKind === 'scene') {
    if (snapshot.episodeKind === 'dolphin_mud_ring') {
      return [
        'Why do Florida Bay dolphins build a fishing net out of mud?',
        'How does the pod split into a ring-maker and perimeter catchers?',
        'Why is mud-ring feeding a rare, localized skill?',
      ];
    }
    if (snapshot.episodeKind === 'coral_spawning') {
      return [
        'Why does coral spawning look like an inverted snowstorm?',
        'How does the full moon help corals spawn together?',
        'What happens to the pink slick after spawning night?',
      ];
    }
    if (snapshot.episodeKind === 'octopus_long_watch') {
      return [
        'Why does she stop eating?',
        'How many babies survive?',
        'Do other octopuses do this?',
      ];
    }
    if (snapshot.episodeKind === 'larvacean_mucus_palace') {
      return ['How does a mucus house work?', 'Why does it leave its house?', 'Where do the old houses go?'];
    }
    if (snapshot.episodeKind === 'humboldt_squid_double_life') {
      return [
        'Why does it hide where there’s so little oxygen?',
        'How do squid talk with light?',
        'Who hunts the Humboldt squid?',
      ];
    }
    if (snapshot.episodeKind === 'sailfish_invisible_sword') {
      return [
        'Is the 110 km/h sailfish speed real?',
        'Why don’t sardines see the sailfish’s bill?',
        'Why do sailfish take turns hunting?',
      ];
    }
    if (snapshot.episodeKind === 'hammerhead_breath_hold') {
      return [
        'Why would a shark hold its breath underwater instead of breathing through its gills?',
        'Why does the hammerhead chill sharpest at 290 m on the way UP instead of at 800 m?',
        'How does the scalloped cephalofoil help it hunt deep-sea squid within 1 meter?',
      ];
    }
    if (snapshot.episodeKind === 'electric_ray_battery') {
      return [
        'How does a Marbled Electric Ray build 200 volts from biological muscle cells?',
        'Why doesn’t the ray shock its own brain when firing a full-power stun volley?',
        'How does it hunt while buried completely beneath Sicilian seafloor sand?',
      ];
    }
    if (snapshot.episodeKind === 'manta_ricochet') {
      return [
        'How does a manta ray’s ricochet filter catch plankton without ever clogging?',
        'Why do Reef Mantas do vertical barrel-rolls and form cyclones in Hanifaru Bay?',
        'How does a manta breathe and eat continuously through its 5 gill slits?',
      ];
    }
    if (snapshot.episodeKind === 'mantis_shrimp_strike') {
      return [
        'How does a mantis shrimp punch fast enough to flash with light?',
        'Why doesn’t its Bouligand-armored fist break against snail shells?',
        'What do its 16-channel circular-polarized eyes actually see?',
      ];
    }
    if (snapshot.episodeKind === 'cuttlefish_hypnosis') {
      return [
        'How does a color-blind cuttlefish pull off instant 3D camouflage?',
        'Why do cuttlefish have three hearts and blue blood?',
        'How does the Passing Cloud light show freeze a crab?',
      ];
    }
    if (snapshot.episodeKind === 'gannet_plunge_dive') {
      return [
        'How does a Cape Gannet survive hitting the ocean at 100 km/h?',
        'Why does South Africa’s Sardine Run happen along the Wild Coast?',
        'Why do gannets swallow fish underwater before surfacing?',
      ];
    }
    if (snapshot.episodeKind === 'swordfish_bullet_time') {
      return [
        'Why does a swordfish dive so deep in the daytime?',
        'How do warm eyes give a swordfish “bullet-time” vision?',
        'How does a swordfish catch squid without teeth?',
      ];
    }
    if (snapshot.episodeKind === 'iguana_cold_dive') {
      return [
        'How does a cold-blooded lizard feed in cold water?',
        'Why does the iguana have to stop eating and swim home?',
        'Why does a marine iguana sneeze?',
      ];
    }
    if (snapshot.episodeKind === 'blue_whale_gulp') {
      return [
        'How does a blue whale gulp its own body weight of water?',
        'Does a blue whale suck in krill, or scoop them up?',
        'Why is every lunge an energy gamble for the whale?',
      ];
    }
    if (snapshot.episodeKind === 'brinicle') {
      return [
        'How is this underwater icicle freezing sea stars?',
        'Why does super-salty brine sink instead of float?',
        'How does a Weddell Seal survive under thick ice?',
      ];
    }
    if (snapshot.episodeKind === 'hydrothermal') {
      return [
        "Why doesn't 380°C vent water boil down here?",
        'How do animals thrive here without any sunlight?',
        'What is 241 atmospheres of pressure like?',
      ];
    }
    if (snapshot.episodeKind === 'whalefall') {
      return [
        'Why do whales stay beside a fallen pod member?',
        'How can one whale feed the deep sea for 50 years?',
        'How do bone-eating Osedax worms dissolve bone?',
      ];
    }
    if (snapshot.episodeKind === 'dvm') {
      return [
        'Why do billions of animals rise to the surface at night?',
        'How does the Phantom Seafloor trick sonar?',
        'Which polar predators sleep at night and how?',
      ];
    }
    if (snapshot.episodeKind === 'bubble_net') {
      return [
        'Why does a rising spiral of bubbles expand by 6×?',
        'How do three humpbacks coordinate a blind vertical lunge?',
        'What are accordion throat pleats and keratin baleen made of?',
      ];
    }
    if (snapshot.episodeKind === 'orca_wave_wash') {
      return [
        'How do four orcas merge their wakes into one big wave?',
        'Why do they crack the ice floe smaller over multiple passes?',
        'How does the Weddell seal escape onto solid fast ice?',
      ];
    }
    if (snapshot.episodeKind === 'brine_pool') {
      return [
        'How can warm 12°C brine stay trapped beneath cold 2.2°C seawater?',
        'Why do cutthroat eels recoil when they plunge across the frontier?',
        'How do Bathymodiolus mussels survive on methane without sunlight?',
      ];
    }
    if (snapshot.episodeKind === 'barreleye_thief') {
      return [
        'Why are the dark spots above its mouth nostrils instead of eyes?',
        'How do green-tinted lenses expose prey in 475 nm blue twilight?',
        'How do its eyes rotate 90° to 0° inside a fluid-filled glass dome?',
      ];
    }
    if (snapshot.episodeKind === 'thresher_whip') {
      return [
        'How does a thresher shark whip its tail over its head at nearly 80 km/h?',
        'How many sardines can one tail-slap stun?',
        'Why does this hunting strike work best around 18–25 m depth?',
      ];
    }
    if (snapshot.phase.toUpperCase().includes('SLEEP')) {
      return [
        `How does a ${DIVER_SPECS[snapshot.activeDiver].chatLabel} sleep underwater?`,
        'Why do marine mammals slow their hearts so much?',
        'How do they avoid drowning while resting?',
      ];
    }
    if (snapshot.phase.toUpperCase().includes('FORAG') || snapshot.phase.toUpperCase().includes('HUNT')) {
      return [
        'Why do divers swim horizontally in wiggles down deep?',
        `How does a ${DIVER_SPECS[snapshot.activeDiver].chatLabel} find prey in pitch darkness?`,
        'How does extreme water pressure affect its lungs?',
      ];
    }
    const isTemperate =
      DIVER_SPECS[snapshot.activeDiver].region === 'north_atlantic' ||
      DIVER_SPECS[snapshot.activeDiver].region === 'north_pacific';
    return [
      `What is happening to the ${DIVER_SPECS[snapshot.activeDiver].chatLabel} right now?`,
      isTemperate
        ? 'How do deep-diving marine animals handle crushing pressure?'
        : 'How do polar divers handle crushing deep-sea pressure?',
      'Why does ocean temperature change with depth here?',
    ];
  }

  if (snapshot.entityKind === 'diver') {
    const diverSpec = DIVER_SPECS[snapshot.entityId as DiverSpecies];
    if (diverSpec) {
      return diverSpec.starterChips;
    }
  }

  const id = snapshot.entityId.toLowerCase();

  if (snapshot.entityKind === 'prey') {
    if (id === 'lions_mane_jelly') {
      return [
        'Why do leatherbacks eat ~200 jellyfish a day?',
        'How do throat spikes grip a slippery jellyfish?',
        'Do lion’s mane stings hurt a leatherback?',
      ];
    }
    if (id === 'moon_jelly') {
      return [
        'How much nutrition is in a single moon jelly?',
        'How does a leatherback expel the seawater it gulps?',
        'Why migrate thousands of kilometres to Nova Scotia?',
      ];
    }
    if (id === 'pyrosome') {
      return [
        'What is a glowing pyrosome colony?',
        'Why did one leatherback dive to 1,280 metres?',
        'How does its windpipe handle deep-ocean pressure?',
      ];
    }
    if (id === 'hatteras_squid') {
      return [
        'How does Cuvier’s beaked whale catch squid without teeth?',
        'Why does it wait until ~475 m to start clicking?',
        'How deep do deep-sea squids live off Cape Hatteras?',
      ];
    }
    if (id === 'abyssal_grenadier') {
      return [
        'How does piston-tongue suction pull in a deep-sea fish?',
        'How deep can Cuvier’s beaked whale dive to hunt?',
        'Why does it stop clicking early on the climb back up?',
      ];
    }
    if (id === 'antarctic_krill') {
      return [
        'Why is Antarctic krill called the super-fuel of the Southern Ocean?',
        'How does an Emperor penguin catch so many krill so fast?',
        'How big can an Antarctic krill swarm get?',
      ];
    }
    if (id === 'antarctic_lanternfish') {
      return [
        'Why do lanternfish glow on their bellies down at 500 m?',
        'How can an Emperor penguin spot them in dim twilight?',
        'Why do lanternfish swim up toward the surface every night?',
      ];
    }
    if (id.includes('squid')) {
      return [
        'Compare this squid to a school bus!',
        'How does jet propulsion help it escape?',
        'Why do deep-sea squids glow down here?',
      ];
    }
    if (id.includes('octopus')) {
      return [
        'How do 3 hearts and blue blood help down deep?',
        'Compare its size to something everyday!',
        'How can it camouflage in pitch darkness?',
      ];
    }
    return [
      `How does a ${DIVER_SPECS[snapshot.activeDiver].chatLabel} hunt this?`,
      'Why does antifreeze blood matter in icy water?',
      'What trick helps it escape hungry divers?',
    ];
  }

  if (id === 'yeti_crab' || id === 'vent_octopus' || id === 'vent_shrimp') {
    return [
      'How can animals live with zero sunlight?',
      'Why do Yeti Crabs wave hairy white claws?',
      'How close can they get to 380°C water?',
    ];
  }

  if (id.includes('jelly') || id === 'comb_jelly' || id === 'dragonfish' || id === 'lanternfish') {
    return [
      'How and why does it glow in the dark?',
      'Compare its size to something in your pocket!',
      'Who eats it, and what does it snack on?',
    ];
  }

  if (id.includes('shark')) {
    return [
      'Why does this cold-water shark swim so slowly?',
      'How long can an Arctic sleeper shark live?',
      'Compare its length to a school bus or car!',
    ];
  }

  return [
    'Compare its size to something everyday!',
    'What is its coolest icy-ocean superpower?',
    'Who eats it, and what does it eat?',
  ];
}

/** Extracts, trims, and length-clamps a required or optional string field from an untrusted JSON object. */
function readBoundedString(
  obj: Record<string, unknown>,
  key: string,
  maxLen: number,
  allowEmpty = false
): string | null {
  const val = obj[key];
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!allowEmpty && trimmed.length === 0) return null;
  return trimmed.slice(0, maxLen);
}

/**
 * Validates and sanitizes an incoming POST /api/chat JSON body before calling Gemini.
 */
export function validateChatRequest(raw: unknown): ValidationResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const record = raw as Record<string, unknown>;
  if (typeof record.question !== 'string') {
    return { ok: false, error: 'Missing question string.' };
  }

  const question = record.question.trim();
  if (question.length === 0) {
    return { ok: false, error: 'Please type a question before asking Gemini.' };
  }
  if (question.length > MAX_QUESTION_LENGTH) {
    return {
      ok: false,
      error: `Question is too long (max ${MAX_QUESTION_LENGTH} characters).`,
    };
  }

  let previousInteractionId: string | undefined;
  if (record.previousInteractionId !== undefined && record.previousInteractionId !== null) {
    if (typeof record.previousInteractionId !== 'string') {
      return { ok: false, error: 'previousInteractionId must be a string.' };
    }
    const trimmedId = record.previousInteractionId.trim();
    if (trimmedId.length > 0) {
      if (trimmedId.length > 200) {
        return { ok: false, error: 'previousInteractionId is invalid.' };
      }
      previousInteractionId = trimmedId;
    }
  }

  const rawSnap = record.snapshot;
  if (!rawSnap || typeof rawSnap !== 'object' || Array.isArray(rawSnap)) {
    return { ok: false, error: 'Missing entity telemetry snapshot.' };
  }

  const snap = rawSnap as Record<string, unknown>;
  if (typeof snap.entityKind !== 'string' || !VALID_ENTITY_KINDS.has(snap.entityKind)) {
    return { ok: false, error: 'Invalid snapshot.entityKind.' };
  }
  if (typeof snap.activeDiver !== 'string' || !VALID_DIVER_SPECIES.has(snap.activeDiver)) {
    return { ok: false, error: 'Invalid snapshot.activeDiver.' };
  }

  const entityId = readBoundedString(snap, 'entityId', 80);
  const name = readBoundedString(snap, 'name', 140);
  const depthLabel = readBoundedString(snap, 'depthLabel', 140);
  const description = readBoundedString(snap, 'description', 900);
  const interaction = readBoundedString(snap, 'interaction', 900, true);
  const phase = readBoundedString(snap, 'phase', 80);

  if (!entityId || !name || !depthLabel || !description || interaction === null || !phase) {
    return { ok: false, error: 'Snapshot is missing required entity text fields.' };
  }

  if (
    typeof snap.currentDepthMeters !== 'number' ||
    !Number.isFinite(snap.currentDepthMeters) ||
    typeof snap.pressureAtm !== 'number' ||
    !Number.isFinite(snap.pressureAtm) ||
    typeof snap.tempC !== 'number' ||
    !Number.isFinite(snap.tempC)
  ) {
    return { ok: false, error: 'Snapshot telemetry numbers must be finite numbers.' };
  }

  let episodeKind: RareEpisodeId | null | undefined = null;
  if (snap.episodeKind !== undefined && snap.episodeKind !== null) {
    if (typeof snap.episodeKind !== 'string' || !VALID_EPISODE_KINDS.has(snap.episodeKind)) {
      return { ok: false, error: 'Invalid snapshot.episodeKind.' };
    }
    episodeKind = snap.episodeKind as RareEpisodeId;
  }

  const huntFact =
    typeof snap.huntFact === 'string' && snap.huntFact.trim().length > 0
      ? snap.huntFact.trim().slice(0, 600)
      : undefined;

  const episodeChapter =
    typeof snap.episodeChapter === 'string' && snap.episodeChapter.trim().length > 0
      ? snap.episodeChapter.trim().slice(0, 120)
      : null;

  const glideActive = typeof snap.glideActive === 'boolean' ? snap.glideActive : undefined;
  const flukeEffortPct =
    typeof snap.flukeEffortPct === 'number' && Number.isFinite(snap.flukeEffortPct)
      ? Math.max(0, Math.min(100, Math.round(snap.flukeEffortPct)))
      : undefined;

  const validatedSnapshot: ChatEntitySnapshot = {
    entityKind: snap.entityKind as ChatEntityKind,
    entityId,
    name,
    depthLabel,
    description,
    interaction,
    huntFact,
    activeDiver: snap.activeDiver as DiverSpecies,
    phase,
    episodeKind,
    episodeChapter,
    currentDepthMeters: Math.max(0, Math.round(snap.currentDepthMeters)),
    pressureAtm: Math.max(1, Math.round(snap.pressureAtm)),
    tempC: Number(snap.tempC.toFixed(1)),
    xrayMode: Boolean(snap.xrayMode),
  };

  if (glideActive !== undefined) {
    validatedSnapshot.glideActive = glideActive;
  }
  if (flukeEffortPct !== undefined) {
    validatedSnapshot.flukeEffortPct = flukeEffortPct;
  }

  let screenshot: ChatScreenshot | undefined;
  if (record.screenshot !== undefined && record.screenshot !== null) {
    if (typeof record.screenshot !== 'object' || Array.isArray(record.screenshot)) {
      return { ok: false, error: 'screenshot must be an object.' };
    }
    const rawShot = record.screenshot as Record<string, unknown>;
    const mime = rawShot.mimeType;
    if (mime !== 'image/jpeg' && mime !== 'image/webp' && mime !== 'image/png') {
      return { ok: false, error: 'Invalid screenshot.mimeType.' };
    }
    if (typeof rawShot.data !== 'string') {
      return { ok: false, error: 'Missing screenshot.data base64 string.' };
    }
    const cleanData = rawShot.data.trim();
    if (cleanData.length === 0 || cleanData.length > MAX_SCREENSHOT_BASE64_LENGTH) {
      return { ok: false, error: 'Screenshot payload is empty or too large.' };
    }
    if (!/^[A-Za-z0-9+/=]+$/.test(cleanData)) {
      return { ok: false, error: 'Screenshot data must be valid base64.' };
    }
    screenshot = { data: cleanData, mimeType: mime };
  }

  let storyLog: StoryLogEntry[] | undefined;
  if (record.storyLog !== undefined && record.storyLog !== null) {
    if (!Array.isArray(record.storyLog)) {
      return { ok: false, error: 'storyLog must be an array.' };
    }
    const sanitizedLog: StoryLogEntry[] = [];
    const sliced = record.storyLog.slice(-MAX_STORY_LOG_ENTRIES);
    for (const rawEntry of sliced) {
      if (!rawEntry || typeof rawEntry !== 'object' || Array.isArray(rawEntry)) {
        return { ok: false, error: 'Each storyLog entry must be an object.' };
      }
      const entryObj = rawEntry as Record<string, unknown>;
      const timeLabel = readBoundedString(entryObj, 'timeLabel', 80);
      const title = readBoundedString(entryObj, 'title', 160);
      const text = readBoundedString(entryObj, 'text', 500);
      if (!timeLabel || !title || !text) {
        return { ok: false, error: 'Each storyLog entry requires timeLabel, title, and text.' };
      }
      const cleanEntry: StoryLogEntry = { timeLabel, title, text };
      const iconStr = readBoundedString(entryObj, 'icon', 16);
      if (iconStr) {
        cleanEntry.icon = iconStr;
      }
      const phaseStr = readBoundedString(entryObj, 'phase', 80);
      if (phaseStr) {
        cleanEntry.phase = phaseStr;
      }
      if (typeof entryObj.depthMeters === 'number' && Number.isFinite(entryObj.depthMeters)) {
        cleanEntry.depthMeters = Math.max(0, Math.round(entryObj.depthMeters));
      }
      if (typeof entryObj.oxygenPct === 'number' && Number.isFinite(entryObj.oxygenPct)) {
        cleanEntry.oxygenPct = Math.max(0, Math.min(100, Math.round(entryObj.oxygenPct)));
      }
      if (typeof entryObj.bpm === 'number' && Number.isFinite(entryObj.bpm)) {
        cleanEntry.bpm = Math.max(0, Math.min(240, Math.round(entryObj.bpm)));
      }
      if (typeof entryObj.chapter === 'number' && Number.isFinite(entryObj.chapter) && entryObj.chapter >= 1) {
        cleanEntry.chapter = Math.min(12, Math.round(entryObj.chapter));
      }
      if (
        typeof entryObj.chapterCount === 'number' &&
        Number.isFinite(entryObj.chapterCount) &&
        entryObj.chapterCount >= 1
      ) {
        cleanEntry.chapterCount = Math.min(12, Math.round(entryObj.chapterCount));
      }
      sanitizedLog.push(cleanEntry);
    }
    if (sanitizedLog.length > 0) {
      storyLog = sanitizedLog;
    }
  }

  return {
    ok: true,
    data: {
      question,
      previousInteractionId,
      ...(screenshot ? { screenshot } : {}),
      ...(storyLog ? { storyLog } : {}),
      snapshot: validatedSnapshot,
    },
  };
}

/**
 * Simple in-memory per-IP sliding-window rate limiter to protect Gemini quota.
 */
export class SlidingWindowRateLimiter {
  private readonly hits = new Map<string, number[]>();
  private lastPruneMs = 0;

  /** Creates a per-IP sliding-window limiter allowing up to `maxRequests` within `windowMs`. */
  constructor(
    private readonly maxRequests = 20,
    private readonly windowMs = 60_000
  ) {}

  /** Number of tracked keys currently held in memory. */
  public get size(): number {
    return this.hits.size;
  }

  /** Removes expired timestamps and deletes idle keys whose entire sliding window has elapsed. */
  public prune(nowMs = Date.now()): number {
    const cutoff = nowMs - this.windowMs;
    let evicted = 0;

    for (const [k, stamps] of this.hits.entries()) {
      const recent = stamps.filter((ts) => ts > cutoff);
      if (recent.length === 0) {
        this.hits.delete(k);
        evicted++;
      } else if (recent.length !== stamps.length) {
        this.hits.set(k, recent);
      }
    }

    this.lastPruneMs = nowMs;
    return evicted;
  }

  /** Evaluates and records a request for `key` within the sliding window, returning remaining quota or retry delay. */
  public check(key: string, nowMs = Date.now()): RateLimitCheck {
    const cutoff = nowMs - this.windowMs;

    if (this.lastPruneMs === 0) {
      this.lastPruneMs = nowMs;
    }

    if (
      this.hits.size > 0 &&
      (nowMs - this.lastPruneMs >= this.windowMs ||
        (this.hits.size > 256 && nowMs - this.lastPruneMs >= Math.min(5_000, this.windowMs)))
    ) {
      this.prune(nowMs);
    }

    const existing = this.hits.get(key) ?? [];
    const active = existing.filter((ts) => ts > cutoff);

    if (active.length >= this.maxRequests) {
      const oldest = active[0] ?? nowMs;
      const retryAfterMs = Math.max(1000, this.windowMs - (nowMs - oldest));
      this.hits.set(key, active);
      return {
        allowed: false,
        retryAfterSec: Math.ceil(retryAfterMs / 1000),
        remaining: 0,
      };
    }

    active.push(nowMs);
    this.hits.set(key, active);
    return {
      allowed: true,
      retryAfterSec: 0,
      remaining: Math.max(0, this.maxRequests - active.length),
    };
  }
}

/** Strips markdown formatting and decorative symbols so browser Read Aloud speaks clean natural prose. */
export function sanitizeChatTextForSpeech(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1')
    .replace(/`([^`\n]+)`/g, '$1')
    .replace(/^\s{0,3}(?:#{1,6}\s+|[-•*]\s+)/gm, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Splits an oversized paragraph along sentence or word boundaries so no speech utterance exceeds `maxLimit`. */
function splitParagraphPieces(para: string, maxLimit: number): string[] {
  const pieces: string[] = [];
  const sentences = para.split(/(?<=[.!?])\s+/);
  let current = '';

  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;

    if (sentence.length > maxLimit) {
      if (current) {
        pieces.push(current);
        current = '';
      }
      let wordPiece = '';
      for (const word of sentence.split(/\s+/)) {
        if (!wordPiece) {
          wordPiece = word;
        } else if (wordPiece.length + 1 + word.length <= maxLimit) {
          wordPiece = `${wordPiece} ${word}`;
        } else {
          pieces.push(wordPiece);
          wordPiece = word;
        }
      }
      if (wordPiece) {
        pieces.push(wordPiece);
      }
      continue;
    }

    if (!current) {
      current = sentence;
    } else if (current.length + 1 + sentence.length <= maxLimit) {
      current = `${current} ${sentence}`;
    } else {
      pieces.push(current);
      current = sentence;
    }
  }

  if (current) {
    pieces.push(current);
  }
  return pieces;
}

/** Breaks a formatted Gemini reply into natural paragraph-aligned chunks safe for Chrome/Safari SpeechSynthesis. */
export function splitSpeechChunks(text: string, maxChars = 2000): string[] {
  const clean = sanitizeChatTextForSpeech(text);
  if (!clean) return [];

  const safeLimit = Math.max(40, Math.floor(maxChars));
  const paragraphs = clean
    .split(/\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
    .map((p) => (/[.!?:;…]$/.test(p) ? p : `${p}.`));

  const chunks: string[] = [];
  let combined = '';

  for (const para of paragraphs) {
    if (para.length > safeLimit) {
      if (combined) {
        chunks.push(combined);
        combined = '';
      }
      chunks.push(...splitParagraphPieces(para, safeLimit));
      continue;
    }

    if (!combined) {
      combined = para;
    } else if (combined.length + 2 + para.length <= safeLimit) {
      combined = `${combined}\n\n${para}`;
    } else {
      chunks.push(combined);
      combined = para;
    }
  }

  if (combined) {
    chunks.push(combined);
  }

  return chunks;
}

export type GeminiChatFontSize = 11 | 12;

/** Coerces persisted font-size preferences to a valid `GeminiChatFontSize` (`11pt` or `12pt`). */
export function normalizeGeminiFontSize(value: unknown): GeminiChatFontSize {
  return value === 12 || value === '12' ? 12 : 11;
}

export const USER_SETTINGS_STORAGE_KEY = 'deepforagers.settings';
export const VALID_PLAYBACK_SPEEDS = [0.5, 1, 1.5, 2] as const;
export type PlaybackSpeed = (typeof VALID_PLAYBACK_SPEEDS)[number];

export interface UserSettings {
  speed: PlaybackSpeed;
  sound: boolean;
  narrator: boolean;
  xray: boolean;
  idleReel: boolean;
}

export const DEFAULT_USER_SETTINGS: Readonly<UserSettings> = {
  speed: 1,
  sound: true,
  narrator: true,
  xray: true,
  idleReel: true,
};

/**
 * Parses and validates persisted user settings JSON from `localStorage`,
 * falling back cleanly to `DEFAULT_USER_SETTINGS` on missing, invalid, or corrupted data.
 */
export function parseUserSettings(raw: string | null | undefined): UserSettings {
  const defaults: UserSettings = { ...DEFAULT_USER_SETTINGS };
  if (!raw || typeof raw !== 'string') return defaults;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return defaults;
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return defaults;
  }

  const obj = parsed as Record<string, unknown>;
  const speed =
    typeof obj.speed === 'number' &&
    (VALID_PLAYBACK_SPEEDS as readonly number[]).includes(obj.speed)
      ? (obj.speed as PlaybackSpeed)
      : defaults.speed;

  return {
    speed,
    sound: typeof obj.sound === 'boolean' ? obj.sound : defaults.sound,
    narrator: typeof obj.narrator === 'boolean' ? obj.narrator : defaults.narrator,
    xray: typeof obj.xray === 'boolean' ? obj.xray : defaults.xray,
    idleReel: typeof obj.idleReel === 'boolean' ? obj.idleReel : defaults.idleReel,
  };
}

/**
 * Formats compact Row 1 telemetry tokens for a Story Log entry, omitting unavailable vitals.
 * Example (Diver): `4 min · 185 m · O₂ 88% · 12 bpm`
 * Example (Episode with depth): `Ch 2/4 · 2,400 m`
 */
export function formatStoryEntryMeta(entry: StoryLogEntry): string {
  const parts: string[] = [entry.timeLabel];
  if (entry.depthMeters !== undefined) {
    parts.push(`${entry.depthMeters.toLocaleString('en-US')} m`);
  }
  if (entry.oxygenPct !== undefined) {
    parts.push(`O₂ ${entry.oxygenPct}%`);
  }
  if (entry.bpm !== undefined) {
    parts.push(`${entry.bpm} bpm`);
  }
  return parts.join(' · ');
}

/**
 * Pure deduplication & revert guard for the turn-by-turn Story Archive.
 * Returns true only when `next` represents a genuinely new beat (not a spotlight/temporary restore
 * and not identical to the immediately preceding beat).
 */
export function shouldArchiveStoryBeat(
  current: Pick<StoryLogEntry, 'title' | 'text'> | null,
  next: Pick<StoryLogEntry, 'title' | 'text'>,
  isRestore: boolean
): boolean {
  if (isRestore) return false;
  if (!current) return false;
  return (
    current.title.trim() !== next.title.trim() ||
    current.text.trim() !== next.text.trim()
  );
}

/**
 * Maps an ocean depth zone ID (`surface`, `sunlight`, `twilight`, `midnight`, `abyssal`, `hadal`)
 * to one of the three vibrant Gemini drawer frame themes. Unknown values fall back to `sunlight`.
 */
export function mapOceanZoneIdToDrawerTheme(zoneId: string | null | undefined): GeminiZoneTheme {
  const normalized = typeof zoneId === 'string' ? zoneId.trim().toLowerCase() : '';
  if (normalized === 'twilight') return 'twilight';
  if (normalized === 'midnight' || normalized === 'abyssal' || normalized === 'hadal') {
    return 'midnight';
  }
  return 'sunlight';
}

/**
 * Extracts the right-hand telemetry tokens for the Story Log progress strip (everything after `Ch N/M`).
 * Returns an empty string when no telemetry beyond the chapter marker exists.
 */
export function formatStoryProgressTelemetry(entry: StoryLogEntry): string {
  const parts: string[] = [];
  const rawLabel = entry.timeLabel.trim();
  const stripped = rawLabel.replace(/^Ch\s+\d+\s*\/\s*\d+\s*(?:·\s*)?/i, '').trim();
  if (stripped.length > 0 && stripped !== rawLabel) {
    parts.push(stripped);
  }
  if (entry.depthMeters !== undefined) {
    const depthToken = `${entry.depthMeters.toLocaleString('en-US')} m`;
    if (!parts.some((p) => p.includes(depthToken))) {
      parts.push(depthToken);
    }
  }
  if (entry.oxygenPct !== undefined) {
    parts.push(`O₂ ${entry.oxygenPct}%`);
  }
  if (entry.bpm !== undefined) {
    parts.push(`${entry.bpm} bpm`);
  }
  return parts.join(' · ');
}

const SCIENCE_HIGHLIGHT_RE =
  /(?<![A-Za-z0-9])(?:[~≈+−-]\s*)?\d{1,3}(?:,\d{3})*(?:\.\d+)?(?:\s*[–-]\s*\d{1,3}(?:,\d{3})*(?:\.\d+)?)?(?:\s*(?:°[CF]|[µμ][Vm]|m[Vs]|k[VW]|km\/h|m\/s|cm\/s|kHz|Hz|PSU|atm|bpm|dB|cm|mm|km|kg|V|W|m|g|L)\b|%|°)(?![A-Za-z])/g;

/**
 * Splits Story Log display text into plain text and highlighted quantitative science tokens
 * (e.g. `15 µV`, `200 V`, `100%`, `2,400 m`, `380°C`, `165 PSU`). Purely visual; never mutates source copy.
 */
export function tokenizeScienceHighlights(text: string): ScienceHighlightToken[] {
  if (!text) return [];
  const tokens: ScienceHighlightToken[] = [];
  let lastIndex = 0;
  SCIENCE_HIGHLIGHT_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = SCIENCE_HIGHLIGHT_RE.exec(text)) !== null) {
    const start = match.index;
    const matched = match[0];
    if (start > lastIndex) {
      tokens.push({ text: text.slice(lastIndex, start), highlight: false });
    }
    tokens.push({ text: matched, highlight: true });
    lastIndex = start + matched.length;
  }
  if (lastIndex < text.length) {
    tokens.push({ text: text.slice(lastIndex), highlight: false });
  }
  return tokens;
}

/**
 * Picks the next active starter-chip index after the user submits `askedIndex`:
 * advances to the next unasked chip in wrap-around order, or keeps `askedIndex` if all are asked.
 */
export function nextStarterChipIndex(
  askedIndex: number,
  askedSet: ReadonlySet<number>,
  total: number
): number {
  if (total <= 0) return 0;
  for (let offset = 1; offset <= total; offset++) {
    const candidate = (askedIndex + offset) % total;
    if (!askedSet.has(candidate)) {
      return candidate;
    }
  }
  return Math.max(0, Math.min(total - 1, askedIndex));
}
