import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createEpisodeTripState, createSimRuntime, stepSimulation } from '../ts/simEngine.js';
import { computeCoralSpawningActorScreenCoords } from '../ts/episodes/coralSpawning.js';
import { computeDolphinMudRingActorScreenCoords } from '../ts/episodes/dolphinMudRing.js';
import { computeSailfishActorScreenCoords, evaluateSailfishState, sailfishHuntCardRect, sailfishTopViewLayout } from '../ts/episodes/sailfishInvisibleSword.js';
import { EPISODE_SPOTLIGHT_BEATS } from '../ts/sim/episodeSpotlights.js';
import { drawCoralSpawningEpisode } from '../ts/render/episodes/deepTinyLife/coralSpawning.js';
import { drawDolphinMudRingEpisode } from '../ts/render/episodes/cetaceanPack/dolphinMudRing.js';
import { drawCuttlefishHypnosisEpisode } from '../ts/render/episodes/sensoryReef/cuttlefishHypnosis.js';
import { drawElectricRayBatteryEpisode } from '../ts/render/episodes/sensoryReef/electricRayBattery.js';
import { drawMantaRicochetEpisode } from '../ts/render/episodes/sensoryReef/mantaRicochet.js';
import type { EpisodeRenderContext } from '../ts/render/episodesShared.js';
import { mantaTelemetryCardRect } from '../ts/render/mantaPanels.js';
import { computeOctopusActorScreenCoords } from '../ts/episodes/octopusLongWatch.js';
import { aerialScaleBarY, cuttlefishStageLift, pillHitsRect, placeSpotlightBadge, type HudLayout, type HudRect } from '../ts/render/hudLayout.js';
import { hasSideCard, shownCanvasExclusions, sideCardRect } from '../ts/render/sideCards.js';
import type {
  CoralSpawningState, CuttlefishHypnosisState, DolphinMudRingState, ElectricRayBatteryState, MantaRicochetState,
  OctopusLongWatchState, RareEpisodeId,
} from '../ts/types.js';
import { repoRoot } from './helpers/repo.js';

/** Upright, small upright, two sideways phones, tablet, desktop, large desktop. */
const SCREENS = [[390, 844], [360, 640], [844, 390], [568, 320], [768, 1024], [1280, 800], [1900, 1010]] as const;

function story<T>(id: RareEpisodeId, w: number): T {
  return createEpisodeTripState(id, 'whale', { viewportWidth: w }).episode as T;
}

describe('Room for the story: thin seabeds and scenes that stay in view', () => {
  it('Dolphin: at most a fifth of the screen is sand, and the pod and its leap stay on screen', () => {
    for (const [w, h] of SCREENS) {
      const ep = story<DolphinMudRingState>('dolphin_mud_ring', w);
      const at = `${w}x${h}`;
      const c = computeDolphinMudRingActorScreenCoords(ep, w, h);
      assert.ok((h - c.seafloorY) / h <= 0.2, `${at}: sand ${(h - c.seafloorY) / h}`);
      assert.ok(c.k >= 1 && c.k <= 1.9, `${at}: size ${c.k}`);
      assert.ok(c.waterlineY - (c.mob ? 56 : 86) * c.k > 20, `${at}: the leap stays on screen`);
      assert.ok(c.heroY < c.seafloorY && c.heroY > c.waterlineY, `${at}: the ring-maker swims in the water`);
    }
  });

  it('Octopus: at most a fifth of the screen is seabed, and the animal is in view in every chapter', () => {
    for (const [w, h] of SCREENS) {
      for (const scene of ['reef', 'den', 'column'] as const) {
        const ep = { ...story<OctopusLongWatchState>('octopus_long_watch', w), scene } as OctopusLongWatchState;
        const c = computeOctopusActorScreenCoords(ep, w, h);
        const at = `${w}x${h} ${scene}`;
        if (scene === 'reef') assert.ok((h - c.floorY) / h <= 0.24, `${at}: seabed ${(h - c.floorY) / h}`);
        assert.ok(c.heroY - c.s > 20 && c.heroY + c.s < h, `${at}: the octopus is in view`);
      }
    }
  });

  it('Cuttlefish: the crab line keeps clear of the bottom edge and only a thin seabed is left', () => {
    for (const [w, h] of SCREENS) {
      const below = h * (1 - 0.785) + cuttlefishStageLift(w, h);
      assert.ok(cuttlefishStageLift(w, h) <= 0, `${w}x${h}: never moved up`);
      assert.ok(below >= 41 && below / h <= 0.22, `${w}x${h}: ${below} px below the crab`);
    }
  });

  it('Coral on upright phones: the water surface starts below the small side card', () => {
    for (const [w, h] of [[390, 844], [360, 640], [360, 740]] as const) {
      const ep = story<CoralSpawningState>('coral_spawning', w);
      const card = sideCardRect(ep as never, w, h);
      const c = computeCoralSpawningActorScreenCoords(ep, w, h);
      assert.ok(c.waterlineY >= card.y + card.h + 8, `${w}x${h}: surface ${c.waterlineY}, card ends ${card.y + card.h}`);
      assert.ok(c.colonyY < h - 130, `${w}x${h}: the reef stays above the Story Panel`);
    }
  });

  it('Coral: stays under water on sideways phones, sits lower on upright phones and tablets, and leaves desktop unchanged', () => {
    for (const [w, h] of [[861, 384], [844, 390], [667, 375], [568, 320]] as const) {
      const ep = story<CoralSpawningState>('coral_spawning', w);
      const c = computeCoralSpawningActorScreenCoords(ep, w, h);
      const tallestTipY = c.colonyY - Math.round(c.colonyRy * 0.86);
      assert.ok(tallestTipY > c.waterlineY + 8, `${w}x${h}: coral tip ${tallestTipY} must be below waterline ${c.waterlineY}`);
    }
    const phone412 = computeCoralSpawningActorScreenCoords(story<CoralSpawningState>('coral_spawning', 412), 412, 915);
    assert.ok(phone412.colonyY > 680, `412x915: colonyY ${phone412.colonyY} should be lower than old 680`);
    assert.ok(phone412.colonyY < 915 - 130, `412x915: colonyY ${phone412.colonyY} should stay above Story Panel`);
    const tablet768 = computeCoralSpawningActorScreenCoords(story<CoralSpawningState>('coral_spawning', 768), 768, 1024);
    assert.ok(tablet768.colonyY > 600, `768x1024: colonyY ${tablet768.colonyY} should be lower than old 600`);
    assert.ok(tablet768.colonyY < 1024 - 162, `768x1024: colonyY ${tablet768.colonyY} should stay above Story Panel`);
    const desktop = computeCoralSpawningActorScreenCoords(story<CoralSpawningState>('coral_spawning', 1280), 1280, 800);
    assert.deepEqual([desktop.waterlineY, desktop.colonyY, desktop.colonyRy], [175, 566, 92], '1280x800 unchanged');
    const landscapeTablet = computeCoralSpawningActorScreenCoords(story<CoralSpawningState>('coral_spawning', 1024), 1024, 768);
    assert.deepEqual([landscapeTablet.waterlineY, landscapeTablet.colonyY, landscapeTablet.colonyRy], [170, 534, 92], '1024x768 unchanged');
  });

  it('Coral side card: no two lines overlap on sideways phones', () => {
    const page = globalThis as { document?: unknown; window?: unknown; Path2D?: unknown };
    const before = [page.document, page.window, page.Path2D];
    const drawnTexts: { text: string; y: number; fontPx: number }[] = [];
    let currentFont = '700 10px Nunito, sans-serif';
    const ctx: Record<string, unknown> = new Proxy({} as Record<string, unknown>, {
      get: (own, key) =>
        key === 'measureText' ? (t: string) => ({ width: t.length * 6 })
        : key === 'fillText' ? (t: string, _x: number, y: number) => {
          const m = /([\d.]+)px/.exec(currentFont);
          drawnTexts.push({ text: t, y, fontPx: m ? Number(m[1]) : 10 });
        }
        : key === 'globalAlpha' ? 1
        : /^create\w+Gradient$/.test(String(key)) ? () => ({ addColorStop: () => {} })
        : key === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
        : own[key as string] ?? (() => {}),
      set: (own, key, val) => {
        if (key === 'font') currentFont = String(val);
        own[key as string] = val;
        return true;
      },
    });
    const canvas = ctx as unknown as CanvasRenderingContext2D;
    const rctx = {
      hudLayout: null, depthToY: () => 0, drawGlowSprite: () => {}, roundRect: () => {},
      getCachedGradient: () => ({}) as CanvasGradient,
    } as EpisodeRenderContext;
    try {
      page.window = { devicePixelRatio: 1 };
      page.Path2D = function Path2D() { return new Proxy({}, { get: () => () => {} }); };
      page.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
      for (const [w, h] of [[844, 390], [861, 384]] as const) {
        const ep = { ...story<CoralSpawningState>('coral_spawning', w), chapter: 2 as const, phaseLabel: 'Upward Snow • ~0.5 cm/s' };
        drawnTexts.length = 0;
        drawCoralSpawningEpisode(canvas, rctx, ep, w, h, 60, 1, null);
        const cardLines = drawnTexts.filter((d) =>
          ['LUNAR & SPAWN', 'Spring water', '~27°C', 'Ascent speed', '~0.5 cm/s', 'Lunar window', 'Nights 1–6', ep.phaseLabel].includes(d.text)
        );
        assert.equal(cardLines.length, 8, `${w}x${h}: expected all 8 card lines, got ${cardLines.length}`);
        const sorted = [...cardLines].sort((a, b) => a.y - b.y);
        for (let i = 1; i < sorted.length; i++) {
          const prev = sorted[i - 1]!;
          const curr = sorted[i]!;
          assert.ok(
            curr.y - prev.y >= curr.fontPx,
            `${w}x${h}: "${prev.text}" (y=${prev.y}) overlaps "${curr.text}" (y=${curr.y}, font=${curr.fontPx}px)`
          );
        }
      }
    } finally {
      [page.document, page.window, page.Path2D] = before;
    }
  });

  it('Coral spotlights: Tier 2/3 labels are recorded so spotlight badges clear them on sideways phones', () => {
    const page = globalThis as { document?: unknown; window?: unknown; Path2D?: unknown };
    const before = [page.document, page.window, page.Path2D];
    const ctx: Record<string, unknown> = new Proxy({} as Record<string, unknown>, {
      get: (own, key) =>
        key === 'measureText' ? (t: string) => ({ width: t.length * 6.5 })
        : key === 'globalAlpha' ? 1
        : /^create\w+Gradient$/.test(String(key)) ? () => ({ addColorStop: () => {} })
        : key === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
        : own[key as string] ?? (() => {}),
      set: (own, key, val) => {
        own[key as string] = val;
        return true;
      },
    });
    const canvas = ctx as unknown as CanvasRenderingContext2D;
    const recorded: HudRect[] = [];
    const rctx = {
      hudLayout: null, depthToY: () => 0, drawGlowSprite: () => {}, roundRect: () => {},
      getCachedGradient: () => ({}) as CanvasGradient,
      recordXrayPillRect: (rect: HudRect) => { recorded.push(rect); },
    } as EpisodeRenderContext;
    const cases = [
      { w: 861, h: 384, chapter: 1 as const, badge: 'Bundles Setting at Mouth', radius: 78, badgesOn: { bundlesSetBadgeAlpha: 1 }, minLabels: 2 },
      { w: 844, h: 390, chapter: 1 as const, badge: 'Bundles Setting at Mouth', radius: 78, badgesOn: { bundlesSetBadgeAlpha: 1 }, minLabels: 2 },
      { w: 568, h: 320, chapter: 1 as const, badge: 'Bundles Setting at Mouth', radius: 78, badgesOn: { bundlesSetBadgeAlpha: 0 }, minLabels: 1 },
      { w: 861, h: 384, chapter: 2 as const, badge: 'Synchronized Reef Eruption', radius: 88, badgesOn: { upwardSnowBadgeAlpha: 0 }, minLabels: 1 },
      { w: 568, h: 320, chapter: 2 as const, badge: 'Synchronized Reef Eruption', radius: 88, badgesOn: { upwardSnowBadgeAlpha: 0 }, minLabels: 1 },
    ];
    try {
      page.window = { devicePixelRatio: 1 };
      page.Path2D = function Path2D() { return new Proxy({}, { get: () => () => {} }); };
      page.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
      for (const c of cases) {
        for (const xray of [0, 1] as const) {
          const ep: CoralSpawningState = { ...story<CoralSpawningState>('coral_spawning', c.w), chapter: c.chapter, ...c.badgesOn };
          recorded.length = 0;
          drawCoralSpawningEpisode(canvas, rctx, ep, c.w, c.h, 60, xray, null);
          const minExpected = c.minLabels + (xray > 0 ? 4 : 0);
          assert.ok(
            recorded.length >= minExpected,
            `${c.w}x${c.h} ch${c.chapter + 1} xray=${xray}: expected >= ${minExpected} recorded rects (Tier 2/3 labels${xray > 0 ? ' + X-Ray pills' : ''}), got ${recorded.length}`
          );
          const L = computeCoralSpawningActorScreenCoords(ep, c.w, c.h);
          const badgeW = c.badge.length * 6.5 + 20;
          const placed = placeSpotlightBadge({
            anchorX: L.polypX,
            anchorY: L.polypY,
            radius: c.radius,
            badgeW,
            badgeH: 24,
            viewportWidth: c.w,
            viewportHeight: c.h,
            hud: null,
            exclusions: [...shownCanvasExclusions(ep, c.w, c.h, xray > 0), ...recorded],
          });
          if (placed.fits) {
            for (const r of recorded) {
              assert.equal(
                pillHitsRect(placed.badgeCx, placed.badgeCy, badgeW, 24, r, 0),
                false,
                `${c.w}x${c.h} ch${c.chapter + 1} xray=${xray}: "${c.badge}" overlaps recorded rect ${JSON.stringify(r)}`
              );
            }
          }
        }
      }
    } finally {
      [page.document, page.window, page.Path2D] = before;
    }
  });
});

describe('Spotlights', () => {
  it('every story whose spotlights use the screen height tells its state how high the screen is', () => {
    const src = (p: string): string => readFileSync(join(repoRoot(), p), 'utf8');
    for (const f of [
      'cetaceanPack/dolphinMudRing', 'deepTinyLife/coralSpawning', 'deepTinyLife/humboldtSquidDoubleLife', 'deepTinyLife/octopusLongWatch',
      'deepTinyLife/larvaceanMucusPalace', 'pelagicHunters/hammerheadBreathHold', 'pelagicHunters/sailfishInvisibleSword', 'pelagicHunters/thresherWhip',
      'sensoryReef/electricRayBattery', 'sensoryReef/mantaRicochet', 'sensoryReef/cuttlefishHypnosis', 'sensoryReef/mantisShrimpStrike',
    ]) {
      assert.match(src(`ts/render/episodes/${f}.ts`), /ep\.sceneHeightPx = /, f);
    }
  });

  it('name tags keep off the side card on every screen where it is shown', () => {
    let seen = 0;
    for (const id of ['cuttlefish_hypnosis', 'coral_spawning', 'dolphin_mud_ring', 'electric_ray_battery', 'octopus_long_watch'] as const) {
      for (const [w, h] of SCREENS) {
        const ep = createEpisodeTripState(id, 'whale', { viewportWidth: w }).episode;
        if (!hasSideCard(ep)) continue;
        seen++;
        const card = sideCardRect(ep, w, h);
        assert.ok(shownCanvasExclusions(ep, w, h, true).some((r) => r.x === card.x && r.y === card.y && r.w === card.w && r.h === card.h), `${id} ${w}x${h}`);
      }
    }
    assert.equal(seen, 5 * SCREENS.length);
    const ep = createEpisodeTripState('dolphin_mud_ring', 'whale', { viewportWidth: 844 }).episode;
    assert.ok(hasSideCard(ep));
    const card = sideCardRect(ep, 844, 390);
    assert.equal(shownCanvasExclusions(ep, 844, 390, false).some((r) => r.x === card.x && r.y === card.y), false, 'a hidden card blocks nothing');
  });
});

describe('Orca: the 10 m scale bar stays above the Story Panel', () => {
  const hud = (viewportW: number, viewportH: number, bottomInset: number): HudLayout => ({ viewportW, viewportH, topInset: 100, bottomInset, obstacles: [] });
  it('moves up with a tall panel', () => {
    assert.equal(aerialScaleBarY(hud(1280, 800, 159), 1280, 800), 629);
    assert.equal(aerialScaleBarY(hud(834, 1194, 162), 834, 1194), 1020);
  });
  it('keeps its place with a low panel, or without a measurement for this screen', () => {
    assert.equal(aerialScaleBarY(hud(390, 844, 106), 390, 844), 700);
    assert.equal(aerialScaleBarY(hud(844, 390, 24), 844, 390), 246);
    assert.equal(aerialScaleBarY(null, 1280, 800), 656);
    assert.equal(aerialScaleBarY(hud(1024, 768, 159), 1280, 800), 656);
  });
  it('is what the drawing uses', () => {
    assert.match(readFileSync(join(repoRoot(), 'ts/render/episodes/cetaceanPack/orcaWaveWash.ts'), 'utf8'), /aerialScaleBarY\(rctx\.hudLayout/);
  });
});

describe('Feature check: nothing covers anything on phones', () => {
  const SIDEWAYS = [[844, 390], [915, 412], [667, 375], [640, 360], [568, 320]] as const;

  it('every side card ends above Kame on a sideways phone', () => {
    const ids = [...new Set(EPISODE_SPOTLIGHT_BEATS.map((b) => b.episode))];
    let checked = 0;
    for (const [w, h] of SIDEWAYS) {
      const kame = { x: w - 60, y: h - 60 };
      const cards = ids.flatMap((id) => {
        const ep = createEpisodeTripState(id, 'whale', { viewportWidth: w }).episode;
        return hasSideCard(ep) ? [[id as string, sideCardRect(ep, w, h)] as const] : [];
      });
      for (const [id, r] of [...cards, ['manta_ricochet', mantaTelemetryCardRect(w, h)] as const]) {
        assert.ok(r.y >= 52, `${id} ${w}x${h}: starts at ${r.y}`);
        assert.ok(r.x + r.w <= kame.x || r.y + r.h <= kame.y - 4, `${id} ${w}x${h}: ends at ${r.y + r.h}, Kame starts at ${kame.y}`);
        checked += 1;
      }
    }
    assert.ok(checked > 40, `only ${checked} cards checked`);
  });

  it('Sailfish: the view from above sits at the bottom center, clear of the fish, the card, Kame and the left corner', () => {
    const frame = evaluateSailfishState(70);
    for (const [w, h] of SIDEWAYS) {
      const at = `${w}x${h}`;
      const box = sailfishTopViewLayout(w, h);
      const card = sailfishHuntCardRect(w, h);
      const fish = computeSailfishActorScreenCoords({ ...frame, billYawRad: 0 }, w, h);
      assert.ok(Math.abs(box.x + box.w / 2 - w / 2) <= 1, `${at}: centered`);
      assert.ok(box.y + box.h <= h - 8 && box.w >= 140, `${at}: on screen and large enough`);
      assert.ok(box.y >= fish.heroY + 16 && box.y >= fish.ballY + fish.ballR, `${at}: below the action`);
      assert.ok(box.x + box.w <= card.x || box.y >= card.y + card.h, `${at}: clear of the side card`);
      assert.ok(box.x >= 74 && box.x + box.w <= w - 68, `${at}: both corners stay free`);
    }
  });

  it('phones leave out the four name tags that covered another label, and keep every other one', () => {
    const hidden = EPISODE_SPOTLIGHT_BEATS.filter((b) => b.hideBadgeOnPhones).map((b) => b.featureKey);
    assert.deepEqual(hidden, ['sailfish_pack_spot', 'sailfish_small_school', 'sailfish_slash_arc', 'coral_moonlight_cue']);
    const state = createEpisodeTripState('sailfish_invisible_sword', 'whale', { viewportWidth: 390 });
    const runtime = createSimRuntime();
    for (let i = 0; i < 80 && !state.activeSpotlight; i++) stepSimulation(state, 0.05, { viewportWidth: 390, pxPerMeter: 10 }, runtime);
    assert.equal(state.activeSpotlight?.id, 'sailfish_pack_spot');
    assert.equal(state.activeSpotlight?.hideBadgeOnPhones, true, 'the choice reaches the drawn spotlight');
  });

  it('leaves out only what is shown twice: the lock sign, the last card line, and the mud bank label with X-Ray on', () => {
    const page = globalThis as { document?: unknown; window?: unknown; Path2D?: unknown };
    const before = [page.document, page.window, page.Path2D];
    const texts: string[] = [];
    const ctx: Record<string, unknown> = new Proxy({} as Record<string, unknown>, {
      get: (own, key) =>
        key === 'measureText' ? (t: string) => ({ width: t.length * 6 })
        : key === 'fillText' ? (t: string) => void texts.push(t)
        : key === 'globalAlpha' ? 1
        : /^create\w+Gradient$/.test(String(key)) ? () => ({ addColorStop: () => {} })
        : key === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
        : own[key as string] ?? (() => {}),
    });
    const canvas = ctx as unknown as CanvasRenderingContext2D;
    const rctx = {
      hudLayout: null, depthToY: () => 0, drawGlowSprite: () => {}, roundRect: () => {},
      getCachedGradient: () => ({}) as CanvasGradient,
    } as EpisodeRenderContext;
    const drawn = (draw: () => void): string[] => {
      texts.length = 0;
      draw();
      return [...texts];
    };
    try {
      page.window = { devicePixelRatio: 1 };
      page.Path2D = function Path2D() { return new Proxy({}, { get: () => () => {} }); };
      page.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };

      const cuttlefish = (w: number, h: number): string[] => {
        const ep = { ...story<CuttlefishHypnosisState>('cuttlefish_hypnosis', w), chapter: 2 as const, replayActive: true, strikeU: 0.4 };
        return drawn(() => drawCuttlefishHypnosisEpisode(canvas, rctx, ep, null, 0, 0, 10, 60, w, h, 1));
      };
      for (const [w, h] of SIDEWAYS) {
        const t = cuttlefish(w, h);
        assert.ok(!t.some((x) => x.startsWith('SUCKER-PAD LOCK')), `${w}x${h}: no lock sign`);
        assert.ok(t.some((x) => x.startsWith('Cuttlebone •')) && t.some((x) => x.includes('Tentacles')), `${w}x${h}: ${t.join(' | ')}`);
      }
      for (const [w, h] of [[390, 844], [1280, 800]] as const) {
        assert.ok(cuttlefish(w, h).some((x) => x.startsWith('SUCKER-PAD LOCK')), `${w}x${h}: the lock sign stays`);
      }

      const manta = (w: number, h: number): string[] =>
        drawn(() => drawMantaRicochetEpisode(canvas, rctx, story<MantaRicochetState>('manta_ricochet', w), null, 0, 0, 10, 5, w, h, 1));
      const ray = (w: number, h: number): string[] =>
        drawn(() => drawElectricRayBatteryEpisode(canvas, rctx, story<ElectricRayBatteryState>('electric_ray_battery', w), w, h, 5, 1));
      assert.deepEqual([manta(568, 320).includes('STOMACH FILL'), manta(568, 320).includes('FILTER CLOG')], [false, true]);
      assert.ok(manta(568, 320).some((x) => x.startsWith('Stomach •')), 'the label still says it');
      assert.ok(manta(844, 390).includes('STOMACH FILL') && manta(1280, 800).includes('STOMACH FILL'));
      assert.deepEqual([ray(568, 320).includes('PREY BIO-SIGNAL'), ray(568, 320).includes('BATTERY CHARGE')], [false, true]);
      assert.ok(ray(568, 320).some((x) => x.startsWith('Lorenzini •')), 'the label still says it');
      assert.ok(ray(844, 390).includes('PREY BIO-SIGNAL') && ray(1280, 800).includes('PREY BIO-SIGNAL'));

      const mudBank = (w: number, h: number, xray: number): boolean =>
        drawn(() => drawDolphinMudRingEpisode(canvas, rctx, story<DolphinMudRingState>('dolphin_mud_ring', w), w, h, 5, xray, null))
          .some((x) => x.startsWith('CARBONATE MUD BANK'));
      for (const [w, h] of [[1280, 800], [768, 1024], [390, 844]] as const) {
        assert.deepEqual([mudBank(w, h, 1), mudBank(w, h, 0)], [false, true], `${w}x${h}`);
      }
      assert.equal(mudBank(844, 390, 1), true, 'sideways it stands in the sand, clear of the labels');
    } finally {
      [page.document, page.window, page.Path2D] = before;
    }
  });
});
