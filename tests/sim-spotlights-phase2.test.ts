import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_PHYSIOLOGY_SPOTLIGHTS_PER_PHASE,
  SPOTLIGHT_COOLDOWN_SEC,
  SPOTLIGHT_DURATION_SEC,
  WILDLIFE_CATALOG,
} from '../ts/data.js';
import {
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
import {
  EPISODE_SPOTLIGHT_KEYS_BY_EPISODE,
  resolveEpisodeFeatureWorldPos,
  resolveReplayMode,
} from '../ts/episodes.js';
import type { RareEpisodeId } from '../ts/types.js';
import {
  COMPLETE_CHIME_QUIET_DELAY_SEC,
  stepCompleteChimeWait,
} from '../ts/narrator.js';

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
});
