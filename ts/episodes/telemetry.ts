import type {
  DiveMode,
  EpisodeState,
  RareEpisodeId,
} from '../types.js';
import { OCTOPUS_HUD_DEPTH_TEXT } from './octopusLongWatch.js';
import {
  LARVACEAN_FLOOR_DEPTH_TEXT,
  LARVACEAN_FLOOR_PRESSURE_TEXT,
  larvaceanOnFloor,
} from './larvaceanMucusPalace.js';

export interface EpisodeTelemetrySnapshot {
  depthM: number;
  pressureAtm: number;
  tempText: string;
  showEnvStrip: boolean;
  /**
   * Optional text shown instead of the numeric depth (`N m`) wherever the HUD prints depth, for episodes
   * whose depth is not sourced (Ep 21: `Shallow den`, C24). `depthM` then only places the ruler marker.
   */
  depthText?: string;
  /** Optional text shown instead of `N atm` when pressure would be derived from an unsourced depth. */
  pressureText?: string;
}

/**
 * Returns true live environmental telemetry (Depth, Pressure, Temp) for any active
 * Rare Ocean Episode, replacing offscreen Hero Diver vitals with real phenomenon physics.
 */
export function getEpisodeTelemetry(ep: EpisodeState): EpisodeTelemetrySnapshot {
  let depthM = 0;
  switch (ep.kind) {
    case 'brinicle':
      depthM = Math.max(0, Math.round(ep.tipDepth));
      break;
    case 'hydrothermal':
      depthM = Math.max(0, Math.round(ep.seafloorDepth));
      break;
    case 'whalefall':
      depthM = Math.max(0, Math.round(ep.carcassDepth));
      break;
    case 'dvm':
      depthM = Math.max(0, Math.round(ep.isolumeDepthM));
      break;
    case 'bubble_net':
      depthM = Math.max(0, Math.round(ep.leadWhaleDepthM));
      break;
    case 'orca_wave_wash':
      depthM = Math.max(0, Math.round(-(ep.pod[0]?.z ?? 0)));
      break;
    case 'brine_pool':
      depthM = Math.max(0, Math.round(ep.haloclineDepthM));
      break;
    case 'barreleye_thief':
      depthM = Math.max(0, Math.round(ep.fishDepthM));
      break;
    case 'thresher_whip':
      depthM = Math.max(0, Math.round(ep.sharkDepthM));
      break;
    case 'blue_whale_gulp':
      depthM = Math.max(0, Math.round(ep.whaleDepthM));
      break;
    case 'iguana_cold_dive':
      depthM = Math.max(0, Math.round(ep.iguanaDepthM * 10) / 10);
      break;
    case 'swordfish_bullet_time':
      depthM = Math.max(0, Math.round(ep.fishDepthM));
      break;
    case 'gannet_plunge_dive':
      depthM = Math.max(0, Math.round(Math.max(0, -ep.altM) * 10) / 10);
      break;
    case 'cuttlefish_hypnosis':
      depthM = Math.max(0, Math.round(ep.depthM * 10) / 10);
      break;
    case 'mantis_shrimp_strike':
      depthM = Math.max(0, Math.round(ep.depthM * 10) / 10);
      break;
    case 'manta_ricochet':
      depthM = Math.max(0, Math.round(ep.depthM * 10) / 10);
      break;
    case 'electric_ray_battery':
      depthM = Math.max(0, Math.round(ep.depthM * 10) / 10);
      break;
    case 'hammerhead_breath_hold':
      depthM = Math.max(0, Math.round(ep.depthM));
      break;
    case 'sailfish_invisible_sword':
      depthM = Math.max(0, Math.round(ep.depthM * 10) / 10);
      break;
    case 'octopus_long_watch':
    case 'humboldt_squid_double_life':
    case 'larvacean_mucus_palace':
    case 'coral_spawning':
      depthM = Math.max(0, Math.round(ep.depthM));
      break;
    case 'dolphin_mud_ring':
      depthM = Math.max(0, Math.round(ep.depthM * 10) / 10);
      break;
  }

  const pressureAtm =
    ep.kind === 'iguana_cold_dive' ||
    ep.kind === 'gannet_plunge_dive' ||
    ep.kind === 'cuttlefish_hypnosis' ||
    ep.kind === 'mantis_shrimp_strike' ||
    ep.kind === 'manta_ricochet' ||
    ep.kind === 'electric_ray_battery' ||
    ep.kind === 'sailfish_invisible_sword' ||
    ep.kind === 'coral_spawning' ||
    ep.kind === 'dolphin_mud_ring'
      ? Math.max(1, Math.round(ep.pressureAtm * 10) / 10)
      : ep.kind === 'hydrothermal' ||
          ep.kind === 'brine_pool' ||
          ep.kind === 'barreleye_thief' ||
          ep.kind === 'thresher_whip' ||
          ep.kind === 'blue_whale_gulp' ||
          ep.kind === 'swordfish_bullet_time' ||
          ep.kind === 'hammerhead_breath_hold' ||
          ep.kind === 'humboldt_squid_double_life'
        ? Math.max(1, Math.round(ep.pressureAtm))
      : Math.max(1, Math.round(1 + depthM / 10));

  if (ep.kind === 'larvacean_mucus_palace') {
    // C18/C19: ~11 atm and ~9 °C at ~100 m; no sourced temperature for the Ch 4 fall, so it shows a dash.
    // C13: the floor is 1,000–3,600 m, so the landing reads `1,000+ m` / `100+ atm`, never a bare number.
    const onFloor = larvaceanOnFloor(ep);
    return {
      depthM,
      pressureAtm: Math.max(1, Math.round(ep.pressureAtm)),
      tempText: ep.chapter === 3 ? '—' : '~9°C',
      showEnvStrip: true,
      ...(onFloor ? { depthText: LARVACEAN_FLOOR_DEPTH_TEXT, pressureText: LARVACEAN_FLOOR_PRESSURE_TEXT } : {}),
    };
  }

  if (ep.kind === 'octopus_long_watch') {
    // C24: no sourced den depth, so the HUD shows text, never metres or a derived pressure.
    return {
      depthM,
      pressureAtm: Math.max(1, Math.round(ep.pressureAtm)),
      tempText: '~10°C',
      showEnvStrip: true,
      depthText: OCTOPUS_HUD_DEPTH_TEXT,
      pressureText: '—',
    };
  }

  const tempText =
    ep.localTempC >= 100
      ? `${Math.round(ep.localTempC)}°C`
      : `${ep.localTempC.toFixed(1)}°C`;

  return {
    depthM,
    pressureAtm,
    tempText,
    showEnvStrip: ep.kind !== 'orca_wave_wash',
    ...(ep.kind === 'dolphin_mud_ring' ? { depthText: ep.depthM.toFixed(1) } : {}),
  };
}

/** Resolves the target mode for a user-initiated Replay action (hover Replay chip or `R` hotkey). */
export function resolveReplayMode(
  activeEpisodeKind: RareEpisodeId | null,
  preferredDiveMode: 'typical' | 'deep' | 'sleep' = 'typical'
): {
  mode: DiveMode;
  allowSurpriseEpisode: boolean;
} {
  if (activeEpisodeKind !== null) {
    return { mode: activeEpisodeKind, allowSurpriseEpisode: false };
  }
  return { mode: preferredDiveMode, allowSurpriseEpisode: false };
}
