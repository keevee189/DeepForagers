import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EPISODE_CATALOG } from '../ts/episodes.js';
import { hammerheadHeartWords } from '../ts/episodes/hammerheadBreathHold.js';
import { iguanaHeartWords, iguanaSaltGlandWords } from '../ts/episodes/iguanaColdDive.js';
import { DIVER_SPECS } from '../ts/divers.js';
import { createDiveTripState, createEpisodeTripState, createSimRuntime, seekEpisodeToChapter } from '../ts/simEngine.js';
import {
  hasSideCard,
  phoneOnlySmallCard,
  phoneOnlySmallCardRect,
  shownCanvasExclusions,
  sideCardRect,
  smallSideCard,
} from '../ts/render/sideCards.js';
import { divePhonePanel } from '../ts/render/divePanels.js';
import { bluefinEngineCardRects, penguinAirCoatLabel } from '../ts/render/divers.js';
import { brinePoolXrayCardLayout, brinePoolXrayCardRects } from '../ts/render/episodes/polarAbyssal/brinePool.js';
import { hydrothermalBadgeRect } from '../ts/render/episodes/polarAbyssal/hydrothermal.js';
import { barreleyeLensGeometry } from '../ts/render/episodesShared.js';
import {
  UPRIGHT_PHONE_PANEL_TOP_PX,
  layoutXrayOrganPills,
  placeSpotlightBadge,
} from '../ts/render/hudLayout.js';
import { formatPanelAriaLabel } from '../ts/ui/scenePanels.js';

/** Exhaustive mobile panel exceptions: every story not here MUST have a phone panel. */
const UPRIGHT_EXCEPTIONS: Readonly<Record<string, string>> = {
  orca_wave_wash: 'Upright .mobile-telemetry-bar already shows Pass, Crest and Floe %',
};

const SPECIAL_MOBILE_PANELS = new Set(['manta_ricochet', 'dvm']);

function rectsOverlap(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number }
): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** `plans/features/phone-view` §4 & `plans/features/mobile-panels`: every desktop panel has a mobile panel. */
describe('side cards on an upright phone', () => {
  const KINDS = [
    'gannet_plunge_dive', 'cuttlefish_hypnosis', 'mantis_shrimp_strike', 'electric_ray_battery', 'iguana_cold_dive', 'swordfish_bullet_time',
    'sailfish_invisible_sword', 'octopus_long_watch', 'humboldt_squid_double_life', 'larvacean_mucus_palace', 'coral_spawning', 'dolphin_mud_ring',
    'hammerhead_breath_hold',
  ] as const;

  for (const kind of KINDS) {
    it(`${kind}: small at the top right, grows from the same corner`, () => {
      for (const [w, h] of [[320, 568], [360, 640], [390, 844], [430, 932]] as const) {
        const state = createEpisodeTripState(kind, 'whale', { viewportWidth: w });
        const runtime = createSimRuntime();
        for (const chapter of [0, 1, 2, 3] as const) {
          seekEpisodeToChapter(state, chapter, { viewportWidth: w, pxPerMeter: 4.5 }, runtime);
          const ep = state.episode;
          assert.ok(hasSideCard(ep));
          const { rows } = smallSideCard(ep);
          assert.ok(rows.length >= 1 && rows.length <= 3 && rows.every((r) => r.value), `${kind} ch ${chapter + 1}: one to three numbers`);
          ep.sideCardOpen = false;
          const small = sideCardRect(ep, w, h);
          ep.sideCardOpen = true;
          const full = sideCardRect(ep, w, h);
          assert.ok(small.h >= 44 && small.w >= 44, 'large enough for a finger');
          assert.ok(small.h < full.h, 'the full card is taller');
          assert.ok(small.y === UPRIGHT_PHONE_PANEL_TOP_PX && full.y === UPRIGHT_PHONE_PANEL_TOP_PX && Math.abs(small.x + small.w - full.x - full.w) <= 2, 'the same corner');
          assert.ok(small.x >= 0 && full.x >= 0, 'on screen');
        }
      }
    });
  }

  it('keeps the full card, and its place, on every other screen', () => {
    const { episode } = createEpisodeTripState('mantis_shrimp_strike', 'whale', { viewportWidth: 1280 });
    assert.ok(hasSideCard(episode));
    for (const [w, h] of [[1280, 800], [768, 1024], [844, 390]] as const) {
      const card = sideCardRect(episode, w, h);
      assert.deepEqual([card.w, card.h], [152, 204], `${w}x${h}`);
    }
  });
});

describe('mobile-panels parity & exclusions', () => {
  it('covers every EPISODE_CATALOG story on both upright and sideways phones (or lists an exception)', () => {
    for (const id of Object.keys(EPISODE_CATALOG) as Array<keyof typeof EPISODE_CATALOG>) {
      const state = createEpisodeTripState(id, 'whale', { viewportWidth: 390 });
      const ep = state.episode;
      assert.ok(ep, `${id} should create an episode state`);

      if (SPECIAL_MOBILE_PANELS.has(id)) continue;

      const uprightOk =
        hasSideCard(ep) ||
        phoneOnlySmallCard(ep, 390, 844) !== null ||
        Boolean(UPRIGHT_EXCEPTIONS[id]);
      assert.ok(uprightOk, `${id} has no upright-phone mobile panel and is not in UPRIGHT_EXCEPTIONS`);

      const sidewaysOk = hasSideCard(ep) || phoneOnlySmallCard(ep, 844, 390) !== null;
      assert.ok(sidewaysOk, `${id} has no sideways-phone mobile panel`);
    }
  });

  it('keeps phone-only story panel values synced with desktop state across all 4 chapters', () => {
    const kinds = [
      'blue_whale_gulp',
      'whalefall',
      'bubble_net',
      'orca_wave_wash',
      'thresher_whip',
      'barreleye_thief',
      'brinicle',
      'brine_pool',
      'hydrothermal',
    ] as const;

    for (const kind of kinds) {
      const state = createEpisodeTripState(kind, 'whale', { viewportWidth: 390 });
      const runtime = createSimRuntime();
      for (const chapter of [0, 1, 2, 3] as const) {
        seekEpisodeToChapter(state, chapter, { viewportWidth: 390, pxPerMeter: 4.5 }, runtime);
        const ep = state.episode!;
        const w = kind === 'orca_wave_wash' ? 844 : 390;
        const h = kind === 'orca_wave_wash' ? 390 : 844;
        const card = phoneOnlySmallCard(ep, w, h);
        const rect = phoneOnlySmallCardRect(ep, w, h);
        assert.ok(card && rect, `${kind} ch ${chapter + 1}: expected phone panel at ${w}x${h}`);
        assert.ok(card.rows.length >= 1 && card.rows.length <= 2, `${kind}: at most two rows`);
        assert.ok(rect.x >= 0 && rect.x + rect.w <= w && rect.y >= 0 && rect.y + rect.h <= h, `${kind}: on screen`);

        // Must appear in shownCanvasExclusions when sideCard=true
        const ex = shownCanvasExclusions(ep, w, h, true);
        assert.ok(
          ex.some((r) => r.x === rect.x && r.y === rect.y && r.w === rect.w && r.h === rect.h),
          `${kind}: panel rect must be in shownCanvasExclusions`
        );

        // Spot-check exact parity with EpisodeState fields
        if (ep.kind === 'blue_whale_gulp') {
          assert.equal(card.rows[0]?.value, `${Math.round(ep.heartBpm)} bpm`);
          assert.equal(card.rows[1]?.value, `${ep.speedMps.toFixed(1)} m/s`);
        } else if (ep.kind === 'whalefall') {
          assert.equal(card.rows[0]?.value, ep.timeLapseLabel);
        } else if (ep.kind === 'bubble_net') {
          assert.equal(card.rows[0]?.value, `${ep.boyleExpansionFactor.toFixed(1)}× bigger`);
        } else if (ep.kind === 'orca_wave_wash') {
          assert.equal(card.rows[0]?.value, `${Math.round(ep.floeRemainingPct)}%`);
          assert.equal(phoneOnlySmallCard(ep, 390, 844), null, 'orca_wave_wash skips upright panel');
        } else if (ep.kind === 'thresher_whip') {
          assert.equal(card.rows[0]?.value, `${Math.round(ep.tipSpeedKmh)} km/h`);
        } else if (ep.kind === 'barreleye_thief') {
          assert.equal(card.rows[0]?.value, `${Math.round(ep.eyePitchDeg)}°`);
        } else if (ep.kind === 'brinicle') {
          assert.equal(card.rows[0]?.value, `${ep.brineTempC.toFixed(1)}°C`);
          assert.equal(card.rows[1]?.value, `${Math.round(ep.brineSalinityPsu)} PSU`);
        } else if (ep.kind === 'brine_pool') {
          assert.equal(card.rows[0]?.value, `${Math.round(ep.brineSalinityPsu)} PSU`);
        } else if (ep.kind === 'hydrothermal') {
          assert.equal(card.rows[0]?.value, `${Math.round(ep.orificeTempC)}°C`);
        }
      }
    }
  });

  it('keeps Barreleye lens and small panel apart on upright and sideways phones', () => {
    const { episode } = createEpisodeTripState('barreleye_thief', 'whale', { viewportWidth: 320 });
    for (const [w, h] of [[320, 568], [390, 844], [844, 390], [740, 360]] as const) {
      const lens = barreleyeLensGeometry(w, h).rect;
      const card = phoneOnlySmallCardRect(episode!, w, h);
      assert.ok(card);
      assert.equal(rectsOverlap(lens, card), false, `${w}x${h}: lens and card must not overlap`);
    }
  });

  it('keeps Brine Pool X-Ray cards and Hydrothermal badge clear of phone panel on sideways phones', () => {
    const brine = createEpisodeTripState('brine_pool', 'whale', { viewportWidth: 844 });
    const brineEp = brine.episode!;
    assert.equal(brineEp.kind, 'brine_pool');
    const brinePanel = phoneOnlySmallCardRect(brineEp, 844, 390);
    assert.ok(brinePanel);
    const { seaCard, brineCard } = brinePoolXrayCardRects(
      brineEp,
      844,
      390,
      540,
      280,
      54,
      195,
      52,
      [],
      true
    );
    assert.equal(rectsOverlap(seaCard, brinePanel), false, 'Brine Pool seawater card must clear Salt panel');
    assert.equal(rectsOverlap(brineCard, brinePanel), false, 'Brine Pool brine card must clear Salt panel');

    const vent = createEpisodeTripState('hydrothermal', 'whale', { viewportWidth: 844 });
    const ventEp = vent.episode!;
    assert.equal(ventEp.kind, 'hydrothermal');
    const ventPanel = phoneOnlySmallCardRect(ventEp, 844, 390);
    assert.ok(ventPanel);
    const { rect: badgeRect } = hydrothermalBadgeRect(ventEp, 422, 310, 210, 844, 390, 52, 24);
    assert.equal(rectsOverlap(badgeRect, ventPanel), false, 'Hydrothermal badge must clear Vent panel');
  });

  it('uses short Brine Pool X-Ray cards inside the screen on narrow phones without touching each other or the Salt card', () => {
    const phoneSizes = [
      [568, 320],
      [667, 375],
      [844, 390],
      [375, 667],
      [390, 844],
    ] as const;

    for (const [w, h] of phoneSizes) {
      const state = createEpisodeTripState('brine_pool', 'whale', { viewportWidth: w });
      const ep = state.episode!;
      assert.equal(ep.kind, 'brine_pool');
      const saltCard = phoneOnlySmallCardRect(ep, w, h);
      assert.ok(saltCard, `${w}x${h}: Salt card expected`);
      const centerX = w * 0.5;
      const rightShoreX = centerX + ep.poolHalfWidthPx;
      const haloclineY = h * 0.5;
      const topInset = w < h ? 88 : 52;
      const layout = brinePoolXrayCardLayout(ep, w, h, centerX, rightShoreX, haloclineY, topInset, [], true);

      assert.equal(layout.compact, true, `${w}x${h}: should use short cards`);
      assert.equal(layout.seaTitle, 'OCEAN');
      assert.equal(layout.seaStats, `${ep.ambientSalinityPsu} PSU · O₂ OK`);
      assert.equal(layout.brineTitle, 'BRINE');
      assert.equal(layout.brineStats, `${ep.brineSalinityPsu} PSU · 0% O₂`);

      for (const [name, card] of [['seaCard', layout.seaCard], ['brineCard', layout.brineCard]] as const) {
        assert.ok(card.x >= 0, `${w}x${h} ${name}: left edge on screen (x=${card.x})`);
        assert.ok(card.x + card.w <= w - 12, `${w}x${h} ${name}: ends at least 12px before right edge (${card.x + card.w} vs ${w - 12})`);
        assert.ok(card.y >= 0 && card.y + card.h <= h, `${w}x${h} ${name}: vertically on screen`);
        assert.equal(rectsOverlap(card, saltCard), false, `${w}x${h} ${name}: must not touch Salt card`);
      }
      assert.equal(rectsOverlap(layout.seaCard, layout.brineCard), false, `${w}x${h}: sea and brine cards must not touch`);
    }
  });

  it('keeps long Brine Pool X-Ray cards and their places at 932x430 and 1280x800', () => {
    for (const [w, h] of [[932, 430], [1280, 800]] as const) {
      const state = createEpisodeTripState('brine_pool', 'whale', { viewportWidth: w });
      const ep = state.episode!;
      assert.equal(ep.kind, 'brine_pool');
      const centerX = w * 0.5;
      const rightShoreX = centerX + ep.poolHalfWidthPx;
      const haloclineY = h * 0.5;
      const topInset = h <= 500 ? 52 : 92;
      const sideShown = w <= 640 || (w > h && h <= 500);
      const layout = brinePoolXrayCardLayout(ep, w, h, centerX, rightShoreX, haloclineY, topInset, [], sideShown);

      assert.equal(layout.compact, false, `${w}x${h}: should keep long cards`);
      assert.equal(layout.seaTitle, 'OCEAN SEAWATER (ABOVE FRONTIER)');
      assert.equal(layout.brineTitle, 'ANOXIC BRINE LAKE · SALT BEATS HEAT');
      assert.equal(
        layout.seaStats,
        `${ep.ambientSalinityPsu} PSU · ${ep.ambientTempC.toFixed(1)}°C · ${ep.ambientDensityKgM3} kg/m³ · O₂ OK`
      );
      assert.equal(
        layout.brineStats,
        `${ep.brineSalinityPsu} PSU · ${ep.brineTempC.toFixed(1)}°C · ${ep.brineDensityKgM3} kg/m³ · 0% O₂`
      );

      const expectedX = Math.max(centerX + 132, Math.min(w - layout.seaCard.w - 24, rightShoreX + 52));
      assert.equal(layout.seaCard.x, expectedX, `${w}x${h}: long card x matches original placement`);
      assert.equal(layout.brineCard.x, expectedX, `${w}x${h}: long card x matches original placement`);
      assert.ok(layout.seaCard.x + layout.seaCard.w <= w - 6, `${w}x${h}: ends at least 6px before right edge`);
    }
  });

  it('keeps placeSpotlightBadge and layoutXrayOrganPills clear of phone panels at 390x844 and 844x390', () => {
    const viewports = [[390, 844], [844, 390]] as const;
    const stories = [
      'blue_whale_gulp',
      'barreleye_thief',
      'brine_pool',
      'hydrothermal',
      'hammerhead_breath_hold',
    ] as const;

    for (const [w, h] of viewports) {
      const hud = {
        topInset: w < h ? 88 : 52,
        bottomInset: w < h ? 140 : 24,
        obstacles: [],
        viewportW: w,
        viewportH: h,
      };
      for (const kind of stories) {
        const s = createEpisodeTripState(kind, 'whale', { viewportWidth: w });
        const ep = s.episode!;
        const panelRect = hasSideCard(ep) ? sideCardRect(ep, w, h) : phoneOnlySmallCardRect(ep, w, h);
        assert.ok(panelRect, `${kind} ${w}x${h}: expected panel rect`);
        const exclusions = shownCanvasExclusions(ep, w, h, true);

        const badge = placeSpotlightBadge({
          anchorX: panelRect.x - 10,
          anchorY: panelRect.y + panelRect.h / 2,
          radius: 20,
          badgeW: 120,
          viewportWidth: w,
          viewportHeight: h,
          hud,
          exclusions,
        });
        if (badge.fits) {
          assert.equal(
            rectsOverlap(badge.rect, panelRect),
            false,
            `${kind} ${w}x${h}: spotlight badge must not overlap phone panel`
          );
        }

        const pills = layoutXrayOrganPills(
          [
            {
              organ: { x: panelRect.x, y: panelRect.y + panelRect.h / 2 },
              slot: { x: panelRect.x + panelRect.w / 2, y: panelRect.y + panelRect.h / 2 },
              text: 'Test Organ',
              color: '#7dd3fc',
              bw: 96,
            },
          ],
          w,
          h,
          { hud, exclusions }
        );
        for (const p of pills) {
          const pillRect = { x: p.lx - p.bw / 2, y: p.ly - p.bh / 2, w: p.bw, h: p.bh };
          assert.equal(
            rectsOverlap(pillRect, panelRect),
            false,
            `${kind} ${w}x${h}: X-Ray pill must not overlap phone panel`
          );
        }
      }

      for (const species of ['bluefin_tuna', 'penguin', 'whale'] as const) {
        const d = createDiveTripState(species, 'typical', { viewportWidth: w });
        const panel = divePhonePanel(d, w, h);
        if (!panel) continue;
        const badge = placeSpotlightBadge({
          anchorX: panel.rect.x - 10,
          anchorY: panel.rect.y + panel.rect.h / 2,
          radius: 20,
          badgeW: 110,
          viewportWidth: w,
          viewportHeight: h,
          hud,
          exclusions: [panel.rect],
        });
        if (badge.fits) {
          assert.equal(
            rectsOverlap(badge.rect, panel.rect),
            false,
            `${species} ${w}x${h}: dive spotlight badge must not overlap phone panel`
          );
        }
        const pills = layoutXrayOrganPills(
          [
            {
              organ: { x: panel.rect.x, y: panel.rect.y + panel.rect.h / 2 },
              slot: { x: panel.rect.x + panel.rect.w / 2, y: panel.rect.y + panel.rect.h / 2 },
              text: 'Heart',
              color: '#f87171',
              bw: 72,
            },
          ],
          w,
          h,
          { hud, exclusions: [panel.rect] }
        );
        for (const p of pills) {
          const pillRect = { x: p.lx - p.bw / 2, y: p.ly - p.bh / 2, w: p.bw, h: p.bh };
          assert.equal(
            rectsOverlap(pillRect, panel.rect),
            false,
            `${species} ${w}x${h}: dive X-Ray pill must not overlap phone panel`
          );
        }
      }
    }
  });

  it('omits redundant aria-label prefix when a single-row panel name matches its row label', () => {
    assert.equal(formatPanelAriaLabel('Air coat', [{ label: 'Air coat', value: 'sealed' }]), 'Air coat: sealed');
    assert.equal(formatPanelAriaLabel('Ice floe', [{ label: 'Ice floe', value: '100%' }]), 'Ice floe: 100%');
    assert.equal(formatPanelAriaLabel('Tail speed', [{ label: 'Tail speed', value: '34 km/h' }]), 'Tail speed: 34 km/h');
    assert.equal(
      formatPanelAriaLabel('Brine salinity', [{ label: 'Salt', value: '165 PSU' }]),
      'Brine salinity: Salt 165 PSU'
    );
  });

  it('shows Hammerhead small card on sideways phones (2 rows) and tappable full card upright', () => {
    const state = createEpisodeTripState('hammerhead_breath_hold', 'whale', { viewportWidth: 844 });
    const ep = state.episode;
    assert.ok(hasSideCard(ep));
    const sideways = sideCardRect(ep, 844, 390);
    assert.ok(sideways.h <= 60, 'sideways hammerhead stays compact');
    assert.equal(smallSideCard(ep).rows[0]?.label, 'Heart');
    assert.equal(smallSideCard(ep).rows[1]?.label, 'Core');
    assert.equal(hammerheadHeartWords(44), 'normal');
    assert.equal(hammerheadHeartWords(18), 'slow');
  });

  it('provides word helpers for Iguana heart and salt gland and Penguin air coat', () => {
    assert.equal(iguanaHeartWords(true), 'slow');
    assert.equal(iguanaHeartWords(false), 'normal');
    assert.equal(iguanaSaltGlandWords(0.4, -1), 'filling');
    assert.equal(iguanaSaltGlandWords(0.95, -1), 'full');
    assert.equal(iguanaSaltGlandWords(0.2, 0.5), 'empty');

    const peng = createDiveTripState('penguin', 'typical', { viewportWidth: 390 });
    peng.whale.microBubbleBoost = 0;
    assert.equal(penguinAirCoatLabel(peng.whale), 'sealed');
    peng.whale.microBubbleBoost = 0.8;
    assert.equal(penguinAirCoatLabel(peng.whale), '2× boost');
  });

  it('covers all 8 divers on sideways phones (X-Ray on/off) and handles Tuna/Penguin upright', () => {
    for (const species of Object.keys(DIVER_SPECS) as Array<keyof typeof DIVER_SPECS>) {
      for (const xrayMode of [false, true]) {
        const s = createDiveTripState(species, 'typical', { viewportWidth: 844, xrayMode });
        const panel = divePhonePanel(s, 844, 390);
        assert.ok(panel, `${species} sideways xray=${xrayMode}: must show vitals panel`);
        assert.equal(panel.tappable, false);
        assert.equal(panel.rows[0]?.label, 'O₂');
        assert.equal(panel.rows[1]?.label, 'Heart');
        if (species === 'bluefin_tuna') {
          assert.equal(panel.rows.length, 3);
          assert.equal(panel.rows[2]?.label, '2nd Dorsal');
        } else if (species === 'penguin') {
          assert.equal(panel.rows.length, 3);
          assert.equal(panel.rows[2]?.label, 'Air coat');
        } else {
          assert.equal(panel.rows.length, 2);
        }
        assert.ok(panel.rect.x >= 0 && panel.rect.x + panel.rect.w <= 844);
        assert.ok(panel.rect.y >= 52 && panel.rect.y + panel.rect.h <= 390);
      }

      const up = createDiveTripState(species, 'typical', { viewportWidth: 390 });
      const upPanel = divePhonePanel(up, 390, 844);
      if (species === 'bluefin_tuna') {
        assert.ok(upPanel && upPanel.tappable && !upPanel.open);
        assert.equal(upPanel.rows.length, 2);
        up.diveSideCardOpen = true;
        const expanded = divePhonePanel(up, 390, 844);
        assert.ok(expanded && expanded.open && expanded.rect.h > upPanel.rect.h);
        assert.equal(bluefinEngineCardRects(390, 844, null, true).length, 0);
        assert.equal(bluefinEngineCardRects(1280, 800, null, true).length, 1);
      } else if (species === 'penguin') {
        assert.ok(upPanel && !upPanel.tappable);
        assert.equal(upPanel.rows.length, 1);
        assert.equal(upPanel.rows[0]?.label, 'Air coat');
      } else {
        assert.equal(upPanel, null, `${species} upright uses .mobile-telemetry-bar`);
      }
    }
  });
});
