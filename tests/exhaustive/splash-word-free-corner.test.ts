import { it } from 'node:test';
import assert from 'node:assert/strict';
import { ensureEpisodeChunk } from '../../ts/render/episodes.js';
import type { HudLayout } from '../../ts/render/hudLayout.js';
import { OceanRenderer } from '../../ts/renderer.js';
import { createSimRuntime } from '../../ts/sim/runtime.js';
import { createEpisodeTripState } from '../../ts/sim/tripState.js';
import { seekEpisodeToSec, stepSimulation } from '../../ts/simEngine.js';
import type { EpisodeState } from '../../ts/types.js';

interface Box { readonly text: string; readonly l: number; readonly r: number; readonly t: number; readonly b: number }

/** A canvas that draws nothing, but notes the place of every text, in the order they are drawn. */
function recordingContext(texts: Box[]): CanvasRenderingContext2D {
  let m = [1, 0, 0, 1, 0, 0] as [number, number, number, number, number, number];
  const saved: { m: typeof m; props: Record<string, unknown> }[] = [];
  let props: Record<string, unknown> = { font: '10px x', globalAlpha: 1, textAlign: 'start' };
  const times = (a: number, b: number, c: number, d: number, e: number, f: number): void => {
    const [A, B, C, D, E, F] = m;
    m = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F];
  };
  const fontPx = (): number => Number(/([\d.]+)px/.exec(String(props.font))?.[1] ?? 10);
  const widthOf = (text: string): number => text.length * fontPx() * 0.45;
  const gradient = { addColorStop: () => undefined };
  const own: Record<string, unknown> = {
    save: () => void saved.push({ m, props: { ...props } }),
    restore: () => { const s = saved.pop(); if (s) { m = s.m; props = s.props; } },
    translate: (x: number, y: number) => times(1, 0, 0, 1, x, y),
    scale: (x: number, y: number) => times(x, 0, 0, y, 0, 0),
    rotate: (a: number) => times(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0),
    transform: times,
    setTransform: (...a: typeof m) => { m = a; },
    resetTransform: () => { m = [1, 0, 0, 1, 0, 0]; },
    getTransform: () => ({ a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }),
    measureText: (text: string) => ({ width: widthOf(text) }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createConicGradient: () => gradient,
    createPattern: () => null,
    createImageData: (w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    fillText: (text: string, x: number, y: number) => {
      if (Number(props.globalAlpha) < 0.05) return;
      const w = widthOf(text);
      const h = fontPx();
      const left = props.textAlign === 'center' ? x - w / 2 : props.textAlign === 'right' || props.textAlign === 'end' ? x - w : x;
      const cx = m[0] * (left + w / 2) + m[2] * y + m[4];
      const cy = m[1] * (left + w / 2) + m[3] * y + m[5];
      texts.push({ text, l: cx - w / 2, r: cx + w / 2, t: cy - h / 2, b: cy + h / 2 });
    },
  };
  return new Proxy({}, {
    get: (_t, key) => own[String(key)] ?? props[String(key)] ?? (() => undefined),
    set: (_t, key, value) => { props[String(key)] = value; return true; },
  }) as CanvasRenderingContext2D;
}

/** As measured in the app: chapter circle at the bottom left, Kame at the bottom right. */
const HUD = {
  upright: { viewportW: 390, viewportH: 844, topInset: 104, bottomInset: 24, obstacles: [{ x: 16, y: 718, w: 56, h: 126 }, { x: 326, y: 757, w: 48, h: 48 }] },
  sideways: { viewportW: 844, viewportH: 390, topInset: 52, bottomInset: 24, obstacles: [{ x: 16, y: 268, w: 56, h: 122 }, { x: 784, y: 307, w: 44, h: 44 }] },
} as unknown as Record<'upright' | 'sideways', HudLayout>;

type Corner = 'bottom right' | 'top left';
/** The agreed places: the middle of the word, from the top, and which side it stands at. */
const PLACES = {
  upright: { 'bottom right': 844 - 200, 'top left': 350 },
  sideways: { 'bottom right': 390 - 100, 'top left': 100 },
} as const;

const CASES: readonly (readonly [EpisodeState['kind'], string, 'upright' | 'sideways', Corner | null])[] = [
  ['hammerhead_breath_hold', 'GILLS SHUT!', 'sideways', 'bottom right'],
  ['hammerhead_breath_hold', 'GILLS SHUT!', 'upright', 'bottom right'],
  ['dolphin_mud_ring', 'JAWS READY!', 'upright', 'top left'],
  ['sailfish_invisible_sword', 'NO FLINCH!', 'sideways', 'bottom right'],
  ['humboldt_squid_double_life', 'Water push!', 'sideways', null],
  ['coral_spawning', 'UPWARD SNOW!', 'sideways', 'top left'],
  ['coral_spawning', 'UPWARD SNOW!', 'upright', 'top left'],
];

for (const [kind, word, screen, corner] of CASES) {
  it(`${word} (${kind}, ${screen}) can be read all the time, in a corner, and stays there`, async (t) => {
    const w = HUD[screen].viewportW;
    const h = HUD[screen].viewportH;
    const texts: Box[] = [];
    const canvas = (ctx: CanvasRenderingContext2D): HTMLCanvasElement => ({ width: w, height: h, getContext: () => ctx, parentElement: null }) as unknown as HTMLCanvasElement;
    const old = { window: globalThis.window, document: globalThis.document, Path2D: globalThis.Path2D };
    Object.assign(globalThis, {
      window: { innerWidth: w, innerHeight: h, devicePixelRatio: 1 },
      document: { createElement: () => canvas(recordingContext([])) },
      Path2D: class { constructor() { return new Proxy(this, { get: () => () => undefined }); } },
    });
    t.after(() => Object.assign(globalThis, old));

    await new Promise<void>((done) => { if (ensureEpisodeChunk(kind, done)) done(); });
    const renderer = new OceanRenderer(canvas(recordingContext(texts)));
    renderer.setHudLayout(HUD[screen]);
    Object.assign(renderer, { xrayAlpha: 1 });
    const rng = (): number => 0.4;
    const env = { viewportWidth: w, viewportHeight: h, pxPerMeter: 4.5, rng } as Parameters<typeof stepSimulation>[2];
    const runtime = createSimRuntime(0, rng);
    const state = createEpisodeTripState(kind, 'whale', { viewportWidth: w, viewportHeight: h, xrayMode: true, rng });
    seekEpisodeToSec(state, kind, 0, env, runtime, { xray: true });

    const places: Box[] = [];
    const covered = new Set<string>();
    for (let sec = 0; sec < 240 && !(places.length > 0 && !texts.some((b) => b.text === word)); sec += 0.1) {
      stepSimulation(state, 0.1, env, runtime);
      texts.length = 0;
      renderer.render(state);
      const at = texts.findIndex((b) => b.text === word);
      const box = texts[at];
      if (!box) continue;
      places.push(box);
      for (const b of texts.slice(at + 1)) {
        if (b.l < box.r && b.r > box.l && b.t < box.b && b.b > box.t) covered.add(b.text);
      }
    }

    assert.ok(places.length > 10, `${word} was on the screen in only ${places.length} pictures`);
    assert.deepEqual([...covered], [], `${word} is covered by`);
    const first = places[0]!;
    for (const p of places) assert.ok(Math.abs(p.l - first.l) < 1 && Math.abs(p.t - first.t) < 1, `${word} jumps from ${Math.round(first.l)},${Math.round(first.t)} to ${Math.round(p.l)},${Math.round(p.t)}`);
    const middle = (first.t + first.b) / 2;
    const seen = first.l < 40 ? 'top left' : first.r > w - 90 ? 'bottom right' : 'the middle';
    assert.notEqual(seen, 'the middle', `${word} is in the middle of the screen, at ${Math.round(first.l)} to ${Math.round(first.r)} of ${w}`);
    if (corner) assert.equal(seen, corner);
    assert.ok(Math.abs(middle - PLACES[screen][seen as Corner]) < 3, `${word} is ${Math.round(middle)} px from the top`);
  });
}
