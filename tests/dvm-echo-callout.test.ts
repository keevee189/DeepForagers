import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createDvmEpisodeState, dvmCardRect, dvmEchoCalloutPos } from '../ts/episodes/dvm.js';
import { drawDvmEpisode } from '../ts/render/episodes/polarAbyssal/dvm.js';
import { HUD_PILL_PAD, pillHitsRect, type HudLayout, type HudRect } from '../ts/render/hudLayout.js';
import { SceneLabelManager, type SceneLabelRequest } from '../ts/render/sceneLabels.js';
import type { EpisodeRenderContext } from '../ts/render/episodesShared.js';

function makeMockCtx(): CanvasRenderingContext2D {
  return new Proxy({} as Record<string, unknown>, {
    get: (own, key) =>
      key === 'measureText'
        ? (t: string) => ({ width: t.length * 6.5 })
        : key === 'globalAlpha'
          ? 1
          : /^create\w+Gradient$/.test(String(key))
            ? () => ({ addColorStop: () => {} })
            : own[key as string] ?? (() => {}),
    set: (own, key, val) => {
      own[key as string] = val;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

describe('DVM "Phantom Seafloor Echo" status card exclusion', () => {
  for (const [viewportW, viewportH] of [
    [390, 844],
    [412, 915],
  ] as const) {
    it(`keeps "Phantom Seafloor Echo" clear of dvmCardRect on ${viewportW}x${viewportH} upright phone across chapter 3`, () => {
      const card = dvmCardRect(viewportW, viewportH);
      const hud: HudLayout = {
        topInset: 104,
        bottomInset: 180,
        obstacles: [],
        viewportW,
        viewportH,
      };

      const ctx = makeMockCtx();
      // Sweep echo wave X and isolume Y across chapter 3 positions (near surface / 38-55 m)
      for (const waveDx of [-90, -40, 0, 40, 90]) {
        for (const isolumeY of [210, 240, 270, 310]) {
          const manager = new SceneLabelManager();
          const pending: SceneLabelRequest[] = [];
          const exclusions: HudRect[] = [];

          const rctx = {
            hudLayout: hud,
            depthToY: (depthM: number) => (depthM === 0 ? 110 : isolumeY),
            drawGlowSprite: () => {},
            roundRect: () => {},
            getCachedGradient: () => ({ addColorStop: () => {} }) as unknown as CanvasGradient,
            enqueueSceneLabel: (req: SceneLabelRequest, _alpha: number, excl?: ReadonlyArray<HudRect>) => {
              pending.push(req);
              if (excl) exclusions.push(...excl);
            },
            addSceneExclusion: (r: HudRect) => {
              exclusions.push(r);
            },
          } as unknown as EpisodeRenderContext;

          const ep = createDvmEpisodeState(viewportW * 0.5);
          ep.chapter = 2;
          ep.elapsed = 62;
          ep.isolumeDepthM = 45;
          ep.sonarEchoStrength = 0.9;
          ep.sonarEchoWaveX = ep.anchorX + waveDx;

          drawDvmEpisode(ctx, rctx, ep, null, 0, 45, 2.2, 62, viewportW, viewportH, 1);

          assert.equal(pending.length, 1, 'Expected Phantom Seafloor Echo label to be enqueued');
          const req = pending[0]!;
          const placed = manager.update(
            62,
            `ep:dvm:ch2|${viewportW}x${viewportH}|xray:1`,
            req.anchor,
            pending,
            viewportW,
            viewportH,
            { hud, exclusions }
          );

          for (const lbl of placed) {
            assert.equal(
              pillHitsRect(lbl.lx, lbl.ly, lbl.bw, lbl.bh, card, HUD_PILL_PAD),
              false,
              `Echo pill (${lbl.lx.toFixed(1)}, ${lbl.ly.toFixed(1)}, ${lbl.bw.toFixed(1)}x${lbl.bh}) overlaps dvmCardRect (${card.x}, ${card.y}, ${card.w}x${card.h}) at waveDx=${waveDx}, isolumeY=${isolumeY}`
            );
          }
        }
      }
    });

    it(`dvmEchoCalloutPos fallback also clears dvmCardRect on ${viewportW}x${viewportH}`, () => {
      const card = dvmCardRect(viewportW, viewportH);
      for (const echoCenterX of [105, 195, 285]) {
        for (const isolumeY of [210, 250, 290]) {
          const bw = 155;
          const bh = 24;
          const { lx, ly } = dvmEchoCalloutPos(echoCenterX, isolumeY, 50, bw, viewportW, viewportH, true);
          assert.equal(
            pillHitsRect(lx, ly, bw, bh, card, HUD_PILL_PAD),
            false,
            `Fallback echo (${lx.toFixed(1)}, ${ly.toFixed(1)}) overlaps dvmCardRect at x=${echoCenterX}, y=${isolumeY}`
          );
        }
      }
    });
  }
});
