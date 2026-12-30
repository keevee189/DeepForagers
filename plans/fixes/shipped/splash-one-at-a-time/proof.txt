import { it, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import type { HudLayout } from '../../ts/render/hudLayout.js';
import { OceanRenderer } from '../../ts/renderer.js';
import { createSimRuntime } from '../../ts/sim/runtime.js';
import { createDiveTripState } from '../../ts/sim/tripState.js';
import { stepSimulation } from '../../ts/simEngine.js';
import type { DiverSpecies } from '../../ts/types.js';

interface Box { readonly text: string; readonly l: number; readonly r: number; readonly t: number; readonly b: number }

/** A canvas that draws nothing, but notes the place of every splash word (the only texts in Chewy). */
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
      if (!String(props.font).includes('Chewy')) return;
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

const DIVES: readonly DiverSpecies[] = ['whale', 'seal', 'weddell', 'narwhal', 'penguin', 'leatherback', 'beaked_whale', 'bluefin_tuna'];
const STEP_SEC = 0.1;
const DIVE_SEC = 240;

/** Plays one dive and returns the splash words of every picture. */
function playDive(t: TestContext, diver: DiverSpecies, screen: 'upright' | 'sideways'): Box[][] {
  const w = HUD[screen].viewportW;
  const h = HUD[screen].viewportH;
  const texts: Box[] = [];
  const canvas = (ctx: CanvasRenderingContext2D): HTMLCanvasElement => ({ width: w, height: h, getContext: () => ctx, parentElement: null }) as unknown as HTMLCanvasElement;
  const old = { window: globalThis.window, document: globalThis.document, Path2D: globalThis.Path2D };
  const oldRandom = Math.random;
  let seed = 7;
  const rng = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  Object.assign(globalThis, {
    window: { innerWidth: w, innerHeight: h, devicePixelRatio: 1 },
    document: { createElement: () => canvas(recordingContext([])) },
    Path2D: class { constructor() { return new Proxy(this, { get: () => () => undefined }); } },
  });
  Math.random = rng;
  t.after(() => { Object.assign(globalThis, old); Math.random = oldRandom; });

  const renderer = new OceanRenderer(canvas(recordingContext(texts)));
  renderer.setHudLayout(HUD[screen]);
  Object.assign(renderer, { xrayAlpha: 1 });
  const env = { viewportWidth: w, viewportHeight: h, pxPerMeter: 4.5, rng } as Parameters<typeof stepSimulation>[2];
  const runtime = createSimRuntime(0, rng);
  const state = createDiveTripState(diver, 'typical', { viewportWidth: w, xrayMode: true });
  const pictures: Box[][] = [];
  for (let sec = 0; sec < DIVE_SEC; sec += STEP_SEC) {
    stepSimulation(state, STEP_SEC, env, runtime);
    texts.length = 0;
    renderer.render(state);
    pictures.push([...texts]);
  }
  return pictures;
}

const shown = (picture: readonly Box[]): string => picture.map((b) => b.text).join(' + ');

for (const screen of ['upright', 'sideways'] as const) {
  for (const diver of DIVES) {
    it(`${diver}, ${screen}: one splash word at a time, and none moves`, (t) => {
      const pictures = playDive(t, diver, screen);
      assert.ok(pictures.some((p) => p.length > 0), 'no splash word in the whole dive');
      const problems = new Set<string>();
      pictures.forEach((picture, i) => {
        if (picture.length > 1) problems.add(`together: ${shown(picture)}`);
        for (const b of picture) {
          const before = pictures[i - 1]?.find((p) => p.text === b.text);
          if (before && (Math.abs(before.r - b.r) > 1 || Math.abs(before.b - b.b) > 1)) problems.add(`${b.text} moves from ${Math.round(before.b)} to ${Math.round(b.b)} px`);
        }
      });
      assert.deepEqual([...problems], []);
    });
  }

  it(`beaked_whale, ${screen}: SLURP! can be read for a second, then "Caught" takes its place`, (t) => {
    const pictures = playDive(t, 'beaked_whale', screen);
    const from = pictures.findIndex((p) => p.some((b) => b.text === 'SLURP!'));
    assert.ok(from >= 0, 'SLURP! never shows');
    let to = from;
    while (shown(pictures[to] ?? []) === 'SLURP!') to += 1;
    const sec = (to - from) * STEP_SEC;
    assert.ok(sec > 0.8 && sec < 1.3, `SLURP! stands alone for ${sec.toFixed(1)} s`);
    const next = pictures[to] ?? [];
    assert.equal(next.length, 1);
    assert.match(next[0]!.text, /^Caught /);
    const slurp = pictures[from]![0]!;
    assert.ok(Math.abs(next[0]!.r - slurp.r) < 1, 'both end at the same right edge');
    assert.ok(Math.abs((next[0]!.t + next[0]!.b) / 2 - (slurp.t + slurp.b) / 2) < 1, 'both stand at the same height');
    const caught = pictures.slice(to).findIndex((p) => !p.some((b) => b.text === next[0]!.text));
    assert.ok(caught * STEP_SEC > 2.4, `${next[0]!.text} shows for only ${(caught * STEP_SEC).toFixed(1)} s`);
  });
}
