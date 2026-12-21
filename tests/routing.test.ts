import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isSameRouteExperience,
  parseAppRoute,
  parseBinaryFlag,
  parseSpeedFlag,
  resolveAppliedFlag,
  resolveAppliedSpeed,
  resolveAppliedXray,
  serializeAppRoute,
  type AppRoute,
  type HeroRouteMode,
} from '../ts/routing.js';
import { EPISODE_CATALOG } from '../ts/episodes.js';
import type { AtlasClusterId } from '../ts/atlasMap.js';
import type { DiverSpecies, GuideTab, RareEpisodeId } from '../ts/types.js';
import { scanSources } from './helpers/repo.js';

const ALL_DIVERS: readonly DiverSpecies[] = ['whale', 'seal', 'weddell', 'narwhal', 'penguin'];
const ALL_HERO_MODES: readonly HeroRouteMode[] = ['typical', 'deep', 'sleep'];
const ALL_EPISODES: readonly RareEpisodeId[] = Object.keys(EPISODE_CATALOG) as RareEpisodeId[];
const ALL_CLUSTERS: readonly AtlasClusterId[] = [
  'peninsula_scotia',
  'ross_sea',
  'california_current',
  'gulf_florida',
  'americas_hawaii',
  'euro_africa',
  'indo_pacific',
];
const ALL_GUIDE_TABS: readonly GuideTab[] = ['prey', 'neighbors', 'adaptations'];

test('default landing route parses and serializes to root "/"', () => {
  assert.deepEqual(parseAppRoute(''), { kind: 'landing', atlas: null, guideTab: null });
  assert.deepEqual(parseAppRoute('?'), { kind: 'landing', atlas: null, guideTab: null });
  assert.equal(serializeAppRoute({ kind: 'landing', atlas: null, guideTab: null }), '/');
});

test('all 5 hero divers and all 4 modes round-trip cleanly', () => {
  for (const diver of ALL_DIVERS) {
    for (const mode of ALL_HERO_MODES) {
      const route: AppRoute = {
        kind: 'diver',
        diver,
        mode,
        guideTab: null,
        xray: null,
        chapter: null,
        hud: null,
        commentary: null,
        audio: null,
        speed: null,
      };
      const url = serializeAppRoute(route);
      assert.equal(url, mode === 'typical' ? `/?diver=${diver}` : `/?diver=${diver}&mode=${mode}`);
      assert.deepEqual(parseAppRoute(url.slice(1)), route);
    }
  }
});

test('all rare ocean episodes in EPISODE_CATALOG round-trip cleanly', () => {
  assert.ok(ALL_EPISODES.length >= 18);
  for (const episode of ALL_EPISODES) {
    const route: AppRoute = {
      kind: 'episode',
      episode,
      guideTab: null,
      xray: null,
      chapter: null,
      hud: null,
      commentary: null,
      audio: null,
      speed: null,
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
      xray: null,
      chapter: null,
      hud: null,
      commentary: null,
      audio: null,
      speed: null,
    };
    const episodeUrl = serializeAppRoute(episodeGuide);
    assert.deepEqual(parseAppRoute(episodeUrl.slice(1)), episodeGuide);
  }
  assert.deepEqual(parseAppRoute('?view=guide'), {
    kind: 'landing',
    atlas: null,
    guideTab: 'prey',
  });
  assert.deepEqual(parseAppRoute('?view=other&tab=adaptations'), {
    kind: 'landing',
    atlas: null,
    guideTab: null,
  });
});

test('tri-state xray and chapter test-hook flags parse and serialize deterministically', () => {
  const route = parseAppRoute('?episode=mantis_shrimp_strike&xray=1&chapter=3');
  assert.deepEqual(route, {
    kind: 'episode',
    episode: 'mantis_shrimp_strike',
    guideTab: null,
    xray: true,
    chapter: 3,
    hud: null,
    commentary: null,
    audio: null,
    speed: null,
  });
  assert.equal(serializeAppRoute(route), '/?episode=mantis_shrimp_strike&xray=1&chapter=3');

  for (const [query, expected] of [
    ['?episode=brinicle&xray=true', true],
    ['?episode=brinicle&xray=0', false],
    ['?episode=brinicle&xray=false', false],
    ['?episode=brinicle', null],
  ] as const) {
    const parsed = parseAppRoute(query);
    assert.equal(parsed.kind, 'episode');
    if (parsed.kind === 'episode') {
      assert.equal(parsed.xray, expected);
    }
  }
});

test('precedence, prototype keys, and invalid inputs resolve safely', () => {
  // episode takes precedence over diver and atlas
  assert.deepEqual(parseAppRoute('?episode=brinicle&diver=whale&atlas=ross_sea'), {
    kind: 'episode',
    episode: 'brinicle',
    guideTab: null,
    xray: null,
    chapter: null,
    hud: null,
    commentary: null,
    audio: null,
    speed: null,
  });
  // atlas is ignored when diver is present
  assert.deepEqual(parseAppRoute('?diver=narwhal&atlas=ross_sea'), {
    kind: 'diver',
    diver: 'narwhal',
    mode: 'typical',
    guideTab: null,
    xray: null,
    chapter: null,
    hud: null,
    commentary: null,
    audio: null,
    speed: null,
  });
  // prototype keys never match
  for (const key of ['__proto__', 'constructor', 'toString']) {
    assert.deepEqual(parseAppRoute(`?episode=${key}`), {
      kind: 'landing',
      atlas: null,
      guideTab: null,
    });
    assert.deepEqual(parseAppRoute(`?diver=${key}`), {
      kind: 'landing',
      atlas: null,
      guideTab: null,
    });
    assert.deepEqual(parseAppRoute(`?atlas=${key}`), {
      kind: 'landing',
      atlas: null,
      guideTab: null,
    });
  }
  // invalid/legacy mode values (e.g. random) normalize to typical
  assert.deepEqual(parseAppRoute('?diver=seal&mode=random'), {
    kind: 'diver',
    diver: 'seal',
    mode: 'typical',
    guideTab: null,
    xray: null,
    chapter: null,
    hud: null,
    commentary: null,
    audio: null,
    speed: null,
  });
  // invalid chapter values (0, 5, 03) are ignored
  for (const ch of ['0', '5', '03', '99']) {
    assert.equal(parseAppRoute(`?diver=whale&chapter=${ch}`).kind, 'diver');
    const parsed = parseAppRoute(`?diver=whale&chapter=${ch}`);
    if (parsed.kind === 'diver') {
      assert.equal(parsed.chapter, null);
    }
  }
  assert.deepEqual(parseAppRoute('?view=guide&tab=invalid_tab'), {
    kind: 'landing',
    atlas: null,
    guideTab: 'prey',
  });
});

test('same-experience guide transitions do not restart and omitted xray preserves saved setting', () => {
  const runningEpisode = parseAppRoute('?episode=thresher_whip');
  const guideOverEpisode = parseAppRoute('?episode=thresher_whip&view=guide&tab=adaptations');
  const differentEpisode = parseAppRoute('?episode=brinicle');

  assert.equal(isSameRouteExperience(runningEpisode, guideOverEpisode), true);
  assert.equal(isSameRouteExperience(guideOverEpisode, runningEpisode), true);
  assert.equal(isSameRouteExperience(runningEpisode, differentEpisode), false);

  const runningDiver = parseAppRoute('?diver=seal&mode=deep');
  const guideOverDiver = parseAppRoute('?diver=seal&mode=deep&view=guide');
  const differentMode = parseAppRoute('?diver=seal&mode=sleep');
  assert.equal(isSameRouteExperience(runningDiver, guideOverDiver), true);
  assert.equal(isSameRouteExperience(runningDiver, differentMode), false);

  // Omitted xray (null) preserves saved X-Ray state; explicit xray overrides it
  assert.equal(resolveAppliedXray(true, null), true);
  assert.equal(resolveAppliedXray(false, null), false);
  assert.equal(resolveAppliedXray(true, false), false);
  assert.equal(resolveAppliedXray(false, true), true);
});

test('expressive route flags (hud, commentary, audio) parse, validate, and serialize in compact and explicit modes', () => {
  assert.equal(parseBinaryFlag('1'), true);
  assert.equal(parseBinaryFlag('true'), true);
  assert.equal(parseBinaryFlag('0'), false);
  assert.equal(parseBinaryFlag('false'), false);
  assert.equal(parseBinaryFlag('yes'), null);
  assert.equal(parseBinaryFlag('2'), null);
  assert.equal(parseBinaryFlag(null), null);

  assert.equal(resolveAppliedFlag(true, null), true);
  assert.equal(resolveAppliedFlag(false, null), false);
  assert.equal(resolveAppliedFlag(true, false), false);
  assert.equal(resolveAppliedFlag(false, true), true);

  assert.equal(parseSpeedFlag('0.5'), 0.5);
  assert.equal(parseSpeedFlag('1'), 1);
  assert.equal(parseSpeedFlag('1.5'), 1.5);
  assert.equal(parseSpeedFlag('2'), 2);
  assert.equal(parseSpeedFlag('1.0'), null);
  assert.equal(parseSpeedFlag('3'), null);
  assert.equal(parseSpeedFlag('fast'), null);
  assert.equal(parseSpeedFlag(null), null);

  assert.equal(resolveAppliedSpeed(1.5, null), 1.5);
  assert.equal(resolveAppliedSpeed(1, 0.5), 0.5);
  assert.equal(resolveAppliedSpeed(2, 1), 1);

  const parsed = parseAppRoute('?episode=brinicle&hud=0&commentary=1&audio=0&xray=0&chapter=2&speed=0.5');
  assert.deepEqual(parsed, {
    kind: 'episode',
    episode: 'brinicle',
    guideTab: null,
    xray: false,
    chapter: 2,
    hud: false,
    commentary: true,
    audio: false,
    speed: 0.5,
  });
  assert.equal(
    serializeAppRoute(parsed),
    '/?episode=brinicle&xray=0&chapter=2&hud=0&commentary=1&audio=0&speed=0.5'
  );
  assert.equal(
    serializeAppRoute(parsed, { explicitFlags: true }),
    '/?episode=brinicle&chapter=2&xray=0&hud=0&commentary=1&audio=0&speed=0.5'
  );

  // Invalid values safely parse to null
  const invalid = parseAppRoute('?diver=whale&hud=yes&commentary=2&audio=nope&speed=3');
  assert.deepEqual(invalid, {
    kind: 'diver',
    diver: 'whale',
    mode: 'typical',
    guideTab: null,
    xray: null,
    chapter: null,
    hud: null,
    commentary: null,
    audio: null,
    speed: null,
  });
  assert.equal(serializeAppRoute(invalid), '/?diver=whale');
  assert.equal(
    serializeAppRoute(invalid, { explicitFlags: true }),
    '/?diver=whale&chapter=1&xray=1&hud=1&commentary=1&audio=1&speed=1'
  );

  // isSameRouteExperience ignores all 6 flags and guideTab
  assert.equal(isSameRouteExperience(parsed, parseAppRoute('?episode=brinicle')), true);
});

// ── expressive-routes-6flag-comments: stale "5 flags" comments ──
test('no "all 5 flags" or "all 5 live flags" comments remain in ts/', () => {
  const hits = scanSources('ts', /all 5 (live )?flags/);
  assert.deepEqual(hits, []);
});

test('isSameRouteExperience comment lists commentary, audio, and speed flags', () => {
  const hits = scanSources('ts', '`audio`, and `speed` flags');
  assert.equal(hits.length, 1);
});
