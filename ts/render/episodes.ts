/**
 * @fileoverview Lazy-loading registry and shared re-exports for Rare Ocean Episode renderers.
 * Heavy per-episode canvas draw functions live in 5 code-split chunks under `./episodes/`
 * and are dynamically imported on demand to keep initial JS parse/compile fast.
 */

import type { RareEpisodeId } from '../types.js';

export { mantaTelemetryCardRect, mantaRicochetLensRect, mantaXrayLabelExclusions, mantaSpotlightExclusions } from './mantaPanels.js';
export {
  layoutXrayOrganPills,
  flushSceneLabelsToCanvas,
  drawFrameSplash,
  drawPlacedSceneLabel,
  drawSplashText,
  computeBubbleNetLeadPose,
  isOnBubbleNetLead,
  iguanaThermalRgb,
  iguanaThermometerRect,
  swordfishThermalRgb,
  swordfishTempPanelRect,
  gannetTelemetryCardRect,
  cuttlefishTelemetryCardRect,
  cuttlefishCardLayout,
  mantisTelemetryCardRect,
  barreleyeLensGeometry,
  electricRayTelemetryCardRect,
  hammerheadTelemetryCardRect,
  hammerheadTopDownInsetRect,
  type EpisodeRenderContext,
  type BubbleNetLeadPose,
  type XrayOrganPillInput,
  type XrayOrganPillLayoutOpts,
  type XrayOrganPillPlaced,
} from './episodesShared.js';

type PolarAbyssalMod = typeof import('./episodes/polarAbyssal.js');
type CetaceanPackMod = typeof import('./episodes/cetaceanPack.js');
type PelagicHuntersMod = typeof import('./episodes/pelagicHunters.js');
type SensoryReefMod = typeof import('./episodes/sensoryReef.js');
type DeepTinyLifeMod = typeof import('./episodes/deepTinyLife.js');

export interface LoadedEpisodeDrawers {
  drawBrinicleEpisode: PolarAbyssalMod['drawBrinicleEpisode'];
  drawHydrothermalEpisode: PolarAbyssalMod['drawHydrothermalEpisode'];
  drawWhaleFallEpisode: PolarAbyssalMod['drawWhaleFallEpisode'];
  drawDvmEpisode: PolarAbyssalMod['drawDvmEpisode'];
  drawBrinePoolEpisode: PolarAbyssalMod['drawBrinePoolEpisode'];

  drawBubbleNetEpisode: CetaceanPackMod['drawBubbleNetEpisode'];
  drawOrcaWaveWashEpisode: CetaceanPackMod['drawOrcaWaveWashEpisode'];
  drawBlueWhaleGulpEpisode: CetaceanPackMod['drawBlueWhaleGulpEpisode'];
  drawGannetPlungeEpisode: CetaceanPackMod['drawGannetPlungeEpisode'];
  drawDolphinMudRingEpisode: CetaceanPackMod['drawDolphinMudRingEpisode'];

  drawThresherWhipEpisode: PelagicHuntersMod['drawThresherWhipEpisode'];
  drawSwordfishBulletTimeEpisode: PelagicHuntersMod['drawSwordfishBulletTimeEpisode'];
  drawHammerheadBreathHoldEpisode: PelagicHuntersMod['drawHammerheadBreathHoldEpisode'];
  drawSailfishInvisibleSwordEpisode: PelagicHuntersMod['drawSailfishInvisibleSwordEpisode'];

  drawBarreleyeEpisode: SensoryReefMod['drawBarreleyeEpisode'];
  drawIguanaColdDiveEpisode: SensoryReefMod['drawIguanaColdDiveEpisode'];
  drawCuttlefishHypnosisEpisode: SensoryReefMod['drawCuttlefishHypnosisEpisode'];
  drawMantisShrimpStrikeEpisode: SensoryReefMod['drawMantisShrimpStrikeEpisode'];
  drawMantaRicochetEpisode: SensoryReefMod['drawMantaRicochetEpisode'];
  drawElectricRayBatteryEpisode: SensoryReefMod['drawElectricRayBatteryEpisode'];

  drawOctopusLongWatchEpisode: DeepTinyLifeMod['drawOctopusLongWatchEpisode'];
  drawHumboldtSquidEpisode: DeepTinyLifeMod['drawHumboldtSquidEpisode'];
  drawLarvaceanEpisode: DeepTinyLifeMod['drawLarvaceanEpisode'];
  drawCoralSpawningEpisode: DeepTinyLifeMod['drawCoralSpawningEpisode'];
}

export const episodeDrawers: Partial<LoadedEpisodeDrawers> = {};

type ChunkKey = 'polarAbyssal' | 'cetaceanPack' | 'pelagicHunters' | 'sensoryReef' | 'deepTinyLife';

const EPISODE_CHUNK_BY_KIND: Record<RareEpisodeId, ChunkKey> = {
  brinicle: 'polarAbyssal',
  hydrothermal: 'polarAbyssal',
  whalefall: 'polarAbyssal',
  dvm: 'polarAbyssal',
  brine_pool: 'polarAbyssal',

  bubble_net: 'cetaceanPack',
  orca_wave_wash: 'cetaceanPack',
  blue_whale_gulp: 'cetaceanPack',
  gannet_plunge_dive: 'cetaceanPack',

  thresher_whip: 'pelagicHunters',
  swordfish_bullet_time: 'pelagicHunters',
  hammerhead_breath_hold: 'pelagicHunters',
  sailfish_invisible_sword: 'pelagicHunters',

  barreleye_thief: 'sensoryReef',
  iguana_cold_dive: 'sensoryReef',
  cuttlefish_hypnosis: 'sensoryReef',
  mantis_shrimp_strike: 'sensoryReef',
  manta_ricochet: 'sensoryReef',
  electric_ray_battery: 'sensoryReef',

  octopus_long_watch: 'deepTinyLife',
  humboldt_squid_double_life: 'deepTinyLife',
  larvacean_mucus_palace: 'deepTinyLife',
  coral_spawning: 'deepTinyLife',
  dolphin_mud_ring: 'cetaceanPack',
};

const CHUNK_RETRY_COOLDOWN_MS = 3000;
const loadedChunks = new Set<ChunkKey>();
const pendingChunks = new Map<ChunkKey, Promise<void>>();
const failedChunks = new Map<ChunkKey, number>();

async function loadChunk(key: ChunkKey): Promise<void> {
  if (loadedChunks.has(key)) return;
  const existing = pendingChunks.get(key);
  if (existing) return existing;

  const task = (async () => {
    switch (key) {
      case 'polarAbyssal':
        Object.assign(episodeDrawers, await import('./episodes/polarAbyssal.js'));
        break;
      case 'cetaceanPack':
        Object.assign(episodeDrawers, await import('./episodes/cetaceanPack.js'));
        break;
      case 'pelagicHunters':
        Object.assign(episodeDrawers, await import('./episodes/pelagicHunters.js'));
        break;
      case 'sensoryReef':
        Object.assign(episodeDrawers, await import('./episodes/sensoryReef.js'));
        break;
      case 'deepTinyLife':
        Object.assign(episodeDrawers, await import('./episodes/deepTinyLife.js'));
        break;
    }
    loadedChunks.add(key);
    failedChunks.delete(key);
  })().finally(() => {
    pendingChunks.delete(key);
  });

  pendingChunks.set(key, task);
  return task;
}

/**
 * Ensures the code-split renderer chunk for `kind` is loaded.
 * Returns `true` immediately when ready; otherwise triggers async `import()` and invokes `onLoaded`.
 */
export function ensureEpisodeChunk(kind: RareEpisodeId, onLoaded?: () => void): boolean {
  const key = EPISODE_CHUNK_BY_KIND[kind];
  if (loadedChunks.has(key)) return true;
  const lastFailedAt = failedChunks.get(key);
  if (lastFailedAt !== undefined && Date.now() - lastFailedAt < CHUNK_RETRY_COOLDOWN_MS) {
    return false;
  }
  void loadChunk(key)
    .then(() => onLoaded?.())
    .catch(() => {
      failedChunks.set(key, Date.now());
    });
  return false;
}
