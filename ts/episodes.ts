/**
 * @fileoverview Pure marine physics models and 4-chapter state-machine steppers for
 * Living Ocean Atlas Rare Ocean Episodes (`brinicle`, `hydrothermal`, `whalefall`, `dvm`, `bubble_net`, `orca_wave_wash`,
 * `brine_pool`, `barreleye_thief`, `thresher_whip`, `blue_whale_gulp`, `iguana_cold_dive`, and `swordfish_bullet_time`).
 * All functions are deterministic and DOM-free so they can be unit-tested directly in Node.
 */

import { cuttlefishStageLift } from './render/hudLayout.js';
import type {
  CreatureInstance,
  DiveMode,
  EpisodeSpotlightFeatureKey,
  EpisodeState,
  RareEpisodeId,
  SimulationState,
} from './types.js';
import { AERIAL_TILT_Y_SCALE, AERIAL_Z_LIFT_PX_PER_M, computeOrcaSpyCamMix, computeOrcaSpyhopSideLayout } from './episodes/orcaWaveWash.js';
import { computeThresherScreenLayout, thresherScreenToWorld } from './episodes/thresherWhip.js';
import { blueWhaleLocalToWorld } from './episodes/blueWhaleGulp.js';
import { iguanaLocalToScene, iguanaSceneDepthToWorld } from './episodes/iguanaColdDive.js';
import { swordfishLocalToScene, swordfishSceneDepthToWorld } from './episodes/swordfishBulletTime.js';
import { gannetAltToWorldDepth } from './episodes/gannetPlungeDive.js';
import { computeMantisActorScreenCoords } from './episodes/mantisShrimpStrike.js';
import { computeMantaActorScreenCoords } from './episodes/mantaRicochet.js';
import { computeElectricRayActorScreenCoords } from './episodes/electricRayBattery.js';
import { computeHammerheadActorScreenCoords } from './episodes/hammerheadBreathHold.js';
import { sailfishHuntCardRect, sailfishTopViewRect, sailfishHuntCardAlpha, computeSailfishActorScreenCoords } from './episodes/sailfishInvisibleSword.js';
import { octopusBroodCardRect, computeOctopusActorScreenCoords, OCTOPUS_HUD_DEPTH_TEXT } from './episodes/octopusLongWatch.js';
import { humboldtCardRect, computeHumboldtActorScreenCoords } from './episodes/humboldtSquidDoubleLife.js';
import { LARVACEAN_FLOOR_DEPTH_TEXT, LARVACEAN_FLOOR_PRESSURE_TEXT, larvaceanOnFloor, larvaceanCardRect, computeLarvaceanActorScreenCoords } from './episodes/larvaceanMucusPalace.js';
import { coralSpawningCardRect, computeCoralSpawningActorScreenCoords } from './episodes/coralSpawning.js';
import { dolphinHuntCardRect, computeDolphinMudRingActorScreenCoords } from './episodes/dolphinMudRing.js';

export * from './episodeData.js';
export * from './episodeFeatureFacts.js';
export * from './episodes/shared.js';
export * from './episodes/storyClock.js';
export * from './episodes/progress.js';
export * from './episodes/brinicle.js';
export * from './episodes/hydrothermal.js';
export * from './episodes/whalefall.js';
export * from './episodes/dvm.js';
export * from './episodes/bubbleNet.js';
export * from './episodes/orcaWaveWash.js';
export * from './episodes/brinePool.js';
export * from './episodes/barreleyeThief.js';
export * from './episodes/thresherWhip.js';
export * from './episodes/blueWhaleGulp.js';
export * from './episodes/iguanaColdDive.js';
export * from './episodes/swordfishBulletTime.js';
export * from './episodes/gannetPlungeDive.js';
export * from './episodes/cuttlefishHypnosis.js';
export * from './episodes/mantisShrimpStrike.js';
export * from './episodes/mantaRicochet.js';
export * from './episodes/electricRayBattery.js';
export * from './episodes/hammerheadBreathHold.js';
export * from './episodes/sailfishInvisibleSword.js';
export * from './episodes/octopusLongWatch.js';
export * from './episodes/humboldtSquidDoubleLife.js';
export * from './episodes/larvaceanMucusPalace.js';
export * from './episodes/coralSpawning.js';
export * from './episodes/dolphinMudRing.js';

/**
 * Screen-space rects an episode draws on its own canvas (Tier 4 cards, insets) that generic overlays
 * such as chapter spotlight badges must avoid. Empty for episodes without such rects.
 */
export function getEpisodeCanvasExclusions(
  ep: EpisodeState | null,
  w: number,
  h: number
): { x: number; y: number; w: number; h: number }[] {
  if (!ep) return [];
  if (ep.kind === 'octopus_long_watch') return [octopusBroodCardRect(w, h)];
  if (ep.kind === 'larvacean_mucus_palace') return [larvaceanCardRect(w, h)];
  if (ep.kind === 'coral_spawning') return [coralSpawningCardRect(w, h)];
  if (ep.kind === 'dolphin_mud_ring') return [dolphinHuntCardRect(w, h)];
  if (ep.kind === 'mantis_shrimp_strike') {
    const boxW = 152;
    const boxH = 204;
    return [{ x: w - boxW - 14, y: Math.max(96, Math.min(h - 142 - boxH, h * 0.5 - boxH * 0.5)), w: boxW, h: boxH }];
  }
  if (ep.kind === 'humboldt_squid_double_life') {
    return [humboldtCardRect(w, h)];
  }
  if (ep.kind !== 'sailfish_invisible_sword') return [];
  const rects: { x: number; y: number; w: number; h: number }[] = [];
  if (sailfishHuntCardAlpha(ep.topViewAlpha, w, h) > 0.05) rects.push(sailfishHuntCardRect(w, h));
  if (ep.topViewAlpha > 0.05) rects.push(sailfishTopViewRect(w, h));
  return rects;
}

/**
 * Pure single-source-of-truth world coordinate resolver for all 60 Rare Ocean Episode
 * spotlight features across Brinicle, Hydrothermal, Whale Fall, DVM, and Bubble-Net.
 * Shared by `simEngine` viewport checks, `OceanRenderer`, and unit tests.
 */
export function resolveEpisodeFeatureWorldPos(
  state: SimulationState,
  episode: RareEpisodeId,
  featureKey: EpisodeSpotlightFeatureKey,
  viewportWidth = 1280,
  viewportHeight = 800
): { x: number; depth: number; visible: boolean; creature?: CreatureInstance } {
  const ep = state.episode;
  if (!ep || ep.kind !== episode) {
    return { x: 0, depth: 0, visible: false };
  }

  const findNearest = (kinds: readonly string[]): { x: number; depth: number; creature: CreatureInstance } | null => {
    let best: { x: number; depth: number; creature: CreatureInstance } | null = null;
    let bestDist = Infinity;
    for (const c of state.creatures) {
      if (!kinds.includes(c.data.kind)) continue;
      const dist = Math.abs(c.x - ep.anchorX);
      if (dist < bestDist) {
        bestDist = dist;
        best = { x: c.x, depth: c.depth, creature: c };
      }
    }
    return best;
  };

  if (ep.kind === 'brinicle') {
    switch (featureKey) {
      case 'brinicle_sea_ice_rejection':
        return { x: ep.anchorX, depth: ep.ceilingDepth + 2, visible: true };
      case 'brinicle_supercooled_brine':
      case 'brinicle_density_plunge':
      case 'brinicle_crystal_tip':
        return { x: ep.anchorX, depth: ep.tipDepth, visible: true };
      case 'brinicle_ice_chimney':
      case 'brinicle_freezing_physics':
        return {
          x: ep.anchorX,
          depth: ep.ceilingDepth + (ep.tipDepth - ep.ceilingDepth) * 0.52,
          visible: true,
        };
      case 'brinicle_seabed_touchdown':
        return { x: ep.anchorX, depth: ep.shelfDepth - 3, visible: true };
      case 'brinicle_frost_web':
        return {
          x: ep.anchorX + Math.min(Math.max(40, ep.webRadiusPx * 0.65), 125),
          depth: ep.shelfDepth - 2,
          visible: true,
        };
      case 'brinicle_benthic_encase':
      case 'brinicle_haline_halo': {
        const benthic = findNearest(['sea_star', 'sea_urchin']);
        return benthic
          ? { x: benthic.x, depth: benthic.depth, visible: true, creature: benthic.creature }
          : { x: ep.anchorX - 88, depth: ep.shelfDepth - 2, visible: true };
      }
      case 'brinicle_icefish_dodge':
      case 'brinicle_icefish_escape': {
        const fish = findNearest(['icefish']);
        return fish
          ? { x: fish.x, depth: fish.depth, visible: true, creature: fish.creature }
          : { x: ep.anchorX + 120, depth: ep.shelfDepth - 14, visible: true };
      }
    }
  }

  if (ep.kind === 'hydrothermal') {
    const primary = ep.chimneys.find((c) => c.isPrimary) ?? ep.chimneys[0];
    const secondary = ep.chimneys.find((c) => !c.isPrimary) ?? primary;
    const primaryDx = primary?.dx ?? 0;
    const primaryHeightM = (primary?.heightPx ?? 148) / Math.max(1, state.pxPerMeter);
    const plumeHeightM = ep.plumeHeightPx / Math.max(1, state.pxPerMeter);
    switch (featureKey) {
      case 'vent_rift_crack':
        return { x: ep.anchorX + (secondary?.dx ?? -95), depth: ep.seafloorDepth - 4, visible: true };
      case 'vent_sulfide_chimney':
      case 'vent_pressure_wall':
        return {
          x: ep.anchorX + primaryDx,
          depth: ep.seafloorDepth - primaryHeightM * 0.45,
          visible: true,
        };
      case 'vent_supercritical_plume':
      case 'vent_thermal_gradient':
        return {
          x: ep.anchorX + primaryDx,
          depth: ep.seafloorDepth - primaryHeightM,
          visible: true,
        };
      case 'vent_black_smoke':
        return {
          x: ep.anchorX + primaryDx,
          depth: ep.seafloorDepth - primaryHeightM - plumeHeightM * 0.48,
          visible: true,
        };
      case 'vent_yeti_farming':
      case 'vent_goldilocks_zone': {
        const crab = findNearest(['yeti_crab']);
        return crab
          ? { x: crab.x, depth: crab.depth, visible: true, creature: crab.creature }
          : { x: ep.anchorX - 75, depth: ep.seafloorDepth - 4, visible: true };
      }
      case 'vent_bacteria_snow':
        return { x: ep.anchorX + 42, depth: ep.seafloorDepth - 15, visible: true };
      case 'vent_chemosynthesis':
      case 'vent_europa_blueprint': {
        const worm = findNearest(['giant_tube_worm']);
        return worm
          ? { x: worm.x, depth: worm.depth, visible: true, creature: worm.creature }
          : { x: ep.anchorX + 85, depth: ep.seafloorDepth - 8, visible: true };
      }
      case 'vent_ghost_octopus': {
        const octo = findNearest(['octopus', 'shrimp']);
        return octo
          ? { x: octo.x, depth: octo.depth, visible: true, creature: octo.creature }
          : { x: ep.anchorX + 135, depth: ep.seafloorDepth - 12, visible: true };
      }
    }
  }

  if (ep.kind === 'whalefall') {
    switch (featureKey) {
      case 'whalefall_pod_vigil':
      case 'whalefall_abyssal_sink':
        return { x: ep.anchorX, depth: ep.carcassDepth, visible: true };
      case 'whalefall_final_breath':
        return { x: ep.anchorX + 75, depth: Math.max(2, ep.carcassDepth - 3), visible: true };
      case 'whalefall_scent_plume':
        return { x: ep.anchorX + 125, depth: ep.seafloorDepth - 18, visible: true };
      case 'whalefall_scavengers': {
        const scav = findNearest(['shark', 'hagfish']);
        return scav
          ? { x: scav.x, depth: scav.depth, visible: true, creature: scav.creature }
          : { x: ep.anchorX - 65, depth: ep.seafloorDepth - 12, visible: true };
      }
      case 'whalefall_giant_isopods': {
        const iso = findNearest(['isopod', 'rattail']);
        return iso
          ? { x: iso.x, depth: iso.depth, visible: true, creature: iso.creature }
          : { x: ep.anchorX + 60, depth: ep.seafloorDepth - 5, visible: true };
      }
      case 'whalefall_ivory_skeleton':
      case 'whalefall_stepping_stone':
        return { x: ep.anchorX - 24, depth: ep.seafloorDepth - 6, visible: true };
      case 'whalefall_osedax':
      case 'whalefall_lipid_harvest':
        return { x: ep.anchorX + 14, depth: ep.seafloorDepth - 7, visible: true };
      case 'whalefall_sulfide_mats':
      case 'whalefall_reef':
        return { x: ep.anchorX + 42, depth: ep.seafloorDepth - 8, visible: true };
    }
  }

  if (ep.kind === 'dvm') {
    switch (featureKey) {
      case 'dvm_polar_dusk':
      case 'dvm_sleeping_predators':
      case 'dvm_dawn_alarm':
        return { x: ep.anchorX - 90, depth: Math.max(8, ep.isolumeDepthM - 34), visible: true };
      case 'dvm_isolume_elevator':
      case 'dvm_largest_migration':
      case 'dvm_predawn_retreat':
      case 'dvm_carbon_pump':
        return { x: ep.anchorX, depth: ep.isolumeDepthM, visible: true };
      case 'dvm_krill_vanguard': {
        const krill = findNearest(['krill']);
        return krill
          ? { x: krill.x, depth: krill.depth, visible: true, creature: krill.creature }
          : { x: ep.anchorX + 68, depth: Math.max(12, ep.isolumeDepthM - 20), visible: true };
      }
      case 'dvm_counter_illum':
      case 'dvm_swim_bladders': {
        const lant = findNearest(['lanternfish']);
        return lant
          ? { x: lant.x, depth: lant.depth, visible: true, creature: lant.creature }
          : { x: ep.anchorX - 42, depth: ep.isolumeDepthM + 4, visible: true };
      }
      case 'dvm_jellies_squids': {
        const gel = findNearest(['comb_jelly', 'jellyfish']);
        return gel
          ? { x: gel.x, depth: gel.depth, visible: true, creature: gel.creature }
          : { x: ep.anchorX + 85, depth: ep.isolumeDepthM + 22, visible: true };
      }
      case 'dvm_phantom_seafloor':
        return { x: ep.sonarEchoWaveX, depth: ep.isolumeDepthM, visible: true };
    }
  }

  if (ep.kind === 'bubble_net') {
    switch (featureKey) {
      case 'bubblenet_spiral_dive':
      case 'bubblenet_krill_baitball':
        return { x: ep.anchorX, depth: ep.baitballDepthM, visible: true };
      case 'bubblenet_flanker_guard':
        return { x: ep.anchorX - 78, depth: ep.flankerDepthM, visible: true };
      case 'bubblenet_boyle_curtain':
      case 'bubblenet_acoustic_wall':
        return {
          x: ep.anchorX + ep.spiralRadiusPx * 0.72,
          depth: (ep.baitballDepthM + ep.leadWhaleDepthM) * 0.5,
          visible: true,
        };
      case 'bubblenet_tightening_net':
        return {
          x: ep.anchorX - ep.spiralRadiusPx * 0.68,
          depth: ep.baitballDepthM + 4,
          visible: true,
        };
      case 'bubblenet_trumpet_call':
      case 'bubblenet_jaw_gape':
      case 'bubblenet_trumpet_lunge':
        return { x: ep.anchorX, depth: Math.max(2, ep.leadWhaleDepthM), visible: true };
      case 'bubblenet_clamped_pouch':
      case 'bubblenet_baleen_sieve':
      case 'bubblenet_tongue_press':
        return { x: ep.anchorX + 24, depth: Math.max(4, ep.leadWhaleDepthM), visible: true };
    }
  }

  if (ep.kind === 'orca_wave_wash') {
    const pxM = Math.max(1, state.pxPerMeter);
    const toWorld = (sx: number, sy: number, zm: number): { x: number; depth: number; visible: boolean } => ({
      x: ep.anchorX + sx,
      depth: state.cameraDepth + (sy * AERIAL_TILT_Y_SCALE - zm * AERIAL_Z_LIFT_PX_PER_M) / pxM,
      visible: true,
    });
    const spyMix = computeOrcaSpyCamMix(ep.storyTimeSec);
    const blendSideAnchor = (
      aerial: { x: number; depth: number; visible: boolean },
      sidePt: { readonly x: number; readonly y: number }
    ): { x: number; depth: number; visible: boolean } => {
      if (spyMix <= 0.001) return aerial;
      const sideX = state.cameraX + sidePt.x;
      const sideDepth = state.cameraDepth + (sidePt.y - viewportHeight * 0.44) / pxM;
      return {
        x: aerial.x + (sideX - aerial.x) * spyMix,
        depth: aerial.depth + (sideDepth - aerial.depth) * spyMix,
        visible: true,
      };
    };
    const lead = ep.pod[0];
    const midPod = ep.pod[1] ?? lead;
    switch (featureKey) {
      case 'orcawash_spy_hop':
      case 'orcawash_pulsed_calls': {
        const aerial = toWorld(lead?.x ?? -62, lead?.y ?? -12, lead?.z ?? 1.5);
        if (spyMix <= 0.001) return aerial;
        const sideLayout = computeOrcaSpyhopSideLayout(ep, viewportWidth, viewportHeight);
        return blendSideAnchor(aerial, sideLayout.leadAnchor);
      }
      case 'orcawash_submerged_apron': {
        const aerial = toWorld(ep.floeX - ep.floeHalfW, ep.floeY + ep.floeHalfH * 0.55, -1);
        if (spyMix <= 0.001) return aerial;
        const sideLayout = computeOrcaSpyhopSideLayout(ep, viewportWidth, viewportHeight);
        return blendSideAnchor(aerial, sideLayout.apronAnchor);
      }
      case 'orcawash_abreast_formation':
        return toWorld(midPod?.x ?? -180, 0, -1);
      case 'orcawash_kelvin_superposition':
        return toWorld(ep.waveActive ? ep.waveCrestX : (lead?.x ?? -90) + 32, 0, ep.waveAmplitudeM);
      case 'orcawash_first_fracture':
      case 'orcawash_shrinking_floe':
        return toWorld(ep.floeX - ep.floeHalfW * 0.4, ep.floeY, 0.4);
      case 'orcawash_sub_ice_dive':
        return toWorld(lead?.x ?? ep.floeX, lead?.y ?? -20, lead?.z ?? -6);
      case 'orcawash_wash_off':
        return toWorld(ep.sealX, ep.sealY, ep.sealZ);
      case 'orcawash_bubble_burst': {
        const ring = ep.bubbleRings[0];
        return toWorld(
          ring?.x ?? ep.floeX + ep.floeHalfW + 32,
          ring?.y ?? 0,
          0
        );
      }
      case 'orcawash_seal_escape':
        return toWorld(ep.sealX, ep.sealY, ep.sealZ);
      case 'orcawash_fast_ice_refuge':
        return ep.outcome === 'capture'
          ? toWorld(ep.captureX || ep.sealX, ep.captureY || ep.sealY, 0)
          : toWorld(ep.fastIceEdgeX + 26, 6, 1.0);
    }
  }

  if (ep.kind === 'brine_pool') {
    const leadEel = ep.eels.find((e) => e.phase === 'spasm' || e.phase === 'diving' || e.phase === 'recoil') ?? ep.eels[0];
    const floater = ep.floaters.find((f) => f.active) ?? ep.floaters[0];
    const rimCrab = ep.rimCrabs[0];
    const bubble = ep.methaneBubbles[0];
    switch (featureKey) {
      case 'brine_underwater_shore':
        return { x: ep.anchorX - ep.poolHalfWidthPx * 0.55, depth: ep.haloclineDepthM, visible: true };
      case 'brine_salt_diapir_rim':
        return { x: ep.anchorX + ep.poolHalfWidthPx + 36, depth: ep.haloclineDepthM - 1.5, visible: true };
      case 'brine_internal_wave':
        return { x: ep.anchorX + 24, depth: ep.haloclineDepthM, visible: true };
      case 'brine_buoyancy_bounce':
        return {
          x: ep.anchorX + (floater?.x ?? -22),
          depth: floater?.active ? floater.depthM : ep.haloclineDepthM - 1.2,
          visible: true,
        };
      case 'brine_density_wall':
        return { x: ep.anchorX + 68, depth: ep.haloclineDepthM + 0.6, visible: true };
      case 'brine_salt_beats_heat':
        return { x: ep.anchorX - 42, depth: ep.haloclineDepthM + 2.8, visible: true };
      case 'brine_eel_plunge':
      case 'brine_toxic_spasm':
      case 'brine_oxygen_recoil':
        return {
          x: ep.anchorX + (leadEel?.x ?? -20),
          depth: leadEel?.depthM ?? ep.haloclineDepthM - 2,
          visible: true,
        };
      case 'brine_mussel_ring':
        return { x: ep.anchorX - (ep.poolHalfWidthPx + 42), depth: ep.haloclineDepthM - 1.6, visible: true };
      case 'brine_rim_grazers':
        return {
          x: ep.anchorX + (rimCrab?.x ?? -(ep.poolHalfWidthPx + 28)),
          depth: rimCrab?.depthM ?? ep.haloclineDepthM - 1.4,
          visible: true,
        };
      case 'brine_methane_seep':
        return {
          x: ep.anchorX + (bubble?.x ?? ep.poolHalfWidthPx + 28),
          depth: bubble?.depthM ?? ep.haloclineDepthM - 5.5,
          visible: true,
        };
    }
  }

  if (ep.kind === 'barreleye_thief') {
    switch (featureKey) {
      case 'barreleye_nostril_illusion':
        return { x: ep.fishX + 58, depth: ep.fishDepthM + 1, visible: true };
      case 'barreleye_glass_dome':
      case 'barreleye_dome_deflect':
        return { x: ep.fishX + 26, depth: ep.fishDepthM - 7, visible: true };
      case 'barreleye_siphonophore_chandelier':
        return { x: ep.siphonophoreX, depth: ep.siphonophoreDepthM, visible: true };
      case 'barreleye_copepod_snare':
      case 'barreleye_counter_illum_break':
        return { x: ep.preyX, depth: ep.preyDepthM, visible: true };
      case 'barreleye_green_filter':
      case 'barreleye_optical_instrument':
        return { x: ep.eyeWorldX, depth: ep.eyeWorldDepthM - 10, visible: true };
      case 'barreleye_gimbal_rotate':
      case 'barreleye_eye_reset':
        return { x: ep.eyeWorldX, depth: ep.eyeWorldDepthM, visible: true };
      case 'barreleye_tentacle_part':
        return { x: ep.fishX + 42, depth: ep.fishDepthM - 10, visible: true };
      case 'barreleye_smooth_escape':
        return { x: ep.fishX, depth: ep.fishDepthM, visible: true };
    }
  }

  if (ep.kind === 'thresher_whip') {
    // Actors are drawn through the close-up lens; convert lens screen points back to world space.
    const layout = computeThresherScreenLayout(ep);
    const toWorld = (sx: number, sy: number) => ({
      ...thresherScreenToWorld(sx, sy, state, ep.sceneHeightPx),
      visible: true,
    });
    const L = layout.sharkScale;
    switch (featureKey) {
      case 'thresher_scythe_tail':
        return toWorld(layout.midTailX, layout.midTailY);
      case 'thresher_fullspeed_crack':
        return toWorld(layout.tipX, layout.tipY);
      case 'thresher_baitball_herd':
      case 'thresher_loose_scales':
        return toWorld(layout.ballX, layout.ballY);
      case 'thresher_stunned_drift':
        return toWorld(layout.strikeX, layout.strikeY);
      case 'thresher_pelagic_depth':
      case 'thresher_nose_pitch':
      case 'thresher_calm_harvest':
        return toWorld(layout.sharkX, layout.sharkY);
      case 'thresher_pectoral_brake':
        return toWorld(layout.sharkX + 12 * L * ep.sharkFacing, layout.sharkY + 30 * L);
      case 'thresher_spine_coil':
        return toWorld(layout.sharkX - 18 * L * ep.sharkFacing, layout.sharkY - 8 * L);
      case 'thresher_slowmo_replay':
        return toWorld(layout.sharkX, layout.sharkY);
      case 'thresher_cavitation_arc':
        return toWorld(layout.bubbleX, layout.bubbleY);
    }
  }

  if (ep.kind === 'blue_whale_gulp') {
    switch (featureKey) {
      case 'bluewhale_krill_swarm':
        return { x: ep.swarmX, depth: ep.swarmDepthM, visible: true };
      case 'bluewhale_scale':
        return { x: ep.whaleX, depth: ep.whaleDepthM, visible: true };
      case 'bluewhale_slow_heart':
      case 'bluewhale_two_bpm':
        return { x: ep.heartX, depth: ep.heartDepthM, visible: true };
      case 'bluewhale_fluke_power': {
        const tail = blueWhaleLocalToWorld(ep, -0.45, 0);
        return { x: tail.x, depth: tail.depthM, visible: true };
      }
      case 'bluewhale_side_roll': {
        const flipper = blueWhaleLocalToWorld(ep, 0.15, 0.06);
        return { x: flipper.x, depth: flipper.depthM, visible: true };
      }
      case 'bluewhale_jaw_drop':
      case 'bluewhale_daily_krill':
        return { x: ep.mouthX, depth: ep.mouthDepthM, visible: true };
      case 'bluewhale_pleats_unfold':
      case 'bluewhale_parachute':
        return { x: ep.pouchX, depth: ep.pouchDepthM, visible: true };
      case 'bluewhale_baleen_filter':
        return { x: ep.baleenX, depth: ep.baleenDepthM, visible: true };
      case 'bluewhale_spout': {
        const blowhole = blueWhaleLocalToWorld(ep, 0.33, -0.06);
        return { x: blowhole.x, depth: Math.max(-6, Math.min(blowhole.depthM, 0) - 6), visible: true };
      }
    }
  }

  if (ep.kind === 'iguana_cold_dive') {
    // Scene depths are real metres at the close-up zoom; convert to global-camera world depth.
    const toWorld = (x: number, depthM: number) => ({
      x,
      depth: iguanaSceneDepthToWorld(depthM, state.pxPerMeter, ep.scenePxPerM),
      visible: true,
    });
    const local = (lx: number, ly: number) => {
      const p = iguanaLocalToScene(ep, lx, ly);
      return toWorld(p.x, p.depthM);
    };
    switch (featureKey) {
      case 'iguana_only_sea_lizard':
      case 'iguana_black_skin':
      case 'iguana_heat_charge':
      case 'iguana_turn_back':
      case 'iguana_double_speed_warmup':
        return local(0, -0.02);
      case 'iguana_cold_current':
        return toWorld(0.62 * ep.sceneWidthPx, 1.8);
      case 'iguana_tail_scull':
        return local(-0.42, 0);
      case 'iguana_slow_heart':
        return local(0.08, 0.012);
      case 'iguana_claw_grip':
        return toWorld(ep.clawX, ep.clawDepthM);
      case 'iguana_three_point_teeth':
      case 'iguana_salt_sneeze':
      case 'iguana_salt_wig':
        return toWorld(ep.headX, ep.headDepthM);
    }
  }

  if (ep.kind === 'swordfish_bullet_time') {
    // Scene depths are real metres around the tracking camera; clamp anchors into the visible band.
    const toWorld = (x: number, depthM: number) => ({
      x,
      depth: swordfishSceneDepthToWorld(
        Math.max(ep.cameraDepthM - 10, Math.min(ep.cameraDepthM + 14, depthM)),
        ep.cameraDepthM,
        state.pxPerMeter,
        ep.scenePxPerM
      ),
      visible: true,
    });
    const local = (lx: number, ly: number) => {
      const p = swordfishLocalToScene(ep, lx, ly);
      return toWorld(p.x, p.depthM);
    };
    const target = ep.squid[0];
    switch (featureKey) {
      case 'swordfish_dawn_dive':
      case 'swordfish_cold_water':
        return local(-0.05, 0);
      case 'swordfish_scattering_layer':
        return toWorld(0.62 * ep.sceneWidthPx, ep.scatteringLayerDepthM);
      case 'swordfish_heater_organ':
        return toWorld(ep.heaterX, ep.heaterDepthM);
      case 'swordfish_heat_exchanger':
        return local(0.06, -0.004);
      case 'swordfish_cold_body':
        return local(-0.12, 0);
      case 'swordfish_cold_eye_view':
        return toWorld(ep.schoolX, ep.schoolDepthM);
      case 'swordfish_bullet_time':
        return target ? toWorld(target.x, target.depthM) : toWorld(ep.schoolX, ep.schoolDepthM);
      case 'swordfish_giant_eye':
        return toWorld(ep.eyeX, ep.eyeDepthM);
      case 'swordfish_flat_sword':
        return toWorld((ep.billBaseX + ep.billTipX) / 2, (ep.billBaseDepthM + ep.billTipDepthM) / 2);
      case 'swordfish_side_slash':
        return toWorld(ep.billTipX, ep.billTipDepthM);
      case 'swordfish_no_teeth':
        return local(0.2, 0.012);
    }
  }

  if (ep.kind === 'gannet_plunge_dive') {
    const birdX = ep.anchorX + ep.birdOffsetX;
    const toWorld = (x: number, altM: number) => ({
      x,
      depth: gannetAltToWorldDepth(altM, ep.cameraAltM, state.pxPerMeter, ep.scenePxPerM),
      visible: true,
    });
    switch (featureKey) {
      case 'gannet_cold_corridor':
        return toWorld(ep.anchorX - ep.sceneWidthPx * 0.16, -2.5);
      case 'gannet_dolphin_herd':
        return toWorld(ep.anchorX + ep.sceneWidthPx * 0.15, -8.5);
      case 'gannet_binocular_lock':
      case 'gannet_m_tuck':
      case 'gannet_airbag_inflate':
      case 'gannet_spear_entry':
      case 'gannet_underwater_flight':
      case 'gannet_underwater_gulp':
      case 'gannet_diving_heart':
      case 'gannet_buoyant_launch':
        return toWorld(birdX, ep.altM);
      case 'gannet_bubble_cone':
        return toWorld(ep.anchorX, Math.max(-5.5, ep.altM * 0.55));
      case 'gannet_squadron_rain':
        return toWorld(ep.anchorX - 180, -4.5);
    }
  }

  if (ep.kind === 'cuttlefish_hypnosis') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const zoom = 1 + ep.bulletBlend * 0.13;
    const pivotX = w * 0.54;
    const pivotY = h * 0.68;
    // Compact phone stage lift (plans/fixed/xray-pill-followup): spotlights follow the lifted stage.
    const lift = cuttlefishStageLift(w, h);
    const stageToWorld = (nx: number, ny: number) => {
      const zx = pivotX + (nx * w - pivotX) * zoom;
      const zy = pivotY + (ny * h - pivotY) * zoom - lift;
      return {
        x: ep.anchorX + (zx - w * 0.5),
        depth: state.cameraDepth + (zy - h * 0.44) / ppm,
        visible: true,
      };
    };
    switch (featureKey) {
      case 'cuttlefish_spencer_reef':
        return stageToWorld(0.55, 0.72);
      case 'cuttlefish_3d_papillae':
      case 'cuttlefish_w_pupil':
      case 'cuttlefish_skirt_fin':
      case 'cuttlefish_passing_cloud':
      case 'cuttlefish_neural_skin':
      case 'cuttlefish_arm_crown':
      case 'cuttlefish_cuttlebone_trim':
      case 'cuttlefish_instant_vanish':
        return stageToWorld(ep.cx, ep.cy);
      case 'cuttlefish_bullet_harpoon':
        return stageToWorld(
          ep.crabX > 0 ? (ep.cx + ep.crabX) * 0.52 : ep.cx + 0.14,
          ep.crabX > 0 ? (ep.cy + ep.crabY) * 0.52 : ep.cy + 0.05
        );
      case 'cuttlefish_dolphin_ambush':
        return stageToWorld(ep.dolphinActive ? ep.dolphinX : 0.75, ep.dolphinActive ? ep.dolphinY : 0.34);
      case 'cuttlefish_ink_pseudomorph':
        return stageToWorld(ep.inkActive ? ep.inkX : 0.46, ep.inkActive ? ep.inkY : 0.61);
    }
  }

  if (ep.kind === 'mantis_shrimp_strike') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const layout = computeMantisActorScreenCoords(ep, w, h);
    const screenToWorld = (sx: number, sy: number) => {
      const zx = layout.zoomPivotX + (sx - layout.zoomPivotX) * layout.zoom;
      const zy = layout.zoomPivotY + (sy - layout.zoomPivotY) * layout.zoom;
      return {
        x: ep.anchorX + (zx - w * 0.5),
        depth: state.cameraDepth + (zy - h * 0.44) / ppm,
        visible: true,
      };
    };
    switch (featureKey) {
      case 'mantis_gbr_reef':
        return screenToWorld(layout.arenaCenterX, layout.floorY - layout.L * 0.08);
      case 'mantis_16ch_barcode':
      case 'mantis_trinocular_lock':
        return screenToWorld(layout.shrimpX + 0.28 * layout.L, layout.shrimpY - 0.14 * layout.L);
      case 'mantis_extensor_load':
      case 'mantis_saddle_crossbow':
      case 'mantis_sclerite_latch':
        return screenToWorld(layout.shrimpX + 0.18 * layout.L, layout.shrimpY + 0.03 * layout.L);
      case 'mantis_lamsa_launch':
      case 'mantis_direct_hit1':
      case 'mantis_cavitation_hit2':
      case 'mantis_bouligand_survives':
        return screenToWorld(layout.contactX, layout.contactY);
      case 'mantis_burrow_feast':
      case 'mantis_meral_display':
        return screenToWorld(layout.shrimpX, layout.shrimpY);
    }
  }

  if (ep.kind === 'manta_ricochet') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const layout = computeMantaActorScreenCoords(ep, w, h);
    const screenToWorld = (sx: number, sy: number) => ({
      x: ep.anchorX + (sx - w * 0.5),
      depth: state.cameraDepth + (sy - h * 0.44) / ppm,
      visible: true,
    });
    switch (featureKey) {
      case 'manta_hanifaru_bay':
      case 'manta_tidal_culdesac':
        return screenToWorld(layout.planktonX, layout.planktonY);
      case 'manta_lobe_unfurl':
        return screenToWorld(layout.lobesX, layout.lobesY);
      case 'manta_barrel_roll':
      case 'manta_drafting_chain':
      case 'manta_cyclone_wall':
        return screenToWorld(layout.cx, layout.cy);
      case 'manta_ram_ventilation':
      case 'manta_ricochet_physics':
      case 'manta_micro_vortices':
      case 'manta_zero_clog':
        return screenToWorld(layout.mouthX, layout.mouthY);
      case 'manta_wing_radials':
        return screenToWorld(layout.wingX, layout.wingY);
      case 'manta_spiral_stomach':
        return screenToWorld(layout.stomachX, layout.stomachY);
    }
  }

  if (ep.kind === 'electric_ray_battery') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const layout = computeElectricRayActorScreenCoords(ep, w, h);
    const screenToWorld = (sx: number, sy: number) => {
      const zx = layout.zoomPivotX + (sx - layout.zoomPivotX) * layout.zoom;
      const zy = layout.zoomPivotY + (sy - layout.zoomPivotY) * layout.zoom;
      return {
        x: ep.anchorX + (zx - w * 0.5),
        depth: state.cameraDepth + (zy - h * 0.44) / ppm,
        visible: true,
      };
    };
    switch (featureKey) {
      case 'ray_sicily_seabed':
        return screenToWorld(layout.arenaCenterX, layout.floorY - layout.L * 0.08);
      case 'ray_sand_cloak':
      case 'ray_camouflage_reset':
        return screenToWorld(layout.rayX, layout.rayY + 0.02 * layout.L);
      case 'ray_lorenzini_sense':
        return screenToWorld(layout.snoutX, layout.snoutY);
      case 'ray_electric_organs':
      case 'ray_series_stack':
      case 'ray_battery_recharge':
        return screenToWorld(layout.organX, layout.organY);
      case 'ray_insulation_shield':
      case 'ray_sync_command':
        return screenToWorld(layout.spiracleX, layout.spiracleY);
      case 'ray_real_speed_shock':
      case 'ray_200v_dipole':
        return screenToWorld(layout.rayX + 0.14 * layout.L, layout.rayY - 0.1 * layout.L);
      case 'ray_whole_swallow':
        return screenToWorld(layout.mulletX, layout.mulletY);
    }
  }

  if (ep.kind === 'hammerhead_breath_hold') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const layout = computeHammerheadActorScreenCoords(ep, w, h);
    const screenToWorld = (sx: number, sy: number) => ({
      x: ep.anchorX + (sx - w * 0.5),
      depth: state.cameraDepth + (sy - h * 0.44) / ppm,
      visible: true,
    });
    switch (featureKey) {
      case 'hammerhead_seamount_school':
      case 'hammerhead_dusk_plunge':
      case 'hammerhead_thermocline_dive':
      case 'hammerhead_core_thermos':
      case 'hammerhead_surface_recharge':
        return screenToWorld(layout.sharkX, layout.sharkY);
      case 'hammerhead_cephalofoil_lift':
      case 'hammerhead_electro_sweep':
      case 'hammerhead_ampullae_lock':
        return screenToWorld(layout.cephalofoilX, layout.cephalofoilY);
      case 'hammerhead_gill_seal':
      case 'hammerhead_ascent_chill':
      case 'hammerhead_290m_gills_open':
        return screenToWorld(layout.gillX, layout.gillY);
      case 'hammerhead_squid_biolum':
        return screenToWorld(layout.squidX, layout.squidY);
    }
  }

  if (ep.kind === 'sailfish_invisible_sword') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const layout = computeSailfishActorScreenCoords(ep, w, h);
    const tvRect = sailfishTopViewRect(w, h);
    // The sailfish stage is drawn in screen space, so invert the renderer's exact world->screen
    // mapping (x = worldX - cameraX, y = depthToScreenY(...)) rather than assuming anchorX = w / 2.
    const screenToWorld = (sx: number, sy: number) => ({
      x: state.cameraX + sx,
      depth: state.cameraDepth + (sy - h * 0.44) / ppm,
      visible: true,
    });
    switch (featureKey) {
      case 'sailfish_pack_spot':
      case 'sailfish_active_attacker':
        return screenToWorld(layout.packX, layout.packY);
      case 'sailfish_small_school':
      case 'sailfish_calm_school':
        return screenToWorld(layout.ballX, layout.ballY);
      case 'sailfish_sails_up':
        return screenToWorld(layout.sailX, layout.sailY);
      case 'sailfish_bill_tip':
      case 'sailfish_slash_arc':
      case 'sailfish_scale_spray':
        return screenToWorld(layout.billTipX, layout.billTipY);
      case 'sailfish_dark_flash':
        return screenToWorld(layout.heroX, layout.heroY);
      case 'sailfish_top_view':
        return screenToWorld(tvRect.x + tvRect.w * 0.5, tvRect.y + tvRect.h * 0.5);
      case 'sailfish_wounded_straggler':
        return screenToWorld(layout.stragglerX, layout.stragglerY);
      case 'sailfish_myth_badge':
        return screenToWorld(w * 0.5, Math.max(96, h * 0.16));
    }
  }

  if (ep.kind === 'larvacean_mucus_palace') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const L = computeLarvaceanActorScreenCoords(ep, w, h);
    // Screen-space stage: invert the renderer's exact world->screen mapping (see the sailfish resolver).
    const screenToWorld = (sx: number, sy: number) => ({
      x: state.cameraX + sx,
      depth: state.cameraDepth + (sy - h * 0.44) / ppm,
      visible: true,
    });
    switch (featureKey) {
      case 'larvacean_outer_house':
      case 'larvacean_clogged_screen':
        return screenToWorld(L.screenX, L.screenY);
      case 'larvacean_architect':
      case 'larvacean_tail_pump':
        return screenToWorld(L.heroX, L.heroY);
      case 'larvacean_inner_filter':
        return screenToWorld(L.innerCx, L.innerCy - L.innerRy * 0.6);
      case 'larvacean_coarse_screens':
        return screenToWorld(L.houseCx - L.houseRx * 0.7, L.houseCy + L.houseRy * 0.3);
      case 'larvacean_food_stream':
        return screenToWorld(L.mouthX, L.mouthY);
      case 'larvacean_getaway':
      case 'larvacean_new_house':
        return screenToWorld(L.budX, L.budY);
      case 'larvacean_sinker_fall':
        return screenToWorld(L.sinkerX, L.sinkerY);
      case 'larvacean_midwater_diner':
        return screenToWorld(L.diverX, L.diverRestY);
      case 'larvacean_seafloor_diner':
        return screenToWorld(L.cucumberX, L.cucumberY);
    }
  }

  if (ep.kind === 'octopus_long_watch') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const layout = computeOctopusActorScreenCoords(ep, w, h);
    // Screen-space stage: invert the renderer's exact world->screen mapping (see the sailfish resolver).
    const screenToWorld = (sx: number, sy: number) => ({
      x: state.cameraX + sx,
      depth: state.cameraDepth + (sy - h * 0.44) / ppm,
      visible: true,
    });
    switch (featureKey) {
      case 'octopus_web_pounce':
        return screenToWorld(layout.crabX, layout.crabY);
      case 'octopus_shell_drill':
        return screenToWorld(layout.heroX, layout.heroY);
      case 'octopus_midden':
        return screenToWorld(layout.middenX, layout.middenY);
      case 'octopus_den_squeeze':
      case 'octopus_last_watch':
        return screenToWorld(layout.mantleX, layout.mantleY);
      case 'octopus_egg_strings':
      case 'octopus_embryo_eyes':
        return screenToWorld(layout.frontStringX, layout.frontStringY);
      case 'octopus_hunting_stops':
        return screenToWorld(layout.denCx - layout.denRx * 0.82, layout.denCy + layout.denRy * 0.35);
      case 'octopus_siphon_jets':
        return screenToWorld(layout.siphonX, layout.siphonY);
      case 'octopus_egg_thief':
        return screenToWorld(layout.thiefX, layout.thiefY);
      case 'octopus_hatchling_rise':
        return screenToWorld(layout.spiralX, layout.spiralY);
      case 'octopus_moon_light':
        return screenToWorld(layout.moonX, layout.moonY);
    }
  }

  if (ep.kind === 'humboldt_squid_double_life') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const layout = computeHumboldtActorScreenCoords(ep, w, h);
    const screenToWorld = (sx: number, sy: number) => ({
      x: state.cameraX + sx,
      depth: state.cameraDepth + (sy - h * 0.44) / ppm,
      visible: true,
    });
    switch (featureKey) {
      case 'humboldt_hero_mantle':
      case 'humboldt_depth_climb':
        return screenToWorld(layout.mantleX, layout.mantleY);
      case 'humboldt_neighbour_glow':
      case 'humboldt_flash_signal':
        return screenToWorld(layout.neighbourX, layout.neighbourY);
      case 'humboldt_o2_gradient':
        return screenToWorld(w * 0.16, h * 0.56);
      case 'humboldt_jet_funnel':
        return screenToWorld(layout.funnelX, layout.funnelY);
      case 'humboldt_lanternfish_col':
        return screenToWorld(layout.lanternfishX, layout.lanternfishY);
      case 'humboldt_tentacle_clubs':
        return screenToWorld(layout.beakX - layout.L * 0.26, layout.beakY);
      case 'humboldt_beak_handoff':
        return screenToWorld(layout.beakX, layout.beakY);
      case 'humboldt_water_push':
        return screenToWorld(layout.heroX + layout.L * 0.22, layout.heroY);
      case 'humboldt_ink_cloud':
        return screenToWorld(layout.inkX, layout.inkY);
      case 'humboldt_whale_jaw':
        return screenToWorld(layout.whaleJawX, layout.whaleJawY);
    }
  }

  if (ep.kind === 'coral_spawning') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const layout = computeCoralSpawningActorScreenCoords(ep, w, h);
    const screenToWorld = (sx: number, sy: number) => ({
      x: state.cameraX + sx,
      depth: state.cameraDepth + (sy - h * 0.44) / ppm,
      visible: true,
    });
    switch (featureKey) {
      case 'coral_moonlight_cue':
        return screenToWorld(layout.moonX, layout.moonY + 46);
      case 'coral_cryptochrome_ring':
      case 'coral_bundle_setting':
      case 'coral_polyp_erupt':
        return screenToWorld(layout.polypX, layout.polypY);
      case 'coral_spring_warmth':
      case 'coral_colony_sync':
        return screenToWorld(layout.colonyX, layout.colonyY);
      case 'coral_lipid_droplets':
      case 'coral_upward_snow':
        return screenToWorld(layout.bundleX, layout.bundleY);
      case 'coral_predator_swamp':
        return screenToWorld(layout.fishX, layout.fishY);
      case 'coral_surface_slick':
        return screenToWorld(layout.slickX, layout.slickY);
      case 'coral_planula_swim':
      case 'coral_algae_settle':
        return screenToWorld(layout.planulaX, layout.planulaY);
    }
  }

  if (ep.kind === 'dolphin_mud_ring') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const layout = computeDolphinMudRingActorScreenCoords(ep, w, h);
    const screenToWorld = (sx: number, sy: number) => ({
      x: state.cameraX + sx,
      depth: state.cameraDepth + (sy - h * 0.44) / ppm,
      visible: true,
    });
    switch (featureKey) {
      case 'dolphin_shallow_bank':
      case 'dolphin_mud_settles':
        return screenToWorld(layout.siltX, layout.seafloorY - 22);
      case 'dolphin_blowhole_breath':
      case 'dolphin_ring_maker_spin':
      case 'dolphin_melon_sonar':
      case 'dolphin_rare_skill':
        return screenToWorld(layout.heroX, layout.heroY);
      case 'dolphin_mullet_school':
      case 'dolphin_airborne_leap':
        return screenToWorld(layout.mulletX, layout.mulletY);
      case 'dolphin_silt_wall':
      case 'dolphin_ring_closes':
        return screenToWorld(layout.siltX, layout.siltY);
      case 'dolphin_pan_bone_jaw':
      case 'dolphin_share_catches':
        return screenToWorld(layout.catcherX, layout.catcherY);
    }
  }

  return { x: 0, depth: 0, visible: false };
}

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
