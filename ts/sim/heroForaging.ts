import {
  OPEN_OCEAN_TRENCH_DEPTH,
  SHELF_APPROACH_SPEED_PX,
  appendBathymetryTransition,
  applySafeFloorClearance,
  computeBathymetryBaseDepthAtX,
  computeBenthicDiverTarget,
  computeBenthicPreyMotion,
  computeDescentEcholocation,
  computeForagingDuration,
  computeForagingWiggleTarget,
  computeHuntingBuzz,
  computeNarwhalLaserSonar,
  computeOxygenDrainPerSec,
  computeRepositionVerticalRate,
  computeSeafloorDepthAtX,
  computeSquidJetCycle,
  computeStrokeAndGlideState,
  computeWeddellTrillStatus,
  computeWhiskerTracking,
  getDiverInteraction,
  getDiverMouthOffset,
} from '../data.js';
import { getDiverSpec, narwhalTuskTapsPrey } from '../divers.js';
import { getReturnCueId } from '../narrator.js';
import type {
  DiverSpecies,
  SimulationState,
} from '../types.js';
import {
  type SimEvent,
  type SimRuntime,
  addPopup,
  emitSparkles,
  triggerPhenomenonSpotlight,
} from './runtime.js';
import {
  emitBubbles,
  emitSiltCloud,
  emitSonar,
  emitSplash,
} from './effects.js';
import { triggerSpotlightOrPopup } from './episodeSpotlights.js';
import { emitWakeTrailParticles } from './heroSurface.js';
import {
  beginForagingCurrentStop,
  beginHuntingCurrentStop,
  checkDescentPhysiologySpotlights,
} from './heroDescent.js';

export function updateForaging(
  s: SimulationState,
  dt: number,
  centerX: number,
  viewportWidth: number,
  pxPerMeter: number,
  events: SimEvent[],
  rng: () => number
): void {
  const w = s.whale;
  const spec = getDiverSpec(s.diver);
  const forageDur = s.foragingDuration ?? computeForagingDuration(s.currentStopIndex);
  const p = Math.min(1, s.phaseTimer / Math.max(1, forageDur));
  const isBenthic = s.targetPreyData.habitat === 'benthic' && s.seafloorDepth !== null;
  const wiggle = computeForagingWiggleTarget(s.phaseTimer, isBenthic, s.diver);

  w.facing = 1;
  w.upsideDown = false;
  w.jawOpen = 0;
  w.swimFreq = spec.kinematics.repositionSwimFreq;

  w.x += wiggle.cruiseSpeedPx * dt;
  const targetCamX = Math.max(0, w.x - centerX);
  s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 4.2);

  if (isBenthic && s.seafloorDepth !== null) {
    const benthic = computeBenthicDiverTarget(
      s.diver,
      w.scale,
      w.x,
      s.targetDepth + wiggle.targetDepthOffsetM,
      0,
      s.phaseTimer,
      s.seafloorDepth,
      pxPerMeter
    );
    const maxStep = 45 * dt;
    const rawStep = (benthic.targetDepth - w.depth) * Math.min(1, dt * 3.4);
    w.depth += Math.max(-maxStep, Math.min(maxStep, rawStep));
    w.depth = applySafeFloorClearance(w.depth, benthic.maxSafeDepth, dt);
    const targetPitch = Math.max(
      -0.18,
      Math.min(0.2, benthic.targetPitchRad + wiggle.targetPitchRad * 0.5)
    );
    w.angle += (targetPitch - w.angle) * Math.min(1, dt * 4);
  } else {
    const goalDepth = Math.max(20, s.targetDepth + wiggle.targetDepthOffsetM);
    const maxStep = 45 * dt;
    const rawStep = (goalDepth - w.depth) * Math.min(1, dt * 3.0);
    w.depth += Math.max(-maxStep, Math.min(maxStep, rawStep));
    if (s.seafloorDepth !== null) {
      const floorGuard = computeBenthicDiverTarget(
        s.diver,
        w.scale,
        w.x,
        goalDepth,
        0,
        s.phaseTimer,
        s.seafloorDepth,
        pxPerMeter
      );
      w.depth = applySafeFloorClearance(w.depth, floorGuard.maxSafeDepth, dt);
    }
    w.angle += (wiggle.targetPitchRad - w.angle) * Math.min(1, dt * 4);
  }

  const targetBpm = spec.computeTargetBpm(w.depth);
  w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2.2);
  w.oxygen = Math.max(14, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, s.diver, false, false, 0));

  if (s.diver === 'narwhal') {
    s.sonarLabel = '5° Foraging Scan 🎯';
    s.sonarTimer -= dt;
    if (s.sonarTimer <= 0) {
      s.sonarTimer = 0.85 - p * 0.35;
      w.sonarFlash = 1;
      events.push({ kind: 'sound_narwhal_click', isBuzz: false });
    }
  } else if (s.diver === 'weddell') {
    s.sonarLabel = 'Shelf & Ice Patrol';
    s.sonarTimer -= dt;
    if (s.sonarTimer <= 0) {
      s.sonarTimer = 2.4 + rng() * 1.2;
      w.trillGlow = 1;
      events.push({ kind: 'sound', sound: 'weddell_trill' });
    }
  } else if (s.diver === 'seal') {
    s.sonarLabel = 'Wake Tracking 〰️';
    w.whiskerGlow = Math.min(1, 0.65 + Math.sin(s.phaseTimer * 3.2) * 0.15 + p * 0.25);
    s.sonarTimer -= dt;
    if (s.sonarTimer <= 0) {
      s.sonarTimer = 0.32;
      emitWakeTrailParticles(s, pxPerMeter, w.x, s.targetDepth + wiggle.targetDepthOffsetM * 0.35, rng);
    }
  } else if (s.diver === 'leatherback') {
    // Turtles do not echolocate: search by sight, no sonar rings (plans/fixed/known-text-leaks Group 5).
    s.sonarLabel = 'Sight';
  } else if (s.diver === 'penguin') {
    s.sonarLabel = 'Corneal Vision 👁️';
  } else if (s.diver === 'bluefin_tuna') {
    s.sonarLabel = 'Sharp Vision';
  } else {
    s.sonarLabel = 'Foraging Scan 📡';
    s.sonarTimer -= dt;
    if (s.sonarTimer <= 0) {
      s.sonarTimer = 0.95 - p * 0.4;
      emitSonar(s, pxPerMeter, w, false, 0.35 + p * 0.45, events);
    }
  }

  if (p >= 1 && s.prey) {
    beginHuntingCurrentStop(s, viewportWidth, pxPerMeter, events);
  }
}

export function updateRepositioning(
  s: SimulationState,
  dt: number,
  centerX: number,
  pxPerMeter: number,
  runtime: SimRuntime,
  events: SimEvent[]
): void {
  const w = s.whale;
  const spec = getDiverSpec(s.diver);
  const goalDepth = s.repositionWaypoint !== null ? s.repositionWaypoint : s.targetDepth;
  const goingUp = goalDepth < w.depth;

  const delta = Math.abs(goalDepth - w.depth);
  const travelRate = computeRepositionVerticalRate(s.diver, delta, goingUp, s.phaseTimer);
  w.depth = goingUp
    ? Math.max(goalDepth, w.depth - travelRate * dt)
    : Math.min(goalDepth, w.depth + travelRate * dt);

  const approachingShelf =
    s.repositionWaypoint === null &&
    s.targetPreyData.habitat === 'benthic' &&
    s.bathymetry !== null &&
    s.bathymetry !== undefined &&
    s.bathymetry.length > 0;
  const shelfCrestX = approachingShelf
    ? s.bathymetry![s.bathymetry!.length - 1]!.x
    : -Infinity;
  const horizSpeed = approachingShelf && w.x < shelfCrestX - 100 ? SHELF_APPROACH_SPEED_PX : 68;
  w.x += horizSpeed * dt;
  const targetCamX = Math.max(0, w.x - centerX);
  s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 4);
  w.facing = 1;
  let targetPitch = goingUp ? -0.58 : 0.72;
  if (s.seafloorDepth !== null) {
    if (!goingUp && w.depth >= s.seafloorDepth - 55) {
      const distAboveFloor = Math.max(0, s.seafloorDepth - w.depth);
      const flareT = Math.max(0, Math.min(1, 1 - (distAboveFloor - 16) / 39));
      targetPitch = 0.72 * (1 - flareT) + 0.16 * flareT;
    }
    const floorGuard = computeBenthicDiverTarget(
      s.diver,
      w.scale,
      w.x,
      goalDepth,
      0,
      s.phaseTimer,
      s.seafloorDepth,
      pxPerMeter
    );
    w.depth = applySafeFloorClearance(w.depth, floorGuard.maxSafeDepth, dt);
  }
  w.angle += (targetPitch - w.angle) * Math.min(1, dt * 3.5);
  w.swimFreq = spec.kinematics.repositionSwimFreq;

  const nearSeafloorFlare =
    !goingUp && s.seafloorDepth !== null && w.depth >= s.seafloorDepth - 55;
  const glide = computeStrokeAndGlideState({
    diver: s.diver,
    depthMeters: w.depth,
    lungVolume: w.lungVolume,
    phase: s.phase,
    isGoingDown: !goingUp,
    isSleepDive: s.isSleepDive,
    nearSeafloorFlare,
    inEpisode: false,
  });
  const rawGlide = (w.glideFactor ?? 0) + (glide.glideFactor - (w.glideFactor ?? 0)) * Math.min(1, dt * 2.4);
  w.glideFactor = rawGlide > 0.992 ? 1 : rawGlide < 0.008 ? 0 : rawGlide;
  w.flukeEffortPct = Math.round((1 - w.glideFactor) * 100);
  checkDescentPhysiologySpotlights(s, runtime, events);

  const targetBpm = spec.computeTargetBpm(w.depth);
  w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2.2);
  w.oxygen = Math.max(
    14,
    w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, s.diver, false, false, w.glideFactor)
  );

  if (s.diver === 'narwhal') {
    const laser = computeNarwhalLaserSonar(w.depth, goalDepth, null, false);
    s.sonarLabel = goingUp ? 'Ice Lead Scan' : laser.label;
  } else if (s.diver === 'weddell') {
    const trill = computeWeddellTrillStatus(w.depth, false, false);
    s.sonarLabel = goingUp ? 'Ice Recon' : trill.label;
  } else if (s.diver === 'leatherback') {
    // Turtles do not echolocate: no clicks, sonar rings or spermaceti (plans/fixed/known-text-leaks Group 5).
    s.sonarLabel = 'Sight';
    w.sonarActive = false;
  } else if (s.diver === 'penguin') {
    s.sonarLabel = 'Corneal Vision 👁️';
  } else if (s.diver === 'seal') {
    const sense = computeWhiskerTracking(w.depth, goalDepth, null, false);
    s.sonarLabel = goingUp ? 'Shallow Recon 👁️' : sense.label;
    w.whiskerGlow = sense.active ? 0.5 : 0;
  } else if (s.diver === 'bluefin_tuna') {
    s.sonarLabel = 'Sharp Vision';
    w.grooveFold = 1;
    w.jawOpen = 0.22;
    const ambient = spec.computeWaterTemp?.(w.depth) ?? 15;
    w.heartTempC = ambient;
    w.muscleTempC = Math.max(ambient + 6, 22);
  } else if (s.diver === 'beaked_whale') {
    if (w.depth < 475) {
      s.sonarLabel = 'Radio Silence (< ~475 m)';
      w.sonarActive = false;
    } else {
      s.sonarLabel = 'Echolocation';
      w.sonarActive = true;
      s.sonarTimer -= dt;
      if (s.sonarTimer <= 0) {
        s.sonarTimer = 0.38;
        emitSonar(s, pxPerMeter, w, false, Math.min(1, (w.depth - 475) / 1000), events);
      }
    }
  } else {
    const targetCool = w.depth > 150 ? 1 : 0;
    w.spermacetiCool += (targetCool - w.spermacetiCool) * Math.min(1, dt * 1.4);
    const echo = computeDescentEcholocation(w.depth, Math.max(w.depth + 80, goalDepth));
    s.sonarLabel = echo.active ? echo.label : 'Searching';
    if (echo.active) {
      s.sonarTimer -= dt;
      if (s.sonarTimer <= 0) {
        s.sonarTimer = Math.max(0.45, echo.clickInterval);
        emitSonar(s, pxPerMeter, w, false, echo.proximity * 0.6, events);
      }
    }
  }

  if (s.repositionWaypoint !== null && Math.abs(w.depth - s.repositionWaypoint) <= 10) {
    s.repositionWaypoint = null;
    s.phaseTimer = 0;
    events.push({ kind: 'sync_mission_hud' });
    const stepNum = Math.min(s.foragingStops.length, s.currentStopIndex + 1);
    addPopup(s, w.x + 65, w.depth - 8, 'Diving Back Down! ⬇️', '#38e8ff');
    const art = /^[aeiou]/i.test(s.targetPreyData.name) ? 'an' : 'a';
    events.push({
      kind: 'story',
      icon: '⬇️',
      phase: `DIVING TO NEXT PREY • HUNT ${stepNum}/${s.foragingStops.length}`,
      title: `Heading Back Down for ${s.targetPreyData.name}!`,
      text: `After coming up closer toward bright sunlit waters, our ${spec.repositionNoun} dives smoothly down toward ${s.targetDepth} m to track ${art} ${s.targetPreyData.name}!`,
    });
    return;
  }

  const preyFloorAhead =
    approachingShelf && s.bathymetry
      ? computeBathymetryBaseDepthAtX(
          s.bathymetry,
          s.seafloorDepth ?? OPEN_OCEAN_TRENCH_DEPTH,
          w.x + 265
        )
      : s.targetDepth + 14;
  const shelfReady =
    !approachingShelf ||
    (w.x >= shelfCrestX - 160 && Math.abs(preyFloorAhead - (s.targetDepth + 14)) <= 30) ||
    s.phaseTimer >= 12;
  if (s.repositionWaypoint === null && Math.abs(w.depth - s.targetDepth) <= 14 && s.prey && shelfReady) {
    beginForagingCurrentStop(s, events);
  }
}

export function updateSleeping(
  s: SimulationState,
  dt: number,
  centerX: number,
  runtime: SimRuntime,
  events: SimEvent[],
  rng: () => number
): void {
  const w = s.whale;
  const spec = getDiverSpec(s.diver);
  const p = Math.min(1, s.phaseTimer / spec.kinematics.sleepDurationSec);

  if (s.phaseTimer >= 1.4 && !s.triggeredMilestones.has('sleep_adaptation')) {
    const sleepMeta: Record<
      DiverSpecies,
      { badge: string; accent: string; title: string; text: string }
    > = {
      narwhal: {
        badge: 'Half-Brain Rest 🧠💤',
        accent: '#a5b4fc',
        title: 'Unihemispheric Half-Brain Arctic Sleep!',
        text: 'One brain hemisphere rests while the other stays alert to monitor sea-ice leads, predators, and breathing rhythm—switching sides every few minutes!',
      },
      weddell: {
        badge: 'Under-Ice Ice-Hole Nap',
        accent: '#a5f3fc',
        title: 'Weddell Seal Naps Just Beneath Its Breathing Hole!',
        text: 'Suspended safely under Antarctic fast ice, the seal drops heart rate into energy-saving slumber right below its ice-sawed airway.',
      },
      seal: {
        badge: 'Upside-Down REM Spiral 💤',
        accent: '#a5f3fc',
        title: 'Belly-Up Corkscrew REM Sleep at 300 m!',
        text: 'Far below surface sharks and killer whales, elephant seals enter REM sleep upside-down while drifting in slow sinking spirals!',
      },
      whale: {
        badge: 'Vertical Logging Pod 💤',
        accent: '#a5f3fc',
        title: 'Sperm Whales Bob Nose-Up in Vertical Sleep!',
        text: 'Resting nearly motionless vertically below surface waves, sperm whales take deep 10–15 minute power naps—among the shortest sleepers in nature.',
      },
      penguin: {
        badge: '4s Ice-Shelf Micro-Naps 💤',
        accent: '#fde68a',
        title: 'Emperor Penguins Take 4-Second Microsleeps on Sea Ice!',
        text: 'Never sleeping underwater, Emperor penguins rest atop the snow shelf in rapid 4-second microsleeps—blinking awake to watch the Leopard seal below.',
      },
      leatherback: {
        badge: 'Resting drift',
        accent: '#a5f3fc',
        title: 'Calm Pelagic Rest in Shallow Shelf Water',
        text: 'Leatherbacks rarely stop swimming for long. When they do rest, scientists think they drift quietly in shallow water near neutral buoyancy.',
      },
      beaked_whale: {
        badge: 'Shallow recovery dive',
        accent: '#a5f3fc',
        title: 'Silent Shallow Recovery & Night Rest',
        text: 'Between deep dives, whales perform silent shallow dives (50–800 m, median ~280 m) whose exact role remains debated, and rest more near the surface at night.',
      },
      bluefin_tuna: {
        badge: 'Steady Ram-Cruise',
        accent: '#7dd3fc',
        title: '24/7 Obligate Ram Ventilation',
        text: 'As obligate ram ventilators, bluefin never stop swimming—even at night they keep gliding or hunting in the dark to keep water flowing over their gills.',
      },
    };
    const meta = sleepMeta[s.diver];
    triggerPhenomenonSpotlight(s, runtime, events, {
      id: 'sleep_adaptation',
      badgeText: meta.badge,
      accent: meta.accent,
      radiusPx: 86,
      anchor: { kind: 'hero_part', part: 'body' },
      priority: 'high',
      category: 'behavior',
      storyIcon: s.diver === 'leatherback' ? '🌊' : '💤',
      storyPhase: `SLEEP ADAPTATION • ${spec.bioCard.name.toUpperCase()}`,
      storyTitle: meta.title,
      storyText: meta.text,
    });
  }

  if (s.diver === 'narwhal') {
    w.upsideDown = false;
    w.facing = 1;
    w.x += (centerX - w.x) * Math.min(1, dt * 1.6);
    const bob = s.sleepDepth + Math.sin(s.time * 0.55) * 0.5;
    w.depth += (bob - w.depth) * Math.min(1, dt * 2.0);
    w.angle += (Math.sin(s.time * 0.4) * 0.04 - w.angle) * Math.min(1, dt * 2.5);
    w.swimFreq = 0.8;
    w.sleepHemisphere = Math.floor(s.phaseTimer / 2.2) % 2 === 0 ? 'left' : 'right';
    w.bpm += (spec.computeTargetBpm(w.depth, { sleeping: true }) - w.bpm) * Math.min(1, dt * 2.5);
    w.oxygen = Math.max(20, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, 'narwhal', true, false));
    s.sonarLabel = `Half-Brain (${w.sleepHemisphere === 'left' ? 'L' : 'R'} Sleep)`;

    if (rng() < 0.06) {
      addPopup(s, w.x + 40, w.depth - 8, '🧠💤', '#a5b4fc');
    }
  } else if (s.diver === 'weddell') {
    w.upsideDown = false;
    w.facing = 1;
    w.x += (centerX - w.x) * Math.min(1, dt * 1.8);
    const bob = s.sleepDepth + Math.sin(s.time * 0.7) * 0.45;
    w.depth += (bob - w.depth) * Math.min(1, dt * 2.2);
    w.angle += (-0.28 + Math.sin(s.time * 0.5) * 0.05 - w.angle) * Math.min(1, dt * 2.8);
    w.swimFreq = 0;
    w.bpm += (spec.computeTargetBpm(w.depth, { sleeping: true }) - w.bpm) * Math.min(1, dt * 2.5);
    w.oxygen = Math.max(20, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, 'weddell', true, false));
    s.sonarLabel = 'Under-Ice Nap';

    if (rng() < 0.06) {
      addPopup(s, w.x + (rng() - 0.5) * 35, w.depth - 7, '💤', '#a5f3fc');
    }
  } else if (s.diver === 'penguin') {
    w.upsideDown = false;
    w.facing = 1;
    w.depth = 0;
    w.penguinPose = 'stand';
    w.penguinAirLiftPx = 0;
    w.x += (s.cameraX + centerX + 120 - w.x) * Math.min(1, dt * 3.5);
    w.angle += (0 - w.angle) * Math.min(1, dt * 5);
    w.swimFreq = 0;
    w.bpm += (spec.computeTargetBpm(0, { sleeping: true }) - w.bpm) * Math.min(1, dt * 2.5);
    w.oxygen = Math.min(100, w.oxygen + dt * 5);
    const napCycle = s.phaseTimer % 4.0;
    w.penguinEyesClosed = napCycle < 2.8;
    s.sonarLabel = w.penguinEyesClosed ? '4s Microsleep 💤' : 'Alert Watch 👁️';
    if (w.penguinEyesClosed && rng() < 0.055) {
      addPopup(s, w.x + 14, -14, '💤', '#fde68a');
    }
  } else if (s.diver === 'seal') {
    w.upsideDown = p > 0.14 && p < 0.90;
    w.depth += 10 * dt;
    w.x = centerX + Math.sin(p * Math.PI * 3.5) * 62;
    w.angle = -0.35 + Math.cos(p * Math.PI * 3.5) * 0.22;
    w.swimFreq = 0;
    w.bpm += (spec.computeTargetBpm(w.depth, { sleeping: true }) - w.bpm) * Math.min(1, dt * 3);
    w.oxygen = Math.max(18, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, 'seal', true, false));
    s.sonarLabel = '💤 REM Drift Sleep';

    if (rng() < 0.08) {
      addPopup(s, w.x + (rng() - 0.5) * 40, w.depth - 8, '💤', '#a5f3fc');
    }
  } else if (s.diver === 'leatherback') {
    w.upsideDown = false;
    w.facing = 1;
    w.x += (centerX - w.x) * Math.min(1, dt * 1.5);
    const swellBob = s.sleepDepth + Math.sin(s.time * 0.45) * 0.65;
    w.depth += (swellBob - w.depth) * Math.min(1, dt * 2.0);
    const gentleRestTilt = -0.05 + Math.sin(s.time * 0.4) * 0.04;
    w.angle += (gentleRestTilt - w.angle) * Math.min(1, dt * 3.0);
    w.swimFreq = 0.55;
    w.bpm += (spec.computeTargetBpm(w.depth, { sleeping: true }) - w.bpm) * Math.min(1, dt * 2.2);
    w.oxygen = Math.max(22, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, 'leatherback', true, false));
    s.sonarLabel = 'Resting drift';
  } else if (s.diver === 'bluefin_tuna') {
    // Obligate ram ventilator: continuous forward swimming (~3-6 km/h) with mouth parted, never stopping motionless
    w.upsideDown = false;
    w.facing = 1;
    w.x += 95 * dt;
    s.cameraX = Math.max(0, w.x - centerX);
    const bob = s.sleepDepth + Math.sin(s.time * 0.7) * 1.2;
    w.depth += (bob - w.depth) * Math.min(1, dt * 1.8);
    w.angle += (Math.cos(s.time * 0.7) * 0.05 - w.angle) * Math.min(1, dt * 2.5);
    w.swimFreq = 1.6;
    w.jawOpen = 0.22;
    w.grooveFold = 0.25;
    w.finLockProgress = 0;
    const ambient = spec.computeWaterTemp?.(w.depth) ?? 19;
    w.heartTempC = ambient;
    w.muscleTempC = Math.max(ambient + 5, 23);
    w.bpm += (spec.computeTargetBpm(w.depth, { sleeping: true }) - w.bpm) * Math.min(1, dt * 2.2);
    w.oxygen = Math.max(20, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, 'bluefin_tuna', true, false));
    s.sonarLabel = 'Steady Ram-Cruise';
  } else {
    w.upsideDown = false;
    w.facing = 1;
    w.x += (centerX - w.x) * Math.min(1, dt * 1.5);
    const swellBob = s.sleepDepth + Math.sin(s.time * 0.5) * 0.55;
    w.depth += (swellBob - w.depth) * Math.min(1, dt * 2.0);
    const naturalRestTilt = -1.48 + Math.sin(s.time * 0.42) * 0.055;
    w.angle += (naturalRestTilt - w.angle) * Math.min(1, dt * 3.0);
    w.swimFreq = 0;
    w.bpm += (spec.computeTargetBpm(w.depth, { sleeping: true }) - w.bpm) * Math.min(1, dt * 2.2);
    w.oxygen = Math.max(18, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, 'whale', true, false));
    s.sonarLabel = '💤 Passive Drift Sleep';

    if (rng() < 0.055) {
      addPopup(s, w.x + (rng() < 0.5 ? -85 : 85), w.depth - 6, '💤', '#a5f3fc');
    }
  }

  if (p >= 1) {
    w.upsideDown = false;
    w.penguinEyesClosed = false;
    s.phase = 'ASCENDING';
    s.phaseTimer = 0;
    const { popupText, popupColor, banner } = spec.story.sleepWake;
    const popupDx = s.diver === 'whale' ? -140 : 0;
    const popupDy = s.diver === 'whale' ? 14 : s.diver === 'seal' ? -10 : -8;
    addPopup(s, w.x + popupDx, w.depth + popupDy, popupText, popupColor);
    const wakeBanner = banner(w.depth);
    events.push({
      kind: 'story',
      icon: wakeBanner.icon,
      phase: wakeBanner.phase,
      title: wakeBanner.title,
      text: wakeBanner.text,
    });
  }
}

export function updateHunting(
  s: SimulationState,
  dt: number,
  centerX: number,
  pxPerMeter: number,
  runtime: SimRuntime,
  events: SimEvent[],
  rng: () => number
): void {
  const w = s.whale;
  const prey = s.prey;
  if (!prey) return;

  const spec = getDiverSpec(s.diver);
  const struggleLevel = s.targetPreyData.struggleLevel;
  const isEpic = struggleLevel === 'epic';
  const isSquid = s.targetPreyData.id.includes('squid');
  const huntDur = s.huntDuration || 7.5;
  const p = Math.min(1, s.phaseTimer / huntDur);

  w.oxygen = Math.max(14, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, s.diver, false, true));
  const huntBpm = spec.computeTargetBpm(w.depth, { chasing: true });
  w.bpm += (huntBpm - w.bpm) * Math.min(1, dt * 2);
  w.swimFreq = spec.kinematics.huntSwimFreq;
  w.facing = 1;

  const noseX = w.x + spec.noseOffsetPx;
  if (s.diver === 'narwhal') {
    const distPx = Math.hypot(prey.x - noseX, (prey.depth - w.depth) * pxPerMeter);
    const laser = computeNarwhalLaserSonar(w.depth, s.targetDepth, distPx, prey.caught);
    s.sonarLabel = laser.label;
    if (!prey.caught) {
      s.sonarTimer -= dt;
      if (s.sonarTimer <= 0) {
        s.sonarTimer = laser.clickInterval;
        w.sonarFlash = 1;
        events.push({ kind: 'sound_narwhal_click', isBuzz: laser.isBuzz });
      }
      // Tusk-tap visual parameters (documented: Arctic cod only, per narwhalTuskTapsPrey)
      const TUSK_SPARKLE_COUNT = 14;
      const TUSK_POPUP_DEPTH_OFFSET_PX = 12;
      const TUSK_SPOTLIGHT_RADIUS_PX = 78;

      if (p > 0.56 && p < 0.70 && !prey.inked) {
        prey.inked = true;
        if (narwhalTuskTapsPrey(s.targetPreyData.id)) {
          w.tuskPulse = 1.0;
          events.push({ kind: 'sound', sound: 'tusk_tap' });
          emitSparkles(s, pxPerMeter, prey.x, prey.depth, '#f5b942', TUSK_SPARKLE_COUNT, rng);
          if (s.episode !== null || s.triggeredMilestones.has('species_skill')) {
            addPopup(s, prey.x, prey.depth - TUSK_POPUP_DEPTH_OFFSET_PX, 'Tusk-Tap Stun! ⚡', '#f5b942');
          } else {
            triggerPhenomenonSpotlight(s, runtime, events, {
              id: 'species_skill',
              badgeText: 'Tusk-Tap Stun! ⚡',
              accent: '#f5b942',
              radiusPx: TUSK_SPOTLIGHT_RADIUS_PX,
              anchor: { kind: 'hero_part', part: 'head' },
              priority: 'high',
              category: 'behavior',
              storyIcon: '🦄',
              storyPhase: 'SPECIES SUPERPOWER • ARCTIC NARWHAL',
              storyTitle: 'Narwhal Tusk-Tap Hydrodynamic Stun!',
              storyText:
                'Closing within inches, the narwhal delivers a sharp precision tap with its spiral tusk—briefly stunning Arctic cod before vacuum-suctioning it whole!',
            });
          }
        }
      }
    }
  } else if (s.diver === 'weddell') {
    const trill = computeWeddellTrillStatus(w.depth, true, prey.caught);
    s.sonarLabel = trill.label;
    if (!prey.caught) {
      s.sonarTimer -= dt;
      if (s.sonarTimer <= 0) {
        s.sonarTimer = 1.65;
        events.push({ kind: 'sound', sound: 'bubble_flush' });
        emitBubbles(s, noseX + 12, w.depth, 7, rng);
        if (s.episode === null && w.depth >= 15 && !s.triggeredMilestones.has('boyle_bubbles')) {
          triggerPhenomenonSpotlight(s, runtime, events, {
            id: 'boyle_bubbles',
            badgeText: "Boyle's Law Bubbles 🫧",
            accent: '#7dd3fc',
            radiusPx: 64,
            anchor: { kind: 'hero_part', part: 'head' },
            priority: 'high',
            category: 'behavior',
            storyIcon: '🫧',
            storyPhase: 'GAS PHYSICS • BOYLE’S LAW',
            storyTitle: 'Bubble Flush Expands as Pressure Drops!',
            storyText:
              'The Weddell Seal blows air into ice crevices to flush out fish—each rising bubble visibly expands as ambient pressure drops (P × V = constant).',
          });
        } else if (rng() < 0.65) {
          addPopup(s, noseX + 26, w.depth - 8, 'Bubble Flush! 🫧', '#7dd3fc');
        }
      }
    }
  } else if (s.diver === 'seal') {
    const distPx = Math.hypot(prey.x - noseX, (prey.depth - w.depth) * pxPerMeter);
    const sense = computeWhiskerTracking(w.depth, s.targetDepth, distPx, prey.caught);
    s.sonarLabel = sense.label;
    w.whiskerGlow = sense.active ? 0.6 + sense.proximity * 0.4 : 0;
  } else if (s.diver === 'penguin') {
    s.sonarLabel = prey.caught ? 'Prey Caught! 🐧' : 'Wing-Torpedo Sight 👁️';
    if (!prey.caught && rng() < 0.28) {
      emitBubbles(s, w.x - 36, w.depth, 1, rng);
    }
  } else if (s.diver === 'leatherback') {
    s.sonarLabel = 'Sight';
  } else if (s.diver === 'bluefin_tuna') {
    w.grooveFold = 1;
    w.jawOpen = Math.max(w.jawOpen, 0.28);
    const ambient = spec.computeWaterTemp?.(w.depth) ?? 15;
    w.heartTempC = ambient;
    w.muscleTempC = Math.max(ambient + 6, 22);
    const distPx = Math.hypot(prey.x - noseX, (prey.depth - w.depth) * pxPerMeter);
    if (!prey.caught && distPx < 220) {
      w.finLockProgress = Math.min(1, (w.finLockProgress ?? 0) + dt * 2.4);
      s.sonarLabel = 'Hydraulic 2nd Dorsal Lock';
    } else {
      w.finLockProgress = Math.max(0, (w.finLockProgress ?? 0) - dt * 1.4);
      s.sonarLabel = prey.caught ? 'Target Captured!' : 'Sharp Vision';
    }
  } else if (s.diver === 'beaked_whale') {
    s.sonarLabel = 'Echolocation';
    w.sonarActive = true;
    w.flipperTuck = 1;
    const distPx = Math.hypot(prey.x - noseX, (prey.depth - w.depth) * pxPerMeter);
    if (!prey.caught && distPx < 190) {
      w.suctionProgress = Math.min(1, (w.suctionProgress ?? 0) + dt * 1.45);
      w.jawOpen = Math.max(w.jawOpen, 0.82);
    } else if (prey.caught && (w.suctionProgress ?? 0) > 0) {
      w.suctionProgress = Math.max(0, (w.suctionProgress ?? 0) - dt * 0.85);
    }
    s.sonarTimer -= dt;
    if (s.sonarTimer <= 0 && !prey.caught) {
      s.sonarTimer = distPx < 180 ? 0.28 : 0.55;
      emitSonar(s, pxPerMeter, w, distPx < 180, distPx < 180 ? 0.85 : 0.45, events);
    }
  } else {
    const buzz = computeHuntingBuzz(
      prey.x,
      prey.depth,
      noseX,
      w.depth,
      pxPerMeter,
      prey.caught
    );
    s.sonarLabel = buzz.label;
    s.sonarTimer -= dt;
    if (s.sonarTimer <= 0 && !prey.caught) {
      s.sonarTimer = buzz.buzzInterval;
      emitSonar(s, pxPerMeter, w, true, 0.75 + buzz.proximity * 0.25, events);
      if (buzz.proximity >= 0.65) {
        triggerPhenomenonSpotlight(s, runtime, events, {
          id: 'acoustic_buzz_trill',
          badgeText: `230 dB Terminal Buzz • ${buzz.buzzKhz} kHz`,
          accent: '#ffd166',
          radiusPx: 80,
          anchor: { kind: 'hero_part', part: 'head' },
          priority: 'high',
          category: 'behavior',
          storyIcon: '📡',
          storyPhase: 'ECHOLOCATION • TERMINAL BUZZ',
          storyTitle: 'Clicks Accelerate Into a Rapid Hunting Terminal Buzz!',
          storyText:
            'Closing on prey in zero light, the Sperm Whale fires hundreds of 230 dB clicks per second—turning discrete pings into high-definition sonar video!',
        });
      }
    }
  }

  const mouthOffset = getDiverMouthOffset(s.diver);
  const stage2Start = struggleLevel === 'none' ? 0.76 : 0.72;
  const stage3At = struggleLevel === 'none' ? 0.88 : 0.90;

  if (prey.visible && !prey.caught) {
    prey.revealAlpha = Math.min(1, (prey.revealAlpha ?? 0) + dt / 0.75);
  }

  if (p < stage2Start) {
    const chaseT = p / stage2Start;
    prey.facing = 1;

    if (isSquid) {
      const jet = computeSquidJetCycle(s.phaseTimer, 1.05);
      prey.mantleExpand = jet.mantleExpand;
      const baseSpeed = isEpic ? 96 : 82;
      prey.x += baseSpeed * jet.speedMultiplier * dt;
      if (isEpic) {
        const evasionOffset =
          Math.sin(s.phaseTimer * 2.4) * 19 + Math.cos(s.phaseTimer * 4.1) * 7;
        prey.depth = Math.max(25, s.targetDepth + evasionOffset);
      } else {
        prey.depth = s.targetDepth + Math.sin(s.phaseTimer * 3.8) * (jet.isJetting ? 8 : 3.5);
      }

      if (jet.isJetting && !prey.lastJetBurst) {
        prey.lastJetBurst = true;
        emitSplash(s, pxPerMeter, prey.x - 16, prey.depth, 4, rng);
      } else if (!jet.isJetting) {
        prey.lastJetBurst = false;
      }
    } else if (s.targetPreyData.habitat === 'benthic' && s.seafloorDepth !== null) {
      const preyBaseFloor =
        s.bathymetry && s.bathymetry.length > 0
          ? computeBathymetryBaseDepthAtX(s.bathymetry, s.seafloorDepth, prey.x)
          : s.seafloorDepth;
      const motion = computeBenthicPreyMotion(
        s.targetPreyData.id,
        prey.x,
        s.phaseTimer,
        preyBaseFloor,
        pxPerMeter
      );
      prey.x += motion.speedPxPerSec * dt;
      prey.depth = motion.depth;
      prey.angle = motion.pitchRad;
      prey.mantleExpand = motion.mantleExpand;
      prey.hopJetting = motion.isBursting;
      if (motion.kickSilt && rng() < 0.25) {
        emitSiltCloud(s, pxPerMeter, prey.x - 10, preyBaseFloor, 2, rng);
      }
    } else {
      prey.x += 90 * dt;
      prey.depth = s.targetDepth + Math.sin(s.phaseTimer * 2.6) * 7;
      prey.angle = 0;
      prey.hopJetting = false;
    }

    const initialGap = prey.spawnGapPx ?? 320;
    // Smoothstep (0 value & 0 slope at chaseT=0) so hunter velocity & camera have zero jerk at lock-on
    const accelChase = chaseT * chaseT * (3 - 2 * chaseT);
    const targetGap = initialGap * (1 - accelChase) + mouthOffset * accelChase;
    const desiredX = prey.x - targetGap;
    w.x = Math.max(w.x + 64 * dt, w.x + (desiredX - w.x) * Math.min(1, dt * 6.0));
    const startFreq = spec.kinematics.repositionSwimFreq;
    w.swimFreq =
      startFreq +
      (spec.kinematics.huntSwimFreq * 1.15 - startFreq) * accelChase;
    w.upsideDown = isEpic && p >= stage2Start - 0.14;

    if (s.targetPreyData.habitat === 'benthic' && s.seafloorDepth !== null) {
      const benthic = computeBenthicDiverTarget(
        s.diver,
        w.scale,
        w.x,
        prey.depth,
        chaseT,
        s.phaseTimer,
        s.seafloorDepth,
        pxPerMeter
      );
      const prevDepth = w.depth;
      const maxHuntStep = 55 * dt;
      const rawStep = (benthic.targetDepth - w.depth) * Math.min(1, dt * 3.8);
      w.depth += Math.max(-maxHuntStep, Math.min(maxHuntStep, rawStep));
      w.depth = applySafeFloorClearance(w.depth, benthic.maxSafeDepth, dt);

      const verticalRate = (w.depth - prevDepth) / Math.max(0.001, dt);
      const targetAngle = Math.max(
        -0.18,
        Math.min(0.22, benthic.targetPitchRad + verticalRate * 0.006)
      );
      w.angle += (targetAngle - w.angle) * Math.min(1, dt * 4.5);

      if (benthic.isLunging && rng() < 0.26) {
        emitSiltCloud(s, pxPerMeter, w.x + mouthOffset * 0.5, s.seafloorDepth, 3, rng);
      }
    } else {
      const undulation = Math.sin(s.phaseTimer * 2.0) * 5 * (1 - chaseT);
      const targetDepth = prey.depth + undulation;
      const prevDepth = w.depth;
      const maxHuntStep = 55 * dt;
      const rawStep = (targetDepth - w.depth) * Math.min(1, dt * 3.2);
      w.depth += Math.max(-maxHuntStep, Math.min(maxHuntStep, rawStep));
      if (s.seafloorDepth !== null) {
        const pelagicFloorGuard = computeBenthicDiverTarget(
          s.diver,
          w.scale,
          w.x,
          prey.depth,
          0,
          s.phaseTimer,
          s.seafloorDepth,
          pxPerMeter
        );
        w.depth = applySafeFloorClearance(w.depth, pelagicFloorGuard.maxSafeDepth, dt);
      }

      const verticalRate = (w.depth - prevDepth) / Math.max(0.001, dt);
      const targetAngle = Math.max(-0.2, Math.min(0.2, verticalRate * 0.014));
      w.angle += (targetAngle - w.angle) * Math.min(1, dt * 5);
    }

    w.jawOpen = p > 0.52 ? Math.min(1, (p - 0.52) / 0.18) : 0;

    // Keep camera smoothly continuous with FORAGING (zero offset at chaseT=0) before leading toward intercept
    const camFocusX = w.x + (prey.x - w.x) * (0.45 * accelChase);
    const targetCamX = Math.max(0, camFocusX - centerX);
    s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 4.5);
  } else if (p < stage3At) {
    if (!prey.inked) {
      prey.inked = true;
      emitSparkles(
        s,
        pxPerMeter,
        prey.x,
        prey.depth,
        isEpic ? '#ff3864' : '#38e8ff',
        isEpic ? 32 : struggleLevel === 'none' ? 12 : 20,
        rng
      );
      if ((prey.data.id === 'glass_squid' || prey.data.id === 'warty_squid') && prey.depth > 220) {
        emitSparkles(s, pxPerMeter, prey.x, prey.depth, '#22d3ee', 14, rng);
      }
      if (s.diver === 'leatherback') {
        triggerSpotlightOrPopup(
          s,
          runtime,
          events,
          {
            id: 'prey_capture_evasion',
            badgeText: 'Spiky Throat Locks It! 🐢',
            accent: '#5bf5c8',
            radiusPx: 74,
            anchor: { kind: 'world', x: prey.x, depth: prey.depth },
            priority: 'high',
            category: 'behavior',
            storyIcon: '🐢',
            storyPhase: 'CAPTURE BIO-MECHANICS • ESOPHAGEAL PAPILLAE',
            storyTitle: 'Backward Throat Spines Lock Slippery Prey!',
            storyText: getDiverInteraction(s.targetPreyData, s.diver),
          },
          prey.x,
          prey.depth - 12,
          'Spiky Throat Locks It! 🐢',
          '#5bf5c8'
        );
      } else if (struggleLevel === 'none' && s.diver !== 'bluefin_tuna') {
        triggerSpotlightOrPopup(
          s,
          runtime,
          events,
          {
            id: 'prey_capture_evasion',
            badgeText: 'Instant Suction Slurp 😮',
            accent: '#5bf5c8',
            radiusPx: 74,
            anchor: { kind: 'world', x: prey.x, depth: prey.depth },
            priority: 'high',
            category: 'behavior',
            storyIcon: '😮',
            storyPhase: 'CAPTURE BIO-MECHANICS • SUCTION FEEDING',
            storyTitle: 'Rapid Tongue Piston Creates Instant Suction!',
            storyText:
              'Without grasping teeth, polar divers expand their throat and retract their tongue in milliseconds—drawing prey cleanly inside via negative water pressure.',
          },
          prey.x,
          prey.depth - 12,
          'Instant Suction Slurp! 😮',
          '#5bf5c8'
        );
      } else {
        const evasionTitle = isSquid
          ? 'Mantle Jet-Burst & Bioluminescent Ink Defense!'
          : s.targetPreyData.habitat === 'benthic'
            ? 'Benthic Silt Burst & Ambush Strike!'
            : 'High-Speed Prey Struggle & Capture!';
        const evasionBadge = isSquid
          ? 'Squid Jet & Ink Burst ⚡'
          : s.targetPreyData.habitat === 'benthic'
            ? 'Benthic Silt Strike ⚡'
            : 'Prey Capture Struggle ⚡';
        triggerSpotlightOrPopup(
          s,
          runtime,
          events,
          {
            id: 'prey_capture_evasion',
            badgeText: evasionBadge,
            // On a phone the tuna's catch has one message: "Caught …".
            hideBadgeOnPhones: s.diver === 'bluefin_tuna',
            accent: '#ffd166',
            radiusPx: 78,
            anchor: { kind: 'world', x: prey.x, depth: prey.depth },
            priority: 'high',
            category: 'behavior',
            storyIcon: '⚡',
            storyPhase: 'CAPTURE & EVASION BIO-MECHANICS',
            storyTitle: evasionTitle,
            storyText: getDiverInteraction(s.targetPreyData, s.diver),
          },
          prey.x,
          prey.depth - 14,
          isEpic ? 'Caught! Colossal Squid Fights Back! ⚡' : 'Caught! Prey Twists in Jaws! ⚡',
          '#ffd166'
        );
      }
      if (isEpic) {
        events.push({
          kind: 'story',
          icon: '⚡',
          phase: 'MOUTH CATCH & FIGHT-BACK!',
          title: 'Caught in Jaws — Thrashing in the Dark!',
          text: getDiverInteraction(s.targetPreyData, s.diver),
        });
      }
    }

    const struggleIntensity = struggleLevel === 'epic' ? 1.0 : struggleLevel === 'medium' ? 0.45 : 0.08;
    w.upsideDown = isEpic && p < stage3At - 0.04;
    w.x += (68 + Math.sin(s.time * 11.3) * 42 * struggleIntensity + Math.cos(s.time * 17.7) * 20 * struggleIntensity) * dt;
    const vertScale = s.seafloorDepth !== null ? 0.45 : 1;
    w.depth += (Math.sin(s.time * 9.4) * 18 + Math.cos(s.time * 15.1) * 11) * struggleIntensity * vertScale * dt;
    const targetAngle =
      (Math.sin(s.time * 13.2) * 0.24 + Math.cos(s.time * 18.7) * 0.12) * struggleIntensity;
    w.angle += (targetAngle - w.angle) * Math.min(1, dt * 8);
    w.jawOpen = struggleLevel === 'none' ? 0.85 : 0.72 + Math.sin(s.time * 22) * 0.22;

    prey.facing = struggleLevel === 'none' ? 1 : Math.sin(s.time * 14) > 0 ? 1 : -1;
    prey.mantleExpand = 0.5 + Math.sin(s.time * 18) * 0.4 * struggleIntensity;
    prey.x = w.x + mouthOffset + Math.sin(s.time * 21) * 7 * struggleIntensity;
    prey.depth = w.depth + 2 + Math.cos(s.time * 19) * 4.5 * struggleIntensity;

    if (s.seafloorDepth !== null) {
      const benthicGuard = computeBenthicDiverTarget(
        s.diver,
        w.scale,
        w.x,
        prey.depth,
        1.0,
        s.phaseTimer,
        s.seafloorDepth,
        pxPerMeter
      );
      w.depth = applySafeFloorClearance(w.depth, benthicGuard.maxSafeDepth, dt);
      w.angle = Math.max(-0.18, Math.min(0.22, w.angle));
      prey.depth = Math.min(
        prey.depth,
        computeSeafloorDepthAtX(s.seafloorDepth, prey.x, pxPerMeter) - 3.2
      );
      prey.angle = 0;
      prey.hopJetting = false;
    }

    if (struggleLevel !== 'none' && rng() < 0.28) {
      emitSparkles(s, pxPerMeter, prey.x, prey.depth, isEpic ? '#ff3864' : '#7ef9ff', 3, rng);
    }
    if (s.seafloorDepth !== null && rng() < 0.26) {
      emitSiltCloud(s, pxPerMeter, prey.x, s.seafloorDepth, 3, rng);
    }

    const targetCamX = Math.max(0, w.x + (s.diver === 'bluefin_tuna' ? 0 : 40) - centerX);
    s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 4.5);
  } else if (!prey.caught) {
    prey.caught = true;
    prey.visible = false;
    w.jawOpen = 0;
    w.upsideDown = false;
    w.angle = 0;
    w.whiskerGlow = 0;
    s.caughtPreyThisTrip.push(s.targetPreyData);
    events.push({ kind: 'discover_prey', preyId: s.targetPreyData.id });
    events.push({ kind: 'sync_mission_hud' });
    emitSparkles(s, pxPerMeter, w.x + mouthOffset, w.depth, '#ffd166', 32, rng);
    events.push({
      kind: 'sound',
      sound:
        s.diver === 'leatherback'
          ? 'leatherback_gulp'
          : s.diver === 'beaked_whale'
            ? 'beaked_suction'
            : s.diver === 'bluefin_tuna'
              ? 'bluefin_hydraulic_burst'
              : 'victory',
    });
    if (s.diver === 'leatherback') {
      w.gulpProgress = 1;
      w.stomachFill = Math.min(0.28, (w.stomachFill ?? 0) + 0.08);
    } else if (s.diver === 'beaked_whale') {
      w.suctionProgress = 1;
      w.stomachFill = Math.min(0.28, (w.stomachFill ?? 0) + 0.09);
      addPopup(s, w.x + 95, w.depth - 42, 'Piston-tongue suction!', '#38e8ff');
    } else if (s.diver === 'bluefin_tuna') {
      w.finLockProgress = 1;
      w.stomachFill = Math.min(0.28, (w.stomachFill ?? 0) + 0.09);
      addPopup(s, w.x - 95, w.depth - 52, 'Hydraulic 2nd Dorsal Lock!', '#38e8ff', true);
    }
    const caughtSoFar = s.caughtPreyThisTrip.length;
    const totalStops = Math.max(1, s.foragingStops.length);
    addPopup(
      s,
      s.diver === 'bluefin_tuna' ? w.x - 105 : w.x + 70,
      s.diver === 'bluefin_tuna' ? w.depth - 52 : w.depth - 12,
      `Caught ${s.targetPreyData.name} (${caughtSoFar}/${totalStops})! 🎉`,
      '#5bf5c8'
    );
    const hasMoreStops = s.currentStopIndex + 1 < s.foragingStops.length;
    events.push({
      kind: 'story',
      icon: '🎉',
      phase: hasMoreStops ? `CATCH ${caughtSoFar} OF ${totalStops} COMPLETE!` : 'FINAL CATCH COMPLETE!',
      title: `Got the ${s.targetPreyData.name}!`,
      text: spec.story.catchComplete(hasMoreStops),
    });
    w.x += 75 * dt;
    const targetCamX = Math.max(0, w.x - centerX);
    s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 4);
  } else {
    if (s.targetPreyData.habitat === 'benthic' && s.seafloorDepth !== null) {
      const cruiseGuard = computeBenthicDiverTarget(
        s.diver,
        w.scale,
        w.x,
        s.targetDepth,
        0,
        s.phaseTimer,
        s.seafloorDepth,
        pxPerMeter
      );
      // Clamp post-catch benthic cruise pull so shelfReady timeouts from deep water never cause a single-frame depth jump.
      const maxCruiseStep = 55 * dt;
      const rawCruiseStep = (cruiseGuard.maxSafeDepth - w.depth) * Math.min(1, dt * 3.0);
      w.depth += Math.max(-maxCruiseStep, Math.min(maxCruiseStep, rawCruiseStep));
      w.depth = applySafeFloorClearance(w.depth, cruiseGuard.maxSafeDepth, dt);
      w.angle += (cruiseGuard.targetPitchRad - w.angle) * Math.min(1, dt * 4);
    } else {
      w.angle += (0 - w.angle) * Math.min(1, dt * 4);
    }
    w.x += 75 * dt;
    const targetCamX = Math.max(0, w.x - centerX);
    s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 4);
  }

  if (p >= 1) {
    w.facing = 1;
    w.upsideDown = false;
    w.jawOpen = 0;
    w.whiskerGlow = 0;

    if (s.currentStopIndex + 1 < s.foragingStops.length) {
      const prevDepth = Math.round(w.depth);
      s.currentStopIndex += 1;
      const nextStop = s.foragingStops[s.currentStopIndex]!;
      s.targetPreyData = nextStop.preyData;
      s.targetDepth = nextStop.depth;
      s.huntDuration = nextStop.huntDuration;
      s.foragingDuration = nextStop.foragingDuration ?? computeForagingDuration(s.currentStopIndex);
      const nextGoal = nextStop.climbCloserDepth ?? nextStop.depth;
      const estTravelRate = computeRepositionVerticalRate(
        s.diver,
        Math.abs(nextGoal - w.depth),
        nextGoal < w.depth,
        1
      );
      s.bathymetry = appendBathymetryTransition(
        s.bathymetry,
        w.x,
        w.depth,
        s.seafloorDepth,
        nextStop.depth,
        nextStop.preyData.habitat === 'benthic',
        nextStop.climbCloserDepth,
        estTravelRate,
        nextStop.preyData.habitat === 'benthic' ? SHELF_APPROACH_SPEED_PX : 68,
        pxPerMeter
      );
      if (s.bathymetry && s.bathymetry.length > 0) {
        const localFloor = computeBathymetryBaseDepthAtX(
          s.bathymetry,
          OPEN_OCEAN_TRENCH_DEPTH,
          w.x
        );
        s.seafloorDepth = localFloor < OPEN_OCEAN_TRENCH_DEPTH - 50 ? localFloor : null;
      } else {
        s.seafloorDepth = null;
      }
      s.repositionWaypoint = nextStop.climbCloserDepth;
      s.phase = 'REPOSITIONING';
      s.phaseTimer = 0;
      events.push({ kind: 'sync_mission_hud' });

      const stepNum = s.currentStopIndex + 1;
      const total = s.foragingStops.length;
      const nextArt = /^[aeiou]/i.test(nextStop.preyData.name) ? 'an' : 'a';
      if (s.repositionWaypoint !== null) {
        addPopup(s, w.x + 65, w.depth - 10, 'Climbing Closer to Surface! ⬆️', '#38e8ff', s.diver === 'bluefin_tuna');
        events.push({
          kind: 'story',
          icon: '⬆️',
          phase: `SHALLOW EXCURSION • NEXT CATCH ${stepNum}/${total}`,
          title: 'Swimming Up Closer to the Sunlit Surface!',
          text: `Between catches, our ${spec.repositionNoun} climbs back up toward ~${s.repositionWaypoint} m closer to bright ocean waters before diving after ${nextArt} ${nextStop.preyData.name} at ${nextStop.depth} m!`,
        });
      } else if (nextStop.depth < prevDepth) {
        addPopup(s, w.x + 65, w.depth - 10, `Rising to ${nextStop.depth}m! ⬆️`, '#38e8ff', s.diver === 'bluefin_tuna');
        events.push({
          kind: 'story',
          icon: '⬆️',
          phase: `CLIMBING SHALLOWER • CATCH ${stepNum}/${total}`,
          title: `Rising to ${nextStop.depth} m for ${nextStop.preyData.name}!`,
          text: `Climbing upward from ${prevDepth} m closer toward the surface, our ${spec.storyNoun} scans shallower waters for ${nextArt} ${nextStop.preyData.name}!`,
        });
      } else {
        addPopup(
          s,
          s.diver === 'bluefin_tuna' ? w.x - 65 : w.x + 65,
          s.diver === 'bluefin_tuna' ? w.depth - 18 : w.depth + 10,
          `Diving to ${nextStop.depth}m! ⬇️`,
          '#ffd166',
          s.diver === 'bluefin_tuna'
        );
        events.push({
          kind: 'story',
          icon: '⬇️',
          phase: `DIVING TO NEW LAYER • CATCH ${stepNum}/${total}`,
          title: `Diving Deeper to ${nextStop.depth} m!`,
          text:
            s.diver === 'bluefin_tuna'
              ? `Diving deeper from ${prevDepth} m down to ${nextStop.depth} m in pursuit of ${nextArt} ${nextStop.preyData.name}!`
              : `Following echoes and water wakes deeper from ${prevDepth} m down to ${nextStop.depth} m to stalk ${nextArt} ${nextStop.preyData.name}!`,
        });
      }
      return;
    }

    s.phase = 'ASCENDING';
    s.phaseTimer = 0;
    if (s.diver === 'leatherback' || s.diver === 'beaked_whale' || s.diver === 'bluefin_tuna') {
      events.push({ kind: 'narrate', cueId: getReturnCueId(s.diver, false) });
    }
    const ascentBanner = spec.story.ascentStart;
    events.push({
      kind: 'story',
      icon: ascentBanner.icon,
      phase: ascentBanner.phase,
      title: ascentBanner.title,
      text: ascentBanner.text,
    });
  }
}

export function updatePenguinLeopardSeal(
  s: SimulationState,
  dt: number,
  centerX: number,
  pxPerMeter: number,
  runtime: SimRuntime,
  events: SimEvent[],
  rng: () => number
): void {
  const dodge = s.penguinLeopardDodge;
  if (!dodge || s.diver !== 'penguin' || s.episode !== null) return;

  dodge.active = true;
  dodge.timer += dt;
  const w = s.whale;
  const holeX = s.cameraX + centerX;

  if (!s.isSleepDive) {
    if (s.phase === 'SURFACING' || s.phase === 'COMPLETE') {
      if (dodge.mode === 'chase' || dodge.mode === 'stalk') {
        dodge.mode = 'miss';
        dodge.timer = 0;
        emitBubbles(s, dodge.x + Math.cos(dodge.angle) * 58, dodge.depth, 6, rng);
      }
    } else if (s.phase === 'ASCENDING') {
      if (dodge.mode === 'patrol' && w.depth <= 95 && !dodge.triggered) {
        dodge.mode = 'stalk';
        dodge.timer = 0;
      }
      const distPx = Math.hypot(dodge.x - w.x, (dodge.depth - w.depth) * pxPerMeter);
      if (!dodge.triggered && (w.depth <= 56 || (w.depth <= 85 && distPx < 235))) {
        dodge.triggered = true;
        dodge.mode = 'chase';
        dodge.timer = 0;
        w.microBubbleBoost = 1.0;
        events.push({ kind: 'sound', sound: 'micro_bubble_boost' });
        events.push({ kind: 'narrate', cueId: 'dodge_penguin_leopard' });
        triggerSpotlightOrPopup(
          s,
          runtime,
          events,
          {
            id: 'species_skill',
            badgeText: 'Micro-Bubble Boost • 2× Speed 🫧',
            accent: '#38e8ff',
            radiusPx: 78,
            anchor: { kind: 'hero_part', part: 'body' },
            priority: 'high',
            category: 'behavior',
            storyIcon: '🫧',
            storyPhase: 'HYDRODYNAMICS • LEOPARD SEAL CHASE',
            storyTitle: 'Plumage Micro-Bubbles Outrun the Leopard Seal!',
            storyText:
              'As the patrolling Leopard seal surges in to intercept, our Emperor penguin flushes trapped feather air into twin micro-bubble ribbons—doubling speed to rocket onto the ice!',
          },
          w.x,
          w.depth - 8,
          '2× Micro-Bubble Turbo! 🫧',
          '#38e8ff'
        );
      }
    }
  }

  if (dodge.mode === 'patrol') {
    if (w.depth > 120) {
      dodge.x = Math.max(holeX - 245, Math.min(holeX + 245, dodge.x));
    }
    const minX = holeX - 245;
    const maxX = holeX + 245;
    const speedPx = 76;
    const dir = dodge.vx >= 0 ? 1 : -1;
    let targetVx = dir * speedPx;
    if (dodge.x > maxX) targetVx = -speedPx;
    else if (dodge.x < minX) targetVx = speedPx;
    dodge.vx += (targetVx - dodge.vx) * Math.min(1, dt * 3.5);
    const patrolDepth = 23 + Math.sin(s.time * 1.15) * 4.5;
    dodge.vDepth += ((patrolDepth - dodge.depth) * 1.8 - dodge.vDepth) * Math.min(1, dt * 3.2);
    dodge.x += dodge.vx * dt;
    dodge.depth = Math.max(12, Math.min(48, dodge.depth + dodge.vDepth * dt));
    dodge.jawOpen += (0 - dodge.jawOpen) * Math.min(1, dt * 6);
  } else if (dodge.mode === 'stalk') {
    const interceptX = w.x + (dodge.x >= w.x ? 70 : -70);
    const interceptDepth = Math.min(44, Math.max(18, w.depth - 14));
    const dx = interceptX - dodge.x;
    const dd = interceptDepth - dodge.depth;
    const desiredVx = Math.max(-155, Math.min(155, dx * 1.9));
    const desiredVd = Math.max(-22, Math.min(22, dd * 2.1));
    dodge.vx += (desiredVx - dodge.vx) * Math.min(1, dt * 4.5);
    dodge.vDepth += (desiredVd - dodge.vDepth) * Math.min(1, dt * 4.5);
    dodge.x += dodge.vx * dt;
    dodge.depth = Math.max(12, Math.min(54, dodge.depth + dodge.vDepth * dt));
    dodge.jawOpen += (0.25 - dodge.jawOpen) * Math.min(1, dt * 4);
  } else if (dodge.mode === 'chase') {
    const chaseOffsetX = dodge.x <= w.x ? -58 : 58;
    const targetX = w.x + chaseOffsetX;
    const targetDepth = Math.max(10, w.depth + 6);
    const dx = targetX - dodge.x;
    const dd = targetDepth - dodge.depth;
    const desiredVx = Math.max(-255, Math.min(255, dx * 3.8));
    const desiredVd = Math.max(-52, Math.min(52, dd * 3.6));
    dodge.vx += (desiredVx - dodge.vx) * Math.min(1, dt * 6);
    dodge.vDepth += (desiredVd - dodge.vDepth) * Math.min(1, dt * 6);
    dodge.x += dodge.vx * dt;
    dodge.depth = Math.max(9.5, dodge.depth + dodge.vDepth * dt);
    const targetJaw = 0.78 + Math.sin(dodge.timer * 10) * 0.16;
    dodge.jawOpen += (targetJaw - dodge.jawOpen) * Math.min(1, dt * 8);
  } else {
    // 'miss': seal snaps shut beneath the ice opening, curves level, and resumes patrol
    if (dodge.timer < 0.75) {
      const coastVx = (dodge.vx >= 0 ? 1 : -1) * Math.max(85, Math.abs(dodge.vx) * 0.85);
      dodge.vx += (coastVx - dodge.vx) * Math.min(1, dt * 3);
      dodge.vDepth += ((10.5 - dodge.depth) * 2.4 - dodge.vDepth) * Math.min(1, dt * 4);
      dodge.jawOpen = Math.max(0, dodge.jawOpen - dt * 2.4);
    } else {
      const patrolDir = dodge.vx >= 0 ? 1 : -1;
      dodge.vx += (patrolDir * 82 - dodge.vx) * Math.min(1, dt * 2.5);
      dodge.vDepth += ((24 - dodge.depth) * 1.6 - dodge.vDepth) * Math.min(1, dt * 3);
      dodge.jawOpen = Math.max(0, dodge.jawOpen - dt * 4);
      if (dodge.timer > 2.2) {
        dodge.mode = 'patrol';
      }
    }
    dodge.x += dodge.vx * dt;
    dodge.depth = Math.max(9.5, Math.min(44, dodge.depth + dodge.vDepth * dt));
  }

  const speedMag = Math.hypot(dodge.vx, dodge.vDepth * pxPerMeter);
  if (speedMag > 6) {
    dodge.angle = Math.atan2(dodge.vDepth * pxPerMeter, dodge.vx);
  }
}
