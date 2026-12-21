import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  HUD_AUTO_SHRINK_SEC,
  HUD_HOVER_RELEASE_SEC,
  HUD_PANELS_STORAGE_KEY,
  createHudPanelsState,
  engageHudPanel,
  evaluateVitalsGlow,
  isHudShrinkViewport,
  isNarrowTabletHero,
  launchHudPanels,
  loadHudPanelPrefs,
  resetHudPanelsOnAtlas,
  saveHudPanelPref,
  setHudPanelHover,
  tickHudPanels,
  toggleHudPanel,
} from '../ts/ui/hudPanels.js';

function makeMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key: string) => map.get(key) ?? null,
    key: (index: number) => Array.from(map.keys())[index] ?? null,
    removeItem: (key: string) => {
      map.delete(key);
    },
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

describe('HUD shrinking panels state & storage (hud-shrink-panels)', () => {
  it('enforces desktop/tablet viewport eligibility and narrow-tablet Hero Diver rule (P3)', () => {
    assert.equal(isHudShrinkViewport(1280, 800), true);
    assert.equal(isHudShrinkViewport(769, 601), true);
    assert.equal(isHudShrinkViewport(768, 800), false);
    assert.equal(isHudShrinkViewport(1280, 600), false);

    assert.equal(isNarrowTabletHero(834, 1194, false), true);
    assert.equal(isNarrowTabletHero(834, 1194, true), false);
    assert.equal(isNarrowTabletHero(981, 800, false), false);

    const s = launchHudPanels(createHudPanelsState(), {
      experienceKey: 'diver:sperm_whale',
      isEpisode: false,
      viewportW: 834,
      viewportH: 1194,
      prefs: {},
    });
    assert.equal(s.compact.globe, true);
    assert.equal(s.compact.mission, true);
    assert.equal(s.compact.depth, false);
    assert.equal(s.compact.vitals, false);
    assert.equal(s.pendingAutoShrink.globe, false);
    assert.equal(s.pendingAutoShrink.mission, false);
    assert.equal(s.pendingAutoShrink.depth, true);
    assert.equal(s.pendingAutoShrink.vitals, true);
  });

  it('opens all 4 panels big and shrinks them together at 5.0 s of unpaused real time', () => {
    let s = launchHudPanels(createHudPanelsState(), {
      experienceKey: 'diver:sperm_whale',
      isEpisode: false,
      viewportW: 1280,
      viewportH: 800,
      prefs: {},
    });
    assert.equal(s.countdownSec, HUD_AUTO_SHRINK_SEC);
    assert.equal(s.compact.globe, false);

    // Held while paused / cinema / modal open.
    const heldTick = tickHudPanels(s, 6.0, { eligible: true, held: true });
    assert.equal(heldTick.changed, false);
    assert.equal(heldTick.state.countdownSec, HUD_AUTO_SHRINK_SEC);

    // Advances normally until just before 5.0 s.
    const before = tickHudPanels(s, 4.9, { eligible: true, held: false });
    assert.equal(before.changed, false);
    s = before.state;
    assert.equal(s.compact.globe, false);
    assert.equal(s.compact.mission, false);
    assert.equal(s.compact.depth, false);
    assert.equal(s.compact.vitals, false);

    // Crossing 5.0 s shrinks all four panels together in one tick.
    const atFive = tickHudPanels(s, 0.15, { eligible: true, held: false });
    assert.equal(atFive.changed, true);
    assert.equal(atFive.state.compact.globe, true);
    assert.equal(atFive.state.compact.mission, true);
    assert.equal(atFive.state.compact.depth, true);
    assert.equal(atFive.state.compact.vitals, true);
    assert.equal(atFive.state.countdownActive, false);
  });

  it('holds hovered panel until 1.0 s after pointer leave, and cancels auto-shrink on engage', () => {
    let s = launchHudPanels(createHudPanelsState(), {
      experienceKey: 'episode:brinicle',
      isEpisode: true,
      viewportW: 1280,
      viewportH: 800,
      prefs: {},
    });
    s = setHudPanelHover(s, 'mission', true);
    s = engageHudPanel(s, 'globe');

    const atFive = tickHudPanels(s, 5.1, { eligible: true, held: false });
    s = atFive.state;
    // Depth/vitals shrink, globe was engaged (stays big), mission was hovered (stays big).
    assert.equal(s.compact.depth, true);
    assert.equal(s.compact.vitals, true);
    assert.equal(s.compact.globe, false);
    assert.equal(s.compact.mission, false);

    s = setHudPanelHover(s, 'mission', false);
    assert.equal(s.hoverHoldSec.mission, HUD_HOVER_RELEASE_SEC);

    const holdMid = tickHudPanels(s, 0.6, { eligible: true, held: false });
    assert.equal(holdMid.changed, false);
    assert.equal(holdMid.state.compact.mission, false);

    const holdDone = tickHudPanels(holdMid.state, 0.5, { eligible: true, held: false });
    assert.equal(holdDone.changed, true);
    assert.equal(holdDone.state.compact.mission, true);
    assert.equal(holdDone.state.compact.globe, false);
  });

  it('preserves state on same-experience replay and resets on Atlas return or new experience', () => {
    let s = launchHudPanels(createHudPanelsState(), {
      experienceKey: 'diver:elephant_seal',
      isEpisode: false,
      viewportW: 1280,
      viewportH: 800,
      prefs: {},
    });
    s = tickHudPanels(s, 5.1, { eligible: true, held: false }).state;
    const toggled = toggleHudPanel(s, 'vitals');
    s = toggled.state;
    assert.equal(toggled.nextExpanded, true);
    assert.equal(s.compact.vitals, false);
    assert.equal(s.compact.globe, true);

    // Same experience (R, chapter jump, next trip, popstate) preserves everything.
    const same = launchHudPanels(s, {
      experienceKey: 'diver:elephant_seal',
      isEpisode: false,
      viewportW: 1280,
      viewportH: 800,
      prefs: {},
    });
    assert.equal(same.compact.vitals, false);
    assert.equal(same.compact.globe, true);
    assert.equal(same.countdownActive, false);

    // Returning to Atlas and launching again reopens the globe while honoring saved vitals.
    const atlas = resetHudPanelsOnAtlas(same);
    const relaunched = launchHudPanels(atlas, {
      experienceKey: 'diver:elephant_seal',
      isEpisode: false,
      viewportW: 1280,
      viewportH: 800,
      prefs: { vitals: 'expanded' },
    });
    assert.equal(relaunched.compact.globe, false);
    assert.equal(relaunched.pendingAutoShrink.globe, true);
    assert.equal(relaunched.pendingAutoShrink.vitals, false);
  });

  it('persists only depth/mission/vitals manual prefs and handles malformed or blocked storage', () => {
    const store = makeMemoryStorage();
    saveHudPanelPref('vitals', true, store);
    saveHudPanelPref('globe', true, store);
    assert.deepEqual(loadHudPanelPrefs(store), { vitals: 'expanded' });

    saveHudPanelPref('depth', true, store);
    assert.deepEqual(loadHudPanelPrefs(store), { depth: 'expanded', vitals: 'expanded' });

    saveHudPanelPref('vitals', false, store);
    saveHudPanelPref('depth', false, store);
    assert.equal(store.getItem(HUD_PANELS_STORAGE_KEY), null);

    store.setItem(HUD_PANELS_STORAGE_KEY, '{not json');
    assert.deepEqual(loadHudPanelPrefs(store), {});

    const throwingStorage: Storage = {
      ...store,
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    assert.deepEqual(loadHudPanelPrefs(throwingStorage), {});
    assert.doesNotThrow(() => saveHudPanelPref('mission', true, throwingStorage));
  });

  it('fires one-shot vitals glow thresholds only while shrunk on Hero Divers (P4)', () => {
    let s = launchHudPanels(createHudPanelsState(), {
      experienceKey: 'diver:sperm_whale',
      isEpisode: false,
      viewportW: 1280,
      viewportH: 800,
      prefs: {},
    });
    // Big vitals panel never glows.
    const whileBig = evaluateVitalsGlow(s, { isEpisode: false, oxygenPct: 20, bpm: 20, surfaceBpm: 60 });
    assert.equal(whileBig.glowOxygen, false);
    assert.equal(whileBig.glowHr, false);

    s = tickHudPanels(s, 5.1, { eligible: true, held: false }).state;
    const hitBoth = evaluateVitalsGlow(s, { isEpisode: false, oxygenPct: 30, bpm: 30, surfaceBpm: 60 });
    assert.equal(hitBoth.glowOxygen, true);
    assert.equal(hitBoth.glowHr, true);

    // Second check in same trip does not re-fire.
    const repeat = evaluateVitalsGlow(hitBoth.state, { isEpisode: false, oxygenPct: 10, bpm: 12, surfaceBpm: 60 });
    assert.equal(repeat.glowOxygen, false);
    assert.equal(repeat.glowHr, false);
  });
});
