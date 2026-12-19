/**
 * @fileoverview Wildlife casting for Living Ocean Atlas (split-hotties H3e): the region-authentic
 * neighbors spawned for a Hero Diver dive and the specialized cast for a Rare Ocean Episode.
 * Functions take a live `WildlifeHost` (getters into `DeepForagersApp`), never copied state.
 */

import { WILDLIFE_CATALOG, isWildlifeInDiverRegion } from '../data.js';
import { findClearSpawnPosition, getHeroEnvelope } from '../steering.js';
import type { CreatureInstance, RareEpisodeId, SimulationState } from '../types.js';

export interface WildlifeHost {
  readonly state: SimulationState;
  readonly pxPerMeter: number;
  /** Live canvas CSS width (`renderer.width`). */
  readonly viewportWidth: number;
  /** Returns the next creature uid and advances the app's counter (`nextCreatureUid++`). */
  allocCreatureUid(): number;
}

/** Populates the specialized wildlife cast for a Rare Ocean Episode anchored around `anchorX`. */
export function spawnEpisodeWildlife(host: WildlifeHost, episodeId: RareEpisodeId, anchorX: number): CreatureInstance[] {
  const creatures: CreatureInstance[] = [];
  const byId = new Map(WILDLIFE_CATALOG.map((w) => [w.id, w]));

  const pushItem = (
    id: string,
    x: number,
    depth: number,
    vx: number
  ): void => {
    const data = byId.get(id);
    if (!data) return;
    creatures.push({
      uid: host.allocCreatureUid(),
      data,
      x,
      depth,
      vx,
      vy: 0,
      phase: Math.random() * Math.PI * 2,
      interacted: false,
      flashTimer: 0,
      baseSpeed: Math.abs(vx),
      yieldFactor: 1,
      evadeSide: 0,
      evadeUrgency: 0,
      visualPitch: 0,
      frozenProgress: 0,
    });
  };

  if (episodeId === 'brinicle') {
    // Benthic sea stars & urchins scattered across the shallow 85m continental shelf
    pushItem('antarctic_sea_star', anchorX - 155, 83, 5);
    pushItem('antarctic_sea_star', anchorX + 135, 83, -5);
    pushItem('antarctic_sea_star', anchorX - 68, 83, 4);
    pushItem('antarctic_sea_urchin', anchorX + 82, 83, -4);
    pushItem('antarctic_sea_urchin', anchorX - 210, 83, 3.5);
    pushItem('antarctic_sea_urchin', anchorX + 205, 83, -3.5);
    // Fast swimmers gliding clear around the freezing brine column
    pushItem('icefish', anchorX - 120, 42, 74);
    pushItem('icefish', anchorX + 140, 56, -68);
    pushItem('penguin', anchorX + 190, 26, -110);
    pushItem('krill', anchorX - 170, 30, 32);
  } else if (episodeId === 'whalefall') {
    // Abyssal whale-fall ecosystem waiting along the 2,200 m seafloor
    pushItem('sleeper_shark', anchorX + 240, 2145, -34);
    pushItem('hagfish', anchorX - 145, 2192, 26);
    pushItem('hagfish', anchorX + 138, 2194, -24);
    pushItem('rattail_fish', anchorX - 180, 2158, 42);
    pushItem('rattail_fish', anchorX + 195, 2166, -38);
    pushItem('giant_isopod', anchorX - 108, 2198, 12);
    pushItem('giant_isopod', anchorX + 115, 2198, -12);
    pushItem('osedax_worm', anchorX - 24, 2193, 2);
    pushItem('osedax_worm', anchorX + 34, 2193, -2);
    pushItem('vent_octopus', anchorX + 175, 2188, -22);
  } else if (episodeId === 'dvm') {
    // Stratified migrating cast that rides the 540 m vertical isolume elevator
    pushItem('krill', anchorX - 180, 520, 38);
    pushItem('krill', anchorX + 150, 528, -34);
    pushItem('lanternfish', anchorX - 240, 542, 54);
    pushItem('lanternfish', anchorX - 45, 548, -48);
    pushItem('lanternfish', anchorX + 135, 538, 52);
    pushItem('lanternfish', anchorX + 260, 552, -56);
    pushItem('comb_jelly', anchorX - 135, 570, 24);
    pushItem('comb_jelly', anchorX + 195, 576, -22);
    pushItem('jellyfish', anchorX + 40, 584, 18);
  } else if (episodeId === 'bubble_net') {
    // Dense shallow Antarctic krill swarm + passing surface seabirds/fish
    for (const [dx, depth, vx] of [
      [-72, 16, 22],
      [-28, 19, -24],
      [18, 15, 26],
      [68, 21, -20],
      [4, 24, 18],
    ] as const) {
      pushItem('krill', anchorX + dx, depth, vx);
    }
    pushItem('penguin', anchorX - 235, 9, 44);
    pushItem('penguin', anchorX + 245, 11, -46);
  } else if (
    episodeId === 'orca_wave_wash' ||
    episodeId === 'brine_pool' ||
    episodeId === 'barreleye_thief' ||
    episodeId === 'thresher_whip' ||
    episodeId === 'blue_whale_gulp' ||
    episodeId === 'iguana_cold_dive' ||
    episodeId === 'swordfish_bullet_time' ||
    episodeId === 'gannet_plunge_dive' ||
    episodeId === 'cuttlefish_hypnosis' ||
    episodeId === 'mantis_shrimp_strike' ||
    episodeId === 'manta_ricochet' ||
    episodeId === 'electric_ray_battery' ||
    episodeId === 'hammerhead_breath_hold' ||
    episodeId === 'sailfish_invisible_sword' ||
    episodeId === 'octopus_long_watch' ||
    episodeId === 'humboldt_squid_double_life' ||
    episodeId === 'larvacean_mucus_palace' ||
    episodeId === 'coral_spawning' ||
    episodeId === 'dolphin_mud_ring'
  ) {
    return [];
  } else {
    // Fluffy Yeti Crab terraces warming around the 2,400m Black Smoker rift
    for (const [dx, depth, vx] of [
      [-152, 2394, 5],
      [-78, 2388, -6],
      [-58, 2376, 4],
      [72, 2384, -5],
      [152, 2394, 6],
    ] as const) {
      pushItem('yeti_crab', anchorX + dx, depth, vx);
    }
    pushItem('vent_octopus', anchorX - 195, 2368, 38);
    pushItem('vent_octopus', anchorX + 185, 2380, -34);
    pushItem('vent_shrimp', anchorX - 110, 2350, 52);
    pushItem('vent_shrimp', anchorX + 108, 2358, -48);
    pushItem('dumbo', anchorX + 225, 2328, -32);
  }
  return creatures;
}

/** Spawns region-authentic polar ocean neighbors distributed across the planned dive depth range. */
export function spawnWildlife(host: WildlifeHost, maxDiveDepth: number, seafloorDepth: number | null): CreatureInstance[] {
  const creatures: CreatureInstance[] = [];
  const w = host.viewportWidth;
  const maxSpawnDepth = Math.max(maxDiveDepth + 60, 1000);
  const activeDiver = host.state.diver;
  const heroStart = getHeroEnvelope(activeDiver, host.state.whale, host.pxPerMeter);

  for (const data of WILDLIFE_CATALOG) {
    if (data.episodeOnly) continue;
    if (!isWildlifeInDiverRegion(data, activeDiver)) continue;
    if (data.kind === 'elephant_seal' && activeDiver === 'seal') continue;
    if (data.kind === 'seal' && activeDiver === 'weddell') continue;
    if (data.kind === 'leopard_seal' && activeDiver === 'penguin') continue;
    if (data.kind === 'sea_spider' && seafloorDepth === null) continue;
    if (data.minDepth > maxSpawnDepth) continue;
    const count =
      data.kind === 'orca' || data.kind === 'shark' || data.kind === 'leopard_seal' || data.kind === 'sperm_whale'
        ? 1
        : 2;
    for (let i = 0; i < count; i++) {
      const dMax = Math.min(data.maxDepth, maxSpawnDepth);
      if (dMax <= data.minDepth) continue;
      const pos = findClearSpawnPosition(
        data,
        creatures,
        {
          minX: 120,
          maxX: Math.max(180, w - 120),
          minDepth: data.minDepth,
          maxDepth: dMax,
          seafloorDepth,
          pxPerMeter: host.pxPerMeter,
        },
        heroStart
      );
      const dir = Math.random() < 0.5 ? 1 : -1;
      const speed = data.speed * (0.6 + Math.random() * 0.45);
      creatures.push({
        uid: host.allocCreatureUid(),
        data,
        x: pos.x,
        depth: pos.depth,
        vx: dir * speed,
        vy: 0,
        phase: Math.random() * Math.PI * 2,
        interacted: false,
        flashTimer: 0,
        baseSpeed: speed,
        yieldFactor: 1,
        evadeSide: 0,
        evadeUrgency: 0,
        visualPitch: 0,
      });
    }
  }
  return creatures;
}
