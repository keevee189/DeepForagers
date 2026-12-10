/**
 * @fileoverview Single source of truth for every Rare Ocean Episode's soundscape
 * (`rules/standards/episode-soundscape-spec.md`): habitat bed presets and their depth law,
 * the per-episode registry (habitat, opening cue, chapter cues, incidental pool, replay sound mode),
 * the `SimSoundId` → `OceanAudio` dispatch table with cue ownership, and the deterministic
 * `state.time`-driven incidental scheduler.
 *
 * Pure module: no DOM or Web Audio, so every invariant is unit-testable.
 */

import type { OceanAudio } from './audio.js';
import type { SimEvent, SimSoundId } from './simEngine.js';
import type { DiverSpecies, EpisodeState, RareEpisodeId, SimulationState } from './types.js';

// ---------------------------------------------------------------------------
// Habitat bed presets & depth law
// ---------------------------------------------------------------------------

export type HabitatPreset =
  | 'surface_waves'
  | 'under_ice'
  | 'coral_reef'
  | 'temperate_reef'
  | 'open_pelagic'
  | 'twilight'
  | 'abyssal';

export const HABITAT_PRESETS: readonly HabitatPreset[] = [
  'surface_waves',
  'under_ice',
  'coral_reef',
  'temperate_reef',
  'open_pelagic',
  'twilight',
  'abyssal',
];

/** True for the sparse deep habitats, which get a looser gap limit and slower incidental cadence. */
export function isDeepHabitat(preset: HabitatPreset): boolean {
  return preset === 'twilight' || preset === 'abyssal';
}

/** Maximum allowed gap (s) between SFX onsets in a habitat (spec rule 3). */
export function habitatGapLimitSec(preset: HabitatPreset): number {
  return isDeepHabitat(preset) ? 8 : 6;
}

/** Incidental cue interval range (s); the max sits ~1 s under the habitat's gap limit so the limit holds by construction. */
export function habitatIntervalSec(preset: HabitatPreset): readonly [number, number] {
  return isDeepHabitat(preset) ? [4, 7] : [2.5, 5];
}

/** Depth zone boundaries (m): sunlit → twilight at 200 m, twilight → deep/abyssal at 1,000 m. */
export const TWILIGHT_DEPTH_M = 200;
export const ABYSSAL_DEPTH_M = 1000;

/** A preset only ever "deepens" with depth (never brightens): sunlit presets turn twilight below 200 m, anything turns abyssal below 1,000 m. */
export function deepenHabitat(preset: HabitatPreset, depthM: number): HabitatPreset {
  if (depthM >= ABYSSAL_DEPTH_M) return 'abyssal';
  if (depthM >= TWILIGHT_DEPTH_M && preset !== 'abyssal') return 'twilight';
  return preset;
}

/** Target gains for the 4-layer bed mixer (`OceanAudio.setSoundscape`). */
export interface BedMix {
  /** L1 low rumble (140 Hz low-passed noise). */
  rumble: number;
  /** L2 near-surface slosh (band-passed, slowly swelling). */
  slosh: number;
  /** L3 pelagic hiss. */
  hiss: number;
  /** L3 low-pass cutoff (Hz): high frequencies are absorbed with depth. */
  hissCutoffHz: number;
  /** L4 crackle layers (looped impulse buffers). */
  crackleDense: number;
  crackleSparse: number;
  crackleTicks: number;
}

/** Peak budget for the summed bed layers (spec rule 7). */
export const BED_MIX_BUDGET = 0.07;

const BASE_MIX: Record<HabitatPreset, Omit<BedMix, 'hissCutoffHz'>> = {
  surface_waves: { rumble: 0.012, slosh: 0.03, hiss: 0.016, crackleDense: 0, crackleSparse: 0, crackleTicks: 0 },
  under_ice: { rumble: 0.022, slosh: 0.004, hiss: 0.01, crackleDense: 0, crackleSparse: 0, crackleTicks: 0.01 },
  coral_reef: { rumble: 0.01, slosh: 0.012, hiss: 0.012, crackleDense: 0.022, crackleSparse: 0, crackleTicks: 0 },
  temperate_reef: { rumble: 0.012, slosh: 0.016, hiss: 0.014, crackleDense: 0, crackleSparse: 0.016, crackleTicks: 0 },
  open_pelagic: { rumble: 0.016, slosh: 0.01, hiss: 0.02, crackleDense: 0, crackleSparse: 0, crackleTicks: 0 },
  twilight: { rumble: 0.024, slosh: 0, hiss: 0.008, crackleDense: 0, crackleSparse: 0, crackleTicks: 0.006 },
  abyssal: { rumble: 0.032, slosh: 0, hiss: 0.004, crackleDense: 0, crackleSparse: 0, crackleTicks: 0.004 },
};

/** Master trim on the continuous habitat bed so unducked ocean noise stays as subtle as during narration. */
export const BED_GAIN_TRIM = 0.22;

/**
 * Pure bed mix for a habitat at a depth (claims table rows 1–2): near-surface slosh fades within a few metres,
 * the pelagic hiss persists but gets quieter and lower-pitched, the low rumble grows, reef crackle fades away from the reef.
 * `calm` (sleep dives) softens slosh and hiss.
 */
export function computeBedMix(preset: HabitatPreset, depthM: number, calm = false): BedMix {
  const d = Math.max(0, depthM);
  const effective = deepenHabitat(preset, d);
  const base = BASE_MIX[effective];
  const sloshK = Math.exp(-d / 6);
  const hissK = Math.max(0.35, 1 - d / 1500);
  const rumbleK = 1 + Math.min(d, 1000) / 1000 * 0.4;
  const reefK = Math.exp(-d / 60);
  const calmK = calm ? 0.55 : 1;
  const depthT = Math.min(1, d / 1500);
  return {
    rumble: base.rumble * rumbleK * BED_GAIN_TRIM,
    slosh: base.slosh * sloshK * calmK * BED_GAIN_TRIM,
    hiss: base.hiss * hissK * calmK * BED_GAIN_TRIM,
    hissCutoffHz: 2400 * Math.pow(900 / 2400, depthT),
    crackleDense: base.crackleDense * reefK * BED_GAIN_TRIM,
    crackleSparse: base.crackleSparse * reefK * BED_GAIN_TRIM,
    crackleTicks: base.crackleTicks * BED_GAIN_TRIM,
  };
}

/** Sum of all bed layer gains (checked against `BED_MIX_BUDGET`). */
export function bedMixTotal(mix: BedMix): number {
  return mix.rumble + mix.slosh + mix.hiss + mix.crackleDense + mix.crackleSparse + mix.crackleTicks;
}

/** Hero Diver dives (Q3): pack-ice divers start under the ice, everyone else at the open surface; depth deepens the preset. */
export function diverHabitat(diver: DiverSpecies): HabitatPreset {
  return diver === 'narwhal' || diver === 'weddell' ? 'under_ice' : 'surface_waves';
}

// ---------------------------------------------------------------------------
// Cue table (dispatch + ownership)
// ---------------------------------------------------------------------------

/** `OceanAudio` methods that can be called with no arguments. */
export type SoundMethod = {
  [M in Exclude<keyof OceanAudio, 'playCue'>]: OceanAudio[M] extends () => void ? M : never;
}[Exclude<keyof OceanAudio, 'playCue'>];

export type CueOwner = 'shared' | ReadonlyArray<RareEpisodeId | DiverSpecies>;

export interface SoundCue {
  owner: CueOwner;
  audioMethod: SoundMethod;
}

/**
 * Exhaustive `SimSoundId` → synth table (replaces the old `app.ts` switch).
 * Every `audioMethod` appears exactly once, so no species can be silently routed to another species' synth (spec rule 5).
 */
export const SOUND_CUES: Record<SimSoundId, SoundCue> = {
  // Shared generics
  splash: { owner: 'shared', audioMethod: 'playSplash' },
  victory: { owner: 'shared', audioMethod: 'playVictory' },
  glide_engage: { owner: 'shared', audioMethod: 'playGlideEngage' },
  biolum_pulse: { owner: 'shared', audioMethod: 'playBiolumPulse' },
  school_swish: { owner: 'shared', audioMethod: 'playSchoolSwish' },
  bubble_stream: { owner: 'shared', audioMethod: 'playBubbleStream' },
  ice_creak: { owner: 'shared', audioMethod: 'playIceCreak' },
  deep_tick: { owner: 'shared', audioMethod: 'playDeepTick' },
  distant_plunge: { owner: 'shared', audioMethod: 'playDistantPlunge' },
  deep_rumble: { owner: 'shared', audioMethod: 'playDeepRumble' },
  dive_entry: { owner: 'shared', audioMethod: 'playDiveEntry' },
  replay_rewind: { owner: 'shared', audioMethod: 'playReplayRewind' },
  replay_slowmo_onset: { owner: 'shared', audioMethod: 'playReplaySlowMoOnset' },
  fish_swallow: { owner: 'shared', audioMethod: 'playFishSwallow' },
  // Hero Divers
  spout: { owner: ['whale'], audioMethod: 'playSpout' },
  tusk_tap: { owner: ['narwhal'], audioMethod: 'playTuskTap' },
  bubble_flush: { owner: ['weddell', 'orca_wave_wash'], audioMethod: 'playBubbleFlush' },
  weddell_trill: { owner: ['weddell', 'brinicle'], audioMethod: 'playWeddellTrill' },
  micro_bubble_boost: { owner: ['penguin'], audioMethod: 'playMicroBubbleBoost' },
  leatherback_flipper_stroke: { owner: ['leatherback'], audioMethod: 'playLeatherbackFlipperStroke' },
  leatherback_gulp: { owner: ['leatherback'], audioMethod: 'playLeatherbackGulp' },
  leatherback_surface_splash: { owner: ['leatherback'], audioMethod: 'playLeatherbackSurfaceSplash' },
  beaked_spout: { owner: ['beaked_whale'], audioMethod: 'playBeakedSpout' },
  beaked_sonar_click: { owner: ['beaked_whale'], audioMethod: 'playBeakedSonarClick' },
  beaked_suction: { owner: ['beaked_whale'], audioMethod: 'playBeakedSuction' },
  bluefin_hydraulic_burst: { owner: ['bluefin_tuna'], audioMethod: 'playBluefinHydraulicBurst' },
  // Ep 1–8
  ice_crack: { owner: ['brinicle', 'orca_wave_wash'], audioMethod: 'playIceCrack' },
  frost_shimmer: { owner: ['brinicle'], audioMethod: 'playFrostShimmer' },
  brinicle_brine_trickle: { owner: ['brinicle'], audioMethod: 'playBrinicleBrineTrickle' },
  vent_rumble: { owner: ['hydrothermal'], audioMethod: 'playVentRumble' },
  vent_bubble_tick: { owner: ['hydrothermal'], audioMethod: 'playVentBubbleTick' },
  mineral_shimmer: { owner: ['hydrothermal', 'whalefall'], audioMethod: 'playMineralShimmer' },
  humpback_trumpet: { owner: ['bubble_net'], audioMethod: 'playHumpbackTrumpet' },
  bubble_net_chorus: { owner: ['bubble_net'], audioMethod: 'playBubbleNetChorus' },
  orca_call: { owner: ['orca_wave_wash'], audioMethod: 'playOrcaCall' },
  wave_wash: { owner: ['orca_wave_wash'], audioMethod: 'playWaveWash' },
  brine_seep: { owner: ['brine_pool'], audioMethod: 'playBrineSeep' },
  brine_bounce: { owner: ['brine_pool'], audioMethod: 'playBrineBounce' },
  brine_recoil: { owner: ['brine_pool'], audioMethod: 'playBrineRecoil' },
  twilight_shimmer: { owner: ['barreleye_thief'], audioMethod: 'playTwilightShimmer' },
  barreleye_snatch: { owner: ['barreleye_thief'], audioMethod: 'playBarreleyeSnatch' },
  nematocyst_deflect: { owner: ['barreleye_thief'], audioMethod: 'playNematocystDeflect' },
  // Ep 9 Thresher
  thresher_whip_crack: { owner: ['thresher_whip'], audioMethod: 'playThresherWhipCrack' },
  thresher_slowmo_boom: { owner: ['thresher_whip'], audioMethod: 'playThresherSlowMoBoom' },
  thresher_tail_sweep: { owner: ['thresher_whip'], audioMethod: 'playThresherTailSweep' },
  // Ep 10 Blue Whale
  bluewhale_lunge_whoosh: { owner: ['blue_whale_gulp'], audioMethod: 'playBlueWhaleLungeWhoosh' },
  bluewhale_gulp: { owner: ['blue_whale_gulp'], audioMethod: 'playBlueWhaleGulp' },
  bluewhale_heartbeat: { owner: ['blue_whale_gulp'], audioMethod: 'playBlueWhaleHeartbeat' },
  bluewhale_spout: { owner: ['blue_whale_gulp'], audioMethod: 'playBlueWhaleSpout' },
  bluewhale_call: { owner: ['blue_whale_gulp'], audioMethod: 'playBlueWhaleCall' },
  // Ep 11 Iguana
  iguana_splash: { owner: ['iguana_cold_dive'], audioMethod: 'playIguanaSplash' },
  iguana_surge: { owner: ['iguana_cold_dive'], audioMethod: 'playIguanaSurge' },
  iguana_turn_back: { owner: ['iguana_cold_dive'], audioMethod: 'playIguanaTurnBack' },
  iguana_sneeze: { owner: ['iguana_cold_dive'], audioMethod: 'playIguanaSneeze' },
  iguana_surf_break: { owner: ['iguana_cold_dive'], audioMethod: 'playIguanaSurfBreak' },
  // Ep 12 Swordfish
  swordfish_dive: { owner: ['swordfish_bullet_time'], audioMethod: 'playSwordfishDive' },
  swordfish_heater_hum: { owner: ['swordfish_bullet_time'], audioMethod: 'playSwordfishHeaterHum' },
  swordfish_cold_tick: { owner: ['swordfish_bullet_time'], audioMethod: 'playSwordfishColdTick' },
  swordfish_lock: { owner: ['swordfish_bullet_time'], audioMethod: 'playSwordfishLock' },
  swordfish_slash: { owner: ['swordfish_bullet_time'], audioMethod: 'playSwordfishSlash' },
  // Ep 13 Gannet
  gannet_plunge_rush: { owner: ['gannet_plunge_dive'], audioMethod: 'playGannetPlungeRush' },
  gannet_real_splash: { owner: ['gannet_plunge_dive'], audioMethod: 'playGannetRealSplash' },
  gannet_rewind: { owner: ['gannet_plunge_dive'], audioMethod: 'playGannetRewindWhoosh' },
  gannet_slowmo_boom: { owner: ['gannet_plunge_dive'], audioMethod: 'playGannetSlowMoBoom' },
  gannet_underwater_flight: { owner: ['gannet_plunge_dive'], audioMethod: 'playGannetUnderwaterFlight' },
  // Ep 14 Cuttlefish
  cuttlefish_passing_cloud: { owner: ['cuttlefish_hypnosis'], audioMethod: 'playCuttlefishPassingCloud' },
  cuttlefish_real_snap: { owner: ['cuttlefish_hypnosis'], audioMethod: 'playCuttlefishSnap' },
  cuttlefish_rewind: { owner: ['cuttlefish_hypnosis'], audioMethod: 'playCuttlefishRewindWhoosh' },
  cuttlefish_slowmo_pulse: { owner: ['cuttlefish_hypnosis'], audioMethod: 'playCuttlefishSlowMoPulse' },
  cuttlefish_siphon_jet: { owner: ['cuttlefish_hypnosis'], audioMethod: 'playCuttlefishSiphonJet' },
  cuttlefish_fin_ripple: { owner: ['cuttlefish_hypnosis'], audioMethod: 'playCuttlefishFinRipple' },
  // Ep 15 Mantis Shrimp
  mantis_saddle_creak: { owner: ['mantis_shrimp_strike'], audioMethod: 'playMantisSaddleCreak' },
  mantis_real_speed_snap: { owner: ['mantis_shrimp_strike'], audioMethod: 'playMantisRealSpeedSnap' },
  mantis_rewind: { owner: ['mantis_shrimp_strike'], audioMethod: 'playMantisRewindWhoosh' },
  mantis_hit1_thwack: { owner: ['mantis_shrimp_strike'], audioMethod: 'playMantisHit1Thwack' },
  mantis_hit2_cavitation: { owner: ['mantis_shrimp_strike'], audioMethod: 'playMantisHit2Cavitation' },
  mantis_meral_flare: { owner: ['mantis_shrimp_strike'], audioMethod: 'playMantisMeralFlare' },
  mantis_rubble_tick: { owner: ['mantis_shrimp_strike'], audioMethod: 'playMantisRubbleTick' },
  // Ep 16 Manta
  manta_lobe_unfurl: { owner: ['manta_ricochet'], audioMethod: 'playMantaLobeUnfurl' },
  manta_barrel_whoosh: { owner: ['manta_ricochet'], audioMethod: 'playMantaBarrelWhoosh' },
  manta_ricochet_shimmer: { owner: ['manta_ricochet'], audioMethod: 'playMantaRicochetShimmer' },
  manta_cyclone_swell: { owner: ['manta_ricochet'], audioMethod: 'playMantaCycloneSwell' },
  manta_wing_swoosh: { owner: ['manta_ricochet'], audioMethod: 'playMantaWingSwoosh' },
  // Ep 17 Electric Ray
  electric_ray_lorenzini_ping: { owner: ['electric_ray_battery'], audioMethod: 'playElectricRayLorenziniPing' },
  electric_ray_charge_hum: { owner: ['electric_ray_battery'], audioMethod: 'playElectricRayChargeHum' },
  electric_ray_real_shock: { owner: ['electric_ray_battery'], audioMethod: 'playElectricRayRealSpeedShock' },
  electric_ray_rewind: { owner: ['electric_ray_battery'], audioMethod: 'playElectricRayRewindWhoosh' },
  electric_ray_slowmo_volley: { owner: ['electric_ray_battery'], audioMethod: 'playElectricRaySlowMoVolley' },
  electric_ray_sand_settle: { owner: ['electric_ray_battery'], audioMethod: 'playElectricRaySandSettle' },
  electric_ray_sand_shift: { owner: ['electric_ray_battery'], audioMethod: 'playElectricRaySandShift' },
  // Ep 18 Hammerhead
  hammerhead_gill_seal: { owner: ['hammerhead_breath_hold'], audioMethod: 'playHammerheadGillSeal' },
  hammerhead_electro_lock: { owner: ['hammerhead_breath_hold'], audioMethod: 'playHammerheadElectroLock' },
  hammerhead_ascent_chill: { owner: ['hammerhead_breath_hold'], audioMethod: 'playHammerheadAscentChill' },
  hammerhead_tail_sweep: { owner: ['hammerhead_breath_hold'], audioMethod: 'playHammerheadTailSweep' },
  // Ep 19 Sailfish
  sailfish_real_slash: { owner: ['sailfish_invisible_sword'], audioMethod: 'playSailfishRealSlash' },
  sailfish_slowmo_slash: { owner: ['sailfish_invisible_sword'], audioMethod: 'playSailfishSlowMoSlash' },
  sailfish_hero_catch: { owner: ['sailfish_invisible_sword'], audioMethod: 'playSailfishCatch' },
  // Ep 21 Giant Pacific Octopus (water and movement only: octopuses make no calls)
  octopus_siphon_whoosh: { owner: ['octopus_long_watch'], audioMethod: 'playOctopusSiphonWhoosh' },
  octopus_crab_scuttle: { owner: ['octopus_long_watch'], audioMethod: 'playOctopusCrabScuttle' },
  pebble_settle: { owner: ['octopus_long_watch'], audioMethod: 'playPebbleSettle' },
  hatch_shimmer: { owner: ['octopus_long_watch'], audioMethod: 'playHatchShimmer' },
  // Ep 22 Humboldt Squid
  humboldt_jet_pulse: { owner: ['humboldt_squid_double_life'], audioMethod: 'playHumboldtJetPulse' },
  humboldt_real_snap: { owner: ['humboldt_squid_double_life'], audioMethod: 'playHumboldtRealSnap' },
  humboldt_slowmo_grip: { owner: ['humboldt_squid_double_life'], audioMethod: 'playHumboldtSlowMoGrip' },
  humboldt_whale_click: { owner: ['humboldt_squid_double_life'], audioMethod: 'playHumboldtWhaleClick' },
  humboldt_ink_puff: { owner: ['humboldt_squid_double_life'], audioMethod: 'playHumboldtInkPuff' },
  humboldt_escape_jet: { owner: ['humboldt_squid_double_life'], audioMethod: 'playHumboldtEscapeJet' },
  humboldt_whale_jaw_miss: { owner: ['humboldt_squid_double_life'], audioMethod: 'playHumboldtWhaleJawMiss' },
  // Ep 10 Giant Larvacean (water and movement sounds only: no known animal calls)
  larvacean_tail_pump: { owner: ['larvacean_mucus_palace'], audioMethod: 'playLarvaceanTailPump' },
  larvacean_house_slump: { owner: ['larvacean_mucus_palace'], audioMethod: 'playLarvaceanHouseSlump' },
  // Ep 23 Great Barrier Reef Mass Coral Spawning (water/movement/reef sounds only)
  coral_moonlight_chime: { owner: ['coral_spawning'], audioMethod: 'playCoralMoonlightChime' },
  coral_polyp_pulse: { owner: ['coral_spawning'], audioMethod: 'playCoralPolypPulse' },
  coral_bundle_pop: { owner: ['coral_spawning'], audioMethod: 'playCoralBundlePop' },
  coral_bubble_rise: { owner: ['coral_spawning'], audioMethod: 'playCoralBubbleRise' },
  coral_slick_lap: { owner: ['coral_spawning'], audioMethod: 'playCoralSlickLap' },
  // Ep 24 Bottlenose Dolphin — "The Mud-Ring Net" (water/movement + verified echolocation clicks, C6/C9)
  dolphin_blowhole_breath: { owner: ['dolphin_mud_ring'], audioMethod: 'playDolphinBlowholeBreath' },
  dolphin_fluke_thump: { owner: ['dolphin_mud_ring'], audioMethod: 'playDolphinFlukeThump' },
  dolphin_silt_whoosh: { owner: ['dolphin_mud_ring'], audioMethod: 'playDolphinSiltWhoosh' },
  dolphin_click_train: { owner: ['dolphin_mud_ring'], audioMethod: 'playDolphinClickTrain' },
  dolphin_snap_real: { owner: ['dolphin_mud_ring'], audioMethod: 'playDolphinSnapReal' },
  dolphin_snap_slow: { owner: ['dolphin_mud_ring'], audioMethod: 'playDolphinSnapSlow' },
  dolphin_splash_catch: { owner: ['dolphin_mud_ring'], audioMethod: 'playDolphinSplashCatch' },
};

/** True when `who` may emit `sound` (it owns the cue, or the cue is shared). */
export function ownsCue(sound: SimSoundId, who: RareEpisodeId | DiverSpecies): boolean {
  const owner = SOUND_CUES[sound].owner;
  return owner === 'shared' || owner.includes(who);
}

// ---------------------------------------------------------------------------
// Per-episode registry
// ---------------------------------------------------------------------------

/** How incidental cues behave right now: paused, quieter (slow-mo), or normal. */
export type IncidentalMode = 'hush' | 'soft' | 'normal';

/** Gain scale applied to incidental cues in `soft` mode. */
export const SOFT_INCIDENTAL_GAIN = 0.5;

export interface IncidentalCueSpec<E> {
  id: SimSoundId;
  weight: number;
  /** Gain scale so the cue's peak stays within the incidental budget (spec rule 7). Default 1. */
  gain?: number;
  /** 0-based chapters the cue may play in. Omitted = all. */
  chapters?: readonly number[];
  /** Extra state gate (e.g. only while submerged). */
  when?: (ep: E) => boolean;
}

export interface EpisodeSoundscape<E> {
  /** Habitat preset per 0-based chapter; depth may deepen it (`deepenHabitat`). */
  habitat: readonly [HabitatPreset, HabitatPreset, HabitatPreset, HabitatPreset];
  /** Played once when the episode starts (spec rule 1). */
  openingCue: SimSoundId;
  /** Optional stingers played when a chapter is announced. */
  chapterCues?: (chapter: 0 | 1 | 2 | 3, ep: E) => readonly SimSoundId[];
  incidental: readonly IncidentalCueSpec<E>[];
  /** Replay sound mode: `hush` during Beat A + rewind, `soft` during slow-mo (spec rule 8). Default `normal`. */
  incidentalMode?: (ep: E) => IncidentalMode;
}

type EpisodeOf<K extends RareEpisodeId> = Extract<EpisodeState, { kind: K }>;

export type EpisodeSoundscapeRegistry = { [K in RareEpisodeId]: EpisodeSoundscape<EpisodeOf<K>> };

/** Shared helper for the Beat A → rewind → slow-mo replay grammar. */
function replayMode(beat: string, hushBeats: readonly string[], softBeat: string): IncidentalMode {
  if (hushBeats.includes(beat)) return 'hush';
  return beat === softBeat ? 'soft' : 'normal';
}

const stingers =
  (byChapter: readonly (readonly SimSoundId[])[]) =>
  (chapter: 0 | 1 | 2 | 3): readonly SimSoundId[] =>
    byChapter[chapter] ?? [];

export const EPISODE_SOUNDSCAPE: EpisodeSoundscapeRegistry = {
  brinicle: {
    habitat: ['under_ice', 'under_ice', 'under_ice', 'under_ice'],
    openingCue: 'splash',
    chapterCues: stingers([[], ['ice_crack'], ['ice_crack', 'frost_shimmer'], ['frost_shimmer']]),
    incidental: [
      { id: 'ice_creak', weight: 3 },
      { id: 'brinicle_brine_trickle', weight: 3 },
      { id: 'weddell_trill', weight: 1, gain: 0.55 },
    ],
  },
  hydrothermal: {
    habitat: ['abyssal', 'abyssal', 'abyssal', 'abyssal'],
    openingCue: 'vent_rumble',
    chapterCues: stingers([[], ['vent_rumble'], ['mineral_shimmer'], ['mineral_shimmer']]),
    incidental: [
      { id: 'vent_rumble', weight: 3, gain: 0.6 },
      { id: 'vent_bubble_tick', weight: 3 },
      { id: 'mineral_shimmer', weight: 2 },
    ],
  },
  whalefall: {
    habitat: ['abyssal', 'abyssal', 'abyssal', 'abyssal'],
    openingCue: 'splash',
    chapterCues: stingers([[], ['deep_rumble'], ['mineral_shimmer'], ['mineral_shimmer']]),
    incidental: [
      { id: 'mineral_shimmer', weight: 3, chapters: [1, 2, 3] },
      { id: 'deep_tick', weight: 3 },
      { id: 'deep_rumble', weight: 2 },
    ],
  },
  dvm: {
    habitat: ['open_pelagic', 'open_pelagic', 'open_pelagic', 'open_pelagic'],
    openingCue: 'dive_entry',
    chapterCues: stingers([[], ['deep_tick'], [], ['deep_tick']]),
    incidental: [
      { id: 'school_swish', weight: 3 },
      { id: 'deep_tick', weight: 3 },
      { id: 'biolum_pulse', weight: 1 },
    ],
  },
  bubble_net: {
    habitat: ['surface_waves', 'surface_waves', 'surface_waves', 'surface_waves'],
    openingCue: 'bubble_net_chorus',
    chapterCues: stingers([[], ['bubble_net_chorus'], ['humpback_trumpet'], ['splash']]),
    incidental: [
      { id: 'bubble_net_chorus', weight: 2, gain: 0.6, chapters: [1, 2] },
      { id: 'bubble_stream', weight: 3 },
      { id: 'school_swish', weight: 3 },
    ],
  },
  orca_wave_wash: {
    habitat: ['surface_waves', 'surface_waves', 'surface_waves', 'surface_waves'],
    openingCue: 'orca_call',
    chapterCues: (chapter, ep) =>
      chapter === 1
        ? ['orca_call']
        : chapter === 2
          ? ['wave_wash']
          : chapter === 3
            ? ep.outcome === 'capture'
              ? ['bubble_flush', 'orca_call']
              : ['bubble_flush']
            : [],
    incidental: [
      { id: 'ice_creak', weight: 3 },
      { id: 'wave_wash', weight: 2, gain: 0.4 },
      { id: 'orca_call', weight: 1, gain: 0.6 },
    ],
  },
  brine_pool: {
    habitat: ['abyssal', 'abyssal', 'abyssal', 'abyssal'],
    openingCue: 'brine_seep',
    chapterCues: stingers([[], ['brine_bounce'], ['brine_recoil'], ['brine_seep']]),
    incidental: [
      { id: 'brine_seep', weight: 3 },
      { id: 'deep_tick', weight: 2 },
    ],
  },
  barreleye_thief: {
    habitat: ['twilight', 'twilight', 'twilight', 'twilight'],
    openingCue: 'twilight_shimmer',
    chapterCues: stingers([['twilight_shimmer'], ['twilight_shimmer'], ['barreleye_snatch'], ['twilight_shimmer']]),
    incidental: [
      { id: 'twilight_shimmer', weight: 3 },
      { id: 'deep_tick', weight: 3 },
    ],
  },
  thresher_whip: {
    habitat: ['coral_reef', 'coral_reef', 'coral_reef', 'coral_reef'],
    openingCue: 'dive_entry',
    incidental: [
      { id: 'school_swish', weight: 3 },
      { id: 'bubble_stream', weight: 2 },
      { id: 'thresher_tail_sweep', weight: 2 },
    ],
    incidentalMode: (ep) => replayMode(ep.ch3Beat, ['full_speed', 'rewind'], 'slow_mo'),
  },
  blue_whale_gulp: {
    habitat: ['surface_waves', 'open_pelagic', 'open_pelagic', 'surface_waves'],
    openingCue: 'dive_entry',
    incidental: [
      { id: 'school_swish', weight: 3 },
      { id: 'bubble_stream', weight: 2 },
      { id: 'bluewhale_call', weight: 1 },
    ],
  },
  iguana_cold_dive: {
    habitat: ['surface_waves', 'temperate_reef', 'temperate_reef', 'surface_waves'],
    openingCue: 'iguana_surf_break',
    incidental: [
      { id: 'iguana_surge', weight: 3, when: (ep) => ep.submerged },
      { id: 'iguana_surf_break', weight: 3, when: (ep) => !ep.submerged },
      { id: 'bubble_stream', weight: 2, when: (ep) => ep.submerged },
      { id: 'school_swish', weight: 1, when: (ep) => ep.submerged },
    ],
  },
  swordfish_bullet_time: {
    habitat: ['open_pelagic', 'open_pelagic', 'open_pelagic', 'open_pelagic'],
    openingCue: 'dive_entry',
    incidental: [
      { id: 'swordfish_heater_hum', weight: 4, chapters: [1] },
      { id: 'school_swish', weight: 3 },
      { id: 'deep_tick', weight: 2 },
    ],
    incidentalMode: (ep) => (ep.visionMode === 'bullet_time' ? 'soft' : 'normal'),
  },
  gannet_plunge_dive: {
    habitat: ['surface_waves', 'surface_waves', 'surface_waves', 'surface_waves'],
    openingCue: 'distant_plunge',
    incidental: [
      { id: 'distant_plunge', weight: 3 },
      { id: 'school_swish', weight: 2 },
      { id: 'bubble_stream', weight: 2 },
    ],
    incidentalMode: (ep) => replayMode(ep.ch2Beat, ['real_speed', 'rewind'], 'slow_mo'),
  },
  cuttlefish_hypnosis: {
    habitat: ['temperate_reef', 'temperate_reef', 'temperate_reef', 'temperate_reef'],
    openingCue: 'dive_entry',
    incidental: [
      { id: 'school_swish', weight: 2 },
      { id: 'bubble_stream', weight: 2 },
      { id: 'cuttlefish_fin_ripple', weight: 3 },
    ],
    incidentalMode: (ep) => (ep.chapter === 2 ? replayMode(ep.ch3Beat, ['real_speed', 'rewind'], 'slow_mo') : 'normal'),
  },
  mantis_shrimp_strike: {
    habitat: ['coral_reef', 'coral_reef', 'coral_reef', 'coral_reef'],
    openingCue: 'dive_entry',
    incidental: [
      { id: 'bubble_stream', weight: 2 },
      { id: 'school_swish', weight: 2 },
      { id: 'mantis_rubble_tick', weight: 3 },
    ],
    incidentalMode: (ep) => (ep.chapter === 2 ? replayMode(ep.ch3Beat, ['real_speed', 'rewind'], 'slow_mo') : 'normal'),
  },
  manta_ricochet: {
    habitat: ['coral_reef', 'coral_reef', 'coral_reef', 'coral_reef'],
    openingCue: 'dive_entry',
    incidental: [
      { id: 'manta_wing_swoosh', weight: 3 },
      { id: 'school_swish', weight: 2 },
      { id: 'bubble_stream', weight: 2 },
    ],
  },
  electric_ray_battery: {
    habitat: ['temperate_reef', 'temperate_reef', 'temperate_reef', 'temperate_reef'],
    openingCue: 'dive_entry',
    incidental: [
      { id: 'electric_ray_sand_shift', weight: 3 },
      { id: 'school_swish', weight: 2 },
      { id: 'bubble_stream', weight: 2 },
    ],
    incidentalMode: (ep) => (ep.chapter === 2 ? replayMode(ep.ch3Beat, ['real_speed', 'rewind'], 'slow_mo') : 'normal'),
  },
  hammerhead_breath_hold: {
    habitat: ['coral_reef', 'open_pelagic', 'open_pelagic', 'coral_reef'],
    openingCue: 'dive_entry',
    incidental: [
      { id: 'school_swish', weight: 3 },
      { id: 'hammerhead_tail_sweep', weight: 3 },
      { id: 'bubble_stream', weight: 1 },
    ],
  },
  sailfish_invisible_sword: {
    habitat: ['surface_waves', 'open_pelagic', 'open_pelagic', 'open_pelagic'],
    openingCue: 'dive_entry',
    incidental: [
      { id: 'school_swish', weight: 4 },
      { id: 'bubble_stream', weight: 2 },
    ],
    incidentalMode: (ep) => replayMode(ep.ch3Beat, ['real_speed', 'rewind'], 'slow_mo'),
  },
  octopus_long_watch: {
    habitat: ['temperate_reef', 'temperate_reef', 'temperate_reef', 'temperate_reef'],
    openingCue: 'dive_entry',
    chapterCues: stingers([[], ['pebble_settle'], [], ['hatch_shimmer']]),
    incidental: [
      { id: 'octopus_siphon_whoosh', weight: 3 },
      { id: 'bubble_stream', weight: 2 },
      { id: 'octopus_crab_scuttle', weight: 1, chapters: [0, 2] },
      { id: 'school_swish', weight: 1, chapters: [0] },
    ],
  },
  humboldt_squid_double_life: {
    habitat: ['twilight', 'open_pelagic', 'surface_waves', 'twilight'],
    openingCue: 'deep_rumble',
    incidental: [
      { id: 'biolum_pulse', weight: 3, chapters: [0, 1] },
      { id: 'humboldt_jet_pulse', weight: 3 },
      { id: 'school_swish', weight: 2, chapters: [1, 2] },
      { id: 'humboldt_whale_click', weight: 2, chapters: [3] },
    ],
    incidentalMode: (ep) => replayMode(ep.ch3Beat, ['real_speed', 'rewind'], 'slow_mo'),
  },
  larvacean_mucus_palace: {
    habitat: ['twilight', 'twilight', 'twilight', 'abyssal'],
    openingCue: 'deep_tick',
    chapterCues: stingers([[], [], [], ['larvacean_house_slump']]),
    incidental: [
      { id: 'larvacean_tail_pump', weight: 3, chapters: [0, 1, 2] },
      { id: 'deep_tick', weight: 2 },
    ],
  },
  coral_spawning: {
    habitat: ['coral_reef', 'coral_reef', 'coral_reef', 'coral_reef'],
    openingCue: 'coral_moonlight_chime',
    incidental: [
      { id: 'coral_polyp_pulse', weight: 3, chapters: [0, 1] },
      { id: 'coral_bundle_pop', weight: 3, chapters: [1, 2] },
      { id: 'coral_bubble_rise', weight: 3, chapters: [2, 3] },
      { id: 'coral_slick_lap', weight: 2, chapters: [3] },
    ],
  },
  dolphin_mud_ring: {
    habitat: ['surface_waves', 'surface_waves', 'surface_waves', 'surface_waves'],
    openingCue: 'dolphin_blowhole_breath',
    incidental: [
      { id: 'dolphin_blowhole_breath', weight: 2, chapters: [0, 3] },
      { id: 'dolphin_fluke_thump', weight: 3, chapters: [1, 2] },
      { id: 'dolphin_silt_whoosh', weight: 3, chapters: [1, 2, 3] },
      { id: 'dolphin_click_train', weight: 2, chapters: [0, 1, 2] },
      { id: 'dolphin_splash_catch', weight: 2, chapters: [2, 3] },
    ],
    incidentalMode: (ep) => replayMode(ep.ch3Beat, ['real_speed', 'rewind'], 'slow_mo'),
  },
};

/** Registry entry for an episode state (typed loosely for generic callers). */
function soundscapeFor(ep: EpisodeState): EpisodeSoundscape<EpisodeState> {
  return EPISODE_SOUNDSCAPE[ep.kind] as unknown as EpisodeSoundscape<EpisodeState>;
}

/** Effective habitat for an episode at its current chapter and hero depth. */
export function episodeHabitat(ep: EpisodeState, depthM: number): HabitatPreset {
  const entry = soundscapeFor(ep);
  const chapter = Math.max(0, Math.min(3, ep.chapter)) as 0 | 1 | 2 | 3;
  return deepenHabitat(entry.habitat[chapter], depthM);
}

/** Current incidental mode for an episode (`normal` when it declares none). */
export function episodeIncidentalMode(ep: EpisodeState): IncidentalMode {
  return soundscapeFor(ep).incidentalMode?.(ep) ?? 'normal';
}

/** Opening cue for an episode id. */
export function episodeOpeningCue(id: RareEpisodeId): SimSoundId {
  return EPISODE_SOUNDSCAPE[id].openingCue;
}

/** Chapter stingers for an episode state at an announced chapter. */
export function episodeChapterCues(ep: EpisodeState, chapter: 0 | 1 | 2 | 3): readonly SimSoundId[] {
  return soundscapeFor(ep).chapterCues?.(chapter, ep) ?? [];
}

// ---------------------------------------------------------------------------
// Incidental scheduler
// ---------------------------------------------------------------------------

/** Runtime fields the scheduler owns (embedded in `SimRuntime`). */
export interface IncidentalRuntime {
  /** `state.time` at which the next incidental cue is due (null = not scheduled yet). */
  incidentalNextAt: number | null;
  /** `state.time` seen on the previous call (detects resets / time going backwards). */
  incidentalLastTime: number | null;
  /** `state.time` when the completion chime played (Q5), or null. */
  chimePlayedAt: number | null;
}

/** Delay after the opening cue before the first incidental cue. */
export const FIRST_INCIDENTAL_DELAY_SEC = 1.5;
/** After a hush ends, the next cue comes this soon. */
export const POST_HUSH_DELAY_SEC = 0.6;
/** Quiet window after the completion chime before incidental cues resume at half density (Q5). */
export const POST_CHIME_QUIET_SEC = 3;

/** Resets the scheduler (new trip, replay, or `state.time` going backwards). */
export function resetIncidentalRuntime(rt: IncidentalRuntime): void {
  rt.incidentalNextAt = null;
  rt.incidentalLastTime = null;
  rt.chimePlayedAt = null;
}

function pickInterval(range: readonly [number, number], rng: () => number): number {
  const u = Math.max(0, Math.min(0.999999, rng()));
  return range[0] + u * (range[1] - range[0]);
}

function pickCue(ep: EpisodeState, rng: () => number): IncidentalCueSpec<EpisodeState> | null {
  const entry = soundscapeFor(ep);
  const eligible = entry.incidental.filter(
    (c) => (!c.chapters || c.chapters.includes(ep.chapter)) && (!c.when || c.when(ep))
  );
  if (eligible.length === 0) return null;
  const total = eligible.reduce((sum, c) => sum + c.weight, 0);
  let r = Math.max(0, Math.min(0.999999, rng())) * total;
  for (const c of eligible) {
    r -= c.weight;
    if (r < 0) return c;
  }
  return eligible[eligible.length - 1] ?? null;
}

/**
 * Emits quiet habitat/species incidental cues for the active episode, timed by `state.time` so they keep
 * playing through narration boundary holds (spec rule 4). Pauses during replay Beat A + rewind, plays softer in
 * slow-mo, stays silent from `COMPLETE` until chime + 3 s, then continues at half density.
 */
export function stepEpisodeIncidentalSounds(
  state: SimulationState,
  runtime: IncidentalRuntime,
  events: SimEvent[],
  rng: () => number
): void {
  const ep = state.episode;
  if (!ep) return;
  const now = state.time;
  if (runtime.incidentalLastTime !== null && now < runtime.incidentalLastTime) {
    resetIncidentalRuntime(runtime);
  }
  runtime.incidentalLastTime = now;

  const habitat = episodeHabitat(ep, state.whale.depth);
  const range = habitatIntervalSec(habitat);

  if (runtime.incidentalNextAt === null) {
    runtime.incidentalNextAt = now + FIRST_INCIDENTAL_DELAY_SEC;
    return;
  }

  let densityK = 1;
  if (state.phase === 'COMPLETE') {
    if (runtime.chimePlayedAt === null || now < runtime.chimePlayedAt + POST_CHIME_QUIET_SEC) {
      runtime.incidentalNextAt = Math.max(runtime.incidentalNextAt, now + POST_HUSH_DELAY_SEC);
      return;
    }
    densityK = 2;
  }

  const mode = state.phase === 'COMPLETE' ? 'normal' : episodeIncidentalMode(ep);
  if (mode === 'hush') {
    runtime.incidentalNextAt = Math.max(runtime.incidentalNextAt, now + POST_HUSH_DELAY_SEC);
    return;
  }
  if (now < runtime.incidentalNextAt) return;

  const cue = pickCue(ep, rng);
  if (cue) {
    const gain = (cue.gain ?? 1) * (mode === 'soft' ? SOFT_INCIDENTAL_GAIN : 1);
    events.push(gain === 1 ? { kind: 'sound', sound: cue.id, incidental: true } : { kind: 'sound', sound: cue.id, incidental: true, gain });
  }
  runtime.incidentalNextAt = now + pickInterval(range, rng) * densityK;
}
