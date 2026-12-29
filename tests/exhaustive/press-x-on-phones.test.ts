import { it } from 'node:test';
import assert from 'node:assert/strict';
import { adaptXrayHint } from '../../ts/data.js';
import { getEpisodeFeatureFact } from '../../ts/episodeFeatureFacts.js';
import { ensureEpisodeChunk } from '../../ts/render/episodes.js';
import type { HudLayout } from '../../ts/render/hudLayout.js';
import { OceanRenderer } from '../../ts/renderer.js';
import { createSimRuntime } from '../../ts/sim/runtime.js';
import { createEpisodeTripState } from '../../ts/sim/tripState.js';
import { seekEpisodeToSec, stepSimulation } from '../../ts/simEngine.js';

const W = 390;
const H = 844;
const HUD = { viewportW: W, viewportH: H, topInset: 112, bottomInset: 68, obstacles: [] } as unknown as HudLayout;

function recordingContext(painted: string[]): CanvasRenderingContext2D {
  const props: Record<string, unknown> = { font: '12px sans-serif', globalAlpha: 1 };
  const gradient = { addColorStop: () => undefined };
  const own: Record<string, unknown> = {
    measureText: (text: string) => ({ width: text.length * 6 }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createConicGradient: () => gradient,
    createPattern: () => null,
    createImageData: (w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    fillText: (text: string) => void painted.push(text),
  };
  return new Proxy({}, {
    get: (_t, key) => own[String(key)] ?? props[String(key)] ?? (() => undefined),
    set: (_t, key, value) => { props[String(key)] = value; return true; },
  }) as CanvasRenderingContext2D;
}

it('adaptXrayHint replaces Press X / press X only on touch-only screens and is idempotent', () => {
  assert.equal(adaptXrayHint('Eye Heater • Press X', true), 'Eye Heater • Tap X-Ray');
  assert.equal(adaptXrayHint('Watch (press X to inspect)', true), 'Watch (tap X-Ray to inspect)');
  assert.equal(adaptXrayHint('Eye Heater • Tap X-Ray', true), 'Eye Heater • Tap X-Ray');
  assert.equal(adaptXrayHint('Eye Heater • Press X', false), 'Eye Heater • Press X');
  assert.equal(adaptXrayHint('Watch (press X to inspect)', false), 'Watch (press X to inspect)');
});

it('adapts episode feature fact interaction hints on touch-only screens only', () => {
  const fact = getEpisodeFeatureFact('cuttlefish_hypnosis', 'cuttlefish_cuttlebone');
  assert.match(fact.interaction, /Press X/);
  const touchText = adaptXrayHint(fact.interaction, true);
  assert.match(touchText, /Tap X-Ray/);
  assert.doesNotMatch(touchText, /press x/i);
  assert.equal(adaptXrayHint(fact.interaction, false), fact.interaction);
});

it('Swordfish, chapter 2, X-Ray off, touch-only phone: spotlight label says "Tap X-Ray", never "Press X"', async (t) => {
  const canvas = (ctx: CanvasRenderingContext2D): HTMLCanvasElement =>
    ({ width: W, height: H, getContext: () => ctx, parentElement: null }) as unknown as HTMLCanvasElement;
  const old = { window: globalThis.window, document: globalThis.document, Path2D: globalThis.Path2D };
  Object.assign(globalThis, {
    window: {
      innerWidth: W,
      innerHeight: H,
      devicePixelRatio: 1,
      matchMedia: (q: string) => ({ matches: q === '(hover: none)' }),
    },
    document: { createElement: () => canvas(recordingContext([])) },
    Path2D: class { constructor() { return new Proxy(this, { get: () => () => undefined }); } },
  });
  t.after(() => Object.assign(globalThis, old));

  await new Promise<void>((done) => { if (ensureEpisodeChunk('swordfish_bullet_time', done)) done(); });
  const rng = (): number => 0.4;
  t.mock.method(Math, 'random', rng);
  const env = { viewportWidth: W, viewportHeight: H, pxPerMeter: 4.5, rng } as Parameters<typeof stepSimulation>[2];
  const runtime = createSimRuntime(0, rng);
  const painted: string[] = [];
  const renderer = new OceanRenderer(canvas(recordingContext(painted)));
  renderer.setHudLayout(HUD);
  Object.assign(renderer, { xrayAlpha: 0 });
  const state = createEpisodeTripState('swordfish_bullet_time', 'whale', { viewportWidth: W, viewportHeight: H, xrayMode: false, rng });
  seekEpisodeToSec(state, 'swordfish_bullet_time', 0, env, runtime, { xray: false });
  let sawSpotlight = false;
  let sawTapXRay = false;
  const badLabels: string[] = [];
  for (let sec = 0; sec <= 40; sec += 1) {
    for (let i = 0; i < 10; i++) stepSimulation(state, 0.1, env, runtime);
    if (!state.activeSpotlight?.badgeText || !/eye heater/i.test(state.activeSpotlight.badgeText)) continue;
    state.activeSpotlight.elapsedSec = 1.5;
    painted.length = 0;
    renderer.render(state);
    for (const text of painted) {
      if (/eye heater/i.test(text)) sawSpotlight = true;
      if (/tap x-ray/i.test(text)) sawTapXRay = true;
      if (/press x/i.test(text)) badLabels.push(text);
    }
    if (sawSpotlight) break;
  }
  assert.ok(sawSpotlight, 'expected the Eye Heater spotlight label to be painted');
  assert.ok(sawTapXRay, 'expected touch-only phone spotlight label to say "Tap X-Ray"');
  assert.deepEqual(badLabels, [], `touch-only phone painted keyboard hint(s): ${badLabels.join(', ')}`);
});
