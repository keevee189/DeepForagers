import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createEpisodeTripState } from '../../ts/simEngine.js';
import { drawBrinePoolEpisode, brinePoolXrayCardLayout } from '../../ts/render/episodes/polarAbyssal/brinePool.js';
import { shownCanvasExclusions } from '../../ts/render/sideCards.js';
import { SceneLabelManager } from '../../ts/render/sceneLabels.js';
import { pillHitsRect, sideCardAlpha, xrayPillMetrics, type HudRect } from '../../ts/render/hudLayout.js';

function makeStubCtx(): CanvasRenderingContext2D {
  const grad = { addColorStop() {} };
  const noop = () => {};
  const target: Record<string, unknown> = {
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    measureText: (t: string) => ({ width: t.length * 6.8 }),
    save: noop,
    restore: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    arc: noop,
    ellipse: noop,
    rect: noop,
    fill: noop,
    stroke: noop,
    fillRect: noop,
    strokeRect: noop,
    fillText: noop,
    strokeText: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    setLineDash: noop,
    clip: noop,
    drawImage: noop,
  };
  return new Proxy(target, {
    get(obj, prop) {
      if (prop in obj) return obj[prop as string];
      return noop;
    },
    set(obj, prop, value) {
      obj[prop as string] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

function runBrineDraw(w: number, h: number): { exclusions: HudRect[]; seaCard: HudRect; brineCard: HudRect } {
  const state = createEpisodeTripState('brine_pool', 'whale', { viewportWidth: w });
  const ep = state.episode!;
  assert.equal(ep.kind, 'brine_pool');
  const exclusions: HudRect[] = [];
  const centerX = w * 0.5;
  const rightShoreX = centerX + ep.poolHalfWidthPx;
  const haloclineY = h * 0.5;
  const topInset = w < h ? 88 : 52;
  const sideCard = sideCardAlpha(1, w, h) > 0;
  const { seaCard, brineCard } = brinePoolXrayCardLayout(
    ep,
    w,
    h,
    centerX,
    rightShoreX,
    haloclineY,
    topInset,
    [],
    sideCard,
    (text) => text.length * 6.8
  );
  const noop = () => {};
  const rctx = {
    depthToY: (d: number) => haloclineY + (d - ep.haloclineDepthM) * 10,
    drawGlowSprite: noop,
    drawDepthSnowPass: noop,
    roundRect: noop,
    hudLayout: { topInset, bottomInset: 24, obstacles: [] },
    addSceneExclusion: (rect: HudRect) => {
      exclusions.push(rect);
    },
  };
  drawBrinePoolEpisode(
    makeStubCtx(),
    rctx as never,
    ep,
    null,
    ep.anchorX - centerX,
    ep.haloclineDepthM,
    10,
    11.5,
    w,
    h,
    1
  );
  return { exclusions, seaCard, brineCard };
}

describe('brine-pool-small-screen-labels', () => {
  it('registers OCEAN and BRINE X-Ray card rects as scene exclusions so spotlights clear them on small phones', () => {
    for (const [w, h] of [[568, 320], [360, 640], [375, 667], [667, 375]] as const) {
      const { exclusions, seaCard, brineCard } = runBrineDraw(w, h);
      assert.ok(
        exclusions.some((r) => Math.abs(r.x - seaCard.x) < 1 && Math.abs(r.y - seaCard.y) < 1),
        `${w}x${h}: expected OCEAN card (${JSON.stringify(seaCard)}) in scene exclusions, got ${JSON.stringify(exclusions)}`
      );
      assert.ok(
        exclusions.some((r) => Math.abs(r.x - brineCard.x) < 1 && Math.abs(r.y - brineCard.y) < 1),
        `${w}x${h}: expected BRINE card (${JSON.stringify(brineCard)}) in scene exclusions, got ${JSON.stringify(exclusions)}`
      );
    }

    // With those exclusions, "165 PSU Density Wall" clears BRINE at 568x320 and stays visible at 667x375
    for (const [w, h, mustStayVisible] of [[568, 320, false], [667, 375, true]] as const) {
      const state = createEpisodeTripState('brine_pool', 'whale', { viewportWidth: w });
      const ep = state.episode!;
      const { exclusions, seaCard, brineCard } = runBrineDraw(w, h);
      const metrics = xrayPillMetrics(w, h);
      const text = '165 PSU Density Wall';
      const sideCard = sideCardAlpha(1, w, h) > 0;
      const mgr = new SceneLabelManager();
      const placed = mgr.update(
        1,
        'brine_pool',
        { x: w * 0.5, y: h * 0.45 },
        [{
          id: 'spotlight:brine_density_wall',
          text,
          color: '#6ee7b7',
          kind: 'spotlight',
          anchor: { x: w * 0.5 + 68, y: h * 0.5 + 6 },
          bw: text.length * 6.8 + metrics.padX,
          bh: metrics.height,
          ttlSec: 4,
        }],
        w,
        h,
        { exclusions: [...shownCanvasExclusions(ep, w, h, sideCard), ...exclusions] }
      );
      const p = placed[0];
      if (mustStayVisible) assert.ok(p, `${w}x${h}: spotlight label must remain visible`);
      if (p) {
        assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, seaCard, 0), false, `${w}x${h}: must not overlap OCEAN card`);
        assert.equal(pillHitsRect(p.lx, p.ly, p.bw, p.bh, brineCard, 0), false, `${w}x${h}: must not overlap BRINE card`);
      }
    }
  });
});
