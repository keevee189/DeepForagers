import {
  ANIMAL_NAME_COOLDOWN_SEC,
  ANIMAL_NAME_SPOTLIGHT_GAP_SEC,
  EPISODE_SPOTLIGHT_COOLDOWN_SEC,
  MAX_PHYSIOLOGY_SPOTLIGHTS_PER_PHASE,
  SPOTLIGHT_COOLDOWN_SEC,
  SPOTLIGHT_DURATION_SEC,
  depthToScreenY,
} from '../data.js';
import { resolveEpisodeFeatureWorldPos } from '../episodes.js';
import { resetIncidentalRuntime, type IncidentalRuntime } from '../soundscape.js';
import type {
  CreatureInstance,
  DivePhase,
  NarrationCueId,
  PhenomenonSpotlight,
  PhenomenonSpotlightId,
  PopupTarget,
  SimulationState,
  SpotlightAnchor,
  SpotlightCategory,
  SpotlightPriority,
  SpotlightStoryMode,
} from '../types.js';

export interface PendingCodaEvent {
  delay: number;
  source: 'hero' | 'neighbor';
  creature?: CreatureInstance;
  beatIndex: number;
}

export const PHYSIOLOGY_SPOTLIGHT_IDS: readonly PhenomenonSpotlightId[] = [
  'alveoli_sealed',
  'glide_mode_engaged',
  'diving_bradycardia',
  'exhale_before_dive',
  'thermocline_cross',
  'polar_temp_inversion',
  'myoglobin_store',
];

/**
 * Deterministically samples a rotating subset of background physiology spotlights for a trip
 * so repeat dives highlight varied combinations of facts without overwhelming the Story Dock.
 */
export function selectTripPhysiologySpotlights(
  rng: () => number,
  count = 4
): Set<PhenomenonSpotlightId> {
  const pool = [...PHYSIOLOGY_SPOTLIGHT_IDS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.max(0, Math.min(0.999999, rng())) * (i + 1));
    const tmp = pool[i]!;
    pool[i] = pool[j]!;
    pool[j] = tmp;
  }
  return new Set(pool.slice(0, Math.max(1, Math.min(pool.length, count))));
}

export interface SimRuntime extends IncidentalRuntime {
  traceSampleTimer: number;
  /** Ep 12 cold-eye "shutter" tick cadence (story effect, not incidental). */
  swordfishColdTickTimer: number;
  wakeSpawnTimer: number;
  heroVx: number;
  heroVDepth: number;
  tripNumber: number;
  pendingCodaEvents: PendingCodaEvent[];
  spotlightCooldownSec: number;
  pendingSpotlight: PhenomenonSpotlight | null;
  spotlightPhaseCounts: Partial<Record<DivePhase, number>>;
  physiologySpotlightPool: Set<PhenomenonSpotlightId> | null;
}

export interface SimEnv {
  viewportWidth: number;
  viewportHeight?: number;
  pxPerMeter: number;
  rng?: () => number;
}

export type SimSoundId =
  // Shared generics (`ts/soundscape.ts` SOUND_CUES owner: 'shared')
  | 'splash'
  | 'victory'
  | 'glide_engage'
  | 'biolum_pulse'
  | 'school_swish'
  | 'bubble_stream'
  | 'ice_creak'
  | 'deep_tick'
  | 'distant_plunge'
  | 'deep_rumble'
  | 'dive_entry'
  | 'replay_rewind'
  | 'replay_slowmo_onset'
  | 'fish_swallow'
  // Hero Divers
  | 'spout'
  | 'tusk_tap'
  | 'bubble_flush'
  | 'weddell_trill'
  | 'micro_bubble_boost'
  | 'leatherback_flipper_stroke'
  | 'leatherback_gulp'
  | 'leatherback_surface_splash'
  | 'beaked_spout'
  | 'beaked_sonar_click'
  | 'beaked_suction'
  | 'bluefin_hydraulic_burst'
  // Ep 1–8
  | 'ice_crack'
  | 'frost_shimmer'
  | 'brinicle_brine_trickle'
  | 'vent_rumble'
  | 'vent_bubble_tick'
  | 'mineral_shimmer'
  | 'humpback_trumpet'
  | 'bubble_net_chorus'
  | 'orca_call'
  | 'wave_wash'
  | 'brine_seep'
  | 'brine_bounce'
  | 'brine_recoil'
  | 'twilight_shimmer'
  | 'barreleye_snatch'
  | 'nematocyst_deflect'
  // Ep 9–19
  | 'thresher_whip_crack'
  | 'thresher_slowmo_boom'
  | 'thresher_tail_sweep'
  | 'bluewhale_lunge_whoosh'
  | 'bluewhale_gulp'
  | 'bluewhale_heartbeat'
  | 'bluewhale_spout'
  | 'bluewhale_call'
  | 'iguana_splash'
  | 'iguana_surge'
  | 'iguana_turn_back'
  | 'iguana_sneeze'
  | 'iguana_surf_break'
  | 'swordfish_dive'
  | 'swordfish_heater_hum'
  | 'swordfish_cold_tick'
  | 'swordfish_lock'
  | 'swordfish_slash'
  | 'gannet_plunge_rush'
  | 'gannet_real_splash'
  | 'gannet_rewind'
  | 'gannet_slowmo_boom'
  | 'gannet_underwater_flight'
  | 'cuttlefish_passing_cloud'
  | 'cuttlefish_real_snap'
  | 'cuttlefish_rewind'
  | 'cuttlefish_slowmo_pulse'
  | 'cuttlefish_siphon_jet'
  | 'cuttlefish_fin_ripple'
  | 'mantis_saddle_creak'
  | 'mantis_real_speed_snap'
  | 'mantis_rewind'
  | 'mantis_hit1_thwack'
  | 'mantis_hit2_cavitation'
  | 'mantis_meral_flare'
  | 'mantis_rubble_tick'
  | 'manta_lobe_unfurl'
  | 'manta_barrel_whoosh'
  | 'manta_ricochet_shimmer'
  | 'manta_cyclone_swell'
  | 'manta_wing_swoosh'
  | 'electric_ray_lorenzini_ping'
  | 'electric_ray_charge_hum'
  | 'electric_ray_real_shock'
  | 'electric_ray_rewind'
  | 'electric_ray_slowmo_volley'
  | 'electric_ray_sand_settle'
  | 'electric_ray_sand_shift'
  | 'hammerhead_gill_seal'
  | 'hammerhead_electro_lock'
  | 'hammerhead_ascent_chill'
  | 'hammerhead_tail_sweep'
  | 'sailfish_real_slash'
  | 'sailfish_slowmo_slash'
  | 'sailfish_hero_catch'
  | 'octopus_siphon_whoosh'
  | 'octopus_crab_scuttle'
  | 'pebble_settle'
  | 'hatch_shimmer'
  | 'humboldt_jet_pulse'
  | 'humboldt_real_snap'
  | 'humboldt_slowmo_grip'
  | 'humboldt_whale_click'
  | 'humboldt_ink_puff'
  | 'humboldt_escape_jet'
  | 'humboldt_whale_jaw_miss'
  | 'larvacean_tail_pump'
  | 'larvacean_house_slump'
  | 'coral_moonlight_chime'
  | 'coral_polyp_pulse'
  | 'coral_bundle_pop'
  | 'coral_bubble_rise'
  | 'coral_slick_lap'
  | 'dolphin_blowhole_breath'
  | 'dolphin_fluke_thump'
  | 'dolphin_silt_whoosh'
  | 'dolphin_click_train'
  | 'dolphin_snap_real'
  | 'dolphin_snap_slow'
  | 'dolphin_splash_catch';

export type SimEvent =
  | {
      kind: 'story';
      icon: string;
      phase: string;
      title: string;
      text: string;
      temporaryDurationSec?: number;
      spotlightAccent?: string;
    }
  | { kind: 'spotlight_sync' }
  | { kind: 'spotlight_expired'; restoreMainStory: boolean }
  | { kind: 'narrate'; cueId: NarrationCueId }
  | {
      kind: 'sound';
      sound: SimSoundId;
      /** True for `stepEpisodeIncidentalSounds` habitat/species cues (not story beats). */
      incidental?: boolean;
      /** Gain scale (default 1) so incidental cues stay inside the mix budget. */
      gain?: number;
    }
  | { kind: 'sound_narwhal_click'; isBuzz: boolean }
  | { kind: 'sound_sonar_click'; isBuzz: boolean; proximity: number }
  | { kind: 'sound_coda_click'; isReply: boolean; beatIndex: number }
  | { kind: 'discover_prey'; preyId: string }
  | { kind: 'discover_wildlife'; wildlifeId: string }
  | { kind: 'sync_mission_hud' }
  | { kind: 'announce_episode_chapter'; chapter: 0 | 1 | 2 | 3 }
  | { kind: 'experience_complete' };

/** Creates a fresh mutable `SimRuntime` container for transient frame-to-frame counters. */
export function createSimRuntime(tripNumber = 0, rng?: () => number): SimRuntime {
  return {
    traceSampleTimer: 0,
    swordfishColdTickTimer: 0,
    incidentalNextAt: null,
    incidentalLastTime: null,
    chimePlayedAt: null,
    wakeSpawnTimer: 0,
    heroVx: 0,
    heroVDepth: 0,
    tripNumber,
    pendingCodaEvents: [],
    spotlightCooldownSec: 0,
    pendingSpotlight: null,
    spotlightPhaseCounts: {},
    physiologySpotlightPool: rng ? selectTripPhysiologySpotlights(rng, 6) : null,
  };
}

/** Resets transient simulation runtime timers and velocity trackers at the start of a new trip. */
export function resetSimRuntime(
  runtime: SimRuntime,
  tripNumber = runtime.tripNumber,
  rng?: () => number
): void {
  runtime.traceSampleTimer = 0;
  runtime.swordfishColdTickTimer = 0;
  resetIncidentalRuntime(runtime);
  runtime.wakeSpawnTimer = 0;
  runtime.heroVx = 0;
  runtime.heroVDepth = 0;
  runtime.tripNumber = tripNumber;
  runtime.pendingCodaEvents = [];
  runtime.spotlightCooldownSec = 0;
  runtime.pendingSpotlight = null;
  runtime.spotlightPhaseCounts = {};
  runtime.physiologySpotlightPool = rng ? selectTripPhysiologySpotlights(rng, 6) : null;
}

export interface PhenomenonSpotlightSpec {
  /** Phones show only the ring, where the badge would repeat another message. */
  hideBadgeOnPhones?: boolean;
  id: PhenomenonSpotlightId;
  badgeText: string;
  accent: string;
  radiusPx: number;
  anchor: SpotlightAnchor;
  durationSec?: number;
  priority?: SpotlightPriority;
  storyMode?: SpotlightStoryMode;
  category?: SpotlightCategory;
  storyIcon: string;
  storyPhase: string;
  storyTitle: string;
  storyText: string;
}

function findSpotlightCreature(
  state: SimulationState,
  anchor: Extract<SpotlightAnchor, { kind: 'creature' }>
): CreatureInstance | undefined {
  if (anchor.creatureUid !== undefined) {
    return state.creatures.find((c) => c.uid === anchor.creatureUid);
  }
  return state.creatures.find((c) => c.data.id === anchor.creatureId);
}

function isPointWithinViewport(
  worldX: number,
  depthM: number,
  state: SimulationState,
  env?: SimEnv
): boolean {
  if (!env) return true;
  const vw = env.viewportWidth;
  const vh = env.viewportHeight ?? 720;
  const sx = worldX - state.cameraX;
  const sy = depthToScreenY(depthM, state.cameraDepth, state.pxPerMeter, vh);
  return sx >= -95 && sx <= vw + 95 && sy >= -95 && sy <= vh + 95;
}

function isSpotlightTargetVisible(
  state: SimulationState,
  anchor: SpotlightAnchor,
  env?: SimEnv
): boolean {
  if (anchor.kind === 'hero_part') return true;
  if (anchor.kind === 'episode_feature') {
    const pos = resolveEpisodeFeatureWorldPos(
      state,
      anchor.episode,
      anchor.featureKey,
      env?.viewportWidth ?? 1280,
      env?.viewportHeight ?? 800
    );
    if (!pos.visible) return false;
    return isPointWithinViewport(pos.x, pos.depth, state, env);
  }
  if (anchor.kind === 'creature') {
    const creature = findSpotlightCreature(state, anchor);
    if (!creature) return false;
    return isPointWithinViewport(creature.x, creature.depth, state, env);
  }
  return isPointWithinViewport(anchor.x, anchor.depth, state, env);
}

function canAcceptPhysiologySpotlight(
  state: SimulationState,
  runtime: SimRuntime,
  id: PhenomenonSpotlightId,
  category: SpotlightCategory | undefined
): boolean {
  if (state.episode !== null || category !== 'physiology') {
    return true;
  }
  if (runtime.physiologySpotlightPool !== null && !runtime.physiologySpotlightPool.has(id)) {
    return false;
  }
  const phaseCount = runtime.spotlightPhaseCounts[state.phase] ?? 0;
  return phaseCount < MAX_PHYSIOLOGY_SPOTLIGHTS_PER_PHASE;
}

export function clearActiveSpotlight(
  state: SimulationState,
  runtime: SimRuntime,
  events: SimEvent[],
  restoreMainStory = false
): void {
  runtime.pendingSpotlight = null;
  runtime.spotlightCooldownSec = 0;
  if (state.activeSpotlight !== null) {
    state.activeSpotlight = null;
    events.push({ kind: 'spotlight_expired', restoreMainStory });
  }
}

function activateSpotlight(
  state: SimulationState,
  runtime: SimRuntime,
  candidate: PhenomenonSpotlight,
  events: SimEvent[]
): void {
  const active: PhenomenonSpotlight = { ...candidate, elapsedSec: 0 };
  state.activeSpotlight = active;
  // Never leave an active animal highlight name on screen alongside a spotlight.
  if (state.animalNames && state.animalNames.length > 0) {
    let removedActive = false;
    for (let i = state.animalNames.length - 1; i >= 0; i--) {
      if (state.animalNames[i]!.active) {
        state.animalNames.splice(i, 1);
        removedActive = true;
      }
    }
    if (removedActive) {
      state.animalNameCooldownSec = ANIMAL_NAME_COOLDOWN_SEC;
    }
  }
  // Consume milestone only upon actual activation so dropped queued items can still fire later.
  state.triggeredMilestones.add(active.id);
  if (active.category === 'physiology') {
    runtime.spotlightPhaseCounts[state.phase] = (runtime.spotlightPhaseCounts[state.phase] ?? 0) + 1;
  }
  if (active.storyMode === 'chapter_sync') {
    events.push({ kind: 'spotlight_sync' });
    return;
  }
  events.push({
    kind: 'story',
    icon: active.storyIcon,
    phase: active.storyPhase,
    title: active.storyTitle,
    text: active.storyText,
    temporaryDurationSec: active.durationSec,
    spotlightAccent: active.accent,
  });
}

/**
 * Triggers or queues a synchronized Phenomenon Spotlight Balloon.
 * `'override'` spotlights replace Story Dock text on diver dives and stay suppressed during
 * Rare Ocean Episodes; `'chapter_sync'` spotlights run during Rare Ocean Episodes without
 * altering chapter prose or Story Archive entries.
 * Returns `true` if activated immediately, or `false` if suppressed/queued.
 */
export function triggerPhenomenonSpotlight(
  state: SimulationState,
  runtime: SimRuntime,
  events: SimEvent[],
  spec: PhenomenonSpotlightSpec
): boolean {
  const storyMode: SpotlightStoryMode = spec.storyMode ?? 'override';
  if (state.episode !== null && storyMode !== 'chapter_sync') {
    return false;
  }
  if (state.episode === null && storyMode === 'chapter_sync') {
    return false;
  }
  if (
    state.phase === 'IDLE' ||
    state.phase === 'SURFACING' ||
    state.phase === 'COMPLETE' ||
    state.triggeredMilestones.has(spec.id)
  ) {
    return false;
  }
  if (!canAcceptPhysiologySpotlight(state, runtime, spec.id, spec.category)) {
    return false;
  }

  const candidate: PhenomenonSpotlight = {
    id: spec.id,
    badgeText: spec.badgeText,
    ...(spec.hideBadgeOnPhones && { hideBadgeOnPhones: true }),
    accent: spec.accent,
    radiusPx: spec.radiusPx,
    anchor: spec.anchor,
    elapsedSec: 0,
    durationSec: spec.durationSec ?? SPOTLIGHT_DURATION_SEC,
    priority: spec.priority ?? 'normal',
    storyMode,
    category: spec.category,
    storyIcon: spec.storyIcon,
    storyPhase: spec.storyPhase,
    storyTitle: spec.storyTitle,
    storyText: spec.storyText,
  };

  if (state.activeSpotlight === null && runtime.spotlightCooldownSec <= 0) {
    activateSpotlight(state, runtime, candidate, events);
    return true;
  }

  if (state.activeSpotlight?.id === candidate.id || runtime.pendingSpotlight?.id === candidate.id) {
    return false;
  }

  if (
    runtime.pendingSpotlight === null ||
    (candidate.priority === 'high' && runtime.pendingSpotlight.priority === 'normal')
  ) {
    runtime.pendingSpotlight = candidate;
  }
  return false;
}

/**
 * Advances the active Phenomenon Spotlight timer using real wall-clock `realDt` seconds
 * (independent of `0.5x`/`1.5x`/`2x` sim speed), handles cooldowns, and promotes valid
 * queued spotlights while dropping stale off-screen `'creature'`/`'world'` targets.
 */
export function stepSpotlight(
  state: SimulationState,
  realDt: number,
  runtime: SimRuntime,
  env?: SimEnv
): SimEvent[] {
  const events: SimEvent[] = [];
  const dt = Math.max(0, realDt);

  if (
    state.phase === 'IDLE' ||
    state.phase === 'SURFACING' ||
    state.phase === 'COMPLETE' ||
    (state.episode !== null && state.activeSpotlight?.storyMode !== 'chapter_sync' && state.activeSpotlight !== null)
  ) {
    clearActiveSpotlight(state, runtime, events, false);
    return events;
  }

  if (state.activeSpotlight !== null) {
    state.activeSpotlight.elapsedSec += dt;
    if (state.activeSpotlight.elapsedSec >= state.activeSpotlight.durationSec) {
      const expired = state.activeSpotlight;
      state.activeSpotlight = null;
      state.animalNameSpotlightCooldownSec = ANIMAL_NAME_SPOTLIGHT_GAP_SEC;
      runtime.spotlightCooldownSec =
        expired.storyMode === 'chapter_sync' ? EPISODE_SPOTLIGHT_COOLDOWN_SEC : SPOTLIGHT_COOLDOWN_SEC;
      events.push({
        kind: 'spotlight_expired',
        restoreMainStory: expired.storyMode === 'override',
      });
    }
    return events;
  }

  if (state.animalNameSpotlightCooldownSec && state.animalNameSpotlightCooldownSec > 0) {
    state.animalNameSpotlightCooldownSec = Math.max(0, state.animalNameSpotlightCooldownSec - dt);
  }

  if (runtime.spotlightCooldownSec > 0) {
    runtime.spotlightCooldownSec = Math.max(0, runtime.spotlightCooldownSec - dt);
  }

  if (runtime.spotlightCooldownSec <= 0 && runtime.pendingSpotlight !== null) {
    const pending = runtime.pendingSpotlight;
    runtime.pendingSpotlight = null;
    const episodeMatch =
      (state.episode === null && pending.storyMode === 'override') ||
      (state.episode !== null && pending.storyMode === 'chapter_sync');
    const stillValid =
      episodeMatch &&
      !state.triggeredMilestones.has(pending.id) &&
      canAcceptPhysiologySpotlight(state, runtime, pending.id, pending.category) &&
      isSpotlightTargetVisible(state, pending.anchor, env) &&
      (pending.id !== 'burglar_alarm' ||
        (pending.anchor.kind === 'creature' &&
          (findSpotlightCreature(state, pending.anchor)?.alarmTimer ?? 0) > 0.15));
    if (stillValid) {
      activateSpotlight(state, runtime, pending, events);
    }
  }

  return events;
}

export const MAX_ACTIVE_SPLASHES = 2;
export const SPLASH_LIFETIME_SEC = 3.0;
export const SPLASH_MAX_WAIT_SEC = 2.5;

/** Picks the first free splash slot (0 = top below HUD min 150 px, 1 = bottom 130 px). */
export function pickFreeSplashSlot(popups: readonly { active?: boolean; slot?: 0 | 1 }[]): 0 | 1 {
  const used0 = popups.some((p) => p.active !== false && p.slot === 0);
  return used0 ? 1 : 0;
}

/**
 * Spawns a splash message (3.0 s lifetime, up to 2 active concurrently).
 * If 2 splashes are already showing, the new one waits in queue until one retires.
 */
export function addPopup(
  state: SimulationState,
  x: number,
  depth: number,
  text: string,
  color = '#38e8ff',
  hideOnPhones = false,
  target?: PopupTarget
): void {
  if (state.popups.some((p) => p.text === text)) return;
  const activeCount = state.popups.filter((p) => p.active !== false).length;
  if (activeCount < MAX_ACTIVE_SPLASHES) {
    state.popups.push({
      x,
      depth,
      text,
      color,
      life: SPLASH_LIFETIME_SEC,
      active: true,
      slot: pickFreeSplashSlot(state.popups),
      ...(hideOnPhones && { hideOnPhones }),
      ...(target && { target }),
    });
  } else {
    state.popups.push({
      x,
      depth,
      text,
      color,
      life: SPLASH_LIFETIME_SEC,
      active: false,
      waitSec: 0,
      ...(hideOnPhones && { hideOnPhones }),
      ...(target && { target }),
    });
  }
}

/** Emits celebratory discovery sparkles when clicking a creature or reaching a milestone. */
export function emitSparkles(
  state: SimulationState,
  pxPerMeter: number,
  x: number,
  depth: number,
  color = '#5bf5c8',
  count = 18,
  rng: () => number = Math.random
): void {
  for (let i = 0; i < count; i++) {
    const ang = rng() * Math.PI * 2;
    const spd = 25 + rng() * 85;
    state.particles.push({
      x,
      depth,
      vx: Math.cos(ang) * spd,
      vDepth: (Math.sin(ang) * spd) / pxPerMeter,
      r: 2.2 + rng() * 3.8,
      color,
      life: 0.9 + rng() * 0.7,
      maxLife: 1.6,
      gravity: 0,
      opacity: 0.95,
      glow: true,
    });
  }
}
