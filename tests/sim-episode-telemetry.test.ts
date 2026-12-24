import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hitTestScene } from '../ts/renderer.js';
import { EPISODE_SPOTLIGHT_BEATS, createEpisodeTripState } from '../ts/simEngine.js';
import {
  EPISODE_CATALOG,
  getEpisodeTelemetry,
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
import { NARRATION_CUES } from '../ts/narrator.js';

describe('Episode Telemetry & Models (Episodes 7-9)', () => {
  it('starts every story with no chapter announced', () => {
    const announced = Object.values(EPISODE_CATALOG)
      .filter((entry) => createEpisodeTripState(entry.id, 'weddell', { rng: () => 0.25 }).episode?.lastChapterAnnounced !== -1)
      .map((entry) => entry.id);
    assert.deepEqual(announced, []);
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
