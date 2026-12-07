import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EPISODE_CATALOG } from '../ts/episodes.js';
import { ensureEpisodeChunk, episodeDrawers, type LoadedEpisodeDrawers } from '../ts/render/episodes.js';
import type { RareEpisodeId } from '../ts/types.js';

const EXPECTED_DRAWER_BY_EPISODE: Record<RareEpisodeId, keyof LoadedEpisodeDrawers> = {
  brinicle: 'drawBrinicleEpisode',
  hydrothermal: 'drawHydrothermalEpisode',
  whalefall: 'drawWhaleFallEpisode',
  dvm: 'drawDvmEpisode',
  brine_pool: 'drawBrinePoolEpisode',
  bubble_net: 'drawBubbleNetEpisode',
  orca_wave_wash: 'drawOrcaWaveWashEpisode',
  blue_whale_gulp: 'drawBlueWhaleGulpEpisode',
  gannet_plunge_dive: 'drawGannetPlungeEpisode',
  thresher_whip: 'drawThresherWhipEpisode',
  swordfish_bullet_time: 'drawSwordfishBulletTimeEpisode',
  hammerhead_breath_hold: 'drawHammerheadBreathHoldEpisode',
  sailfish_invisible_sword: 'drawSailfishInvisibleSwordEpisode',
  barreleye_thief: 'drawBarreleyeEpisode',
  iguana_cold_dive: 'drawIguanaColdDiveEpisode',
  cuttlefish_hypnosis: 'drawCuttlefishHypnosisEpisode',
  mantis_shrimp_strike: 'drawMantisShrimpStrikeEpisode',
  manta_ricochet: 'drawMantaRicochetEpisode',
  electric_ray_battery: 'drawElectricRayBatteryEpisode',
  octopus_long_watch: 'drawOctopusLongWatchEpisode',
  humboldt_squid_double_life: 'drawHumboldtSquidEpisode',
  larvacean_mucus_palace: 'drawLarvaceanEpisode',
  coral_spawning: 'drawCoralSpawningEpisode',
  dolphin_mud_ring: 'drawDolphinMudRingEpisode',
};

describe('Episode renderer code-splitting registry (ts/render/episodes.ts)', () => {
  it('loads the matching chunk and populates episodeDrawers for every RareEpisodeId', async () => {
    const allIds = Object.keys(EPISODE_CATALOG) as RareEpisodeId[];
    assert.equal(allIds.length, 24);

    for (const kind of allIds) {
      await new Promise<void>((resolve) => {
        if (ensureEpisodeChunk(kind, resolve)) {
          resolve();
        }
      });
      const drawerKey = EXPECTED_DRAWER_BY_EPISODE[kind];
      assert.equal(
        typeof episodeDrawers[drawerKey],
        'function',
        `${kind}: expected ${String(drawerKey)} to be populated after ensureEpisodeChunk`
      );
      assert.equal(ensureEpisodeChunk(kind), true, `${kind}: subsequent ensureEpisodeChunk is synchronous`);
    }
  });
});
