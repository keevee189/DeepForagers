import { brinicleView } from '../episodes/brinicle.js';
import { yetiCrabPerch, ventScale } from '../episodes/hydrothermal.js';
import { computeCreatureDepth, unprojectCreatureScreenX } from '../render/depth25d.js';
import { lowFloorStripPx } from '../render/hudLayout.js';
import type { RareEpisodeId, SimulationState } from '../types.js';

/** Pixels per meter of every scene that has no scale of its own. */
export const BASE_PX_PER_METER = 4.5;

/** Height assumed where a caller (a test, a snapshot) knows only the width. */
export const DEFAULT_VIEWPORT_HEIGHT = 800;

/** Pixels per meter while `episodeId` is on screen: the Brinicle has its own, every other scene keeps `base`. */
export function scenePxPerMeter(episodeId: RareEpisodeId | null, base: number, w: number, h = DEFAULT_VIEWPORT_HEIGHT): number {
  return episodeId === 'brinicle' ? brinicleView(w, h).pxPerMeter : base;
}

/** Camera depth that puts `seafloorDepth` on the shared low floor line. */
export function lowFloorCameraDepth(seafloorDepth: number, w: number, h: number, pxPerMeter: number): number {
  return seafloorDepth - (h * 0.56 - lowFloorStripPx(w, h)) / pxPerMeter;
}

/** Keeps the yeti crabs on the flanks of the vents, whatever size the vents have on this screen. */
export function perchYetiCrabs(state: SimulationState, w: number, h = DEFAULT_VIEWPORT_HEIGHT): void {
  const ep = state.episode;
  if (ep?.kind !== 'hydrothermal') return;
  const scale = ventScale(w, h);
  let index = 0;
  for (const c of state.creatures) {
    if (c.data.kind !== 'yeti_crab') continue;
    const perch = yetiCrabPerch(ep, index++, state.time, scale);
    const depthScale = computeCreatureDepth(c.uid ?? Math.round(c.phase * 1000), c.data.size, c.data.kind).scale;
    c.x = unprojectCreatureScreenX(ep.anchorX + perch.dx - state.cameraX, state.cameraX, w, depthScale);
    c.depth = ep.seafloorDepth - perch.upPx / state.pxPerMeter;
    c.vx = -perch.side * Math.abs(c.vx);
    c.vy = 0;
  }
}

/** Depth (m) the camera heads for. Stories on the deep seabed keep the floor line just above the Story Panel. */
export function computeTargetCameraDepth(state: SimulationState, view: { viewportWidth: number; viewportHeight?: number }): number {
  const vw = view.viewportWidth;
  const vh = view.viewportHeight ?? DEFAULT_VIEWPORT_HEIGHT;
  const w = state.whale;
  const ep = state.episode;
  if (!ep) return Math.max(0, w.depth);
  switch (ep.kind) {
    case 'brinicle':
      return brinicleView(vw, vh).cameraDepth;
    case 'whalefall':
      {
        // The camera follows the whale down, stops on the low floor, and lets the whale sink onto it.
        const rest = lowFloorCameraDepth(ep.seafloorDepth, vw, vh, state.pxPerMeter);
        return ep.chapter > 0 ? rest : Math.min(rest, Math.max(12, ep.carcassDepth));
      }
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
      {
        // The slow descent of the first seconds, then the floor stands still.
        const rest = lowFloorCameraDepth(ep.seafloorDepth, vw, vh, state.pxPerMeter);
        return ep.chapter > 0 ? rest : Math.min(rest, Math.max(rest - 40, w.depth - 2350 + rest));
      }
  }
}
