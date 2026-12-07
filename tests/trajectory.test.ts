import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PREY_CATALOG,
  WILDLIFE_CATALOG,
  computeBathymetryDepthAtX,
  computeDescentLevelOutFlare,
  computeForagingDuration,
  computeForagingWiggleTarget,
  computeHuntDuration,
  computeSeafloorDepthAtX,
  getDiverBellyClearanceMeters,
  getPreyGuild,
  isWildlifeInDiverRegion,
  pickRandomTrip,
} from '../ts/data.js';
import { DIVER_ORDER, DIVER_SPECS } from '../ts/divers.js';
import { EPISODE_CATALOG, computeDiveProgress } from '../ts/episodes.js';
import {
  createDiveTripState,
  createEpisodeTripState,
  createSimRuntime,
  stepSimulation,
  type SimEvent,
} from '../ts/simEngine.js';
import type { CreatureInstance, DiverSpecies, RareEpisodeId, TripPlan } from '../ts/types.js';

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeSampleCreatures(diver: DiverSpecies, rng: () => number): CreatureInstance[] {
  const regionMatches = WILDLIFE_CATALOG.filter(
    (w) => !w.episodeOnly && isWildlifeInDiverRegion(w, diver)
  ).slice(0, 6);
  return regionMatches.map((data, idx) => ({
    data,
    x: 420 + idx * 140,
    depth: Math.round((data.minDepth + data.maxDepth) * 0.5),
    vx: (idx % 2 === 0 ? 1 : -1) * Math.max(18, data.speed * 0.6),
    vy: 0,
    phase: rng() * Math.PI * 2,
    interacted: false,
    flashTimer: 0,
    baseSpeed: Math.max(18, data.speed * 0.6),
  }));
}

interface TrajectoryRunResult {
  completed: boolean;
  elapsedSec: number;
  maxStepDeltaDepth: number;
  maxSeafloorViolationM: number;
  events: SimEvent[];
  maxGlideFactor: number;
}

function runDiveTrajectory(
  diver: DiverSpecies,
  mode: 'typical' | 'deep' | 'sleep',
  dt: number,
  seed: number,
  maxSeconds = 180,
  explicitPlan?: TripPlan
): TrajectoryRunResult {
  const rng = createSeededRng(seed);
  const tripPlan = explicitPlan ?? pickRandomTrip(mode, diver, rng);
  const creatures = makeSampleCreatures(diver, rng);
  const pxPerMeter = 4.5;
  const state = createDiveTripState(diver, mode, {
    viewportWidth: 1280,
    pxPerMeter,
    tripPlan,
    creatures,
  });
  const runtime = createSimRuntime(seed);
  const events: SimEvent[] = [];

  const maxSteps = Math.ceil(maxSeconds / dt);
  let maxStepDeltaDepth = 0;
  let maxSeafloorViolationM = 0;
  let maxGlideFactor = 0;
  let prevPhase = state.phase;

  for (let step = 0; step < maxSteps; step++) {
    const prevDepth = state.whale.depth;
    const stepEvents = stepSimulation(
      state,
      dt,
      { viewportWidth: 1280, pxPerMeter, rng },
      runtime
    );
    events.push(...stepEvents);

    const w = state.whale;
    assert.ok(Number.isFinite(w.x), `${diver}/${mode}: whale.x became non-finite`);
    assert.ok(Number.isFinite(w.depth), `${diver}/${mode}: whale.depth became non-finite`);
    assert.ok(Number.isFinite(w.angle), `${diver}/${mode}: whale.angle became non-finite`);
    assert.ok(Number.isFinite(w.oxygen) && w.oxygen >= 0 && w.oxygen <= 100.01, `${diver}/${mode}: oxygen out of bounds (${w.oxygen})`);
    assert.ok(Number.isFinite(w.bpm) && w.bpm > 0, `${diver}/${mode}: bpm invalid (${w.bpm})`);
    assert.ok(Number.isFinite(w.lungVolume) && w.lungVolume > 0 && w.lungVolume <= 1.05, `${diver}/${mode}: lungVolume out of bounds (${w.lungVolume})`);
    assert.ok(Number.isFinite(state.cameraX) && Number.isFinite(state.cameraDepth), `${diver}/${mode}: camera non-finite`);

    maxGlideFactor = Math.max(maxGlideFactor, w.glideFactor ?? 0);

    // Exclude BREACHING airborne parabola from vertical swim-speed jump check, but verify all submerged phases
    if (prevPhase !== 'BREACHING' && state.phase !== 'BREACHING') {
      const deltaDepth = Math.abs(w.depth - prevDepth);
      if (deltaDepth > maxStepDeltaDepth) {
        maxStepDeltaDepth = deltaDepth;
      }
      const maxAllowedStep = 115 * dt + 0.85;
      assert.ok(
        deltaDepth <= maxAllowedStep,
        `${diver}/${mode} (seed=${seed}, dt=${dt}, t=${state.time.toFixed(2)}s, phase=${prevPhase}->${state.phase}): depth jumped ${deltaDepth.toFixed(2)}m in one step (limit ${maxAllowedStep.toFixed(2)}m)`
      );
    }

    if (
      state.seafloorDepth !== null &&
      (state.phase === 'DESCENDING' ||
        state.phase === 'FORAGING' ||
        state.phase === 'HUNTING' ||
        state.phase === 'REPOSITIONING' ||
        state.phase === 'ASCENDING')
    ) {
      const floorDepth =
        state.bathymetry && state.bathymetry.length > 0
          ? computeBathymetryDepthAtX(state.bathymetry, state.seafloorDepth, w.x, pxPerMeter)
          : computeSeafloorDepthAtX(state.seafloorDepth, w.x, pxPerMeter);
      const bellyClearance = getDiverBellyClearanceMeters(diver, w.scale, pxPerMeter);
      const violation = w.depth - (floorDepth - bellyClearance * 0.4);
      if (violation > maxSeafloorViolationM) {
        maxSeafloorViolationM = violation;
      }
      assert.ok(
        w.depth <= floorDepth,
        `${diver}/${mode} (seed=${seed}, t=${state.time.toFixed(2)}s, phase=${state.phase}): diver penetrated seafloor (${w.depth.toFixed(2)}m > ${floorDepth.toFixed(2)}m)`
      );
    }

    prevPhase = state.phase;
    if (state.phase === 'COMPLETE') {
      return {
        completed: true,
        elapsedSec: state.time,
        maxStepDeltaDepth,
        maxSeafloorViolationM,
        events,
        maxGlideFactor,
      };
    }
  }

  return {
    completed: false,
    elapsedSec: state.time,
    maxStepDeltaDepth,
    maxSeafloorViolationM,
    events,
    maxGlideFactor,
  };
}

describe('Full-Dive Trajectory Invariants (ts/simEngine.ts)', () => {
  it('completes all divers x all 3 modes cleanly at 60 FPS (dt=1/60) and 2x step (dt=0.05) with zero teleports or floor penetrations', () => {
    const modes: ReadonlyArray<'typical' | 'deep' | 'sleep'> = ['typical', 'deep', 'sleep'];
    const dts = [1 / 60, 0.05] as const;

    for (const dt of dts) {
      for (const diver of DIVER_ORDER) {
        for (const mode of modes) {
          for (let trial = 0; trial < 2; trial++) {
            const seed = (diver.charCodeAt(0) * 1009) + (mode.charCodeAt(0) * 131) + trial * 37 + (dt > 0.03 ? 7 : 1);
            const result = runDiveTrajectory(diver, mode, dt, seed, 180);
            assert.equal(
              result.completed,
              true,
              `Expected ${diver}/${mode} (seed=${seed}, dt=${dt}) to reach COMPLETE within 180s (stopped at ${result.elapsedSec.toFixed(1)}s)`
            );
            assert.ok(
              result.events.some((e) => e.kind === 'experience_complete'),
              `Expected experience_complete event for ${diver}/${mode}`
            );
            assert.ok(
              result.events.some((e) => e.kind === 'story'),
              `Expected story events for ${diver}/${mode}`
            );
            if (mode !== 'sleep') {
              assert.ok(
                result.events.some((e) => e.kind === 'discover_prey'),
                `Expected at least one discover_prey event for ${diver}/${mode}`
              );
            }
          }
        }
      }
    }
  });

  it('handles worst-case multi-stop pelagic <-> benthic shelf transitions without altitude jumps or seabed collisions', () => {
    const pelagicDeep = PREY_CATALOG.find((p) => p.id === 'warty_squid') ?? PREY_CATALOG[0]!;
    const benthicShallow = PREY_CATALOG.find((p) => p.id === 'toothfish') ?? PREY_CATALOG[0]!;
    const benthicDeep = PREY_CATALOG.find((p) => p.id === 'deep_octopus') ?? benthicShallow;
    const pelagicMid = PREY_CATALOG.find((p) => p.id === 'glass_squid') ?? PREY_CATALOG[0]!;

    const sealWorstCase: TripPlan = {
      preyData: pelagicDeep,
      depth: 1400,
      isSleepDive: false,
      sleepDepth: 0,
      stops: [
        { preyData: pelagicDeep, depth: 1400, huntDuration: 6.0, climbCloserDepth: null },
        { preyData: benthicShallow, depth: 420, huntDuration: 6.0, climbCloserDepth: 180 },
        { preyData: benthicDeep, depth: 465, huntDuration: 6.0, climbCloserDepth: null },
      ],
    };

    const sealResult = runDiveTrajectory('seal', 'deep', 1 / 60, 4242, 180, sealWorstCase);
    assert.equal(sealResult.completed, true);
    assert.equal(
      sealResult.events.filter((e) => e.kind === 'discover_prey').length,
      3,
      'Expected all 3 multi-stop prey targets to be caught'
    );

    const whaleShelfToPelagic: TripPlan = {
      preyData: pelagicMid,
      depth: 900,
      isSleepDive: false,
      sleepDepth: 0,
      stops: [
        { preyData: benthicShallow, depth: 380, huntDuration: 5.5, climbCloserDepth: null },
        { preyData: benthicDeep, depth: 430, huntDuration: 5.5, climbCloserDepth: null },
        { preyData: pelagicMid, depth: 900, huntDuration: 5.5, climbCloserDepth: 190 },
      ],
    };

    const whaleResult = runDiveTrajectory('whale', 'typical', 1 / 60, 5150, 180, whaleShelfToPelagic);
    assert.equal(whaleResult.completed, true);
    assert.equal(whaleResult.events.filter((e) => e.kind === 'discover_prey').length, 3);
  });

  it('engages passive Glide Mode during deep descent, emits glide_engage once, and clears glide for hunt and ascent', () => {
    const deepSquid = PREY_CATALOG.find((p) => p.id === 'warty_squid') ?? PREY_CATALOG[0]!;
    const plan: TripPlan = {
      preyData: deepSquid,
      depth: 900,
      isSleepDive: false,
      sleepDepth: 0,
      stops: [{ preyData: deepSquid, depth: 900, huntDuration: 5.0, climbCloserDepth: null }],
    };

    for (const diver of ['seal', 'whale'] as const) {
      const rng = createSeededRng(diver === 'seal' ? 99 : 199);
      const state = createDiveTripState(diver, 'deep', { tripPlan: plan });
      const runtime = createSimRuntime(1);
      const dt = 1 / 60;

      let glideEngageCount = 0;
      let sawFullGlideInDescent = false;
      let glideDuringHunt = 0;
      let glideDuringAscentEnd = 0;

      for (let i = 0; i < 60 * 140 && state.phase !== 'COMPLETE'; i++) {
        const evs = stepSimulation(state, dt, { viewportWidth: 1280, pxPerMeter: 4.5, rng }, runtime);
        for (const ev of evs) {
          if (ev.kind === 'sound' && ev.sound === 'glide_engage') {
            glideEngageCount += 1;
          }
        }
        if (
          state.phase === 'DESCENDING' &&
          state.whale.depth > DIVER_SPECS[diver].negativeBuoyancyThresholdM + 60 &&
          (state.whale.glideFactor ?? 0) >= 0.98
        ) {
          sawFullGlideInDescent = true;
        }
        if (state.phase === 'HUNTING' && state.phaseTimer > 1.5) {
          glideDuringHunt = Math.max(glideDuringHunt, state.whale.glideFactor ?? 0);
        }
        if (state.phase === 'ASCENDING' && state.phaseTimer > 1.5) {
          glideDuringAscentEnd = Math.max(glideDuringAscentEnd, state.whale.glideFactor ?? 0);
        }
      }

      assert.equal(state.phase, 'COMPLETE');
      assert.equal(glideEngageCount, 1, `Expected glide_engage cue exactly once for ${diver}`);
      assert.equal(sawFullGlideInDescent, true, `Expected full glide during deep descent for ${diver}`);
      assert.equal(glideDuringHunt, 0, `Expected glideFactor to reset to 0 during hunting for ${diver}`);
      assert.equal(glideDuringAscentEnd, 0, `Expected glideFactor to reset to 0 during ascent for ${diver}`);
    }
  });

  it('completes all Rare Ocean Episodes end-to-end with ordered chapter announcements', () => {
    const episodes = Object.keys(EPISODE_CATALOG) as RareEpisodeId[];

    for (const epId of episodes) {
      const rng = createSeededRng(700 + epId.length);
      const state = createEpisodeTripState(epId, epId === 'brinicle' ? 'weddell' : 'seal', { rng });
      if (epId === 'bubble_net') {
        assert.equal(state.whale.depth, 8);
        assert.equal(state.targetDepth, 55);
      }
      const runtime = createSimRuntime(1);
      const dt = 0.05;
      const chaptersSeen: number[] = [];
      let completedEvent = false;

      const maxSec = Math.ceil((state.episode?.duration ?? 120) + 5);
      for (let i = 0; i < Math.ceil(maxSec / dt) && state.phase !== 'COMPLETE'; i++) {
        const evs = stepSimulation(state, dt, { viewportWidth: 1280, pxPerMeter: 4.5, rng }, runtime);
        for (const ev of evs) {
          if (ev.kind === 'announce_episode_chapter') {
            chaptersSeen.push(ev.chapter);
          } else if (ev.kind === 'experience_complete') {
            completedEvent = true;
          }
        }
        assert.ok(Number.isFinite(state.whale.x) && Number.isFinite(state.whale.depth));
      }

      assert.equal(state.phase, 'COMPLETE', `Expected episode ${epId} to reach COMPLETE within ${maxSec}s`);
      assert.equal(completedEvent, true, `Expected experience_complete event for episode ${epId}`);
      assert.ok(chaptersSeen.includes(1) && chaptersSeen.includes(2) && chaptersSeen.includes(3), `Expected chapters 1..3 for ${epId}, saw ${chaptersSeen.join(',')}`);
    }
  });

  it('models pelagic level-out flare, FORAGING wiggles on Stop 1 & Stops 2-3, and prey-guild hunt pacing', () => {
    const glassSquid = PREY_CATALOG.find((p) => p.id === 'glass_squid')!;
    const toothfish = PREY_CATALOG.find((p) => p.id === 'toothfish')!;
    const colossal = PREY_CATALOG.find((p) => p.id === 'colossal_squid')!;

    assert.equal(getPreyGuild(glassSquid), 'mesopelagic');
    assert.equal(getPreyGuild(toothfish), 'benthic');
    assert.equal(getPreyGuild(colossal), 'cephalopod');

    const mesoDur = computeHuntDuration(() => 0.5, glassSquid);
    const benthicDur = computeHuntDuration(() => 0.5, toothfish);
    const cephaloDur = computeHuntDuration(() => 0.5, colossal);
    assert.ok(mesoDur >= 3.2 && mesoDur <= 3.8, `Expected mesopelagic hunt ~3.2-3.8s, got ${mesoDur}`);
    assert.ok(benthicDur >= 4.7 && benthicDur <= 5.4, `Expected benthic hunt ~4.7-5.4s, got ${benthicDur}`);
    assert.ok(cephaloDur >= 6.4 && cephaloDur <= 7.2, `Expected cephalopod hunt ~6.4-7.2s, got ${cephaloDur}`);

    const stop0Forage = computeForagingDuration(0, () => 0.5);
    const stop1Forage = computeForagingDuration(1, () => 0.5);
    assert.ok(stop0Forage >= 4.0 && stop0Forage <= 5.0);
    assert.ok(stop1Forage >= 2.0 && stop1Forage <= 2.5);

    // Level-out flare eases pitch from 1.02 rad down to ~0.17 rad and ramps cruise speed
    const preFlare = computeDescentLevelOutFlare(400, 600);
    const midFlare = computeDescentLevelOutFlare(560, 600);
    const endFlare = computeDescentLevelOutFlare(590, 600);
    assert.equal(preFlare.flareT, 0);
    assert.ok(midFlare.targetPitchRad < preFlare.targetPitchRad && midFlare.cruiseSpeedPx > 0);
    assert.ok(endFlare.targetPitchRad <= 0.19 && endFlare.cruiseSpeedPx >= 80);

    // Pelagic wiggles span ±10-16m, benthic undulations stay gentler (±2-5m)
    let pelagicMin = Infinity;
    let pelagicMax = -Infinity;
    let benthicMaxAbs = 0;
    for (let t = 0; t <= 6; t += 0.1) {
      const pel = computeForagingWiggleTarget(t, false, 'seal');
      const ben = computeForagingWiggleTarget(t, true, 'seal');
      pelagicMin = Math.min(pelagicMin, pel.targetDepthOffsetM);
      pelagicMax = Math.max(pelagicMax, pel.targetDepthOffsetM);
      benthicMaxAbs = Math.max(benthicMaxAbs, Math.abs(ben.targetDepthOffsetM));
    }
    assert.ok(pelagicMax - pelagicMin >= 20, `Expected pelagic wiggle span >= 20m, got ${(pelagicMax - pelagicMin).toFixed(1)}m`);
    assert.ok(benthicMaxAbs <= 5.0, `Expected benthic wiggle <= 5m, got ${benthicMaxAbs.toFixed(1)}m`);

    // End-to-end Colossal Squid + second stop verifies FORAGING on both stops, fade-in reveal, vertical evasion & jaw roll
    const plan: TripPlan = {
      preyData: colossal,
      depth: 1300,
      isSleepDive: false,
      sleepDepth: 0,
      stops: [
        { preyData: colossal, depth: 1300, huntDuration: 6.8, foragingDuration: 4.4, climbCloserDepth: null },
        { preyData: glassSquid, depth: 720, huntDuration: 3.5, foragingDuration: 2.2, climbCloserDepth: null },
      ],
    };
    const rng = createSeededRng(4242);
    const state = createDiveTripState('whale', 'deep', { tripPlan: plan });
    const runtime = createSimRuntime(1);
    const dt = 1 / 60;

    let foragingEntries = 0;
    let prevPhase = state.phase;
    let sawColossalRoll = false;
    let sawFadeInPartial = false;
    let sawFadeInFull = false;
    let maxColossalOffset = 0;
    let prevProgress = -1;

    for (let i = 0; i < 60 * 180 && state.phase !== 'COMPLETE'; i++) {
      stepSimulation(state, dt, { viewportWidth: 1280, pxPerMeter: 4.5, rng }, runtime);
      if (state.phase === 'FORAGING' && prevPhase !== 'FORAGING') {
        foragingEntries += 1;
      }
      if (state.phase === 'HUNTING' && prevPhase !== 'HUNTING' && state.prey) {
        assert.ok(
          state.prey.x >= state.cameraX + 1280,
          `Expected prey to enter from right edge (>= ${state.cameraX + 1280}), got ${state.prey.x}`
        );
      }
      if (state.phase === 'HUNTING' && state.currentStopIndex === 0) {
        if (state.whale.upsideDown) sawColossalRoll = true;
        if (state.prey && state.prey.visible) {
          const alpha = state.prey.revealAlpha ?? 1;
          if (alpha > 0.05 && alpha < 0.95) sawFadeInPartial = true;
          if (alpha >= 0.99) sawFadeInFull = true;
          maxColossalOffset = Math.max(maxColossalOffset, Math.abs(state.prey.depth - state.targetDepth));
        }
      }
      const prog = computeDiveProgress({
        diver: state.diver,
        phase: state.phase,
        phaseTimer: state.phaseTimer,
        depth: state.whale.depth,
        targetDepth: state.targetDepth,
        maxDepthReached: state.maxDepthReached,
        sleepDepth: state.sleepDepth,
        isSleepDive: false,
        huntDuration: state.huntDuration,
        foragingDuration: state.foragingDuration,
        currentStopIndex: state.currentStopIndex,
        totalStops: state.foragingStops.length,
      }).percent;
      if (state.phase === 'FORAGING' || state.phase === 'HUNTING') {
        assert.ok(prog >= prevProgress - 0.5, `Progress regressed during ${state.phase}: ${prog} < ${prevProgress}`);
        prevProgress = Math.max(prevProgress, prog);
      }
      prevPhase = state.phase;
    }

    assert.equal(state.phase, 'COMPLETE');
    assert.equal(foragingEntries, 2, `Expected FORAGING on both Stop 1 and Stop 2, saw ${foragingEntries}`);
    assert.equal(sawColossalRoll, true, 'Expected brief upside-down jaw-alignment roll on Colossal Squid');
    assert.equal(sawFadeInPartial && sawFadeInFull, true, 'Expected prey revealAlpha fade-in from partial to full');
    assert.ok(maxColossalOffset >= 15, `Expected Colossal Squid vertical evasion >= 15m, got ${maxColossalOffset.toFixed(1)}m`);
  });

  it('satisfies Leatherback §10 narration cue-gap >= WAV + 3.0s across normal, deep, and sleep modes', () => {
    const wavDurationSec = (cueId: string): number => {
      const buf = readFileSync(`audio/narration/${cueId}.wav`);
      const byteRate = buf.readUInt32LE(28);
      const dataSize = buf.readUInt32LE(40);
      return dataSize / byteRate;
    };

    for (const mode of ['typical', 'deep', 'sleep'] as const) {
      const rng = createSeededRng(mode === 'typical' ? 101 : mode === 'deep' ? 202 : 303);
      const state = createDiveTripState('leatherback', mode, {
        tripPlan: pickRandomTrip(mode, 'leatherback', rng),
      });
      const runtime = createSimRuntime(7);
      const dt = 1 / 60;
      const cueLog: Array<{ cueId: string; t: number }> = [];
      const seenCues = new Set<string>();
      let simT = 0;

      for (let i = 0; i < 60 * 180 && state.phase !== 'COMPLETE'; i++) {
        const evs = stepSimulation(state, dt, { viewportWidth: 1280, pxPerMeter: 4.5, rng }, runtime);
        simT += dt;
        for (const ev of evs) {
          if (ev.kind === 'narrate' && ev.cueId.includes('leatherback') && !seenCues.has(ev.cueId)) {
            seenCues.add(ev.cueId);
            cueLog.push({ cueId: ev.cueId, t: simT });
          }
        }
      }

      assert.equal(state.phase, 'COMPLETE', `Expected leatherback/${mode} to reach COMPLETE`);
      assert.ok(cueLog.length >= 2, `Expected >= 2 narration cues in leatherback/${mode}`);
      for (let i = 0; i < cueLog.length - 1; i++) {
        const cur = cueLog[i]!;
        const next = cueLog[i + 1]!;
        const dur = wavDurationSec(cur.cueId);
        const gap = next.t - cur.t;
        assert.ok(
          gap >= dur + 3.0,
          `leatherback/${mode} cue ${cur.cueId} (${dur.toFixed(2)}s) -> ${next.cueId} gap=${gap.toFixed(2)}s < ${(dur + 3.0).toFixed(2)}s`
        );
      }
      // Last cue must also finish + 3.0s headroom before COMPLETE
      const last = cueLog[cueLog.length - 1]!;
      const lastDur = wavDurationSec(last.cueId);
      assert.ok(
        simT - last.t >= lastDur + 3.0,
        `leatherback/${mode} final cue ${last.cueId} (${lastDur.toFixed(2)}s) -> COMPLETE gap=${(simT - last.t).toFixed(2)}s < ${(lastDur + 3.0).toFixed(2)}s`
      );
    }
  });

  it('satisfies Cuvier’s Beaked Whale §10 narration cue-gap >= WAV + 3.0s across typical, deep, and sleep modes', () => {
    const wavDurationSec = (cueId: string): number => {
      const buf = readFileSync(`audio/narration/${cueId}.wav`);
      const byteRate = buf.readUInt32LE(28);
      const dataSize = buf.readUInt32LE(40);
      return dataSize / byteRate;
    };

    for (const mode of ['typical', 'deep', 'sleep'] as const) {
      const rng = createSeededRng(mode === 'typical' ? 401 : mode === 'deep' ? 502 : 603);
      const state = createDiveTripState('beaked_whale', mode, {
        tripPlan: pickRandomTrip(mode, 'beaked_whale', rng),
      });
      const runtime = createSimRuntime(11);
      const dt = 1 / 60;
      const cueLog: Array<{ cueId: string; t: number }> = [];
      const seenCues = new Set<string>();
      let simT = 0;

      for (let i = 0; i < 60 * 240 && state.phase !== 'COMPLETE'; i++) {
        const evs = stepSimulation(state, dt, { viewportWidth: 1280, pxPerMeter: 4.5, rng }, runtime);
        simT += dt;
        for (const ev of evs) {
          if (ev.kind === 'narrate' && ev.cueId.includes('beaked') && !seenCues.has(ev.cueId)) {
            seenCues.add(ev.cueId);
            cueLog.push({ cueId: ev.cueId, t: simT });
          }
        }
      }

      assert.equal(state.phase, 'COMPLETE', `Expected beaked_whale/${mode} to reach COMPLETE`);
      assert.ok(cueLog.length >= 2, `Expected >= 2 narration cues in beaked_whale/${mode}`);
      for (let i = 0; i < cueLog.length - 1; i++) {
        const cur = cueLog[i]!;
        const next = cueLog[i + 1]!;
        const dur = wavDurationSec(cur.cueId);
        const gap = next.t - cur.t;
        assert.ok(
          gap >= dur + 3.0,
          `beaked_whale/${mode} cue ${cur.cueId} (${dur.toFixed(2)}s) -> ${next.cueId} gap=${gap.toFixed(2)}s < ${(dur + 3.0).toFixed(2)}s`
        );
      }
      const last = cueLog[cueLog.length - 1]!;
      const lastDur = wavDurationSec(last.cueId);
      assert.ok(
        simT - last.t >= lastDur + 3.0,
        `beaked_whale/${mode} final cue ${last.cueId} (${lastDur.toFixed(2)}s) -> COMPLETE gap=${(simT - last.t).toFixed(2)}s < ${(lastDur + 3.0).toFixed(2)}s`
      );
    }
  });

  it('maintains >= 3.0s narration headroom across all 3 modes for bluefin_tuna', () => {
    const wavDurationSec = (cueId: string): number => {
      const buf = readFileSync(`audio/narration/${cueId}.wav`);
      const byteRate = buf.readUInt32LE(28);
      const dataSize = buf.readUInt32LE(40);
      return dataSize / byteRate;
    };

    for (const mode of ['typical', 'deep', 'sleep'] as const) {
      const rng = createSeededRng(mode === 'typical' ? 701 : mode === 'deep' ? 802 : 903);
      const state = createDiveTripState('bluefin_tuna', mode, {
        tripPlan: pickRandomTrip(mode, 'bluefin_tuna', rng),
      });
      const runtime = createSimRuntime(13);
      const dt = 1 / 60;
      const cueLog: Array<{ cueId: string; t: number }> = [];
      const seenCues = new Set<string>();
      let simT = 0;

      for (let i = 0; i < 60 * 240 && state.phase !== 'COMPLETE'; i++) {
        const evs = stepSimulation(state, dt, { viewportWidth: 1280, pxPerMeter: 4.5, rng }, runtime);
        simT += dt;
        for (const ev of evs) {
          if (ev.kind === 'narrate' && (ev.cueId.includes('bluefin') || ev.cueId === 'return_sleep') && !seenCues.has(ev.cueId)) {
            seenCues.add(ev.cueId);
            cueLog.push({ cueId: ev.cueId, t: simT });
          }
        }
      }

      assert.equal(state.phase, 'COMPLETE', `Expected bluefin_tuna/${mode} to reach COMPLETE`);
      assert.ok(cueLog.length >= (mode === 'sleep' ? 1 : 2), `Expected narration cues in bluefin_tuna/${mode}`);
      for (let i = 0; i < cueLog.length - 1; i++) {
        const cur = cueLog[i]!;
        const next = cueLog[i + 1]!;
        const dur = wavDurationSec(cur.cueId);
        const gap = next.t - cur.t;
        assert.ok(
          gap >= dur + 3.0,
          `bluefin_tuna/${mode} cue ${cur.cueId} (${dur.toFixed(2)}s) -> ${next.cueId} gap=${gap.toFixed(2)}s < ${(dur + 3.0).toFixed(2)}s`
        );
      }
      const last = cueLog[cueLog.length - 1]!;
      const lastDur = wavDurationSec(last.cueId);
      assert.ok(
        simT - last.t >= lastDur + 3.0,
        `bluefin_tuna/${mode} final cue ${last.cueId} (${lastDur.toFixed(2)}s) -> COMPLETE gap=${(simT - last.t).toFixed(2)}s < ${(lastDur + 3.0).toFixed(2)}s`
      );
    }
  });
});

describe('Leatherback never echolocates (plans/fixed/known-text-leaks Group 5)', () => {
  it('shows no click / kHz sense label, sonar rings or click sounds in any phase', () => {
    for (const mode of ['typical', 'deep'] as const) {
      for (const seed of [3, 11, 29]) {
        const rng = createSeededRng(seed);
        const state = createDiveTripState('leatherback', mode, {
          viewportWidth: 1280,
          pxPerMeter: 4.5,
          tripPlan: pickRandomTrip(mode, 'leatherback', rng),
          creatures: makeSampleCreatures('leatherback', rng),
        });
        const runtime = createSimRuntime(seed);
        const phases = new Set<string>();
        for (let step = 0; step < 60 * 600 && state.phase !== 'COMPLETE'; step++) {
          const evs = stepSimulation(state, 1 / 60, { viewportWidth: 1280, pxPerMeter: 4.5, rng }, runtime);
          phases.add(state.phase);
          const where = `leatherback/${mode}/seed ${seed} t=${state.time.toFixed(1)}s ${state.phase}`;
          assert.ok(!/kHz|Click|📡|Sonar|Echolocation/i.test(state.sonarLabel), `${where}: sense label "${state.sonarLabel}"`);
          assert.equal(state.sonarWaves.length, 0, `${where}: sonar rings emitted`);
          assert.ok(
            !evs.some((e) => e.kind === 'sound_sonar_click' || (e.kind === 'sound' && /sonar|click/i.test(e.sound))),
            `${where}: click sound emitted`
          );
        }
        assert.ok(phases.has('FORAGING') && phases.has('REPOSITIONING'), `leatherback/${mode}/seed ${seed}: phases seen ${[...phases].join(',')}`);
      }
    }
  });
});
