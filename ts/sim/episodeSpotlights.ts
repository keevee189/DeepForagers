import { getEpisodeStoryTime } from '../episodes.js';
import { isCompactCanvas } from '../render/hudLayout.js';
import type {
  EpisodeSpotlightFeatureKey,
  RareEpisodeId,
  SimulationState,
} from '../types.js';
import {
  type PhenomenonSpotlightSpec,
  type SimEvent,
  type SimRuntime,
  triggerPhenomenonSpotlight,
} from './runtime.js';

interface EpisodeSpotlightBeat {
  episode: RareEpisodeId;
  chapter: 0 | 1 | 2 | 3;
  minElapsedSec: number;
  featureKey: EpisodeSpotlightFeatureKey;
  badgeText: string;
  xrayOffBadgeText?: string;
  /** Phones show only the circle: the name tag would cover another label that says nearly the same. */
  hideBadgeOnPhones?: true;
  /** Runs only on phones (upright <= 640 px wide or landscape phone) where animal names are skipped. */
  phonesOnly?: true;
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
  { episode: 'hydrothermal', chapter: 1, minElapsedSec: 16.5, featureKey: 'vent_supercritical_plume', badgeText: '', accent: '#fb923c', radiusPx: 86 },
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
  { episode: 'dvm', chapter: 2, minElapsedSec: 66.0, featureKey: 'dvm_sleeping_predators', badgeText: 'Snoozing Top Predators 💤', phonesOnly: true, accent: '#93c5fd', radiusPx: 88 },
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
  { episode: 'sailfish_invisible_sword', chapter: 0, minElapsedSec: 1.5, featureKey: 'sailfish_pack_spot', badgeText: 'Yucatán Pack • 6 Hunters', accent: '#38e8ff', radiusPx: 96, hideBadgeOnPhones: true },
  { episode: 'sailfish_invisible_sword', chapter: 0, minElapsedSec: 9.0, featureKey: 'sailfish_small_school', badgeText: 'Small School Split Off', accent: '#fde047', radiusPx: 86, hideBadgeOnPhones: true },
  { episode: 'sailfish_invisible_sword', chapter: 0, minElapsedSec: 17.5, featureKey: 'sailfish_sails_up', badgeText: 'Dorsal Sails Flared Open', xrayOffBadgeText: 'Sail Rays • Press X', accent: '#60a5fa', radiusPx: 82 },
  { episode: 'sailfish_invisible_sword', chapter: 1, minElapsedSec: 27.5, featureKey: 'sailfish_bill_tip', badgeText: 'Thin Bill • ~0.28 s Stealth', accent: '#fde047', radiusPx: 72 },
  { episode: 'sailfish_invisible_sword', chapter: 1, minElapsedSec: 36.5, featureKey: 'sailfish_calm_school', badgeText: 'No Flinch • Calm School', accent: '#38e8ff', radiusPx: 92 },
  { episode: 'sailfish_invisible_sword', chapter: 1, minElapsedSec: 47.5, featureKey: 'sailfish_dark_flash', badgeText: 'Dark Flank Flash • Before Attack', accent: '#fb923c', radiusPx: 84 },
  { episode: 'sailfish_invisible_sword', chapter: 2, minElapsedSec: 65.5, featureKey: 'sailfish_slash_arc', badgeText: 'Bill Tip ~6 m/s • ~13 g', xrayOffBadgeText: 'Rostrum Teeth • Press X', accent: '#fde047', radiusPx: 82, hideBadgeOnPhones: true },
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
  { episode: 'coral_spawning', chapter: 0, minElapsedSec: 1.5, featureKey: 'coral_moonlight_cue', badgeText: '475 nm Moonlight Cue', accent: '#38bdf8', radiusPx: 88, hideBadgeOnPhones: true },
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

export function stepEpisodeChapterSpotlights(
  s: SimulationState,
  runtime: SimRuntime,
  events: SimEvent[],
  viewportWidth?: number,
  viewportHeight?: number
): void {
  const ep = s.episode;
  if (!ep || s.activeSpotlight !== null || runtime.spotlightCooldownSec > 0) {
    return;
  }
  const phoneViewport =
    viewportWidth !== undefined && isCompactCanvas(viewportWidth, viewportHeight);
  for (const beat of EPISODE_SPOTLIGHT_BEATS) {
    if (beat.episode !== ep.kind || beat.chapter !== ep.chapter) continue;
    if (beat.phonesOnly && !phoneViewport) continue;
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
    triggerEpisodeFeatureSpotlight(s, runtime, events, beat.episode, beat.featureKey, badge, accent, beat.radiusPx, beat.hideBadgeOnPhones);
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
  radiusPx = 82,
  hideBadgeOnPhones = false
): boolean {
  return triggerPhenomenonSpotlight(s, runtime, events, {
    id: featureKey,
    badgeText,
    accent,
    radiusPx,
    hideBadgeOnPhones,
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

export function triggerSpotlightOrPopup(
  s: SimulationState,
  runtime: SimRuntime,
  events: SimEvent[],
  spec: PhenomenonSpotlightSpec,
  _popupX: number,
  _popupDepth: number,
  _popupText: string,
  _popupColor: string
): void {
  if (!s.triggeredMilestones.has(spec.id)) {
    triggerPhenomenonSpotlight(s, runtime, events, spec);
  }
}
