import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { electricRayTelemetryCardRect, layoutXrayOrganPills } from '../ts/render/episodes.js';
import {
  HUD_FALLBACK_TOP_INSET,
  HUD_PILL_PAD,
  hudFallbackBottomInset,
  pillHitsRect,
} from '../ts/render/hudLayout.js';
import {
  createEpisodeTripState,
  createSimRuntime,
  seekEpisodeToChapter,
  stepSimulation,
} from '../ts/simEngine.js';
import {
  EPISODE_SPOTLIGHT_KEYS_BY_EPISODE,
  computeGannetPlungeKinematics,
  createGannetPlungeState,
  evaluateGannetImpact,
  computeCuttlefishHypnosisKinematics,
  createCuttlefishHypnosisState,
  evaluateCuttlefishStrike,
  computeMantisActorScreenCoords,
  evaluateMantisStrike,
  computeMantisShrimpKinematics,
  createMantisShrimpState,
  computeMantaActorScreenCoords,
  computeMantaRicochetKinematics,
  createMantaRicochetState,
  computeElectricRayActorScreenCoords,
  computeElectricRayKinematics,
  createElectricRayBatteryState,
  evaluateElectricRayDischarge,
  getEpisodeTelemetry,
  resolveEpisodeFeatureWorldPos,
  stepGannetPlungeEpisode,
  stepCuttlefishHypnosisEpisode,
  stepMantisShrimpEpisode,
  stepMantaRicochetEpisode,
  stepElectricRayBatteryEpisode,
  EPISODE_CATALOG,
  computeEngulfedWaterTonnes,
  computeParachuteDistanceM,
  computeParachuteSpeedMps,
  computeBlueWhaleJawGeometry,
  createBlueWhaleGulpState,
  createIguanaColdDiveState,
  stepBlueWhaleGulpEpisode,
  stepIguanaColdDiveEpisode,
  computeIguanaBodyTempC,
  computeIguanaGroundDepthM,
  computeIguanaHeartBpm,
  iguanaSceneDepthToWorld,
  IGUANA_ENTER_WATER_SEC,
  IGUANA_EXIT_WATER_SEC,
  IGUANA_GRAZE_XF,
  IGUANA_SHORE_XF,
  IGUANA_TURN_BACK_TEMP_C,
  IGUANA_WATER_TEMP_C,
  createSwordfishBulletTimeState,
  computeSwordfishStoryTime,
  swordfishStoryToElapsed,
  stepSwordfishBulletTimeEpisode,
  computeSwordfishSceneTime,
  computeSwordfishVisionMode,
  computeSwordfishWaterTempC,
  computeSwordfishEyeTempC,
  computeSwordfishSnapshotsPerSec,
  evaluateSwordfishSquid,
  swordfishSceneDepthToWorld,
  SWORDFISH_BULLET_SEC,
  SWORDFISH_GULP_SEC,
  SWORDFISH_HIT_SEC,
  SWORDFISH_HUNT_DEPTH_M,
  SWORDFISH_STRIKE_SEC,
  getEpisodeFeatureFact,
  getEpisodeHazard,
} from '../ts/episodes.js';
import { classifyAtlasCluster } from '../ts/atlasMap.js';

describe('Rare Episode 11 — Blue Whale: The Biggest Gulp on Earth', () => {
  it('models engulfment mass, quadratic parachute drag, and an opening jaw that balloons the pouch', () => {
    assert.equal(computeEngulfedWaterTonnes(0), 0);
    assert.equal(computeEngulfedWaterTonnes(1), 83, 'Full lunge ≈ 1.1 × 75 t body mass');
    assert.equal(computeEngulfedWaterTonnes(2), 83, 'Progress is clamped to 1');

    // v(t) = v0 / (1 + k v0 t): 4 m/s slows below 1 m/s within ~7 s, and drag never reverses motion
    assert.equal(computeParachuteSpeedMps(4, 0.2, 0), 4);
    assert.ok(computeParachuteSpeedMps(4, 0.2, 7) < 1);
    assert.ok(computeParachuteSpeedMps(4, 0.2, 100) > 0);

    const closed = computeBlueWhaleJawGeometry(0, 0);
    const open = computeBlueWhaleJawGeometry(1, 1);
    assert.ok(open.jawTip.y > closed.jawTip.y + 0.15, 'Lower jaw should swing down when open');
    assert.ok(open.pouchCtrl.y > closed.pouchCtrl.y + 0.3, 'Pouch should balloon downward when inflated');
    assert.ok(open.gapeRad > 1.2 && open.gapeRad < 1.45, 'Full gape should be roughly 70–80°');
  });

  it('rams the mouth through the swarm: parachute coasting distance and a frozen mouth sweep band', () => {
    // x(t) = ln(1 + k v0 t) / k: a 4 m/s lunge still coasts ~9–11 m while braking
    assert.equal(computeParachuteDistanceM(4, 0.2, 0), 0);
    const d7 = computeParachuteDistanceM(4, 0.2, 7);
    assert.ok(d7 > 9 && d7 < 10, `Expected ~9.4 m coast, got ${d7}`);

    const ep = createBlueWhaleGulpState(720);
    for (let i = 0; i < 490; i++) stepBlueWhaleGulpEpisode(ep, 0.1); // story t = 44 s (real 49 s)
    assert.ok(Math.abs(ep.sweepEndX - ep.sweepStartX) < 0.5, 'No sweep before engulfment');
    assert.ok(ep.bowWave > 0.5, 'Bow wave ahead of the fast, open mouth');
    assert.ok(ep.apertureBottomDepthM > ep.apertureTopDepthM + 10, 'Wide-open aperture spans >10 m of depth');
    for (let i = 0; i < 100; i++) stepBlueWhaleGulpEpisode(ep, 0.1); // story t = 54 s (real 59 s)
    const swept = ep.sweepEndX - ep.sweepStartX;
    assert.ok(swept > ep.bodyLengthPx * 0.4, 'Mouth overtakes ~0.44 body lengths of swarm');
    for (let i = 0; i < 200; i++) stepBlueWhaleGulpEpisode(ep, 0.1); // story t = 74 s (real 79 s)
    assert.equal(ep.sweepEndX - ep.sweepStartX, swept, 'Sweep is frozen once the jaw closes');
    assert.equal(ep.bowWave, 0);
  });

  it('runs the 96 s, 4-chapter arc: glide, lunge, gulp & filter, then 2 bpm ascent and spout', () => {
    const ep = createBlueWhaleGulpState(720);
    assert.equal(EPISODE_CATALOG.blue_whale_gulp.id, 'blue_whale_gulp');
    assert.equal(EPISODE_CATALOG.blue_whale_gulp.location.lat, 34.1);
    assert.deepEqual(EPISODE_CATALOG.blue_whale_gulp.chapterBoundariesSec, [24, 49, 75]);
    assert.ok(getEpisodeFeatureFact('blue_whale_gulp', 'bluewhale_pouch').name.includes('Pouch'));
    assert.ok(getEpisodeFeatureFact('blue_whale_gulp', 'bluewhale_heart').desc.includes('2 beats'));
    assert.equal(getEpisodeHazard(ep), null);

    const chapters: number[] = [];
    let whoosh = 0;
    let gulp = 0;
    let spout = 0;
    let beats = 0;
    let maxSpeed = 0;
    let minLungeSpeed = Infinity;
    let maxPouch = 0;
    let maxGape = 0;
    let minBpm = Infinity;
    let maxBpm = 0;
    let prev = { x: ep.whaleX, depth: ep.whaleDepthM, pitch: ep.pitchRad };

    for (let i = 0; i < 1020; i++) {
      const res = stepBlueWhaleGulpEpisode(ep, 0.1);
      if (res.chapterChanged) chapters.push(res.chapter);
      if (res.lungeWhooshEvent) whoosh++;
      if (res.gulpEvent) gulp++;
      if (res.spoutEvent) spout++;
      if (res.heartbeatEvent) beats++;
      maxSpeed = Math.max(maxSpeed, ep.speedMps);
      if (ep.elapsed > 55 && ep.elapsed < 59) minLungeSpeed = Math.min(minLungeSpeed, ep.speedMps);
      maxPouch = Math.max(maxPouch, ep.pouchInflation);
      maxGape = Math.max(maxGape, ep.gape);
      minBpm = Math.min(minBpm, ep.heartBpm);
      maxBpm = Math.max(maxBpm, ep.heartBpm);

      // Smooth motion: no teleporting between 0.1 s frames
      assert.ok(Math.abs(ep.whaleX - prev.x) < 25, `whaleX jumped at t=${ep.elapsed.toFixed(1)}`);
      assert.ok(Math.abs(ep.whaleDepthM - prev.depth) < 2, `depth jumped at t=${ep.elapsed.toFixed(1)}`);
      assert.ok(Math.abs(ep.pitchRad - prev.pitch) < 0.05, `pitch jumped at t=${ep.elapsed.toFixed(1)}`);
      prev = { x: ep.whaleX, depth: ep.whaleDepthM, pitch: ep.pitchRad };

      if (Math.abs(ep.elapsed - 65) < 0.05) {
        assert.ok(ep.filterProgress > 0.2 && ep.filterProgress < 1, 'Baleen filtering mid-way at 65 s');
        assert.ok(ep.engulfedWaterT >= 80, 'Full gulp recorded by 65 s');
      }
    }

    assert.deepEqual(chapters, [1, 2, 3]);
    assert.equal(ep.completed, true);
    assert.equal(whoosh, 1);
    assert.equal(gulp, 1);
    assert.equal(spout, 1);
    assert.ok(beats >= 5, `Expected audible heartbeats, got ${beats}`);
    assert.ok(maxSpeed >= 3.9, 'Lunge reaches ~4 m/s');
    assert.ok(minLungeSpeed < 1, 'Parachute brake slows the whale below 1 m/s');
    assert.ok(maxPouch > 0.95 && maxGape > 0.95);
    assert.equal(minBpm, 2);
    assert.ok(maxBpm >= 28, 'Heart races at the surface');
    assert.ok(ep.whaleDepthM < 8 && Math.abs(ep.pitchRad) < 0.01, 'Ends level at the surface');
    assert.ok(ep.localTempC > 14, 'Surface water is warmer than the krill layer');
  });

  it('places its California Current pin in a shared atlas cluster with the Monterey Barreleye', () => {
    const loc = EPISODE_CATALOG.blue_whale_gulp.location;
    const bar = EPISODE_CATALOG.barreleye_thief.location;
    assert.equal(classifyAtlasCluster(loc.lat, loc.lon), 'california_current');
    assert.equal(classifyAtlasCluster(bar.lat, bar.lon), 'california_current');
    assert.equal(classifyAtlasCluster(EPISODE_CATALOG.thresher_whip.location.lat, EPISODE_CATALOG.thresher_whip.location.lon), null);
  });
});

describe('Rare Episode 12 — Galápagos Marine Iguana: The Sun-Powered Cold-Current Diver', () => {
  it('models basking, Newtonian cooling in the 17°C current, and a ~2× faster warm-up', () => {
    const tIn = IGUANA_ENTER_WATER_SEC;
    const tOut = IGUANA_EXIT_WATER_SEC;
    assert.ok(Math.abs(computeIguanaBodyTempC(0) - 28) < 1e-9, 'Starts the morning cold (~28°C)');
    const charged = computeIguanaBodyTempC(tIn - 0.01);
    assert.ok(charged > 36.5 && charged < 37, `Charges to ~36.7°C, got ${charged}`);

    // Monotonic cooling toward (never below) the water temperature
    let prev = computeIguanaBodyTempC(tIn);
    for (let t = tIn + 1; t < tOut; t += 1) {
      const T = computeIguanaBodyTempC(t);
      assert.ok(T < prev && T > IGUANA_WATER_TEMP_C, `Cools monotonically at t=${t}`);
      prev = T;
    }
    const atTurnBack = computeIguanaBodyTempC(66.5);
    assert.ok(Math.abs(atTurnBack - IGUANA_TURN_BACK_TEMP_C) < 0.6, `Reaches the 27°C turn-back line ~66 s, got ${atTurnBack}`);

    const tAtExit = computeIguanaBodyTempC(tOut);
    const coolRate = (charged - tAtExit) / (tOut - tIn);
    const warmEnd = computeIguanaBodyTempC(96);
    const warmRate = (warmEnd - tAtExit) / (96 - tOut);
    assert.ok(charged - tAtExit > 9 && charged - tAtExit < 12, 'Loses close to 10°C on the dive');
    const ratio = warmRate / coolRate;
    assert.ok(ratio > 1.6 && ratio < 2.4, `Warms about twice as fast as it cools (ratio ${ratio.toFixed(2)})`);
    assert.ok(Math.abs(computeIguanaBodyTempC(tOut + 1e-6) - tAtExit) < 0.01, 'Temperature is continuous at haul-out');

    // Bradycardia: underwater heart rate is about half the land rate at the same temperature
    assert.equal(computeIguanaHeartBpm(30, true) * 2, computeIguanaHeartBpm(30, false));
    assert.ok(computeIguanaHeartBpm(36, false) > computeIguanaHeartBpm(28, false), 'Warmer = faster heart');
  });

  it('builds a lava shore above water and an algae reef ~4 m down', () => {
    assert.ok(computeIguanaGroundDepthM(0.1) < 0, 'Basking shelf is above the waterline');
    assert.ok(Math.abs(computeIguanaGroundDepthM(IGUANA_SHORE_XF)) < 0.05, 'Shore crosses the surface at IGUANA_SHORE_XF');
    const reef = computeIguanaGroundDepthM(IGUANA_GRAZE_XF);
    assert.ok(reef > 3.5 && reef < 4.5, `Grazing reef sits ~4 m deep, got ${reef}`);
    assert.equal(iguanaSceneDepthToWorld(4.5, 4.5, 56), 56, 'Scene metres map to global world depth by zoom ratio');
  });

  it('runs the 102 s arc smoothly (96 s storyboard): bask, plunge, graze, turn back, haul out, and sneeze once each', () => {
    const ep = createIguanaColdDiveState(720);
    assert.equal(EPISODE_CATALOG.iguana_cold_dive.id, 'iguana_cold_dive');
    assert.deepEqual(EPISODE_CATALOG.iguana_cold_dive.chapterBoundariesSec, [25, 51, 76]);
    assert.ok(getEpisodeFeatureFact('iguana_cold_dive', 'iguana_salt_gland').desc.includes('sneezes'));
    assert.ok(getEpisodeFeatureFact('iguana_cold_dive', 'iguana_body').desc.includes('twice as fast'));
    assert.equal(getEpisodeHazard(ep), null);
    assert.equal(ep.pose, 'bask');
    assert.equal(ep.submerged, false);

    const chapters: number[] = [];
    const counts = { splash: 0, turnBack: 0, hauledOut: 0, sneeze: 0, beats: 0 };
    let maxDepth = 0;
    let minWetBpm = Infinity;
    let prev = { x: ep.iguanaX, depth: ep.iguanaDepthM, pitch: ep.pitchRad };
    const poses = new Set<string>();

    for (let i = 0; i < 1030; i++) {
      const res = stepIguanaColdDiveEpisode(ep, 0.1);
      if (res.chapterChanged) chapters.push(res.chapter);
      if (res.splashEvent) counts.splash++;
      if (res.turnBackEvent) counts.turnBack++;
      if (res.hauledOutEvent) counts.hauledOut++;
      if (res.sneezeEvent) counts.sneeze++;
      if (res.heartbeatEvent) counts.beats++;
      poses.add(ep.pose);
      maxDepth = Math.max(maxDepth, ep.iguanaDepthM);
      if (ep.submerged) minWetBpm = Math.min(minWetBpm, ep.heartBpm);

      assert.ok(Math.abs(ep.iguanaX - prev.x) < 30, `x jumped at t=${ep.elapsed.toFixed(1)}`);
      assert.ok(Math.abs(ep.iguanaDepthM - prev.depth) < 0.6, `depth jumped at t=${ep.elapsed.toFixed(1)}`);
      assert.ok(Math.abs(ep.pitchRad - prev.pitch) < 0.5, `pitch jumped at t=${ep.elapsed.toFixed(1)}`);
      prev = { x: ep.iguanaX, depth: ep.iguanaDepthM, pitch: ep.pitchRad };

      if (Math.abs(ep.storyTimeSec - 57) < 0.05) {
        assert.equal(ep.pose, 'grip');
        assert.ok(ep.submerged && ep.grazeProgress > 0.3 && ep.grazeProgress < 0.8, 'Grazing mid-way at 57 s');
        assert.ok(ep.saltGland > 0.4, 'Salt gland filling while grazing');
        assert.ok(ep.dirScale === 1, 'Faces the algae while grazing');
      }
      if (Math.abs(ep.storyTimeSec - 72) < 0.05) {
        assert.equal(ep.dirScale, -1, 'Turned around to swim home');
      }
      if (Math.abs(ep.storyTimeSec - 88.5) < 0.05) {
        assert.ok(ep.sneezeAgeSec > 0.5 && ep.sneezeAgeSec < 1, 'Sneeze spray in flight');
        assert.ok(ep.saltGland < 0.3, 'Salt gland emptied by the sneeze');
      }
    }

    assert.deepEqual(chapters, [1, 2, 3]);
    assert.equal(ep.completed, true);
    assert.deepEqual({ ...counts, beats: 0 }, { splash: 1, turnBack: 1, hauledOut: 1, sneeze: 1, beats: 0 });
    assert.ok(counts.beats > 30, `Heart keeps beating, got ${counts.beats}`);
    assert.deepEqual([...poses].sort(), ['bask', 'grip', 'swim', 'walk']);
    assert.ok(maxDepth > 3 && maxDepth < 5, `Dives to ~4 m, got ${maxDepth}`);
    assert.ok(minWetBpm < 25, 'Heart slows underwater');
    assert.equal(ep.submerged, false, 'Ends back on the lava');
    assert.equal(ep.dirScale, 1, 'Faces the sea for the sneeze');
    assert.ok(ep.saltCrust > 0.95, 'Salt wig fully formed');
    assert.ok(ep.bodyTempC > 33, 'Warmed back up by the end');
  });

  it('keeps every spotlight anchor on screen and places a standalone Galápagos atlas pin', () => {
    const s = createEpisodeTripState('iguana_cold_dive', 'seal', { viewportWidth: 1280 });
    assert.equal(s.cameraDepth, 0);
    const runtime = createSimRuntime(1, () => 0.5);
    const env = { viewportWidth: 1280, viewportHeight: 800, pxPerMeter: 4.5, rng: () => 0.5 };
    for (let i = 0; i < 1030; i++) {
      stepSimulation(s, 0.1, env, runtime);
      if (i % 40 !== 0) continue;
      for (const key of EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.iguana_cold_dive) {
        const pos = resolveEpisodeFeatureWorldPos(s, 'iguana_cold_dive', key);
        const sx = pos.x - s.cameraX;
        const sy = 800 * 0.44 + (pos.depth - s.cameraDepth) * 4.5;
        assert.ok(sx > 0 && sx < 1280 && sy > 0 && sy < 800, `${key} off screen at t=${s.episode?.elapsed}`);
      }
    }
    const loc = EPISODE_CATALOG.iguana_cold_dive.location;
    assert.ok(Math.abs(loc.lat) < 1 && loc.lon < -90 && loc.lon > -92, 'Pinned at Fernandina, Galápagos');
    assert.equal(classifyAtlasCluster(loc.lat, loc.lon), null);
    const tel = getEpisodeTelemetry(s.episode!);
    assert.ok(tel.pressureAtm >= 1 && tel.pressureAtm < 1.6);
  });
});

describe('Rare Episode 13 — Swordfish: Bullet-Time at Midnight', () => {
  it('models the warm-eye physics: 28 → 9°C water, eyes ~+12°C at depth, ~10× more snapshots', () => {
    assert.ok(Math.abs(computeSwordfishWaterTempC(0) - 28) < 1e-9, 'Gulf Stream surface ~28°C');
    const deepWater = computeSwordfishWaterTempC(SWORDFISH_HUNT_DEPTH_M);
    assert.ok(deepWater > 9 && deepWater < 9.6, `~9°C at 500 m, got ${deepWater}`);
    const deepEye = computeSwordfishEyeTempC(SWORDFISH_HUNT_DEPTH_M);
    const lift = deepEye - deepWater;
    assert.ok(lift > 11 && lift < 13, `Eye/brain ~+12°C above the water at depth, got ${lift}`);
    assert.ok(computeSwordfishEyeTempC(0) - computeSwordfishWaterTempC(0) < 3, 'Heater barely needed in warm surface water');
    const ratio = computeSwordfishSnapshotsPerSec(deepEye) / computeSwordfishSnapshotsPerSec(deepWater);
    assert.ok(ratio > 8 && ratio <= 11, `Warm eye ≈ 10× more motion snapshots, got ${ratio.toFixed(2)}`);
    assert.ok(computeSwordfishSnapshotsPerSec(30) <= 40, 'Snapshot rate is capped');
  });

  it('warps time only during bullet-time and switches vision modes on cue', () => {
    assert.equal(computeSwordfishSceneTime(40), 40);
    assert.ok(Math.abs(computeSwordfishSceneTime(SWORDFISH_BULLET_SEC + 10) - (SWORDFISH_BULLET_SEC + 3)) < 1e-9, '0.3× slow motion');
    const atStrike = computeSwordfishSceneTime(SWORDFISH_STRIKE_SEC);
    assert.ok(Math.abs(computeSwordfishSceneTime(SWORDFISH_STRIKE_SEC + 5) - (atStrike + 5)) < 1e-9, 'Normal speed after the strike');
    for (let t = 0; t < 96; t += 0.5) {
      assert.ok(computeSwordfishSceneTime(t + 0.5) > computeSwordfishSceneTime(t), 'Scene time is monotonic');
    }
    assert.equal(computeSwordfishVisionMode(30), 'normal');
    assert.equal(computeSwordfishVisionMode(50), 'cold_eye');
    assert.equal(computeSwordfishVisionMode(65), 'bullet_time');
    assert.equal(computeSwordfishVisionMode(80), 'normal');
    assert.equal(swordfishSceneDepthToWorld(510, 500, 4.5, 18), 40, 'Scene metres map to world depth around the tracking camera');
  });

  it('stretches the 96 s storyboard per chapter (30/28/24/26 s) so the animation outlasts the narration', () => {
    assert.deepEqual(EPISODE_CATALOG.swordfish_bullet_time.chapterBoundariesSec, [30, 58, 82]);
    assert.equal(createSwordfishBulletTimeState(720, 1280).duration, 108);
    const pairs: [number, number][] = [[0, 0], [30, 24], [58, 48], [82, 72], [108, 98]];
    for (const [real, story] of pairs) {
      assert.ok(Math.abs(computeSwordfishStoryTime(real) - story) < 1e-9, `story(${real}) = ${story}`);
      assert.ok(Math.abs(swordfishStoryToElapsed(story) - real) < 1e-9, `elapsed(${story}) = ${real}`);
    }
    let prev = -1;
    for (let t = 0; t <= 108; t += 0.25) {
      const st = computeSwordfishStoryTime(t);
      assert.ok(st > prev, 'Story clock is strictly increasing');
      assert.ok(Math.abs(swordfishStoryToElapsed(st) - t) < 1e-9, 'Round-trips');
      prev = st;
    }
    // Bullet-time (Ch 3) keeps its tuned 1:1 real-time pacing
    assert.ok(Math.abs(computeSwordfishStoryTime(70) - computeSwordfishStoryTime(60) - 10) < 1e-9);
  });

  it('runs the 108 s arc smoothly: dive, heater, cold eye, bullet-time lock, slash and gulp once each', () => {
    const ep = createSwordfishBulletTimeState(720, 1280);
    assert.equal(EPISODE_CATALOG.swordfish_bullet_time.id, 'swordfish_bullet_time');
    assert.ok(getEpisodeFeatureFact('swordfish_bullet_time', 'swordfish_heater').desc.includes('heat'));
    assert.ok(getEpisodeFeatureFact('swordfish_bullet_time', 'swordfish_eye').desc.includes('ten times'));
    assert.equal(getEpisodeHazard(ep), null);
    assert.equal(ep.squid.length, 14);
    assert.ok(ep.fishDepthM < 5, 'Starts near the sunrise surface');

    const chapters: number[] = [];
    const counts = { dive: 0, coldEye: 0, bullet: 0, lock: 0, slash: 0, gulp: 0 };
    let maxDepth = 0;
    let prev = { x: ep.fishX, depth: ep.fishDepthM, pitch: ep.pitchRad };
    const modes = new Set<string>();

    for (let i = 0; i < 1090; i++) {
      const res = stepSwordfishBulletTimeEpisode(ep, 0.1);
      if (res.chapterChanged) chapters.push(res.chapter);
      if (res.diveEvent) counts.dive++;
      if (res.coldEyeEvent) counts.coldEye++;
      if (res.bulletEvent) counts.bullet++;
      if (res.lockEvent) counts.lock++;
      if (res.slashEvent) counts.slash++;
      if (res.gulpEvent) counts.gulp++;
      modes.add(ep.visionMode);
      maxDepth = Math.max(maxDepth, ep.fishDepthM);

      // Beat checks below are on the 96 s story clock
      const t = ep.storyTimeSec;
      assert.ok(Math.abs(ep.fishX - prev.x) < 40, `x jumped at t=${t.toFixed(1)}`);
      assert.ok(Math.abs(ep.pitchRad - prev.pitch) < 0.35, `pitch jumped at t=${t.toFixed(1)}`);
      // The dive is fast (time-compressed) but continuous: < 45 m per 0.1 s step
      assert.ok(Math.abs(ep.fishDepthM - prev.depth) < 45, `depth jumped at t=${t.toFixed(1)}`);
      assert.ok(ep.eyeTempC >= ep.waterTempC, 'Eye never colder than the water');
      prev = { x: ep.fishX, depth: ep.fishDepthM, pitch: ep.pitchRad };

      if (Math.abs(t - 12) < 0.05) assert.ok(ep.pitchRad > 0.4, 'Nose-down during the dive');
      if (Math.abs(t - 40) < 0.05) {
        assert.ok(ep.eyeTempC - ep.bodyTempC > 10, 'Warm eyes, cold body in Ch 2');
        assert.ok(ep.lightPct < 0.01, 'As dark as midnight at 500 m');
      }
      if (Math.abs(t - 53) < 0.05) assert.equal(ep.snapshotsPerSec, 4);
      if (Math.abs(t - 66) < 0.05) {
        assert.ok(ep.bulletAmt > 0.99 && ep.lockAmt > 0.99, 'Bullet-time on and locked');
        assert.ok(ep.snapshotsPerSec > 30);
      }
      if (Math.abs(t - 75.6) < 0.05) assert.ok(Math.abs(ep.bladeYawRad) > 0.1, 'Bill swinging sideways at contact');
      if (Math.abs(t - 60) < 0.05) assert.equal(ep.phaseLabel, 'Bullet-Time Vision');
      if (Math.abs(t - 66) < 0.05) assert.equal(ep.phaseLabel, 'Bullet-Time: Target Locked');
      if (Math.abs(t - 76) < 0.05) assert.equal(ep.phaseLabel, 'The Sword Strike');
      if (Math.abs(t - 78) < 0.05) {
        assert.equal(ep.phaseLabel, 'Swallowed Whole');
        assert.ok(ep.squid[0]!.stunned && !ep.squid[0]!.eaten, 'Target squid stunned, not yet eaten');
        assert.ok(ep.squid.filter((q) => q.stunned).length === 3, 'Three squid stunned');
      }
    }

    assert.deepEqual(chapters, [1, 2, 3]);
    assert.equal(ep.completed, true);
    assert.deepEqual(counts, { dive: 1, coldEye: 1, bullet: 1, lock: 1, slash: 1, gulp: 1 });
    assert.deepEqual([...modes].sort(), ['bullet_time', 'cold_eye', 'normal']);
    assert.ok(maxDepth > 495 && maxDepth < 510, `Hunts at ~500 m, got ${maxDepth}`);
    assert.ok(ep.squid[0]!.eaten && ep.squid[0]!.alpha === 0, 'Target swallowed');
    assert.equal(ep.bladeYawRad, 0);
  });

  it('brings the bill tip through the target squid and the mouth to it at the gulp', () => {
    for (const width of [1280, 820, 375]) {
      const ep = createSwordfishBulletTimeState(width * 0.56, width);
      const layout = { sceneWidthPx: ep.sceneWidthPx, bodyLengthPx: ep.bodyLengthPx, scenePxPerM: ep.scenePxPerM };
      stepSwordfishBulletTimeEpisode(ep, swordfishStoryToElapsed(SWORDFISH_HIT_SEC));
      const target = evaluateSwordfishSquid(0, SWORDFISH_HIT_SEC, layout);
      const missPx = Math.hypot(ep.billTipX - target.x, (ep.billTipDepthM - target.depthM) * ep.scenePxPerM);
      assert.ok(missPx < ep.bodyLengthPx * 0.2, `w=${width}: bill tip passes the target (miss ${missPx.toFixed(0)} px)`);
      stepSwordfishBulletTimeEpisode(ep, SWORDFISH_GULP_SEC - SWORDFISH_HIT_SEC - 0.01);
      const q = ep.squid[0]!;
      const mouthX = ep.fishX + 0.215 * ep.bodyLengthPx * Math.cos(ep.pitchRad);
      assert.ok(Math.abs(mouthX - q.x) < ep.bodyLengthPx * 0.08, `w=${width}: mouth reaches the stunned squid`);
      assert.ok(ep.fishX + 0.5 * ep.bodyLengthPx > 0 && ep.fishX - 0.55 * ep.bodyLengthPx > -ep.bodyLengthPx * 0.1, 'Fish stays on screen');
    }
  });

  it('keeps every spotlight anchor on screen and joins the Brine Pool in the Gulf & Florida atlas cluster', () => {
    const s = createEpisodeTripState('swordfish_bullet_time', 'seal', { viewportWidth: 1280 });
    assert.equal(s.cameraDepth, 0);
    const runtime = createSimRuntime(1, () => 0.5);
    const env = { viewportWidth: 1280, viewportHeight: 800, pxPerMeter: 4.5, rng: () => 0.5 };
    for (let i = 0; i < 1080; i++) {
      stepSimulation(s, 0.1, env, runtime);
      if (i % 40 !== 0) continue;
      for (const key of EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.swordfish_bullet_time) {
        const pos = resolveEpisodeFeatureWorldPos(s, 'swordfish_bullet_time', key);
        const sx = pos.x - s.cameraX;
        const sy = 800 * 0.44 + (pos.depth - s.cameraDepth) * 4.5;
        assert.ok(sx > 0 && sx < 1280 && sy > 0 && sy < 800, `${key} off screen at t=${s.episode?.elapsed}`);
      }
    }
    const loc = EPISODE_CATALOG.swordfish_bullet_time.location;
    assert.ok(loc.lat > 24 && loc.lat < 27 && loc.lon > -81 && loc.lon < -78, 'Pinned in the Straits of Florida');
    assert.equal(classifyAtlasCluster(loc.lat, loc.lon), 'gulf_florida');
    const brine = EPISODE_CATALOG.brine_pool.location;
    assert.equal(classifyAtlasCluster(brine.lat, brine.lon), 'gulf_florida', 'Shares a cluster with the nearby Brine Pool pin');
    const tel = getEpisodeTelemetry(s.episode!);
    assert.ok(tel.depthM > 490 && tel.pressureAtm > 49 && tel.pressureAtm < 53, '~51 atm at 500 m');
  });
});

describe('Episode 14: Cape Gannet & The Sardine Run — 100 km/h Plunge-Dive', () => {
  it('registers Wild Coast Indian Ocean metadata, 4 clickable facts, and standalone Atlas pin', () => {
    const meta = EPISODE_CATALOG.gannet_plunge_dive;
    assert.equal(meta.id, 'gannet_plunge_dive');
    assert.deepEqual(meta.chapterBoundariesSec, [28, 56, 82]);
    assert.equal(meta.location.lat, -31.6);
    assert.equal(meta.location.lon, 29.6);
    assert.equal(classifyAtlasCluster(meta.location.lat, meta.location.lon), null);

    assert.ok(getEpisodeFeatureFact('gannet_plunge_dive', 'gannet_airbags').desc.includes('air sacs'));
    assert.ok(getEpisodeFeatureFact('gannet_plunge_dive', 'gannet_beak_skull').desc.includes('nostrils'));
    assert.ok(getEpisodeFeatureFact('gannet_plunge_dive', 'gannet_wings').desc.includes('M-shape'));
    assert.ok(getEpisodeFeatureFact('gannet_plunge_dive', 'gannet_baitball').desc.includes('Agulhas'));
  });

  it('models powered plunge acceleration, 1.0x real-speed splash -> rewind -> 0.22x slow-mo replay, underwater wing flight, and gulp', () => {
    const soar = computeGannetPlungeKinematics(8, 800);
    assert.ok(soar.altM > 24 && soar.chapter === 0 && soar.bpm > 140);

    // Pure shared parametric evaluator checks
    const evalEntry = evaluateGannetImpact(0.67, 800);
    assert.ok(evalEntry.gForce > 18.5, `Expected ~19 g peak impact at u=0.67, got ${evalEntry.gForce}`);
    assert.ok(evalEntry.airbagInflate > 0.94);

    // Beat 2a: 1.0x Real-Speed snap + aftermath
    const realEntry = computeGannetPlungeKinematics(33.57, 800);
    assert.equal(realEntry.chapter, 1);
    assert.equal(realEntry.ch2Beat, 'real_speed');
    assert.equal(realEntry.replayActive, false);
    assert.ok(realEntry.gForce > 15, `Expected >15 g at real-speed water breach, got ${realEntry.gForce}`);

    // Beat 2b: Rewind scrub (impactU: 1 -> 0 + cyan flash)
    const rewind = computeGannetPlungeKinematics(36.5, 800);
    assert.equal(rewind.chapter, 1);
    assert.equal(rewind.ch2Beat, 'rewind');
    assert.ok(rewind.rewindFlash > 0.5, 'Beat 2b should emit translucent cyan rewind flash');

    // Beat 2c: 0.22x Slow-Mo Replay
    const impact = computeGannetPlungeKinematics(43.57, 800);
    assert.equal(impact.chapter, 1);
    assert.equal(impact.ch2Beat, 'slow_mo');
    assert.equal(impact.replayActive, true);
    assert.ok(impact.slowMoAmt > 0.8, 'Beat 2c should engage 0.22x impact slow-mo');
    assert.ok(impact.gForce > 15, `Expected peak impact >15 g, got ${impact.gForce}`);
    assert.ok(impact.airbagInflate > 0.9, 'Chest airbags should be inflated at impact');
    assert.equal(impact.wingFold, 1.0, 'Wings should lock into needle spear at entry');

    // Beat 2d: Live Settle
    const liveAfter = computeGannetPlungeKinematics(47.4, 800);
    assert.equal(liveAfter.chapter, 1);
    assert.equal(liveAfter.ch2Beat, 'live_after');
    assert.equal(liveAfter.replayActive, false);

    const pursuit = computeGannetPlungeKinematics(64, 800);
    assert.equal(pursuit.chapter, 2);
    assert.ok(pursuit.altM < -8, `Expected underwater pursuit below -8 m, got ${pursuit.altM}`);
    assert.ok(pursuit.wingFold < 0.3 && pursuit.flapAmp > 0.8, 'Wings should unfold and flap underwater');
    assert.ok(pursuit.bpm < 60, 'Diving bradycardia should slow avian heart rate underwater');

    const gulp = computeGannetPlungeKinematics(79, 800);
    assert.equal(gulp.chapter, 3);
    assert.ok(gulp.stomachFill > 0.8, 'Sardine should be swallowed underwater in Ch 4');

    const ep = createGannetPlungeState(640, 1280, 800);
    let realImpactSeen = false;
    let rewindSeen = false;
    let slowMoSeen = false;
    let splashSeen = false;
    for (let i = 0; i < 450 && !ep.completed; i++) {
      const r = stepGannetPlungeEpisode(ep, 0.25, 1280, 800);
      if (r.realImpactStarted) realImpactSeen = true;
      if (r.rewindStarted) rewindSeen = true;
      if (r.slowMoStarted) slowMoSeen = true;
      if (r.splashHit) splashSeen = true;
    }
    assert.equal(ep.completed, true);
    assert.equal(realImpactSeen, true);
    assert.equal(rewindSeen, true);
    assert.equal(slowMoSeen, true);
    assert.equal(splashSeen, true);
    assert.ok(ep.altM > 8, 'Gannet should launch back into the Wild Coast sky by end of Ch 4');
  });

  it('maintains C0 continuity across all chapter boundaries and Ch 2 beat seams', () => {
    for (const [seam, eps] of [
      [24, 0.02],
      [33.4, 0.001],
      [36.0, 0.001],
      [37.0, 0.001],
      [46.8, 0.001],
      [48, 0.02],
      [72, 0.02],
    ] as const) {
      const before = computeGannetPlungeKinematics(seam - eps, 800);
      const after = computeGannetPlungeKinematics(seam + eps, 800);
      assert.ok(Math.abs(after.altM - before.altM) < 0.25, `altM jumped at t=${seam}: ${before.altM} -> ${after.altM}`);
      assert.ok(Math.abs(after.xNorm - before.xNorm) < 0.01, `xNorm jumped at t=${seam}: ${before.xNorm} -> ${after.xNorm}`);
      assert.ok(Math.abs(after.pitchRad - before.pitchRad) < 0.06, `pitch jumped at t=${seam}: ${before.pitchRad} -> ${after.pitchRad}`);
      assert.ok(Math.abs(after.wingFold - before.wingFold) < 0.05, `wingFold jumped at t=${seam}: ${before.wingFold} -> ${after.wingFold}`);
      assert.ok(Math.abs(after.speedKmh - before.speedKmh) < 2.5, `speedKmh jumped at t=${seam}: ${before.speedKmh} -> ${after.speedKmh}`);
      assert.ok(Math.abs(after.bpm - before.bpm) <= 3, `bpm jumped at t=${seam}: ${before.bpm} -> ${after.bpm}`);
      assert.ok(Math.abs(after.cameraAltM - before.cameraAltM) < 0.25, `cameraAltM jumped at t=${seam}`);
      assert.ok(Math.abs(after.scenePxPerM - before.scenePxPerM) < 0.8, `scenePxPerM jumped at t=${seam}`);
    }
  });
});

describe('Episode 15: Giant Australian Cuttlefish — The Living Hypnotic Billboard', () => {
  it('registers Upper Spencer Gulf Australia metadata, 4 clickable facts, and standalone Atlas pin', () => {
    const meta = EPISODE_CATALOG.cuttlefish_hypnosis;
    assert.equal(meta.id, 'cuttlefish_hypnosis');
    assert.deepEqual(meta.chapterBoundariesSec, [32, 61, 90]);
    assert.equal(meta.location.lat, -33.0);
    assert.equal(meta.location.lon, 137.7);
    assert.equal(classifyAtlasCluster(meta.location.lat, meta.location.lon), null);

    assert.ok(getEpisodeFeatureFact('cuttlefish_hypnosis', 'cuttlefish_skin').desc.includes('chromatophores'));
    assert.ok(getEpisodeFeatureFact('cuttlefish_hypnosis', 'cuttlefish_cuttlebone').desc.includes('aragonite'));
    assert.ok(getEpisodeFeatureFact('cuttlefish_hypnosis', 'cuttlefish_tentacles').desc.includes('25 milliseconds'));
    assert.ok(getEpisodeFeatureFact('cuttlefish_hypnosis', 'cuttlefish_ink_decoy').desc.includes('pseudomorph'));
  });

  it('models 3D papillae morph, 2.5 Hz Passing Cloud hypnosis, 1.0x real-speed 25 ms harpoon -> rewind -> 50x slow-mo replay, and ink pseudomorph escape', () => {
    const rock = computeCuttlefishHypnosisKinematics(3);
    assert.equal(rock.chapter, 0);
    assert.ok(rock.camoAmount > 0.9 && rock.papillaeAmount > 0.9, 'Ch 1 should begin camouflaged with spiky 3D papillae');

    const cloud = computeCuttlefishHypnosisKinematics(38);
    assert.equal(cloud.chapter, 1);
    assert.ok(cloud.cloudAmp > 0.9 && cloud.cloudHz >= 2.4, 'Ch 2 should fire 2.5 Hz Passing Cloud waves');
    assert.ok(cloud.crabFrozen > 0.9, 'Crab should freeze under Passing Cloud hypnosis');
    assert.equal(cloud.papillaeAmount, 0, 'Skin should flatten glass-smooth during Passing Cloud');

    // Pure shared parametric evaluator checks
    const evalShoot = evaluateCuttlefishStrike(0.18);
    assert.ok(evalShoot.tentacleExt > 0.75 && evalShoot.clubSpeedMps >= 12, 'Evaluator should snap tentacles out cleanly');
    const evalGrab = evaluateCuttlefishStrike(0.3125);
    assert.equal(evalGrab.strikeMs, 25.0);
    assert.equal(evalGrab.crabHeld, true);

    // Beat 3a: 1.0x Real-Speed snap + aftermath
    const realSnap = computeCuttlefishHypnosisKinematics(49.5);
    assert.equal(realSnap.chapter, 2);
    assert.equal(realSnap.ch3Beat, 'real_speed');
    assert.equal(realSnap.replayActive, false);
    assert.ok(realSnap.tentacleExt > 0.5, 'Beat 3a should extend tentacles at 1.0x real speed');
    const realAftermath = computeCuttlefishHypnosisKinematics(51.0);
    assert.equal(realAftermath.ch3Beat, 'real_speed');
    assert.equal(realAftermath.crabHeld, true, 'Beat 3a aftermath should already hold the snared crab');

    // Beat 3b: Rewind scrub (strikeU: 1 -> 0 + cyan flash)
    const rewind = computeCuttlefishHypnosisKinematics(52.7);
    assert.equal(rewind.chapter, 2);
    assert.equal(rewind.ch3Beat, 'rewind');
    assert.ok(rewind.rewindFlash > 0.5, 'Beat 3b should emit translucent cyan rewind flash');

    // Beat 3c: 50x Slow-Mo Replay
    const strike = computeCuttlefishHypnosisKinematics(57.7);
    assert.equal(strike.chapter, 2);
    assert.equal(strike.ch3Beat, 'slow_mo');
    assert.equal(strike.replayActive, true);
    assert.equal(strike.inBulletTime, true, 'Beat 3c should engage 50x slow-mo replay during tentacle launch');
    assert.ok(strike.tentacleExt > 0.8, `Expected ballistic tentacle extension >0.8, got ${strike.tentacleExt}`);

    // Beat 3d: Live Settle
    const liveAfter = computeCuttlefishHypnosisKinematics(69.5);
    assert.equal(liveAfter.chapter, 2);
    assert.equal(liveAfter.ch3Beat, 'live_after');
    assert.equal(liveAfter.replayActive, false);

    const decoy = computeCuttlefishHypnosisKinematics(78);
    assert.equal(decoy.chapter, 3);
    assert.equal(decoy.inkActive, true, 'Ch 4 should spawn sculpted ink pseudomorph decoy');
    assert.equal(decoy.dolphinActive, true, 'Ch 4 should animate Spencer Gulf bottlenose dolphin ambush');
    assert.ok(decoy.jetBurst > 0.5 && decoy.skirtDir === -1, 'Siphon jet should propel cuttlefish backward');

    const vanish = computeCuttlefishHypnosisKinematics(90);
    assert.ok(vanish.camoAmount > 0.95 && vanish.papillaeAmount > 0.95, 'Cuttlefish should vanish back into rock by end of Ch 4');

    const ep = createCuttlefishHypnosisState(640, 1280, 800);
    let cloudSeen = false;
    let realStrikeSeen = false;
    let rewindSeen = false;
    let strikeSeen = false;
    let inkSeen = false;
    for (let i = 0; i < 480 && !ep.completed; i++) {
      const r = stepCuttlefishHypnosisEpisode(ep, 0.25);
      if (r.passingCloudStarted) cloudSeen = true;
      if (r.realStrikeStarted) realStrikeSeen = true;
      if (r.rewindStarted) rewindSeen = true;
      if (r.slowMoStarted && r.bulletStrikeStarted) strikeSeen = true;
      if (r.siphonInkFired) inkSeen = true;
    }
    assert.equal(ep.completed, true);
    assert.equal(cloudSeen, true);
    assert.equal(realStrikeSeen, true);
    assert.equal(rewindSeen, true);
    assert.equal(strikeSeen, true);
    assert.equal(inkSeen, true);
    const tel = getEpisodeTelemetry(ep);
    assert.ok(tel.depthM >= 4 && tel.depthM <= 8 && tel.pressureAtm >= 1.4 && tel.pressureAtm <= 1.8);
  });

  it('maintains C0 continuity across all chapter boundaries and Ch 3 beat seams (zero position, pitch, or morph blips)', () => {
    for (const seam of [24, 48, 49.4, 52.2, 53.2, 67.6, 72]) {
      const before = computeCuttlefishHypnosisKinematics(seam - 0.02);
      const after = computeCuttlefishHypnosisKinematics(seam + 0.02);
      assert.ok(Math.abs(after.cx - before.cx) < 0.005, `cx jumped at t=${seam}: ${before.cx} -> ${after.cx}`);
      assert.ok(Math.abs(after.cy - before.cy) < 0.005, `cy jumped at t=${seam}: ${before.cy} -> ${after.cy}`);
      assert.ok(Math.abs(after.pitchRad - before.pitchRad) < 0.015, `pitch jumped at t=${seam}: ${before.pitchRad} -> ${after.pitchRad}`);
      assert.ok(Math.abs(after.camoAmount - before.camoAmount) < 0.02, `camo jumped at t=${seam}`);
      assert.ok(Math.abs(after.papillaeAmount - before.papillaeAmount) < 0.02, `papillae jumped at t=${seam}`);
      assert.ok(Math.abs(after.depthM - before.depthM) < 0.05, `depth jumped at t=${seam}`);
      assert.ok(Math.abs(after.bpm - before.bpm) <= 2, `bpm jumped at t=${seam}: ${before.bpm} -> ${after.bpm}`);
    }
  });
});

describe('Episode 16: Peacock Mantis Shrimp — The Crossbow Cavitation Boxer', () => {
  it('registers Great Barrier Reef Coral Sea metadata, 4 clickable facts, and standalone Atlas pin', () => {
    const meta = EPISODE_CATALOG.mantis_shrimp_strike;
    assert.equal(meta.id, 'mantis_shrimp_strike');
    assert.deepEqual(meta.chapterBoundariesSec, [33, 63, 96]);
    assert.equal(meta.location.lat, -18.3);
    assert.equal(meta.location.lon, 147.7);
    assert.equal(classifyAtlasCluster(meta.location.lat, meta.location.lon), null);

    assert.ok(getEpisodeFeatureFact('mantis_shrimp_strike', 'mantis_saddle_spring').desc.includes('meral saddle'));
    assert.ok(getEpisodeFeatureFact('mantis_shrimp_strike', 'mantis_dactyl_club').desc.includes('Bouligand'));
    assert.ok(getEpisodeFeatureFact('mantis_shrimp_strike', 'mantis_cavitation_flash').desc.includes('sonoluminescence'));
    assert.ok(getEpisodeFeatureFact('mantis_shrimp_strike', 'mantis_trinocular_eyes').desc.includes('16 photoreceptor'));
  });

  it('models 16-channel scan, saddle crossbow load, 1.0x real-speed punch -> rewind -> 500x slow-mo replay, and meral-spread victory', () => {
    const scan = computeMantisShrimpKinematics(14);
    assert.equal(scan.chapter, 0);
    assert.ok(scan.scanAlpha > 0.8, 'Ch 1 should project 16-channel trinocular lock scan');

    const cocked = computeMantisShrimpKinematics(45);
    assert.equal(cocked.chapter, 1);
    assert.ok(cocked.saddleLoad > 0.95 && cocked.latchLocked > 0.95, 'Ch 2 should lock loaded meral saddle');
    assert.ok(cocked.operculumShut > 0.95, 'Snail should close its operculum during crossbow load');

    // Shared parametric evaluator unit checks
    const evalHit1 = evaluateMantisStrike(0.3);
    assert.ok(evalHit1.impactForceN >= 1400, `Expected ~1,500 N Hit #1 from evaluateMantisStrike, got ${evalHit1.impactForceN}`);
    assert.ok(evalHit1.clubExt > 0.95);
    const evalHit2 = evaluateMantisStrike(0.62);
    assert.ok(evalHit2.cavTempC > 4000, `Expected >4,000°C cavitation from evaluateMantisStrike, got ${evalHit2.cavTempC}`);
    assert.ok(evalHit2.flashAlpha > 0.9);

    // Beat 3a: 1.0x Real-Speed snap + aftermath
    const realSnap = computeMantisShrimpKinematics(48.90);
    assert.equal(realSnap.chapter, 2);
    assert.equal(realSnap.ch3Beat, 'real_speed');
    assert.equal(realSnap.replayActive, false);
    assert.ok(realSnap.strikeU > 0 && realSnap.strikeU < 1);
    const realAftermath = computeMantisShrimpKinematics(50.5);
    assert.equal(realAftermath.ch3Beat, 'real_speed');
    assert.ok(realAftermath.shellBroken > 0.95, 'Real-speed aftermath should already show shattered shell');

    // Aspect-ratio-locked boxer gap across 16:10 and 16:9 screens
    const cockedFrame = { ...cocked, bulletBlend: 0 };
    const coords1280 = computeMantisActorScreenCoords(cockedFrame, 1280, 800);
    const coords1920 = computeMantisActorScreenCoords(cockedFrame, 1920, 1080);
    const gapRatio1280 = (coords1280.snailX - coords1280.shrimpX) / coords1280.L;
    const gapRatio1920 = (coords1920.snailX - coords1920.shrimpX) / coords1920.L;
    assert.ok(Math.abs(gapRatio1280 - 0.62) < 0.03, `Expected ~0.62*L gap on 1280x800, got ${gapRatio1280}`);
    assert.ok(Math.abs(gapRatio1920 - 0.62) < 0.03, `Expected ~0.62*L gap on 1920x1080, got ${gapRatio1920}`);

    // Beat 3b: Rewind scrub (u: 1 -> 0 + cyan flash)
    const rewind = computeMantisShrimpKinematics(52.2);
    assert.equal(rewind.ch3Beat, 'rewind');
    assert.ok(rewind.rewindFlash > 0.5, 'Rewind beat should emit translucent cyan rewind flash');

    // Beat 3c: 500x Slow-Mo Replay (Hit #1 at u=0.30 -> t=57.35, Hit #2 at u=0.62 -> t=62.31, shatter at t=66.5)
    const hit1 = computeMantisShrimpKinematics(57.35);
    assert.equal(hit1.chapter, 2);
    assert.equal(hit1.ch3Beat, 'slow_mo');
    assert.equal(hit1.replayActive, true);
    assert.equal(hit1.inBulletTime, true);
    assert.ok(hit1.impactForceN >= 1400, `Expected ~1,500 N Hit #1, got ${hit1.impactForceN}`);
    assert.ok(hit1.clubExt > 0.95);

    const hit2 = computeMantisShrimpKinematics(62.31);
    assert.equal(hit2.chapter, 2);
    assert.equal(hit2.ch3Beat, 'slow_mo');
    assert.ok(hit2.cavTempC > 4000, `Expected >4,000°C cavitation peak, got ${hit2.cavTempC}`);
    assert.ok(hit2.flashAlpha > 0.9, 'Expected bright sonoluminescence flash at Hit #2');

    const shatter = computeMantisShrimpKinematics(66.5);
    assert.ok(shatter.shellBroken > 0.95 && shatter.shellCrack > 0.95, 'Snail shell should shatter after Hit #2');

    // Beat 3d: Back to Live (1.0x)
    const liveAfter = computeMantisShrimpKinematics(70.0);
    assert.equal(liveAfter.ch3Beat, 'live_after');
    assert.equal(liveAfter.replayActive, false);

    const display = computeMantisShrimpKinematics(86);
    assert.equal(display.chapter, 3);
    assert.equal(display.fishActive, true, 'Picasso Triggerfish should inspect burrow in Ch 4');
    assert.ok(display.meralSpread > 0.9, 'Shrimp should flare circular-polarized meral display');
    assert.ok(display.stomachFill > 0.95, 'Stomach should fill during Ch 4 burrow feast');

    const ep = createMantisShrimpState(640, 1280, 800);
    let saddleSeen = false;
    let realSnapSeen = false;
    let rewindSeen = false;
    let hit1Seen = false;
    let hit2Seen = false;
    let meralSeen = false;
    for (let i = 0; i < 550 && !ep.completed; i++) {
      const r = stepMantisShrimpEpisode(ep, 0.25);
      if (r.saddleLoadStarted) saddleSeen = true;
      if (r.realSpeedSnapFired) realSnapSeen = true;
      if (r.rewindStarted) rewindSeen = true;
      if (r.hit1ImpactFired) hit1Seen = true;
      if (r.hit2CavitationFired) hit2Seen = true;
      if (r.meralDisplayStarted) meralSeen = true;
    }
    assert.equal(ep.completed, true);
    assert.equal(saddleSeen, true);
    assert.equal(realSnapSeen, true);
    assert.equal(rewindSeen, true);
    assert.equal(hit1Seen, true);
    assert.equal(hit2Seen, true);
    assert.equal(meralSeen, true);
    const tel = getEpisodeTelemetry(ep);
    assert.equal(tel.depthM, 8);
    assert.equal(tel.pressureAtm, 1.8);
  });

  it('maintains C0 continuity across all chapter boundaries (zero position, pitch, or morph blips)', () => {
    for (const seam of [24, 48, 72]) {
      const before = computeMantisShrimpKinematics(seam - 0.02);
      const after = computeMantisShrimpKinematics(seam + 0.02);
      assert.ok(Math.abs(after.mx - before.mx) < 0.005, `mx jumped at t=${seam}: ${before.mx} -> ${after.mx}`);
      assert.ok(Math.abs(after.my - before.my) < 0.005, `my jumped at t=${seam}: ${before.my} -> ${after.my}`);
      assert.ok(Math.abs(after.pitchRad - before.pitchRad) < 0.01, `pitch jumped at t=${seam}: ${before.pitchRad} -> ${after.pitchRad}`);
      assert.ok(Math.abs(after.saddleLoad - before.saddleLoad) < 0.02, `saddleLoad jumped at t=${seam}`);
      assert.ok(Math.abs(after.clubExt - before.clubExt) < 0.02, `clubExt jumped at t=${seam}`);
      assert.ok(Math.abs(after.shellCrack - before.shellCrack) < 0.02, `shellCrack jumped at t=${seam}`);
      assert.ok(Math.abs(after.bpm - before.bpm) <= 2, `bpm jumped at t=${seam}: ${before.bpm} -> ${after.bpm}`);
    }
  });
});

describe('Episode 17 — Reef Manta Ray ("The Ricochet Cyclone" at Hanifaru Bay)', () => {
  it('models tidal trap lobe unfurl, 360-deg barrel-rolls, 0%-clog ricochet lens, and cyclone wall', () => {
    const meta = EPISODE_CATALOG.manta_ricochet;
    assert.equal(meta.id, 'manta_ricochet');
    assert.ok(Math.abs(meta.location.lat - 5.17) < 0.2 && Math.abs(meta.location.lon - 73.15) < 0.2);

    const ch1Start = computeMantaRicochetKinematics(2);
    assert.equal(ch1Start.chapter, 0);
    assert.equal(ch1Start.lobeUnfurl, 0);
    assert.equal(ch1Start.clogPct, 0);

    const ch1Open = computeMantaRicochetKinematics(20);
    assert.equal(ch1Open.chapter, 0);
    assert.ok(ch1Open.lobeUnfurl > 0.95, 'Cephalic lobes should unfurl inside plankton ribbon');
    assert.ok(ch1Open.mouthGape > 0.9, 'Terminal mouth should gape open for ram filtration');

    const ch2Mid = computeMantaRicochetKinematics(31.2);
    assert.equal(ch2Mid.chapter, 1);
    assert.ok(ch2Mid.bellyFlash > 0.2, 'Barrel-roll backflip should expose pearl-white ventral belly');
    assert.equal(ch2Mid.clogPct, 0);

    const ch3Lens = computeMantaRicochetKinematics(60);
    assert.equal(ch3Lens.chapter, 2);
    assert.ok(ch3Lens.ricochetLensAlpha > 0.95, 'Micro Cross-Section Ricochet Lens should be open in Ch 3');
    assert.ok(ch3Lens.capturePct >= 90, `Expected >=90% ricochet capture, got ${ch3Lens.capturePct}`);
    assert.equal(ch3Lens.clogPct, 0, 'Ricochet filter must remain at 0.0% clog');

    const ch4Cyclone = computeMantaRicochetKinematics(82);
    assert.equal(ch4Cyclone.chapter, 3);
    assert.ok(ch4Cyclone.companionAlpha > 0.95, 'Six companion mantas should form the living cyclone wall');
    assert.ok(ch4Cyclone.cycloneBlend > 0.95);
    assert.ok(ch4Cyclone.stomachFill > 0.75);

    const ep = createMantaRicochetState(640, 1280, 800);
    let lobeSeen = false;
    let rollSeen = false;
    let lensSeen = false;
    let cycSeen = false;
    for (let i = 0; i < 550 && !ep.completed; i++) {
      const r = stepMantaRicochetEpisode(ep, 0.25);
      if (r.lobeUnfurlStarted) lobeSeen = true;
      if (r.barrelRollStarted) rollSeen = true;
      if (r.ricochetLensOpened) lensSeen = true;
      if (r.cycloneJoined) cycSeen = true;
      assert.equal(ep.clogPct, 0);
    }
    assert.equal(ep.completed, true);
    assert.equal(lobeSeen, true);
    assert.equal(rollSeen, true);
    assert.equal(lensSeen, true);
    assert.equal(cycSeen, true);

    const layout = computeMantaActorScreenCoords(ep, 1280, 800);
    assert.ok(Number.isFinite(layout.cx) && Number.isFinite(layout.mouthX));
    const tel = getEpisodeTelemetry(ep);
    assert.ok(tel.depthM >= 2 && tel.depthM <= 18);
    assert.equal(tel.tempText, '28.0°C');
  });

  it('maintains C0 continuity across all chapter boundaries (zero position, pitch, or morph blips)', () => {
    for (const seam of [24, 48, 72]) {
      const before = computeMantaRicochetKinematics(seam - 0.02);
      const after = computeMantaRicochetKinematics(seam + 0.02);
      assert.ok(Math.abs(after.mantaX - before.mantaX) < 0.005, `mantaX jumped at t=${seam}: ${before.mantaX} -> ${after.mantaX}`);
      assert.ok(Math.abs(after.mantaY - before.mantaY) < 0.005, `mantaY jumped at t=${seam}: ${before.mantaY} -> ${after.mantaY}`);
      assert.ok(Math.abs(after.pitchRad - before.pitchRad) < 0.015, `pitchRad jumped at t=${seam}: ${before.pitchRad} -> ${after.pitchRad}`);
      assert.ok(Math.abs(after.lobeUnfurl - before.lobeUnfurl) < 0.02, `lobeUnfurl jumped at t=${seam}`);
      assert.ok(Math.abs(after.ricochetLensAlpha - before.ricochetLensAlpha) < 0.02, `ricochetLensAlpha jumped at t=${seam}`);
      assert.ok(Math.abs(after.companionAlpha - before.companionAlpha) < 0.02, `companionAlpha jumped at t=${seam}`);
      assert.ok(Math.abs(after.bpm - before.bpm) <= 2, `bpm jumped at t=${seam}: ${before.bpm} -> ${after.bpm}`);
    }
  });
});

describe('Episode 18 — Marbled Electric Ray ("The 200-Volt Living Battery")', () => {
  it('models 15 µV Lorenzini sense, 500-cell series battery, 4-beat 200 V forensic replay, and recharge', () => {
    const meta = EPISODE_CATALOG.electric_ray_battery;
    assert.equal(meta.id, 'electric_ray_battery');
    assert.ok(Math.abs(meta.location.lat - 37.5) < 0.2 && Math.abs(meta.location.lon - 15.2) < 0.2);

    assert.ok(getEpisodeFeatureFact('electric_ray_battery', 'electric_ray_organs').desc.includes('500'));
    assert.ok(getEpisodeFeatureFact('electric_ray_battery', 'electric_ray_lorenzini').desc.includes('15'));
    assert.ok(getEpisodeFeatureFact('electric_ray_battery', 'electric_ray_dipole').desc.includes('dipole'));
    assert.ok(getEpisodeFeatureFact('electric_ray_battery', 'electric_ray_spiracles').desc.includes('spiracles'));

    const keys = EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.electric_ray_battery;
    assert.equal(keys.length, 12);

    const ch1Lock = computeElectricRayKinematics(20);
    assert.equal(ch1Lock.chapter, 0);
    assert.ok(ch1Lock.sandCloak > 0.85, 'Ray stays camouflaged beneath sand cloak in Ch 1');
    assert.ok(ch1Lock.lorenziniGlow > 0.9, 'Ampullae of Lorenzini should lock onto mullet');
    assert.ok(ch1Lock.preyBioMicroV > 14, `Expected >=14 µV prey signal, got ${ch1Lock.preyBioMicroV}`);

    const ch2Primed = computeElectricRayKinematics(45);
    assert.equal(ch2Primed.chapter, 1);
    assert.ok(ch2Primed.chargePct > 99, 'Series electrocyte battery should prime to 100%');

    const peakDischarge = evaluateElectricRayDischarge(0.5);
    assert.ok(peakDischarge.voltageV >= 175, `Expected ~200 V peak, got ${peakDischarge.voltageV}`);
    assert.ok(peakDischarge.eodFreqHz >= 200, `Expected >=200 Hz EOD, got ${peakDischarge.eodFreqHz}`);
    assert.ok(peakDischarge.dipoleAlpha > 0.95);
    assert.equal(evaluateElectricRayDischarge(1).mulletStunned, 1);
    assert.equal(Math.round(evaluateElectricRayDischarge(1).chargePct), 24);

    const beat3a = computeElectricRayKinematics(48.8);
    assert.equal(beat3a.ch3Beat, 'real_speed');
    assert.equal(beat3a.replayActive, false);

    const beat3b = computeElectricRayKinematics(52.0);
    assert.equal(beat3b.ch3Beat, 'rewind');
    assert.ok(beat3b.rewindFlash > 0.5);

    const beat3c = computeElectricRayKinematics(60.0);
    assert.equal(beat3c.ch3Beat, 'slow_mo');
    assert.equal(beat3c.replayActive, true);
    assert.ok(beat3c.voltageV >= 150, `Expected >=150 V during slow-mo volley, got ${beat3c.voltageV}`);
    const beat3cPeak = computeElectricRayKinematics(61.0);
    assert.ok(beat3cPeak.voltageV >= 195, `Expected ~200 V pulse peak, got ${beat3cPeak.voltageV}`);

    const ep = createElectricRayBatteryState(640, 1280, 800);
    let pingSeen = false;
    let humSeen = false;
    let shockSeen = false;
    let rewindSeen = false;
    let volleySeen = false;
    let burySeen = false;
    for (let i = 0; i < 600 && !ep.completed; i++) {
      const r = stepElectricRayBatteryEpisode(ep, 0.25);
      if (r.lorenziniPingFired) pingSeen = true;
      if (r.chargeHumStarted) humSeen = true;
      if (r.realSpeedShockFired) shockSeen = true;
      if (r.rewindStarted) rewindSeen = true;
      if (r.slowMoVolleyFired) volleySeen = true;
      if (r.sandBuryStarted) burySeen = true;
    }
    assert.equal(ep.completed, true);
    assert.equal(pingSeen, true);
    assert.equal(humSeen, true);
    assert.equal(shockSeen, true);
    assert.equal(rewindSeen, true);
    assert.equal(volleySeen, true);
    assert.equal(burySeen, true);
    assert.ok(ep.stomachFill > 0.85, 'Mullet should be swallowed in Ch 4');
    assert.ok(ep.chargePct > 98, 'Battery should recharge to ~100% by episode end');

    const simState = createEpisodeTripState('electric_ray_battery', 'seal', { viewportWidth: 1280 });
    for (const key of keys) {
      const pos = resolveEpisodeFeatureWorldPos(simState, 'electric_ray_battery', key);
      assert.equal(pos.visible, true, `${key} anchor must resolve visible`);
    }
    seekEpisodeToChapter(simState, 2, { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.5 }, createSimRuntime(1));
    assert.equal(simState.episode?.chapter, 2);

    const tel = getEpisodeTelemetry(ep);
    assert.equal(tel.depthM, 12);
    assert.equal(tel.pressureAtm, 2.2);
    assert.equal(tel.tempText, '19.0°C');
  });

  it('maintains C0 continuity across all chapter boundaries and clears rightMargin=180 for X-Ray pills', () => {
    for (const seam of [24, 48, 72]) {
      const before = computeElectricRayKinematics(seam - 0.02);
      const after = computeElectricRayKinematics(seam + 0.02);
      assert.ok(Math.abs(after.rayX - before.rayX) < 0.005, `rayX jumped at t=${seam}`);
      assert.ok(Math.abs(after.rayY - before.rayY) < 0.005, `rayY jumped at t=${seam}`);
      assert.ok(Math.abs(after.pitchRad - before.pitchRad) < 0.01, `pitchRad jumped at t=${seam}`);
      assert.ok(Math.abs(after.discArch - before.discArch) < 0.02, `discArch jumped at t=${seam}`);
      assert.ok(Math.abs(after.sandCloak - before.sandCloak) < 0.02, `sandCloak jumped at t=${seam}`);
      assert.ok(Math.abs(after.lorenziniGlow - before.lorenziniGlow) < 0.02, `lorenziniGlow jumped at t=${seam}`);
      assert.ok(Math.abs(after.preyBioMicroV - before.preyBioMicroV) < 0.25, `preyBioMicroV jumped at t=${seam}`);
      assert.ok(Math.abs(after.chargePct - before.chargePct) < 0.5, `chargePct jumped at t=${seam}`);
      assert.ok(Math.abs(after.voltageV - before.voltageV) < 5, `voltageV jumped at t=${seam}`);
      assert.ok(Math.abs(after.dipoleAlpha - before.dipoleAlpha) < 0.02, `dipoleAlpha jumped at t=${seam}`);
      assert.ok(Math.abs(after.mulletX - before.mulletX) < 0.005, `mulletX jumped at t=${seam}`);
      assert.ok(Math.abs(after.mulletY - before.mulletY) < 0.005, `mulletY jumped at t=${seam}`);
      assert.ok(Math.abs(after.mulletStunned - before.mulletStunned) < 0.02, `mulletStunned jumped at t=${seam}`);
      assert.ok(Math.abs(after.stomachFill - before.stomachFill) < 0.02, `stomachFill jumped at t=${seam}`);
      assert.ok(Math.abs(after.bpm - before.bpm) <= 2, `bpm jumped at t=${seam}`);
    }

    for (const [w, h] of [
      [1280, 800],
      [390, 844],
    ] as const) {
      const k = computeElectricRayKinematics(60);
      const layout = computeElectricRayActorScreenCoords(
        { rayX: k.rayX, rayY: k.rayY, mulletX: k.mulletX, mulletY: k.mulletY, bulletBlend: k.bulletBlend },
        w,
        h
      );
      const L = layout.L;
      const pills = layoutXrayOrganPills(
        [
          { organ: { x: layout.snoutX, y: layout.snoutY }, slot: { x: layout.snoutX + 56, y: layout.snoutY - 68 }, bw: 118, text: 'Lorenzini • 0.0 µV', color: '#38e8ff' },
          { organ: { x: layout.organX, y: layout.organY }, slot: { x: layout.organX - 16, y: layout.organY - 102 }, bw: 138, text: 'Electric Organs • 200 V', color: '#fde047' },
          { organ: { x: layout.spiracleX, y: layout.spiracleY }, slot: { x: layout.spiracleX + 62, y: layout.spiracleY - 116 }, bw: 132, text: 'Brain • Fatty Insulated', color: '#f472b6' },
          { organ: { x: layout.rayX + 0.065 * L, y: layout.rayY }, slot: { x: layout.rayX - 20, y: layout.rayY - 66 }, bw: 146, text: '♥ 62 bpm • 5 Gill Arches', color: '#ff5c7c' },
          { organ: { x: layout.rayX - 0.045 * L, y: layout.rayY + 0.012 * L }, slot: { x: layout.rayX - 90, y: layout.rayY + 52 }, bw: 108, text: 'Stomach • 0%', color: '#4ade80' },
        ],
        w,
        h,
        { exclusions: [electricRayTelemetryCardRect(w, h)] }
      );
      const card = electricRayTelemetryCardRect(w, h);
      for (const p of pills) {
        assert.ok(
          p.ly - p.bh / 2 >= HUD_FALLBACK_TOP_INSET + HUD_PILL_PAD - 0.01 &&
            p.ly + p.bh / 2 <= h - hudFallbackBottomInset(w) - HUD_PILL_PAD + 0.01,
          `pill ${p.text} outside vertical safe zone on ${w}x${h}: ${p.ly}`
        );
        assert.ok(!pillHitsRect(p.lx, p.ly, p.bw, p.bh, card, HUD_PILL_PAD - 0.01), `pill ${p.text} hits Tier 4 card on ${w}x${h}`);
      }
      for (let i = 0; i < pills.length; i++) {
        for (let j = i + 1; j < pills.length; j++) {
          const a = pills[i]!;
          const b = pills[j]!;
          const horizOverlap = Math.abs(a.lx - b.lx) < (a.bw + b.bw) / 2 + 4;
          if (horizOverlap) {
            assert.ok(Math.abs(a.ly - b.ly) >= 21.5, `pills overlap on ${w}x${h}: ${a.text} vs ${b.text}`);
          }
        }
      }
    }
  });
});
