import { computeOxygenDrainPerSec } from '../data.js';
import { getDiverSpec } from '../divers.js';
import { getReturnCueId } from '../narrator.js';
import type { SimulationState } from '../types.js';
import {
  type SimEvent,
  type SimRuntime,
  addPopup,
  clearActiveSpotlight,
  triggerPhenomenonSpotlight,
} from './runtime.js';
import {
  emitBubbles,
  emitSealBreath,
  emitSonar,
  emitSplash,
  emitSpout,
} from './effects.js';
import { triggerSpotlightOrPopup } from './episodeSpotlights.js';

export function updateBreaching(
  s: SimulationState,
  centerX: number,
  pxPerMeter: number,
  events: SimEvent[],
  rng: () => number
): void {
  const w = s.whale;
  const spec = getDiverSpec(s.diver);
  const isSeal = s.diver === 'seal';
  const dur = spec.kinematics.breachDurationSec;
  const p = Math.min(1, s.phaseTimer / dur);
  const arc = Math.sin(p * Math.PI);
  if (isSeal) {
    w.depth = 3.5 - arc * 5.2 + p * 0.5;
    w.x = centerX - 75 + p * 110;
    w.angle = -0.35 + p * 0.7;
    w.swimFreq = 6.2;
  } else {
    w.depth = 10 - arc * 26 + p * 2;
    w.x = centerX - 90 + p * 120;
    w.angle = -0.7 + p * 1.3;
    w.swimFreq = 6.5;
  }

  if (p > 0.78 && !s.breachSplashed) {
    s.breachSplashed = true;
    emitSplash(s, pxPerMeter, w.x, 0, isSeal ? 18 : 32, rng);
    events.push({ kind: 'sound', sound: 'splash' });
    addPopup(s, w.x, -4, isSeal ? 'Porpoise Splash! 🦭' : 'SPLASH! 🌊', '#74f2ff');
  }

  if (p >= 1) {
    s.breachSplashed = false;
    s.phase = 'BREATHING';
    s.phaseTimer = 0;
    s.breathCount = 0;
    const breathingStory = spec.story.breathing;
    if (breathingStory) {
      events.push({
        kind: 'story',
        icon: breathingStory.icon,
        phase: breathingStory.phase,
        title: breathingStory.title,
        text: breathingStory.text,
      });
    }
  }
}

export function updateBreathing(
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
  const isCalmSleep = s.isSleepDive && spec.calmSleepStart;
  const dur = isCalmSleep
    ? spec.kinematics.calmSleepBreathingDurationSec
    : spec.kinematics.breathingDurationSec;

  if (s.diver === 'penguin') {
    const shelfTargetX = s.cameraX + centerX + (s.isSleepDive ? 120 : -106);
    w.depth = 0;
    w.angle += (0 - w.angle) * Math.min(1, dt * 6);
    w.x += (shelfTargetX - w.x) * Math.min(1, dt * 4);
    w.penguinPose = 'stand';
    w.penguinAirLiftPx = 0;
    w.plumageAirCoat = 1;
    w.microBubbleBoost = 0;
    w.swimFreq = s.isSleepDive ? 1.4 : 2.6;
    w.oxygen = Math.min(100, w.oxygen + dt * 10);
    w.bpm += (spec.surfaceBpm - w.bpm) * Math.min(1, dt * 3);

    if (s.breathCount === 0 && s.phaseTimer >= 0.85) {
      s.breathCount = 1;
      addPopup(s, w.x + 28, -14, spec.story.firstBreathPopup ?? 'Air Sacs 45% O₂! 🫁', '#7dd3fc');
    } else if (!s.isSleepDive && s.breathCount === 1 && s.phaseTimer >= 2.0) {
      s.breathCount = 2;
      addPopup(s, w.x + 28, -14, 'Plumage Air-Coat Sealed! 🫧', '#38e8ff');
    }
  } else if (s.diver === 'bluefin_tuna') {
    w.depth += (18.0 - w.depth) * Math.min(1, dt * 3.5);
    w.angle += (0 - w.angle) * Math.min(1, dt * 4);
    w.x += 135 * dt;
    s.cameraX = Math.max(0, w.x - centerX);
    w.swimFreq = 2.6;
    w.oxygen = Math.min(100, w.oxygen + dt * 8.5);
    w.bpm += (spec.surfaceBpm - w.bpm) * Math.min(1, dt * 2.5);
    w.jawOpen = 0.22;
    w.grooveFold = Math.max(0, (w.grooveFold ?? 0) - dt * 1.5);
    w.finLockProgress = Math.max(0, (w.finLockProgress ?? 0) - dt * 1.5);
    w.heartTempC = spec.computeWaterTemp?.(w.depth) ?? 20;
    w.muscleTempC = 25;
    const nextCueAt = 0.9 + s.breathCount * 2.2;
    if (s.breathCount < 2 && s.phaseTimer >= nextCueAt) {
      s.breathCount += 1;
      addPopup(
        s,
        w.x - 20,
        w.depth - 22,
        s.breathCount === 2 ? '1st Dorsal Folding • Diving' : '24/7 Ram Ventilation',
        '#5bf5c8',
        // On a phone the label or the card already says "24/7".
        s.breathCount !== 2
      );
    }
  } else {
    const breathTargetDepth = s.diver === 'beaked_whale' ? 2.4 : 1.4;
    w.depth += (breathTargetDepth - w.depth) * Math.min(1, dt * 4);
    w.angle += (0 - w.angle) * Math.min(1, dt * 4);
    w.x += (centerX - w.x) * Math.min(1, dt * 1.2);
    w.swimFreq = spec.exhalesBeforeDive ? 2.6 : isCalmSleep ? 1.4 : 2.2;
    w.oxygen = Math.min(100, w.oxygen + dt * 8.5);
    w.bpm += (spec.surfaceBpm - w.bpm) * Math.min(1, dt * 2.5);

    if (spec.exhalesBeforeDive) {
      if (s.breathCount === 0 && s.phaseTimer >= 1.1) {
        s.breathCount = 1;
        addPopup(s, w.x + 60, -12, spec.story.firstBreathPopup ?? 'Loading Blood O₂! 🩸', '#fb7185');
      } else if (s.breathCount === 1 && s.phaseTimer >= 3.2) {
        s.breathCount = 2;
        emitSealBreath(s, pxPerMeter, w, events, rng);
        triggerSpotlightOrPopup(
          s,
          runtime,
          events,
          {
            id: 'exhale_before_dive',
            badgeText: 'Exhale Before Dive • ~50% Air',
            accent: '#5bf5c8',
            radiusPx: 72,
            anchor: { kind: 'hero_part', part: 'head' },
            priority: 'normal',
            category: 'physiology',
            storyIcon: '💨',
            storyPhase: 'SURFACE PREP • BUOYANCY & N₂ DROP',
            storyTitle: 'Seals Exhale ~50% Lung Air Before Diving!',
            storyText:
              'Unlike whales that inhale deep, seals exhale half their lung volume at the surface—cutting buoyancy and lowering nitrogen gas risk from the first meter!',
          },
          w.x + 65,
          -14,
          'EXHALE Before Diving! 💨',
          '#5bf5c8'
        );
      }
    } else if (s.diver === 'leatherback') {
      const nextBreathAt = 1.2 + s.breathCount * 3.0;
      if (s.breathCount < 2 && s.phaseTimer >= nextBreathAt) {
        s.breathCount += 1;
        emitBubbles(s, w.x + 62, 0.5, 4, rng);
        addPopup(
          s,
          w.x + 85,
          -14,
          s.breathCount === 2 ? 'Airway Clear • Diving' : 'Surface Breath',
          '#5bf5c8'
        );
      }
    } else if (s.diver === 'beaked_whale') {
      const nextBreathAt = 1.1 + s.breathCount * 3.4;
      if (s.breathCount < 2 && s.phaseTimer >= nextBreathAt) {
        s.breathCount += 1;
        emitSpout(s, pxPerMeter, w, events, rng);
        addPopup(
          s,
          w.x + 125,
          -34,
          s.breathCount === 2 ? 'Flippers tucked!' : 'Brief Surface Breath',
          '#5bf5c8'
        );
      }
    } else {
      const maxSpouts = isCalmSleep ? 2 : 3;
      const nextSpoutAt = 0.7 + s.breathCount * 1.4;
      if (s.breathCount < maxSpouts && s.phaseTimer >= nextSpoutAt) {
        s.breathCount += 1;
        emitSpout(s, pxPerMeter, w, events, rng);
        const spoutLabel =
          s.breathCount === maxSpouts
            ? '100% Oxygen! Ready! 💨'
            : spec.story.spoutMidLabel ?? 'WHOOSH! 45° Spout! 💨';
        if (!s.popups.some((p) => p.text === spoutLabel)) {
          addPopup(s, w.x + 85, -14, spoutLabel, '#5bf5c8');
        }
      }
    }
  }

  if (s.phaseTimer >= dur) {
    w.oxygen = 100;
    const skipFluking = s.diver === 'bluefin_tuna' || (s.isSleepDive && spec.calmSleepStart);
    s.phase = skipFluking ? 'DESCENDING' : 'FLUKING';
    s.phaseTimer = 0;
    const nextBanner = s.isSleepDive ? spec.story.sleepDiveStart : spec.story.diveStart;
    events.push({
      kind: 'story',
      icon: nextBanner.icon,
      phase: nextBanner.phase,
      title: nextBanner.title,
      text: nextBanner.text,
    });
  }
}

export function updateFluking(
  s: SimulationState,
  centerX: number,
  pxPerMeter: number,
  events: SimEvent[],
  rng: () => number
): void {
  const w = s.whale;
  const spec = getDiverSpec(s.diver);
  const p = Math.min(1, s.phaseTimer / spec.kinematics.flukingDurationSec);

  if (s.diver === 'penguin') {
    const holeX = s.cameraX + centerX;
    if (p < 0.42) {
      const u = p / 0.42;
      w.penguinPose = 'plunge';
      w.x = holeX - 106 * (1 - u);
      w.penguinAirLiftPx = Math.sin(u * Math.PI) * 46;
      w.angle = 0.22 + u * 0.96;
      w.depth = u * u * 3;
      w.swimFreq = spec.kinematics.flukingSwimFreq;
    } else {
      const u = (p - 0.42) / 0.58;
      if (!s.breachSplashed) {
        s.breachSplashed = true;
        emitSplash(s, pxPerMeter, holeX, 0, 18, rng);
        events.push({ kind: 'sound', sound: 'splash' });
      }
      w.penguinPose = 'swim';
      w.penguinAirLiftPx = 0;
      w.x = holeX + u * 26;
      w.angle = 1.18 - u * 0.2;
      w.depth = 3 + u * 23;
      w.swimFreq = spec.kinematics.flukingSwimFreq;
      if (rng() < 0.35) {
        emitBubbles(s, w.x - 32, w.depth, 2, rng);
      }
    }
    if (p >= 1) {
      s.phase = 'DESCENDING';
      s.phaseTimer = 0;
    }
    return;
  }

  w.angle = p * 1.16;
  w.depth = 1.2 + p * p * (s.diver === 'leatherback' ? 5 : 26);
  w.swimFreq = spec.kinematics.flukingSwimFreq;
  if (p > 0.35 && rng() < 0.32) {
    emitSplash(s, pxPerMeter, w.x - spec.kinematics.flukingSplashOffsetPx, 0, 2, rng);
    emitBubbles(s, w.x - spec.kinematics.flukingSplashOffsetPx * 0.35, w.depth + 1.5, 2, rng);
  }
  if (p >= 1) {
    s.phase = 'DESCENDING';
    s.phaseTimer = 0;
  }
}

export function emitWakeTrailParticles(
  state: SimulationState,
  pxPerMeter: number,
  x: number,
  depth: number,
  rng: () => number
): void {
  for (let i = 0; i < 3; i++) {
    const offsetX = 140 + rng() * 190;
    const offsetD = (rng() - 0.5) * 9;
    state.particles.push({
      x: x + offsetX,
      depth: Math.max(12, depth + offsetD),
      vx: -18 - rng() * 24,
      vDepth: ((rng() - 0.5) * 10) / pxPerMeter,
      r: 1.8 + rng() * 2.4,
      color: i % 2 === 0 ? '#7ef9ff' : '#a5f3fc',
      life: 0.85 + rng() * 0.65,
      maxLife: 1.5,
      gravity: 0,
      opacity: 0.42,
      glow: true,
    });
  }
}

export function updateAscending(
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
  const isPenguinSleep = s.isSleepDive && s.diver === 'penguin';
  const isCalmSleep = s.isSleepDive && spec.calmSleepStart;
  const isDeep = !s.isSleepDive && spec.isDeepBout(s.targetDepth);
  if (s.diver === 'leatherback') {
    w.tracheaFlatten = Math.min(1, w.depth / 80);
    w.gulpProgress = Math.max(0, (w.gulpProgress ?? 0) - dt * 0.72);
  }
  const baseAscentRate = s.isSleepDive
    ? spec.kinematics.ascentRate.sleep
    : isDeep
      ? spec.kinematics.ascentRate.deep
      : spec.kinematics.ascentRate.typical;

  if (isPenguinSleep) {
    w.depth = 0;
    w.angle += (0 - w.angle) * Math.min(1, dt * 6);
    w.x += (s.cameraX + centerX + 120 - w.x) * Math.min(1, dt * 4);
    w.penguinPose = 'stand';
    w.penguinAirLiftPx = 0;
    w.penguinEyesClosed = false;
    w.swimFreq = 1.4;
    clearActiveSpotlight(s, runtime, events, false);
    s.phase = 'SURFACING';
    s.phaseTimer = 0;
    const surfBanner = spec.story.surfacing({
      isSleepDive: true,
      sleepDepth: s.sleepDepth,
      caughtCount: 0,
      caughtNames: s.targetPreyData.name,
      maxDepthReached: 0,
    });
    events.push({
      kind: 'story',
      icon: surfBanner.icon,
      phase: surfBanner.phase,
      title: surfBanner.title,
      text: surfBanner.text,
    });
    events.push({ kind: 'narrate', cueId: getReturnCueId(s.diver, true) });
    return;
  }

  if (s.diver === 'penguin' && !s.isSleepDive && (w.microBubbleBoost ?? 0) > 0) {
    w.plumageAirCoat = Math.max(0.22, (w.plumageAirCoat ?? 1) - dt * 0.55);
    if (rng() < 0.78) {
      emitBubbles(s, w.x - 28, w.depth + 2, 2, rng);
    }
  }

  const boostMult = s.diver === 'penguin' && (w.microBubbleBoost ?? 0) > 0 ? 1.85 : 1.0;
  const ascentRate = baseAscentRate * boostMult;
  w.depth = Math.max(0, w.depth - ascentRate * dt);
  if (s.diver === 'bluefin_tuna') {
    w.x += 125 * dt;
    s.cameraX = Math.max(0, w.x - centerX);
  } else {
    const targetAscentX =
      s.diver === 'penguin'
        ? s.cameraX + centerX
        : s.cameraX + centerX + Math.sin(s.time * 0.8) * (s.isSleepDive ? 18 : 50);
    w.x += (targetAscentX - w.x) * Math.min(1, dt * (s.diver === 'penguin' ? 3.4 : 1.8));
  }

  if (isWhaleSleep) {
    const climbFrac = Math.min(1, Math.max(0, 1 - (w.depth - 2) / Math.max(1, s.sleepDepth - 2)));
    const targetAngle = -1.48 * (1 - climbFrac) - 0.14 * climbFrac;
    w.angle += (targetAngle - w.angle) * Math.min(1, dt * 4);
    w.swimFreq = 2.4;
  } else if (s.diver === 'bluefin_tuna') {
    w.angle += ((s.isSleepDive ? -0.18 : -0.46) - w.angle) * Math.min(1, dt * 3);
    w.swimFreq = spec.kinematics.ascentSwimFreq;
    w.finLockProgress = Math.max(0, (w.finLockProgress ?? 0) - dt * 1.4);
    w.grooveFold = Math.max(0.25, (w.grooveFold ?? 0) - dt * 0.6);
    w.jawOpen = 0.22;
    const ambient = spec.computeWaterTemp?.(w.depth) ?? 18;
    w.heartTempC = ambient;
    w.muscleTempC = Math.max(ambient + 6, 22);
  } else if (s.diver === 'beaked_whale') {
    // Shallow silent diagonal ascent (C5): clicks cut off above ~760 m
    w.angle += ((s.isSleepDive ? -0.22 : -0.34) - w.angle) * Math.min(1, dt * 3);
    w.swimFreq = spec.kinematics.ascentSwimFreq;
    w.flipperTuck = 1;
    w.sonarActive = !s.isSleepDive && w.depth > 760;
    if (w.sonarActive) {
      s.sonarTimer -= dt;
      if (s.sonarTimer <= 0) {
        s.sonarTimer = 0.85;
        emitSonar(s, pxPerMeter, w, false, 0.3, events);
      }
    }
  } else {
    w.angle += (-0.95 - w.angle) * Math.min(1, dt * 3);
    w.swimFreq =
      s.diver === 'penguin' && (w.microBubbleBoost ?? 0) > 0
        ? spec.kinematics.ascentSwimFreq * 1.65
        : spec.kinematics.ascentSwimFreq;
  }

  w.spermacetiCool += (0 - w.spermacetiCool) * Math.min(1, dt * 1.4);
  s.sonarLabel =
    s.diver === 'bluefin_tuna'
      ? s.isSleepDive
        ? 'Steady Ram-Cruise'
        : w.depth < 200
          ? 'Heart Rewarming!'
          : 'Bounce-Dive Ascent'
      : s.diver === 'beaked_whale'
      ? w.sonarActive
        ? 'Echolocation'
        : 'Radio Silence'
      : s.diver === 'penguin' && (w.microBubbleBoost ?? 0) > 0
        ? '2× Micro-Bubble Boost! 🫧'
        : spec.kinematics.initialState.defaultSonarLabel;

  const targetBpm = spec.computeTargetBpm(w.depth);
  w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2.5);
  w.oxygen = Math.max(12, w.oxygen - dt * computeOxygenDrainPerSec(w.bpm, s.diver, false, false));

  if (!s.isSleepDive && s.diver !== 'penguin' && s.diver !== 'bluefin_tuna' && w.depth <= 55 && w.depth >= 22 && !s.triggeredMilestones.has('boyle_ascent_release')) {
    s.triggeredMilestones.add('boyle_ascent_release');
    emitBubbles(s, w.x + spec.noseOffsetPx * 0.55, w.depth, 5, rng);
    triggerPhenomenonSpotlight(s, runtime, events, {
      id: 'boyle_bubbles',
      badgeText: "Boyle's Law Expansion 🫧",
      accent: '#7dd3fc',
      radiusPx: 64,
      anchor: { kind: 'hero_part', part: 'head' },
      priority: 'high',
      category: 'behavior',
      storyIcon: '🫧',
      storyPhase: 'GAS PHYSICS • BOYLE’S LAW',
      storyTitle: 'Rising Bubbles Swell Under Lower Pressure!',
      storyText:
        'As trapped air vents on ascent, each bubble physically expands toward the surface because gas volume grows inversely with water pressure (P × V = constant).',
    });
  }

  if (!s.isSleepDive && w.depth <= 160 && !s.triggeredMilestones.has('ascent_light')) {
    s.triggeredMilestones.add('ascent_light');
    const lightBanner = spec.story.ascentLight;
    events.push({
      kind: 'story',
      icon: lightBanner.icon,
      phase: lightBanner.phase,
      title: lightBanner.title,
      text: lightBanner.text,
    });
  }

  if (w.depth <= (s.diver === 'bluefin_tuna' ? 15 : 2)) {
    clearActiveSpotlight(s, runtime, events, false);
    s.phase = 'SURFACING';
    s.phaseTimer = 0;
    w.spermacetiCool = 0;
    if (!isCalmSleep && s.diver !== 'bluefin_tuna') {
      emitSplash(s, pxPerMeter, w.x, 0, spec.exhalesBeforeDive ? 18 : 28, rng);
      events.push({
        kind: 'sound',
        sound: s.diver === 'leatherback' ? 'leatherback_surface_splash' : 'splash',
      });
    }
    if (s.diver === 'bluefin_tuna') {
      addPopup(s, w.x - 40, w.depth - 20, s.isSleepDive ? 'Steady Ram-Cruise' : 'Heart Rewarmed (Kuroshio)', '#5bf5c8');
    } else if (s.diver === 'penguin') {
      addPopup(s, w.x + 30, -24, 'ROCKET +2 m LAUNCH! 🚀', '#38e8ff');
    } else if (spec.exhalesBeforeDive) {
      emitSealBreath(s, pxPerMeter, w, events, rng);
      addPopup(
        s,
        w.x + 70,
        -14,
        s.isSleepDive ? 'Calm Surface Breath! 💨' : 'BIG RECOVERY BREATH! 💨',
        '#5bf5c8'
      );
    } else if (s.diver === 'leatherback') {
      emitBubbles(s, w.x + 60, 0.5, 5, rng);
      addPopup(s, w.x + 70, -14, s.isSleepDive ? 'Resting drift complete' : 'Surfacing for Air', '#5bf5c8');
    } else {
      emitSpout(s, pxPerMeter, w, events, rng);
      addPopup(
        s,
        w.x + 70,
        -14,
        s.isSleepDive ? 'Calm Surface Breath! 💨' : 'BIG RECOVERY BREATH! 💨',
        '#5bf5c8'
      );
    }
    const caughtNames =
      s.caughtPreyThisTrip.length > 0
        ? s.caughtPreyThisTrip.map((item) => item.name).join(', ')
        : s.targetPreyData.name;
    const surfBanner = spec.story.surfacing({
      isSleepDive: s.isSleepDive,
      sleepDepth: s.sleepDepth,
      caughtCount: s.caughtPreyThisTrip.length,
      caughtNames,
      maxDepthReached: s.maxDepthReached,
    });
    events.push({
      kind: 'story',
      icon: surfBanner.icon,
      phase: surfBanner.phase,
      title: surfBanner.title,
      text: surfBanner.text,
    });
    if (s.diver !== 'bluefin_tuna' && !((s.diver === 'leatherback' || s.diver === 'beaked_whale') && !s.isSleepDive)) {
      events.push({ kind: 'narrate', cueId: getReturnCueId(s.diver, s.isSleepDive) });
    }
  }
}

export function updateSurfacing(
  s: SimulationState,
  dt: number,
  centerX: number,
  pxPerMeter: number,
  events: SimEvent[],
  rng: () => number
): void {
  const w = s.whale;
  const spec = getDiverSpec(s.diver);

  if (s.diver === 'penguin') {
    const holeX = s.cameraX + centerX;
    if (s.isSleepDive) {
      w.depth = 0;
      w.angle += (0 - w.angle) * Math.min(1, dt * 5);
      w.x += (holeX + 120 - w.x) * Math.min(1, dt * 4);
      w.penguinPose = 'stand';
      w.penguinAirLiftPx = 0;
      w.penguinEyesClosed = false;
      w.swimFreq = 2.0;
      w.oxygen = Math.min(100, w.oxygen + dt * 10);
      w.bpm += (spec.surfaceBpm - w.bpm) * Math.min(1, dt * 3);
      if (s.phaseTimer >= 2.2) {
        s.phase = 'COMPLETE';
        events.push({ kind: 'experience_complete' });
      }
      return;
    }

    const dur = 4.4;
    w.oxygen = Math.min(100, w.oxygen + dt * 24);
    w.bpm += (spec.surfaceBpm - w.bpm) * Math.min(1, dt * 3);

    if (s.phaseTimer < 1.55) {
      const u = s.phaseTimer / 1.55;
      w.depth = Math.max(0, w.depth * (1 - Math.min(1, dt * 6)));
      w.penguinPose = 'swim';
      w.penguinAirLiftPx = Math.sin(u * Math.PI) * 148;
      const targetX = holeX + u * 118;
      w.x += (targetX - w.x) * Math.min(1, dt * 9);
      w.angle = -1.25 * (1 - u) + 0.22 * u;
      w.swimFreq = 12;
      w.microBubbleBoost = Math.max(0, 1 - u * 1.05);
      if (u < 0.6 && rng() < 0.55) {
        emitSplash(s, pxPerMeter, w.x - 28, Math.max(0, w.depth), 2, rng);
      }
    } else if (s.phaseTimer < 3.05) {
      const u = (s.phaseTimer - 1.55) / 1.5;
      w.depth = 0;
      w.penguinPose = 'slide';
      w.penguinAirLiftPx = 0;
      w.angle = 0;
      const targetX = holeX + 118 + u * 87;
      w.x += (targetX - w.x) * Math.min(1, dt * 9);
      w.swimFreq = 3.2;
      w.microBubbleBoost = 0;
      if (rng() < 0.48) {
        emitSplash(s, pxPerMeter, w.x - 36, 0, 2, rng);
      }
    } else {
      w.depth = 0;
      w.penguinPose = 'stand';
      w.penguinAirLiftPx = 0;
      w.angle = 0;
      w.x += (holeX + 205 - w.x) * Math.min(1, dt * 6);
      w.swimFreq = 6.5;
      w.microBubbleBoost = 0;
      w.plumageAirCoat = Math.min(1, (w.plumageAirCoat ?? 0.3) + dt * 0.45);
    }

    if (s.phaseTimer >= dur) {
      s.secondRecoverySpout = false;
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  const dur = s.isSleepDive ? 2.6 : 3.8;
  const secondSpoutAt = s.isSleepDive ? 1.1 : 1.8;
  if (s.diver === 'bluefin_tuna') {
    w.depth += (15.0 - w.depth) * Math.min(1, dt * 3.0);
    w.x += 130 * dt;
    s.cameraX = Math.max(0, w.x - centerX);
    w.angle += (0 - w.angle) * Math.min(1, dt * 3.5);
    w.oxygen = Math.min(100, w.oxygen + dt * 26);
    w.bpm += (spec.surfaceBpm - w.bpm) * Math.min(1, dt * 3);
    w.swimFreq = s.isSleepDive ? 1.8 : 2.6;
  } else {
    w.depth += (1.2 - w.depth) * Math.min(1, dt * 4);
    w.angle += (0 - w.angle) * Math.min(1, dt * 3.5);
    w.oxygen = Math.min(100, w.oxygen + dt * 26);
    w.bpm += (spec.surfaceBpm - w.bpm) * Math.min(1, dt * 3);
    w.swimFreq = s.isSleepDive ? 1.6 : 2.4;

    if (w.depth > 2.2 && rng() < 0.28) {
      emitBubbles(s, w.x + spec.noseOffsetPx * 0.55, w.depth, 2, rng);
    }

    if (s.phaseTimer > secondSpoutAt && !s.secondRecoverySpout) {
      s.secondRecoverySpout = true;
      if (spec.exhalesBeforeDive) {
        emitSealBreath(s, pxPerMeter, w, events, rng);
      } else if (s.diver === 'leatherback') {
        emitBubbles(s, w.x + 60, 0.5, 5, rng);
        addPopup(s, w.x + 70, -14, s.isSleepDive ? 'Resting drift complete' : 'Surfacing for Air', '#5bf5c8');
      } else {
        emitSpout(s, pxPerMeter, w, events, rng);
      }
    }
  }

  if (s.phaseTimer >= dur) {
    s.secondRecoverySpout = false;
    s.phase = 'COMPLETE';
    events.push({ kind: 'experience_complete' });
  }
}
