/**
 * @fileoverview Scientific data catalogs (prey, polar wildlife, physiological superpowers,
 * descent milestones) and pure dive/ocean physics models (pressure, polar temperature inversion,
 * bradycardia, Boyle’s-Law lung collapse, stroke-and-glide buoyancy, and bathymetry).
 * All depths are in meters (`m`), pressures in atmospheres (`atm`), and temperatures in `°C`.
 */

import { DIVER_ORDER, DIVER_SPECS } from './divers.js';
import {
  OCEAN_ZONES,
  PREY_CATALOG,
  WILDLIFE_CATALOG,
  WHALE_ADAPTATIONS,
  SPERM_WHALE_CODA_PATTERNS,
} from './content.js';
import type {
  BathymetryNode,
  BenthicDiverTarget,
  BenthicPreyMotion,
  BurglarAlarmPhase,
  DescentMilestone,
  DiveMode,
  DivePhase,
  DiverSpecies,
  EcholocationMetrics,
  EpisodeFeatureId,
  GlideState,
  HoveredTarget,
  HuntStop,
  HuntingBuzzMetrics,
  OceanZone,
  PreyGuild,
  PreyItem,
  RareEpisodeId,
  SpermWhaleCodaPattern,
  SpotlightEnvelope,
  SquidJetState,
  TripPlan,
  WildlifeItem,
} from './types.js';

export {
  OCEAN_ZONES,
  PREY_CATALOG,
  WILDLIFE_CATALOG,
  WHALE_ADAPTATIONS,
  SPERM_WHALE_CODA_PATTERNS,
};

/** Returns the ocean depth zone (`surface`, `sunlight`, `twilight`, or `midnight`) containing `depth` (m). */
export function getZoneForDepth(depth: number): OceanZone {
  if (depth <= 5) return OCEAN_ZONES[0];
  if (depth <= 200) return OCEAN_ZONES[1];
  if (depth <= 1000) return OCEAN_ZONES[2];
  return OCEAN_ZONES[3];
}

/** Hydrostatic pressure in atmospheres (~1 atm at surface + 1 atm per 10 m). */
export function computeHydrostaticPressure(depthMeters: number): number {
  return Math.max(1, Math.round(1 + Math.max(0, depthMeters) / 10));
}

export const THERMOCLINE_CENTER_DEPTH_M = 230;
export const THERMOCLINE_HALF_BAND_M = 30;

export interface AlveolarCollapseState {
  sealed: boolean;
  shuntIntensity: number;
  collapseDepthM: number;
}

/**
 * Computes whether flexible alveoli have collapsed (`~75–110 m`), shunting remaining air
 * into the rigid cartilage-lined trachea so far less nitrogen (`N₂`) enters the bloodstream (lowers, not removes, bends risk).
 */
export function computeAlveolarCollapseState(
  depthMeters: number,
  lungVolume: number,
  diver: DiverSpecies
): AlveolarCollapseState {
  const collapseDepthM = DIVER_SPECS[diver].negativeBuoyancyThresholdM;
  const sealed = depthMeters >= collapseDepthM || lungVolume <= 0.24;
  const ramp = Math.max(0, Math.min(1, (depthMeters - (collapseDepthM - 30)) / 30));
  return {
    sealed,
    shuntIntensity: sealed ? 1 : Number(ramp.toFixed(3)),
    collapseDepthM,
  };
}

export interface MyoglobinVisualState {
  fillRatio: number;
  fillColor: string;
  strokeColor: string;
  pillText: string;
  musclePct: number;
  bloodPct: number;
}

/**
 * Computes live oxymyoglobin -> deoxymyoglobin muscle color and species-accurate O₂ store label.
 * Cetaceans store ~50% of O₂ in muscle myoglobin; seals rely more on blood (~60–65%) + ~30–35% myoglobin.
 */
export function computeMyoglobinState(oxygenPct: number, diver: DiverSpecies): MyoglobinVisualState {
  const fillRatio = Math.max(0, Math.min(1, oxygenPct / 100));
  const r = Math.round(108 + fillRatio * (251 - 108));
  const g = Math.round(22 + fillRatio * (75 - 22));
  const b = Math.round(52 + fillRatio * (110 - 52));
  const stores = DIVER_SPECS[diver].oxygenStores;
  return {
    fillRatio,
    fillColor: `rgba(${r}, ${g}, ${b}, ${0.42 + fillRatio * 0.42})`,
    strokeColor: `rgba(${Math.min(255, r + 24)}, ${Math.min(255, g + 36)}, ${Math.min(255, b + 36)}, 0.88)`,
    pillText: stores.pillLabel,
    musclePct: stores.musclePct,
    bloodPct: stores.bloodPct,
  };
}

/**
 * Computes bioluminescent plankton wake intensity (`0..1`) shed by beating flukes, flippers or tails below `180 m`.
 * Suppressed to `0` during silent `Glide Mode` (`glideFactor > 0.5`) or sleep dives.
 */
export function computeBiolumWakeIntensity(
  depthMeters: number,
  swimFreq: number,
  glideFactor: number,
  isSleepDive: boolean
): number {
  if (isSleepDive || depthMeters < 180 || glideFactor > 0.5 || swimFreq < 1.5) {
    return 0;
  }
  const depthRamp = Math.min(1, (depthMeters - 180) / 140);
  const effortRamp = Math.min(1, (swimFreq - 1.5) / 4.0);
  const silentFactor = Math.max(0, 1 - glideFactor * 2);
  return Number((depthRamp * effortRamp * silentFactor).toFixed(3));
}

/** Boyle's Law bubble radius scaling: r(d) = r0 * (1 + d / 10)^(-1/3), clamped to >= 0.6 px. */
export function computeBoyleBubbleRadius(surfaceRadiusPx: number, depthMeters: number): number {
  const pressureAtm = 1 + Math.max(0, depthMeters) / 10;
  return Math.max(0.6, surfaceRadiusPx * Math.cbrt(1 / pressureAtm));
}

/**
 * Southern Ocean temperature inversion with a 200–260 m thermocline/halocline step:
 * Cold -1.3°C Polar Surface Water sits above denser, slightly warmer (+1.1°C) Circumpolar Deep Water.
 */
export function computeOceanTemperature(depthMeters: number): number {
  const d = Math.max(0, depthMeters);
  if (d <= 0) return -1.3;
  // Smooth sigmoidal jump across the 200–260 m density boundary
  const thermoclineMix = 1 / (1 + Math.exp(-(d - THERMOCLINE_CENTER_DEPTH_M) / 14));
  const deepRamp = Math.min(1, Math.max(0, (d - 260) / (1200 - 260)));
  const temp = -1.3 + thermoclineMix * 1.95 + deepRamp * 0.45;
  return Number(Math.min(1.1, temp).toFixed(1));
}

/** Hero diver profile cards displayed when clicking the active diver on canvas. */
export const HERO_BIO_CARDS: Record<
  DiverSpecies,
  {
    emoji: string;
    name: string;
    subtitle: string;
    description: string;
    interaction: string;
  }
> = {
  whale: DIVER_SPECS.whale.bioCard,
  seal: DIVER_SPECS.seal.bioCard,
  weddell: DIVER_SPECS.weddell.bioCard,
  narwhal: DIVER_SPECS.narwhal.bioCard,
  penguin: DIVER_SPECS.penguin.bioCard,
  leatherback: DIVER_SPECS.leatherback.bioCard,
  beaked_whale: DIVER_SPECS.beaked_whale.bioCard,
  bluefin_tuna: DIVER_SPECS.bluefin_tuna.bioCard,
};

/** Returns the depth-ruler maximum scale in metres (3,000 m for Cuvier's beaked whale; 2,400 m otherwise). */
export function getDiverMaxDepthScaleM(diver: DiverSpecies, isEpisode = false): number {
  if (!isEpisode && diver === 'beaked_whale') return 3000;
  if (!isEpisode && diver === 'bluefin_tuna') return 800;
  return 2400;
}

/**
 * Formats recorded dive depths (meters) into SVG polyline points for the Depth Ruler sparkline
 * aligned 0–maxDepthMeters top-to-bottom.
 */
export function buildDiveProfilePoints(
  depths: readonly number[],
  maxDepthMeters = 2400
): string {
  if (depths.length === 0) return '';
  const clampY = (d: number): number =>
    Number(Math.max(2, Math.min(98, (d / maxDepthMeters) * 100)).toFixed(1));
  if (depths.length === 1) {
    const y = clampY(depths[0]);
    return `4,${y} 12,${y}`;
  }
  const n = depths.length;
  return depths
    .map((d, i) => {
      const x = Number((4 + (i / (n - 1)) * 92).toFixed(1));
      const y = clampY(d);
      return `${x},${y}`;
    })
    .join(' ');
}

/** Boyle's-law inspired lung volume fraction (1.0 at 0 m -> 0.15 compressed flat past 200 m). */
export function computeTargetLungVolume(depthMeters: number): number {
  return DIVER_SPECS.whale.computeLungVolume(depthMeters, false);
}

/** Sperm whale bradycardia heart rate (60 bpm at surface -> ~13 bpm at 1,000 m+). */
export function computeWhaleTargetBpm(depthMeters: number): number {
  return DIVER_SPECS.whale.computeTargetBpm(depthMeters);
}

/** Elephant seal lung volume: exhales to ~38% right before diving, collapsing to ~10% past 200 m. */
export function computeSealLungVolume(depthMeters: number, exhaled = true): number {
  return DIVER_SPECS.seal.computeLungVolume(depthMeters, exhaled);
}

/** Elephant seal extreme bradycardia: ~100 bpm at surface -> ~8 bpm at depth (~6 bpm during Sleep Spiral). */
export function computeSealTargetBpm(depthMeters: number, sleeping = false): number {
  return DIVER_SPECS.seal.computeTargetBpm(depthMeters, { sleeping });
}

/** Peripheral vasoconstriction (0 = normal blood flow, 1 = core-only blood flow to brain & heart). */
export function computeSealVasoconstriction(depthMeters: number): number {
  return Math.min(1, Math.max(0, (depthMeters - 30) / 170));
}

/** Weddell seal exhaled lung collapse: exhales ~50% at breathing hole -> ~12% flat by 100m. */
export function computeWeddellLungVolume(depthMeters: number, exhaled: boolean): number {
  return DIVER_SPECS.weddell.computeLungVolume(depthMeters, exhaled);
}

/** Weddell seal diving bradycardia: ~75 bpm at breathing hole -> ~14 bpm at depth (~12 bpm during float nap). */
export function computeWeddellTargetBpm(
  depthMeters: number,
  sleeping = false,
  chasing = false
): number {
  return DIVER_SPECS.weddell.computeTargetBpm(depthMeters, { sleeping, chasing });
}

/**
 * Weddell seal "Spleen Turbo" contraction (0 = relaxed at surface, 1 = fully contracted below 240m),
 * squeezing stored oxygenated red blood cells into circulation for 45–80 min under-ice dives.
 */
export function computeWeddellSpleenContraction(depthMeters: number): number {
  return Math.min(1, Math.max(0, (depthMeters - 40) / 200));
}

/** Weddell seal acoustic & bubble-flush telemetry status. */
export function computeWeddellTrillStatus(
  depthMeters: number,
  isHunting: boolean,
  caught: boolean
): { active: boolean; label: string } {
  if (caught) return { active: false, label: 'Quiet' };
  if (isHunting) return { active: true, label: 'Bubble Flush!' };
  if (depthMeters >= 110) return { active: true, label: 'Sci-Fi Trill' };
  return { active: false, label: 'Ice Vision' };
}

/** Narwhal deep-freeze bradycardia: ~60 bpm at ice lead -> ~6 bpm in 1,500m+ winter trenches (~14 bpm in half-brain sleep). */
export function computeNarwhalTargetBpm(
  depthMeters: number,
  sleeping = false,
  chasing = false
): number {
  return DIVER_SPECS.narwhal.computeTargetBpm(depthMeters, { sleeping, chasing });
}

/** Narwhal 5° surgical laser-beam echolocation (narrowest sonar beam of any animal!). */
export function computeNarwhalLaserSonar(
  currentDepth: number,
  targetDepth: number,
  distancePx: number | null,
  caught: boolean
): { active: boolean; isBuzz: boolean; proximity: number; clickInterval: number; label: string } {
  if (caught) {
    return { active: false, isBuzz: false, proximity: 0, clickInterval: 1.5, label: 'Quiet' };
  }
  if (distancePx !== null) {
    const prox = Math.max(0, Math.min(1, 1 - distancePx / 280));
    return {
      active: true,
      isBuzz: prox > 0.45,
      proximity: prox,
      clickInterval: 0.36 - prox * 0.24,
      label: prox > 0.55 ? '5° Laser Buzz!' : '5° Laser Lock',
    };
  }
  if (currentDepth < 140) {
    return { active: false, isBuzz: false, proximity: 0, clickInterval: 1.5, label: 'Ice Lead Scan' };
  }
  const remaining = Math.max(0, targetDepth - currentDepth);
  const prox = Math.max(0, Math.min(1, 1 - remaining / 420));
  return {
    active: true,
    isBuzz: prox > 0.72,
    proximity: prox,
    clickInterval: 1.25 - prox * 0.92,
    label: prox > 0.72 ? '5° Laser Buzz!' : '5° Laser Sonar',
  };
}

/** Sensory nerve activity along the Narwhal's 3m tusk (10 million tubules sensing salinity, temp & pressure). */
export function computeNarwhalTuskSensitivity(depthMeters: number): number {
  return Number(Math.min(1, 0.25 + (Math.max(0, depthMeters) / 1200) * 0.75).toFixed(3));
}

export interface StrokeAndGlideInput {
  diver: DiverSpecies;
  depthMeters: number;
  lungVolume: number;
  phase: DivePhase;
  isGoingDown: boolean;
  isSleepDive: boolean;
  nearSeafloorFlare: boolean;
  inEpisode: boolean;
}

/**
 * Species-specific lung-collapse depth (meters) where negative buoyancy initiates passive freefall gliding.
 * Exhaling seals become negatively buoyant shallower than full-breath cetaceans.
 */
export function getNegativeBuoyancyThreshold(diver: DiverSpecies): number {
  return DIVER_SPECS[diver].negativeBuoyancyThresholdM;
}

/**
 * Computes Stroke-and-Glide Negative Buoyancy state during deep descent / downward repositioning.
 * Smoothly transitions across a 35m band once lungs compress (<= 45% volume), cutting O₂ burn by 50%.
 */
export function computeStrokeAndGlideState(input: StrokeAndGlideInput): GlideState {
  const thresholdDepthM = getNegativeBuoyancyThreshold(input.diver);
  const inactiveEffort = input.phase === 'SLEEPING' ? 0 : 100;

  if (
    input.inEpisode ||
    (input.phase !== 'DESCENDING' && input.phase !== 'REPOSITIONING') ||
    !input.isGoingDown ||
    input.nearSeafloorFlare ||
    (input.isSleepDive && input.diver !== 'seal') ||
    input.lungVolume > 0.45 ||
    input.depthMeters <= thresholdDepthM
  ) {
    return {
      active: false,
      glideFactor: 0,
      flukeEffortPct: inactiveEffort,
      oxygenSavingsPct: 0,
      thresholdDepthM,
    };
  }

  const raw = Math.max(0, Math.min(1, (input.depthMeters - thresholdDepthM) / 35));
  const glideFactor = raw * raw * (3 - 2 * raw);
  return {
    active: glideFactor >= 0.5,
    glideFactor,
    flukeEffortPct: Math.round((1 - glideFactor) * 100),
    oxygenSavingsPct: Math.round(glideFactor * 50),
    thresholdDepthM,
  };
}

/**
 * Heart-rate-coupled oxygen depletion rate (% per simulated second).
 * Deep bradycardia (low BPM), sleep, Weddell spleen contraction, and passive Glide Mode conserve oxygen.
 */
export function computeOxygenDrainPerSec(
  bpm: number,
  diver: DiverSpecies,
  isSleeping: boolean,
  isChasing: boolean,
  glideFactor = 0
): number {
  if (diver === 'bluefin_tuna') {
    // Obligate 24/7 ram ventilator: breathes continuously while swimming rather than holding breath.
    return 0;
  }
  const spec = DIVER_SPECS[diver];
  const metabRatio = Math.max(0.12, Math.min(1, bpm / spec.surfaceBpm));
  const activityBoost = isSleeping ? 0.32 : isChasing ? 1.45 : 1.0;
  const clampedGlide = Math.max(0, Math.min(1, glideFactor));
  const glideMultiplier = isSleeping || isChasing ? 1 : 1 - 0.5 * clampedGlide;
  return spec.oxygenBaseRate * (0.38 + 0.62 * metabRatio) * activityBoost * glideMultiplier;
}

/** Elephant seal whisker & night-vision sensing (no sonar!). */
export function computeWhiskerTracking(
  currentDepth: number,
  targetDepth: number,
  distancePx: number | null,
  caught: boolean
): { active: boolean; proximity: number; label: string } {
  if (caught) return { active: false, proximity: 0, label: 'Quiet' };
  if (distancePx !== null) {
    const prox = Math.max(0, Math.min(1, 1 - distancePx / 250));
    return {
      active: true,
      proximity: prox,
      label: prox > 0.6 ? 'Whisker Lock! 〰️' : 'Wake Sense 〰️',
    };
  }
  if (currentDepth <= 150) {
    return { active: false, proximity: 0, label: 'Eyes & Whiskers' };
  }
  const remaining = Math.max(0, targetDepth - currentDepth);
  const prox = Math.max(0, Math.min(1, 1 - remaining / 280));
  return {
    active: true,
    proximity: prox,
    label: prox > 0.55 ? 'Wake Sense 〰️' : 'Night Vision 👁️',
  };
}

/** Progressive echolocation scaling during descent (slow clicks every ~1.65s -> faster as prey nears). */
export function computeDescentEcholocation(
  currentDepth: number,
  targetDepth: number
): EcholocationMetrics {
  if (currentDepth <= 220) {
    return {
      active: false,
      proximity: 0,
      clickInterval: 1.65,
      clicksPerSec: '0.0',
      freqKhz: 0,
      isBuzz: false,
      label: 'Quiet',
    };
  }
  const remaining = Math.max(0, targetDepth - currentDepth);
  const proximity = Math.max(0, Math.min(1, 1 - remaining / 340));
  const clickInterval = 1.65 - proximity * 1.38;
  const clicksPerSec = (1 / clickInterval).toFixed(1);
  const freqKhz = Math.round(2 + proximity * 10);
  const label = proximity > 0.65 ? `${clicksPerSec}/s • ${freqKhz} kHz` : `${clicksPerSec}/s • Click`;

  return {
    active: true,
    proximity,
    clickInterval,
    clicksPerSec,
    freqKhz,
    isBuzz: proximity > 0.78,
    label,
  };
}

/** Close-range hunting echolocation buzz (10 kHz -> 30 kHz as distance closes to prey). */
export function computeHuntingBuzz(
  preyX: number,
  preyDepth: number,
  whaleNoseX: number,
  whaleDepth: number,
  pxPerMeter: number,
  caught: boolean
): HuntingBuzzMetrics {
  const distancePx = Math.hypot(preyX - whaleNoseX, (preyDepth - whaleDepth) * pxPerMeter);
  const proximity = Math.max(0, Math.min(1, 1 - distancePx / 220));
  const buzzKhz = Math.round(10 + proximity * 20);
  const buzzInterval = 0.22 - proximity * 0.13;
  return {
    distancePx,
    proximity,
    buzzKhz,
    buzzInterval,
    label: caught ? 'Quiet' : `${buzzKhz} kHz Buzz!`,
  };
}

/** Classifies prey into ecological foraging guilds for terminal capture pacing and evasion. */
export function getPreyGuild(
  prey: Pick<PreyItem, 'id' | 'habitat' | 'struggleLevel'>
): PreyGuild {
  if (prey.id === 'colossal_squid' || prey.id === 'warty_squid' || prey.struggleLevel === 'epic') {
    return 'cephalopod';
  }
  if (prey.habitat === 'benthic') {
    return 'benthic';
  }
  return 'mesopelagic';
}

/**
 * Terminal capture (`HUNTING`) duration in seconds.
 * When `prey` is supplied, tailors capture duration by ecological guild:
 * - small/sluggish mesopelagic prey: ~3.2–3.8 s crisp buzz + suction slurp
 * - benthic/shelf prey: ~4.7–5.4 s terrain-hugging flush & lunge
 * - large active cephalopods (colossal/warty squid): ~6.4–7.2 s jet-burst pursuit & struggle
 * Without `prey`, preserves legacy 5–10 s fallback range.
 */
export function computeHuntDuration(
  rng: () => number = Math.random,
  prey?: Pick<PreyItem, 'id' | 'habitat' | 'struggleLevel'>
): number {
  if (!prey) return 5 + rng() * 5;
  const guild = getPreyGuild(prey);
  if (guild === 'cephalopod') {
    return Number((6.4 + rng() * 0.8).toFixed(2));
  }
  if (guild === 'benthic') {
    return Number((4.7 + rng() * 0.7).toFixed(2));
  }
  return Number((3.2 + rng() * 0.6).toFixed(2));
}

/**
 * Horizontal `FORAGING` search duration before prey lock-on:
 * - Stop 0 (first stop): ~4.0–5.0 s
 * - Stops 1+ (subsequent stops after REPOSITIONING): ~2.0–2.5 s
 */
export function computeForagingDuration(
  stopIndex: number,
  rng: () => number = Math.random
): number {
  if (stopIndex <= 0) {
    return Number((4.0 + rng() * 1.0).toFixed(2));
  }
  return Number((2.0 + rng() * 0.5).toFixed(2));
}

/**
 * Computes smooth level-out flare starting ~75 m above `targetDepthMeters` during `DESCENDING`.
 * Eases pitch from steep transit (`basePitchRad`, default ~58° / 1.02 rad) toward ~10° (0.17 rad)
 * while ramping forward horizontal cruise speed from 0 to 84 px/s so the diver curves gracefully
 * into the horizontal `FORAGING` stratum.
 */
export function computeDescentLevelOutFlare(
  depthMeters: number,
  targetDepthMeters: number,
  basePitchRad = 1.02
): { flareT: number; targetPitchRad: number; cruiseSpeedPx: number } {
  const flareBandM = 75;
  const distRemaining = Math.max(0, targetDepthMeters - depthMeters);
  if (distRemaining >= flareBandM) {
    return { flareT: 0, targetPitchRad: basePitchRad, cruiseSpeedPx: 0 };
  }
  const linear = Math.max(0, Math.min(1, 1 - (distRemaining - 12) / (flareBandM - 12)));
  const flareT = linear * linear * (3 - 2 * linear);
  return {
    flareT,
    targetPitchRad: basePitchRad * (1 - flareT) + 0.17 * flareT,
    cruiseSpeedPx: 84 * flareT,
  };
}

/**
 * Computes biologging-inspired vertical foraging wiggle offset and horizontal cruise kinematics
 * during the `FORAGING` search phase before prey lock-on:
 * - Pelagic: smooth ±10–16 m vertical search wiggles (Elephant Seals slightly livelier for wake tracking)
 * - Benthic: gentler ±2.5–4.5 m terrain-following undulations hugging the continental shelf
 */
export function computeForagingWiggleTarget(
  phaseTimer: number,
  isBenthic: boolean,
  diver: DiverSpecies
): { targetDepthOffsetM: number; targetPitchRad: number; cruiseSpeedPx: number } {
  if (isBenthic) {
    const amp = 3.5;
    const freq = 1.65;
    const offset = Math.sin(phaseTimer * freq) * amp + Math.sin(phaseTimer * freq * 0.5 + 0.9) * 1.0;
    const slope = Math.cos(phaseTimer * freq) * amp * freq;
    return {
      targetDepthOffsetM: offset,
      targetPitchRad: Math.max(-0.14, Math.min(0.14, slope * 0.022)),
      cruiseSpeedPx: diver === 'seal' || diver === 'weddell' ? 86 : 80,
    };
  }
  const primaryAmp = diver === 'seal' ? 13.5 : 11.5;
  const secondaryAmp = diver === 'seal' ? 2.5 : 1.8;
  const freq = diver === 'seal' ? 1.85 : 1.5;
  const offset =
    Math.sin(phaseTimer * freq) * primaryAmp +
    Math.sin(phaseTimer * freq * 2.1 + 0.7) * secondaryAmp;
  const velMps =
    Math.cos(phaseTimer * freq) * primaryAmp * freq +
    Math.cos(phaseTimer * freq * 2.1 + 0.7) * secondaryAmp * freq * 2.1;
  return {
    targetDepthOffsetM: offset,
    targetPitchRad: Math.max(-0.24, Math.min(0.24, velMps * 0.011)),
    cruiseSpeedPx: diver === 'seal' ? 92 : diver === 'narwhal' ? 88 : 84,
  };
}

/**
 * Models squid jet-propulsion locomotion:
 * - Water intake pause (~56% of cycle): slows down while mantle expands to draw water in.
 * - Jet push (~44% of cycle): mantle contracts sharply to burst forward/away.
 */
export function computeSquidJetCycle(timeSeconds: number, periodSeconds = 1.05): SquidJetState {
  const phase = (((timeSeconds % periodSeconds) + periodSeconds) % periodSeconds) / periodSeconds;
  if (phase < 0.56) {
    const intakeT = phase / 0.56;
    return {
      isJetting: false,
      speedMultiplier: 0.14 + 0.08 * (1 - intakeT),
      mantleExpand: 0.25 + 0.75 * Math.sin(intakeT * Math.PI * 0.5),
    };
  }
  const jetT = (phase - 0.56) / 0.44;
  const thrust = Math.sin(jetT * Math.PI);
  return {
    isJetting: true,
    speedMultiplier: 0.35 + thrust * 2.15,
    mantleExpand: 1 - jetT * 0.9,
  };
}

/** Helper returning diver-appropriate interaction text for prey or wildlife. */
export function getDiverInteraction(
  item: {
    whaleInteraction: string;
    sealInteraction: string;
    weddellInteraction?: string;
    narwhalInteraction?: string;
    penguinInteraction?: string;
    leatherbackInteraction?: string;
    beakedWhaleInteraction?: string;
    bluefinTunaInteraction?: string;
  },
  diver: DiverSpecies
): string {
  if (diver === 'beaked_whale') return item.beakedWhaleInteraction ?? item.whaleInteraction;
  if (diver === 'bluefin_tuna') return item.bluefinTunaInteraction ?? item.whaleInteraction;
  if (diver === 'leatherback') return item.leatherbackInteraction ?? item.whaleInteraction;
  if (diver === 'narwhal') return item.narwhalInteraction ?? item.whaleInteraction;
  if (diver === 'weddell') return item.weddellInteraction ?? item.sealInteraction;
  if (diver === 'penguin') return item.penguinInteraction ?? item.weddellInteraction ?? item.sealInteraction;
  return diver === 'seal' ? item.sealInteraction : item.whaleInteraction;
}

/** Returns true if a wildlife neighbor belongs in the active diver's ocean region. */
export function isWildlifeInDiverRegion(item: WildlifeItem, diver: DiverSpecies): boolean {
  const diverRegion = DIVER_SPECS[diver].region;
  const isArctic = diverRegion === 'arctic';
  const isNorthAtlantic = diverRegion === 'north_atlantic';
  const isNorthPacific = diverRegion === 'north_pacific';
  if (item.region === 'north_pacific') return isNorthPacific;
  if (item.region === 'north_atlantic') return isNorthAtlantic;
  if (item.region === 'arctic') return isArctic;
  if (item.region === 'antarctic') return !isArctic && !isNorthAtlantic && !isNorthPacific;
  // Backward-compatible classification for Antarctic-endemic species without explicit region tag
  const antarcticOnlyKinds = new Set([
    'penguin',
    'seal',
    'crabeater_seal',
    'leopard_seal',
    'elephant_seal',
    'icefish',
    'bottlenose_whale',
    'sperm_whale',
    'dumbo',
  ]);
  if ((isArctic || isNorthAtlantic || isNorthPacific) && antarcticOnlyKinds.has(item.kind)) return false;
  if (isNorthAtlantic && item.kind === 'orca') return false;
  return true;
}

/** Returns only prey items realistic for the given diver species. */
export function getPreyCatalogForDiver(diver: DiverSpecies): readonly PreyItem[] {
  if (diver === 'bluefin_tuna') {
    const bluefinIds = new Set(['japanese_anchovy', 'japanese_sardine', 'chub_mackerel', 'japanese_flying_squid']);
    return PREY_CATALOG.filter((p) => bluefinIds.has(p.id));
  }
  if (diver === 'beaked_whale') {
    const beakedIds = new Set(['hatteras_squid', 'abyssal_grenadier']);
    return PREY_CATALOG.filter((p) => beakedIds.has(p.id));
  }
  if (diver === 'leatherback') {
    const leatherbackIds = new Set(['lions_mane_jelly', 'moon_jelly', 'pyrosome']);
    return PREY_CATALOG.filter((p) => leatherbackIds.has(p.id));
  }
  if (diver === 'narwhal') {
    const narwhalIds = new Set(['halibut', 'arctic_cod', 'glass_squid', 'armhook_squid']);
    return PREY_CATALOG.filter((p) => narwhalIds.has(p.id));
  }
  if (diver === 'weddell') {
    const weddellIds = new Set(['silverfish', 'toothfish', 'glass_squid', 'deep_octopus', 'starry_skate']);
    return PREY_CATALOG.filter((p) => weddellIds.has(p.id));
  }
  if (diver === 'penguin') {
    const penguinIds = new Set(['silverfish', 'antarctic_krill', 'glass_squid', 'antarctic_lanternfish']);
    return PREY_CATALOG.filter((p) => penguinIds.has(p.id));
  }
  if (diver === 'seal') {
    return PREY_CATALOG.filter((p) => p.id !== 'colossal_squid' && p.region !== 'arctic' && p.region !== 'north_atlantic' && p.region !== 'north_pacific');
  }
  return PREY_CATALOG.filter((p) => p.region !== 'arctic' && p.region !== 'north_atlantic' && p.region !== 'north_pacific');
}

/** Field Guide tag for a prey the active diver cannot catch: '' if it can; else who can. */
export function preyHunterTag(preyId: string, activeDiver: DiverSpecies): string {
  const activeCatalog = getPreyCatalogForDiver(activeDiver);
  if (activeCatalog.some((p) => p.id === preyId)) return '';

  const hunters: { shortLabel: string }[] = [];
  for (const diver of DIVER_ORDER) {
    if (diver === activeDiver) continue;
    const cat = getPreyCatalogForDiver(diver);
    if (cat.some((p) => p.id === preyId)) {
      hunters.push(DIVER_SPECS[diver as DiverSpecies]);
    }
  }
  if (hunters.length === 0) return '';
  if (hunters.length === 1) return `${hunters[0]!.shortLabel} Only`;
  if (hunters.length === 2) return `${hunters[0]!.shortLabel} & ${hunters[1]!.shortLabel}`;
  return 'Other Divers';
}

/** Select a randomized trip plan (foraging dives have 3–4 distinct prey catches at varied depths; sleep dives have 0 hunts). */
export function pickRandomTrip(
  mode: DiveMode = 'random',
  diver: DiverSpecies = 'whale',
  rng: () => number = Math.random
): TripPlan {
  const typicalPrey = PREY_CATALOG.filter(
    (p) => p.type === 'typical' && p.region !== 'arctic' && p.region !== 'north_atlantic' && p.region !== 'north_pacific'
  );
  const colossalPrey = PREY_CATALOG.find((p) => p.type === 'colossal');
  if (!colossalPrey || typicalPrey.length < 4) {
    throw new Error('Prey catalog is missing required entries.');
  }

  // Dedicated Sleep Dive (~18% chance in random mode, or 100% when mode === 'sleep')
  const isSleepDive = mode === 'sleep' || (mode === 'random' && rng() < 0.18);
  if (isSleepDive) {
    const { min, span } = DIVER_SPECS[diver].kinematics.sleepDepthRange;
    const sleepDepth = Math.round(min + rng() * span);
    return {
      preyData: typicalPrey[0],
      depth: sleepDepth,
      stops: [],
      isSleepDive: true,
      sleepDepth,
    };
  }

  const huntCount = Math.min(4, 3 + Math.floor(rng() * 2));
  const diverTypical =
    diver === 'bluefin_tuna'
      ? [...getPreyCatalogForDiver('bluefin_tuna')]
      : diver === 'beaked_whale'
        ? [...getPreyCatalogForDiver('beaked_whale')]
      : diver === 'leatherback'
        ? [...getPreyCatalogForDiver('leatherback')]
      : diver === 'narwhal'
        ? [...getPreyCatalogForDiver('narwhal')]
        : diver === 'weddell'
          ? [...getPreyCatalogForDiver('weddell')]
          : diver === 'penguin'
            ? [...getPreyCatalogForDiver('penguin')]
            : [...typicalPrey.filter((p) => (p.id !== 'silverfish' && p.id !== 'antarctic_krill' && p.id !== 'antarctic_lanternfish') || diver === 'seal')];
  const shuffledTypical = [...diverTypical];
  for (let i = shuffledTypical.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [shuffledTypical[i], shuffledTypical[j]] = [shuffledTypical[j], shuffledTypical[i]];
  }

  const stops: HuntStop[] = [];

  if (diver === 'bluefin_tuna') {
    const isDeep = mode === 'deep' || (mode === 'random' && rng() < 0.34);
    const anchovy = shuffledTypical.find((p) => p.id === 'japanese_anchovy') ?? shuffledTypical[0]!;
    const sardine = shuffledTypical.find((p) => p.id === 'japanese_sardine') ?? anchovy;
    const mackerel = shuffledTypical.find((p) => p.id === 'chub_mackerel') ?? sardine;
    const flyingSquid = shuffledTypical.find((p) => p.id === 'japanese_flying_squid') ?? mackerel;

    const stopPrey = isDeep ? [flyingSquid, flyingSquid, flyingSquid] : [anchovy, sardine, mackerel];
    const stopDepths = isDeep
      ? [
          Math.round(350 + rng() * 70),
          Math.round(520 + rng() * 110),
          Math.round(410 + rng() * 110),
        ]
      : [
          Math.round(85 + rng() * 30),
          Math.round(155 + rng() * 45),
          Math.round(145 + rng() * 35),
        ];

    for (let i = 0; i < stopPrey.length; i++) {
      const p = stopPrey[i]!;
      stops.push({
        preyData: p,
        depth: stopDepths[i]!,
        huntDuration: computeHuntDuration(rng, p),
        foragingDuration: computeForagingDuration(i, rng),
        climbCloserDepth: i === 2 && isDeep ? Math.round(180 + rng() * 40) : null,
      });
    }
  } else if (diver === 'beaked_whale') {
    const isDeep = mode === 'deep' || (mode === 'random' && rng() < 0.34);
    const squid = shuffledTypical.find((p) => p.id === 'hatteras_squid') ?? shuffledTypical[0]!;
    const fish = shuffledTypical.find((p) => p.id === 'abyssal_grenadier') ?? squid;
    const stopPrey = [squid, fish, squid];
    const stopDepths = isDeep
      ? [
          Math.round(2120 + rng() * 140),
          Math.round(2480 + rng() * 160),
          2992,
        ]
      : [
          Math.round(1260 + rng() * 120),
          Math.round(1456 + rng() * 80),
          Math.round(1340 + rng() * 110),
        ];
    for (let i = 0; i < stopPrey.length; i++) {
      const p = stopPrey[i]!;
      stops.push({
        preyData: p,
        depth: stopDepths[i]!,
        huntDuration: computeHuntDuration(rng, p),
        foragingDuration: computeForagingDuration(i, rng),
        climbCloserDepth: null,
      });
    }
  } else if (diver === 'leatherback') {
    const isDeep = mode === 'deep' || (mode === 'random' && rng() < 0.34);
    const lionsMane = shuffledTypical.find((p) => p.id === 'lions_mane_jelly') ?? shuffledTypical[0]!;
    const moonJelly = shuffledTypical.find((p) => p.id === 'moon_jelly') ?? lionsMane;
    const pyrosome = shuffledTypical.find((p) => p.id === 'pyrosome') ?? lionsMane;

    if (isDeep) {
      // Open Atlantic migration plunge (600–1,200 m): 3 pyrosome stops with >= 20.7s from 400 m to first contact
      const deepStops = [
        Math.round(740 + rng() * 140),
        Math.round(610 + rng() * 100),
        Math.round(920 + rng() * 220),
      ];
      for (let i = 0; i < deepStops.length; i++) {
        stops.push({
          preyData: pyrosome,
          depth: deepStops[i]!,
          huntDuration: computeHuntDuration(rng, pyrosome),
          foragingDuration: computeForagingDuration(i, rng),
          climbCloserDepth: null,
        });
      }
    } else {
      // Nova Scotia shelf (~10–100 m): 3 jelly stops, first >= 68 m so 35 m -> first contact >= 19.2 s
      const shelfPrey = [lionsMane, moonJelly, lionsMane];
      const shelfDepths = [
        Math.round(68 + rng() * 18),
        Math.round(42 + rng() * 16),
        Math.round(74 + rng() * 18),
      ];
      for (let i = 0; i < shelfPrey.length; i++) {
        const p = shelfPrey[i]!;
        stops.push({
          preyData: p,
          depth: shelfDepths[i]!,
          huntDuration: computeHuntDuration(rng, p),
          foragingDuration: computeForagingDuration(i, rng),
          climbCloserDepth: null,
        });
      }
    }
  } else if (diver === 'narwhal') {
    const isDeep = mode === 'deep' || (mode === 'random' && rng() < 0.38);
    const halibut = shuffledTypical.find((p) => p.id === 'halibut') ?? shuffledTypical[0];
    const cod = shuffledTypical.find((p) => p.id === 'arctic_cod') ?? shuffledTypical[0];

    if (isDeep) {
      const deepDepth = Math.round(1100 + rng() * (1800 - 1100));
      stops.push({
        preyData: halibut,
        depth: deepDepth,
        huntDuration: computeHuntDuration(rng, halibut),
        foragingDuration: computeForagingDuration(0, rng),
        climbCloserDepth: null,
      });
      const rest = shuffledTypical.filter((p) => p.id !== halibut.id).slice(0, huntCount - 1);
      for (const p of rest) {
        const minD = p.id === 'arctic_cod' ? 140 : 480;
        const maxD = p.id === 'arctic_cod' ? 420 : 980;
        stops.push({
          preyData: p,
          depth: Math.round(minD + rng() * (maxD - minD)),
          huntDuration: computeHuntDuration(rng, p),
          foragingDuration: computeForagingDuration(stops.length, rng),
          climbCloserDepth: null,
        });
      }
    } else {
      const ordered = [cod, halibut, ...shuffledTypical.filter((p) => p.id !== cod.id && p.id !== halibut.id)];
      for (const p of ordered.slice(0, huntCount)) {
        const minD = p.id === 'arctic_cod' ? 120 : 450;
        const maxD = p.id === 'arctic_cod' ? 420 : 920;
        stops.push({
          preyData: p,
          depth: Math.round(minD + rng() * (maxD - minD)),
          huntDuration: computeHuntDuration(rng, p),
          foragingDuration: computeForagingDuration(stops.length, rng),
          climbCloserDepth: null,
        });
      }
    }
  } else if (diver === 'weddell') {
    const isDeep = mode === 'deep' || (mode === 'random' && rng() < 0.34);
    const toothfish = shuffledTypical.find((p) => p.id === 'toothfish') ?? shuffledTypical[0];
    const silverfish = shuffledTypical.find((p) => p.id === 'silverfish') ?? shuffledTypical[0];

    if (isDeep) {
      const deepDepth = Math.round(500 + rng() * (723 - 500));
      stops.push({
        preyData: toothfish,
        depth: deepDepth,
        huntDuration: computeHuntDuration(rng, toothfish),
        foragingDuration: computeForagingDuration(0, rng),
        climbCloserDepth: null,
      });
      const rest = shuffledTypical.filter((p) => p.id !== toothfish.id).slice(0, huntCount - 1);
      for (const p of rest) {
        const minD = p.id === 'silverfish' ? 120 : 220;
        const maxD = p.id === 'silverfish' ? 380 : 480;
        stops.push({
          preyData: p,
          depth: Math.round(minD + rng() * (maxD - minD)),
          huntDuration: computeHuntDuration(rng, p),
          foragingDuration: computeForagingDuration(stops.length, rng),
          climbCloserDepth: null,
        });
      }
    } else {
      // Ensure Silverfish frequently anchors typical under-ice hunts
      const ordered = [silverfish, ...shuffledTypical.filter((p) => p.id !== silverfish.id)];
      for (const p of ordered.slice(0, huntCount)) {
        const minD = p.id === 'silverfish' ? 120 : 200;
        const maxD = p.id === 'silverfish' ? 360 : 460;
        stops.push({
          preyData: p,
          depth: Math.round(minD + rng() * (maxD - minD)),
          huntDuration: computeHuntDuration(rng, p),
          foragingDuration: computeForagingDuration(stops.length, rng),
          climbCloserDepth: null,
        });
      }
    }
  } else if (diver === 'penguin') {
    const isDeep = mode === 'deep' || (mode === 'random' && rng() < 0.34);
    const silverfish = shuffledTypical.find((p) => p.id === 'silverfish') ?? shuffledTypical[0]!;
    const krill = shuffledTypical.find((p) => p.id === 'antarctic_krill') ?? silverfish;
    const glassSquid = shuffledTypical.find((p) => p.id === 'glass_squid') ?? silverfish;
    const lanternfish = shuffledTypical.find((p) => p.id === 'antarctic_lanternfish') ?? glassSquid;

    if (isDeep) {
      const deepPrey = rng() < 0.5 ? glassSquid : lanternfish;
      const secondDeep = deepPrey.id === glassSquid.id ? lanternfish : glassSquid;
      const deepDepth = Math.round(485 + rng() * (565 - 485));
      stops.push({
        preyData: deepPrey,
        depth: deepDepth,
        huntDuration: computeHuntDuration(rng, deepPrey),
        foragingDuration: computeForagingDuration(0, rng),
        climbCloserDepth: null,
      });
      stops.push({
        preyData: secondDeep,
        depth: Math.round(360 + rng() * 110),
        huntDuration: computeHuntDuration(rng, secondDeep),
        foragingDuration: computeForagingDuration(1, rng),
        climbCloserDepth: null,
      });
    } else {
      const firstPrey = rng() < 0.55 ? silverfish : krill;
      const secondPrey = firstPrey.id === silverfish.id ? krill : silverfish;
      stops.push({
        preyData: firstPrey,
        depth: Math.round(135 + rng() * 120),
        huntDuration: computeHuntDuration(rng, firstPrey),
        foragingDuration: computeForagingDuration(0, rng),
        climbCloserDepth: null,
      });
      stops.push({
        preyData: secondPrey,
        depth: Math.round(105 + rng() * 115),
        huntDuration: computeHuntDuration(rng, secondPrey),
        foragingDuration: computeForagingDuration(1, rng),
        climbCloserDepth: null,
      });
    }
  } else if (diver === 'seal') {
    const sealDeepIds = new Set(['toothfish', 'warty_squid', 'starry_skate', 'deep_octopus']);
    const isDeep = mode === 'deep' || (mode === 'random' && rng() < 0.36);

    if (isDeep) {
      const deepCandidates = shuffledTypical.filter((p) => sealDeepIds.has(p.id));
      const deepPrey = deepCandidates[0] ?? shuffledTypical[0];
      const deepDepth = Math.round(1200 + rng() * (2388 - 1200));
      stops.push({
        preyData: deepPrey,
        depth: deepDepth,
        huntDuration: computeHuntDuration(rng, deepPrey),
        foragingDuration: computeForagingDuration(0, rng),
        climbCloserDepth: null,
      });
      const restCandidates = shuffledTypical.filter(
        (p) => p.id !== deepPrey.id && (deepPrey.habitat !== 'benthic' || p.habitat === 'pelagic')
      );
      const rest = (restCandidates.length > 0
        ? restCandidates
        : shuffledTypical.filter((p) => p.id !== deepPrey.id)
      ).slice(0, huntCount - 1);
      for (const p of rest) {
        const minD = Math.max(400, p.minDepth - 80);
        const maxD = Math.min(1000, p.maxDepth);
        stops.push({
          preyData: p,
          depth: Math.round(minD + rng() * (maxD - minD)),
          huntDuration: computeHuntDuration(rng, p),
          foragingDuration: computeForagingDuration(stops.length, rng),
          climbCloserDepth: null,
        });
      }
    } else {
      for (const p of shuffledTypical.slice(0, huntCount)) {
        const minD = Math.max(400, p.minDepth - 80);
        const maxD = Math.min(1000, p.maxDepth);
        stops.push({
          preyData: p,
          depth: Math.round(minD + rng() * (maxD - minD)),
          huntDuration: computeHuntDuration(rng, p),
          foragingDuration: computeForagingDuration(stops.length, rng),
          climbCloserDepth: null,
        });
      }
    }
  } else {
    const isDeep = mode === 'deep' || (mode === 'random' && rng() < 0.35);
    if (isDeep) {
      const deepDepth = Math.round(
        colossalPrey.minDepth + rng() * (colossalPrey.maxDepth - colossalPrey.minDepth)
      );
      stops.push({
        preyData: colossalPrey,
        depth: deepDepth,
        huntDuration: computeHuntDuration(rng, colossalPrey),
        foragingDuration: computeForagingDuration(0, rng),
        climbCloserDepth: null,
      });
      for (const p of shuffledTypical.slice(0, huntCount - 1)) {
        stops.push({
          preyData: p,
          depth: Math.round(p.minDepth + rng() * (p.maxDepth - p.minDepth)),
          huntDuration: computeHuntDuration(rng, p),
          foragingDuration: computeForagingDuration(stops.length, rng),
          climbCloserDepth: null,
        });
      }
    } else {
      for (const p of shuffledTypical.slice(0, huntCount)) {
        stops.push({
          preyData: p,
          depth: Math.round(p.minDepth + rng() * (p.maxDepth - p.minDepth)),
          huntDuration: computeHuntDuration(rng, p),
          foragingDuration: computeForagingDuration(stops.length, rng),
          climbCloserDepth: null,
        });
      }
    }
  }

  // Keep multiple benthic stops within the same trip on a coherent continental shelf (±65m)
  let shelfAnchorDepth: number | null = null;
  for (let i = 0; i < stops.length; i++) {
    const st = stops[i]!;
    if (st.preyData.habitat !== 'benthic') continue;
    if (shelfAnchorDepth === null) {
      shelfAnchorDepth = st.depth;
      continue;
    }
    const maxCap =
      diver === 'weddell'
        ? Math.min(st.preyData.maxDepth, 480)
        : diver === 'seal'
          ? Math.min(st.preyData.maxDepth, 1000)
          : st.preyData.maxDepth;
    const minFloor = diver === 'seal' ? Math.max(400, st.preyData.minDepth - 80) : st.preyData.minDepth;
    const bandLo = Math.max(minFloor, shelfAnchorDepth - 65);
    const bandHi = Math.min(maxCap, shelfAnchorDepth + 65);
    const clampedDepth =
      bandLo <= bandHi
        ? Math.round(bandLo + rng() * (bandHi - bandLo))
        : shelfAnchorDepth > maxCap
          ? maxCap
          : minFloor;
    stops[i] = { ...st, depth: clampedDepth };
  }

  // Ensure varied vertical order with at least one shallower climb (or shallow W-turn) between catches
  const hasUpwardLeg = stops.some((st, idx) => idx > 0 && st.depth < stops[idx - 1].depth);
  if (stops.length >= 2 && !hasUpwardLeg) {
    let deepestIdx = 0;
    for (let i = 1; i < stops.length; i++) {
      if (stops[i].depth > stops[deepestIdx].depth) deepestIdx = i;
    }
    if (deepestIdx !== 0) {
      [stops[0], stops[deepestIdx]] = [stops[deepestIdx], stops[0]];
    } else if (stops.length >= 3) {
      [stops[1], stops[2]] = [stops[2], stops[1]];
    }
  }

  // Add scenic upward excursions toward sunlit water between stops without breaking shelf glides
  let hasShallowerOrClimb = stops.some((st, idx) => idx > 0 && st.depth < stops[idx - 1]!.depth);
  if (diver !== 'leatherback' && diver !== 'beaked_whale' && diver !== 'bluefin_tuna') {
    for (let i = 1; i < stops.length; i++) {
      const prevStop = stops[i - 1]!;
      const curStop = stops[i]!;
      const bothBenthic =
        prevStop.preyData.habitat === 'benthic' && curStop.preyData.habitat === 'benthic';
      const needsForcedClimb = i === stops.length - 1 && !hasShallowerOrClimb;
      if (
        (!bothBenthic || needsForcedClimb) &&
        curStop.depth >= prevStop.depth - 100 &&
        (needsForcedClimb || rng() < 0.65)
      ) {
        const upperBound = Math.max(40, Math.min(prevStop.depth, curStop.depth) - 160);
        const maxWaypoint = Math.min(285, upperBound);
        const minWaypoint = Math.min(maxWaypoint, Math.max(30, Math.round(maxWaypoint * 0.55)));
        stops[i] = {
          ...curStop,
          climbCloserDepth: Math.round(minWaypoint + rng() * (maxWaypoint - minWaypoint)),
        };
        hasShallowerOrClimb = true;
      }
    }
  }

  let primaryStop = stops[0];
  for (const st of stops) {
    if (st.preyData.type === 'colossal' || st.depth > primaryStop.depth) {
      primaryStop = st;
    }
  }

  return {
    preyData: primaryStop.preyData,
    depth: primaryStop.depth,
    stops,
    isSleepDive: false,
    sleepDepth: 0,
  };
}

// Live narration milestones keyed by depth during each diver's descent (catalogs re-exported from ./content.js)
export const DESCENT_MILESTONES: readonly DescentMilestone[] = DIVER_SPECS.whale.descentMilestones;
export const SEAL_DESCENT_MILESTONES: readonly DescentMilestone[] = DIVER_SPECS.seal.descentMilestones;
export const WEDDELL_DESCENT_MILESTONES: readonly DescentMilestone[] = DIVER_SPECS.weddell.descentMilestones;
export const NARWHAL_DESCENT_MILESTONES: readonly DescentMilestone[] = DIVER_SPECS.narwhal.descentMilestones;

// =========================================================================
// Benthic Continental-Shelf Contour, Prey Locomotion & Diver Clearance Physics
// =========================================================================

/** Vertical seabed ridge contour offset (px, +downward / -upward crest) shared with the renderer. */
export function computeSeafloorRidgeOffsetPx(worldX: number): number {
  return (
    Math.sin(worldX * 0.0045) * 14 +
    Math.cos(worldX * 0.013) * 6 +
    Math.sin(worldX * 0.029) * 3
  );
}

/** Deep open-ocean trench floor depth (m) used when a continental shelf drops away into pelagic water. */
export const OPEN_OCEAN_TRENCH_DEPTH = 2750;
/** Maximum visual slope (dy_px / dx_px) allowed for rising continental slopes (~27.5°). */
export const MAX_RISING_SLOPE_PX = 0.52;
/** Maximum visual slope (dy_px / dx_px) allowed for steep submarine canyon drop-offs (~47.7°). */
export const MAX_DROPOFF_SLOPE_PX = 1.1;
/** Maximum off-screen vertical rise (m) when emerging from pelagic water onto a shelf. */
export const MAX_RISING_HEIGHT_M = 95;

/** Evaluates peak rising and canyon drop-off visual slopes across a bathymetry profile. */
export function computeBathymetryMaxSlopesPx(
  nodes: readonly BathymetryNode[] | null | undefined,
  pxPerMeter = 4.5
): { maxRisingSlopePx: number; maxDropoffSlopePx: number } {
  if (!nodes || nodes.length < 2) {
    return { maxRisingSlopePx: 0, maxDropoffSlopePx: 0 };
  }
  let maxRisingSlopePx = 0;
  let maxDropoffSlopePx = 0;
  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i]!;
    const b = nodes[i + 1]!;
    const span = Math.max(0.001, b.x - a.x);
    const peakSlope = (1.5 * Math.abs(b.depth - a.depth) * pxPerMeter) / span;
    if (b.depth < a.depth) {
      if (peakSlope > maxRisingSlopePx) maxRisingSlopePx = peakSlope;
    } else if (b.depth > a.depth) {
      if (peakSlope > maxDropoffSlopePx) maxDropoffSlopePx = peakSlope;
    }
  }
  return { maxRisingSlopePx, maxDropoffSlopePx };
}

/** Exact continental-shelf seafloor depth (meters) beneath a horizontal world coordinate. */
export function computeSeafloorDepthAtX(
  baseSeafloorDepth: number,
  worldX: number,
  pxPerMeter: number
): number {
  return baseSeafloorDepth + computeSeafloorRidgeOffsetPx(worldX) / pxPerMeter;
}

/**
 * Evaluates a contiguous piecewise-smooth continental slope bathymetry profile at worldX (meters, without micro-ridge).
 * Falls back to `fallbackDepth` when no bathymetry profile is active.
 */
export function computeBathymetryBaseDepthAtX(
  nodes: readonly BathymetryNode[] | null | undefined,
  fallbackDepth: number,
  worldX: number
): number {
  if (!nodes || nodes.length === 0) return fallbackDepth;
  if (worldX <= nodes[0]!.x) return nodes[0]!.depth;
  const last = nodes[nodes.length - 1]!;
  if (worldX >= last.x) return last.depth;

  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i]!;
    const b = nodes[i + 1]!;
    if (worldX >= a.x && worldX <= b.x) {
      const span = b.x - a.x;
      if (span <= 0.001) return b.depth;
      const u = (worldX - a.x) / span;
      const s = u * u * (3 - 2 * u);
      return a.depth + (b.depth - a.depth) * s;
    }
  }
  return last.depth;
}

/** Shared horizontal cruise speed (px/s) when approaching a rising benthic shelf during repositioning. */
export const SHELF_APPROACH_SPEED_PX = 135;

/**
 * Smoothly enforces seafloor belly clearance with a bounded upward climb rate so rising terrain
 * never teleports a diver upward in a single frame.
 */
export function applySafeFloorClearance(
  currentDepth: number,
  maxSafeDepth: number,
  dt: number,
  maxClimbRateMPerSec = 90
): number {
  if (currentDepth <= maxSafeDepth) {
    return currentDepth;
  }
  const maxClimb = Math.max(0, maxClimbRateMPerSec * Math.max(0, dt));
  return Math.max(maxSafeDepth, currentDepth - maxClimb);
}

/** Returns the horizontal mouth/capture offset (px forward of diver center) for hunting alignment. */
export function getDiverMouthOffset(diver: DiverSpecies): number {
  return DIVER_SPECS[diver].mouthOffsetPx;
}

/** Returns species- and pole-accurate story banner text when a hunting catch completes. */
export function getCatchCompleteStoryText(diver: DiverSpecies, hasMoreStops: boolean): string {
  return DIVER_SPECS[diver].story.catchComplete(hasMoreStops);
}

/** Exact contiguous seafloor depth (meters, including subtle micro-ridge) at worldX. */
export function computeBathymetryDepthAtX(
  nodes: readonly BathymetryNode[] | null | undefined,
  fallbackDepth: number,
  worldX: number,
  pxPerMeter: number
): number {
  return (
    computeBathymetryBaseDepthAtX(nodes, fallbackDepth, worldX) +
    computeSeafloorRidgeOffsetPx(worldX) / pxPerMeter
  );
}

/**
 * Appends a physically contiguous continental-slope transition from the diver's current horizontal position
 * to the next foraging stop—guaranteeing the seabed never teleports above or traps a climbing diver.
 */
export function appendBathymetryTransition(
  existing: readonly BathymetryNode[] | null | undefined,
  fromX: number,
  fromDiverDepth: number,
  currentFloorDepth: number | null,
  nextTargetDepth: number,
  nextIsBenthic: boolean,
  climbCloserDepth: number | null,
  travelRateMPerSec: number,
  horizSpeedPxPerSec = 68,
  pxPerMeter = 4.5
): BathymetryNode[] | null {
  if (currentFloorDepth === null && !nextIsBenthic) {
    return existing ? [...existing] : null;
  }

  const rate = Math.max(20, travelRateMPerSec);
  const scalePx = Math.max(1, pxPerMeter);
  const minRisingSpan = (startFloor: number, targetFloor: number): number =>
    startFloor > targetFloor
      ? ((startFloor - targetFloor) * scalePx * 1.5) / MAX_RISING_SLOPE_PX
      : 0;
  const minDropSpan = (startFloor: number, targetFloor: number): number =>
    targetFloor > startFloor
      ? ((targetFloor - startFloor) * scalePx * 1.5) / MAX_DROPOFF_SLOPE_PX
      : 0;

  const endFloor = nextIsBenthic ? nextTargetDepth + 14 : OPEN_OCEAN_TRENCH_DEPTH;
  const startFreshFromPelagic = currentFloorDepth === null;
  const evaluatedFloor =
    !startFreshFromPelagic && existing && existing.length > 0
      ? computeBathymetryBaseDepthAtX(existing, currentFloorDepth, fromX)
      : currentFloorDepth;
  const startFloor =
    evaluatedFloor !== null
      ? Math.max(evaluatedFloor, fromDiverDepth + 14)
      : Math.min(OPEN_OCEAN_TRENCH_DEPTH, Math.max(fromDiverDepth + 110, endFloor + MAX_RISING_HEIGHT_M));

  // If the prior floor is already off-screen deep in pelagic water, start a fresh bounded slope cleanly;
  // otherwise keep historical nodes behind fromX and truncate stale future nodes beyond fromX.
  const nodes: BathymetryNode[] = [];
  if (!startFreshFromPelagic && existing && existing.length > 0) {
    for (const node of existing) {
      if (node.x < fromX - 1) {
        nodes.push({ x: node.x, depth: node.depth });
      }
    }
  }
  const pushNode = (x: number, depth: number): void => {
    const prev = nodes[nodes.length - 1];
    if (!prev) {
      nodes.push({ x, depth });
      return;
    }
    if (x <= prev.x + 1) {
      prev.depth = Math.max(prev.depth, depth);
      return;
    }
    nodes.push({ x, depth });
  };

  // Anchor the current seafloor cleanly at the diver's current X so nothing behind shifts.
  // If truncating a smoothstep segment mid-way left prev -> fromX slightly above the slope limit,
  // nudge the transition anchor forward whenever the prior shelf stays safely beneath the diver.
  let originX = fromX;
  if (nodes.length > 0 && existing && nodes.length < existing.length) {
    const prev = nodes[nodes.length - 1]!;
    const requiredSpan =
      startFloor < prev.depth
        ? minRisingSpan(prev.depth, startFloor)
        : minDropSpan(prev.depth, startFloor);
    const minAnchorX = prev.x + requiredSpan;
    if (minAnchorX > fromX + 1 && prev.depth >= fromDiverDepth + 14) {
      originX = minAnchorX;
    }
  }
  pushNode(originX, startFloor);

  if (Math.abs(endFloor - startFloor) < 1) {
    return nodes;
  }

  if (climbCloserDepth !== null) {
    // Two-leg transition: climb up to shallow waypoint first, then dive down to next stop
    const tClimb = Math.abs(fromDiverDepth - climbCloserDepth) / rate;
    const tDive = Math.abs(climbCloserDepth - nextTargetDepth) / rate;
    const climbEndX = originX + Math.max(140, tClimb * horizSpeedPxPerSec);
    const totalEndX = climbEndX + Math.max(180, tDive * horizSpeedPxPerSec);

    if (endFloor < startFloor) {
      // Keep floor safely deep during upward climb, then enforce bounded gentle rising grade
      const holdDepth = Math.max(startFloor, fromDiverDepth + 20);
      pushNode(climbEndX, holdDepth);
      pushNode(Math.max(totalEndX, climbEndX + minRisingSpan(holdDepth, endFloor)), endFloor);
    } else {
      // Submarine canyon drop-off: steep but bounded wall into deeper shelf or 2 km abyss
      const dropStartX = originX + 40;
      pushNode(dropStartX, startFloor);
      const nominalDropEnd = originX + Math.max(160, (climbEndX - originX) * 0.8);
      pushNode(Math.max(nominalDropEnd, dropStartX + minDropSpan(startFloor, endFloor)), endFloor);
    }
    return nodes;
  }

  const tTotal = Math.abs(fromDiverDepth - nextTargetDepth) / rate;
  const dx = Math.max(220, tTotal * horizSpeedPxPerSec);

  if (endFloor < startFloor) {
    // Rising continental slope: delay ramp start by 30% of travel and enforce <= MAX_RISING_SLOPE_PX
    const rampStartX = originX + dx * 0.3;
    const rampEndX = Math.max(originX + dx * 1.05, rampStartX + minRisingSpan(startFloor, endFloor));
    pushNode(rampStartX, startFloor);
    pushNode(rampEndX, endFloor);
  } else {
    // Submarine canyon drop-off off a shelf edge: bounded <= MAX_DROPOFF_SLOPE_PX
    const dropStartX = originX + dx * 0.08;
    const dropEndX = Math.max(originX + dx * 0.72, dropStartX + minDropSpan(startFloor, endFloor));
    pushNode(dropStartX, startFloor);
    pushNode(dropEndX, endFloor);
  }

  return nodes;
}

/** Exact horizontal seabed slope d(ridgeY_px)/dx used for smooth terrain-following pitch. */
export function computeSeafloorSlopeAtX(worldX: number): number {
  return (
    Math.cos(worldX * 0.0045) * (14 * 0.0045) -
    Math.sin(worldX * 0.013) * (6 * 0.013) +
    Math.cos(worldX * 0.029) * (3 * 0.029)
  );
}

/** Lower-body & pectoral-fin clearance (meters) below each diver's horizontal centerline. */
export function getDiverBellyClearanceMeters(
  diver: DiverSpecies,
  scale: number,
  pxPerMeter: number
): number {
  const s = scale || 1;
  return (DIVER_SPECS[diver].bellyClearancePx * s) / pxPerMeter;
}

/** Authentic terrain-following seafloor prey kinematics (crawl + low jet-hops for octopus, etc.). */
export function computeBenthicPreyMotion(
  preyId: string,
  worldX: number,
  phaseTimer: number,
  baseSeafloorDepth: number,
  pxPerMeter: number
): BenthicPreyMotion {
  const floorAtX = computeSeafloorDepthAtX(baseSeafloorDepth, worldX, pxPerMeter);
  const terrainAngle = Math.atan(computeSeafloorSlopeAtX(worldX));

  if (preyId === 'deep_octopus') {
    const period = 2.15;
    const u = (((phaseTimer % period) + period) % period) / period;
    if (u >= 0.36 && u < 0.84) {
      const hopT = (u - 0.36) / 0.48;
      const hopArcM = Math.sin(Math.PI * hopT) * 4.4;
      const pitchRad = Math.max(
        -0.26,
        Math.min(0.24, terrainAngle - Math.cos(Math.PI * hopT) * 0.22)
      );
      return {
        speedPxPerSec: 72 + Math.sin(Math.PI * hopT) * 58,
        depth: floorAtX - 4.8 - hopArcM,
        pitchRad,
        mantleExpand: 0.24,
        isBursting: true,
        kickSilt: hopT < 0.14,
      };
    }
    return {
      speedPxPerSec: 44 + Math.sin(phaseTimer * 7) * 8,
      depth: floorAtX - 4.8,
      pitchRad: terrainAngle,
      mantleExpand: 0.78,
      isBursting: false,
      kickSilt: u >= 0.84 && u < 0.90,
    };
  }

  if (preyId === 'starry_skate') {
    const glide = Math.sin(phaseTimer * 2.1);
    return {
      speedPxPerSec: 86 + glide * 10,
      depth: floorAtX - 6.4 - Math.sin(phaseTimer * 1.9) * 0.55,
      pitchRad: terrainAngle * 0.95,
      mantleExpand: 0.5,
      isBursting: false,
      kickSilt: glide > 0.85,
    };
  }

  if (preyId === 'halibut') {
    const burst = Math.max(0, Math.sin(phaseTimer * 2.8));
    return {
      speedPxPerSec: 72 + burst * 40,
      depth: floorAtX - 5.2 - Math.sin(phaseTimer * 2.2) * 0.45,
      pitchRad: terrainAngle * 0.9,
      mantleExpand: 0.5,
      isBursting: burst > 0.45,
      kickSilt: burst > 0.75,
    };
  }

  // Demersal toothfish (and any fallback benthic fish)
  const tailKick = Math.sin(phaseTimer * 2.4);
  return {
    speedPxPerSec: 94 + tailKick * 12,
    depth: floorAtX - 8.2 - Math.sin(phaseTimer * 1.6) * 1.1,
    pitchRad: terrainAngle * 0.65 - Math.cos(phaseTimer * 1.6) * 0.04,
    mantleExpand: 0.5,
    isBursting: tailKick > 0.5,
    kickSilt: false,
  };
}

/** Computes terrain-following seabed skimming target & strict belly clearance for a diving predator. */
export function computeBenthicDiverTarget(
  diver: DiverSpecies,
  scale: number,
  worldX: number,
  preyDepth: number,
  chaseT: number,
  phaseTimer: number,
  baseSeafloorDepth: number,
  pxPerMeter: number
): BenthicDiverTarget {
  const { benthic } = DIVER_SPECS[diver];
  const halfLen = benthic.halfLen;
  const effectiveFloorDepth = Math.min(
    computeSeafloorDepthAtX(baseSeafloorDepth, worldX - halfLen, pxPerMeter),
    computeSeafloorDepthAtX(baseSeafloorDepth, worldX, pxPerMeter),
    computeSeafloorDepthAtX(baseSeafloorDepth, worldX + halfLen, pxPerMeter)
  );
  const bellyClearance = getDiverBellyClearanceMeters(diver, scale, pxPerMeter);

  const clampedChaseT = Math.max(0, Math.min(1, chaseT));
  const rawLunge = Math.max(0, Math.min(1, (clampedChaseT - 0.78) / 0.22));
  const lungeT = rawLunge * rawLunge * (3 - 2 * rawLunge);

  const activeMargin = benthic.cruiseMargin * (1 - lungeT) + benthic.lungeMargin * lungeT;

  const maxSafeDepth = effectiveFloorDepth - (bellyClearance + activeMargin);

  const heave = Math.sin(phaseTimer * 1.5) * 0.25 * (1 - lungeT);
  const idealAbovePrey = benthic.idealAbovePrey * (1 - lungeT);
  const desiredFromPrey = preyDepth - idealAbovePrey + heave;
  const upperBandCeiling = effectiveFloorDepth - (bellyClearance + benthic.cruiseMargin + 3.0);
  const targetDepth = Math.min(maxSafeDepth, Math.max(upperBandCeiling, desiredFromPrey));

  const lookAheadSlope = computeSeafloorSlopeAtX(worldX + halfLen * 0.35);
  const terrainAngle = Math.atan(lookAheadSlope);
  const lungePitchDown = lungeT * benthic.lungePitchDown;
  const targetPitchRad = Math.max(-0.18, Math.min(0.22, terrainAngle + lungePitchDown));

  return {
    targetDepth,
    maxSafeDepth,
    targetPitchRad,
    effectiveFloorDepth,
    isLunging: lungeT > 0.08,
  };
}

/**
 * Computes ventral photophore intensity (0..1) for twilight counter-illumination
 * camouflage: peaks in the dim Twilight Zone (280-760 m) to match overhead light
 * and dims again in pitch-black Midnight waters.
 */
export function computeCounterIlluminationIntensity(depthMeters: number): number {
  if (depthMeters < 160) return 0.15;
  if (depthMeters < 280) {
    return 0.15 + ((depthMeters - 160) / 120) * 0.85;
  }
  if (depthMeters <= 760) return 1.0;
  if (depthMeters < 1100) {
    return 1.0 - ((depthMeters - 760) / 340) * 0.82;
  }
  return 0.18;
}

/**
 * Computes spinning "burglar alarm" bioluminescence phase for startled deep-sea
 * jellies (pinwheel rotation, pulsing shock rings, and smooth intensity envelope).
 */
export function computeBurglarAlarmPhase(
  alarmTimer: number,
  durationSec = 4.2
): BurglarAlarmPhase {
  if (alarmTimer <= 0 || durationSec <= 0) {
    return { active: false, intensity: 0, spinRad: 0, ringRadiusScale: 1 };
  }
  const elapsed = Math.max(0, durationSec - alarmTimer);
  const progress = Math.max(0, Math.min(1, elapsed / durationSec));
  const rampIn = Math.min(1, elapsed / 0.22);
  const fadeOut = Math.pow(1 - progress, 0.72);
  return {
    active: true,
    intensity: Number((rampIn * fadeOut).toFixed(4)),
    spinRad: elapsed * 8.5,
    ringRadiusScale: 1 + ((elapsed % 0.85) / 0.85) * 1.65,
  };
}

/** Returns a deterministic clan coda rhythm pattern for two meeting Sperm Whales. */
export function getSpermWhaleCodaPattern(seed: number): SpermWhaleCodaPattern {
  const idx = Math.abs(Math.floor(Number.isFinite(seed) ? seed : 0)) % SPERM_WHALE_CODA_PATTERNS.length;
  return SPERM_WHALE_CODA_PATTERNS[idx]!;
}

/**
 * Computes calibrated vertical swim speed (m/s) for multi-prey repositioning legs,
 * aligned with natural descent/ascent documentary pacing and smooth turnaround/arrival easing.
 */
export function computeRepositionVerticalRate(
  diver: DiverSpecies,
  deltaMeters: number,
  goingUp: boolean,
  legElapsedSec = 1
): number {
  const rates = DIVER_SPECS[diver].repositionRates;
  const minRate = goingUp ? rates.upMin : rates.downMin;
  const maxRate = goingUp ? rates.upMax : rates.downMax;

  const distFrac = Math.max(0, Math.min(1, deltaMeters / 700));
  const cruiseRate = minRate + (maxRate - minRate) * distFrac;
  const accelEase = 0.35 + 0.65 * Math.max(0, Math.min(1, legElapsedSec / 0.75));
  const arriveEase =
    deltaMeters < 45 ? 0.42 + 0.58 * Math.max(0, deltaMeters / 45) : 1;

  return Number((cruiseRate * accelEase * arriveEase).toFixed(2));
}

/**
 * Computes X-Ray overlay opacity (0..1) revealing the Antarctic Icefish's
 * transparent, hemoglobin-free blood and clear pale-blue heart when X-Ray is ON.
 */
export function computeIcefishXrayAlpha(
  xrayMode: boolean,
  distPx: number,
  revealRadiusPx = 360
): number {
  if (!xrayMode) return 0;
  const clamped = Math.max(0, Math.min(1, distPx / Math.max(1, revealRadiusPx)));
  return Number((0.38 + 0.62 * (1 - clamped)).toFixed(4));
}

/**
 * Returns the desired magnification scale (`2.0` vs `1.0`) for inspecting the hero
 * diver's X-Ray internal organs while paused and hovered.
 */
export function computeHeroInspectTargetZoom(
  paused: boolean,
  xrayMode: boolean,
  hoveredKind: HoveredTarget['kind'] | null,
  inspectLatched = false
): number {
  if (paused && xrayMode && (hoveredKind === 'hero' || inspectLatched)) {
    return 2.0;
  }
  return 1.0;
}

/**
 * Rare Ocean Episode heroes that support the 2× X-Ray Inspect Zoom, keyed by episode, listing the
 * clickable feature IDs that belong to the hero's own body (`plans/fixes/hero-inspect-zoom`).
 * Hovering or opening the fact card of one of these features counts exactly like hovering a Hero Diver.
 */
export const EPISODE_INSPECT_HEROES: Readonly<Partial<Record<RareEpisodeId, readonly EpisodeFeatureId[]>>> = {
  mantis_shrimp_strike: ['mantis_saddle_spring', 'mantis_dactyl_club', 'mantis_trinocular_eyes'],
  barreleye_thief: ['barreleye_dome', 'barreleye_eyes'],
  electric_ray_battery: ['electric_ray_organs', 'electric_ray_lorenzini', 'electric_ray_spiracles', 'electric_ray_dipole'],
  cuttlefish_hypnosis: ['cuttlefish_skin', 'cuttlefish_cuttlebone', 'cuttlefish_tentacles'],
  iguana_cold_dive: ['iguana_body', 'iguana_claws', 'iguana_salt_gland'],
  // Batch 2
  bubble_net: ['bubble_net_pod'],
  orca_wave_wash: ['orca_wave_pod', 'orca_wave_seal'],
  brine_pool: ['brine_eel'],
  thresher_whip: ['thresher_tail', 'thresher_pectorals'],
  blue_whale_gulp: ['bluewhale_pouch', 'bluewhale_baleen', 'bluewhale_heart'],
  swordfish_bullet_time: ['swordfish_heater', 'swordfish_eye', 'swordfish_bill'],
  gannet_plunge_dive: ['gannet_airbags', 'gannet_beak_skull', 'gannet_wings'],
  manta_ricochet: ['manta_cephalic_lobes', 'manta_pectoral_wings'],
  hammerhead_breath_hold: ['hammerhead_hero', 'hammerhead_cephalofoil', 'hammerhead_gills'],
  sailfish_invisible_sword: ['sailfish_sail', 'sailfish_bill'],
  octopus_long_watch: ['octopus_mother', 'octopus_optic_glands'],
  humboldt_squid_double_life: ['humboldt_squid', 'humboldt_beak'],
  larvacean_mucus_palace: ['larvacean_hero'],
  coral_spawning: ['coral_polyp_colony', 'coral_cryptochrome'],
  dolphin_mud_ring: ['dolphin_ring_maker'],
};

/**
 * Episodes with more than one hero animal: each inner list is one animal. Only the animal that was inspected
 * zooms (orca pod vs. the Weddell seal on the floe). Episodes not listed have a single hero.
 */
export const EPISODE_INSPECT_GROUPS: Readonly<
  Partial<Record<RareEpisodeId, ReadonlyArray<readonly EpisodeFeatureId[]>>>
> = {
  orca_wave_wash: [['orca_wave_pod'], ['orca_wave_seal']],
};

/**
 * True when hero features `a` and `b` belong to the same hero animal of `episodeKind`. An unknown feature
 * (`undefined`, e.g. a pivot locked without a hover) matches every animal.
 */
export function sameInspectHeroGroup(
  episodeKind: RareEpisodeId | null,
  a: string | undefined,
  b: string | undefined
): boolean {
  if (a === undefined || b === undefined || episodeKind === null) return true;
  const groups = EPISODE_INSPECT_GROUPS[episodeKind];
  if (!groups) return true;
  const group = groups.find((g) => g.some((id) => id === a));
  return group ? group.some((id) => id === b) : true;
}

/** True when `target` is the inspectable hero: the Hero Diver, or a hero-body feature of the active episode. */
export function isInspectHeroTarget(
  episodeKind: RareEpisodeId | null,
  target: HoveredTarget | null
): boolean {
  if (!target) return false;
  if (target.kind === 'hero') return episodeKind === null;
  if (target.kind !== 'episode_feature' || target.groupMember) return false;
  return isEpisodeInspectHeroFeature(episodeKind, target.featureId);
}

/**
 * Touch-only screens can't hover, so a hero's fact card is the only way in, and it covers the zoomed hero.
 * When the user closes that card, hold the pause and the 2× zoom so the hero can be seen until the next tap
 * or Play (`plans/fixes/hero-inspect-zoom`, Review D1).
 */
export function shouldHoldInspectAfterCard(
  touchOnly: boolean,
  inspectLatched: boolean,
  xrayMode: boolean,
  paused: boolean
): boolean {
  return touchOnly && inspectLatched && xrayMode && paused;
}

/** True on touch-only screens (no hover pointer, e.g. phones and tablets). */
export function isTouchOnlyScreen(): boolean {
  const matchMedia = (
    globalThis as { window?: { matchMedia?: (query: string) => { matches: boolean } } }
  ).window?.matchMedia;
  return typeof matchMedia === 'function' ? matchMedia('(hover: none)').matches : false;
}

/**
 * Replaces keyboard `"Press X"` / `"press X"` hints with `"Tap X-Ray"` / `"tap X-Ray"`
 * on touch-only screens, leaving desktop wording unchanged.
 */
export function adaptXrayHint(text: string, touchOnly: boolean): string {
  if (!touchOnly) return text;
  return text.replace(/\bPress X\b/g, 'Tap X-Ray').replace(/\bpress X\b/g, 'tap X-Ray');
}

/**
 * True when a fact card latches the 2× Inspect Zoom: a Hero Diver card, or an episode hero card opened from the
 * hero itself. A pod member that only shares the hero's card (`groupMember` hit) never latches, because no
 * pivot was recorded on the hero (Batch 2 review M1).
 */
export function isHeroInspectCard(
  entityKind: string,
  entityId: string,
  openedFromHero: boolean | undefined,
  episodeKind: RareEpisodeId | null
): boolean {
  if (entityKind === 'diver') return true;
  return entityKind === 'episode_feature' && openedFromHero === true && isEpisodeInspectHeroFeature(episodeKind, entityId);
}

/** True when `featureId` is part of the active episode hero's own body (see `EPISODE_INSPECT_HEROES`). */
export function isEpisodeInspectHeroFeature(episodeKind: RareEpisodeId | null, featureId: string): boolean {
  if (episodeKind === null) return false;
  return EPISODE_INSPECT_HEROES[episodeKind]?.some((id) => id === featureId) ?? false;
}

/**
 * Screen-space affine map of the 2× Inspect Zoom: `p' = dest + s · (p − pivot)`.
 * `pivot` is the point the user inspected (locked when the zoom starts); `dest` eases from the pivot
 * toward a HUD-safe point so the magnified part never lands under the top bar or Story Dock.
 */
export interface HeroInspectTransform {
  readonly s: number;
  readonly t: number;
  readonly px: number;
  readonly py: number;
  readonly dx: number;
  readonly dy: number;
  /** Hero feature the zoom was started on (episodes only), so only that hero animal is magnified. */
  readonly featureId?: string;
}

/** Clear band kept between the inspected point and the measured top chrome / Story Dock. */
export const HERO_INSPECT_TOP_CLEARANCE = 120;
export const HERO_INSPECT_BOTTOM_CLEARANCE = 140;

/**
 * Returns the inspect transform for an eased `zoom` around `pivot`, or `null` at (near) 1×.
 * With measured HUD `insets` the safe band is `top + 120 … height − bottom − 140`, so a hero lying low
 * (e.g. on the seabed) is lifted clear of the Story Dock; without them the Hero Diver constants apply.
 */
export function computeHeroInspectTransform(
  zoom: number,
  pivot: { readonly x: number; readonly y: number } | null | undefined,
  viewportWidth: number,
  viewportHeight: number,
  insets?: { readonly top: number; readonly bottom: number } | null
): HeroInspectTransform | null {
  const s = Math.max(1, Math.min(2, zoom));
  if (!pivot || s <= 1.001 || viewportWidth <= 0 || viewportHeight <= 0) return null;
  const t = Math.min(1, s - 1);
  const minX = Math.min(viewportWidth * 0.5, 250);
  const maxX = Math.max(viewportWidth * 0.5, viewportWidth - 250);
  let minY = Math.min(viewportHeight * 0.5, 165);
  let maxY = Math.max(viewportHeight * 0.5, viewportHeight - 190);
  if (insets) {
    minY = insets.top + HERO_INSPECT_TOP_CLEARANCE;
    maxY = viewportHeight - insets.bottom - HERO_INSPECT_BOTTOM_CLEARANCE;
    if (minY > maxY) {
      minY = maxY = (minY + maxY) * 0.5;
    }
  }
  const safeX = Math.max(minX, Math.min(maxX, pivot.x));
  const safeY = Math.max(minY, Math.min(maxY, pivot.y));
  return {
    s,
    t,
    px: pivot.x,
    py: pivot.y,
    dx: pivot.x + (safeX - pivot.x) * t,
    dy: pivot.y + (safeY - pivot.y) * t,
  };
}

/**
 * Slides the zoom's destination so the unzoomed scene point `pt` stays inside the safe rectangle under the
 * zoom (e.g. the thresher's tail tip, `plans/fixed/thresher-closeup-scale`), without pushing the inspected
 * point itself out of that rectangle. Returns `xf` unchanged when `pt` is already inside.
 */
export function keepHeroInspectPointOnScreen(
  xf: HeroInspectTransform,
  pt: { readonly x: number; readonly y: number },
  safe: { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number }
): HeroInspectTransform {
  const shiftFor = (q: number, dest: number, lo: number, hi: number): number => {
    let shift = 0;
    if (q < lo) shift = lo - q;
    else if (q > hi) shift = hi - q;
    // Keep the inspected point inside [lo, hi] too.
    return Math.max(lo - dest, Math.min(hi - dest, shift));
  };
  const q = applyHeroInspect(xf, pt.x, pt.y);
  const sx = shiftFor(q.x, xf.dx, safe.left, safe.right);
  const sy = shiftFor(q.y, xf.dy, safe.top, safe.bottom);
  if (sx === 0 && sy === 0) return xf;
  return { ...xf, dx: xf.dx + sx, dy: xf.dy + sy };
}

/** Maps an unzoomed screen point to where it appears under the inspect zoom (identity when `xf` is null). */
export function applyHeroInspect(
  xf: HeroInspectTransform | null,
  x: number,
  y: number
): { x: number; y: number } {
  if (!xf) return { x, y };
  return { x: xf.dx + (x - xf.px) * xf.s, y: xf.dy + (y - xf.py) * xf.s };
}

/** Inverse of `applyHeroInspect`: maps a screen point under the zoom back to unzoomed scene coordinates. */
export function invertHeroInspect(
  xf: HeroInspectTransform | null,
  x: number,
  y: number
): { x: number; y: number } {
  if (!xf) return { x, y };
  return { x: xf.px + (x - xf.dx) / xf.s, y: xf.py + (y - xf.dy) / xf.s };
}

/**
 * Smoothly eases hero X-Ray inspection zoom between `1.0` and `2.0` per frame.
 */
export function stepHeroInspectZoom(
  currentZoom: number,
  targetZoom: number,
  dtSec: number
): number {
  const safeCur = Math.max(1, Math.min(2, currentZoom));
  const safeTarget = Math.max(1, Math.min(2, targetZoom));
  if (Math.abs(safeTarget - safeCur) < 0.005) {
    return safeTarget;
  }
  const dt = Math.max(0, Math.min(0.1, dtSec));
  const alpha = 1 - Math.exp(-dt * 9.5);
  const next = safeCur + (safeTarget - safeCur) * alpha;
  return Math.abs(safeTarget - next) < 0.005 ? safeTarget : next;
}

export const SPOTLIGHT_DURATION_SEC = 4.0;
export const SPOTLIGHT_COOLDOWN_SEC = 2.5;
export const EPISODE_SPOTLIGHT_COOLDOWN_SEC = 2.5;
/** Minimum quiet gap after a spotlight ends before an animal highlight name may start. */
export const ANIMAL_NAME_SPOTLIGHT_GAP_SEC = 0.5;
/** Minimum cooldown after an animal highlight name ends before the next one may start. */
export const ANIMAL_NAME_COOLDOWN_SEC = 3.0;
export const MAX_PHYSIOLOGY_SPOTLIGHTS_PER_PHASE = 4;

/** Projects an ocean depth in meters to viewport CSS Y coordinates given camera depth and scale. */
export function depthToScreenY(
  depthMeters: number,
  cameraDepth: number,
  pxPerMeter: number,
  viewportHeight: number
): number {
  const surfaceScreenY = viewportHeight * 0.44 - cameraDepth * pxPerMeter;
  return surfaceScreenY + depthMeters * pxPerMeter;
}

/**
 * Computes the synchronized opacity, scale, and remaining fraction `[1..0]` for an active
 * Phenomenon Spotlight Balloon: `0.28 s` cubic ease-out pop-in, plateau, and `0.38 s` fade-out.
 */
export function computeSpotlightEnvelope(
  elapsedSec: number,
  durationSec = SPOTLIGHT_DURATION_SEC
): SpotlightEnvelope {
  const dur = Math.max(0.1, durationSec);
  const t = Math.max(0, Math.min(dur, elapsedSec));
  const remainingFrac = Math.max(0, Math.min(1, 1 - t / dur));
  if (t >= dur) {
    return { opacity: 0, scale: 0.94, remainingFrac: 0 };
  }

  const popInDur = Math.min(0.28, dur * 0.35);
  const fadeOutDur = Math.min(0.38, dur * 0.4);
  const rem = dur - t;

  if (t < popInDur) {
    const p = t / popInDur;
    const easeOut = 1 - (1 - p) * (1 - p) * (1 - p);
    return {
      opacity: easeOut,
      scale: 0.78 + 0.22 * easeOut,
      remainingFrac,
    };
  }

  if (rem < fadeOutDur) {
    const p = Math.max(0, rem / fadeOutDur);
    // Smoothstep fade-out for clean simultaneous canvas + HUD exit
    const smooth = p * p * (3 - 2 * p);
    return {
      opacity: smooth,
      scale: 0.94 + 0.06 * smooth,
      remainingFrac,
    };
  }

  return { opacity: 1, scale: 1, remainingFrac };
}
