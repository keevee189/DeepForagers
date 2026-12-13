/**
 * @fileoverview Pure, DOM-free dive and Rare Ocean Episode simulation engine for Living Ocean Atlas.
 * Steps `SimulationState` forward by `dt` seconds and emits typed `SimEvent[]` side-effects
 * (story banners, narration cues, Web Audio triggers, species discoveries, and completion)
 * so both the browser app and headless Node trajectory tests execute the exact same state machine.
 */

import {
  EPISODE_SPOTLIGHT_COOLDOWN_SEC,
  MAX_PHYSIOLOGY_SPOTLIGHTS_PER_PHASE,
  OPEN_OCEAN_TRENCH_DEPTH,
  PREY_CATALOG,
  SHELF_APPROACH_SPEED_PX,
  SPOTLIGHT_COOLDOWN_SEC,
  SPOTLIGHT_DURATION_SEC,
  THERMOCLINE_CENTER_DEPTH_M,
  appendBathymetryTransition,
  applySafeFloorClearance,
  computeBathymetryBaseDepthAtX,
  computeBenthicDiverTarget,
  computeBenthicPreyMotion,
  computeBiolumWakeIntensity,
  computeBoyleBubbleRadius,
  computeDescentEcholocation,
  computeDescentLevelOutFlare,
  computeForagingDuration,
  computeForagingWiggleTarget,
  computeHuntDuration,
  computeHuntingBuzz,
  computeNarwhalLaserSonar,
  computeNarwhalTuskSensitivity,
  computeOxygenDrainPerSec,
  computeRepositionVerticalRate,
  computeSeafloorDepthAtX,
  computeSealVasoconstriction,
  computeSquidJetCycle,
  computeStrokeAndGlideState,
  computeWeddellSpleenContraction,
  computeWeddellTrillStatus,
  computeWhiskerTracking,
  depthToScreenY,
  getDiverInteraction,
  getDiverMouthOffset,
  getSpermWhaleCodaPattern,
  pickRandomTrip,
} from './data.js';
import { DIVER_SPECS, getDiverSpec } from './divers.js';
import {
  applyBubbleNetHerding,
  computeBrineDensityExcess,
  computeWaterBoilingPoint,
  createBarreleyeState,
  createBrinePoolState,
  createBrinicleEpisodeState,
  createBlueWhaleGulpState,
  createIguanaColdDiveState,
  createSwordfishBulletTimeState,
  createGannetPlungeState,
  createCuttlefishHypnosisState,
  createMantisShrimpState,
  createMantaRicochetState,
  createElectricRayBatteryState,
  createHammerheadBreathHoldState,
  createSailfishInvisibleSwordState,
  createOctopusLongWatchState,
  createLarvaceanState,
  createHumboldtSquidState,
  createCoralSpawningState,
  createDolphinMudRingState,
  createBubbleNetEpisodeState,
  createDvmEpisodeState,
  createHydrothermalEpisodeState,
  createOrcaWaveWashEpisodeState,
  createThresherWhipState,
  computeThresherScreenLayout,
  thresherScreenToWorld,
  createWhaleFallEpisodeState,
  getEpisodeChapterStartSec,
  getEpisodeHazard,
  resolveEpisodeFeatureWorldPos,
  stepBarreleyeEpisode,
  stepBlueWhaleGulpEpisode,
  stepIguanaColdDiveEpisode,
  stepSwordfishBulletTimeEpisode,
  stepGannetPlungeEpisode,
  stepCuttlefishHypnosisEpisode,
  stepMantisShrimpEpisode,
  stepMantaRicochetEpisode,
  stepElectricRayBatteryEpisode,
  stepHammerheadBreathHoldEpisode,
  stepSailfishInvisibleSwordEpisode,
  stepOctopusLongWatchEpisode,
  stepLarvaceanEpisode,
  stepHumboldtSquidEpisode,
  stepCoralSpawningEpisode,
  stepDolphinMudRingEpisode,
  iguanaSceneDepthToWorld,
  swordfishSceneDepthToWorld,
  gannetAltToWorldDepth,
  getEpisodeStoryTime,
  stepBrinePoolEpisode,
  stepBrinicleEpisode,
  stepBubbleNetEpisode,
  stepDvmEpisode,
  stepHydrothermalEpisode,
  stepOrcaWaveWashEpisode,
  stepThresherWhipEpisode,
  stepWhaleFallEpisode,
} from './episodes.js';
import { getHuntCueId, getReturnCueId } from './narrator.js';
import { applyMarineCollisionAvoidance, applyOrthogonalStartleImpulse } from './steering.js';
import {
  resetIncidentalRuntime,
  stepEpisodeIncidentalSounds,
  type IncidentalRuntime,
} from './soundscape.js';
import type {
  CreatureInstance,
  DiveMode,
  DivePhase,
  DiverSpecies,
  EpisodeSpotlightFeatureKey,
  HeroState,
  NarrationCueId,
  PhenomenonSpotlight,
  PhenomenonSpotlightId,
  RareEpisodeId,
  SimulationState,
  SpotlightAnchor,
  SpotlightCategory,
  SpotlightPriority,
  SpotlightStoryMode,
  TripPlan,
  WaveWashOutcome,
} from './types.js';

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
  const sy = depthToScreenY(depthM, state.cameraDepth, env.pxPerMeter, vh);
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

function clearActiveSpotlight(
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
      runtime.spotlightCooldownSec =
        expired.storyMode === 'chapter_sync' ? EPISODE_SPOTLIGHT_COOLDOWN_SEC : SPOTLIGHT_COOLDOWN_SEC;
      events.push({
        kind: 'spotlight_expired',
        restoreMainStory: expired.storyMode === 'override',
      });
    }
    return events;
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

/** Spawns a short-lived floating world-space callout badge at `(x, depth)`. */
export function addPopup(
  state: SimulationState,
  x: number,
  depth: number,
  text: string,
  color = '#38e8ff'
): void {
  state.popups.push({ x, depth, text, color, life: 2.3 });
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

/**
 * Pure factory creating a complete initial `SimulationState` ready to step through a foraging
 * or sleep dive (used directly by headless trajectory tests and aligned with `DeepForagersApp.startNewTrip`).
 */
export function createDiveTripState(
  diver: DiverSpecies,
  mode: Exclude<DiveMode, RareEpisodeId>,
  options: {
    viewportWidth?: number;
    pxPerMeter?: number;
    tripPlan?: TripPlan;
    creatures?: CreatureInstance[];
    xrayMode?: boolean;
  } = {}
): SimulationState {
  const viewportWidth = options.viewportWidth ?? 1280;
  const pxPerMeter = options.pxPerMeter ?? 4.5;
  const spec = getDiverSpec(diver);
  const { preyData, depth, stops, isSleepDive, sleepDepth } =
    options.tripPlan ?? pickRandomTrip(mode, diver);

  const firstStop = stops[0];
  const activePrey = firstStop ? firstStop.preyData : preyData;
  const activeDepth = firstStop ? firstStop.depth : depth;
  const activeHuntDuration = firstStop ? firstStop.huntDuration : computeHuntDuration(undefined, activePrey);
  const activeForagingDuration = firstStop?.foragingDuration ?? computeForagingDuration(0);
  const seafloorDepth = !isSleepDive && activePrey.habitat === 'benthic' ? activeDepth + 14 : null;
  const maxDepthReached = isSleepDive
    ? sleepDepth
    : Math.max(depth, ...stops.map((st) => st.depth));

  const calmSleepOverride = isSleepDive ? spec.kinematics.calmSleepInitialState : undefined;
  const skipsBreaching = !spec.breachesAtStart || Boolean(calmSleepOverride);
  const init = spec.kinematics.initialState;

  return {
    diver,
    time: 0,
    phase: skipsBreaching ? 'BREATHING' : 'BREACHING',
    phaseTimer: 0,
    diveElapsedMinutes: 0,
    cameraX: 0,
    cameraDepth: 0,
    pxPerMeter,
    xrayMode: options.xrayMode ?? true,
    targetDepth: activeDepth,
    maxDepthReached,
    seafloorDepth,
    bathymetry: seafloorDepth !== null ? [{ x: 0, depth: seafloorDepth }] : null,
    huntDuration: activeHuntDuration,
    foragingDuration: activeForagingDuration,
    huntDir: 1,
    repositionWaypoint: null,
    foragingStops: stops,
    currentStopIndex: 0,
    caughtPreyThisTrip: [],
    diveTraceDepths: [0],
    hoveredTarget: null,
    heroInspectZoom: 1,
    isSleepDive,
    sleepDepth,
    episode: null,
    targetPreyData: activePrey,
    triggeredMilestones: new Set(),
    spottedThisTrip: new Set(),
    breathCount: 0,
    breachSplashed: false,
    secondRecoverySpout: false,
    sonarTimer: 0,
    sonarLabel: init.defaultSonarLabel,
    whale: {
      x:
        diver === 'penguin'
          ? viewportWidth * 0.5 + (isSleepDive ? 120 : -106)
          : skipsBreaching
            ? viewportWidth * 0.5
            : viewportWidth * 0.45,
      depth: calmSleepOverride?.depth ?? init.depth,
      angle: calmSleepOverride?.angle ?? init.angle,
      facing: 1,
      scale: spec.baseScale,
      swimFreq: calmSleepOverride?.swimFreq ?? init.swimFreq,
      swimPhase: 0,
      glideFactor: 0,
      flukeEffortPct: 100,
      jawOpen: 0,
      upsideDown: false,
      spermacetiCool: 0,
      vasoconstriction: 0,
      whiskerGlow: 0,
      spleenContraction: 0,
      trillGlow: 0,
      tuskPulse: 0.35,
      sleepHemisphere: 'left',
      plumageAirCoat: diver === 'penguin' ? 1 : undefined,
      microBubbleBoost: diver === 'penguin' ? 0 : undefined,
      penguinPose: diver === 'penguin' ? 'stand' : undefined,
      penguinAirLiftPx: diver === 'penguin' ? 0 : undefined,
      penguinEyesClosed: false,
      lungVolume: init.lungVolume,
      heartPhase: 0,
      sonarFlash: 0,
      oxygen: calmSleepOverride?.oxygen ?? init.oxygen,
      bpm: init.bpm,
    },
    penguinLeopardDodge:
      diver === 'penguin'
        ? {
            active: true,
            triggered: false,
            mode: 'patrol',
            x: viewportWidth * 0.5 + 165,
            depth: 26,
            vx: -72,
            vDepth: 0,
            angle: Math.PI,
            jawOpen: 0,
            timer: 0,
          }
        : null,
    prey: {
      data: activePrey,
      x: viewportWidth * 0.7,
      depth: activeDepth,
      facing: 1,
      visible: false,
      caught: false,
      tugTimer: 0,
      inked: false,
      mantleExpand: 0.5,
      lastJetBurst: false,
      revealAlpha: 0,
    },
    creatures: options.creatures ?? [],
    sonarWaves: [],
    particles: [],
    popups: [],
    activeSpotlight: null,
  };
}

/**
 * Pure factory creating an initial `SimulationState` for any Rare Ocean Episode.
 * Single source of truth shared by `DeepForagersApp._startEpisodeTrip`, `seekEpisodeToChapter`, and tests.
 */
export function createEpisodeTripState(
  episodeId: RareEpisodeId,
  preferredDiver: DiverSpecies = 'seal',
  options: {
    viewportWidth?: number;
    pxPerMeter?: number;
    creatures?: CreatureInstance[];
    xrayMode?: boolean;
    rng?: () => number;
  } = {}
): SimulationState {
  const viewportWidth = options.viewportWidth ?? 1280;
  const pxPerMeter = options.pxPerMeter ?? 4.5;
  const diver: DiverSpecies =
    episodeId === 'brinicle' || episodeId === 'orca_wave_wash'
      ? 'weddell'
      : episodeId === 'bubble_net'
        ? 'whale'
        : episodeId === 'dvm'
          ? preferredDiver
          : preferredDiver === 'whale' || preferredDiver === 'seal'
            ? preferredDiver
            : 'seal';
  const anchorX = Math.max(260, viewportWidth * 0.56);

  const makeHero = (overrides: Partial<HeroState> & { x: number; depth: number; scale: number; swimFreq: number; lungVolume: number; oxygen: number; bpm: number }): HeroState => ({
    angle: 0,
    facing: 1,
    swimPhase: 0,
    glideFactor: 0,
    flukeEffortPct: 100,
    jawOpen: 0,
    upsideDown: false,
    spermacetiCool: 0,
    vasoconstriction: 0,
    whiskerGlow: 0,
    heartPhase: 0,
    sonarFlash: 0,
    ...overrides,
  });

  let episode: NonNullable<SimulationState['episode']>;
  let seafloorDepth: number | null;
  let targetDepth: number;
  let cameraDepth: number;
  let diveTraceDepths: number[];
  let sonarLabel: string;
  let hero: HeroState;

  switch (episodeId) {
    case 'brinicle':
      seafloorDepth = 85;
      targetDepth = 85;
      episode = createBrinicleEpisodeState(anchorX, 85);
      diveTraceDepths = [6];
      cameraDepth = 36;
      sonarLabel = 'Ice Vision';
      hero = makeHero({
        x: anchorX - 185,
        depth: 10,
        angle: 0.22,
        scale: 0.94,
        swimFreq: 3.4,
        spleenContraction: 0,
        trillGlow: 0,
        tuskPulse: 0,
        lungVolume: 0.48,
        oxygen: 96,
        bpm: 48,
      });
      break;
    case 'whalefall':
      seafloorDepth = 2200;
      targetDepth = 2200;
      episode = createWhaleFallEpisodeState(anchorX, 2200);
      diveTraceDepths = [6];
      cameraDepth = 12;
      sonarLabel = 'Pod Vigil';
      hero = makeHero({
        x: anchorX - 240,
        depth: 18,
        angle: 0.05,
        scale: 1.02,
        swimFreq: 2.2,
        spermacetiCool: 0.1,
        lungVolume: 0.9,
        oxygen: 96,
        bpm: 48,
      });
      break;
    case 'dvm':
      seafloorDepth = null;
      targetDepth = 580;
      episode = createDvmEpisodeState(anchorX);
      diveTraceDepths = [540];
      cameraDepth = 535;
      sonarLabel = 'Polar Dusk (20:30)';
      hero = makeHero({
        x: -320,
        depth: 585,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: diver === 'whale' ? 2.6 : 3.4,
        spermacetiCool: diver === 'whale' ? 0.5 : 0,
        vasoconstriction: diver === 'seal' || diver === 'weddell' ? 0.65 : 0,
        whiskerGlow: diver === 'seal' || diver === 'weddell' ? 0.5 : 0,
        spleenContraction: diver === 'weddell' ? 0.6 : 0,
        trillGlow: 0,
        tuskPulse: 0,
        lungVolume: 0.24,
        oxygen: 88,
        bpm: DIVER_SPECS[diver].computeTargetBpm(540),
      });
      break;
    case 'bubble_net':
      seafloorDepth = null;
      targetDepth = 55;
      episode = createBubbleNetEpisodeState(anchorX);
      diveTraceDepths = [18];
      cameraDepth = 24;
      sonarLabel = 'Spiral Approach • 8 m';
      hero = makeHero({
        x: -360,
        depth: 8,
        scale: DIVER_SPECS.whale.baseScale,
        swimFreq: 2.4,
        spermacetiCool: 0.1,
        lungVolume: 0.92,
        oxygen: 96,
        bpm: DIVER_SPECS.whale.computeTargetBpm(8),
      });
      break;
    case 'orca_wave_wash':
      seafloorDepth = null;
      targetDepth = 15;
      episode = createOrcaWaveWashEpisodeState(anchorX, options.rng, viewportWidth);
      diveTraceDepths = [1];
      cameraDepth = 0;
      sonarLabel = 'Pack-Ice Scout • Spy-Hop';
      hero = makeHero({
        x: -360,
        depth: 2,
        scale: DIVER_SPECS.weddell.baseScale,
        swimFreq: 2.6,
        lungVolume: 0.92,
        oxygen: 96,
        bpm: DIVER_SPECS.weddell.computeTargetBpm(2),
      });
      break;
    case 'brine_pool':
      seafloorDepth = 1806;
      targetDepth = 1800;
      episode = createBrinePoolState(anchorX, 1806);
      diveTraceDepths = [1790, 1800];
      cameraDepth = 1794;
      sonarLabel = '165 PSU Halocline • 1,800 m';
      hero = makeHero({
        x: -360,
        depth: 1800,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.6,
        lungVolume: 0.25,
        oxygen: 88,
        bpm: DIVER_SPECS[diver].computeTargetBpm(1800),
      });
      break;
    case 'barreleye_thief':
      seafloorDepth = null;
      targetDepth = 700;
      episode = createBarreleyeState(anchorX, 700);
      diveTraceDepths = [666, 720];
      cameraDepth = 700;
      sonarLabel = '475 nm Skylight • 90° Up';
      hero = makeHero({
        x: -360,
        depth: 700,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.4,
        lungVolume: 0.4,
        oxygen: 92,
        bpm: DIVER_SPECS[diver].computeTargetBpm(700),
      });
      break;
    case 'thresher_whip':
      seafloorDepth = null;
      targetDepth = 25;
      episode = createThresherWhipState(anchorX, 22, viewportWidth);
      diveTraceDepths = [18, 25];
      cameraDepth = 22;
      sonarLabel = 'Circling the Bait Ball • 22 m';
      hero = makeHero({
        x: -360,
        depth: 22,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.6,
        lungVolume: 0.92,
        oxygen: 96,
        bpm: DIVER_SPECS[diver].computeTargetBpm(22),
      });
      break;
    case 'blue_whale_gulp':
      seafloorDepth = null;
      targetDepth = 140;
      episode = createBlueWhaleGulpState(anchorX);
      diveTraceDepths = [104, 140];
      cameraDepth = 132;
      sonarLabel = 'A 25 m Shadow Arrives';
      hero = makeHero({
        x: -360,
        depth: 104,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.2,
        lungVolume: 0.9,
        oxygen: 96,
        bpm: DIVER_SPECS[diver].computeTargetBpm(104),
      });
      break;
    case 'iguana_cold_dive': {
      const iguanaEp = createIguanaColdDiveState(anchorX, viewportWidth);
      seafloorDepth = null;
      targetDepth = 5;
      episode = iguanaEp;
      diveTraceDepths = [0, 4];
      cameraDepth = 0;
      sonarLabel = 'Charging Up on Black Lava';
      hero = makeHero({
        x: -360,
        depth: 0,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 2.2,
        lungVolume: 0.9,
        oxygen: 96,
        bpm: iguanaEp.heartBpm,
      });
      break;
    }
    case 'swordfish_bullet_time':
      seafloorDepth = null;
      targetDepth = 500;
      episode = createSwordfishBulletTimeState(anchorX, viewportWidth);
      diveTraceDepths = [0, 500];
      cameraDepth = 0;
      sonarLabel = 'Sunrise at the Surface';
      hero = makeHero({
        x: -360,
        depth: 0,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 2.2,
        lungVolume: 0.9,
        oxygen: 96,
        bpm: 60,
      });
      break;
    case 'gannet_plunge_dive':
      seafloorDepth = null;
      targetDepth = 12;
      episode = createGannetPlungeState(anchorX, viewportWidth, 800);
      diveTraceDepths = [0, 12];
      cameraDepth = 10;
      sonarLabel = 'Soaring at +30 m';
      hero = makeHero({
        x: -360,
        depth: 0,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 2.2,
        lungVolume: 0.9,
        oxygen: 96,
        bpm: 162,
      });
      break;
    case 'cuttlefish_hypnosis':
      seafloorDepth = null;
      targetDepth = 6;
      episode = createCuttlefishHypnosisState(anchorX, viewportWidth, 800);
      diveTraceDepths = [2, 8];
      cameraDepth = 5;
      sonarLabel = 'Invisible Rock';
      hero = makeHero({
        x: -360,
        depth: 5.8,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.6,
        lungVolume: 0.9,
        oxygen: 96,
        bpm: 38,
      });
      break;
    case 'mantis_shrimp_strike':
      seafloorDepth = null;
      targetDepth = 8;
      episode = createMantisShrimpState(anchorX, viewportWidth, 800);
      diveTraceDepths = [5, 15];
      cameraDepth = 8;
      sonarLabel = '16-Ch Reef Scan';
      hero = makeHero({
        x: -360,
        depth: 8,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.8,
        lungVolume: 0.9,
        oxygen: 96,
        bpm: 86,
      });
      break;
    case 'manta_ricochet':
      seafloorDepth = null;
      targetDepth = 8;
      episode = createMantaRicochetState(anchorX, viewportWidth, 800);
      diveTraceDepths = [2, 18];
      cameraDepth = 8;
      sonarLabel = 'Lunar Tidal Plankton Trap';
      hero = makeHero({
        x: -360,
        depth: 8,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.4,
        lungVolume: 0.95,
        oxygen: 98,
        bpm: 34,
      });
      break;
    case 'electric_ray_battery':
      seafloorDepth = null;
      targetDepth = 12;
      episode = createElectricRayBatteryState(anchorX, viewportWidth, 800);
      diveTraceDepths = [6, 20];
      cameraDepth = 12;
      sonarLabel = 'Sand Cloak • 15 µV Sense';
      hero = makeHero({
        x: -360,
        depth: 12,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.5,
        lungVolume: 0.95,
        oxygen: 97,
        bpm: 36,
      });
      break;
    case 'hammerhead_breath_hold':
      seafloorDepth = null;
      targetDepth = 18;
      episode = createHammerheadBreathHoldState(anchorX, viewportWidth, 800);
      diveTraceDepths = [18, 800];
      cameraDepth = 18;
      sonarLabel = 'Oahu Seamount • 26.0°C';
      hero = makeHero({
        x: -360,
        depth: 18,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.5,
        lungVolume: 0.95,
        oxygen: 100,
        bpm: 44,
      });
      break;
    case 'sailfish_invisible_sword':
      seafloorDepth = null;
      targetDepth = 3;
      episode = createSailfishInvisibleSwordState(anchorX, viewportWidth, 800);
      diveTraceDepths = [1, 5];
      cameraDepth = 2;
      sonarLabel = 'Isla Mujeres • ~26°C';
      hero = makeHero({
        x: -360,
        depth: 3,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.8,
        lungVolume: 0.95,
        oxygen: 100,
        bpm: 48,
      });
      break;
    case 'octopus_long_watch':
      seafloorDepth = null;
      targetDepth = 12;
      episode = createOctopusLongWatchState(anchorX, viewportWidth, 800);
      diveTraceDepths = [10, 14];
      cameraDepth = 12;
      sonarLabel = 'Puget Sound • ~10°C';
      hero = makeHero({
        x: -360,
        depth: 12,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.2,
        lungVolume: 0.95,
        oxygen: 100,
        bpm: 48,
      });
      break;
    case 'larvacean_mucus_palace':
      seafloorDepth = null;
      targetDepth = 100;
      episode = createLarvaceanState(anchorX, viewportWidth, 800);
      diveTraceDepths = [100, 1000];
      cameraDepth = 100;
      sonarLabel = 'Monterey Bay • ~100 m';
      hero = makeHero({
        x: -360,
        depth: 100,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.2,
        lungVolume: 0.95,
        oxygen: 100,
        bpm: 44,
      });
      break;
    case 'humboldt_squid_double_life':
      seafloorDepth = null;
      targetDepth = 300;
      episode = createHumboldtSquidState(anchorX, viewportWidth, 800);
      diveTraceDepths = [20, 300];
      cameraDepth = 300;
      sonarLabel = 'Gulf of California • ~10°C';
      hero = makeHero({
        x: -360,
        depth: 300,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.4,
        lungVolume: 0.95,
        oxygen: 100,
        bpm: 44,
      });
      break;
    case 'coral_spawning':
      seafloorDepth = 12;
      targetDepth = 8;
      episode = createCoralSpawningState(anchorX, viewportWidth, 800);
      diveTraceDepths = [1, 12];
      cameraDepth = 6;
      sonarLabel = 'Orpheus Island • ~27°C';
      hero = makeHero({
        x: -360,
        depth: 8,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.0,
        lungVolume: 0.95,
        oxygen: 100,
        bpm: 44,
      });
      break;
    case 'dolphin_mud_ring':
      seafloorDepth = 1.5;
      targetDepth = 0.7;
      episode = createDolphinMudRingState(anchorX, viewportWidth, 800);
      diveTraceDepths = [0.2, 1.5];
      cameraDepth = 0.5;
      sonarLabel = 'Florida Bay • ~26°C';
      hero = makeHero({
        x: -360,
        depth: 0.7,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: 1.0,
        lungVolume: 0.95,
        oxygen: 100,
        bpm: 44,
      });
      break;
    case 'hydrothermal':
      seafloorDepth = 2400;
      targetDepth = 2400;
      episode = createHydrothermalEpisodeState(anchorX, 2400);
      diveTraceDepths = [1800, 2240];
      cameraDepth = 2330;
      sonarLabel = 'No Boil (241 atm)';
      hero = makeHero({
        x: anchorX - 245,
        depth: 2315,
        angle: 0.55,
        scale: DIVER_SPECS[diver].baseScale,
        swimFreq: diver === 'seal' ? 3.8 : 3.2,
        spermacetiCool: diver === 'whale' ? 0.9 : 0,
        vasoconstriction: diver === 'seal' ? 0.95 : 0,
        whiskerGlow: diver === 'seal' ? 0.7 : 0,
        lungVolume: 0.14,
        oxygen: 78,
        bpm: diver === 'seal' ? 9 : 14,
      });
      break;
  }

  return {
    diver,
    time: 0,
    phase: 'DESCENDING',
    phaseTimer: 0,
    diveElapsedMinutes: 0,
    cameraX: 0,
    cameraDepth,
    pxPerMeter,
    xrayMode: options.xrayMode ?? true,
    targetDepth,
    maxDepthReached: targetDepth,
    seafloorDepth,
    bathymetry: null,
    huntDuration: 6.5,
    huntDir: 1,
    repositionWaypoint: null,
    foragingStops: [],
    currentStopIndex: 0,
    caughtPreyThisTrip: [],
    diveTraceDepths,
    hoveredTarget: null,
    heroInspectZoom: 1,
    isSleepDive: false,
    sleepDepth: 0,
    episode,
    penguinLeopardDodge: null,
    targetPreyData: PREY_CATALOG[0]!,
    triggeredMilestones: new Set(),
    spottedThisTrip: new Set(),
    breathCount: 0,
    breachSplashed: false,
    secondRecoverySpout: false,
    sonarTimer: 0,
    sonarLabel,
    whale: hero,
    prey: null,
    creatures: options.creatures ?? [],
    sonarWaves: [],
    particles: [],
    popups: [],
    activeSpotlight: null,
  };
}

function emitSpout(
  state: SimulationState,
  pxPerMeter: number,
  whale: HeroState,
  events: SimEvent[],
  rng: () => number
): void {
  const noseX = whale.x + whale.facing * 102;
  const noseDepth = whale.depth - 5;
  for (let i = 0; i < 26; i++) {
    const spread = (rng() - 0.5) * 0.55;
    const angle = (whale.facing > 0 ? -Math.PI * 0.34 : -Math.PI * 0.66) + spread;
    const speed = 75 + rng() * 115;
    state.particles.push({
      x: noseX,
      depth: noseDepth,
      vx: Math.cos(angle) * speed,
      vDepth: (Math.sin(angle) * speed) / pxPerMeter,
      r: 4 + rng() * 7,
      color: i % 3 === 0 ? '#ffffff' : '#c8f5ff',
      life: 1.1 + rng() * 0.6,
      maxLife: 1.7,
      gravity: 28,
      opacity: 0.78,
      glow: false,
    });
  }
  events.push({ kind: 'sound', sound: state.diver === 'beaked_whale' ? 'beaked_spout' : 'spout' });
}

function emitSealBreath(
  state: SimulationState,
  pxPerMeter: number,
  seal: HeroState,
  events: SimEvent[],
  rng: () => number
): void {
  const noseX = seal.x + seal.facing * 76;
  const noseDepth = seal.depth - 2;
  for (let i = 0; i < 12; i++) {
    const spread = (rng() - 0.5) * 0.48;
    const angle = (seal.facing > 0 ? -Math.PI * 0.18 : -Math.PI * 0.82) + spread;
    const speed = 36 + rng() * 48;
    state.particles.push({
      x: noseX,
      depth: noseDepth,
      vx: Math.cos(angle) * speed,
      vDepth: (Math.sin(angle) * speed) / pxPerMeter,
      r: 2.2 + rng() * 3.5,
      color: i % 2 === 0 ? '#ffffff' : '#dbeafe',
      life: 0.55 + rng() * 0.35,
      maxLife: 0.9,
      gravity: 16,
      opacity: 0.72,
      glow: false,
    });
  }
  events.push({ kind: 'sound', sound: 'spout' });
}

function emitSiltCloud(
  state: SimulationState,
  pxPerMeter: number,
  x: number,
  floorDepth: number,
  count: number,
  rng: () => number
): void {
  const exactFloor = computeSeafloorDepthAtX(floorDepth, x, pxPerMeter);
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI * (0.15 + rng() * 0.7);
    const speed = 18 + rng() * 45;
    state.particles.push({
      x: x + (rng() - 0.5) * 55,
      depth: exactFloor - 1.0,
      vx: Math.cos(angle) * speed,
      vDepth: (Math.sin(angle) * speed) / pxPerMeter,
      r: 4 + rng() * 7,
      color: i % 2 === 0 ? '#64748b' : '#475569',
      life: 0.8 + rng() * 0.6,
      maxLife: 1.4,
      gravity: 12,
      opacity: 0.45,
      glow: false,
    });
  }
}

function emitSplash(
  state: SimulationState,
  pxPerMeter: number,
  x: number,
  depth: number,
  count: number,
  rng: () => number
): void {
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI * (0.15 + rng() * 0.7);
    const speed = 60 + rng() * 140;
    state.particles.push({
      x: x + (rng() - 0.5) * 80,
      depth,
      vx: Math.cos(angle) * speed,
      vDepth: (Math.sin(angle) * speed) / pxPerMeter,
      r: 3 + rng() * 5,
      color: i % 2 === 0 ? '#ffffff' : '#8ae8ff',
      life: 0.9 + rng() * 0.6,
      maxLife: 1.5,
      gravity: 55,
      opacity: 0.9,
      glow: false,
    });
  }
}

function emitBubbles(
  state: SimulationState,
  x: number,
  depth: number,
  count: number,
  rng: () => number
): void {
  if (depth <= 0.2) return;
  for (let i = 0; i < count; i++) {
    const surfaceRadius = 3.2 + rng() * 3.2;
    const bubbleDepth = Math.max(0.3, depth + (rng() - 0.5) * 2.5);
    const life = 1.6 + rng() * 0.9;
    state.particles.push({
      x: x + (rng() - 0.5) * 28,
      depth: bubbleDepth,
      vx: (rng() - 0.5) * 26,
      vDepth: -(6 + rng() * 8),
      r: computeBoyleBubbleRadius(surfaceRadius, bubbleDepth),
      boyleSurfaceRadius: surfaceRadius,
      color: i % 2 === 0 ? '#dff8ff' : '#8ae8ff',
      life,
      maxLife: life,
      gravity: -22,
      opacity: 0.85,
      glow: false,
    });
  }
}

function emitBiolumWake(
  state: SimulationState,
  pxPerMeter: number,
  intensity: number,
  rng: () => number
): { tailX: number; tailDepth: number } {
  const w = state.whale;
  const spec = getDiverSpec(state.diver);
  const frontAngle = w.facing > 0 ? w.angle : Math.PI + w.angle;
  const tailDist = spec.kinematics.flukingSplashOffsetPx;
  const tailX = w.x - Math.cos(frontAngle) * tailDist;
  const tailDepth = w.depth - (Math.sin(frontAngle) * tailDist) / pxPerMeter;
  const count = intensity > 0.55 ? 3 : 2;

  for (let i = 0; i < count; i++) {
    const life = 0.45 + rng() * 0.35;
    state.particles.push({
      x: tailX + (rng() - 0.5) * 18,
      depth: tailDepth + (rng() - 0.5) * 3.5,
      vx: -w.facing * (12 + rng() * 24),
      vDepth: (rng() - 0.5) * 2.2,
      r: 1.4 + rng() * 1.4,
      color: rng() < 0.65 ? '#38e8ff' : '#67e8f9',
      life,
      maxLife: life,
      gravity: 0,
      opacity: Math.min(0.95, 0.45 + intensity * 0.45),
      glow: true,
    });
  }
  return { tailX, tailDepth };
}

function emitSonar(
  state: SimulationState,
  pxPerMeter: number,
  whale: HeroState,
  isBuzz: boolean,
  proximity: number,
  events: SimEvent[]
): void {
  const frontAngle = whale.facing > 0 ? whale.angle : Math.PI + whale.angle;
  const headX = whale.x + Math.cos(frontAngle) * 105;
  const headDepth = whale.depth + (Math.sin(frontAngle) * 105) / pxPerMeter;
  whale.sonarFlash = 1.0;
  state.sonarWaves.push({
    x: headX,
    depth: headDepth,
    angle: frontAngle,
    radius: 18,
    maxRadius: isBuzz ? 190 : 380 - proximity * 120,
    speed: isBuzz ? 410 : 280 + proximity * 90,
    isBuzz,
  });
  if (state.diver === 'beaked_whale') {
    events.push({ kind: 'sound', sound: 'beaked_sonar_click' });
  } else {
    events.push({ kind: 'sound_sonar_click', isBuzz, proximity });
  }
}

function emitCodaWave(
  state: SimulationState,
  pxPerMeter: number,
  originX: number,
  originDepth: number,
  aimAngle: number,
  isReply: boolean,
  beatIndex: number,
  events: SimEvent[],
  creature?: CreatureInstance
): void {
  if (isReply && creature) {
    creature.codaGlow = 1.0;
  } else {
    state.whale.sonarFlash = 1.0;
  }
  state.sonarWaves.push({
    x: originX + Math.cos(aimAngle) * (isReply ? 46 : 92),
    depth: originDepth + (Math.sin(aimAngle) * (isReply ? 46 : 92)) / pxPerMeter,
    angle: aimAngle,
    radius: 22,
    maxRadius: 430,
    speed: 300,
    isBuzz: false,
    isCoda: true,
  });
  events.push({ kind: 'sound_coda_click', isReply, beatIndex });
}

function tickCodaEvents(
  state: SimulationState,
  dt: number,
  pxPerMeter: number,
  runtime: SimRuntime,
  events: SimEvent[]
): void {
  if (runtime.pendingCodaEvents.length === 0) return;
  const w = state.whale;
  const remaining: PendingCodaEvent[] = [];

  for (const ev of runtime.pendingCodaEvents) {
    ev.delay -= dt;
    if (ev.delay <= 0) {
      const c = ev.creature;
      if (ev.source === 'hero' && c) {
        const aim = Math.atan2((c.depth - w.depth) * pxPerMeter, c.x - w.x);
        emitCodaWave(state, pxPerMeter, w.x, w.depth, aim, false, ev.beatIndex, events);
      } else if (c) {
        const aim =
          state.diver === 'whale'
            ? Math.atan2((w.depth - c.depth) * pxPerMeter, w.x - c.x)
            : c.vx >= 0
              ? 0
              : Math.PI;
        emitCodaWave(state, pxPerMeter, c.x, c.depth, aim, true, ev.beatIndex, events, c);
      }
    } else {
      remaining.push(ev);
    }
  }

  runtime.pendingCodaEvents = remaining;
}

interface EpisodeSpotlightBeat {
  episode: RareEpisodeId;
  chapter: 0 | 1 | 2 | 3;
  minElapsedSec: number;
  featureKey: EpisodeSpotlightFeatureKey;
  badgeText: string;
  xrayOffBadgeText?: string;
  accent: string;
  radiusPx: number;
}

export const EPISODE_SPOTLIGHT_BEATS: readonly EpisodeSpotlightBeat[] = [
  // 1. Antarctic Brinicle (12 highlights — 3 per chapter)
  { episode: 'brinicle', chapter: 0, minElapsedSec: 0.5, featureKey: 'brinicle_sea_ice_rejection', badgeText: '-22°C Ice Rejects Salt', accent: '#74f2ff', radiusPx: 76 },
  { episode: 'brinicle', chapter: 0, minElapsedSec: 7.0, featureKey: 'brinicle_supercooled_brine', badgeText: '-6.2°C Supercooled Brine', accent: '#74f2ff', radiusPx: 78 },
  { episode: 'brinicle', chapter: 0, minElapsedSec: 13.5, featureKey: 'brinicle_density_plunge', badgeText: '115 PSU Dense Plume Sinks', accent: '#38bdf8', radiusPx: 76 },
  { episode: 'brinicle', chapter: 1, minElapsedSec: 18.5, featureKey: 'brinicle_ice_chimney', badgeText: 'Hollow Ice Chimney Accretes', accent: '#bae6fd', radiusPx: 84 },
  { episode: 'brinicle', chapter: 1, minElapsedSec: 25.5, featureKey: 'brinicle_crystal_tip', badgeText: 'Flash-Freezing Chimney Tip', accent: '#7dd3fc', radiusPx: 76 },
  { episode: 'brinicle', chapter: 1, minElapsedSec: 32.5, featureKey: 'brinicle_icefish_dodge', badgeText: 'Icefish Peel Out of Path', accent: '#a5f3fc', radiusPx: 74 },
  { episode: 'brinicle', chapter: 2, minElapsedSec: 44.5, featureKey: 'brinicle_seabed_touchdown', badgeText: 'Seabed Touchdown • 85 m', accent: '#74f2ff', radiusPx: 86 },
  { episode: 'brinicle', chapter: 2, minElapsedSec: 51.0, featureKey: 'brinicle_frost_web', badgeText: 'Creeping Seafloor Frost Web', accent: '#67e8f9', radiusPx: 90 },
  { episode: 'brinicle', chapter: 2, minElapsedSec: 57.5, featureKey: 'brinicle_benthic_encase', badgeText: 'Anchor Ice Coats Benthos', accent: '#bae6fd', radiusPx: 76 },
  { episode: 'brinicle', chapter: 3, minElapsedSec: 62.5, featureKey: 'brinicle_icefish_escape', badgeText: 'Icefish Lateral Escape', accent: '#a5f3fc', radiusPx: 74 },
  { episode: 'brinicle', chapter: 3, minElapsedSec: 69.0, featureKey: 'brinicle_haline_halo', badgeText: 'Crystalline Sea-Star Halos', accent: '#7dd3fc', radiusPx: 78 },
  { episode: 'brinicle', chapter: 3, minElapsedSec: 75.5, featureKey: 'brinicle_freezing_physics', badgeText: 'Freezing-Point Depression', accent: '#38e8ff', radiusPx: 86 },

  // 2. Hydrothermal Black Smokers (12 highlights — 3 per chapter)
  { episode: 'hydrothermal', chapter: 0, minElapsedSec: 0.5, featureKey: 'vent_rift_crack', badgeText: '2,400 m Volcanic Rift Crack', accent: '#f59e0b', radiusPx: 82 },
  { episode: 'hydrothermal', chapter: 0, minElapsedSec: 7.0, featureKey: 'vent_sulfide_chimney', badgeText: 'Polymetallic Sulfide Spire', accent: '#f59e0b', radiusPx: 88 },
  { episode: 'hydrothermal', chapter: 0, minElapsedSec: 13.5, featureKey: 'vent_pressure_wall', badgeText: '241 atm Crushing Weight', accent: '#fbbf24', radiusPx: 84 },
  { episode: 'hydrothermal', chapter: 1, minElapsedSec: 16.5, featureKey: 'vent_supercritical_plume', badgeText: '380°C • 241 atm No-Boil', accent: '#fb923c', radiusPx: 86 },
  { episode: 'hydrothermal', chapter: 1, minElapsedSec: 23.0, featureKey: 'vent_black_smoke', badgeText: 'Iron-Sulfide Smoke Precipitates', accent: '#f97316', radiusPx: 90 },
  { episode: 'hydrothermal', chapter: 1, minElapsedSec: 29.5, featureKey: 'vent_thermal_gradient', badgeText: '380°C Plume Meets 1.1°C Sea', accent: '#fbbf24', radiusPx: 84 },
  { episode: 'hydrothermal', chapter: 2, minElapsedSec: 38.5, featureKey: 'vent_yeti_farming', badgeText: 'Yeti Crab Claw Farming', accent: '#fde68a', radiusPx: 78 },
  { episode: 'hydrothermal', chapter: 2, minElapsedSec: 45.5, featureKey: 'vent_goldilocks_zone', badgeText: '~20°C Goldilocks Habitat Ring', accent: '#fbbf24', radiusPx: 84 },
  { episode: 'hydrothermal', chapter: 2, minElapsedSec: 52.5, featureKey: 'vent_bacteria_snow', badgeText: 'Chemosynthetic Bacteria Mote', accent: '#f59e0b', radiusPx: 80 },
  { episode: 'hydrothermal', chapter: 3, minElapsedSec: 64.5, featureKey: 'vent_chemosynthesis', badgeText: 'Sunless Tube Worm Oasis', accent: '#fbbf24', radiusPx: 84 },
  { episode: 'hydrothermal', chapter: 3, minElapsedSec: 71.0, featureKey: 'vent_ghost_octopus', badgeText: 'Abyssal Vent Neighbors', accent: '#fde68a', radiusPx: 76 },
  { episode: 'hydrothermal', chapter: 3, minElapsedSec: 77.5, featureKey: 'vent_europa_blueprint', badgeText: 'Blueprint for Europa & Enceladus', accent: '#38bdf8', radiusPx: 88 },

  // 3. Abyssal Whale Fall (12 highlights — 3 per chapter)
  { episode: 'whalefall', chapter: 0, minElapsedSec: 0.5, featureKey: 'whalefall_pod_vigil', badgeText: 'Epimeletic Pod Vigil', accent: '#93c5fd', radiusPx: 92 },
  { episode: 'whalefall', chapter: 0, minElapsedSec: 7.0, featureKey: 'whalefall_final_breath', badgeText: 'Final Surface Breath Mist', accent: '#bae6fd', radiusPx: 82 },
  { episode: 'whalefall', chapter: 0, minElapsedSec: 14.5, featureKey: 'whalefall_abyssal_sink', badgeText: '2,200 m Abyssal Settlement', accent: '#7dd3fc', radiusPx: 88 },
  { episode: 'whalefall', chapter: 1, minElapsedSec: 24.5, featureKey: 'whalefall_scent_plume', badgeText: 'Down-Current Scent Plume', accent: '#cbd5e1', radiusPx: 84 },
  { episode: 'whalefall', chapter: 1, minElapsedSec: 31.5, featureKey: 'whalefall_scavengers', badgeText: 'Sleeper Sharks & Hagfish', accent: '#cbd5e1', radiusPx: 88 },
  { episode: 'whalefall', chapter: 1, minElapsedSec: 38.5, featureKey: 'whalefall_giant_isopods', badgeText: 'Giant Isopods & Rattails', accent: '#e2e8f0', radiusPx: 80 },
  { episode: 'whalefall', chapter: 2, minElapsedSec: 48.5, featureKey: 'whalefall_ivory_skeleton', badgeText: 'Bare Articulated Skeleton', accent: '#e2e8f0', radiusPx: 90 },
  { episode: 'whalefall', chapter: 2, minElapsedSec: 55.5, featureKey: 'whalefall_osedax', badgeText: 'Osedax Acid Bone Roots', accent: '#fb7185', radiusPx: 86 },
  { episode: 'whalefall', chapter: 2, minElapsedSec: 62.5, featureKey: 'whalefall_lipid_harvest', badgeText: 'Symbiotic Bone-Lipid Digest', accent: '#fda4af', radiusPx: 84 },
  { episode: 'whalefall', chapter: 3, minElapsedSec: 72.5, featureKey: 'whalefall_sulfide_mats', badgeText: 'H₂S Microbial Mats Glow', accent: '#fde047', radiusPx: 88 },
  { episode: 'whalefall', chapter: 3, minElapsedSec: 79.5, featureKey: 'whalefall_reef', badgeText: '50-Year Sulfophilic Reef', accent: '#fde047', radiusPx: 94 },
  { episode: 'whalefall', chapter: 3, minElapsedSec: 86.5, featureKey: 'whalefall_stepping_stone', badgeText: '2,000-Year Food Island', accent: '#fef08a', radiusPx: 90 },

  // 4. The Great Diel Vertical Migration (12 highlights — 1 event-locked + 11 timed)
  { episode: 'dvm', chapter: 0, minElapsedSec: 0.5, featureKey: 'dvm_polar_dusk', badgeText: 'Polar Dusk Settling', accent: '#f59e0b', radiusPx: 86 },
  { episode: 'dvm', chapter: 0, minElapsedSec: 7.0, featureKey: 'dvm_isolume_elevator', badgeText: 'Isolume Light Elevator', accent: '#818cf8', radiusPx: 90 },
  { episode: 'dvm', chapter: 0, minElapsedSec: 13.5, featureKey: 'dvm_krill_vanguard', badgeText: 'Krill Swarm Leads Ascent', accent: '#ff9aa2', radiusPx: 82 },
  { episode: 'dvm', chapter: 1, minElapsedSec: 22.5, featureKey: 'dvm_counter_illum', badgeText: 'Ventral Counter-Illum', accent: '#38e8ff', radiusPx: 86 },
  { episode: 'dvm', chapter: 1, minElapsedSec: 29.5, featureKey: 'dvm_jellies_squids', badgeText: 'Glass Squids & Comb Jellies', accent: '#c084fc', radiusPx: 82 },
  { episode: 'dvm', chapter: 1, minElapsedSec: 36.5, featureKey: 'dvm_largest_migration', badgeText: '500 m Daily Living Wave', accent: '#818cf8', radiusPx: 94 },
  // dvm_phantom_seafloor triggers on first sonarEchoTriggered (~52.2 s)
  { episode: 'dvm', chapter: 2, minElapsedSec: 59.0, featureKey: 'dvm_swim_bladders', badgeText: 'Gas Bladders Mimic Rock', accent: '#7dd3fc', radiusPx: 84 },
  { episode: 'dvm', chapter: 2, minElapsedSec: 66.0, featureKey: 'dvm_sleeping_predators', badgeText: 'Snoozing Top Predators 💤', accent: '#93c5fd', radiusPx: 88 },
  { episode: 'dvm', chapter: 3, minElapsedSec: 78.5, featureKey: 'dvm_dawn_alarm', badgeText: 'Polar Dawn Wakes Hunters', accent: '#fde047', radiusPx: 86 },
  { episode: 'dvm', chapter: 3, minElapsedSec: 85.0, featureKey: 'dvm_predawn_retreat', badgeText: 'Pre-Dawn Vertical Retreat', accent: '#a5b4fc', radiusPx: 90 },
  { episode: 'dvm', chapter: 3, minElapsedSec: 91.5, featureKey: 'dvm_carbon_pump', badgeText: 'Biological Carbon Pump', accent: '#38e8ff', radiusPx: 88 },

  // 5. Humpback Whale Bubble-Net Feeding (12 highlights — 2 event-locked + 10 timed)
  { episode: 'bubble_net', chapter: 0, minElapsedSec: 0.5, featureKey: 'bubblenet_spiral_dive', badgeText: 'Cooperative Spiral Dive', accent: '#38bdf8', radiusPx: 90 },
  { episode: 'bubble_net', chapter: 0, minElapsedSec: 7.0, featureKey: 'bubblenet_krill_baitball', badgeText: 'Krill Baitball Corralled', accent: '#fb7185', radiusPx: 84 },
  { episode: 'bubble_net', chapter: 0, minElapsedSec: 13.5, featureKey: 'bubblenet_flanker_guard', badgeText: 'Pod Mates Guard Net Floor', accent: '#7dd3fc', radiusPx: 86 },
  { episode: 'bubble_net', chapter: 1, minElapsedSec: 22.5, featureKey: 'bubblenet_boyle_curtain', badgeText: 'Boyle ~6× Bubble Curtain', accent: '#7dd3fc', radiusPx: 94 },
  { episode: 'bubble_net', chapter: 1, minElapsedSec: 29.5, featureKey: 'bubblenet_acoustic_wall', badgeText: 'Glittering Air-Wall Trap', accent: '#38bdf8', radiusPx: 90 },
  { episode: 'bubble_net', chapter: 1, minElapsedSec: 36.5, featureKey: 'bubblenet_tightening_net', badgeText: 'Tightening Spiral Shrink', accent: '#bae6fd', radiusPx: 86 },
  // bubblenet_trumpet_call triggers on first trumpetTriggered (~50.1 s), bubblenet_trumpet_lunge on breachedNow (~65 s)
  { episode: 'bubble_net', chapter: 2, minElapsedSec: 57.0, featureKey: 'bubblenet_jaw_gape', badgeText: '80° Articulated Scoop Jaw', accent: '#7dd3fc', radiusPx: 90 },
  { episode: 'bubble_net', chapter: 3, minElapsedSec: 74.5, featureKey: 'bubblenet_clamped_pouch', badgeText: '15,000-Gal Throat Pleats', accent: '#bae6fd', radiusPx: 90 },
  { episode: 'bubble_net', chapter: 3, minElapsedSec: 81.0, featureKey: 'bubblenet_baleen_sieve', badgeText: 'Keratin Baleen Sieve', xrayOffBadgeText: 'Baleen Filter • Press X', accent: '#fde68a', radiusPx: 86 },
  { episode: 'bubble_net', chapter: 3, minElapsedSec: 87.5, featureKey: 'bubblenet_tongue_press', badgeText: 'Muscular Tongue Filtration', xrayOffBadgeText: 'Tongue Press • Press X', accent: '#fef08a', radiusPx: 84 },

  // 6. Antarctic Orca Wave-Washing (12 highlights — 3 per chapter)
  { episode: 'orca_wave_wash', chapter: 0, minElapsedSec: 0.6, featureKey: 'orcawash_spy_hop', badgeText: 'Type B1 Spy-Hop Scout', accent: '#22d3ee', radiusPx: 86 },
  { episode: 'orca_wave_wash', chapter: 0, minElapsedSec: 5.8, featureKey: 'orcawash_pulsed_calls', badgeText: 'Pulsed Pod Coordination Calls', accent: '#38bdf8', radiusPx: 90 },
  { episode: 'orca_wave_wash', chapter: 0, minElapsedSec: 11.2, featureKey: 'orcawash_submerged_apron', badgeText: '90% Underwater Ice Apron', accent: '#67e8f9', radiusPx: 94 },
  { episode: 'orca_wave_wash', chapter: 1, minElapsedSec: 16.8, featureKey: 'orcawash_abreast_formation', badgeText: '4-Abreast Synchronized Line', accent: '#22d3ee', radiusPx: 96 },
  { episode: 'orca_wave_wash', chapter: 1, minElapsedSec: 23.5, featureKey: 'orcawash_kelvin_superposition', badgeText: 'Constructive Wake Crest', xrayOffBadgeText: 'Wave Vectors • Press X', accent: '#7dd3fc', radiusPx: 98 },
  { episode: 'orca_wave_wash', chapter: 1, minElapsedSec: 32.5, featureKey: 'orcawash_first_fracture', badgeText: 'Flexural Ice Fracture!', accent: '#a5f3fc', radiusPx: 92 },
  { episode: 'orca_wave_wash', chapter: 2, minElapsedSec: 49.0, featureKey: 'orcawash_sub_ice_dive', badgeText: 'Sub-Ice Pod Dive', xrayOffBadgeText: 'Sub-Ice Pod • Press X', accent: '#38bdf8', radiusPx: 94 },
  { episode: 'orca_wave_wash', chapter: 2, minElapsedSec: 56.5, featureKey: 'orcawash_shrinking_floe', badgeText: 'Pass-by-Pass Shrinking Floe', accent: '#67e8f9', radiusPx: 90 },
  { episode: 'orca_wave_wash', chapter: 2, minElapsedSec: 66.0, featureKey: 'orcawash_wash_off', badgeText: 'Tilted Crest Washes Seal!', accent: '#bae6fd', radiusPx: 88 },
  { episode: 'orca_wave_wash', chapter: 3, minElapsedSec: 88.8, featureKey: 'orcawash_bubble_burst', badgeText: 'Fluke-Slap Bubble Burst', accent: '#22d3ee', radiusPx: 90 },
  { episode: 'orca_wave_wash', chapter: 3, minElapsedSec: 95.2, featureKey: 'orcawash_seal_escape', badgeText: 'Agile S-Turn Seal Escape', accent: '#5bf5c8', radiusPx: 84 },
  { episode: 'orca_wave_wash', chapter: 3, minElapsedSec: 102.0, featureKey: 'orcawash_fast_ice_refuge', badgeText: 'Solid Fast-Ice Refuge', accent: '#e0f2fe', radiusPx: 92 },
  // 7. Abyssal Brine Pool — "The Underwater Lake" (12)
  { episode: 'brine_pool', chapter: 0, minElapsedSec: 0.8, featureKey: 'brine_underwater_shore', badgeText: 'Two-Liquid Halocline Shore', accent: '#34d399', radiusPx: 94 },
  { episode: 'brine_pool', chapter: 0, minElapsedSec: 7.4, featureKey: 'brine_salt_diapir_rim', badgeText: 'Buried Salt-Diapir Basin', accent: '#6ee7b7', radiusPx: 88 },
  { episode: 'brine_pool', chapter: 0, minElapsedSec: 14.2, featureKey: 'brine_internal_wave', badgeText: 'Slow g′ Internal Ripples', accent: '#a7f3d0', radiusPx: 90 },
  { episode: 'brine_pool', chapter: 1, minElapsedSec: 25.4, featureKey: 'brine_buoyancy_bounce', badgeText: 'Carcass Bounces on Brine!', accent: '#34d399', radiusPx: 86 },
  { episode: 'brine_pool', chapter: 1, minElapsedSec: 32.5, featureKey: 'brine_density_wall', badgeText: '165 PSU Density Wall', xrayOffBadgeText: 'Density Gradient • Press X', accent: '#6ee7b7', radiusPx: 94 },
  { episode: 'brine_pool', chapter: 1, minElapsedSec: 39.8, featureKey: 'brine_salt_beats_heat', badgeText: '12°C Brine: Salt Beats Heat', accent: '#fbbf24', radiusPx: 90 },
  { episode: 'brine_pool', chapter: 2, minElapsedSec: 49.4, featureKey: 'brine_eel_plunge', badgeText: 'Cutthroat Eel Brine Plunge', accent: '#f59e0b', radiusPx: 86 },
  { episode: 'brine_pool', chapter: 2, minElapsedSec: 56.2, featureKey: 'brine_toxic_spasm', badgeText: 'Anoxic Osmotic Shock!', xrayOffBadgeText: 'Gill Shock • Press X', accent: '#f87171', radiusPx: 88 },
  { episode: 'brine_pool', chapter: 2, minElapsedSec: 63.4, featureKey: 'brine_oxygen_recoil', badgeText: 'Rapid Oxygenated Recoil', accent: '#38bdf8', radiusPx: 86 },
  { episode: 'brine_pool', chapter: 3, minElapsedSec: 73.0, featureKey: 'brine_mussel_ring', badgeText: 'Bathymodiolus Methane Reef', xrayOffBadgeText: 'Mussel Symbiosis • Press X', accent: '#34d399', radiusPx: 92 },
  { episode: 'brine_pool', chapter: 3, minElapsedSec: 79.8, featureKey: 'brine_rim_grazers', badgeText: 'Rim Crabs & Beggiatoa Mats', accent: '#fde68a', radiusPx: 86 },
  { episode: 'brine_pool', chapter: 3, minElapsedSec: 86.6, featureKey: 'brine_methane_seep', badgeText: 'Rising CH₄ Cold-Seep Plume', accent: '#7dd3fc', radiusPx: 88 },
  // 8. Deep-Sea Barreleye Fish — "The Glass-Domed Thief" (12)
  { episode: 'barreleye_thief', chapter: 0, minElapsedSec: 2.2, featureKey: 'barreleye_nostril_illusion', badgeText: 'Nostrils (Not Eyes!)', accent: '#fbbf24', radiusPx: 66 },
  { episode: 'barreleye_thief', chapter: 0, minElapsedSec: 10.6, featureKey: 'barreleye_glass_dome', badgeText: 'Fluid-Filled Glass Skull Dome', accent: '#38e8ff', radiusPx: 82 },
  { episode: 'barreleye_thief', chapter: 0, minElapsedSec: 17.5, featureKey: 'barreleye_siphonophore_chandelier', badgeText: '10 m Siphonophore Chandelier', accent: '#c084fc', radiusPx: 98 },
  { episode: 'barreleye_thief', chapter: 1, minElapsedSec: 25.5, featureKey: 'barreleye_copepod_snare', badgeText: 'Snared Copepod • Alarm Wave', accent: '#f472b6', radiusPx: 74 },
  { episode: 'barreleye_thief', chapter: 1, minElapsedSec: 34.8, featureKey: 'barreleye_green_filter', badgeText: 'Emerald 475 nm Blue Filter', xrayOffBadgeText: '475 nm Lens Filter • Press X', accent: '#34d399', radiusPx: 90 },
  { episode: 'barreleye_thief', chapter: 1, minElapsedSec: 41.5, featureKey: 'barreleye_counter_illum_break', badgeText: 'Counter-Illumination Exposed!', accent: '#6ee7b7', radiusPx: 76 },
  { episode: 'barreleye_thief', chapter: 2, minElapsedSec: 49.2, featureKey: 'barreleye_gimbal_rotate', badgeText: 'Gimbal Eye-Lock: 90° → 0°', xrayOffBadgeText: 'Gimbal Optic Stalks • Press X', accent: '#34d399', radiusPx: 84 },
  { episode: 'barreleye_thief', chapter: 2, minElapsedSec: 56.8, featureKey: 'barreleye_tentacle_part', badgeText: 'Heist Between Stinging Tentacles', accent: '#a7f3d0', radiusPx: 84 },
  { episode: 'barreleye_thief', chapter: 2, minElapsedSec: 64.2, featureKey: 'barreleye_dome_deflect', badgeText: 'Nematocysts Deflected Off Dome!', accent: '#f472b6', radiusPx: 88 },
  { episode: 'barreleye_thief', chapter: 3, minElapsedSec: 73.2, featureKey: 'barreleye_smooth_escape', badgeText: 'Clean Getaway Below Curtain', accent: '#7dd3fc', radiusPx: 84 },
  { episode: 'barreleye_thief', chapter: 3, minElapsedSec: 78.0, featureKey: 'barreleye_eye_reset', badgeText: 'Eyes Reset to 90° Upward Scan', accent: '#38e8ff', radiusPx: 80 },
  { episode: 'barreleye_thief', chapter: 3, minElapsedSec: 85.2, featureKey: 'barreleye_optical_instrument', badgeText: 'Living Optical Instrument', xrayOffBadgeText: 'Emerald Lens Inset • Press X', accent: '#34d399', radiusPx: 90 },
  // Episode 9: Pelagic Thresher Shark (12)
  { episode: 'thresher_whip', chapter: 0, minElapsedSec: 2.0, featureKey: 'thresher_scythe_tail', badgeText: 'Scythe Tail = 50% Body Length', accent: '#38e8ff', radiusPx: 86 },
  { episode: 'thresher_whip', chapter: 0, minElapsedSec: 8.5, featureKey: 'thresher_baitball_herd', badgeText: 'Circling a Dense Sardine Ball', accent: '#cbd5e1', radiusPx: 140 },
  { episode: 'thresher_whip', chapter: 0, minElapsedSec: 14.5, featureKey: 'thresher_pelagic_depth', badgeText: '22 m Pelagic Stage (3.2 atm)', accent: '#7dd3fc', radiusPx: 82 },
  { episode: 'thresher_whip', chapter: 1, minElapsedSec: 22.0, featureKey: 'thresher_pectoral_brake', badgeText: 'Pectoral Fins Stall the Lunge', accent: '#38e8ff', radiusPx: 84 },
  { episode: 'thresher_whip', chapter: 1, minElapsedSec: 29.5, featureKey: 'thresher_nose_pitch', badgeText: 'Abrupt Halt & Nose-Down Pitch', accent: '#7dd3fc', radiusPx: 82 },
  { episode: 'thresher_whip', chapter: 1, minElapsedSec: 36.0, featureKey: 'thresher_spine_coil', badgeText: 'Elastic Dorsal Spine Coiled!', xrayOffBadgeText: 'Elastic Spine Coil • Press X', accent: '#f5b942', radiusPx: 86 },
  { episode: 'thresher_whip', chapter: 2, minElapsedSec: 44.5, featureKey: 'thresher_fullspeed_crack', badgeText: '~80 km/h Overhead Whip!', accent: '#ecfeff', radiusPx: 96 },
  { episode: 'thresher_whip', chapter: 2, minElapsedSec: 51.5, featureKey: 'thresher_slowmo_replay', badgeText: '↺ Slow-Mo Replay • 0.25×', accent: '#f5b942', radiusPx: 96 },
  { episode: 'thresher_whip', chapter: 2, minElapsedSec: 57.5, featureKey: 'thresher_cavitation_arc', badgeText: 'Bubbles Burst at the Tail Tip', xrayOffBadgeText: 'Tail-Tip Bubbles • Press X', accent: '#38e8ff', radiusPx: 44 },
  { episode: 'thresher_whip', chapter: 3, minElapsedSec: 70.0, featureKey: 'thresher_loose_scales', badgeText: 'Glittering Detached Sardine Scales', accent: '#f8fafc', radiusPx: 110 },
  { episode: 'thresher_whip', chapter: 3, minElapsedSec: 76.5, featureKey: 'thresher_stunned_drift', badgeText: 'Stunned Sardines Sink Slowly', accent: '#fde68a', radiusPx: 88 },
  { episode: 'thresher_whip', chapter: 3, minElapsedSec: 83.0, featureKey: 'thresher_calm_harvest', badgeText: 'Effortless Pelagic Harvest', accent: '#38e8ff', radiusPx: 84 },
  // 11. Blue Whale — The Biggest Gulp on Earth (12)
  { episode: 'blue_whale_gulp', chapter: 0, minElapsedSec: 2.5, featureKey: 'bluewhale_krill_swarm', badgeText: 'Krill Swarm • 2 cm Each', accent: '#fb7185', radiusPx: 110 },
  { episode: 'blue_whale_gulp', chapter: 0, minElapsedSec: 9.5, featureKey: 'bluewhale_scale', badgeText: '25 m ≈ 2 School Buses', accent: '#60a5fa', radiusPx: 120 },
  { episode: 'blue_whale_gulp', chapter: 0, minElapsedSec: 15.5, featureKey: 'bluewhale_slow_heart', badgeText: 'Heart Slows on the Dive', xrayOffBadgeText: 'Giant Heart • Press X', accent: '#f87171', radiusPx: 72 },
  { episode: 'blue_whale_gulp', chapter: 1, minElapsedSec: 24.0, featureKey: 'bluewhale_fluke_power', badgeText: 'Flukes Power to ~4 m/s', accent: '#60a5fa', radiusPx: 80 },
  { episode: 'blue_whale_gulp', chapter: 1, minElapsedSec: 31.0, featureKey: 'bluewhale_side_roll', badgeText: 'Rolling onto Its Side', accent: '#93c5fd', radiusPx: 80 },
  { episode: 'blue_whale_gulp', chapter: 1, minElapsedSec: 38.5, featureKey: 'bluewhale_jaw_drop', badgeText: 'Jaw Drops ~80°!', accent: '#fbbf24', radiusPx: 86 },
  { episode: 'blue_whale_gulp', chapter: 2, minElapsedSec: 45.5, featureKey: 'bluewhale_pleats_unfold', badgeText: 'Ram, Not Suction: Pleats Balloon!', accent: '#f9a8d4', radiusPx: 110 },
  { episode: 'blue_whale_gulp', chapter: 2, minElapsedSec: 52.0, featureKey: 'bluewhale_parachute', badgeText: 'Parachute Brake: 4 → <1 m/s', xrayOffBadgeText: 'Drag Arrows • Press X', accent: '#f5b942', radiusPx: 110 },
  { episode: 'blue_whale_gulp', chapter: 2, minElapsedSec: 59.0, featureKey: 'bluewhale_baleen_filter', badgeText: 'Baleen Keeps the Krill', xrayOffBadgeText: 'Baleen Sieve • Press X', accent: '#bae6fd', radiusPx: 84 },
  { episode: 'blue_whale_gulp', chapter: 3, minElapsedSec: 73.5, featureKey: 'bluewhale_two_bpm', badgeText: '2 Beats a Minute!', xrayOffBadgeText: '2 bpm Heart • Press X', accent: '#f87171', radiusPx: 72 },
  { episode: 'blue_whale_gulp', chapter: 3, minElapsedSec: 80.5, featureKey: 'bluewhale_daily_krill', badgeText: '~16 Tonnes of Krill a Day', accent: '#fb7185', radiusPx: 86 },
  { episode: 'blue_whale_gulp', chapter: 3, minElapsedSec: 89.0, featureKey: 'bluewhale_spout', badgeText: '9 m Spout!', accent: '#e0f2fe', radiusPx: 80 },
  // 12. Galápagos Marine Iguana — The Sun-Powered Cold-Current Diver (12)
  { episode: 'iguana_cold_dive', chapter: 0, minElapsedSec: 2.5, featureKey: 'iguana_only_sea_lizard', badgeText: 'The Only Sea-Going Lizard', accent: '#fb923c', radiusPx: 96 },
  { episode: 'iguana_cold_dive', chapter: 0, minElapsedSec: 9.0, featureKey: 'iguana_black_skin', badgeText: 'Black Skin = Solar Panel', accent: '#fbbf24', radiusPx: 90 },
  { episode: 'iguana_cold_dive', chapter: 0, minElapsedSec: 15.0, featureKey: 'iguana_heat_charge', badgeText: 'Charging to 36°C', xrayOffBadgeText: 'Body Heat • Press X', accent: '#f97316', radiusPx: 90 },
  { episode: 'iguana_cold_dive', chapter: 1, minElapsedSec: 27.0, featureKey: 'iguana_cold_current', badgeText: '17°C Cromwell Current', accent: '#38bdf8', radiusPx: 110 },
  { episode: 'iguana_cold_dive', chapter: 1, minElapsedSec: 32.0, featureKey: 'iguana_tail_scull', badgeText: 'Flat Tail Sweeps Side to Side', accent: '#5eead4', radiusPx: 80 },
  { episode: 'iguana_cold_dive', chapter: 1, minElapsedSec: 39.0, featureKey: 'iguana_slow_heart', badgeText: 'Heart Slows Underwater', xrayOffBadgeText: 'Slow Heart • Press X', accent: '#f87171', radiusPx: 64 },
  { episode: 'iguana_cold_dive', chapter: 2, minElapsedSec: 49.0, featureKey: 'iguana_claw_grip', badgeText: 'Claws vs. Surge', accent: '#e7e5e4', radiusPx: 64 },
  { episode: 'iguana_cold_dive', chapter: 2, minElapsedSec: 55.0, featureKey: 'iguana_three_point_teeth', badgeText: 'Three-Pointed Teeth Crop Algae', accent: '#f43f5e', radiusPx: 64 },
  { episode: 'iguana_cold_dive', chapter: 2, minElapsedSec: 63.8, featureKey: 'iguana_turn_back', badgeText: 'Too Cold = Too Slow!', xrayOffBadgeText: 'Heat Draining • Press X', accent: '#60a5fa', radiusPx: 96 },
  { episode: 'iguana_cold_dive', chapter: 3, minElapsedSec: 79.5, featureKey: 'iguana_double_speed_warmup', badgeText: 'Warms 2× Faster Than It Cooled', xrayOffBadgeText: 'Warming 2× • Press X', accent: '#fb923c', radiusPx: 96 },
  { episode: 'iguana_cold_dive', chapter: 3, minElapsedSec: 87.8, featureKey: 'iguana_salt_sneeze', badgeText: 'ACHOO! Salt Sneeze', accent: '#f8fafc', radiusPx: 70 },
  { episode: 'iguana_cold_dive', chapter: 3, minElapsedSec: 91.5, featureKey: 'iguana_salt_wig', badgeText: 'The Salt Wig', accent: '#e2e8f0', radiusPx: 64 },
  // 13. Swordfish — Bullet-Time at Midnight (12)
  { episode: 'swordfish_bullet_time', chapter: 0, minElapsedSec: 1.5, featureKey: 'swordfish_dawn_dive', badgeText: 'Diving at Sunrise', accent: '#fdba74', radiusPx: 110 },
  { episode: 'swordfish_bullet_time', chapter: 0, minElapsedSec: 8.0, featureKey: 'swordfish_scattering_layer', badgeText: 'Following the Food Elevator', accent: '#6ee7b7', radiusPx: 96 },
  { episode: 'swordfish_bullet_time', chapter: 0, minElapsedSec: 15.0, featureKey: 'swordfish_cold_water', badgeText: '28°C → 9°C Water', accent: '#38bdf8', radiusPx: 110 },
  { episode: 'swordfish_bullet_time', chapter: 1, minElapsedSec: 26.0, featureKey: 'swordfish_heater_organ', badgeText: 'A Muscle That Makes Heat', xrayOffBadgeText: 'Eye Heater • Press X', accent: '#ef4444', radiusPx: 48 },
  { episode: 'swordfish_bullet_time', chapter: 1, minElapsedSec: 33.0, featureKey: 'swordfish_heat_exchanger', badgeText: 'Heat-Saving Blood Swap', xrayOffBadgeText: 'Blood Swap • Press X', accent: '#f87171', radiusPx: 56 },
  { episode: 'swordfish_bullet_time', chapter: 1, minElapsedSec: 40.0, featureKey: 'swordfish_cold_body', badgeText: 'Warm Eyes, Cold Body', xrayOffBadgeText: 'Cold Body • Press X', accent: '#60a5fa', radiusPx: 96 },
  { episode: 'swordfish_bullet_time', chapter: 2, minElapsedSec: 49.0, featureKey: 'swordfish_cold_eye_view', badgeText: 'What a Cold Eye Sees', accent: '#93c5fd', radiusPx: 120 },
  { episode: 'swordfish_bullet_time', chapter: 2, minElapsedSec: 59.0, featureKey: 'swordfish_bullet_time', badgeText: 'Bullet-Time Vision!', accent: '#fbbf24', radiusPx: 64 },
  { episode: 'swordfish_bullet_time', chapter: 2, minElapsedSec: 65.5, featureKey: 'swordfish_giant_eye', badgeText: 'Softball-Sized Eyes', accent: '#c7d2fe', radiusPx: 48 },
  { episode: 'swordfish_bullet_time', chapter: 3, minElapsedSec: 72.5, featureKey: 'swordfish_flat_sword', badgeText: 'A Flat Sword, Not a Spear', accent: '#e2e8f0', radiusPx: 90 },
  { episode: 'swordfish_bullet_time', chapter: 3, minElapsedSec: 75.6, featureKey: 'swordfish_side_slash', badgeText: 'The Sideways Slash!', accent: '#a5f3fc', radiusPx: 72 },
  { episode: 'swordfish_bullet_time', chapter: 3, minElapsedSec: 80.5, featureKey: 'swordfish_no_teeth', badgeText: 'No Teeth: Swallowed Whole', accent: '#fde68a', radiusPx: 56 },
  // 14. Cape Gannet & The Sardine Run — The 100 km/h Plunge-Dive (12)
  { episode: 'gannet_plunge_dive', chapter: 0, minElapsedSec: 1.5, featureKey: 'gannet_cold_corridor', badgeText: 'Cold Coastal Corridor • 17°C', accent: '#38bdf8', radiusPx: 110 },
  { episode: 'gannet_plunge_dive', chapter: 0, minElapsedSec: 8.5, featureKey: 'gannet_dolphin_herd', badgeText: 'Dolphins Herd the Baitball', accent: '#7dd3fc', radiusPx: 100 },
  { episode: 'gannet_plunge_dive', chapter: 0, minElapsedSec: 16.0, featureKey: 'gannet_binocular_lock', badgeText: '30 m Binocular Target Lock', accent: '#fbbf24', radiusPx: 72 },
  { episode: 'gannet_plunge_dive', chapter: 1, minElapsedSec: 27.0, featureKey: 'gannet_m_tuck', badgeText: 'M-Shape Mid-Air Steering', accent: '#38e8ff', radiusPx: 74 },
  { episode: 'gannet_plunge_dive', chapter: 1, minElapsedSec: 38.2, featureKey: 'gannet_airbag_inflate', badgeText: 'Chest Airbags Inflating!', xrayOffBadgeText: 'Chest Airbags • Press X', accent: '#fde047', radiusPx: 66 },
  { episode: 'gannet_plunge_dive', chapter: 1, minElapsedSec: 42.4, featureKey: 'gannet_spear_entry', badgeText: 'Replay: 98 km/h • 19 g Airbags', accent: '#a5f3fc', radiusPx: 68 },
  { episode: 'gannet_plunge_dive', chapter: 2, minElapsedSec: 49.5, featureKey: 'gannet_bubble_cone', badgeText: 'Trailing Air-Cavity Cone', accent: '#bae6fd', radiusPx: 92 },
  { episode: 'gannet_plunge_dive', chapter: 2, minElapsedSec: 55.0, featureKey: 'gannet_squadron_rain', badgeText: 'Squadron Plunge Rain!', accent: '#38bdf8', radiusPx: 96 },
  { episode: 'gannet_plunge_dive', chapter: 2, minElapsedSec: 62.0, featureKey: 'gannet_underwater_flight', badgeText: 'Wings Become Flippers', accent: '#fbbf24', radiusPx: 78 },
  { episode: 'gannet_plunge_dive', chapter: 3, minElapsedSec: 73.5, featureKey: 'gannet_underwater_gulp', badgeText: 'Swallowed Whole Underwater', accent: '#4ade80', radiusPx: 72 },
  { episode: 'gannet_plunge_dive', chapter: 3, minElapsedSec: 79.0, featureKey: 'gannet_diving_heart', badgeText: 'Diving Bradycardia • 48 bpm', xrayOffBadgeText: 'Slow Heart • Press X', accent: '#ff5c7c', radiusPx: 64 },
  { episode: 'gannet_plunge_dive', chapter: 3, minElapsedSec: 86.5, featureKey: 'gannet_buoyant_launch', badgeText: 'Trapped-Air Rocket Ascent', accent: '#fde047', radiusPx: 78 },
  // 15. Giant Australian Cuttlefish — The Living Hypnotic Billboard (12)
  { episode: 'cuttlefish_hypnosis', chapter: 0, minElapsedSec: 1.5, featureKey: 'cuttlefish_spencer_reef', badgeText: 'Upper Spencer Gulf • 14°C', accent: '#34d399', radiusPx: 105 },
  { episode: 'cuttlefish_hypnosis', chapter: 0, minElapsedSec: 9.5, featureKey: 'cuttlefish_3d_papillae', badgeText: '3D Skin Papillae Flatten!', accent: '#fde047', radiusPx: 74 },
  { episode: 'cuttlefish_hypnosis', chapter: 0, minElapsedSec: 16.5, featureKey: 'cuttlefish_w_pupil', badgeText: 'Color-Blind W-Shaped Pupil', accent: '#38e8ff', radiusPx: 64 },
  { episode: 'cuttlefish_hypnosis', chapter: 1, minElapsedSec: 27.5, featureKey: 'cuttlefish_skirt_fin', badgeText: 'Undulating Ribbon-Skirt Hover', accent: '#7dd3fc', radiusPx: 84 },
  { episode: 'cuttlefish_hypnosis', chapter: 1, minElapsedSec: 34.0, featureKey: 'cuttlefish_passing_cloud', badgeText: '2.5 Hz Passing Cloud Strobe', accent: '#34d399', radiusPx: 88 },
  { episode: 'cuttlefish_hypnosis', chapter: 1, minElapsedSec: 41.0, featureKey: 'cuttlefish_neural_skin', badgeText: 'Brain-to-Skin Nerve Waves!', xrayOffBadgeText: 'Neural Skin • Press X', accent: '#fde047', radiusPx: 78 },
  { episode: 'cuttlefish_hypnosis', chapter: 2, minElapsedSec: 48.3, featureKey: 'cuttlefish_arm_crown', badgeText: '8-Arm Crown Flares Open', accent: '#fb923c', radiusPx: 72 },
  { episode: 'cuttlefish_hypnosis', chapter: 2, minElapsedSec: 55.2, featureKey: 'cuttlefish_bullet_harpoon', badgeText: 'Replay: 25 ms Ballistic Tentacles!', accent: '#fbbf24', radiusPx: 92 },
  { episode: 'cuttlefish_hypnosis', chapter: 2, minElapsedSec: 63.0, featureKey: 'cuttlefish_cuttlebone_trim', badgeText: 'Cuttlebone Neutral Trim', xrayOffBadgeText: 'Cuttlebone • Press X', accent: '#e2f4ff', radiusPx: 76 },
  { episode: 'cuttlefish_hypnosis', chapter: 3, minElapsedSec: 73.5, featureKey: 'cuttlefish_dolphin_ambush', badgeText: 'Bottlenose Dolphin Ambush!', accent: '#94a3b8', radiusPx: 98 },
  { episode: 'cuttlefish_hypnosis', chapter: 3, minElapsedSec: 77.2, featureKey: 'cuttlefish_ink_pseudomorph', badgeText: 'Sculpted Ink Decoy & Jet!', accent: '#a78bfa', radiusPx: 88 },
  { episode: 'cuttlefish_hypnosis', chapter: 3, minElapsedSec: 86.2, featureKey: 'cuttlefish_instant_vanish', badgeText: 'Vanished Into Rock (< 1 s)', accent: '#34d399', radiusPx: 78 },
  // 16. Peacock Mantis Shrimp — The Crossbow Cavitation Boxer (12)
  { episode: 'mantis_shrimp_strike', chapter: 0, minElapsedSec: 1.5, featureKey: 'mantis_gbr_reef', badgeText: 'Great Barrier Reef • 8 m, 26°C', accent: '#34d399', radiusPx: 105 },
  { episode: 'mantis_shrimp_strike', chapter: 0, minElapsedSec: 9.0, featureKey: 'mantis_16ch_barcode', badgeText: '16-Channel Circular-Polarized Eyes', accent: '#f472b6', radiusPx: 72 },
  { episode: 'mantis_shrimp_strike', chapter: 0, minElapsedSec: 16.5, featureKey: 'mantis_trinocular_lock', badgeText: 'Single-Eye 3-Pupil Lock!', accent: '#38e8ff', radiusPx: 68 },
  { episode: 'mantis_shrimp_strike', chapter: 1, minElapsedSec: 26.5, featureKey: 'mantis_extensor_load', badgeText: 'Slow Muscle Crossbow Load', accent: '#fb7185', radiusPx: 76 },
  { episode: 'mantis_shrimp_strike', chapter: 1, minElapsedSec: 34.0, featureKey: 'mantis_saddle_crossbow', badgeText: 'Pringle Saddle Compressing!', xrayOffBadgeText: 'Saddle Spring • Press X', accent: '#fde047', radiusPx: 78 },
  { episode: 'mantis_shrimp_strike', chapter: 1, minElapsedSec: 42.0, featureKey: 'mantis_sclerite_latch', badgeText: 'Calcified Latch Locked!', xrayOffBadgeText: 'Sclerite Latch • Press X', accent: '#fbbf24', radiusPx: 72 },
  { episode: 'mantis_shrimp_strike', chapter: 2, minElapsedSec: 49.1, featureKey: 'mantis_lamsa_launch', badgeText: '1.0× Real Speed • 2.7 ms!', accent: '#38e8ff', radiusPx: 88 },
  { episode: 'mantis_shrimp_strike', chapter: 2, minElapsedSec: 56.8, featureKey: 'mantis_direct_hit1', badgeText: 'Replay Hit #1: 1,500 N & Bouligand', xrayOffBadgeText: 'Bouligand Armor • Press X', accent: '#e2f4ff', radiusPx: 86 },
  { episode: 'mantis_shrimp_strike', chapter: 2, minElapsedSec: 62.1, featureKey: 'mantis_cavitation_hit2', badgeText: 'Replay Hit #2: 4,700°C Flash!', accent: '#fde047', radiusPx: 92 },
  { episode: 'mantis_shrimp_strike', chapter: 3, minElapsedSec: 73.5, featureKey: 'mantis_bouligand_survives', badgeText: 'Spiral Armor: Zero Fractures!', xrayOffBadgeText: 'Spiral Armor • Press X', accent: '#e2f4ff', radiusPx: 74 },
  { episode: 'mantis_shrimp_strike', chapter: 3, minElapsedSec: 79.0, featureKey: 'mantis_burrow_feast', badgeText: 'Dorsal Heart & Blue Hemocyanin', xrayOffBadgeText: 'Heart & Blood • Press X', accent: '#ff5c7c', radiusPx: 76 },
  { episode: 'mantis_shrimp_strike', chapter: 3, minElapsedSec: 84.5, featureKey: 'mantis_meral_display', badgeText: 'Polarized Meral Threat Display!', accent: '#34d399', radiusPx: 92 },
  // 17. Reef Manta Ray — The Ricochet Cyclone (12)
  { episode: 'manta_ricochet', chapter: 0, minElapsedSec: 1.5, featureKey: 'manta_hanifaru_bay', badgeText: 'Hanifaru Bay • 8 m, 28°C', accent: '#38e8ff', radiusPx: 105 },
  { episode: 'manta_ricochet', chapter: 0, minElapsedSec: 8.5, featureKey: 'manta_tidal_culdesac', badgeText: 'Spring-Tide Plankton Trap', accent: '#ffd166', radiusPx: 92 },
  { episode: 'manta_ricochet', chapter: 0, minElapsedSec: 15.5, featureKey: 'manta_lobe_unfurl', badgeText: 'Cephalic Lobes Unfurl!', accent: '#38e8ff', radiusPx: 74 },
  { episode: 'manta_ricochet', chapter: 1, minElapsedSec: 26.5, featureKey: 'manta_barrel_roll', badgeText: '360° Barrel-Roll Somersaults', accent: '#ffd166', radiusPx: 92 },
  { episode: 'manta_ricochet', chapter: 1, minElapsedSec: 34.0, featureKey: 'manta_ram_ventilation', badgeText: '5 Ventral Gill Slits • Ram Flow', accent: '#38bdf8', radiusPx: 76 },
  { episode: 'manta_ricochet', chapter: 1, minElapsedSec: 41.5, featureKey: 'manta_wing_radials', badgeText: 'Cartilaginous Wing Radials', xrayOffBadgeText: 'Cartilage Wings • Press X', accent: '#e2f4ff', radiusPx: 82 },
  { episode: 'manta_ricochet', chapter: 2, minElapsedSec: 50.5, featureKey: 'manta_ricochet_physics', badgeText: 'Pinball Ricochet Filtration!', xrayOffBadgeText: 'Ricochet Filter • Press X', accent: '#ffd166', radiusPx: 86 },
  { episode: 'manta_ricochet', chapter: 2, minElapsedSec: 57.5, featureKey: 'manta_micro_vortices', badgeText: 'Inter-Lobe Micro-Vortices', accent: '#38e8ff', radiusPx: 78 },
  { episode: 'manta_ricochet', chapter: 2, minElapsedSec: 64.0, featureKey: 'manta_zero_clog', badgeText: '0.0% Clog • Catches 0.2 mm Prey!', accent: '#4ade80', radiusPx: 84 },
  { episode: 'manta_ricochet', chapter: 3, minElapsedSec: 74.0, featureKey: 'manta_drafting_chain', badgeText: 'Nose-to-Tail Drafting Chain', accent: '#38e8ff', radiusPx: 96 },
  { episode: 'manta_ricochet', chapter: 3, minElapsedSec: 80.5, featureKey: 'manta_cyclone_wall', badgeText: 'Living Herding Cyclone Wall!', accent: '#ffd166', radiusPx: 102 },
  { episode: 'manta_ricochet', chapter: 3, minElapsedSec: 87.0, featureKey: 'manta_spiral_stomach', badgeText: 'Spiral-Valve Stomach Full!', xrayOffBadgeText: 'Spiral Stomach • Press X', accent: '#4ade80', radiusPx: 76 },
  // 18. Marbled Electric Ray — The 200-Volt Living Battery (12)
  { episode: 'electric_ray_battery', chapter: 0, minElapsedSec: 1.5, featureKey: 'ray_sicily_seabed', badgeText: 'Sicily Sand Flats • 12 m, 19°C', accent: '#ffd166', radiusPx: 104 },
  { episode: 'electric_ray_battery', chapter: 0, minElapsedSec: 8.5, featureKey: 'ray_sand_cloak', badgeText: 'Sand-Cloak & Dorsal Spiracles', accent: '#d4b483', radiusPx: 82 },
  { episode: 'electric_ray_battery', chapter: 0, minElapsedSec: 16.0, featureKey: 'ray_lorenzini_sense', badgeText: '15 µV Lorenzini Snout Lock!', accent: '#38e8ff', radiusPx: 72 },
  { episode: 'electric_ray_battery', chapter: 1, minElapsedSec: 26.5, featureKey: 'ray_electric_organs', badgeText: 'Paired Kidney Electric Organs', xrayOffBadgeText: 'Electric Organs • Press X', accent: '#fde047', radiusPx: 84 },
  { episode: 'electric_ray_battery', chapter: 1, minElapsedSec: 34.0, featureKey: 'ray_series_stack', badgeText: '500 Columns × 450 Cells in Series', xrayOffBadgeText: 'Series Stack • Press X', accent: '#fbbf24', radiusPx: 80 },
  { episode: 'electric_ray_battery', chapter: 1, minElapsedSec: 41.5, featureKey: 'ray_insulation_shield', badgeText: 'Fatty Brain Insulation Shield', xrayOffBadgeText: 'Brain Shield • Press X', accent: '#f472b6', radiusPx: 74 },
  { episode: 'electric_ray_battery', chapter: 2, minElapsedSec: 48.9, featureKey: 'ray_real_speed_shock', badgeText: '1.0× Real Speed • 200 V Shock!', accent: '#38e8ff', radiusPx: 92 },
  { episode: 'electric_ray_battery', chapter: 2, minElapsedSec: 55.5, featureKey: 'ray_sync_command', badgeText: 'Replay: Synchronous Nerve Firing', xrayOffBadgeText: 'Nerve Sync • Press X', accent: '#f472b6', radiusPx: 76 },
  { episode: 'electric_ray_battery', chapter: 2, minElapsedSec: 61.5, featureKey: 'ray_200v_dipole', badgeText: 'Replay: 200 V • 200 Hz Dipole!', accent: '#fde047', radiusPx: 96 },
  { episode: 'electric_ray_battery', chapter: 3, minElapsedSec: 74.5, featureKey: 'ray_whole_swallow', badgeText: 'Whole-Prey Mullet Capture', accent: '#4ade80', radiusPx: 78 },
  { episode: 'electric_ray_battery', chapter: 3, minElapsedSec: 81.5, featureKey: 'ray_battery_recharge', badgeText: 'Ion Pumps Recharging to 100%', xrayOffBadgeText: 'Recharge • Press X', accent: '#fde047', radiusPx: 82 },
  { episode: 'electric_ray_battery', chapter: 3, minElapsedSec: 88.5, featureKey: 'ray_camouflage_reset', badgeText: 'Sand Cloak Restored', accent: '#d4b483', radiusPx: 86 },
  // 19. Scalloped Hammerhead — The Breath-Holding Shark (12)
  { episode: 'hammerhead_breath_hold', chapter: 0, minElapsedSec: 1.5, featureKey: 'hammerhead_seamount_school', badgeText: 'Oahu Seamount • 26.0°C', accent: '#38e8ff', radiusPx: 98 },
  { episode: 'hammerhead_breath_hold', chapter: 0, minElapsedSec: 9.0, featureKey: 'hammerhead_cephalofoil_lift', badgeText: 'Scalloped Cephalofoil Lift', accent: '#7dd3fc', radiusPx: 76 },
  { episode: 'hammerhead_breath_hold', chapter: 0, minElapsedSec: 17.5, featureKey: 'hammerhead_dusk_plunge', badgeText: 'Dusk Drop-Off Plunge', accent: '#ffd166', radiusPx: 82 },
  { episode: 'hammerhead_breath_hold', chapter: 1, minElapsedSec: 27.5, featureKey: 'hammerhead_thermocline_dive', badgeText: 'Tropical Thermocline • 26 → 5°C', accent: '#38bdf8', radiusPx: 92 },
  { episode: 'hammerhead_breath_hold', chapter: 1, minElapsedSec: 34.5, featureKey: 'hammerhead_gill_seal', badgeText: '5 Gill Slits Clamped Shut!', xrayOffBadgeText: 'Gills Sealed • Press X', accent: '#ffd166', radiusPx: 78 },
  { episode: 'hammerhead_breath_hold', chapter: 1, minElapsedSec: 42.5, featureKey: 'hammerhead_core_thermos', badgeText: 'Core 25.3°C (+20.5°C ΔT!)', xrayOffBadgeText: 'Living Thermos • Press X', accent: '#fb7185', radiusPx: 88 },
  { episode: 'hammerhead_breath_hold', chapter: 2, minElapsedSec: 51.0, featureKey: 'hammerhead_squid_biolum', badgeText: 'Jewel Squid Bioluminescence', accent: '#a78bfa', radiusPx: 76 },
  { episode: 'hammerhead_breath_hold', chapter: 2, minElapsedSec: 59.0, featureKey: 'hammerhead_electro_sweep', badgeText: 'Close-Range (<1 m) Hammer Sweep', accent: '#38e8ff', radiusPx: 84 },
  { episode: 'hammerhead_breath_hold', chapter: 2, minElapsedSec: 67.0, featureKey: 'hammerhead_ampullae_lock', badgeText: '5 nV/cm Electro-Lock!', xrayOffBadgeText: 'Electro-Pores • Press X', accent: '#facc15', radiusPx: 74 },
  { episode: 'hammerhead_breath_hold', chapter: 3, minElapsedSec: 76.0, featureKey: 'hammerhead_ascent_chill', badgeText: 'Rapid Ascent • O₂ 24%', accent: '#38bdf8', radiusPx: 86 },
  { episode: 'hammerhead_breath_hold', chapter: 3, minElapsedSec: 82.0, featureKey: 'hammerhead_290m_gills_open', badgeText: '290 m: Gills Open • -2.8°C Chill!', xrayOffBadgeText: 'Ascent Chill • Press X', accent: '#38bdf8', radiusPx: 92 },
  { episode: 'hammerhead_breath_hold', chapter: 3, minElapsedSec: 90.0, featureKey: 'hammerhead_surface_recharge', badgeText: '26°C Sunlit Warm Recharge', accent: '#ffd166', radiusPx: 90 },
  // 20. Sailfish — The Invisible Sword (12)
  { episode: 'sailfish_invisible_sword', chapter: 0, minElapsedSec: 1.5, featureKey: 'sailfish_pack_spot', badgeText: 'Yucatán Pack • 6 Hunters', accent: '#38e8ff', radiusPx: 96 },
  { episode: 'sailfish_invisible_sword', chapter: 0, minElapsedSec: 9.0, featureKey: 'sailfish_small_school', badgeText: 'Small School Split Off', accent: '#fde047', radiusPx: 86 },
  { episode: 'sailfish_invisible_sword', chapter: 0, minElapsedSec: 17.5, featureKey: 'sailfish_sails_up', badgeText: 'Dorsal Sails Flared Open', xrayOffBadgeText: 'Sail Rays • Press X', accent: '#60a5fa', radiusPx: 82 },
  { episode: 'sailfish_invisible_sword', chapter: 1, minElapsedSec: 27.5, featureKey: 'sailfish_bill_tip', badgeText: 'Thin Bill • ~0.28 s Stealth', accent: '#fde047', radiusPx: 72 },
  { episode: 'sailfish_invisible_sword', chapter: 1, minElapsedSec: 36.5, featureKey: 'sailfish_calm_school', badgeText: 'No Flinch • Calm School', accent: '#38e8ff', radiusPx: 92 },
  { episode: 'sailfish_invisible_sword', chapter: 1, minElapsedSec: 47.5, featureKey: 'sailfish_dark_flash', badgeText: 'Dark Flank Flash • Before Attack', accent: '#fb923c', radiusPx: 84 },
  { episode: 'sailfish_invisible_sword', chapter: 2, minElapsedSec: 65.5, featureKey: 'sailfish_slash_arc', badgeText: 'Bill Tip ~6 m/s • ~13 g', xrayOffBadgeText: 'Rostrum Teeth • Press X', accent: '#fde047', radiusPx: 82 },
  { episode: 'sailfish_invisible_sword', chapter: 2, minElapsedSec: 71.5, featureKey: 'sailfish_top_view', badgeText: 'Top-View ±40° Slash', accent: '#5ce1ff', radiusPx: 96 },
  { episode: 'sailfish_invisible_sword', chapter: 2, minElapsedSec: 82.0, featureKey: 'sailfish_scale_spray', badgeText: '≥ 2 Sardines Clipped', accent: '#fb7185', radiusPx: 84 },
  { episode: 'sailfish_invisible_sword', chapter: 3, minElapsedSec: 96.5, featureKey: 'sailfish_active_attacker', badgeText: 'Lefties & Righties Take Turns', accent: '#fde047', radiusPx: 92 },
  { episode: 'sailfish_invisible_sword', chapter: 3, minElapsedSec: 118.0, featureKey: 'sailfish_wounded_straggler', badgeText: '~1 in 4 Attacks Catch', xrayOffBadgeText: 'Stomach Fills • Press X', accent: '#4ade80', radiusPx: 78 },
  { episode: 'sailfish_invisible_sword', chapter: 3, minElapsedSec: 124.0, featureKey: 'sailfish_myth_badge', badgeText: '110 km/h Myth • ~30 km/h', accent: '#fb923c', radiusPx: 92 },
  // 10. Giant Larvacean — The 1-Meter Mucus Palace (12, storyboard seconds 0..33..68..96..132)
  { episode: 'larvacean_mucus_palace', chapter: 0, minElapsedSec: 2.5, featureKey: 'larvacean_outer_house', badgeText: 'A House of Mucus', accent: '#67e8f9', radiusPx: 96 },
  { episode: 'larvacean_mucus_palace', chapter: 0, minElapsedSec: 12.0, featureKey: 'larvacean_architect', badgeText: 'The Finger-Sized Builder', xrayOffBadgeText: 'Early Backbone • Press X', accent: '#38bdf8', radiusPx: 70 },
  { episode: 'larvacean_mucus_palace', chapter: 0, minElapsedSec: 22.0, featureKey: 'larvacean_inner_filter', badgeText: 'Fine Inner Filter', accent: '#5eead4', radiusPx: 80 },
  { episode: 'larvacean_mucus_palace', chapter: 1, minElapsedSec: 38.0, featureKey: 'larvacean_tail_pump', badgeText: 'Its Tail Is a Pump', accent: '#38bdf8', radiusPx: 74 },
  { episode: 'larvacean_mucus_palace', chapter: 1, minElapsedSec: 48.0, featureKey: 'larvacean_coarse_screens', badgeText: 'Coarse Screens Keep Big Bits Out', accent: '#a78bfa', radiusPx: 88 },
  { episode: 'larvacean_mucus_palace', chapter: 1, minElapsedSec: 58.0, featureKey: 'larvacean_food_stream', badgeText: 'Gold Specks to the Mouth', xrayOffBadgeText: 'Stomach Filling • Press X', accent: '#fbbf24', radiusPx: 70 },
  { episode: 'larvacean_mucus_palace', chapter: 2, minElapsedSec: 74.0, featureKey: 'larvacean_clogged_screen', badgeText: 'Screens Clogging', accent: '#e2e8f0', radiusPx: 90 },
  { episode: 'larvacean_mucus_palace', chapter: 2, minElapsedSec: 80.0, featureKey: 'larvacean_new_house', badgeText: 'Start of a New House', xrayOffBadgeText: 'House-Making Skin • Press X', accent: '#67e8f9', radiusPx: 66 },
  { episode: 'larvacean_mucus_palace', chapter: 2, minElapsedSec: 86.5, featureKey: 'larvacean_getaway', badgeText: 'Wriggles Out & Swims Free', accent: '#38bdf8', radiusPx: 74 },
  { episode: 'larvacean_mucus_palace', chapter: 3, minElapsedSec: 101.0, featureKey: 'larvacean_sinker_fall', badgeText: 'The Empty House Sinks', accent: '#a78bfa', radiusPx: 84 },
  { episode: 'larvacean_mucus_palace', chapter: 3, minElapsedSec: 109.0, featureKey: 'larvacean_midwater_diner', badgeText: 'A Midwater Visitor', accent: '#f87171', radiusPx: 70 },
  { episode: 'larvacean_mucus_palace', chapter: 3, minElapsedSec: 126.5, featureKey: 'larvacean_seafloor_diner', badgeText: 'Food for the Seafloor', accent: '#f9a8d4', radiusPx: 72 },
  // 21. Giant Pacific Octopus — The Hunter Who Stopped Eating (12; claims C1–C26, DESIGN.md §4)
  { episode: 'octopus_long_watch', chapter: 0, minElapsedSec: 11.0, featureKey: 'octopus_web_pounce', badgeText: 'Arm Web Over a Crab', accent: '#e9805f', radiusPx: 84 },
  { episode: 'octopus_long_watch', chapter: 0, minElapsedSec: 19.5, featureKey: 'octopus_shell_drill', badgeText: 'Drills Right Through a Shell', xrayOffBadgeText: 'Beak & Stomach • Press X', accent: '#e2f4ff', radiusPx: 92 },
  { episode: 'octopus_long_watch', chapter: 0, minElapsedSec: 26.0, featureKey: 'octopus_midden', badgeText: 'Shell Midden by the Den', accent: '#e7dccb', radiusPx: 70 },
  { episode: 'octopus_long_watch', chapter: 1, minElapsedSec: 35.0, featureKey: 'octopus_den_squeeze', badgeText: 'Squeezed Into a Rocky Den', accent: '#e9805f', radiusPx: 86 },
  { episode: 'octopus_long_watch', chapter: 1, minElapsedSec: 46.0, featureKey: 'octopus_egg_strings', badgeText: 'Rice-Grain Eggs on Strings', accent: '#f4efe2', radiusPx: 78 },
  { episode: 'octopus_long_watch', chapter: 1, minElapsedSec: 57.0, featureKey: 'octopus_hunting_stops', badgeText: 'She Stops Hunting', xrayOffBadgeText: 'Stomach Empties • Press X', accent: '#fbbf24', radiusPx: 74 },
  { episode: 'octopus_long_watch', chapter: 2, minElapsedSec: 68.0, featureKey: 'octopus_siphon_jets', badgeText: 'Fresh Water Over the Eggs', accent: '#7dd3fc', radiusPx: 72 },
  { episode: 'octopus_long_watch', chapter: 2, minElapsedSec: 79.0, featureKey: 'octopus_egg_thief', badgeText: 'Egg Thief Creeps In', accent: '#fb7185', radiusPx: 66 },
  { episode: 'octopus_long_watch', chapter: 2, minElapsedSec: 92.0, featureKey: 'octopus_embryo_eyes', badgeText: 'Tiny Eyes Inside the Eggs', xrayOffBadgeText: 'Embryo Eyes • Press X', accent: '#f4efe2', radiusPx: 78 },
  { episode: 'octopus_long_watch', chapter: 3, minElapsedSec: 107.5, featureKey: 'octopus_hatchling_rise', badgeText: 'Paralarvae Rise', accent: '#ffe9b8', radiusPx: 96 },
  { episode: 'octopus_long_watch', chapter: 3, minElapsedSec: 116.0, featureKey: 'octopus_moon_light', badgeText: 'Moonlit Water Above', accent: '#cfe3e2', radiusPx: 86 },
  { episode: 'octopus_long_watch', chapter: 3, minElapsedSec: 124.0, featureKey: 'octopus_last_watch', badgeText: 'Her Long Watch Ends', xrayOffBadgeText: 'Empty Stomach • Press X', accent: '#e9805f', radiusPx: 70 },
  // 22. Humboldt Squid — The Red Devil's Double Life (12, storyboard seconds 0..24..48..72..96)
  { episode: 'humboldt_squid_double_life', chapter: 0, minElapsedSec: 1.5, featureKey: 'humboldt_hero_mantle', badgeText: 'Energy Turned Way Down', xrayOffBadgeText: '3 Hearts • Press X', accent: '#f87171', radiusPx: 88 },
  { episode: 'humboldt_squid_double_life', chapter: 0, minElapsedSec: 9.5, featureKey: 'humboldt_neighbour_glow', badgeText: 'Backlit Skin Patterns', accent: '#fda4af', radiusPx: 84 },
  { episode: 'humboldt_squid_double_life', chapter: 0, minElapsedSec: 17.5, featureKey: 'humboldt_o2_gradient', badgeText: '~300 m Low-O₂ Refuge', accent: '#818cf8', radiusPx: 92 },
  { episode: 'humboldt_squid_double_life', chapter: 1, minElapsedSec: 25.5, featureKey: 'humboldt_jet_funnel', badgeText: 'Mantle Jet & Fin Steer', accent: '#38e8ff', radiusPx: 76 },
  { episode: 'humboldt_squid_double_life', chapter: 1, minElapsedSec: 33.5, featureKey: 'humboldt_lanternfish_col', badgeText: 'Lanternfish Rising', accent: '#7dd3fc', radiusPx: 88 },
  { episode: 'humboldt_squid_double_life', chapter: 1, minElapsedSec: 41.5, featureKey: 'humboldt_depth_climb', badgeText: 'Dusk Ascent to ~20 m', accent: '#f59e0b', radiusPx: 86 },
  { episode: 'humboldt_squid_double_life', chapter: 2, minElapsedSec: 49.5, featureKey: 'humboldt_flash_signal', badgeText: 'Red-White-Red Flashing', accent: '#f87171', radiusPx: 84 },
  { episode: 'humboldt_squid_double_life', chapter: 2, minElapsedSec: 57.5, featureKey: 'humboldt_tentacle_clubs', badgeText: 'Suckerin Tooth Rings', accent: '#fde047', radiusPx: 80 },
  { episode: 'humboldt_squid_double_life', chapter: 2, minElapsedSec: 65.5, featureKey: 'humboldt_beak_handoff', badgeText: 'Hard Tip • Soft Base', xrayOffBadgeText: 'Beak Gradient • Press X', accent: '#fb7185', radiusPx: 74 },
  { episode: 'humboldt_squid_double_life', chapter: 3, minElapsedSec: 73.5, featureKey: 'humboldt_water_push', badgeText: 'Near-Field Water Push', accent: '#38e8ff', radiusPx: 84 },
  { episode: 'humboldt_squid_double_life', chapter: 3, minElapsedSec: 81.5, featureKey: 'humboldt_ink_cloud', badgeText: 'Ink Can’t Fool Sonar', accent: '#94a3b8', radiusPx: 86 },
  { episode: 'humboldt_squid_double_life', chapter: 3, minElapsedSec: 89.5, featureKey: 'humboldt_whale_jaw', badgeText: 'Giant-Nerve Jet • Missed!', xrayOffBadgeText: 'Giant Nerve • Press X', accent: '#facc15', radiusPx: 90 },
  { episode: 'coral_spawning', chapter: 0, minElapsedSec: 1.5, featureKey: 'coral_moonlight_cue', badgeText: '475 nm Moonlight Cue', accent: '#38bdf8', radiusPx: 88 },
  { episode: 'coral_spawning', chapter: 0, minElapsedSec: 9.5, featureKey: 'coral_cryptochrome_ring', badgeText: 'Cryptochrome Blue Sensor', xrayOffBadgeText: 'Moonlight Sensor • Press X', accent: '#38bdf8', radiusPx: 80 },
  { episode: 'coral_spawning', chapter: 0, minElapsedSec: 17.5, featureKey: 'coral_spring_warmth', badgeText: '~27°C Spring Warming', accent: '#f59e0b', radiusPx: 96 },
  { episode: 'coral_spawning', chapter: 1, minElapsedSec: 29.5, featureKey: 'coral_bundle_setting', badgeText: 'Bundles Setting at Mouth', accent: '#fb7185', radiusPx: 78 },
  { episode: 'coral_spawning', chapter: 1, minElapsedSec: 37.5, featureKey: 'coral_lipid_droplets', badgeText: 'Buoyant Wax-Ester Lipids', xrayOffBadgeText: 'Lipid Buoyancy • Press X', accent: '#ffd166', radiusPx: 76 },
  { episode: 'coral_spawning', chapter: 1, minElapsedSec: 45.5, featureKey: 'coral_colony_sync', badgeText: 'Colonies Sync in the Dark', accent: '#fda4af', radiusPx: 98 },
  { episode: 'coral_spawning', chapter: 2, minElapsedSec: 57.5, featureKey: 'coral_polyp_erupt', badgeText: 'Synchronized Reef Eruption', accent: '#fb7185', radiusPx: 88 },
  { episode: 'coral_spawning', chapter: 2, minElapsedSec: 67.5, featureKey: 'coral_upward_snow', badgeText: '~0.5 cm/s Upward Snow', accent: '#ffd166', radiusPx: 84 },
  { episode: 'coral_spawning', chapter: 2, minElapsedSec: 77.5, featureKey: 'coral_predator_swamp', badgeText: 'Safety in Numbers', accent: '#94a3b8', radiusPx: 86 },
  { episode: 'coral_spawning', chapter: 3, minElapsedSec: 91.5, featureKey: 'coral_surface_slick', badgeText: 'Pink Surface Slick', accent: '#fda4af', radiusPx: 96 },
  { episode: 'coral_spawning', chapter: 3, minElapsedSec: 100.5, featureKey: 'coral_planula_swim', badgeText: 'Ciliated Planula Larva', accent: '#4ade80', radiusPx: 78 },
  { episode: 'coral_spawning', chapter: 3, minElapsedSec: 110.5, featureKey: 'coral_algae_settle', badgeText: 'Coralline Algae Settlement', xrayOffBadgeText: 'Basal Plate • Press X', accent: '#e2f4ff', radiusPx: 84 },
  { episode: 'dolphin_mud_ring', chapter: 0, minElapsedSec: 2.0, featureKey: 'dolphin_shallow_bank', badgeText: 'Carbonate Mud Bank (< 1 m)', accent: '#e7dcc6', radiusPx: 94 },
  { episode: 'dolphin_mud_ring', chapter: 0, minElapsedSec: 14.0, featureKey: 'dolphin_blowhole_breath', badgeText: 'Voluntary Nasal Plug Seal', xrayOffBadgeText: 'Blowhole Breath • Press X', accent: '#a78bfa', radiusPx: 76 },
  { episode: 'dolphin_mud_ring', chapter: 0, minElapsedSec: 26.0, featureKey: 'dolphin_mullet_school', badgeText: 'Silver Mullet School', accent: '#f8fafc', radiusPx: 82 },
  { episode: 'dolphin_mud_ring', chapter: 1, minElapsedSec: 42.5, featureKey: 'dolphin_ring_maker_spin', badgeText: 'Ring-Maker Tight Circle', accent: '#38bdf8', radiusPx: 88 },
  { episode: 'dolphin_mud_ring', chapter: 1, minElapsedSec: 54.0, featureKey: 'dolphin_silt_wall', badgeText: '~8 m Carbonate Silt Ring', accent: '#f3ebd9', radiusPx: 96 },
  { episode: 'dolphin_mud_ring', chapter: 1, minElapsedSec: 66.0, featureKey: 'dolphin_melon_sonar', badgeText: 'Melon & Jaw-Fat Biosonar', xrayOffBadgeText: 'Biosonar Lens • Press X', accent: '#fbbf24', radiusPx: 78 },
  { episode: 'dolphin_mud_ring', chapter: 2, minElapsedSec: 81.5, featureKey: 'dolphin_ring_closes', badgeText: 'Mud Curtain Closes', accent: '#d9c7a3', radiusPx: 92 },
  { episode: 'dolphin_mud_ring', chapter: 2, minElapsedSec: 91.0, featureKey: 'dolphin_airborne_leap', badgeText: 'Airborne Mullet Leap', accent: '#38bdf8', radiusPx: 80 },
  { episode: 'dolphin_mud_ring', chapter: 2, minElapsedSec: 103.0, featureKey: 'dolphin_pan_bone_jaw', badgeText: 'Conical Jaws & Pan Bone', xrayOffBadgeText: 'Mid-Air Catch • Press X', accent: '#38bdf8', radiusPx: 84 },
  { episode: 'dolphin_mud_ring', chapter: 3, minElapsedSec: 121.0, featureKey: 'dolphin_share_catches', badgeText: 'Pod Perimeter Catches', accent: '#4ade80', radiusPx: 88 },
  { episode: 'dolphin_mud_ring', chapter: 3, minElapsedSec: 134.0, featureKey: 'dolphin_mud_settles', badgeText: 'Silt Settles on Turtle Grass', accent: '#5b8c5a', radiusPx: 94 },
  { episode: 'dolphin_mud_ring', chapter: 3, minElapsedSec: 145.0, featureKey: 'dolphin_rare_skill', badgeText: 'Rare Local Coastal Skill', accent: '#e2f4ff', radiusPx: 86 },
];

function stepEpisodeChapterSpotlights(
  s: SimulationState,
  runtime: SimRuntime,
  events: SimEvent[]
): void {
  const ep = s.episode;
  if (!ep || s.activeSpotlight !== null || runtime.spotlightCooldownSec > 0) {
    return;
  }
  for (const beat of EPISODE_SPOTLIGHT_BEATS) {
    if (beat.episode !== ep.kind || beat.chapter !== ep.chapter) continue;
    // Beat times are storyboard seconds (episodes with chapters stretched to fit narration map elapsed → story)
    if (getEpisodeStoryTime(ep) < beat.minElapsedSec) continue;
    if (s.triggeredMilestones.has(beat.featureKey)) continue;
    let badge = !s.xrayMode && beat.xrayOffBadgeText ? beat.xrayOffBadgeText : beat.badgeText;
    let accent = beat.accent;
    if (ep.kind === 'orca_wave_wash' && ep.outcome === 'capture') {
      if (beat.featureKey === 'orcawash_seal_escape') {
        badge = 'Coordinated Pincer Capture!';
        accent = '#f87171';
      } else if (beat.featureKey === 'orcawash_fast_ice_refuge') {
        badge = 'Pod Feast • Cooperative Sharing';
        accent = '#ef4444';
      }
    }
    triggerEpisodeFeatureSpotlight(s, runtime, events, beat.episode, beat.featureKey, badge, accent, beat.radiusPx);
    return;
  }
}

function triggerEpisodeFeatureSpotlight(
  s: SimulationState,
  runtime: SimRuntime,
  events: SimEvent[],
  episode: RareEpisodeId,
  featureKey: EpisodeSpotlightFeatureKey,
  badgeText: string,
  accent: string,
  radiusPx = 82
): boolean {
  return triggerPhenomenonSpotlight(s, runtime, events, {
    id: featureKey,
    badgeText,
    accent,
    radiusPx,
    anchor: { kind: 'episode_feature', episode, featureKey },
    durationSec: 4.0,
    priority: 'high',
    storyMode: 'chapter_sync',
    category: 'episode',
    storyIcon: '',
    storyPhase: '',
    storyTitle: '',
    storyText: '',
  });
}

function triggerSpotlightOrPopup(
  s: SimulationState,
  runtime: SimRuntime,
  events: SimEvent[],
  spec: PhenomenonSpotlightSpec,
  popupX: number,
  popupDepth: number,
  popupText: string,
  popupColor: string
): void {
  if (!s.triggeredMilestones.has(spec.id)) {
    const activated = triggerPhenomenonSpotlight(s, runtime, events, spec);
    if (activated || runtime.pendingSpotlight?.id === spec.id) {
      return;
    }
  }
  addPopup(s, popupX, popupDepth, popupText, popupColor);
}

function updateEpisode(
  s: SimulationState,
  dt: number,
  pxPerMeter: number,
  runtime: SimRuntime,
  events: SimEvent[],
  rng: () => number
): void {
  const ep = s.episode;
  const w = s.whale;
  if (!ep) return;

  w.facing = 1;
  w.upsideDown = false;

  if (ep.kind === 'bubble_net') {
    const res = stepBubbleNetEpisode(ep, dt);

    // Park unused hero diver offscreen (renderer hides hero during episodes)
    w.x = -360;
    w.depth = Math.max(0, ep.leadWhaleDepthM);
    w.angle = 0;
    w.swimFreq = 2.4;
    const targetBpm = DIVER_SPECS.whale.computeTargetBpm(w.depth);
    w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2);
    w.lungVolume += (Math.max(0.18, 1 - w.depth / 80) - w.lungVolume) * Math.min(1, dt * 2);
    w.oxygen = Math.max(58, 96 - (ep.elapsed / ep.duration) * 18);

    // Emit rising Boyle's-Law bubbles along the spiraling ring during Ch 1 & early Ch 2
    if (ep.chapter >= 1 && ep.curtainStrength > 0.12 && ep.leadWhaleDepthM > 1.5) {
      const spawnProb = ep.curtainStrength * dt * 11;
      if (rng() < spawnProb) {
        const bx = ep.anchorX + Math.cos(ep.spiralAngleRad) * ep.spiralRadiusPx;
        emitBubbles(s, bx, Math.max(1.5, ep.leadWhaleDepthM), 1, rng);
      }
      if (ep.chapter === 1 && rng() < ep.curtainStrength * dt * 4.5) {
        const oppX = ep.anchorX + Math.cos(ep.spiralAngleRad + Math.PI) * (ep.spiralRadiusPx * 0.85);
        emitBubbles(s, oppX, Math.max(4, ep.leadWhaleDepthM - 8), 1, rng);
      }
    }

    // Herd swirling Antarctic krill inside the bubble curtain
    for (const c of s.creatures) {
      if (c.data.id === 'krill') {
        const dx = applyBubbleNetHerding(c.x - ep.anchorX, ep.baitballRadiusPx, dt * 52);
        c.x = ep.anchorX + dx;
        const targetKrillD = ep.baitballDepthM + Math.sin(s.time * 1.9 + dx * 0.04) * 3.5;
        c.depth += (targetKrillD - c.depth) * Math.min(1, dt * 2.2);
      }
    }

    // 120 dB acoustic trumpet call pulse at start of Ch 2 Vertical Lunge
    if (res.trumpetTriggered) {
      s.sonarWaves.push({
        x: ep.anchorX,
        depth: Math.max(6, ep.leadWhaleDepthM),
        angle: -Math.PI * 0.5,
        radius: 16,
        maxRadius: 260,
        speed: 220,
        isBuzz: true,
      });
      events.push({ kind: 'sound', sound: 'humpback_trumpet' });
      triggerSpotlightOrPopup(
        s,
        runtime,
        events,
        {
          id: 'bubblenet_trumpet_call',
          badgeText: '120 dB Trumpet Call 🎺',
          accent: '#38bdf8',
          radiusPx: 92,
          anchor: { kind: 'episode_feature', episode: 'bubble_net', featureKey: 'bubblenet_trumpet_call' },
          durationSec: 4.0,
          priority: 'high',
          storyMode: 'chapter_sync',
          category: 'episode',
          storyIcon: '',
          storyPhase: '',
          storyTitle: '',
          storyText: '',
        },
        ep.anchorX,
        Math.max(6, ep.leadWhaleDepthM - 5),
        '120 dB Trumpet Call! 🎺',
        '#38bdf8'
      );
      emitSparkles(s, pxPerMeter, ep.anchorX, Math.max(6, ep.leadWhaleDepthM), '#7dd3fc', 16, rng);
    }

    // Synchronized surface breach splash & 15,000 gal engulf spotlight/pill
    if (res.breachedNow) {
      emitSplash(s, pxPerMeter, ep.anchorX, 0.2, 28, rng);
      events.push({ kind: 'sound', sound: 'splash' });
      triggerSpotlightOrPopup(
        s,
        runtime,
        events,
        {
          id: 'bubblenet_trumpet_lunge',
          badgeText: '80° Jaw & 15,000-Gal Lunge',
          accent: '#bae6fd',
          radiusPx: 96,
          anchor: { kind: 'episode_feature', episode: 'bubble_net', featureKey: 'bubblenet_trumpet_lunge' },
          durationSec: 4.0,
          priority: 'high',
          storyMode: 'chapter_sync',
          category: 'episode',
          storyIcon: '',
          storyPhase: '',
          storyTitle: '',
          storyText: '',
        },
        ep.anchorX,
        2,
        '15,000 Gal Lunge! 🐋',
        '#bae6fd'
      );
    }

    // Pressurized seawater spray particles during submerged keratin baleen filtration
    if (
      ep.chapter === 3 &&
      ep.baleenFilterPhase >= 0.12 &&
      ep.baleenFilterPhase <= 0.94 &&
      ep.leadWhaleDepthM > 8 &&
      rng() < dt * 24
    ) {
      s.particles.push({
        x: ep.anchorX + 34 + rng() * 58,
        depth: ep.leadWhaleDepthM + 1.5 + rng() * 3.5,
        vx: 28 + rng() * 52,
        vDepth: 4 + rng() * 5.5,
        r: 2.0 + rng() * 2.6,
        color: rng() < 0.5 ? '#bae6fd' : '#e0f2fe',
        life: 0.75 + rng() * 0.4,
        maxLife: 1.15,
        gravity: 3,
        opacity: 0.78,
        glow: false,
      });
    }

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (res.justCompleted) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'orca_wave_wash') {
    const res = stepOrcaWaveWashEpisode(ep, dt);

    // Park unused hero diver offscreen while tracking lead orca submergence depth for HUD telemetry
    w.x = -360;
    const leadZ = ep.pod[0]?.z ?? 0;
    w.depth = Math.max(0, -leadZ);
    w.angle = 0;
    w.swimFreq = 2.6;
    const targetBpm = DIVER_SPECS.weddell.computeTargetBpm(w.depth);
    w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2.5);
    w.lungVolume += (Math.max(0.28, 1 - w.depth / 30) - w.lungVolume) * Math.min(1, dt * 2.5);
    w.oxygen = Math.max(72, 98 - (ep.elapsed / ep.duration) * 14);

    if (res.callTriggered) {
      events.push({ kind: 'sound', sound: 'orca_call' });
    }
    if (res.waveCrestHit) {
      events.push({ kind: 'sound', sound: 'wave_wash' });
    }
    if (res.fracturedNow) {
      events.push({ kind: 'sound', sound: 'ice_crack' });
      const fx = ep.anchorX + ep.floeX - ep.floeHalfW * 0.45;
      emitSparkles(s, pxPerMeter, fx, 0.5, '#a5f3fc', 16, rng);
    }
    if (res.sealWashedOff) {
      events.push({ kind: 'sound', sound: 'splash' });
      emitSplash(s, pxPerMeter, ep.anchorX + ep.sealX, 0.2, 18, rng);
    }
    if (res.bubbleBurstTriggered) {
      events.push({ kind: 'sound', sound: 'bubble_flush' });
    }
    if (res.sealEscapedNow) {
      events.push({ kind: 'sound', sound: 'splash' });
      emitSparkles(s, pxPerMeter, ep.anchorX + ep.fastIceEdgeX + 36, 0.5, '#5bf5c8', 18, rng);
    }
    if (res.sealCapturedNow) {
      events.push({ kind: 'sound', sound: 'splash' });
      events.push({ kind: 'sound', sound: 'orca_call' });
      emitSparkles(s, pxPerMeter, ep.anchorX + ep.captureX, 0.2, '#ef4444', 24, rng);
    }

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (res.justCompleted) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'brine_pool') {
    const res = stepBrinePoolEpisode(ep, dt);

    // Park unused hero diver offscreen while tracking halocline depth for HUD telemetry
    w.x = -360;
    w.depth = ep.haloclineDepthM;
    w.angle = 0;
    w.swimFreq = 1.6;

    if (res.bounceEvent) {
      events.push({ kind: 'sound', sound: 'brine_bounce' });
      const f = ep.floaters.find((fl) => fl.bounced && fl.ripplePulse > 0.8);
      if (f) {
        emitSparkles(s, pxPerMeter, ep.anchorX + f.x, ep.haloclineDepthM, '#6ee7b7', 12, rng);
      }
    }
    if (res.eelRecoilEvent) {
      events.push({ kind: 'sound', sound: 'brine_recoil' });
      const e = ep.eels.find((el) => el.phase === 'recoil');
      if (e) {
        emitSparkles(s, pxPerMeter, ep.anchorX + e.x, ep.haloclineDepthM, '#a7f3d0', 14, rng);
      }
    }
    if (res.predatorShockEvent === 'squid') {
      events.push({ kind: 'sound', sound: 'brine_recoil' });
      const sq = ep.predators.find((p) => p.kind === 'squid');
      if (sq) {
        emitSparkles(s, pxPerMeter, ep.anchorX + sq.x, ep.haloclineDepthM, '#fde047', 16, rng);
        addPopup(s, ep.anchorX + sq.x, ep.haloclineDepthM - 5, 'HEAD-FOOT DIP • 165 PSU SHOCK! 🦑⚡', '#fde047');
      }
    } else if (res.predatorShockEvent === 'shark') {
      events.push({ kind: 'sound', sound: 'brine_recoil' });
      const sh = ep.predators.find((p) => p.kind === 'shark');
      if (sh) {
        emitSparkles(s, pxPerMeter, ep.anchorX + sh.x - 36, ep.haloclineDepthM, '#6ee7b7', 14, rng);
        addPopup(s, ep.anchorX + sh.x, ep.haloclineDepthM - 6, 'TAIL GRAZED BRINE • AMPULLAE JOLT! 🦈⚡', '#6ee7b7');
      }
    }

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'barreleye_thief') {
    const res = stepBarreleyeEpisode(ep, dt);

    // Park unused Hero Diver offscreen while keeping depth telemetry aligned to the Barreleye
    w.x = -360;
    w.depth = ep.fishDepthM;
    w.angle = 0;
    w.swimFreq = 1.4;

    if (res.snareEvent) {
      events.push({ kind: 'sound', sound: 'twilight_shimmer' });
      emitSparkles(s, pxPerMeter, ep.preyX, ep.preyDepthM, '#f472b6', 14, rng);
    }
    if (res.snatchEvent) {
      events.push({ kind: 'sound', sound: 'barreleye_snatch' });
      emitSparkles(s, pxPerMeter, ep.preyX, ep.preyDepthM, '#34d399', 16, rng);
      addPopup(s, ep.preyX, ep.preyDepthM - 4, 'STOLEN COPEPOD! 🔮', '#34d399');
    }
    if (res.deflectEvent) {
      events.push({ kind: 'sound', sound: 'nematocyst_deflect' });
      emitSparkles(s, pxPerMeter, ep.fishX + 28, ep.fishDepthM - 8, '#f472b6', 18, rng);
      addPopup(s, ep.fishX + 28, ep.fishDepthM - 10, 'NEMATOCYST STINGS DEFLECTED! 🛡️⚡', '#f472b6');
    }

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'thresher_whip') {
    const res = stepThresherWhipEpisode(ep, dt);

    // Park unused Hero Diver offscreen while keeping depth telemetry aligned to the Thresher Shark
    w.x = -360;
    w.depth = ep.sharkDepthM;
    w.angle = 0;
    w.swimFreq = 1.6;
    const thresherBubbleWorld = () => {
      const layout = computeThresherScreenLayout(ep);
      return thresherScreenToWorld(layout.bubbleX, layout.bubbleY, { cameraX: s.cameraX, cameraDepth: s.cameraDepth, pxPerMeter }, ep.sceneHeightPx);
    };

    if (res.fullSpeedCrackEvent) {
      events.push({ kind: 'sound', sound: 'thresher_whip_crack' });
      const bubble = thresherBubbleWorld();
      emitSparkles(s, pxPerMeter, bubble.x, bubble.depth, '#ecfeff', 22, rng);
      addPopup(s, bubble.x, bubble.depth - 5, '~80 km/h WHIP-CRACK! ⚡🫧', '#38e8ff');
    }
    if (res.rewindStarted) {
      clearActiveSpotlight(s, runtime, events, false);
    }
    if (res.slowMoBoomEvent) {
      events.push({ kind: 'sound', sound: 'thresher_slowmo_boom' });
      const bubble = thresherBubbleWorld();
      emitSparkles(s, pxPerMeter, bubble.x, bubble.depth, '#f5b942', 18, rng);
      addPopup(s, bubble.x, bubble.depth - 5, 'TAIL-TIP BUBBLES • 0.25× 🫧', '#f5b942');
    }

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'dvm') {
    const res = stepDvmEpisode(ep, dt);

    // Let the rising Deep Scattering Layer take center stage in Ch 0, Ch 1 & Ch 3!
    // The Hero Diver glides in from the left edge for a purposeful cameo pass during Ch 2 ("Phantom Seafloor", 52–74 s)
    // to ping/inspect the dense living layer, then exits cleanly past the right edge.
    const approxViewportW = Math.max(1280, Math.round(ep.anchorX / 0.56));
    if (ep.elapsed < 52) {
      w.x = -320;
      w.depth = Math.max(40, ep.isolumeDepthM + 46);
      w.angle = 0;
      w.facing = 1;
    } else if (ep.elapsed <= 74) {
      const cameoT = (ep.elapsed - 52) / 22;
      const cameoX = -260 + cameoT * (approxViewportW + 540);
      const cameoDepth = Math.max(58, ep.isolumeDepthM + 48 + Math.sin(cameoT * Math.PI) * 10);
      if (Math.abs(cameoX - w.x) > 350) {
        w.x = cameoX;
        w.depth = cameoDepth;
      } else {
        w.x += (cameoX - w.x) * Math.min(1, dt * 4.5);
        w.depth += (cameoDepth - w.depth) * Math.min(1, dt * 3.0);
      }
      w.facing = 1;
      const targetAngle = Math.cos(cameoT * Math.PI) * 0.08 - 0.04;
      w.angle += (targetAngle - w.angle) * Math.min(1, dt * 3.0);
    } else {
      w.x = approxViewportW + 360;
      w.depth = Math.max(48, ep.isolumeDepthM + 48);
      w.angle = 0;
      w.facing = 1;
    }

    const spec = getDiverSpec(s.diver);
    w.swimFreq = 2.5;
    const targetBpm = spec.computeTargetBpm(w.depth);
    w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2.2);
    w.lungVolume += (Math.max(0.16, 1 - w.depth / 120) - w.lungVolume) * Math.min(1, dt * 2);
    w.oxygen = Math.max(38, Math.min(96, w.oxygen + (w.depth < 70 ? dt * 0.25 : -dt * 0.14)));
    w.sonarFlash = Math.max(0, w.sonarFlash - dt * 2.2);
    if (s.diver === 'seal' || s.diver === 'weddell') {
      const targetWhisker = ep.chapter === 2 ? 0.92 : 0.35;
      w.whiskerGlow += (targetWhisker - w.whiskerGlow) * Math.min(1, dt * 2.5);
    }

    // Gently herd migrating wildlife creatures vertically along with the isolume band
    for (let i = 0; i < s.creatures.length; i++) {
      const c = s.creatures[i]!;
      if (
        c.data.kind === 'krill' ||
        c.data.kind === 'lanternfish' ||
        c.data.kind === 'comb_jelly' ||
        c.data.kind === 'jellyfish'
      ) {
        const tierOffset =
          c.data.kind === 'krill'
            ? -22 + (i % 3) * 8
            : c.data.kind === 'lanternfish'
              ? 2 + ((i % 4) - 1.5) * 9
              : 24 + (i % 3) * 10;
        const targetCreatureDepth = Math.max(18, Math.min(620, ep.isolumeDepthM + tierOffset));
        c.depth += (targetCreatureDepth - c.depth) * Math.min(1, dt * 1.9);
      }
    }

    // Chapter 2: "Phantom Seafloor" acoustic backscatter pings
    if (res.sonarEchoTriggered) {
      const diverInFrame = Math.abs(w.x - ep.anchorX) < 420;
      const hasEcholocation = (s.diver === 'whale' || s.diver === 'narwhal') && diverInFrame;
      if (hasEcholocation) {
        w.sonarFlash = 1.0;
        s.sonarWaves.push({
          x: w.x + w.facing * 48,
          depth: w.depth,
          angle: -0.42,
          radius: 14,
          maxRadius: 270,
          speed: 210,
          isBuzz: false,
        });
        events.push({ kind: 'sound_sonar_click', isBuzz: false, proximity: 0.55 });
      } else {
        // Overhead research echosounder / distant whale ping demonstrates the false seabed!
        s.sonarWaves.push({
          x: ep.sonarEchoWaveX,
          depth: Math.max(8, ep.isolumeDepthM - 36),
          angle: Math.PI * 0.5,
          radius: 12,
          maxRadius: 240,
          speed: 195,
          isBuzz: false,
        });
        events.push({ kind: 'sound_sonar_click', isBuzz: false, proximity: 0.45 });
      }
      triggerSpotlightOrPopup(
        s,
        runtime,
        events,
        {
          id: 'dvm_phantom_seafloor',
          badgeText: 'Phantom Seafloor Echo 📡',
          accent: '#38e8ff',
          radiusPx: 92,
          anchor: { kind: 'episode_feature', episode: 'dvm', featureKey: 'dvm_phantom_seafloor' },
          durationSec: 4.0,
          priority: 'high',
          storyMode: 'chapter_sync',
          category: 'episode',
          storyIcon: '',
          storyPhase: '',
          storyTitle: '',
          storyText: '',
        },
        ep.sonarEchoWaveX,
        ep.isolumeDepthM - 10,
        'Phantom Seafloor Echo! 📡',
        '#38e8ff'
      );
      emitSparkles(s, pxPerMeter, ep.sonarEchoWaveX, ep.isolumeDepthM + 4, '#38e8ff', 14, rng);
    }

    s.sonarLabel =
      ep.chapter === 2 && ep.sonarEchoStrength > 0.25
        ? 'Phantom Seafloor Echo'
        : ep.timeOfDayLabel;

    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (res.justCompleted) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'whalefall') {
    const res = stepWhaleFallEpisode(ep, dt);

    if (ep.chapter === 0 && ep.elapsed < 11) {
      const goalX = ep.anchorX - 255 + Math.sin(s.time * 0.35) * 22;
      const goalDepth = 18 + Math.sin(s.time * 0.5) * 2;
      const goalAngle = Math.cos(s.time * 0.5) * 0.04;
      w.x += (goalX - w.x) * Math.min(1, dt * 1.4);
      w.depth += (goalDepth - w.depth) * Math.min(1, dt * 2.0);
      w.angle += (goalAngle - w.angle) * Math.min(1, dt * 2.2);
    } else if (ep.chapter === 0) {
      const goalX = ep.anchorX - 270 - ep.podSeparation * 380;
      const goalDepth = 16;
      w.x += (goalX - w.x) * Math.min(1, dt * 1.6);
      w.depth += (goalDepth - w.depth) * Math.min(1, dt * 2.0);
      w.angle += (-0.08 - w.angle) * Math.min(1, dt * 2.2);
    } else if (ep.chapter < 3 || ep.elapsed < 76) {
      w.x = ep.anchorX - 660;
      w.depth = 16;
      w.angle = 0;
    } else {
      const cameoT = Math.min(1, (ep.elapsed - 76) / 19);
      const cameoX = ep.anchorX - 660 + cameoT * 1340;
      const cameoDepth = ep.seafloorDepth - 86 + Math.sin(s.time * 0.4) * 5;
      if (w.depth < ep.seafloorDepth - 200) {
        w.x = cameoX;
        w.depth = cameoDepth;
        w.angle = 0.02;
      } else {
        w.x += (cameoX - w.x) * Math.min(1, dt * 4);
        w.depth += (cameoDepth - w.depth) * Math.min(1, dt * 3);
        w.angle += (Math.cos(s.time * 0.4) * 0.04 - w.angle) * Math.min(1, dt * 3);
      }
    }

    w.swimFreq = ep.chapter === 0 ? 2.1 : 2.5;
    const targetBpm = DIVER_SPECS.whale.computeTargetBpm(w.depth);
    w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2);
    w.lungVolume += (Math.max(0.14, 1 - w.depth / 120) - w.lungVolume) * Math.min(1, dt * 2);
    w.oxygen = ep.chapter < 3 ? 96 : Math.max(42, w.oxygen - dt * 0.22);
    s.sonarLabel = ep.chapter === 0 ? 'Pod Vigil' : ep.timeLapseLabel;

    if (res.settledNow) {
      emitSparkles(s, pxPerMeter, ep.anchorX, ep.seafloorDepth - 4, '#cbd5e1', 20, rng);
    }
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (res.justCompleted) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'brinicle') {
    const res = stepBrinicleEpisode(ep, dt);
    const goalX = ep.anchorX - 185 + Math.sin(s.time * 0.45) * 42;
    const goalDepth = 30 + Math.sin(s.time * 0.65) * 16;
    const goalAngle = Math.cos(s.time * 0.65) * 0.16;
    w.x += (goalX - w.x) * Math.min(1, dt * 1.4);
    w.depth += (goalDepth - w.depth) * Math.min(1, dt * 1.6);
    w.angle += (goalAngle - w.angle) * Math.min(1, dt * 2.5);
    w.swimFreq = 3.2;

    const targetBpm = DIVER_SPECS.weddell.computeTargetBpm(w.depth);
    w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2);
    w.oxygen = Math.max(35, w.oxygen - dt * 0.25);
    s.sonarLabel =
      computeBrineDensityExcess(ep.brineSalinityPsu, ep.brineTempC) > 20
        ? 'Dense Plume'
        : 'Ice Vision';

    if (ep.touchedDown) {
      for (const c of s.creatures) {
        if (c.data.kind === 'sea_star' || c.data.kind === 'sea_urchin') {
          if (Math.abs(c.x - ep.anchorX) <= ep.webRadiusPx) {
            c.frozenProgress = Math.min(1, (c.frozenProgress ?? 0) + dt * 0.48);
          }
        }
      }
    }

    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
    }
    if (res.chapterChanged || res.touchedDownNow) {
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (res.justCompleted) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'blue_whale_gulp') {
    const res = stepBlueWhaleGulpEpisode(ep, dt);

    // Park unused Hero Diver offscreen while keeping depth telemetry aligned to the Blue Whale
    w.x = -360;
    w.depth = ep.whaleDepthM;
    w.angle = 0;
    w.swimFreq = 1.2;

    if (res.lungeWhooshEvent) {
      events.push({ kind: 'sound', sound: 'bluewhale_lunge_whoosh' });
    }
    if (res.gulpEvent) {
      events.push({ kind: 'sound', sound: 'bluewhale_gulp' });
      emitSparkles(s, pxPerMeter, ep.mouthX, ep.mouthDepthM, '#fb7185', 20, rng);
      addPopup(s, ep.mouthX, ep.mouthDepthM - 8, 'GULP! ~80 TONNES OF WATER 🐋', '#60a5fa');
    }
    if (res.heartbeatEvent) {
      events.push({ kind: 'sound', sound: 'bluewhale_heartbeat' });
    }
    if (res.spoutEvent) {
      events.push({ kind: 'sound', sound: 'bluewhale_spout' });
      addPopup(s, ep.mouthX, -4, 'WHOOSH! 9 m SPOUT 💨', '#e0f2fe');
    }

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'iguana_cold_dive') {
    const res = stepIguanaColdDiveEpisode(ep, dt);

    // Park unused Hero Diver offscreen while keeping depth telemetry aligned to the iguana
    w.x = -360;
    w.depth = Math.max(0, ep.iguanaDepthM);
    w.angle = 0;
    w.swimFreq = 2.2;
    w.bpm = ep.heartBpm;

    const worldD = (depthM: number): number => iguanaSceneDepthToWorld(depthM, pxPerMeter, ep.scenePxPerM);

    if (res.splashEvent) {
      events.push({ kind: 'sound', sound: 'iguana_splash' });
      emitSplash(s, pxPerMeter, ep.iguanaX, 0.2, 16, rng);
    }
    if (res.turnBackEvent) {
      events.push({ kind: 'sound', sound: 'iguana_turn_back' });
      addPopup(s, ep.iguanaX, worldD(ep.iguanaDepthM) - 24, `BRRR — ${Math.round(ep.bodyTempC)}°C. TIME TO GO! 🥶`, '#93c5fd');
    }
    if (res.hauledOutEvent) {
      events.push({ kind: 'sound', sound: 'splash' });
    }
    if (res.sneezeEvent) {
      events.push({ kind: 'sound', sound: 'iguana_sneeze' });
    }

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'swordfish_bullet_time') {
    const res = stepSwordfishBulletTimeEpisode(ep, dt);

    // Park unused Hero Diver offscreen while keeping depth telemetry aligned to the swordfish
    w.x = -360;
    w.depth = Math.max(0, ep.fishDepthM);
    w.angle = 0;
    w.swimFreq = 2.2;

    const worldD = (depthM: number): number => swordfishSceneDepthToWorld(depthM, ep.cameraDepthM, pxPerMeter, ep.scenePxPerM);

    // Soft "shutter" ticks in the cold-eye view (story effect; heater hum lives in EPISODE_SOUNDSCAPE)
    runtime.swordfishColdTickTimer += dt;
    if (ep.visionMode === 'cold_eye' && runtime.swordfishColdTickTimer >= 0.5) {
      runtime.swordfishColdTickTimer = 0;
      events.push({ kind: 'sound', sound: 'swordfish_cold_tick' });
    }

    if (res.diveEvent) events.push({ kind: 'sound', sound: 'swordfish_dive' });
    if (res.coldEyeEvent) {
      addPopup(s, ep.schoolX, worldD(ep.schoolDepthM) - 60, 'IF ITS EYES WERE COLD… ❄️', '#93c5fd');
    }
    if (res.bulletEvent) events.push({ kind: 'sound', sound: 'replay_slowmo_onset' });
    if (res.lockEvent) {
      events.push({ kind: 'sound', sound: 'swordfish_lock' });
    }
    if (res.slashEvent) events.push({ kind: 'sound', sound: 'swordfish_slash' });
    if (res.gulpEvent) events.push({ kind: 'sound', sound: 'fish_swallow' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'gannet_plunge_dive') {
    const res = stepGannetPlungeEpisode(ep, dt, ep.sceneWidthPx, 800);

    // Park unused Hero Diver offscreen while keeping depth telemetry aligned to the gannet
    w.x = -360;
    w.depth = Math.max(0, -ep.altM);
    w.angle = 0;
    w.swimFreq = 2.2;

    const birdWorldDepth = gannetAltToWorldDepth(ep.altM, ep.cameraAltM, pxPerMeter, ep.scenePxPerM);
    if (res.plungeStarted) events.push({ kind: 'sound', sound: 'gannet_plunge_rush' });
    if (res.realImpactStarted) events.push({ kind: 'sound', sound: 'gannet_real_splash' });
    if (res.rewindStarted) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'sound', sound: 'gannet_rewind' });
    }
    if (res.slowMoStarted) events.push({ kind: 'sound', sound: 'replay_slowmo_onset' });
    if (res.splashHit) {
      events.push({ kind: 'sound', sound: 'gannet_slowmo_boom' });
      addPopup(s, ep.anchorX + ep.birdOffsetX, birdWorldDepth - 18, '19 G IMPACT • AIRBAGS CUSHION! 🛡️', '#fde047');
    }
    if (res.underwaterFlightStarted) events.push({ kind: 'sound', sound: 'gannet_underwater_flight' });
    if (res.gulpStarted) events.push({ kind: 'sound', sound: 'fish_swallow' });
    if (res.skyLaunchStarted) events.push({ kind: 'sound', sound: 'splash' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'cuttlefish_hypnosis') {
    const res = stepCuttlefishHypnosisEpisode(ep, dt);

    // Park unused Hero Diver offscreen while keeping depth telemetry aligned to the cuttlefish
    w.x = -360;
    w.depth = ep.depthM;
    w.angle = 0;
    w.swimFreq = 1.6;

    if (res.passingCloudStarted) events.push({ kind: 'sound', sound: 'cuttlefish_passing_cloud' });
    if (res.realStrikeStarted) events.push({ kind: 'sound', sound: 'cuttlefish_real_snap' });
    if (res.rewindStarted) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'sound', sound: 'cuttlefish_rewind' });
    }
    if (res.slowMoStarted) {
      events.push({ kind: 'sound', sound: 'replay_slowmo_onset' });
      events.push({ kind: 'sound', sound: 'cuttlefish_slowmo_pulse' });
    }
    if (res.siphonInkFired) events.push({ kind: 'sound', sound: 'cuttlefish_siphon_jet' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'mantis_shrimp_strike') {
    const res = stepMantisShrimpEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = 0;
    w.swimFreq = 1.8;

    if (res.saddleLoadStarted) events.push({ kind: 'sound', sound: 'mantis_saddle_creak' });
    if (res.realSpeedSnapFired) events.push({ kind: 'sound', sound: 'mantis_real_speed_snap' });
    if (res.rewindStarted) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'sound', sound: 'mantis_rewind' });
    }
    if (res.hit1ImpactFired) {
      events.push({ kind: 'sound', sound: 'replay_slowmo_onset' });
      events.push({ kind: 'sound', sound: 'mantis_hit1_thwack' });
    }
    if (res.hit2CavitationFired) events.push({ kind: 'sound', sound: 'mantis_hit2_cavitation' });
    if (res.meralDisplayStarted) events.push({ kind: 'sound', sound: 'mantis_meral_flare' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'manta_ricochet') {
    const res = stepMantaRicochetEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = 0;
    w.swimFreq = 1.4;

    if (res.lobeUnfurlStarted) events.push({ kind: 'sound', sound: 'manta_lobe_unfurl' });
    if (res.barrelRollStarted) events.push({ kind: 'sound', sound: 'manta_barrel_whoosh' });
    if (res.ricochetLensOpened) events.push({ kind: 'sound', sound: 'manta_ricochet_shimmer' });
    if (res.cycloneJoined) events.push({ kind: 'sound', sound: 'manta_cyclone_swell' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'electric_ray_battery') {
    const res = stepElectricRayBatteryEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = 0;
    w.swimFreq = 1.5;

    if (res.lorenziniPingFired) events.push({ kind: 'sound', sound: 'electric_ray_lorenzini_ping' });
    if (res.chargeHumStarted) events.push({ kind: 'sound', sound: 'electric_ray_charge_hum' });
    if (res.realSpeedShockFired) events.push({ kind: 'sound', sound: 'electric_ray_real_shock' });
    if (res.rewindStarted) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'sound', sound: 'electric_ray_rewind' });
    }
    if (res.slowMoVolleyFired) {
      events.push({ kind: 'sound', sound: 'replay_slowmo_onset' });
      events.push({ kind: 'sound', sound: 'electric_ray_slowmo_volley' });
    }
    if (res.sandBuryStarted) events.push({ kind: 'sound', sound: 'electric_ray_sand_settle' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'hammerhead_breath_hold') {
    const wasCompleted = ep.completed;
    const res = stepHammerheadBreathHoldEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = ep.pitchRad;
    w.swimFreq = 1.5;

    if (res.gillSealFired) events.push({ kind: 'sound', sound: 'hammerhead_gill_seal' });
    if (res.electroLockFired) events.push({ kind: 'sound', sound: 'hammerhead_electro_lock' });
    if (res.ascentChillFired) events.push({ kind: 'sound', sound: 'hammerhead_ascent_chill' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (!wasCompleted && ep.completed) {
      clearActiveSpotlight(s, runtime, events, false);
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'dolphin_mud_ring') {
    const wasCompleted = ep.completed;
    const res = stepDolphinMudRingEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = 0;
    w.swimFreq = 1.0;

    if (res.realSnapFired) events.push({ kind: 'sound', sound: 'dolphin_snap_real' });
    if (res.slowSnapFired) events.push({ kind: 'sound', sound: 'dolphin_snap_slow' });
    if (res.ch4CatchFired) events.push({ kind: 'sound', sound: 'dolphin_splash_catch' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (!wasCompleted && ep.completed) {
      clearActiveSpotlight(s, runtime, events, false);
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'coral_spawning') {
    const wasCompleted = ep.completed;
    const res = stepCoralSpawningEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = 0;
    w.swimFreq = 1.0;

    if (res.eruptFired) events.push({ kind: 'sound', sound: 'coral_bundle_pop' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (!wasCompleted && ep.completed) {
      clearActiveSpotlight(s, runtime, events, false);
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'humboldt_squid_double_life') {
    const wasCompleted = ep.completed;
    const res = stepHumboldtSquidEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = ep.heroPitchRad;
    w.swimFreq = 1.4;

    if (res.realSnapFired) events.push({ kind: 'sound', sound: 'humboldt_real_snap' });
    if (res.rewindFired) events.push({ kind: 'sound', sound: 'replay_rewind' });
    if (res.slowMoGripFired) events.push({ kind: 'sound', sound: 'humboldt_slowmo_grip' });
    if (res.inkPuffFired) events.push({ kind: 'sound', sound: 'humboldt_ink_puff' });
    if (res.escapeJetFired) events.push({ kind: 'sound', sound: 'humboldt_escape_jet' });
    if (res.whaleJawMissFired) events.push({ kind: 'sound', sound: 'humboldt_whale_jaw_miss' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (!wasCompleted && ep.completed) {
      clearActiveSpotlight(s, runtime, events, false);
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'sailfish_invisible_sword') {
    const wasCompleted = ep.completed;
    const res = stepSailfishInvisibleSwordEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = ep.heroPitchRad;
    w.swimFreq = 1.8;

    if (res.realSpeedSlashFired) events.push({ kind: 'sound', sound: 'sailfish_real_slash' });
    if (res.rewindFired) events.push({ kind: 'sound', sound: 'replay_rewind' });
    if (res.slowMoSlashFired) events.push({ kind: 'sound', sound: 'sailfish_slowmo_slash' });
    if (res.heroCatchFired) events.push({ kind: 'sound', sound: 'sailfish_hero_catch' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (!wasCompleted && ep.completed) {
      clearActiveSpotlight(s, runtime, events, false);
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'larvacean_mucus_palace') {
    const wasCompleted = ep.completed;
    const res = stepLarvaceanEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = 0;
    w.swimFreq = 1.2;

    if (res.getawayFired) events.push({ kind: 'sound', sound: 'larvacean_tail_pump' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (!wasCompleted && ep.completed) {
      clearActiveSpotlight(s, runtime, events, false);
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'octopus_long_watch') {
    const wasCompleted = ep.completed;
    const res = stepOctopusLongWatchEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = 0;
    w.swimFreq = 1.2;

    if (res.pounceFired) events.push({ kind: 'sound', sound: 'octopus_siphon_whoosh' });
    if (res.thiefChasedFired) events.push({ kind: 'sound', sound: 'octopus_siphon_whoosh' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (!wasCompleted && ep.completed) {
      clearActiveSpotlight(s, runtime, events, false);
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  const res = stepHydrothermalEpisode(ep, dt);
  const goalX = ep.anchorX - 215 + Math.sin(s.time * 0.4) * 52;
  const goalDepth =
    ep.chapter === 0
      ? 2315 + Math.min(1, ep.elapsed / 3.0) * 35
      : 2350 + Math.sin(s.time * 0.5) * 10;
  const goalAngle = ep.chapter === 0 ? 0.36 : Math.cos(s.time * 0.5) * 0.12;
  w.x += (goalX - w.x) * Math.min(1, dt * 1.4);
  w.depth += (goalDepth - w.depth) * Math.min(1, dt * 1.6);
  w.angle += (goalAngle - w.angle) * Math.min(1, dt * 2.4);
  w.swimFreq = s.diver === 'seal' ? 3.4 : 2.8;

  const targetBpm = DIVER_SPECS[s.diver].computeTargetBpm(w.depth);
  w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2);
  w.oxygen = Math.max(25, w.oxygen - dt * 0.25);

  const boil = computeWaterBoilingPoint(ep.pressureAtm);
  s.sonarLabel = boil.isSupercritical ? 'No Boil (241 atm)' : 'Vent Scan';

  if (res.chapterChanged) {
    clearActiveSpotlight(s, runtime, events, false);
    events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
  }
  stepEpisodeChapterSpotlights(s, runtime, events);
  events.push({ kind: 'sync_mission_hud' });
  if (res.justCompleted) {
    s.phase = 'COMPLETE';
    events.push({ kind: 'experience_complete' });
  }
}

function updateBreaching(
  s: SimulationState,
  centerX: number,
  pxPerMeter: number,
  events: SimEvent[],
  rng: () => number
): void {
  const w = s.whale;
  const spec = getDiverSpec(s.diver);
  const isSeal = s.diver === 'seal';
  const dur = spec.kinematics.breachDurationSec;
  const p = Math.min(1, s.phaseTimer / dur);
  const arc = Math.sin(p * Math.PI);
  if (isSeal) {
    w.depth = 3.5 - arc * 5.2 + p * 0.5;
    w.x = centerX - 75 + p * 110;
    w.angle = -0.35 + p * 0.7;
    w.swimFreq = 6.2;
  } else {
    w.depth = 10 - arc * 26 + p * 2;
    w.x = centerX - 90 + p * 120;
    w.angle = -0.7 + p * 1.3;
    w.swimFreq = 6.5;
  }

  if (p > 0.78 && !s.breachSplashed) {
    s.breachSplashed = true;
    emitSplash(s, pxPerMeter, w.x, 0, isSeal ? 18 : 32, rng);
    events.push({ kind: 'sound', sound: 'splash' });
    addPopup(s, w.x, -4, isSeal ? 'Porpoise Splash! 🦭' : 'SPLASH! 🌊', '#74f2ff');
  }

  if (p >= 1) {
    s.breachSplashed = false;
    s.phase = 'BREATHING';
    s.phaseTimer = 0;
    s.breathCount = 0;
    const breathingStory = spec.story.breathing;
    if (breathingStory) {
      events.push({
        kind: 'story',
        icon: breathingStory.icon,
        phase: breathingStory.phase,
        title: breathingStory.title,
        text: breathingStory.text,
      });
    }
  }
}

function updateBreathing(
  s: SimulationState,
  dt: number,
  centerX: number,
  pxPerMeter: number,
  runtime: SimRuntime,
  events: SimEvent[],
  rng: () => number
): void {
  const w = s.whale;
  const spec = getDiverSpec(s.diver);
  const isCalmSleep = s.isSleepDive && spec.calmSleepStart;
  const dur = isCalmSleep
    ? spec.kinematics.calmSleepBreathingDurationSec
    : spec.kinematics.breathingDurationSec;

  if (s.diver === 'penguin') {
    const shelfTargetX = s.cameraX + centerX + (s.isSleepDive ? 120 : -106);
    w.depth = 0;
    w.angle += (0 - w.angle) * Math.min(1, dt * 6);
    w.x += (shelfTargetX - w.x) * Math.min(1, dt * 4);
    w.penguinPose = 'stand';
    w.penguinAirLiftPx = 0;
    w.plumageAirCoat = 1;
    w.microBubbleBoost = 0;
    w.swimFreq = s.isSleepDive ? 1.4 : 2.6;
    w.oxygen = Math.min(100, w.oxygen + dt * 10);
    w.bpm += (spec.surfaceBpm - w.bpm) * Math.min(1, dt * 3);

    if (s.breathCount === 0 && s.phaseTimer >= 0.85) {
      s.breathCount = 1;
      addPopup(s, w.x + 28, -14, spec.story.firstBreathPopup ?? 'Air Sacs 45% O₂! 🫁', '#7dd3fc');
    } else if (!s.isSleepDive && s.breathCount === 1 && s.phaseTimer >= 2.0) {
      s.breathCount = 2;
      addPopup(s, w.x + 28, -14, 'Plumage Air-Coat Sealed! 🫧', '#38e8ff');
    }
  } else if (s.diver === 'bluefin_tuna') {
    w.depth += (18.0 - w.depth) * Math.min(1, dt * 3.5);
    w.angle += (0 - w.angle) * Math.min(1, dt * 4);
    w.x += 135 * dt;
    s.cameraX = Math.max(0, w.x - centerX);
    w.swimFreq = 2.6;
    w.oxygen = Math.min(100, w.oxygen + dt * 8.5);
    w.bpm += (spec.surfaceBpm - w.bpm) * Math.min(1, dt * 2.5);
    w.jawOpen = 0.22;
    w.grooveFold = Math.max(0, (w.grooveFold ?? 0) - dt * 1.5);
    w.finLockProgress = Math.max(0, (w.finLockProgress ?? 0) - dt * 1.5);
    w.heartTempC = spec.computeWaterTemp?.(w.depth) ?? 20;
    w.muscleTempC = 25;
    const nextCueAt = 0.9 + s.breathCount * 2.2;
    if (s.breathCount < 2 && s.phaseTimer >= nextCueAt) {
      s.breathCount += 1;
      addPopup(
        s,
        w.x - 20,
        w.depth - 22,
        s.breathCount === 2 ? '1st Dorsal Folding • Diving' : '24/7 Ram Ventilation',
        '#5bf5c8'
      );
    }
  } else {
    const breathTargetDepth = s.diver === 'beaked_whale' ? 2.4 : 1.4;
    w.depth += (breathTargetDepth - w.depth) * Math.min(1, dt * 4);
    w.angle += (0 - w.angle) * Math.min(1, dt * 4);
    w.x += (centerX - w.x) * Math.min(1, dt * 1.2);
    w.swimFreq = spec.exhalesBeforeDive ? 2.6 : isCalmSleep ? 1.4 : 2.2;
    w.oxygen = Math.min(100, w.oxygen + dt * 8.5);
    w.bpm += (spec.surfaceBpm - w.bpm) * Math.min(1, dt * 2.5);

    if (spec.exhalesBeforeDive) {
      if (s.breathCount === 0 && s.phaseTimer >= 1.1) {
        s.breathCount = 1;
        addPopup(s, w.x + 60, -12, spec.story.firstBreathPopup ?? 'Loading Blood O₂! 🩸', '#fb7185');
      } else if (s.breathCount === 1 && s.phaseTimer >= 3.2) {
        s.breathCount = 2;
        emitSealBreath(s, pxPerMeter, w, events, rng);
        triggerSpotlightOrPopup(
          s,
          runtime,
          events,
          {
            id: 'exhale_before_dive',
            badgeText: 'Exhale Before Dive • ~50% Air',
            accent: '#5bf5c8',
            radiusPx: 72,
            anchor: { kind: 'hero_part', part: 'head' },
            priority: 'normal',
            category: 'physiology',
            storyIcon: '💨',
            storyPhase: 'SURFACE PREP • BUOYANCY & N₂ DROP',
            storyTitle: 'Seals Exhale ~50% Lung Air Before Diving!',
            storyText:
              'Unlike whales that inhale deep, seals exhale half their lung volume at the surface—cutting buoyancy and lowering nitrogen gas risk from the first meter!',
          },
          w.x + 65,
          -14,
          'EXHALE Before Diving! 💨',
          '#5bf5c8'
        );
      }
    } else if (s.diver === 'leatherback') {
      const nextBreathAt = 1.2 + s.breathCount * 3.0;
      if (s.breathCount < 2 && s.phaseTimer >= nextBreathAt) {
        s.breathCount += 1;
        emitBubbles(s, w.x + 62, 0.5, 4, rng);
        addPopup(
          s,
          w.x + 85,
          -14,
          s.breathCount === 2 ? 'Airway Clear • Diving' : 'Surface Breath',
          '#5bf5c8'
        );
      }
    } else if (s.diver === 'beaked_whale') {
      const nextBreathAt = 1.1 + s.breathCount * 3.4;
      if (s.breathCount < 2 && s.phaseTimer >= nextBreathAt) {
        s.breathCount += 1;
        emitSpout(s, pxPerMeter, w, events, rng);
        addPopup(
          s,
          w.x + 125,
          -34,
          s.breathCount === 2 ? 'Flippers tucked!' : 'Brief Surface Breath',
          '#5bf5c8'
        );
      }
    } else {
      const maxSpouts = isCalmSleep ? 2 : 3;
      const nextSpoutAt = 0.7 + s.breathCount * 1.4;
      if (s.breathCount < maxSpouts && s.phaseTimer >= nextSpoutAt) {
        s.breathCount += 1;
        emitSpout(s, pxPerMeter, w, events, rng);
        const spoutLabel =
          s.breathCount === maxSpouts
            ? '100% Oxygen! Ready! 💨'
            : spec.story.spoutMidLabel ?? 'WHOOSH! 45° Spout! 💨';
        if (!s.popups.some((p) => p.text === spoutLabel)) {
          addPopup(s, w.x + 85, -14, spoutLabel, '#5bf5c8');
        }
      }
    }
  }

  if (s.phaseTimer >= dur) {
    w.oxygen = 100;
    const skipFluking = s.diver === 'bluefin_tuna' || (s.isSleepDive && spec.calmSleepStart);
    s.phase = skipFluking ? 'DESCENDING' : 'FLUKING';
    s.phaseTimer = 0;
    const nextBanner = s.isSleepDive ? spec.story.sleepDiveStart : spec.story.diveStart;
    events.push({
      kind: 'story',
      icon: nextBanner.icon,
      phase: nextBanner.phase,
      title: nextBanner.title,
      text: nextBanner.text,
    });
  }
}

function updateFluking(
  s: SimulationState,
  centerX: number,
  pxPerMeter: number,
  events: SimEvent[],
  rng: () => number
): void {
  const w = s.whale;
  const spec = getDiverSpec(s.diver);
  const p = Math.min(1, s.phaseTimer / spec.kinematics.flukingDurationSec);

  if (s.diver === 'penguin') {
    const holeX = s.cameraX + centerX;
    if (p < 0.42) {
      const u = p / 0.42;
      w.penguinPose = 'plunge';
      w.x = holeX - 106 * (1 - u);
      w.penguinAirLiftPx = Math.sin(u * Math.PI) * 46;
      w.angle = 0.22 + u * 0.96;
      w.depth = u * u * 3;
      w.swimFreq = spec.kinematics.flukingSwimFreq;
    } else {
      const u = (p - 0.42) / 0.58;
      if (!s.breachSplashed) {
        s.breachSplashed = true;
        emitSplash(s, pxPerMeter, holeX, 0, 18, rng);
        events.push({ kind: 'sound', sound: 'splash' });
      }
      w.penguinPose = 'swim';
      w.penguinAirLiftPx = 0;
      w.x = holeX + u * 26;
      w.angle = 1.18 - u * 0.2;
      w.depth = 3 + u * 23;
      w.swimFreq = spec.kinematics.flukingSwimFreq;
      if (rng() < 0.35) {
        emitBubbles(s, w.x - 32, w.depth, 2, rng);
      }
    }
    if (p >= 1) {
      s.phase = 'DESCENDING';
      s.phaseTimer = 0;
    }
    return;
  }

  w.angle = p * 1.16;
  w.depth = 1.2 + p * p * (s.diver === 'leatherback' ? 5 : 26);
  w.swimFreq = spec.kinematics.flukingSwimFreq;
  if (p > 0.35 && rng() < 0.32) {
    emitSplash(s, pxPerMeter, w.x - spec.kinematics.flukingSplashOffsetPx, 0, 2, rng);
    emitBubbles(s, w.x - spec.kinematics.flukingSplashOffsetPx * 0.35, w.depth + 1.5, 2, rng);
  }
  if (p >= 1) {
    s.phase = 'DESCENDING';
    s.phaseTimer = 0;
  }
}

function emitWakeTrailParticles(
  state: SimulationState,
  pxPerMeter: number,
  x: number,
  depth: number,
  rng: () => number
): void {
  for (let i = 0; i < 3; i++) {
    const offsetX = 140 + rng() * 190;
    const offsetD = (rng() - 0.5) * 9;
    state.particles.push({
      x: x + offsetX,
      depth: Math.max(12, depth + offsetD),
      vx: -18 - rng() * 24,
      vDepth: ((rng() - 0.5) * 10) / pxPerMeter,
      r: 1.8 + rng() * 2.4,
      color: i % 2 === 0 ? '#7ef9ff' : '#a5f3fc',
      life: 0.85 + rng() * 0.65,
      maxLife: 1.5,
      gravity: 0,
      opacity: 0.42,
      glow: true,
    });
  }
}

function beginForagingCurrentStop(
  s: SimulationState,
  events: SimEvent[]
): void {
  const w = s.whale;
  const total = Math.max(1, s.foragingStops.length);
  const stepNum = Math.min(total, s.currentStopIndex + 1);
  const activeStop = s.foragingStops[s.currentStopIndex];

  s.phase = 'FORAGING';
  s.phaseTimer = 0;
  s.foragingDuration = activeStop?.foragingDuration ?? computeForagingDuration(s.currentStopIndex);
  s.sonarTimer = 0.25;
  w.facing = 1;
  w.upsideDown = false;
  w.jawOpen = 0;

  if (s.prey) {
    s.prey.visible = false;
    s.prey.revealAlpha = 0;
  }

  const cueText =
    s.diver === 'seal'
      ? `Leveling out around ${Math.round(s.targetDepth)} m, our elephant seal weaves in gentle foraging wiggles while its sensitive whiskers read faint hydrodynamic wake trails in the dark.`
      : s.diver === 'weddell'
        ? `Cruising horizontally near ${Math.round(s.targetDepth)} m, our Weddell seal patrols the shelf and ice shadows, listening for hidden prey.`
        : s.diver === 'narwhal'
          ? `Flaring horizontally at ${Math.round(s.targetDepth)} m, our narwhal sweeps its razor-narrow 5° sonar beam across the pitch-black Arctic layer.`
          : s.diver === 'penguin'
            ? `Banking smoothly at ${Math.round(s.targetDepth)} m on stiff hydrofoil wings, our Emperor penguin scans the dim polar water with flattened-cornea vision.`
            : s.diver === 'bluefin_tuna'
              ? `Cruising horizontally near ${Math.round(s.targetDepth)} m, our Pacific bluefin tuna scans the Kuroshio layer with sharp vision while keeping ram ventilation flowing.`
              : s.diver === 'leatherback'
                ? `Gliding horizontally near ${Math.round(s.targetDepth)} m, our leatherback sea turtle sweeps its long wing-flippers through drifting jellyfish layers.`
                : s.diver === 'beaked_whale'
                  ? `Leveling out near ${Math.round(s.targetDepth)} m, our Cuvier’s beaked whale patrols the pitch-black abyssal canyon with flippers tucked tight, scanning with focused clicks.`
                  : `Leveling out near ${Math.round(s.targetDepth)} m, our sperm whale glides horizontally in slow foraging wiggles, sweeping echolocation clicks across the dark scattering layer.`;

  events.push({
    kind: 'story',
    icon: s.diver === 'seal' ? '〰️' : s.diver === 'penguin' || s.diver === 'bluefin_tuna' ? '👁️' : s.diver === 'leatherback' ? '🐢' : '📡',
    phase: `FORAGING SCAN • STOP ${stepNum}/${total}`,
    title: `Horizontal Search at ${Math.round(s.targetDepth)} m`,
    text: cueText,
  });
}

function beginHuntingCurrentStop(
  s: SimulationState,
  viewportWidth: number,
  pxPerMeter: number,
  events: SimEvent[]
): void {
  const w = s.whale;
  if (!s.prey) return;

  const spec = getDiverSpec(s.diver);
  const total = Math.max(1, s.foragingStops.length);
  const stepNum = Math.min(total, s.currentStopIndex + 1);
  const pData = s.targetPreyData;

  s.phase = 'HUNTING';
  s.phaseTimer = 0;
  s.huntDir = 1;
  events.push({ kind: 'narrate', cueId: getHuntCueId(s.diver, pData.id, pData.habitat) });
  w.facing = 1;
  w.upsideDown = false;
  s.prey.data = pData;
  s.prey.visible = true;
  s.prey.caught = false;
  s.prey.inked = false;
  s.prey.lastJetBurst = false;
  s.prey.revealAlpha = 0.2;
  // Spawn just beyond the right edge of the viewport so prey swims in naturally instead of popping in mid-frame
  s.prey.x = Math.max(w.x + 320, s.cameraX + viewportWidth + 36);
  s.prey.spawnGapPx = Math.max(320, s.prey.x - w.x);
  s.prey.facing = 1;
  s.prey.angle = 0;
  s.prey.hopJetting = false;
  if (pData.habitat === 'benthic' && s.seafloorDepth !== null) {
    const preyBaseFloor =
      s.bathymetry && s.bathymetry.length > 0
        ? computeBathymetryBaseDepthAtX(s.bathymetry, s.seafloorDepth, s.prey.x)
        : s.seafloorDepth;
    const startMotion = computeBenthicPreyMotion(
      pData.id,
      s.prey.x,
      0,
      preyBaseFloor,
      pxPerMeter
    );
    s.prey.depth = startMotion.depth;
    s.prey.angle = startMotion.pitchRad;
    s.prey.mantleExpand = startMotion.mantleExpand;
    s.prey.hopJetting = startMotion.isBursting;
  } else {
    s.prey.depth = s.targetDepth;
  }

  const huntBanner = spec.story.huntStart(stepNum, total, s.targetDepth, pData);
  events.push({
    kind: 'story',
    icon: huntBanner.icon,
    phase: huntBanner.phase,
    title: huntBanner.title,
    text: huntBanner.text,
  });
}

function checkDescentPhysiologySpotlights(
  s: SimulationState,
  runtime: SimRuntime,
  events: SimEvent[]
): void {
  const w = s.whale;
  if (w.glideFactor !== undefined && w.glideFactor >= 0.72) {
    if (!s.triggeredMilestones.has('glide_engage_sfx')) {
      s.triggeredMilestones.add('glide_engage_sfx');
      events.push({ kind: 'sound', sound: 'glide_engage' });
    }
    const isBeaked = s.diver === 'beaked_whale';
    triggerPhenomenonSpotlight(s, runtime, events, {
      id: 'glide_mode_engaged',
      badgeText: 'Passive Glide • Freefall',
      accent: '#4cffdc',
      radiusPx: 86,
      anchor: { kind: 'hero_part', part: 'body' },
      priority: 'normal',
      category: 'physiology',
      storyIcon: '🌊',
      storyPhase: 'HYDRODYNAMICS • GLIDE MODE',
      storyTitle: isBeaked
        ? 'Negative-Buoyancy Freefall Conserves Stroke Energy!'
        : 'Negative-Buoyancy Freefall Saves Oxygen!',
      storyText:
        'As water pressure compresses the lungs, buoyancy turns negative—so the diver stops stroking and glides effortlessly downward on pure gravity.',
    });
  }

  if (!s.isSleepDive && (s.diver === 'penguin' ? w.lungVolume <= 0.42 : w.lungVolume <= 0.22)) {
    if (s.diver === 'penguin') {
      triggerPhenomenonSpotlight(s, runtime, events, {
        id: 'alveoli_sealed',
        badgeText: 'Air Sacs Compressed • 45% O₂',
        accent: '#7dd3fc',
        radiusPx: 68,
        anchor: { kind: 'hero_part', part: 'chest' },
        priority: 'normal',
        category: 'physiology',
        storyIcon: '🫁',
        storyPhase: 'AVIAN PRESSURE • RIGID LUNGS',
        storyTitle: 'Compressible Air Sacs & Rigid Avian Lungs!',
        storyText:
          'Unlike mammalian alveoli that collapse flat, compressible air sacs cushion depth pressure while rigid parabronchial lungs feed ~45% of stored oxygen!',
      });
    } else if (s.diver === 'beaked_whale') {
      const xrayHint = s.xrayMode
        ? 'Notice the chest air-sac folded flat as air shunts into the rigid trachea!'
        : 'Toggle X-Ray to peek inside as air shunts into the rigid trachea!';
      triggerPhenomenonSpotlight(s, runtime, events, {
        id: 'alveoli_sealed',
        badgeText: 'Alveoli Collapsed • N₂ Limited',
        accent: '#7dd3fc',
        radiusPx: 68,
        anchor: { kind: 'hero_part', part: 'chest' },
        priority: 'normal',
        category: 'physiology',
        storyIcon: '🛡️',
        storyPhase: 'PRESSURE ADAPTATION • N₂ LIMITED',
        storyTitle: 'Progressive Lung Collapse Limits N₂ Uptake!',
        storyText: `Below ~50–100 m, alveoli compress progressively to sharply limit further nitrogen uptake—though panicked ascents can still trigger gas bubbles. ${xrayHint}`,
      });
    } else {
      const xrayHint = s.xrayMode
        ? 'Notice the chest air-sac folded flat as air shunts safely into the rigid trachea!'
        : 'Toggle X-Ray to peek inside as air shunts safely into the rigid trachea!';
      triggerPhenomenonSpotlight(s, runtime, events, {
        id: 'alveoli_sealed',
        badgeText: 'Alveoli Sealed • N₂ Limited',
        accent: '#7dd3fc',
        radiusPx: 68,
        anchor: { kind: 'hero_part', part: 'chest' },
        priority: 'normal',
        category: 'physiology',
        storyIcon: '🛡️',
        storyPhase: 'PRESSURE ADAPTATION • N₂ LIMITED',
        storyTitle: 'Alveoli Collapse Flat to Limit Nitrogen!',
        storyText: `Below ~70 m, flexible alveoli fold flat and push air into the stiff windpipe, so far less nitrogen dissolves into blood—lowering the risk of the bends. ${xrayHint}`,
      });
    }
  }
}

function checkTelemetrySpotlights(
  state: SimulationState,
  runtime: SimRuntime,
  prevWhaleDepth: number,
  events: SimEvent[]
): void {
  if (
    state.episode !== null ||
    state.phase === 'IDLE' ||
    state.phase === 'SURFACING' ||
    state.phase === 'COMPLETE'
  ) {
    return;
  }

  const spec = getDiverSpec(state.diver);
  const w = state.whale;
  if (
    (spec.region === 'antarctic' || spec.region === 'arctic') &&
    (state.phase === 'DESCENDING' || state.phase === 'REPOSITIONING') &&
    w.depth > prevWhaleDepth &&
    w.depth >= 215 &&
    w.depth <= 255
  ) {
    triggerPhenomenonSpotlight(state, runtime, events, {
      id: 'thermocline_cross',
      badgeText: 'Polar Thermocline • 230 m',
      accent: '#60a5fa',
      radiusPx: 88,
      anchor: { kind: 'world', x: w.x, depth: THERMOCLINE_CENTER_DEPTH_M },
      priority: 'normal',
      category: 'physiology',
      storyIcon: '🌡️',
      storyPhase: 'OCEAN PHYSICS • DENSITY BOUNDARY',
      storyTitle: 'Crossing the Polar Thermocline & Halocline!',
      storyText:
        'Around 215–255 m, icy meltwater meets denser salty water below—bending sound waves (Snell’s Law) and creating a shimmering temperature step.',
    });
  }

  if (
    (state.phase === 'DESCENDING' || state.phase === 'REPOSITIONING') &&
    w.depth > prevWhaleDepth &&
    w.depth >= 650 &&
    w.depth <= 720
  ) {
    triggerPhenomenonSpotlight(state, runtime, events, {
      id: 'polar_temp_inversion',
      badgeText: 'Temp Inversion • 650 m+',
      accent: '#38bdf8',
      radiusPx: 86,
      anchor: { kind: 'world', x: w.x, depth: 650 },
      priority: 'normal',
      category: 'physiology',
      storyIcon: '❄️',
      storyPhase: 'POLAR HYDROGRAPHY • INVERSION LAYER',
      storyTitle: 'Warmer Abyssal Water Sits Beneath -1.3°C Ice Melt!',
      storyText:
        'Unlike temperate seas, fresh icy meltwater floats near the polar surface while denser, saltier Circumpolar Deep Water stays slightly warmer (+0.5°C to +1.1°C) below 650 m!',
    });
  }

  if (state.xrayMode && w.oxygen <= 76) {
    triggerPhenomenonSpotlight(state, runtime, events, {
      id: 'myoglobin_store',
      badgeText: 'Muscle Myoglobin O₂ Bank',
      accent: '#fb7185',
      radiusPx: 74,
      anchor: { kind: 'hero_part', part: 'dorsal' },
      priority: 'normal',
      category: 'physiology',
      storyIcon: '🩸',
      storyPhase: 'X-RAY PHYSIOLOGY • O₂ BATTERY',
      storyTitle: 'Super-Dense Muscle Myoglobin Releases Oxygen!',
      storyText:
        'Packed up to 10× denser than land mammals, dark crimson myoglobin inside the dorsal propulsion muscles fuels steady deep-sea swimming.',
    });
  }

  const inActiveDive =
    state.phase === 'DESCENDING' ||
    state.phase === 'FORAGING' ||
    state.phase === 'HUNTING' ||
    state.phase === 'REPOSITIONING';

  if (inActiveDive && w.bpm <= 16) {
    triggerPhenomenonSpotlight(state, runtime, events, {
      id: 'diving_bradycardia',
      badgeText: `Bradycardia • ${Math.round(w.bpm)} bpm`,
      accent: '#f43f5e',
      radiusPx: 70,
      anchor: { kind: 'hero_part', part: 'chest' },
      priority: 'normal',
      category: 'physiology',
      storyIcon: '💓',
      storyPhase: 'CARDIAC PHYSIOLOGY • BRADYCARDIA',
      storyTitle: 'Heart Rate Slows to Just a Few Beats Per Minute!',
      storyText: `Extreme diving bradycardia drops heart rate from ~60 bpm down to ${Math.round(w.bpm)} bpm—stretching oxygen reserves across marathon abyssal dives.`,
    });
  }

  if (
    state.diver === 'seal' &&
    (state.phase === 'FORAGING' || state.phase === 'HUNTING') &&
    w.whiskerGlow >= 0.72
  ) {
    triggerPhenomenonSpotlight(state, runtime, events, {
      id: 'whisker_vortex',
      badgeText: 'Whisker Vortex Tracking 〰️',
      accent: '#5bf5c8',
      radiusPx: 74,
      anchor: { kind: 'hero_part', part: 'head' },
      priority: 'high',
      category: 'behavior',
      storyIcon: '〰️',
      storyPhase: 'SENSORY HYDRODYNAMICS • ELEPHANT SEAL',
      storyTitle: 'Beaded Whiskers Sense Prey Wakes in Pitch Black!',
      storyText:
        'Without sonar, the Southern Elephant Seal’s rippled vibrissae lock onto faint hydrodynamic vortex trails left by swimming fish and squid minutes earlier.',
    });
  }

  if (state.diver === 'weddell' && inActiveDive && (w.spleenContraction ?? 0) >= 0.65) {
    const xrayHint = state.xrayMode
      ? 'Watch the glowing spleen contract inside the abdomen to flood the bloodstream!'
      : 'Toggle X-Ray to watch the spleen squeeze fresh red blood cells into circulation!';
    triggerPhenomenonSpotlight(state, runtime, events, {
      id: 'species_skill',
      badgeText: 'Weddell Spleen Turbo',
      accent: '#fb7185',
      radiusPx: 78,
      anchor: { kind: 'hero_part', part: 'body' },
      priority: 'high',
      category: 'behavior',
      storyIcon: '🦭',
      storyPhase: 'SPECIES SUPERPOWER • WEDDELL SEAL',
      storyTitle: 'Spleen Scuba Tank Injects Extra O₂ Cells!',
      storyText: `Mid-dive, the Weddell Seal squeezes its giant spleen like a living scuba tank, boosting red blood cell volume mid-hunt. ${xrayHint}`,
    });
  } else if (state.diver === 'seal' && inActiveDive && w.vasoconstriction >= 0.75) {
    const xrayHint = state.xrayMode
      ? 'Notice warm blood rerouted exclusively to the heart and brain in X-Ray view!'
      : 'Toggle X-Ray to see peripheral flippers shut off so only heart and brain stay supplied!';
    triggerPhenomenonSpotlight(state, runtime, events, {
      id: 'species_skill',
      badgeText: 'Core-Only Blood Flow',
      accent: '#f97316',
      radiusPx: 78,
      anchor: { kind: 'hero_part', part: 'body' },
      priority: 'high',
      category: 'behavior',
      storyIcon: '❤️',
      storyPhase: 'SPECIES SUPERPOWER • ELEPHANT SEAL',
      storyTitle: 'Peripheral Vasoconstriction Conserves Core O₂!',
      storyText: `Selective blood-vessel constriction cuts circulation to skin, gut, and flippers—saving precious oxygen for the brain and heart. ${xrayHint}`,
    });
  } else if (state.diver === 'whale' && inActiveDive && w.spermacetiCool >= 0.75) {
    const xrayHint = state.xrayMode
      ? 'See the blue-chilled spermaceti organ inside the massive forehead!'
      : 'Toggle X-Ray to view the chilled spermaceti organ inside the massive forehead!';
    triggerPhenomenonSpotlight(state, runtime, events, {
      id: 'species_skill',
      badgeText: 'Spermaceti Wax Cooling',
      accent: '#38bdf8',
      radiusPx: 82,
      anchor: { kind: 'hero_part', part: 'head' },
      priority: 'high',
      category: 'behavior',
      storyIcon: '🐋',
      storyPhase: 'SPECIES SUPERPOWER • SPERM WHALE',
      storyTitle: 'Chilled Spermaceti Wax Tunes Buoyancy!',
      storyText: `Cold seawater flushed through nasal passages cools two tons of head wax into denser crystal—helping the giant hover weightlessly at depth. ${xrayHint}`,
    });
  } else if (state.diver === 'narwhal' && state.isSleepDive && state.phase === 'DESCENDING' && w.depth >= 2) {
    triggerPhenomenonSpotlight(state, runtime, events, {
      id: 'species_skill',
      badgeText: '5° Laser & Sensory Tusk',
      accent: '#38e8ff',
      radiusPx: 76,
      anchor: { kind: 'hero_part', part: 'head' },
      priority: 'high',
      category: 'behavior',
      storyIcon: '🦄',
      storyPhase: 'SPECIES SUPERPOWER • ARCTIC NARWHAL',
      storyTitle: '10 Million Nerve Tubules & 5° Laser Sonar!',
      storyText:
        'A narwhal’s spiral tusk senses tiny shifts in Arctic salinity and pressure while its melon focuses one of nature’s narrowest sonar beams.',
    });
  }
}

function updateDescending(
  s: SimulationState,
  dt: number,
  centerX: number,
  pxPerMeter: number,
  runtime: SimRuntime,
  events: SimEvent[],
  rng: () => number
): void {
  const w = s.whale;
  const spec = getDiverSpec(s.diver);
  const isWhaleSleep = s.isSleepDive && s.diver === 'whale';
  const isWeddellSleep = s.isSleepDive && s.diver === 'weddell';
  const isNarwhalSleep = s.isSleepDive && s.diver === 'narwhal';
  const isPenguinSleep = s.isSleepDive && s.diver === 'penguin';
  const isLeatherbackSleep = s.isSleepDive && s.diver === 'leatherback';
  const isBeakedSleep = s.isSleepDive && s.diver === 'beaked_whale';
  const isBluefinSleep = s.isSleepDive && s.diver === 'bluefin_tuna';
  const isDeep = !s.isSleepDive && spec.isDeepBout(s.targetDepth);
  const rateTier = s.isSleepDive ? 'sleep' : isDeep ? 'deep' : 'typical';
  const descentRate =
    s.diver === 'leatherback' && rateTier === 'deep' && w.depth < 35
      ? spec.kinematics.descentRate.typical
      : s.diver === 'beaked_whale' && !s.isSleepDive && w.depth < 475
        ? 18.0
        : spec.kinematics.descentRate[rateTier];
  if (!isPenguinSleep) {
    w.depth += descentRate * dt;
  }
  if (s.diver === 'bluefin_tuna') {
    w.x += 120 * dt;
    s.cameraX = Math.max(0, w.x - centerX);
    w.grooveFold = isBluefinSleep ? 0.25 : Math.min(1, (w.grooveFold ?? 0) + dt * 1.4);
    w.finLockProgress = Math.max(0, (w.finLockProgress ?? 0) - dt * 1.2);
    w.jawOpen = Math.max(w.jawOpen, 0.22);
    const ambient = spec.computeWaterTemp?.(w.depth) ?? 15;
    w.heartTempC = ambient;
    w.muscleTempC = Math.max(ambient + 6, 21 - Math.max(0, w.depth - 200) * 0.004);
  }
  if (s.diver === 'beaked_whale') {
    w.flipperTuck = Math.min(1, (w.flipperTuck ?? 0) + dt * 1.8);
    w.sonarActive = !s.isSleepDive && w.depth >= 475;
  }
  if (s.diver === 'leatherback') {
    w.tracheaFlatten = Math.min(1, w.depth / 80);
  }
  if (s.diver === 'penguin' && !isPenguinSleep) {
    w.penguinPose = 'swim';
    w.penguinAirLiftPx = 0;
  }

  if (isWhaleSleep) {
    const sinkT = Math.min(1, Math.max(0, (w.depth - 1.6) / Math.max(1, s.sleepDepth - 1.6)));
    const smoothSink = sinkT * sinkT * (3 - 2 * sinkT);
    w.x += (centerX - w.x) * Math.min(1, dt * 1.6);
    const targetSleepAngle = -1.48 * smoothSink;
    w.angle += (targetSleepAngle - w.angle) * Math.min(1, dt * 3.5);
    w.swimFreq = Math.max(0, 1.4 * (1 - sinkT));
  } else if (isPenguinSleep) {
    w.x += ((s.cameraX + centerX + 120) - w.x) * Math.min(1, dt * 3.5);
    w.angle += (0 - w.angle) * Math.min(1, dt * 5);
    w.depth = 0;
    w.penguinPose = 'stand';
    w.penguinAirLiftPx = 0;
    w.swimFreq = 1.0;
  } else if (isWeddellSleep || isNarwhalSleep) {
    w.x += (centerX - w.x) * Math.min(1, dt * 2.0);
    w.angle += ((isNarwhalSleep ? -0.06 : -0.22) - w.angle) * Math.min(1, dt * 2.8);
    w.swimFreq = 1.2;
  } else {
    const flare = s.isSleepDive
      ? { flareT: 0, targetPitchRad: 1.02, cruiseSpeedPx: 0 }
      : computeDescentLevelOutFlare(w.depth, s.targetDepth, 1.02);
    if (flare.flareT > 0.01) {
      w.x += flare.cruiseSpeedPx * dt;
      const targetCamX = Math.max(0, w.x - centerX);
      s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 4);
    } else if (s.diver !== 'bluefin_tuna') {
      w.x = centerX + Math.sin(s.time * 0.7) * (s.isSleepDive ? 28 : 48);
    }
    let targetDescPitch = flare.targetPitchRad;
    if (!s.isSleepDive && s.seafloorDepth !== null && w.depth >= s.seafloorDepth - 55) {
      const distAboveFloor = Math.max(0, s.seafloorDepth - w.depth);
      const flareT = Math.max(0, Math.min(1, 1 - (distAboveFloor - 16) / 39));
      const floorPitch = 1.02 * (1 - flareT) + 0.16 * flareT;
      targetDescPitch = Math.min(targetDescPitch, floorPitch);
    }
    w.angle += (targetDescPitch - w.angle) * Math.min(1, dt * 3);
    if (!s.isSleepDive && s.seafloorDepth !== null) {
      const floorGuard = computeBenthicDiverTarget(
        s.diver,
        w.scale,
        w.x,
        s.targetDepth,
        0,
        s.phaseTimer,
        s.seafloorDepth,
        pxPerMeter
      );
      w.depth = applySafeFloorClearance(w.depth, floorGuard.maxSafeDepth, dt);
    }
    w.swimFreq = spec.kinematics.descentSwimFreq;
  }

  const levelOutFlare = !s.isSleepDive
    ? computeDescentLevelOutFlare(w.depth, s.targetDepth, 1.02).flareT > 0.35
    : false;
  const nearSeafloorFlare =
    levelOutFlare || (!s.isSleepDive && s.seafloorDepth !== null && w.depth >= s.seafloorDepth - 55);
  const glide = computeStrokeAndGlideState({
    diver: s.diver,
    depthMeters: w.depth,
    lungVolume: w.lungVolume,
    phase: s.phase,
    isGoingDown: true,
    isSleepDive: s.isSleepDive,
    nearSeafloorFlare,
    inEpisode: false,
  });
  const rawGlide = (w.glideFactor ?? 0) + (glide.glideFactor - (w.glideFactor ?? 0)) * Math.min(1, dt * 2.4);
  w.glideFactor = rawGlide > 0.992 ? 1 : rawGlide < 0.008 ? 0 : rawGlide;
  w.flukeEffortPct = Math.round((1 - w.glideFactor) * 100);
  checkDescentPhysiologySpotlights(s, runtime, events);

  const targetBpm = spec.computeTargetBpm(w.depth, {
    sleeping: isWeddellSleep || isNarwhalSleep,
    sleepDescending: isWhaleSleep,
  });
  w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2.2);
  w.oxygen = Math.max(
    15,
    w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, s.diver, false, false, w.glideFactor)
  );

  if (s.isSleepDive && w.depth >= s.sleepDepth) {
    s.phase = 'SLEEPING';
    s.phaseTimer = 0;
    events.push({ kind: 'narrate', cueId: spec.narration.sleepCue });
    const { popupText, popupColor, banner } = spec.story.sleepStart;
    const popupDx = s.diver === 'whale' ? -130 : 0;
    const popupDy = s.diver === 'whale' ? 10 : s.diver === 'narwhal' ? -24 : -10;
    addPopup(s, w.x + popupDx, w.depth + popupDy, popupText, popupColor);
    const sleepBanner = banner(w.depth);
    events.push({
      kind: 'story',
      icon: sleepBanner.icon,
      phase: sleepBanner.phase,
      title: sleepBanner.title,
      text: sleepBanner.text,
    });
    return;
  }

  if (s.diver === 'narwhal') {
    const laser = computeNarwhalLaserSonar(w.depth, s.targetDepth, null, false);
    s.sonarLabel = isNarwhalSleep ? 'Half-Brain Rest' : laser.label;
    if (!isNarwhalSleep && laser.active) {
      s.sonarTimer -= dt;
      if (s.sonarTimer <= 0) {
        s.sonarTimer = laser.clickInterval;
        w.sonarFlash = 1;
        events.push({ kind: 'sound_narwhal_click', isBuzz: laser.isBuzz });
        if (rng() < 0.32 && !s.popups.some((p) => p.text === '5° Laser Sonar 🎯')) {
          addPopup(s, w.x + 115, w.depth - 8, '5° Laser Sonar 🎯', '#38e8ff');
        }
      }
    }
  } else if (s.diver === 'weddell') {
    const trill = computeWeddellTrillStatus(w.depth, false, false);
    s.sonarLabel = isWeddellSleep ? 'Silent Rest' : trill.label;
    if (!isWeddellSleep && trill.active) {
      s.sonarTimer -= dt;
      if (s.sonarTimer <= 0) {
        s.sonarTimer = 2.8 + rng() * 1.6;
        w.trillGlow = 1;
        events.push({ kind: 'sound', sound: 'weddell_trill' });
        if (rng() < 0.55) {
          triggerSpotlightOrPopup(
            s,
            runtime,
            events,
            {
              id: 'acoustic_buzz_trill',
              badgeText: 'Weddell Laser Trill 🛸',
              accent: '#c4b5fd',
              radiusPx: 76,
              anchor: { kind: 'hero_part', part: 'head' },
              priority: 'high',
              category: 'behavior',
              storyIcon: '🛸',
              storyPhase: 'ACOUSTIC BIO-PHYSICS • WEDDELL SEAL',
              storyTitle: 'Sci-Fi Downward Laser Trills Under Fast Ice!',
              storyText:
                'Weddell seals sweep surreal descending frequency trills across 10+ km of fast ice to navigate breathing holes and communicate beneath polar snow.',
            },
            w.x + 68,
            w.depth - 6,
            'Sci-Fi Laser Trill! 🛸',
            '#c4b5fd'
          );
        }
      }
    }
  } else if (s.diver === 'seal') {
    const sense = computeWhiskerTracking(w.depth, s.targetDepth, null, false);
    s.sonarLabel = sense.label;
    w.whiskerGlow = sense.active ? 0.55 + sense.proximity * 0.45 : 0;
  } else if (s.diver === 'penguin') {
    s.sonarLabel = isPenguinSleep ? '4s Microsleep 💤' : 'Corneal Vision 👁️';
  } else if (s.diver === 'leatherback') {
    s.sonarLabel = isLeatherbackSleep ? 'Resting drift' : 'Sight';
  } else if (s.diver === 'bluefin_tuna') {
    if (isBluefinSleep) {
      s.sonarLabel = 'Steady Ram-Cruise';
    } else if (w.depth >= 200) {
      s.sonarLabel = 'Thermocline • Heart Chilling';
      if (!s.triggeredMilestones.has('bluefin_heart_chill_popup')) {
        s.triggeredMilestones.add('bluefin_heart_chill_popup');
        addPopup(s, w.x + 85, w.depth - 14, 'Heart chilling (ambient)!', '#38bdf8');
      }
    } else {
      s.sonarLabel = 'Sharp Vision';
    }
  } else if (s.diver === 'beaked_whale') {
    if (isBeakedSleep) {
      s.sonarLabel = 'Silent Recovery';
      w.sonarActive = false;
    } else if (w.depth < 475) {
      s.sonarLabel = 'Radio Silence (< ~475 m)';
      w.sonarActive = false;
    } else {
      s.sonarLabel = 'Echolocation';
      w.sonarActive = true;
      s.sonarTimer -= dt;
      if (s.sonarTimer <= 0) {
        s.sonarTimer = 0.65;
        emitSonar(s, pxPerMeter, w, false, Math.min(1, (w.depth - 475) / 1000), events);
      }
      if (!s.triggeredMilestones.has('beaked_sonar_on_popup')) {
        s.triggeredMilestones.add('beaked_sonar_on_popup');
        addPopup(s, w.x + 80, w.depth - 12, 'Sonar ON (~475 m)', '#38e8ff');
      }
    }
  } else {
    const targetCool = !s.isSleepDive && w.depth > 150 ? 1 : 0;
    w.spermacetiCool += (targetCool - w.spermacetiCool) * Math.min(1, dt * 1.4);

    if (isWhaleSleep) {
      s.sonarLabel = 'Silent Rest';
    } else {
      const echo = computeDescentEcholocation(w.depth, s.targetDepth);
      s.sonarLabel = echo.label;
      if (echo.active) {
        s.sonarTimer -= dt;
        if (s.sonarTimer <= 0) {
          s.sonarTimer = echo.clickInterval;
          emitSonar(s, pxPerMeter, w, echo.isBuzz, echo.proximity, events);
          if (rng() < (echo.proximity > 0.6 ? 0.35 : 0.28)) {
            addPopup(
              s,
              w.x + 80,
              w.depth + 8,
              echo.proximity > 0.65 ? `Closing in! ${echo.freqKhz} kHz 📡` : 'CLICK... 230 dB 📡',
              echo.proximity > 0.65 ? '#ffd166' : '#38e8ff'
            );
          }
        }
      }
    }
  }

  for (const m of spec.descentMilestones) {
    if (w.depth >= m.depth && !s.triggeredMilestones.has(m.depth)) {
      s.triggeredMilestones.add(m.depth);
      events.push({ kind: 'story', icon: m.icon, phase: m.phase, title: m.title, text: m.text });
      const cue = spec.narration.milestoneCues[m.depth];
      if (cue) {
        events.push({ kind: 'narrate', cueId: cue });
      }
    }
  }

  if (!s.isSleepDive && w.depth >= s.targetDepth - 14 && s.prey) {
    beginForagingCurrentStop(s, events);
  }
}

function updateForaging(
  s: SimulationState,
  dt: number,
  centerX: number,
  viewportWidth: number,
  pxPerMeter: number,
  events: SimEvent[],
  rng: () => number
): void {
  const w = s.whale;
  const spec = getDiverSpec(s.diver);
  const forageDur = s.foragingDuration ?? computeForagingDuration(s.currentStopIndex);
  const p = Math.min(1, s.phaseTimer / Math.max(1, forageDur));
  const isBenthic = s.targetPreyData.habitat === 'benthic' && s.seafloorDepth !== null;
  const wiggle = computeForagingWiggleTarget(s.phaseTimer, isBenthic, s.diver);

  w.facing = 1;
  w.upsideDown = false;
  w.jawOpen = 0;
  w.swimFreq = spec.kinematics.repositionSwimFreq;

  w.x += wiggle.cruiseSpeedPx * dt;
  const targetCamX = Math.max(0, w.x - centerX);
  s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 4.2);

  if (isBenthic && s.seafloorDepth !== null) {
    const benthic = computeBenthicDiverTarget(
      s.diver,
      w.scale,
      w.x,
      s.targetDepth + wiggle.targetDepthOffsetM,
      0,
      s.phaseTimer,
      s.seafloorDepth,
      pxPerMeter
    );
    const maxStep = 45 * dt;
    const rawStep = (benthic.targetDepth - w.depth) * Math.min(1, dt * 3.4);
    w.depth += Math.max(-maxStep, Math.min(maxStep, rawStep));
    w.depth = applySafeFloorClearance(w.depth, benthic.maxSafeDepth, dt);
    const targetPitch = Math.max(
      -0.18,
      Math.min(0.2, benthic.targetPitchRad + wiggle.targetPitchRad * 0.5)
    );
    w.angle += (targetPitch - w.angle) * Math.min(1, dt * 4);
  } else {
    const goalDepth = Math.max(20, s.targetDepth + wiggle.targetDepthOffsetM);
    const maxStep = 45 * dt;
    const rawStep = (goalDepth - w.depth) * Math.min(1, dt * 3.0);
    w.depth += Math.max(-maxStep, Math.min(maxStep, rawStep));
    if (s.seafloorDepth !== null) {
      const floorGuard = computeBenthicDiverTarget(
        s.diver,
        w.scale,
        w.x,
        goalDepth,
        0,
        s.phaseTimer,
        s.seafloorDepth,
        pxPerMeter
      );
      w.depth = applySafeFloorClearance(w.depth, floorGuard.maxSafeDepth, dt);
    }
    w.angle += (wiggle.targetPitchRad - w.angle) * Math.min(1, dt * 4);
  }

  const targetBpm = spec.computeTargetBpm(w.depth);
  w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2.2);
  w.oxygen = Math.max(14, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, s.diver, false, false, 0));

  if (s.diver === 'narwhal') {
    s.sonarLabel = '5° Foraging Scan 🎯';
    s.sonarTimer -= dt;
    if (s.sonarTimer <= 0) {
      s.sonarTimer = 0.85 - p * 0.35;
      w.sonarFlash = 1;
      events.push({ kind: 'sound_narwhal_click', isBuzz: false });
    }
  } else if (s.diver === 'weddell') {
    s.sonarLabel = 'Shelf & Ice Patrol';
    s.sonarTimer -= dt;
    if (s.sonarTimer <= 0) {
      s.sonarTimer = 2.4 + rng() * 1.2;
      w.trillGlow = 1;
      events.push({ kind: 'sound', sound: 'weddell_trill' });
    }
  } else if (s.diver === 'seal') {
    s.sonarLabel = 'Wake Tracking 〰️';
    w.whiskerGlow = Math.min(1, 0.65 + Math.sin(s.phaseTimer * 3.2) * 0.15 + p * 0.25);
    s.sonarTimer -= dt;
    if (s.sonarTimer <= 0) {
      s.sonarTimer = 0.32;
      emitWakeTrailParticles(s, pxPerMeter, w.x, s.targetDepth + wiggle.targetDepthOffsetM * 0.35, rng);
    }
  } else if (s.diver === 'leatherback') {
    // Turtles do not echolocate: search by sight, no sonar rings (plans/fixed/known-text-leaks Group 5).
    s.sonarLabel = 'Sight';
  } else if (s.diver === 'penguin') {
    s.sonarLabel = 'Corneal Vision 👁️';
  } else if (s.diver === 'bluefin_tuna') {
    s.sonarLabel = 'Sharp Vision';
  } else {
    s.sonarLabel = 'Foraging Scan 📡';
    s.sonarTimer -= dt;
    if (s.sonarTimer <= 0) {
      s.sonarTimer = 0.95 - p * 0.4;
      emitSonar(s, pxPerMeter, w, false, 0.35 + p * 0.45, events);
    }
  }

  if (p >= 1 && s.prey) {
    beginHuntingCurrentStop(s, viewportWidth, pxPerMeter, events);
  }
}

function updateRepositioning(
  s: SimulationState,
  dt: number,
  centerX: number,
  pxPerMeter: number,
  runtime: SimRuntime,
  events: SimEvent[]
): void {
  const w = s.whale;
  const spec = getDiverSpec(s.diver);
  const goalDepth = s.repositionWaypoint !== null ? s.repositionWaypoint : s.targetDepth;
  const goingUp = goalDepth < w.depth;

  const delta = Math.abs(goalDepth - w.depth);
  const travelRate = computeRepositionVerticalRate(s.diver, delta, goingUp, s.phaseTimer);
  w.depth = goingUp
    ? Math.max(goalDepth, w.depth - travelRate * dt)
    : Math.min(goalDepth, w.depth + travelRate * dt);

  const approachingShelf =
    s.repositionWaypoint === null &&
    s.targetPreyData.habitat === 'benthic' &&
    s.bathymetry !== null &&
    s.bathymetry !== undefined &&
    s.bathymetry.length > 0;
  const shelfCrestX = approachingShelf
    ? s.bathymetry![s.bathymetry!.length - 1]!.x
    : -Infinity;
  const horizSpeed = approachingShelf && w.x < shelfCrestX - 100 ? SHELF_APPROACH_SPEED_PX : 68;
  w.x += horizSpeed * dt;
  const targetCamX = Math.max(0, w.x - centerX);
  s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 4);
  w.facing = 1;
  let targetPitch = goingUp ? -0.58 : 0.72;
  if (s.seafloorDepth !== null) {
    if (!goingUp && w.depth >= s.seafloorDepth - 55) {
      const distAboveFloor = Math.max(0, s.seafloorDepth - w.depth);
      const flareT = Math.max(0, Math.min(1, 1 - (distAboveFloor - 16) / 39));
      targetPitch = 0.72 * (1 - flareT) + 0.16 * flareT;
    }
    const floorGuard = computeBenthicDiverTarget(
      s.diver,
      w.scale,
      w.x,
      goalDepth,
      0,
      s.phaseTimer,
      s.seafloorDepth,
      pxPerMeter
    );
    w.depth = applySafeFloorClearance(w.depth, floorGuard.maxSafeDepth, dt);
  }
  w.angle += (targetPitch - w.angle) * Math.min(1, dt * 3.5);
  w.swimFreq = spec.kinematics.repositionSwimFreq;

  const nearSeafloorFlare =
    !goingUp && s.seafloorDepth !== null && w.depth >= s.seafloorDepth - 55;
  const glide = computeStrokeAndGlideState({
    diver: s.diver,
    depthMeters: w.depth,
    lungVolume: w.lungVolume,
    phase: s.phase,
    isGoingDown: !goingUp,
    isSleepDive: s.isSleepDive,
    nearSeafloorFlare,
    inEpisode: false,
  });
  const rawGlide = (w.glideFactor ?? 0) + (glide.glideFactor - (w.glideFactor ?? 0)) * Math.min(1, dt * 2.4);
  w.glideFactor = rawGlide > 0.992 ? 1 : rawGlide < 0.008 ? 0 : rawGlide;
  w.flukeEffortPct = Math.round((1 - w.glideFactor) * 100);
  checkDescentPhysiologySpotlights(s, runtime, events);

  const targetBpm = spec.computeTargetBpm(w.depth);
  w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2.2);
  w.oxygen = Math.max(
    14,
    w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, s.diver, false, false, w.glideFactor)
  );

  if (s.diver === 'narwhal') {
    const laser = computeNarwhalLaserSonar(w.depth, goalDepth, null, false);
    s.sonarLabel = goingUp ? 'Ice Lead Scan' : laser.label;
  } else if (s.diver === 'weddell') {
    const trill = computeWeddellTrillStatus(w.depth, false, false);
    s.sonarLabel = goingUp ? 'Ice Recon' : trill.label;
  } else if (s.diver === 'leatherback') {
    // Turtles do not echolocate: no clicks, sonar rings or spermaceti (plans/fixed/known-text-leaks Group 5).
    s.sonarLabel = 'Sight';
    w.sonarActive = false;
  } else if (s.diver === 'penguin') {
    s.sonarLabel = 'Corneal Vision 👁️';
  } else if (s.diver === 'seal') {
    const sense = computeWhiskerTracking(w.depth, goalDepth, null, false);
    s.sonarLabel = goingUp ? 'Shallow Recon 👁️' : sense.label;
    w.whiskerGlow = sense.active ? 0.5 : 0;
  } else if (s.diver === 'bluefin_tuna') {
    s.sonarLabel = 'Sharp Vision';
    w.grooveFold = 1;
    w.jawOpen = 0.22;
    const ambient = spec.computeWaterTemp?.(w.depth) ?? 15;
    w.heartTempC = ambient;
    w.muscleTempC = Math.max(ambient + 6, 22);
  } else if (s.diver === 'beaked_whale') {
    if (w.depth < 475) {
      s.sonarLabel = 'Radio Silence (< ~475 m)';
      w.sonarActive = false;
    } else {
      s.sonarLabel = 'Echolocation';
      w.sonarActive = true;
      s.sonarTimer -= dt;
      if (s.sonarTimer <= 0) {
        s.sonarTimer = 0.38;
        emitSonar(s, pxPerMeter, w, false, Math.min(1, (w.depth - 475) / 1000), events);
      }
    }
  } else {
    const targetCool = w.depth > 150 ? 1 : 0;
    w.spermacetiCool += (targetCool - w.spermacetiCool) * Math.min(1, dt * 1.4);
    const echo = computeDescentEcholocation(w.depth, Math.max(w.depth + 80, goalDepth));
    s.sonarLabel = echo.active ? echo.label : 'Searching';
    if (echo.active) {
      s.sonarTimer -= dt;
      if (s.sonarTimer <= 0) {
        s.sonarTimer = Math.max(0.45, echo.clickInterval);
        emitSonar(s, pxPerMeter, w, false, echo.proximity * 0.6, events);
      }
    }
  }

  if (s.repositionWaypoint !== null && Math.abs(w.depth - s.repositionWaypoint) <= 10) {
    s.repositionWaypoint = null;
    s.phaseTimer = 0;
    events.push({ kind: 'sync_mission_hud' });
    const stepNum = Math.min(s.foragingStops.length, s.currentStopIndex + 1);
    addPopup(s, w.x + 65, w.depth - 8, 'Diving Back Down! ⬇️', '#38e8ff');
    const art = /^[aeiou]/i.test(s.targetPreyData.name) ? 'an' : 'a';
    events.push({
      kind: 'story',
      icon: '⬇️',
      phase: `DIVING TO NEXT PREY • HUNT ${stepNum}/${s.foragingStops.length}`,
      title: `Heading Back Down for ${s.targetPreyData.name}!`,
      text: `After coming up closer toward bright sunlit waters, our ${spec.repositionNoun} dives smoothly down toward ${s.targetDepth} m to track ${art} ${s.targetPreyData.name}!`,
    });
    return;
  }

  const preyFloorAhead =
    approachingShelf && s.bathymetry
      ? computeBathymetryBaseDepthAtX(
          s.bathymetry,
          s.seafloorDepth ?? OPEN_OCEAN_TRENCH_DEPTH,
          w.x + 265
        )
      : s.targetDepth + 14;
  const shelfReady =
    !approachingShelf ||
    (w.x >= shelfCrestX - 160 && Math.abs(preyFloorAhead - (s.targetDepth + 14)) <= 30) ||
    s.phaseTimer >= 12;
  if (s.repositionWaypoint === null && Math.abs(w.depth - s.targetDepth) <= 14 && s.prey && shelfReady) {
    beginForagingCurrentStop(s, events);
  }
}

function updateSleeping(
  s: SimulationState,
  dt: number,
  centerX: number,
  runtime: SimRuntime,
  events: SimEvent[],
  rng: () => number
): void {
  const w = s.whale;
  const spec = getDiverSpec(s.diver);
  const p = Math.min(1, s.phaseTimer / spec.kinematics.sleepDurationSec);

  if (s.phaseTimer >= 1.4 && !s.triggeredMilestones.has('sleep_adaptation')) {
    const sleepMeta: Record<
      DiverSpecies,
      { badge: string; accent: string; title: string; text: string }
    > = {
      narwhal: {
        badge: 'Half-Brain Rest 🧠💤',
        accent: '#a5b4fc',
        title: 'Unihemispheric Half-Brain Arctic Sleep!',
        text: 'One brain hemisphere rests while the other stays alert to monitor sea-ice leads, predators, and breathing rhythm—switching sides every few minutes!',
      },
      weddell: {
        badge: 'Under-Ice Ice-Hole Nap',
        accent: '#a5f3fc',
        title: 'Weddell Seal Naps Just Beneath Its Breathing Hole!',
        text: 'Suspended safely under Antarctic fast ice, the seal drops heart rate into energy-saving slumber right below its ice-sawed airway.',
      },
      seal: {
        badge: 'Upside-Down REM Spiral 💤',
        accent: '#a5f3fc',
        title: 'Belly-Up Corkscrew REM Sleep at 300 m!',
        text: 'Far below surface sharks and killer whales, elephant seals enter REM sleep upside-down while drifting in slow sinking spirals!',
      },
      whale: {
        badge: 'Vertical Logging Pod 💤',
        accent: '#a5f3fc',
        title: 'Sperm Whales Bob Nose-Up in Vertical Sleep!',
        text: 'Resting nearly motionless vertically below surface waves, sperm whales take deep 10–15 minute power naps—among the shortest sleepers in nature.',
      },
      penguin: {
        badge: '4s Ice-Shelf Micro-Naps 💤',
        accent: '#fde68a',
        title: 'Emperor Penguins Take 4-Second Microsleeps on Sea Ice!',
        text: 'Never sleeping underwater, Emperor penguins rest atop the snow shelf in rapid 4-second microsleeps—blinking awake to watch the Leopard seal below.',
      },
      leatherback: {
        badge: 'Resting drift',
        accent: '#a5f3fc',
        title: 'Calm Pelagic Rest in Shallow Shelf Water',
        text: 'Leatherbacks rarely stop swimming for long. When they do rest, scientists think they drift quietly in shallow water near neutral buoyancy.',
      },
      beaked_whale: {
        badge: 'Shallow recovery dive',
        accent: '#a5f3fc',
        title: 'Silent Shallow Recovery & Night Rest',
        text: 'Between deep dives, whales perform silent shallow dives (50–800 m, median ~280 m) whose exact role remains debated, and rest more near the surface at night.',
      },
      bluefin_tuna: {
        badge: 'Steady Ram-Cruise',
        accent: '#7dd3fc',
        title: '24/7 Obligate Ram Ventilation',
        text: 'As obligate ram ventilators, bluefin never stop swimming—even at night they keep gliding or hunting in the dark to keep water flowing over their gills.',
      },
    };
    const meta = sleepMeta[s.diver];
    triggerPhenomenonSpotlight(s, runtime, events, {
      id: 'sleep_adaptation',
      badgeText: meta.badge,
      accent: meta.accent,
      radiusPx: 86,
      anchor: { kind: 'hero_part', part: 'body' },
      priority: 'high',
      category: 'behavior',
      storyIcon: s.diver === 'leatherback' ? '🌊' : '💤',
      storyPhase: `SLEEP ADAPTATION • ${spec.bioCard.name.toUpperCase()}`,
      storyTitle: meta.title,
      storyText: meta.text,
    });
  }

  if (s.diver === 'narwhal') {
    w.upsideDown = false;
    w.facing = 1;
    w.x += (centerX - w.x) * Math.min(1, dt * 1.6);
    const bob = s.sleepDepth + Math.sin(s.time * 0.55) * 0.5;
    w.depth += (bob - w.depth) * Math.min(1, dt * 2.0);
    w.angle += (Math.sin(s.time * 0.4) * 0.04 - w.angle) * Math.min(1, dt * 2.5);
    w.swimFreq = 0.8;
    w.sleepHemisphere = Math.floor(s.phaseTimer / 2.2) % 2 === 0 ? 'left' : 'right';
    w.bpm += (spec.computeTargetBpm(w.depth, { sleeping: true }) - w.bpm) * Math.min(1, dt * 2.5);
    w.oxygen = Math.max(20, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, 'narwhal', true, false));
    s.sonarLabel = `Half-Brain (${w.sleepHemisphere === 'left' ? 'L' : 'R'} Sleep)`;

    if (rng() < 0.06) {
      addPopup(s, w.x + 40, w.depth - 8, '🧠💤', '#a5b4fc');
    }
  } else if (s.diver === 'weddell') {
    w.upsideDown = false;
    w.facing = 1;
    w.x += (centerX - w.x) * Math.min(1, dt * 1.8);
    const bob = s.sleepDepth + Math.sin(s.time * 0.7) * 0.45;
    w.depth += (bob - w.depth) * Math.min(1, dt * 2.2);
    w.angle += (-0.28 + Math.sin(s.time * 0.5) * 0.05 - w.angle) * Math.min(1, dt * 2.8);
    w.swimFreq = 0;
    w.bpm += (spec.computeTargetBpm(w.depth, { sleeping: true }) - w.bpm) * Math.min(1, dt * 2.5);
    w.oxygen = Math.max(20, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, 'weddell', true, false));
    s.sonarLabel = 'Under-Ice Nap';

    if (rng() < 0.06) {
      addPopup(s, w.x + (rng() - 0.5) * 35, w.depth - 7, '💤', '#a5f3fc');
    }
  } else if (s.diver === 'penguin') {
    w.upsideDown = false;
    w.facing = 1;
    w.depth = 0;
    w.penguinPose = 'stand';
    w.penguinAirLiftPx = 0;
    w.x += (s.cameraX + centerX + 120 - w.x) * Math.min(1, dt * 3.5);
    w.angle += (0 - w.angle) * Math.min(1, dt * 5);
    w.swimFreq = 0;
    w.bpm += (spec.computeTargetBpm(0, { sleeping: true }) - w.bpm) * Math.min(1, dt * 2.5);
    w.oxygen = Math.min(100, w.oxygen + dt * 5);
    const napCycle = s.phaseTimer % 4.0;
    w.penguinEyesClosed = napCycle < 2.8;
    s.sonarLabel = w.penguinEyesClosed ? '4s Microsleep 💤' : 'Alert Watch 👁️';
    if (w.penguinEyesClosed && rng() < 0.055) {
      addPopup(s, w.x + 14, -14, '💤', '#fde68a');
    }
  } else if (s.diver === 'seal') {
    w.upsideDown = p > 0.14 && p < 0.90;
    w.depth += 10 * dt;
    w.x = centerX + Math.sin(p * Math.PI * 3.5) * 62;
    w.angle = -0.35 + Math.cos(p * Math.PI * 3.5) * 0.22;
    w.swimFreq = 0;
    w.bpm += (spec.computeTargetBpm(w.depth, { sleeping: true }) - w.bpm) * Math.min(1, dt * 3);
    w.oxygen = Math.max(18, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, 'seal', true, false));
    s.sonarLabel = '💤 REM Drift Sleep';

    if (rng() < 0.08) {
      addPopup(s, w.x + (rng() - 0.5) * 40, w.depth - 8, '💤', '#a5f3fc');
    }
  } else if (s.diver === 'leatherback') {
    w.upsideDown = false;
    w.facing = 1;
    w.x += (centerX - w.x) * Math.min(1, dt * 1.5);
    const swellBob = s.sleepDepth + Math.sin(s.time * 0.45) * 0.65;
    w.depth += (swellBob - w.depth) * Math.min(1, dt * 2.0);
    const gentleRestTilt = -0.05 + Math.sin(s.time * 0.4) * 0.04;
    w.angle += (gentleRestTilt - w.angle) * Math.min(1, dt * 3.0);
    w.swimFreq = 0.55;
    w.bpm += (spec.computeTargetBpm(w.depth, { sleeping: true }) - w.bpm) * Math.min(1, dt * 2.2);
    w.oxygen = Math.max(22, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, 'leatherback', true, false));
    s.sonarLabel = 'Resting drift';
  } else if (s.diver === 'bluefin_tuna') {
    // Obligate ram ventilator: continuous forward swimming (~3-6 km/h) with mouth parted, never stopping motionless
    w.upsideDown = false;
    w.facing = 1;
    w.x += 95 * dt;
    s.cameraX = Math.max(0, w.x - centerX);
    const bob = s.sleepDepth + Math.sin(s.time * 0.7) * 1.2;
    w.depth += (bob - w.depth) * Math.min(1, dt * 1.8);
    w.angle += (Math.cos(s.time * 0.7) * 0.05 - w.angle) * Math.min(1, dt * 2.5);
    w.swimFreq = 1.6;
    w.jawOpen = 0.22;
    w.grooveFold = 0.25;
    w.finLockProgress = 0;
    const ambient = spec.computeWaterTemp?.(w.depth) ?? 19;
    w.heartTempC = ambient;
    w.muscleTempC = Math.max(ambient + 5, 23);
    w.bpm += (spec.computeTargetBpm(w.depth, { sleeping: true }) - w.bpm) * Math.min(1, dt * 2.2);
    w.oxygen = Math.max(20, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, 'bluefin_tuna', true, false));
    s.sonarLabel = 'Steady Ram-Cruise';
  } else {
    w.upsideDown = false;
    w.facing = 1;
    w.x += (centerX - w.x) * Math.min(1, dt * 1.5);
    const swellBob = s.sleepDepth + Math.sin(s.time * 0.5) * 0.55;
    w.depth += (swellBob - w.depth) * Math.min(1, dt * 2.0);
    const naturalRestTilt = -1.48 + Math.sin(s.time * 0.42) * 0.055;
    w.angle += (naturalRestTilt - w.angle) * Math.min(1, dt * 3.0);
    w.swimFreq = 0;
    w.bpm += (spec.computeTargetBpm(w.depth, { sleeping: true }) - w.bpm) * Math.min(1, dt * 2.2);
    w.oxygen = Math.max(18, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, 'whale', true, false));
    s.sonarLabel = '💤 Passive Drift Sleep';

    if (rng() < 0.055) {
      addPopup(s, w.x + (rng() < 0.5 ? -85 : 85), w.depth - 6, '💤', '#a5f3fc');
    }
  }

  if (p >= 1) {
    w.upsideDown = false;
    w.penguinEyesClosed = false;
    s.phase = 'ASCENDING';
    s.phaseTimer = 0;
    const { popupText, popupColor, banner } = spec.story.sleepWake;
    const popupDx = s.diver === 'whale' ? -140 : 0;
    const popupDy = s.diver === 'whale' ? 14 : s.diver === 'seal' ? -10 : -8;
    addPopup(s, w.x + popupDx, w.depth + popupDy, popupText, popupColor);
    const wakeBanner = banner(w.depth);
    events.push({
      kind: 'story',
      icon: wakeBanner.icon,
      phase: wakeBanner.phase,
      title: wakeBanner.title,
      text: wakeBanner.text,
    });
  }
}

function updateHunting(
  s: SimulationState,
  dt: number,
  centerX: number,
  pxPerMeter: number,
  runtime: SimRuntime,
  events: SimEvent[],
  rng: () => number
): void {
  const w = s.whale;
  const prey = s.prey;
  if (!prey) return;

  const spec = getDiverSpec(s.diver);
  const struggleLevel = s.targetPreyData.struggleLevel;
  const isEpic = struggleLevel === 'epic';
  const isSquid = s.targetPreyData.id.includes('squid');
  const huntDur = s.huntDuration || 7.5;
  const p = Math.min(1, s.phaseTimer / huntDur);

  w.oxygen = Math.max(14, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, s.diver, false, true));
  const huntBpm = spec.computeTargetBpm(w.depth, { chasing: true });
  w.bpm += (huntBpm - w.bpm) * Math.min(1, dt * 2);
  w.swimFreq = spec.kinematics.huntSwimFreq;
  w.facing = 1;

  const noseX = w.x + spec.noseOffsetPx;
  if (s.diver === 'narwhal') {
    const distPx = Math.hypot(prey.x - noseX, (prey.depth - w.depth) * pxPerMeter);
    const laser = computeNarwhalLaserSonar(w.depth, s.targetDepth, distPx, prey.caught);
    s.sonarLabel = laser.label;
    if (!prey.caught) {
      s.sonarTimer -= dt;
      if (s.sonarTimer <= 0) {
        s.sonarTimer = laser.clickInterval;
        w.sonarFlash = 1;
        events.push({ kind: 'sound_narwhal_click', isBuzz: laser.isBuzz });
      }
      if (p > 0.56 && p < 0.70 && !prey.inked) {
        prey.inked = true;
        w.tuskPulse = 1.0;
        events.push({ kind: 'sound', sound: 'tusk_tap' });
        emitSparkles(s, pxPerMeter, prey.x, prey.depth, '#f5b942', 14, rng);
        if (s.episode !== null || s.triggeredMilestones.has('species_skill')) {
          addPopup(s, prey.x, prey.depth - 12, 'Tusk-Tap Stun! ⚡', '#f5b942');
        } else {
          triggerPhenomenonSpotlight(s, runtime, events, {
            id: 'species_skill',
            badgeText: 'Tusk-Tap Stun! ⚡',
            accent: '#f5b942',
            radiusPx: 78,
            anchor: { kind: 'hero_part', part: 'head' },
            priority: 'high',
            category: 'behavior',
            storyIcon: '🦄',
            storyPhase: 'SPECIES SUPERPOWER • ARCTIC NARWHAL',
            storyTitle: 'Narwhal Tusk-Tap Hydrodynamic Stun!',
            storyText:
              'Closing within inches, the narwhal delivers a sharp precision tap with its spiral tusk—briefly stunning Arctic cod before vacuum-suctioning it whole!',
          });
        }
      }
    }
  } else if (s.diver === 'weddell') {
    const trill = computeWeddellTrillStatus(w.depth, true, prey.caught);
    s.sonarLabel = trill.label;
    if (!prey.caught) {
      s.sonarTimer -= dt;
      if (s.sonarTimer <= 0) {
        s.sonarTimer = 1.65;
        events.push({ kind: 'sound', sound: 'bubble_flush' });
        emitBubbles(s, noseX + 12, w.depth, 7, rng);
        if (s.episode === null && w.depth >= 15 && !s.triggeredMilestones.has('boyle_bubbles')) {
          triggerPhenomenonSpotlight(s, runtime, events, {
            id: 'boyle_bubbles',
            badgeText: "Boyle's Law Bubbles 🫧",
            accent: '#7dd3fc',
            radiusPx: 64,
            anchor: { kind: 'hero_part', part: 'head' },
            priority: 'high',
            category: 'behavior',
            storyIcon: '🫧',
            storyPhase: 'GAS PHYSICS • BOYLE’S LAW',
            storyTitle: 'Bubble Flush Expands as Pressure Drops!',
            storyText:
              'The Weddell Seal blows air into ice crevices to flush out fish—each rising bubble visibly expands as ambient pressure drops (P × V = constant).',
          });
        } else if (rng() < 0.65) {
          addPopup(s, noseX + 26, w.depth - 8, 'Bubble Flush! 🫧', '#7dd3fc');
        }
      }
    }
  } else if (s.diver === 'seal') {
    const distPx = Math.hypot(prey.x - noseX, (prey.depth - w.depth) * pxPerMeter);
    const sense = computeWhiskerTracking(w.depth, s.targetDepth, distPx, prey.caught);
    s.sonarLabel = sense.label;
    w.whiskerGlow = sense.active ? 0.6 + sense.proximity * 0.4 : 0;
  } else if (s.diver === 'penguin') {
    s.sonarLabel = prey.caught ? 'Prey Caught! 🐧' : 'Wing-Torpedo Sight 👁️';
    if (!prey.caught && rng() < 0.28) {
      emitBubbles(s, w.x - 36, w.depth, 1, rng);
    }
  } else if (s.diver === 'leatherback') {
    s.sonarLabel = 'Sight';
  } else if (s.diver === 'bluefin_tuna') {
    w.grooveFold = 1;
    w.jawOpen = Math.max(w.jawOpen, 0.28);
    const ambient = spec.computeWaterTemp?.(w.depth) ?? 15;
    w.heartTempC = ambient;
    w.muscleTempC = Math.max(ambient + 6, 22);
    const distPx = Math.hypot(prey.x - noseX, (prey.depth - w.depth) * pxPerMeter);
    if (!prey.caught && distPx < 220) {
      w.finLockProgress = Math.min(1, (w.finLockProgress ?? 0) + dt * 2.4);
      s.sonarLabel = 'Hydraulic 2nd Dorsal Lock';
    } else {
      w.finLockProgress = Math.max(0, (w.finLockProgress ?? 0) - dt * 1.4);
      s.sonarLabel = prey.caught ? 'Target Captured!' : 'Sharp Vision';
    }
  } else if (s.diver === 'beaked_whale') {
    s.sonarLabel = 'Echolocation';
    w.sonarActive = true;
    w.flipperTuck = 1;
    const distPx = Math.hypot(prey.x - noseX, (prey.depth - w.depth) * pxPerMeter);
    if (!prey.caught && distPx < 190) {
      w.suctionProgress = Math.min(1, (w.suctionProgress ?? 0) + dt * 1.45);
      w.jawOpen = Math.max(w.jawOpen, 0.82);
    } else if (prey.caught && (w.suctionProgress ?? 0) > 0) {
      w.suctionProgress = Math.max(0, (w.suctionProgress ?? 0) - dt * 0.85);
    }
    s.sonarTimer -= dt;
    if (s.sonarTimer <= 0 && !prey.caught) {
      s.sonarTimer = distPx < 180 ? 0.28 : 0.55;
      emitSonar(s, pxPerMeter, w, distPx < 180, distPx < 180 ? 0.85 : 0.45, events);
    }
  } else {
    const buzz = computeHuntingBuzz(
      prey.x,
      prey.depth,
      noseX,
      w.depth,
      pxPerMeter,
      prey.caught
    );
    s.sonarLabel = buzz.label;
    s.sonarTimer -= dt;
    if (s.sonarTimer <= 0 && !prey.caught) {
      s.sonarTimer = buzz.buzzInterval;
      emitSonar(s, pxPerMeter, w, true, 0.75 + buzz.proximity * 0.25, events);
      if (buzz.proximity >= 0.65) {
        triggerPhenomenonSpotlight(s, runtime, events, {
          id: 'acoustic_buzz_trill',
          badgeText: `230 dB Terminal Buzz • ${buzz.buzzKhz} kHz`,
          accent: '#ffd166',
          radiusPx: 80,
          anchor: { kind: 'hero_part', part: 'head' },
          priority: 'high',
          category: 'behavior',
          storyIcon: '📡',
          storyPhase: 'ECHOLOCATION • TERMINAL BUZZ',
          storyTitle: 'Clicks Accelerate Into a Rapid Hunting Terminal Buzz!',
          storyText:
            'Closing on prey in zero light, the Sperm Whale fires hundreds of 230 dB clicks per second—turning discrete pings into high-definition sonar video!',
        });
      }
    }
  }

  const mouthOffset = getDiverMouthOffset(s.diver);
  const stage2Start = struggleLevel === 'none' ? 0.76 : 0.72;
  const stage3At = struggleLevel === 'none' ? 0.88 : 0.90;

  if (prey.visible && !prey.caught) {
    prey.revealAlpha = Math.min(1, (prey.revealAlpha ?? 0) + dt / 0.75);
  }

  if (p < stage2Start) {
    const chaseT = p / stage2Start;
    prey.facing = 1;

    if (isSquid) {
      const jet = computeSquidJetCycle(s.phaseTimer, 1.05);
      prey.mantleExpand = jet.mantleExpand;
      const baseSpeed = isEpic ? 96 : 82;
      prey.x += baseSpeed * jet.speedMultiplier * dt;
      if (isEpic) {
        const evasionOffset =
          Math.sin(s.phaseTimer * 2.4) * 19 + Math.cos(s.phaseTimer * 4.1) * 7;
        prey.depth = Math.max(25, s.targetDepth + evasionOffset);
      } else {
        prey.depth = s.targetDepth + Math.sin(s.phaseTimer * 3.8) * (jet.isJetting ? 8 : 3.5);
      }

      if (jet.isJetting && !prey.lastJetBurst) {
        prey.lastJetBurst = true;
        emitSplash(s, pxPerMeter, prey.x - 16, prey.depth, 4, rng);
      } else if (!jet.isJetting) {
        prey.lastJetBurst = false;
      }
    } else if (s.targetPreyData.habitat === 'benthic' && s.seafloorDepth !== null) {
      const preyBaseFloor =
        s.bathymetry && s.bathymetry.length > 0
          ? computeBathymetryBaseDepthAtX(s.bathymetry, s.seafloorDepth, prey.x)
          : s.seafloorDepth;
      const motion = computeBenthicPreyMotion(
        s.targetPreyData.id,
        prey.x,
        s.phaseTimer,
        preyBaseFloor,
        pxPerMeter
      );
      prey.x += motion.speedPxPerSec * dt;
      prey.depth = motion.depth;
      prey.angle = motion.pitchRad;
      prey.mantleExpand = motion.mantleExpand;
      prey.hopJetting = motion.isBursting;
      if (motion.kickSilt && rng() < 0.25) {
        emitSiltCloud(s, pxPerMeter, prey.x - 10, preyBaseFloor, 2, rng);
      }
    } else {
      prey.x += 90 * dt;
      prey.depth = s.targetDepth + Math.sin(s.phaseTimer * 2.6) * 7;
      prey.angle = 0;
      prey.hopJetting = false;
    }

    const initialGap = prey.spawnGapPx ?? 320;
    // Smoothstep (0 value & 0 slope at chaseT=0) so hunter velocity & camera have zero jerk at lock-on
    const accelChase = chaseT * chaseT * (3 - 2 * chaseT);
    const targetGap = initialGap * (1 - accelChase) + mouthOffset * accelChase;
    const desiredX = prey.x - targetGap;
    w.x = Math.max(w.x + 64 * dt, w.x + (desiredX - w.x) * Math.min(1, dt * 6.0));
    const startFreq = spec.kinematics.repositionSwimFreq;
    w.swimFreq =
      startFreq +
      (spec.kinematics.huntSwimFreq * 1.15 - startFreq) * accelChase;
    w.upsideDown = isEpic && p >= stage2Start - 0.14;

    if (s.targetPreyData.habitat === 'benthic' && s.seafloorDepth !== null) {
      const benthic = computeBenthicDiverTarget(
        s.diver,
        w.scale,
        w.x,
        prey.depth,
        chaseT,
        s.phaseTimer,
        s.seafloorDepth,
        pxPerMeter
      );
      const prevDepth = w.depth;
      const maxHuntStep = 55 * dt;
      const rawStep = (benthic.targetDepth - w.depth) * Math.min(1, dt * 3.8);
      w.depth += Math.max(-maxHuntStep, Math.min(maxHuntStep, rawStep));
      w.depth = applySafeFloorClearance(w.depth, benthic.maxSafeDepth, dt);

      const verticalRate = (w.depth - prevDepth) / Math.max(0.001, dt);
      const targetAngle = Math.max(
        -0.18,
        Math.min(0.22, benthic.targetPitchRad + verticalRate * 0.006)
      );
      w.angle += (targetAngle - w.angle) * Math.min(1, dt * 4.5);

      if (benthic.isLunging && rng() < 0.26) {
        emitSiltCloud(s, pxPerMeter, w.x + mouthOffset * 0.5, s.seafloorDepth, 3, rng);
      }
    } else {
      const undulation = Math.sin(s.phaseTimer * 2.0) * 5 * (1 - chaseT);
      const targetDepth = prey.depth + undulation;
      const prevDepth = w.depth;
      const maxHuntStep = 55 * dt;
      const rawStep = (targetDepth - w.depth) * Math.min(1, dt * 3.2);
      w.depth += Math.max(-maxHuntStep, Math.min(maxHuntStep, rawStep));
      if (s.seafloorDepth !== null) {
        const pelagicFloorGuard = computeBenthicDiverTarget(
          s.diver,
          w.scale,
          w.x,
          prey.depth,
          0,
          s.phaseTimer,
          s.seafloorDepth,
          pxPerMeter
        );
        w.depth = applySafeFloorClearance(w.depth, pelagicFloorGuard.maxSafeDepth, dt);
      }

      const verticalRate = (w.depth - prevDepth) / Math.max(0.001, dt);
      const targetAngle = Math.max(-0.2, Math.min(0.2, verticalRate * 0.014));
      w.angle += (targetAngle - w.angle) * Math.min(1, dt * 5);
    }

    w.jawOpen = p > 0.52 ? Math.min(1, (p - 0.52) / 0.18) : 0;

    // Keep camera smoothly continuous with FORAGING (zero offset at chaseT=0) before leading toward intercept
    const camFocusX = w.x + (prey.x - w.x) * (0.45 * accelChase);
    const targetCamX = Math.max(0, camFocusX - centerX);
    s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 4.5);
  } else if (p < stage3At) {
    if (!prey.inked) {
      prey.inked = true;
      emitSparkles(
        s,
        pxPerMeter,
        prey.x,
        prey.depth,
        isEpic ? '#ff3864' : '#38e8ff',
        isEpic ? 32 : struggleLevel === 'none' ? 12 : 20,
        rng
      );
      if ((prey.data.id === 'glass_squid' || prey.data.id === 'warty_squid') && prey.depth > 220) {
        emitSparkles(s, pxPerMeter, prey.x, prey.depth, '#22d3ee', 14, rng);
      }
      if (s.diver === 'leatherback') {
        triggerSpotlightOrPopup(
          s,
          runtime,
          events,
          {
            id: 'prey_capture_evasion',
            badgeText: 'Spiky Throat Locks It! 🐢',
            accent: '#5bf5c8',
            radiusPx: 74,
            anchor: { kind: 'world', x: prey.x, depth: prey.depth },
            priority: 'high',
            category: 'behavior',
            storyIcon: '🐢',
            storyPhase: 'CAPTURE BIO-MECHANICS • ESOPHAGEAL PAPILLAE',
            storyTitle: 'Backward Throat Spines Lock Slippery Prey!',
            storyText: getDiverInteraction(s.targetPreyData, s.diver),
          },
          prey.x,
          prey.depth - 12,
          'Spiky Throat Locks It! 🐢',
          '#5bf5c8'
        );
      } else if (struggleLevel === 'none' && s.diver !== 'bluefin_tuna') {
        triggerSpotlightOrPopup(
          s,
          runtime,
          events,
          {
            id: 'prey_capture_evasion',
            badgeText: 'Instant Suction Slurp 😮',
            accent: '#5bf5c8',
            radiusPx: 74,
            anchor: { kind: 'world', x: prey.x, depth: prey.depth },
            priority: 'high',
            category: 'behavior',
            storyIcon: '😮',
            storyPhase: 'CAPTURE BIO-MECHANICS • SUCTION FEEDING',
            storyTitle: 'Rapid Tongue Piston Creates Instant Suction!',
            storyText:
              'Without grasping teeth, polar divers expand their throat and retract their tongue in milliseconds—drawing prey cleanly inside via negative water pressure.',
          },
          prey.x,
          prey.depth - 12,
          'Instant Suction Slurp! 😮',
          '#5bf5c8'
        );
      } else {
        const evasionTitle = isSquid
          ? 'Mantle Jet-Burst & Bioluminescent Ink Defense!'
          : s.targetPreyData.habitat === 'benthic'
            ? 'Benthic Silt Burst & Ambush Strike!'
            : 'High-Speed Prey Struggle & Capture!';
        const evasionBadge = isSquid
          ? 'Squid Jet & Ink Burst ⚡'
          : s.targetPreyData.habitat === 'benthic'
            ? 'Benthic Silt Strike ⚡'
            : 'Prey Capture Struggle ⚡';
        triggerSpotlightOrPopup(
          s,
          runtime,
          events,
          {
            id: 'prey_capture_evasion',
            badgeText: evasionBadge,
            accent: '#ffd166',
            radiusPx: 78,
            anchor: { kind: 'world', x: prey.x, depth: prey.depth },
            priority: 'high',
            category: 'behavior',
            storyIcon: '⚡',
            storyPhase: 'CAPTURE & EVASION BIO-MECHANICS',
            storyTitle: evasionTitle,
            storyText: getDiverInteraction(s.targetPreyData, s.diver),
          },
          prey.x,
          prey.depth - 14,
          isEpic ? 'Caught! Colossal Squid Fights Back! ⚡' : 'Caught! Prey Twists in Jaws! ⚡',
          '#ffd166'
        );
      }
      if (isEpic) {
        events.push({
          kind: 'story',
          icon: '⚡',
          phase: 'MOUTH CATCH & FIGHT-BACK!',
          title: 'Caught in Jaws — Thrashing in the Dark!',
          text: getDiverInteraction(s.targetPreyData, s.diver),
        });
      }
    }

    const struggleIntensity = struggleLevel === 'epic' ? 1.0 : struggleLevel === 'medium' ? 0.45 : 0.08;
    w.upsideDown = isEpic && p < stage3At - 0.04;
    w.x += (68 + Math.sin(s.time * 11.3) * 42 * struggleIntensity + Math.cos(s.time * 17.7) * 20 * struggleIntensity) * dt;
    const vertScale = s.seafloorDepth !== null ? 0.45 : 1;
    w.depth += (Math.sin(s.time * 9.4) * 18 + Math.cos(s.time * 15.1) * 11) * struggleIntensity * vertScale * dt;
    const targetAngle =
      (Math.sin(s.time * 13.2) * 0.24 + Math.cos(s.time * 18.7) * 0.12) * struggleIntensity;
    w.angle += (targetAngle - w.angle) * Math.min(1, dt * 8);
    w.jawOpen = struggleLevel === 'none' ? 0.85 : 0.72 + Math.sin(s.time * 22) * 0.22;

    prey.facing = struggleLevel === 'none' ? 1 : Math.sin(s.time * 14) > 0 ? 1 : -1;
    prey.mantleExpand = 0.5 + Math.sin(s.time * 18) * 0.4 * struggleIntensity;
    prey.x = w.x + mouthOffset + Math.sin(s.time * 21) * 7 * struggleIntensity;
    prey.depth = w.depth + 2 + Math.cos(s.time * 19) * 4.5 * struggleIntensity;

    if (s.seafloorDepth !== null) {
      const benthicGuard = computeBenthicDiverTarget(
        s.diver,
        w.scale,
        w.x,
        prey.depth,
        1.0,
        s.phaseTimer,
        s.seafloorDepth,
        pxPerMeter
      );
      w.depth = applySafeFloorClearance(w.depth, benthicGuard.maxSafeDepth, dt);
      w.angle = Math.max(-0.18, Math.min(0.22, w.angle));
      prey.depth = Math.min(
        prey.depth,
        computeSeafloorDepthAtX(s.seafloorDepth, prey.x, pxPerMeter) - 3.2
      );
      prey.angle = 0;
      prey.hopJetting = false;
    }

    if (struggleLevel !== 'none' && rng() < 0.28) {
      emitSparkles(s, pxPerMeter, prey.x, prey.depth, isEpic ? '#ff3864' : '#7ef9ff', 3, rng);
    }
    if (s.seafloorDepth !== null && rng() < 0.26) {
      emitSiltCloud(s, pxPerMeter, prey.x, s.seafloorDepth, 3, rng);
    }

    const targetCamX = Math.max(0, w.x + (s.diver === 'bluefin_tuna' ? 0 : 40) - centerX);
    s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 4.5);
  } else if (!prey.caught) {
    prey.caught = true;
    prey.visible = false;
    w.jawOpen = 0;
    w.upsideDown = false;
    w.angle = 0;
    w.whiskerGlow = 0;
    s.caughtPreyThisTrip.push(s.targetPreyData);
    events.push({ kind: 'discover_prey', preyId: s.targetPreyData.id });
    events.push({ kind: 'sync_mission_hud' });
    emitSparkles(s, pxPerMeter, w.x + mouthOffset, w.depth, '#ffd166', 32, rng);
    events.push({
      kind: 'sound',
      sound:
        s.diver === 'leatherback'
          ? 'leatherback_gulp'
          : s.diver === 'beaked_whale'
            ? 'beaked_suction'
            : s.diver === 'bluefin_tuna'
              ? 'bluefin_hydraulic_burst'
              : 'victory',
    });
    if (s.diver === 'leatherback') {
      w.gulpProgress = 1;
      w.stomachFill = Math.min(0.28, (w.stomachFill ?? 0) + 0.08);
    } else if (s.diver === 'beaked_whale') {
      w.suctionProgress = 1;
      w.stomachFill = Math.min(0.28, (w.stomachFill ?? 0) + 0.09);
      addPopup(s, w.x + 95, w.depth - 42, 'Piston-tongue suction!', '#38e8ff');
    } else if (s.diver === 'bluefin_tuna') {
      w.finLockProgress = 1;
      w.stomachFill = Math.min(0.28, (w.stomachFill ?? 0) + 0.09);
      addPopup(s, w.x - 95, w.depth - 52, 'Hydraulic 2nd Dorsal Lock!', '#38e8ff');
    }
    const caughtSoFar = s.caughtPreyThisTrip.length;
    const totalStops = Math.max(1, s.foragingStops.length);
    addPopup(
      s,
      s.diver === 'bluefin_tuna' ? w.x - 105 : w.x + 70,
      s.diver === 'bluefin_tuna' ? w.depth - 52 : w.depth - 12,
      `Caught ${s.targetPreyData.name} (${caughtSoFar}/${totalStops})! 🎉`,
      '#5bf5c8'
    );
    const hasMoreStops = s.currentStopIndex + 1 < s.foragingStops.length;
    events.push({
      kind: 'story',
      icon: '🎉',
      phase: hasMoreStops ? `CATCH ${caughtSoFar} OF ${totalStops} COMPLETE!` : 'FINAL CATCH COMPLETE!',
      title: `Got the ${s.targetPreyData.name}!`,
      text: spec.story.catchComplete(hasMoreStops),
    });
    w.x += 75 * dt;
    const targetCamX = Math.max(0, w.x - centerX);
    s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 4);
  } else {
    if (s.targetPreyData.habitat === 'benthic' && s.seafloorDepth !== null) {
      const cruiseGuard = computeBenthicDiverTarget(
        s.diver,
        w.scale,
        w.x,
        s.targetDepth,
        0,
        s.phaseTimer,
        s.seafloorDepth,
        pxPerMeter
      );
      // Clamp post-catch benthic cruise pull so shelfReady timeouts from deep water never cause a single-frame depth jump.
      const maxCruiseStep = 55 * dt;
      const rawCruiseStep = (cruiseGuard.maxSafeDepth - w.depth) * Math.min(1, dt * 3.0);
      w.depth += Math.max(-maxCruiseStep, Math.min(maxCruiseStep, rawCruiseStep));
      w.depth = applySafeFloorClearance(w.depth, cruiseGuard.maxSafeDepth, dt);
      w.angle += (cruiseGuard.targetPitchRad - w.angle) * Math.min(1, dt * 4);
    } else {
      w.angle += (0 - w.angle) * Math.min(1, dt * 4);
    }
    w.x += 75 * dt;
    const targetCamX = Math.max(0, w.x - centerX);
    s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 4);
  }

  if (p >= 1) {
    w.facing = 1;
    w.upsideDown = false;
    w.jawOpen = 0;
    w.whiskerGlow = 0;

    if (s.currentStopIndex + 1 < s.foragingStops.length) {
      const prevDepth = Math.round(w.depth);
      s.currentStopIndex += 1;
      const nextStop = s.foragingStops[s.currentStopIndex]!;
      s.targetPreyData = nextStop.preyData;
      s.targetDepth = nextStop.depth;
      s.huntDuration = nextStop.huntDuration;
      s.foragingDuration = nextStop.foragingDuration ?? computeForagingDuration(s.currentStopIndex);
      const nextGoal = nextStop.climbCloserDepth ?? nextStop.depth;
      const estTravelRate = computeRepositionVerticalRate(
        s.diver,
        Math.abs(nextGoal - w.depth),
        nextGoal < w.depth,
        1
      );
      s.bathymetry = appendBathymetryTransition(
        s.bathymetry,
        w.x,
        w.depth,
        s.seafloorDepth,
        nextStop.depth,
        nextStop.preyData.habitat === 'benthic',
        nextStop.climbCloserDepth,
        estTravelRate,
        nextStop.preyData.habitat === 'benthic' ? SHELF_APPROACH_SPEED_PX : 68,
        pxPerMeter
      );
      if (s.bathymetry && s.bathymetry.length > 0) {
        const localFloor = computeBathymetryBaseDepthAtX(
          s.bathymetry,
          OPEN_OCEAN_TRENCH_DEPTH,
          w.x
        );
        s.seafloorDepth = localFloor < OPEN_OCEAN_TRENCH_DEPTH - 50 ? localFloor : null;
      } else {
        s.seafloorDepth = null;
      }
      s.repositionWaypoint = nextStop.climbCloserDepth;
      s.phase = 'REPOSITIONING';
      s.phaseTimer = 0;
      events.push({ kind: 'sync_mission_hud' });

      const stepNum = s.currentStopIndex + 1;
      const total = s.foragingStops.length;
      const nextArt = /^[aeiou]/i.test(nextStop.preyData.name) ? 'an' : 'a';
      if (s.repositionWaypoint !== null) {
        addPopup(s, w.x + 65, w.depth - 10, 'Climbing Closer to Surface! ⬆️', '#38e8ff');
        events.push({
          kind: 'story',
          icon: '⬆️',
          phase: `SHALLOW EXCURSION • NEXT CATCH ${stepNum}/${total}`,
          title: 'Swimming Up Closer to the Sunlit Surface!',
          text: `Between catches, our ${spec.repositionNoun} climbs back up toward ~${s.repositionWaypoint} m closer to bright ocean waters before diving after ${nextArt} ${nextStop.preyData.name} at ${nextStop.depth} m!`,
        });
      } else if (nextStop.depth < prevDepth) {
        addPopup(s, w.x + 65, w.depth - 10, `Rising to ${nextStop.depth}m! ⬆️`, '#38e8ff');
        events.push({
          kind: 'story',
          icon: '⬆️',
          phase: `CLIMBING SHALLOWER • CATCH ${stepNum}/${total}`,
          title: `Rising to ${nextStop.depth} m for ${nextStop.preyData.name}!`,
          text: `Climbing upward from ${prevDepth} m closer toward the surface, our ${spec.storyNoun} scans shallower waters for ${nextArt} ${nextStop.preyData.name}!`,
        });
      } else {
        addPopup(
          s,
          s.diver === 'bluefin_tuna' ? w.x - 65 : w.x + 65,
          s.diver === 'bluefin_tuna' ? w.depth - 18 : w.depth + 10,
          `Diving to ${nextStop.depth}m! ⬇️`,
          '#ffd166'
        );
        events.push({
          kind: 'story',
          icon: '⬇️',
          phase: `DIVING TO NEW LAYER • CATCH ${stepNum}/${total}`,
          title: `Diving Deeper to ${nextStop.depth} m!`,
          text:
            s.diver === 'bluefin_tuna'
              ? `Diving deeper from ${prevDepth} m down to ${nextStop.depth} m in pursuit of ${nextArt} ${nextStop.preyData.name}!`
              : `Following echoes and water wakes deeper from ${prevDepth} m down to ${nextStop.depth} m to stalk ${nextArt} ${nextStop.preyData.name}!`,
        });
      }
      return;
    }

    s.phase = 'ASCENDING';
    s.phaseTimer = 0;
    if (s.diver === 'leatherback' || s.diver === 'beaked_whale' || s.diver === 'bluefin_tuna') {
      events.push({ kind: 'narrate', cueId: getReturnCueId(s.diver, false) });
    }
    const ascentBanner = spec.story.ascentStart;
    events.push({
      kind: 'story',
      icon: ascentBanner.icon,
      phase: ascentBanner.phase,
      title: ascentBanner.title,
      text: ascentBanner.text,
    });
  }
}

function updatePenguinLeopardSeal(
  s: SimulationState,
  dt: number,
  centerX: number,
  pxPerMeter: number,
  runtime: SimRuntime,
  events: SimEvent[],
  rng: () => number
): void {
  const dodge = s.penguinLeopardDodge;
  if (!dodge || s.diver !== 'penguin' || s.episode !== null) return;

  dodge.active = true;
  dodge.timer += dt;
  const w = s.whale;
  const holeX = s.cameraX + centerX;

  if (!s.isSleepDive) {
    if (s.phase === 'SURFACING' || s.phase === 'COMPLETE') {
      if (dodge.mode === 'chase' || dodge.mode === 'stalk') {
        dodge.mode = 'miss';
        dodge.timer = 0;
        emitBubbles(s, dodge.x + Math.cos(dodge.angle) * 58, dodge.depth, 6, rng);
      }
    } else if (s.phase === 'ASCENDING') {
      if (dodge.mode === 'patrol' && w.depth <= 95 && !dodge.triggered) {
        dodge.mode = 'stalk';
        dodge.timer = 0;
      }
      const distPx = Math.hypot(dodge.x - w.x, (dodge.depth - w.depth) * pxPerMeter);
      if (!dodge.triggered && (w.depth <= 56 || (w.depth <= 85 && distPx < 235))) {
        dodge.triggered = true;
        dodge.mode = 'chase';
        dodge.timer = 0;
        w.microBubbleBoost = 1.0;
        events.push({ kind: 'sound', sound: 'micro_bubble_boost' });
        events.push({ kind: 'narrate', cueId: 'dodge_penguin_leopard' });
        triggerSpotlightOrPopup(
          s,
          runtime,
          events,
          {
            id: 'species_skill',
            badgeText: 'Micro-Bubble Boost • 2× Speed 🫧',
            accent: '#38e8ff',
            radiusPx: 78,
            anchor: { kind: 'hero_part', part: 'body' },
            priority: 'high',
            category: 'behavior',
            storyIcon: '🫧',
            storyPhase: 'HYDRODYNAMICS • LEOPARD SEAL CHASE',
            storyTitle: 'Plumage Micro-Bubbles Outrun the Leopard Seal!',
            storyText:
              'As the patrolling Leopard seal surges in to intercept, our Emperor penguin flushes trapped feather air into twin micro-bubble ribbons—doubling speed to rocket onto the ice!',
          },
          w.x,
          w.depth - 8,
          '2× Micro-Bubble Turbo! 🫧',
          '#38e8ff'
        );
      }
    }
  }

  if (dodge.mode === 'patrol') {
    if (w.depth > 120) {
      dodge.x = Math.max(holeX - 245, Math.min(holeX + 245, dodge.x));
    }
    const minX = holeX - 245;
    const maxX = holeX + 245;
    const speedPx = 76;
    const dir = dodge.vx >= 0 ? 1 : -1;
    let targetVx = dir * speedPx;
    if (dodge.x > maxX) targetVx = -speedPx;
    else if (dodge.x < minX) targetVx = speedPx;
    dodge.vx += (targetVx - dodge.vx) * Math.min(1, dt * 3.5);
    const patrolDepth = 23 + Math.sin(s.time * 1.15) * 4.5;
    dodge.vDepth += ((patrolDepth - dodge.depth) * 1.8 - dodge.vDepth) * Math.min(1, dt * 3.2);
    dodge.x += dodge.vx * dt;
    dodge.depth = Math.max(12, Math.min(48, dodge.depth + dodge.vDepth * dt));
    dodge.jawOpen += (0 - dodge.jawOpen) * Math.min(1, dt * 6);
  } else if (dodge.mode === 'stalk') {
    const interceptX = w.x + (dodge.x >= w.x ? 70 : -70);
    const interceptDepth = Math.min(44, Math.max(18, w.depth - 14));
    const dx = interceptX - dodge.x;
    const dd = interceptDepth - dodge.depth;
    const desiredVx = Math.max(-155, Math.min(155, dx * 1.9));
    const desiredVd = Math.max(-22, Math.min(22, dd * 2.1));
    dodge.vx += (desiredVx - dodge.vx) * Math.min(1, dt * 4.5);
    dodge.vDepth += (desiredVd - dodge.vDepth) * Math.min(1, dt * 4.5);
    dodge.x += dodge.vx * dt;
    dodge.depth = Math.max(12, Math.min(54, dodge.depth + dodge.vDepth * dt));
    dodge.jawOpen += (0.25 - dodge.jawOpen) * Math.min(1, dt * 4);
  } else if (dodge.mode === 'chase') {
    const chaseOffsetX = dodge.x <= w.x ? -58 : 58;
    const targetX = w.x + chaseOffsetX;
    const targetDepth = Math.max(10, w.depth + 6);
    const dx = targetX - dodge.x;
    const dd = targetDepth - dodge.depth;
    const desiredVx = Math.max(-255, Math.min(255, dx * 3.8));
    const desiredVd = Math.max(-52, Math.min(52, dd * 3.6));
    dodge.vx += (desiredVx - dodge.vx) * Math.min(1, dt * 6);
    dodge.vDepth += (desiredVd - dodge.vDepth) * Math.min(1, dt * 6);
    dodge.x += dodge.vx * dt;
    dodge.depth = Math.max(9.5, dodge.depth + dodge.vDepth * dt);
    const targetJaw = 0.78 + Math.sin(dodge.timer * 10) * 0.16;
    dodge.jawOpen += (targetJaw - dodge.jawOpen) * Math.min(1, dt * 8);
  } else {
    // 'miss': seal snaps shut beneath the ice opening, curves level, and resumes patrol
    if (dodge.timer < 0.75) {
      const coastVx = (dodge.vx >= 0 ? 1 : -1) * Math.max(85, Math.abs(dodge.vx) * 0.85);
      dodge.vx += (coastVx - dodge.vx) * Math.min(1, dt * 3);
      dodge.vDepth += ((10.5 - dodge.depth) * 2.4 - dodge.vDepth) * Math.min(1, dt * 4);
      dodge.jawOpen = Math.max(0, dodge.jawOpen - dt * 2.4);
    } else {
      const patrolDir = dodge.vx >= 0 ? 1 : -1;
      dodge.vx += (patrolDir * 82 - dodge.vx) * Math.min(1, dt * 2.5);
      dodge.vDepth += ((24 - dodge.depth) * 1.6 - dodge.vDepth) * Math.min(1, dt * 3);
      dodge.jawOpen = Math.max(0, dodge.jawOpen - dt * 4);
      if (dodge.timer > 2.2) {
        dodge.mode = 'patrol';
      }
    }
    dodge.x += dodge.vx * dt;
    dodge.depth = Math.max(9.5, Math.min(44, dodge.depth + dodge.vDepth * dt));
  }

  const speedMag = Math.hypot(dodge.vx, dodge.vDepth * pxPerMeter);
  if (speedMag > 6) {
    dodge.angle = Math.atan2(dodge.vDepth * pxPerMeter, dodge.vx);
  }
}

function updateAscending(
  s: SimulationState,
  dt: number,
  centerX: number,
  pxPerMeter: number,
  runtime: SimRuntime,
  events: SimEvent[],
  rng: () => number
): void {
  const w = s.whale;
  const spec = getDiverSpec(s.diver);
  const isWhaleSleep = s.isSleepDive && s.diver === 'whale';
  const isPenguinSleep = s.isSleepDive && s.diver === 'penguin';
  const isCalmSleep = s.isSleepDive && spec.calmSleepStart;
  const isDeep = !s.isSleepDive && spec.isDeepBout(s.targetDepth);
  if (s.diver === 'leatherback') {
    w.tracheaFlatten = Math.min(1, w.depth / 80);
    w.gulpProgress = Math.max(0, (w.gulpProgress ?? 0) - dt * 0.72);
  }
  const baseAscentRate = s.isSleepDive
    ? spec.kinematics.ascentRate.sleep
    : isDeep
      ? spec.kinematics.ascentRate.deep
      : spec.kinematics.ascentRate.typical;

  if (isPenguinSleep) {
    w.depth = 0;
    w.angle += (0 - w.angle) * Math.min(1, dt * 6);
    w.x += (s.cameraX + centerX + 120 - w.x) * Math.min(1, dt * 4);
    w.penguinPose = 'stand';
    w.penguinAirLiftPx = 0;
    w.penguinEyesClosed = false;
    w.swimFreq = 1.4;
    clearActiveSpotlight(s, runtime, events, false);
    s.phase = 'SURFACING';
    s.phaseTimer = 0;
    const surfBanner = spec.story.surfacing({
      isSleepDive: true,
      sleepDepth: s.sleepDepth,
      caughtCount: 0,
      caughtNames: s.targetPreyData.name,
      maxDepthReached: 0,
    });
    events.push({
      kind: 'story',
      icon: surfBanner.icon,
      phase: surfBanner.phase,
      title: surfBanner.title,
      text: surfBanner.text,
    });
    events.push({ kind: 'narrate', cueId: getReturnCueId(s.diver, true) });
    return;
  }

  if (s.diver === 'penguin' && !s.isSleepDive && (w.microBubbleBoost ?? 0) > 0) {
    w.plumageAirCoat = Math.max(0.22, (w.plumageAirCoat ?? 1) - dt * 0.55);
    if (rng() < 0.78) {
      emitBubbles(s, w.x - 28, w.depth + 2, 2, rng);
    }
  }

  const boostMult = s.diver === 'penguin' && (w.microBubbleBoost ?? 0) > 0 ? 1.85 : 1.0;
  const ascentRate = baseAscentRate * boostMult;
  w.depth = Math.max(0, w.depth - ascentRate * dt);
  if (s.diver === 'bluefin_tuna') {
    w.x += 125 * dt;
    s.cameraX = Math.max(0, w.x - centerX);
  } else {
    const targetAscentX =
      s.diver === 'penguin'
        ? s.cameraX + centerX
        : s.cameraX + centerX + Math.sin(s.time * 0.8) * (s.isSleepDive ? 18 : 50);
    w.x += (targetAscentX - w.x) * Math.min(1, dt * (s.diver === 'penguin' ? 3.4 : 1.8));
  }

  if (isWhaleSleep) {
    const climbFrac = Math.min(1, Math.max(0, 1 - (w.depth - 2) / Math.max(1, s.sleepDepth - 2)));
    const targetAngle = -1.48 * (1 - climbFrac) - 0.14 * climbFrac;
    w.angle += (targetAngle - w.angle) * Math.min(1, dt * 4);
    w.swimFreq = 2.4;
  } else if (s.diver === 'bluefin_tuna') {
    w.angle += ((s.isSleepDive ? -0.18 : -0.46) - w.angle) * Math.min(1, dt * 3);
    w.swimFreq = spec.kinematics.ascentSwimFreq;
    w.finLockProgress = Math.max(0, (w.finLockProgress ?? 0) - dt * 1.4);
    w.grooveFold = Math.max(0.25, (w.grooveFold ?? 0) - dt * 0.6);
    w.jawOpen = 0.22;
    const ambient = spec.computeWaterTemp?.(w.depth) ?? 18;
    w.heartTempC = ambient;
    w.muscleTempC = Math.max(ambient + 6, 22);
  } else if (s.diver === 'beaked_whale') {
    // Shallow silent diagonal ascent (C5): clicks cut off above ~760 m
    w.angle += ((s.isSleepDive ? -0.22 : -0.34) - w.angle) * Math.min(1, dt * 3);
    w.swimFreq = spec.kinematics.ascentSwimFreq;
    w.flipperTuck = 1;
    w.sonarActive = !s.isSleepDive && w.depth > 760;
    if (w.sonarActive) {
      s.sonarTimer -= dt;
      if (s.sonarTimer <= 0) {
        s.sonarTimer = 0.85;
        emitSonar(s, pxPerMeter, w, false, 0.3, events);
      }
    }
  } else {
    w.angle += (-0.95 - w.angle) * Math.min(1, dt * 3);
    w.swimFreq =
      s.diver === 'penguin' && (w.microBubbleBoost ?? 0) > 0
        ? spec.kinematics.ascentSwimFreq * 1.65
        : spec.kinematics.ascentSwimFreq;
  }

  w.spermacetiCool += (0 - w.spermacetiCool) * Math.min(1, dt * 1.4);
  s.sonarLabel =
    s.diver === 'bluefin_tuna'
      ? s.isSleepDive
        ? 'Steady Ram-Cruise'
        : w.depth < 200
          ? 'Heart Rewarming!'
          : 'Bounce-Dive Ascent'
      : s.diver === 'beaked_whale'
      ? w.sonarActive
        ? 'Echolocation'
        : 'Radio Silence'
      : s.diver === 'penguin' && (w.microBubbleBoost ?? 0) > 0
        ? '2× Micro-Bubble Boost! 🫧'
        : spec.kinematics.initialState.defaultSonarLabel;

  const targetBpm = spec.computeTargetBpm(w.depth);
  w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2.5);
  w.oxygen = Math.max(12, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, s.diver, false, false));

  if (!s.isSleepDive && s.diver !== 'penguin' && s.diver !== 'bluefin_tuna' && w.depth <= 55 && w.depth >= 22 && !s.triggeredMilestones.has('boyle_ascent_release')) {
    s.triggeredMilestones.add('boyle_ascent_release');
    emitBubbles(s, w.x + spec.noseOffsetPx * 0.55, w.depth, 5, rng);
    triggerPhenomenonSpotlight(s, runtime, events, {
      id: 'boyle_bubbles',
      badgeText: "Boyle's Law Expansion 🫧",
      accent: '#7dd3fc',
      radiusPx: 64,
      anchor: { kind: 'hero_part', part: 'head' },
      priority: 'high',
      category: 'behavior',
      storyIcon: '🫧',
      storyPhase: 'GAS PHYSICS • BOYLE’S LAW',
      storyTitle: 'Rising Bubbles Swell Under Lower Pressure!',
      storyText:
        'As trapped air vents on ascent, each bubble physically expands toward the surface because gas volume grows inversely with water pressure (P × V = constant).',
    });
  }

  if (!s.isSleepDive && w.depth <= 160 && !s.triggeredMilestones.has('ascent_light')) {
    s.triggeredMilestones.add('ascent_light');
    const lightBanner = spec.story.ascentLight;
    events.push({
      kind: 'story',
      icon: lightBanner.icon,
      phase: lightBanner.phase,
      title: lightBanner.title,
      text: lightBanner.text,
    });
  }

  if (w.depth <= (s.diver === 'bluefin_tuna' ? 15 : 2)) {
    clearActiveSpotlight(s, runtime, events, false);
    s.phase = 'SURFACING';
    s.phaseTimer = 0;
    w.spermacetiCool = 0;
    if (!isCalmSleep && s.diver !== 'bluefin_tuna') {
      emitSplash(s, pxPerMeter, w.x, 0, spec.exhalesBeforeDive ? 18 : 28, rng);
      events.push({
        kind: 'sound',
        sound: s.diver === 'leatherback' ? 'leatherback_surface_splash' : 'splash',
      });
    }
    if (s.diver === 'bluefin_tuna') {
      addPopup(s, w.x - 40, w.depth - 20, s.isSleepDive ? 'Steady Ram-Cruise' : 'Heart Rewarmed (Kuroshio)', '#5bf5c8');
    } else if (s.diver === 'penguin') {
      addPopup(s, w.x + 30, -24, 'ROCKET +2 m LAUNCH! 🚀', '#38e8ff');
    } else if (spec.exhalesBeforeDive) {
      emitSealBreath(s, pxPerMeter, w, events, rng);
      addPopup(
        s,
        w.x + 70,
        -14,
        s.isSleepDive ? 'Calm Surface Breath! 💨' : 'BIG RECOVERY BREATH! 💨',
        '#5bf5c8'
      );
    } else if (s.diver === 'leatherback') {
      emitBubbles(s, w.x + 60, 0.5, 5, rng);
      addPopup(s, w.x + 70, -14, s.isSleepDive ? 'Resting drift complete' : 'Surfacing for Air', '#5bf5c8');
    } else {
      emitSpout(s, pxPerMeter, w, events, rng);
      addPopup(
        s,
        w.x + 70,
        -14,
        s.isSleepDive ? 'Calm Surface Breath! 💨' : 'BIG RECOVERY BREATH! 💨',
        '#5bf5c8'
      );
    }
    const caughtNames =
      s.caughtPreyThisTrip.length > 0
        ? s.caughtPreyThisTrip.map((item) => item.name).join(', ')
        : s.targetPreyData.name;
    const surfBanner = spec.story.surfacing({
      isSleepDive: s.isSleepDive,
      sleepDepth: s.sleepDepth,
      caughtCount: s.caughtPreyThisTrip.length,
      caughtNames,
      maxDepthReached: s.maxDepthReached,
    });
    events.push({
      kind: 'story',
      icon: surfBanner.icon,
      phase: surfBanner.phase,
      title: surfBanner.title,
      text: surfBanner.text,
    });
    if (s.diver !== 'bluefin_tuna' && !((s.diver === 'leatherback' || s.diver === 'beaked_whale') && !s.isSleepDive)) {
      events.push({ kind: 'narrate', cueId: getReturnCueId(s.diver, s.isSleepDive) });
    }
  }
}

function updateSurfacing(
  s: SimulationState,
  dt: number,
  centerX: number,
  pxPerMeter: number,
  events: SimEvent[],
  rng: () => number
): void {
  const w = s.whale;
  const spec = getDiverSpec(s.diver);

  if (s.diver === 'penguin') {
    const holeX = s.cameraX + centerX;
    if (s.isSleepDive) {
      w.depth = 0;
      w.angle += (0 - w.angle) * Math.min(1, dt * 5);
      w.x += (holeX + 120 - w.x) * Math.min(1, dt * 4);
      w.penguinPose = 'stand';
      w.penguinAirLiftPx = 0;
      w.penguinEyesClosed = false;
      w.swimFreq = 2.0;
      w.oxygen = Math.min(100, w.oxygen + dt * 10);
      w.bpm += (spec.surfaceBpm - w.bpm) * Math.min(1, dt * 3);
      if (s.phaseTimer >= 2.2) {
        s.phase = 'COMPLETE';
        events.push({ kind: 'experience_complete' });
      }
      return;
    }

    const dur = 4.4;
    w.oxygen = Math.min(100, w.oxygen + dt * 24);
    w.bpm += (spec.surfaceBpm - w.bpm) * Math.min(1, dt * 3);

    if (s.phaseTimer < 1.55) {
      const u = s.phaseTimer / 1.55;
      w.depth = Math.max(0, w.depth * (1 - Math.min(1, dt * 6)));
      w.penguinPose = 'swim';
      w.penguinAirLiftPx = Math.sin(u * Math.PI) * 148;
      const targetX = holeX + u * 118;
      w.x += (targetX - w.x) * Math.min(1, dt * 9);
      w.angle = -1.25 * (1 - u) + 0.22 * u;
      w.swimFreq = 12;
      w.microBubbleBoost = Math.max(0, 1 - u * 1.05);
      if (u < 0.6 && rng() < 0.55) {
        emitSplash(s, pxPerMeter, w.x - 28, Math.max(0, w.depth), 2, rng);
      }
    } else if (s.phaseTimer < 3.05) {
      const u = (s.phaseTimer - 1.55) / 1.5;
      w.depth = 0;
      w.penguinPose = 'slide';
      w.penguinAirLiftPx = 0;
      w.angle = 0;
      const targetX = holeX + 118 + u * 87;
      w.x += (targetX - w.x) * Math.min(1, dt * 9);
      w.swimFreq = 3.2;
      w.microBubbleBoost = 0;
      if (rng() < 0.48) {
        emitSplash(s, pxPerMeter, w.x - 36, 0, 2, rng);
      }
    } else {
      w.depth = 0;
      w.penguinPose = 'stand';
      w.penguinAirLiftPx = 0;
      w.angle = 0;
      w.x += (holeX + 205 - w.x) * Math.min(1, dt * 6);
      w.swimFreq = 6.5;
      w.microBubbleBoost = 0;
      w.plumageAirCoat = Math.min(1, (w.plumageAirCoat ?? 0.3) + dt * 0.45);
    }

    if (s.phaseTimer >= dur) {
      s.secondRecoverySpout = false;
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  const dur = s.isSleepDive ? 2.6 : 3.8;
  const secondSpoutAt = s.isSleepDive ? 1.1 : 1.8;
  if (s.diver === 'bluefin_tuna') {
    w.depth += (15.0 - w.depth) * Math.min(1, dt * 3.0);
    w.x += 130 * dt;
    s.cameraX = Math.max(0, w.x - centerX);
    w.angle += (0 - w.angle) * Math.min(1, dt * 3.5);
    w.oxygen = Math.min(100, w.oxygen + dt * 26);
    w.bpm += (spec.surfaceBpm - w.bpm) * Math.min(1, dt * 3);
    w.swimFreq = s.isSleepDive ? 1.8 : 2.6;
  } else {
    w.depth += (1.2 - w.depth) * Math.min(1, dt * 4);
    w.angle += (0 - w.angle) * Math.min(1, dt * 3.5);
    w.oxygen = Math.min(100, w.oxygen + dt * 26);
    w.bpm += (spec.surfaceBpm - w.bpm) * Math.min(1, dt * 3);
    w.swimFreq = s.isSleepDive ? 1.6 : 2.4;

    if (w.depth > 2.2 && rng() < 0.28) {
      emitBubbles(s, w.x + spec.noseOffsetPx * 0.55, w.depth, 2, rng);
    }

    if (s.phaseTimer > secondSpoutAt && !s.secondRecoverySpout) {
      s.secondRecoverySpout = true;
      if (spec.exhalesBeforeDive) {
        emitSealBreath(s, pxPerMeter, w, events, rng);
      } else if (s.diver === 'leatherback') {
        emitBubbles(s, w.x + 60, 0.5, 5, rng);
        addPopup(s, w.x + 70, -14, s.isSleepDive ? 'Resting drift complete' : 'Surfacing for Air', '#5bf5c8');
      } else {
        emitSpout(s, pxPerMeter, w, events, rng);
      }
    }
  }

  if (s.phaseTimer >= dur) {
    s.secondRecoverySpout = false;
    s.phase = 'COMPLETE';
    events.push({ kind: 'experience_complete' });
  }
}

function updateEffects(s: SimulationState, dt: number, pxPerMeter: number): void {
  for (let i = s.sonarWaves.length - 1; i >= 0; i--) {
    const wave = s.sonarWaves[i]!;
    wave.radius += wave.speed * dt;
    if (wave.radius >= wave.maxRadius) {
      s.sonarWaves.splice(i, 1);
    }
  }

  for (let i = s.particles.length - 1; i >= 0; i--) {
    const p = s.particles[i]!;
    p.life -= dt;
    p.x += p.vx * dt;
    p.depth += p.vDepth * dt;
    if (p.gravity) {
      p.vDepth += (p.gravity / pxPerMeter) * dt;
    }
    if (p.boyleSurfaceRadius !== undefined) {
      if (p.depth <= 0.1) {
        s.particles.splice(i, 1);
        continue;
      }
      p.r = computeBoyleBubbleRadius(p.boyleSurfaceRadius, p.depth);
    }
    if (p.life <= 0) {
      s.particles.splice(i, 1);
    }
  }

  for (let i = s.popups.length - 1; i >= 0; i--) {
    const pop = s.popups[i]!;
    pop.life -= dt;
    pop.depth -= 5.5 * dt;
    if (pop.life <= 0) {
      s.popups.splice(i, 1);
    }
  }
}

function updateWildlife(
  s: SimulationState,
  dt: number,
  env: SimEnv,
  runtime: SimRuntime,
  events: SimEvent[],
  rng: () => number
): void {
  const w = s.whale;
  const avoidanceCtx = {
    dt,
    pxPerMeter: env.pxPerMeter,
    diver: s.diver,
    whale: w,
    prey: s.prey,
    seafloorDepth: s.seafloorDepth,
    bathymetry: s.episode ? null : s.bathymetry,
    cameraX: s.cameraX,
    viewportWidth: env.viewportWidth,
    heroVx: runtime.heroVx,
    heroVDepth: runtime.heroVDepth,
    episodeHazard: s.episode ? getEpisodeHazard(s.episode) : null,
  };

  applyMarineCollisionAvoidance(s.creatures, avoidanceCtx);

  for (const c of s.creatures) {
    if (c.flashTimer > 0) c.flashTimer = Math.max(0, c.flashTimer - dt * 1.4);
    if (c.alarmTimer && c.alarmTimer > 0) c.alarmTimer = Math.max(0, c.alarmTimer - dt);
    if (c.codaGlow && c.codaGlow > 0) c.codaGlow = Math.max(0, c.codaGlow - dt * 2.4);

    const k = c.data.kind;
    const dyMeters = Math.abs(c.depth - w.depth);
    const dxPx = Math.abs(c.x - w.x);
    const maxDy = k === 'sperm_whale' ? 38 : k === 'jellyfish' || k === 'comb_jelly' ? 28 : 24;
    const maxDx = k === 'sperm_whale' ? 320 : k === 'jellyfish' || k === 'comb_jelly' ? 220 : 195;

    if (!c.interacted && dyMeters < maxDy && dxPx < maxDx) {
      c.interacted = true;
      c.flashTimer = 1.0;
      s.spottedThisTrip.add(c.data.id);
      events.push({ kind: 'discover_wildlife', wildlifeId: c.data.id });

      applyOrthogonalStartleImpulse(c, avoidanceCtx);

      if (k === 'penguin') {
        emitSparkles(s, env.pxPerMeter, c.x, c.depth, '#d8f6ff', 10, rng);
        addPopup(s, c.x, c.depth - 8, 'Penguins zip past! 🐧', '#74f2ff');
      } else if (k === 'orca') {
        if (s.diver === 'whale') {
          emitSonar(s, env.pxPerMeter, w, false, 0, events);
          addPopup(s, c.x, c.depth - 10, 'Bull whale clicks — Orca steers clear! 🐋', '#ffd166');
        } else if (s.diver === 'bluefin_tuna') {
          addPopup(s, c.x, c.depth - 10, 'Orca cruising nearby — Bluefin accelerates!', '#ffd166');
        } else {
          addPopup(s, c.x, c.depth - 10, 'DANGER! Seal dives away from Orcas! 🦭', '#fb7185');
        }
      } else if (k === 'leopard_seal') {
        addPopup(
          s,
          c.x,
          c.depth - 10,
          s.diver === 'whale' ? 'Leopard seal steers clear of giant bull! 🐆' : 'Patrolling Leopard Seal nearby! 🐆',
          '#ffd166'
        );
      } else if (k === 'crabeater_seal') {
        addPopup(s, c.x, c.depth - 8, 'Crabeater Seals hunting krill! 🦭', '#93c5fd');
      } else if (k === 'bottlenose_whale') {
        emitSonar(s, env.pxPerMeter, w, false, 0, events);
        addPopup(s, c.x, c.depth - 10, 'Fellow deep-diving Bottlenose Whale! 🐳', '#38e8ff');
      } else if (k === 'elephant_seal') {
        addPopup(s, c.x, c.depth - 10, 'Fellow deep-diver! Sleeping Seal 💤', '#a5f3fc');
      } else if (k === 'sperm_whale') {
        const pattern = getSpermWhaleCodaPattern(runtime.tripNumber + Math.round(c.depth));
        if (s.diver === 'whale') {
          pattern.beatsSec.forEach((beat, idx) => {
            runtime.pendingCodaEvents.push({ delay: beat, source: 'hero', creature: c, beatIndex: idx });
            runtime.pendingCodaEvents.push({
              delay: 1.65 + beat,
              source: 'neighbor',
              creature: c,
              beatIndex: idx,
            });
          });
          s.sonarLabel = `Clan Coda (${pattern.label})`;
        } else {
          pattern.beatsSec.forEach((beat, idx) => {
            runtime.pendingCodaEvents.push({ delay: beat, source: 'neighbor', creature: c, beatIndex: idx });
          });
        }
        if (s.episode !== null || s.triggeredMilestones.has('whale_coda')) {
          addPopup(
            s,
            c.x,
            c.depth - 12,
            s.diver === 'whale' ? `${pattern.name} Coda! ${pattern.label} 🐋` : `Sperm Whale Coda: ${pattern.label} 🐋`,
            '#fbbf24'
          );
        } else {
          triggerPhenomenonSpotlight(s, runtime, events, {
            id: 'whale_coda',
            badgeText: `${pattern.name} Coda • ${pattern.label}`,
            accent: '#fbbf24',
            radiusPx: 88,
            anchor: {
              kind: 'creature',
              creatureUid: c.uid,
              creatureId: c.data.id,
              fallbackX: c.x,
              fallbackDepth: c.depth,
            },
            priority: 'high',
            category: 'behavior',
            storyIcon: '🐋',
            storyPhase: 'ACOUSTIC CULTURE • CLAN DIALECT',
            storyTitle: `Sperm Whale Clan Exchange: ${pattern.name} (${pattern.label})!`,
            storyText:
              'Sperm whales share Morse-code-like click rhythms called codas to identify their social clan across dark ocean basins.',
          });
        }
      } else if (k === 'krill') {
        addPopup(s, c.x, c.depth - 8, 'Krill swarm (too tiny!) 🦐', '#ff9aa2');
      } else if (k === 'lanternfish') {
        emitSparkles(s, env.pxPerMeter, c.x, c.depth, '#7ef9ff', 14, rng);
        const allowLanternSpotlight = s.episode === null || s.episode.kind === 'dvm';
        if (allowLanternSpotlight) {
          triggerSpotlightOrPopup(
            s,
            runtime,
            events,
            {
              id: 'lanternfish_counter_illum',
              badgeText: 'Counter-Illumination ✨',
              accent: '#38e8ff',
              radiusPx: 72,
              anchor: {
                kind: 'creature',
                creatureUid: c.uid,
                creatureId: c.data.id,
                fallbackX: c.x,
                fallbackDepth: c.depth,
              },
              priority: s.episode === null ? 'high' : 'normal',
              storyMode: s.episode === null ? 'override' : 'chapter_sync',
              category: 'behavior',
              storyIcon: '✨',
              storyPhase: 'TWILIGHT CAMOUFLAGE • PHOTOPHORES',
              storyTitle: 'Lanternfish Erase Their Silhouette With Cyan Glow!',
              storyText:
                'Belly photophores match the exact brightness and color of faint downwelling twilight—making lanternfish nearly invisible to predators hunting from below.',
            },
            c.x,
            c.depth - 8,
            'Lanternfish flash cyan! ✨',
            '#38e8ff'
          );
        } else {
          addPopup(s, c.x, c.depth - 8, 'Lanternfish flash cyan! ✨', '#38e8ff');
        }
      } else if (k === 'icefish') {
        emitSparkles(s, env.pxPerMeter, c.x, c.depth, '#bae6fd', 12, rng);
        const allowIcefishSpotlight = s.episode === null || s.episode.kind === 'brinicle';
        if (!allowIcefishSpotlight || s.triggeredMilestones.has('icefish_clear_blood')) {
          addPopup(
            s,
            c.x,
            c.depth - 10,
            s.xrayMode
              ? 'Icefish X-Ray: 0% Hemoglobin Clear Blood! 🧊'
              : 'Antarctic Icefish — toggle X-Ray for Clear Blood! 🧊',
            '#bae6fd'
          );
        } else {
          const xrayHint = s.xrayMode
            ? 'X-Ray reveals its pale, hemoglobin-free heart pumping clear oxygen-rich plasma!'
            : 'Toggle X-Ray to peek at its clear, hemoglobin-free blood and oversized pale heart!';
          const iceBadge =
            s.episode !== null && !s.xrayMode
              ? 'Clear Blood • Press X'
              : '0% Hemoglobin • Clear Blood';
          triggerSpotlightOrPopup(
            s,
            runtime,
            events,
            {
              id: 'icefish_clear_blood',
              badgeText: iceBadge,
              accent: '#bae6fd',
              radiusPx: 68,
              anchor: {
                kind: 'creature',
                creatureUid: c.uid,
                creatureId: c.data.id,
                fallbackX: c.x,
                fallbackDepth: c.depth,
              },
              priority: s.episode === null ? 'high' : 'normal',
              storyMode: s.episode === null ? 'override' : 'chapter_sync',
              category: 'behavior',
              storyIcon: '🧊',
              storyPhase: 'EXTREME BIOLOGY • ANTARCTIC ICEFISH',
              storyTitle: 'Only Vertebrate Without Red Hemoglobin!',
              storyText: `In oxygen-saturated sub-zero Southern waters, icefish evolved clear blood without red blood cells to keep viscosity low. ${xrayHint}`,
            },
            c.x,
            c.depth - 10,
            s.xrayMode
              ? 'Icefish X-Ray: 0% Hemoglobin Clear Blood! 🧊'
              : 'Antarctic Icefish — toggle X-Ray for Clear Blood! 🧊',
            '#bae6fd'
          );
        }
      } else if (k === 'shark') {
        addPopup(
          s,
          c.x,
          c.depth - 10,
          s.diver === 'whale' ? 'Sleeper shark gives space! 🦈' : 'Seal stays alert near Sleeper Shark! 🦈',
          '#cbd5e1'
        );
      } else if (k === 'dragonfish') {
        emitSparkles(s, env.pxPerMeter, c.x, c.depth, '#fb7185', 16, rng);
        if (s.episode === null) {
          triggerSpotlightOrPopup(
            s,
            runtime,
            events,
            {
              id: 'dragonfish_sniper',
              badgeText: 'Red Sniper-Beam 🔴',
              accent: '#fb7185',
              radiusPx: 74,
              anchor: {
                kind: 'creature',
                creatureUid: c.uid,
                creatureId: c.data.id,
                fallbackX: c.x,
                fallbackDepth: c.depth,
              },
              priority: 'high',
              category: 'behavior',
              storyIcon: '🔴',
              storyPhase: 'STEALTH BIOLUMINESCENCE • DRAGONFISH',
              storyTitle: 'Far-Red Stealth Beam Invisible to Midnight Prey!',
              storyText:
                'Most deep-sea creatures only see blue light—so the Dragonfish’s rare far-red cheek photophore acts like a night-vision sniper beam only it can detect.',
            },
            c.x,
            c.depth - 10,
            'Red sniper-beam Dragonfish! 🔴',
            '#fb7185'
          );
        } else {
          addPopup(s, c.x, c.depth - 10, 'Red sniper-beam Dragonfish! 🔴', '#fb7185');
        }
      } else if (k === 'sea_spider') {
        addPopup(s, c.x, c.depth - 10, 'Giant Sea Spider on the shelf! 🕷️', '#fecdd3');
      } else if (k === 'jellyfish' || k === 'comb_jelly') {
        c.alarmTimer = 4.2;
        events.push({ kind: 'sound', sound: 'biolum_pulse' });
        emitSparkles(s, env.pxPerMeter, c.x, c.depth, '#22d3ee', 10, rng);
        emitSparkles(s, env.pxPerMeter, c.x, c.depth, '#c084fc', 8, rng);
        const allowAlarmSpotlight = s.episode === null || s.episode.kind === 'dvm';
        if (!allowAlarmSpotlight || s.triggeredMilestones.has('burglar_alarm')) {
          addPopup(
            s,
            c.x,
            c.depth - 10,
            k === 'jellyfish'
              ? 'Burglar Alarm! Spinning bioluminescent ring! 🪼'
              : 'Comb Jelly rainbow alarm wave! ✨',
            k === 'jellyfish' ? '#38e8ff' : '#e879f9'
          );
        } else {
          triggerSpotlightOrPopup(
            s,
            runtime,
            events,
            {
              id: 'burglar_alarm',
              badgeText: k === 'jellyfish' ? 'Biolum Burglar Alarm 🪼' : 'Comb Jelly Alarm Wave ✨',
              accent: '#c084fc',
              radiusPx: 74,
              anchor: {
                kind: 'creature',
                creatureUid: c.uid,
                creatureId: c.data.id,
                fallbackX: c.x,
                fallbackDepth: c.depth,
              },
              priority: s.episode === null ? 'high' : 'normal',
              storyMode: s.episode === null ? 'override' : 'chapter_sync',
              category: 'behavior',
              storyIcon: '🪼',
              storyPhase: 'DEFENSE SIGNAL • BURGLAR ALARM',
              storyTitle:
                k === 'jellyfish'
                  ? 'Crown Jellyfish Spins a Bioluminescent Alarm!'
                  : 'Comb Jelly Flashes Iridescent Warning Waves!',
              storyText:
                'When startled by a passing diver, gelatinous drifters flash bright bioluminescent light to attract bigger predators—turning the tables on attackers!',
            },
            c.x,
            c.depth - 10,
            k === 'jellyfish'
              ? 'Burglar Alarm! Spinning bioluminescent ring! 🪼'
              : 'Comb Jelly rainbow alarm wave! ✨',
            k === 'jellyfish' ? '#38e8ff' : '#e879f9'
          );
        }
      } else {
        addPopup(s, c.x, c.depth - 8, `Spotted ${c.data.name}! ${c.data.emoji}`, '#5bf5c8');
      }
    }
  }
}

function computeTargetCameraDepth(state: SimulationState): number {
  const w = state.whale;
  const ep = state.episode;
  if (!ep) return Math.max(0, w.depth);
  switch (ep.kind) {
    case 'brinicle':
      return 38;
    case 'whalefall':
      return ep.chapter === 0 ? Math.max(12, ep.carcassDepth) : ep.seafloorDepth - 38;
    case 'dvm':
      return Math.max(36, Math.min(545, ep.isolumeDepthM + 4));
    case 'bubble_net':
      return Math.max(15, Math.min(34, ep.leadWhaleDepthM * 0.45 + 15));
    case 'orca_wave_wash':
      return 0;
    case 'brine_pool':
      return ep.haloclineDepthM - 6;
    case 'barreleye_thief':
    case 'thresher_whip':
      return ep.baseDepthM;
    case 'blue_whale_gulp':
      return ep.chapter < 3 ? ep.krillDepthM - 8 : Math.max(12, ep.whaleDepthM - 10);
    case 'iguana_cold_dive':
    case 'swordfish_bullet_time':
      return 0;
    case 'gannet_plunge_dive':
      return 10;
    case 'cuttlefish_hypnosis':
      return 5;
    case 'mantis_shrimp_strike':
      return 8;
    case 'manta_ricochet':
      return 8;
    case 'electric_ray_battery':
      return 12;
    case 'hammerhead_breath_hold':
      return ep.kind === 'hammerhead_breath_hold' ? ep.depthM : 18;
    case 'sailfish_invisible_sword':
      return ep.kind === 'sailfish_invisible_sword' ? ep.depthM : 3;
    case 'octopus_long_watch':
      return 12;
    case 'larvacean_mucus_palace':
      return ep.kind === 'larvacean_mucus_palace' ? ep.depthM : 100;
    case 'humboldt_squid_double_life':
      return ep.kind === 'humboldt_squid_double_life' ? ep.depthM : 300;
    case 'coral_spawning':
      return ep.kind === 'coral_spawning' ? ep.depthM : 8;
    case 'dolphin_mud_ring':
      return ep.kind === 'dolphin_mud_ring' ? ep.depthM : 0.7;
    case 'hydrothermal':
      return Math.min(2365, Math.max(2325, w.depth + 15));
  }
}

/**
 * Deterministically seeks an episode to `targetSec` (`elapsed` seconds) by creating a fresh
 * episode trip state and stepping the pure simulation forward in fixed `0.25 s` ticks.
 */
export function seekEpisodeToSec(
  state: SimulationState,
  episodeId: RareEpisodeId,
  targetSec: number,
  env: SimEnv,
  runtime: SimRuntime,
  options: {
    xray?: boolean;
    creatures?: CreatureInstance[];
    preservedOutcome?: WaveWashOutcome | null;
    preservedSpotted?: ReadonlySet<string>;
  } = {}
): void {
  const fresh = createEpisodeTripState(episodeId, state.diver, {
    viewportWidth: env.viewportWidth,
    pxPerMeter: env.pxPerMeter,
    xrayMode: options.xray ?? state.xrayMode,
    creatures: options.creatures,
    rng: env.rng,
  });

  if (options.preservedOutcome && fresh.episode?.kind === 'orca_wave_wash') {
    fresh.episode.outcome = options.preservedOutcome;
  }

  Object.assign(state, fresh);
  if (options.preservedSpotted) {
    state.spottedThisTrip = new Set(options.preservedSpotted);
  }
  resetSimRuntime(runtime, runtime.tripNumber, env.rng);

  const STEP_DT = 0.25;
  let remaining = Math.max(0, targetSec);
  while (remaining > 1e-6) {
    const dt = Math.min(STEP_DT, remaining);
    stepSimulation(state, dt, env, runtime);
    remaining -= dt;
  }

  state.popups = [];
  state.activeSpotlight = null;
  runtime.pendingSpotlight = null;
  runtime.spotlightCooldownSec = 0;
  state.phase = 'DESCENDING';
  if (state.episode) {
    state.episode.completed = false;
  }
  state.cameraDepth = computeTargetCameraDepth(state);
}

/**
 * Deterministically seeks an active Rare Ocean Episode to the start of `chapterIndex` (`0`..`3`)
 * by re-seeding from `0 s` and stepping the pure simulation forward in fixed `0.25 s` ticks.
 */
export function seekEpisodeToChapter(
  state: SimulationState,
  chapterIndex: 0 | 1 | 2 | 3,
  env: SimEnv,
  runtime: SimRuntime,
  options: {
    creatures?: CreatureInstance[];
  } = {}
): SimEvent[] {
  const prevEp = state.episode;
  if (!prevEp) return [];

  const episodeId = prevEp.kind;
  const preservedOutcome = prevEp.kind === 'orca_wave_wash' ? prevEp.outcome : null;
  const preservedSpotted = new Set(state.spottedThisTrip);
  const targetSec = getEpisodeChapterStartSec(episodeId, chapterIndex);

  seekEpisodeToSec(state, episodeId, targetSec, env, runtime, {
    xray: state.xrayMode,
    creatures: options.creatures,
    preservedOutcome,
    preservedSpotted,
  });

  if (state.episode) {
    state.episode.chapter = chapterIndex;
    state.episode.lastChapterAnnounced = -1;
  }

  for (const beat of EPISODE_SPOTLIGHT_BEATS) {
    if (beat.episode === episodeId && beat.chapter >= chapterIndex) {
      state.triggeredMilestones.delete(beat.featureKey);
    }
  }

  return [
    { kind: 'announce_episode_chapter', chapter: chapterIndex },
    { kind: 'sync_mission_hud' },
  ];
}

/**
 * Maps a Hero Diver `DivePhase` to its 0-based 4-step Story Card progress index:
 * `0` (`Surface`), `1` (`Descent`), `2` (`Hunt` / `Sleep`), `3` (`Ascent`).
 */
export function getDiverPhaseStepIndex(phase: DivePhase): 0 | 1 | 2 | 3 {
  switch (phase) {
    case 'IDLE':
    case 'BREACHING':
    case 'BREATHING':
    case 'FLUKING':
      return 0;
    case 'DESCENDING':
      return 1;
    case 'FORAGING':
    case 'HUNTING':
    case 'REPOSITIONING':
    case 'SLEEPING':
      return 2;
    case 'ASCENDING':
    case 'SURFACING':
    case 'COMPLETE':
      return 3;
  }
}

function getFirstDescentMilestoneCue(diver: DiverSpecies): NarrationCueId {
  const cues = getDiverSpec(diver).narration.milestoneCues;
  const depths = Object.keys(cues)
    .map(Number)
    .sort((a, b) => a - b);
  const firstDepth = depths[0];
  return firstDepth !== undefined ? cues[firstDepth]! : getDiverSpec(diver).narration.launchCue;
}

function hasReachedTargetStep(s: SimulationState, stepIndex: 0 | 1 | 2 | 3): boolean {
  if (stepIndex === 0) return true;
  if (stepIndex === 1) return s.phase === 'DESCENDING';
  if (stepIndex === 2) return s.isSleepDive ? s.phase === 'SLEEPING' : s.phase === 'HUNTING';
  return s.phase === 'ASCENDING';
}

/**
 * Deterministically seeks an active Hero Diver foraging or sleep dive to the start of
 * `stepIndex` (`0`..`3`: Surface / Descent / Hunt|Sleep / Ascent) while preserving the
 * current trip's planned prey stops, dive mode, X-Ray toggle, and discovered set.
 */
export function seekDiverToStep(
  state: SimulationState,
  stepIndex: 0 | 1 | 2 | 3,
  env: SimEnv,
  runtime: SimRuntime,
  options: {
    creatures?: CreatureInstance[];
  } = {}
): SimEvent[] {
  if (state.episode) return [];

  const spec = getDiverSpec(state.diver);
  const preservedSpotted = new Set(state.spottedThisTrip);
  const preservedPlan = {
    preyData: state.targetPreyData,
    depth: state.foragingStops[0]?.depth ?? state.targetDepth,
    stops: state.foragingStops.map((stop) => ({ ...stop })),
    isSleepDive: state.isSleepDive,
    sleepDepth: state.sleepDepth,
  };

  const fresh = createDiveTripState(state.diver, state.isSleepDive ? 'sleep' : 'typical', {
    viewportWidth: env.viewportWidth,
    pxPerMeter: env.pxPerMeter,
    tripPlan: preservedPlan,
    creatures: options.creatures,
    xrayMode: state.xrayMode,
  });

  Object.assign(state, fresh);
  state.spottedThisTrip = preservedSpotted;
  resetSimRuntime(runtime, runtime.tripNumber, env.rng);

  const launchBanner =
    state.isSleepDive && spec.story.calmSleepLaunch ? spec.story.calmSleepLaunch : spec.story.launch;
  let latestStory: SimEvent = {
    kind: 'story',
    icon: launchBanner.icon,
    phase: launchBanner.phase,
    title: launchBanner.title,
    text: launchBanner.text,
  };

  if (stepIndex > 0) {
    const STEP_DT = 0.2;
    const MAX_TICKS = 2000;
    for (let tick = 0; tick < MAX_TICKS; tick++) {
      if (hasReachedTargetStep(state, stepIndex)) break;
      const stepEvents = stepSimulation(state, STEP_DT, env, runtime);
      for (const ev of stepEvents) {
        if (
          ev.kind === 'story' &&
          !ev.spotlightAccent &&
          !(ev.temporaryDurationSec && ev.temporaryDurationSec > 0)
        ) {
          latestStory = ev;
        }
      }
      if (hasReachedTargetStep(state, stepIndex)) break;
    }
  }

  state.popups = [];
  state.activeSpotlight = null;
  runtime.pendingSpotlight = null;
  runtime.spotlightCooldownSec = 0;
  state.cameraDepth = Math.max(0, state.whale.depth);

  const targetCueId: NarrationCueId =
    stepIndex === 0
      ? spec.narration.launchCue
      : stepIndex === 1
        ? getFirstDescentMilestoneCue(state.diver)
        : stepIndex === 2
          ? state.isSleepDive
            ? spec.narration.sleepCue
            : getHuntCueId(state.diver, state.targetPreyData.id, state.targetPreyData.habitat)
          : getReturnCueId(state.diver, state.isSleepDive);

  return [
    latestStory,
    { kind: 'narrate', cueId: targetCueId },
    { kind: 'sync_mission_hud' },
  ];
}

/**
 * Advances `state` by `dt` simulated seconds and returns ordered `SimEvent[]` side-effects
 * (narration cues, story banners, audio triggers, species discoveries, and completion signals).
 */
export function stepSimulation(
  state: SimulationState,
  dt: number,
  env: SimEnv,
  runtime: SimRuntime
): SimEvent[] {
  const events: SimEvent[] = [];
  const rng = env.rng ?? Math.random;
  const w = state.whale;
  state.time += dt;
  state.phaseTimer += dt;

  w.heartPhase = (w.heartPhase || 0) + dt * (w.bpm / 60) * Math.PI * 2;
  w.sonarFlash = Math.max(0, (w.sonarFlash || 0) - dt * 5.5);
  w.trillGlow = Math.max(0, (w.trillGlow || 0) - dt * 2.2);
  if (state.phase !== 'SLEEPING' && w.swimFreq > 0) {
    w.swimPhase = (w.swimPhase ?? 0) + dt * w.swimFreq;
  }

  const spec = getDiverSpec(state.diver);
  const exhaled =
    spec.exhalesBeforeDive &&
    !['IDLE', 'BREACHING'].includes(state.phase) &&
    !(state.phase === 'BREATHING' && state.phaseTimer < spec.breathExhaleCutoffSec) &&
    state.phase !== 'SURFACING';
  const targetLungVol = spec.computeLungVolume(w.depth, exhaled);
  w.lungVolume += (targetLungVol - w.lungVolume) * Math.min(1, dt * 4);

  if (state.diver === 'narwhal') {
    const baseSense = computeNarwhalTuskSensitivity(w.depth);
    const curPulse = w.tuskPulse ?? baseSense;
    w.tuskPulse =
      curPulse > baseSense
        ? Math.max(baseSense, curPulse - dt * 1.8)
        : curPulse + (baseSense - curPulse) * Math.min(1, dt * 2.4);
  } else if (state.diver === 'weddell') {
    const targetSpleen = computeWeddellSpleenContraction(w.depth);
    w.spleenContraction =
      (w.spleenContraction ?? 0) + (targetSpleen - (w.spleenContraction ?? 0)) * Math.min(1, dt * 1.8);
  } else if (state.diver === 'seal') {
    const targetVaso = computeSealVasoconstriction(w.depth);
    w.vasoconstriction += (targetVaso - w.vasoconstriction) * Math.min(1, dt * 2.4);
  } else if (state.diver === 'leatherback') {
    w.tracheaFlatten = Math.min(1, w.depth / 80);
    if ((w.gulpProgress ?? 0) > 0) {
      w.gulpProgress = Math.max(0, (w.gulpProgress ?? 0) - dt * 0.72);
    }
    if (
      ['DESCENDING', 'FORAGING', 'HUNTING', 'REPOSITIONING', 'ASCENDING'].includes(state.phase) &&
      (w.glideFactor ?? 0) < 0.5
    ) {
      state.sonarTimer -= dt;
      if (state.sonarTimer <= 0) {
        state.sonarTimer = 3.6;
        events.push({ kind: 'sound', sound: 'leatherback_flipper_stroke' });
      }
    }
  } else if (state.diver === 'beaked_whale') {
    if ((w.suctionProgress ?? 0) > 0 && state.phase !== 'HUNTING') {
      w.suctionProgress = Math.max(0, (w.suctionProgress ?? 0) - dt * 0.85);
    }
    if (state.phase === 'BREATHING') {
      w.flipperTuck =
        state.breathCount >= 2
          ? Math.min(1, (w.flipperTuck ?? 0) + dt * 2.2)
          : Math.max(0, (w.flipperTuck ?? 0) - dt * 1.5);
      w.sonarActive = false;
    } else if (state.phase === 'SURFACING' || state.phase === 'COMPLETE' || state.phase === 'IDLE') {
      w.flipperTuck = Math.max(0, (w.flipperTuck ?? 0) - dt * 1.5);
      w.sonarActive = false;
    }
  } else if (state.diver === 'bluefin_tuna') {
    if ((w.finLockProgress ?? 0) > 0 && state.phase !== 'HUNTING') {
      w.finLockProgress = Math.max(0, (w.finLockProgress ?? 0) - dt * 1.2);
    }
    if (state.phase === 'SURFACING' || state.phase === 'COMPLETE' || state.phase === 'IDLE') {
      w.grooveFold = Math.max(0, (w.grooveFold ?? 0) - dt * 1.2);
      w.jawOpen = 0.22;
    }
  }

  if (state.phase === 'IDLE') {
    clearActiveSpotlight(state, runtime, events, false);
    if (state.diver === 'bluefin_tuna') {
      w.x += 120 * dt;
      state.cameraX = Math.max(0, w.x - env.viewportWidth * 0.5);
      w.depth += (18 + Math.sin(state.time * 1.1) * 1.5 - w.depth) * Math.min(1, dt * 2.5);
      w.angle = Math.cos(state.time * 1.1) * 0.04;
      w.swimFreq = 2.4;
      state.cameraDepth = 0;
      runtime.heroVx = 120;
      runtime.heroVDepth = 0;
      return events;
    }
    w.x = env.viewportWidth * 0.5 + Math.sin(state.time * 0.5) * 30;
    w.depth = 3 + Math.sin(state.time * 1.4) * 1.8;
    w.angle = Math.cos(state.time * 1.4) * 0.05;
    state.cameraDepth = 0;
    runtime.heroVx = 0;
    runtime.heroVDepth = 0;
    return events;
  }

  if (state.episode && state.phase !== 'COMPLETE') {
    state.diveElapsedMinutes += dt * 0.85;
  } else if (['DESCENDING', 'FORAGING', 'HUNTING', 'REPOSITIONING', 'ASCENDING'].includes(state.phase)) {
    state.diveElapsedMinutes += dt * spec.kinematics.elapsedMinutesRate.active;
  } else if (state.phase === 'SLEEPING') {
    state.diveElapsedMinutes += dt * spec.kinematics.elapsedMinutesRate.sleep;
  }
  state.maxDepthReached = Math.max(state.maxDepthReached, Math.round(w.depth));

  if (state.phase !== 'COMPLETE') {
    runtime.traceSampleTimer += dt;
    if (runtime.traceSampleTimer >= 0.35) {
      runtime.traceSampleTimer = 0;
      // Downsample older trace points 2:1 to bound sparkline SVG vertices during multi-minute dives.
      if (state.diveTraceDepths.length >= 240) {
        const decimated: number[] = [];
        for (let i = 0; i < state.diveTraceDepths.length; i += 2) {
          decimated.push(state.diveTraceDepths[i]!);
        }
        state.diveTraceDepths = decimated;
      }
      state.diveTraceDepths.push(Math.max(0, Math.round(w.depth)));
    }
  }

  const centerX = env.viewportWidth * 0.5;
  const prevWhaleX = w.x;
  const prevWhaleDepth = w.depth;

  if (!state.episode && state.bathymetry && state.bathymetry.length > 0) {
    const localBaseFloor = computeBathymetryBaseDepthAtX(
      state.bathymetry,
      OPEN_OCEAN_TRENCH_DEPTH,
      w.x
    );
    state.seafloorDepth = localBaseFloor < OPEN_OCEAN_TRENCH_DEPTH - 50 ? localBaseFloor : null;
  }

  if (state.episode && state.phase !== 'COMPLETE') {
    if (state.activeSpotlight && state.activeSpotlight.storyMode !== 'chapter_sync') {
      clearActiveSpotlight(state, runtime, events, false);
    }
    updateEpisode(state, dt, env.pxPerMeter, runtime, events, rng);
  } else if (state.phase === 'BREACHING') {
    updateBreaching(state, centerX, env.pxPerMeter, events, rng);
  } else if (state.phase === 'BREATHING') {
    updateBreathing(state, dt, centerX, env.pxPerMeter, runtime, events, rng);
  } else if (state.phase === 'FLUKING') {
    updateFluking(state, centerX, env.pxPerMeter, events, rng);
  } else if (state.phase === 'DESCENDING') {
    updateDescending(state, dt, centerX, env.pxPerMeter, runtime, events, rng);
  } else if (state.phase === 'FORAGING') {
    updateForaging(state, dt, centerX, env.viewportWidth, env.pxPerMeter, events, rng);
  } else if (state.phase === 'SLEEPING') {
    updateSleeping(state, dt, centerX, runtime, events, rng);
  } else if (state.phase === 'HUNTING') {
    updateHunting(state, dt, centerX, env.pxPerMeter, runtime, events, rng);
  } else if (state.phase === 'REPOSITIONING') {
    updateRepositioning(state, dt, centerX, env.pxPerMeter, runtime, events);
  } else if (state.phase === 'ASCENDING') {
    updateAscending(state, dt, centerX, env.pxPerMeter, runtime, events, rng);
  } else if (state.phase === 'SURFACING') {
    clearActiveSpotlight(state, runtime, events, false);
    updateSurfacing(state, dt, centerX, env.pxPerMeter, events, rng);
  } else if (state.phase === 'COMPLETE') {
    clearActiveSpotlight(state, runtime, events, false);
    if (state.diver === 'bluefin_tuna') {
      w.x += 125 * dt;
      state.cameraX = Math.max(0, w.x - centerX);
      w.depth += (15 + Math.sin(state.time * 1.0) * 1.5 - w.depth) * Math.min(1, dt * 2.2);
      w.angle = Math.cos(state.time * 1.0) * 0.04;
      w.swimFreq = 2.4;
    }
  }

  if (state.episode) {
    stepEpisodeIncidentalSounds(state, runtime, events, rng);
  }

  if (state.diver === 'penguin' && state.episode === null) {
    updatePenguinLeopardSeal(state, dt, centerX, env.pxPerMeter, runtime, events, rng);
  }

  checkTelemetrySpotlights(state, runtime, prevWhaleDepth, events);

  if (state.episode !== null || (state.phase !== 'DESCENDING' && state.phase !== 'REPOSITIONING')) {
    const nextGlide = Math.max(0, (w.glideFactor ?? 0) - dt * 3.2);
    w.glideFactor = nextGlide < 0.008 ? 0 : nextGlide;
    w.flukeEffortPct = state.phase === 'SLEEPING' && state.diver !== 'bluefin_tuna' ? 0 : Math.round((1 - w.glideFactor) * 100);
  }

  if (
    state.episode === null &&
    (state.phase === 'DESCENDING' ||
      state.phase === 'FORAGING' ||
      state.phase === 'HUNTING' ||
      state.phase === 'REPOSITIONING' ||
      state.phase === 'ASCENDING')
  ) {
    const wakeIntensity = computeBiolumWakeIntensity(
      w.depth,
      w.swimFreq,
      w.glideFactor ?? 0,
      state.isSleepDive
    );
    if (wakeIntensity > 0.12) {
      runtime.wakeSpawnTimer -= dt;
      if (runtime.wakeSpawnTimer <= 0) {
        runtime.wakeSpawnTimer = Math.max(0.04, 0.085 - wakeIntensity * 0.04);
        emitBiolumWake(state, env.pxPerMeter, wakeIntensity, rng);
        if (
          !state.triggeredMilestones.has('biolum_wake') &&
          (state.phase === 'FORAGING' || state.phase === 'ASCENDING')
        ) {
          triggerPhenomenonSpotlight(state, runtime, events, {
            id: 'biolum_wake',
            badgeText: 'Bioluminescent Wake ✨',
            accent: '#38e8ff',
            radiusPx: 72,
            anchor: { kind: 'hero_part', part: 'tail' },
            priority: 'normal',
            category: 'behavior',
            storyIcon: '🦠',
            storyPhase: 'PLANKTON SPOTLIGHT • LIQUID LIGHT',
            storyTitle: 'Deep-Sea Plankton Light Up!',
            storyText:
              state.diver === 'bluefin_tuna'
                ? 'Below 180 m, sweeping tail strokes can spark faint flashes of bioluminescent plankton in the dark.'
                : `Below 180 m, beating ${getDiverSpec(state.diver).stroke.limbs} can spark faint flashes of bioluminescent plankton in the dark.`,
          });
        }
      }
    }
  }

  if (dt > 0.0001) {
    const rawVx = Math.max(-400, Math.min(400, (w.x - prevWhaleX) / dt));
    const rawVDepth = Math.max(-160, Math.min(160, (w.depth - prevWhaleDepth) / dt));
    const velLerp = Math.min(1, dt * 10);
    runtime.heroVx += (rawVx - runtime.heroVx) * velLerp;
    runtime.heroVDepth += (rawVDepth - runtime.heroVDepth) * velLerp;
  }

  const targetCam = computeTargetCameraDepth(state);
  state.cameraDepth += (targetCam - state.cameraDepth) * Math.min(1, dt * 4.5);

  updateWildlife(state, dt, env, runtime, events, rng);
  tickCodaEvents(state, dt, env.pxPerMeter, runtime, events);
  updateEffects(state, dt, env.pxPerMeter);

  return events;
}
