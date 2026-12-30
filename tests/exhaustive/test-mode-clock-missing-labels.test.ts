import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { parseAppRoute } from '../../ts/routing.js';
import { applyRoute, type RoutingHost } from '../../ts/app/routing.js';
import { OceanRenderer } from '../../ts/renderer.js';
import { ensureEpisodeChunk } from '../../ts/render/episodes.js';
import { createEpisodeTripState, createSimRuntime } from '../../ts/simEngine.js';
import type { RareEpisodeId } from '../../ts/types.js';

const GLOBALS = ['document', 'window', 'HTMLElement', 'Path2D'] as const;
let savedGlobals: Array<[string, PropertyDescriptor | undefined]> = [];

function makeMockCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  drawn: Array<{ text: string; alpha: number }>;
  clearDrawn(): void;
} {
  const drawn: Array<{ text: string; alpha: number }> = [];
  const alphaStack: number[] = [];
  let globalAlpha = 1;

  const ctx = new Proxy({} as Record<string, unknown>, {
    get(own, key) {
      if (key === 'globalAlpha') return globalAlpha;
      if (key === 'save') return () => { alphaStack.push(globalAlpha); };
      if (key === 'restore') return () => { globalAlpha = alphaStack.pop() ?? 1; };
      if (key === 'measureText') return (t: string) => ({ width: t.length * 6.5 });
      if (key === 'fillText') return (t: string) => { drawn.push({ text: String(t), alpha: globalAlpha }); };
      if (/^create\w+Gradient$/.test(String(key))) return () => ({ addColorStop: () => {} });
      if (key === 'createImageData') return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) });
      return own[key as string] ?? (() => {});
    },
    set(own, key, value) {
      if (key === 'globalAlpha') {
        globalAlpha = Number(value);
        return true;
      }
      own[key as string] = value;
      return true;
    },
  });

  const canvas = {
    width,
    height,
    style: {},
    getContext: () => ctx,
    getBoundingClientRect: () => ({ left: 0, top: 0, width, height, right: width, bottom: height }),
  } as unknown as HTMLCanvasElement;

  return {
    canvas,
    drawn,
    clearDrawn: () => {
      drawn.length = 0;
    },
  };
}

function makeSeededRng(seed = 7): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

async function renderPausedSeek(query: string, episodeId: RareEpisodeId): Promise<string[]> {
  const { canvas, drawn, clearDrawn } = makeMockCanvas(1280, 800);
  const renderer = new OceanRenderer(canvas);
  renderer.setExplicitSize(1280, 800, 1);

  const rng = makeSeededRng(7);
  const runtime = createSimRuntime(0, rng);
  const state = createEpisodeTripState(episodeId, 'whale', {
    viewportWidth: 1280,
    viewportHeight: 800,
    pxPerMeter: 4.5,
    xrayMode: true,
    rng,
  });

  const host = {
    dom: {
      welcomeOverlay: { classList: { contains: () => true, add: () => {}, remove: () => {} } },
      appRoot: { classList: { remove: () => {}, add: () => {} } },
      btnBrand: { classList: { remove: () => {} }, setAttribute: () => {}, title: '' },
      autoplayUnlockPill: { classList: { add: () => {}, remove: () => {} } },
    },
    renderer,
    audio: {
      enabled: true,
      isLocked: () => false,
      init: () => {},
      setBedMuted: () => {},
      playCue: () => {},
    },
    narrator: {
      enabled: true,
      stop: () => {},
      resetTrip: () => {},
      narrate: () => {},
    },
    voiceDock: { cancelActiveTurn: () => {} },
    hud: {
      clearNarrationCaption: () => {},
      resetTripProgress: () => {},
      setStory: () => {},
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
    lastMainStory: null,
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

  const route = parseAppRoute(query);
  applyRoute(host, route, true);

  await new Promise<void>((resolve) => {
    if (ensureEpisodeChunk(episodeId, resolve)) resolve();
  });

  // Render on the paused frame (and settle any renderDt transition while state.time stays frozen).
  for (let i = 0; i < 60; i++) {
    clearDrawn();
    renderer.render(state);
    if (!renderer.isTransitioning(state)) break;
  }
  return drawn.filter((d) => d.alpha > 0.05).map((d) => d.text);
}

describe('test-mode-clock-missing-labels: paused ?test=true&t= frames render active labels', () => {
  before(() => {
    savedGlobals = GLOBALS.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
    const set = (key: string, value: unknown): void => {
      Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    };
    const offscreen = () => makeMockCanvas(64, 64).canvas;
    set('window', {
      devicePixelRatio: 1,
      matchMedia: () => ({ matches: false }),
    });
    set('HTMLElement', class {});
    set('Path2D', function Path2D() {
      return new Proxy({}, { get: () => () => {} });
    });
    set('document', {
      activeElement: null,
      body: null,
      querySelectorAll: () => [],
      createElement: () => offscreen(),
    });
  });

  after(() => {
    for (const [key, desc] of savedGlobals) {
      if (desc) Object.defineProperty(globalThis, key, desc);
      else Reflect.deleteProperty(globalThis, key);
    }
  });

  it('hammerhead ch 2 t=7.0 xray=1 draws all 4 organ and spotlight labels on the paused frame', async () => {
    const texts = await renderPausedSeek(
      '?episode=hammerhead_breath_hold&chapter=2&xray=1&test=true&t=7.0',
      'hammerhead_breath_hold'
    );
    for (const expected of [
      'GILLS SHUT!',
      'Tropical Thermocline • 26 → 5°C',
      'Gills: SEALED',
      'Oily Liver (No Lungs)',
      'Electro-Pores (<1 m)',
    ]) {
      assert.ok(
        texts.includes(expected),
        `expected "${expected}" on paused frame, got: ${JSON.stringify(texts)}`
      );
    }
  });

  it('swordfish ch 2 t=4.0 xray=0 draws spotlight badge and no ghost X-Ray organ labels on the paused frame', async () => {
    const texts = await renderPausedSeek(
      '?episode=swordfish_bullet_time&chapter=2&xray=0&test=true&t=4.0',
      'swordfish_bullet_time'
    );
    assert.ok(
      texts.some((t) => /Eye Heater/i.test(t)),
      `expected Eye Heater spotlight badge on paused frame, got: ${JSON.stringify(texts)}`
    );
    for (const xrayOnly of ['Warm Eye & Brain', 'Rete Mirabile • Traps Heat', 'Premaxilla Sword Bone']) {
      assert.ok(
        !texts.includes(xrayOnly),
        `unexpected X-Ray label "${xrayOnly}" on xray=0 paused frame: ${JSON.stringify(texts)}`
      );
    }
  });
});
