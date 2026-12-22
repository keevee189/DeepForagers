/**
 * @fileoverview Authoritative per-species registry (`DIVER_SPECS`) for all Living Ocean Atlas hero divers.
 * Pure domain module with zero DOM, Canvas, Audio, or Node imports so both browser and server/test
 * targets share compile-time-exhaustive diver definitions without circular dependencies.
 */

import type { DepthRangeM, DescentMilestone, DiverSpecies, GeoLocation, NarrationCueId, PreyItem } from './types.js';

export const DIVER_ORDER: readonly DiverSpecies[] = ['whale', 'seal', 'weddell', 'narwhal', 'penguin', 'leatherback', 'beaked_whale', 'bluefin_tuna'];

export const VALID_DIVER_SPECIES: ReadonlySet<string> = new Set(DIVER_ORDER);

export interface DiverStoryBanner {
  icon: string;
  phase: string;
  title: string;
  text: string;
}

export interface DiverBpmOptions {
  sleeping?: boolean;
  sleepDescending?: boolean;
  chasing?: boolean;
}

export interface DiverSpec {
  id: DiverSpecies;
  region: 'antarctic' | 'arctic' | 'north_atlantic' | 'north_pacific';
  location: GeoLocation;
  /** Surface to deepest foraging depth (matches `modeLabels.deep`; sleep dives excluded). */
  depthRangeM: DepthRangeM;
  hasFastIceCeiling: boolean;
  hasAuroraSky: boolean;
  shortLabel: string;
  chatLabel: string;
  storyNoun: string;
  repositionNoun: string;
  brandSubtitle: string;
  surfaceZoneName: string;
  /** Gemini scene-card ascent wording; defaults to the air-breather line ("climbing back toward the surface for fresh air"). */
  ascentText?: string;
  /** What the hero swims with, for HUD and Gemini text: only whales have flukes (`plans/fixed/known-text-leaks` Group 4). */
  stroke: { effort: 'Fluke' | 'Flipper' | 'Tail'; limbs: string };
  interactionLabel: string;
  senseLabel: { icon: 'sonar' | 'whiskers' | 'vision'; text: string };
  heartRateMode?: 'bpm' | 'trend';
  locomotionLabel?: string;
  computeWaterTemp?: (depthMeters: number) => number;
  modeLabels: { typical: string; deep: string; sleep: string };
  starterChips: readonly [string, string, string];
  bioCard: {
    emoji: string;
    name: string;
    subtitle: string;
    description: string;
    interaction: string;
  };
  baseScale: number;
  /** Optional scale override for narrow mobile viewports (`width < 640 px`) when desktop centerpiece zoom would crowd or clip. */
  mobileScale?: number;
  steeringEnvelope: { baseRx: number; baseRy: number };
  hitTestEnvelope: { rx: number; ry: number };
  hoverHalo: { rx: number; ry: number };
  minSafeCeilingDepth: number;
  bellyClearancePx: number;
  benthic: {
    halfLen: number;
    cruiseMargin: number;
    lungeMargin: number;
    idealAbovePrey: number;
    lungePitchDown: number;
  };
  mouthOffsetPx: number;
  noseOffsetPx: number;
  surfaceBpm: number;
  maxHudBpm: number;
  oxygenBaseRate: number;
  oxygenStores: {
    musclePct: number;
    bloodPct: number;
    lungPct: number;
    pillLabel: string;
  };
  negativeBuoyancyThresholdM: number;
  exhalesBeforeDive: boolean;
  breathExhaleCutoffSec: number;
  breachesAtStart: boolean;
  calmSleepStart: boolean;
  isDeepBout(maxDepth: number): boolean;
  computeTargetBpm(depthMeters: number, opts?: DiverBpmOptions): number;
  computeLungVolume(depthMeters: number, exhaled?: boolean): number;
  repositionRates: {
    upMin: number;
    upMax: number;
    downMin: number;
    downMax: number;
  };
  kinematics: {
    breachDurationSec: number;
    breathingDurationSec: number;
    calmSleepBreathingDurationSec: number;
    flukingDurationSec: number;
    flukingSwimFreq: number;
    flukingSplashOffsetPx: number;
    sleepDurationSec: number;
    sleepDepthRange: { min: number; span: number };
    descentRate: { typical: number; deep: number; sleep: number };
    descentSwimFreq: number;
    repositionSwimFreq: number;
    huntSwimFreq: number;
    ascentRate: { typical: number; deep: number; sleep: number };
    ascentSwimFreq: number;
    elapsedMinutesRate: { active: number; sleep: number };
    initialState: {
      depth: number;
      angle: number;
      swimFreq: number;
      lungVolume: number;
      oxygen: number;
      bpm: number;
      defaultSonarLabel: string;
    };
    calmSleepInitialState?: {
      depth: number;
      angle: number;
      swimFreq: number;
      oxygen: number;
    };
  };
  narration: {
    launchCue: NarrationCueId;
    sleepCue: NarrationCueId;
    returnCue: NarrationCueId;
    huntCue: { pelagic: NarrationCueId; benthic: NarrationCueId };
    milestoneCues: Readonly<Record<number, NarrationCueId>>;
  };
  descentMilestones: readonly DescentMilestone[];
  story: {
    launch: DiverStoryBanner;
    calmSleepLaunch?: DiverStoryBanner;
    breathing?: DiverStoryBanner;
    firstBreathPopup?: string;
    spoutMidLabel?: string;
    diveStart: DiverStoryBanner;
    sleepDiveStart: DiverStoryBanner;
    sleepMission: {
      badgeTag: string;
      title(sleepDepth: number): string;
      preyName: string;
      completePreyLabel: string;
    };
    sleepStart: {
      popupText: string;
      popupColor: string;
      banner(depthMeters: number): DiverStoryBanner;
    };
    sleepWake: {
      popupText: string;
      popupColor: string;
      banner(depthMeters: number): DiverStoryBanner;
    };
    huntStart(stepNum: number, total: number, targetDepth: number, prey: PreyItem): DiverStoryBanner;
    catchComplete(hasMoreStops: boolean): string;
    ascentStart: DiverStoryBanner;
    ascentLight: DiverStoryBanner;
    surfacing(ctx: {
      isSleepDive: boolean;
      sleepDepth: number;
      caughtCount: number;
      caughtNames: string;
      maxDepthReached: number;
    }): DiverStoryBanner;
    complete: {
      sleepTitle(minutes: number): string;
      sleepSummary(ctx: { minutes: number; sleepDepth: number; pressureAtm: number }): string;
      huntTitle(ctx: { isDeep: boolean; maxDepth: number; caughtCount: number }): string;
      huntSummary(ctx: {
        isDeep: boolean;
        minutes: number;
        maxDepth: number;
        pressureAtm: number;
        caughtCount: number;
        caughtListText: string;
      }): string;
    };
  };
}

/**
 * The narwhal's tusk-tap stun is documented only for Arctic cod (drone footage).
 * Not filmed on squid or halibut.
 */
export function narwhalTuskTapsPrey(preyId: string): boolean {
  return preyId === 'arctic_cod';
}

export const DIVER_SPECS: Record<DiverSpecies, DiverSpec> = {
  whale: {
    id: 'whale',
    depthRangeM: { minDepthM: 0, maxDepthM: 2150 },
    region: 'antarctic',
    location: {
      name: 'Drake Passage / Antarctic Peninsula',
      region: 'Southern Ocean',
      lat: -62.5,
      lon: -61.0,
      targetZoom: 2.8,
      whyHere:
        'Deep continental slopes plunge past 2,000 m into nutrient-rich Southern Ocean currents packed with giant and colossal squid.',
    },
    hasFastIceCeiling: false,
    hasAuroraSky: false,
    shortLabel: 'Whale',
    chatLabel: 'Bull Sperm Whale',
    storyNoun: 'bull sperm whale',
    repositionNoun: 'sperm whale',
    brandSubtitle: 'Bull Sperm Whale • Southern Ocean',
    surfaceZoneName: 'Polar Surface',
    stroke: { effort: 'Fluke', limbs: 'flukes' },
    interactionLabel: 'Sperm Whale Interaction:',
    senseLabel: { icon: 'sonar', text: 'Sonar' },
    modeLabels: {
      typical: 'Typical Dive (500–1000m)',
      deep: 'Colossal Squid (1050–2150m)',
      sleep: 'Logging Sleep (~15m)',
    },
    starterChips: [
      'Why do lungs flatten down deep?',
      'How loud are 230 dB clicks?',
      'Compare its size to a bus!',
    ],
    bioCard: {
      emoji: '🐋',
      name: 'Bull Sperm Whale (Physeter macrocephalus)',
      subtitle: '17 m • ~45 tons • 2,150 m Max Dive',
      description:
        'Largest toothed predator on Earth! His giant boxy head holds tons of waxy spermaceti oil for buoyancy and focusing booming 230 dB echolocation clicks, while dark-red myoglobin muscles store huge oxygen reserves.',
      interaction:
        'Forages across 2–4 distinct prey layers (toothfish, squids, skates, grenadiers) down past 2,000 m, or pauses vertically head-up at 14–20 m for silent pod drift-sleep!',
    },
    baseScale: 1.08,
    steeringEnvelope: { baseRx: 128, baseRy: 48 },
    hitTestEnvelope: { rx: 126, ry: 48 },
    hoverHalo: { rx: 124, ry: 44 },
    minSafeCeilingDepth: 4.5,
    bellyClearancePx: 45,
    benthic: {
      halfLen: 95,
      cruiseMargin: 3.2,
      lungeMargin: 1.0,
      idealAbovePrey: 2.6,
      lungePitchDown: 0.11,
    },
    mouthOffsetPx: 102,
    noseOffsetPx: 95,
    surfaceBpm: 60,
    maxHudBpm: 65,
    oxygenBaseRate: 0.85,
    negativeBuoyancyThresholdM: 110,
    exhalesBeforeDive: false,
    breathExhaleCutoffSec: 0,
    breachesAtStart: true,
    calmSleepStart: true,
    isDeepBout: (maxDepth) => maxDepth > 1000,
    computeTargetBpm: (depthMeters, opts) => {
      if (opts?.sleeping) return 16;
      if (opts?.sleepDescending) return 22;
      if (opts?.chasing) return 18;
      const depthRatio = Math.min(1, Math.max(0, depthMeters) / 1000);
      return 60 - depthRatio * 47;
    },
    computeLungVolume: (depthMeters) =>
      Math.max(0.15, 1 / (1 + Math.max(0, depthMeters) / 42)),
    repositionRates: { upMin: 46, upMax: 66, downMin: 40, downMax: 58 },
    kinematics: {
      breachDurationSec: 3.8,
      breathingDurationSec: 5.2,
      calmSleepBreathingDurationSec: 3.4,
      flukingDurationSec: 2.5,
      flukingSwimFreq: 4.6,
      flukingSplashOffsetPx: 75,
      sleepDurationSec: 6.5,
      sleepDepthRange: { min: 14, span: 6 },
      descentRate: { typical: 42, deep: 58, sleep: 4.6 },
      descentSwimFreq: 3.0,
      repositionSwimFreq: 3.4,
      huntSwimFreq: 6.2,
      ascentRate: { typical: 66, deep: 92, sleep: 5.5 },
      ascentSwimFreq: 3.5,
      elapsedMinutesRate: { active: 1.05, sleep: 2.1 },
      initialState: {
        depth: 8,
        angle: -0.6,
        swimFreq: 4.5,
        lungVolume: 1.0,
        oxygen: 64,
        bpm: 58,
        defaultSonarLabel: 'Quiet',
      },
      calmSleepInitialState: {
        depth: 1.6,
        angle: 0,
        swimFreq: 2.2,
        oxygen: 82,
      },
    },
    oxygenStores: {
      musclePct: 50,
      bloodPct: 41,
      lungPct: 9,
      pillLabel: '~50% O₂ in Muscle',
    },
    narration: {
      launchCue: 'launch_whale',
      sleepCue: 'sleep_whale',
      returnCue: 'return_whale',
      huntCue: { pelagic: 'hunt_whale_pelagic', benthic: 'hunt_whale_benthic' },
      milestoneCues: {
        100: 'adapt_whale_lungs',
        250: 'adapt_whale_spermaceti',
        1000: 'adapt_whale_midnight',
      },
    },
    descentMilestones: [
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
        text: 'Water pressure is already 13× stronger than at the surface! His flexible ribcage lets his lungs fold flat safely, pushing air out of them to lower his risk of "the bends."',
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
    ],
    story: {
      launch: {
        icon: '🌊',
        phase: 'SURFACE BREACHING • 0M',
        title: 'SPLASH! A Mighty Antarctic Breach!',
        text: 'Our 17-meter bull sperm whale leaps out of the freezing Southern Ocean! Breaching shakes off itchy barnacles and sends booming splashes across the icy waves.',
      },
      calmSleepLaunch: {
        icon: '💨',
        phase: 'CALM SURFACE LOGGING • 0M',
        title: 'Gathering Quietly With the Pod',
        text: 'No giant airborne breach before a nap! Our bull sperm whale rests peacefully at the icy surface, taking calm breaths as pod companions drift beneath the waves.',
      },
      breathing: {
        icon: '💨',
        phase: 'OXYGEN RECHARGE • 0M',
        title: 'Filling Up with Super-Oxygen!',
        text: 'He rests at the surface ("logging") and blows a tall 45° forward spout from his left-front blowhole! Instead of keeping air in his lungs, he packs oxygen into his dark-red muscles (myoglobin) for a 60-minute dive!',
      },
      spoutMidLabel: 'WHOOSH! 45° Spout! 💨',
      diveStart: {
        icon: '🐋',
        phase: 'FLUKING UP • DIVING!',
        title: 'Tail Flukes High — Into the Deep!',
        text: 'Lungs full, muscles charged! Our bull arches his back, lifts his giant triangular tail flukes high into the Antarctic air, and plunges straight down into the icy blue!',
      },
      sleepDiveStart: {
        icon: '🐋',
        phase: 'SINKING INTO VERTICAL DRIFT SLEEP',
        title: 'Tilting Tails-Down Beneath the Waves...',
        text: 'Instead of diving nose-first, his heavy hind body sinks quietly beneath the waves while warm, buoyant spermaceti oil in his huge head floats him nose-up into silent vertical rest!',
      },
      sleepMission: {
        badgeTag: 'POD LOGGING NAP',
        title: (sleepDepth) => `Vertical Logging (${sleepDepth}m)`,
        preyName: 'Pod Power Nap (~12 min)',
        completePreyLabel: 'Logging Sleep',
      },
      sleepStart: {
        popupText: 'Silent Pod Drift Sleep 💤',
        popupColor: '#a5f3fc',
        banner: (depthMeters) => ({
          icon: '💤',
          phase: `VERTICAL DRIFT SLEEP • ${Math.round(depthMeters)}M`,
          title: 'Motionless Pod Suspended Just Beneath the Waves!',
          text: 'Buoyed head-up by warm spermaceti oil in his massive forehead, he stops kicking completely! The silent pod hangs vertically 10–20 m completely underwater for ~12 minutes (~7% of their day)—often almost unresponsive while resting!',
        }),
      },
      sleepWake: {
        popupText: 'Gently Waking Up! 🐋',
        popupColor: '#5bf5c8',
        banner: () => ({
          icon: '🐋',
          phase: 'DRIFT SLEEP COMPLETE • RISING CALMLY',
          title: 'Waking Up & Leveling Out Toward Air!',
          text: 'After ~12 minutes of still vertical rest with the pod, our bull sperm whale wakes gently, sweeps his tail flukes, and glides back to the sunlit surface!',
        }),
      },
      huntStart: (stepNum, total, targetDepth, prey) => {
        const isDeepHunt = targetDepth > 1000;
        return {
          icon: prey.emoji,
          phase: `HUNT ${stepNum}/${total} • ${isDeepHunt ? `MIDNIGHT ${targetDepth}M!` : `${targetDepth}M CHASE`}`,
          title: `Catch #${stepNum}: Hunting ${prey.name}!`,
          text: `${prey.huntFact} Our whale levels out horizontally, chasing the fleeing prey as slow clicks ramp into a rapid 10–30 kHz terminal buzz!`,
        };
      },
      catchComplete: (hasMoreStops) =>
        hasMoreStops
          ? 'Swallowed whole with reverse-suction! With plenty of muscle-stored oxygen left, our bull whale scans for another meal before surfacing!'
          : 'Final catch swallowed whole! Time to warm up and glide all the way back to the Antarctic surface!',
      ascentStart: {
        icon: '⬆️',
        phase: 'ASCENDING TO THE SURFACE',
        title: 'Warming Up & Floating Home!',
        text: 'Our whale pumps warm blood to his head to melt his waxy spermaceti oil—making him lighter and buoyant so he glides smoothly upward through the dark ocean!',
      },
      ascentLight: {
        icon: '🌤️',
        phase: 'RETURNING TO SUNLIGHT • 150M',
        title: 'Sunlight & Icebergs Ahead!',
        text: 'Pressure drops rapidly, his collapsed lungs safely re-expand, and bright Antarctic turquoise light shines down from the icy surface above!',
      },
      surfacing: ({ isSleepDive, sleepDepth, caughtCount, caughtNames, maxDepthReached }) => ({
        icon: isSleepDive ? '💨' : '🌈',
        phase: 'BACK AT THE SURFACE • 0M',
        title: isSleepDive ? 'Refreshed After a Pod Drift Nap!' : 'Ahhhhhhhh! Fresh Antarctic Air!',
        text: isSleepDive
          ? `Our rested bull sperm whale glides quietly back to the surface after a ${sleepDepth}m sleep dive!`
          : `Our agile bull sperm whale returns to the surface for fresh air after catching ${Math.max(1, caughtCount)} prey (${caughtNames}) down to ${maxDepthReached.toLocaleString()} meters!`,
      }),
      complete: {
        sleepTitle: (minutes) => `Pod Vertical Logging Nap Complete (${Math.round(minutes)} min)`,
        sleepSummary: ({ minutes, sleepDepth }) =>
          `Quiet rest! Alongside his pod ~${sleepDepth} m beneath the waves, your bull sperm whale drifted nose-up completely motionless in passive vertical sleep (~7% of his day) for ~${Math.round(minutes)} minutes before waking calmly to breathe!`,
        huntTitle: ({ isDeep, maxDepth, caughtCount }) =>
          isDeep
            ? `LEGENDARY ${maxDepth.toLocaleString()}m Bout Complete!`
            : `${caughtCount}-Prey Foraging Dive Complete!`,
        huntSummary: ({ isDeep, minutes, maxDepth, pressureAtm, caughtCount, caughtListText }) =>
          isDeep
            ? `Incredible ~${Math.round(minutes)}-minute dive! Your bull sperm whale braved ${pressureAtm} atmospheres in the Midnight Zone and hunted across multiple depth layers—catching ${caughtCount} distinct prey (${caughtListText}) before surfacing safely!`
            : `Awesome ~${Math.round(minutes)}-minute multi-prey dive! Your bull sperm whale reached ${maxDepth.toLocaleString()} meters, tracked down ${caughtCount} distinct prey (${caughtListText}) with echolocation, and surfaced safely!`,
      },
    },
  },

  seal: {
    id: 'seal',
    depthRangeM: { minDepthM: 0, maxDepthM: 2388 },
    region: 'antarctic',
    location: {
      name: 'South Georgia, Southern Ocean',
      region: 'Southern Ocean',
      lat: -54.3,
      lon: -36.5,
      targetZoom: 2.4,
      whyHere:
        'Sub-Antarctic breeding beaches sit right beside Polar Front deep-water eddies where bull seals forage non-stop for months.',
    },
    hasFastIceCeiling: false,
    hasAuroraSky: false,
    shortLabel: 'Elephant',
    chatLabel: 'Bull Southern Elephant Seal',
    storyNoun: 'bull elephant seal',
    repositionNoun: 'elephant seal',
    brandSubtitle: 'Southern Elephant Seal • Southern Ocean',
    surfaceZoneName: 'Polar Surface',
    stroke: { effort: 'Flipper', limbs: 'hind flippers' },
    interactionLabel: 'Elephant Seal Interaction:',
    senseLabel: { icon: 'whiskers', text: 'Whiskers' },
    modeLabels: {
      typical: 'Typical Hunt (400–1000m)',
      deep: 'Deep Record (1200–2388m)',
      sleep: 'Sleep Spiral (~300m)',
    },
    starterChips: [
      'Why exhale before diving deep?',
      'How sleep upside down underwater?',
      'How low can its pulse slow?',
    ],
    bioCard: {
      emoji: '🦭',
      name: 'Bull Southern Elephant Seal (Mirounga leonina)',
      subtitle: '4.5–5 m • ~3 tons • 2,388 m Record Dive',
      description:
        'The deepest-diving seal on Earth! He exhales before diving so nitrogen stays out of his lungs, packs oxygen into ~20% body-weight blood, restricts peripheral blood flow, and drops his heart rate down to 6–8 bpm!',
      interaction:
        'Hunts 2–4 benthic shelf fish & midwater squids using bumpy hydrodynamic whiskers, and performs dedicated ~30-minute upside-down REM Sleep Spirals around ~300 m!',
    },
    baseScale: 1.06,
    mobileScale: 0.92,
    steeringEnvelope: { baseRx: 88, baseRy: 38 },
    hitTestEnvelope: { rx: 86, ry: 38 },
    hoverHalo: { rx: 84, ry: 36 },
    minSafeCeilingDepth: 4.5,
    bellyClearancePx: 34,
    benthic: {
      halfLen: 65,
      cruiseMargin: 2.1,
      lungeMargin: 0.8,
      idealAbovePrey: 1.4,
      lungePitchDown: 0.14,
    },
    mouthOffsetPx: 76,
    noseOffsetPx: 74,
    surfaceBpm: 100,
    maxHudBpm: 105,
    oxygenBaseRate: 1.05,
    negativeBuoyancyThresholdM: 75,
    exhalesBeforeDive: true,
    breathExhaleCutoffSec: 3.6,
    breachesAtStart: true,
    calmSleepStart: false,
    isDeepBout: (maxDepth) => maxDepth > 1000,
    computeTargetBpm: (depthMeters, opts) => {
      if (opts?.sleeping) return 6;
      if (opts?.chasing) return 14;
      const depthRatio = Math.min(1, Math.max(0, depthMeters) / 600);
      return 100 - depthRatio * 92;
    },
    computeLungVolume: (depthMeters, exhaled = true) => {
      const base = exhaled ? 0.38 : 1.0;
      return Math.max(0.1, base / (1 + Math.max(0, depthMeters) / 48));
    },
    repositionRates: { upMin: 42, upMax: 62, downMin: 36, downMax: 54 },
    kinematics: {
      breachDurationSec: 2.2,
      breathingDurationSec: 4.4,
      calmSleepBreathingDurationSec: 4.4,
      flukingDurationSec: 2.1,
      flukingSwimFreq: 5.2,
      flukingSplashOffsetPx: 52,
      sleepDurationSec: 5.5,
      sleepDepthRange: { min: 260, span: 115 },
      descentRate: { typical: 38, deep: 54, sleep: 36 },
      descentSwimFreq: 2.4,
      repositionSwimFreq: 4.4,
      huntSwimFreq: 7.2,
      ascentRate: { typical: 62, deep: 84, sleep: 38 },
      ascentSwimFreq: 5.8,
      elapsedMinutesRate: { active: 0.62, sleep: 5.2 },
      initialState: {
        depth: 3.5,
        angle: -0.35,
        swimFreq: 5.2,
        lungVolume: 0.9,
        oxygen: 70,
        bpm: 98,
        defaultSonarLabel: 'Eyes & Whiskers',
      },
    },
    oxygenStores: {
      musclePct: 30,
      bloodPct: 65,
      lungPct: 5,
      pillLabel: 'Myoglobin ~30% (Blood 65%)',
    },
    narration: {
      launchCue: 'launch_seal',
      sleepCue: 'sleep_seal',
      returnCue: 'return_seal',
      huntCue: { pelagic: 'hunt_seal_pelagic', benthic: 'hunt_seal_benthic' },
      milestoneCues: {
        120: 'adapt_seal_vaso',
        225: 'adapt_seal_bradycardia',
        1015: 'adapt_seal_record',
      },
    },
    descentMilestones: [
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
    ],
    story: {
      launch: {
        icon: '🦭',
        phase: 'SURFACE PORPOISING • 0M',
        title: 'Meet the Mighty Bull Elephant Seal!',
        text: 'Over 4.5 meters long and 3 tons! Our bull Southern Elephant Seal performs a low surface porpoising arc through the icy Antarctic chop before taking fast breaths to load oxygen into his blood!',
      },
      breathing: {
        icon: '💨',
        phase: 'SURFACE BREATHING & EXHALE • 0M',
        title: 'Charging Super-Blood — Then Exhaling!',
        text: 'His heart beats ~100 bpm as he packs oxygen into his huge blood volume (20% of his weight!) and dark muscles. Right before diving, watch him EXHALE through his snout!',
      },
      firstBreathPopup: 'Loading Blood O₂! 🩸',
      diveStart: {
        icon: '🦭',
        phase: 'FLIPPER PLUNGE • DIVING!',
        title: 'Exhaled & Sinking Into the Deep!',
        text: 'With empty lungs and oxygen locked inside his super-rich blood, our bull elephant seal pitches nose-down and glides straight toward his hunting ground!',
      },
      sleepDiveStart: {
        icon: '🦭',
        phase: 'FLIPPER PLUNGE • DIVING!',
        title: 'Exhaled & Sinking to Drift-Sleep!',
        text: 'With empty lungs, our bull elephant seal glides calmly down toward quiet ~300m drift-sleep waters!',
      },
      sleepMission: {
        badgeTag: 'DRIFT SLEEP DIVE',
        title: (sleepDepth) => `Sleep Spiral (${sleepDepth}m)`,
        preyName: 'Restorative Drift Nap (~30 min)',
        completePreyLabel: 'REM Sleep Spiral',
      },
      sleepStart: {
        popupText: 'Zzz... Drift-Dive Sleep Spiral! 💤',
        popupColor: '#a5f3fc',
        banner: (depthMeters) => ({
          icon: '💤',
          phase: `SLEEP SPIRAL DRIFT DIVE • ${Math.round(depthMeters)}M`,
          title: 'Dedicated 30-Minute Drift Nap — No Hunting!',
          text: 'Unlike hunting dives, elephant seals take dedicated ~30-minute drift-sleep dives around ~300 m! Safely below surface predators, he flips upside down in full-brain REM sleep and spirals downward like a falling leaf (~6 bpm)!',
        }),
      },
      sleepWake: {
        popupText: 'Nap Complete — Swimming Up! 🦭',
        popupColor: '#5bf5c8',
        banner: (depthMeters) => ({
          icon: '🦭',
          phase: `WAKING UP FROM DRIFT SLEEP • ${Math.round(depthMeters)}M`,
          title: 'Restored & Heading Back to the Surface!',
          text: 'After ~30 minutes of deep drift sleep at ~6 bpm, our bull elephant seal flips upright and kicks his rear flippers toward the sea ice for fresh oxygen!',
        }),
      },
      huntStart: (stepNum, total, targetDepth, prey) => {
        const isDeepHunt = targetDepth > 1000;
        return {
          icon: prey.emoji,
          phase: `HUNT ${stepNum}/${total} • ${isDeepHunt ? `RECORD ${targetDepth}M!` : `${targetDepth}M CHASE`}`,
          title: `Whisker Lock #${stepNum}: ${prey.name}!`,
          text: `Feeling the water ripples with his super-sensitive whiskers and spotting faint glows with huge eyes, our elephant seal charges after the ${prey.name}!`,
        };
      },
      catchComplete: (hasMoreStops) =>
        hasMoreStops
          ? 'Gulped down cleanly! Still packed with blood-stored oxygen, our bull elephant seal sets off to track a different prey species before returning for air!'
          : 'Feast complete! Now our negatively buoyant bull elephant seal kicks his twin rear flippers steadily to swim back up toward the Antarctic sea ice!',
      ascentStart: {
        icon: '⬆️',
        phase: 'ASCENDING TO THE SURFACE',
        title: 'Kicking Upward & Re-Warming!',
        text: 'Because elephant seals are slightly heavier than water, he actively kicks his rear flippers upward while warm blood slowly returns to his skin and flippers!',
      },
      ascentLight: {
        icon: '🌤️',
        phase: 'RETURNING TO SUNLIGHT • 150M',
        title: 'Sunlight & Icebergs Ahead!',
        text: 'Pressure drops rapidly, his collapsed lungs safely re-expand, and bright Antarctic turquoise light shines down from the icy surface above!',
      },
      surfacing: ({ isSleepDive, sleepDepth, caughtCount, caughtNames, maxDepthReached }) => ({
        icon: isSleepDive ? '🌈' : '🌈',
        phase: 'BACK AT THE SURFACE • 0M',
        title: 'Ahhhhhhhh! Fresh Antarctic Air!',
        text: isSleepDive
          ? `Our rested bull elephant seal glides quietly back to the surface after a ${sleepDepth}m sleep dive!`
          : `Our agile bull elephant seal returns to the surface for fresh air after catching ${Math.max(1, caughtCount)} prey (${caughtNames}) down to ${maxDepthReached.toLocaleString()} meters!`,
      }),
      complete: {
        sleepTitle: (minutes) => `Restorative Drift Sleep Complete (${Math.round(minutes)} min)`,
        sleepSummary: ({ minutes, sleepDepth, pressureAtm }) =>
          `Peaceful ~${Math.round(minutes)}-minute drift dive! Safe from surface predators at ${sleepDepth} m (${pressureAtm} atm), your bull elephant seal slowed to ~6 bpm, flipped upside down in REM Sleep Spiral, and returned refreshed without hunting!`,
        huntTitle: ({ isDeep, maxDepth, caughtCount }) =>
          isDeep
            ? `LEGENDARY ${maxDepth.toLocaleString()}m Seal Bout Complete!`
            : `${caughtCount}-Prey Foraging Dive Complete!`,
        huntSummary: ({ minutes, maxDepth, pressureAtm, caughtCount, caughtListText }) =>
          `Awesome ~${Math.round(minutes)}-minute multi-prey foraging dive! Your bull Southern Elephant Seal exhaled, reached ${maxDepth.toLocaleString()} meters (${pressureAtm} atm), dropped to ~8 bpm with core-only blood flow, and caught ${caughtCount} different prey (${caughtListText}) before surfacing safely!`,
      },
    },
  },

  weddell: {
    id: 'weddell',
    depthRangeM: { minDepthM: 0, maxDepthM: 723 },
    region: 'antarctic',
    location: {
      name: 'McMurdo Sound, Ross Sea',
      region: 'Antarctica',
      lat: -77.6,
      lon: 166.4,
      targetZoom: 3.1,
      whyHere:
        'Earth’s southernmost navigable ocean sound—locked under thick fast ice where Weddell seals saw permanent breathing holes.',
    },
    hasFastIceCeiling: true,
    hasAuroraSky: false,
    shortLabel: 'Weddell',
    chatLabel: 'Weddell Seal',
    storyNoun: 'Weddell seal',
    repositionNoun: 'Weddell seal',
    brandSubtitle: 'Weddell Seal • Antarctic Fast Ice',
    surfaceZoneName: 'Fast-Ice Breathing Hole',
    stroke: { effort: 'Flipper', limbs: 'hind flippers' },
    interactionLabel: 'Weddell Seal Interaction:',
    senseLabel: { icon: 'sonar', text: 'Acoustics' },
    modeLabels: {
      typical: 'Under-Ice Hunt (120–460m)',
      deep: 'Ice-Shelf Record (500–723m)',
      sleep: 'Breathing-Hole Nap (~6m)',
    },
    starterChips: [
      'Spleen like a scuba tank?',
      'Why saw breathing holes in ice?',
      'What do sci-fi laser trills mean?',
    ],
    bioCard: {
      emoji: '🦭',
      name: 'Weddell Seal (Leptonychotes weddellii)',
      subtitle: '3 m • ~450 kg • 723 m Under-Ice Record',
      description:
        'The southernmost mammal on Earth! Weddell seals live year-round beneath solid Antarctic fast ice, sawing breathing holes open with their upper canine teeth and squeezing their spleen like a sponge to inject fresh oxygen-rich red blood cells mid-dive!',
      interaction:
        'Blows streams of bubbles into icy crevices to flush out Antarctic silverfish and giant toothfish, sings sci-fi laser-beam underwater trills, and takes peaceful float naps right beneath glowing ice breathing holes!',
    },
    baseScale: 0.94,
    steeringEnvelope: { baseRx: 80, baseRy: 34 },
    hitTestEnvelope: { rx: 78, ry: 38 },
    hoverHalo: { rx: 76, ry: 32 },
    minSafeCeilingDepth: 8,
    bellyClearancePx: 30,
    benthic: {
      halfLen: 65,
      cruiseMargin: 2.0,
      lungeMargin: 0.7,
      idealAbovePrey: 1.4,
      lungePitchDown: 0.14,
    },
    mouthOffsetPx: 68,
    noseOffsetPx: 68,
    surfaceBpm: 75,
    maxHudBpm: 80,
    oxygenBaseRate: 0.82,
    negativeBuoyancyThresholdM: 85,
    exhalesBeforeDive: true,
    breathExhaleCutoffSec: 3.4,
    breachesAtStart: false,
    calmSleepStart: true,
    isDeepBout: (maxDepth) => maxDepth >= 500,
    computeTargetBpm: (depthMeters, opts) => {
      if (opts?.sleeping) return 12;
      const depthRatio = Math.min(1, Math.max(0, depthMeters) / 380);
      const base = 75 - depthRatio * 61;
      return opts?.chasing ? Math.min(34, base + 10) : base;
    },
    computeLungVolume: (depthMeters, exhaled = false) => {
      if (!exhaled && depthMeters <= 3) return 1.0;
      const startVol = exhaled ? 0.45 : 0.92;
      const collapseRatio = Math.min(1, Math.max(0, depthMeters) / 110);
      return Math.max(0.12, startVol - collapseRatio * (startVol - 0.12));
    },
    repositionRates: { upMin: 34, upMax: 48, downMin: 28, downMax: 42 },
    kinematics: {
      breachDurationSec: 3.8,
      breathingDurationSec: 4.4,
      calmSleepBreathingDurationSec: 4.4,
      flukingDurationSec: 2.5,
      flukingSwimFreq: 4.6,
      flukingSplashOffsetPx: 75,
      sleepDurationSec: 5.2,
      sleepDepthRange: { min: 4, span: 6 },
      descentRate: { typical: 30, deep: 30, sleep: 4.6 },
      descentSwimFreq: 2.8,
      repositionSwimFreq: 3.4,
      huntSwimFreq: 7.0,
      ascentRate: { typical: 46, deep: 46, sleep: 5.5 },
      ascentSwimFreq: 5.2,
      elapsedMinutesRate: { active: 0.62, sleep: 2.1 },
      initialState: {
        depth: 2.4,
        angle: -0.25,
        swimFreq: 2.2,
        lungVolume: 0.85,
        oxygen: 80,
        bpm: 74,
        defaultSonarLabel: 'Ice Vision',
      },
    },
    oxygenStores: {
      musclePct: 35,
      bloodPct: 60,
      lungPct: 5,
      pillLabel: 'Myoglobin ~35% (Blood 60%)',
    },
    narration: {
      launchCue: 'launch_weddell',
      sleepCue: 'sleep_weddell',
      returnCue: 'return_weddell',
      huntCue: { pelagic: 'hunt_weddell_ice', benthic: 'hunt_weddell_ice' },
      milestoneCues: {
        105: 'adapt_weddell_spleen',
        210: 'adapt_weddell_trill',
      },
    },
    descentMilestones: [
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
    ],
    story: {
      launch: {
        icon: '❄️',
        phase: 'FAST-ICE BREATHING HOLE • 0M',
        title: 'Meet the Under-Ice Weddell Seal!',
        text: 'Living farther south than any other mammal, our Weddell seal saws open this glowing turquoise breathing hole with his upper canine teeth—loading his spleen with oxygen-rich red blood cells before slipping beneath the ice!',
      },
      firstBreathPopup: 'Charging Spleen O₂! 🩸',
      diveStart: {
        icon: '❄️',
        phase: 'BREATHING-HOLE PLUNGE • DIVING!',
        title: 'Slipping Beneath the Antarctic Fast Ice!',
        text: 'Exhaled and spleen charged with red blood cells! Our Weddell seal glides straight down through his glowing ice hole to hunt Antarctic silverfish and toothfish!',
      },
      sleepDiveStart: {
        icon: '❄️',
        phase: 'SETTLING BENEATH THE BREATHING HOLE',
        title: 'Floating Calmly Below the Fast Ice...',
        text: 'Our Weddell seal settles gently beneath his glowing turquoise breathing hole for a peaceful under-ice float nap!',
      },
      sleepMission: {
        badgeTag: 'UNDER-ICE FLOAT NAP',
        title: (sleepDepth) => `Breathing-Hole Nap (${sleepDepth}m)`,
        preyName: 'Under-Ice Rest (~15 min)',
        completePreyLabel: 'Breathing-Hole Nap',
      },
      sleepStart: {
        popupText: 'Zzz... Under-Ice Float Nap! 💤',
        popupColor: '#a5f3fc',
        banner: (depthMeters) => ({
          icon: '💤',
          phase: `BREATHING-HOLE FLOAT NAP • ${Math.round(depthMeters)}M`,
          title: 'Peaceful Rest Beneath the Fast Ice!',
          text: 'Hanging weightlessly just meters beneath the glowing turquoise breathing hole, our Weddell seal slows to ~12 bpm—completely safe from open-ocean killer whales and leopard seals!',
        }),
      },
      sleepWake: {
        popupText: 'Refreshed — Returning to Breathing Hole! ❄️',
        popupColor: '#5bf5c8',
        banner: () => ({
          icon: '❄️',
          phase: 'WAKING UP BENEATH THE ICE',
          title: 'Returning to the Glowing Breathing Hole!',
          text: 'After a peaceful ~15-minute float nap at ~12 bpm right beneath the fast ice, our Weddell seal glides upward into his turquoise breathing hole for fresh Antarctic air!',
        }),
      },
      huntStart: (stepNum, total, targetDepth, prey) => ({
        icon: prey.emoji,
        phase: `UNDER-ICE HUNT ${stepNum}/${total} • ${targetDepth}M`,
        title: `Bubble-Flush Ambush #${stepNum}: ${prey.name}!`,
        text: `Our Weddell seal blows crisp bursts of air bubbles to startle the ${prey.name} into open water, then darts forward with Spleen-Turbo oxygen!`,
      }),
      catchComplete: (hasMoreStops) =>
        hasMoreStops
          ? 'Snapped up cleanly under the fast ice! With spleen-stored red blood cells fueling her dive, our Weddell seal glides onward to hunt another prey species before surfacing!'
          : 'Hunt complete beneath the Antarctic fast ice! Now our Weddell seal arcs smoothly upward toward her frozen breathing hole!',
      ascentStart: {
        icon: '⬆️',
        phase: 'RETURNING TO BREATHING HOLE',
        title: 'Gliding Up Toward the Glowing Ice Hole!',
        text: 'Guided by the glowing turquoise shaft of sunlight pouring through his fast-ice breathing hole, our Weddell seal kicks upward as his spleen relaxes!',
      },
      ascentLight: {
        icon: '🌤️',
        phase: 'RETURNING TO SUNLIGHT • 150M',
        title: 'Turquoise Breathing Hole Ahead!',
        text: 'Pressure drops rapidly, his collapsed lungs re-expand, and the glowing turquoise light of his fast-ice breathing hole guides him home!',
      },
      surfacing: ({ isSleepDive, sleepDepth, caughtCount, caughtNames, maxDepthReached }) => ({
        icon: isSleepDive ? '💨' : '❄️',
        phase: 'BACK AT THE BREATHING HOLE • 0M',
        title: isSleepDive ? 'Refreshed After an Under-Ice Nap!' : 'Ahhhhhhhh! Fresh Antarctic Air!',
        text: isSleepDive
          ? `Our rested Weddell seal glides quietly back to the breathing hole after a ${sleepDepth}m sleep dive!`
          : `Our agile Weddell seal returns to the glowing fast-ice breathing hole for fresh air after catching ${Math.max(1, caughtCount)} prey (${caughtNames}) down to ${maxDepthReached.toLocaleString()} meters!`,
      }),
      complete: {
        sleepTitle: (minutes) => `Under-Ice Float Nap Complete (${Math.round(minutes)} min)`,
        sleepSummary: ({ sleepDepth }) =>
          `Peaceful under-ice rest! Hanging safely beneath his glowing turquoise breathing hole at ${sleepDepth} m, your Weddell seal slowed to ~12 bpm and woke refreshed without hunting!`,
        huntTitle: ({ isDeep, maxDepth, caughtCount }) =>
          isDeep
            ? `LEGENDARY ${maxDepth.toLocaleString()}m Under-Ice Bout Complete!`
            : `${caughtCount}-Prey Under-Ice Foraging Dive Complete!`,
        huntSummary: ({ maxDepth, pressureAtm, caughtCount, caughtListText }) =>
          `Incredible under-ice expedition! Your Weddell seal slipped through the fast-ice breathing hole, fired his Spleen Oxygen Turbo down to ${maxDepth.toLocaleString()} meters (${pressureAtm} atm), flushed out ${caughtCount} distinct prey (${caughtListText}) with bubbles, and returned safely beneath the ice!`,
      },
    },
  },

  narwhal: {
    id: 'narwhal',
    depthRangeM: { minDepthM: 0, maxDepthM: 1800 },
    region: 'arctic',
    location: {
      name: 'Baffin Bay / Lancaster Sound, Nunavut',
      region: 'High Arctic',
      lat: 73.5,
      lon: -76.0,
      targetZoom: 3.0,
      whyHere:
        'Deep Arctic fjord channels funnel narwhal pods under shifting winter pack-ice leads to hunt Greenland halibut.',
    },
    hasFastIceCeiling: true,
    hasAuroraSky: true,
    shortLabel: 'Narwhal',
    chatLabel: 'Arctic Narwhal',
    storyNoun: 'Arctic Narwhal',
    repositionNoun: 'Arctic narwhal',
    brandSubtitle: 'Arctic Narwhal • Baffin Bay Pack Ice',
    surfaceZoneName: 'Arctic Ice Lead',
    stroke: { effort: 'Fluke', limbs: 'flukes' },
    interactionLabel: 'Narwhal Interaction:',
    senseLabel: { icon: 'sonar', text: 'Laser Sonar' },
    modeLabels: {
      typical: 'Arctic Under-Ice (120–920m)',
      deep: 'Baffin Bay Deep (1100–1800m)',
      sleep: 'Half-Brain Nap (~10m)',
    },
    starterChips: [
      'What does a 3 m tusk feel?',
      'How narrow is a 5° sonar beam?',
      'Why no dorsal fin on narwhals?',
    ],
    bioCard: {
      emoji: '🦄',
      name: 'Arctic Narwhal (Monodon monoceros)',
      subtitle: '4.5–5 m + 3 m Tusk • ~1.6 tons • 1,800 m Winter Dive',
      description:
        'The "Unicorn of the Sea" — an Arctic deep-diving toothed whale with no dorsal fin so it can glide smoothly beneath winter pack ice! Its iconic spiraled tusk is an inside-out tooth packed with ~10 million nerve endings that sense water salinity, temperature, and pressure.',
      interaction:
        'Scans pitch-black Baffin Bay trenches with the narrowest (5°) laser-beam sonar on Earth, taps & stuns Arctic cod with its tusk before vacuum-suctioning them whole, and sleeps with one brain hemisphere at a time beneath shifting ice leads!',
    },
    baseScale: 1.0,
    steeringEnvelope: { baseRx: 135, baseRy: 40 },
    hitTestEnvelope: { rx: 120, ry: 48 },
    hoverHalo: { rx: 118, ry: 36 },
    minSafeCeilingDepth: 8,
    bellyClearancePx: 33,
    benthic: {
      halfLen: 95,
      cruiseMargin: 2.4,
      lungeMargin: 0.9,
      idealAbovePrey: 1.4,
      lungePitchDown: 0.14,
    },
    mouthOffsetPx: 145,
    noseOffsetPx: 145,
    surfaceBpm: 60,
    maxHudBpm: 65,
    oxygenBaseRate: 0.78,
    negativeBuoyancyThresholdM: 100,
    exhalesBeforeDive: false,
    breathExhaleCutoffSec: 0,
    breachesAtStart: false,
    calmSleepStart: true,
    isDeepBout: (maxDepth) => maxDepth > 1000,
    computeTargetBpm: (depthMeters, opts) => {
      if (opts?.sleeping) return 14;
      const depthRatio = Math.min(1, Math.max(0, depthMeters) / 1400);
      const base = 60 - depthRatio * 54;
      return opts?.chasing ? Math.min(24, base + 8) : base;
    },
    computeLungVolume: (depthMeters) =>
      Math.max(0.15, 1 / (1 + Math.max(0, depthMeters) / 42)),
    repositionRates: { upMin: 42, upMax: 62, downMin: 36, downMax: 54 },
    kinematics: {
      breachDurationSec: 3.8,
      breathingDurationSec: 5.2,
      calmSleepBreathingDurationSec: 3.4,
      flukingDurationSec: 2.5,
      flukingSwimFreq: 4.6,
      flukingSplashOffsetPx: 75,
      sleepDurationSec: 5.6,
      sleepDepthRange: { min: 6, span: 8 },
      descentRate: { typical: 38, deep: 54, sleep: 4.6 },
      descentSwimFreq: 3.2,
      repositionSwimFreq: 3.4,
      huntSwimFreq: 6.6,
      ascentRate: { typical: 62, deep: 86, sleep: 5.5 },
      ascentSwimFreq: 4.6,
      elapsedMinutesRate: { active: 0.62, sleep: 2.1 },
      initialState: {
        depth: 2.8,
        angle: -0.15,
        swimFreq: 2.2,
        lungVolume: 1.0,
        oxygen: 82,
        bpm: 60,
        defaultSonarLabel: 'Ice Lead Scan',
      },
    },
    oxygenStores: {
      musclePct: 50,
      bloodPct: 41,
      lungPct: 9,
      pillLabel: '~50% O₂ in Muscle',
    },
    narration: {
      launchCue: 'launch_narwhal',
      sleepCue: 'sleep_narwhal',
      returnCue: 'return_narwhal',
      huntCue: { pelagic: 'hunt_narwhal_trench', benthic: 'hunt_narwhal_trench' },
      milestoneCues: {
        160: 'adapt_narwhal_sonar',
        520: 'adapt_narwhal_tusk',
      },
    },
    descentMilestones: [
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
    ],
    story: {
      launch: {
        icon: '🦄',
        phase: 'ARCTIC PACK-ICE LEAD • 0M',
        title: 'Meet the Arctic Narwhal beneath the Northern Lights!',
        text: 'Beneath the emerald Aurora Borealis of Baffin Bay, our dorsal-finless Narwhal breathes through a narrow winter ice lead—his 3-meter sensory tusk sampling the frigid water before a steep deep dive!',
      },
      spoutMidLabel: 'Crisp Arctic Breath! 💨',
      diveStart: {
        icon: '🦄',
        phase: 'ARCTIC PACK-ICE DIVE • DIVING!',
        title: 'Into the Freezing Baffin Bay Deep!',
        text: 'Lungs full and 3-meter sensory tusk leading the way! Our dorsal-finless Narwhal pitches steeply downward beneath the Northern Lights toward deep Arctic trenches!',
      },
      sleepDiveStart: {
        icon: '🦄',
        phase: 'SETTLING BENEATH THE ICE LEAD',
        title: 'Drifting Quietly Under the Arctic Pack Ice...',
        text: 'Our Narwhal slips gently beneath the open Baffin Bay ice lead, preparing to rest one hemisphere of his brain while keeping the other alert for shifting sea ice!',
      },
      sleepMission: {
        badgeTag: 'HALF-BRAIN ICE NAP',
        title: (sleepDepth) => `Half-Brain Rest (${sleepDepth}m)`,
        preyName: 'Unihemispheric Ice-Lead Rest',
        completePreyLabel: 'Half-Brain Sleep',
      },
      sleepStart: {
        popupText: 'Half-Brain Ice-Lead Sleep 🧠💤',
        popupColor: '#a5b4fc',
        banner: (depthMeters) => ({
          icon: '🧠',
          phase: `HALF-BRAIN ICE-LEAD SLEEP • ${Math.round(depthMeters)}M`,
          title: 'One Hemisphere Sleeps While the Other Watches the Ice!',
          text: 'Because Arctic pack ice shifts constantly, our Narwhal drifts gently beneath the ice lead while shutting down one brain hemisphere at a time—swapping sides so he never loses his breathing crack!',
        }),
      },
      sleepWake: {
        popupText: 'Both Hemispheres Awake — Surfacing! 🦄',
        popupColor: '#5bf5c8',
        banner: () => ({
          icon: '🦄',
          phase: 'WAKING UNDER THE ARCTIC ICE LEAD',
          title: 'Returning to the Open Ice Crack!',
          text: 'After resting both halves of his brain in turn while tracking the shifting Arctic pack ice, our Narwhal glides up to the ice lead for fresh polar air!',
        }),
      },
      huntStart: (stepNum, total, targetDepth, prey) => ({
        icon: prey.emoji,
        phase: `ARCTIC HUNT ${stepNum}/${total} • ${targetDepth}M`,
        title: narwhalTuskTapsPrey(prey.id)
          ? `Tusk-Tap Ambush #${stepNum}: ${prey.name}!`
          : `Sonar Ambush #${stepNum}: ${prey.name}!`,
        text: narwhalTuskTapsPrey(prey.id)
          ? `Locking on with his 5° laser-beam sonar, our Narwhal closes in to deliver a quick lateral Tusk-Tap Stun before vacuum-suctioning the ${prey.name} whole!`
          : `Locking on with his 5° laser-beam sonar, our Narwhal closes in and vacuum-suctions the ${prey.name} whole!`,
      }),
      catchComplete: (hasMoreStops) =>
        hasMoreStops
          ? 'Vacuum-gulped whole! Still rich in deep-diving oxygen, our Arctic narwhal sweeps its laser sonar onward for another catch!'
          : 'Arctic feast complete! Now our tusked narwhal turns gracefully upward toward the sunlit pack-ice lead for fresh air!',
      ascentStart: {
        icon: '⬆️',
        phase: 'RETURNING TO ARCTIC ICE LEAD',
        title: 'Gliding Up Toward the Northern Lights!',
        text: 'Scanning ahead with his 5° laser sonar to thread the narrow gap in the Arctic pack ice, our Narwhal glides smoothly upward toward the open ice lead!',
      },
      ascentLight: {
        icon: '🌤️',
        phase: 'RETURNING TO SUNLIGHT • 150M',
        title: 'Arctic Ice Lead Ahead!',
        text: 'Pressure drops rapidly, his collapsed lungs re-expand, and the emerald glow of the Aurora Borealis shines through the open Arctic ice lead above!',
      },
      surfacing: ({ isSleepDive, sleepDepth, caughtCount, caughtNames, maxDepthReached }) => ({
        icon: isSleepDive ? '💨' : '🌌',
        phase: 'BACK AT THE ARCTIC ICE LEAD • 0M',
        title: isSleepDive
          ? 'Refreshed After Half-Brain Ice-Lead Rest!'
          : 'Ahhhhhhhh! Crisp Arctic Air!',
        text: isSleepDive
          ? `Our rested Arctic Narwhal glides quietly back to the Arctic ice lead after a ${sleepDepth}m sleep dive!`
          : `Our agile Arctic Narwhal returns to the open Arctic ice lead for fresh air after catching ${Math.max(1, caughtCount)} prey (${caughtNames}) down to ${maxDepthReached.toLocaleString()} meters!`,
      }),
      complete: {
        sleepTitle: (minutes) => `Half-Brain Ice-Lead Rest Complete (${Math.round(minutes)} min)`,
        sleepSummary: ({ sleepDepth }) =>
          `Peaceful Arctic rest! Drifting gently at ${sleepDepth} m beneath the Baffin Bay ice lead, your Narwhal slept one brain hemisphere at a time while monitoring the shifting winter pack ice!`,
        huntTitle: ({ isDeep, maxDepth, caughtCount }) =>
          isDeep
            ? `LEGENDARY ${maxDepth.toLocaleString()}m Arctic Bout Complete!`
            : `${caughtCount}-Prey Arctic Foraging Dive Complete!`,
        huntSummary: ({ maxDepth, pressureAtm, caughtCount, caughtListText }) =>
          `Extraordinary Arctic winter expedition! Beneath the Northern Lights, your Narwhal dove to ${maxDepth.toLocaleString()} meters (${pressureAtm} atm), scanned pitch-black trenches with 5° laser-beam sonar, stunned ${caughtCount} distinct prey (${caughtListText}) with Tusk-Taps, and surfaced safely through the pack-ice lead!`,
      },
    },
  },

  penguin: {
    id: 'penguin',
    depthRangeM: { minDepthM: 0, maxDepthM: 565 },
    region: 'antarctic',
    location: {
      name: 'Cape Washington, Ross Sea',
      region: 'Antarctica',
      lat: -74.6,
      lon: 165.4,
      targetZoom: 3.0,
      whyHere:
        'A sheltered sea-ice amphitheater beside polynya open-water leads where tens of thousands of Emperor Penguins raise chicks.',
    },
    hasFastIceCeiling: true,
    hasAuroraSky: false,
    shortLabel: 'Penguin',
    chatLabel: 'Emperor Penguin',
    storyNoun: 'Emperor penguin',
    repositionNoun: 'Emperor penguin',
    brandSubtitle: 'Emperor Penguin • Antarctic Fast Ice',
    surfaceZoneName: 'Antarctic Fast-Ice Shelf',
    stroke: { effort: 'Flipper', limbs: 'flippers' },
    interactionLabel: 'Emperor Penguin Interaction:',
    senseLabel: { icon: 'vision', text: 'Vision' },
    modeLabels: {
      typical: 'Under-Ice Hunt (100–260m)',
      deep: 'Twilight Record (480–565m)',
      sleep: 'Ice-Shelf Micro-Naps (0m)',
    },
    starterChips: [
      'Micro-bubbles double speed?',
      'Inhale before diving—why?',
      'Survive down to 12 mmHg O₂?',
    ],
    bioCard: {
      emoji: '🐧',
      name: 'Emperor Penguin (Aptenodytes forsteri)',
      subtitle: '1.15 m • ~35 kg • 565 m Avian Dive Record',
      description:
        'The deepest-diving bird on Earth! Unlike seals that exhale first, Emperor penguins inhale to fill rigid lungs and compressible air sacs (45% of O₂), trap an insulating air-coat inside interlocked feathers, and dive to 565 m (57 atm) for over 25 minutes!',
      interaction:
        'Flies underwater with stiff hydrofoil wings after Antarctic silverfish and krill, then flushes millions of trapped plumage micro-bubbles on ascent to outrun patrolling Leopard seals and rocket +2 m straight onto fast ice!',
    },
    baseScale: 0.96,
    steeringEnvelope: { baseRx: 66, baseRy: 26 },
    hitTestEnvelope: { rx: 66, ry: 34 },
    hoverHalo: { rx: 68, ry: 30 },
    minSafeCeilingDepth: 6,
    bellyClearancePx: 22,
    benthic: {
      halfLen: 56,
      cruiseMargin: 2.0,
      lungeMargin: 0.8,
      idealAbovePrey: 1.3,
      lungePitchDown: 0.14,
    },
    mouthOffsetPx: 66,
    noseOffsetPx: 72,
    surfaceBpm: 92,
    maxHudBpm: 110,
    oxygenBaseRate: 0.9,
    negativeBuoyancyThresholdM: 65,
    exhalesBeforeDive: false,
    breathExhaleCutoffSec: 3.4,
    breachesAtStart: false,
    calmSleepStart: true,
    isDeepBout: (maxDepth) => maxDepth >= 450,
    computeTargetBpm: (depthMeters, opts) => {
      if (opts?.sleeping) return 54;
      const depthRatio = Math.min(1, Math.max(0, depthMeters) / 460);
      const base = 92 - depthRatio * 77;
      return opts?.chasing ? Math.min(36, base + 10) : base;
    },
    computeLungVolume: (depthMeters) => {
      const collapseRatio = Math.min(1, Math.max(0, depthMeters) / 300);
      return Math.max(0.24, 1.0 - collapseRatio * 0.76);
    },
    repositionRates: { upMin: 34, upMax: 46, downMin: 28, downMax: 38 },
    kinematics: {
      breachDurationSec: 3.0,
      breathingDurationSec: 3.4,
      calmSleepBreathingDurationSec: 2.2,
      flukingDurationSec: 2.2,
      flukingSwimFreq: 7.5,
      flukingSplashOffsetPx: 0,
      sleepDurationSec: 8.0,
      sleepDepthRange: { min: 0, span: 0 },
      descentRate: { typical: 28, deep: 36, sleep: 8 },
      descentSwimFreq: 6.4,
      repositionSwimFreq: 7.2,
      huntSwimFreq: 10.2,
      ascentRate: { typical: 34, deep: 40, sleep: 8 },
      ascentSwimFreq: 8.6,
      elapsedMinutesRate: { active: 0.36, sleep: 0.6 },
      initialState: {
        depth: 0,
        angle: 0,
        swimFreq: 2.0,
        lungVolume: 1.0,
        oxygen: 88,
        bpm: 92,
        defaultSonarLabel: 'Corneal Vision',
      },
      calmSleepInitialState: {
        depth: 0,
        angle: 0,
        swimFreq: 1.4,
        oxygen: 96,
      },
    },
    oxygenStores: {
      musclePct: 25,
      bloodPct: 30,
      lungPct: 45,
      pillLabel: 'Air Sacs 45% (Keel 25%)',
    },
    narration: {
      launchCue: 'launch_penguin',
      sleepCue: 'sleep_penguin',
      returnCue: 'return_penguin',
      huntCue: { pelagic: 'hunt_penguin_silverfish', benthic: 'hunt_penguin_deep' },
      milestoneCues: {
        35: 'adapt_penguin_vision',
        110: 'adapt_penguin_airsacs',
        460: 'adapt_penguin_hypoxia',
      },
    },
    descentMilestones: [
      {
        depth: 35,
        phase: 'UNDER THE FAST ICE • 35M',
        icon: '👁️',
        title: 'Flattened-Cornea Underwater Vision!',
        text: 'With no echolocation, our Emperor penguin’s flattened cornea and flexible lens snap light into sharp focus beneath the emerald sea ice!',
      },
      {
        depth: 110,
        phase: 'AVIAN AIR SACS • 110M',
        icon: '🫁',
        title: 'Compressible Air Sacs & Rigid Avian Lungs (45% O₂)!',
        text: 'Under 12 atm, compressible air sacs cushion the pressure while rigid parabronchial lungs feed oxygen—and plumage micro-air stays locked tight for ascent!',
      },
      {
        depth: 260,
        phase: 'CRIMSON FLIGHT KEEL • 260M',
        icon: '❤️',
        title: 'Myoglobin Flight Keel & Dropping Heart Rate!',
        text: 'Massive crimson pectoral flight muscles burn stored myoglobin (25% O₂) while heart rate drops sharply to conserve oxygen!',
      },
      {
        depth: 460,
        phase: 'TWILIGHT RECORD • 460M+',
        icon: '🫧',
        title: '15 bpm Bradycardia & 12 mmHg Hypoxia Tolerance!',
        text: 'Approaching 565 m (57 atm), ultra-high-affinity hemoglobin pulls oxygen down to ~12 mmHg—an avian dive record!',
      },
    ],
    story: {
      launch: {
        icon: '🐧',
        phase: 'ANTARCTIC FAST-ICE SHELF • 0M',
        title: 'Meet the Emperor Penguin — Micro-Bubble Torpedo!',
        text: 'Standing poised on the fast-ice snow shelf beside the glowing opening, our Emperor penguin inhales into rigid lungs and air sacs (45% O₂) and seals a compressed air-coat in its feathers!',
      },
      calmSleepLaunch: {
        icon: '🐧',
        phase: 'ANTARCTIC FAST-ICE SHELF • 0M',
        title: 'Settling on the Snow Shelf for Micro-Naps!',
        text: 'Emperor penguins never sleep underwater! Our penguin settles atop the glowing snow shelf while a Leopard seal patrols quietly beneath the emerald ice.',
      },
      firstBreathPopup: 'Air Sacs 45% O₂! 🫁',
      diveStart: {
        icon: '🐧',
        phase: 'ICE-SHELF PLUNGE • DIVING!',
        title: 'Head-First Plunge Into the Emerald Opening!',
        text: 'Plumage air-coat sealed tight! Our Emperor penguin arcs off the snow shelf into the glowing turquoise water, flying downward on stiff hydrofoil wings!',
      },
      sleepDiveStart: {
        icon: '💤',
        phase: 'SNOW SHELF REST • 0M',
        title: 'Starting 4-Second Ice-Shelf Micro-Naps!',
        text: 'Resting safely on the fast-ice shelf beside the glowing opening, our Emperor penguin slips into rapid 4-second avian microsleeps!',
      },
      sleepMission: {
        badgeTag: 'ICE-SHELF MICRO-NAPS',
        title: () => 'Ice-Shelf Micro-Naps (0m)',
        preyName: '4s Shelf Micro-Naps',
        completePreyLabel: 'Ice-Shelf Micro-Naps',
      },
      sleepStart: {
        popupText: '4s Microsleep! 💤',
        popupColor: '#fde68a',
        banner: () => ({
          icon: '💤',
          phase: 'ICE-SHELF MICRO-NAPS • 0M',
          title: '4-Second Microsleeps While Watching the Ice Edge!',
          text: 'Real Emperor penguins take thousands of 4-second micro-naps a day—shutting their eyes briefly (z z z) and blinking open to check the Leopard seal patrolling below!',
        }),
      },
      sleepWake: {
        popupText: 'Wide Awake on the Shelf! 🐧',
        popupColor: '#5bf5c8',
        banner: () => ({
          icon: '🐧',
          phase: 'RESTED ON THE SNOW SHELF • 0M',
          title: 'Alert & Ready for the Next Plunge!',
          text: 'After rhythmic 4-second microsleeps atop the Antarctic fast ice, our Emperor penguin shakes off snow and stands ready beside the glowing ice opening!',
        }),
      },
      huntStart: (stepNum, total, targetDepth, prey) => ({
        icon: prey.emoji,
        phase: `UNDER-ICE FLIGHT ${stepNum}/${total} • ${targetDepth}M`,
        title: `Wing-Torpedo Chase #${stepNum}: ${prey.name}!`,
        text: `Tracking ${prey.name} with flattened-cornea underwater vision, our Emperor penguin banks cleanly at ${targetDepth} m on stiff hydrofoil wings!`,
      }),
      catchComplete: (hasMoreStops) =>
        hasMoreStops
          ? 'Snapped up mid-flight! With 45% air-sac oxygen still strong, our Emperor penguin banks cleanly toward the next school!'
          : 'Prey secured beneath the fast ice! Now our Emperor penguin climbs back toward the glowing turquoise opening—keeping watch for ice-edge predators!',
      ascentStart: {
        icon: '⬆️',
        phase: 'CLIMBING TOWARD THE ICE OPENING',
        title: 'Climbing Back Toward the Turquoise Ice Hole!',
        text: 'Kicking upward with stiff hydrofoil wings toward the sunlit opening, our Emperor penguin keeps its plumage air-coat ready for an emergency turbo burst!',
      },
      ascentLight: {
        icon: '🌤️',
        phase: 'APPROACHING FAST ICE • 100M',
        title: 'Emerald Ice Ceiling Glowing Ahead!',
        text: 'Air sacs re-expand as pressure drops—and the bright turquoise opening in the fast ice shines straight ahead!',
      },
      surfacing: ({ isSleepDive, caughtCount, caughtNames, maxDepthReached }) => ({
        icon: isSleepDive ? '💤' : '🚀',
        phase: isSleepDive ? 'FAST-ICE SHELF • 0M' : 'BALLISTIC +2M LAUNCH • 0M',
        title: isSleepDive
          ? 'Refreshed After 4-Second Ice-Shelf Micro-Naps!'
          : 'Rocket +2 m Launch & Belly-Toboggan Landing!',
        text: isSleepDive
          ? 'Rested and alert on the glowing snow shelf after watching the patrolling Leopard seal beneath the fast ice!'
          : `Flushing millions of micro-bubbles to outpace the Leopard seal, our Emperor penguin rocketed +2 m onto the snow shelf and belly-slid upright after catching ${Math.max(1, caughtCount)} prey (${caughtNames}) down to ${maxDepthReached.toLocaleString()} m!`,
      }),
      complete: {
        sleepTitle: (minutes) => `Ice-Shelf Micro-Naps Complete (${Math.round(minutes)} min)`,
        sleepSummary: () =>
          'Authentic avian rest! Rather than sleeping underwater, your Emperor penguin cycled through 4-second microsleeps right atop the fast-ice snow shelf while a Leopard seal patrolled beneath the ice!',
        huntTitle: ({ isDeep, maxDepth, caughtCount }) =>
          isDeep
            ? `LEGENDARY ${maxDepth.toLocaleString()}m Avian Dive Record!`
            : `${caughtCount}-Prey Under-Ice Penguin Hunt Complete!`,
        huntSummary: ({ maxDepth, pressureAtm, caughtCount, caughtListText }) =>
          `Unforgettable polar flight! Your Emperor penguin plunged off the snow shelf, hunted ${caughtCount} prey (${caughtListText}) down to ${maxDepth.toLocaleString()} m (${pressureAtm} atm) on 45% air-sac oxygen, flushed micro-bubbles at 45 m to outrun an ambushing Leopard seal, and rocketed +2 m into a triumphant belly-slide!`,
      },
    },
  },

  leatherback: {
    id: 'leatherback',
    depthRangeM: { minDepthM: 0, maxDepthM: 1200 },
    region: 'north_atlantic',
    location: {
      name: 'Off Nova Scotia',
      region: 'Northwest Atlantic',
      lat: 43.5,
      lon: -64.5,
      targetZoom: 2.6,
      whyHere:
        'Cool continental shelf waters (< 200 m) where leatherbacks migrate thousands of kilometres from tropical nesting beaches to feed on lion’s mane and moon jellyfish.',
    },
    hasFastIceCeiling: false,
    hasAuroraSky: false,
    shortLabel: 'Leatherback',
    chatLabel: 'Leatherback Turtle',
    storyNoun: 'Leatherback turtle',
    repositionNoun: 'Leatherback turtle',
    brandSubtitle: 'Leatherback Sea Turtle • Nova Scotia Shelf',
    surfaceZoneName: 'Nova Scotia Shelf',
    stroke: { effort: 'Flipper', limbs: 'front flippers' },
    interactionLabel: 'Leatherback Interaction:',
    senseLabel: { icon: 'vision', text: 'Sight' },
    heartRateMode: 'trend',
    locomotionLabel: 'Wing-Flight',
    computeWaterTemp: (depthMeters) => {
      // C15 hedged summer Nova Scotia shelf profile: warm surface layer (~18°C, ~30–40 m) over cold intermediate layer (≤ ~4°C).
      const d = Math.max(0, depthMeters);
      if (d <= 25) return Number((18.0 - (d / 25) * 3.0).toFixed(1));
      if (d <= 55) {
        const t = (d - 25) / 30;
        const smooth = t * t * (3 - 2 * t);
        return Number((15.0 - smooth * 11.4).toFixed(1));
      }
      return Number(Math.max(3.4, 3.6 - Math.min(1, (d - 55) / 1000) * 0.2).toFixed(1));
    },
    modeLabels: {
      typical: 'Nova Scotia Shelf (~10–100m)',
      deep: 'Open Atlantic • Migration (600–1,200m)',
      sleep: 'Calm Pelagic Rest (15–35m)',
    },
    starterChips: [
      'Why eat food mostly of water?',
      'How stay warm in cold water?',
      'What do the throat spikes do?',
    ],
    bioCard: {
      emoji: '🐢',
      name: 'Leatherback Sea Turtle (Dermochelys coriacea)',
      subtitle: '~2 m • ~600 kg • 1,280 m Reptile Dive Record',
      description:
        'The largest sea turtle on Earth! A giant body, thick fat, and nonstop swimming keep its core up to 18°C warmer than cold Nova Scotia water, while blood-vessel bundles in the flipper bases hand heat back to the body instead of losing it. Scientists think a pink “skylight” spot on its head may help it sense the seasons.',
      interaction:
        'Swims thousands of kilometres from tropical nesting beaches for jellyfish—gripping slippery prey with backward-pointing throat spikes while seawater squirts back out. Near tropical nesting beaches, its heart slows from about 25 to 17 beats a minute on dives.',
    },
    baseScale: 1.55,
    mobileScale: 1.15,
    steeringEnvelope: { baseRx: 120, baseRy: 46 },
    hitTestEnvelope: { rx: 80, ry: 36 },
    hoverHalo: { rx: 82, ry: 34 },
    minSafeCeilingDepth: 8,
    bellyClearancePx: 34,
    benthic: {
      halfLen: 105,
      cruiseMargin: 2.2,
      lungeMargin: 0.9,
      idealAbovePrey: 1.4,
      lungePitchDown: 0.12,
    },
    mouthOffsetPx: 102,
    noseOffsetPx: 112,
    surfaceBpm: 25,
    maxHudBpm: 30,
    oxygenBaseRate: 0.52,
    negativeBuoyancyThresholdM: 45,
    exhalesBeforeDive: false,
    breathExhaleCutoffSec: 6.0,
    breachesAtStart: false,
    calmSleepStart: true,
    isDeepBout: (maxDepth) => maxDepth >= 500,
    computeTargetBpm: (depthMeters, opts) => {
      if (opts?.sleeping) return 17;
      const depthRatio = Math.min(1, Math.max(0, depthMeters) / 120);
      const base = 25 - depthRatio * 8;
      return opts?.chasing ? Math.min(24, base + 3) : base;
    },
    computeLungVolume: (depthMeters) => {
      // Boyle's law compression P0 / P with residual airway/trachea floor
      const atm = 1 + Math.max(0, depthMeters) / 10;
      return Math.max(0.08, 1 / atm);
    },
    repositionRates: { upMin: 22, upMax: 30, downMin: 20, downMax: 28 },
    kinematics: {
      breachDurationSec: 0,
      breathingDurationSec: 9.0,
      calmSleepBreathingDurationSec: 6.0,
      flukingDurationSec: 4.0,
      flukingSwimFreq: 2.2,
      flukingSplashOffsetPx: 0,
      sleepDurationSec: 20.0,
      sleepDepthRange: { min: 24, span: 10 },
      descentRate: { typical: 1.0, deep: 22.0, sleep: 0.75 },
      descentSwimFreq: 2.6,
      repositionSwimFreq: 2.8,
      huntSwimFreq: 3.4,
      ascentRate: { typical: 2.5, deep: 34.0, sleep: 1.2 },
      ascentSwimFreq: 3.0,
      elapsedMinutesRate: { active: 0.42, sleep: 0.5 },
      initialState: {
        depth: 0,
        angle: 0,
        swimFreq: 1.4,
        lungVolume: 1.0,
        oxygen: 92,
        bpm: 25,
        defaultSonarLabel: 'Sight',
      },
      calmSleepInitialState: {
        depth: 0,
        angle: 0,
        swimFreq: 0.9,
        oxygen: 96,
      },
    },
    oxygenStores: {
      musclePct: 32,
      bloodPct: 48,
      lungPct: 20,
      pillLabel: 'Blood 48% • Muscle 32%',
    },
    narration: {
      launchCue: 'launch_leatherback',
      sleepCue: 'sleep_leatherback',
      returnCue: 'return_leatherback',
      huntCue: { pelagic: 'hunt_leatherback_pelagic', benthic: 'hunt_leatherback_pelagic' },
      milestoneCues: {
        10: 'adapt_leatherback_warmth',
        35: 'adapt_leatherback_shell',
        400: 'adapt_leatherback_deep',
      },
    },
    descentMilestones: [
      {
        depth: 10,
        phase: 'GIGANTOTHERMY • 10M',
        icon: '🔥',
        title: 'Core Up to +18°C Warmer Than the Sea',
        text: 'A giant body, thick fat, and nonstop swimming keep its core up to 18°C warmer than cold Nova Scotia water, while flipper-base heat exchangers recycle warmth.',
      },
      {
        depth: 35,
        phase: 'PRESSURE FLEX • 35M',
        icon: '🛡️',
        title: '7-Ridge Leathery Shell & Folding Windpipe',
        text: 'With no rigid scutes, its leathery dermal carapace flexes under pressure, and its cartilaginous windpipe folds flat instead of being crushed.',
      },
      {
        depth: 60,
        phase: 'SHELF FORAGING • 60M',
        icon: '🎐',
        title: 'Nova Scotia Shelf Foraging Band',
        text: 'On the Nova Scotia shelf (< 200 m), foraging dives are usually shallower than ~50 m, sweeping daylight waters for Lion’s mane and Moon jellyfish.',
      },
      {
        depth: 400,
        phase: 'OPEN ATLANTIC • 400M+',
        icon: '🌊',
        title: 'On Migration: Rare Deep Plunge (Record 1,280 m)',
        text: 'Dives past 300 m happen mostly during ocean crossings—one tracked leatherback reached 1,280 m, perhaps chasing jellies that sink deep by day.',
      },
    ],
    story: {
      launch: {
        icon: '🐢',
        phase: 'NOVA SCOTIA SHELF • 0M',
        title: 'A Long Way for Lunch',
        text: 'Off Nova Scotia, a leatherback surfaces for air after migrating thousands of kilometres from tropical nesting beaches—all for one food: jellyfish.',
      },
      calmSleepLaunch: {
        icon: '🐢',
        phase: 'NOVA SCOTIA SHELF • 0M',
        title: 'Settling Into Calm Pelagic Rest',
        text: 'Open-ocean leatherbacks rarely stop swimming for long. Our turtle takes a quiet breath before drifting gently in shallow shelf water.',
      },
      firstBreathPopup: 'Airway Clear • Diving',
      diveStart: {
        icon: '🐢',
        phase: 'WING-FLIGHT DESCENT • DIVING',
        title: 'Sweeping Figure-8 Wing-Flight Into Cold Shelf Water',
        text: 'Broad front flippers wider than its shell drive smooth figure-8 strokes downward into the cool green-blue Nova Scotia shelf.',
      },
      sleepDiveStart: {
        icon: '🌊',
        phase: 'SHALLOW PELAGIC DRIFT • DESCENDING',
        title: 'Easing Down to Shallow Neutral Drift',
        text: 'Gliding down to 15–35 m where buoyancy settles calmly, our leatherback slows its strokes into a quiet pelagic rest.',
      },
      sleepMission: {
        badgeTag: 'RESTING DRIFT',
        title: (sleepDepth) => `Calm Pelagic Rest (${sleepDepth}m)`,
        preyName: 'Calm Pelagic Drift',
        completePreyLabel: 'Calm Pelagic Rest',
      },
      sleepStart: {
        popupText: 'Resting drift',
        popupColor: '#a5f3fc',
        banner: (depthMeters) => ({
          icon: '🌊',
          phase: `CALM PELAGIC REST • ${Math.round(depthMeters)}M`,
          title: 'Resting Drift in Shallow Water',
          text: 'Leatherbacks rarely stop swimming for long. When they do rest, scientists think they drift quietly in shallow water near neutral buoyancy.',
        }),
      },
      sleepWake: {
        popupText: 'Resuming wing-flight',
        popupColor: '#5bf5c8',
        banner: () => ({
          icon: '🐢',
          phase: 'DRIFT COMPLETE • RISING TO SURFACE',
          title: 'Slow Flipper Beats Back Toward Air',
          text: 'After a calm shallow drift, our leatherback resumes steady figure-8 wing strokes back to the Nova Scotia surface.',
        }),
      },
      huntStart: (stepNum, total, targetDepth, prey) => ({
        icon: prey.emoji,
        phase: `THE SPIKY THROAT ${stepNum}/${total} • ${targetDepth}M`,
        title: `Closing on ${prey.name}`,
        text: `Spotted by sight at ${targetDepth} m—our leatherback opens its mouth and locks onto ${prey.name} with backward-pointing throat spikes while seawater squirts back out.`,
      }),
      catchComplete: (hasMoreStops) =>
        hasMoreStops
          ? 'Spiky throat locks it! Seawater squirts back out while the stomach barely fills—hundreds more to go today!'
          : 'Swallowed whole! With each jelly mostly water, our leatherback turns back toward the next meal on its way to air.',
      ascentStart: {
        icon: '⬆️',
        phase: 'HUNDREDS MORE TO GO • ASCENDING',
        title: 'Stomach Barely Filling — Rising for Air',
        text: 'Jellyfish are mostly water, so one barely counts. Scientists estimate a leatherback off Nova Scotia may eat around 200 in a day.',
      },
      ascentLight: {
        icon: '🌤️',
        phase: 'WARM SURFACE LAYER • 30M',
        title: 'Sunlit Shelf Waters Above',
        text: 'Passing back through the ~30–40 m thermocline into sunlit Nova Scotia surface water, its windpipe and lungs re-expand smoothly.',
      },
      surfacing: ({ isSleepDive, sleepDepth, caughtCount, caughtNames, maxDepthReached }) => ({
        icon: isSleepDive ? '🌊' : '🐢',
        phase: 'BACK AT THE SURFACE • 0M',
        title: isSleepDive ? 'Rested After Calm Pelagic Drift' : 'Back at the Surface — Hundreds More to Go',
        text: isSleepDive
          ? `After a quiet pelagic drift at ${sleepDepth} m, our leatherback surfaces gently off Nova Scotia.`
          : `Surfacing off Nova Scotia after swallowing ${Math.max(1, caughtCount)} prey (${caughtNames}) down to ${maxDepthReached.toLocaleString()} m—just a fraction of ~200 jellies a day!`,
      }),
      complete: {
        sleepTitle: (minutes) => `Calm Pelagic Rest Complete (~${Math.round(minutes)} min)`,
        sleepSummary: ({ minutes, sleepDepth }) =>
          `Quiet shallow drift! Your leatherback settled at ${sleepDepth} m for ~${Math.round(minutes)} minutes of calm pelagic rest before resuming figure-8 wing-flight back to the surface.`,
        huntTitle: ({ isDeep, maxDepth, caughtCount }) =>
          isDeep
            ? `Open Atlantic Migration Plunge (${maxDepth.toLocaleString()} m)`
            : `${caughtCount} Jellies Down — Hundreds More to Go!`,
        huntSummary: ({ isDeep, minutes, maxDepth, pressureAtm, caughtCount, caughtListText }) =>
          isDeep
            ? `Rare migration plunge! On an open-Atlantic crossing, your leatherback dove to ${maxDepth.toLocaleString()} m (${pressureAtm} atm) for ~${Math.round(minutes)} minutes and swallowed ${caughtCount} prey (${caughtListText})—chasing jellies that sink deep by day.`
            : `The Jelly Paradox in action! Off Nova Scotia, your leatherback stayed up to +18°C warmer than the sea, dove to ${maxDepth.toLocaleString()} m (${pressureAtm} atm), and gripped ${caughtCount} prey (${caughtListText}) with its spiky throat ratchet. Scientists estimate ~200 jellies a day—one summer here may power most of its year!`,
      },
    },
  },

  beaked_whale: {
    id: 'beaked_whale',
    depthRangeM: { minDepthM: 0, maxDepthM: 2992 },
    region: 'north_atlantic',
    location: {
      name: 'Cape Hatteras Slope',
      region: 'Northwest Atlantic',
      lat: 35.4,
      lon: -74.8,
      targetZoom: 2.6,
      whyHere:
        'Steep continental slope waters off Cape Hatteras where Cuvier’s beaked whales routinely dive ~1,456 m (and set the 222-minute mammalian breath-hold record) to hunt deep-sea squid.',
    },
    hasFastIceCeiling: false,
    hasAuroraSky: false,
    shortLabel: 'Beaked Whale',
    chatLabel: 'Cuvier’s Beaked Whale',
    storyNoun: 'Cuvier’s beaked whale',
    repositionNoun: 'Cuvier’s beaked whale',
    brandSubtitle: 'Cuvier’s Beaked Whale • Cape Hatteras Slope',
    surfaceZoneName: 'Cape Hatteras Slope',
    stroke: { effort: 'Fluke', limbs: 'flukes' },
    interactionLabel: 'Beaked Whale Interaction:',
    senseLabel: { icon: 'sonar', text: 'Echolocation' },
    heartRateMode: 'trend',
    locomotionLabel: 'Fluking',
    computeWaterTemp: (depthMeters) => {
      // Cape Hatteras continental slope profile: warm Gulf Stream edge surface (~22°C) cooling to ~2.8°C at 3,000 m.
      const d = Math.max(0, depthMeters);
      if (d <= 200) return Number((22.0 - (d / 200) * 10.0).toFixed(1));
      if (d <= 1000) return Number((12.0 - ((d - 200) / 800) * 7.5).toFixed(1));
      return Number(Math.max(2.6, 4.5 - Math.min(1, (d - 1000) / 2000) * 1.9).toFixed(1));
    },
    modeLabels: {
      typical: 'Cape Hatteras • Typical (~1,456m)',
      deep: 'Extreme Plunge • Record (2,992m)',
      sleep: 'Shallow Recovery & Night Rest (50–280m)',
    },
    starterChips: [
      'Stay silent until ~475 m?',
      'Piston-tongue suction how?',
      'How deep and long can it dive?',
    ],
    bioCard: {
      emoji: '🐋',
      name: 'Cuvier’s Beaked Whale (Ziphius cavirostris)',
      subtitle: '~6 m • 2,992 m Depth & 222 min Breath-Hold Records',
      description:
        'The deepest- and longest-diving mammal on Earth! Off Southern California a tagged whale reached 2,992 m (~300 atm), and off Cape Hatteras another held its breath for 222 minutes (3 h 42 min). It tucks its small flippers into recessed flank pockets and descends in vocal silence to evade killer whales.',
      interaction:
        'Functionally toothless, it flares V-shaped throat grooves and retracts its muscular tongue like a piston to vacuum deep-sea squid and fish whole—then stops clicking early and glides up a shallow diagonal path.',
    },
    baseScale: 1.38,
    mobileScale: 1.08,
    steeringEnvelope: { baseRx: 126, baseRy: 44 },
    hitTestEnvelope: { rx: 86, ry: 34 },
    hoverHalo: { rx: 88, ry: 32 },
    minSafeCeilingDepth: 10,
    bellyClearancePx: 34,
    benthic: {
      halfLen: 112,
      cruiseMargin: 2.2,
      lungeMargin: 0.9,
      idealAbovePrey: 1.4,
      lungePitchDown: 0.14,
    },
    mouthOffsetPx: 106,
    noseOffsetPx: 118,
    surfaceBpm: 58,
    maxHudBpm: 65,
    oxygenBaseRate: 0.34,
    negativeBuoyancyThresholdM: 75,
    exhalesBeforeDive: false,
    breathExhaleCutoffSec: 6.0,
    breachesAtStart: false,
    calmSleepStart: true,
    isDeepBout: (maxDepth) => maxDepth >= 2000,
    computeTargetBpm: (depthMeters, opts) => {
      if (opts?.sleeping) return 28;
      const depthRatio = Math.min(1, Math.max(0, depthMeters) / 600);
      const base = 58 - depthRatio * 42;
      return opts?.chasing ? Math.min(40, base + 6) : base;
    },
    computeLungVolume: (depthMeters) => {
      // Progressive alveolar collapse below ~50–100 m (C8)
      const atm = 1 + Math.max(0, depthMeters) / 10;
      return Math.max(0.03, 1 / atm);
    },
    repositionRates: { upMin: 34, upMax: 48, downMin: 34, downMax: 48 },
    kinematics: {
      breachDurationSec: 0,
      breathingDurationSec: 12.0,
      calmSleepBreathingDurationSec: 7.0,
      flukingDurationSec: 4.5,
      flukingSwimFreq: 2.1,
      flukingSplashOffsetPx: 0,
      sleepDurationSec: 23.0,
      sleepDepthRange: { min: 140, span: 140 },
      descentRate: { typical: 32.0, deep: 55.0, sleep: 10.0 },
      descentSwimFreq: 1.8,
      repositionSwimFreq: 2.0,
      huntSwimFreq: 2.2,
      ascentRate: { typical: 58.0, deep: 110.0, sleep: 14.0 },
      ascentSwimFreq: 1.5,
      elapsedMinutesRate: { active: 1.35, sleep: 0.65 },
      initialState: {
        depth: 0,
        angle: 0,
        swimFreq: 1.2,
        lungVolume: 1.0,
        oxygen: 94,
        bpm: 58,
        defaultSonarLabel: 'Radio Silence',
      },
      calmSleepInitialState: {
        depth: 0,
        angle: 0,
        swimFreq: 0.9,
        oxygen: 96,
      },
    },
    oxygenStores: {
      musclePct: 48,
      bloodPct: 42,
      lungPct: 10,
      pillLabel: 'Myoglobin-Rich O₂ Store',
    },
    narration: {
      launchCue: 'launch_beaked_whale',
      sleepCue: 'sleep_beaked_whale',
      returnCue: 'return_beaked_whale',
      huntCue: { pelagic: 'hunt_beaked_pelagic', benthic: 'hunt_beaked_pelagic' },
      milestoneCues: {
        100: 'adapt_beaked_lungs',
        475: 'adapt_beaked_sonar',
        1800: 'adapt_beaked_deep',
      },
    },
    descentMilestones: [
      {
        depth: 100,
        phase: 'LUNG COLLAPSE • 100M',
        icon: '🫁',
        title: 'Progressive Alveolar Collapse & Myoglobin',
        text: 'Progressive lung collapse below ~50–100 m sharply limits further nitrogen uptake at depth, while myoglobin-packed muscles hold extra oxygen.',
      },
      {
        depth: 475,
        phase: 'SONAR GATE • ~475M',
        icon: '🔊',
        title: 'Radio Silence Ends — Echolocation ON',
        text: 'Past ~450–525 m, Cuvier’s beaked whale switches on focused cyan echolocation clicks to scan the twilight for deep-sea squid.',
      },
      {
        depth: 1456,
        phase: 'CAPE HATTERAS MEDIAN • 1,456M',
        icon: '🦑',
        title: 'Routine Deep Foraging Band',
        text: 'Typical deep foraging dives off Cape Hatteras average ~1,456 m and ~59 minutes—descending silently, hunting squid, and climbing diagonally.',
      },
      {
        depth: 1800,
        phase: 'EXTREME PLUNGE • 2,992M RECORD',
        icon: '🌊',
        title: '2,992 m (~300 atm) & 222-Min Records',
        text: 'A tagged whale off Southern California reached 2,992 m (~300 atm), and another off Cape Hatteras held its breath for 222 minutes (3 h 42 min).',
      },
    ],
    story: {
      launch: {
        icon: '🐋',
        phase: 'CAPE HATTERAS SLOPE • 0M',
        title: 'Brief Breath at the Slope',
        text: 'Off Cape Hatteras, a Cuvier’s beaked whale takes a brief breath, tucks its small flippers into recessed flank pockets, and pitches down steeply.',
      },
      calmSleepLaunch: {
        icon: '🐋',
        phase: 'CAPE HATTERAS SLOPE • 0M',
        title: 'Shallow Recovery & Night Rest',
        text: 'Between deep plunges, Cuvier’s beaked whales perform silent shallow dives whose exact role is still debated—and spend more time resting near the surface at night.',
      },
      firstBreathPopup: 'Flippers tucked!',
      diveStart: {
        icon: '🔇',
        phase: 'RADIO SILENCE • DESCENDING',
        title: 'Vanishing Downward in Total Silence',
        text: 'Above ~450–525 m, it emits zero echolocation clicks—staying acoustically invisible to killer whales listening near the surface.',
      },
      sleepDiveStart: {
        icon: '🌙',
        phase: 'SHALLOW RECOVERY • DESCENDING',
        title: 'Silent Shallow Recovery Dive',
        text: 'Gliding silently on a shallow recovery dive (median ~280 m; range ~50–800 m)—no echolocation clicks, minimal fluke effort.',
      },
      sleepMission: {
        badgeTag: 'SHALLOW RECOVERY',
        title: (sleepDepth) => `Shallow Recovery Dive (${sleepDepth}m)`,
        preyName: 'Silent Shallow Recovery',
        completePreyLabel: 'Shallow Recovery & Night Rest',
      },
      sleepStart: {
        popupText: 'Shallow recovery dive',
        popupColor: '#a5f3fc',
        banner: (depthMeters) => ({
          icon: '🌙',
          phase: `SHALLOW RECOVERY • ${Math.round(depthMeters)}M`,
          title: 'Silent Shallow Recovery & Night Rest',
          text: 'Between deep dives, whales perform silent shallow dives (50–800 m, median ~280 m) whose exact role remains debated, and rest more near the surface at night.',
        }),
      },
      sleepWake: {
        popupText: 'Silent ascent',
        popupColor: '#5bf5c8',
        banner: () => ({
          icon: '🐋',
          phase: 'RECOVERY COMPLETE • RISING',
          title: 'Rising Quietly Toward the Slope Surface',
          text: 'Maintaining vocal silence, the whale glides gently back toward the Cape Hatteras surface.',
        }),
      },
      huntStart: (stepNum, total, targetDepth, prey) => ({
        icon: prey.emoji,
        phase: `PISTON-TONGUE VACUUM ${stepNum}/${total} • ${targetDepth}M`,
        title: `Locking Onto ${prey.name}`,
        text: `Sonar pinpoints ${prey.name} at ${targetDepth.toLocaleString()} m—jaw drops, V-throat grooves flare, and the muscular tongue retracts like a piston to vacuum it whole.`,
      }),
      catchComplete: (hasMoreStops) =>
        hasMoreStops
          ? 'Vacuumed whole! V-throat grooves snap back as the whale scans for the next deep-sea target.'
          : 'Suction capture complete! Turning upward for a silent diagonal ascent.',
      ascentStart: {
        icon: '⬆️',
        phase: 'THE SILENT DIAGONAL GHOST • ASCENDING',
        title: 'Clicks Cut Off Early (~760 m) — Diagonal Glide',
        text: 'Stopping echolocation early on ascent and gliding up along a shallow diagonal path surfaces it ~1 km away—hiding from killer whales.',
      },
      ascentLight: {
        icon: '🌤️',
        phase: 'TWILIGHT TO SURFACE • ~200M',
        title: 'Silent Glide Through the Upper Column',
        text: 'Still in radio silence, its collapsed lungs re-expand smoothly as it approaches the sunlit Cape Hatteras slope.',
      },
      surfacing: ({ isSleepDive, sleepDepth, caughtCount, caughtNames, maxDepthReached }) => ({
        icon: isSleepDive ? '🌙' : '🐋',
        phase: 'BACK AT THE SURFACE • 0M',
        title: isSleepDive ? 'Rested After Silent Shallow Recovery' : 'Surfaced ~1 km From the Dive Column',
        text: isSleepDive
          ? `After a silent shallow recovery dive to ${sleepDepth} m, our Cuvier’s beaked whale surfaces quietly off Cape Hatteras.`
          : `Surfaced in stealth after suction-capturing ${Math.max(1, caughtCount)} prey (${caughtNames}) down to ${maxDepthReached.toLocaleString()} m!`,
      }),
      complete: {
        sleepTitle: (minutes) => `Shallow Recovery Complete (~${Math.round(minutes)} min)`,
        sleepSummary: ({ minutes, sleepDepth }) =>
          `Silent shallow recovery! Your Cuvier’s beaked whale glided quietly to ${sleepDepth} m for ~${Math.round(minutes)} minutes before surfacing off Cape Hatteras.`,
        huntTitle: ({ isDeep, maxDepth, caughtCount }) =>
          isDeep
            ? `Extreme 300-atm Plunge (${maxDepth.toLocaleString()} m)!`
            : `Silent Deep Hunt Complete (${caughtCount} Prey • ${maxDepth.toLocaleString()} m)`,
        huntSummary: ({ isDeep, minutes, maxDepth, pressureAtm, caughtCount, caughtListText }) =>
          isDeep
            ? `Record-breaking depth zone! Your Cuvier’s beaked whale dove to ${maxDepth.toLocaleString()} m (${pressureAtm} atm) for ~${Math.round(minutes)} minutes, vacuumed ${caughtCount} prey (${caughtListText}) with its piston tongue, and glided up a silent diagonal path.`
            : `Stealth master of Cape Hatteras! Diving in radio silence until ~475 m, your Cuvier’s beaked whale reached ${maxDepth.toLocaleString()} m (${pressureAtm} atm), suction-fed on ${caughtCount} prey (${caughtListText}), and surfaced ~1 km away via a silent diagonal ascent.`,
      },
    },
  },
  bluefin_tuna: {
    id: 'bluefin_tuna',
    depthRangeM: { minDepthM: 0, maxDepthM: 800 },
    region: 'north_pacific',
    location: {
      name: 'Kuroshio Current, Off Japan',
      region: 'Northwest Pacific',
      lat: 34.0,
      lon: 140.0,
      targetZoom: 2.6,
      whyHere:
        'Warm Kuroshio Current fronts off Japan aggregate anchovies, sardines, mackerel, and flying squid—the core foraging and migratory corridor of Pacific bluefin tuna (Thunnus orientalis).',
    },
    hasFastIceCeiling: false,
    hasAuroraSky: false,
    shortLabel: 'Bluefin Tuna',
    chatLabel: 'Pacific Bluefin Tuna',
    storyNoun: 'Pacific bluefin tuna',
    repositionNoun: 'Pacific bluefin tuna',
    brandSubtitle: 'Pacific Bluefin Tuna • Kuroshio Current',
    surfaceZoneName: 'Kuroshio Front',
    stroke: { effort: 'Tail', limbs: 'tail' },
    ascentText: 'climbing back up into warmer surface water',
    interactionLabel: 'Bluefin Tuna Interaction:',
    senseLabel: { icon: 'vision', text: 'Sharp Vision' },
    heartRateMode: 'trend',
    locomotionLabel: '24/7 Ram Swim',
    computeWaterTemp: (depthMeters) => {
      // Kuroshio Current thermal profile: ~21°C warm surface front cooling sharply across the ~200 m thermocline to ~4.5°C at 800 m.
      const d = Math.max(0, depthMeters);
      if (d <= 200) return Number((21.0 - (d / 200) * 9.5).toFixed(1));
      return Number(Math.max(4.2, 11.5 - Math.min(1, (d - 200) / 600) * 7.3).toFixed(1));
    },
    modeLabels: {
      typical: 'Kuroshio Hunt (0–250m)',
      deep: 'Cold-Heart Bounce (300–800m)',
      sleep: 'Steady Ram-Cruise (15–40m)',
    },
    starterChips: [
      'Never stop swimming—why?',
      'Cold heart, warm muscles?',
      'Hydraulic fins help it turn?',
    ],
    bioCard: {
      emoji: '🐟',
      name: 'Pacific Bluefin Tuna (Thunnus orientalis)',
      subtitle: '~2.5 m • Warm-Muscle Torpedo & 7,600+ km Migrator',
      description:
        'An obligate ram ventilator that swims 24/7 with its mouth slightly parted to force water over its gills. Countercurrent heat exchangers (retia mirabilia) keep deep red swimming muscle up to 10–20°C warmer than cold water in large adults, while its gill-fed heart stays at ambient water temperature.',
      interaction:
        'During high-G turns, skeletal muscles pump lymphatic fluid to erect and stiffen the 2nd dorsal and anal fins like hydraulics while the 1st dorsal and pectorals fold flush into body grooves—bursting near the surface within the ~36–54 km/h cavitation limit.',
    },
    baseScale: 1.42,
    mobileScale: 1.08,
    steeringEnvelope: { baseRx: 118, baseRy: 42 },
    hitTestEnvelope: { rx: 84, ry: 34 },
    hoverHalo: { rx: 86, ry: 32 },
    minSafeCeilingDepth: 6,
    bellyClearancePx: 30,
    benthic: {
      halfLen: 104,
      cruiseMargin: 2.0,
      lungeMargin: 0.9,
      idealAbovePrey: 1.2,
      lungePitchDown: 0.12,
    },
    mouthOffsetPx: 100,
    noseOffsetPx: 112,
    surfaceBpm: 72,
    maxHudBpm: 90,
    oxygenBaseRate: 0.28,
    negativeBuoyancyThresholdM: 900,
    exhalesBeforeDive: false,
    breathExhaleCutoffSec: 4.0,
    breachesAtStart: false,
    calmSleepStart: true,
    isDeepBout: (maxDepth) => maxDepth >= 300,
    computeTargetBpm: (depthMeters, opts) => {
      if (opts?.sleeping) return 44;
      const depthRatio = Math.min(1, Math.max(0, depthMeters - 100) / 600);
      const base = 72 - depthRatio * 34;
      return opts?.chasing ? Math.min(82, base + 12) : base;
    },
    computeLungVolume: () => 1.0,
    repositionRates: { upMin: 28, upMax: 42, downMin: 28, downMax: 42 },
    kinematics: {
      breachDurationSec: 0,
      breathingDurationSec: 5.5,
      calmSleepBreathingDurationSec: 4.5,
      flukingDurationSec: 0,
      flukingSwimFreq: 2.8,
      flukingSplashOffsetPx: 0,
      sleepDurationSec: 23.0,
      sleepDepthRange: { min: 15, span: 25 },
      descentRate: { typical: 14.0, deep: 16.0, sleep: 6.0 },
      descentSwimFreq: 2.6,
      repositionSwimFreq: 2.8,
      huntSwimFreq: 3.6,
      ascentRate: { typical: 10.5, deep: 24.0, sleep: 8.0 },
      ascentSwimFreq: 2.7,
      elapsedMinutesRate: { active: 0.65, sleep: 0.45 },
      initialState: {
        depth: 18,
        angle: 0,
        swimFreq: 2.6,
        lungVolume: 1.0,
        oxygen: 98,
        bpm: 72,
        defaultSonarLabel: 'Sharp Vision',
      },
      calmSleepInitialState: {
        depth: 18,
        angle: 0,
        swimFreq: 1.6,
        oxygen: 98,
      },
    },
    oxygenStores: {
      musclePct: 52,
      bloodPct: 48,
      lungPct: 0,
      pillLabel: '24/7 Ram Gill O₂',
    },
    narration: {
      launchCue: 'launch_bluefin_tuna',
      sleepCue: 'sleep_bluefin_tuna',
      returnCue: 'return_bluefin_tuna',
      huntCue: { pelagic: 'hunt_bluefin_pelagic', benthic: 'hunt_bluefin_pelagic' },
      milestoneCues: {
        220: 'adapt_bluefin_rete',
      },
    },
    descentMilestones: [
      {
        depth: 80,
        phase: 'GROOVE FOLD • 80M',
        icon: '⚙️',
        title: '1st Dorsal & Pectorals Folded Flush',
        text: 'Tucking its 1st dorsal and pectoral fins into recessed body grooves cuts drag while keeping ram ventilation flowing 24/7.',
      },
      {
        depth: 220,
        phase: 'THERMOCLINE • ~200M',
        icon: '🌡️',
        title: 'Hot Engine, Cold Gill-Fed Heart',
        text: 'Below the ~200 m thermocline, retia mirabilia keep deep red muscle warm while the gill-fed heart chills to match the cold water.',
      },
      {
        depth: 400,
        phase: 'DEEP FORAGING • 300–550M',
        icon: '🦑',
        title: 'Sub-Thermocline Pursuit',
        text: 'Pacific bluefin routinely dive to 300–550 m (with occasional deeper plunges past 600 m) before bouncing back up to rewarm the heart.',
      },
      {
        depth: 520,
        phase: 'COLD-HEART BOUNCE • 500M+',
        icon: '⬆️',
        title: 'Bounce-Dive Thermal Reset Trigger',
        text: 'Steep cold-induced slowing of the ambient-temperature heart triggers a vertical bounce dive back to warm Kuroshio surface water.',
      },
    ],
    story: {
      launch: {
        icon: '🐟',
        phase: 'KUROSHIO CURRENT • 24/7 RAM SWIM',
        title: 'The Never-Stopping Torpedo',
        text: 'Off Japan’s Kuroshio Current, a Pacific bluefin tuna cruises with its mouth slightly parted—forcing oxygenated water over its gills 24/7.',
      },
      calmSleepLaunch: {
        icon: '🌙',
        phase: 'STEADY RAM-CRUISE • 24/7 FLOW',
        title: 'Gliding on Autopilot Without Stopping',
        text: 'Obligate ram ventilators never stop motionless—even at night they keep swimming forward or hunting deep-scattering-layer prey.',
      },
      firstBreathPopup: '24/7 Ram Ventilation',
      diveStart: {
        icon: '🌡️',
        phase: 'KUROSHIO THERMOCLINE • DESCENDING',
        title: '1st Dorsal & Pectorals Folded Flush',
        text: 'Tucking its first dorsal and pectoral fins into recessed body grooves, the bluefin slices downward toward prey-rich fronts.',
      },
      sleepDiveStart: {
        icon: '🌙',
        phase: 'STEADY RAM-CRUISE • 15–40M',
        title: 'Slowing Pace — Never Stopping',
        text: 'Dropping into a gentle 15–40 m glide, its tail keeps beating steadily so oxygen-rich Kuroshio water never stops flowing over the gills.',
      },
      sleepMission: {
        badgeTag: 'STEADY RAM-CRUISE',
        title: (sleepDepth) => `Steady Ram-Cruise (${sleepDepth}m)`,
        preyName: 'Continuous Ram-Cruise',
        completePreyLabel: 'Steady Ram-Cruise (24/7 Swim)',
      },
      sleepStart: {
        popupText: '24/7 Ram-Cruise',
        popupColor: '#a5f3fc',
        banner: (depthMeters) => ({
          icon: '🌙',
          phase: `STEADY RAM-CRUISE • ${Math.round(depthMeters)}M`,
          title: 'Continuous Autopilot Swim',
          text: 'At ~3–6 km/h, steady tail beats maintain continuous ram ventilation over the gills—because stopping motionless would halt breathing.',
        }),
      },
      sleepWake: {
        popupText: 'Rising in Kuroshio',
        popupColor: '#5bf5c8',
        banner: () => ({
          icon: '🐟',
          phase: 'CRUISE COMPLETE • RISING',
          title: 'Gliding Toward Warm Surface Fronts',
          text: 'Accelerating smoothly back into the sunlit Kuroshio front with uninterrupted gill flow.',
        }),
      },
      huntStart: (stepNum, total, targetDepth, prey) => ({
        icon: prey.emoji,
        phase: `HYDRAULIC TURN ${stepNum}/${total} • ${targetDepth}M`,
        title: `Locking 2nd Dorsal on ${prey.name}`,
        text:
          targetDepth <= 100
            ? `Lymphatic fluid pressurizes the 2nd dorsal and anal fins stiff for a sharp turn at ${targetDepth.toLocaleString()} m, bursting within the ~36–54 km/h near-surface cavitation limit.`
            : `Lymphatic fluid pressurizes the 2nd dorsal and anal fins stiff for a sharp turn at ${targetDepth.toLocaleString()} m, folding the 1st dorsal and pectorals flush into body grooves.`,
      }),
      catchComplete: (hasMoreStops) =>
        hasMoreStops
          ? 'Captured! Folding front fins back into grooves as it banks toward the next Kuroshio school.'
          : 'Target caught! Pitching upward in a warm-up bounce dive toward the Kuroshio surface.',
      ascentStart: {
        icon: '⬆️',
        phase: 'BOUNCE-DIVE REWARM • ASCENDING',
        title: 'Climbing to Rewarm the Chilled Heart',
        text: 'After cold deep pursuit chills its gill-fed heart, the bluefin shoots back toward warm surface water to rewarm cardiac output.',
      },
      ascentLight: {
        icon: '☀️',
        phase: 'KUROSHIO SURFACE • ~120M',
        title: 'Heart Rewarming in Sunlit Water',
        text: 'Warm Kuroshio water floods the gills and immediately warms the heart, fueling trans-Pacific migrations of 7,600+ km.',
      },
      surfacing: ({ isSleepDive, sleepDepth, caughtCount, caughtNames, maxDepthReached }) => ({
        icon: isSleepDive ? '🌙' : '🐟',
        phase: 'KUROSHIO FRONT • SURFACE',
        title: isSleepDive ? 'Continuous Ram-Cruise Complete' : 'Heart Rewarmed at the Kuroshio Front',
        text: isSleepDive
          ? `Maintaining 24/7 ram ventilation at ${sleepDepth} m, our Pacific bluefin tuna glides back into sunlit Kuroshio waters.`
          : `Rewarmed at the surface after capturing ${Math.max(1, caughtCount)} prey (${caughtNames}) down to ${maxDepthReached.toLocaleString()} m!`,
      }),
      complete: {
        sleepTitle: (minutes) => `Steady Ram-Cruise Complete (~${Math.round(minutes)} min)`,
        sleepSummary: ({ minutes, sleepDepth }) =>
          `Never-stopping ram ventilator! Your Pacific bluefin tuna maintained continuous forward swimming at ${sleepDepth} m for ~${Math.round(minutes)} minutes off Japan.`,
        huntTitle: ({ isDeep, maxDepth, caughtCount }) =>
          isDeep
            ? `Cold-Heart Bounce Complete (${maxDepth.toLocaleString()} m)!`
            : `Kuroshio Hunt Complete (${caughtCount} Prey • ${maxDepth.toLocaleString()} m)`,
        huntSummary: ({ isDeep, minutes, maxDepth, pressureAtm, caughtCount, caughtListText }) =>
          isDeep
            ? `Thermal engineering in action! Diving to ${maxDepth.toLocaleString()} m (${pressureAtm} atm) for ~${Math.round(minutes)} minutes, your bluefin kept its red muscle warm via retia mirabilia, locked its hydraulic fins to catch ${caughtCount} prey (${caughtListText}), and bounced back up to rewarm its chilled heart.`
            : `Kuroshio predator! Your Pacific bluefin tuna tucked its front fins into grooves, used lymphatic hydraulics to stiffen its 2nd dorsal & anal fins, caught ${caughtCount} prey (${caughtListText}) down to ${maxDepth.toLocaleString()} m, and rewarmed at the surface.`,
      },
    },
  },
};

export function getDiverSpec(diver: DiverSpecies): DiverSpec {
  return DIVER_SPECS[diver];
}
