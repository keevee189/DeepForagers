/**
 * @fileoverview Shared TypeScript domain types for Living Ocean Atlas.
 * Defines diver species, dive state-machine phases, prey & wildlife catalogs, Rare Episode
 * states, contiguous bathymetry nodes, particle/coda effects, and the root `SimulationState`.
 */

export type DiverSpecies = 'whale' | 'seal' | 'weddell' | 'narwhal' | 'penguin' | 'leatherback' | 'beaked_whale' | 'bluefin_tuna';
export type PolarRegion = 'antarctic' | 'arctic' | 'both' | 'north_atlantic' | 'north_pacific';

/** How deep an expedition goes, for the Atlas Depth view. */
export interface DepthRangeM {
  /** Shallowest point in meters (negative = sky above the waterline, e.g. -30 for Cape Gannet). */
  readonly minDepthM: number;
  /** Deepest operating/foraging point in meters (positive underwater). */
  readonly maxDepthM: number;
  /** Ruler text for stories that deliberately show no bare depth number (e.g. `Shallow den`). */
  readonly cursorLabel?: string;
}

export interface GeoLocation {
  name: string;
  region: string;
  lat: number;
  lon: number;
  targetZoom: number;
  whyHere: string;
}

export type NarrationCueId =
  | 'brinicle_ch0'
  | 'brinicle_ch1'
  | 'brinicle_ch2'
  | 'brinicle_ch3'
  | 'hydrothermal_ch0'
  | 'hydrothermal_ch1'
  | 'hydrothermal_ch2'
  | 'hydrothermal_ch3'
  | 'whalefall_ch0'
  | 'whalefall_ch1'
  | 'whalefall_ch2'
  | 'whalefall_ch3'
  | 'dvm_ch0'
  | 'dvm_ch1'
  | 'dvm_ch2'
  | 'dvm_ch3'
  | 'bubble_net_ch0'
  | 'bubble_net_ch1'
  | 'bubble_net_ch2'
  | 'bubble_net_ch3'
  | 'orca_wave_wash_ch0'
  | 'orca_wave_wash_ch1'
  | 'orca_wave_wash_ch2'
  | 'orca_wave_wash_ch3'
  | 'orca_wave_wash_ch3_capture'
  | 'brine_pool_ch0'
  | 'brine_pool_ch1'
  | 'brine_pool_ch2'
  | 'brine_pool_ch3'
  | 'barreleye_thief_ch0'
  | 'barreleye_thief_ch1'
  | 'barreleye_thief_ch2'
  | 'barreleye_thief_ch3'
  | 'thresher_whip_ch0'
  | 'thresher_whip_ch1'
  | 'thresher_whip_ch2'
  | 'thresher_whip_ch3'
  | 'blue_whale_gulp_ch0'
  | 'blue_whale_gulp_ch1'
  | 'blue_whale_gulp_ch2'
  | 'blue_whale_gulp_ch3'
  | 'iguana_cold_dive_ch0'
  | 'iguana_cold_dive_ch1'
  | 'iguana_cold_dive_ch2'
  | 'iguana_cold_dive_ch3'
  | 'swordfish_bullet_time_ch0'
  | 'swordfish_bullet_time_ch1'
  | 'swordfish_bullet_time_ch2'
  | 'swordfish_bullet_time_ch3'
  | 'gannet_plunge_dive_ch0'
  | 'gannet_plunge_dive_ch1'
  | 'gannet_plunge_dive_ch2'
  | 'gannet_plunge_dive_ch3'
  | 'cuttlefish_hypnosis_ch0'
  | 'cuttlefish_hypnosis_ch1'
  | 'cuttlefish_hypnosis_ch2'
  | 'cuttlefish_hypnosis_ch3'
  | 'mantis_shrimp_strike_ch0'
  | 'mantis_shrimp_strike_ch1'
  | 'mantis_shrimp_strike_ch2'
  | 'mantis_shrimp_strike_ch3'
  | 'manta_ricochet_ch0'
  | 'manta_ricochet_ch1'
  | 'manta_ricochet_ch2'
  | 'manta_ricochet_ch3'
  | 'electric_ray_battery_ch0'
  | 'electric_ray_battery_ch1'
  | 'electric_ray_battery_ch2'
  | 'electric_ray_battery_ch3'
  | 'hammerhead_breath_hold_ch0'
  | 'hammerhead_breath_hold_ch1'
  | 'hammerhead_breath_hold_ch2'
  | 'hammerhead_breath_hold_ch3'
  | 'sailfish_invisible_sword_ch0'
  | 'sailfish_invisible_sword_ch1'
  | 'sailfish_invisible_sword_ch2'
  | 'sailfish_invisible_sword_ch3'
  | 'octopus_long_watch_ch0'
  | 'octopus_long_watch_ch1'
  | 'octopus_long_watch_ch2'
  | 'octopus_long_watch_ch3'
  | 'humboldt_squid_double_life_ch0'
  | 'humboldt_squid_double_life_ch1'
  | 'humboldt_squid_double_life_ch2'
  | 'humboldt_squid_double_life_ch3'
  | 'larvacean_mucus_palace_ch0'
  | 'larvacean_mucus_palace_ch1'
  | 'larvacean_mucus_palace_ch2'
  | 'larvacean_mucus_palace_ch3'
  | 'coral_spawning_ch0'
  | 'coral_spawning_ch1'
  | 'coral_spawning_ch2'
  | 'coral_spawning_ch3'
  | 'dolphin_mud_ring_ch0'
  | 'dolphin_mud_ring_ch1'
  | 'dolphin_mud_ring_ch2'
  | 'dolphin_mud_ring_ch3'
  | 'launch_whale'
  | 'launch_seal'
  | 'launch_weddell'
  | 'launch_narwhal'
  | 'launch_penguin'
  | 'launch_leatherback'
  | 'launch_beaked_whale'
  | 'launch_bluefin_tuna'
  | 'adapt_whale_lungs'
  | 'adapt_whale_spermaceti'
  | 'adapt_whale_midnight'
  | 'adapt_seal_vaso'
  | 'adapt_seal_bradycardia'
  | 'adapt_seal_record'
  | 'adapt_weddell_spleen'
  | 'adapt_weddell_trill'
  | 'adapt_narwhal_sonar'
  | 'adapt_narwhal_tusk'
  | 'adapt_penguin_vision'
  | 'adapt_penguin_airsacs'
  | 'adapt_penguin_hypoxia'
  | 'adapt_leatherback_warmth'
  | 'adapt_leatherback_shell'
  | 'adapt_leatherback_deep'
  | 'adapt_beaked_lungs'
  | 'adapt_beaked_sonar'
  | 'adapt_beaked_deep'
  | 'adapt_bluefin_rete'
  | 'sleep_whale'
  | 'sleep_seal'
  | 'sleep_weddell'
  | 'sleep_narwhal'
  | 'sleep_penguin'
  | 'sleep_leatherback'
  | 'sleep_beaked_whale'
  | 'sleep_bluefin_tuna'
  | 'hunt_colossal'
  | 'hunt_whale_pelagic'
  | 'hunt_whale_benthic'
  | 'hunt_seal_pelagic'
  | 'hunt_seal_benthic'
  | 'hunt_weddell_ice'
  | 'hunt_narwhal_trench'
  | 'hunt_penguin_silverfish'
  | 'hunt_penguin_deep'
  | 'hunt_leatherback_pelagic'
  | 'hunt_beaked_pelagic'
  | 'hunt_bluefin_pelagic'
  | 'dodge_penguin_leopard'
  | 'return_whale'
  | 'return_seal'
  | 'return_weddell'
  | 'return_narwhal'
  | 'return_penguin'
  | 'return_leatherback'
  | 'return_beaked_whale'
  | 'return_bluefin_tuna'
  | 'return_sleep'
  | 'meet_kame_name';

export type EpisodeFeatureId =
  | 'brinicle_chimney'
  | 'black_smoker'
  | 'whalefall_reef'
  | 'dvm_layer'
  | 'bubble_net_pod'
  | 'orca_wave_pod'
  | 'orca_wave_seal'
  | 'orca_wave_crest'
  | 'orca_wave_floe'
  | 'brine_halocline'
  | 'brine_eel'
  | 'brine_mussels'
  | 'brine_seep'
  | 'brine_predator'
  | 'barreleye_dome'
  | 'barreleye_eyes'
  | 'barreleye_siphonophore'
  | 'barreleye_prey'
  | 'thresher_tail'
  | 'thresher_cavitation'
  | 'thresher_pectorals'
  | 'thresher_baitball'
  | 'bluewhale_pouch'
  | 'bluewhale_baleen'
  | 'bluewhale_krill'
  | 'bluewhale_heart'
  | 'iguana_body'
  | 'iguana_claws'
  | 'iguana_salt_gland'
  | 'iguana_algae'
  | 'swordfish_heater'
  | 'swordfish_eye'
  | 'swordfish_bill'
  | 'swordfish_squid'
  | 'gannet_airbags'
  | 'gannet_beak_skull'
  | 'gannet_wings'
  | 'gannet_baitball'
  | 'cuttlefish_skin'
  | 'cuttlefish_cuttlebone'
  | 'cuttlefish_tentacles'
  | 'cuttlefish_ink_decoy'
  | 'mantis_saddle_spring'
  | 'mantis_dactyl_club'
  | 'mantis_cavitation_flash'
  | 'mantis_trinocular_eyes'
  | 'manta_cephalic_lobes'
  | 'manta_ricochet_lobes'
  | 'manta_pectoral_wings'
  | 'manta_plankton_bloom'
  | 'electric_ray_organs'
  | 'electric_ray_lorenzini'
  | 'electric_ray_dipole'
  | 'electric_ray_spiracles'
  | 'hammerhead_hero'
  | 'hammerhead_cephalofoil'
  | 'hammerhead_gills'
  | 'hammerhead_squid'
  | 'sailfish_sail'
  | 'sailfish_bill'
  | 'sailfish_pack'
  | 'sailfish_sardines'
  | 'octopus_mother'
  | 'octopus_optic_glands'
  | 'octopus_egg_strings'
  | 'octopus_hatchlings'
  | 'humboldt_squid'
  | 'humboldt_beak'
  | 'humboldt_lanternfish'
  | 'humboldt_sperm_whale'
  | 'larvacean_hero'
  | 'larvacean_house'
  | 'larvacean_sinker'
  | 'coral_polyp_colony'
  | 'coral_cryptochrome'
  | 'coral_egg_bundle'
  | 'coral_planula'
  | 'dolphin_ring_maker'
  | 'dolphin_catcher'
  | 'dolphin_leaping_mullet'
  | 'dolphin_mud_curtain';

export type HoveredTarget =
  | { kind: 'hero' }
  | { kind: 'prey' }
  | { kind: 'creature'; creatureId: string }
  | {
      kind: 'episode_feature';
      featureId: EpisodeFeatureId;
      /**
       * Set on a pod/school member that shares the hero's feature (same fact card) but is not the designated
       * hero individual, so it never triggers the 2× X-Ray Inspect Zoom (`plans/fixes/hero-inspect-zoom`).
       */
      groupMember?: true;
    };

export type RareEpisodeId =
  | 'brinicle'
  | 'hydrothermal'
  | 'whalefall'
  | 'dvm'
  | 'bubble_net'
  | 'orca_wave_wash'
  | 'brine_pool'
  | 'barreleye_thief'
  | 'thresher_whip'
  | 'blue_whale_gulp'
  | 'iguana_cold_dive'
  | 'swordfish_bullet_time'
  | 'gannet_plunge_dive'
  | 'cuttlefish_hypnosis'
  | 'mantis_shrimp_strike'
  | 'manta_ricochet'
  | 'electric_ray_battery'
  | 'hammerhead_breath_hold'
  | 'sailfish_invisible_sword'
  | 'octopus_long_watch'
  | 'humboldt_squid_double_life'
  | 'larvacean_mucus_palace'
  | 'coral_spawning'
  | 'dolphin_mud_ring';
export type DiveMode = 'random' | 'typical' | 'deep' | 'sleep' | RareEpisodeId;

export type DivePhase =
  | 'IDLE'
  | 'BREACHING'
  | 'BREATHING'
  | 'FLUKING'
  | 'DESCENDING'
  | 'FORAGING'
  | 'SLEEPING'
  | 'HUNTING'
  | 'REPOSITIONING'
  | 'ASCENDING'
  | 'SURFACING'
  | 'COMPLETE';

export type GuideTab = 'prey' | 'neighbors' | 'adaptations';

export type OceanZoneId = 'surface' | 'sunlight' | 'twilight' | 'midnight';

export interface OceanZone {
  id: OceanZoneId;
  name: string;
  range: string;
  minDepth: number;
  maxDepth: number;
  dotColor: string;
  lightLabel: string;
}

export type PreyType = 'typical' | 'colossal';
export type PreyHabitat = 'pelagic' | 'benthic';
export type PreyGuild = 'mesopelagic' | 'benthic' | 'cephalopod';
export type StruggleLevel = 'none' | 'medium' | 'epic';

export interface PreyItem {
  id: string;
  name: string;
  emoji: string;
  type: PreyType;
  habitat: PreyHabitat;
  struggleLevel: StruggleLevel;
  minDepth: number;
  maxDepth: number;
  color: string;
  accent: string;
  size: number;
  description: string;
  huntFact: string;
  whaleInteraction: string;
  sealInteraction: string;
  weddellInteraction?: string;
  narwhalInteraction?: string;
  penguinInteraction?: string;
  leatherbackInteraction?: string;
  beakedWhaleInteraction?: string;
  bluefinTunaInteraction?: string;
  region?: PolarRegion;
}

export type WildlifeKind =
  | 'penguin'
  | 'krill'
  | 'seal'
  | 'crabeater_seal'
  | 'leopard_seal'
  | 'orca'
  | 'comb_jelly'
  | 'lanternfish'
  | 'icefish'
  | 'shark'
  | 'bottlenose_whale'
  | 'dragonfish'
  | 'sea_spider'
  | 'dumbo'
  | 'jellyfish'
  | 'elephant_seal'
  | 'sperm_whale'
  | 'beluga'
  | 'greenland_shark'
  | 'ringed_seal'
  | 'sea_star'
  | 'sea_urchin'
  | 'yeti_crab'
  | 'vent_octopus'
  | 'vent_shrimp'
  | 'hagfish'
  | 'giant_isopod'
  | 'rattail_fish'
  | 'osedax_worm';

export interface WildlifeItem {
  id: string;
  name: string;
  /** Short encounter label shown on the animal's highlight circle (not in the splash). */
  shortName: string;
  /** Whether the animal is well known (breaks rarity ties within the same depth zone). */
  wellKnown: boolean;
  emoji: string;
  kind: WildlifeKind;
  minDepth: number;
  maxDepth: number;
  color: string;
  accent: string;
  speed: number;
  size: number;
  zoneLabel: string;
  description: string;
  whaleInteraction: string;
  sealInteraction: string;
  weddellInteraction?: string;
  narwhalInteraction?: string;
  penguinInteraction?: string;
  leatherbackInteraction?: string;
  beakedWhaleInteraction?: string;
  bluefinTunaInteraction?: string;
  region?: PolarRegion;
  episodeOnly?: RareEpisodeId;
}

export interface WhaleAdaptation {
  diver: DiverSpecies;
  emoji: string;
  title: string;
  depth: string;
  text: string;
}

export interface DescentMilestone {
  depth: number;
  phase: string;
  icon: string;
  title: string;
  text: string;
}

export interface GlideState {
  active: boolean;
  glideFactor: number;
  flukeEffortPct: number;
  oxygenSavingsPct: number;
  thresholdDepthM: number;
}

// ==================== LIVE SIMULATION ENTITIES & STATE ====================

export interface HeroState {
  x: number;
  depth: number;
  angle: number;
  facing: 1 | -1;
  scale: number;
  swimFreq: number;
  swimPhase?: number;
  glideFactor?: number;
  flukeEffortPct?: number;
  jawOpen: number;
  upsideDown: boolean;
  spermacetiCool: number;
  vasoconstriction: number;
  whiskerGlow: number;
  spleenContraction?: number;
  trillGlow?: number;
  tuskPulse?: number;
  sleepHemisphere?: 'left' | 'right';
  plumageAirCoat?: number;
  microBubbleBoost?: number;
  penguinPose?: 'stand' | 'plunge' | 'swim' | 'slide';
  penguinAirLiftPx?: number;
  penguinEyesClosed?: boolean;
  gulpProgress?: number;
  stomachFill?: number;
  tracheaFlatten?: number;
  flipperTuck?: number;
  suctionProgress?: number;
  finLockProgress?: number;
  grooveFold?: number;
  heartTempC?: number;
  muscleTempC?: number;
  sonarActive?: boolean;
  lungVolume: number;
  heartPhase: number;
  sonarFlash: number;
  oxygen: number;
  bpm: number;
}

export interface PreyInstance {
  data: PreyItem;
  x: number;
  depth: number;
  facing: 1 | -1;
  visible: boolean;
  caught: boolean;
  tugTimer: number;
  inked: boolean;
  mantleExpand: number;
  lastJetBurst: boolean;
  angle?: number;
  hopJetting?: boolean;
  revealAlpha?: number;
  spawnGapPx?: number;
}

export interface BenthicPreyMotion {
  speedPxPerSec: number;
  depth: number;
  pitchRad: number;
  mantleExpand: number;
  isBursting: boolean;
  kickSilt: boolean;
}

export interface BenthicDiverTarget {
  targetDepth: number;
  maxSafeDepth: number;
  targetPitchRad: number;
  effectiveFloorDepth: number;
  isLunging: boolean;
}

export interface CreatureInstance {
  /** Monotonic per-spawn instance identifier so spotlight anchors stay locked onto one specific creature. */
  uid?: number;
  data: WildlifeItem;
  x: number;
  depth: number;
  vx: number;
  vy: number;
  phase: number;
  interacted: boolean;
  flashTimer: number;
  /** Countdown for the green discovery ring shown only after a click on the animal. */
  clickRingTimer?: number;
  baseSpeed?: number;     // Natural cruise speed (px/s) for smooth recovery after yielding or darting
  yieldFactor?: number;   // Smoothed proximity slowdown multiplier (0.42..1.0)
  evadeSide?: -1 | 0 | 1; // Latched orthogonal escape side relative to diver velocity normal
  evadeUrgency?: number;  // Smoothed active corridor-evasion intensity (0..1)
  visualPitch?: number;   // Smoothed clamped swim pitch angle in radians (-0.55..0.55)
  frozenProgress?: number; // 0..1 encasement halo during Antarctic Brinicle episode
  alarmTimer?: number;    // 0..4.2s bioluminescent "burglar alarm" flash ring countdown
  codaGlow?: number;      // 0..1 golden forehead acoustic glow during Sperm Whale coda exchange
}

export interface BurglarAlarmPhase {
  active: boolean;
  intensity: number;
  spinRad: number;
  ringRadiusScale: number;
}

export interface SpermWhaleCodaPattern {
  name: string;
  label: string;
  beatsSec: readonly number[];
}

// ==================== RARE OCEAN EPISODES ====================

export interface EpisodeHazard {
  x: number;
  minDepth: number;
  maxDepth: number;
  halfWidthPx: number;
}

export interface BrinicleState {
  kind: 'brinicle';
  elapsed: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  ceilingDepth: number;
  shelfDepth: number;
  brineSalinityPsu: number;
  brineTempC: number;
  tipDepth: number;
  chimneyRadiusPx: number;
  touchedDown: boolean;
  webRadiusPx: number;
  localTempC: number;
  lastChapterAnnounced: number;
}

export interface VentChimneySpec {
  dx: number;
  heightPx: number;
  baseWidthPx: number;
  tempC: number;
  isPrimary: boolean;
}

export interface HydrothermalState {
  kind: 'hydrothermal';
  elapsed: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  seafloorDepth: number;
  chimneys: readonly VentChimneySpec[];
  orificeTempC: number;
  pressureAtm: number;
  plumeHeightPx: number;
  bacteriaIntensity: number;
  localTempC: number;
  lastChapterAnnounced: number;
}

export interface WhaleFallState {
  kind: 'whalefall';
  elapsed: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  seafloorDepth: number;
  carcassDepth: number;
  podSeparation: number;       // 0 = flanking/propping elder at surface, 1 = parted away
  breathSpoutProgress: number; // 0..1 gentle final surface breath mist in Ch 0
  fleshAlpha: number;          // 1 = intact elder whale silhouette -> 0 = clean skeleton
  skeletonAlpha: number;       // 0 -> 1 articulated ivory skull, ribs & vertebrae
  osedaxBloom: number;         // 0 -> 1 swaying crimson Osedax bone-worm plumes
  sulfideMatGlow: number;      // 0 -> 1 golden-white chemosynthetic microbial mats & reef life
  scentPlumeStrength: number;  // 0..1 abyssal scent plume intensity
  biomassRemainingPct: number; // 100 -> 18% soft tissue + marrow progression
  timeLapseLabel: string;      // e.g. "Day 1 • Surface", "Week 4", "Month 8", "Year 5"
  localTempC: number;
  lastChapterAnnounced: number;
}

export interface DvmState {
  kind: 'dvm';
  elapsed: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  solarElevationDeg: number;     // +6° (Polar Dusk) -> -14° (Starlight Midnight) -> +5° (Polar Dawn)
  twilightFactor: number;        // 0 = twilight/day, 1 = deep starlight midnight
  isolumeDepthM: number;         // ~580 m -> ~38 m -> ~580 m constant low-light comfort contour
  layerThicknessM: number;       // Vertical thickness of the migrating Deep Scattering Layer (m)
  counterIllumAlpha: number;     // 0..1 ventral photophore brightness matching starlight/twilight
  sonarEchoStrength: number;     // 0..1 shimmering "Phantom Seafloor" acoustic backscatter ripple
  sonarEchoWaveX: number;        // World X origin of the latest acoustic reflection ripple
  sonarEchoCooldown: number;     // Internal countdown (s) between periodic backscatter ripples in Ch 2
  predatorSleepFactor: number;   // 0..1 snoozing state for penguins, leopard seal, pillar whales & logging orca
  timeOfDayLabel: string;        // e.g. 'Polar Dusk (20:30)', 'Midnight DSL (00:30)'
  localTempC: number;
  lastChapterAnnounced: number;
}

export interface BubbleNetState {
  kind: 'bubble_net';
  elapsed: number;
  /** Storyboard time (s): `elapsed` mapped through EPISODE_STORY_CLOCKS (chapters stretched to fit narration). */
  storyTimeSec: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  /** Depth (m) of the center of the swirling krill baitball. */
  baitballDepthM: number;
  /** Current horizontal half-width (px) of the krill baitball as it compresses. */
  baitballRadiusPx: number;
  /** Lead humpback spiral phase (radians) around the baitball perimeter. */
  spiralAngleRad: number;
  /** Lead humpback current depth (m) during spiral dive, curtain & vertical lunge. */
  leadWhaleDepthM: number;
  /** Horizontal half-width (px) of the spiraling bubble-net ring. */
  spiralRadiusPx: number;
  /** Flanking pair depth (m) beneath the baitball before/during the synchronous lunge. */
  flankerDepthM: number;
  /** Rising Boyle's-Law bubble curtain intensity (0..1). */
  curtainStrength: number;
  /** 120 dB acoustic trumpet call pulse intensity (0..1) and countdown (s). */
  trumpetPulse: number;
  trumpetCooldown: number;
  /** Vertical lunge progress (0 = underwater, 1 = full surface breach eruption). */
  lungeProgress: number;
  /** Ventral throat pouch expansion (0 = sleek, 1 = 15,000-gal engulfed accordion). */
  throatExpansion: number;
  /** Articulated lower mandible lunge gape (0 = clamped shut, 1 = ~80 deg scoop open). */
  jawGape: number;
  /** Muscular tongue upward press progress during underwater filtration (0 = flat, 1 = full press). */
  tonguePress: number;
  /** Fraction (0..1) of the krill baitball engulfed & held inside the mouth/baleen sieve. */
  krillInPouch: number;
  /** Keratin baleen tongue-press filtration progress (0..1 in Ch 3). */
  baleenFilterPhase: number;
  /** Boyle's-Law volume expansion factor from release depth (~50 m -> surface = ~6.0x). */
  boyleExpansionFactor: number;
  /** Phase label for HUD readout. */
  phaseLabel: string;
  localTempC: number;
  lastChapterAnnounced: number;
}

export interface OrcaAgentState {
  id: 0 | 1 | 2 | 3;
  /** Horizontal offset (px) relative to `anchorX`. */
  x: number;
  /** Lateral surface offset (px) relative to aerial center. */
  y: number;
  /** Vertical elevation (m): >0 above waterline (spy-hop), <0 submerged depth (-15..0 m). */
  z: number;
  headingRad: number;
  speedNorm: number;
  flukePhase: number;
  spyHop: number;
  underIce: boolean;
}

export interface CalvedIceSlab {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  halfW: number;
  halfH: number;
  rotationRad: number;
  vRot: number;
  alpha: number;
}

export interface BubbleBurstRing {
  x: number;
  y: number;
  radiusPx: number;
  maxRadiusPx: number;
  alpha: number;
}

export type WaveWashOutcome = 'escape' | 'capture';
export type WaveWashSealState = 'resting' | 'bracing' | 'sliding' | 'swimming' | 'escaped' | 'captured';

export interface OrcaWaveWashState {
  kind: 'orca_wave_wash';
  elapsed: number;
  /** Storyboard time (s): `elapsed` mapped through EPISODE_STORY_CLOCKS (chapters stretched to fit narration). */
  storyTimeSec: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  lastChapterAnnounced: number;
  localTempC: number;
  totalPasses: 2 | 3;
  outcome: WaveWashOutcome;
  currentPass: number;
  pod: OrcaAgentState[];
  syncFactor: number;
  callPulse: number;
  callCooldown: number;
  waveActive: boolean;
  waveCrestX: number;
  waveAmplitudeM: number;
  waveEnergy: number;
  overwashProgress: number;
  floeX: number;
  floeY: number;
  floeHalfW: number;
  floeHalfH: number;
  floeRemainingPct: number;
  floeTiltDeg: number;
  floeSeed: number;
  fractureCount: number;
  fractureGlow: number;
  calvedSlabs: CalvedIceSlab[];
  fastIceEdgeX: number;
  sealX: number;
  sealY: number;
  sealZ: number;
  sealHeadingRad: number;
  sealState: WaveWashSealState;
  captureProgress: number;
  bloodPlumeRadius: number;
  captureX: number;
  captureY: number;
  bubbleTurbulence: number;
  bubbleRings: BubbleBurstRing[];
  phaseLabel: string;
}

export type BrineEelPhase = 'patrol' | 'diving' | 'spasm' | 'recoil' | 'recover';

export interface BrineEelAgent {
  id: number;
  /** Horizontal offset (px) relative to `anchorX`. */
  x: number;
  /** Vertical depth (m) in world coordinates. */
  depthM: number;
  vx: number;
  vDepth: number;
  headingRad: number;
  swimPhase: number;
  /** 0 = calm oxygenated swimming, 1 = peak anoxic/osmotic toxic shock spasm. */
  shockLevel: number;
  phase: BrineEelPhase;
  phaseTimer: number;
  /** Which side the eel patrols/plunges toward (-1 left, 1 right). */
  side: -1 | 1;
  /** Body length scale for visual variation. */
  lengthScale: number;
}

export interface BrineFloater {
  id: number;
  kind: 'crab_carcass' | 'detritus' | 'pickled_shell';
  /** Horizontal offset (px) relative to `anchorX`. */
  x: number;
  /** Current world depth (m). */
  depthM: number;
  /** Vertical velocity (m/s, positive downward). */
  vDepth: number;
  /** Object density (kg/m³), between seawater (~1028) and brine (~1132). */
  densityKgM3: number;
  /** Whether the object has already struck the halocline and bounced. */
  bounced: boolean;
  /** Ripple intensity triggered on impact (0..1). */
  ripplePulse: number;
  /** Visual tilt angle (rad). */
  tiltRad: number;
  /** Activation time (s) within the episode. */
  releaseAtSec: number;
  active: boolean;
}

export interface BrineRimCrab {
  id: number;
  /** Side of the basin rim (-1 left bank, 1 right bank). */
  side: -1 | 1;
  /** Horizontal offset (px) relative to `anchorX`. */
  x: number;
  /** Rest horizontal offset (px) on the mussel bank. */
  homeX: number;
  /** Vertical depth (m) just above the halocline shore. */
  depthM: number;
  /** 0..1 retreat progress when a slow halocline wave laps upward. */
  retreatProgress: number;
  walkPhase: number;
}

export type BrinePredatorPhase = 'patrol' | 'dipping' | 'shocked' | 'fleeing';

export interface BrinePredatorAgent {
  id: number;
  kind: 'shark' | 'squid';
  /** Horizontal offset (px) relative to `anchorX`. */
  x: number;
  /** Vertical depth (m) in world coordinates. */
  depthM: number;
  vx: number;
  vDepth: number;
  headingRad: number;
  swimPhase: number;
  phase: BrinePredatorPhase;
  phaseTimer: number;
  /** 0..1 sensory/osmotic shock flash when fin or tentacle tips touch 165 PSU brine. */
  shockFlash: number;
  /** Extending feeding-tentacle reach (px) for the squid's "head-foot" probe. */
  tentacleReachPx: number;
  /** Startle ink puff alpha (0..1) emitted on squid brine contact. */
  inkPuffAlpha: number;
  inkPuffX: number;
  inkPuffDepthM: number;
  active: boolean;
  hasDipped: boolean;
}

export interface BrineMethaneBubble {
  id: number;
  /** Horizontal offset (px) relative to `anchorX`. */
  x: number;
  depthM: number;
  radiusPx: number;
  riseSpeedMps: number;
  wobblePhase: number;
  originSide: -1 | 1;
}

export interface BrinePoolState {
  kind: 'brine_pool';
  elapsed: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  lastChapterAnnounced: number;
  /** Abyssal basin floor depth (m) below the brine pool (~1,806 m). */
  seafloorDepth: number;
  /** Depth (m) of the crisp liquid-on-liquid halocline interface (~1,800 m). */
  haloclineDepthM: number;
  /** Ambient abyssal seawater temperature (°C, ~2.2°C). */
  ambientTempC: number;
  /** Geothermal hypersaline brine temperature (°C, ~12.0°C — warmer yet denser!). */
  brineTempC: number;
  /** Ambient seawater salinity (35 PSU) vs. pool brine salinity (165 PSU). */
  ambientSalinityPsu: number;
  brineSalinityPsu: number;
  /** Computed densities (kg/m³) from `computeBrineDensityKgM3()`. */
  ambientDensityKgM3: number;
  brineDensityKgM3: number;
  /** Reduced gravity g' = g * (Δρ / ρ₀) driving slow internal waves (m/s²). */
  reducedGravityMps2: number;
  /** Hydrostatic pressure at the halocline (181 atm). */
  pressureAtm: number;
  /** Running internal wave phase (rad) and live disturbance amplitude (0..1). */
  wavePhase: number;
  waveDisturbance: number;
  /** Half-width (px) of the exposed brine pool basin between left and right mussel rims. */
  poolHalfWidthPx: number;
  /** Active cutthroat eels performing patrol, plunge, toxic spasm, and recoil. */
  eels: BrineEelAgent[];
  /** Sinking & halocline-bouncing carcasses/detritus demonstrating buoyancy. */
  floaters: BrineFloater[];
  /** Rim-grazing Munidopsis squat lobsters / crabs stepping back from lapping brine waves. */
  rimCrabs: BrineRimCrab[];
  /** Rising CH₄ methane seep bubble streams along the oxygenated rim. */
  methaneBubbles: BrineMethaneBubble[];
  /** Visiting abyssal apex predators (Sleeper Shark & Deep-Sea Squid) patrolling above the halocline. */
  predators: BrinePredatorAgent[];
  /** Chemosynthetic mussel rim glow intensity (0..1, peaks in Ch 4). */
  musselSymbiosisGlow: number;
  /** Live HUD temperature readout (°C). */
  localTempC: number;
  phaseLabel: string;
}

export interface BarreleyeState {
  kind: 'barreleye_thief';
  elapsed: number;
  /** Storyboard time (s): `elapsed` mapped through EPISODE_STORY_CLOCKS (chapters stretched to fit narration). */
  storyTimeSec: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  lastChapterAnnounced: number;
  /** Baseline mesopelagic horizon depth (m, ~700 m). */
  baseDepthM: number;
  /** Hydrostatic pressure at 700 m (~71 atm). */
  pressureAtm: number;
  /** Ambient twilight-boundary temperature (°C, ~4.5°C). */
  localTempC: number;
  /** Remaining narrow-band 475 nm downwelling blue skylight fraction (`computeBlueAttenuation`). */
  blueLightFraction: number;
  /** Skylight dome-rim reveal pulse intensity (0..1, Beat 1B). */
  domeSweep: number;
  /** Upward emerald optical filter cone intensity (0..1, Ch 2B). */
  scanConeAlpha: number;
  /** Cascading bioluminescent snare alarm ripple intensity (0..1, Beat 2A). */
  snareAlarm: number;
  /** Nematocyst dome deflection ripple & spark intensity (0..1, Beat 3C). */
  shieldHit: number;
  /** Brief golden-emerald capture glint after the copepod snatch (0..1, Beat 3B). */
  captureGlint: number;
  /** Normalized heist approach progress (0..1, Beat 3B). */
  strikePos: number;
  /** Colonial siphonophore chandelier horizontal anchor (world px) & swimming-bell depth (m). */
  siphonophoreX: number;
  siphonophoreDepthM: number;
  siphSpanPx: number;
  bellCount: number;
  snareBellIdx: number;
  guardBellIdx: number;
  /** Trapped twilight copepod world position & one-shot trigger flags. */
  preyX: number;
  preyDepthM: number;
  preyEaten: boolean;
  snareTriggered: boolean;
  snatchTriggered: boolean;
  deflectTriggered: boolean;
  /** Barreleye world position, body pitch, and gimbal-rotated tubular eye pose. */
  fishX: number;
  fishDepthM: number;
  bodyPitchRad: number;
  eyeLocalAngleRad: number;
  eyeWorldX: number;
  eyeWorldDepthM: number;
  eyePitchDeg: number;
  bodyPitchDeg: number;
  phaseLabel: string;
}

export interface ThresherWhipState {
  kind: 'thresher_whip';
  elapsed: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  lastChapterAnnounced: number;
  /** Field-verified pelagic depth (m, ~22 m per Oliver et al., 2013). */
  baseDepthM: number;
  /** Hydrostatic pressure at 22 m (~3.2 atm). */
  pressureAtm: number;
  /** Ambient sunlit pelagic temperature (°C, ~22.0°C). */
  localTempC: number;
  /** Active Ch 3 beat for 1.0x Full-Speed -> 0.25x Slow-Mo Replay -> Back to Live. */
  ch3Beat: 'none' | 'full_speed' | 'rewind' | 'slow_mo' | 'back_to_live';
  /** True while Ch 3b documentary 0.25x instant replay is playing. */
  replayActive: boolean;
  /** Brief rewind glint alpha (0..1) between Beat 3a and Beat 3b. */
  rewindFlash: number;
  /** Normalized parametric strike clock (0..1) shared by 1.0x & 0.25x beats. */
  strikeU: number;
  /** Dorsal elastic spine coil (0..1). */
  coil: number;
  /** Overhead scythe-tail whip sweep progress (0..1). */
  whipProgress: number;
  /** Pectoral braking fin flare (0..1). */
  pectoralFlare: number;
  /** Tail-tip bubble plume intensity (0..1). */
  cavitationAlpha: number;
  /** Expanding water-disturbance ripple progress (0..1); purely visual, stuns nothing by itself. */
  shockwaveProgress: number;
  /** Baitball radial scatter intensity (0..1). */
  scatterAmt: number;
  /** Live caudal tip speed (m/s & km/h); peaks at 21.8 m/s, the fastest slap Oliver et al. (2013) filmed. */
  tipSpeedMps: number;
  tipSpeedKmh: number;
  /** Viewport size the close-up lens is fitted to (refreshed by the renderer each frame). */
  sceneWidthPx: number;
  sceneHeightPx: number;
  /**
   * Shark pose in stage metres around the lens focus (+y = deeper); see `computeThresherLens`.
   * `sharkDepthM` is the true depth (base depth + `sharkYM`) used for telemetry.
   */
  sharkXM: number;
  sharkYM: number;
  sharkDepthM: number;
  sharkPitchRad: number;
  sharkFacing: 1 | -1;
  /** Tail-tip bubble plume (top of the arc, peak speed) and strike zone (tip enters the ball), stage metres. */
  bubbleXM: number;
  bubbleYM: number;
  strikeZoneXM: number;
  strikeZoneYM: number;
  /** Sardine bait ball centre and radius (stage metres). */
  baitballXM: number;
  baitballYM: number;
  baitballRadiusM: number;
  stunnedCount: number;
  harvestedCount: number;
  /** One-shot audio trigger flags for Beat 3a (crack), Beat 3b (rewind), and Beat 3c (slow-mo boom). */
  fullSpeedCrackTriggered: boolean;
  rewindTriggered: boolean;
  slowMoBoomTriggered: boolean;
  phaseLabel: string;
}

/**
 * Episode 11: Blue Whale — "The Biggest Gulp on Earth" (Santa Barbara Channel, 0–140 m).
 * Every field is a pure function of `elapsed` so the chapter jumper and replay stay deterministic.
 */
export interface BlueWhaleGulpState {
  kind: 'blue_whale_gulp';
  elapsed: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  lastChapterAnnounced: number;
  /** On-screen body length (px) used by the renderer and hit-testing (whale is drawn heroically large). */
  bodyLengthPx: number;
  /** Depth of the krill layer feeding stage (m). */
  krillDepthM: number;
  /** Live hydrostatic pressure at the whale (atm) and ambient temperature (°C). */
  pressureAtm: number;
  localTempC: number;
  /** Whale body-center world position and pitch (rad, positive = nose down). */
  whaleX: number;
  whaleDepthM: number;
  pitchRad: number;
  /** Swim speed (m/s) and fluke beat rate (Hz-ish multiplier for the renderer). */
  speedMps: number;
  flukeRate: number;
  /** Side roll toward the krill (0..1). */
  roll: number;
  /** Lower-jaw gape (0..1, 1 ≈ 80°). */
  gape: number;
  /** Ventral pleat pouch inflation (0..1). */
  pouchInflation: number;
  /** Engulfment progress through the swarm (0..1); krill are swallowed as this rises. */
  engulfProgress: number;
  /** Baleen filtration progress (0..1): water squeezed out, krill kept. */
  filterProgress: number;
  /** Live engulfed water mass (tonnes). */
  engulfedWaterT: number;
  /** Heart rate (bpm) shown in X-Ray. */
  heartBpm: number;
  /** Surface spout intensity (0..1). */
  spoutAlpha: number;
  /** Krill swarm world anchor, radius (px), and Ch 4 dispersal (0..1). */
  swarmX: number;
  swarmDepthM: number;
  swarmRadiusPx: number;
  swarmDispersal: number;
  /** World positions of the mouth (jaw midpoint), heart, and baleen used by spotlights & hit-testing. */
  mouthX: number;
  mouthDepthM: number;
  heartX: number;
  heartDepthM: number;
  baleenX: number;
  baleenDepthM: number;
  pouchX: number;
  pouchDepthM: number;
  /**
   * Ram engulfment sweep: world x of the mouth aperture at 44 s and now (frozen once the jaw closes),
   * plus the aperture's top/bottom depth. Krill inside the swept band are engulfed — no suction.
   */
  sweepStartX: number;
  sweepEndX: number;
  apertureTopDepthM: number;
  apertureBottomDepthM: number;
  /** Bow-wave strength (0..1): positive pressure pushed ahead of the open, fast-moving mouth. */
  bowWave: number;
  /** One-shot audio trigger flags. */
  lungeWhooshTriggered: boolean;
  gulpTriggered: boolean;
  spoutTriggered: boolean;
  /** Cumulative heartbeats since the episode began (integer part drives the boom SFX, fraction drives the pulse). */
  heartBeatPhase: number;
  phaseLabel: string;
}

/** Marine iguana body pose used by the Episode 12 renderer. */
export type IguanaPose = 'bask' | 'walk' | 'swim' | 'grip';

/** Upright phones: whether the player opened the story's full side card (`ts/render/sideCards.ts`). */
export interface SideCardState {
  sideCardOpen?: boolean;
}

/**
 * Episode 12: Galápagos Marine Iguana — "The Sun-Powered Cold-Current Diver"
 * (Punta Espinoza, Fernandina Island, 0–5 m). A close-up split-waterline scene: the iguana is placed in
 * scene pixels (`x`) and real metres (`depthM`), drawn at `scenePxPerM` px per metre instead of the global
 * 4.5 px/m. Every field is a pure function of `elapsed` so the chapter jumper and replay stay deterministic.
 */
export interface IguanaColdDiveState extends SideCardState {
  kind: 'iguana_cold_dive';
  elapsed: number;
  /** Storyboard time (s): `elapsed` mapped through EPISODE_STORY_CLOCKS (chapters stretched to fit narration). */
  storyTimeSec: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  lastChapterAnnounced: number;
  /** Width of the close-up scene (px, ≈ viewport width); shoreline features sit at fractions of it. */
  sceneWidthPx: number;
  /** Close-up zoom: on-screen pixels per real metre of depth. */
  scenePxPerM: number;
  /** Nose-to-tail length of the iguana as drawn (px; heroically enlarged for readability). */
  bodyLengthPx: number;
  /** Cold-current water temperature (°C) and the "too cold, swim home" threshold (°C). */
  waterTempC: number;
  turnBackTempC: number;
  /** Live core body temperature (°C) from the piecewise Newtonian heating/cooling model. */
  bodyTempC: number;
  /** Illustrative heart rate (bpm): faster when warm, roughly halved underwater. */
  heartBpm: number;
  /** True while the body centre is below the waterline. */
  submerged: boolean;
  /** True after hauling out (Ch 4) while skin blood vessels are wide open to soak up sun heat. */
  warming: boolean;
  /** Iguana body-centre position (scene px, real metres; negative depth = above water on the lava). */
  iguanaX: number;
  iguanaDepthM: number;
  /** Body pitch (rad, screen space) and horizontal facing scale (+1 right, −1 left; passes through 0 when turning). */
  pitchRad: number;
  dirScale: number;
  pose: IguanaPose;
  /** Head tilt (rad, + = down) and jaw opening (rad) for grazing and the sneeze. */
  headTilt: number;
  jawOpen: number;
  /** Fraction of the red algae garden cropped (0..1). */
  grazeProgress: number;
  /** Nasal salt-gland fill (0..1) and the white salt crust on the head (0..1). */
  saltGland: number;
  saltCrust: number;
  /** Seconds since the salt sneeze fired (−1 before it happens). */
  sneezeAgeSec: number;
  /** Live hydrostatic pressure (atm) and the temperature of the iguana's surroundings (°C). */
  pressureAtm: number;
  localTempC: number;
  /** World anchors (scene px, real metres) for the head/salt gland, front claws, and algae garden. */
  headX: number;
  headDepthM: number;
  clawX: number;
  clawDepthM: number;
  algaeX: number;
  algaeDepthM: number;
  /** Cumulative heartbeats since the episode began. */
  heartBeatPhase: number;
  /** One-shot audio/story trigger flags. */
  splashTriggered: boolean;
  turnBackTriggered: boolean;
  hauledOutTriggered: boolean;
  sneezeTriggered: boolean;
  phaseLabel: string;
}

/** How the Episode 13 scene is being "seen": normal, the cold-eye what-if, or the warm-eye bullet-time view. */
export type SwordfishVisionMode = 'normal' | 'cold_eye' | 'bullet_time';

/** One firefly squid in the Episode 13 school (scene px / real metres; pure function of time). */
export interface SwordfishSquidSample {
  x: number;
  depthM: number;
  /** Heading (rad, screen space); squid jet mantle-first so the body points along travel. */
  angleRad: number;
  /** Jet-burst intensity (1 at the start of a burst, 0 while hovering). */
  jet: number;
  /** Overall opacity (fades in on approach, out after scattering or being swallowed). */
  alpha: number;
  /** Photophore brightness (flickers when stunned). */
  lights: number;
  /** Relative size multiplier. */
  size: number;
  stunned: boolean;
  eaten: boolean;
}

/**
 * Episode 13: Swordfish — "Bullet-Time at Midnight" (Straits of Florida, 0–500 m).
 * A vertical tracking close-up: the scene camera (`cameraDepthM`) follows the swordfish down from the sunrise
 * surface to ~500 m, drawn at `scenePxPerM` px per real metre. The Ch 3 slow-motion is a fixed
 * elapsed → scene-time mapping (`sceneTimeSec`), so every field stays a pure function of `elapsed`.
 */
export interface SwordfishBulletTimeState extends SideCardState {
  kind: 'swordfish_bullet_time';
  elapsed: number;
  duration: number;
  /** Story-clock time (s): `elapsed` mapped onto the 96 s storyboard, stretched per chapter to fit the narration. */
  storyTimeSec: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  lastChapterAnnounced: number;
  /** Width of the close-up scene (px, ≈ viewport width). */
  sceneWidthPx: number;
  /** Close-up zoom: on-screen pixels per real metre of depth. */
  scenePxPerM: number;
  /** Bill-tip-to-tail length of the swordfish as drawn (px; ~2× enlarged for readability). */
  bodyLengthPx: number;
  /** Scene time after the bullet-time warp (s). */
  sceneTimeSec: number;
  visionMode: SwordfishVisionMode;
  /** 0..1 blend of the bullet-time look (letterbox, warm vignette, reticle). */
  bulletAmt: number;
  /** 0..1 progress of the reticle locking on to the target squid. */
  lockAmt: number;
  /** Depth (m) shown at the global camera's anchor line; tracks the fish during the descent. */
  cameraDepthM: number;
  /** Swordfish body-centre position (scene px, real metres) and body pitch (rad, + = nose down). */
  fishX: number;
  fishDepthM: number;
  pitchRad: number;
  /** Sideways head swing of the slash (rad); seen from the side as bill foreshortening. */
  bladeYawRad: number;
  jawOpen: number;
  /** 0..1 tail-beat effort (cruise → burst). */
  tailEffort: number;
  /** Water, eye/brain and body temperatures (°C). */
  waterTempC: number;
  eyeTempC: number;
  bodyTempC: number;
  /** Sunlight left at the fish's depth (% of the surface value). */
  lightPct: number;
  /** Illustrative motion "snapshots per second" for the current vision mode. */
  snapshotsPerSec: number;
  pressureAtm: number;
  localTempC: number;
  /** Depth (m) of the deep scattering layer the swordfish follows down. */
  scatteringLayerDepthM: number;
  /** Firefly squid school (index 0 is the target). */
  squid: SwordfishSquidSample[];
  /** World anchors (scene px, real metres) for the eye, heater organ, bill base/tip and the school centre. */
  eyeX: number;
  eyeDepthM: number;
  heaterX: number;
  heaterDepthM: number;
  billBaseX: number;
  billBaseDepthM: number;
  billTipX: number;
  billTipDepthM: number;
  schoolX: number;
  schoolDepthM: number;
  /** Seconds since the slash hit (−1 before) and since the gulp (−1 before). */
  slashAgeSec: number;
  gulpAgeSec: number;
  /** One-shot audio/story trigger flags. */
  diveTriggered: boolean;
  coldEyeTriggered: boolean;
  bulletTriggered: boolean;
  lockTriggered: boolean;
  slashTriggered: boolean;
  gulpTriggered: boolean;
  phaseLabel: string;
}

export type GannetCh2Beat = 'plunge' | 'real_speed' | 'rewind' | 'slow_mo' | 'live_after';

/**
 * Episode 14: Cape Gannet & The Sardine Run — "The 100 km/h Plunge-Dive" (Wild Coast, South Africa, +30 m sky → -12 m sea).
 * Vertical split sky-to-sea tracking scene: follows the Cape Gannet from 30 m above the Agulhas swell
 * through a 1.0x real-speed 98 km/h water-entry splash, rewind scrub, 0.22x impact slow-mo replay,
 * trailing bubble cone, underwater wing-propelled flight into the dolphin-herded sardine baitball,
 * underwater swallow, and buoyant sky launch.
 */
export interface GannetPlungeState extends SideCardState {
  kind: 'gannet_plunge_dive';
  elapsed: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  lastChapterAnnounced: number;
  /** Width of the close-up scene (px, ≈ viewport width). */
  sceneWidthPx: number;
  /** Height of the window (px), set by the renderer: low screens move the camera up with the bird. */
  sceneHeightPx: number;
  /** Close-up vertical zoom: on-screen pixels per real meter (sky & sea). */
  scenePxPerM: number;
  /** Altitude (m) at the vertical anchor line (+ above water, - underwater). */
  cameraAltM: number;
  /** Hero Cape Gannet altitude (m; +30 m sky -> 0 m waterline -> -12 m underwater). */
  altM: number;
  /** Horizontal offset from scene center (px). */
  birdOffsetX: number;
  /** Body pitch (rad; 0 = level right, +PI/2 = nose straight down, -PI/2 = nose straight up). */
  pitchRad: number;
  /** +1 facing right, -1 facing left. */
  facing: 1 | -1;
  /** Instantaneous speed (km/h). */
  speedKmh: number;
  /** Instantaneous deceleration / acceleration load (g). */
  gForce: number;
  /** 0 = full spread, 0.5 = M-tuck mid-air steer, 1.0 = needle-spear lock. */
  wingFold: number;
  flapPhase: number;
  flapAmp: number;
  /** 0..1 subcutaneous neck/chest air-sac inflation. */
  airbagInflate: number;
  /** 0..1 impact shockwave intensity during 0 m water entry. */
  impactPulse: number;
  /** 0..1 blend of the Ch 2C 0.22x impact slow-mo presentation. */
  slowMoAmt: number;
  /** Active Ch 2 forensic beat (plunge -> 1.0x real-speed -> rewind -> 0.22x slow-mo -> live settle). */
  ch2Beat: GannetCh2Beat;
  /** Parametric water-entry progress (0..1) shared by Real-Speed and 0.22x Slow-Mo Replay. */
  impactU: number;
  /** 0..1 surface splash crown progress. */
  splashProg: number;
  /** 0..1 trailing silver air-cavity bubble cone visibility. */
  bubbleConeAlpha: number;
  /** True during Ch 2C 0.22x slow-mo instant replay (37.0..46.8 s story). */
  replayActive: boolean;
  /** 0..1 translucent cyan rewind flash during Beat 2b. */
  rewindFlash: number;
  /** Live avian heart rate (bpm; ~162 flight -> ~48 underwater bradycardia). */
  bpm: number;
  /** 0..1 sardine catch/swallow progress in Ch 4. */
  caughtSardine: number;
  /** 0..1 stomach fill after underwater swallow. */
  stomachFill: number;
  /** Ambient hydrostatic pressure (atm; 1.0 in air, 1 + depth/10 underwater). */
  pressureAtm: number;
  /** Local water temperature (°C; ~17°C cold Wild Coast upwelling corridor). */
  localTempC: number;
  /** One-shot audio trigger flags. */
  plungeTriggered: boolean;
  realImpactTriggered: boolean;
  rewindTriggered: boolean;
  slowMoTriggered: boolean;
  splashTriggered: boolean;
  underwaterFlightTriggered: boolean;
  gulpTriggered: boolean;
  launchTriggered: boolean;
  phaseLabel: string;
}

export type CuttlefishCh3Beat = 'real_speed' | 'rewind' | 'slow_mo' | 'live_after';

/**
 * Episode 15: Giant Australian Cuttlefish ("The Living Hypnotic Billboard").
 * Models a shallow 2–8 m Upper Spencer Gulf limestone kelp reef (14°C austral winter):
 * 3D skin papillae camouflage morph, undulating ribbon skirt fin, 2.5 Hz Passing Cloud
 * chromatophore/iridophore wave, 1.0x real-speed 25 ms snap -> rewind -> 50x slow-mo
 * ballistic tentacle harpoon, Spencer Gulf bottlenose dolphin ambush, siphon jet +
 * ink pseudomorph decoy, and DeepForagers' first invertebrate radiographic X-Ray
 * (cuttlebone + 3 hearts + blue copper blood).
 */
export interface CuttlefishHypnosisState extends SideCardState {
  kind: 'cuttlefish_hypnosis';
  elapsed: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  lastChapterAnnounced: number;
  /** Width & height of the close-up reef scene (px). */
  sceneWidthPx: number;
  sceneHeightPx: number;
  /** Normalized stage coordinates (x ∈ [0,1], y ∈ [0,1], 0.78 = seafloor ledge). */
  cx: number;
  cy: number;
  /** Body pitch (rad). */
  pitchRad: number;
  /** 1 = camouflaged limestone boulder, 0 = clean/display billboard skin. */
  camoAmount: number;
  /** 1 = spiky 3D skin papillae erected, 0 = glass-smooth projection screen. */
  papillaeAmount: number;
  /** 0..1 intensity of the traveling Passing Cloud strobe wave. */
  cloudAmp: number;
  /** Current Passing Cloud wave frequency (Hz; ~2.5 Hz in Ch 2). */
  cloudHz: number;
  /** 0..1 outer 8-arm crown flare before tentacle strike. */
  armFlare: number;
  /** 0..1 ballistic feeding tentacle extension. */
  tentacleExt: number;
  /** Live tentacle club tip speed (m/s; peaks at 15.0 m/s). */
  clubSpeedMps: number;
  /** Active Ch 3 forensic beat (real speed -> rewind -> 50x slow-mo replay -> live settle). */
  ch3Beat: CuttlefishCh3Beat;
  /** Parametric strike progress (0..1) shared by Real-Speed and 50x Slow-Mo Replay. */
  strikeU: number;
  /** Millisecond strike clock (0.0..80.0 ms; 25.0 ms at full crab grab). */
  strikeMs: number;
  /** True during Ch 3 50x slow-mo instant replay (53.2..67.6 s story). */
  replayActive: boolean;
  /** 0..1 translucent cyan rewind flash during Beat 3b. */
  rewindFlash: number;
  /** True during Ch 3 50x slow-mo replay window (53.2..67.6 s story). */
  inBulletTime: boolean;
  /** 0..1 blend for bullet-time presentation & 1.13x zoom. */
  bulletBlend: number;
  /** True once the crab is snared by the feeding tentacles. */
  crabHeld: boolean;
  /** 0..1 stomach fill after pulling crab to parrot beak. */
  stomachFill: number;
  /** 0..1 ink sac reserve (drains when pseudomorph fires in Ch 4). */
  inkSacFill: number;
  /** 0..1 pressurized siphon jet burst intensity in Ch 4. */
  jetBurst: number;
  /** +1 forward ribbon-skirt wave, -1 backward recoil wave. */
  skirtDir: 1 | -1;
  /** Live 3-heart rate (bpm). */
  bpm: number;
  /** Current reef depth (m; ~4.9–5.8 m). */
  depthM: number;
  /** Ambient hydrostatic pressure (atm; 1 + depthM/10). */
  pressureAtm: number;
  /** Local water temperature (°C; ~14°C austral winter Spencer Gulf). */
  localTempC: number;
  /** Cuttlebone gas percentage (~78% neutral buoyancy at 5 m). */
  cuttleboneGasPct: number;
  /** Blue swimmer crab normalized stage position & freeze state. */
  crabX: number;
  crabY: number;
  crabFrozen: number;
  crabLegPhase: number;
  /** Sculpted ink pseudomorph decoy state (Ch 4). */
  inkActive: boolean;
  inkAge: number;
  inkX: number;
  inkY: number;
  inkAlpha: number;
  /** Spencer Gulf bottlenose dolphin ambush state (Ch 4). */
  dolphinActive: boolean;
  dolphinX: number;
  dolphinY: number;
  dolphinAngle: number;
  /** One-shot audio trigger flags. */
  passingCloudTriggered: boolean;
  realStrikeTriggered: boolean;
  rewindTriggered: boolean;
  bulletStrikeTriggered: boolean;
  siphonInkTriggered: boolean;
  vanishTriggered: boolean;
  phaseLabel: string;
}

export type MantisCh3Beat = 'real_speed' | 'rewind' | 'slow_mo' | 'live_after';

export interface MantisShrimpStrikeState extends SideCardState {
  kind: 'mantis_shrimp_strike';
  elapsed: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  lastChapterAnnounced: number;
  sceneWidthPx: number;
  sceneHeightPx: number;
  /** Peacock Mantis Shrimp normalized stage position (0..1) and body pitch (rad). */
  mx: number;
  my: number;
  pitchRad: number;
  /** Stalked eye scan angle (rad) & 16-channel circular-polarized scan alpha (0..1). */
  eyeScanAngle: number;
  scanAlpha: number;
  /** 0..1 elastic compression of the Pringle-shaped meral saddle spring. */
  saddleLoad: number;
  /** 0..1 calcified sclerite latch lock engagement. */
  latchLocked: number;
  /** 0..1 dactyl club ballistic extension toward target snail. */
  clubExt: number;
  /** Live dactyl club tip speed (m/s; peaks at 23.0 m/s). */
  clubSpeedMps: number;
  /** Live impact force (N; Hit #1 ~1,500 N, Hit #2 cavitation ~650 N). */
  impactForceN: number;
  /** Pinpoint cavitation bubble core temperature (°C; 26 -> 4,700°C). */
  cavTempC: number;
  /** 0..1 normalized trailing vapor cavitation bubble radius. */
  cavBubbleR: number;
  /** 0..1 microsecond sonoluminescence flash envelope. */
  flashAlpha: number;
  /** 0..1 expanding Hit #1 and Hit #2 shockwave rings. */
  hit1Wave: number;
  hit2Wave: number;
  /** 0..1 snail shell radial crack & full shatter progress. */
  shellCrack: number;
  shellBroken: number;
  /** 0..1 snail operculum door closure. */
  operculumShut: number;
  /** 0..1 circular-polarized meral-spread threat display in Ch 4. */
  meralSpread: number;
  /** 0..1 stomach fill after hauling snail meal into coral burrow. */
  stomachFill: number;
  /** Dorsal tubular heart rate (bpm). */
  bpm: number;
  /** Reef slope depth (m; ~8.0 m) & hydrostatic pressure (atm; ~1.8 atm). */
  depthM: number;
  pressureAtm: number;
  /** Coral Sea water temperature (°C; ~26.0°C). */
  localTempC: number;
  /** Reef Turban Snail normalized stage position. */
  snailX: number;
  snailY: number;
  /** Picasso Triggerfish cameo state (Ch 4). */
  fishActive: boolean;
  fishX: number;
  fishY: number;
  fishDir: 1 | -1;
  /** Active Ch 3 forensic beat (1.0x real speed -> rewind -> 500x slow-mo replay -> live settle). */
  ch3Beat: MantisCh3Beat;
  /** Parametric strike progress (0..1) shared by Real-Speed and 500x Slow-Mo Replay. */
  strikeU: number;
  /** Millisecond strike timer (0.00..5.00 ms). */
  strikeMs: number;
  /** True during Ch 3 500x slow-mo instant replay (52.7..68.2 s story). */
  replayActive: boolean;
  /** 0..1 translucent cyan rewind flash during Beat 3b. */
  rewindFlash: number;
  /** True during Ch 3 500x slow-mo replay window. */
  inBulletTime: boolean;
  bulletBlend: number;
  /** One-shot audio trigger flags. */
  saddleLoadTriggered: boolean;
  realSpeedSnapTriggered: boolean;
  rewindTriggered: boolean;
  hit1Triggered: boolean;
  hit2Triggered: boolean;
  meralDisplayTriggered: boolean;
  phaseLabel: string;
}

export interface MantaRicochetState {
  kind: 'manta_ricochet';
  anchorX: number;
  elapsed: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  lastChapterAnnounced: number;
  sceneWidthPx: number;
  sceneHeightPx: number;
  /** Normalized hero Reef Manta viewport position (0..1). */
  mantaX: number;
  mantaY: number;
  /** Hero manta pitch angle (rad; continuously loops 0 -> -4π during Ch 2 barrel-rolls). */
  pitchRad: number;
  /** 0..1 pearl-white ventral belly exposure during top of barrel-roll backflips. */
  bellyFlash: number;
  /** 0..1 cephalic lobe unfurl (rolled drag-cutters -> wide plankton funnel). */
  lobeUnfurl: number;
  /** 0..1 terminal mouth gape. */
  mouthGape: number;
  /** Swimming ram speed (m/s; ~0.95..1.65 m/s). */
  ramSpeedMps: number;
  /** Continuous buccal seawater throughput (L/s; ~120..280 L/s). */
  buccalFlowLps: number;
  /** Plankton ricochet capture efficiency (%; 0..94%). */
  capturePct: number;
  /** Steady-state filter clogging (%; always 0.0% via ricochet separation). */
  clogPct: number;
  /** 0..1 spiral-valve stomach fill progress. */
  stomachFill: number;
  /** 2-chambered elasmobranch heart rate (bpm; ~32..46 bpm). */
  bpm: number;
  /** Hanifaru Bay depth (m; ~8.0 m) & hydrostatic pressure (atm; ~1.8 atm). */
  depthM: number;
  pressureAtm: number;
  /** Tropical Indian Ocean water temperature (°C; ~28.0°C). */
  localTempC: number;
  /** 0..1 how far the Ch 3 move towards the close-up pose is in. */
  closeUpBlend: number;
  /** 0..1 Ch 3 Micro-Scale Ricochet Cross-Section Lens visibility. */
  ricochetLensAlpha: number;
  /** Upright phones: the panel the player opened, whether they shrank the close-up, and whether it was shown yet. */
  phonePanel?: 'card' | 'lens' | null;
  lensShrunk?: boolean;
  lensSeen?: boolean;
  /** Seconds the plankton icon has been on screen (it pulses only at first; pausing freezes it). */
  lensIconSec?: number;
  /** 0..1 Ch 4 six-companion feeding cyclone visibility. */
  companionAlpha: number;
  /** 0..1 cyclone herding wall blend (traps plankton into rising column). */
  cycloneBlend: number;
  /** Continuous cyclone orbit phase (rad). */
  cycTheta: number;
  /** One-shot audio trigger flags. */
  lobeUnfurlTriggered: boolean;
  barrelRollTriggered: boolean;
  ricochetLensTriggered: boolean;
  cycloneJoinedTriggered: boolean;
  phaseLabel: string;
}

export type ElectricRayCh3Beat = 'real_speed' | 'rewind' | 'slow_mo' | 'live_after';

export interface ElectricRayBatteryState extends SideCardState {
  kind: 'electric_ray_battery';
  elapsed: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  lastChapterAnnounced: number;
  sceneWidthPx: number;
  sceneHeightPx: number;
  /** Marbled Electric Ray normalized stage position (0..1) and body pitch (rad). */
  rayX: number;
  rayY: number;
  pitchRad: number;
  /** 0..1 dorsal arch during ambush leap over prey. */
  discArch: number;
  /** 0..1 camouflage sand cloak coverage (1 = buried, 0 = burst clear). */
  sandCloak: number;
  /** 0..1 explosive sand-plume burst envelope on ambush lift. */
  sandBurst: number;
  /** 0..1 Ampullae of Lorenzini snout electroreception glow. */
  lorenziniGlow: number;
  /** Detected prey bioelectric field (µV; 0..18 µV). */
  preyBioMicroV: number;
  /** Paired electric organ charge reserve (%; 0..100%). */
  chargePct: number;
  /** Live electric organ discharge voltage (V; 0..200 V). */
  voltageV: number;
  /** Electric organ discharge pulse frequency (Hz; 0..220 Hz). */
  eodFreqHz: number;
  /** 0..1 concentric seawater dipole field visibility (- ventral -> + dorsal). */
  dipoleAlpha: number;
  /** 0..1 electric lobe synchronous electromotor nerve wave travel. */
  nerveWave: number;
  /** 0..1 spiral-valve stomach fill after swallowing stunned mullet. */
  stomachFill: number;
  /** 2-chambered elasmobranch heart rate (bpm; ~34..68 bpm). */
  bpm: number;
  /** Sicilian sandy seabed depth (m; ~12.0 m) & hydrostatic pressure (atm; ~2.2 atm). */
  depthM: number;
  pressureAtm: number;
  /** Mediterranean Sea water temperature (°C; ~19.0°C). */
  localTempC: number;
  /** Red Mullet prey normalized stage position & state. */
  mulletX: number;
  mulletY: number;
  mulletStunned: number;
  mulletSwallowed: number;
  /** Mediterranean Rainbow Wrasse cameo state (Ch 4). */
  wrasseActive: boolean;
  wrasseX: number;
  wrasseY: number;
  wrasseDir: 1 | -1;
  /** Active Ch 3 forensic beat (1.0x real speed -> rewind -> 25x slow-mo replay -> live settle). */
  ch3Beat: ElectricRayCh3Beat;
  /** Parametric discharge progress (0..1) shared by Real-Speed and 25x Slow-Mo Replay. */
  strikeU: number;
  /** Millisecond discharge timer (0.0..300.0 ms). */
  strikeMs: number;
  /** True during Ch 3 25x slow-mo instant replay. */
  replayActive: boolean;
  /** 0..1 translucent cyan rewind flash during Beat 3b. */
  rewindFlash: number;
  /** True during Ch 3 slow-mo replay window. */
  inBulletTime: boolean;
  bulletBlend: number;
  /** One-shot audio trigger flags. */
  lorenziniPingTriggered: boolean;
  chargeHumTriggered: boolean;
  realSpeedShockTriggered: boolean;
  rewindTriggered: boolean;
  slowMoVolleyTriggered: boolean;
  sandBuryTriggered: boolean;
  phaseLabel: string;
}

export interface HammerheadBreathHoldState {
  kind: 'hammerhead_breath_hold';
  elapsed: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  lastChapterAnnounced: number;
  sceneWidthPx: number;
  sceneHeightPx: number;
  /** Hero Scalloped Hammerhead normalized stage position (0..1) and body pitch (rad). */
  sharkX: number;
  sharkY: number;
  pitchRad: number;
  /** Live depth (m; 18..800 m) and hydrostatic pressure (atm; 2.8..81 atm). */
  depthM: number;
  pressureAtm: number;
  /** Ambient water temperature (°C; 26.0°C surface -> 4.8°C at 800 m). */
  waterTempC: number;
  localTempC: number;
  /** Core swimming-muscle temperature (°C; ~26.2°C -> 24.7°C at 800 m -> 21.8°C chill dip at 290 m -> 25.4°C). */
  coreTempC: number;
  /** 0..1 gill slit opening (1 = open, 0 = clamped shut). */
  gillOpenAmount: number;
  /** 0..1 intensity of the 290 m ascent-chill cold-water flush. */
  chillDip: number;
  /** Oxygen reserve (%; 100% -> 22% -> 100%). */
  oxygenPct: number;
  /** Elasmobranch heart rate (bpm; 44 bpm surface -> 18 bpm breath-hold -> 38 bpm ascent). */
  bpm: number;
  /** Accumulated continuous heart-beat phase (rad) for jitter-free systolic pulse rendering. */
  heartPhase: number;
  /** Lateral cephalofoil yaw sweep angle (rad) & electro-sweep envelope (0..1). */
  yawSweepRad: number;
  electroSweepAmp: number;
  /** Deep-sea jewel squid normalized stage position, distance (m), and capture/bioluminescence state. */
  squidX: number;
  squidY: number;
  squidDistM: number;
  squidBiolum: number;
  squidCaptured: number;
  /** 0..1 background Oahu seamount school visibility (Ch 1). */
  schoolAlpha: number;
  /** 0..1 thermocline shimmer visibility (Ch 2 / Ch 4). */
  thermoclineAlpha: number;
  /** Whether the upright-phone Thermal Thermos card is expanded. */
  sideCardOpen?: boolean;
  /** One-shot audio trigger flags. */
  gillSealTriggered: boolean;
  electroLockTriggered: boolean;
  ascentChillTriggered: boolean;
  phaseLabel: string;
}

export type SailfishCh3Beat = 'none' | 'real_speed' | 'rewind' | 'slow_mo' | 'live_settle';

export interface SailfishInvisibleSwordState extends SideCardState {
  kind: 'sailfish_invisible_sword';
  elapsed: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  lastChapterAnnounced: number;
  sceneWidthPx: number;
  sceneHeightPx: number;
  /** Depth (m; 0.8..3.8 m) and hydrostatic pressure (atm). */
  depthM: number;
  pressureAtm: number;
  /** Caribbean winter surface water temp (°C; ~26°C February climatology, C17). */
  localTempC: number;
  /** Hero sailfish normalized stage position (0..1) and pitch (rad). */
  heroX: number;
  heroY: number;
  heroPitchRad: number;
  /** Hero sailfish scale multiplier (smoothly zooms in for Ch 2–3, back out for Ch 4). */
  heroZoom: number;
  /** 0..1 sail & pelvic fin flare. */
  sailRaise: number;
  /** 0..1 flank darkening + orange spots (C4). */
  darkFlash: number;
  /** Bill slash yaw angle (rad; -0.698..+0.698 = ±40°). */
  billYawRad: number;
  /** Active Ch 3 forensic beat (1.0x real speed -> rewind -> 70x slow-mo -> live settle). */
  ch3Beat: SailfishCh3Beat;
  /** Parametric slash progress (0..1) shared by Beat A and Beat C via evaluateSailfishSlash(). */
  strikeU: number;
  /** 0..1 translucent cyan rewind wash during Beat B. */
  rewindFlash: number;
  /** 0..1 top-view dorsal inset visibility during Ch 3 Beats B–D. */
  topViewAlpha: number;
  /** 0..1 slow-mo edge vignette & replay pill blend. */
  slowMoBlend: number;
  /** 0..1 stomach fill after hero's Ch 4 catch. */
  stomachFill: number;
  /** Ch 4 team hunt counter (ends at 4 attacks / 1 catch ≈ 1 in 4, C10). */
  attacksCount: number;
  catchesCount: number;
  /** Ch 4 active attacker index (0..5), side preference, and Tier 3 badge alpha. */
  activeAttackerIndex: number;
  activeAttackerSide: 'L' | 'R';
  attackerBadgeAlpha: number;
  /** Ch 4 closing myth-bust badge ("110 km/h? MYTH", C13) alpha. */
  mythBadgeAlpha: number;
  /** Continuous heartbeat phase (rad) driven by dt. */
  heartPhase: number;
  /** One-shot audio trigger flags. */
  realSpeedSlashTriggered: boolean;
  rewindTriggered: boolean;
  slowMoSlashTriggered: boolean;
  heroCatchTriggered: boolean;
  phaseLabel: string;
}

/** Ep 21 scene per chapter: Ch 1 night reef, Ch 2–3 den cutaway, Ch 4 moonlit water column above the den. */
export type OctopusScene = 'reef' | 'den' | 'release';

export interface OctopusLongWatchState extends SideCardState {
  kind: 'octopus_long_watch';
  elapsed: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  lastChapterAnnounced: number;
  sceneWidthPx: number;
  sceneHeightPx: number;
  /**
   * Internal camera depth (m) used only to place the scene; never shown as a number (C24: no sourced den
   * depth). The Mission HUD shows the text `Shallow den` via `getEpisodeTelemetry().depthText`.
   */
  depthM: number;
  pressureAtm: number;
  /** Cold Salish Sea water (~10 °C band, C24). */
  localTempC: number;
  scene: OctopusScene;
  /** 0..1 arm web spread over the crab (Ch 1 pounce, C3). */
  webSpread: number;
  /** 0..1 crab pulled in under the web (Ch 1). */
  crabCaught: number;
  /** 0..1 stomach fill (Ch 1 rises after the crab, Ch 2 drains, Ch 3–4 empty; C9). */
  stomachFill: number;
  /** Egg strings hung from the den ceiling (0..14; Ch 2 builds them, C7). */
  eggStrings: number;
  /** 0..1 entrance stones closing the den (end of Ch 2). */
  denSealed: number;
  /** 0..1 calendar ring fill inside the Brood Card (Ch 3, no month numbers, Q4). */
  broodProgress: number;
  /** 0..1 fade: she grows thinner and paler over the brood (C12). */
  fade: number;
  /** 0..1 egg-thief approach (Ch 3, unnamed scavenger, C11) and 0..1 pushed-away retreat. */
  thiefApproach: number;
  /** 0..1 visibility of the tiny eyes inside the eggs (late Ch 3 onwards, C25). */
  embryoEyes: number;
  /** 0..1 siphon jet strength over the eggs (C10). */
  siphonJet: number;
  /** 0..1 optic-gland pulse envelope (steady before Ch 3, pulsing from Ch 3; C16 hedged). */
  opticGlow: number;
  /** 0..1 hatching progress (Ch 4): eggs empty and babies rise toward the moonlit surface (C14). */
  hatch: number;
  /** Heart rate scale (visual only, slows from Ch 1 to Ch 3; no number shown). */
  heartRate: number;
  /** Continuous heartbeat phase (rad) driven by dt. */
  heartPhase: number;
  /** Tier 3 story-beat badge alphas (< 4 s each). */
  pounceBadgeAlpha: number;
  huntingStopsBadgeAlpha: number;
  thiefBadgeAlpha: number;
  hatchBadgeAlpha: number;
  /** One-shot sound trigger flags. */
  pounceTriggered: boolean;
  thiefTriggered: boolean;
  phaseLabel: string;
}

export type HumboldtCh3Beat = 'none' | 'real_speed' | 'rewind' | 'slow_mo' | 'live_settle';

/** Ep 10 Giant Larvacean (DESIGN.md §2, §9): one 132 s storyboard, no story clock. */
export interface LarvaceanState extends SideCardState {
  kind: 'larvacean_mucus_palace';
  elapsed: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  lastChapterAnnounced: number;
  sceneWidthPx: number;
  sceneHeightPx: number;
  /** Depth (m): the hero at ~100 m (C17) in Ch 1–3, then the falling sinker (time-lapsed, Ch 4). */
  depthM: number;
  pressureAtm: number;
  /** ~9 °C at ~100 m (C19); not shown in Ch 4 (no sourced floor value). */
  localTempC: number;
  /** 0..1 camera framing of the house (push-in in Ch 1, closer in Ch 2, wider in Ch 3). */
  houseZoom: number;
  /** 0..1 water flow through the house (tail pump, C5); drops as the screens clog (Ch 3). */
  flow: number;
  /** 0..1 marine snow caked on the outer screens (C10). */
  clog: number;
  /** 0..1 food packed in the stomach (C8, visual only). */
  stomachFill: number;
  /** 0..1 the animal wriggling out of the house and swimming free (C11; no door). */
  exit: number;
  /** 0..1 the start of a new house showing on the trunk (C12). */
  bud: number;
  /** 0..1 the empty house collapsing into a sinker (C13). */
  collapse: number;
  /** 0..1 progress of the time-lapsed fall (Ch 4). */
  fall: number;
  /** 0..1 abyssal darkening of the water (Ch 4). */
  darkness: number;
  /** 0..1 vampire squid passing the sinker (Ch 4, unnamed, C15). */
  diverPass: number;
  /** 0..1 seafloor rising into view, and 0..1 sea cucumber moving in (Ch 4, unnamed, C15). */
  floorRise: number;
  cucumberApproach: number;
  /** Tier 3 story-beat badge alphas (< 4 s each), and the Ch 4 time-lapse pill. */
  palaceBadgeAlpha: number;
  pumpBadgeAlpha: number;
  wriggleBadgeAlpha: number;
  timeLapseAlpha: number;
  /** Continuous tail-beat phase (rad, ~0.8 beats/s, C9) and heartbeat phase. */
  tailPhase: number;
  heartPhase: number;
  /** One-shot sound trigger flag for the getaway. */
  getawayTriggered: boolean;
  phaseLabel: string;
}

export interface HumboldtSquidState extends SideCardState {
  kind: 'humboldt_squid_double_life';
  elapsed: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  lastChapterAnnounced: number;
  sceneWidthPx: number;
  sceneHeightPx: number;
  /** Depth (m; ~20..300 m) and hydrostatic pressure (atm). */
  depthM: number;
  pressureAtm: number;
  /** Gulf of California water temp (°C; ~24°C surface to ~10°C at 300 m). */
  localTempC: number;
  /** Qualitative oxygen trend (0..1) and label (no % on HUD, C4). */
  oxygenLevel: number;
  oxygenLabel: 'Very low' | 'Low' | 'Rising' | 'High';
  /** Hero squid normalized stage position (0..1) and pitch (rad). */
  heroX: number;
  heroY: number;
  heroPitchRad: number;
  heroZoom: number;
  /** 0..1 mantle jet squeeze pulse. */
  mantlePulse: number;
  /** 0..1 beak gape during Ch3 hand-off. */
  beakGape: number;
  /** Active Ch 3 forensic beat (1.0x real speed -> rewind -> slow-mo -> live settle). */
  ch3Beat: HumboldtCh3Beat;
  /** Parametric tentacle strike progress (0..1) shared by Beat A and Beat C via evaluateTentacleStrike(). */
  strikeU: number;
  /** 0..1 translucent cyan rewind wash during Beat B. */
  rewindFlash: number;
  /** 0..1 slow-mo edge vignette & replay pill blend. */
  slowMoBlend: number;
  /** Lanternfish catch count (0..1) and stomach fill (0..1). */
  catchesCount: number;
  stomachFill: number;
  /** Ch 4 escape sequence state (story-clock driven). */
  whaleApproach: number;
  waterPushAlpha: number;
  inkAlpha: number;
  inkX: number;
  inkY: number;
  escapeJetAlpha: number;
  missedBadgeAlpha: number;
  /** Continuous heartbeat phase (rad) driven by dt. */
  heartPhase: number;
  /** One-shot audio trigger flags. */
  realSnapTriggered: boolean;
  rewindTriggered: boolean;
  slowMoGripTriggered: boolean;
  inkPuffTriggered: boolean;
  escapeJetTriggered: boolean;
  whaleJawMissTriggered: boolean;
  phaseLabel: string;
}

export interface CoralSpawningState extends SideCardState {
  kind: 'coral_spawning';
  elapsed: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  lastChapterAnnounced: number;
  sceneWidthPx: number;
  sceneHeightPx: number;
  /** Depth (m; 0..10 m) and hydrostatic pressure (atm). */
  depthM: number;
  pressureAtm: number;
  /** Local Central GBR November water temp (°C; ~27°C). */
  localTempC: number;
  /** 0..1 moonlight cue intensity & cryptochrome glow. */
  moonGlow: number;
  /** 0..1 polyp tentacle extension. */
  polypExtend: number;
  /** 0..1 bundle "setting" bulge at polyp mouths (Ch 2). */
  bundleSet: number;
  /** 0..1 synchronized upward snowstorm eruption (Ch 3). */
  spawnSnow: number;
  /** 0..1 cardinalfish darting / overwhelmed predator cue (Ch 3). */
  fishSweep: number;
  /** 0..1 calm surface pink slick & cross-fertilization (Ch 4). */
  surfaceSlick: number;
  /** 0..1 days-later planula descent & settlement onto coralline rock (Ch 4). */
  planulaSettle: number;
  /** 0..1 primary polyp basal-plate bud growth (Ch 4). */
  newPolypBud: number;
  /** Tier 3 transient story-beat badge alphas (< 3.5 s each) + Ch 4 time-lapse pill. */
  lunarCueBadgeAlpha: number;
  bundlesSetBadgeAlpha: number;
  upwardSnowBadgeAlpha: number;
  newReefBadgeAlpha: number;
  timeLapseAlpha: number;
  /** Continuous phase for subtle polyp/cilia/water motion (rad). */
  polypPhase: number;
  /** One-shot audio trigger flag for Ch 3 reef eruption. */
  eruptTriggered: boolean;
  phaseLabel: string;
}

export type DolphinMudRingCh3Beat = 'none' | 'real_speed' | 'rewind' | 'slow_mo' | 'live_settle';

export interface DolphinMudRingState extends SideCardState {
  kind: 'dolphin_mud_ring';
  elapsed: number;
  duration: number;
  chapter: 0 | 1 | 2 | 3;
  completed: boolean;
  anchorX: number;
  lastChapterAnnounced: number;
  sceneWidthPx: number;
  sceneHeightPx: number;
  /** Depth (m; 0.3..1.0 m Florida Bay carbonate bank) and hydrostatic pressure (atm). */
  depthM: number;
  pressureAtm: number;
  /** Florida Bay baseline water temp (°C; ~26.0°C, seasonal ~15–34°C). */
  localTempC: number;
  /** 0..1 ring-maker circling & fluke-beat intensity. */
  ringSpin: number;
  /** 0..1 carbonate silt curtain height & density. */
  siltWall: number;
  /** Current ring diameter (m; 0..~8.0 m mean in Florida Bay). */
  ringDiameterM: number;
  /** 0..1 catcher podmate perimeter readiness & jaw gape outside Ch 3 replay. */
  catcherReady: number;
  /** Ch 3 High-Speed Replay beat & normalized strike progress (0..1). */
  ch3Beat: DolphinMudRingCh3Beat;
  strikeU: number;
  rewindFlash: number;
  slowMoBlend: number;
  /** 0..1 silt ring settling & pod regrouping in Ch 4. */
  settleProgress: number;
  /** Mullet caught counter (0 -> 1 after Beat A/C -> 3 by Ch 4). */
  mulletCaught: number;
  /** Stomach fill (0..1) visible in X-Ray. */
  stomachFill: number;
  /** Active pod role label for MUD-RING HUNT card. */
  podRoleLabel: string;
  /** Ring stage label for MUD-RING HUNT card. */
  ringStageLabel: string;
  /** Tier 3 transient story-beat badge alphas (< 4 s each). */
  ringMakerBadgeAlpha: number;
  catcherReadyBadgeAlpha: number;
  rareSkillBadgeAlpha: number;
  /** Continuous phase for fluke beats, mullet cruise, and silt swirl (rad). */
  swimPhase: number;
  /** One-shot audio trigger flags for Ch 3 replay beats. */
  realSnapTriggered: boolean;
  slowSnapTriggered: boolean;
  ch4CatchesTriggered: number;
  phaseLabel: string;
}

export type EpisodeState =
  | BrinicleState
  | HydrothermalState
  | WhaleFallState
  | DvmState
  | BubbleNetState
  | OrcaWaveWashState
  | BrinePoolState
  | BarreleyeState
  | ThresherWhipState
  | BlueWhaleGulpState
  | IguanaColdDiveState
  | SwordfishBulletTimeState
  | GannetPlungeState
  | CuttlefishHypnosisState
  | MantisShrimpStrikeState
  | MantaRicochetState
  | ElectricRayBatteryState
  | HammerheadBreathHoldState
  | SailfishInvisibleSwordState
  | OctopusLongWatchState
  | HumboldtSquidState
  | LarvaceanState
  | CoralSpawningState
  | DolphinMudRingState;

export interface SonarWave {
  x: number;
  depth: number;
  angle: number;
  radius: number;
  maxRadius: number;
  speed: number;
  isBuzz: boolean;
  isCoda?: boolean;
}

export interface Particle {
  x: number;
  depth: number;
  vx: number;
  vDepth: number;
  r: number;
  boyleSurfaceRadius?: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  opacity: number;
  glow: boolean;
}

export type PopupTarget =
  | { kind: 'creature'; uid: number }
  | { kind: 'world'; x: number; depth: number; radiusPx: number };

export interface PopupCallout {
  x: number;
  depth: number;
  text: string;
  color: string;
  life: number;
  /** Left out on phones, where it would repeat what another message or label says. */
  hideOnPhones?: boolean;
  /** False while queued behind 2 active splashes (does not age until promoted). */
  active?: boolean;
  /** Seconds spent waiting in the splash queue. */
  waitSec?: number;
  /** Preferred splash placement slot (0 = top 100 px, 1 = bottom 100 px). */
  slot?: 0 | 1;
  /** Guard so a blocked-placement console warning logs at most once per splash. */
  warnedBlocked?: boolean;
  /** Optional target so the renderer draws a wordless dotted circle while this splash is on screen. */
  target?: PopupTarget;
}

export type AnimalNameSide = 'above' | 'below';

export interface AnimalNameHighlight {
  creatureUid: number;
  creatureId?: string;
  text: string;
  color: string;
  rarity: 1 | 2 | 3 | 4 | 5 | 6;
  /** False while waiting for screen visibility, a free slot, or an unobstructed side. */
  active: boolean;
  /** Seconds spent waiting before appearing (dropped at 8 s). */
  waitSec: number;
  /** Seconds elapsed while showing (3.5 s total). */
  elapsedSec: number;
  /** Locked side chosen when the name starts showing so it never jumps. */
  side?: AnimalNameSide;
  /** Last known distance to the hero in px (tie-breaker for equal rarity). */
  distPx: number;
}

export type SpotlightStoryMode = 'override' | 'chapter_sync';

export type SpotlightCategory = 'physiology' | 'behavior' | 'episode';

export type EpisodeSpotlightFeatureKey =
  // 1. Antarctic Brinicle (12)
  | 'brinicle_sea_ice_rejection'
  | 'brinicle_supercooled_brine'
  | 'brinicle_density_plunge'
  | 'brinicle_ice_chimney'
  | 'brinicle_crystal_tip'
  | 'brinicle_icefish_dodge'
  | 'brinicle_seabed_touchdown'
  | 'brinicle_frost_web'
  | 'brinicle_benthic_encase'
  | 'brinicle_icefish_escape'
  | 'brinicle_haline_halo'
  | 'brinicle_freezing_physics'
  // 2. Hydrothermal Black Smokers (12)
  | 'vent_rift_crack'
  | 'vent_sulfide_chimney'
  | 'vent_pressure_wall'
  | 'vent_supercritical_plume'
  | 'vent_black_smoke'
  | 'vent_thermal_gradient'
  | 'vent_yeti_farming'
  | 'vent_goldilocks_zone'
  | 'vent_bacteria_snow'
  | 'vent_chemosynthesis'
  | 'vent_ghost_octopus'
  | 'vent_europa_blueprint'
  // 3. Abyssal Whale Fall (12)
  | 'whalefall_pod_vigil'
  | 'whalefall_final_breath'
  | 'whalefall_abyssal_sink'
  | 'whalefall_scent_plume'
  | 'whalefall_scavengers'
  | 'whalefall_giant_isopods'
  | 'whalefall_ivory_skeleton'
  | 'whalefall_osedax'
  | 'whalefall_lipid_harvest'
  | 'whalefall_sulfide_mats'
  | 'whalefall_reef'
  | 'whalefall_stepping_stone'
  // 4. Great Diel Vertical Migration (12)
  | 'dvm_polar_dusk'
  | 'dvm_isolume_elevator'
  | 'dvm_krill_vanguard'
  | 'dvm_counter_illum'
  | 'dvm_jellies_squids'
  | 'dvm_largest_migration'
  | 'dvm_phantom_seafloor'
  | 'dvm_swim_bladders'
  | 'dvm_sleeping_predators'
  | 'dvm_dawn_alarm'
  | 'dvm_predawn_retreat'
  | 'dvm_carbon_pump'
  // 5. Humpback Whale Bubble-Net Feeding (12)
  | 'bubblenet_spiral_dive'
  | 'bubblenet_krill_baitball'
  | 'bubblenet_flanker_guard'
  | 'bubblenet_boyle_curtain'
  | 'bubblenet_acoustic_wall'
  | 'bubblenet_tightening_net'
  | 'bubblenet_trumpet_call'
  | 'bubblenet_jaw_gape'
  | 'bubblenet_trumpet_lunge'
  | 'bubblenet_clamped_pouch'
  | 'bubblenet_baleen_sieve'
  | 'bubblenet_tongue_press'
  // 6. Antarctic Orca Wave-Washing (12)
  | 'orcawash_spy_hop'
  | 'orcawash_pulsed_calls'
  | 'orcawash_submerged_apron'
  | 'orcawash_abreast_formation'
  | 'orcawash_kelvin_superposition'
  | 'orcawash_first_fracture'
  | 'orcawash_sub_ice_dive'
  | 'orcawash_shrinking_floe'
  | 'orcawash_wash_off'
  | 'orcawash_bubble_burst'
  | 'orcawash_seal_escape'
  | 'orcawash_fast_ice_refuge'
  // 7. Abyssal Brine Pool (12)
  | 'brine_underwater_shore'
  | 'brine_salt_diapir_rim'
  | 'brine_internal_wave'
  | 'brine_buoyancy_bounce'
  | 'brine_density_wall'
  | 'brine_salt_beats_heat'
  | 'brine_eel_plunge'
  | 'brine_toxic_spasm'
  | 'brine_oxygen_recoil'
  | 'brine_mussel_ring'
  | 'brine_rim_grazers'
  | 'brine_methane_seep'
  // 8. Deep-Sea Barreleye Fish (12)
  | 'barreleye_nostril_illusion'
  | 'barreleye_glass_dome'
  | 'barreleye_siphonophore_chandelier'
  | 'barreleye_copepod_snare'
  | 'barreleye_green_filter'
  | 'barreleye_counter_illum_break'
  | 'barreleye_gimbal_rotate'
  | 'barreleye_tentacle_part'
  | 'barreleye_dome_deflect'
  | 'barreleye_smooth_escape'
  | 'barreleye_eye_reset'
  | 'barreleye_optical_instrument'
  // 9. Pelagic Thresher Shark (12)
  | 'thresher_scythe_tail'
  | 'thresher_baitball_herd'
  | 'thresher_pelagic_depth'
  | 'thresher_pectoral_brake'
  | 'thresher_nose_pitch'
  | 'thresher_spine_coil'
  | 'thresher_fullspeed_crack'
  | 'thresher_slowmo_replay'
  | 'thresher_cavitation_arc'
  | 'thresher_loose_scales'
  | 'thresher_stunned_drift'
  | 'thresher_calm_harvest'
  // 11. Blue Whale — The Biggest Gulp on Earth (12)
  | 'bluewhale_scale'
  | 'bluewhale_krill_swarm'
  | 'bluewhale_slow_heart'
  | 'bluewhale_fluke_power'
  | 'bluewhale_side_roll'
  | 'bluewhale_jaw_drop'
  | 'bluewhale_pleats_unfold'
  | 'bluewhale_parachute'
  | 'bluewhale_baleen_filter'
  | 'bluewhale_two_bpm'
  | 'bluewhale_spout'
  | 'bluewhale_daily_krill'
  // 12. Galápagos Marine Iguana — The Sun-Powered Cold-Current Diver (12)
  | 'iguana_only_sea_lizard'
  | 'iguana_black_skin'
  | 'iguana_heat_charge'
  | 'iguana_cold_current'
  | 'iguana_tail_scull'
  | 'iguana_slow_heart'
  | 'iguana_claw_grip'
  | 'iguana_three_point_teeth'
  | 'iguana_turn_back'
  | 'iguana_double_speed_warmup'
  | 'iguana_salt_sneeze'
  | 'iguana_salt_wig'
  // 13. Swordfish — Bullet-Time at Midnight (12)
  | 'swordfish_dawn_dive'
  | 'swordfish_scattering_layer'
  | 'swordfish_cold_water'
  | 'swordfish_heater_organ'
  | 'swordfish_heat_exchanger'
  | 'swordfish_cold_body'
  | 'swordfish_cold_eye_view'
  | 'swordfish_bullet_time'
  | 'swordfish_giant_eye'
  | 'swordfish_flat_sword'
  | 'swordfish_side_slash'
  | 'swordfish_no_teeth'
  // 14. Cape Gannet & The Sardine Run — The 100 km/h Plunge-Dive (12)
  | 'gannet_cold_corridor'
  | 'gannet_dolphin_herd'
  | 'gannet_binocular_lock'
  | 'gannet_m_tuck'
  | 'gannet_airbag_inflate'
  | 'gannet_spear_entry'
  | 'gannet_bubble_cone'
  | 'gannet_squadron_rain'
  | 'gannet_underwater_flight'
  | 'gannet_underwater_gulp'
  | 'gannet_diving_heart'
  | 'gannet_buoyant_launch'
  // 15. Giant Australian Cuttlefish — The Living Hypnotic Billboard (12)
  | 'cuttlefish_spencer_reef'
  | 'cuttlefish_3d_papillae'
  | 'cuttlefish_w_pupil'
  | 'cuttlefish_skirt_fin'
  | 'cuttlefish_passing_cloud'
  | 'cuttlefish_neural_skin'
  | 'cuttlefish_arm_crown'
  | 'cuttlefish_bullet_harpoon'
  | 'cuttlefish_cuttlebone_trim'
  | 'cuttlefish_dolphin_ambush'
  | 'cuttlefish_ink_pseudomorph'
  | 'cuttlefish_instant_vanish'
  // 16. Peacock Mantis Shrimp — The Crossbow Cavitation Boxer (12)
  | 'mantis_gbr_reef'
  | 'mantis_16ch_barcode'
  | 'mantis_trinocular_lock'
  | 'mantis_extensor_load'
  | 'mantis_saddle_crossbow'
  | 'mantis_sclerite_latch'
  | 'mantis_lamsa_launch'
  | 'mantis_direct_hit1'
  | 'mantis_cavitation_hit2'
  | 'mantis_bouligand_survives'
  | 'mantis_burrow_feast'
  | 'mantis_meral_display'
  // 17. Reef Manta Ray — The Ricochet Cyclone (12)
  | 'manta_hanifaru_bay'
  | 'manta_tidal_culdesac'
  | 'manta_lobe_unfurl'
  | 'manta_barrel_roll'
  | 'manta_ram_ventilation'
  | 'manta_wing_radials'
  | 'manta_ricochet_physics'
  | 'manta_micro_vortices'
  | 'manta_zero_clog'
  | 'manta_drafting_chain'
  | 'manta_cyclone_wall'
  | 'manta_spiral_stomach'
  // 18. Marbled Electric Ray — The 200-Volt Living Battery (12)
  | 'ray_sicily_seabed'
  | 'ray_sand_cloak'
  | 'ray_lorenzini_sense'
  | 'ray_electric_organs'
  | 'ray_series_stack'
  | 'ray_insulation_shield'
  | 'ray_real_speed_shock'
  | 'ray_sync_command'
  | 'ray_200v_dipole'
  | 'ray_whole_swallow'
  | 'ray_battery_recharge'
  | 'ray_camouflage_reset'
  // 19. Scalloped Hammerhead — The Breath-Holding Shark (12)
  | 'hammerhead_seamount_school'
  | 'hammerhead_cephalofoil_lift'
  | 'hammerhead_dusk_plunge'
  | 'hammerhead_thermocline_dive'
  | 'hammerhead_gill_seal'
  | 'hammerhead_core_thermos'
  | 'hammerhead_squid_biolum'
  | 'hammerhead_electro_sweep'
  | 'hammerhead_ampullae_lock'
  | 'hammerhead_ascent_chill'
  | 'hammerhead_290m_gills_open'
  | 'hammerhead_surface_recharge'
  // 20. Sailfish — The Invisible Sword (12)
  | 'sailfish_pack_spot'
  | 'sailfish_small_school'
  | 'sailfish_sails_up'
  | 'sailfish_bill_tip'
  | 'sailfish_calm_school'
  | 'sailfish_dark_flash'
  | 'sailfish_slash_arc'
  | 'sailfish_top_view'
  | 'sailfish_scale_spray'
  | 'sailfish_active_attacker'
  | 'sailfish_wounded_straggler'
  | 'sailfish_myth_badge'
  // 21. Giant Pacific Octopus — The Hunter Who Stopped Eating (12)
  | 'octopus_web_pounce'
  | 'octopus_shell_drill'
  | 'octopus_midden'
  | 'octopus_den_squeeze'
  | 'octopus_egg_strings'
  | 'octopus_hunting_stops'
  | 'octopus_siphon_jets'
  | 'octopus_egg_thief'
  | 'octopus_embryo_eyes'
  | 'octopus_hatchling_rise'
  | 'octopus_moon_light'
  | 'octopus_last_watch'
  // 22. Humboldt Squid — The Red Devil's Double Life (12)
  | 'humboldt_hero_mantle'
  | 'humboldt_neighbour_glow'
  | 'humboldt_o2_gradient'
  | 'humboldt_jet_funnel'
  | 'humboldt_lanternfish_col'
  | 'humboldt_depth_climb'
  | 'humboldt_flash_signal'
  | 'humboldt_tentacle_clubs'
  | 'humboldt_beak_handoff'
  | 'humboldt_water_push'
  | 'humboldt_ink_cloud'
  | 'humboldt_whale_jaw'
  // 10. Giant Larvacean — The 1-Meter Mucus Palace (12)
  | 'larvacean_outer_house'
  | 'larvacean_architect'
  | 'larvacean_inner_filter'
  | 'larvacean_tail_pump'
  | 'larvacean_coarse_screens'
  | 'larvacean_food_stream'
  | 'larvacean_clogged_screen'
  | 'larvacean_getaway'
  | 'larvacean_new_house'
  | 'larvacean_sinker_fall'
  | 'larvacean_midwater_diner'
  | 'larvacean_seafloor_diner'
  // 23. Great Barrier Reef Mass Coral Spawning — The Inverted Lunar Snowstorm (12)
  | 'coral_moonlight_cue'
  | 'coral_cryptochrome_ring'
  | 'coral_spring_warmth'
  | 'coral_bundle_setting'
  | 'coral_lipid_droplets'
  | 'coral_colony_sync'
  | 'coral_polyp_erupt'
  | 'coral_upward_snow'
  | 'coral_predator_swamp'
  | 'coral_surface_slick'
  | 'coral_planula_swim'
  | 'coral_algae_settle'
  | 'dolphin_shallow_bank'
  | 'dolphin_blowhole_breath'
  | 'dolphin_mullet_school'
  | 'dolphin_ring_maker_spin'
  | 'dolphin_silt_wall'
  | 'dolphin_melon_sonar'
  | 'dolphin_ring_closes'
  | 'dolphin_airborne_leap'
  | 'dolphin_pan_bone_jaw'
  | 'dolphin_share_catches'
  | 'dolphin_mud_settles'
  | 'dolphin_rare_skill';

export type PhenomenonSpotlightId =
  | 'alveoli_sealed'
  | 'glide_mode_engaged'
  | 'biolum_wake'
  | 'thermocline_cross'
  | 'boyle_bubbles'
  | 'myoglobin_store'
  | 'burglar_alarm'
  | 'icefish_clear_blood'
  | 'whale_coda'
  | 'species_skill'
  | 'diving_bradycardia'
  | 'exhale_before_dive'
  | 'sleep_adaptation'
  | 'whisker_vortex'
  | 'dragonfish_sniper'
  | 'lanternfish_counter_illum'
  | 'prey_capture_evasion'
  | 'acoustic_buzz_trill'
  | 'polar_temp_inversion'
  | EpisodeSpotlightFeatureKey;

export type SpotlightHeroPart = 'body' | 'chest' | 'head' | 'tail' | 'dorsal';

export type SpotlightPriority = 'normal' | 'high';

export type SpotlightAnchor =
  | { kind: 'hero_part'; part: SpotlightHeroPart }
  | {
      kind: 'creature';
      creatureUid?: number;
      creatureId: string;
      fallbackX: number;
      fallbackDepth: number;
    }
  | { kind: 'world'; x: number; depth: number }
  | { kind: 'episode_feature'; episode: RareEpisodeId; featureKey: EpisodeSpotlightFeatureKey };

export interface SpotlightEnvelope {
  opacity: number;
  scale: number;
  remainingFrac: number;
}

export interface PhenomenonSpotlight {
  id: PhenomenonSpotlightId;
  /** Empty: the circle shows without a label, because the scene has a sign with the same words. */
  badgeText: string;
  accent: string;
  radiusPx: number;
  anchor: SpotlightAnchor;
  elapsedSec: number;
  durationSec: number;
  priority: SpotlightPriority;
  storyMode: SpotlightStoryMode;
  /** Phones show only the ring, where the badge would repeat another message. */
  hideBadgeOnPhones?: boolean;
  category?: SpotlightCategory;
  storyIcon: string;
  storyPhase: string;
  storyTitle: string;
  storyText: string;
}

export interface HuntStop {
  preyData: PreyItem;
  depth: number;
  huntDuration: number;
  foragingDuration?: number;
  climbCloserDepth: number | null;
}

export interface BathymetryNode {
  x: number;
  depth: number;
}

export interface PenguinLeopardDodgeState {
  active: boolean;
  triggered: boolean;
  mode: 'patrol' | 'stalk' | 'chase' | 'miss';
  x: number;
  depth: number;
  vx: number;
  vDepth: number;
  angle: number;
  jawOpen: number;
  timer: number;
}

export interface SimulationState {
  diver: DiverSpecies;
  time: number;
  phase: DivePhase;
  phaseTimer: number;
  diveElapsedMinutes: number;
  cameraX: number;
  cameraDepth: number;
  pxPerMeter: number;
  xrayMode: boolean;
  /** Whether the upright-phone Bluefin Tuna Thermal Engine card is expanded. */
  diveSideCardOpen?: boolean;
  targetDepth: number;
  maxDepthReached: number;
  seafloorDepth: number | null;
  bathymetry?: BathymetryNode[] | null;
  huntDuration: number;
  foragingDuration?: number;
  huntDir: 1 | -1;
  repositionWaypoint: number | null;
  foragingStops: readonly HuntStop[];
  currentStopIndex: number;
  caughtPreyThisTrip: PreyItem[];
  diveTraceDepths: number[];
  hoveredTarget: HoveredTarget | null;
  heroInspectZoom?: number;
  /**
   * Screen point the user inspected, locked when the 2× Inspect Zoom starts (`null` at 1×). `featureId` is the
   * hero feature under it, so episodes with two heroes (orca pod vs. Weddell seal) zoom only the inspected one.
   */
  heroInspectPivot?: { x: number; y: number; featureId?: EpisodeFeatureId } | null;
  isSleepDive: boolean;
  sleepDepth: number;
  episode: EpisodeState | null;
  targetPreyData: PreyItem;
  triggeredMilestones: Set<number | string>;
  spottedThisTrip: Set<string>;
  breathCount: number;
  breachSplashed: boolean;
  secondRecoverySpout: boolean;
  sonarTimer: number;
  sonarLabel: string;
  whale: HeroState;
  prey: PreyInstance | null;
  creatures: CreatureInstance[];
  sonarWaves: SonarWave[];
  particles: Particle[];
  popups: PopupCallout[];
  animalNames?: AnimalNameHighlight[];
  /** Species IDs already shown as an animal highlight name during the current dive. */
  highlightedSpecies?: Set<string>;
  /** Seconds remaining before the next animal highlight name may start (3 s cooldown). */
  animalNameCooldownSec?: number;
  activeSpotlight: PhenomenonSpotlight | null;
  penguinLeopardDodge?: PenguinLeopardDodgeState | null;
}

export interface TripPlan {
  preyData: PreyItem;
  depth: number;
  stops: readonly HuntStop[];
  isSleepDive: boolean;
  sleepDepth: number;
}

export interface EcholocationMetrics {
  active: boolean;
  proximity: number;
  clickInterval: number;
  clicksPerSec: string;
  freqKhz: number;
  isBuzz: boolean;
  label: string;
}

export interface HuntingBuzzMetrics {
  distancePx: number;
  proximity: number;
  buzzKhz: number;
  buzzInterval: number;
  label: string;
}

export interface SquidJetState {
  isJetting: boolean;
  speedMultiplier: number;
  mantleExpand: number;
}

export type RgbColor = readonly [number, number, number];
