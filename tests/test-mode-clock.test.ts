import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseAppRoute, parseTimeOffsetSec, serializeAppRoute } from '../ts/routing.js';
import { EPISODE_CATALOG } from '../ts/episodeData.js';
import { getEpisodeChapterStartSec, getEpisodeStoryTime } from '../ts/episodes.js';
import {
  createEpisodeTripState,
  createSimRuntime,
  seekEpisodeToChapter,
  stepSimulation,
  stepSpotlight,
} from '../ts/simEngine.js';
import { applyRoute, seekEpisodeToMoment, type RoutingHost } from '../ts/app/routing.js';
import { buildTestClockCopyUrl, formatTestClockLabel } from '../ts/app/bindings.js';

function makeSeededRng(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

describe('test-mode-clock routing & formatting', () => {
  it('parses t only under test=true and ignores invalid or negative values', () => {
    assert.equal(parseTimeOffsetSec('17.3'), 17.3);
    assert.equal(parseTimeOffsetSec('0'), 0);
    assert.equal(parseTimeOffsetSec('abc'), null);
    assert.equal(parseTimeOffsetSec('-1'), null);
    assert.equal(parseTimeOffsetSec(''), null);
    assert.equal(parseTimeOffsetSec('NaN'), null);
    assert.equal(parseTimeOffsetSec('Infinity'), null);

    const withTest = parseAppRoute('?episode=hammerhead_breath_hold&chapter=2&xray=1&test=true&t=17.3');
    assert.equal(withTest.kind, 'episode');
    assert.equal(withTest.t, 17.3);

    const withoutTest = parseAppRoute('?episode=hammerhead_breath_hold&chapter=2&xray=1&t=17.3');
    assert.equal(withoutTest.kind, 'episode');
    assert.equal(withoutTest.t, undefined);

    const badT = parseAppRoute('?episode=hammerhead_breath_hold&chapter=2&test=true&t=abc');
    assert.equal(badT.kind, 'episode');
    assert.equal(badT.t, undefined);

    const negT = parseAppRoute('?episode=hammerhead_breath_hold&chapter=2&test=true&t=-1');
    assert.equal(negT.kind, 'episode');
    assert.equal(negT.t, undefined);

    // serializeAppRoute never carries t along
    const serialized = serializeAppRoute(withTest);
    assert.equal(serialized.includes('t='), false);
  });

  it('formats labels to one decimal and builds copy links without t for dives', () => {
    assert.equal(formatTestClockLabel('episode', 2, 17.34), 'ch 2 · 17.3 s');
    assert.equal(formatTestClockLabel('diver', 3, 4.08), 'step 3 · 4.1 s');
    assert.equal(formatTestClockLabel('episode', 1, -2), 'ch 1 · 0.0 s');

    const epUrl = buildTestClockCopyUrl(
      'https://example.test',
      {
        episode: { kind: 'hammerhead_breath_hold', chapter: 1 } as never,
        diver: 'whale',
        phase: 'DESCENDING',
        xrayMode: true,
      },
      7.04,
      'typical'
    );
    assert.equal(
      epUrl,
      'https://example.test/?episode=hammerhead_breath_hold&chapter=2&xray=1&test=true&t=7.0'
    );

    const diveUrl = buildTestClockCopyUrl(
      'https://example.test',
      {
        episode: null,
        diver: 'narwhal',
        phase: 'FORAGING',
        xrayMode: false,
      },
      9.6,
      'deep'
    );
    assert.equal(
      diveUrl,
      'https://example.test/?diver=narwhal&mode=deep&chapter=3&xray=0&test=true'
    );
  });
});

describe('seekEpisodeToMoment', () => {
  it('clamps t past the chapter end to the chapter end', () => {
    const env = { viewportWidth: 1280, viewportHeight: 800, pxPerMeter: 4.5, rng: makeSeededRng(1) };
    const runtime = createSimRuntime(0, env.rng);
    const state = createEpisodeTripState('hammerhead_breath_hold', 'whale', {
      viewportWidth: 1280,
      viewportHeight: 800,
      pxPerMeter: 4.5,
      xrayMode: true,
      rng: env.rng,
    });
    seekEpisodeToMoment(state, 1, 9999, env, runtime);
    const ch2End = EPISODE_CATALOG.hammerhead_breath_hold.chapterBoundariesSec[1];
    assert.ok(state.episode);
    assert.ok(Math.abs(state.episode.elapsed - ch2End) < 0.05, `elapsed=${state.episode.elapsed} vs ch2End=${ch2End}`);
    assert.equal(state.episode.chapter, 1);
  });

  it('shows GILLS SHUT! at hammerhead chapter 2 t=7.0 matching live playback', () => {
    const makeEnv = () => ({ viewportWidth: 1280, viewportHeight: 800, pxPerMeter: 4.5, rng: makeSeededRng(7) });

    // 1. Seek via seekEpisodeToMoment
    const envSeek = makeEnv();
    const rtSeek = createSimRuntime(0, envSeek.rng);
    const stSeek = createEpisodeTripState('hammerhead_breath_hold', 'whale', {
      viewportWidth: 1280,
      viewportHeight: 800,
      pxPerMeter: 4.5,
      xrayMode: true,
      rng: envSeek.rng,
    });
    seekEpisodeToMoment(stSeek, 1, 7.0, envSeek, rtSeek);

    // 2. Play from start of chapter 2 to 7.0 s at 1/60 s
    const envPlay = makeEnv();
    const rtPlay = createSimRuntime(0, envPlay.rng);
    const stPlay = createEpisodeTripState('hammerhead_breath_hold', 'whale', {
      viewportWidth: 1280,
      viewportHeight: 800,
      pxPerMeter: 4.5,
      xrayMode: true,
      rng: envPlay.rng,
    });
    seekEpisodeToChapter(stPlay, 1, envPlay, rtPlay);
    const SMALL_DT = 1 / 60;
    let remaining = 7.0;
    while (remaining > 1e-6) {
      const dt = Math.min(SMALL_DT, remaining);
      stepSimulation(stPlay, dt, envPlay, rtPlay);
      stepSpotlight(stPlay, dt, rtPlay, envPlay);
      remaining -= dt;
    }

    const ch2Start = getEpisodeChapterStartSec('hammerhead_breath_hold', 1);
    assert.ok(stSeek.episode && stPlay.episode);
    assert.ok(Math.abs((stSeek.episode.elapsed - ch2Start) - 7.0) < 0.05);
    assert.equal(stSeek.episode.chapter, stPlay.episode.chapter);
    // "GILLS SHUT!" displays in Hammerhead when storyT is in [27.5, 30.5)
    const seekStoryT = getEpisodeStoryTime(stSeek.episode);
    const playStoryT = getEpisodeStoryTime(stPlay.episode);
    assert.ok(seekStoryT >= 27.5 && seekStoryT < 30.5, `seekStoryT=${seekStoryT}`);
    assert.ok(Math.abs(seekStoryT - playStoryT) < 0.05, `seekStoryT=${seekStoryT} vs playStoryT=${playStoryT}`);
    assert.equal(stSeek.activeSpotlight?.id ?? null, stPlay.activeSpotlight?.id ?? null);
    assert.equal(stSeek.activeSpotlight?.badgeText ?? null, stPlay.activeSpotlight?.badgeText ?? null);

    const seekTexts = stSeek.popups.map((p) => p.text).sort();
    const playTexts = stPlay.popups.map((p) => p.text).sort();
    assert.deepEqual(seekTexts, playTexts);
  });

  it('announces the target chapter silently without clobbering lastMainStory', () => {
    const env = { viewportWidth: 1280, viewportHeight: 800, pxPerMeter: 4.5, rng: makeSeededRng(7) };
    const runtime = createSimRuntime(0, env.rng);
    const state = createEpisodeTripState('hammerhead_breath_hold', 'whale', {
      viewportWidth: 1280,
      viewportHeight: 800,
      pxPerMeter: 4.5,
      xrayMode: true,
      rng: env.rng,
    });
    const storyCalls: Array<{ phase: string; title: string }> = [];
    let audioCalls = 0;
    let narrateCalls = 0;
    const host = {
      dom: {
        welcomeOverlay: { classList: { contains: () => true, add: () => {}, remove: () => {} } },
        appRoot: { classList: { remove: () => {}, add: () => {} } },
        btnBrand: { classList: { remove: () => {} }, setAttribute: () => {}, title: '' },
        autoplayUnlockPill: { classList: { add: () => {}, remove: () => {} } },
      },
      renderer: { width: 1280, height: 800 },
      audio: {
        enabled: true,
        isLocked: () => false,
        init: () => {},
        setBedMuted: () => {},
        playCue: () => { audioCalls += 1; },
      },
      narrator: {
        enabled: true,
        stop: () => {},
        resetTrip: () => {},
        narrate: () => { narrateCalls += 1; },
      },
      voiceDock: { cancelActiveTurn: () => {} },
      hud: {
        clearNarrationCaption: () => {},
        resetTripProgress: () => {},
        setStory: (_icon: string, phase: string, title: string) => {
          storyCalls.push({ phase, title });
        },
        syncSpotlightUI: () => {},
        syncMissionHUD: () => {},
        updateHUD: () => {},
      },
      overlays: {
        experienceCard: { close: () => {} },
        isFactOpen: () => false,
        closeFactPopup: () => {},
        isGuideOpen: () => false,
      },
      atlas: { getActiveClusterId: () => null },
      simRuntime: runtime,
      state,
      started: false,
      tripNumber: 0,
      speedMultiplier: 1,
      cinemaMode: false,
      completeChimePending: false,
      completeChimeQuietSec: 0,
      episodeBoundaryHoldSec: 0,
      heroInspectLatched: false,
      storyRevertTimer: 0,
      lastMainStory: null as { icon: string; phase: string; title: string; text: string } | null,
      lastHeroHoverPt: null,
      isApplyingRoute: false,
      isCompleteOpen: () => false,
      setCompleteOpen: () => {},
      startNewTrip: () => {},
      setPaused: () => {},
      syncXrayButton: () => {},
      persistUserSettings: () => {},
      dismissAutoplayUnlockPill: () => {},
      markDirty: () => {},
      spawnEpisodeWildlife: () => [],
    } as unknown as RoutingHost;

    const prevDoc = (globalThis as { document?: unknown }).document;
    const prevHtml = (globalThis as { HTMLElement?: unknown }).HTMLElement;
    (globalThis as { document?: unknown }).document = {
      activeElement: null,
      body: null,
      querySelectorAll: () => [],
    };
    (globalThis as { HTMLElement?: unknown }).HTMLElement = class {};
    try {
      applyRoute(
        host,
        {
          kind: 'episode',
          episode: 'hammerhead_breath_hold',
          guideTab: null,
          xray: true,
          chapter: 2,
          hud: null,
          commentary: null,
          audio: null,
          speed: null,
          t: 7.0,
        },
        true
      );
    } finally {
      (globalThis as { document?: unknown }).document = prevDoc;
      (globalThis as { HTMLElement?: unknown }).HTMLElement = prevHtml;
    }

    assert.equal(audioCalls, 0);
    assert.equal(narrateCalls, 0);
    assert.ok(host.lastMainStory, 'expected lastMainStory to be populated');
    assert.ok(
      host.lastMainStory.phase.includes('LIVING THERMOS') ||
        host.lastMainStory.phase.includes('CH 2/4'),
      `expected chapter 2 phase, got ${host.lastMainStory.phase}`
    );
    assert.ok(storyCalls.length >= 1);
  });

  it('triggers Beat 2 (t=15.0) and Beat 3 (t=25.0) spotlights without re-firing Beat 1', () => {
    for (const [offsetSec, expectedBadge] of [
      [15.0, '5 Gill Slits Clamped Shut!'],
      [25.0, 'Core 25.3°C (+20.5°C ΔT!)'],
    ] as const) {
      const env = { viewportWidth: 1280, viewportHeight: 800, pxPerMeter: 4.5, rng: makeSeededRng(7) };
      const rt = createSimRuntime(0, env.rng);
      const st = createEpisodeTripState('hammerhead_breath_hold', 'whale', {
        viewportWidth: 1280,
        viewportHeight: 800,
        pxPerMeter: 4.5,
        xrayMode: true,
        rng: env.rng,
      });
      seekEpisodeToMoment(st, 1, offsetSec, env, rt);
      assert.equal(
        st.activeSpotlight?.badgeText ?? null,
        expectedBadge,
        `ch2 t=${offsetSec}: expected spotlight "${expectedBadge}", got "${st.activeSpotlight?.badgeText ?? null}"`
      );
    }
  });
});
