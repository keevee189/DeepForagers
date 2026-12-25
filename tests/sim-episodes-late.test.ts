import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { depthToScreenY, getViewportHeroScale, hitTestScene } from '../ts/renderer.js';
import {
  hammerheadTelemetryCardRect,
  hammerheadTopDownInsetRect,
  layoutXrayOrganPills,
} from '../ts/render/episodes.js';
import { HUD_FALLBACK_TOP_INSET, HUD_PILL_PAD, pillHitsRect } from '../ts/render/hudLayout.js';
import { getZoneForDepth } from '../ts/data.js';
import {
  createEpisodeTripState,
  createSimRuntime,
  seekEpisodeToChapter,
  stepSimulation,
} from '../ts/simEngine.js';
import {
  EPISODE_SPOTLIGHT_KEYS_BY_EPISODE,
  computeDolphinMudRingActorScreenCoords,
  computeHumboldtActorScreenCoords,
  dolphinHuntCardRect,
  evaluateDolphinSnap,
  evaluateTentacleStrike,
  getEpisodeCanvasExclusions,
  humboldtCardRect,
  computeSailfishActorScreenCoords,
  evaluateSailfishSlash,
  evaluateSailfishState,
  SAILFISH_CH4_ATTACK_ORDER,
  SAILFISH_DURATION_SEC,
  SAILFISH_HERO_CATCH_SEC,
  SAILFISH_PACK_SIDES,
  sailfishHuntCardAlpha,
  sailfishHuntCardRect,
  sailfishTopViewLayout,
  sailfishTopViewRect,
  computeLarvaceanActorScreenCoords,
  computeCoralSpawningActorScreenCoords,
  coralSpawningCardRect,
  larvaceanFlowPhase,
  larvaceanOnFloor,
  larvaceanSnowDrift,
  evaluateLarvaceanState,
  larvaceanCardRect,
  LARVACEAN_DURATION_SEC,
  LARVACEAN_GETAWAY_SEC,
  stepLarvaceanEpisode,
  computeOctopusActorScreenCoords,
  evaluateOctopusState,
  octopusBroodCardRect,
  OCTOPUS_DURATION_SEC,
  OCTOPUS_EGG_STRING_COUNT,
  OCTOPUS_HUD_DEPTH_TEXT,
  stepOctopusLongWatchEpisode,
  getEpisodeTelemetry,
  resolveEpisodeFeatureWorldPos,
  EPISODE_CATALOG,
  computeHammerheadActorScreenCoords,
  evaluateHammerheadState,
  getEpisodeFeatureFact,
} from '../ts/episodes.js';
import { classifyAtlasCluster } from '../ts/atlasMap.js';
import { DIVER_SPECS } from '../ts/divers.js';
import { NARRATION_CUES } from '../ts/narrator.js';

describe('Episode 19: Scalloped Hammerhead — The Breath-Holding Shark', () => {
  it('registers catalog metadata, 4 sub-feature facts, and 12 chapter spotlights', () => {
    const meta = EPISODE_CATALOG.hammerhead_breath_hold;
    assert.equal(meta.id, 'hammerhead_breath_hold');
    assert.equal(meta.chapters.length, 4);
    assert.deepEqual(meta.chapterBoundariesSec, [30, 59, 87]);
    assert.ok(getEpisodeFeatureFact('hammerhead_breath_hold', 'hammerhead_hero').desc.includes('thermos') || getEpisodeFeatureFact('hammerhead_breath_hold', 'hammerhead_hero').desc.includes('gills'));
    assert.ok(getEpisodeFeatureFact('hammerhead_breath_hold', 'hammerhead_cephalofoil').desc.includes('42°'));
    assert.ok(getEpisodeFeatureFact('hammerhead_breath_hold', 'hammerhead_gills').desc.includes('290 m'));
    assert.ok(getEpisodeFeatureFact('hammerhead_breath_hold', 'hammerhead_squid').desc.includes('1 meter'));
    assert.equal(EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.hammerhead_breath_hold.length, 12);
  });

  it('maintains C0 continuity across all chapter boundaries and models the 290 m ascent chill', () => {
    for (const seam of [24, 48, 72]) {
      const a = evaluateHammerheadState(seam - 0.02);
      const b = evaluateHammerheadState(seam + 0.02);
      assert.ok(Math.abs(a.depthM - b.depthM) < 3.5, `depthM C0 at seam ${seam}`);
      assert.ok(Math.abs(a.sharkX - b.sharkX) < 0.01, `sharkX C0 at seam ${seam}`);
      assert.ok(Math.abs(a.sharkY - b.sharkY) < 0.01, `sharkY C0 at seam ${seam}`);
      assert.ok(Math.abs(a.pitchRad - b.pitchRad) < 0.03, `pitchRad C0 at seam ${seam}`);
      assert.ok(Math.abs(a.coreTempC - b.coreTempC) < 0.05, `coreTempC C0 at seam ${seam}`);
      assert.ok(Math.abs(a.gillOpenAmount - b.gillOpenAmount) < 0.03, `gillOpenAmount C0 at seam ${seam}`);
      assert.ok(Math.abs(a.squidX - b.squidX) < 0.01, `squidX C0 at seam ${seam}`);
      assert.ok(Math.abs(a.squidDistM - b.squidDistM) < 0.15, `squidDistM C0 at seam ${seam}`);
      assert.ok(Math.abs(a.oxygenPct - b.oxygenPct) < 0.5, `oxygenPct C0 at seam ${seam}`);
      assert.ok(Math.abs(a.bpm - b.bpm) <= 1, `bpm C0 at seam ${seam}`);
      assert.ok(Math.abs(a.chillDip - b.chillDip) < 0.02, `chillDip C0 at seam ${seam}`);
      assert.ok(Math.abs(a.squidBiolum - b.squidBiolum) < 0.03, `squidBiolum C0 at seam ${seam}`);
      assert.ok(Math.abs(a.electroSweepAmp - b.electroSweepAmp) < 0.03, `electroSweepAmp C0 at seam ${seam}`);
    }

    const abyss = evaluateHammerheadState(54);
    assert.ok(abyss.depthM > 750, `reaches ~800 m midnight zone (${abyss.depthM})`);
    assert.ok(abyss.waterTempC < 5.5, `abyss water is ~4.8°C (${abyss.waterTempC})`);
    assert.ok(abyss.gillOpenAmount < 0.05, 'gills clamped shut at 800 m');
    assert.ok(abyss.coreTempC > 24.5, `core stays warm >24.5°C at 800 m (${abyss.coreTempC})`);

    const ch4Sealed = evaluateHammerheadState(79.5);
    assert.ok(ch4Sealed.phaseLabel.includes('Sealed'), `Ch 4 deep ascent should show sealed gills (${ch4Sealed.phaseLabel})`);
    assert.equal(ch4Sealed.coreTempC, 24.7, 'Ch 4 core stays sealed at 24.7°C before gills open at t=80');

    const chill = evaluateHammerheadState(84);
    assert.ok(chill.gillOpenAmount > 0.8, 'gills forced open on ascent around 290 m');
    assert.ok(chill.coreTempC <= 22.0, `core drops sharply on ascent (${chill.coreTempC})`);
    assert.ok(abyss.coreTempC - chill.coreTempC > 2.5, 'drops >2.5°C on the way UP');
    assert.ok(chill.phaseLabel.includes('Ascent Chill'), `Ch 4 at 290 m should show Ascent Chill (${chill.phaseLabel})`);

    const plateau = evaluateHammerheadState(86.0);
    assert.equal(plateau.coreTempC, 21.8, 'core plateaus at 21.8°C through cold lower thermocline');

    const surface = evaluateHammerheadState(95);
    assert.ok(surface.coreTempC > 24.5, `core rewarms in upper thermocline (${surface.coreTempC})`);
    assert.ok(surface.phaseLabel.includes('Warm Recharge'), `Ch 4 near surface should show Warm Recharge (${surface.phaseLabel})`);
  });

  it('gates electroLockTriggered strictly on squidDistM < 1.0 and uses full mobile stage width', () => {
    const simState = createEpisodeTripState('hammerhead_breath_hold', 'seal', { viewportWidth: 375 });
    const ep = simState.episode!;
    assert.equal(ep.kind, 'hammerhead_breath_hold');

    const mobileLayout = computeHammerheadActorScreenCoords(ep, 375, 667);
    assert.ok(mobileLayout.L > 120, `mobile 375px layout should use full stage width (L=${mobileLayout.L})`);

    // Step to storyT ≈ 56 (playback ~68.6s) where squidDistM > 1.0: electroLockTriggered must still be false
    const rt = createSimRuntime(3);
    for (let i = 0; i < 68; i++) {
      stepSimulation(simState, 1.0, { viewportWidth: 375, pxPerMeter: 4.5 }, rt);
    }
    assert.ok(ep.squidDistM >= 1.0, `at 68s playback squidDistM=${ep.squidDistM} should still be >= 1.0 m`);
    assert.equal(ep.electroLockTriggered, false, 'electroLockTriggered must not fire before < 1.0 m');

    // Step past < 1.0 m range (playback ~75s)
    for (let i = 0; i < 7; i++) {
      stepSimulation(simState, 1.0, { viewportWidth: 375, pxPerMeter: 4.5 }, rt);
    }
    assert.ok(ep.squidDistM < 1.0, `at 75s playback squidDistM=${ep.squidDistM} should be < 1.0 m`);
    assert.equal(ep.electroLockTriggered, true, 'electroLockTriggered fires once squidDistM < 1.0 m');
  });

  it('resolves all 12 spotlight world coordinates and keeps X-Ray pills clear of rightMargin=314', () => {
    const simState = createEpisodeTripState('hammerhead_breath_hold', 'seal', { viewportWidth: 1280 });
    for (const key of EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.hammerhead_breath_hold) {
      const pos = resolveEpisodeFeatureWorldPos(simState, 'hammerhead_breath_hold', key);
      assert.equal(pos.visible, true, `spotlight ${key} should be visible`);
    }

    const ep = simState.episode!;
    assert.equal(ep.kind, 'hammerhead_breath_hold');
    const layout = computeHammerheadActorScreenCoords(ep, 1280, 800);
    const pills = layoutXrayOrganPills(
      [
        { organ: { x: layout.gillX, y: layout.gillY }, slot: { x: layout.gillX - 32, y: layout.gillY - 68 }, bw: 132, text: 'Gills: SEALED • Thermos', color: '#ffd166' },
        { organ: { x: layout.sharkX, y: layout.sharkY }, slot: { x: layout.sharkX + 22, y: layout.sharkY + 68 }, bw: 144, text: '♥ 18 bpm • Core 25.4°C', color: '#ff3b5c' },
        { organ: { x: layout.sharkX - 20, y: layout.sharkY + 10 }, slot: { x: layout.sharkX - 72, y: layout.sharkY + 62 }, bw: 130, text: 'Oily Liver (No Lungs)', color: '#facc15' },
        { organ: { x: layout.cephalofoilX, y: layout.cephalofoilY }, slot: { x: layout.cephalofoilX + 56, y: layout.cephalofoilY - 54 }, bw: 128, text: 'Electro-Pores (<1 m)', color: '#38e8ff' },
      ],
      1280,
      800,
      { exclusions: [hammerheadTelemetryCardRect(1280, 800)!, hammerheadTopDownInsetRect(1280, 800)!] }
    );
    for (const p of pills) {
      assert.ok(
        p.ly - p.bh / 2 >= HUD_FALLBACK_TOP_INSET + HUD_PILL_PAD - 0.01 && p.ly + p.bh / 2 <= 800 - 190 - HUD_PILL_PAD + 0.01,
        `pill ${p.text} inside vertical safe zone`
      );
      for (const r of [hammerheadTelemetryCardRect(1280, 800)!, hammerheadTopDownInsetRect(1280, 800)!]) {
        assert.ok(!pillHitsRect(p.lx, p.ly, p.bw, p.bh, r, HUD_PILL_PAD - 0.01), `pill ${p.text} clears Tier 4 column`);
      }
    }
  });
});

describe('Episode 20: Sailfish — The Invisible Sword', () => {
  it('registers catalog metadata, 4 sub-feature facts, and 12 chapter spotlights', () => {
    const meta = EPISODE_CATALOG.sailfish_invisible_sword;
    assert.equal(meta.id, 'sailfish_invisible_sword');
    assert.equal(meta.chapters.length, 4);
    assert.deepEqual(meta.chapterBoundariesSec, [25, 60, 94]);
    assert.equal(meta.location.name, 'Off Isla Mujeres');
    assert.equal(classifyAtlasCluster(meta.location.lat, meta.location.lon), 'gulf_florida');
    assert.ok(getEpisodeFeatureFact('sailfish_invisible_sword', 'sailfish_sail').desc.includes('stabiliz'));
    assert.ok(getEpisodeFeatureFact('sailfish_invisible_sword', 'sailfish_bill').desc.includes('13 g'));
    assert.ok(getEpisodeFeatureFact('sailfish_invisible_sword', 'sailfish_pack').desc.includes('1 attack in 4'));
    assert.ok(getEpisodeFeatureFact('sailfish_invisible_sword', 'sailfish_sardines').name.includes('Sardinella'));
    assert.equal(EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.sailfish_invisible_sword.length, 12);
  });

  it('evaluates evaluateSailfishSlash(strikeU) deterministically across ±40° with 2 contacts', () => {
    const s0 = evaluateSailfishSlash(0);
    const s1 = evaluateSailfishSlash(1);
    assert.ok(s0.billYawRad < -0.68 && s1.billYawRad > 0.68, 'sweeps ±40°');
    assert.equal(s0.hitCount, 0);
    assert.equal(s1.hitCount, 2);
    assert.equal(s1.contact1, true);
    assert.equal(s1.contact2, true);
  });

  it('maintains C0 continuity across all chapter boundaries and resolves 12 spotlights', () => {
    for (const seam of [25, 60, 94]) {
      const a = evaluateSailfishState(seam - 0.02);
      const b = evaluateSailfishState(seam + 0.02);
      assert.ok(Math.abs(a.depthM - b.depthM) < 0.05, `depthM C0 at seam ${seam}`);
      assert.ok(Math.abs(a.heroX - b.heroX) < 0.01, `heroX C0 at seam ${seam}`);
      assert.ok(Math.abs(a.heroY - b.heroY) < 0.01, `heroY C0 at seam ${seam}`);
      assert.ok(Math.abs(a.heroPitchRad - b.heroPitchRad) < 0.02, `heroPitchRad C0 at seam ${seam}`);
      assert.ok(Math.abs(a.heroZoom - b.heroZoom) < 0.03, `heroZoom C0 at seam ${seam}`);
      assert.ok(Math.abs(a.sailRaise - b.sailRaise) < 0.02, `sailRaise C0 at seam ${seam}`);
      assert.ok(Math.abs(a.darkFlash - b.darkFlash) < 0.02, `darkFlash C0 at seam ${seam}`);
      assert.ok(Math.abs(a.billYawRad - b.billYawRad) < 0.03, `billYawRad C0 at seam ${seam}`);
    }

    const simState = createEpisodeTripState('sailfish_invisible_sword', 'seal', { viewportWidth: 1280 });
    for (const key of EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.sailfish_invisible_sword) {
      const pos = resolveEpisodeFeatureWorldPos(simState, 'sailfish_invisible_sword', key);
      assert.equal(pos.visible, true, `spotlight ${key} should be visible`);
    }
  });

  it('clamps all 5 X-Ray pills clear of sailfishHuntCardRect and sailfishTopViewRect on desktop and mobile', () => {
    const simState = createEpisodeTripState('sailfish_invisible_sword', 'seal', { viewportWidth: 1280 });
    const ep = simState.episode!;
    assert.equal(ep.kind, 'sailfish_invisible_sword');

    // Ch 1 opening frame and the Ch 3 slow-mo close-up (zoom 2.05), where the Top-View Inset is live
    for (const frame of [ep, evaluateSailfishState(70)]) for (const [vw, vh] of [[1280, 800], [768, 1024], [390, 844]] as const) {
      const layout = computeSailfishActorScreenCoords(frame, vw, vh);
      const huntRect = sailfishHuntCardRect(vw, vh);
      const topViewRect = sailfishTopViewRect(vw, vh);
      const pills = layoutXrayOrganPills(
        [
          { organ: { x: layout.sailX, y: layout.sailY }, slot: { x: layout.sailX - 30, y: layout.sailY - 54 }, bw: 152, text: 'Sail • may steady the bill', color: '#e2f4ff' },
          { organ: { x: layout.teethX, y: layout.teethY }, slot: { x: layout.teethX + 36, y: layout.teethY - 52 }, bw: 148, text: 'Bill teeth • worn on left', color: '#e2f4ff' },
          { organ: { x: layout.heartX, y: layout.heartY }, slot: { x: layout.heartX + 28, y: layout.heartY + 62 }, bw: 66, text: '♥ Heart', color: '#ff5c7c' },
          { organ: { x: layout.gillsX, y: layout.gillsY }, slot: { x: layout.gillsX + 68, y: layout.gillsY + 38 }, bw: 120, text: 'Gills • warm water', color: '#fb7185' },
          { organ: { x: layout.stomachX, y: layout.stomachY }, slot: { x: layout.stomachX - 48, y: layout.stomachY + 66 }, bw: 136, text: 'Stomach • 0 sardines', color: '#4ade80' },
        ],
        vw,
        vh,
        { exclusions: [huntRect, topViewRect] }
      );
      assert.equal(pills.length, 5, `5 pills placed at ${vw}x${vh}`);
      for (const p of pills) {
        assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, huntRect, HUD_PILL_PAD - 0.01), false, `pill "${p.text}" clears Hunt Card at ${vw}x${vh}`);
        assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, topViewRect, HUD_PILL_PAD - 0.01), false, `pill "${p.text}" clears Top-View Inset at ${vw}x${vh}`);
      }
    }
  });
  it('rotates Ch 4 attackers 1 → 2 → 3 → hero, with the hero\'s attack landing the single catch (4 attacks / 1 catch)', () => {
    const seen: number[] = [];
    let catchAttacker = -1;
    let prevCatches = 0;
    for (let t = 94; t <= SAILFISH_DURATION_SEC; t += 0.05) {
      const k = evaluateSailfishState(t);
      if (k.attackerBadgeAlpha > 0.04) {
        assert.equal(k.activeAttackerSide, SAILFISH_PACK_SIDES[k.activeAttackerIndex], `side matches pack member at ${t.toFixed(2)} s`);
        if (seen[seen.length - 1] !== k.activeAttackerIndex) seen.push(k.activeAttackerIndex);
      }
      if (k.catchesCount > prevCatches) catchAttacker = k.activeAttackerIndex;
      prevCatches = k.catchesCount;
    }
    assert.deepEqual(seen, [...SAILFISH_CH4_ATTACK_ORDER]);
    assert.equal(catchAttacker, 0, 'the catch is credited while the hero is the active attacker');
    const end = evaluateSailfishState(SAILFISH_DURATION_SEC);
    assert.equal(end.attacksCount, 4);
    assert.equal(end.catchesCount, 1);
    assert.equal(evaluateSailfishState(SAILFISH_HERO_CATCH_SEC - 0.05).catchesCount, 0);
    assert.equal(evaluateSailfishState(SAILFISH_HERO_CATCH_SEC - 0.05).stomachFill, 0, 'stomach starts filling only with the catch');
  });

  it('places the Ch 3 Top-View Inset clear of the sardine ball and any visible Hunt Card at every viewport', () => {
    const frame = { ...evaluateSailfishState(70), billYawRad: 0 };
    const viewports = [
      [1280, 800], [1440, 900], [1920, 1080], [2560, 1440], [1366, 768], [1280, 720], [1024, 768],
      [960, 1080], [768, 1024], [700, 900], [390, 844],
      // Short windows with no room beside or below the action
      [960, 540], [1024, 600], [800, 600],
    ] as const;
    let replacedSomewhere = false;
    for (const [vw, vh] of viewports) {
      const lay = sailfishTopViewLayout(vw, vh);
      const center = [lay.x + lay.w / 2, lay.y + lay.h / 2] as const;
      const card = sailfishHuntCardRect(vw, vh);
      const layout = computeSailfishActorScreenCoords(frame, vw, vh);
      const ball = { x: layout.ballX - layout.ballR, y: layout.ballY - layout.ballR, w: layout.ballR * 2, h: layout.ballR * 2 };
      assert.equal(pillHitsRect(center[0], center[1], lay.w, lay.h, ball, 0), false, `inset clears the sardine ball at ${vw}x${vh}`);
      // Mid-replay the inset is fully visible: a Hunt Card it overlaps must be fully faded out
      const cardAlpha = sailfishHuntCardAlpha(1, vw, vh);
      if (pillHitsRect(center[0], center[1], lay.w, lay.h, card, 0)) {
        assert.equal(lay.replacesHuntCard, true, `inset only overlaps the Hunt Card when it replaces it at ${vw}x${vh}`);
        assert.equal(cardAlpha, 0, `Hunt Card hidden under the inset at ${vw}x${vh}`);
        replacedSomewhere = true;
      } else {
        assert.equal(cardAlpha, lay.replacesHuntCard ? 0 : 1);
      }
      assert.equal(sailfishHuntCardAlpha(0, vw, vh), 1, `Hunt Card fully visible outside the replay at ${vw}x${vh}`);
      assert.ok(lay.x >= 0 && lay.y >= 0 && lay.x + lay.w <= vw && lay.y + lay.h <= vh, `inset on screen at ${vw}x${vh}`);
      assert.ok(lay.w >= 110, `inset stays readable at ${vw}x${vh}`);
      if (vw >= 1024 && vh >= 720) assert.equal(lay.replacesHuntCard, false, `standard desktop keeps the Hunt Card at ${vw}x${vh}`);
    }
    assert.ok(replacedSomewhere, 'short-window fallback is exercised');
  });

  it('resolves spotlight world positions that project back onto the drawn actors at the live canvas size', () => {
    for (const [vw, vh] of [[1280, 800], [390, 844], [1440, 900]] as const) {
      const s = createEpisodeTripState('sailfish_invisible_sword', 'seal', { viewportWidth: 1280 });
      const ep = s.episode!;
      assert.equal(ep.kind, 'sailfish_invisible_sword');
      if (ep.kind !== 'sailfish_invisible_sword') return;
      Object.assign(ep, evaluateSailfishState(119));
      // The renderer writes the live canvas size back every frame
      ep.sceneWidthPx = vw;
      ep.sceneHeightPx = vh;
      const layout = computeSailfishActorScreenCoords(ep, vw, vh);
      const wp = resolveEpisodeFeatureWorldPos(s, 'sailfish_invisible_sword', 'sailfish_wounded_straggler');
      const sx = wp.x - s.cameraX;
      const sy = depthToScreenY(wp.depth, s.cameraDepth, s.pxPerMeter, vh);
      assert.ok(Math.abs(sx - layout.stragglerX) < 0.5, `spotlight x on the straggler at ${vw}x${vh} (Δ ${(sx - layout.stragglerX).toFixed(1)})`);
      assert.ok(Math.abs(sy - layout.stragglerY) < 0.5, `spotlight y on the straggler at ${vw}x${vh} (Δ ${(sy - layout.stragglerY).toFixed(1)})`);
    }
  });

  it('applies two-tier viewport-width zoom for leatherback hero diver (1.55 desktop / 1.15 mobile)', () => {
    const lbSpec = DIVER_SPECS.leatherback;
    const whaleSpec = DIVER_SPECS.whale;
    assert.ok(Math.abs(getViewportHeroScale(lbSpec, 1280, lbSpec.baseScale, 1) - 1.55) < 1e-6);
    assert.ok(Math.abs(getViewportHeroScale(lbSpec, 390, lbSpec.baseScale, 1) - 1.15) < 1e-6);
    assert.ok(Math.abs(getViewportHeroScale(lbSpec, 390, lbSpec.baseScale, 2) - 2.3) < 1e-6);
    assert.ok(Math.abs(getViewportHeroScale(whaleSpec, 1280, whaleSpec.baseScale, 1) - whaleSpec.baseScale) < 1e-6);
    assert.ok(Math.abs(getViewportHeroScale(whaleSpec, 390, whaleSpec.baseScale, 1) - whaleSpec.baseScale) < 1e-6);
  });
});

describe('Episode 22: Humboldt Squid — The Red Devil’s Double Life', () => {
  it('registers catalog, Atlas pin, 12 spotlights, and 4 clickable fact cards', () => {
    const meta = EPISODE_CATALOG.humboldt_squid_double_life;
    assert.equal(meta.id, 'humboldt_squid_double_life');
    assert.equal(meta.recommendedDiver, 'whale');
    assert.deepEqual(meta.chapterBoundariesSec, [32, 58, 94]);
    assert.equal(meta.location.lat, 27.3);
    assert.equal(meta.location.lon, -112.2);
    assert.equal(EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.humboldt_squid_double_life.length, 12);
    assert.ok(getEpisodeFeatureFact('humboldt_squid_double_life', 'humboldt_squid').desc.includes('250 metres'));
    assert.ok(getEpisodeFeatureFact('humboldt_squid_double_life', 'humboldt_beak').desc.includes('suckerin'));
    assert.ok(getEpisodeFeatureFact('humboldt_squid_double_life', 'humboldt_lanternfish').desc.includes('lanternfish'));
    assert.ok(getEpisodeFeatureFact('humboldt_squid_double_life', 'humboldt_sperm_whale').desc.includes('clicking'));
  });

  it('maintains C0 continuity across chapter seams and valid tentacle strike evaluation', () => {
    const s = createEpisodeTripState('humboldt_squid_double_life', 'whale', { viewportWidth: 1280 });
    const rt = createSimRuntime(1);
    let prev = s.episode!;
    assert.equal(prev.kind, 'humboldt_squid_double_life');
    let prevDepth = prev.depthM;
    let prevPitch = prev.heroPitchRad;

    for (let i = 0; i < 550; i++) {
      stepSimulation(s, 0.25, { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.5 }, rt);
      const cur = s.episode!;
      if (cur.kind !== 'humboldt_squid_double_life') break;
      assert.ok(Math.abs(cur.depthM - prevDepth) < 25, `smooth depth at ${cur.elapsed.toFixed(1)}s`);
      assert.ok(Math.abs(cur.heroPitchRad - prevPitch) < 0.45, `smooth pitch at ${cur.elapsed.toFixed(1)}s`);
      prevDepth = cur.depthM;
      prevPitch = cur.heroPitchRad;
    }

    const startStrike = evaluateTentacleStrike(0);
    const midStrike = evaluateTentacleStrike(0.4);
    const endStrike = evaluateTentacleStrike(0.8);
    assert.equal(startStrike.preyCaught, false);
    assert.equal(midStrike.tentacleExt, 1);
    assert.equal(midStrike.preyCaught, true);
    assert.ok(endStrike.beakGape > 0.2);
  });

  it('keeps all 4 X-Ray organ pills clear of HUD and Squid Card at 1280x800, 768x1024, and 390x844', () => {
    const s = createEpisodeTripState('humboldt_squid_double_life', 'whale', { viewportWidth: 1280 });
    const ep = s.episode!;
    assert.equal(ep.kind, 'humboldt_squid_double_life');
    if (ep.kind !== 'humboldt_squid_double_life') return;

    for (const [vw, vh] of [[1280, 800], [768, 1024], [390, 844]] as const) {
      const layout = computeHumboldtActorScreenCoords(ep, vw, vh);
      const cardRect = humboldtCardRect(vw, vh);
      assert.deepEqual(getEpisodeCanvasExclusions(ep, vw, vh), [cardRect]);
      const pills = layoutXrayOrganPills(
        [
          { organ: { x: layout.heartX, y: layout.heartY }, slot: { x: layout.heartX + 28, y: layout.heartY + 60 }, bw: 152, text: '3 hearts • copper blood', color: '#ff5c7c' },
          { organ: { x: layout.beakX, y: layout.beakY }, slot: { x: layout.beakX - 42, y: layout.beakY + 58 }, bw: 164, text: 'Beak • hard tip, soft base', color: '#e2f4ff' },
          { organ: { x: layout.nerveX, y: layout.nerveY }, slot: { x: layout.nerveX + 22, y: layout.nerveY - 56 }, bw: 148, text: 'Giant nerve • jet trigger', color: '#facc15' },
          { organ: { x: layout.photophoreX, y: layout.photophoreY }, slot: { x: layout.photophoreX + 48, y: layout.photophoreY - 44 }, bw: 164, text: 'Light organs • glowing skin', color: '#fda4af' },
        ],
        vw,
        vh,
        { exclusions: [cardRect] }
      );
      assert.equal(pills.length, 4, `4 pills placed at ${vw}x${vh}`);
      for (const p of pills) {
        assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, cardRect, HUD_PILL_PAD - 0.01), false, `pill "${p.text}" clears Squid Card at ${vw}x${vh}`);
      }
    }
  });

  it('P.ui2: keeps mobile Squid Card (390x844) clear of the hero X-Ray halo across Ch 1-4', () => {
    const s = createEpisodeTripState('humboldt_squid_double_life', 'whale', { viewportWidth: 390 });
    const env = { viewportWidth: 390, pxPerMeter: 4.5 };
    const rt = createSimRuntime();
    const card = humboldtCardRect(390, 844);
    assert.ok(card.h >= 122, 'mobile Squid Card must fit LANTERNFISH value cleanly');

    for (const ch of [0, 1, 2, 3] as const) {
      seekEpisodeToChapter(s, ch, env, rt);
      const ep = s.episode!;
      assert.equal(ep.kind, 'humboldt_squid_double_life');
      if (ep.kind !== 'humboldt_squid_double_life') return;
      const layout = computeHumboldtActorScreenCoords(ep, 390, 844);
      const halo = { x: layout.heroX - 86, y: layout.heroY - 86, w: 172, h: 172 };
      const overlaps =
        card.x < halo.x + halo.w &&
        card.x + card.w > halo.x &&
        card.y < halo.y + halo.h &&
        card.y + card.h > halo.y;
      assert.equal(overlaps, false, `mobile Squid Card must clear Ch ${ch + 1} hero halo`);
    }
  });
});

describe('Episode 23: Great Barrier Reef Mass Coral Spawning — The Inverted Lunar Snowstorm', () => {
  it('registers catalog, Orpheus Island Atlas pin, 12 spotlights, and 4 clickable fact cards', () => {
    const meta = EPISODE_CATALOG.coral_spawning;
    assert.equal(meta.id, 'coral_spawning');
    assert.equal(meta.recommendedDiver, 'whale');
    assert.deepEqual(meta.chapterBoundariesSec, [28, 56, 90]);
    assert.equal(meta.location.lat, -18.6);
    assert.equal(meta.location.lon, 146.5);
    assert.equal(EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.coral_spawning.length, 12);
    assert.ok(getEpisodeFeatureFact('coral_spawning', 'coral_polyp_colony').desc.includes('2,300-kilometre'));
    assert.ok(getEpisodeFeatureFact('coral_spawning', 'coral_cryptochrome').desc.includes('cryptochromes'));
    assert.ok(getEpisodeFeatureFact('coral_spawning', 'coral_egg_bundle').desc.includes('buoyant lipids'));
    assert.ok(getEpisodeFeatureFact('coral_spawning', 'coral_planula').desc.includes('coralline algae'));
  });

  it('maintains C0 continuity across chapter seams [28, 56, 90] and reaches completion', () => {
    const s = createEpisodeTripState('coral_spawning', 'whale', { viewportWidth: 1280 });
    const rt = createSimRuntime(1);
    const prev = s.episode!;
    assert.equal(prev.kind, 'coral_spawning');
    let prevDepth = prev.depthM;
    let prevSnow = prev.spawnSnow;

    for (let i = 0; i < 520; i++) {
      stepSimulation(s, 0.25, { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.5 }, rt);
      const cur = s.episode!;
      if (cur.kind !== 'coral_spawning') break;
      assert.ok(Math.abs(cur.depthM - prevDepth) < 1.5, `smooth depth at ${cur.elapsed.toFixed(1)}s`);
      assert.ok(Math.abs(cur.spawnSnow - prevSnow) < 0.2, `smooth spawnSnow at ${cur.elapsed.toFixed(1)}s`);
      prevDepth = cur.depthM;
      prevSnow = cur.spawnSnow;
      if (cur.completed) break;
    }
    assert.equal(s.episode?.completed, true);
  });

  it('keeps all X-Ray organ pills clear of HUD and Lunar & Spawn Card at 1280x800, 768x1024, and 390x844', () => {
    const s = createEpisodeTripState('coral_spawning', 'whale', { viewportWidth: 1280 });
    const ep = s.episode!;
    assert.equal(ep.kind, 'coral_spawning');
    if (ep.kind !== 'coral_spawning') return;

    for (const [vw, vh] of [[1280, 800], [768, 1024], [390, 844]] as const) {
      const layout = computeCoralSpawningActorScreenCoords(ep, vw, vh);
      const cardRect = coralSpawningCardRect(vw, vh);
      assert.deepEqual(getEpisodeCanvasExclusions(ep, vw, vh), [cardRect]);
      const pills = layoutXrayOrganPills(
        [
          { organ: { x: layout.polypX, y: layout.polypY - 2 }, slot: { x: layout.polypX - 95, y: layout.polypY - 58 }, bw: 138, text: 'Cryptochrome Sensor', color: '#38bdf8' },
          { organ: { x: layout.bundleX - 2, y: layout.bundleY - 2 }, slot: { x: layout.bundleX - 110, y: layout.bundleY - 26 }, bw: 128, text: 'Lipid Buoyancy ↑', color: '#ffd166' },
          { organ: { x: layout.bundleX + 2, y: layout.bundleY + 2 }, slot: { x: layout.bundleX + 82, y: layout.bundleY - 24 }, bw: 132, text: 'Egg–Sperm Bundle', color: '#fb7185' },
          { organ: { x: layout.polypX, y: layout.polypY + 12 }, slot: { x: layout.polypX + 90, y: layout.polypY + 26 }, bw: 112, text: 'Aragonite Cup', color: '#e2f4ff' },
        ],
        vw,
        vh,
        { exclusions: [cardRect] }
      );
      assert.equal(pills.length, 4, `4 pills placed at ${vw}x${vh}`);
      for (const p of pills) {
        assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, cardRect, HUD_PILL_PAD - 0.01), false, `pill "${p.text}" clears card at ${vw}x${vh}`);
      }
    }
  });
});

describe('Episode 21: Giant Pacific Octopus — The Hunter Who Stopped Eating', () => {
  const SEAMS = [33, 65, 103] as const;
  const MORPHS = [
    'webSpread',
    'crabCaught',
    'stomachFill',
    'eggStrings',
    'denSealed',
    'broodProgress',
    'fade',
    'thiefApproach',
    'embryoEyes',
    'siphonJet',
    'opticGlow',
    'hatch',
    'heartRate',
  ] as const;

  it('registers catalog metadata, a Puget Sound pin in the Pacific Coast cluster, 4 hedged fact cards and 12 spotlights', () => {
    const meta = EPISODE_CATALOG.octopus_long_watch;
    assert.equal(meta.id, 'octopus_long_watch');
    assert.deepEqual(meta.chapters, ['Master Forager', 'The Chandelier', 'The Long Watch', 'The Release']);
    assert.deepEqual(meta.chapterBoundariesSec, [33, 65, 103]);
    assert.equal(meta.depthLabel, 'Shallow rocky den');
    assert.doesNotMatch(meta.depthLabel, /\d/, 'no invented den depth (C24)');
    assert.equal(meta.location.name, 'Puget Sound, Washington');
    assert.equal(classifyAtlasCluster(meta.location.lat, meta.location.lon), 'california_current', 'Pacific Coast cluster (fix atlas-pacific-coast-cluster reopens Q5)');
    const glands = getEpisodeFeatureFact('octopus_long_watch', 'octopus_optic_glands').desc;
    assert.ok(glands.includes('In a small Caribbean octopus'), 'C16 hedged to the studied species');
    assert.doesNotMatch(glands, /her (optic )?gland/i, 'never "her gland" (C16)');
    assert.ok(getEpisodeFeatureFact('octopus_long_watch', 'octopus_egg_strings').desc.includes('more than four years'), 'C20 wording');
    assert.ok(getEpisodeFeatureFact('octopus_long_watch', 'octopus_mother').desc.includes('In an aquarium'), 'C5 aquarium only');
    assert.ok(getEpisodeFeatureFact('octopus_long_watch', 'octopus_hatchlings').name.includes('Paralarvae'));
    assert.equal(EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.octopus_long_watch.length, 12);
    const ep = createEpisodeTripState('octopus_long_watch', 'seal').episode!;
    assert.equal(ep.duration, OCTOPUS_DURATION_SEC);
  });

  it('narrates exactly the approved DESIGN.md §10 script', () => {
    assert.equal(NARRATION_CUES.octopus_long_watch_ch0.text, 'Night on a cold Puget Sound reef. One of the biggest octopuses on Earth is hunting. She throws her arm web over a crab, and she can drill right through a shell. She has babies only once.');
    assert.equal(NARRATION_CUES.octopus_long_watch_ch1.text, 'She squeezes into a rocky den and lays tens of thousands of eggs, each the size of a grain of rice. She braids them into strings and hangs them from the ceiling. Then she stops hunting.');
    assert.equal(NARRATION_CUES.octopus_long_watch_ch2.text, 'For five to ten months she never leaves, and never eats. She blows fresh water over her eggs and chases away hungry egg thieves. She grows thinner and paler. In octopuses, scientists found two tiny glands behind the eyes that switch on this last stage.');
    assert.equal(NARRATION_CUES.octopus_long_watch_ch3.text, 'Tonight her babies hatch and swim up toward the light. Only a few will grow up, so a mother makes many. Soon her long watch ends. Far below, one deep-sea mother guarded her eggs for more than four years.');
  });

  it('keeps every morph value C0-continuous across all chapter seams, and the den identical at the Ch 2/3 seam', () => {
    for (const seam of SEAMS) {
      // Probe ±1e-4 s: a true jump stays large, while smooth ramps crossing the seam shrink to ~0.
      const a = evaluateOctopusState(seam - 1e-4);
      const b = evaluateOctopusState(seam + 1e-4);
      for (const key of MORPHS) {
        const tol = 1e-3;
        assert.ok(Math.abs(a[key] - b[key]) < tol, `${key} C0 at seam ${seam} (${a[key]} vs ${b[key]})`);
      }
    }
    for (const [vw, vh] of [[1280, 800], [390, 844]] as const) {
      const a = computeOctopusActorScreenCoords({ ...evaluateOctopusState(64.98), scene: 'den' }, vw, vh);
      const b = computeOctopusActorScreenCoords({ ...evaluateOctopusState(65.02), scene: 'den' }, vw, vh);
      assert.ok(Math.abs(a.heroX - b.heroX) < 1e-9 && Math.abs(a.heroY - b.heroY) < 1e-9 && Math.abs(a.s - b.s) < 1e-9, `den hero C0 at ${vw}x${vh}`);
    }
  });

  it('follows the story: crab caught, stomach fills then empties, chandelier, months pass, eyes, hatching', () => {
    assert.ok(evaluateOctopusState(30).stomachFill > 0.95, 'full after the crab (Ch 1)');
    assert.ok(evaluateOctopusState(64).stomachFill < 0.01, 'empty by the end of Ch 2 (C9)');
    for (let t = 65; t <= OCTOPUS_DURATION_SEC; t += 0.5) assert.equal(evaluateOctopusState(t).stomachFill, 0, `no meals at ${t} s`);
    assert.ok(Math.abs(evaluateOctopusState(64.9).eggStrings - OCTOPUS_EGG_STRING_COUNT) < 1e-6, 'all strings hung by the end of Ch 2');
    assert.equal(evaluateOctopusState(65).broodProgress, 0);
    assert.equal(evaluateOctopusState(102.5).broodProgress, 1, 'calendar ring full by the end of Ch 3');
    assert.equal(evaluateOctopusState(85).embryoEyes, 0, 'eyes only late in the brood (C25)');
    assert.ok(evaluateOctopusState(100).embryoEyes > 0.99);
    assert.equal(evaluateOctopusState(103).hatch, 0);
    assert.ok(evaluateOctopusState(OCTOPUS_DURATION_SEC).hatch > 0.99);
    // C12: she only ever grows paler
    let prev = -1;
    for (let t = 0; t <= OCTOPUS_DURATION_SEC; t += 0.25) {
      const f = evaluateOctopusState(t).fade;
      assert.ok(f >= prev - 1e-12, `fade never reverses at ${t} s`);
      prev = f;
    }
    // Tier 3 badges are transient (< 4 s each)
    for (const key of ['pounceBadgeAlpha', 'huntingStopsBadgeAlpha', 'thiefBadgeAlpha', 'hatchBadgeAlpha'] as const) {
      let on = 0;
      for (let t = 0; t <= OCTOPUS_DURATION_SEC; t += 0.05) if (evaluateOctopusState(t)[key] > 0.03) on += 0.05;
      assert.ok(on > 1 && on < 4, `${key} shows for ${on.toFixed(2)} s`);
    }
  });

  it('fires the pounce and thief one-shots once and completes once', () => {
    const ep = createEpisodeTripState('octopus_long_watch', 'seal').episode!;
    assert.equal(ep.kind, 'octopus_long_watch');
    let pounces = 0;
    let thieves = 0;
    let chapters = 0;
    while (!ep.completed) {
      const r = stepOctopusLongWatchEpisode(ep, 0.25);
      if (r.pounceFired) pounces++;
      if (r.thiefChasedFired) thieves++;
      if (r.chapterChanged) chapters++;
    }
    assert.equal(pounces, 1);
    assert.equal(thieves, 1);
    assert.equal(chapters, 3);
  });

  it('shows "Shallow den" instead of metres on the Mission HUD (C24)', () => {
    const ep = createEpisodeTripState('octopus_long_watch', 'seal').episode!;
    const tel = getEpisodeTelemetry(ep);
    assert.equal(tel.depthText, OCTOPUS_HUD_DEPTH_TEXT);
    assert.equal(tel.depthText, 'Shallow den');
    assert.equal(tel.pressureText, '—');
    assert.equal(tel.tempText, '~10°C');
    assert.equal(tel.showEnvStrip, true);
    // Other episodes keep numeric telemetry
    assert.equal(getEpisodeTelemetry(createEpisodeTripState('sailfish_invisible_sword', 'seal').episode!).depthText, undefined);
  });

  it('keeps the den, hero and Brood Card inside the live-HUD band at desktop, tablet and phone sizes', () => {
    for (const [vw, vh] of [[1280, 800], [768, 1024], [390, 844]] as const) {
      const card = octopusBroodCardRect(vw, vh);
      assert.ok(card.x + card.w <= vw - 10 && card.y >= 104, `card on screen below the top chrome at ${vw}x${vh}`);
      const bottomInset = vw > 640 ? 146 : 100; // the scene's thin strip of seabed, as high as the Story Panel
      assert.ok(card.y + card.h <= vh - bottomInset, `card above the Story card at ${vw}x${vh}`);
      for (const t of [5, 40, 80, 120]) {
        const k = evaluateOctopusState(t);
        const lay = computeOctopusActorScreenCoords(k, vw, vh);
        assert.ok(lay.heroX > 0 && lay.heroX < vw && lay.heroY > 104 && lay.heroY < vh - bottomInset, `hero in band at ${t} s ${vw}x${vh}`);
        if (k.scene === 'den') {
          assert.ok(lay.denCy - lay.denRy >= 104 && lay.denCy + lay.denRy <= vh - bottomInset, `den between chrome and Story card at ${vw}x${vh}`);
          assert.ok(lay.denCx + lay.denRx <= card.x - 8, `den left of the Brood Card at ${vw}x${vh}`);
        }
      }
    }
  });

  it('clamps every chapter\'s X-Ray pills clear of octopusBroodCardRect on desktop, tablet and phone', () => {
    const texts = [
      ['Stomach • filling', 'Beak • shell driller', 'Brain', '3 hearts • blue blood'],
      ['Stomach • emptying', 'Optic glands', 'Siphon • fresh water'],
      ['Stomach • empty', 'Optic glands', 'Arm nerves • cleaning'],
      ['Optic glands', 'Stomach • empty'],
    ];
    const times = [20, 50, 90, 120];
    for (const [vw, vh] of [[1280, 800], [768, 1024], [390, 844]] as const) {
      const card = octopusBroodCardRect(vw, vh);
      times.forEach((t, ch) => {
        const lay = computeOctopusActorScreenCoords(evaluateOctopusState(t), vw, vh);
        const organ = { x: lay.opticX, y: lay.opticY };
        const pills = layoutXrayOrganPills(
          texts[ch]!.map((text, i) => ({
            organ,
            slot: { x: organ.x + (i % 2 ? 110 : -110), y: organ.y - 40 + i * 30 },
            bw: text.length * 6 + 12,
            text,
            color: '#fbbf24',
          })),
          vw,
          vh,
          { exclusions: [card] }
        );
        assert.equal(pills.length, texts[ch]!.length, `all pills placed in Ch ${ch + 1} at ${vw}x${vh}`);
        for (const p of pills) {
          assert.ok(p.text.length <= 32);
          assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, card, HUD_PILL_PAD - 0.01), false, `"${p.text}" clears the Brood Card at ${vw}x${vh}`);
        }
      });
    }
  });

  it('resolves all 12 spotlights to finite on-screen anchors in their own chapter', () => {
    const cues: Record<string, number> = {
      octopus_web_pounce: 11, octopus_shell_drill: 19.5, octopus_midden: 26,
      octopus_den_squeeze: 35, octopus_egg_strings: 46, octopus_hunting_stops: 57,
      octopus_siphon_jets: 68, octopus_egg_thief: 79, octopus_embryo_eyes: 92,
      octopus_hatchling_rise: 107.5, octopus_moon_light: 116, octopus_last_watch: 124,
    };
    for (const key of EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.octopus_long_watch) {
      const s = createEpisodeTripState('octopus_long_watch', 'seal', { viewportWidth: 1280 });
      const ep = s.episode!;
      assert.equal(ep.kind, 'octopus_long_watch');
      stepOctopusLongWatchEpisode(ep, cues[key]!);
      const pos = resolveEpisodeFeatureWorldPos(s, 'octopus_long_watch', key);
      assert.equal(pos.visible, true, key);
      assert.ok(Number.isFinite(pos.x) && Number.isFinite(pos.depth), key);
      const sx = pos.x - s.cameraX;
      assert.ok(sx > 0 && sx < ep.sceneWidthPx, `${key} on screen horizontally (${sx.toFixed(0)})`);
    }
  });
});

describe('Episode 10: Giant Larvacean — The 1-Meter Mucus Palace', () => {
  const SEAMS = [33, 68, 96] as const;
  const MORPHS = [
    'depthM',
    'houseZoom',
    'flow',
    'clog',
    'stomachFill',
    'exit',
    'bud',
    'collapse',
    'fall',
    'darkness',
    'diverPass',
    'floorRise',
    'cucumberApproach',
    'palaceBadgeAlpha',
    'pumpBadgeAlpha',
    'wriggleBadgeAlpha',
    'timeLapseAlpha',
  ] as const;
  const VIEWPORTS = [[1280, 800], [768, 1024], [390, 844]] as const;

  it('registers catalog metadata, an Outer Monterey Bay pin in the Pacific Coast cluster, 3 fact cards and 12 spotlights', () => {
    const meta = EPISODE_CATALOG.larvacean_mucus_palace;
    assert.equal(meta.id, 'larvacean_mucus_palace');
    assert.deepEqual(meta.chapters, ['Palace in the Blue', 'The Pump', 'Clog & Getaway', 'Sinking Carbon Elevator']);
    assert.deepEqual(meta.chapterBoundariesSec, [...SEAMS]);
    assert.equal(meta.location.name, 'Outer Monterey Bay (MBARI midwater site)');
    assert.equal(classifyAtlasCluster(meta.location.lat, meta.location.lon), 'california_current');
    // C11 cut: no escape door anywhere on screen
    for (const key of ['larvacean_hero', 'larvacean_house', 'larvacean_sinker'] as const) {
      const fact = getEpisodeFeatureFact('larvacean_mucus_palace', key);
      assert.ok(fact.desc.length > 40, key);
      assert.doesNotMatch(fact.desc, /escape (door|hatch)/i, `${key}: C11 cut`);
    }
    assert.ok(getEpisodeFeatureFact('larvacean_mucus_palace', 'larvacean_sinker').desc.includes('may carry up to a third'), 'C14 hedged');
    assert.equal(EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.larvacean_mucus_palace.length, 12);
    const ep = createEpisodeTripState('larvacean_mucus_palace', 'whale').episode!;
    assert.equal(ep.duration, LARVACEAN_DURATION_SEC);
  });

  it('narrates exactly the approved DESIGN.md §10 script', () => {
    assert.equal(NARRATION_CUES.larvacean_mucus_palace_ch0.text, 'A hundred metres down, the light turns blue. This see-through palace is a house made of mucus, and it can grow more than a metre across. Its builder, a giant larvacean, is about the size of your finger.');
    assert.equal(NARRATION_CUES.larvacean_mucus_palace_ch1.text, 'Its tail is a pump. Coarse screens keep big bits out; a finer inner filter sieves out tiny specks of food. A big one was measured filtering about seventy-six litres an hour, more than any other plankton filter-feeder on record.');
    assert.equal(NARRATION_CUES.larvacean_mucus_palace_ch2.text, 'But the filters clog. Scientists think each house lasts about a day. So it wriggles out and swims free. It already wears the start of a new house, and builds again.');
    assert.equal(NARRATION_CUES.larvacean_mucus_palace_ch3.text, 'The empty house collapses. It can sink about eight hundred metres a day. Many animals, in midwater and on the seafloor, feed on it. In this bay, falling houses may carry up to a third of the food reaching the deep floor.');
  });

  it('keeps every morph value C0-continuous across all chapter seams', () => {
    for (const seam of SEAMS) {
      const a = evaluateLarvaceanState(seam - 1e-4);
      const b = evaluateLarvaceanState(seam + 1e-4);
      for (const key of MORPHS) {
        assert.ok(Math.abs(a[key] - b[key]) < 1e-3, `${key} C0 at seam ${seam} (${a[key]} vs ${b[key]})`);
      }
      for (const [vw, vh] of VIEWPORTS) {
        const la = computeLarvaceanActorScreenCoords(a, vw, vh);
        const lb = computeLarvaceanActorScreenCoords(b, vw, vh);
        for (const k of ['houseCx', 'houseCy', 'houseRx', 'heroX', 'heroY', 'sinkerY', 'floorY', 'diverY', 'cucumberX'] as const) {
          assert.ok(Math.abs(la[k] - lb[k]) < 0.05, `${k} C0 at seam ${seam} ${vw}x${vh} (${la[k]} vs ${lb[k]})`);
        }
      }
    }
  });

  it('follows the story: pump on, stomach fills, screens clog, it swims out, the house collapses and sinks to the floor', () => {
    assert.ok(evaluateLarvaceanState(50).flow > 0.9, 'pump running in Ch 2');
    assert.ok(evaluateLarvaceanState(66).stomachFill > 0.95, 'full of specks by the end of Ch 2');
    assert.equal(evaluateLarvaceanState(68).clog, 0);
    assert.ok(evaluateLarvaceanState(90).clog > 0.99, 'clogged before the getaway completes');
    assert.equal(evaluateLarvaceanState(80).exit, 0);
    assert.ok(evaluateLarvaceanState(95.9).exit > 0.99, 'hero out of the house before the Ch 3 → 4 seam');
    assert.ok(evaluateLarvaceanState(88).bud > 0.99, 'wears the start of a new house as it leaves (C12)');
    assert.equal(evaluateLarvaceanState(93).collapse, 0, 'the house only starts to slump once the hero has left');
    assert.ok(evaluateLarvaceanState(101).collapse > 0.99);
    assert.equal(evaluateLarvaceanState(30).depthM, 100, 'hero at ~100 m (C17)');
    const floorM = evaluateLarvaceanState(LARVACEAN_DURATION_SEC).depthM;
    assert.ok(floorM > 1000 && floorM < 1010, `sinker reaches the canyon floor, just inside the Midnight Zone (${floorM})`);
    assert.equal(getZoneForDepth(floorM).id, 'midnight', 'zone pill reads Midnight on the floor (1,000+ m)');
    let prev = -1;
    for (let t = 0; t <= LARVACEAN_DURATION_SEC; t += 0.25) {
      const d = evaluateLarvaceanState(t).depthM;
      assert.ok(d >= prev - 1e-9, `the sinker never rises (${t} s)`);
      prev = d;
    }
    for (const key of ['palaceBadgeAlpha', 'pumpBadgeAlpha', 'wriggleBadgeAlpha'] as const) {
      let on = 0;
      for (let t = 0; t <= LARVACEAN_DURATION_SEC; t += 0.05) if (evaluateLarvaceanState(t)[key] > 0.03) on += 0.05;
      assert.ok(on > 1 && on < 4, `${key} shows for ${on.toFixed(2)} s`);
    }
    assert.ok(evaluateLarvaceanState(110).timeLapseAlpha > 0.99, 'Ch 4 is labelled as a time-lapse');
    assert.equal(evaluateLarvaceanState(90).timeLapseAlpha, 0);
  });

  it('fires the getaway one-shot once at the right moment and completes once', () => {
    const ep = createEpisodeTripState('larvacean_mucus_palace', 'whale').episode!;
    assert.equal(ep.kind, 'larvacean_mucus_palace');
    let getaways = 0;
    let chapters = 0;
    let firedAt = -1;
    while (!ep.completed) {
      const r = stepLarvaceanEpisode(ep, 0.25);
      if (r.getawayFired) {
        getaways++;
        firedAt = ep.elapsed;
      }
      if (r.chapterChanged) chapters++;
    }
    assert.equal(getaways, 1);
    assert.ok(firedAt >= LARVACEAN_GETAWAY_SEC && firedAt < LARVACEAN_GETAWAY_SEC + 0.5);
    assert.equal(chapters, 3);
    assert.equal(stepLarvaceanEpisode(ep, 1).getawayFired, false);
  });

  it('keeps the house, hero and card inside the live-HUD band at desktop, tablet and phone sizes', () => {
    for (const [vw, vh] of VIEWPORTS) {
      const card = larvaceanCardRect(vw, vh);
      assert.ok(card.x >= 0 && card.x + card.w <= vw - 10 && card.y >= 104, `card on screen below the top chrome at ${vw}x${vh}`);
      const bottomInset = vw > 768 ? 190 : 380;
      assert.ok(card.y + card.h <= vh - bottomInset, `card above the Story card at ${vw}x${vh}`);
      for (const t of [5, 30, 50, 75]) {
        const lay = computeLarvaceanActorScreenCoords(evaluateLarvaceanState(t), vw, vh);
        assert.ok(lay.houseCy - lay.houseRy >= 104 - 1e-9 && lay.houseCy + lay.houseRy <= vh - bottomInset + 1e-9, `house in band at ${t} s ${vw}x${vh}`);
        assert.ok(lay.heroX > 0 && lay.heroX < card.x, `hero left of the card at ${t} s ${vw}x${vh}`);
        assert.ok(lay.houseRx / lay.heroL > 2.5, `house many times the hero's length (C3) at ${vw}x${vh}`);
      }
    }
  });

  it('clamps every chapter\'s X-Ray pills clear of larvaceanCardRect on desktop, tablet and phone', () => {
    const texts = [
      ['Notochord • early backbone', 'Heart', 'Stomach • full of specks', 'House-making skin', 'Inner filter • fine sieve'],
      ['Notochord • early backbone', 'Heart', 'Stomach • full of specks', 'House-making skin', 'Inner filter • fine sieve'],
      ['Notochord • early backbone', 'Heart', 'Stomach • full of specks', 'House-making skin'],
      ['Sinker • food for the deep'],
    ];
    const times = [20, 50, 80, 115];
    for (const [vw, vh] of VIEWPORTS) {
      const card = larvaceanCardRect(vw, vh);
      times.forEach((t, ch) => {
        const lay = computeLarvaceanActorScreenCoords(evaluateLarvaceanState(t), vw, vh);
        const organ = ch === 3 ? { x: lay.sinkerX + lay.sinkerRx, y: lay.sinkerY } : { x: lay.heroX, y: lay.heroY };
        const pills = layoutXrayOrganPills(
          texts[ch]!.map((text, i) => ({
            organ,
            slot: { x: organ.x + (i % 2 ? 90 : -90), y: organ.y - 50 + i * 28 },
            bw: text.length * 6 + 12,
            text,
            color: '#67e8f9',
          })),
          vw,
          vh,
          { exclusions: [card] }
        );
        assert.equal(pills.length, texts[ch]!.length, `all pills placed in Ch ${ch + 1} at ${vw}x${vh}`);
        for (const p of pills) {
          assert.ok(p.text.length <= 32);
          assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, card, HUD_PILL_PAD - 0.01), false, `"${p.text}" clears the card at ${vw}x${vh}`);
        }
      });
    }
  });

  it('shows 100 m / 11 atm / ~9 °C in Ch 1–3 and only 1,000+ m / 100+ atm once landed (C13, C19)', () => {
    const ep = createEpisodeTripState('larvacean_mucus_palace', 'whale').episode!;
    assert.equal(ep.kind, 'larvacean_mucus_palace');
    for (const t of [10, 50, 80, 95]) {
      stepLarvaceanEpisode(ep, t - ep.elapsed);
      const tel = getEpisodeTelemetry(ep);
      assert.equal(tel.depthM, 100, `t=${t}`);
      assert.equal(tel.depthText, undefined, `t=${t}`);
      assert.equal(larvaceanOnFloor(ep), false, `t=${t}`);
    }
    stepLarvaceanEpisode(ep, LARVACEAN_DURATION_SEC - ep.elapsed);
    const end = getEpisodeTelemetry(ep);
    assert.equal(larvaceanOnFloor(ep), true);
    assert.equal(end.depthText, '1,000+ m');
    assert.equal(end.pressureText, '100+ atm');
  });

  it('keeps the flow phase moving forward and the marine-snow drift continuous through the fall', () => {
    let prev = -Infinity;
    for (let t = 0; t <= 400; t += 0.05) {
      const ph = larvaceanFlowPhase(t);
      assert.ok(ph >= prev, `phase never runs backwards (t=${t.toFixed(2)})`);
      prev = ph;
    }
    for (const front of [false, true]) {
      for (const time of [0, 99, 124, 300]) {
        for (const f of [0, 0.5, 1]) {
          const jump = Math.abs(larvaceanSnowDrift(time, f + 1e-4, 800, front) - larvaceanSnowDrift(time, f, 800, front));
          assert.ok(jump < 1, `no snow teleport at fall=${f}, time=${time}`);
        }
      }
      // A frame step in story time moves the snow by under ~10 px even mid-fall.
      const ep = createEpisodeTripState('larvacean_mucus_palace', 'whale').episode!;
      assert.equal(ep.kind, 'larvacean_mucus_palace');
      stepLarvaceanEpisode(ep, 110);
      const a = larvaceanSnowDrift(110, ep.fall, 800, front);
      stepLarvaceanEpisode(ep, 1 / 60);
      const b = larvaceanSnowDrift(110 + 1 / 60, ep.fall, 800, front);
      assert.ok(Math.abs(b - a) < 10, `per-frame drift ${Math.abs(b - a).toFixed(2)} px`);
    }
  });

  it('picks the house in Ch 2 and the sinker in Ch 4 on the house wall', () => {
    for (const [t, want] of [[50, 'larvacean_house'], [120, 'larvacean_sinker']] as const) {
      const s = createEpisodeTripState('larvacean_mucus_palace', 'whale', { viewportWidth: 1280 });
      const ep = s.episode!;
      assert.equal(ep.kind, 'larvacean_mucus_palace');
      stepLarvaceanEpisode(ep, t);
      const L = computeLarvaceanActorScreenCoords(ep, 1280, 800);
      // Probe the house wall, clear of the hero at its centre (the hero wins there in Ch 1–3).
      const px = L.sinkerX + L.houseRx * 0.75;
      assert.ok(Math.hypot((px - L.heroX) / Math.max(18, L.heroL * 0.5), 0) > 1, 'probe is off the hero');
      const hit = hitTestScene(s, px, L.sinkerY, 1280, 800);
      assert.equal(hit?.kind, 'episode_feature', `t=${t}`);
      assert.equal(hit?.kind === 'episode_feature' ? hit.featureId : null, want, `t=${t}`);
    }
  });

  it('resolves all 12 spotlights to finite on-screen anchors in their own chapter', () => {
    const cues: Record<string, number> = {
      larvacean_outer_house: 2.5, larvacean_architect: 12, larvacean_inner_filter: 22,
      larvacean_tail_pump: 38, larvacean_coarse_screens: 48, larvacean_food_stream: 58,
      larvacean_clogged_screen: 74, larvacean_new_house: 80, larvacean_getaway: 86.5,
      larvacean_sinker_fall: 101, larvacean_midwater_diner: 109, larvacean_seafloor_diner: 126.5,
    };
    for (const key of EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.larvacean_mucus_palace) {
      const s = createEpisodeTripState('larvacean_mucus_palace', 'whale', { viewportWidth: 1280 });
      const ep = s.episode!;
      assert.equal(ep.kind, 'larvacean_mucus_palace');
      stepLarvaceanEpisode(ep, cues[key]!);
      const pos = resolveEpisodeFeatureWorldPos(s, 'larvacean_mucus_palace', key);
      assert.equal(pos.visible, true, key);
      assert.ok(Number.isFinite(pos.x) && Number.isFinite(pos.depth), key);
      const sx = pos.x - s.cameraX;
      assert.ok(sx > 0 && sx < ep.sceneWidthPx, `${key} on screen horizontally (${sx.toFixed(0)})`);
    }
  });
});

describe('Episode 24: Bottlenose Dolphin — The Mud-Ring Net', () => {
  it('registers catalog, Florida Bay Atlas pin, 12 spotlights, and 4 clickable fact cards', () => {
    const meta = EPISODE_CATALOG.dolphin_mud_ring;
    assert.equal(meta.id, 'dolphin_mud_ring');
    assert.equal(meta.recommendedDiver, 'whale');
    assert.equal(meta.surfaceZoneName, 'Coastal Shallows');
    assert.deepEqual(meta.chapterBoundariesSec, [40, 80, 118]);
    assert.equal(meta.location.lat, 25.0);
    assert.equal(meta.location.lon, -80.7);
    assert.equal(EPISODE_SPOTLIGHT_KEYS_BY_EPISODE.dolphin_mud_ring.length, 12);
    assert.ok(getEpisodeFeatureFact('dolphin_mud_ring', 'dolphin_ring_maker').desc.includes('3 to 14 meters'));
    assert.ok(getEpisodeFeatureFact('dolphin_mud_ring', 'dolphin_catcher').desc.includes('open mouths'));
    assert.ok(getEpisodeFeatureFact('dolphin_mud_ring', 'dolphin_leaping_mullet').desc.includes('leaping'));
    assert.ok(getEpisodeFeatureFact('dolphin_mud_ring', 'dolphin_mud_curtain').desc.includes('carbonate mud'));
  });

  it('evaluates airborne mullet leap & mid-air catcher jaw snap via shared evaluateDolphinSnap', () => {
    const s0 = evaluateDolphinSnap(0);
    const sMid = evaluateDolphinSnap(0.5);
    const sEnd = evaluateDolphinSnap(1);
    assert.equal(s0.caught, false);
    assert.ok(sMid.mulletArcY > 0.85, 'mullet arcs high above waterline at mid-leap');
    assert.ok(sMid.jawOpen > 0.7, 'catcher jaws open wide before snap');
    assert.equal(sEnd.caught, true);
    assert.ok(sEnd.jawOpen < 0.15, 'catcher jaws snap shut on interception');
    assert.equal(sEnd.catcherSurge, 0, 'catcher returns to waterline instead of hovering at u = 1');
    const coords = computeDolphinMudRingActorScreenCoords(
      createEpisodeTripState('dolphin_mud_ring', 'whale', { viewportWidth: 1280 }).episode! as import('../ts/types.js').DolphinMudRingState,
      1280,
      800
    );
    const water = coords.seafloorY - coords.waterlineY;
    assert.ok(water > 110 && water <= 800 * 0.24, 'water is tall enough for the pod, but still a shallow strip');
    assert.ok(800 - coords.seafloorY <= 800 * 0.2, 'no more than a fifth of the screen is sand');
  });

  it('maintains C0 continuity across chapter seams [40, 80, 118] and reaches completion', () => {
    const s = createEpisodeTripState('dolphin_mud_ring', 'whale', { viewportWidth: 1280 });
    const rt = createSimRuntime(1);
    const prev = s.episode!;
    assert.equal(prev.kind, 'dolphin_mud_ring');
    let prevDepth = prev.depthM;
    let prevSilt = prev.siltWall;
    let prevCoords = computeDolphinMudRingActorScreenCoords(prev, 1280, 800);

    for (let i = 0; i < 660; i++) {
      stepSimulation(s, 0.25, { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.5 }, rt);
      const cur = s.episode!;
      if (cur.kind !== 'dolphin_mud_ring') break;
      const coords = computeDolphinMudRingActorScreenCoords(cur, 1280, 800);
      assert.ok(Math.abs(cur.depthM - prevDepth) < 0.25, `smooth depth at ${cur.elapsed.toFixed(1)}s`);
      assert.ok(Math.abs(cur.siltWall - prevSilt) < 0.25, `smooth siltWall at ${cur.elapsed.toFixed(1)}s`);
      assert.ok(Math.abs(coords.heroX - prevCoords.heroX) <= 12, `C0 heroX at ${cur.elapsed.toFixed(2)}s`);
      assert.ok(Math.abs(coords.heroY - prevCoords.heroY) <= 12, `C0 heroY at ${cur.elapsed.toFixed(2)}s`);
      // Skip 1.0x real-speed 0.35 s leap window for catcherY/mulletX/Y speed, verify seams separately below
      if (cur.ch3Beat !== 'real_speed') {
        assert.ok(Math.abs(coords.catcherY - prevCoords.catcherY) <= 28 * coords.k, `C0 catcherY at ${cur.elapsed.toFixed(2)}s`);
        assert.ok(Math.abs(coords.mulletX - prevCoords.mulletX) <= 28 * coords.k, `C0 mulletX at ${cur.elapsed.toFixed(2)}s`);
        assert.ok(Math.abs(coords.mulletY - prevCoords.mulletY) <= 42 * coords.k, `C0 mulletY at ${cur.elapsed.toFixed(2)}s`);
      }
      prevDepth = cur.depthM;
      prevSilt = cur.siltWall;
      prevCoords = coords;
      if (cur.completed) break;
    }
    assert.equal(s.episode?.completed, true);

    // Tight seam check at every chapter & replay boundary
    for (const seam of [40, 80, 82, 86.5, 89.5, 113.5, 118]) {
      const eps = seam === 82 ? 0.002 : 0.02;
      const sBefore = createEpisodeTripState('dolphin_mud_ring', 'whale', { viewportWidth: 1280 });
      const rtB = createSimRuntime(1);
      stepSimulation(sBefore, seam - eps, { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.5 }, rtB);
      const sAfter = createEpisodeTripState('dolphin_mud_ring', 'whale', { viewportWidth: 1280 });
      const rtA = createSimRuntime(1);
      stepSimulation(sAfter, seam + eps, { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.5 }, rtA);
      const cB = computeDolphinMudRingActorScreenCoords(sBefore.episode! as any, 1280, 800);
      const cA = computeDolphinMudRingActorScreenCoords(sAfter.episode! as any, 1280, 800);
      assert.ok(Math.abs(cA.catcherY - cB.catcherY) <= 10, `seam ${seam}s catcherY C0`);
      assert.ok(Math.abs(cA.mulletX - cB.mulletX) <= 12, `seam ${seam}s mulletX C0`);
      assert.ok(Math.abs(cA.mulletY - cB.mulletY) <= 12, `seam ${seam}s mulletY C0`);
    }
  });

  it('keeps all X-Ray organ pills clear of HUD and MUD-RING HUNT card at 1280x800, 768x1024, and 390x844', () => {
    const s = createEpisodeTripState('dolphin_mud_ring', 'whale', { viewportWidth: 1280 });
    const ep = s.episode!;
    assert.equal(ep.kind, 'dolphin_mud_ring');
    if (ep.kind !== 'dolphin_mud_ring') return;

    for (const [vw, vh] of [[1280, 800], [768, 1024], [390, 844]] as const) {
      const layout = computeDolphinMudRingActorScreenCoords(ep, vw, vh);
      const cardRect = dolphinHuntCardRect(vw, vh);
      assert.deepEqual(getEpisodeCanvasExclusions(ep, vw, vh), [cardRect]);
      const pills = layoutXrayOrganPills(
        [
          { organ: { x: layout.heroX + 35, y: layout.heroY - 5 }, slot: { x: layout.heroX + 105, y: layout.heroY - 39 }, bw: 122, text: 'Melon • sound lens', color: '#fbbf24' },
          { organ: { x: layout.heroX + 38, y: layout.heroY + 4 }, slot: { x: layout.heroX + 108, y: layout.heroY + 34 }, bw: 126, text: 'Pan Bone + Jaw Fats', color: '#38bdf8' },
          { organ: { x: layout.heroX + 26, y: layout.heroY - 12 }, slot: { x: layout.heroX - 44, y: layout.heroY - 54 }, bw: 126, text: 'Blowhole Nasal Plug', color: '#a78bfa' },
          { organ: { x: layout.heroX + 10, y: layout.heroY + 4 }, slot: { x: layout.heroX - 60, y: layout.heroY + 38 }, bw: 96, text: 'Heart • steady', color: '#ff3b5c' },
          { organ: { x: layout.heroX + 3, y: layout.heroY - 2 }, slot: { x: layout.heroX - 67, y: layout.heroY - 14 }, bw: 128, text: 'Lungs • rapid breath', color: '#ff9ab6' },
        ],
        vw,
        vh,
        { exclusions: [cardRect] }
      );
      assert.equal(pills.length, 5, `5 pills placed at ${vw}x${vh}`);
      for (const p of pills) {
        assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, cardRect, HUD_PILL_PAD), false, `pill "${p.text}" clears MUD-RING HUNT card at ${vw}x${vh}`);
      }
    }
  });
});
