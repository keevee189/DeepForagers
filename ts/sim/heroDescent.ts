import {
  THERMOCLINE_CENTER_DEPTH_M,
  applySafeFloorClearance,
  computeBathymetryBaseDepthAtX,
  computeBenthicDiverTarget,
  computeBenthicPreyMotion,
  computeDescentEcholocation,
  computeDescentLevelOutFlare,
  computeForagingDuration,
  computeNarwhalLaserSonar,
  computeOxygenDrainPerSec,
  computeStrokeAndGlideState,
  computeWeddellTrillStatus,
  computeWhiskerTracking,
} from '../data.js';
import { getDiverSpec } from '../divers.js';
import { getHuntCueId } from '../narrator.js';
import type { SimulationState } from '../types.js';
import {
  type SimEvent,
  type SimRuntime,
  addPopup,
  triggerPhenomenonSpotlight,
} from './runtime.js';
import { emitSonar } from './effects.js';
import { triggerSpotlightOrPopup } from './episodeSpotlights.js';

export function beginForagingCurrentStop(
  s: SimulationState,
  events: SimEvent[]
): void {
  const w = s.whale;
  const total = Math.max(1, s.foragingStops.length);
  const stepNum = Math.min(total, s.currentStopIndex + 1);
  const activeStop = s.foragingStops[s.currentStopIndex];

  s.phase = 'FORAGING';
  s.phaseTimer = 0;
  s.foragingDuration = activeStop?.foragingDuration ?? computeForagingDuration(s.currentStopIndex);
  s.sonarTimer = 0.25;
  w.facing = 1;
  w.upsideDown = false;
  w.jawOpen = 0;

  if (s.prey) {
    s.prey.visible = false;
    s.prey.revealAlpha = 0;
  }

  const cueText =
    s.diver === 'seal'
      ? `Leveling out around ${Math.round(s.targetDepth)} m, our elephant seal weaves in gentle foraging wiggles while its sensitive whiskers read faint hydrodynamic wake trails in the dark.`
      : s.diver === 'weddell'
        ? `Cruising horizontally near ${Math.round(s.targetDepth)} m, our Weddell seal patrols the shelf and ice shadows, listening for hidden prey.`
        : s.diver === 'narwhal'
          ? `Flaring horizontally at ${Math.round(s.targetDepth)} m, our narwhal sweeps its razor-narrow 5° sonar beam across the pitch-black Arctic layer.`
          : s.diver === 'penguin'
            ? `Banking smoothly at ${Math.round(s.targetDepth)} m on stiff hydrofoil wings, our Emperor penguin scans the dim polar water with flattened-cornea vision.`
            : s.diver === 'bluefin_tuna'
              ? `Cruising horizontally near ${Math.round(s.targetDepth)} m, our Pacific bluefin tuna scans the Kuroshio layer with sharp vision while keeping ram ventilation flowing.`
              : s.diver === 'leatherback'
                ? `Gliding horizontally near ${Math.round(s.targetDepth)} m, our leatherback sea turtle sweeps its long wing-flippers through drifting jellyfish layers.`
                : s.diver === 'beaked_whale'
                  ? `Leveling out near ${Math.round(s.targetDepth)} m, our Cuvier’s beaked whale patrols the pitch-black abyssal canyon with flippers tucked tight, scanning with focused clicks.`
                  : `Leveling out near ${Math.round(s.targetDepth)} m, our sperm whale glides horizontally in slow foraging wiggles, sweeping echolocation clicks across the dark scattering layer.`;

  events.push({
    kind: 'story',
    icon: s.diver === 'seal' ? '〰️' : s.diver === 'penguin' || s.diver === 'bluefin_tuna' ? '👁️' : s.diver === 'leatherback' ? '🐢' : '📡',
    phase: `FORAGING SCAN • STOP ${stepNum}/${total}`,
    title: `Horizontal Search at ${Math.round(s.targetDepth)} m`,
    text: cueText,
  });
}

export function beginHuntingCurrentStop(
  s: SimulationState,
  viewportWidth: number,
  pxPerMeter: number,
  events: SimEvent[]
): void {
  const w = s.whale;
  if (!s.prey) return;

  const spec = getDiverSpec(s.diver);
  const total = Math.max(1, s.foragingStops.length);
  const stepNum = Math.min(total, s.currentStopIndex + 1);
  const pData = s.targetPreyData;

  s.phase = 'HUNTING';
  s.phaseTimer = 0;
  s.huntDir = 1;
  events.push({ kind: 'narrate', cueId: getHuntCueId(s.diver, pData.id, pData.habitat) });
  w.facing = 1;
  w.upsideDown = false;
  s.prey.data = pData;
  s.prey.visible = true;
  s.prey.caught = false;
  s.prey.inked = false;
  s.prey.lastJetBurst = false;
  s.prey.revealAlpha = 0.2;
  // Spawn just beyond the right edge of the viewport so prey swims in naturally instead of popping in mid-frame
  s.prey.x = Math.max(w.x + 320, s.cameraX + viewportWidth + 36);
  s.prey.spawnGapPx = Math.max(320, s.prey.x - w.x);
  s.prey.facing = 1;
  s.prey.angle = 0;
  s.prey.hopJetting = false;
  if (pData.habitat === 'benthic' && s.seafloorDepth !== null) {
    const preyBaseFloor =
      s.bathymetry && s.bathymetry.length > 0
        ? computeBathymetryBaseDepthAtX(s.bathymetry, s.seafloorDepth, s.prey.x)
        : s.seafloorDepth;
    const startMotion = computeBenthicPreyMotion(
      pData.id,
      s.prey.x,
      0,
      preyBaseFloor,
      pxPerMeter
    );
    s.prey.depth = startMotion.depth;
    s.prey.angle = startMotion.pitchRad;
    s.prey.mantleExpand = startMotion.mantleExpand;
    s.prey.hopJetting = startMotion.isBursting;
  } else {
    s.prey.depth = s.targetDepth;
  }

  const huntBanner = spec.story.huntStart(stepNum, total, s.targetDepth, pData);
  events.push({
    kind: 'story',
    icon: huntBanner.icon,
    phase: huntBanner.phase,
    title: huntBanner.title,
    text: huntBanner.text,
  });
}

export function checkDescentPhysiologySpotlights(
  s: SimulationState,
  runtime: SimRuntime,
  events: SimEvent[]
): void {
  const w = s.whale;
  if (w.glideFactor !== undefined && w.glideFactor >= 0.72) {
    if (!s.triggeredMilestones.has('glide_engage_sfx')) {
      s.triggeredMilestones.add('glide_engage_sfx');
      events.push({ kind: 'sound', sound: 'glide_engage' });
    }
    const isBeaked = s.diver === 'beaked_whale';
    triggerPhenomenonSpotlight(s, runtime, events, {
      id: 'glide_mode_engaged',
      badgeText: 'Passive Glide • Freefall',
      accent: '#4cffdc',
      radiusPx: 86,
      anchor: { kind: 'hero_part', part: 'body' },
      priority: 'normal',
      category: 'physiology',
      storyIcon: '🌊',
      storyPhase: 'HYDRODYNAMICS • GLIDE MODE',
      storyTitle: isBeaked
        ? 'Negative-Buoyancy Freefall Conserves Stroke Energy!'
        : 'Negative-Buoyancy Freefall Saves Oxygen!',
      storyText:
        'As water pressure compresses the lungs, buoyancy turns negative—so the diver stops stroking and glides effortlessly downward on pure gravity.',
    });
  }

  if (!s.isSleepDive && (s.diver === 'penguin' ? w.lungVolume <= 0.42 : w.lungVolume <= 0.22)) {
    if (s.diver === 'penguin') {
      triggerPhenomenonSpotlight(s, runtime, events, {
        id: 'alveoli_sealed',
        badgeText: 'Air Sacs Compressed • 45% O₂',
        accent: '#7dd3fc',
        radiusPx: 68,
        anchor: { kind: 'hero_part', part: 'chest' },
        priority: 'normal',
        category: 'physiology',
        storyIcon: '🫁',
        storyPhase: 'AVIAN PRESSURE • RIGID LUNGS',
        storyTitle: 'Compressible Air Sacs & Rigid Avian Lungs!',
        storyText:
          'Unlike mammalian alveoli that collapse flat, compressible air sacs cushion depth pressure while rigid parabronchial lungs feed ~45% of stored oxygen!',
      });
    } else if (s.diver === 'beaked_whale') {
      const xrayHint = s.xrayMode
        ? 'Notice the chest air-sac folded flat as air shunts into the rigid trachea!'
        : 'Toggle X-Ray to peek inside as air shunts into the rigid trachea!';
      triggerPhenomenonSpotlight(s, runtime, events, {
        id: 'alveoli_sealed',
        badgeText: 'Alveoli Collapsed • N₂ Limited',
        accent: '#7dd3fc',
        radiusPx: 68,
        anchor: { kind: 'hero_part', part: 'chest' },
        priority: 'normal',
        category: 'physiology',
        storyIcon: '🛡️',
        storyPhase: 'PRESSURE ADAPTATION • N₂ LIMITED',
        storyTitle: 'Progressive Lung Collapse Limits N₂ Uptake!',
        storyText: `Below ~50–100 m, alveoli compress progressively to sharply limit further nitrogen uptake—though panicked ascents can still trigger gas bubbles. ${xrayHint}`,
      });
    } else {
      const xrayHint = s.xrayMode
        ? 'Notice the chest air-sac folded flat as air shunts safely into the rigid trachea!'
        : 'Toggle X-Ray to peek inside as air shunts safely into the rigid trachea!';
      triggerPhenomenonSpotlight(s, runtime, events, {
        id: 'alveoli_sealed',
        badgeText: 'Alveoli Sealed • N₂ Limited',
        accent: '#7dd3fc',
        radiusPx: 68,
        anchor: { kind: 'hero_part', part: 'chest' },
        priority: 'normal',
        category: 'physiology',
        storyIcon: '🛡️',
        storyPhase: 'PRESSURE ADAPTATION • N₂ LIMITED',
        storyTitle: 'Alveoli Collapse Flat to Limit Nitrogen!',
        storyText: `Below ~70 m, flexible alveoli fold flat and push air into the stiff windpipe, so far less nitrogen dissolves into blood—lowering the risk of the bends. ${xrayHint}`,
      });
    }
  }
}

export function checkTelemetrySpotlights(
  state: SimulationState,
  runtime: SimRuntime,
  prevWhaleDepth: number,
  events: SimEvent[]
): void {
  if (
    state.episode !== null ||
    state.phase === 'IDLE' ||
    state.phase === 'SURFACING' ||
    state.phase === 'COMPLETE'
  ) {
    return;
  }

  const spec = getDiverSpec(state.diver);
  const w = state.whale;
  if (
    (spec.region === 'antarctic' || spec.region === 'arctic') &&
    (state.phase === 'DESCENDING' || state.phase === 'REPOSITIONING') &&
    w.depth > prevWhaleDepth &&
    w.depth >= 215 &&
    w.depth <= 255
  ) {
    triggerPhenomenonSpotlight(state, runtime, events, {
      id: 'thermocline_cross',
      badgeText: 'Polar Thermocline • 230 m',
      accent: '#60a5fa',
      radiusPx: 88,
      anchor: { kind: 'world', x: w.x, depth: THERMOCLINE_CENTER_DEPTH_M },
      priority: 'normal',
      category: 'physiology',
      storyIcon: '🌡️',
      storyPhase: 'OCEAN PHYSICS • DENSITY BOUNDARY',
      storyTitle: 'Crossing the Polar Thermocline & Halocline!',
      storyText:
        'Around 215–255 m, icy meltwater meets denser salty water below—bending sound waves (Snell’s Law) and creating a shimmering temperature step.',
    });
  }

  if (
    (state.phase === 'DESCENDING' || state.phase === 'REPOSITIONING') &&
    w.depth > prevWhaleDepth &&
    w.depth >= 650 &&
    w.depth <= 720
  ) {
    triggerPhenomenonSpotlight(state, runtime, events, {
      id: 'polar_temp_inversion',
      badgeText: 'Temp Inversion • 650 m+',
      accent: '#38bdf8',
      radiusPx: 86,
      anchor: { kind: 'world', x: w.x, depth: 650 },
      priority: 'normal',
      category: 'physiology',
      storyIcon: '❄️',
      storyPhase: 'POLAR HYDROGRAPHY • INVERSION LAYER',
      storyTitle: 'Warmer Abyssal Water Sits Beneath -1.3°C Ice Melt!',
      storyText:
        'Unlike temperate seas, fresh icy meltwater floats near the polar surface while denser, saltier Circumpolar Deep Water stays slightly warmer (+0.5°C to +1.1°C) below 650 m!',
    });
  }

  if (state.xrayMode && w.oxygen <= 76) {
    triggerPhenomenonSpotlight(state, runtime, events, {
      id: 'myoglobin_store',
      badgeText: 'Muscle Myoglobin O₂ Bank',
      accent: '#fb7185',
      radiusPx: 74,
      anchor: { kind: 'hero_part', part: 'dorsal' },
      priority: 'normal',
      category: 'physiology',
      storyIcon: '🩸',
      storyPhase: 'X-RAY PHYSIOLOGY • O₂ BATTERY',
      storyTitle: 'Super-Dense Muscle Myoglobin Releases Oxygen!',
      storyText:
        'Packed up to 10× denser than land mammals, dark crimson myoglobin inside the dorsal propulsion muscles fuels steady deep-sea swimming.',
    });
  }

  const inActiveDive =
    state.phase === 'DESCENDING' ||
    state.phase === 'FORAGING' ||
    state.phase === 'HUNTING' ||
    state.phase === 'REPOSITIONING';

  if (inActiveDive && w.bpm <= 16) {
    triggerPhenomenonSpotlight(state, runtime, events, {
      id: 'diving_bradycardia',
      badgeText: `Bradycardia • ${Math.round(w.bpm)} bpm`,
      accent: '#f43f5e',
      radiusPx: 70,
      anchor: { kind: 'hero_part', part: 'chest' },
      priority: 'normal',
      category: 'physiology',
      storyIcon: '💓',
      storyPhase: 'CARDIAC PHYSIOLOGY • BRADYCARDIA',
      storyTitle: 'Heart Rate Slows to Just a Few Beats Per Minute!',
      storyText: `Extreme diving bradycardia drops heart rate from ~60 bpm down to ${Math.round(w.bpm)} bpm—stretching oxygen reserves across marathon abyssal dives.`,
    });
  }

  if (
    state.diver === 'seal' &&
    (state.phase === 'FORAGING' || state.phase === 'HUNTING') &&
    w.whiskerGlow >= 0.72
  ) {
    triggerPhenomenonSpotlight(state, runtime, events, {
      id: 'whisker_vortex',
      badgeText: 'Whisker Vortex Tracking 〰️',
      accent: '#5bf5c8',
      radiusPx: 74,
      anchor: { kind: 'hero_part', part: 'head' },
      priority: 'high',
      category: 'behavior',
      storyIcon: '〰️',
      storyPhase: 'SENSORY HYDRODYNAMICS • ELEPHANT SEAL',
      storyTitle: 'Beaded Whiskers Sense Prey Wakes in Pitch Black!',
      storyText:
        'Without sonar, the Southern Elephant Seal’s rippled vibrissae lock onto faint hydrodynamic vortex trails left by swimming fish and squid minutes earlier.',
    });
  }

  if (state.diver === 'weddell' && inActiveDive && (w.spleenContraction ?? 0) >= 0.65) {
    const xrayHint = state.xrayMode
      ? 'Watch the glowing spleen contract inside the abdomen to flood the bloodstream!'
      : 'Toggle X-Ray to watch the spleen squeeze fresh red blood cells into circulation!';
    triggerPhenomenonSpotlight(state, runtime, events, {
      id: 'species_skill',
      badgeText: 'Weddell Spleen Turbo',
      accent: '#fb7185',
      radiusPx: 78,
      anchor: { kind: 'hero_part', part: 'body' },
      priority: 'high',
      category: 'behavior',
      storyIcon: '🦭',
      storyPhase: 'SPECIES SUPERPOWER • WEDDELL SEAL',
      storyTitle: 'Spleen Scuba Tank Injects Extra O₂ Cells!',
      storyText: `Mid-dive, the Weddell Seal squeezes its giant spleen like a living scuba tank, boosting red blood cell volume mid-hunt. ${xrayHint}`,
    });
  } else if (state.diver === 'seal' && inActiveDive && w.vasoconstriction >= 0.75) {
    const xrayHint = state.xrayMode
      ? 'Notice warm blood rerouted exclusively to the heart and brain in X-Ray view!'
      : 'Toggle X-Ray to see peripheral flippers shut off so only heart and brain stay supplied!';
    triggerPhenomenonSpotlight(state, runtime, events, {
      id: 'species_skill',
      badgeText: 'Core-Only Blood Flow',
      accent: '#f97316',
      radiusPx: 78,
      anchor: { kind: 'hero_part', part: 'body' },
      priority: 'high',
      category: 'behavior',
      storyIcon: '❤️',
      storyPhase: 'SPECIES SUPERPOWER • ELEPHANT SEAL',
      storyTitle: 'Peripheral Vasoconstriction Conserves Core O₂!',
      storyText: `Selective blood-vessel constriction cuts circulation to skin, gut, and flippers—saving precious oxygen for the brain and heart. ${xrayHint}`,
    });
  } else if (state.diver === 'whale' && inActiveDive && w.spermacetiCool >= 0.75) {
    const xrayHint = state.xrayMode
      ? 'See the blue-chilled spermaceti organ inside the massive forehead!'
      : 'Toggle X-Ray to view the chilled spermaceti organ inside the massive forehead!';
    triggerPhenomenonSpotlight(state, runtime, events, {
      id: 'species_skill',
      badgeText: 'Spermaceti Wax Cooling',
      accent: '#38bdf8',
      radiusPx: 82,
      anchor: { kind: 'hero_part', part: 'head' },
      priority: 'high',
      category: 'behavior',
      storyIcon: '🐋',
      storyPhase: 'SPECIES SUPERPOWER • SPERM WHALE',
      storyTitle: 'Chilled Spermaceti Wax Tunes Buoyancy!',
      storyText: `Cold seawater flushed through nasal passages cools two tons of head wax into denser crystal—helping the giant hover weightlessly at depth. ${xrayHint}`,
    });
  } else if (state.diver === 'narwhal' && state.isSleepDive && state.phase === 'DESCENDING' && w.depth >= 2) {
    triggerPhenomenonSpotlight(state, runtime, events, {
      id: 'species_skill',
      badgeText: '5° Laser & Sensory Tusk',
      accent: '#38e8ff',
      radiusPx: 76,
      anchor: { kind: 'hero_part', part: 'head' },
      priority: 'high',
      category: 'behavior',
      storyIcon: '🦄',
      storyPhase: 'SPECIES SUPERPOWER • ARCTIC NARWHAL',
      storyTitle: '10 Million Nerve Tubules & 5° Laser Sonar!',
      storyText:
        'A narwhal’s spiral tusk senses tiny shifts in Arctic salinity and pressure while its melon focuses one of nature’s narrowest sonar beams.',
    });
  }
}

export function updateDescending(
  s: SimulationState,
  dt: number,
  centerX: number,
  pxPerMeter: number,
  runtime: SimRuntime,
  events: SimEvent[],
  rng: () => number
): void {
  const w = s.whale;
  const spec = getDiverSpec(s.diver);
  const isWhaleSleep = s.isSleepDive && s.diver === 'whale';
  const isWeddellSleep = s.isSleepDive && s.diver === 'weddell';
  const isNarwhalSleep = s.isSleepDive && s.diver === 'narwhal';
  const isPenguinSleep = s.isSleepDive && s.diver === 'penguin';
  const isLeatherbackSleep = s.isSleepDive && s.diver === 'leatherback';
  const isBeakedSleep = s.isSleepDive && s.diver === 'beaked_whale';
  const isBluefinSleep = s.isSleepDive && s.diver === 'bluefin_tuna';
  const isDeep = !s.isSleepDive && spec.isDeepBout(s.targetDepth);
  const rateTier = s.isSleepDive ? 'sleep' : isDeep ? 'deep' : 'typical';
  const descentRate =
    s.diver === 'leatherback' && rateTier === 'deep' && w.depth < 35
      ? spec.kinematics.descentRate.typical
      : s.diver === 'beaked_whale' && !s.isSleepDive && w.depth < 475
        ? 18.0
        : spec.kinematics.descentRate[rateTier];
  if (!isPenguinSleep) {
    w.depth += descentRate * dt;
  }
  if (s.diver === 'bluefin_tuna') {
    w.x += 120 * dt;
    s.cameraX = Math.max(0, w.x - centerX);
    w.grooveFold = isBluefinSleep ? 0.25 : Math.min(1, (w.grooveFold ?? 0) + dt * 1.4);
    w.finLockProgress = Math.max(0, (w.finLockProgress ?? 0) - dt * 1.2);
    w.jawOpen = Math.max(w.jawOpen, 0.22);
    const ambient = spec.computeWaterTemp?.(w.depth) ?? 15;
    w.heartTempC = ambient;
    w.muscleTempC = Math.max(ambient + 6, 21 - Math.max(0, w.depth - 200) * 0.004);
  }
  if (s.diver === 'beaked_whale') {
    w.flipperTuck = Math.min(1, (w.flipperTuck ?? 0) + dt * 1.8);
    w.sonarActive = !s.isSleepDive && w.depth >= 475;
  }
  if (s.diver === 'leatherback') {
    w.tracheaFlatten = Math.min(1, w.depth / 80);
  }
  if (s.diver === 'penguin' && !isPenguinSleep) {
    w.penguinPose = 'swim';
    w.penguinAirLiftPx = 0;
  }

  if (isWhaleSleep) {
    const sinkT = Math.min(1, Math.max(0, (w.depth - 1.6) / Math.max(1, s.sleepDepth - 1.6)));
    const smoothSink = sinkT * sinkT * (3 - 2 * sinkT);
    w.x += (centerX - w.x) * Math.min(1, dt * 1.6);
    const targetSleepAngle = -1.48 * smoothSink;
    w.angle += (targetSleepAngle - w.angle) * Math.min(1, dt * 3.5);
    w.swimFreq = Math.max(0, 1.4 * (1 - sinkT));
  } else if (isPenguinSleep) {
    w.x += ((s.cameraX + centerX + 120) - w.x) * Math.min(1, dt * 3.5);
    w.angle += (0 - w.angle) * Math.min(1, dt * 5);
    w.depth = 0;
    w.penguinPose = 'stand';
    w.penguinAirLiftPx = 0;
    w.swimFreq = 1.0;
  } else if (isWeddellSleep || isNarwhalSleep) {
    w.x += (centerX - w.x) * Math.min(1, dt * 2.0);
    w.angle += ((isNarwhalSleep ? -0.06 : -0.22) - w.angle) * Math.min(1, dt * 2.8);
    w.swimFreq = 1.2;
  } else {
    const flare = s.isSleepDive
      ? { flareT: 0, targetPitchRad: 1.02, cruiseSpeedPx: 0 }
      : computeDescentLevelOutFlare(w.depth, s.targetDepth, 1.02);
    if (flare.flareT > 0.01) {
      w.x += flare.cruiseSpeedPx * dt;
      const targetCamX = Math.max(0, w.x - centerX);
      s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 4);
    } else if (s.diver !== 'bluefin_tuna') {
      w.x = centerX + Math.sin(s.time * 0.7) * (s.isSleepDive ? 28 : 48);
    }
    let targetDescPitch = flare.targetPitchRad;
    if (!s.isSleepDive && s.seafloorDepth !== null && w.depth >= s.seafloorDepth - 55) {
      const distAboveFloor = Math.max(0, s.seafloorDepth - w.depth);
      const flareT = Math.max(0, Math.min(1, 1 - (distAboveFloor - 16) / 39));
      const floorPitch = 1.02 * (1 - flareT) + 0.16 * flareT;
      targetDescPitch = Math.min(targetDescPitch, floorPitch);
    }
    w.angle += (targetDescPitch - w.angle) * Math.min(1, dt * 3);
    if (!s.isSleepDive && s.seafloorDepth !== null) {
      const floorGuard = computeBenthicDiverTarget(
        s.diver,
        w.scale,
        w.x,
        s.targetDepth,
        0,
        s.phaseTimer,
        s.seafloorDepth,
        pxPerMeter
      );
      w.depth = applySafeFloorClearance(w.depth, floorGuard.maxSafeDepth, dt);
    }
    w.swimFreq = spec.kinematics.descentSwimFreq;
  }

  const levelOutFlare = !s.isSleepDive
    ? computeDescentLevelOutFlare(w.depth, s.targetDepth, 1.02).flareT > 0.35
    : false;
  const nearSeafloorFlare =
    levelOutFlare || (!s.isSleepDive && s.seafloorDepth !== null && w.depth >= s.seafloorDepth - 55);
  const glide = computeStrokeAndGlideState({
    diver: s.diver,
    depthMeters: w.depth,
    lungVolume: w.lungVolume,
    phase: s.phase,
    isGoingDown: true,
    isSleepDive: s.isSleepDive,
    nearSeafloorFlare,
    inEpisode: false,
  });
  const rawGlide = (w.glideFactor ?? 0) + (glide.glideFactor - (w.glideFactor ?? 0)) * Math.min(1, dt * 2.4);
  w.glideFactor = rawGlide > 0.992 ? 1 : rawGlide < 0.008 ? 0 : rawGlide;
  w.flukeEffortPct = Math.round((1 - w.glideFactor) * 100);
  checkDescentPhysiologySpotlights(s, runtime, events);

  const targetBpm = spec.computeTargetBpm(w.depth, {
    sleeping: isWeddellSleep || isNarwhalSleep,
    sleepDescending: isWhaleSleep,
  });
  w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2.2);
  w.oxygen = Math.max(
    15,
    w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, s.diver, false, false, w.glideFactor)
  );

  if (s.isSleepDive && w.depth >= s.sleepDepth) {
    s.phase = 'SLEEPING';
    s.phaseTimer = 0;
    events.push({ kind: 'narrate', cueId: spec.narration.sleepCue });
    const { popupText, popupColor, banner } = spec.story.sleepStart;
    const popupDx = s.diver === 'whale' ? -130 : 0;
    const popupDy = s.diver === 'whale' ? 10 : s.diver === 'narwhal' ? -24 : -10;
    // On a phone the tuna's label or card already says "24/7".
    addPopup(s, w.x + popupDx, w.depth + popupDy, popupText, popupColor, s.diver === 'bluefin_tuna');
    const sleepBanner = banner(w.depth);
    events.push({
      kind: 'story',
      icon: sleepBanner.icon,
      phase: sleepBanner.phase,
      title: sleepBanner.title,
      text: sleepBanner.text,
    });
    return;
  }

  if (s.diver === 'narwhal') {
    const laser = computeNarwhalLaserSonar(w.depth, s.targetDepth, null, false);
    s.sonarLabel = isNarwhalSleep ? 'Half-Brain Rest' : laser.label;
    if (!isNarwhalSleep && laser.active) {
      s.sonarTimer -= dt;
      if (s.sonarTimer <= 0) {
        s.sonarTimer = laser.clickInterval;
        w.sonarFlash = 1;
        events.push({ kind: 'sound_narwhal_click', isBuzz: laser.isBuzz });
        if (rng() < 0.32 && !s.popups.some((p) => p.text === '5° Laser Sonar 🎯')) {
          addPopup(s, w.x + 115, w.depth - 8, '5° Laser Sonar 🎯', '#38e8ff');
        }
      }
    }
  } else if (s.diver === 'weddell') {
    const trill = computeWeddellTrillStatus(w.depth, false, false);
    s.sonarLabel = isWeddellSleep ? 'Silent Rest' : trill.label;
    if (!isWeddellSleep && trill.active) {
      s.sonarTimer -= dt;
      if (s.sonarTimer <= 0) {
        s.sonarTimer = 2.8 + rng() * 1.6;
        w.trillGlow = 1;
        events.push({ kind: 'sound', sound: 'weddell_trill' });
        if (rng() < 0.55) {
          triggerSpotlightOrPopup(
            s,
            runtime,
            events,
            {
              id: 'acoustic_buzz_trill',
              badgeText: 'Weddell Laser Trill 🛸',
              accent: '#c4b5fd',
              radiusPx: 76,
              anchor: { kind: 'hero_part', part: 'head' },
              priority: 'high',
              category: 'behavior',
              storyIcon: '🛸',
              storyPhase: 'ACOUSTIC BIO-PHYSICS • WEDDELL SEAL',
              storyTitle: 'Sci-Fi Downward Laser Trills Under Fast Ice!',
              storyText:
                'Weddell seals sweep surreal descending frequency trills across 10+ km of fast ice to navigate breathing holes and communicate beneath polar snow.',
            },
            w.x + 68,
            w.depth - 6,
            'Sci-Fi Laser Trill! 🛸',
            '#c4b5fd'
          );
        }
      }
    }
  } else if (s.diver === 'seal') {
    const sense = computeWhiskerTracking(w.depth, s.targetDepth, null, false);
    s.sonarLabel = sense.label;
    w.whiskerGlow = sense.active ? 0.55 + sense.proximity * 0.45 : 0;
  } else if (s.diver === 'penguin') {
    s.sonarLabel = isPenguinSleep ? '4s Microsleep 💤' : 'Corneal Vision 👁️';
  } else if (s.diver === 'leatherback') {
    s.sonarLabel = isLeatherbackSleep ? 'Resting drift' : 'Sight';
  } else if (s.diver === 'bluefin_tuna') {
    if (isBluefinSleep) {
      s.sonarLabel = 'Steady Ram-Cruise';
    } else if (w.depth >= 200) {
      s.sonarLabel = 'Thermocline • Heart Chilling';
      if (!s.triggeredMilestones.has('bluefin_heart_chill_popup')) {
        s.triggeredMilestones.add('bluefin_heart_chill_popup');
        addPopup(s, w.x + 85, w.depth - 14, 'Heart chilling (ambient)!', '#38bdf8', true);
      }
    } else {
      s.sonarLabel = 'Sharp Vision';
    }
  } else if (s.diver === 'beaked_whale') {
    if (isBeakedSleep) {
      s.sonarLabel = 'Silent Recovery';
      w.sonarActive = false;
    } else if (w.depth < 475) {
      s.sonarLabel = 'Radio Silence (< ~475 m)';
      w.sonarActive = false;
    } else {
      s.sonarLabel = 'Echolocation';
      w.sonarActive = true;
      s.sonarTimer -= dt;
      if (s.sonarTimer <= 0) {
        s.sonarTimer = 0.65;
        emitSonar(s, pxPerMeter, w, false, Math.min(1, (w.depth - 475) / 1000), events);
      }
      if (!s.triggeredMilestones.has('beaked_sonar_on_popup')) {
        s.triggeredMilestones.add('beaked_sonar_on_popup');
        addPopup(s, w.x + 80, w.depth - 12, 'Sonar ON (~475 m)', '#38e8ff');
      }
    }
  } else {
    const targetCool = !s.isSleepDive && w.depth > 150 ? 1 : 0;
    w.spermacetiCool += (targetCool - w.spermacetiCool) * Math.min(1, dt * 1.4);

    if (isWhaleSleep) {
      s.sonarLabel = 'Silent Rest';
    } else {
      const echo = computeDescentEcholocation(w.depth, s.targetDepth);
      s.sonarLabel = echo.label;
      if (echo.active) {
        s.sonarTimer -= dt;
        if (s.sonarTimer <= 0) {
          s.sonarTimer = echo.clickInterval;
          emitSonar(s, pxPerMeter, w, echo.isBuzz, echo.proximity, events);
          if (rng() < (echo.proximity > 0.6 ? 0.35 : 0.28)) {
            addPopup(
              s,
              w.x + 80,
              w.depth + 8,
              echo.proximity > 0.65 ? `Closing in! ${echo.freqKhz} kHz 📡` : 'CLICK... 230 dB 📡',
              echo.proximity > 0.65 ? '#ffd166' : '#38e8ff'
            );
          }
        }
      }
    }
  }

  for (const m of spec.descentMilestones) {
    if (w.depth >= m.depth && !s.triggeredMilestones.has(m.depth)) {
      s.triggeredMilestones.add(m.depth);
      events.push({ kind: 'story', icon: m.icon, phase: m.phase, title: m.title, text: m.text });
      const cue = spec.narration.milestoneCues[m.depth];
      if (cue) {
        events.push({ kind: 'narrate', cueId: cue });
      }
    }
  }

  if (!s.isSleepDive && w.depth >= s.targetDepth - 14 && s.prey) {
    beginForagingCurrentStop(s, events);
  }
}
