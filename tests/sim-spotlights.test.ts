import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getDiverPartLocalOffset, projectDiverPoint } from '../ts/render/divers.js';
import {
  EPISODE_SPOTLIGHT_COOLDOWN_SEC,
  SPOTLIGHT_COOLDOWN_SEC,
  SPOTLIGHT_DURATION_SEC,
  computeSpotlightEnvelope,
  WILDLIFE_CATALOG,
} from '../ts/data.js';
import {
  createDiveTripState,
  createEpisodeTripState,
  createSimRuntime,
  stepSimulation,
  stepSpotlight,
  triggerPhenomenonSpotlight,
} from '../ts/simEngine.js';
import { DIVER_ORDER, DIVER_SPECS, narwhalTuskTapsPrey } from '../ts/divers.js';
import { PREY_CATALOG } from '../ts/content.js';
import type { CreatureInstance, SimulationState } from '../ts/types.js';
import { makeHitTestState, makeTestWhale } from './helpers/simFixtures.js';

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
