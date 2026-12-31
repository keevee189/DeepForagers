/**
 * Pure builders for the live-scene fact data and the Gemini chat snapshot. `DeepForagersApp` (Gemini
 * button) and `OverlaysController` (fact cards, Gemini drawer, Story Log) call them; `tests/runtime-text.test.ts`
 * uses them to catalog the Gemini header and system prompt for every experience (`plans/fixes/runtime-text-guard`).
 * No DOM access here.
 */
import { mapOceanZoneIdToDrawerTheme, type ChatEntityKind, type ChatEntitySnapshot, type GeminiZoneTheme } from '../chatContext.js';
import {
  adaptXrayHint,
  computeHydrostaticPressure,
  computeOceanTemperature,
  getDiverInteraction,
  getZoneForDepth,
  isTouchOnlyScreen,
  PREY_CATALOG,
  WILDLIFE_CATALOG,
} from '../data.js';
import { DIVER_SPECS, getDiverSpec } from '../divers.js';
import { EPISODE_SUB_FEATURE_FACTS } from '../episodeFeatureFacts.js';
import { EPISODE_CATALOG, getEpisodeSurfaceZoneName, getEpisodeTelemetry } from '../episodes.js';
import type { PortraitTarget } from '../renderer.js';
import type { DiverSpecies, EpisodeFeatureId, PreyItem, RareEpisodeId, SimulationState, WildlifeItem } from '../types.js';

/** Maps each Rare Ocean Episode ID to its signature procedural portrait feature ID. */
export const EPISODE_SCENE_FEATURE_ID: Readonly<Record<RareEpisodeId, EpisodeFeatureId>> = {
  brinicle: 'brinicle_chimney',
  whalefall: 'whalefall_reef',
  dvm: 'dvm_layer',
  bubble_net: 'bubble_net_pod',
  orca_wave_wash: 'orca_wave_pod',
  brine_pool: 'brine_halocline',
  barreleye_thief: 'barreleye_dome',
  thresher_whip: 'thresher_tail',
  blue_whale_gulp: 'bluewhale_pouch',
  iguana_cold_dive: 'iguana_body',
  swordfish_bullet_time: 'swordfish_eye',
  gannet_plunge_dive: 'gannet_airbags',
  cuttlefish_hypnosis: 'cuttlefish_skin',
  mantis_shrimp_strike: 'mantis_saddle_spring',
  manta_ricochet: 'manta_ricochet_lobes',
  electric_ray_battery: 'electric_ray_organs',
  hammerhead_breath_hold: 'hammerhead_hero',
  sailfish_invisible_sword: 'sailfish_bill',
  octopus_long_watch: 'octopus_mother',
  humboldt_squid_double_life: 'humboldt_squid',
  larvacean_mucus_palace: 'larvacean_hero',
  coral_spawning: 'coral_polyp_colony',
  dolphin_mud_ring: 'dolphin_ring_maker',
  hydrothermal: 'black_smoker',
};

export interface FactPopupData {
  entityKind: ChatEntityKind;
  entityId: string;
  emoji: string;
  name: string;
  depthLabel: string;
  desc: string;
  interaction: string;
  huntFact?: string;
  portraitTarget: PortraitTarget;
  /**
   * The card was opened from the inspectable episode hero itself (not a pod member sharing its card), so it
   * latches the 2× X-Ray Inspect Zoom around the tapped point (`plans/fixes/hero-inspect-zoom`).
   */
  inspectHero?: boolean;
  /** True when peeked from a Q&A animal coin inside the open Gemini drawer (hides Kame button & keeps drawer open). */
  openedFromChat?: boolean;
  /** Optional viewport coordinates of the animal/click to position the Fact Card nearby on desktop. */
  anchorX?: number;
  anchorY?: number;
}

/**
 * Computes clamped viewport `(left, top)` for `#fact-popup` near an animal on desktop (`>= 640px`),
 * clearing the top bar, left margin, bottom Story Dock, and optional right-side Gemini drawer.
 */
export function clampFactPopupPosition(
  anchorX: number | undefined,
  anchorY: number | undefined,
  viewportW: number,
  viewportH: number,
  opts: { cardWidth?: number; cardHeight?: number; avoidRightPx?: number; mode?: 'animal' | 'coin' } = {}
): { left: number; top: number } | null {
  if (
    anchorX === undefined ||
    anchorY === undefined ||
    !Number.isFinite(anchorX) ||
    !Number.isFinite(anchorY) ||
    viewportW < 640
  ) {
    return null;
  }
  const cardW = opts.cardWidth ?? 272;
  const cardH = opts.cardHeight ?? 200;
  const avoidRight = opts.avoidRightPx ?? 18;
  const minLeft = 18;
  const maxLeft = Math.max(minLeft, viewportW - cardW - avoidRight);
  // Reserve ~22px extra top clearance for the straddling top-center animal medallion.
  const minTop = 98;
  const maxTop = Math.max(minTop, viewportH - cardH - (opts.mode === 'coin' ? 24 : 96));

  if (opts.mode === 'coin') {
    const left = Math.round(Math.min(maxLeft, Math.max(minLeft, anchorX - cardW + 24)));
    const aboveTop = anchorY - cardH - 12;
    const preferredTop = aboveTop >= minTop ? aboveTop : anchorY + 20;
    const top = Math.round(Math.min(maxTop, Math.max(minTop, preferredTop)));
    return { left, top };
  }

  const rightCandidate = anchorX + 28;
  const preferredLeft = rightCandidate <= maxLeft ? rightCandidate : anchorX - cardW - 28;
  const left = Math.round(Math.min(maxLeft, Math.max(minLeft, preferredLeft)));
  const top = Math.round(Math.min(maxTop, Math.max(minTop, anchorY - cardH * 0.45)));
  return { left, top };
}

/** Resolves a Q&A turn `subjectName` to its live `FactPopupData` in the active experience. */
export function resolveSubjectFactData(
  s: SimulationState,
  subjectName: string,
  screenCoords?: {
    width: number;
    height: number;
    depthToY: (depth: number) => number;
  }
): FactPopupData | undefined {
  const norm = (v: string) => v.replace(/\s*\([^)]*\)\s*$/, '').trim().toLowerCase();
  const rawNorm = norm(subjectName);
  const targetNorm = rawNorm.replace(/^live dive:\s*/i, '');
  if (!targetNorm) return undefined;

  const bio = DIVER_SPECS[s.diver].bioCard;
  if (norm(bio.name) === targetNorm || norm(s.diver) === targetNorm) {
    const currentDepth = Math.max(0, Math.round(s.whale.depth));
    return {
      entityKind: 'diver',
      entityId: s.diver,
      emoji: bio.emoji,
      name: bio.name,
      depthLabel: `${bio.subtitle} • Currently ${currentDepth} m`,
      desc: bio.description,
      interaction: bio.interaction,
      portraitTarget: { kind: 'diver', diver: s.diver },
      anchorX: screenCoords ? s.whale.x - s.cameraX : undefined,
      anchorY: screenCoords ? screenCoords.depthToY(s.whale.depth) : undefined,
    };
  }

  if (s.episode) {
    const epFact = buildLiveSceneFactData(s);
    if (norm(epFact.name) === targetNorm || norm(epFact.name) === rawNorm) {
      return {
        ...epFact,
        anchorX: screenCoords ? screenCoords.width * 0.42 : undefined,
        anchorY: screenCoords ? screenCoords.height * 0.45 : undefined,
      };
    }
    for (const [featureId, feat] of Object.entries(EPISODE_SUB_FEATURE_FACTS)) {
      if (norm(feat.name) === targetNorm) {
        return {
          entityKind: 'episode_feature',
          entityId: featureId,
          emoji: feat.emoji,
          name: feat.name,
          depthLabel: feat.depthLabel,
          desc: feat.desc,
          interaction: adaptXrayHint(feat.interaction, isTouchOnlyScreen()),
          portraitTarget: { kind: 'episode_feature', featureId: featureId as EpisodeFeatureId },
        };
      }
    }
  }

  const prey = PREY_CATALOG.find((p) => norm(p.name) === targetNorm);
  if (prey) {
    const livePrey = s.prey?.data.id === prey.id && s.prey.visible ? s.prey : null;
    return buildPreyFactData(
      prey, s.diver,
      livePrey && screenCoords ? livePrey.x - s.cameraX : undefined,
      livePrey && screenCoords ? screenCoords.depthToY(livePrey.depth) : undefined,
    );
  }

  const wildlife = WILDLIFE_CATALOG.find((w) => norm(w.name) === targetNorm);
  if (wildlife) {
    const liveCreature = s.creatures.find((c) => c.data.id === wildlife.id);
    return buildCreatureFactData(
      wildlife, s.diver,
      liveCreature && screenCoords ? liveCreature.x - s.cameraX : undefined,
      liveCreature && screenCoords ? screenCoords.depthToY(liveCreature.depth) : undefined,
    );
  }

  return undefined;
}

export function buildPreyFactData(
  prey: PreyItem, diver: DiverSpecies, anchorX?: number, anchorY?: number,
): FactPopupData {
  return {
    entityKind: 'prey',
    entityId: prey.id,
    emoji: prey.emoji,
    name: prey.name,
    depthLabel: `Target Prey • ${prey.minDepth}–${prey.maxDepth}m`,
    desc: prey.description,
    interaction: getDiverInteraction(prey, diver),
    huntFact: prey.huntFact,
    portraitTarget: { kind: 'prey', preyId: prey.id },
    anchorX,
    anchorY,
  };
}

export function buildCreatureFactData(
  wildlife: WildlifeItem, diver: DiverSpecies, anchorX?: number, anchorY?: number,
): FactPopupData {
  return {
    entityKind: 'creature',
    entityId: wildlife.id,
    emoji: wildlife.emoji,
    name: wildlife.name,
    depthLabel: wildlife.zoneLabel,
    desc: wildlife.description,
    interaction: getDiverInteraction(wildlife, diver),
    portraitTarget: { kind: 'creature', creatureId: wildlife.id },
    anchorX,
    anchorY,
  };
}

/** Identifies the current expedition or trip in the Dive Story Log. */
export function buildStoryLogFactData(s: SimulationState, tripNumber: number): FactPopupData {
  const base = buildLiveSceneFactData(s);
  if (s.episode) {
    const meta = EPISODE_CATALOG[s.episode.kind];
    return {
      ...base,
      entityKind: 'story_log',
      entityId: `story_log_${s.episode.kind}`,
      name: meta.title,
      depthLabel: meta.location.name,
    };
  }
  return {
    ...base,
    entityKind: 'story_log',
    entityId: `story_log_${s.diver}`,
    name: getDiverSpec(s.diver).bioCard.name,
    depthLabel: `Trip #${tripNumber}`,
  };
}

/** Builds the live-scene `FactPopupData` for the bottom-right Gemini button. */
export function buildLiveSceneFactData(s: SimulationState): FactPopupData {
  const spec = getDiverSpec(s.diver);
  const depthM = Math.max(0, Math.round(s.whale.depth));
  const zone = getZoneForDepth(depthM);

  if (s.episode) {
    const epMeta = EPISODE_CATALOG[s.episode.kind];
    const epTel = getEpisodeTelemetry(s.episode);
    const epDepthM = Math.max(0, Math.round(epTel.depthM));
    const epZone = getZoneForDepth(epDepthM);
    const epZoneName =
      epZone.id === 'surface' ? getEpisodeSurfaceZoneName(s.episode.kind) : epZone.name;
    const chTitle = epMeta.chapters[s.episode.chapter] ?? 'Exploring';
    const featureId = EPISODE_SCENE_FEATURE_ID[s.episode.kind];
    return {
      entityKind: 'scene',
      entityId: `scene_${s.episode.kind}`,
      emoji: epMeta.emoji,
      name: epMeta.title,
      depthLabel:
        s.episode.kind === 'octopus_long_watch'
          ? `${epMeta.location.name} • ${epMeta.depthLabel}`
          : epTel.depthText
            ? `${epMeta.location.name} • ${/^\d+(\.\d+)?$/.test(epTel.depthText) ? `${epTel.depthText} m` : epTel.depthText}`
            : `${epZoneName} • ${epDepthM} m`,
      desc:
        s.episode.kind === 'octopus_long_watch'
          ? `Right now we're watching ${epMeta.title} (${chTitle}) in a ${epMeta.depthLabel.toLowerCase()} in ${epMeta.location.name}. Ask any question about what's happening on screen!`
          : `Right now we're watching ${epMeta.title} (${chTitle}) at ${epDepthM} m in ${epMeta.location.name} (${epZoneName}). Ask any question about what's happening on screen!`,
      interaction: adaptXrayHint(epMeta.featureFact.interaction, isTouchOnlyScreen()),
      portraitTarget: { kind: 'episode_feature', featureId },
    };
  }

  // At 0–5 m each hero names its own surface (same as the HUD), never the shared polar default.
  const zoneName = zone.id === 'surface' ? spec.surfaceZoneName : zone.name;
  const totalStops = Math.max(1, s.foragingStops.length);
  const stopNum = Math.min(totalStops, s.currentStopIndex + 1);
  let momentText = `gliding through the ${zoneName} at ${depthM} m`;
  if (s.isSleepDive) {
    momentText =
      s.phase === 'SLEEPING'
        ? `resting in a deep-sea drift sleep at ${depthM} m`
        : `heading toward a quiet sleep depth around ${s.sleepDepth} m`;
  } else if (s.phase === 'FORAGING') {
    momentText = `cruising horizontally in search wiggles at ${depthM} m, scanning for ${s.targetPreyData.name} (hunt ${stopNum} of ${totalStops})`;
  } else if (s.phase === 'HUNTING') {
    momentText = `chasing ${s.targetPreyData.name} at ${depthM} m (hunt ${stopNum} of ${totalStops})`;
  } else if (s.phase === 'DESCENDING' || s.phase === 'FLUKING') {
    momentText = `diving down through the ${zoneName} toward ${s.targetDepth} m`;
  } else if (s.phase === 'REPOSITIONING') {
    momentText = `repositioning to ${s.targetDepth} m for the next prey (${s.targetPreyData.name})`;
  } else if (s.phase === 'ASCENDING' || s.phase === 'SURFACING') {
    momentText = spec.ascentText ?? 'climbing back toward the surface for fresh air';
  }

  return {
    entityKind: 'scene',
    entityId: `scene_${s.diver}`,
    emoji: spec.bioCard.emoji,
    name: `Live Dive: ${spec.bioCard.name}`,
    depthLabel: `${zoneName} • ${depthM} m`,
    desc: `Our ${spec.bioCard.name} is currently ${momentText}. Ask anything about the dive, the ocean physics, or the creatures around you!`,
    interaction: spec.bioCard.interaction,
    portraitTarget: { kind: 'diver', diver: s.diver },
  };
}

/**
 * Resolves the Gemini drawer's vibrant zone theme (`sunlight` | `twilight` | `midnight`)
 * directly from the live scene's current depth zone (matching `buildHudIdentityText`).
 * Never uses a tapped creature's own `zoneLabel` or a text-matched `zoneName`.
 */
export function resolveSceneZoneTheme(s: SimulationState): GeminiZoneTheme {
  const epTel = s.episode ? getEpisodeTelemetry(s.episode) : null;
  const rawDepth = epTel ? epTel.depthM : s.whale.depth;
  const depthM = Math.max(0, Math.round(rawDepth));
  const zone = getZoneForDepth(depthM);
  return mapOceanZoneIdToDrawerTheme(zone.id);
}

/** Live-state Gemini snapshot for the entity in `data` (fact card, live scene, or Story Log). */
export function buildChatSnapshot(s: SimulationState, data: FactPopupData): ChatEntitySnapshot {
  const rawDepth = s.episode?.kind === 'whalefall' ? s.episode.carcassDepth : s.whale.depth;
  const depth = Math.max(0, Math.round(rawDepth));
  const diverSpec = getDiverSpec(s.diver);
  const temp = s.episode
    ? s.episode.localTempC
    : diverSpec.computeWaterTemp
      ? diverSpec.computeWaterTemp(depth)
      : computeOceanTemperature(depth);
  const episodeChapter = s.episode
    ? EPISODE_CATALOG[s.episode.kind].chapters[s.episode.chapter] ?? null
    : null;

  return {
    entityKind: data.entityKind,
    entityId: data.entityId,
    name: data.name,
    depthLabel: data.depthLabel,
    description: data.desc,
    interaction: data.interaction,
    huntFact: data.huntFact,
    activeDiver: s.diver,
    phase: s.phase,
    episodeKind: s.episode?.kind ?? null,
    episodeChapter,
    currentDepthMeters: depth,
    pressureAtm: computeHydrostaticPressure(depth),
    tempC: temp,
    xrayMode: s.xrayMode,
    glideActive: !s.episode && (s.whale.glideFactor ?? 0) >= 0.5,
    flukeEffortPct: s.whale.flukeEffortPct ?? 100,
  };
}
