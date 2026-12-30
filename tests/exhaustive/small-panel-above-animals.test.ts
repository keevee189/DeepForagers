import { it } from 'node:test';
import assert from 'node:assert/strict';
import { spawnEpisodeWildlife, type WildlifeHost } from '../../ts/app/wildlife.js';
import { ensureEpisodeChunk } from '../../ts/render/episodes.js';
import type { HudLayout } from '../../ts/render/hudLayout.js';
import { phoneOnlySmallCard } from '../../ts/render/sideCards.js';
import { OceanRenderer } from '../../ts/renderer.js';
import { createSimRuntime } from '../../ts/sim/runtime.js';
import { createEpisodeTripState } from '../../ts/sim/tripState.js';
import { episodeAnchorX } from '../../ts/sim/refitEpisode.js';
import { seekEpisodeToSec, stepSimulation } from '../../ts/simEngine.js';

const W = 844;
const H = 390;
/** As measured in the app: chapter circle at the bottom left, Kame at the bottom right. */
const HUD = { viewportW: W, viewportH: H, topInset: 52, bottomInset: 24, obstacles: [{ x: 16, y: 268, w: 56, h: 122 }, { x: 784, y: 307, w: 44, h: 44 }] } as unknown as HudLayout;

/** A canvas that draws nothing, but notes what is painted, in this order: the words, and "paint" for a shape or line. */
function recordingContext(painted: string[]): CanvasRenderingContext2D {
  const props: Record<string, unknown> = { font: '10px x', globalAlpha: 1 };
  const gradient = { addColorStop: () => undefined };
  const paint = (): void => void painted.push('paint');
  const own: Record<string, unknown> = {
    measureText: (text: string) => ({ width: text.length * 6 }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createConicGradient: () => gradient,
    createPattern: () => null,
    createImageData: (w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    fill: paint,
    stroke: paint,
    fillRect: paint,
    drawImage: paint,
    fillText: (text: string) => void painted.push(text),
  };
  return new Proxy({}, {
    get: (_t, key) => own[String(key)] ?? props[String(key)] ?? (() => undefined),
    set: (_t, key, value) => { props[String(key)] = value; return true; },
  }) as CanvasRenderingContext2D;
}

/** Every story with this small panel and animals that swim past. The Brinicle was right already. */
const STORIES = ['whalefall', 'hydrothermal', 'bubble_net', 'brinicle'] as const;

for (const kind of STORIES) {
  it(`${kind}, sideways phone: passing animals are painted before the small panel, not over it`, async (t) => {
    const canvas = (ctx: CanvasRenderingContext2D): HTMLCanvasElement => ({ width: W, height: H, getContext: () => ctx, parentElement: null }) as unknown as HTMLCanvasElement;
    const old = { window: globalThis.window, document: globalThis.document, Path2D: globalThis.Path2D };
    Object.assign(globalThis, {
      window: { innerWidth: W, innerHeight: H, devicePixelRatio: 1 },
      document: { createElement: () => canvas(recordingContext([])) },
      Path2D: class { constructor() { return new Proxy(this, { get: () => () => undefined }); } },
    });
    t.after(() => Object.assign(globalThis, old));

    await new Promise<void>((done) => { if (ensureEpisodeChunk(kind, done)) done(); });
    const rng = (): number => 0.4;
    t.mock.method(Math, 'random', rng);
    const env = { viewportWidth: W, viewportHeight: H, pxPerMeter: 4.5, rng } as Parameters<typeof stepSimulation>[2];
    const runtime = createSimRuntime(0, rng);
    const state = createEpisodeTripState(kind, 'whale', { viewportWidth: W, viewportHeight: H, xrayMode: true, rng });
    seekEpisodeToSec(state, kind, 0, env, runtime, { xray: true });

    let uid = 0;
    const host = { state, pxPerMeter: 4.5, viewportWidth: W, allocCreatureUid: () => ++uid } satisfies WildlifeHost;
    state.creatures = spawnEpisodeWildlife(host, kind, episodeAnchorX(W, kind));

    /** Paints one picture; returns how much is painted in all, and how much after the last word of the panel. */
    const picture = (withAnimals: boolean, lastWord: string): { all: number; after: number } => {
      const painted: string[] = [];
      const renderer = new OceanRenderer(canvas(recordingContext(painted)));
      renderer.setHudLayout(HUD);
      Object.assign(renderer, { xrayAlpha: 1 });
      renderer.render(withAnimals ? state : { ...state, creatures: [] });
      const at = painted.lastIndexOf(lastWord);
      return { all: painted.length, after: at < 0 ? -1 : painted.length - 1 - at };
    };

    let compared = 0;
    const over: number[] = [];
    for (let sec = 1; sec <= 60; sec += 1) {
      for (let i = 0; i < 10; i++) stepSimulation(state, 0.1, env, runtime);
      const row = state.episode ? phoneOnlySmallCard(state.episode, W, H)?.rows.at(-1) : undefined;
      if (!row) continue;
      const lastWord = row.value;
      const animals = picture(true, lastWord);
      const none = picture(false, lastWord);
      if (animals.after < 0 || animals.all === none.all) continue;
      compared++;
      if (animals.after !== none.after) over.push(sec);
    }
    assert.ok(compared > 0, 'no picture had both the small panel and an animal');
    assert.deepEqual(over, [], `animals are painted after the small panel, so over it, in ${over.length} of ${compared} pictures`);
  });
}
