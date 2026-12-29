import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createEpisodeTripState } from '../../ts/simEngine.js';
import { drawDolphinMudRingEpisode } from '../../ts/render/episodes/cetaceanPack/dolphinMudRing.js';
import type { EpisodeRenderContext } from '../../ts/render/episodesShared.js';
import type { DolphinMudRingState } from '../../ts/types.js';

const GLOBALS = ['document', 'window', 'Path2D'] as const;
let saved: Array<[string, PropertyDescriptor | undefined]> = [];
const texts: string[] = [];
let shapes = 0;
const ctx: Record<string, unknown> = new Proxy({} as Record<string, unknown>, {
  get: (own, key) =>
    key === 'measureText' ? (t: string) => ({ width: t.length * 6 })
    : key === 'fillText' ? (t: string) => void texts.push(t)
    : key === 'fill' ? () => void shapes++
    : key === 'globalAlpha' ? 1
    : /^create\w+Gradient$/.test(String(key)) ? () => ({ addColorStop: () => {} })
    : key === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
    : own[key as string] ?? (() => {}),
});
const rctx = {
  hudLayout: null, depthToY: () => 0, drawGlowSprite: () => {}, roundRect: () => {}, getCachedGradient: () => ({}) as CanvasGradient,
} as unknown as EpisodeRenderContext;

function showsSign(w: number, h: number, chapter: 0 | 1, xray: 0 | 1): boolean {
  const ep = { ...(createEpisodeTripState('dolphin_mud_ring', 'whale', { viewportWidth: w }).episode as DolphinMudRingState), chapter };
  texts.length = 0;
  shapes = 0;
  drawDolphinMudRingEpisode(ctx as unknown as CanvasRenderingContext2D, rctx, ep, w, h, 5, xray, null);
  assert.ok(shapes > 20, `${w}x${h}: the scene is drawn (${shapes} shapes)`);
  return texts.some((t) => /^CARBONATE MUD BANK/i.test(t));
}

describe('dolphin-mud-bank-sign-covered: no mud bank sign under the labels on sideways phones', () => {
  before(() => {
    saved = GLOBALS.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
    const set = (key: string, value: unknown): void => void Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    set('window', { devicePixelRatio: 1 });
    set('Path2D', function Path2D() { return new Proxy({}, { get: () => () => {} }); });
    set('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  });
  after(() => {
    for (const [key, desc] of saved) {
      if (desc) Object.defineProperty(globalThis, key, desc);
      else Reflect.deleteProperty(globalThis, key);
    }
  });

  for (const [w, h] of [[844, 390], [568, 320]] as const) {
    it(`${w}x${h}: the sign is left out in chapters 1 and 2, with X-Ray on and off`, () => {
      const shown = ([0, 1] as const).flatMap((ch) => ([1, 0] as const).filter((x) => showsSign(w, h, ch, x)).map((x) => `chapter ${ch + 1}, X-Ray ${x ? 'on' : 'off'}`));
      assert.deepEqual(shown, []);
    });
  }

  it('other screens stay as they are: the sign shows with X-Ray off only', () => {
    for (const [w, h] of [[390, 844], [768, 1024], [1280, 800]] as const) {
      for (const ch of [0, 1] as const) assert.deepEqual([showsSign(w, h, ch, 1), showsSign(w, h, ch, 0)], [false, true], `${w}x${h}, chapter ${ch + 1}`);
    }
  });
});
