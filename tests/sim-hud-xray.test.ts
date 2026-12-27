import { scanSources } from './helpers/repo.js';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NARRATION_CUES as CONTENT_CUES } from '../ts/content.js';
import { bluefinEngineCardRect } from '../ts/render/divers.js';
import {
  barreleyeLensGeometry,
  cuttlefishTelemetryCardRect,
  electricRayTelemetryCardRect,
  ensureEpisodeChunk,
  gannetTelemetryCardRect,
  iguanaThermometerRect,
  layoutXrayOrganPills,
  mantaRicochetLensRect,
  mantaSpotlightExclusions,
  mantaTelemetryCardRect,
  mantaXrayLabelExclusions,
  mantisTelemetryCardRect,
  swordfishTempPanelRect,
} from '../ts/render/episodes.js';
import { mantaPanels } from '../ts/render/mantaPanels.js';
import { realSpeedBadgeY, tiltedLabelRects } from '../ts/render/episodesShared.js';
import {
  HUD_FALLBACK_TOP_INSET,
  cuttlefishStageLift,
  HUD_PILL_PAD,
  hudFallbackBottomInset,
  isCompactCanvas,
  isLandscapePhone,
  pillHitsRect,
  placePopupCallouts,
  placeSpotlightBadge,
  xrayPillMetrics,
  type HudLayout,
  type XrayOrganPillPlaced,
} from '../ts/render/hudLayout.js';
import { applyHeroInspect, WHALE_ADAPTATIONS } from '../ts/data.js';
import { createDiveTripState, createEpisodeTripState, createSimRuntime, stepSimulation } from '../ts/simEngine.js';
import { dvmBellyGlowLabel, dvmCardRect, dvmEchoCalloutPos } from '../ts/episodes/dvm.js';
import { depthMarkerLabelX } from '../ts/render/waterColumn.js';
import { sideCardRect, type SideCardEpisode } from '../ts/render/sideCards.js';
import {
  dolphinHuntCardRect,
  humboldtCardRect,
  sailfishHuntCardRect,
  coralSpawningCardRect,
  larvaceanCardRect,
  octopusBroodCardRect,
} from '../ts/episodes.js';
import { DIVER_SPECS } from '../ts/divers.js';
import {
  computeMantaActorScreenCoords,
  createMantaRicochetState,
  stepMantaRicochetEpisode,
} from '../ts/episodes/mantaRicochet.js';
import { drawMantaRicochetEpisode } from '../ts/render/episodes/sensoryReef/mantaRicochet.js';
import { drawBarreleyeEpisode } from '../ts/render/episodes/sensoryReef/barreleyeThief.js';
import { createBarreleyeState } from '../ts/episodes/barreleyeThief.js';
import { OceanRenderer } from '../ts/renderer.js';
import { SceneLabelManager } from '../ts/render/sceneLabels.js';
import type { EpisodeRenderContext } from '../ts/render/episodesShared.js';

describe('Radiographic X-Ray Organ Pill Layout (rules/standards/x-ray-spec.md)', () => {
  it('clamps pills clear of top bar, bottom dock, and right-side thermometer/temperature panels', () => {
    const placed = layoutXrayOrganPills(
      [
        { organ: { x: 640, y: 300 }, slot: { x: 1260, y: 20 }, text: 'Eye Heater • 22°C', color: '#fde047', bw: 140 },
        { organ: { x: 640, y: 350 }, slot: { x: 10, y: 780 }, text: 'Cold Gills • 6°C', color: '#38bdf8', bw: 130 },
      ],
      1280,
      800,
      { rightMargin: 156 }
    );
    assert.equal(placed.length, 2);
    // Legacy right strip still honoured: right edge of first pill stays left of 1280 - 156 = 1124
    assert.ok(placed[0]!.lx + placed[0]!.bw / 2 <= 1280 - 156 + 0.01);
    const halfH = xrayPillMetrics(1280).height / 2;
    assert.equal(placed[0]!.bh, 22);
    // No live HUD → worst-case fallback band: pill boxes clear top chrome (104) and Story card (190) by the pad
    assert.ok(placed[0]!.ly - halfH >= HUD_FALLBACK_TOP_INSET + HUD_PILL_PAD - 0.01);
    assert.ok(placed[1]!.lx - placed[1]!.bw / 2 >= 10 - 0.01);
    assert.ok(placed[1]!.ly + halfH <= 800 - hudFallbackBottomInset(1280) - HUD_PILL_PAD + 0.01);
  });

  it('separates overlapping organ pills vertically during steep dives or lunges', () => {
    const placed = layoutXrayOrganPills(
      [
        { organ: { x: 500, y: 320 }, slot: { x: 520, y: 280 }, text: 'Lungs 24%', color: '#ff9ab6', bw: 120 },
        { organ: { x: 510, y: 330 }, slot: { x: 528, y: 284 }, text: '♥ 8 bpm • Heart', color: '#ff5c7c', bw: 130 },
        { organ: { x: 505, y: 340 }, slot: { x: 524, y: 288 }, text: 'Rete Mirabile', color: '#fb923c', bw: 110 },
      ],
      1280,
      800
    );
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        assert.ok(
          Math.abs(placed[i]!.ly - placed[j]!.ly) >= 25.5,
          `Expected >= 25.5px vertical separation, got ${Math.abs(placed[i]!.ly - placed[j]!.ly)}`
        );
      }
    }
  });
});

describe('X-Ray pill HUD clearance (plans/fixed/pill-clamp-hud-clearance)', () => {
  // Live DOM rects measured 2026-12-03 (see the fix spec §1.1).
  const DESKTOP_RARE: HudLayout = {
    topInset: 61,
    bottomInset: 190,
    obstacles: [
      { x: 16, y: 74, w: 248, h: 252 },
      { x: 996, y: 74, w: 268, h: 173 },
      { x: 1210, y: 730, w: 52, h: 52 },
    ],
    viewportW: 1280,
    viewportH: 800,
  };
  const DESKTOP_HERO: HudLayout = {
    topInset: 61,
    bottomInset: 141,
    obstacles: [
      { x: 16, y: 74, w: 216, h: 604 },
      { x: 1016, y: 74, w: 248, h: 186 },
      { x: 1016, y: 268, w: 248, h: 163 },
    ],
    viewportW: 1280,
    viewportH: 800,
  };
  const MOBILE: HudLayout = { topInset: 104, bottomInset: 379, obstacles: [], viewportW: 390, viewportH: 844 };

  const spread = (w: number, h: number) => [
    { organ: { x: w * 0.5, y: h * 0.5 }, slot: { x: 20, y: 20 }, text: 'Top-left', color: '#ff5c7c', bw: 120 },
    { organ: { x: w * 0.5, y: h * 0.5 }, slot: { x: w - 20, y: 20 }, text: 'Top-right', color: '#ff9ab6', bw: 120 },
    { organ: { x: w * 0.5, y: h * 0.5 }, slot: { x: 30, y: h * 0.35 }, text: 'Left-mid', color: '#fde047', bw: 110 },
    { organ: { x: w * 0.5, y: h * 0.5 }, slot: { x: w - 30, y: h * 0.3 }, text: 'Right-mid', color: '#38bdf8', bw: 110 },
    { organ: { x: w * 0.5, y: h * 0.5 }, slot: { x: w * 0.5, y: h - 10 }, text: 'Bottom', color: '#4ade80', bw: 130 },
  ];

  const assertClear = (placed: XrayOrganPillPlaced[], hud: HudLayout, extra: ReadonlyArray<{ x: number; y: number; w: number; h: number }> = []) => {
    for (const p of placed) {
      assert.ok(p.ly - p.bh / 2 >= hud.topInset + HUD_PILL_PAD - 0.01, `${p.text} under top chrome: ${p.ly}`);
      assert.ok(p.ly + p.bh / 2 <= hud.viewportH - hud.bottomInset - HUD_PILL_PAD + 0.01, `${p.text} under Story card: ${p.ly}`);
      for (const r of [...hud.obstacles, ...extra]) {
        assert.ok(!pillHitsRect(p.lx, p.ly, p.bw, p.bh, r, HUD_PILL_PAD - 0.01), `${p.text} hits HUD rect ${JSON.stringify(r)}`);
      }
    }
  };

  it('desktop rare-episode HUD: pills clear top bar, mission/globe cards and the tallest Story card', () => {
    const placed = layoutXrayOrganPills(spread(1280, 800), 1280, 800, { hud: DESKTOP_RARE });
    assert.equal(placed.length, 5);
    assertClear(placed, DESKTOP_RARE);
  });

  it('mobile HUD: pills stay between the telemetry bar and a 379 px Story card', () => {
    const placed = layoutXrayOrganPills(spread(390, 844), 390, 844, { hud: MOBILE });
    assert.equal(placed.length, 5);
    assert.ok(placed.every((p) => p.bh === 20));
    assertClear(placed, MOBILE);
    const halfH = xrayPillMetrics(390).height / 2;
    assert.ok(placed.every((p) => p.ly >= 104 + 8 + halfH - 0.01 && p.ly <= 844 - 379 - 8 - halfH + 0.01));
  });

  it('Hero Diver HUD: pills clear both side columns and keep >= 26 px separation', () => {
    const pills = [
      { organ: { x: 300, y: 400 }, slot: { x: 120, y: 300 }, text: 'Lungs 24%', color: '#ff9ab6', bw: 120 },
      { organ: { x: 310, y: 410 }, slot: { x: 126, y: 304 }, text: '♥ 8 bpm • Heart', color: '#ff5c7c', bw: 130 },
      { organ: { x: 900, y: 300 }, slot: { x: 1150, y: 200 }, text: 'Rete Mirabile', color: '#fb923c', bw: 110 },
    ];
    const placed = layoutXrayOrganPills(pills, 1280, 800, { hud: DESKTOP_HERO });
    assertClear(placed, DESKTOP_HERO);
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i]!;
        const b = placed[j]!;
        if (Math.abs(a.lx - b.lx) < (a.bw + b.bw) / 2 + 6) {
          assert.ok(Math.abs(a.ly - b.ly) >= 25.5, `${a.text} vs ${b.text} overlap`);
        }
      }
    }
  });

  it('Tier 4 card exclusion only reserves the card rect, not a full-height strip', () => {
    const hud: HudLayout = { ...MOBILE, obstacles: [] };
    const card = swordfishTempPanelRect(390, 844);
    const above = layoutXrayOrganPills(
      [{ organ: { x: 200, y: 400 }, slot: { x: 380, y: 420 }, text: 'Eye Heater • 22°C', color: '#fde047', bw: 110 }],
      390,
      844,
      { hud, exclusions: [card] }
    );
    // Below the card's y-range the pill may run to the right margin (no 40%-of-phone strip).
    assert.ok(above[0]!.lx + above[0]!.bw / 2 > card.x, 'pill should be allowed beside/under the card column');
    assertClear(above, hud, [card]);
    const inside = layoutXrayOrganPills(
      [{ organ: { x: 200, y: 300 }, slot: { x: card.x + card.w / 2, y: card.y + card.h / 2 }, text: 'Eye Heater', color: '#fde047', bw: 90 }],
      390,
      844,
      { hud, exclusions: [card] }
    );
    assertClear(inside, hud, [card]);
  });

  it('falls back to worst-case insets when the HUD is omitted, null, or measured at another size', () => {
    for (const [w, h] of [
      [1280, 800],
      [390, 844],
    ] as const) {
      const slot = [{ organ: { x: 10, y: 10 }, slot: { x: w / 2, y: 0 }, text: 'Top', color: '#fff', bw: 60 }];
      const low = [{ organ: { x: 10, y: 10 }, slot: { x: w / 2, y: h }, text: 'Low', color: '#fff', bw: 60 }];
      const halfH = xrayPillMetrics(w).height / 2;
      for (const hud of [undefined, null, { ...DESKTOP_RARE, viewportW: w + 1 }]) {
        const top = layoutXrayOrganPills(slot, w, h, { hud })[0]!;
        const bottom = layoutXrayOrganPills(low, w, h, { hud })[0]!;
        assert.equal(top.ly, HUD_FALLBACK_TOP_INSET + HUD_PILL_PAD + halfH);
        assert.equal(bottom.ly, h - hudFallbackBottomInset(w) - HUD_PILL_PAD - halfH);
      }
    }
    assert.equal(hudFallbackBottomInset(1280), 190);
    assert.equal(hudFallbackBottomInset(768), 380);
  });

  it('returns no pills when the safe band collapses (short landscape phone)', () => {
    const hud: HudLayout = { topInset: 104, bottomInset: 300, obstacles: [], viewportW: 844, viewportH: 390 };
    const placed = layoutXrayOrganPills(spread(844, 390), 844, 390, { hud });
    assert.deepEqual(placed, []);
  });

  it('is deterministic for identical inputs', () => {
    const a = layoutXrayOrganPills(spread(1280, 800), 1280, 800, { hud: DESKTOP_RARE });
    const b = layoutXrayOrganPills(spread(1280, 800), 1280, 800, { hud: DESKTOP_RARE });
    assert.deepEqual(a, b);
  });

  it('cinema mode (HUD faded out) lets pills use the whole canvas minus the pad', () => {
    const hud: HudLayout = { topInset: 0, bottomInset: 0, obstacles: [], viewportW: 1280, viewportH: 800 };
    const placed = layoutXrayOrganPills(spread(1280, 800), 1280, 800, { hud });
    assert.ok(placed.some((p) => p.ly - p.bh / 2 < 61), 'a pill may now sit where the top bar was');
    assert.ok(placed.some((p) => p.ly + p.bh / 2 > 800 - 141), 'a pill may now sit where the Story card was');
    assertClear(placed, hud);
  });
});

describe('Callout Layout & Species Guards', () => {
  it('placeSpotlightBadge avoids HUD insets, obstacles, and Tier 4 exclusions on desktop & mobile', () => {
    const viewports = [
      {
        w: 1280,
        h: 800,
        hud: {
          topInset: 92,
          bottomInset: 136,
          obstacles: [
            { x: 16, y: 108, w: 248, h: 220 },
            { x: 1040, y: 108, w: 224, h: 140 },
          ],
          viewportW: 1280,
          viewportH: 800,
        } satisfies HudLayout,
      },
      {
        w: 390,
        h: 844,
        hud: {
          topInset: 104,
          bottomInset: 170,
          obstacles: [{ x: 326, y: 604, w: 48, h: 48 }],
          viewportW: 390,
          viewportH: 844,
        } satisfies HudLayout,
      },
    ];

    for (const vp of viewports) {
      const card = bluefinEngineCardRect(vp.w, vp.h, vp.hud);
      const placed = placeSpotlightBadge({
        anchorX: card.x + card.w * 0.5,
        anchorY: card.y + card.h * 0.5,
        radius: 56,
        badgeW: 168,
        badgeH: 24,
        viewportWidth: vp.w,
        viewportHeight: vp.h,
        hud: vp.hud,
        exclusions: [card],
      });
      const r = placed.rect;
      assert.ok(r.x >= 14 && r.x + r.w <= vp.w - 14, `spotlight badge inside horizontal bounds at ${vp.w}x${vp.h}`);
      assert.ok(r.y >= vp.hud.topInset + 14 && r.y + r.h <= vp.h - vp.hud.bottomInset - 14, `spotlight badge inside vertical safe band at ${vp.w}x${vp.h}`);
      const allObstacles = [...vp.hud.obstacles, card];
      for (const obs of allObstacles) {
        const overlaps =
          r.x + r.w > obs.x - 4 &&
          r.x < obs.x + obs.w + 4 &&
          r.y + r.h > obs.y - 4 &&
          r.y < obs.y + obs.h + 4;
        assert.equal(overlaps, false, `spotlight badge must not overlap obstacle/card at ${vp.w}x${vp.h}`);
      }
    }
  });

  it('manta spotlight badges clear the telemetry card and the close-up (manta-spotlight-badge-covers-cards)', () => {
    const measuredHud = (w: number, h: number): HudLayout =>
      h > w
        ? { topInset: 104, bottomInset: 106, obstacles: [{ x: 10, y: h - 106, w: w - 20, h: 96 }], viewportW: w, viewportH: h }
        : {
            topInset: 42,
            bottomInset: 24,
            obstacles: [{ x: 14, y: h - 109, w: 148, h: 93 }, { x: w - 72, y: h - 72, w: 56, h: 56 }],
            viewportW: w,
            viewportH: h,
          };
    const sizes: ReadonlyArray<readonly [number, number]> = [
      [320, 568], [360, 640], [390, 844], [430, 932], [568, 320], [667, 331], [667, 375], [844, 390], [915, 412],
    ];
    for (const [w, h] of sizes) {
      const card = mantaTelemetryCardRect(w, h);
      const lens = mantaRicochetLensRect(w, h);
      const upright = h > w;
      const hidden = mantaSpotlightExclusions({ ricochetLensAlpha: 0 }, w, h);
      const shown = mantaSpotlightExclusions({ ricochetLensAlpha: 1 }, w, h);
      if (!upright) assert.deepEqual([hidden, shown], [[card], [card, lens]]);
      else assert.deepEqual([hidden, shown], [[mantaPanels({ ricochetLensAlpha: 0 }, w, h).numbers!.rect], [lens]]);
      for (let i = 0; i <= 15; i++) {
        const c = 0.3 + i * 0.02;
        for (const badgeW of [145, 158, 196]) {
          const placed = placeSpotlightBadge({
            anchorX: w * c + (62 * Math.min(w, h)) / 480,
            anchorY: 0.56 * h,
            radius: 66,
            badgeW,
            viewportWidth: w,
            viewportHeight: h,
            hud: measuredHud(w, h),
            exclusions: shown,
          });
          const where = `${w}x${h} c=${c.toFixed(2)} badge ${badgeW}`;
          assert.ok(placed.fits, `badge fits at ${where}`);
          for (const box of shown) {
            assert.ok(!pillHitsRect(placed.badgeCx, placed.badgeCy, badgeW, 24, box, 0), `badge clear of every open panel at ${where}`);
          }
        }
      }
    }

    const labels = [
      [26, 422, 160], [168, 288, 182], [13, 312, 149], [39, 288, 161], [10, 376, 147],
    ].map(([x, y, w]) => ({ x: x!, y: y!, w: w!, h: 20 }));
    const boxes = [{ x: 194, y: 324, w: 152, h: 224 }, mantaRicochetLensRect(360, 640), ...labels];
    const place = (anchorX: number, anchorY: number, radius: number, badgeW: number) =>
      placeSpotlightBadge({
        anchorX,
        anchorY,
        radius,
        badgeW,
        viewportWidth: 360,
        viewportHeight: 640,
        hud: measuredHud(360, 640),
        exclusions: boxes,
      });
    const placed = place(324, 350, 57, 164);
    assert.ok(placed.fits, 'a free spot exists among the X-Ray labels');
    for (const box of boxes) {
      assert.ok(!pillHitsRect(placed.badgeCx, placed.badgeCy, 164, 24, box, 0), `badge clear of ${JSON.stringify(box)}`);
    }
    assert.equal(place(335, 358, 52, 196).fits, false, 'no free spot for the widest badge');
  });

  it('placePopupCallouts avoids HUD insets, obstacles, Tier 4 cards, and sibling popups on desktop & mobile', () => {
    const viewports = [
      {
        w: 1280,
        h: 800,
        hud: {
          topInset: 92,
          bottomInset: 136,
          obstacles: [{ x: 1040, y: 108, w: 224, h: 140 }],
          viewportW: 1280,
          viewportH: 800,
        } satisfies HudLayout,
      },
      {
        w: 390,
        h: 844,
        hud: {
          topInset: 104,
          bottomInset: 170,
          obstacles: [{ x: 326, y: 604, w: 48, h: 48 }],
          viewportW: 390,
          viewportH: 844,
        } satisfies HudLayout,
      },
      {
        w: 390,
        h: 844,
        hud: null,
      },
    ];

    for (const vp of viewports) {
      const card = bluefinEngineCardRect(vp.w, vp.h, vp.hud);
      const placed = placePopupCallouts(
        [
          { rawX: card.x + card.w * 0.5, rawY: card.y + card.h * 0.5, boxW: 140, boxH: 26 },
          { rawX: card.x + card.w * 0.5, rawY: card.y + card.h * 0.5, boxW: 150, boxH: 26 },
          { rawX: vp.w * 0.85, rawY: vp.h - 40, boxW: 130, boxH: 26 },
        ],
        vp.w,
        vp.h,
        { hud: vp.hud, exclusions: [card] }
      );
      assert.equal(placed.length, 3);
      const topInset = vp.hud ? vp.hud.topInset : HUD_FALLBACK_TOP_INSET;
      const bottomInset = vp.hud ? vp.hud.bottomInset : hudFallbackBottomInset(vp.w);
      const allObstacles = [...(vp.hud ? vp.hud.obstacles : []), card];
      for (let i = 0; i < placed.length; i++) {
        const a = placed[i]!;
        assert.ok(a !== null, `popup ${i} placed at ${vp.w}x${vp.h}`);
        assert.ok(a.rect.x >= 12 && a.rect.x + a.rect.w <= vp.w - 12, `popup ${i} inside horizontal bounds at ${vp.w}x${vp.h}`);
        assert.ok(
          a.rect.y >= topInset + HUD_PILL_PAD && a.rect.y + a.rect.h <= vp.h - bottomInset - HUD_PILL_PAD,
          `popup ${i} inside vertical safe band at ${vp.w}x${vp.h} (y=${a.rect.y}..${a.rect.y + a.rect.h}, band=${topInset + HUD_PILL_PAD}..${vp.h - bottomInset - HUD_PILL_PAD})`
        );
        for (const obs of allObstacles) {
          assert.equal(
            pillHitsRect(a.cx, a.cy, a.w, a.h, obs, HUD_PILL_PAD - 1),
            false,
            `popup ${i} must not overlap HUD/card obstacle at ${vp.w}x${vp.h}`
          );
        }
        for (let j = i + 1; j < placed.length; j++) {
          const b = placed[j]!;
          assert.equal(
            pillHitsRect(a.cx, a.cy, a.w, a.h, b.rect, HUD_PILL_PAD - 1),
            false,
            `popup ${i} and ${j} must not overlap each other at ${vp.w}x${vp.h}`
          );
        }
      }
    }
  });

  it('uses the No Bends house wording "N₂ Limited" in HUD/spotlights (lung pills dropped per text-labels §4 Group A)', () => {
    const diversSrc = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../../ts/render/divers.ts'), 'utf8');
    assert.equal(diversSrc.includes('Low N₂'), false, 'must not say "Low N₂"');
    const dataSrc = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../../ts/ui/hudText.ts'), 'utf8');
    assert.ok(dataSrc.includes('N₂ Limited'), 'expected N₂ Limited house wording in hudText.ts');
  });

  it('placePopupCallouts routes transient popups clear of placed Tier 1 X-Ray pill rects', () => {
    const hud: HudLayout = {
      topInset: 61,
      bottomInset: 141,
      obstacles: [],
      viewportW: 1280,
      viewportH: 800,
    };
    const pillRect = { x: 650, y: 420, w: 96, h: xrayPillMetrics(1280).height };
    const placed = placePopupCallouts(
      [{ rawX: pillRect.x + pillRect.w * 0.5, rawY: pillRect.y + pillRect.h * 0.5, boxW: 240, boxH: 26 }],
      1280,
      800,
      { hud, exclusions: [pillRect] }
    );
    const popup = placed[0]!;
    assert.ok(popup !== null);
    assert.equal(
      pillHitsRect(popup.cx, popup.cy, popup.w, popup.h, pillRect, HUD_PILL_PAD - 1),
      false,
      'popup must clear placed Tier 1 organ pill rect'
    );
  });

  it('layoutXrayOrganPills keeps pills clear of shrunk HUD panel obstacle rects (hud-shrink-panels)', () => {
    const shrunkHud: HudLayout = {
      topInset: 61,
      bottomInset: 141,
      obstacles: [
        { x: 16, y: 74, w: 64, h: 268 }, // depth-compact
        { x: 16, y: 350, w: 64, h: 126 }, // vitals-compact
        { x: 1152, y: 74, w: 112, h: 46 }, // mission-compact
        { x: 1220, y: 128, w: 44, h: 44 }, // globe-compact
      ],
      viewportW: 1280,
      viewportH: 800,
    };
    const placed = layoutXrayOrganPills(
      [
        { organ: { x: 80, y: 180 }, slot: { x: 52, y: 180 }, text: 'Depth', color: '#38e8ff', bw: 76 },
        { organ: { x: 1180, y: 96 }, slot: { x: 1210, y: 96 }, text: 'Lungs', color: '#ff9ab6', bw: 80 },
      ],
      1280,
      800,
      { hud: shrunkHud }
    );
    assert.equal(placed.length, 2);
    for (const p of placed) {
      for (const o of shrunkHud.obstacles) {
        assert.equal(
          pillHitsRect(p.lx, p.ly, p.bw, p.bh, o, HUD_PILL_PAD - 1),
          false,
          `pill "${p.text}" must clear shrunk obstacle ${JSON.stringify(o)}`
        );
      }
    }
  });

  it('placeSpotlightBadge routes spotlight corner badges clear of placed Tier 1 X-Ray pill rects', () => {
    const hud: HudLayout = {
      topInset: 61,
      bottomInset: 141,
      obstacles: [],
      viewportW: 1280,
      viewportH: 800,
    };
    const pillRect = { x: 460, y: 310, w: 140, h: xrayPillMetrics(1280).height };
    const placed = placeSpotlightBadge({
      anchorX: 640,
      anchorY: 400,
      radius: 72,
      badgeW: 190,
      badgeH: 24,
      viewportWidth: 1280,
      viewportHeight: 800,
      hud,
      exclusions: [pillRect],
    });
    assert.equal(
      pillHitsRect(placed.badgeCx, placed.badgeCy, placed.rect.w, placed.rect.h, pillRect, HUD_PILL_PAD - 1),
      false,
      'spotlight badge must clear placed Tier 1 organ pill rect'
    );
  });

  it('keeps bluefin_tuna continuously swimming subsurface across all dive, sleep, and surface phases', () => {
    for (const mode of ['typical', 'deep', 'sleep'] as const) {
      const state = createDiveTripState('bluefin_tuna', mode);
      const runtime = createSimRuntime();
      const observedPhases = new Set<string>();
      const dt = 1 / 30;
      for (let step = 0; step < 1800; step++) {
        const prevX = state.whale.x;
        stepSimulation(state, dt, { viewportWidth: 1280, pxPerMeter: 4.5 }, runtime);
        observedPhases.add(state.phase);
        const horizSpeed = Math.abs(state.whale.x - prevX) / dt;
        assert.ok(
          horizSpeed > 5 && state.whale.swimFreq > 0.5,
          `bluefin_tuna (${mode}) must maintain continuous forward motion in phase ${state.phase}, got speed=${horizSpeed.toFixed(2)}, swimFreq=${state.whale.swimFreq}`
        );
        assert.ok(
          state.whale.depth >= 2,
          `bluefin_tuna (${mode}) must stay subsurface (>= 2 m) in phase ${state.phase}, got depth=${state.whale.depth}`
        );
      }
      assert.ok(observedPhases.size >= 2, `expected bluefin_tuna (${mode}) to progress through multiple phases`);
    }
  });

  // Static tables only (incl. narration). Runtime text for every experience is guarded in tests/runtime-text.test.ts.
  it('prevents marine-mammal breathing/fluking copy in gill-breathing bluefin_tuna metadata, fact cards, milestones, and narration', () => {
    const spec = DIVER_SPECS.bluefin_tuna;
    const forbidden = /\b(blowhole|surface breath|surfacing to breathe|fluking|fluke stroke|lung collapse|echolocat)/i;
    const texts: Array<{ label: string; text: string }> = [
      { label: 'bioCard.description', text: spec.bioCard.description },
      { label: 'bioCard.interaction', text: spec.bioCard.interaction },
      { label: 'story.launch', text: `${spec.story.launch.title} ${spec.story.launch.text}` },
      { label: 'story.diveStart', text: `${spec.story.diveStart.title} ${spec.story.diveStart.text}` },
      { label: 'story.sleepDiveStart', text: `${spec.story.sleepDiveStart.title} ${spec.story.sleepDiveStart.text}` },
      { label: 'story.sleepMission', text: `${spec.story.sleepMission.badgeTag} ${spec.story.sleepMission.title(25)} ${spec.story.sleepMission.completePreyLabel}` },
      { label: 'story.catchComplete.more', text: spec.story.catchComplete(true) },
      { label: 'story.catchComplete.final', text: spec.story.catchComplete(false) },
      ...Object.entries(spec.modeLabels).map(([k, label]) => ({ label: `modeLabels.${k}`, text: label })),
      ...spec.descentMilestones.map((m, idx) => ({ label: `milestone.${idx}`, text: `${m.title} ${m.text}` })),
      ...WHALE_ADAPTATIONS.filter((a) => a.diver === 'bluefin_tuna').map((a, idx) => ({
        label: `adaptation.${idx}`,
        text: `${a.title} ${a.depth} ${a.text}`,
      })),
    ];
    if (spec.story.breathing) {
      texts.push({ label: 'story.breathing', text: `${spec.story.breathing.title} ${spec.story.breathing.text}` });
    }
    const cueIds = [
      spec.narration.launchCue,
      spec.narration.sleepCue,
      spec.narration.returnCue,
      spec.narration.huntCue.pelagic,
      spec.narration.huntCue.benthic,
      ...Object.values(spec.narration.milestoneCues),
    ];
    for (const cueKey of cueIds) {
      const cue = CONTENT_CUES[cueKey];
      if (cue) texts.push({ label: `narration.${cueKey}`, text: cue.text });
    }
    for (const item of texts) {
      assert.equal(
        forbidden.test(item.text),
        false,
        `bluefin_tuna ${item.label} contains marine-mammal copy: "${item.text}"`
      );
    }
  });
});

describe('Landscape-phone HUD layout (landscape-phones)', () => {
  it('detects landscape phones (W > H and H <= 500) and excludes portrait phones and tablets', () => {
    assert.equal(isLandscapePhone(915, 412), true);
    assert.equal(isLandscapePhone(844, 390), true);
    assert.equal(isLandscapePhone(390, 844), false);
    assert.equal(isLandscapePhone(1024, 768), false);
    assert.equal(isLandscapePhone(1280, 800), false);
    assert.equal(isCompactCanvas(915, 412), true);
    assert.equal(isCompactCanvas(844, 390), true);
    assert.equal(isCompactCanvas(1024, 768), false);
    assert.equal(hudFallbackBottomInset(915, 412), 24);
    assert.equal(hudFallbackBottomInset(844, 390), 24);
    assert.ok(cuttlefishStageLift(915, 412) < 0, 'the reef scene moves down, never up');
  });

  it('places spotlight badges using compact leftSafe (14px) and avoids bottom-left vitals & Kame obstacles', () => {
    const vitalsRect = { x: 14, y: 281, w: 148, h: 115 };
    const kameRect = { x: 843, y: 340, w: 56, h: 56 };
    const hud: HudLayout = {
      viewportW: 915,
      viewportH: 412,
      topInset: 46,
      bottomInset: 24,
      obstacles: [vitalsRect, kameRect],
    };
    const placed = placeSpotlightBadge({
      anchorX: 110,
      anchorY: 320,
      radius: 26,
      badgeW: 110,
      badgeH: 24,
      viewportWidth: 915,
      viewportHeight: 412,
      hud,
    });
    assert.ok(placed.badgeCx < 276, `expected landscape-phone badge to use compact leftSafe (< 276), got badgeCx=${placed.badgeCx}`);
    assert.equal(pillHitsRect(placed.badgeCx, placed.badgeCy, 110, 24, vitalsRect, HUD_PILL_PAD), false);
    assert.equal(pillHitsRect(placed.badgeCx, placed.badgeCy, 110, 24, kameRect, HUD_PILL_PAD), false);
  });

  it('vertically centers all right-side Tier 4 canvas cards clear of top bar and Kame in landscape phone', () => {
    for (const [w, h] of [[915, 412], [844, 390]] as const) {
      const kameRect = { x: w - 72, y: h - 72, w: 56, h: 56 };
      const cards: Array<[string, { x: number; y: number; w: number; h: number }]> = [
        ['bluefinEngineCardRect', bluefinEngineCardRect(w, h)],
        ['sailfishHuntCardRect', sailfishHuntCardRect(w, h)],
        ['octopusBroodCardRect', octopusBroodCardRect(w, h)],
        ['humboldtCardRect', humboldtCardRect(w, h)],
        ['larvaceanCardRect', larvaceanCardRect(w, h)],
        ['coralSpawningCardRect', coralSpawningCardRect(w, h)],
        ['dolphinHuntCardRect', dolphinHuntCardRect(w, h)],
        ['swordfishTempPanelRect', swordfishTempPanelRect(w, h)],
        ['gannetTelemetryCardRect', gannetTelemetryCardRect(w, h)],
        ['cuttlefishTelemetryCardRect', cuttlefishTelemetryCardRect(w, h)],
        ['mantisTelemetryCardRect', mantisTelemetryCardRect(w, h)],
        ['mantaTelemetryCardRect', mantaTelemetryCardRect(w, h)],
        ['electricRayTelemetryCardRect', electricRayTelemetryCardRect(w, h)],
        ['iguanaThermometerRect', iguanaThermometerRect(w, h)],
      ];
      for (const [name, r] of cards) {
        assert.ok(r.y >= 52, `${name} at ${w}x${h} top (${r.y}) must clear top bar (>= 52)`);
        assert.ok(r.y + r.h <= h - 82, `${name} at ${w}x${h} bottom (${r.y + r.h}) must clear Kame (<= ${h - 82})`);
        const overlapsKame =
          r.x < kameRect.x + kameRect.w &&
          r.x + r.w > kameRect.x &&
          r.y < kameRect.y + kameRect.h &&
          r.y + r.h > kameRect.y;
        assert.equal(overlapsKame, false, `${name} at ${w}x${h} must not overlap Kame`);
      }
    }
  });

  it('keeps the Manta close-up on screen and clear of the telemetry card (manta-lens-mobile-telemetry-overlap)', () => {
    for (const [w, h] of [
      [390, 844], [360, 640], [430, 932], [844, 390], [915, 412], [667, 375],
      [844, 340], [740, 330], [667, 331], // landscape phones with the browser's own bars showing
    ] as const) {
      const lens = mantaRicochetLensRect(w, h);
      const open = mantaPanels({ ricochetLensAlpha: 1, lensSeen: true }, w, h);
      if (h > w) assert.deepEqual([open.card, open.numbers, open.icon], [null, null, null], `${w}x${h}: only the close-up is open`);
      const card = open.card?.rect ?? { x: w, y: 0, w: 0, h: 0 };
      const overlaps = lens.x < card.x + card.w && lens.x + lens.w > card.x && lens.y < card.y + card.h && lens.y + lens.h > card.y;
      assert.equal(overlaps, false, `${w}x${h}: the close-up overlaps the telemetry card`);
      assert.ok(lens.x >= 0 && lens.x + lens.w <= w, `${w}x${h}: the close-up leaves the screen sideways`);
      if (w > h) {
        assert.ok(lens.y >= 52, `${w}x${h}: top ${lens.y} must clear the top bar`);
        assert.ok(lens.y + lens.h <= h - 109 - (h >= 345 ? 8 : 0), `${w}x${h}: bottom ${lens.y + lens.h} must clear the dive readouts`);
      } else {
        assert.ok(lens.y >= 104 + 16, `${w}x${h}: top ${lens.y} must clear the dive readouts by 16 px`);
      }
    }
    // Wide screens keep their place
    assert.deepEqual(mantaRicochetLensRect(1280, 800), { x: 18, y: 384, w: 340, h: 186 });
  });

  it("keeps the manta's head on screen in chapter 3 on upright phones, and clear of the small numbers card (phone-view)", () => {
    for (const [w, h] of [[320, 568], [360, 640], [390, 844], [430, 932], [600, 960]] as const) {
      const ep = createMantaRicochetState(0, w, h);
      const numbers = mantaPanels({ ricochetLensAlpha: 0 }, w, h).numbers!.rect;
      // Chapter 3 of the story clock: elapsed 62..95 s plays story time 48..72 s
      for (let storyT = 52; storyT <= 68; storyT += 0.5) {
        ep.elapsed = 62 + ((storyT - 48) * 33) / 24;
        stepMantaRicochetEpisode(ep, 0);
        const { cx, cy, scale } = computeMantaActorScreenCoords(ep, w, h);
        assert.ok(cx + 114 * scale <= w - 8, `${w}x${h} at ${storyT}s: the horns leave the screen`);
        assert.ok(cy - 60 * scale > numbers.y + numbers.h, `${w}x${h} at ${storyT}s: the wing reaches the numbers`);
      }
    }
  });

  it('draws the Manta close-up in its own box, with the clog value only where the title leaves room (manta-lens-mobile-telemetry-overlap)', () => {
    const drawnTexts = (w: number, h: number): Array<{ text: string; x: number; y: number }> => {
      const texts: Array<{ text: string; x: number; y: number }> = [];
      const gradient = { addColorStop() {} };
      const known: Record<string, unknown> = {
        globalAlpha: 1,
        measureText: () => ({ width: 60 }),
        createLinearGradient: () => gradient,
        createRadialGradient: () => gradient,
        fillText: (text: string, x: number, y: number) => texts.push({ text, x, y }),
      };
      const ctx = new Proxy(known, { get: (t, k) => (k in t ? t[k as string] : () => {}) }) as unknown as CanvasRenderingContext2D;
      const rctx = {
        hudLayout: null, depthToY: () => 0, drawGlowSprite: () => {}, roundRect: () => {}, getCachedGradient: (_k: string, make: () => CanvasGradient) => make(),
      } as unknown as EpisodeRenderContext;
      const ep = createMantaRicochetState(0, w, h);
      ep.ricochetLensAlpha = 1;
      drawMantaRicochetEpisode(ctx, rctx, ep, null, 0, 0, 1, 60, w, h, 0);
      return texts;
    };
    for (const [w, h, clog] of [[390, 844, false], [844, 390, false], [768, 1024, false], [1280, 800, true]] as const) {
      const texts = drawnTexts(w, h);
      const lens = mantaRicochetLensRect(w, h);
      const title = texts.find((t) => t.text.startsWith('MICRO CROSS-SECTION'));
      assert.deepEqual([title?.x, title?.y], [lens.x + 12, lens.y + 19], `${w}x${h}: title is not in the close-up's box`);
      assert.equal(texts.some((t) => t.text === '0.0% CLOG'), clog, `${w}x${h}: 0.0% CLOG`);
    }
  });

  it('Manta X-Ray labels make room for the close-up only on phones with space for them (manta-lens-mobile-telemetry-overlap)', () => {
    for (const [w, h] of [[390, 844], [360, 640], [844, 390], [667, 375], [640, 360]] as const) {
      assert.deepEqual(mantaXrayLabelExclusions({ ricochetLensAlpha: 1 }, w, h), h > w ? [mantaRicochetLensRect(w, h)] : [mantaTelemetryCardRect(w, h), mantaRicochetLensRect(w, h)], `${w}x${h}`);
      assert.deepEqual(mantaXrayLabelExclusions({ ricochetLensAlpha: 0 }, w, h), [h > w ? mantaPanels({ ricochetLensAlpha: 0 }, w, h).numbers!.rect : mantaTelemetryCardRect(w, h)], `${w}x${h}, close-up hidden`);
    }
    // No label fits between the close-up and the card at 568×320 (they piled up); wide screens keep their labels as they were
    for (const [w, h] of [[568, 320], [768, 1024], [1280, 800]] as const) {
      assert.deepEqual(mantaXrayLabelExclusions({ ricochetLensAlpha: 1 }, w, h), [mantaTelemetryCardRect(w, h)], `${w}x${h}`);
    }
  });

  it('keeps the Emerald Lens inset off the barreleye on upright phones (barreleye-lens-compact)', () => {
    const draw = (w: number, h: number) => {
      const texts: Array<{ text: string; x: number; y: number }> = [];
      const arcs: number[][] = [];
      const boxes: Array<{ x: number; y: number; w: number; h: number }> = [];
      const gradient = { addColorStop() {} };
      const known: Record<string, unknown> = {
        globalAlpha: 1,
        measureText: () => ({ width: 60 }),
        createLinearGradient: () => gradient,
        createRadialGradient: () => gradient,
        arc: (x: number, y: number, r: number) => arcs.push([x, y, r]),
        fillText: (text: string, x: number, y: number) => texts.push({ text, x, y }),
      };
      const ctx = new Proxy(known, { get: (t, k) => (k in t ? t[k as string] : () => {}) }) as unknown as CanvasRenderingContext2D;
      const rctx = {
        hudLayout: null, depthToY: () => 0, drawGlowSprite: () => {}, roundRect: () => {}, getCachedGradient: (_k: string, make: () => CanvasGradient) => make(),
        recordXrayPillRect: (r: { x: number; y: number; w: number; h: number }) => boxes.push(r),
      } as unknown as EpisodeRenderContext;
      drawBarreleyeEpisode(ctx, rctx, createBarreleyeState(0), null, 0, 0, 1, 0, w, h, 1);
      const at = (text: string) => {
        const t = texts.find((e) => e.text === text);
        return t ? [t.x, t.y] : null;
      };
      // The disc is the arc whose radius is the inset's own (74 wide, 60 upright)
      const disc = arcs.find((a) => a[2] === 60 || a[2] === 74) ?? null;
      return { at, disc, boxes };
    };
    for (const [w, h] of [[320, 568], [360, 640], [390, 844], [430, 932], [600, 960]] as const) {
      const { at, disc, boxes } = draw(w, h);
      assert.deepEqual(disc, [74, 180, 60], `${w}x${h}: disc`);
      assert.deepEqual([at('THROUGH THE'), at('EMERALD LENS')], [[74, 257], [74, 271]], `${w}x${h}: caption`);
      assert.deepEqual([at('475nm'), at('FILTER')], [[33, 217], [78, 217]], `${w}x${h}: labels`);
      assert.deepEqual(boxes.at(-1), { x: 14, y: 120, w: 120, h: 156 }, `${w}x${h}: box`);
    }
    for (const [w, h, cx, cy] of [[568, 320, 466, 145], [667, 375, 565, 200], [844, 390, 742, 215], [768, 1024, 666, 336], [1280, 800, 1178, 336]] as const) {
      const { at, disc, boxes } = draw(w, h);
      assert.deepEqual(disc, [cx, cy, 74], `${w}x${h}: disc`);
      assert.deepEqual(at('THROUGH THE EMERALD LENS'), [cx, cy + 92], `${w}x${h}: caption`);
      assert.deepEqual([at('475nm'), at('FILTER')], [[cx - 47, cy + 52], [cx + 10, cy + 52]], `${w}x${h}: labels`);
      assert.deepEqual(boxes.at(-1), barreleyeLensGeometry(w, h).rect, `${w}x${h}: box`);
    }
  });

  it('boxes around a tilted label leave its empty corners free (barreleye-dome-label-clearance)', () => {
    assert.deepEqual(tiltedLabelRects(100, 50, 140, 16, 0), [{ x: 30, y: 42, w: 140, h: 16 }]);
    const angle = -0.73;
    const rects = tiltedLabelRects(100, 50, 140, 16, angle);
    const holds = (x: number, y: number) => rects.some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    const dx = 70 * Math.cos(angle);
    const dy = 70 * Math.sin(angle);
    assert.ok(holds(100 + dx, 50 + dy) && holds(100 - dx, 50 - dy), 'both ends of the text are covered');
    assert.ok(!holds(100 + dx, 50 - dy) && !holds(100 - dx, 50 + dy), 'the two empty corners are free');
  });

  it('keeps badges and pop-ups off the barreleye labels and the Emerald Lens (barreleye-dome-label-clearance)', () => {
    type Box = { x: number; y: number; w: number; h: number };
    const holder = globalThis as unknown as { DOMMatrix?: unknown };
    const realMatrix = holder.DOMMatrix;
    holder.DOMMatrix = class {
      multiply() {
        return this;
      }
    };
    const gap = (a: Box, b: Box) =>
      Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), b.y - (a.y + a.h), a.y - (b.y + b.h));
    try {
      for (const [w, h] of [[360, 640], [390, 844], [667, 375], [844, 390], [768, 1024], [1280, 800]] as const) {
        const fishX = w < 640 ? 226 : 0.55 * w;
        const fishY = 0.45 * h;
        const hud: HudLayout =
          w < 640
            ? { viewportW: w, viewportH: h, topInset: 104, bottomInset: 106, obstacles: [{ x: 10, y: h - 106, w: w - 20, h: 96 }] }
            : h < 480
              ? { viewportW: w, viewportH: h, topInset: 42, bottomInset: 24, obstacles: [{ x: 14, y: h - 109, w: 148, h: 93 }, { x: w - 72, y: h - 72, w: 56, h: 56 }] }
              : { viewportW: w, viewportH: h, topInset: 60, bottomInset: 150, obstacles: [] };
        for (const pitch of [0, -0.25, -0.73]) {
          for (const heroInspect of [null, { s: 2, t: 1, px: 200, py: 400, dx: 195, dy: 380 }]) {
            const where = `${w}x${h}, pitch ${pitch}${heroInspect ? ', zoom' : ''}`;
            const texts: Array<{ text: string; y: number; px: number }> = [];
            const boxes: Box[] = [];
            const gradient = { addColorStop() {} };
            const fontPx = () => Number(/([\d.]+)px/.exec(String(known.font))?.[1]);
            const known: Record<string, unknown> = {
              globalAlpha: 1,
              font: '12px x',
              measureText: (t: string) => ({ width: (t.length * 7.4 * fontPx()) / 12 }),
              getTransform: () => ({}),
              createLinearGradient: () => gradient,
              createRadialGradient: () => gradient,
              fillText: (text: string, _x: number, y: number) => texts.push({ text, y, px: fontPx() }),
            };
            const ctx = new Proxy(known, { get: (t, k) => (k in t ? t[k as string] : () => {}) }) as unknown as CanvasRenderingContext2D;
            const rctx = {
              hudLayout: null, heroInspect, depthToY: () => fishY, drawGlowSprite: () => {}, roundRect: () => {}, getCachedGradient: (_k: string, make: () => CanvasGradient) => make(),
              recordXrayPillRect: (r: Box) => boxes.push(r),
            } as unknown as EpisodeRenderContext;
            drawBarreleyeEpisode(ctx, rctx, { ...createBarreleyeState(0), fishX, bodyPitchRad: pitch }, null, 0, 0, 1, 0, w, h, 1);

            const fishScale = 1.25; // as `drawBarreleyeEpisode` scales the fish
            const inv = 1 / (heroInspect?.s ?? 1);
            const labels = texts.filter((t) => t.text === 'FLUID SHIELD DOME' || t.text === '475nm FILTER');
            assert.equal(labels.length, 2, `${where}: labels drawn`);
            for (const label of labels) {
              const lx = 18 * fishScale;
              const ly = (label.y - 4 * inv) * fishScale;
              const cos = Math.cos(pitch);
              const sin = Math.sin(pitch);
              const c = applyHeroInspect(heroInspect, fishX + lx * cos - ly * sin, fishY + lx * sin + ly * cos);
              // The text keeps its screen size under the zoom, so its on-screen width does not grow.
              const textW = ((label.text.length * 7.4 * label.px) / 12 / inv) * fishScale;
              for (let i = 0; i <= 40; i++) {
                const d = (i / 40 - 0.5) * textW;
                const x = c.x + d * cos;
                const y = c.y + d * sin;
                const covered = boxes.some((r) => x >= r.x - 0.01 && x <= r.x + r.w + 0.01 && y >= r.y - 0.01 && y <= r.y + r.h + 0.01);
                assert.ok(covered, `${where}: ${label.text} is not covered at point ${i}`);
              }
            }
            if (heroInspect) {
              // The picture is hidden under the zoom, so it must not push badges and pop-ups away.
              const lens = barreleyeLensGeometry(w, h).rect;
              assert.ok(!boxes.some((r) => r.x === lens.x && r.y === lens.y && r.w === lens.w && r.h === lens.h), `${where}: hidden picture still reported`);
              continue;
            }

            assert.deepEqual(boxes.at(-1), barreleyeLensGeometry(w, h).rect, `${where}: picture`);
            const radius = w < 640 ? 64 : 84;
            for (const [dx, dy, badgeW] of [[32, -31, 170], [42, -45, 196], [26, -31, 198]] as const) {
              const anchorX = fishX + dx;
              const anchorY = fishY + dy;
              const badge = placeSpotlightBadge({ anchorX, anchorY, radius, badgeW, viewportWidth: w, viewportHeight: h, hud, exclusions: boxes });
              assert.equal(badge.fits, true, `${where}: badge ${badgeW} left out`);
              const [popup] = placePopupCallouts([{ rawX: anchorX, rawY: anchorY - 40, boxW: badgeW + 50 }], w, h, { hud, exclusions: [...boxes, badge.rect] });
              assert.ok(popup, `${where}: pop-up left out`);
              for (const box of boxes) {
                assert.ok(gap(badge.rect, box) >= HUD_PILL_PAD - 0.02, `${where}: badge ${badgeW} on a label or the picture`);
                assert.ok(gap(popup.rect, box) >= HUD_PILL_PAD - 0.02, `${where}: pop-up ${badgeW + 50} on a label or the picture`);
              }
            }
          }
        }
      }
    } finally {
      holder.DOMMatrix = realMatrix;
    }
  });

  it('keeps a gap between the readouts and the badges at the top of the hammerhead story (quick-fixes-20261224)', () => {
    const badgeTop = (topInset: number): number =>
      realSpeedBadgeY({ topInset, bottomInset: 0, obstacles: [], viewportW: 390, viewportH: 844 }) - 11;
    assert.ok(badgeTop(104) >= 104 + HUD_PILL_PAD);
    assert.ok(badgeTop(130) >= 130 + HUD_PILL_PAD);
    assert.deepEqual(scanSources('ts/render/episodes/pelagicHunters', 'badgeCenterX, 112'), [], 'no fixed height');
  });

  it('leaves out a label that the open voice panel parts from its organ on landscape phones (quick-fixes-20261224)', () => {
    const voicePanel = { x: 308, y: 187, w: 360, h: 119 };
    const pill = (text: string, organX: number, slotX: number, y = 240) =>
      ({ organ: { x: organX, y }, slot: { x: slotX, y }, text, color: '#fff', bw: 110 });
    const pills = [pill('near', 200, 180), pill('pushed', 290, 700), pill('right side', 740, 760, 120)];
    const texts = (viewportW: number, viewportH: number, open: boolean): string[] =>
      layoutXrayOrganPills(pills, viewportW, viewportH, {
        hud: { topInset: 52, bottomInset: 24, obstacles: open ? [voicePanel] : [], ...(open && { voicePanel }), viewportW, viewportH },
      }).map((p) => p.text);
    assert.deepEqual(texts(844, 390, true), ['near', 'right side']);
    assert.deepEqual(texts(844, 390, false), ['near', 'pushed', 'right side'], 'back once the panel closes');
    assert.equal(texts(1280, 800, true).length, 3, 'only on landscape phones');
  });

  it('landscape phone voice panel opens left of every right-side Tier 4 card (gannet-landscape-telemetry-overlap)', () => {
    const css = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'styles', '08-voice-landscape.css'), 'utf8');
    const rule = /\n {2}\.story-card\.is-voice-active \.voice-qa-panel:not\(\.hidden\) \{([^}]*)\}/.exec(css)?.[1] ?? '';
    const right = Number(/right:\s*max\((\d+)px/.exec(rule)?.[1]);
    for (const [w, h] of [[915, 412], [844, 390], [667, 375]] as const) {
      const cards = {
        bluefin: bluefinEngineCardRect(w, h), sailfish: sailfishHuntCardRect(w, h), octopus: octopusBroodCardRect(w, h),
        humboldt: humboldtCardRect(w, h), larvacean: larvaceanCardRect(w, h), coral: coralSpawningCardRect(w, h),
        dolphin: dolphinHuntCardRect(w, h), swordfish: swordfishTempPanelRect(w, h), gannet: gannetTelemetryCardRect(w, h),
        cuttlefish: cuttlefishTelemetryCardRect(w, h), mantis: mantisTelemetryCardRect(w, h), manta: mantaTelemetryCardRect(w, h),
        electricRay: electricRayTelemetryCardRect(w, h), iguana: iguanaThermometerRect(w, h),
      };
      for (const [name, r] of Object.entries(cards)) {
        assert.ok(w - right <= r.x - HUD_PILL_PAD, `${name} at ${w}x${h}: panel ends at ${w - right}, card starts at ${r.x}`);
      }
    }
  });

  it('moves a label sideways when two cannot stack between the top bar and a Tier 4 card (gannet-landscape-telemetry-overlap)', () => {
    const [w, h] = [844, 390];
    const card = gannetTelemetryCardRect(w, h);
    const vitals = { x: 14, y: 281, w: 148, h: 93 };
    const kame = { x: 772, y: 318, w: 56, h: 56 };
    const voicePanel = { x: 308, y: 187, w: 360, h: 119 };
    for (const obstacles of [[vitals, kame], [vitals, kame, voicePanel]]) {
      const hud: HudLayout = { viewportW: w, viewportH: h, topInset: 42, bottomInset: 24, obstacles };
      for (let heroX = 380; heroX <= 800; heroX += 5) {
        for (let heroY = 0; heroY <= 200; heroY += 10) {
          const placed = layoutXrayOrganPills(
            [
              { organ: { x: heroX, y: heroY }, slot: { x: heroX + 114, y: heroY - 34 }, text: 'Chest Airbags: Ready', color: '#38e8ff', bw: 135 },
              { organ: { x: heroX + 50, y: heroY }, slot: { x: heroX + 168, y: heroY - 72 }, text: 'Sealed Nostrils • Goggles ON', color: '#a5f3fc', bw: 182 },
              { organ: { x: heroX - 20, y: heroY }, slot: { x: heroX - 144, y: heroY + 28 }, text: '♥ 162 bpm', color: '#ff5c7c', bw: 74 },
              { organ: { x: heroX - 40, y: heroY }, slot: { x: heroX - 164, y: heroY - 26 }, text: 'Lungs • 1.0 atm', color: '#ff9ab6', bw: 104 },
            ],
            w,
            h,
            { hud, exclusions: [card] }
          );
          placed.forEach((a, i) => {
            for (const o of [...obstacles, card]) {
              assert.equal(pillHitsRect(a.lx, a.ly, a.bw, a.bh, o, HUD_PILL_PAD - 0.01), false, `${a.text} on a HUD card, hero ${heroX},${heroY}`);
            }
            for (const b of placed.slice(i + 1)) {
              const overlaps = Math.abs(a.lx - b.lx) < (a.bw + b.bw) / 2 && Math.abs(a.ly - b.ly) < a.bh;
              assert.equal(overlaps, false, `${a.text} over ${b.text}, hero ${heroX},${heroY}`);
            }
          });
        }
      }
    }
  });

  it('keeps layoutXrayOrganPills and placePopupCallouts clear of vitals & Kame in landscape phone', () => {
    const w = 915;
    const h = 412;
    const vitalsRect = { x: 14, y: 299, w: 148, h: 97 };
    const kameRect = { x: 843, y: 340, w: 56, h: 56 };
    const hud: HudLayout = {
      viewportW: w,
      viewportH: h,
      topInset: 42,
      bottomInset: 24,
      obstacles: [vitalsRect, kameRect],
    };

    const metrics = xrayPillMetrics(w, h);
    assert.equal(metrics.height, 20, 'landscape phone must use 20px compact X-Ray pills');
    assert.equal(hudFallbackBottomInset(w, h), 24);

    const pills = layoutXrayOrganPills(
      [
        { organ: { x: 90, y: 340 }, slot: { x: 88, y: 345 }, text: 'Ink • Ready', color: '#38e8ff', bw: 110 },
        { organ: { x: 860, y: 360 }, slot: { x: 855, y: 365 }, text: 'Tail Fin', color: '#fde047', bw: 90 },
      ],
      w,
      h,
      { hud }
    );
    assert.equal(pills.length, 2);
    for (const p of pills) {
      assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, vitalsRect, HUD_PILL_PAD), false);
      assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, kameRect, HUD_PILL_PAD), false);
    }

    const popups = placePopupCallouts(
      [
        { rawX: 80, rawY: 360, boxW: 110, boxH: 26 },
        { rawX: 860, rawY: 360, boxW: 100, boxH: 26 },
      ],
      w,
      h,
      { hud }
    );
    assert.ok(popups[0] !== null && popups[1] !== null);
    for (const pop of popups) {
      assert.ok(pop !== null);
      assert.ok(pop.cy >= 52 && pop.cy <= h - 24);
      assert.equal(pillHitsRect(pop.cx, pop.cy, pop.w, pop.h, vitalsRect, HUD_PILL_PAD), false);
      assert.equal(pillHitsRect(pop.cx, pop.cy, pop.w, pop.h, kameRect, HUD_PILL_PAD), false);
    }
  });

  it('starts every upright-phone side card and lens at least 16 px below the 104 px readouts (phone-fixes)', () => {
    const sideCardIds = [
      'gannet_plunge_dive',
      'cuttlefish_hypnosis',
      'mantis_shrimp_strike',
      'electric_ray_battery',
      'iguana_cold_dive',
      'swordfish_bullet_time',
      'sailfish_invisible_sword',
      'octopus_long_watch',
      'humboldt_squid_double_life',
      'larvacean_mucus_palace',
      'coral_spawning',
      'dolphin_mud_ring',
    ] as const;
    for (const [w, h] of [[390, 844], [432, 861], [320, 568]] as const) {
      for (const id of sideCardIds) {
        const ep = createEpisodeTripState(id, 'whale', { viewportWidth: w }).episode as SideCardEpisode;
        const small = sideCardRect({ ...ep, sideCardOpen: false }, w, h);
        const full = sideCardRect({ ...ep, sideCardOpen: true }, w, h);
        assert.ok(small.y >= 120, `${id} small at ${w}x${h}: y=${small.y}`);
        assert.ok(full.y >= 120, `${id} opened at ${w}x${h}: y=${full.y}`);
      }
      assert.ok(dvmCardRect(w, h).y >= 120, `dvm card at ${w}x${h}`);
      assert.ok(mantaTelemetryCardRect(w, h).y >= 120, `manta card at ${w}x${h}`);
      assert.ok(mantaRicochetLensRect(w, h).y >= 120, `manta lens at ${w}x${h}`);
      assert.ok(barreleyeLensGeometry(w, h).rect.y >= 120, `barreleye lens at ${w}x${h}`);
    }
    assert.equal(dvmBellyGlowLabel(0.1), 'Faint');
    assert.equal(dvmBellyGlowLabel(0.55), 'Brighter');
    assert.equal(dvmBellyGlowLabel(0.9), 'Bright');
    assert.equal(dvmCardRect(1280, 800).y, 264);

    // DVM echo callout and depth marker labels stay clear of dvmCardRect on upright phones
    const phoneCard = dvmCardRect(390, 844);
    const echo = dvmEchoCalloutPos(195, 270, 50, 330, 390, 844, true);
    assert.ok(
      echo.ly - 12 >= phoneCard.y + phoneCard.h + 8 || echo.lx + 165 <= phoneCard.x - 8,
      `DVM echo callout must clear fixed card: echo=${JSON.stringify(echo)} card=${JSON.stringify(phoneCard)}`
    );
    const markerX = depthMarkerLabelX(390, 156, 165, [phoneCard]);
    assert.ok(
      markerX !== null && markerX + 82.5 <= phoneCard.x - 6,
      `Depth marker label shifts left of DVM card: markerX=${markerX}, card.x=${phoneCard.x}`
    );
    assert.equal(depthMarkerLabelX(390, 156, 260, [phoneCard]), null, 'Too-wide depth marker label hides while crossing card');
  });

  it('draws the DVM status card after the water surface waves', async () => {
    await new Promise<void>((resolve) => {
      if (ensureEpisodeChunk('dvm', resolve)) resolve();
    });
    const order: string[] = [];
    const grad = { addColorStop: () => {} };
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (own, key) => {
        if (key === 'measureText') return (t: string) => ({ width: t.length * 7 });
        if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => grad;
        if (key === 'fillText') {
          return (t: string) => {
            if (t === 'Belly glow') order.push('dvm_card');
          };
        }
        return own[key as string] ?? (() => {});
      },
    }) as unknown as CanvasRenderingContext2D;

    const width = 390;
    const height = 844;
    const state = createEpisodeTripState('dvm', 'whale', { viewportWidth: width });
    state.xrayMode = true;
    state.cameraDepth = 51;
    state.pxPerMeter = 4.5;

    const renderer = Object.create(OceanRenderer.prototype) as Record<string, unknown>;
    const depthToY = (d: number, camD: number, pxPerM: number): number =>
      (OceanRenderer.prototype as unknown as { depthToY: (a: number, b: number, c: number) => number }).depthToY.call(
        renderer,
        d,
        camD,
        pxPerM
      );
    const noop = () => {};
    Object.assign(renderer, {
      ctx,
      width,
      height,
      dpr: 1,
      xrayAlpha: 1,
      lastRenderTime: 0,
      activeInspectZoom: 1,
      activeXrayPillOpacity: 1,
      cinemaMode: false,
      prefersReducedMotion: true,
      touchOnly: false,
      snowflakes: [],
      marineSnow: [],
      depthSnow: [],
      bioCloud: [],
      icebergs: [],
      birds: [],
      glowSpriteCache: new Map(),
      localGradCache: new Map(),
      parsedRgbCache: new Map(),
      cachedOceanGrad: null,
      cachedOceanGradKey: '',
      cachedSkyGrad: null,
      cachedSkyGradKey: '',
      cachedVignetteGrad: null,
      cachedVignetteGradKey: '',
      cachedZoneLineGrad: null,
      cachedZoneLineWidth: -1,
      _placedXrayPillRects: [],
      _pendingSceneLabels: [],
      _pendingSceneExclusions: [],
      _lastSpotlightRect: null,
      _hudLayout: null,
      _sceneLabels: new SceneLabelManager(),
      _splashLockedSlots: new WeakMap(),
      _activeSpeciesKey: null,
      _activeSceneCtxKey: '',
      _activeSceneTimeSec: 0,
      _episodeInspect: null,
      _episodeInspectBadge: null,
      episodeRenderCtx: {
        hudLayout: null,
        recordXrayPillRect: noop,
        enqueueSceneLabel: noop,
        addSceneExclusion: noop,
        speciesKey: 'dvm',
        sceneTimeSec: 0,
        sceneCtxKey: '',
        heroInspect: null,
        heroInspectBadge: null,
        dpr: 1,
        reducedMotion: true,
        depthSnow: [],
        depthToY,
        drawGlowSprite: noop,
        roundRect: noop,
        getCachedGradient: () => grad,
      },
      _layerDeps: {
        xrayAlpha: 1,
        hudLayout: null,
        prefersReducedMotion: true,
        birds: [],
        icebergs: [],
        snowflakes: [],
        marineSnow: [],
        cachedSkyGrad: null,
        cachedSkyGradKey: '',
        cachedZoneLineGrad: null,
        cachedZoneLineWidth: -1,
        depthToY,
        getCachedGradient: () => grad,
        drawGlowSprite: noop,
      },
      _drawSurfaceWaves: (...args: unknown[]) => {
        order.push('surface_waves');
        (OceanRenderer.prototype as unknown as { _drawSurfaceWaves: (...a: unknown[]) => void })._drawSurfaceWaves.apply(
          renderer,
          args
        );
      },
    });

    (OceanRenderer.prototype as unknown as { _renderFrame: (s: typeof state) => void })._renderFrame.call(
      renderer,
      state
    );
    assert.deepEqual(order, ['surface_waves', 'dvm_card']);
  });
});
