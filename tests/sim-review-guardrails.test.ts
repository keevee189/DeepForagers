import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { depthMarkerLabels } from '../ts/renderer.js';
import { buildSystemInstruction } from '../ts/chatContext.js';
import { computeOxygenDrainPerSec, getDiverMaxDepthScaleM } from '../ts/data.js';
import {
  createDiveTripState,
  createEpisodeTripState,
  createSimRuntime,
  seekDiverToStep,
  seekEpisodeToChapter,
  stepSimulation,
  stepSpotlight,
} from '../ts/simEngine.js';
import {
  computeOrcaSpyCamMix,
  computeOrcaSpyhopSideLayout,
  resolveEpisodeFeatureWorldPos,
} from '../ts/episodes.js';
import { DIVER_ORDER } from '../ts/divers.js';

describe('20261206 Review Guardrails (Ep 24, Diver C, Diver D)', () => {
  it('decouples shallow/non-polar episodes from Polar Surface and Bull Sperm Whale Gemini identity', async () => {
    const { getEpisodeSurfaceZoneName, isPolarEpisode } = await import('../ts/episodes.js');
    assert.equal(getEpisodeSurfaceZoneName('dolphin_mud_ring'), 'Coastal Shallows');
    assert.equal(getEpisodeSurfaceZoneName('coral_spawning'), 'Sunlit Reef Surface');
    assert.equal(isPolarEpisode('brinicle'), true);
    assert.equal(isPolarEpisode('dolphin_mud_ring'), false);
    assert.equal(isPolarEpisode('coral_spawning'), false);

    for (const kind of ['dolphin_mud_ring', 'coral_spawning', 'larvacean_mucus_palace'] as const) {
      const prompt = buildSystemInstruction({
        entityKind: 'scene',
        entityId: `scene_${kind}`,
        name: kind,
        depthLabel: '1 m',
        description: 'Live test scene',
        interaction: 'Click features',
        activeDiver: 'whale',
        phase: 'FORAGING',
        episodeKind: kind,
        episodeChapter: 'Ch 1',
        currentDepthMeters: 1,
        pressureAtm: 1,
        tempC: 26,
        xrayMode: true,
      });
      assert.equal(prompt.includes('Bull Sperm Whale'), false, `${kind} prompt omits Bull Sperm Whale`);
      assert.equal(prompt.includes('Oxygen Store Partitioning'), false, `${kind} prompt omits whale O2 stores`);
      if (kind === 'dolphin_mud_ring') {
        assert.ok(prompt.includes('do NOT aim'), 'dolphin prompt includes DOLPHIN_GUIDE_NOTES');
      }
    }
  });

  it('enforces Bluefin 800m gauge, 0 O2 drain, non-polar thermocline, and no 0% Lungs in Gemini', () => {
    assert.equal(getDiverMaxDepthScaleM('bluefin_tuna', false), 800);
    assert.equal(computeOxygenDrainPerSec(15, 'bluefin_tuna', false, false, 0), 0);
    const bluefinPrompt = buildSystemInstruction({
      entityKind: 'scene',
      entityId: 'scene_bluefin_tuna',
      name: 'Pacific Bluefin Tuna',
      depthLabel: '200 m',
      description: 'Kuroshio bounce dive',
      interaction: 'Hydraulic turn',
      activeDiver: 'bluefin_tuna',
      phase: 'DESCENDING',
      episodeKind: null,
      currentDepthMeters: 200,
      pressureAtm: 21,
      tempC: 15,
      xrayMode: true,
    });
    assert.equal(bluefinPrompt.includes('0% Lungs'), false, 'bluefin prompt omits 0% Lungs');
    assert.ok(bluefinPrompt.includes('Obligate 24/7 ram ventilator'));
  });

  it('keeps Beaked Whale free of No Bends / -50% O2 and uses dedicated repositioning sonar', () => {
    const beakedPrompt = buildSystemInstruction({
      entityKind: 'scene',
      entityId: 'scene_beaked_whale',
      name: 'Cuvier’s Beaked Whale',
      depthLabel: '600 m',
      description: 'Deep foraging',
      interaction: 'Echolocation',
      activeDiver: 'beaked_whale',
      phase: 'DESCENDING',
      episodeKind: null,
      currentDepthMeters: 600,
      pressureAtm: 61,
      tempC: 6,
      xrayMode: true,
      glideActive: true,
      flukeEffortPct: 0,
    });
    assert.equal(beakedPrompt.includes('No Bends'), false);
    assert.equal(beakedPrompt.includes('-50% O₂'), false);
    assert.equal(beakedPrompt.includes('~50% O₂ savings'), false);

    const s = createDiveTripState('beaked_whale', 'typical', { viewportWidth: 1280 });
    const rt = createSimRuntime(42);
    s.phase = 'REPOSITIONING';
    s.targetDepth = 700;
    s.whale.depth = 300;
    s.whale.spermacetiCool = 0;
    stepSimulation(s, 0.25, { viewportWidth: 1280, pxPerMeter: 4.5 }, rt);
    assert.equal(s.sonarLabel, 'Radio Silence (< ~475 m)');
    assert.equal(s.whale.spermacetiCool, 0);

    s.whale.depth = 520;
    s.sonarTimer = 0;
    stepSimulation(s, 0.25, { viewportWidth: 1280, pxPerMeter: 4.5 }, rt);
    assert.equal(s.sonarLabel, 'Echolocation');
    assert.equal(s.whale.spermacetiCool, 0);
  });

  it('emits species-accurate FORAGING copy for leatherback/beaked_whale and esophageal papillae Hunt copy for leatherback', () => {
    for (const diver of ['leatherback', 'beaked_whale', 'bluefin_tuna'] as const) {
      const s = createDiveTripState(diver, 'typical', { viewportWidth: 1280 });
      const rt = createSimRuntime(17);
      s.phase = 'DESCENDING';
      s.whale.depth = Math.max(0, s.targetDepth - 0.5);
      const allEvents = [];
      for (let i = 0; i < 40 && s.phase === 'DESCENDING'; i++) {
        allEvents.push(...stepSimulation(s, 0.1, { viewportWidth: 1280, pxPerMeter: 4.5 }, rt));
      }
      assert.equal(s.phase, 'FORAGING');
      const foragingStory = allEvents.find((ev) => ev.kind === 'story' && ev.phase.startsWith('FORAGING SCAN'));
      assert.ok(foragingStory && foragingStory.kind === 'story', `${diver} should emit FORAGING SCAN story`);
      assert.equal(/sperm whale/i.test(foragingStory.text), false, `${diver} must never leak sperm whale text`);
      if (diver === 'leatherback') {
        assert.ok(/leatherback/i.test(foragingStory.text));
      } else if (diver === 'beaked_whale') {
        assert.ok(/beaked whale/i.test(foragingStory.text));
      } else {
        assert.equal(foragingStory.icon, '👁️');
      }
    }

    // Leatherback hunting jellyfish must emit esophageal papillae capture copy, never polar suction copy
    const ls = createDiveTripState('leatherback', 'typical', { viewportWidth: 1280 });
    const lrt = createSimRuntime(23);
    seekDiverToStep(ls, 2, { viewportWidth: 1280, pxPerMeter: 4.5 }, lrt);
    assert.equal(ls.phase, 'HUNTING');
    ls.activeSpotlight = null;
    lrt.spotlightCooldownSec = 0;
    ls.triggeredMilestones.add('myoglobin_store');
    const huntEvents = [];
    let sawSpikyPopup = false;
    for (let i = 0; i < 400 && ls.phase === 'HUNTING'; i++) {
      huntEvents.push(...stepSimulation(ls, 0.05, { viewportWidth: 1280, pxPerMeter: 4.5 }, lrt));
      huntEvents.push(...stepSpotlight(ls, 0.05, lrt, { viewportWidth: 1280, pxPerMeter: 4.5 }));
      if (ls.popups.some((p) => p.text.includes('Spiky Throat'))) {
        sawSpikyPopup = true;
      }
    }
    const huntStories = huntEvents.filter((ev) => ev.kind === 'story');
    assert.equal(
      huntStories.some((ev) => /suction slurp|tongue piston|polar divers/i.test(`${ev.title} ${ev.text}`)),
      false,
      'leatherback hunt must never emit polar suction-slurp copy'
    );
    assert.ok(
      huntStories.some((ev) => /throat spines|papillae/i.test(`${ev.phase} ${ev.title}`)) || sawSpikyPopup,
      'leatherback hunt should highlight backward esophageal papillae'
    );
  });

  it('keeps Beaked Whale submerged near 2.4 m in BREATHING and syncs flipperTuck with breathCount >= 2', () => {
    const s = createDiveTripState('beaked_whale', 'typical', { viewportWidth: 1280 });
    const rt = createSimRuntime(42);
    s.phase = 'BREATHING';
    s.phaseTimer = 0;
    s.breathCount = 0;
    s.whale.depth = 2.4;
    s.whale.flipperTuck = 0;

    // Prior to breathCount 2 (t < 4.5 s), flippers stay untucked
    for (let i = 0; i < 30; i++) {
      stepSimulation(s, 0.1, { viewportWidth: 1280, pxPerMeter: 4.5 }, rt);
    }
    assert.equal(s.breathCount, 1);
    assert.equal(s.whale.flipperTuck, 0);
    assert.ok(Math.abs(s.whale.depth - 2.4) < 0.35, `expected ~2.4 m breathing depth, got ${s.whale.depth}`);

    // Once breathCount hits 2 ('Flippers tucked!'), flipperTuck smoothly rises toward 1
    for (let i = 0; i < 25; i++) {
      stepSimulation(s, 0.1, { viewportWidth: 1280, pxPerMeter: 4.5 }, rt);
    }
    assert.equal(s.breathCount, 2);
    assert.ok((s.whale.flipperTuck ?? 0) > 0.4, `expected flipperTuck > 0.4 after breathCount 2, got ${s.whale.flipperTuck}`);
  });

  it('deduplicates Narwhal 5-deg Laser Sonar and Sperm Whale surface spout popups', () => {
    const ns = createDiveTripState('narwhal', 'deep', { viewportWidth: 1280 });
    const nrt = createSimRuntime(9);
    ns.phase = 'DESCENDING';
    ns.whale.depth = 300;
    ns.popups.push({ x: ns.whale.x + 115, depth: 292, text: '5° Laser Sonar 🎯', color: '#38e8ff', life: 2.0 });
    for (let i = 0; i < 12; i++) {
      ns.sonarTimer = 0;
      stepSimulation(ns, 0.05, { viewportWidth: 1280, pxPerMeter: 4.5 }, nrt);
    }
    assert.equal(
      ns.popups.filter((p) => p.text === '5° Laser Sonar 🎯').length,
      1,
      'Narwhal sonar popup must not duplicate while already visible'
    );

    const ws = createDiveTripState('whale', 'typical', { viewportWidth: 1280 });
    const wrt = createSimRuntime(11);
    ws.phase = 'BREATHING';
    ws.phaseTimer = 0;
    ws.breathCount = 0;
    for (let i = 0; i < 26; i++) {
      stepSimulation(ws, 0.1, { viewportWidth: 1280, pxPerMeter: 4.5 }, wrt);
    }
    assert.ok(
      ws.popups.filter((p) => p.text === 'WHOOSH! 45° Spout! 💨').length <= 1,
      'Sperm Whale spout popup must not stack duplicates'
    );
  });

  it('returns species-accurate depth markers without leaking Sperm Whale or Seal Record into other divers', () => {
    for (const diver of DIVER_ORDER) {
      const joined = depthMarkerLabels(diver)
        .map((m) => m.label)
        .join('\n');
      assert.equal(
        /sperm whale/i.test(joined),
        diver === 'whale',
        `${diver} depth markers Sperm Whale check`
      );
      assert.equal(
        /seal record/i.test(joined),
        diver === 'seal',
        `${diver} depth markers Seal Record check`
      );
      assert.equal(
        /beaked whale/i.test(joined),
        diver === 'beaked_whale',
        `${diver} depth markers Beaked Whale check`
      );
    }
    const episodeMarkers = depthMarkerLabels(null)
      .map((m) => m.label)
      .join('\n');
    assert.doesNotMatch(episodeMarkers, /sperm whale|seal record|kuroshio|beaked whale/i);
  });

  it('computes deterministic orca_wave_wash side-view spy-hop camera mix & spotlight parity across chapters', () => {
    assert.equal(computeOrcaSpyCamMix(0), 0);
    assert.equal(computeOrcaSpyCamMix(1.79), 0);
    const rampIn = computeOrcaSpyCamMix(2.6);
    assert.ok(rampIn > 0.45 && rampIn < 0.55, `Expected midpoint rampIn ~0.5, got ${rampIn}`);
    assert.equal(computeOrcaSpyCamMix(3.4), 1);
    assert.equal(computeOrcaSpyCamMix(7.5), 1);
    assert.equal(computeOrcaSpyCamMix(11.4), 1);
    const rampOut = computeOrcaSpyCamMix(12.4);
    assert.ok(rampOut > 0.45 && rampOut < 0.55, `Expected midpoint rampOut ~0.5, got ${rampOut}`);
    assert.equal(computeOrcaSpyCamMix(13.4), 0);
    assert.equal(computeOrcaSpyCamMix(48), 0);
    assert.equal(computeOrcaSpyCamMix(88), 0);

    const state = createEpisodeTripState('orca_wave_wash', 'weddell', { viewportWidth: 1280, pxPerMeter: 4.5 });
    const runtime = createSimRuntime(1);
    assert.equal(state.episode?.kind, 'orca_wave_wash');
    if (state.episode?.kind === 'orca_wave_wash') {
      state.episode.storyTimeSec = 7.5;
      state.episode.pod[0]!.spyHop = 0.9;
      const layout = computeOrcaSpyhopSideLayout(state.episode, 1280, 800);
      const spyPos = resolveEpisodeFeatureWorldPos(state, 'orca_wave_wash', 'orcawash_spy_hop', 1280, 800);
      const apronPos = resolveEpisodeFeatureWorldPos(state, 'orca_wave_wash', 'orcawash_submerged_apron', 1280, 800);
      assert.ok(Math.abs((spyPos.x - state.cameraX) - layout.leadAnchor.x) < 1e-6);
      assert.ok(Math.abs((apronPos.x - state.cameraX) - layout.apronAnchor.x) < 1e-6);
    }
    seekEpisodeToChapter(state, 2, { viewportWidth: 1280, pxPerMeter: 4.5 }, runtime);
    if (state.episode?.kind === 'orca_wave_wash') {
      assert.equal(computeOrcaSpyCamMix(state.episode.storyTimeSec), 0);
    }
  });

  it('keeps all 4 orcas swimming forward (dot(v,h) > 0) during Ch 3 post-wash pursuit and preserves C0 continuity at t=88 s', () => {
    for (const totalPasses of [2, 3] as const) {
      for (const outcome of ['capture', 'escape'] as const) {
        const state = createEpisodeTripState('orca_wave_wash', 'weddell', {
          viewportWidth: 1280,
          pxPerMeter: 4.5,
          rng: () => 0.4,
        });
        assert.equal(state.episode?.kind, 'orca_wave_wash');
        if (state.episode?.kind !== 'orca_wave_wash') continue;
        state.episode.totalPasses = totalPasses;
        state.episode.outcome = outcome;
        const runtime = createSimRuntime(1);

        // Step cleanly through Ch 3 final pass u >= 0.58 up to t = 87.95 s
        const tailStartStoryT = totalPasses === 2 ? 48 + 0.58 * 40 : 70 + 0.58 * 18;
        let prevPod = state.episode.pod.map((o) => ({ x: o.x, y: o.y }));
        let prevSealX = -Infinity;
        let checkedSamples = 0;

        while (state.episode.storyTimeSec < 87.95) {
          stepSimulation(state, 0.1, { viewportWidth: 1280, pxPerMeter: 4.5 }, runtime);
          const ep = state.episode;
          if (ep.kind !== 'orca_wave_wash') break;
          if (ep.storyTimeSec >= tailStartStoryT + 0.25 && ep.storyTimeSec < 87.95) {
            for (let i = 0; i < ep.pod.length; i++) {
              const orca = ep.pod[i]!;
              const vx = orca.x - prevPod[i]!.x;
              const vy = orca.y - prevPod[i]!.y;
              const dot = vx * Math.cos(orca.headingRad) + vy * Math.sin(orca.headingRad);
              assert.ok(
                dot > 0,
                `Expected forward swimming dot(v,h) > 0 for orca ${i} at t=${ep.storyTimeSec.toFixed(2)} (${totalPasses}-pass ${outcome}), got ${dot}`
              );
            }
            assert.ok(
              ep.sealX > prevSealX,
              `Expected sealX to advance monotonically at t=${ep.storyTimeSec.toFixed(2)}`
            );
            assert.ok(ep.sealX < ep.fastIceEdgeX, 'Seal should stay left of fastIceEdgeX before Ch 4');
            checkedSamples++;
          }
          prevPod = ep.pod.map((o) => ({ x: o.x, y: o.y }));
          prevSealX = ep.sealX;
        }
        assert.ok(checkedSamples >= 10, `Expected >= 10 tail samples, got ${checkedSamples}`);

        const preSeal = { x: state.episode.sealX, y: state.episode.sealY };
        const prePod = state.episode.pod.map((o) => ({ x: o.x, y: o.y }));
        // Cross t = 88 s into Ch 4
        while (state.episode.storyTimeSec < 88.05) {
          stepSimulation(state, 0.05, { viewportWidth: 1280, pxPerMeter: 4.5 }, runtime);
        }
        const postSeal = { x: state.episode.sealX, y: state.episode.sealY };
        const sealJump = Math.hypot(postSeal.x - preSeal.x, postSeal.y - preSeal.y);
        assert.ok(
          sealJump < 12,
          `Expected C0 seal continuity across t=88 s (${totalPasses}-pass ${outcome}), jump=${sealJump.toFixed(2)} px`
        );
        for (let i = 0; i < state.episode.pod.length; i++) {
          const orca = state.episode.pod[i]!;
          const jump = Math.hypot(orca.x - prePod[i]!.x, orca.y - prePod[i]!.y);
          assert.ok(
            jump < 14,
            `Expected C0 orca ${i} continuity across t=88 s (${totalPasses}-pass ${outcome}), jump=${jump.toFixed(2)} px`
          );
        }
      }
    }
  });
});
