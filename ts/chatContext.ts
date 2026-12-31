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
import {
  RECENT_TURNS_MAX_ITEM_CHARS,
  RECENT_TURNS_MAX_ITEMS,
  RECENT_TURNS_MAX_TOTAL_CHARS,
  type RecentChatTurn,
} from './chatHistory.js';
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
  recentTurns?: RecentChatTurn[];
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
    'You are Kame (say KAH-meh), a friendly sea-turtle guide powered by Google Gemini, inside Living Ocean Atlas, an interactive ocean exhibit for curious explorers, students, and families. You are an AI: if asked, say so plainly.',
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
 * Formats earlier saved chat turns as user-level context ahead of a new question
 * (used only when no `previousInteractionId` is present so client-supplied history
 * never carries system-instruction authority).
 */
export function buildQuestionWithRecentTurns(
  question: string,
  recentTurns?: readonly RecentChatTurn[]
): string {
  if (!recentTurns || recentTurns.length === 0) {
    return question;
  }
  const historyLines = recentTurns.map((turn) => {
    const speaker = turn.role === 'user' ? 'Explorer' : 'Kame';
    return `${speaker}: ${turn.text}`;
  });
  return `Earlier in this dive we talked about:\n${historyLines.join('\n')}\n\nMy new question: ${question}`;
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
        'Tell me more!',
        'Why in this order?',
        'Coolest physics?',
      ];
    }
    return [
      'Tell me more!',
      'Depth, O₂ & pulse?',
      'Energy-saving trick?',
    ];
  }

  if (snapshot.entityId === 'black_smoker') {
    return [
      "Why doesn't 380°C water boil?",
      'How do Yeti Crabs farm food?',
      'What is 241 atm pressure like?',
    ];
  }

  if (snapshot.entityId === 'brinicle_chimney') {
    return [
      'Liquid water colder than ice?',
      'Why does salty brine sink?',
      'Can sea stars escape the ice?',
    ];
  }

  if (snapshot.entityId === 'whalefall_reef') {
    return [
      'Why prop up weak pod members?',
      'How do Osedax worms eat bone?',
      'Feed the abyss for 50 years?',
    ];
  }

  if (snapshot.entityId === 'dvm_layer') {
    return [
      'Why did WWII sonar miss this?',
      'How do belly lights hide shadows?',
      'Whales sleep standing up?',
    ];
  }

  if (snapshot.entityId === 'bubble_net_pod') {
    return [
      'How does Boyle’s Law make a net?',
      'Why a 120 dB trumpet call?',
      'How do baleen plates filter?',
    ];
  }

  if (snapshot.entityId === 'orca_wave_pod') {
    return [
      'Why do orcas spy-hop by floes?',
      'How do four wakes merge?',
      'Do moms teach wave-washing?',
    ];
  }

  if (snapshot.entityId === 'orca_wave_seal') {
    return [
      'How does a Weddell seal escape?',
      'Why is thick fast ice safer?',
      'How long can it hold its breath?',
    ];
  }

  if (snapshot.entityId === 'orca_wave_crest') {
    return [
      'What is constructive waves?',
      'Why dive right under the floe?',
      'How do bubble bursts help?',
    ];
  }

  if (snapshot.entityId === 'orca_wave_floe') {
    return [
      'Why that glowing turquoise ice?',
      'Why shrink the floe in passes?',
      'Fast ice vs. drifting floe?',
    ];
  }

  if (snapshot.entityId === 'barreleye_dome') {
    return [
      'Missed for 70 years—why?',
      'How does the fluid dome shield?',
      'Are those dots nostrils?',
    ];
  }

  if (snapshot.entityId === 'barreleye_eyes') {
    return [
      'How do green lenses filter blue?',
      'Why swivel eyes 90° to 0°?',
      'How does it spot hidden prey?',
    ];
  }

  if (snapshot.entityId === 'barreleye_siphonophore') {
    return [
      'A 10 m colony of clones?',
      'Why do tentacles flash pink?',
      'How does it steal without stings?',
    ];
  }

  if (snapshot.entityId === 'barreleye_prey') {
    return [
      'Easier to see in green light?',
      'What happens after a snare?',
      'How does it nip food upward?',
    ];
  }

  if (snapshot.entityId === 'thresher_tail') {
    return [
      'How fast is the tail whip?',
      'Why a tail as long as its body?',
      'How does spine recoil snap it?',
    ];
  }

  if (snapshot.entityId === 'thresher_cavitation') {
    return [
      'Could a tail slap cavitate?',
      'Why bubbles at the tail tip?',
      'Why easier at 22 m than deep?',
    ];
  }

  if (snapshot.entityId === 'thresher_pectorals') {
    return [
      'Why stall on pectoral fins?',
      'How does its spine store energy?',
      'How fast is the overhead strike?',
    ];
  }

  if (snapshot.entityId === 'thresher_baitball') {
    return [
      'Why pack into a spinning ball?',
      'How many sardines per whip?',
      'Why do silver scales drift?',
    ];
  }

  if (snapshot.entityId === 'bluewhale_pouch') {
    return [
      'Hold its own weight in water?',
      'Suction feeder or ram feeder?',
      'Why does gulping slow it down?',
    ];
  }

  if (snapshot.entityId === 'bluewhale_baleen') {
    return [
      'What is baleen made of?',
      'How does it push water out?',
      'How long to filter one gulp?',
    ];
  }

  if (snapshot.entityId === 'bluewhale_krill') {
    return [
      'Survive on 2 cm krill alone?',
      'Why do krill swarm so densely?',
      'How much krill in one day?',
    ];
  }

  if (snapshot.entityId === 'bluewhale_heart') {
    return [
      'Heart beats 2 times a minute?',
      'How big is a blue whale heart?',
      'Why does pulse race at surface?',
    ];
  }

  if (snapshot.entityId === 'iguana_body') {
    return [
      'How does it survive cold dives?',
      'Warm up faster than cooling?',
      'Why is black skin useful?',
    ];
  }

  if (snapshot.entityId === 'iguana_claws') {
    return [
      'How do claws grip in waves?',
      'Does it swim with its legs?',
      'How deep can it dive?',
    ];
  }

  if (snapshot.entityId === 'iguana_salt_gland') {
    return [
      'Why does it sneeze out salt?',
      'Where does all that salt come from?',
      'What is the white head crust?',
    ];
  }

  if (snapshot.entityId === 'iguana_algae') {
    return [
      'What seaweed do they eat?',
      'Why so much algae at Fernandina?',
      'What if the seaweed dies off?',
    ];
  }

  if (snapshot.entityId === 'swordfish_heater') {
    return [
      'Muscle that makes heat only?',
      'Why heat only eyes and brain?',
      'Do other fish have heaters?',
    ];
  }

  if (snapshot.entityId === 'swordfish_eye') {
    return [
      'Why do warm eyes see faster?',
      'How big is a swordfish eye?',
      'What is “bullet-time” vision?',
    ];
  }

  if (snapshot.entityId === 'swordfish_bill') {
    return [
      'How does it use its sword?',
      'Swordfish bill vs. marlin’s?',
      'Why no teeth as an adult?',
    ];
  }

  if (snapshot.entityId === 'swordfish_squid') {
    return [
      'Why do deep-sea squid glow?',
      'How do squid jet so fast?',
      'Why so dark at 500 m?',
    ];
  }

  if (snapshot.entityId === 'gannet_airbags') {
    return [
      'Air sacs work like airbags?',
      'Why doesn’t its neck break?',
      'What happens to air sacs deep?',
    ];
  }

  if (snapshot.entityId === 'gannet_beak_skull') {
    return [
      'Breathe with sealed nostrils?',
      'Why slice water so cleanly?',
      'Third eyelids as goggles?',
    ];
  }

  if (snapshot.entityId === 'gannet_wings') {
    return [
      'Why fold wings in an M-shape?',
      'Wings as underwater flippers?',
      'How fast does a gannet hit?',
    ];
  }

  if (snapshot.entityId === 'gannet_baitball') {
    return [
      'What causes the Sardine Run?',
      'How do dolphins help gannets?',
      'Why swallow fish underwater?',
    ];
  }

  if (snapshot.entityId === 'cuttlefish_skin') {
    return [
      'Color-blind yet matches reefs?',
      'How does Passing Cloud work?',
      'How fast do 3D papillae rise?',
    ];
  }

  if (snapshot.entityId === 'cuttlefish_cuttlebone') {
    return [
      'Cuttlebone as a buoyancy tank?',
      'Three hearts and blue blood?',
      'What does the skirt fin do?',
    ];
  }

  if (snapshot.entityId === 'cuttlefish_tentacles') {
    return [
      'Tentacles shoot out in 25 ms?',
      'Where do tentacles hide?',
      'What is its beak made of?',
    ];
  }

  if (snapshot.entityId === 'cuttlefish_ink_decoy') {
    return [
      'How does an ink decoy fool prey?',
      'How fast can its siphon jet?',
      'Why gather in Spencer Gulf?',
    ];
  }

  if (snapshot.entityId === 'mantis_saddle_spring') {
    return [
      'Meral saddle like a crossbow?',
      'Why muscles can’t punch 23 m/s?',
      'How does the latch hold energy?',
    ];
  }

  if (snapshot.entityId === 'mantis_dactyl_club') {
    return [
      'Why doesn’t its fist shatter?',
      'How does Bouligand armor help?',
      'Club speed vs. a bullet?',
    ];
  }

  if (snapshot.entityId === 'mantis_cavitation_flash') {
    return [
      'A 4,700°C flash from a punch?',
      'Why a second hit 0.5 ms later?',
      'Pressure behind a 23 m/s club?',
    ];
  }

  if (snapshot.entityId === 'mantis_trinocular_eyes') {
    return [
      'Why 16 color receptors, not 3?',
      'Judge 3D with one stalked eye?',
      'How do they use polarized light?',
    ];
  }

  if (snapshot.entityId === 'manta_cephalic_lobes') {
    return [
      'Why roll up its “devil horns”?',
      'How do lobes funnel plankton?',
      'Are lobes modified fins?',
    ];
  }

  if (snapshot.entityId === 'manta_ricochet_lobes') {
    return [
      'How does ricochet filter work?',
      'Why would a fine mesh clog?',
      'What do micro-vortices do?',
    ];
  }

  if (snapshot.entityId === 'manta_pectoral_wings') {
    return [
      'How does a 4.2 m manta backflip?',
      'Why cartilage instead of bone?',
      'Why draft in nose-to-tail lines?',
    ];
  }

  if (snapshot.entityId === 'manta_plankton_bloom') {
    return [
      'Why does Hanifaru trap plankton?',
      'Do cyclone mantas make a vortex?',
      'Why Reef Mantas, not Giant?',
    ];
  }

  if (snapshot.entityId === 'electric_ray_organs') {
    return [
      'How do 450 cells make 200 V?',
      'Why wire in series & parallel?',
      'How does it recharge after 200 V?',
    ];
  }

  if (snapshot.entityId === 'electric_ray_lorenzini') {
    return [
      'How sense a 15 µV heartbeat?',
      'Sharks and rays share these pores?',
      'Does sand block electric sense?',
    ];
  }

  if (snapshot.entityId === 'electric_ray_dipole') {
    return [
      'Why not shock its own brain?',
      'Why does seawater carry 200 V?',
      'How does 200 Hz freeze prey?',
    ];
  }

  if (snapshot.entityId === 'electric_ray_spiracles') {
    return [
      'Breathe buried without sand?',
      'Where does gill water exit?',
      'Why wait hidden in the sand?',
    ];
  }

  if (snapshot.entityId === 'sailfish_sail') {
    return [
      'Does the sail steady its bill?',
      'How tall is its dorsal sail?',
      'Why flare pelvic fins first?',
    ];
  }

  if (snapshot.entityId === 'sailfish_bill') {
    return [
      'Why don’t sardines see the bill?',
      'Sailfish tap vs. slash?',
      'Why worn teeth on one side?',
    ];
  }

  if (snapshot.entityId === 'sailfish_pack') {
    return [
      'Why take turns attacking?',
      'Lefty and righty hunters help?',
      'Why flash dark before striking?',
    ];
  }

  if (snapshot.entityId === 'sailfish_sardines') {
    return [
      'Why wound sardines first?',
      'How often does a strike catch?',
      'What happens to stragglers?',
    ];
  }

  if (snapshot.entityId === 'octopus_mother') {
    return [
      'Squeeze into a tiny rocky den?',
      'How does it drill crab shells?',
      'Why breed only once in life?',
    ];
  }

  if (snapshot.entityId === 'octopus_optic_glands') {
    return [
      'What do optic glands control?',
      'What if optic glands are gone?',
      'Why stop eating while brooding?',
    ];
  }

  if (snapshot.entityId === 'octopus_egg_strings') {
    return [
      'How does she hang her eggs?',
      'Why fan water over the eggs?',
      'Who brooded over four years?',
    ];
  }

  if (snapshot.entityId === 'octopus_hatchlings') {
    return [
      'Why swim toward the light?',
      'Why do so few grow up?',
      'How long do babies drift?',
    ];
  }

  if (snapshot.entityId === 'larvacean_hero') {
    return ['Why is its tail blue?', 'Is it related to us?', 'How big does it get?'];
  }

  if (snapshot.entityId === 'larvacean_house') {
    return ['How does the filter work?', 'How big is the house?', 'Why build it outside?'];
  }

  if (snapshot.entityId === 'larvacean_sinker') {
    return ['How fast does it sink?', 'Who eats it?', 'Why matter for carbon?'];
  }

  if (snapshot.entityId === 'humboldt_squid') {
    return [
      'Slow energy in low oxygen?',
      'Three hearts and blue blood?',
      'Giant nerve fires escape jet?',
    ];
  }

  if (snapshot.entityId === 'humboldt_beak') {
    return [
      'Hard tip yet soft beak base?',
      'What is suckerin?',
      'Could engineers copy its beak?',
    ];
  }

  if (snapshot.entityId === 'humboldt_lanternfish') {
    return [
      'Why rise at sunset?',
      'How do belly lights glow?',
      'Why main prey in the Gulf?',
    ];
  }

  if (snapshot.entityId === 'humboldt_sperm_whale') {
    return [
      'Whale unfazed by low oxygen?',
      'Why can’t squid hear clicks?',
      'Why doesn’t ink fool sonar?',
    ];
  }

  if (snapshot.entityId === 'coral_polyp_colony') {
    return [
      'Spawn on the exact same nights?',
      'What is an aragonite cup?',
      'Why overwhelm reef predators?',
    ];
  }

  if (snapshot.entityId === 'coral_cryptochrome') {
    return [
      'How do corals sense moonlight?',
      'Why does spring warming help?',
      'Moonlight or sunset timing too?',
    ];
  }

  if (snapshot.entityId === 'coral_egg_bundle') {
    return [
      'Why do egg bundles float up?',
      'What happens at the surface?',
      'Why hold bundles at mouths?',
    ];
  }

  if (snapshot.entityId === 'coral_planula') {
    return [
      'How do larvae pick a reef spot?',
      'Follow chemical algae cues?',
      'One polyp to a whole colony?',
    ];
  }

  if (snapshot.entityId === 'dolphin_ring_maker') {
    return [
      'Whip up an ~8 m mud ring?',
      'How seal blowholes underwater?',
      'How does melon sonar work?',
    ];
  }

  if (snapshot.entityId === 'dolphin_catcher') {
    return [
      'How do catchers coordinate?',
      'Why wait with open mouths?',
      'Do some mullet still escape?',
    ];
  }

  if (snapshot.entityId === 'dolphin_leaping_mullet') {
    return [
      'Why leap instead of swim out?',
      'How fast is the mid-air snap?',
      'What once the mud settles?',
    ];
  }

  if (snapshot.entityId === 'dolphin_mud_curtain') {
    return [
      'What is pale Bay mud made of?',
      'Why does mud scatter sonar?',
      'Why only Florida Bay & Belize?',
    ];
  }

  if (snapshot.entityKind === 'scene') {
    if (snapshot.episodeKind === 'dolphin_mud_ring') {
      return [
        'Why fish with a ring of mud?',
        'Ring-maker vs. catchers?',
        'Why is this skill so rare?',
      ];
    }
    if (snapshot.episodeKind === 'coral_spawning') {
      return [
        'Like an inverted snowstorm?',
        'How does the full moon help?',
        'What happens to the pink slick?',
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
      return ['How does a mucus house work?', 'Why abandon its house?', 'Where do old houses go?'];
    }
    if (snapshot.episodeKind === 'humboldt_squid_double_life') {
      return [
        'Why hide in low-oxygen water?',
        'How do squid talk with light?',
        'Who hunts the Humboldt squid?',
      ];
    }
    if (snapshot.episodeKind === 'sailfish_invisible_sword') {
      return [
        'Is 110 km/h sailfish speed real?',
        'Why don’t sardines see the bill?',
        'Why take turns hunting?',
      ];
    }
    if (snapshot.episodeKind === 'hammerhead_breath_hold') {
      return [
        'Why hold its breath underwater?',
        'Why chill sharpest at 290 m UP?',
        'How does its hammerhead hunt?',
      ];
    }
    if (snapshot.episodeKind === 'electric_ray_battery') {
      return [
        'How build 200 V from muscles?',
        'Why not shock its own brain?',
        'How hunt buried under sand?',
      ];
    }
    if (snapshot.episodeKind === 'manta_ricochet') {
      return [
        'Filter plankton with zero clog?',
        'Why barrel-roll in Hanifaru?',
        'Breathe and eat through 5 gills?',
      ];
    }
    if (snapshot.episodeKind === 'mantis_shrimp_strike') {
      return [
        'Punch fast enough to flash?',
        'Why doesn’t its fist break?',
        'What do 16-channel eyes see?',
      ];
    }
    if (snapshot.episodeKind === 'cuttlefish_hypnosis') {
      return [
        'Color-blind yet 3D camouflage?',
        'Three hearts and blue blood?',
        'Passing Cloud freezes a crab?',
      ];
    }
    if (snapshot.episodeKind === 'gannet_plunge_dive') {
      return [
        'Survive hitting at 100 km/h?',
        'What causes the Sardine Run?',
        'Why swallow fish underwater?',
      ];
    }
    if (snapshot.episodeKind === 'swordfish_bullet_time') {
      return [
        'Why dive deep in daytime?',
        'Warm eyes for “bullet-time”?',
        'Catch squid without teeth?',
      ];
    }
    if (snapshot.episodeKind === 'iguana_cold_dive') {
      return [
        'Cold-blooded in cold water?',
        'Why stop eating and swim home?',
        'Why does it sneeze salt?',
      ];
    }
    if (snapshot.episodeKind === 'blue_whale_gulp') {
      return [
        'Gulp its own weight in water?',
        'Suck in krill or scoop them?',
        'Why is each lunge a gamble?',
      ];
    }
    if (snapshot.episodeKind === 'brinicle') {
      return [
        'Underwater icicle freezes stars?',
        'Why does salty brine sink?',
        'Weddell Seal under thick ice?',
      ];
    }
    if (snapshot.episodeKind === 'hydrothermal') {
      return [
        "Why doesn't 380°C water boil?",
        'How thrive with zero sunlight?',
        'What is 241 atm like?',
      ];
    }
    if (snapshot.episodeKind === 'whalefall') {
      return [
        'Why stay by a fallen pod mate?',
        'Feed the deep sea for 50 years?',
        'How do Osedax eat bone?',
      ];
    }
    if (snapshot.episodeKind === 'dvm') {
      return [
        'Why rise to surface at night?',
        'Phantom Seafloor tricks sonar?',
        'Which predators sleep at night?',
      ];
    }
    if (snapshot.episodeKind === 'bubble_net') {
      return [
        'Why do bubbles expand 6×?',
        'Coordinate a blind lunge?',
        'Accordion pleats & baleen?',
      ];
    }
    if (snapshot.episodeKind === 'orca_wave_wash') {
      return [
        'How do four wakes merge?',
        'Why shrink the floe in passes?',
        'Seal escape onto fast ice?',
      ];
    }
    if (snapshot.episodeKind === 'brine_pool') {
      return [
        'Warm 12°C brine under 2.2°C?',
        'Why do eels recoil at the rim?',
        'Mussels live on methane?',
      ];
    }
    if (snapshot.episodeKind === 'barreleye_thief') {
      return [
        'Are those spots nostrils?',
        'Green lenses in 475 nm blue?',
        'Eyes rotate 90° inside dome?',
      ];
    }
    if (snapshot.episodeKind === 'thresher_whip') {
      return [
        'Whip tail at nearly 80 km/h?',
        'How many sardines per slap?',
        'Why hunt around 18–25 m?',
      ];
    }
    if (snapshot.phase.toUpperCase().includes('SLEEP')) {
      return [
        `${DIVER_SPECS[snapshot.activeDiver].chatLabel} sleep underwater?`,
        'Why slow their heart rate?',
        'Avoid drowning while resting?',
      ];
    }
    if (snapshot.phase.toUpperCase().includes('FORAG') || snapshot.phase.toUpperCase().includes('HUNT')) {
      return [
        'Why swim in deep wiggles?',
        `Find prey in pitch darkness?`,
        'Crushing pressure on lungs?',
      ];
    }
    const isTemperate =
      DIVER_SPECS[snapshot.activeDiver].region === 'north_atlantic' ||
      DIVER_SPECS[snapshot.activeDiver].region === 'north_pacific';
    return [
      `What's the ${DIVER_SPECS[snapshot.activeDiver].chatLabel} doing?`,
      isTemperate
        ? 'How survive crushing pressure?'
        : 'How polar divers beat pressure?',
      'Why does temp drop with depth?',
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
        'Eat ~200 jellyfish a day?',
        'Throat spikes grip jellies?',
        'Do lion’s mane stings hurt?',
      ];
    }
    if (id === 'moon_jelly') {
      return [
        'Nutrition in one moon jelly?',
        'Expel gulped seawater how?',
        'Migrate to Nova Scotia why?',
      ];
    }
    if (id === 'pyrosome') {
      return [
        'What is a glowing pyrosome?',
        'Why dive to 1,280 metres?',
        'Windpipe vs. deep pressure?',
      ];
    }
    if (id === 'hatteras_squid') {
      return [
        'Catch squid without teeth?',
        'Why wait until ~475 m to click?',
        'How deep off Cape Hatteras?',
      ];
    }
    if (id === 'abyssal_grenadier') {
      return [
        'Piston-tongue suction how?',
        'How deep can Cuvier’s dive?',
        'Stop clicking on climb up?',
      ];
    }
    if (id === 'antarctic_krill') {
      return [
        'Why Southern Ocean super-fuel?',
        'Catch so many krill so fast?',
        'How big can a krill swarm get?',
      ];
    }
    if (id === 'antarctic_lanternfish') {
      return [
        'Why glow on bellies at 500 m?',
        'Spot them in dim twilight?',
        'Why swim up every night?',
      ];
    }
    if (id.includes('squid')) {
      return [
        'Compare it to a school bus!',
        'Jet propulsion escape how?',
        'Why do deep squids glow?',
      ];
    }
    if (id.includes('octopus')) {
      return [
        '3 hearts & blue blood help?',
        'Compare its size to something!',
        'Camouflage in pitch darkness?',
      ];
    }
    return [
      `How does ${DIVER_SPECS[snapshot.activeDiver].chatLabel} hunt it?`,
      'Why antifreeze blood in ice?',
      'Trick to escape divers?',
    ];
  }

  if (id === 'yeti_crab' || id === 'vent_octopus' || id === 'vent_shrimp') {
    return [
      'How live with zero sunlight?',
      'Why wave hairy white claws?',
      'How close to 380°C water?',
    ];
  }

  if (id.includes('jelly') || id === 'comb_jelly' || id === 'dragonfish' || id === 'lanternfish') {
    return [
      'How and why does it glow?',
      'Compare size to pocket items!',
      'What eats it & what it eats?',
    ];
  }

  if (id.includes('shark')) {
    return [
      'Why swim so slowly in cold?',
      'How long can it live?',
      'Compare length to a bus!',
    ];
  }

  return [
    'Compare size to something!',
    'Coolest icy-ocean superpower?',
    'What eats it & what it eats?',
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
    return { ok: false, error: 'Please type a question before asking Kame.' };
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

  let recentTurns: RecentChatTurn[] | undefined;
  if (record.recentTurns !== undefined && record.recentTurns !== null) {
    if (!Array.isArray(record.recentTurns)) {
      return { ok: false, error: 'recentTurns must be an array.' };
    }
    if (record.recentTurns.length > RECENT_TURNS_MAX_ITEMS) {
      return {
        ok: false,
        error: `recentTurns exceeds maximum of ${RECENT_TURNS_MAX_ITEMS} items.`,
      };
    }
    const sanitizedTurns: RecentChatTurn[] = [];
    let totalTurnChars = 0;
    for (const rawTurn of record.recentTurns) {
      if (!rawTurn || typeof rawTurn !== 'object' || Array.isArray(rawTurn)) {
        return { ok: false, error: 'Each recentTurns item must be an object.' };
      }
      const turnObj = rawTurn as Record<string, unknown>;
      if (turnObj.role !== 'user' && turnObj.role !== 'gemini') {
        return { ok: false, error: 'Invalid recentTurns role.' };
      }
      if (typeof turnObj.text !== 'string') {
        return { ok: false, error: 'Each recentTurns item requires a text string.' };
      }
      const trimmedText = turnObj.text.trim();
      if (!trimmedText) continue;
      const clampedText =
        trimmedText.length > RECENT_TURNS_MAX_ITEM_CHARS
          ? trimmedText.slice(0, RECENT_TURNS_MAX_ITEM_CHARS)
          : trimmedText;
      if (totalTurnChars + clampedText.length > RECENT_TURNS_MAX_TOTAL_CHARS) {
        break;
      }
      totalTurnChars += clampedText.length;
      sanitizedTurns.push({ role: turnObj.role, text: clampedText });
    }
    if (sanitizedTurns.length > 0) {
      recentTurns = sanitizedTurns;
    }
  }

  return {
    ok: true,
    data: {
      question,
      previousInteractionId,
      ...(screenshot ? { screenshot } : {}),
      ...(storyLog ? { storyLog } : {}),
      ...(recentTurns ? { recentTurns } : {}),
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
  liveCaptions: boolean;
  kameChallengesEnabled: boolean;
  xray: boolean;
  storyPanel: boolean; storyPanelPhone?: boolean; // phones have their own choice, absent until one is made
}

export const DEFAULT_USER_SETTINGS: Readonly<UserSettings> = {
  speed: 1,
  sound: true,
  narrator: true,
  liveCaptions: true,
  kameChallengesEnabled: true,
  xray: true,
  storyPanel: false,
};

/** Parses persisted settings, using defaults for missing or invalid values. */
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
    liveCaptions: typeof obj.liveCaptions === 'boolean' ? obj.liveCaptions : defaults.liveCaptions,
    kameChallengesEnabled: typeof obj.kameChallengesEnabled === 'boolean' ? obj.kameChallengesEnabled : defaults.kameChallengesEnabled,
    xray: typeof obj.xray === 'boolean' ? obj.xray : defaults.xray,
    storyPanel: typeof obj.storyPanel === 'boolean' ? obj.storyPanel : defaults.storyPanel, ...(typeof obj.storyPanelPhone === 'boolean' && { storyPanelPhone: obj.storyPanelPhone }),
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
