/**
 * @fileoverview Pure, DOM-free dive and Rare Ocean Episode simulation engine for Living Ocean Atlas.
 * Steps `SimulationState` forward by `dt` seconds and emits typed `SimEvent[]` side-effects
 * (story banners, narration cues, Web Audio triggers, species discoveries, and completion)
 * so both the browser app and headless Node trajectory tests execute the exact same state machine.
 */

import {
  OPEN_OCEAN_TRENCH_DEPTH,
  computeBathymetryBaseDepthAtX,
  computeBiolumWakeIntensity,
  computeNarwhalTuskSensitivity,
  computeSealVasoconstriction,
  computeWeddellSpleenContraction,
} from './data.js';
import { getDiverSpec } from './divers.js';
import { getEpisodeChapterStartSec } from './episodes.js';
import { getHuntCueId, getReturnCueId } from './narrator.js';
import { stepEpisodeIncidentalSounds } from './soundscape.js';
import type {
  CreatureInstance,
  DivePhase,
  DiverSpecies,
  NarrationCueId,
  RareEpisodeId,
  SimulationState,
  WaveWashOutcome,
} from './types.js';
import {
  type SimEnv,
  type SimEvent,
  type SimRuntime,
  clearActiveSpotlight,
  resetSimRuntime,
  triggerPhenomenonSpotlight,
} from './sim/runtime.js';
import { createDiveTripState, createEpisodeTripState } from './sim/tripState.js';
import { emitBiolumWake, tickCodaEvents } from './sim/effects.js';
import { EPISODE_SPOTLIGHT_BEATS } from './sim/episodeSpotlights.js';
import { updateEpisode } from './sim/episodeUpdate.js';
import {
  updateAscending,
  updateBreaching,
  updateBreathing,
  updateFluking,
  updateSurfacing,
} from './sim/heroSurface.js';
import { checkTelemetrySpotlights, updateDescending } from './sim/heroDescent.js';
import {
  updateForaging,
  updateHunting,
  updatePenguinLeopardSeal,
  updateRepositioning,
  updateSleeping,
} from './sim/heroForaging.js';
import { updateEffects, updateWildlife } from './sim/wildlife.js';

export {
  PHYSIOLOGY_SPOTLIGHT_IDS,
  addPopup,
  createSimRuntime,
  emitSparkles,
  resetSimRuntime,
  selectTripPhysiologySpotlights,
  stepSpotlight,
  triggerPhenomenonSpotlight,
  type PendingCodaEvent,
  type PhenomenonSpotlightSpec,
  type SimEnv,
  type SimEvent,
  type SimRuntime,
  type SimSoundId,
} from './sim/runtime.js';
export {
  createDiveTripState,
  createEpisodeTripState,
} from './sim/tripState.js';
export {
  EPISODE_SPOTLIGHT_BEATS,
} from './sim/episodeSpotlights.js';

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
  state.diveSideCardOpen = false;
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
  state.diveSideCardOpen = false;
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
export { episodeAnchorX, refitEpisodeToWidth } from './sim/refitEpisode.js';
