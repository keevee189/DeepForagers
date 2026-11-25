/**
 * @fileoverview Scientific data catalogs (prey, polar wildlife, physiological superpowers,
 * descent milestones) and pure dive/ocean physics models (pressure, polar temperature inversion,
 * bradycardia, Boyle’s-Law lung collapse, stroke-and-glide buoyancy, and bathymetry).
 * All depths are in meters (`m`), pressures in atmospheres (`atm`), and temperatures in `°C`.
 */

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
  GlideState,
  HoveredTarget,
  HuntStop,
  HuntingBuzzMetrics,
  OceanZone,
  PreyItem,
  SpermWhaleCodaPattern,
  SquidJetState,
  TripPlan,
  WhaleAdaptation,
  WildlifeItem,
} from './types.js';

export const OCEAN_ZONES: readonly OceanZone[] = [
  {
    id: 'surface',
    name: 'Antarctic Surface',
    range: '0 m',
    minDepth: -20,
    maxDepth: 5,
    dotColor: '#74f2ff',
    lightLabel: '☀️ Polar Sunlight',
  },
  {
    id: 'sunlight',
    name: 'Sunlight Zone',
    range: '0 – 200 m',
    minDepth: 5,
    maxDepth: 200,
    dotColor: '#38e8ff',
    lightLabel: '🌊 Bright Blue',
  },
  {
    id: 'twilight',
    name: 'Twilight Zone',
    range: '200 – 1,000 m',
    minDepth: 200,
    maxDepth: 1000,
    dotColor: '#4c6ef5',
    lightLabel: '🌆 Twilight Dark',
  },
  {
    id: 'midnight',
    name: 'Midnight Zone',
    range: '1,000 – 2,000 m+',
    minDepth: 1000,
    maxDepth: 2500,
    dotColor: '#c066ff',
    lightLabel: '🌑 Pitch Black',
  },
];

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

/**
 * Southern Ocean temperature inversion:
 * Salty surface water near sea ice freezes at -1.3°C, sitting above slightly warmer (+1.1°C) Circumpolar Deep Water.
 */
export function computeOceanTemperature(depthMeters: number): number {
  const ratio = Math.min(1, Math.max(0, depthMeters) / 1200);
  return Number((-1.3 + ratio * 2.4).toFixed(1));
}

/** Hero diver profile cards displayed when clicking the active Sperm Whale or Elephant Seal on canvas. */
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
  whale: {
    emoji: '🐋',
    name: 'Bull Sperm Whale (Physeter macrocephalus)',
    subtitle: '17 m • ~45 tons • 2,150 m Max Dive',
    description:
      'Largest toothed predator on Earth! His giant boxy head holds tons of waxy spermaceti oil for buoyancy and focusing booming 230 dB echolocation clicks, while dark-red myoglobin muscles store huge oxygen reserves.',
    interaction:
      'Forages across 2–4 distinct prey layers (toothfish, squids, skates, grenadiers) down past 2,000 m, or pauses vertically head-up at 14–20 m for silent pod drift-sleep!',
  },
  seal: {
    emoji: '🦭',
    name: 'Bull Southern Elephant Seal (Mirounga leonina)',
    subtitle: '4.5–5 m • ~3 tons • 2,388 m Record Dive',
    description:
      'The deepest-diving seal on Earth! He exhales before diving so nitrogen stays out of his lungs, packs oxygen into ~20% body-weight blood, restricts peripheral blood flow, and drops his heart rate down to 6–8 bpm!',
    interaction:
      'Hunts 2–4 benthic shelf fish & midwater squids using bumpy hydrodynamic whiskers, and performs dedicated ~30-minute upside-down REM Sleep Spirals around ~300 m!',
  },
  weddell: {
    emoji: '🦭',
    name: 'Weddell Seal (Leptonychotes weddellii)',
    subtitle: '3 m • ~450 kg • 723 m Under-Ice Record',
    description:
      'The southernmost mammal on Earth! Weddell seals live year-round beneath solid Antarctic fast ice, sawing breathing holes open with their upper canine teeth and squeezing their spleen like a sponge to inject fresh oxygen-rich red blood cells mid-dive!',
    interaction:
      'Blows streams of bubbles into icy crevices to flush out Antarctic silverfish and giant toothfish, sings sci-fi laser-beam underwater trills, and takes peaceful float naps right beneath glowing ice breathing holes!',
  },
  narwhal: {
    emoji: '🦄',
    name: 'Arctic Narwhal (Monodon monoceros)',
    subtitle: '4.5–5 m + 3 m Tusk • ~1.6 tons • 1,800 m Winter Dive',
    description:
      'The "Unicorn of the Sea" — an Arctic deep-diving toothed whale with no dorsal fin so it can glide smoothly beneath winter pack ice! Its iconic spiraled tusk is an inside-out tooth packed with ~10 million nerve endings that sense water salinity, temperature, and pressure.',
    interaction:
      'Scans pitch-black Baffin Bay trenches with the narrowest (5°) laser-beam sonar on Earth, taps & stuns Arctic cod with its tusk before vacuum-suctioning them whole, and sleeps with one brain hemisphere at a time beneath shifting ice leads!',
  },
};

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
  return Math.max(0.15, 1 / (1 + Math.max(0, depthMeters) / 42));
}

/** Sperm whale bradycardia heart rate (60 bpm at surface -> ~13 bpm at 1,000 m+). */
export function computeTargetBpm(depthMeters: number): number {
  const depthRatio = Math.min(1, Math.max(0, depthMeters) / 1000);
  return 60 - depthRatio * 47;
}

/** Elephant seal lung volume: exhales to ~38% right before diving, collapsing to ~10% past 200 m. */
export function computeSealLungVolume(depthMeters: number, exhaled = true): number {
  const base = exhaled ? 0.38 : 1.0;
  return Math.max(0.1, base / (1 + Math.max(0, depthMeters) / 48));
}

/** Elephant seal extreme bradycardia: ~100 bpm at surface -> ~8 bpm at depth (~6 bpm during Sleep Spiral). */
export function computeSealTargetBpm(depthMeters: number, sleeping = false): number {
  if (sleeping) return 6;
  const depthRatio = Math.min(1, Math.max(0, depthMeters) / 600);
  return 100 - depthRatio * 92;
}

/** Peripheral vasoconstriction (0 = normal blood flow, 1 = core-only blood flow to brain & heart). */
export function computeSealVasoconstriction(depthMeters: number): number {
  return Math.min(1, Math.max(0, (depthMeters - 30) / 170));
}

/** Weddell seal exhaled lung collapse: exhales ~50% at breathing hole -> ~12% flat by 100m. */
export function computeWeddellLungVolume(depthMeters: number, exhaled: boolean): number {
  if (!exhaled && depthMeters <= 3) return 1.0;
  const startVol = exhaled ? 0.45 : 0.92;
  const collapseRatio = Math.min(1, Math.max(0, depthMeters) / 110);
  return Math.max(0.12, startVol - collapseRatio * (startVol - 0.12));
}

/** Weddell seal diving bradycardia: ~75 bpm at breathing hole -> ~14 bpm at depth (~12 bpm during float nap). */
export function computeWeddellTargetBpm(
  depthMeters: number,
  sleeping = false,
  chasing = false
): number {
  if (sleeping) return 12;
  const depthRatio = Math.min(1, Math.max(0, depthMeters) / 380);
  const base = 75 - depthRatio * 61;
  return chasing ? Math.min(34, base + 10) : base;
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
  if (sleeping) return 14;
  const depthRatio = Math.min(1, Math.max(0, depthMeters) / 1400);
  const base = 60 - depthRatio * 54;
  return chasing ? Math.min(24, base + 8) : base;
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
  switch (diver) {
    case 'seal':
      return 75;
    case 'weddell':
      return 85;
    case 'narwhal':
      return 100;
    case 'whale':
    default:
      return 110;
  }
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
  const baselineBpm = diver === 'seal' ? 100 : diver === 'weddell' ? 75 : 60;
  const metabRatio = Math.max(0.12, Math.min(1, bpm / baselineBpm));
  const activityBoost = isSleeping ? 0.32 : isChasing ? 1.45 : 1.0;
  const baseRate = diver === 'seal' ? 1.05 : diver === 'weddell' ? 0.82 : diver === 'narwhal' ? 0.78 : 0.85;
  const clampedGlide = Math.max(0, Math.min(1, glideFactor));
  const glideMultiplier = isSleeping || isChasing ? 1 : 1 - 0.5 * clampedGlide;
  return baseRate * (0.38 + 0.62 * metabRatio) * activityBoost * glideMultiplier;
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

/** Randomized bottom-phase horizontal chase duration (5 to 10 seconds). */
export function computeHuntDuration(rng: () => number = Math.random): number {
  return 5 + rng() * 5;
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
  },
  diver: DiverSpecies
): string {
  if (diver === 'narwhal') return item.narwhalInteraction ?? item.whaleInteraction;
  if (diver === 'weddell') return item.weddellInteraction ?? item.sealInteraction;
  return diver === 'seal' ? item.sealInteraction : item.whaleInteraction;
}

/** Returns true if a wildlife neighbor belongs in the active diver's polar ocean (Arctic vs. Antarctic). */
export function isWildlifeInDiverRegion(item: WildlifeItem, diver: DiverSpecies): boolean {
  const isArctic = diver === 'narwhal';
  if (item.region === 'arctic') return isArctic;
  if (item.region === 'antarctic') return !isArctic;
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
  ]);
  if (isArctic && antarcticOnlyKinds.has(item.kind)) return false;
  return true;
}

// Typical prey (80–1600m) + Colossal Squid (1050–2150m, Sperm Whale only)
export const PREY_CATALOG: readonly PreyItem[] = [
  {
    id: 'halibut',
    name: 'Greenland Halibut',
    emoji: '🐟',
    type: 'typical',
    habitat: 'benthic',
    struggleLevel: 'medium',
    minDepth: 600,
    maxDepth: 1600,
    color: '#7c94a8',
    accent: '#cce4f6',
    size: 1.02,
    region: 'arctic',
    description:
      'Deep-sea Arctic flatfish living on dark Baffin Bay mud slopes down to 1,800 m — the #1 winter energy staple of deep-diving Narwhals!',
    huntFact:
      'Narwhals scan the pitch-black Arctic seafloor with their 5° laser-beam sonar, tap fleeing halibut with their tusk, and vacuum-suction them whole!',
    whaleInteraction:
      'Lives in the Arctic North Atlantic rather than Antarctica — its southern ecological twin is the Antarctic Toothfish!',
    sealInteraction:
      'An Arctic deep-water flatfish far to the north of Southern Elephant Seals.',
    narwhalInteraction:
      'The #1 winter meal of Baffin Bay Narwhals! Our Narwhal tracks it with a surgical 5° sonar beam, delivers a quick Tusk-Tap Stun, and suction-swallows it whole!',
  },
  {
    id: 'arctic_cod',
    name: 'Arctic Cod',
    emoji: '🐟',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'none',
    minDepth: 80,
    maxDepth: 450,
    color: '#9ec4d6',
    accent: '#e2f4ff',
    size: 0.8,
    region: 'arctic',
    description:
      'Antifreeze-blooded under-ice schooling fish that swarm along the jagged underside of Arctic pack ice — famous from real drone footage of Narwhal tusk-tapping!',
    huntFact:
      'Real Arctic drone footage captured Narwhals swinging their 3-meter tusk sideways to tap and stun fleeing Arctic cod before gulping them down!',
    whaleInteraction:
      'Lives strictly beneath Arctic sea ice at the opposite pole from Antarctic sperm whales.',
    sealInteraction:
      'An Arctic pack-ice schooling fish — the northern cousin of Antarctic silverfish.',
    narwhalInteraction:
      'Watch closely! Our Narwhal swings his 3-meter sensory tusk sideways to tap and stun the darting Arctic cod, then vacuums them right in!',
  },
  {
    id: 'silverfish',
    name: 'Antarctic Silverfish',
    emoji: '🐟',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'none',
    minDepth: 120,
    maxDepth: 450,
    color: '#c8ecff',
    accent: '#ffffff',
    size: 0.78,
    description:
      'Shimmering, antifreeze-blooded schooling fish that make up over 90% of the coastal midwater fish biomass beneath Antarctic sea ice!',
    huntFact:
      'Weddell seals blow bursts of bubbles into icy pockets to startle hiding silverfish out into open water, snapping them up one after another!',
    whaleInteraction:
      'Too small for a 45-ton sperm whale to chase individually, though schools flash past in the bright upper Twilight Zone.',
    sealInteraction:
      'Quick, energy-packed under-ice snacks that elephant seals occasionally scoop up while descending through coastal shelf waters.',
    weddellInteraction:
      'The #1 favorite meal of Weddell seals! Our seal flushes silverfish out of icy crevices with streams of bubbles and snaps them up effortlessly!',
  },
  {
    id: 'toothfish',
    name: 'Antarctic Toothfish',
    emoji: '🐟',
    type: 'typical',
    habitat: 'benthic',
    struggleLevel: 'medium',
    minDepth: 620,
    maxDepth: 960,
    color: '#6ec4db',
    accent: '#c2f0ff',
    size: 1.0,
    description:
      'A giant 2-meter-long Antarctic seafloor fish with special "antifreeze" proteins in its blood so it never freezes in icy polar water!',
    huntFact:
      'Both bull sperm whales and male Southern elephant seals patrol the Antarctic continental shelf for these huge, energy-packed fish!',
    whaleInteraction:
      'Darts across the silty shelf, but the bull sperm whale locks on with rapid 10–30 kHz buzzes, wrestles it briefly, and slurps it up!',
    sealInteraction:
      'Male elephant seals love toothfish on the seafloor! The seal tracks its water wake with sensitive whiskers and subdues the big fish in its jaws.',
  },
  {
    id: 'warty_squid',
    name: 'Antarctic Giant Warty Squid',
    emoji: '🦑',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'medium',
    minDepth: 640,
    maxDepth: 980,
    color: '#e85d75',
    accent: '#ffb3c1',
    size: 0.72,
    description:
      'A muscular, bumpy-skinned deep-sea squid that grows over 2 meters long and is one of the most important meals in the Southern Ocean!',
    huntFact:
      'Sperm whales and elephant seals both feast heavily on warty squids in the Twilight Zone!',
    whaleInteraction:
      'Puffs out glowing decoy ink and jets backward in jerky bursts before the bull whale banks horizontally and reverse-suctions it whole!',
    sealInteraction:
      'Jets away in pulsing bursts, but the agile elephant seal follows its wake ripples with bumpy whiskers and snaps it up!',
  },
  {
    id: 'glass_squid',
    name: 'Glacial Glass Squid',
    emoji: '🫧',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'none',
    minDepth: 500,
    maxDepth: 760,
    color: '#7ef9ff',
    accent: '#ffffff',
    size: 0.64,
    description:
      'A nearly see-through squid that hides in the dim Twilight Zone by letting faint light pass right through its crystal-clear body!',
    huntFact:
      'Being see-through hides it from casual eyes, but cannot fool echolocation sonar or wake-sensing whiskers!',
    whaleInteraction:
      'Flashes its glowing eye-lights and jets in short spurts, then gets effortlessly vacuumed up in a quick suction slurp!',
    sealInteraction:
      'Even crystal-clear squids leave tiny water swirls behind—the elephant seal’s whiskers feel the trail and snatch it right up!',
  },
  {
    id: 'starry_skate',
    name: 'Antarctic Starry Skate',
    emoji: '🪁',
    type: 'typical',
    habitat: 'benthic',
    struggleLevel: 'medium',
    minDepth: 780,
    maxDepth: 990,
    color: '#a98467',
    accent: '#ffe5a5',
    size: 1.05,
    description:
      'A wide, wing-shaped cousin of sharks and rays that glides silently just above the cold Antarctic seafloor.',
    huntFact:
      'Deep divers sweep right along the silty seabed to find skates and other bottom-dwellers!',
    whaleInteraction:
      'Flaps its wide wings to kick up a cloud of seafloor silt, but the sperm whale’s rapid buzz locks right onto it!',
    sealInteraction:
      'Male elephant seals hug the continental shelf seafloor, feeling the skate’s wing-swirl ripples with their whiskers!',
  },
  {
    id: 'grenadier',
    name: 'Whiptail Grenadier Shoal',
    emoji: '🐠',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'none',
    minDepth: 500,
    maxDepth: 780,
    color: '#88d4ab',
    accent: '#e0fbfc',
    size: 0.82,
    description:
      'Also called "rattails," these big-eyed deep-sea fish have long tapering tails and swim in shimmering groups along the Twilight Zone.',
    huntFact:
      'Small rattails are an easy, effortless snack—no giant wrestling match required!',
    whaleInteraction:
      'The shimmering shoal darts forward, and the whale glides smoothly through to suction-slurp dinner effortlessly!',
    sealInteraction:
      'Our agile elephant seal weaves through the Twilight Zone, tracking the shoal’s wake with its whiskers for a quick catch!',
  },
  {
    id: 'deep_octopus',
    name: 'Antarctic Deep-Sea Octopus',
    emoji: '🐙',
    type: 'typical',
    habitat: 'benthic',
    struggleLevel: 'medium',
    minDepth: 820,
    maxDepth: 995,
    color: '#c77dff',
    accent: '#ffd6ff',
    size: 0.9,
    description:
      'A clever eight-armed seafloor octopus with blue copper-based blood that works brilliantly in freezing, oxygen-poor deep water.',
    huntFact:
      'Deep octopuses crawl and jet right along the sponge-covered Antarctic seabed!',
    whaleInteraction:
      'Changes color against the muddy seafloor until the sperm whale’s sonar buzz locates and suction-catches it!',
    sealInteraction:
      'Hugs the rocky silt bed, but the diving elephant seal spots it with sensitive night-vision eyes and whisker touch!',
  },
  {
    id: 'colossal_squid',
    name: 'Colossal Squid',
    emoji: '🦑',
    type: 'colossal',
    habitat: 'pelagic',
    struggleLevel: 'epic',
    minDepth: 1050,
    maxDepth: 2150,
    color: '#ff3864',
    accent: '#ffdd57',
    size: 1.08,
    description:
      'The heaviest invertebrate on Earth (~500 kg)! Up to 10–14 meters long with tentacles stretched—still only 1/50th the weight of a 45-ton bull sperm whale!',
    huntFact:
      'Almost every old bull sperm whale wears circular battle scars on its forehead from chasing colossal squids in the pitch-black Midnight Zone (1,050–2,150 m)!',
    whaleInteraction:
      'Sucks water into its mantle and jets away in jerky bursts! Once caught in the whale’s jaws, it thrashes wildly before the 45-ton bull overpowers and reverse-suctions it whole!',
    sealInteraction:
      'Far too massive for a 3-ton elephant seal to eat—only giant bull sperm whales hunt full-grown Colossal Squids!',
  },
];

/** Returns only prey items realistic for the given diver species. */
export function getPreyCatalogForDiver(diver: DiverSpecies): readonly PreyItem[] {
  if (diver === 'narwhal') {
    const narwhalIds = new Set(['halibut', 'arctic_cod', 'glass_squid', 'deep_octopus']);
    return PREY_CATALOG.filter((p) => narwhalIds.has(p.id));
  }
  if (diver === 'weddell') {
    const weddellIds = new Set(['silverfish', 'toothfish', 'glass_squid', 'deep_octopus', 'starry_skate']);
    return PREY_CATALOG.filter((p) => weddellIds.has(p.id));
  }
  if (diver === 'seal') {
    return PREY_CATALOG.filter((p) => p.id !== 'colossal_squid' && p.region !== 'arctic');
  }
  return PREY_CATALOG.filter((p) => p.region !== 'arctic');
}

/** Select a randomized trip plan (foraging dives have 2–4 distinct prey catches at varied depths; sleep dives have 0 hunts). */
export function pickRandomTrip(
  mode: DiveMode = 'random',
  diver: DiverSpecies = 'whale',
  rng: () => number = Math.random
): TripPlan {
  const typicalPrey = PREY_CATALOG.filter((p) => p.type === 'typical' && p.region !== 'arctic');
  const colossalPrey = PREY_CATALOG.find((p) => p.type === 'colossal');
  if (!colossalPrey || typicalPrey.length < 4) {
    throw new Error('Prey catalog is missing required entries.');
  }

  // Dedicated Sleep Dive (~18% chance in random mode, or 100% when mode === 'sleep')
  const isSleepDive = mode === 'sleep' || (mode === 'random' && rng() < 0.18);
  if (isSleepDive) {
    const sleepDepth =
      diver === 'seal'
        ? Math.round(260 + rng() * 115)
        : diver === 'weddell'
          ? Math.round(4 + rng() * 6)
          : diver === 'narwhal'
            ? Math.round(6 + rng() * 8)
            : Math.round(14 + rng() * 6);
    return {
      preyData: typicalPrey[0],
      depth: sleepDepth,
      stops: [],
      isSleepDive: true,
      sleepDepth,
    };
  }

  const huntCount = Math.min(4, 2 + Math.floor(rng() * 3));
  const diverTypical =
    diver === 'narwhal'
      ? [...getPreyCatalogForDiver('narwhal')]
      : diver === 'weddell'
        ? [...getPreyCatalogForDiver('weddell')]
        : [...typicalPrey.filter((p) => p.id !== 'silverfish' || diver === 'seal')];
  const shuffledTypical = [...diverTypical];
  for (let i = shuffledTypical.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [shuffledTypical[i], shuffledTypical[j]] = [shuffledTypical[j], shuffledTypical[i]];
  }

  const stops: HuntStop[] = [];

  if (diver === 'narwhal') {
    const isDeep = mode === 'deep' || (mode === 'random' && rng() < 0.38);
    const halibut = shuffledTypical.find((p) => p.id === 'halibut') ?? shuffledTypical[0];
    const cod = shuffledTypical.find((p) => p.id === 'arctic_cod') ?? shuffledTypical[0];

    if (isDeep) {
      const deepDepth = Math.round(1100 + rng() * (1800 - 1100));
      stops.push({
        preyData: halibut,
        depth: deepDepth,
        huntDuration: Number((5.2 + rng() * 2.4).toFixed(2)),
        climbCloserDepth: null,
      });
      const rest = shuffledTypical.filter((p) => p.id !== halibut.id).slice(0, huntCount - 1);
      for (const p of rest) {
        const minD = p.id === 'arctic_cod' ? 140 : 480;
        const maxD = p.id === 'arctic_cod' ? 420 : 980;
        stops.push({
          preyData: p,
          depth: Math.round(minD + rng() * (maxD - minD)),
          huntDuration: Number((4.8 + rng() * 2.2).toFixed(2)),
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
          huntDuration: Number((4.8 + rng() * 2.2).toFixed(2)),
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
        huntDuration: Number((5.2 + rng() * 2.4).toFixed(2)),
        climbCloserDepth: null,
      });
      const rest = shuffledTypical.filter((p) => p.id !== toothfish.id).slice(0, huntCount - 1);
      for (const p of rest) {
        const minD = p.id === 'silverfish' ? 120 : 220;
        const maxD = p.id === 'silverfish' ? 380 : 480;
        stops.push({
          preyData: p,
          depth: Math.round(minD + rng() * (maxD - minD)),
          huntDuration: Number((4.6 + rng() * 2.2).toFixed(2)),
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
          huntDuration: Number((4.6 + rng() * 2.2).toFixed(2)),
          climbCloserDepth: null,
        });
      }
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
        huntDuration: Number((5.0 + rng() * 2.2).toFixed(2)),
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
          huntDuration: Number((4.5 + rng() * 2.2).toFixed(2)),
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
          huntDuration: Number((4.5 + rng() * 2.3).toFixed(2)),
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
        huntDuration: Number((6.2 + rng() * 2.4).toFixed(2)),
        climbCloserDepth: null,
      });
      for (const p of shuffledTypical.slice(0, huntCount - 1)) {
        stops.push({
          preyData: p,
          depth: Math.round(p.minDepth + rng() * (p.maxDepth - p.minDepth)),
          huntDuration: Number((4.5 + rng() * 2.3).toFixed(2)),
          climbCloserDepth: null,
        });
      }
    } else {
      for (const p of shuffledTypical.slice(0, huntCount)) {
        stops.push({
          preyData: p,
          depth: Math.round(p.minDepth + rng() * (p.maxDepth - p.minDepth)),
          huntDuration: Number((4.5 + rng() * 2.3).toFixed(2)),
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

// 100% Authentic Antarctic Southern Ocean wildlife catalog
export const WILDLIFE_CATALOG: readonly WildlifeItem[] = [
  {
    id: 'penguin',
    name: 'Emperor Penguin',
    emoji: '🐧',
    kind: 'penguin',
    minDepth: 15,
    maxDepth: 175,
    color: '#1f2937',
    accent: '#fbbf24',
    speed: 135,
    size: 28,
    zoneLabel: 'Sunlight Zone • 0–200m',
    description:
      'The tallest penguin in the world! Emperor penguins fly underwater like torpedoes, leaving trails of sparkling silver bubbles as they chase krill and silverfish.',
    whaleInteraction:
      'Too fast and small for a sperm whale—when the giant whale glides past, the penguins zip playfully out of the way in a shimmering bubble arc!',
    sealInteraction:
      'Unlike Leopard seals, giant bull elephant seals mostly eat deep-water fish and squid—so Emperor penguins zip safely past in bubble trails!',
  },
  {
    id: 'krill',
    name: 'Antarctic Krill Swarm',
    emoji: '🦐',
    kind: 'krill',
    minDepth: 10,
    maxDepth: 140,
    color: '#ff7b89',
    accent: '#ffd166',
    speed: 45,
    size: 36,
    zoneLabel: 'Sunlight Zone • 0–150m',
    description:
      'Tiny pink shrimp-like creatures that gather in clouds of millions! They are the super-fuel of the entire Antarctic food web.',
    whaleInteraction:
      'Unlike blue whales, sperm whales have teeth instead of baleen—so our bull swims right past the krill cloud without taking a bite!',
    sealInteraction:
      'Bull elephant seals ignore tiny krill swarms too, diving straight past them toward much bigger toothfish and squid below!',
  },
  {
    id: 'seal',
    name: 'Weddell Seal',
    emoji: '🦭',
    kind: 'seal',
    minDepth: 20,
    maxDepth: 180,
    color: '#7c8ea6',
    accent: '#dbeafe',
    speed: 90,
    size: 40,
    zoneLabel: 'Sunlight Zone • 0–200m',
    description:
      'A plump, whiskered Antarctic seal that sings space-age laser-beam chirps underwater and chews breathing holes in the sea ice.',
    whaleInteraction:
      'Pauses curiously to watch the giant bull whale dive past, then swims safely back toward its favorite ice floe.',
    sealInteraction:
      'Two true Antarctic seals pass under the pack ice—the smaller Weddell seal gives the huge 3-ton bull elephant seal plenty of room!',
  },
  {
    id: 'crabeater_seal',
    name: 'Crabeater Seal',
    emoji: '🫧',
    kind: 'crabeater_seal',
    minDepth: 18,
    maxDepth: 135,
    color: '#cbd5e1',
    accent: '#f8fafc',
    speed: 112,
    size: 36,
    zoneLabel: 'Sunlight Zone • 0–150m',
    description:
      'Despite its name, it doesn’t eat crabs! Its fancy lobed teeth act like a strainer to filter thousands of pink Antarctic krill from icy water!',
    whaleInteraction:
      'Darts gracefully near the pack-ice ceiling while the giant sperm whale descends below.',
    sealInteraction:
      'Slim and silvery, the Crabeater seal feasts near the surface krill clouds while our bull elephant seal heads deep!',
  },
  {
    id: 'leopard_seal',
    name: 'Leopard Seal',
    emoji: '🐆',
    kind: 'leopard_seal',
    minDepth: 12,
    maxDepth: 125,
    color: '#475569',
    accent: '#e2e8f0',
    speed: 128,
    size: 44,
    zoneLabel: 'Sunlight Zone • 0–130m',
    description:
      'A sleek, spotted pack-ice hunter with a wide reptilian head—famous for patrolling sea-ice edges to catch penguins and krill!',
    whaleInteraction:
      'Fierce near the ice, yet tiny compared to a 45-ton bull sperm whale! It steers respectfully clear as the giant whale dives.',
    sealInteraction:
      'Two big Antarctic predators cross paths near the surface—the massive 3-ton bull elephant seal is far too heavy for a Leopard seal to bother!',
  },
  {
    id: 'orca',
    name: 'Antarctic Orca',
    emoji: '🐋',
    kind: 'orca',
    minDepth: 25,
    maxDepth: 165,
    color: '#0f172a',
    accent: '#f8fafc',
    speed: 125,
    size: 56,
    zoneLabel: 'Sunlight Zone • 0–180m',
    description:
      'Sleek black-and-white apex predators that patrol the Antarctic pack ice in coordinated family pods.',
    whaleInteraction:
      'A full-grown bull sperm whale is HUGE and fearless! Our whale lets out a booming defensive sonar bang—the orcas respect his space and steer clear!',
    sealInteraction:
      'DANGER near the surface! Orcas DO hunt elephant seals—that’s why our seal dives quickly past the Sunlight Zone into safe, dark deep water!',
  },
  {
    id: 'comb_jelly',
    name: 'Rainbow Comb Jelly',
    emoji: '✨',
    kind: 'comb_jelly',
    minDepth: 210,
    maxDepth: 950,
    color: '#38e8ff',
    accent: '#ff66d9',
    speed: 24,
    size: 26,
    zoneLabel: 'Twilight Zone • 200–1000m',
    description:
      'A delicate, transparent jelly covered in rows of tiny pulsing hairs that shimmer like neon rainbows in the cold Antarctic dark!',
    whaleInteraction:
      'Drifts peacefully in the whale’s wake, lighting up like floating Christmas lights when swirled by the current.',
    sealInteraction:
      'Flashes rainbow waves in the elephant seal’s flipper wake as the seal glides silently deeper.',
  },
  {
    id: 'lanternfish',
    name: 'Antarctic Lanternfish',
    emoji: '🔦',
    kind: 'lanternfish',
    minDepth: 260,
    maxDepth: 880,
    color: '#60a5fa',
    accent: '#7ef9ff',
    speed: 82,
    size: 32,
    zoneLabel: 'Twilight Zone • 250–900m',
    description:
      'Tiny silvery Southern Ocean fish with rows of glowing blue-green belly lights called photophores that help them hide from shadows below!',
    whaleInteraction:
      'When the sperm whale’s sonar click washes over them, the whole school flashes bright cyan and darts in a synchronized wave!',
    sealInteraction:
      'Their glowing belly lights catch the elephant seal’s giant night-vision eyes as the school scatters away!',
  },
  {
    id: 'icefish',
    name: 'Antarctic Crocodile Icefish',
    emoji: '🧊',
    kind: 'icefish',
    minDepth: 280,
    maxDepth: 750,
    color: '#bae6fd',
    accent: '#f0f9ff',
    speed: 62,
    size: 34,
    zoneLabel: 'Twilight Zone • 250–750m',
    description:
      'The ONLY vertebrate on Earth with completely clear, colorless blood! Cold Antarctic water holds so much oxygen that it doesn’t need red blood cells.',
    whaleInteraction:
      'Hovers ghostly and still in the cold dim water, watching the giant bull sperm whale cruise silently overhead.',
    sealInteraction:
      'Freezes ghostly still as the bull elephant seal sweeps past along the twilight slope.',
  },
  {
    id: 'bottlenose_whale',
    name: 'Southern Bottlenose Whale',
    emoji: '🐬',
    kind: 'bottlenose_whale',
    minDepth: 450,
    maxDepth: 1200,
    color: '#64748b',
    accent: '#cbd5e1',
    speed: 98,
    size: 50,
    zoneLabel: 'Twilight & Midnight • 450–1200m',
    description:
      'A sleek Antarctic beaked whale that dives over 1,400 meters deep for up to an hour to hunt deep-sea squids!',
    whaleInteraction:
      'Two deep-diving toothed whales share the twilight squid layers, banking politely past each other in the gloom.',
    sealInteraction:
      'Another Antarctic deep-diving champion! The bottlenose whale cruises past with ultrasonic clicks while the seal hunts silently with whiskers.',
  },
  {
    id: 'sleeper_shark',
    name: 'Southern Sleeper Shark',
    emoji: '🦈',
    kind: 'shark',
    minDepth: 500,
    maxDepth: 1150,
    color: '#475569',
    accent: '#94a3b8',
    speed: 44,
    size: 62,
    zoneLabel: 'Twilight & Midnight • 500–1150m',
    description:
      'A slow-motion deep-sea shark that lives for hundreds of years in freezing polar darkness.',
    whaleInteraction:
      'Two deep-sea giants meet in the gloom! Neither wants a fight—the sleeper shark slowly banks away while the bull whale tracks prey.',
    sealInteraction:
      'At depth, the slow-moving sleeper shark occasionally crosses paths with foraging elephant seals—both keep a cautious distance.',
  },
  {
    id: 'dragonfish',
    name: 'Antarctic Black Dragonfish',
    emoji: '🐲',
    kind: 'dragonfish',
    minDepth: 1020,
    maxDepth: 1950,
    color: '#1e1b4b',
    accent: '#f43f5e',
    speed: 46,
    size: 34,
    zoneLabel: 'Midnight Zone • 1000–2000m',
    description:
      'A real jet-black Antarctic deep-sea fish with a glowing chin barbel and a secret red spotlight under its eye that other deep-sea fish cannot even see!',
    whaleInteraction:
      'Blinks its eerie bioluminescent lights and darts aside as the 45-ton bull sperm whale sweeps through with booming sonar!',
    sealInteraction:
      'Dims its glowing chin lure instantly when it feels the water wake of the huge diving elephant seal!',
  },
  {
    id: 'dumbo',
    name: 'Antarctic Dumbo Octopus',
    emoji: '🐙',
    kind: 'dumbo',
    minDepth: 1150,
    maxDepth: 2100,
    color: '#f472b6',
    accent: '#fbcfe8',
    speed: 40,
    size: 28,
    zoneLabel: 'Midnight Zone • 1150–2100m',
    description:
      'One of the cutest deep-sea animals! It flaps two ear-like fins on its head to fly gracefully through the freezing pitch-black abyss.',
    whaleInteraction:
      'Flaps its little pink fins cheerfully in the dark—way too small to interest a hungry bull sperm whale!',
    sealInteraction:
      'Floats gently above the dark abyssal floor—much too tiny for a 3-ton bull elephant seal to chase!',
  },
  {
    id: 'biolum_jelly',
    name: 'Crown Bioluminescent Jelly',
    emoji: '🪼',
    kind: 'jellyfish',
    minDepth: 1020,
    maxDepth: 2150,
    color: '#a855f7',
    accent: '#22d3ee',
    speed: 26,
    size: 32,
    zoneLabel: 'Midnight Zone • 1000–2150m',
    description:
      'When bumped in the dark, this deep-sea jelly sets off a dazzling "burglar alarm" ring of flashing neon purple and cyan light!',
    whaleInteraction:
      'Pulses with brilliant neon rings as the whale’s giant tail fluke creates a gentle swirl nearby.',
    sealInteraction:
      'Lights up like a neon firework ring in the elephant seal’s flipper wake!',
  },
  {
    id: 'sea_spider',
    name: 'Giant Antarctic Sea Spider',
    emoji: '🕷️',
    kind: 'sea_spider',
    minDepth: 1050,
    maxDepth: 2350,
    color: '#fb923c',
    accent: '#fed7aa',
    speed: 22,
    size: 34,
    zoneLabel: 'Midnight Seafloor • 1050–2350m',
    description:
      'An example of "polar gigantism"! Cold oxygen-rich Antarctic water lets deep seafloor sea spiders grow as wide as a dinner plate!',
    whaleInteraction:
      'Tiptoes slowly across the icy seabed far below, ignoring the giant whale sweeping overhead.',
    sealInteraction:
      'Crawls across the glass-sponge shelf right as the male elephant seal glides past hunting toothfish!',
  },
  {
    id: 'southern_elephant_seal',
    name: 'Southern Elephant Seal',
    emoji: '🦭',
    kind: 'elephant_seal',
    minDepth: 250,
    maxDepth: 900,
    color: '#8b7355',
    accent: '#d6c3a5',
    speed: 65,
    size: 46,
    zoneLabel: 'Twilight Zone • 250–900m',
    description:
      'The largest seal on Earth and the deepest-diving pinniped (up to 2,388 m)! It takes upside-down "sleep spiral" naps around 300 m to stay safe from surface predators!',
    whaleInteraction:
      'Two deep-sea champions cross paths in the Twilight Zone! The elephant seal drifts gently by—sometimes snoozing in a slow spiral—while hunting without sonar.',
    sealInteraction:
      'Another bull elephant seal foraging across the Southern Ocean shelf!',
  },
  {
    id: 'bull_sperm_whale_neighbor',
    name: 'Bull Sperm Whale',
    emoji: '🐋',
    kind: 'sperm_whale',
    minDepth: 450,
    maxDepth: 1500,
    color: '#3b506e',
    accent: '#9be9ff',
    speed: 78,
    size: 68,
    zoneLabel: 'Twilight & Midnight • 450–1500m',
    description:
      'A 45-ton toothed giant using 230-decibel echolocation sonar to hunt deep-sea squids and toothfish in total darkness!',
    whaleInteraction:
      'Exchanges rhythmic golden click "codas" (like deep-sea Morse code!) to greet its clan mate across the dark trench!',
    sealInteraction:
      'The bull sperm whale glides past with booming sonar clicks—way too big to bother an agile elephant seal, as both share the deep Antarctic hunting grounds!',
  },
  {
    id: 'beluga_whale',
    name: 'Beluga Whale',
    emoji: '🐋',
    kind: 'beluga',
    minDepth: 15,
    maxDepth: 550,
    color: '#eef8ff',
    accent: '#bae6fd',
    speed: 62,
    size: 46,
    region: 'arctic',
    zoneLabel: 'Arctic Sunlight & Twilight • 15–550m',
    description:
      'The Narwhal’s closest living cousin! Pure snowy white with a flexible neck and no dorsal fin, nicknamed the "Canary of the Sea" for its rich chirps and whistles.',
    whaleInteraction: 'Lives in the Arctic Ocean at the opposite pole from Antarctic sperm whales.',
    sealInteraction: 'An Arctic cousin of the Narwhal living in northern sea ice.',
    narwhalInteraction:
      'Close Arctic cousins! Belugas and Narwhals share icy Baffin Bay leads and occasionally even travel in mixed pods!',
  },
  {
    id: 'greenland_shark',
    name: 'Greenland Shark',
    emoji: '🦈',
    kind: 'greenland_shark',
    minDepth: 320,
    maxDepth: 1750,
    color: '#5b6673',
    accent: '#94a3b8',
    speed: 24,
    size: 62,
    region: 'arctic',
    zoneLabel: 'Arctic Twilight & Midnight • 320–1750m',
    description:
      'The longest-lived vertebrate on Earth — capable of living 250 to 400+ years in freezing -1°C Arctic depths while cruising at less than 1 mph!',
    whaleInteraction: 'An ancient Arctic deep-sea sleeper shark living at the opposite pole.',
    sealInteraction: 'Slow-gliding Arctic sleeper shark inhabiting frigid northern canyons.',
    narwhalInteraction:
      'This 400-year-old Arctic giant cruises silently through the pitch-black Baffin Bay trenches — far too slow to catch an agile, sonar-guided Narwhal!',
  },
  {
    id: 'ringed_seal',
    name: 'Arctic Ringed Seal',
    emoji: '🦭',
    kind: 'ringed_seal',
    minDepth: 10,
    maxDepth: 240,
    color: '#7e8c99',
    accent: '#d6e4f0',
    speed: 66,
    size: 32,
    region: 'arctic',
    zoneLabel: 'Arctic Sunlight Zone • 10–240m',
    description:
      'A small, silver-ringed Arctic seal that claws breathing holes through thick winter sea ice and hunts Arctic cod right beside Narwhals!',
    whaleInteraction: 'Small northern ice seal living strictly in the Arctic Ocean.',
    sealInteraction: 'The Arctic counterpart to Antarctic ice seals.',
    narwhalInteraction:
      'Shares the same narrow Arctic pack-ice leads and hunts the same schools of Arctic cod beneath the ice!',
  },
  {
    id: 'antarctic_sea_star',
    name: 'Antarctic Sea Star',
    emoji: '⭐',
    kind: 'sea_star',
    minDepth: 15,
    maxDepth: 95,
    color: '#fb7185',
    accent: '#fecdd3',
    speed: 6,
    size: 22,
    region: 'antarctic',
    episodeOnly: 'brinicle',
    zoneLabel: 'Antarctic Sea-Ice Shelf • 15–95m',
    description:
      'A bright coral-red polar starfish (Odontaster validus) that inches across the shallow Antarctic seabed. During rare winter brinicle events, slow sea stars must inch out of the sinking brine web before it freezes!',
    whaleInteraction: 'Lives on sunlit shallow Antarctic reefs above the deep-diving sperm whale trenches.',
    sealInteraction: 'Slow seabed inhabitant patrolling shallower coastal shelves.',
    weddellInteraction: 'Rests right on the sunlit rocky shelf beneath the Weddell seal’s fast-ice hunting grounds!',
  },
  {
    id: 'antarctic_sea_urchin',
    name: 'Antarctic Sea Urchin',
    emoji: '🟣',
    kind: 'sea_urchin',
    minDepth: 15,
    maxDepth: 95,
    color: '#c084fc',
    accent: '#e9d5ff',
    speed: 4,
    size: 20,
    region: 'antarctic',
    episodeOnly: 'brinicle',
    zoneLabel: 'Antarctic Sea-Ice Shelf • 15–95m',
    description:
      'A spiny polar sea urchin grazing on seabed algae in -1.9°C Antarctic shallows—covered in delicate calcified spines that trap frost crystals if touched by a descending brinicle.',
    whaleInteraction: 'Grazes on shallow polar shelves far above deep pelagic sperm whale zones.',
    sealInteraction: 'Benthic grazer anchored along coastal Antarctic ledges.',
    weddellInteraction: 'Often spotted across sandy shallow shelves directly below fast-ice breathing holes!',
  },
  {
    id: 'yeti_crab',
    name: 'Antarctic Yeti ("Hoff") Crab',
    emoji: '🦀',
    kind: 'yeti_crab',
    minDepth: 2340,
    maxDepth: 2410,
    color: '#f8fafc',
    accent: '#fbbf24',
    speed: 8,
    size: 24,
    region: 'antarctic',
    episodeOnly: 'hydrothermal',
    zoneLabel: 'Midnight Vent Oasis • 2,340–2,410m',
    description:
      'Discovered in 2010 on Antarctica’s East Scotia Ridge! This fluffy white crab piles hundreds-deep on the warm 20°C flanks of black smokers, waving hairy chest bristles to farm chemosynthetic bacteria in total darkness!',
    whaleInteraction: 'Thrives on deep volcanic chimneys along the same abyssal ridges visited by deep-diving bull sperm whales!',
    sealInteraction: 'Lives along Antarctica’s 2,400 m volcanic vents near the deepest record dives of Southern elephant seals!',
  },
  {
    id: 'vent_octopus',
    name: 'Ghost Vent Octopus',
    emoji: '🐙',
    kind: 'vent_octopus',
    minDepth: 2330,
    maxDepth: 2405,
    color: '#e2e8f0',
    accent: '#bae6fd',
    speed: 44,
    size: 30,
    region: 'antarctic',
    episodeOnly: 'hydrothermal',
    zoneLabel: 'Midnight Vent Oasis • 2,330–2,405m',
    description:
      'A ghostly pale abyssal octopus lacking ink sacs or camouflage pigments—hunting Yeti crabs and vent shrimp right beside glowing 380°C mineral chimneys at 241 atm pressure!',
    whaleInteraction: 'A rare abyssal neighbor patrolling volcanic rift basalt around 2,400 meters.',
    sealInteraction: 'Glides silently along deep basaltic vent fields near elephant seals’ maximum diving depth.',
  },
  {
    id: 'vent_shrimp',
    name: 'Thermal Vent Shrimp',
    emoji: '🦐',
    kind: 'vent_shrimp',
    minDepth: 2340,
    maxDepth: 2400,
    color: '#cbd5e1',
    accent: '#fb923c',
    speed: 58,
    size: 22,
    region: 'antarctic',
    episodeOnly: 'hydrothermal',
    zoneLabel: 'Midnight Vent Oasis • 2,340–2,400m',
    description:
      'Swarming around pitch-black hydrothermal chimneys, these specialized vent shrimp have traded normal eyes for glowing orange dorsal heat-sensors that detect faint thermal glow around scalding water!',
    whaleInteraction: 'Swarms near mineral plumes in the pitch-black Midnight Zone while farming vent microbes.',
    sealInteraction: 'Darts through warm mineral currents along the deep East Scotia Ridge rift.',
  },
  {
    id: 'hagfish',
    name: 'Deep-Sea Hagfish',
    emoji: '🐍',
    kind: 'hagfish',
    minDepth: 2100,
    maxDepth: 2210,
    color: '#c08497',
    accent: '#f4a2b8',
    speed: 36,
    size: 34,
    region: 'both',
    episodeOnly: 'whalefall',
    zoneLabel: 'Abyssal Whale Fall • 2,100–2,200m',
    description:
      'Ancient jawless scavengers with no backbone and four hearts! Hagfish can tie their flexible bodies into knots for leverage and instantly release gallons of micro-fiber slime to deter predators.',
    whaleInteraction: 'One of the very first abyssal scavengers to follow scent plumes to a sunken whale fall.',
    sealInteraction: 'Burrows in muddy abyssal plains far below most polar seal dives, thriving on sunken nutrients.',
  },
  {
    id: 'giant_isopod',
    name: 'Giant Deep-Sea Isopod',
    emoji: '🪲',
    kind: 'giant_isopod',
    minDepth: 2140,
    maxDepth: 2210,
    color: '#94a3b8',
    accent: '#e2e8f0',
    speed: 22,
    size: 28,
    region: 'both',
    episodeOnly: 'whalefall',
    zoneLabel: 'Abyssal Whale Fall • 2,140–2,200m',
    description:
      'A football-sized armored cousin of the backyard roly-poly! Built for extreme feast-or-famine deep-sea living, a giant isopod can survive over four years without eating between whale falls.',
    whaleInteraction: 'Scuttles across the abyssal mud to feast when a sunken whale delivers a rare windfall of food.',
    sealInteraction: 'Lives peacefully along the freezing 2,200-meter abyssal plain, curling into an armored ball if startled.',
  },
  {
    id: 'rattail_fish',
    name: 'Abyssal Rattail (Grenadier)',
    emoji: '🐟',
    kind: 'rattail_fish',
    minDepth: 2050,
    maxDepth: 2205,
    color: '#64748b',
    accent: '#93c5fd',
    speed: 44,
    size: 36,
    region: 'both',
    episodeOnly: 'whalefall',
    zoneLabel: 'Abyssal Whale Fall • 2,050–2,200m',
    description:
      'One of the most abundant deep-sea fishes on Earth! With a bulbous head, sensitive chin barbel, and long tapering tail, rattails cruise miles of pitch-black seabed sniffing out sunken feasts.',
    whaleInteraction: 'Arrives within hours of a whale fall, hovering gently above the seafloor alongside sleeper sharks.',
    sealInteraction: 'A slow-metabolism abyssal cruiser that conserves energy in near-freezing 1.1°C deep currents.',
  },
  {
    id: 'osedax_worm',
    name: 'Osedax ("Bone-Eating Worm")',
    emoji: '🌺',
    kind: 'osedax_worm',
    minDepth: 2170,
    maxDepth: 2205,
    color: '#e11d48',
    accent: '#fda4af',
    speed: 8,
    size: 24,
    region: 'both',
    episodeOnly: 'whalefall',
    zoneLabel: 'Whale Fall Skeleton • 2,200m',
    description:
      'Nicknamed "zombie worms," Osedax have NO mouth and NO stomach! Their bright crimson feathery plumes breathe oxygen while green acid-secreting roots tunnel into solid whale bone with help from symbiotic bacteria.',
    whaleInteraction: 'Transforms a whale’s skeleton into a swaying crimson garden for years, unlocking nutrients locked inside dense bone.',
    sealInteraction: 'Turns bare abyssal skeletons into bustling micro-habitats for deep-sea crabs, clams, and octopuses.',
  },
];

// Educational superpowers for the Field Guide & live narration
export const WHALE_ADAPTATIONS: readonly WhaleAdaptation[] = [
  {
    diver: 'whale',
    emoji: '💨',
    title: '45° Angled Blowhole',
    depth: '0 m • Surface',
    text: 'A sperm whale’s blowhole sits on the front-left of its giant head, making a unique bushy spout that shoots forward at a 45° angle!',
  },
  {
    diver: 'whale',
    emoji: '🩸',
    title: 'Super-Oxygen Muscles',
    depth: '0 – 100 m',
    text: 'Instead of keeping oxygen in its lungs, a sperm whale packs it into its dark-red muscles using a protein called myoglobin—holding its breath for up to 90 minutes!',
  },
  {
    diver: 'whale',
    emoji: '🫁',
    title: 'Collapsible Lungs',
    depth: '100 – 200 m',
    text: 'Its flexible, hinged ribcage lets its lungs safely fold flat under deep-sea pressure. This stops nitrogen bubbles from forming so it never gets "the bends"!',
  },
  {
    diver: 'whale',
    emoji: '🧊',
    title: 'Built-in Submarine Buoyancy',
    depth: '200 – 500 m',
    text: 'Its giant boxy head holds tons of waxy spermaceti oil. By pulling freezing Antarctic water into its nose, it cools the wax so it becomes heavy and helps the whale sink effortlessly!',
  },
  {
    diver: 'whale',
    emoji: '❤️',
    title: 'Slow-Motion Heartbeat',
    depth: '400 – 1,000 m',
    text: 'Called "bradycardia," its heart slows from ~60 beats per minute down to just 10–15 beats per minute, saving precious oxygen for its brain and swimming muscles.',
  },
  {
    diver: 'whale',
    emoji: '📡',
    title: 'Loudest Sound on Earth!',
    depth: '300 – 2,150 m',
    text: 'Sperm whale echolocation clicks reach 230 decibels—louder than a rocket launch! As it closes in on prey, clicks speed into a 10–30 kHz hunting buzz!',
  },
  {
    diver: 'whale',
    emoji: '😴',
    title: 'Vertical Drift-Sleep Pod',
    depth: '10 – 20 m',
    text: 'Buoyed up by warm, lighter spermaceti oil in their giant boxy heads, sperm whales sink tails-first and hang motionless vertically just beneath the waves in silent groups for ~10–15 minutes!',
  },
  {
    diver: 'whale',
    emoji: '🗜️',
    title: '200-Atmosphere Armor',
    depth: '1,000 – 2,150 m',
    text: 'At 2,000+ meters deep, water pressure is over 200 times stronger than at the surface! Thick blubber and fluid-filled tissues keep deep divers safe and uncrushed.',
  },
  {
    diver: 'seal',
    emoji: '💨',
    title: 'Exhale Before Diving!',
    depth: '0 m • Surface',
    text: 'Unlike sperm whales, elephant seals breathe out right before diving! Starting with nearly empty lungs keeps nitrogen out of their blood and helps them sink cleanly.',
  },
  {
    diver: 'seal',
    emoji: '🩸',
    title: 'Super-Blood Oxygen Tank',
    depth: '0 – 2,388 m',
    text: 'Over 20% of an elephant seal’s body weight is oxygen-rich blood (almost 3× a human’s ratio!), packed with hemoglobin and dark myoglobin muscles for 20–120 minute dives!',
  },
  {
    diver: 'seal',
    emoji: '❤️',
    title: 'Extreme 6-BPM Bradycardia',
    depth: '200 – 2,388 m',
    text: 'Its heart plummets from ~100 beats per minute on the ice down to just 6–10 beats per minute underwater—saving huge amounts of oxygen!',
  },
  {
    diver: 'seal',
    emoji: '🧠',
    title: 'Core-Only Blood Flow',
    depth: '100 – 2,388 m',
    text: 'Via "peripheral vasoconstriction," the seal squeezes blood vessels to its skin and flippers, routing warm oxygen strictly to its brain, heart, and swimming core!',
  },
  {
    diver: 'seal',
    emoji: '💤',
    title: 'Dedicated Sleep-Spiral Dives',
    depth: '260 – 380 m',
    text: 'On dedicated ~30-minute drift dives (separate from hunting!), elephant seals sink to predator-safe Twilight waters, flip upside-down in REM sleep, and spiral like a falling leaf!',
  },
  {
    diver: 'seal',
    emoji: '〰️',
    title: 'Radar-Sensitive Whiskers',
    depth: 'Hunting Zone',
    text: 'With no sonar, elephant seals use giant night-vision eyes and bumpy, ultra-sensitive whiskers (vibrissae) to feel the invisible water wakes left behind by fleeing fish and squid!',
  },
  {
    diver: 'weddell',
    emoji: '❄️',
    title: 'Ice-Sawing Canine Teeth',
    depth: '0 m (Fast Ice)',
    text: 'Weddell seals live farther south than any other mammal! They use protruding upper canine and incisor teeth to continuously ream and saw breathing holes open through solid Antarctic sea ice.',
  },
  {
    diver: 'weddell',
    emoji: '🩸',
    title: 'Spleen Oxygen Turbo',
    depth: '40 – 240 m',
    text: 'Like a biological scuba reserve, a Weddell seal’s massive spleen contracts mid-dive—squeezing a surge of oxygen-rich red blood cells directly into its bloodstream to extend dives past an hour!',
  },
  {
    diver: 'weddell',
    emoji: '🫧',
    title: 'Bubble-Flush Hunting',
    depth: '120 – 450 m',
    text: 'To catch hiding Antarctic silverfish and cod tucked into icy crevices, Weddell seals blow sharp streams of air bubbles straight into the ice pockets to startle prey out into open water!',
  },
  {
    diver: 'weddell',
    emoji: '🛸',
    title: 'Sci-Fi Underwater Trills',
    depth: '110 – 723 m',
    text: 'Weddell seals are among the most vocal seals on Earth! Their eerie, descending "laser-beam" trills and chirps echo for miles under the ice to defend breathing holes and navigate.',
  },
  {
    diver: 'weddell',
    emoji: '❤️',
    title: 'Under-Ice Bradycardia',
    depth: '150 – 723 m',
    text: 'Their heart rate drops from ~75 bpm at the breathing hole down to 12–14 bpm under the ice, allowing 45 to 82 minute dives down to 723 meters without surfacing!',
  },
  {
    diver: 'weddell',
    emoji: '💤',
    title: 'Breathing-Hole Float Nap',
    depth: '4 – 10 m',
    text: 'Between under-ice hunts, Weddell seals hang peacefully suspended just meters beneath their glowing turquoise breathing hole—safe from killer whales and leopard seals patrolling the open pack ice!',
  },
  {
    diver: 'narwhal',
    emoji: '🦄',
    title: '10-Million-Nerve Sensory Tusk',
    depth: '0 – 1,800 m',
    text: 'A Narwhal’s iconic 3-meter spiraled tusk is actually an inside-out left canine tooth packed with ~10 million microscopic nerve tubules that sense water salinity, temperature, and pressure!',
  },
  {
    diver: 'narwhal',
    emoji: '⚡',
    title: 'Tusk-Tap Stun & Suction',
    depth: 'Hunting Zone',
    text: 'With no chewing teeth in their mouth, Narwhals swing their tusk sideways to tap and stun darting Arctic cod and halibut—then reverse-suction them whole!',
  },
  {
    diver: 'narwhal',
    emoji: '🎯',
    title: '5° Laser-Beam Sonar',
    depth: '140 – 1,800 m',
    text: 'Narwhals emit the narrowest, most directional echolocation beam (~5°) ever measured in any animal—acting like a surgical flashlight to scan Baffin Bay trenches and thread tight ice cracks!',
  },
  {
    diver: 'narwhal',
    emoji: '❄️',
    title: 'Dorsal-Finless Ice Glider',
    depth: '0 m (Pack Ice)',
    text: 'Evolution erased the Narwhal’s dorsal fin (leaving only a low ridge) so it can glide belly-up or upright directly beneath jagged Arctic winter pack ice without scraping or getting snagged!',
  },
  {
    diver: 'narwhal',
    emoji: '❤️',
    title: 'Deep-Freeze Bradycardia',
    depth: '600 – 1,800 m',
    text: 'In pitch-black winter dives to 1,800 m (180 atmospheres!), a Narwhal’s heart slows from ~60 bpm down to 6 bpm while dark-red myoglobin muscles power 15–20 deep dives every single day!',
  },
  {
    diver: 'narwhal',
    emoji: '🧠',
    title: 'Half-Brain Ice-Lead Sleep',
    depth: '6 – 14 m',
    text: 'Because shifting Arctic sea ice can freeze shut at any moment, Narwhals rest in unihemispheric slow-wave sleep—shutting down one brain hemisphere at a time while the other stays alert for open water!',
  },
];

// Live narration milestones keyed by depth during Sperm Whale descent
export const DESCENT_MILESTONES: readonly DescentMilestone[] = [
  {
    depth: 35,
    phase: 'SUNLIGHT ZONE • 0–200M',
    icon: '☀️',
    title: 'Diving Beneath the Antarctic Ice!',
    text: 'Sunlight beams dance through the icy blue water (-1.2°C). Penguins and krill dart around the icebergs, while our bull’s thick blubber coat keeps him warm as toast!',
  },
  {
    depth: 120,
    phase: 'PRESSURE ADAPTATION • 120M',
    icon: '🫁',
    title: 'Collapsible Lungs Activate!',
    text: 'Water pressure is already 13× stronger than at the surface! His flexible ribcage lets his lungs fold flat safely, pushing air out so he won’t get "the bends."',
  },
  {
    depth: 240,
    phase: 'TWILIGHT ZONE • 200–1000M',
    icon: '🧊',
    title: 'Cooling the Spermaceti Submarine!',
    text: 'Sunlight is fading into deep indigo! Our whale draws icy water into his nose to cool the waxy spermaceti oil in his huge head—making him denser so he glides down with almost zero effort!',
  },
  {
    depth: 420,
    phase: 'ECHOLOCATION ON • 420M',
    icon: '📡',
    title: 'Click... Click... Loudest Animal on Earth!',
    text: 'His heartbeat slows to ~14 bpm, conserving oxygen! Now he sends out booming 230-decibel sonar clicks from his forehead to "see" through the dark with sound!',
  },
  {
    depth: 650,
    phase: 'TEMPERATURE INVERSION • 650M',
    icon: '🌡️',
    title: 'Wait—Why Is Deep Water Slightly Warmer?!',
    text: 'Notice the Temp gauge rising from -1.3°C toward +0.5°C! Extra-cold, salty ice-melt water floats at the surface above slightly warmer "Circumpolar Deep Water" below!',
  },
  {
    depth: 1015,
    phase: 'MIDNIGHT ZONE • 1000–2150M',
    icon: '🌌',
    title: 'Entering the Pitch-Black Midnight Zone!',
    text: 'Zero sunlight! Pressure is over 100 times surface pressure, and water is +1.0°C. Look closely—a giant Colossal Squid could be lurking anywhere from 1,050 m down past 2,000 m!',
  },
  {
    depth: 1500,
    phase: 'ABYSSAL HUNT • 1500M+',
    icon: '🗜️',
    title: 'Crushing Pressure & Giant Echoes!',
    text: 'At 1,500+ meters, pressure feels like 150 elephants standing on one spot! Our bull whale’s sonar sweeps horizontally to lock onto deep-sea prey!',
  },
];

// Live narration milestones for the Southern Elephant Seal descent
export const SEAL_DESCENT_MILESTONES: readonly DescentMilestone[] = [
  {
    depth: 35,
    phase: 'SUNLIGHT ZONE • 0–200M',
    icon: '☀️',
    title: 'Exhaled & Gliding Beneath the Ice!',
    text: 'Unlike whales, our bull elephant seal EXHALED before diving and left dangerous surface Orcas behind! With empty lungs, he glides effortlessly on blood-stored oxygen!',
  },
  {
    depth: 120,
    phase: 'CORE-ONLY BLOOD FLOW • 120M',
    icon: '🩸',
    title: 'Vasoconstriction & Lung Collapse!',
    text: 'Blood vessels to his skin and flippers tighten up (turning cool blue in X-Ray view!), sending warm crimson blood strictly to his brain, heart, and core—while his exhaled lungs fold flat!',
  },
  {
    depth: 225,
    phase: 'TWILIGHT ZONE • 200–1000M',
    icon: '❤️',
    title: '8 Beats Per Minute & Giant Night-Eyes!',
    text: 'His heart plummets from 100 bpm down to just 8–10 beats per minute—stretching his oxygen tank! Without sonar, his huge eyes scan for faint bioluminescence.',
  },
  {
    depth: 520,
    phase: 'TEMPERATURE INVERSION • 520M',
    icon: '〰️',
    title: 'Whiskers On & Warmer Deep Currents!',
    text: 'His bumpy whiskers feel tiny water ripples left by swimming prey—and notice the water warms slightly from -1.3°C toward +1.1°C in the Circumpolar Deep Water!',
  },
  {
    depth: 1015,
    phase: 'MIDNIGHT ZONE • 1000–2388M',
    icon: '🌌',
    title: 'Record-Breaking Pinniped Territory!',
    text: 'No other seal on Earth dives this deep! Male Southern elephant seals plunge down to 2,388 meters along the Antarctic shelf hunting toothfish and squids!',
  },
  {
    depth: 1550,
    phase: 'ABYSSAL RECORD DIVE • 1550M+',
    icon: '🗜️',
    title: 'Over 155 Atmospheres of Pressure!',
    text: 'Even under crushing abyssal pressure, thick blubber, collapsed lungs, and 8-bpm core blood flow keep our bull elephant seal calm as he sweeps the deep seabed!',
  },
];

// Live narration milestones for the Weddell Seal under-ice descent
export const WEDDELL_DESCENT_MILESTONES: readonly DescentMilestone[] = [
  {
    depth: 30,
    phase: 'UNDER THE FAST ICE • 30M',
    icon: '❄️',
    title: 'Slipping Beneath the Frozen Ceiling!',
    text: 'After exhaling half his breath at the glowing turquoise breathing hole, our Weddell seal glides effortlessly into the crystal-clear under-ice world!',
  },
  {
    depth: 105,
    phase: 'SPLEEN OXYGEN TURBO • 105M',
    icon: '🩸',
    title: 'Spleen Contraction — Turbo Oxygen Boost!',
    text: 'Watch the glowing crimson spleen in X-Ray view! It contracts like a sponge, pumping a surge of stored oxygen-rich red blood cells straight into his bloodstream!',
  },
  {
    depth: 210,
    phase: 'UNDER-ICE ACOUSTICS • 210M',
    icon: '🛸',
    title: 'Sci-Fi Laser Trills Echo Beneath the Ice!',
    text: 'Listen for eerie descending laser-beam trills! His heart rate drops toward 14 bpm while his giant eyes scan the dim Twilight water for shimmering Antarctic silverfish.',
  },
  {
    depth: 420,
    phase: 'DEEP SHELF HUNT • 420M+',
    icon: '🫧',
    title: 'Deep Under-Ice Record Territory!',
    text: 'Far below the sunlit ice ceiling, pressure tops 43 atmospheres! Weddell seals can dive all the way down to 723 meters to ambush giant Antarctic toothfish!',
  },
];

// Live narration milestones for the Arctic Narwhal deep winter descent
export const NARWHAL_DESCENT_MILESTONES: readonly DescentMilestone[] = [
  {
    depth: 35,
    phase: 'ARCTIC PACK-ICE LEAD • 35M',
    icon: '🌌',
    title: 'Gliding Beneath the Northern Lights!',
    text: 'With no dorsal fin to snag on jagged Arctic ice floes, our Narwhal dives steeply down from the open ice lead—his 3-meter sensory tusk already sampling water temperature and salinity!',
  },
  {
    depth: 160,
    phase: '5° LASER SONAR • 160M',
    icon: '🎯',
    title: 'Narrowest Sonar Beam on Earth!',
    text: 'Watch the razor-thin cyan 5° laser-beam cone projecting from his melon! Narwhals focus the most directional echolocation beam of any animal to scan dark Arctic trenches!',
  },
  {
    depth: 520,
    phase: 'TUSK SENSORS ACTIVE • 520M',
    icon: '🦄',
    title: '10 Million Nerve Endings & 10 bpm Heart!',
    text: 'His lungs fold flat under 53 atmospheres of pressure while his heart slows toward 6–10 bpm—conserving myoglobin oxygen for deep Baffin Bay Greenland halibut!',
  },
  {
    depth: 1050,
    phase: 'ARCTIC MIDNIGHT TRENCH • 1,050M+',
    icon: '❄️',
    title: 'Entering the 1,800m Winter Abyss!',
    text: 'In total darkness over 1,000 meters below the Arctic ice pack, our Narwhal sweeps the freezing seabed with his 5° laser beam—ready to stun fleeing halibut with a quick Tusk-Tap!',
  },
];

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
  switch (diver) {
    case 'weddell':
      return 68;
    case 'seal':
      return 76;
    case 'narwhal':
      return 145;
    case 'whale':
      return 102;
  }
}

/** Returns species- and pole-accurate story banner text when a hunting catch completes. */
export function getCatchCompleteStoryText(diver: DiverSpecies, hasMoreStops: boolean): string {
  if (hasMoreStops) {
    switch (diver) {
      case 'seal':
        return 'Gulped down cleanly! Still packed with blood-stored oxygen, our bull elephant seal sets off to track a different prey species before returning for air!';
      case 'weddell':
        return 'Snapped up cleanly under the fast ice! With spleen-stored red blood cells fueling her dive, our Weddell seal glides onward to hunt another prey species before surfacing!';
      case 'narwhal':
        return 'Stunned with a tusk tap and vacuum-gulped! Still rich in deep-diving oxygen, our Arctic narwhal sweeps its laser sonar onward for another catch!';
      case 'whale':
        return 'Swallowed whole with reverse-suction! With plenty of muscle-stored oxygen left, our bull whale scans for another meal before surfacing!';
    }
  }

  switch (diver) {
    case 'seal':
      return 'Feast complete! Now our negatively buoyant bull elephant seal kicks his twin rear flippers steadily to swim back up toward the Antarctic sea ice!';
    case 'weddell':
      return 'Hunt complete beneath the Antarctic fast ice! Now our Weddell seal arcs smoothly upward toward her frozen breathing hole!';
    case 'narwhal':
      return 'Arctic feast complete! Now our tusked narwhal turns gracefully upward toward the sunlit pack-ice lead for fresh air!';
    case 'whale':
      return 'Final catch swallowed whole! Time to warm up and glide all the way back to the Antarctic surface!';
  }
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
  const pxClearance =
    diver === 'whale'
      ? 45 * s
      : diver === 'seal'
        ? 34 * s
        : diver === 'weddell'
          ? 30 * s
          : 33 * s;
  return pxClearance / pxPerMeter;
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
  const halfLen = diver === 'whale' || diver === 'narwhal' ? 95 : 65;
  const effectiveFloorDepth = Math.min(
    computeSeafloorDepthAtX(baseSeafloorDepth, worldX - halfLen, pxPerMeter),
    computeSeafloorDepthAtX(baseSeafloorDepth, worldX, pxPerMeter),
    computeSeafloorDepthAtX(baseSeafloorDepth, worldX + halfLen, pxPerMeter)
  );
  const bellyClearance = getDiverBellyClearanceMeters(diver, scale, pxPerMeter);

  const clampedChaseT = Math.max(0, Math.min(1, chaseT));
  const rawLunge = Math.max(0, Math.min(1, (clampedChaseT - 0.78) / 0.22));
  const lungeT = rawLunge * rawLunge * (3 - 2 * rawLunge);

  const cruiseMargin =
    diver === 'whale' ? 3.2 : diver === 'narwhal' ? 2.4 : diver === 'seal' ? 2.1 : 2.0;
  const lungeMargin =
    diver === 'whale' ? 1.0 : diver === 'narwhal' ? 0.9 : diver === 'seal' ? 0.8 : 0.7;
  const activeMargin = cruiseMargin * (1 - lungeT) + lungeMargin * lungeT;

  const maxSafeDepth = effectiveFloorDepth - (bellyClearance + activeMargin);

  const heave = Math.sin(phaseTimer * 1.5) * 0.25 * (1 - lungeT);
  const idealAbovePrey = (diver === 'whale' ? 2.6 : 1.4) * (1 - lungeT);
  const desiredFromPrey = preyDepth - idealAbovePrey + heave;
  const upperBandCeiling = effectiveFloorDepth - (bellyClearance + cruiseMargin + 3.0);
  const targetDepth = Math.min(maxSafeDepth, Math.max(upperBandCeiling, desiredFromPrey));

  const lookAheadSlope = computeSeafloorSlopeAtX(worldX + halfLen * 0.35);
  const terrainAngle = Math.atan(lookAheadSlope);
  const lungePitchDown = lungeT * (diver === 'whale' ? 0.11 : 0.14);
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

export const SPERM_WHALE_CODA_PATTERNS: readonly SpermWhaleCodaPattern[] = [
  { name: 'Antarctic 3+2', label: '••• — ••', beatsSec: [0, 0.24, 0.48, 0.96, 1.2] },
  { name: 'Southern 5R', label: '• • • • •', beatsSec: [0, 0.28, 0.56, 0.84, 1.12] },
  { name: 'Polar 1+1+3', label: '• — • — •••', beatsSec: [0, 0.4, 0.8, 1.02, 1.24] },
];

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
  const minRate = goingUp
    ? diver === 'weddell'
      ? 34
      : diver === 'seal' || diver === 'narwhal'
        ? 42
        : 46
    : diver === 'weddell'
      ? 28
      : diver === 'seal' || diver === 'narwhal'
        ? 36
        : 40;
  const maxRate = goingUp
    ? diver === 'weddell'
      ? 48
      : diver === 'seal' || diver === 'narwhal'
        ? 62
        : 66
    : diver === 'weddell'
      ? 42
      : diver === 'seal' || diver === 'narwhal'
        ? 54
        : 58;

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
