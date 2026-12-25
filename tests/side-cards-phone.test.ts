import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createEpisodeTripState, createSimRuntime, seekEpisodeToChapter } from '../ts/simEngine.js';
import { hasSideCard, sideCardRect, smallSideCard } from '../ts/render/sideCards.js';
import { UPRIGHT_PHONE_PANEL_TOP_PX } from '../ts/render/hudLayout.js';

/** `plans/features/phone-view` §4: a small card at the top right and a tap for the full one. */
describe('side cards on an upright phone', () => {
  const KINDS = [
    'gannet_plunge_dive', 'cuttlefish_hypnosis', 'mantis_shrimp_strike', 'electric_ray_battery', 'iguana_cold_dive', 'swordfish_bullet_time',
    'sailfish_invisible_sword', 'octopus_long_watch', 'humboldt_squid_double_life', 'larvacean_mucus_palace', 'coral_spawning', 'dolphin_mud_ring',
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
