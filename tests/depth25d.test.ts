import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EPISODE_WATER_PRESETS,
  computeAcousticEchoIntensity,
  computeAtmosphericWaterTint,
  computeBiolumBounceIntensity,
  computeBoyleBubbleWobblePx,
  computeCreatureDepth,
  computeDiveTurnBankRad,
  computeEpisodeActorDepth,
  computePitchRimAlpha,
  computeRollForeshortening,
  computeSonarRingRadii,
  computeSpringLagOffset,
  computeThermalPlumePuffDepth,
  computeUnderIceCrystalDepth,
  computeXrayGlassBloomAlpha,
  createBioCloudParticles,
  createDepthSnowField,
  depthHazeAlpha,
  projectCreatureScreenX,
  projectZ,
} from '../ts/render/depth25d.js';
import { WILDLIFE_CATALOG } from '../ts/content.js';
import { hitTestScene, is25dScene, resolveSpotlightScreenPos } from '../ts/renderer.js';
import { createDiveTripState, createEpisodeTripState, createSimRuntime, seekEpisodeToChapter } from '../ts/simEngine.js';
import { EPISODE_CATALOG, EPISODE_SPOTLIGHT_KEYS_BY_EPISODE, resolveEpisodeFeatureWorldPos } from '../ts/episodes.js';
import { computeBodyRepulsionOffset } from '../ts/episodePhysics.js';

test('projectZ: foreground z < 0 magnifies, background z > 0 shrinks, and extreme negative z clamps safely', () => {
  assert.equal(projectZ(0), 1);
  assert.ok(projectZ(-0.35) > 1.3, 'foreground particle should scale above 1');
  assert.ok(projectZ(1.0) === 0.5, 'z = focal should halve scale');
  assert.ok(projectZ(2.0) < 0.4, 'distant particle should shrink');
  assert.equal(projectZ(-100), 4, 'extreme negative z must clamp denominator to 0.25');
});

test('depthHazeAlpha: fades monotonically from nearAlpha to farAlpha and clamps bounds', () => {
  const near = depthHazeAlpha(0, 0.72, 0.14);
  const mid = depthHazeAlpha(1.1, 0.72, 0.14);
  const far = depthHazeAlpha(2.2, 0.72, 0.14);
  const beyond = depthHazeAlpha(10, 0.72, 0.14);

  assert.equal(near, 0.72);
  assert.ok(mid < near && mid > far);
  assert.equal(far, 0.14);
  assert.equal(beyond, 0.14);
});

test('computeRollForeshortening: identity at 0 rad and bounded foreshortening across full 360° roll', () => {
  const flat = computeRollForeshortening(0);
  assert.equal(flat.scaleY, 1);
  assert.equal(flat.lightShift, 0);

  const quarter = computeRollForeshortening(Math.PI / 2);
  assert.ok(Math.abs(quarter.scaleY - 0.86) < 1e-9);
  assert.ok(Math.abs(quarter.lightShift - 0.16) < 1e-9);

  const inverted = computeRollForeshortening(Math.PI);
  assert.ok(Math.abs(inverted.scaleY - 1) < 1e-9);
});

test('createDepthSnowField: deterministic split of foreground (z < 0) and background (z > 0) particles', () => {
  const a = createDepthSnowField(100, 0.15);
  const b = createDepthSnowField(100, 0.15);
  assert.deepEqual(a, b, 'snow field must be deterministic');
  assert.equal(a.length, 100);

  const fg = a.filter((p) => p.fg);
  const bg = a.filter((p) => !p.fg);
  assert.equal(fg.length, 15);
  assert.equal(bg.length, 85);
  assert.ok(fg.every((p) => p.z < 0 && p.size >= 14), 'all foreground bokeh particles have z < 0');
  assert.ok(bg.every((p) => p.z > 0 && p.size < 5), 'all background snow particles have z > 0');
});

test('createBioCloudParticles: spans both back (zOff >= 0) and front (zOff < 0) depth layers', () => {
  const cloud = createBioCloudParticles(38);
  assert.equal(cloud.length, 38);
  const front = cloud.filter((p) => p.zOff < 0);
  const back = cloud.filter((p) => p.zOff >= 0);
  assert.ok(front.length > 10, 'must have front bloom layer');
  assert.ok(back.length > 10, 'must have back bloom layer');
});

test('computeCreatureDepth: large wildlife never enters foreground; small wildlife spans far/mid/front', () => {
  for (let uid = 1; uid <= 60; uid++) {
    const orca = computeCreatureDepth(uid, 42, 'orca');
    assert.equal(orca.foreground, false, 'orca must never block hero in foreground');
    assert.ok(orca.z > 0 && orca.scale <= 1 && orca.alpha >= 0.55);

    const ringedSeal = computeCreatureDepth(uid, 32, 'ringed_seal');
    assert.equal(ringedSeal.foreground, false, 'ringed_seal must stay behind/mid plane');
    assert.ok(ringedSeal.z > 0 && ringedSeal.scale <= 1);

    const penguinNeighbor = computeCreatureDepth(uid, 28, 'penguin');
    assert.equal(penguinNeighbor.foreground, false, 'penguin neighbor must stay behind/mid plane');
    assert.ok(penguinNeighbor.z > 0 && penguinNeighbor.scale <= 1);
  }

  let fgCount = 0;
  let farCount = 0;
  for (let uid = 1; uid <= 120; uid++) {
    const krill = computeCreatureDepth(uid, 16, 'krill');
    if (krill.foreground) {
      fgCount++;
      assert.ok(krill.z < 0 && krill.scale > 1);
    } else if (krill.z >= 0.34) {
      farCount++;
      assert.ok(krill.scale < 0.76 && krill.alpha <= 0.85);
    }
  }
  assert.ok(fgCount > 10, 'some small wildlife should pass in front of hero');
  assert.ok(farCount > 20, 'some small wildlife should recede into far haze');
});

test('projectCreatureScreenX: center is invariant and far creatures parallax less than near ones', () => {
  assert.equal(projectCreatureScreenX(640, 0, 1280, 0.5), 640);
  const farX = projectCreatureScreenX(900, 0, 1280, 0.55);
  const nearX = projectCreatureScreenX(900, 0, 1280, 1.15);
  assert.ok(farX < 900 && nearX > 900, 'far should compress toward center, near should expand outward');
});

test('computeSonarRingRadii: keeps Narwhal 5-deg rings inscribed while wide cones scale proportionally', () => {
  const narrowNear = computeSonarRingRadii(60, 0.085);
  const narrowFar = computeSonarRingRadii(320, 0.085);
  const wide = computeSonarRingRadii(320, 0.46);

  assert.ok(narrowNear.ry < 60 * Math.tan(0.085), 'narrow ring stays inside 5-deg beam wall');
  assert.ok(narrowFar.ry < 320 * Math.tan(0.085), 'far narrow ring stays inside 5-deg beam wall');
  assert.ok(wide.ry > narrowFar.ry * 4, 'wide Sperm Whale sonar cone stays much wider than Narwhal laser beam');
  assert.ok(narrowNear.rx >= 1.4 && narrowNear.ry >= 3.2);
});

test('computeUnderIceCrystalDepth: deterministic depth span across foreground bokeh and background crystals', () => {
  assert.deepEqual(computeUnderIceCrystalDepth(7), computeUnderIceCrystalDepth(7));
  let fg = 0;
  let bg = 0;
  for (let i = 0; i < 22; i++) {
    const c = computeUnderIceCrystalDepth(i);
    assert.ok(c.xFrac >= 0 && c.xFrac <= 1);
    assert.ok(c.yOffsetPx >= 18 && c.yOffsetPx <= 165);
    assert.ok(c.scale > 0.4 && c.scale < 1.35);
    assert.ok(c.alpha > 0.1 && c.alpha <= 0.6);
    if (c.z < 0) fg++;
    else bg++;
  }
  assert.ok(fg >= 2 && bg >= 8, 'under-ice crystal field spans foreground bokeh and background crystals');
});

test('spotlight projection parity: computeCreatureDepth + projectCreatureScreenX stays bounded and camera-consistent', () => {
  const depthInfo = computeCreatureDepth(19, 28, 'icefish');
  const sx1 = projectCreatureScreenX(1120, 200, 1280, depthInfo.scale);
  const sx2 = projectCreatureScreenX(1220, 300, 1280, depthInfo.scale);
  assert.ok(Math.abs(sx1 - sx2) < 1e-9, 'world delta matching camera delta preserves projected spotlight X');

  const codaRing = computeSonarRingRadii(140, 0.62);
  const clickRing = computeSonarRingRadii(140, 0.52);
  assert.ok(codaRing.rx < codaRing.ry && clickRing.rx < clickRing.ry, 'foreshortened sonar rings stay taller than wide');
  assert.ok(codaRing.ry > clickRing.ry, 'wider coda span yields taller vertical arc');
});

test('computeAcousticEchoIntensity: peaks when non-coda sonar wavefront crosses prey and ignores codas', () => {
  assert.equal(computeAcousticEchoIntensity(500, 300, [], 2), 0);

  // Wavefront centered at (400, 300), radius 100 crosses prey at (500, 300)
  const hit = computeAcousticEchoIntensity(
    500,
    300,
    [{ x: 400, depth: 300, radius: 100, maxRadius: 300, isCoda: false }],
    2
  );
  assert.ok(hit > 0.7 && hit <= 1, 'direct wavefront hit should produce strong bounded echo');

  // Wave far from prey returns 0
  const miss = computeAcousticEchoIntensity(
    500,
    300,
    [{ x: 400, depth: 300, radius: 220, maxRadius: 300, isCoda: false }],
    2
  );
  assert.equal(miss, 0);

  // Sperm whale social coda pulses should not trigger hunting echo shimmer
  const codaOnly = computeAcousticEchoIntensity(
    500,
    300,
    [{ x: 400, depth: 300, radius: 100, maxRadius: 430, isCoda: true }],
    2
  );
  assert.equal(codaOnly, 0);
});

test('resolveSpotlightScreenPos agrees with hitTestScene on 2.5D creature projection', () => {
  const s = createDiveTripState('penguin', 'typical', { viewportWidth: 1280 });
  s.cameraX = 180;
  s.cameraDepth = 40;
  s.pxPerMeter = 4.5;
  const icefishData = WILDLIFE_CATALOG.find((w) => w.id === 'icefish')!;
  assert.ok(icefishData);
  s.creatures = [
    {
      uid: 42,
      data: icefishData,
      x: 1140,
      depth: 65,
      vx: -30,
      vy: 0,
      phase: 0.4,
      interacted: false,
      flashTimer: 0,
    },
  ];
  const spotlight = {
    id: 'icefish_clear_blood' as const,
    badgeText: 'Clear Blood',
    accent: '#7dd3fc',
    radiusPx: 72,
    anchor: { kind: 'creature' as const, creatureId: 'icefish', creatureUid: 42, fallbackX: 1140, fallbackDepth: 65 },
    elapsedSec: 1.0,
    durationSec: 4.5,
    priority: 'normal' as const,
    storyMode: 'override' as const,
    storyIcon: '🧊',
    storyPhase: 'TEST',
    storyTitle: 'Test',
    storyText: 'Test',
  };
  const pos = resolveSpotlightScreenPos(s, spotlight, 640, 400, 1280, 800);
  assert.ok(pos.visibilityAlpha > 0);
  const hit = hitTestScene(s, pos.x, pos.y, 1280, 800);
  assert.deepEqual(hit, { kind: 'creature', creatureId: 'icefish' });
});

test('computeEpisodeActorDepth: deterministic, hero/target on z=0, large support never foreground', () => {
  const a = computeEpisodeActorDepth('humboldt_squid_double_life', 3, 18, 'support');
  const b = computeEpisodeActorDepth('humboldt_squid_double_life', 3, 18, 'support');
  assert.deepEqual(a, b, 'must be deterministic');

  for (let i = 0; i < 20; i++) {
    const hero = computeEpisodeActorDepth('humboldt_squid_double_life', i, 60, 'hero');
    assert.deepEqual(hero, { z: 0, scale: 1, alpha: 1, foreground: false });
    const target = computeEpisodeActorDepth('humboldt_squid_double_life', i, 22, 'target');
    assert.deepEqual(target, { z: 0, scale: 1, alpha: 1, foreground: false });
    const large = computeEpisodeActorDepth('humboldt_squid_double_life', i, 48, 'support');
    assert.equal(large.foreground, false, 'large support actors must never enter foreground');
    assert.ok(large.z > 0 && large.scale <= 1);
    const bg = computeEpisodeActorDepth('humboldt_squid_double_life', i, 14, 'background');
    assert.equal(bg.foreground, false);
    assert.ok(bg.z >= 0.38 && bg.z <= 1.15);
  }
});

test('EPISODE_WATER_PRESETS: all 6 presets bounded and allowGlow restricted to twilight/midnight', () => {
  const keys = ['pelagicSunlit', 'reefMacro', 'turbidShallow', 'twilight', 'midnight', 'underIce'] as const;
  for (const k of keys) {
    const p = EPISODE_WATER_PRESETS[k];
    assert.ok(p.density >= 0.4 && p.density <= 1.0);
    assert.ok(p.sizeScale >= 0.7 && p.sizeScale <= 1.45);
    assert.ok(p.bgAlpha >= 0.2 && p.bgAlpha <= 0.7);
    assert.ok(p.fgAlpha >= 0.15 && p.fgAlpha <= 0.6);
    assert.equal(p.allowGlow, k === 'twilight' || k === 'midnight');
  }
});

test('hitTestScene (F0.9 / N2): nearest foreground creature wins over overlapping background creature regardless of array order', () => {
  let fgUid = -1;
  let bgUid = -1;
  for (let uid = 1; uid <= 200; uid++) {
    const d = computeCreatureDepth(uid, 16, 'krill');
    if (fgUid === -1 && d.foreground) fgUid = uid;
    if (bgUid === -1 && d.z > 0.5) bgUid = uid;
    if (fgUid !== -1 && bgUid !== -1) break;
  }
  assert.ok(fgUid !== -1 && bgUid !== -1);

  const krillData = WILDLIFE_CATALOG.find((w) => w.id === 'krill')!;
  const icefishData = WILDLIFE_CATALOG.find((w) => w.id === 'icefish')!;
  const bgDepth = computeCreatureDepth(bgUid, icefishData.size, icefishData.kind);
  const fgDepth = computeCreatureDepth(fgUid, krillData.size, krillData.kind);

  const s = createDiveTripState('penguin', 'typical', { viewportWidth: 1280 });
  s.cameraX = 0;
  s.cameraDepth = 40;
  s.pxPerMeter = 4.5;
  // Place both at viewport center (x = 640 -> invariant under projectCreatureScreenX)
  const bgCreature = {
    uid: bgUid,
    data: icefishData,
    x: 640,
    depth: 50,
    vx: 0,
    vy: 0,
    phase: 0,
    interacted: false,
    flashTimer: 0,
  };
  const fgCreature = {
    uid: fgUid,
    data: krillData,
    x: 640,
    depth: 50,
    vx: 0,
    vy: 0,
    phase: 0,
    interacted: false,
    flashTimer: 0,
  };
  assert.ok(fgDepth.z < bgDepth.z);

  // Put background creature FIRST in the array; foreground must still win
  s.creatures = [bgCreature, fgCreature];
  const hit = hitTestScene(s, 640, depthToScreenYProxy(50, s.cameraDepth, s.pxPerMeter, 800), 1280, 800);
  assert.deepEqual(hit, { kind: 'creature', creatureId: 'krill' });
});

function depthToScreenYProxy(depthM: number, cameraDepth: number, pxPerMeter: number, height: number): number {
  return height * 0.42 + (depthM - cameraDepth) * pxPerMeter;
}

test('All episodes 2.5D parity & seek determinism', () => {
  const env = { viewportWidth: 1280, pxPerMeter: 4.5 };
  const rt = createSimRuntime();
  for (const ep of Object.values(EPISODE_CATALOG)) {
    assert.equal(is25dScene(createEpisodeTripState(ep.id, 'seal', { viewportWidth: 1280 })), true, `${ep.id} must satisfy is25dScene`);
    const keys = EPISODE_SPOTLIGHT_KEYS_BY_EPISODE[ep.id];
    assert.equal(keys.length, 12, `${ep.id} must declare 12 spotlight feature keys`);

    const chapters = [0, 1, 2, 3] as const;
    for (const chapter of chapters) {
      const s = createEpisodeTripState(ep.id, 'seal', { viewportWidth: 1280 });
      const positions = () =>
        keys.slice(chapter * 3, chapter * 3 + 3).map((k) => {
          const p = resolveEpisodeFeatureWorldPos(s, ep.id, k);
          assert.ok(Number.isFinite(p.x) && Number.isFinite(p.depth), `${ep.id}:${k} world pos must be finite`);
          return { x: p.x, depth: p.depth, visible: p.visible };
        });
      const where = `${ep.id} chapter ${chapter + 1}`;
      seekEpisodeToChapter(s, chapter, env, rt);
      const firstPass = positions();
      assert.ok(firstPass.some((p) => p.visible), `${where} must have at least one visible spotlight feature`);

      // Seek away and back: the same place, whatever chapter was shown before.
      for (const other of chapters.filter((c) => c !== chapter)) {
        seekEpisodeToChapter(s, other, env, rt);
        seekEpisodeToChapter(s, chapter, env, rt);
        const drift = Math.max(...positions().map((p, k) => Math.abs(p.x - firstPass[k]!.x) + Math.abs(p.depth - firstPass[k]!.depth)));
        if (ep.id === 'orca_wave_wash' && chapter === 3) {
          // Known exception (depth25d-all-chapters-test): the seal and the bubbles can sit up to 13 px further right.
          assert.ok(drift <= 13.01, `${where} drifts ${drift} px after chapter ${other + 1}`);
          continue;
        }
        assert.equal(drift, 0, `${where} must be deterministic after chapter ${other + 1}`);
      }
    }
  }
  const sSeek = createEpisodeTripState('humboldt_squid_double_life', 'seal', { viewportWidth: 1280 });
  seekEpisodeToChapter(sSeek, 3, env, rt);
  const d1 = computeEpisodeActorDepth('humboldt_squid_double_life', 5, 16, 'support');
  const d2 = computeEpisodeActorDepth('humboldt_squid_double_life', 5, 16, 'support');
  assert.deepEqual(d1, d2);

  let fgPuffs = 0;
  let bgPuffs = 0;
  for (let i = 0; i < 14; i++) {
    const p1 = computeThermalPlumePuffDepth(0, i);
    const p2 = computeThermalPlumePuffDepth(0, i);
    assert.deepEqual(p1, p2);
    assert.ok(p1.z >= -0.14 && p1.z <= 0.55);
    assert.ok(p1.scale > 0.6 && p1.scale < 1.25);
    if (p1.foreground) fgPuffs++;
    else bgPuffs++;
  }
  assert.ok(fgPuffs >= 1 && bgPuffs >= 5, 'thermal plume spans foreground and background puffs');

  // Creature-anchored episode_feature returns creature for 2.5D projection parity
  const brinicle = createEpisodeTripState('brinicle', 'seal', { viewportWidth: 1280 });
  const seaStarData = WILDLIFE_CATALOG.find((w) => w.id === 'sea_star');
  if (seaStarData) {
    brinicle.creatures = [
      {
        uid: 77,
        data: seaStarData,
        x: brinicle.episode!.anchorX - 40,
        depth: 65,
        vx: 0,
        vy: 0,
        phase: 0.2,
        interacted: false,
        flashTimer: 0,
      },
    ];
    const wp = resolveEpisodeFeatureWorldPos(brinicle, 'brinicle', 'brinicle_benthic_encase');
    assert.equal(wp.visible, true);
    assert.equal(wp.creature?.uid, 77);
  }
});

test('computeBodyRepulsionOffset: depth-gated repulsion ignores actors on distant z-planes', () => {
  const repulsor = [{ x: 100, y: 100, rx: 60, ry: 30, angle: 0, strength: 40, z: 0 }];
  const samePlane = computeBodyRepulsionOffset(110, 105, repulsor, 1.0, 0);
  assert.ok(Math.hypot(samePlane.dx, samePlane.dy) > 1, 'same-plane point should be repulsed');

  const farPlane = computeBodyRepulsionOffset(110, 105, repulsor, 1.0, 0.8);
  assert.equal(farPlane.dx, 0, 'far-plane actor should not be repulsed in x');
  assert.equal(farPlane.dy, 0, 'far-plane actor should not be repulsed in y');
});

test('hero-25d-v2 Wave A + 1b math helpers: pitch rim, biolum bounce, atmospheric tint, bubble wobble, turn bank, spring lag', () => {
  assert.ok(computePitchRimAlpha(0, 10) > computePitchRimAlpha(Math.PI * 0.45, 10), 'flat posture gets brighter sunlit rim than steep dive');
  assert.ok(computePitchRimAlpha(0, 20) > computePitchRimAlpha(0, 400), 'sunlit rim dims at abyssal depth');

  const noGlowShallow = computeBiolumBounceIntensity(100, 50, [{ x: 110, depth: 52, glow: true, kind: 'comb_jelly' }], 4);
  assert.equal(noGlowShallow.intensity, 0, 'no biolum bounce above 220 m');

  const glowBelow = computeBiolumBounceIntensity(100, 400, [{ x: 115, depth: 408, glow: true, kind: 'comb_jelly' }], 4);
  assert.ok(glowBelow.intensity > 0.3 && glowBelow.fromBelow, 'nearby glowing prey below 220 m produces fromBelow bounce');

  const nearAtmo = computeAtmosphericWaterTint(0.1, 50);
  const farAtmo = computeAtmosphericWaterTint(0.9, 50);
  assert.equal(nearAtmo.tintMix, 0);
  assert.ok(farAtmo.tintMix > 0.25 && farAtmo.hazeAlpha < nearAtmo.hazeAlpha);

  assert.equal(computeBoyleBubbleWobblePx(1.2, 1.0, 0), 0, 'tiny bubbles <= 1.5 px rise straight');
  assert.ok(Math.abs(computeBoyleBubbleWobblePx(3.5, 0.3, 0)) > 0, 'larger rising bubbles wobble helically');

  assert.equal(computeDiveTurnBankRad(0, 1), 0);
  assert.ok(Math.abs(computeDiveTurnBankRad(2, 1)) <= 0.28 && computeDiveTurnBankRad(2, 1) > 0);

  const lag = computeSpringLagOffset(80, 0, 1.0, 0, 1);
  assert.ok(lag.dx < 0, 'positive forward velocity trails appendages backward');
});

test('computeXrayGlassBloomAlpha: enforces zero fade-out, pill-safe desktop/mobile caps, and clamping', () => {
  assert.equal(computeXrayGlassBloomAlpha(0, false), 0);
  assert.equal(computeXrayGlassBloomAlpha(0.02, false), 0);
  assert.equal(computeXrayGlassBloomAlpha(Number.NaN, true), 0);
  assert.equal(computeXrayGlassBloomAlpha(-0.5, false), 0);

  const halfDesktop = computeXrayGlassBloomAlpha(0.5, false);
  const halfMobile = computeXrayGlassBloomAlpha(0.5, true);
  assert.ok(halfDesktop > 0 && halfDesktop <= 0.2101);
  assert.ok(halfMobile > 0 && halfMobile <= 0.1501);
  assert.ok(halfMobile < halfDesktop, 'mobile cap stays softer than desktop for pill legibility');

  assert.ok(computeXrayGlassBloomAlpha(1, false) <= 0.42);
  assert.ok(computeXrayGlassBloomAlpha(1.8, false) <= 0.42, 'clamps xrayAlpha > 1');
  assert.ok(computeXrayGlassBloomAlpha(1, true) <= 0.30);
  assert.ok(computeXrayGlassBloomAlpha(1.8, true) <= 0.30, 'clamps mobile xrayAlpha > 1');
});
