import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hitTestScene } from '../ts/renderer.js';
import { getDiverPartLocalOffset, projectDiverPoint } from '../ts/render/divers.js';
import {
  EPISODE_SPOTLIGHT_COOLDOWN_SEC,
  MAX_PHYSIOLOGY_SPOTLIGHTS_PER_PHASE,
  SPOTLIGHT_COOLDOWN_SEC,
  SPOTLIGHT_DURATION_SEC,
  computeSpotlightEnvelope,
  WILDLIFE_CATALOG,
} from '../ts/data.js';
import {
  EPISODE_SPOTLIGHT_BEATS,
  PHYSIOLOGY_SPOTLIGHT_IDS,
  createDiveTripState,
  createEpisodeTripState,
  createSimRuntime,
  resetSimRuntime,
  selectTripPhysiologySpotlights,
  stepSimulation,
  stepSpotlight,
  triggerPhenomenonSpotlight,
} from '../ts/simEngine.js';
import { DIVER_SPECS, narwhalTuskTapsPrey } from '../ts/divers.js';
import { PREY_CATALOG } from '../ts/content.js';
import {
  EPISODE_SPOTLIGHT_KEYS_BY_EPISODE,
  getEpisodeTelemetry,
  resolveEpisodeFeatureWorldPos,
  resolveReplayMode,
  EPISODE_CATALOG,
  computeBlueAttenuation,
  computeBrineDensityKgM3,
  computeTipDynamicPressureAtm,
  computeThresherLens,
  computeThresherScreenLayout,
  computeThresherStrikeTipStageM,
  THRESHER_BALL_STAGE_M,
  THRESHER_SHARK_TL_M,
  THRESHER_SARDINE_LEN_M,
  computeHaloclineWaveOffsetPx,
  createBarreleyeState,
  createBrinePoolState,
  createThresherWhipState,
  evaluateThresherStrike,
  stepBarreleyeEpisode,
  stepBrinePoolEpisode,
  stepThresherWhipEpisode,
  getEpisodeFeatureFact,
} from '../ts/episodes.js';
import type { RareEpisodeId, CreatureInstance, SimulationState } from '../ts/types.js';
import { DIVER_ORDER } from '../ts/divers.js';
import {
  COMPLETE_CHIME_QUIET_DELAY_SEC,
  NARRATION_CUES,
  stepCompleteChimeWait,
} from '../ts/narrator.js';
import { makeTestWhale, makeHitTestState } from './helpers/simFixtures.js';

describe('Synchronized Phenomenon Spotlight Balloons (Idea 7)', () => {
  it('computes pop-in, plateau, fade-out, and exact expiry in computeSpotlightEnvelope()', () => {
    const start = computeSpotlightEnvelope(0, SPOTLIGHT_DURATION_SEC);
    assert.equal(start.opacity, 0);
    assert.ok(Math.abs(start.scale - 0.78) < 1e-6);
    assert.equal(start.remainingFrac, 1);

    const midIn = computeSpotlightEnvelope(0.14, SPOTLIGHT_DURATION_SEC);
    assert.ok(midIn.opacity > 0.5 && midIn.opacity < 1);
    assert.ok(midIn.scale > 0.78 && midIn.scale < 1);

    const plateau = computeSpotlightEnvelope(1.75, SPOTLIGHT_DURATION_SEC);
    assert.equal(plateau.opacity, 1);
    assert.equal(plateau.scale, 1);
    assert.ok(Math.abs(plateau.remainingFrac - 0.5) < 1e-6);

    const fadeOut = computeSpotlightEnvelope(3.31, SPOTLIGHT_DURATION_SEC);
    assert.ok(fadeOut.opacity > 0 && fadeOut.opacity < 1);
    assert.ok(fadeOut.scale >= 0.94 && fadeOut.scale < 1);

    const expired = computeSpotlightEnvelope(SPOTLIGHT_DURATION_SEC, SPOTLIGHT_DURATION_SEC);
    assert.equal(expired.opacity, 0);
    assert.equal(expired.remainingFrac, 0);
  });

  it('steps spotlight on wall-clock time, emits spotlight_expired, and enforces 2.5 s cooldown', () => {
    const state = makeHitTestState({ phase: 'DESCENDING' });
    const runtime = createSimRuntime(1);
    const ev: ReturnType<typeof stepSimulation> = [];

    const activated = triggerPhenomenonSpotlight(state, runtime, ev, {
      id: 'glide_mode_engaged',
      badgeText: 'Passive Glide',
      accent: '#4cffdc',
      radiusPx: 86,
      anchor: { kind: 'hero_part', part: 'body' },
      priority: 'normal',
      storyIcon: '🌊',
      storyPhase: 'GLIDE',
      storyTitle: 'Glide Mode',
      storyText: 'Freefalling!',
    });
    assert.equal(activated, true);
    assert.ok(state.activeSpotlight);
    assert.equal(ev[0]?.kind, 'story');
    if (ev[0]?.kind === 'story') {
      assert.equal(ev[0].spotlightAccent, '#4cffdc');
      assert.equal(ev[0].temporaryDurationSec, SPOTLIGHT_DURATION_SEC);
    }

    // Advance just short of 3.5 s: still active
    const midEvents = stepSpotlight(state, 3.4, runtime, { viewportWidth: 1280, viewportHeight: 800, pxPerMeter: 4.5 });
    assert.equal(midEvents.length, 0);
    assert.ok(state.activeSpotlight);

    // Cross 3.5 s boundary: expires and emits spotlight_expired with restoreMainStory
    const expEvents = stepSpotlight(state, 0.2, runtime, { viewportWidth: 1280, viewportHeight: 800, pxPerMeter: 4.5 });
    assert.equal(state.activeSpotlight, null);
    assert.deepEqual(expEvents, [{ kind: 'spotlight_expired', restoreMainStory: true }]);
    assert.equal(SPOTLIGHT_COOLDOWN_SEC, 2.5);
    assert.ok(Math.abs(runtime.spotlightCooldownSec - SPOTLIGHT_COOLDOWN_SEC) < 1e-6);

    // During 2.5 s cooldown, new spotlight queues instead of activating immediately
    const ev2: ReturnType<typeof stepSimulation> = [];
    const immediate = triggerPhenomenonSpotlight(state, runtime, ev2, {
      id: 'alveoli_sealed',
      badgeText: 'Alveoli Sealed',
      accent: '#7dd3fc',
      radiusPx: 68,
      anchor: { kind: 'hero_part', part: 'chest' },
      priority: 'normal',
      storyIcon: '🛡️',
      storyPhase: 'ALVEOLI',
      storyTitle: 'Alveoli Sealed',
      storyText: 'N₂ limited!',
    });
    assert.equal(immediate, false);
    assert.equal(state.activeSpotlight, null);
    assert.equal(state.triggeredMilestones.has('alveoli_sealed'), false);

    // Finishing the 2.5 s cooldown promotes the queued spotlight
    const promoEvents = stepSpotlight(state, SPOTLIGHT_COOLDOWN_SEC + 0.05, runtime, {
      viewportWidth: 1280,
      viewportHeight: 800,
      pxPerMeter: 4.5,
    });
    const promoted = (s: SimulationState) => s.activeSpotlight;
    assert.equal(promoted(state)?.id, 'alveoli_sealed');
    assert.equal(state.triggeredMilestones.has('alveoli_sealed'), true);
    assert.equal(promoEvents[0]?.kind, 'story');
  });

  it('prioritizes high-priority triggers in 1-slot queue and drops stale off-screen queued targets', () => {
    const icefishData = WILDLIFE_CATALOG.find((w) => w.kind === 'icefish')!;
    const offscreenIcefish: CreatureInstance = {
      uid: 77,
      data: icefishData,
      x: 5000,
      depth: 300,
      vx: 20,
      vy: 0,
      phase: 0,
      interacted: false,
      flashTimer: 0,
    };
    const state = makeHitTestState({
      phase: 'DESCENDING',
      cameraX: 0,
      cameraDepth: 300,
      creatures: [offscreenIcefish],
    });
    const runtime = createSimRuntime(1);
    const ev: ReturnType<typeof stepSimulation> = [];

    // Active normal spotlight
    triggerPhenomenonSpotlight(state, runtime, ev, {
      id: 'glide_mode_engaged',
      badgeText: 'Glide',
      accent: '#4cffdc',
      radiusPx: 86,
      anchor: { kind: 'hero_part', part: 'body' },
      priority: 'normal',
      storyIcon: '🌊',
      storyPhase: 'GLIDE',
      storyTitle: 'Glide',
      storyText: 'Glide',
    });

    // Queue normal physiology, then overwrite with high-priority off-screen icefish
    triggerPhenomenonSpotlight(state, runtime, ev, {
      id: 'thermocline_cross',
      badgeText: 'Thermocline',
      accent: '#60a5fa',
      radiusPx: 88,
      anchor: { kind: 'world', x: 640, depth: 230 },
      priority: 'normal',
      storyIcon: '🌡️',
      storyPhase: 'THERM',
      storyTitle: 'Therm',
      storyText: 'Therm',
    });
    triggerPhenomenonSpotlight(state, runtime, ev, {
      id: 'icefish_clear_blood',
      badgeText: 'Icefish',
      accent: '#bae6fd',
      radiusPx: 68,
      anchor: {
        kind: 'creature',
        creatureUid: 77,
        creatureId: icefishData.id,
        fallbackX: 5000,
        fallbackDepth: 300,
      },
      priority: 'high',
      storyIcon: '🧊',
      storyPhase: 'ICEFISH',
      storyTitle: 'Icefish',
      storyText: 'Clear blood',
    });
    assert.equal(runtime.pendingSpotlight?.id, 'icefish_clear_blood');

    // Expire active + wait out cooldown: off-screen icefish is dropped without consuming its milestone
    stepSpotlight(state, SPOTLIGHT_DURATION_SEC + 0.1, runtime, {
      viewportWidth: 1280,
      viewportHeight: 800,
      pxPerMeter: 4.5,
    });
    const promo = stepSpotlight(state, SPOTLIGHT_COOLDOWN_SEC + 0.1, runtime, {
      viewportWidth: 1280,
      viewportHeight: 800,
      pxPerMeter: 4.5,
    });
    assert.equal(promo.length, 0);
    assert.equal(state.activeSpotlight, null);
    assert.equal(state.triggeredMilestones.has('icefish_clear_blood'), false);
  });

  it('clears immediately on IDLE/SURFACING/COMPLETE, suppresses override in Episodes, and runs chapter_sync non-destructively', () => {
    const state = makeHitTestState({ phase: 'ASCENDING' });
    const runtime = createSimRuntime(1);
    const ev: ReturnType<typeof stepSimulation> = [];
    triggerPhenomenonSpotlight(state, runtime, ev, {
      id: 'boyle_bubbles',
      badgeText: 'Boyle Bubbles',
      accent: '#7dd3fc',
      radiusPx: 64,
      anchor: { kind: 'hero_part', part: 'head' },
      priority: 'high',
      storyIcon: '🫧',
      storyPhase: 'BOYLE',
      storyTitle: 'Boyle',
      storyText: 'Expand!',
    });
    assert.ok(state.activeSpotlight);

    state.phase = 'SURFACING';
    const clearEv = stepSpotlight(state, 0.016, runtime);
    assert.equal(state.activeSpotlight, null);
    assert.deepEqual(clearEv, [{ kind: 'spotlight_expired', restoreMainStory: false }]);

    // Rare Ocean Episode suppression for 'override' spotlights
    const epState = createEpisodeTripState('brinicle', 'seal');
    const epRuntime = createSimRuntime(2);
    const epEv: ReturnType<typeof stepSimulation> = [];
    const epTriggered = triggerPhenomenonSpotlight(epState, epRuntime, epEv, {
      id: 'icefish_clear_blood',
      badgeText: 'Icefish',
      accent: '#bae6fd',
      radiusPx: 68,
      anchor: { kind: 'hero_part', part: 'body' },
      priority: 'high',
      storyIcon: '🧊',
      storyPhase: 'ICEFISH',
      storyTitle: 'Icefish',
      storyText: 'Clear blood',
    });
    assert.equal(epTriggered, false);
    assert.equal(epState.activeSpotlight, null);

    // 'chapter_sync' spotlights activate during episodes, emit spotlight_sync (no story overwrite), and expire cleanly
    const syncTriggered = triggerPhenomenonSpotlight(epState, epRuntime, epEv, {
      id: 'brinicle_supercooled_brine',
      badgeText: '-6.2°C Supercooled Brine',
      accent: '#74f2ff',
      radiusPx: 76,
      anchor: { kind: 'episode_feature', episode: 'brinicle', featureKey: 'brinicle_supercooled_brine' },
      durationSec: 4.0,
      priority: 'high',
      storyMode: 'chapter_sync',
      category: 'episode',
      storyIcon: '',
      storyPhase: '',
      storyTitle: '',
      storyText: '',
    });
    assert.equal(syncTriggered, true);
    const activeEpSpotlight = (s: SimulationState) => s.activeSpotlight;
    assert.equal(activeEpSpotlight(epState)?.storyMode, 'chapter_sync');
    assert.deepEqual(epEv, [{ kind: 'spotlight_sync' }]);

    const syncExp = stepSpotlight(epState, 4.1, epRuntime);
    assert.equal(epState.activeSpotlight, null);
    assert.deepEqual(syncExp, [{ kind: 'spotlight_expired', restoreMainStory: false }]);
    assert.ok(Math.abs(epRuntime.spotlightCooldownSec - EPISODE_SPOTLIGHT_COOLDOWN_SEC) < 1e-6);
  });

  it('triggers the curated 10-phenomenon suite across realistic dive states (including mid-ascent Boyle & Narwhal skill priority)', () => {
    // 1. Mid-ascent Boyle bubbles on Sperm Whale
    const whaleAscent = createDiveTripState('whale', 'deep');
    whaleAscent.phase = 'ASCENDING';
    whaleAscent.isSleepDive = false;
    whaleAscent.whale.depth = 45;
    const rt1 = createSimRuntime(1);
    stepSimulation(whaleAscent, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, rt1);
    assert.equal(whaleAscent.activeSpotlight?.id, 'boyle_bubbles');
    assert.ok(whaleAscent.particles.length > 0);

    // 2. Thermocline cross + Myoglobin store (X-Ray ON)
    const sealDesc = createDiveTripState('seal', 'deep');
    sealDesc.phase = 'DESCENDING';
    sealDesc.targetDepth = 500;
    sealDesc.xrayMode = true;
    sealDesc.whale.depth = 228;
    sealDesc.whale.oxygen = 72;
    const rt2 = createSimRuntime(2);
    stepSimulation(sealDesc, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, rt2);
    assert.equal(sealDesc.activeSpotlight?.id, 'thermocline_cross');
    assert.ok(rt2.pendingSpotlight?.id === 'myoglobin_store' || sealDesc.triggeredMilestones.has('myoglobin_store'));

    // 3. Bioluminescent wake below 180 m during FORAGING (oxygen > 76 so myoglobin_store does not preempt)
    const whaleForage = createDiveTripState('whale', 'deep');
    whaleForage.phase = 'FORAGING';
    whaleForage.whale.depth = 320;
    whaleForage.whale.oxygen = 92;
    whaleForage.whale.swimFreq = 2.8;
    whaleForage.whale.glideFactor = 0;
    const rt3 = createSimRuntime(3);
    stepSimulation(whaleForage, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, rt3);
    assert.equal(whaleForage.activeSpotlight?.id, 'biolum_wake');

    // 3b. Descent physiology: glide_mode_engaged & alveoli_sealed
    const sealGlide = createDiveTripState('seal', 'deep');
    sealGlide.phase = 'DESCENDING';
    sealGlide.targetDepth = 500;
    sealGlide.whale.depth = 300;
    sealGlide.whale.oxygen = 92;
    sealGlide.whale.glideFactor = 0.9;
    sealGlide.whale.lungVolume = 0.5;
    stepSimulation(sealGlide, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, createSimRuntime(3));
    assert.equal(sealGlide.activeSpotlight?.id, 'glide_mode_engaged');

    const sealAlveoli = createDiveTripState('seal', 'deep');
    sealAlveoli.phase = 'DESCENDING';
    sealAlveoli.targetDepth = 500;
    sealAlveoli.whale.depth = 300;
    sealAlveoli.whale.oxygen = 92;
    sealAlveoli.whale.glideFactor = 0;
    sealAlveoli.whale.lungVolume = 0.16;
    stepSimulation(sealAlveoli, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, createSimRuntime(3));
    assert.equal(sealAlveoli.activeSpotlight?.id, 'alveoli_sealed');

    // 3c. Species skills for weddell (spleen), seal (vasoconstriction), and whale (spermaceti)
    const weddellSkill = createDiveTripState('weddell', 'typical');
    weddellSkill.phase = 'FORAGING';
    weddellSkill.whale.depth = 120;
    weddellSkill.whale.oxygen = 92;
    weddellSkill.whale.spleenContraction = 0.7;
    stepSimulation(weddellSkill, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, createSimRuntime(3));
    assert.equal(weddellSkill.activeSpotlight?.id, 'species_skill');
    assert.ok(weddellSkill.activeSpotlight?.badgeText.includes('Spleen'));

    const sealSkill = createDiveTripState('seal', 'typical');
    sealSkill.phase = 'FORAGING';
    sealSkill.whale.depth = 120;
    sealSkill.whale.oxygen = 92;
    sealSkill.whale.vasoconstriction = 0.85;
    stepSimulation(sealSkill, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, createSimRuntime(3));
    assert.equal(sealSkill.activeSpotlight?.id, 'species_skill');
    assert.ok(sealSkill.activeSpotlight?.badgeText.includes('Core-Only'));

    const whaleSkill = createDiveTripState('whale', 'typical');
    whaleSkill.phase = 'FORAGING';
    whaleSkill.whale.depth = 120;
    whaleSkill.whale.oxygen = 92;
    whaleSkill.whale.spermacetiCool = 0.85;
    stepSimulation(whaleSkill, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, createSimRuntime(3));
    assert.equal(whaleSkill.activeSpotlight?.id, 'species_skill');
    assert.ok(whaleSkill.activeSpotlight?.badgeText.includes('Spermaceti'));

    // 4. Wildlife uid-tracked triggers: Jellyfish burglar alarm, Icefish (X-Ray OFF copy), Whale coda
    const jellyData = WILDLIFE_CATALOG.find((w) => w.kind === 'jellyfish')!;
    const iceData = WILDLIFE_CATALOG.find((w) => w.kind === 'icefish')!;
    const codaWhaleData = WILDLIFE_CATALOG.find((w) => w.kind === 'sperm_whale')!;

    for (const [item, expectedId] of [
      [jellyData, 'burglar_alarm'],
      [iceData, 'icefish_clear_blood'],
      [codaWhaleData, 'whale_coda'],
    ] as const) {
      const testDepth = (item.minDepth + item.maxDepth) * 0.5;
      const s = createDiveTripState('whale', 'deep');
      s.phase = 'DESCENDING';
      s.targetDepth = testDepth + 200;
      s.xrayMode = false;
      s.whale.x = 640;
      s.whale.depth = testDepth;
      s.whale.oxygen = 92;
      s.creatures = [
        {
          uid: 42,
          data: item,
          x: 640,
          depth: testDepth + 16,
          vx: 0,
          vy: 0,
          phase: 0,
          interacted: false,
          flashTimer: 0,
        },
      ];
      const rt = createSimRuntime(4);
      stepSimulation(s, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, rt);
      assert.equal(s.activeSpotlight?.id, expectedId);
      assert.equal(s.activeSpotlight?.anchor.kind, 'creature');
      if (s.activeSpotlight?.anchor.kind === 'creature') {
        assert.equal(s.activeSpotlight.anchor.creatureUid, 42);
      }
      if (expectedId === 'icefish_clear_blood') {
        assert.ok(s.activeSpotlight?.storyText.includes('Toggle X-Ray'));
      }
    }

    // 5. Narwhal foraging prioritizes Tusk-Tap Stun over 5° Laser, while Sleep Dive uses 5° Laser fallback
    const narSleep = createDiveTripState('narwhal', 'sleep');
    narSleep.phase = 'DESCENDING';
    narSleep.isSleepDive = true;
    narSleep.sleepDepth = 12;
    narSleep.whale.depth = 6;
    const rtSleep = createSimRuntime(5);
    stepSimulation(narSleep, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, rtSleep);
    assert.equal(narSleep.activeSpotlight?.id, 'species_skill');
    assert.ok(narSleep.activeSpotlight?.badgeText.includes('5° Laser'));

    const narHunt = createDiveTripState('narwhal', 'typical');
    narHunt.phase = 'HUNTING';
    narHunt.huntDuration = 10;
    narHunt.phaseTimer = 6.0; // p = 0.60 -> triggers Tusk-Tap Stun!
    narHunt.targetPreyData = PREY_CATALOG.find((p) => p.id === 'arctic_cod')!;
    narHunt.whale.x = 640;
    narHunt.whale.depth = 300;
    if (narHunt.prey) {
      narHunt.prey.visible = true;
      narHunt.prey.x = 760;
      narHunt.prey.depth = 300;
    }
    const rtHunt = createSimRuntime(6);
    stepSimulation(narHunt, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, rtHunt);
    assert.equal(narHunt.activeSpotlight?.id, 'species_skill');
    assert.ok(narHunt.activeSpotlight?.badgeText.includes('Tusk-Tap'));

    // Narwhal tusk-tap only for Arctic cod: armhook squid case — no spotlight, no tusk pulse
    const narSquid = createDiveTripState('narwhal', 'typical');
    narSquid.phase = 'HUNTING';
    narSquid.huntDuration = 10;
    narSquid.phaseTimer = 6.0;
    narSquid.whale.x = 640;
    narSquid.whale.depth = 300;
    narSquid.targetPreyData = PREY_CATALOG.find((p) => p.id === 'armhook_squid')!;
    if (narSquid.prey) {
      narSquid.prey.visible = true;
      narSquid.prey.x = 760;
      narSquid.prey.depth = 300;
    }
    const rtSquid = createSimRuntime(6);
    stepSimulation(narSquid, 0.04, { viewportWidth: 1280, pxPerMeter: 4.5 }, rtSquid);
    assert.equal(narSquid.activeSpotlight?.id, undefined);
    assert.ok(!narSquid.activeSpotlight?.badgeText?.includes('Tusk-Tap'));
    assert.ok((narSquid.whale.tuskPulse ?? 0) < 1, 'tuskPulse should not reach 1 for non-cod prey');
  });

  it('projects finite spotlight coordinates across all 4 divers and all 5 hero parts', () => {
    const parts = ['body', 'chest', 'head', 'tail', 'dorsal'] as const;
    for (const diver of DIVER_ORDER) {
      const hero = makeTestWhale({ x: 640, depth: 300, angle: 0.4, facing: -1, upsideDown: true });
      for (const part of parts) {
        const off = getDiverPartLocalOffset(diver, part);
        const pt = projectDiverPoint(hero, 640, 380, off.lx, off.ly);
        assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y));
      }
    }
  });

  describe('narwhalTuskTapsPrey predicate', () => {
    it('returns true for arctic_cod', () => {
      assert.equal(narwhalTuskTapsPrey('arctic_cod'), true);
    });

    it('returns false for armhook_squid', () => {
      assert.equal(narwhalTuskTapsPrey('armhook_squid'), false);
    });

    it('returns false for halibut', () => {
      assert.equal(narwhalTuskTapsPrey('halibut'), false);
    });

    it('returns false for glass_squid', () => {
      assert.equal(narwhalTuskTapsPrey('glass_squid'), false);
    });
  });

  describe('narwhal huntStart title branches', () => {
    const narwhalSpec = DIVER_SPECS.narwhal.story;
    const preyCod = PREY_CATALOG.find((p) => p.id === 'arctic_cod')!;
    const preySquid = PREY_CATALOG.find((p) => p.id === 'armhook_squid')!;

    it('includes Tusk-Tap for arctic_cod', () => {
      const banner = narwhalSpec.huntStart!(1, 3, 300, preyCod);
      assert.ok(banner.title.includes('Tusk-Tap'));
    });

    it('does not include Tusk-Tap for armhook_squid', () => {
      const banner = narwhalSpec.huntStart!(1, 3, 300, preySquid);
      assert.ok(!banner.title.includes('Tusk-Tap'));
    });
  });
});

describe('Idea 8 Phase 2 Spotlights (All 8 Rare Episodes + 9 Diver Phenomena + Calm Pacing)', () => {
  it('resolves finite visible world coordinates for all 288 Rare Episode feature anchors', () => {
    const entries = Object.entries(EPISODE_SPOTLIGHT_KEYS_BY_EPISODE) as Array<
      [RareEpisodeId, readonly (typeof EPISODE_SPOTLIGHT_KEYS_BY_EPISODE)[RareEpisodeId][number][]]
    >;
    let totalKeys = 0;

    for (const [epId, keys] of entries) {
      assert.equal(keys.length, 12, `${epId} should define 12 spotlight anchors`);
      totalKeys += keys.length;
      const s = createEpisodeTripState(epId, 'whale');
      for (const key of keys) {
        const pos = resolveEpisodeFeatureWorldPos(s, epId, key);
        assert.equal(pos.visible, true, `${epId}:${key} should be visible`);
        assert.ok(Number.isFinite(pos.x) && Number.isFinite(pos.depth), `${epId}:${key} finite`);
      }
      // Mismatched episode returns visible: false
      const wrongEp: RareEpisodeId = epId === 'brinicle' ? 'dvm' : 'brinicle';
      assert.equal(resolveEpisodeFeatureWorldPos(s, wrongEp, keys[0]!).visible, false);
    }

    assert.equal(totalKeys, 288);
  });

  it('triggers chapter-synced spotlights across all 15 Rare Ocean Episodes without overriding story text and supports X-Ray OFF hints', () => {
    const episodeIds: readonly RareEpisodeId[] = [
      'brinicle',
      'hydrothermal',
      'whalefall',
      'dvm',
      'bubble_net',
      'orca_wave_wash',
      'brine_pool',
      'barreleye_thief',
      'thresher_whip',
      'blue_whale_gulp',
      'iguana_cold_dive',
      'swordfish_bullet_time',
      'gannet_plunge_dive',
      'cuttlefish_hypnosis',
      'mantis_shrimp_strike',
      'electric_ray_battery',
      'hammerhead_breath_hold',
      'sailfish_invisible_sword',
      'humboldt_squid_double_life',
    ];

    for (const epId of episodeIds) {
      const s = createEpisodeTripState(epId, 'whale');
      s.xrayMode = false;
      const rt = createSimRuntime(1);
      const seenSpotlightIds = new Set<string>();
      const seenStoryEvents: Array<{ title: string }> = [];
      const maxSteps = Math.ceil(((s.episode?.duration ?? 120) + 10) / 0.2);

      for (let i = 0; i < maxSteps; i++) {
        const simEv = stepSimulation(s, 0.2, { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.42 }, rt);
        const spEv = stepSpotlight(s, 0.2, rt, { viewportWidth: 1280, viewportHeight: 800, pxPerMeter: 4.5 });
        for (const ev of [...simEv, ...spEv]) {
          if (ev.kind === 'story') seenStoryEvents.push({ title: ev.title });
        }
        if (s.activeSpotlight) {
          assert.equal(s.activeSpotlight.storyMode, 'chapter_sync');
          seenSpotlightIds.add(s.activeSpotlight.id);
          if (s.activeSpotlight.id === 'bubblenet_baleen_sieve') {
            assert.ok(s.activeSpotlight.badgeText.includes('Press X'));
          }
        }
        if (s.phase === 'COMPLETE') break;
      }

      assert.equal(seenStoryEvents.length, 0, `${epId}: chapter_sync spotlights must not emit story overwrites`);
      assert.ok(seenSpotlightIds.size >= 10, `${epId} should trigger chapter-synced spotlights (got ${seenSpotlightIds.size})`);
    }

    // Brinicle ambient Icefish with X-Ray OFF yields 'Clear Blood • Press X'
    const brin = createEpisodeTripState('brinicle', 'weddell');
    brin.xrayMode = false;
    const iceItem = WILDLIFE_CATALOG.find((w) => w.kind === 'icefish')!;
    brin.creatures = [
      {
        uid: 91,
        data: iceItem,
        x: brin.whale.x,
        depth: brin.whale.depth + 8,
        vx: 0,
        vy: 0,
        phase: 0,
        interacted: false,
        flashTimer: 0,
      },
    ];
    const rtBrin = createSimRuntime(2);
    stepSimulation(brin, 0.05, { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.5 }, rtBrin);
    assert.equal(brin.activeSpotlight?.id, 'icefish_clear_blood');
    assert.equal(brin.activeSpotlight?.storyMode, 'chapter_sync');
    assert.ok(brin.activeSpotlight?.badgeText.includes('Press X'));
  });

  it('triggers all 9 new diver phenomena across realistic dive states', () => {
    const env = { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.1 };

    // 1. exhale_before_dive
    const exhale = createDiveTripState('seal', 'typical');
    exhale.phase = 'BREATHING';
    exhale.breathCount = 1;
    exhale.phaseTimer = 3.3;
    stepSimulation(exhale, 0.04, env, createSimRuntime(1));
    assert.equal(exhale.activeSpotlight?.id, 'exhale_before_dive');

    // 2. diving_bradycardia
    const brady = createDiveTripState('whale', 'deep');
    brady.phase = 'FORAGING';
    brady.whale.depth = 900;
    brady.whale.oxygen = 92;
    brady.whale.bpm = 13;
    brady.triggeredMilestones.add('biolum_wake');
    stepSimulation(brady, 0.04, env, createSimRuntime(2));
    assert.equal(brady.activeSpotlight?.id, 'diving_bradycardia');

    // 3. polar_temp_inversion
    const inv = createDiveTripState('whale', 'deep');
    inv.phase = 'DESCENDING';
    inv.targetDepth = 1200;
    inv.whale.depth = 655;
    inv.whale.oxygen = 92;
    inv.whale.bpm = 30;
    inv.whale.glideFactor = 0;
    inv.whale.lungVolume = 0.5;
    stepSimulation(inv, 0.04, env, createSimRuntime(3));
    assert.equal(inv.activeSpotlight?.id, 'polar_temp_inversion');

    // 4. sleep_adaptation (Narwhal half-brain)
    const sleep = createDiveTripState('narwhal', 'sleep');
    sleep.phase = 'SLEEPING';
    sleep.isSleepDive = true;
    sleep.phaseTimer = 1.6;
    stepSimulation(sleep, 0.04, env, createSimRuntime(4));
    assert.equal(sleep.activeSpotlight?.id, 'sleep_adaptation');
    assert.ok(sleep.activeSpotlight?.badgeText.includes('Half-Brain'));

    // 5. whisker_vortex (Elephant Seal)
    const whisk = createDiveTripState('seal', 'typical');
    whisk.phase = 'FORAGING';
    whisk.phaseTimer = 0.5;
    whisk.whale.depth = 120;
    whisk.whale.oxygen = 92;
    whisk.whale.bpm = 30;
    stepSimulation(whisk, 0.04, env, createSimRuntime(5));
    assert.equal(whisk.activeSpotlight?.id, 'whisker_vortex');

    // 6 & 7. dragonfish_sniper & lanternfish_counter_illum
    const dragItem = WILDLIFE_CATALOG.find((w) => w.kind === 'dragonfish')!;
    const lantItem = WILDLIFE_CATALOG.find((w) => w.kind === 'lanternfish')!;
    for (const [item, expected] of [
      [dragItem, 'dragonfish_sniper'],
      [lantItem, 'lanternfish_counter_illum'],
    ] as const) {
      const s = createDiveTripState('whale', 'deep');
      s.phase = 'FORAGING';
      s.whale.x = 640;
      s.whale.depth = 400;
      s.whale.oxygen = 92;
      s.whale.bpm = 30;
      s.triggeredMilestones.add('biolum_wake');
      s.creatures = [
        {
          uid: 55,
          data: item,
          x: 640,
          depth: 405,
          vx: 0,
          vy: 0,
          phase: 0,
          interacted: false,
          flashTimer: 0,
        },
      ];
      stepSimulation(s, 0.04, env, createSimRuntime(6));
      assert.equal(s.activeSpotlight?.id, expected);
    }

    // 8. prey_capture_evasion (Narwhal Suction Slurp)
    const cap = createDiveTripState('narwhal', 'typical');
    cap.phase = 'HUNTING';
    cap.huntDuration = 10;
    cap.phaseTimer = 7.8; // p = 0.78 -> stage2 capture!
    cap.whale.x = 640;
    cap.whale.depth = 200;
    cap.whale.oxygen = 92;
    cap.whale.bpm = 30;
    if (cap.prey) {
      cap.prey.visible = true;
      cap.prey.inked = false;
      cap.prey.x = 690;
      cap.prey.depth = 200;
    }
    stepSimulation(cap, 0.04, env, createSimRuntime(7));
    assert.equal(cap.activeSpotlight?.id, 'prey_capture_evasion');

    // 9. acoustic_buzz_trill (Weddell Laser Trill)
    const trill = createDiveTripState('weddell', 'typical');
    trill.phase = 'DESCENDING';
    trill.targetDepth = 400;
    trill.whale.depth = 120;
    trill.whale.oxygen = 92;
    trill.whale.bpm = 30;
    trill.sonarTimer = 0;
    stepSimulation(trill, 0.04, env, createSimRuntime(8));
    assert.equal(trill.activeSpotlight?.id, 'acoustic_buzz_trill');
  });

  it('enforces max 4 physiology spotlights per dive phase and deterministic per-trip rotation variety', () => {
    const s = createDiveTripState('whale', 'deep');
    s.phase = 'DESCENDING';
    const rt = createSimRuntime(1);
    const ev: ReturnType<typeof stepSimulation> = [];

    const makePhysSpec = (
      id:
        | 'glide_mode_engaged'
        | 'alveoli_sealed'
        | 'thermocline_cross'
        | 'polar_temp_inversion'
        | 'diving_bradycardia',
    ) => ({
      id,
      badgeText: id,
      accent: '#38e8ff',
      radiusPx: 72,
      anchor: { kind: 'hero_part' as const, part: 'body' as const },
      priority: 'normal' as const,
      category: 'physiology' as const,
      storyIcon: '🔬',
      storyPhase: 'PHYSIOLOGY',
      storyTitle: id,
      storyText: id,
    });

    for (const id of [
      'glide_mode_engaged',
      'alveoli_sealed',
      'thermocline_cross',
      'polar_temp_inversion',
    ] as const) {
      assert.equal(triggerPhenomenonSpotlight(s, rt, ev, makePhysSpec(id)), true);
      stepSpotlight(s, SPOTLIGHT_DURATION_SEC + 0.1, rt);
      stepSpotlight(s, SPOTLIGHT_COOLDOWN_SEC + 0.1, rt);
    }

    // 5th physiology spotlight in the same DESCENDING phase is capped by MAX_PHYSIOLOGY_SPOTLIGHTS_PER_PHASE
    assert.equal(MAX_PHYSIOLOGY_SPOTLIGHTS_PER_PHASE, 4);
    assert.equal(triggerPhenomenonSpotlight(s, rt, ev, makePhysSpec('diving_bradycardia')), false);
    assert.equal(s.activeSpotlight, null);

    // Phase change resets eligibility for the new phase
    s.phase = 'FORAGING';
    assert.equal(triggerPhenomenonSpotlight(s, rt, ev, makePhysSpec('diving_bradycardia')), true);

    // Deterministic seeded rotation produces distinct subsets across seeds
    const makeLcg = (seed: number) => {
      let x = seed >>> 0;
      return () => {
        x = (1664525 * x + 1013904223) >>> 0;
        return x / 0x100000000;
      };
    };
    const setA = selectTripPhysiologySpotlights(makeLcg(11), 6);
    const setA2 = selectTripPhysiologySpotlights(makeLcg(11), 6);
    const setB = selectTripPhysiologySpotlights(makeLcg(999), 6);
    assert.equal(setA.size, 6);
    assert.deepEqual([...setA], [...setA2]);
    assert.ok(PHYSIOLOGY_SPOTLIGHT_IDS.every((id) => typeof id === 'string'));
    assert.notDeepEqual([...setA].sort(), [...setB].sort());

    const rtReset = createSimRuntime(1);
    resetSimRuntime(rtReset, 2, makeLcg(11));
    assert.equal(rtReset.physiologySpotlightPool?.size, 6);
  });

  it('resolves Replay targets to replay the active episode from start or start a fresh active-diver dive', () => {
    const episodeIds: readonly RareEpisodeId[] = [
      'brinicle',
      'hydrothermal',
      'whalefall',
      'dvm',
      'bubble_net',
      'orca_wave_wash',
    ];
    for (const epId of episodeIds) {
      assert.deepEqual(resolveReplayMode(epId), {
        mode: epId,
        allowSurpriseEpisode: false,
      });
    }
    assert.deepEqual(resolveReplayMode(null), {
      mode: 'typical',
      allowSurpriseEpisode: false,
    });
    assert.deepEqual(resolveReplayMode(null, 'deep'), {
      mode: 'deep',
      allowSurpriseEpisode: false,
    });
    assert.deepEqual(resolveReplayMode(null, 'sleep'), {
      mode: 'sleep',
      allowSurpriseEpisode: false,
    });
  });

  it('waits for all narration, spotlights, popups, and sonar waves to settle plus a 2 s quiet pause before triple chime', () => {
    assert.equal(COMPLETE_CHIME_QUIET_DELAY_SEC, 2.0);

    // Holds and keeps quiet timer at 0 while narrator or scene activity is active
    let st = stepCompleteChimeWait({
      pending: true,
      quietSec: 0,
      realDt: 1.0,
      isComplete: true,
      narratorBusy: true,
      hasSpotlight: false,
      hasPopups: false,
      hasSonarWaves: false,
    });
    assert.deepEqual(st, { pending: true, quietSec: 0, shouldPlay: false });

    // Accumulates quiet time once clear, then resets if a popup/spotlight/wave appears
    st = stepCompleteChimeWait({
      pending: st.pending,
      quietSec: st.quietSec,
      realDt: 1.4,
      isComplete: true,
      narratorBusy: false,
      hasSpotlight: false,
      hasPopups: false,
      hasSonarWaves: false,
    });
    assert.equal(st.shouldPlay, false);
    assert.ok(Math.abs(st.quietSec - 1.4) < 1e-6);

    st = stepCompleteChimeWait({
      pending: st.pending,
      quietSec: st.quietSec,
      realDt: 0.2,
      isComplete: true,
      narratorBusy: false,
      hasSpotlight: false,
      hasPopups: true,
      hasSonarWaves: false,
    });
    assert.deepEqual(st, { pending: true, quietSec: 0, shouldPlay: false });

    // Requires full 2.0 s of continuous quiet before signaling shouldPlay
    st = stepCompleteChimeWait({
      pending: st.pending,
      quietSec: st.quietSec,
      realDt: 1.9,
      isComplete: true,
      narratorBusy: false,
      hasSpotlight: false,
      hasPopups: false,
      hasSonarWaves: false,
    });
    assert.equal(st.shouldPlay, false);

    st = stepCompleteChimeWait({
      pending: st.pending,
      quietSec: st.quietSec,
      realDt: 0.15,
      isComplete: true,
      narratorBusy: false,
      hasSpotlight: false,
      hasPopups: false,
      hasSonarWaves: false,
    });
    assert.deepEqual(st, { pending: false, quietSec: 0, shouldPlay: true });

    // Cancels cleanly when a new trip leaves COMPLETE
    const canceled = stepCompleteChimeWait({
      pending: true,
      quietSec: 1.5,
      realDt: 0.6,
      isComplete: false,
      narratorBusy: false,
      hasSpotlight: false,
      hasPopups: false,
      hasSonarWaves: false,
    });
    assert.deepEqual(canceled, { pending: false, quietSec: 0, shouldPlay: false });
  });

  it('computes accurate environmental telemetry snapshots across all 6 Rare Ocean Episodes', () => {
    const opts = { rng: () => 0.25 };

    const brinicle = createEpisodeTripState('brinicle', 'weddell', opts);
    assert.ok(brinicle.episode && brinicle.episode.kind === 'brinicle');
    brinicle.episode.tipDepth = 48.4;
    brinicle.episode.localTempC = -6.2;
    assert.deepEqual(getEpisodeTelemetry(brinicle.episode), {
      depthM: 48,
      pressureAtm: 6,
      tempText: '-6.2°C',
      showEnvStrip: true,
    });

    const hydro = createEpisodeTripState('hydrothermal', 'seal', opts);
    assert.ok(hydro.episode && hydro.episode.kind === 'hydrothermal');
    hydro.episode.seafloorDepth = 2400;
    hydro.episode.pressureAtm = 241;
    hydro.episode.localTempC = 380;
    assert.deepEqual(getEpisodeTelemetry(hydro.episode), {
      depthM: 2400,
      pressureAtm: 241,
      tempText: '380°C',
      showEnvStrip: true,
    });

    const whalefall = createEpisodeTripState('whalefall', 'whale', opts);
    assert.ok(whalefall.episode && whalefall.episode.kind === 'whalefall');
    whalefall.episode.carcassDepth = 1120;
    whalefall.episode.localTempC = 1.1;
    assert.deepEqual(getEpisodeTelemetry(whalefall.episode), {
      depthM: 1120,
      pressureAtm: 113,
      tempText: '1.1°C',
      showEnvStrip: true,
    });

    const dvm = createEpisodeTripState('dvm', 'whale', opts);
    assert.ok(dvm.episode && dvm.episode.kind === 'dvm');
    dvm.episode.isolumeDepthM = 340;
    dvm.episode.localTempC = -0.4;
    assert.deepEqual(getEpisodeTelemetry(dvm.episode), {
      depthM: 340,
      pressureAtm: 35,
      tempText: '-0.4°C',
      showEnvStrip: true,
    });

    const bubbleNet = createEpisodeTripState('bubble_net', 'whale', opts);
    assert.ok(bubbleNet.episode && bubbleNet.episode.kind === 'bubble_net');
    bubbleNet.episode.leadWhaleDepthM = 52;
    bubbleNet.episode.localTempC = -1.1;
    assert.deepEqual(getEpisodeTelemetry(bubbleNet.episode), {
      depthM: 52,
      pressureAtm: 6,
      tempText: '-1.1°C',
      showEnvStrip: true,
    });

    const waveWash = createEpisodeTripState('orca_wave_wash', 'weddell', opts);
    assert.ok(waveWash.episode && waveWash.episode.kind === 'orca_wave_wash');
    waveWash.episode.pod[0]!.z = -12.3;
    waveWash.episode.localTempC = -1.8;
    assert.deepEqual(getEpisodeTelemetry(waveWash.episode), {
      depthM: 12,
      pressureAtm: 2,
      tempText: '-1.8°C',
      showEnvStrip: false,
    });

    const brinePool = createEpisodeTripState('brine_pool', 'whale', opts);
    assert.ok(brinePool.episode && brinePool.episode.kind === 'brine_pool');
    brinePool.episode.localTempC = 12.0;
    assert.deepEqual(getEpisodeTelemetry(brinePool.episode), {
      depthM: 1800,
      pressureAtm: 181,
      tempText: '12.0°C',
      showEnvStrip: true,
    });

    const barreleye = createEpisodeTripState('barreleye_thief', 'whale', opts);
    assert.ok(barreleye.episode && barreleye.episode.kind === 'barreleye_thief');
    assert.deepEqual(getEpisodeTelemetry(barreleye.episode), {
      depthM: 720,
      pressureAtm: 73,
      tempText: '4.5°C',
      showEnvStrip: true,
    });
  });

  it('models Episode 7 Abyssal Brine Pool "Salt Beats Heat" density, halocline bounce, eel toxic recoil, and rim crab retreat', () => {
    // 1. First-principles "Salt Beats Heat": warm 12°C 165 PSU brine is ~101 kg/m³ denser than cold 2.2°C 35 PSU seawater
    const rhoSeawater = computeBrineDensityKgM3(35, 2.2, 1800);
    const rhoBrine = computeBrineDensityKgM3(165, 12.0, 1800);
    assert.ok(rhoBrine - rhoSeawater > 95 && rhoBrine - rhoSeawater < 110);

    // 2. Reduced-gravity internal wave tapers cleanly to 0 at shoreline and oscillates inside basin
    assert.equal(computeHaloclineWaveOffsetPx(235, 1.0, 0.5, 235), 0);
    assert.equal(computeHaloclineWaveOffsetPx(-260, 1.0, 0.5, 235), 0);
    const midWave = computeHaloclineWaveOffsetPx(30, 0.4, 0.8, 235);
    assert.ok(Number.isFinite(midWave) && Math.abs(midWave) > 0.1);

    // 3. Step through all 96s verifying Ch 2 buoyancy bounce, Ch 3 eel toxic spasm + recoil, and rim crab retreat
    const ep = createBrinePoolState(700, 1806);
    assert.equal(EPISODE_CATALOG.brine_pool.id, 'brine_pool');
    assert.ok(ep.reducedGravityMps2 > 0.8 && ep.reducedGravityMps2 < 1.2);

    let sawBounce = false;
    let sawSpasm = false;
    let sawRecoil = false;
    let sawSharkShock = false;
    let sawSquidShock = false;
    let maxCrabRetreat = 0;

    for (let i = 0; i < 960; i++) {
      const res = stepBrinePoolEpisode(ep, 0.1);
      if (res.bounceEvent) sawBounce = true;
      if (res.eelRecoilEvent) sawRecoil = true;
      if (res.predatorShockEvent === 'shark') sawSharkShock = true;
      if (res.predatorShockEvent === 'squid') sawSquidShock = true;
      if (ep.eels.some((e) => e.phase === 'spasm' && e.shockLevel === 1)) sawSpasm = true;
      for (const crab of ep.rimCrabs) {
        maxCrabRetreat = Math.max(maxCrabRetreat, crab.retreatProgress);
      }
    }

    assert.equal(ep.completed, true);
    assert.equal(sawBounce, true, 'Expected Ch 2 carcass to bounce on halocline');
    assert.equal(sawSpasm, true, 'Expected Ch 3 cutthroat eel to enter toxic spasm inside anoxic brine');
    assert.equal(sawRecoil, true, 'Expected Ch 3 cutthroat eel to recoil back above halocline');
    assert.equal(sawSharkShock, true, 'Expected Ch 1 patrolling sixgill/sleeper shark to graze brine and jolt upward');
    assert.equal(sawSquidShock, true, 'Expected Ch 2 curious deep-sea squid to dip head-foot tentacles and rocket away');
    assert.ok(maxCrabRetreat > 0.25, `Expected rim crabs to step back from lapping brine waves (got ${maxCrabRetreat})`);
    // Floating carcass stays buoyed on the halocline rather than sinking to seafloorDepth (1806 m)
    const carcass = ep.floaters[0]!;
    assert.equal(carcass.bounced, true);
    assert.ok(
      Math.abs(carcass.depthM - ep.haloclineDepthM) < 1.0,
      `Expected bounced carcass to float near halocline (${ep.haloclineDepthM} m), got ${carcass.depthM} m`
    );
  });

  it('models Episode 8 Deep-Sea Barreleye Fish optical attenuation, gimbal 90° -> 0° -> 90° rotation, snare, snatch, and dome deflection', () => {
    // 1. 475 nm downwelling blue skylight decays monotonically with depth
    const light100 = computeBlueAttenuation(100);
    const light700 = computeBlueAttenuation(700);
    assert.ok(light100 > light700 && light700 > 0 && light700 < 1e-6);

    // 2. Step through 96 s verifying Ch 2 snare, Ch 3 gimbal forward rotation, prey snatch, dome deflection, and Ch 4 reset
    const ep = createBarreleyeState(700, 700);
    assert.equal(EPISODE_CATALOG.barreleye_thief.id, 'barreleye_thief');
    assert.equal(ep.eyePitchDeg, 90);
    assert.ok(getEpisodeFeatureFact('barreleye_thief', 'barreleye_dome').name.includes('Skull Dome'));
    assert.ok(getEpisodeFeatureFact('barreleye_thief', 'barreleye_eyes').name.includes('Tubular Eyes'));

    let sawSnare = false;
    let sawSnatch = false;
    let sawDeflect = false;
    let minEyePitchDeg = 90;
    let maxBodyPitchDeg = 0;

    for (let i = 0; i < Math.round(ep.duration * 10) + 5; i++) {
      const res = stepBarreleyeEpisode(ep, 0.1);
      if (res.snareEvent) sawSnare = true;
      if (res.snatchEvent) sawSnatch = true;
      if (res.deflectEvent) sawDeflect = true;
      minEyePitchDeg = Math.min(minEyePitchDeg, ep.eyePitchDeg);
      maxBodyPitchDeg = Math.max(maxBodyPitchDeg, ep.bodyPitchDeg);
    }

    assert.equal(ep.completed, true);
    assert.equal(sawSnare, true, 'Expected Ch 2 copepod snare event');
    assert.equal(sawSnatch, true, 'Expected Ch 3 copepod snatch event');
    assert.equal(sawDeflect, true, 'Expected Ch 3 nematocyst dome deflection event');
    assert.equal(ep.preyEaten, true);
    assert.ok(minEyePitchDeg <= 20, `Expected gimbal eyes to swivel forward <= 20°, got ${minEyePitchDeg}°`);
    assert.ok(maxBodyPitchDeg >= 38, `Expected nose-up pitch >= 38°, got ${maxBodyPitchDeg}°`);
    assert.equal(ep.eyePitchDeg, 90, 'Expected Ch 4 eyes to reset back to 90° upward scan');
    assert.equal(ep.bodyPitchDeg, 0, 'Expected Ch 4 body pitch to level back to 0°');
  });

  it('models Episode 9 Pelagic Thresher Shark with field-measured tail speed (Oliver et al. 2013), 1.0× full-speed whip, and 0.25× parametric slow-mo replay', () => {
    // 1. Plain dynamic pressure at the fastest filmed slap (21.8 m/s) is ~2.4 atm, below 3.2 atm ambient at 22 m
    assert.ok(Math.abs(computeTipDynamicPressureAtm(21.8) - 2.4) <= 0.1, `q at 21.8 m/s, got ${computeTipDynamicPressureAtm(21.8)}`);
    assert.ok(computeTipDynamicPressureAtm(5) < 0.2);

    // 2. Parametric strike evaluator peaks at the fastest filmed slap (21.8 m/s ≈ 78 km/h), never the old 26 m/s figure
    const sMid = evaluateThresherStrike(0.38);
    const sPost = evaluateThresherStrike(0.65);
    assert.ok(sMid.tipSpeedMps >= 20 && sMid.tipSpeedMps <= 22.5, `Expected peak 20–22.5 m/s, got ${sMid.tipSpeedMps}`);
    assert.ok(sMid.tipSpeedKmh <= 81, `Expected peak ≤ 81 km/h, got ${sMid.tipSpeedKmh}`);
    assert.ok(sPost.cavitationAlpha > 0.5 && sPost.scatterAmt > 0.8);
    for (let u = 0; u <= 1.0001; u += 0.01) {
      assert.ok(evaluateThresherStrike(u).tipSpeedMps <= 21.8 + 1e-9, `tip speed above 21.8 m/s at u=${u.toFixed(2)}`);
    }

    // 3. Step through full 90 s episode verifying Ch 3a full-speed crack -> rewind -> Ch 3b 0.25× slow-mo boom -> Ch 4 harvest
    const ep = createThresherWhipState(700, 22);
    assert.equal(EPISODE_CATALOG.thresher_whip.id, 'thresher_whip');
    assert.equal(ep.baseDepthM, 22);
    assert.ok(getEpisodeFeatureFact('thresher_whip', 'thresher_tail').name.includes('Scythe'));
    assert.ok(getEpisodeFeatureFact('thresher_whip', 'thresher_cavitation').name.includes('Bubble'));

    let sawCrack = false;
    let sawRewindStarted = false;
    let sawSlowMoReplay = false;
    let sawSlowMoBoom = false;
    let sawRewind = false;
    let maxTipKmh = 0;
    const snapshots = new Map<number, { x: number; depth: number; pitch: number }>();
    let minDepth = Infinity;
    let maxDepth = -Infinity;

    for (let i = 0; i < 900; i++) {
      const res = stepThresherWhipEpisode(ep, 0.1);
      minDepth = Math.min(minDepth, ep.sharkDepthM);
      maxDepth = Math.max(maxDepth, ep.sharkDepthM);
      if (res.fullSpeedCrackEvent) sawCrack = true;
      if (res.rewindStarted) sawRewindStarted = true;
      if (res.slowMoBoomEvent) sawSlowMoBoom = true;
      if (ep.replayActive) sawSlowMoReplay = true;
      if (ep.ch3Beat === 'rewind') sawRewind = true;
      maxTipKmh = Math.max(maxTipKmh, ep.tipSpeedKmh);
      snapshots.set(Math.round(ep.elapsed * 10), {
        x: ep.sharkXM,
        depth: ep.sharkDepthM,
        pitch: ep.sharkPitchRad,
      });
    }

    // Verify smooth C0 continuity across chapter boundaries (20 s, 42 s, 68 s)
    for (const boundaryTenths of [200, 420, 680]) {
      const before = snapshots.get(boundaryTenths - 1)!;
      const after = snapshots.get(boundaryTenths + 1)!;
      assert.ok(Math.abs(after.x - before.x) < 0.08, `Expected smooth sharkXM across t=${boundaryTenths / 10}s`);
      assert.ok(Math.abs(after.depth - before.depth) < 0.08, `Expected smooth depth across t=${boundaryTenths / 10}s`);
      assert.ok(Math.abs(after.pitch - before.pitch) < 0.08, `Expected smooth pitch across t=${boundaryTenths / 10}s`);
    }

    assert.equal(ep.completed, true);
    assert.equal(sawCrack, true, 'Expected Ch 3a full-speed whip-crack event');
    assert.equal(sawRewind, true, 'Expected brief rewind beat before slow-mo replay');
    assert.equal(sawRewindStarted, true, 'Expected rewindStarted transition signal');
    assert.equal(sawSlowMoReplay, true, 'Expected Ch 3b 0.25× slow-mo replay active window');
    assert.equal(sawSlowMoBoom, true, 'Expected Ch 3b slow-mo sub-bass boom event');
    assert.ok(maxTipKmh >= 75 && maxTipKmh <= 81, `Expected max tip speed ≈ 78 km/h, got ${maxTipKmh}`);
    assert.equal(ep.harvestedCount, 6, 'Expected all 6 stunned sardines harvested by Ch 4 end');
    // True depth stays inside the 10–25 m filming band and close to the 22 m stage (no ±7.5 m pixel artefact)
    assert.ok(minDepth >= 21 && maxDepth <= 23, `Expected shark depth within 21–23 m, got ${minDepth}–${maxDepth}`);
  });

  it('draws Episode 9 at true scale through the close-up lens', () => {
    // Shark : sardine ≈ 3.1 m : 11.6 cm ≈ 27 (Oliver et al. 2013)
    const ratio = THRESHER_SHARK_TL_M / THRESHER_SARDINE_LEN_M;
    assert.ok(ratio >= 24 && ratio <= 30, `Expected shark/sardine ≈ 27, got ${ratio.toFixed(1)}`);

    // Desktop: shark ≈ 38% of the viewport width; mobile: ≤ 55% and the stage still fits
    const desk = computeThresherLens(1280, 800);
    assert.ok(Math.abs((THRESHER_SHARK_TL_M * desk.pxPerM) / 1280 - 0.38) < 0.005, 'desktop shark ≈ 38% of width');
    const mob = computeThresherLens(390, 844);
    const mobFrac = (THRESHER_SHARK_TL_M * mob.pxPerM) / 390;
    assert.ok(mobFrac <= 0.55 && mobFrac >= 0.35, `mobile shark fraction ${mobFrac.toFixed(2)}`);

    // Shark, tail tip (with the renderer's ±0.12 rad ambient sway) and ball stay on screen for the whole 90 s
    for (const [w, h] of [[1280, 800], [390, 844], [768, 1024], [1920, 1080]] as const) {
      const ep = createThresherWhipState(w * 0.56, 22, w, h);
      for (let i = 0; i < 900; i++) {
        stepThresherWhipEpisode(ep, 0.1);
        for (const sway of [-0.12, 0, 0.12]) {
          const lay = computeThresherScreenLayout(ep, sway);
          const at = `${w}×${h}, t=${ep.elapsed.toFixed(1)} s, sway=${sway}`;
          assert.ok(lay.tipX >= 0 && lay.tipX <= w, `tail tip x=${lay.tipX.toFixed(0)} off screen at ${at}`);
          assert.ok(lay.tipY >= 0 && lay.tipY <= h, `tail tip y=${lay.tipY.toFixed(0)} off screen at ${at}`);
          assert.ok(lay.sharkX >= 0 && lay.sharkX <= w && lay.sharkY >= 0 && lay.sharkY <= h, `shark off screen at ${at}`);
          assert.ok(lay.ballX - lay.ballRadiusPx >= -1 && lay.ballX + lay.ballRadiusPx <= w + 1, `ball off screen at ${at}`);
        }
      }
    }

    // The strike visibly reaches the stunned fish: the tip ends its whip inside the ball
    const strike = computeThresherStrikeTipStageM(0.46);
    const dist = Math.hypot(strike.xM - THRESHER_BALL_STAGE_M.xM, strike.yM - THRESHER_BALL_STAGE_M.yM);
    assert.ok(dist <= THRESHER_BALL_STAGE_M.compressedRadiusM, `strike zone ${dist.toFixed(2)} m from ball centre`);
  });

  it('keeps refuted thresher claims out of every on-screen string', () => {
    const strings: string[] = [
      EPISODE_CATALOG.thresher_whip.scienceHook,
      EPISODE_CATALOG.thresher_whip.featureFact.desc,
      ...(['thresher_tail', 'thresher_cavitation', 'thresher_pectorals', 'thresher_baitball'] as const).flatMap((k) => {
        const f = getEpisodeFeatureFact('thresher_whip', k);
        return [f.name, f.depthLabel, f.desc, f.interaction];
      }),
      NARRATION_CUES.thresher_whip_ch0.text,
      NARRATION_CUES.thresher_whip_ch2.text,
      ...EPISODE_SPOTLIGHT_BEATS.filter((b) => b.episode === 'thresher_whip').flatMap((b) => [b.badgeText, b.xrayOffBadgeText ?? '']),
    ];
    for (const text of strings) {
      assert.ok(
        !/94 km\/h|>\s?90 km|past 90|ninety|26 m\/s|without (even )?touching|without direct contact|60\+/i.test(text),
        `Refuted claim in: ${text}`
      );
    }
  });

  it('keeps refuted thresher claims out of every source file that feeds on-screen copy', () => {
    // Story cards (app.ts), chat starters (chatContext.ts), popups & badges (simEngine.ts), narration (content.ts),
    // fact cards (episodes.ts) and canvas labels (render/episodes.ts) are scanned as source text.
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
    const appFiles = fs
      .readdirSync(path.join(root, 'ts/app'))
      .filter((f) => f.endsWith('.ts'))
      .sort()
      .map((f) => `ts/app/${f}`);
    assert.ok(appFiles.length >= 6, `claims scan read only ${appFiles.length} ts/app/*.ts files`);
    const episodeFiles = fs
      .readdirSync(path.join(root, 'ts/episodes'))
      .filter((f) => f.endsWith('.ts'))
      .sort()
      .map((f) => `ts/episodes/${f}`);
    // Non-vacuous: the 24 per-episode files plus shared/storyClock/progress + 3 dispatchers must all be scanned.
    assert.ok(episodeFiles.length >= 30, `claims scan read only ${episodeFiles.length} ts/episodes/*.ts files`);
    const simFiles = fs
      .readdirSync(path.join(root, 'ts/sim'))
      .filter((f) => f.endsWith('.ts'))
      .sort()
      .map((f) => `ts/sim/${f}`);
    assert.ok(simFiles.length >= 9, `claims scan read only ${simFiles.length} ts/sim/*.ts files`);
    const pelagicRenderFiles = fs
      .readdirSync(path.join(root, 'ts/render/episodes/pelagicHunters'))
      .filter((f) => f.endsWith('.ts'))
      .sort()
      .map((f) => `ts/render/episodes/pelagicHunters/${f}`);
    assert.ok(pelagicRenderFiles.length >= 4, `claims scan read only ${pelagicRenderFiles.length} ts/render/episodes/pelagicHunters/*.ts files`);
    const files = ['ts/app.ts', ...appFiles, 'ts/ui/episodeChapterStory.ts', 'ts/chatContext.ts', 'ts/simEngine.ts', ...simFiles, 'ts/content.ts', 'ts/episodeData.ts', 'ts/episodeFeatureFacts.ts', 'ts/episodes.ts', ...episodeFiles, 'ts/render/episodes.ts', 'ts/render/episodes/pelagicHunters.ts', ...pelagicRenderFiles];
    const refuted = /94 km\/h|>\s?90 km\/h|past 90 km|ninety kilometers|~26 m\/s|without (even )?touching|without direct contact|cavitation shockwave|herding 60\+|60\+ (silver )?sardines/i;
    for (const rel of files) {
      const src = fs.readFileSync(path.join(root, rel), 'utf8');
      const m = src.match(refuted);
      assert.equal(m, null, `Refuted thresher claim "${m?.[0]}" found in ${rel}`);
    }
  });

  it('hit-tests the thresher tail, pectoral fin, bubble plume and bait ball through the close-up lens', () => {
    const VW = 1280;
    const VH = 800;
    const state = createEpisodeTripState('thresher_whip', 'seal', { viewportWidth: VW });
    const ep = state.episode;
    assert.ok(ep && ep.kind === 'thresher_whip');
    ep.sceneWidthPx = VW;
    ep.sceneHeightPx = VH;

    // Ch 1 (t = 5 s): tail tip, pectoral fin, ball
    stepThresherWhipEpisode(ep, 5);
    let lay = computeThresherScreenLayout(ep);
    const L = lay.sharkScale;
    assert.deepEqual(hitTestScene(state, lay.tipX, lay.tipY, VW, VH), { kind: 'episode_feature', featureId: 'thresher_tail' });
    assert.deepEqual(
      hitTestScene(state, lay.sharkX + 10 * L * ep.sharkFacing, lay.sharkY + 30 * L, VW, VH),
      { kind: 'episode_feature', featureId: 'thresher_pectorals' }
    );
    assert.deepEqual(hitTestScene(state, lay.ballX, lay.ballY, VW, VH), { kind: 'episode_feature', featureId: 'thresher_baitball' });
    // The bubble plume is not clickable before the strike
    assert.notDeepEqual(hitTestScene(state, lay.bubbleX, lay.bubbleY, VW, VH), { kind: 'episode_feature', featureId: 'thresher_cavitation' });

    // Ch 3 slow-mo (u ≈ 0.6): bubble plume is live and clickable
    stepThresherWhipEpisode(ep, 57.7 - ep.elapsed);
    assert.ok(ep.cavitationAlpha > 0.05);
    lay = computeThresherScreenLayout(ep);
    assert.deepEqual(hitTestScene(state, lay.bubbleX, lay.bubbleY, VW, VH), { kind: 'episode_feature', featureId: 'thresher_cavitation' });
  });
});
