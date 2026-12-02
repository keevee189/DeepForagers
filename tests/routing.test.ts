import test from 'node:test';
import assert from 'node:assert/strict';

import { parseAppRoute, serializeAppRoute, type AppRoute } from '../ts/routing.js';
import type { AtlasClusterId } from '../ts/atlasMap.js';
import type { DiverSpecies, GuideTab, RareEpisodeId } from '../ts/types.js';

const ALL_DIVERS: readonly DiverSpecies[] = ['whale', 'seal', 'weddell', 'narwhal', 'penguin'];
const ALL_EPISODES: readonly RareEpisodeId[] = [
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
  'manta_ricochet',
  'electric_ray_battery',
  'hammerhead_breath_hold',
];
const ALL_CLUSTERS: readonly AtlasClusterId[] = [
  'peninsula_scotia',
  'ross_sea',
  'california_current',
  'gulf_florida',
];
const ALL_GUIDE_TABS: readonly GuideTab[] = ['prey', 'neighbors', 'adaptations'];

test('default landing route parses and serializes to root "/"', () => {
  assert.deepEqual(parseAppRoute(''), { kind: 'landing', atlas: null, guideTab: null });
  assert.deepEqual(parseAppRoute('?'), { kind: 'landing', atlas: null, guideTab: null });
  assert.equal(serializeAppRoute({ kind: 'landing', atlas: null, guideTab: null }), '/');
});

test('all 5 hero divers and modes round-trip cleanly', () => {
  for (const diver of ALL_DIVERS) {
    const typicalUrl = serializeAppRoute({
      kind: 'diver',
      diver,
      mode: 'typical',
      guideTab: null,
      xray: false,
      chapter: null,
    });
    assert.equal(typicalUrl, `/?diver=${diver}`);
    assert.deepEqual(parseAppRoute(typicalUrl.slice(1)), {
      kind: 'diver',
      diver,
      mode: 'typical',
      guideTab: null,
      xray: false,
      chapter: null,
    });

    const deepUrl = serializeAppRoute({
      kind: 'diver',
      diver,
      mode: 'deep',
      guideTab: null,
      xray: false,
      chapter: null,
    });
    assert.equal(deepUrl, `/?diver=${diver}&mode=deep`);
    assert.deepEqual(parseAppRoute(deepUrl.slice(1)), {
      kind: 'diver',
      diver,
      mode: 'deep',
      guideTab: null,
      xray: false,
      chapter: null,
    });
  }
});

test('all 18 rare ocean episodes round-trip cleanly', () => {
  for (const episode of ALL_EPISODES) {
    const route: AppRoute = {
      kind: 'episode',
      episode,
      guideTab: null,
      xray: false,
      chapter: null,
    };
    const url = serializeAppRoute(route);
    assert.equal(url, `/?episode=${episode}`);
    assert.deepEqual(parseAppRoute(url.slice(1)), route);
  }
});

test('all atlas cluster routes round-trip cleanly', () => {
  for (const atlas of ALL_CLUSTERS) {
    const route: AppRoute = { kind: 'landing', atlas, guideTab: null };
    const url = serializeAppRoute(route);
    assert.equal(url, `/?atlas=${atlas}`);
    assert.deepEqual(parseAppRoute(url.slice(1)), route);
  }
});

test('field guide subsidiary view composes with landing, diver, and episode routes', () => {
  for (const tab of ALL_GUIDE_TABS) {
    const landingGuide: AppRoute = { kind: 'landing', atlas: null, guideTab: tab };
    const landingUrl = serializeAppRoute(landingGuide);
    assert.deepEqual(parseAppRoute(landingUrl.slice(1)), landingGuide);

    const episodeGuide: AppRoute = {
      kind: 'episode',
      episode: 'thresher_whip',
      guideTab: tab,
      xray: false,
      chapter: null,
    };
    const episodeUrl = serializeAppRoute(episodeGuide);
    assert.deepEqual(parseAppRoute(episodeUrl.slice(1)), episodeGuide);
  }
});

test('optional test-hook flags (xray, chapter) parse and serialize deterministically', () => {
  const route = parseAppRoute('?episode=mantis_shrimp_strike&xray=1&chapter=3');
  assert.deepEqual(route, {
    kind: 'episode',
    episode: 'mantis_shrimp_strike',
    guideTab: null,
    xray: true,
    chapter: 3,
  });
  assert.equal(serializeAppRoute(route), '/?episode=mantis_shrimp_strike&xray=1&chapter=3');
});

test('unknown or malformed IDs fall back gracefully to landing or defaults', () => {
  assert.deepEqual(parseAppRoute('?episode=nonexistent_episode'), {
    kind: 'landing',
    atlas: null,
    guideTab: null,
  });
  assert.deepEqual(parseAppRoute('?diver=kraken&mode=abyssal'), {
    kind: 'landing',
    atlas: null,
    guideTab: null,
  });
  assert.deepEqual(parseAppRoute('?diver=whale&mode=bogus&chapter=99'), {
    kind: 'diver',
    diver: 'whale',
    mode: 'typical',
    guideTab: null,
    xray: false,
    chapter: null,
  });
  assert.deepEqual(parseAppRoute('?view=guide&tab=invalid_tab'), {
    kind: 'landing',
    atlas: null,
    guideTab: 'prey',
  });
});
