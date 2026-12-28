import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createDvmEpisodeState } from '../ts/episodes/dvm.js';
import { drawDvmEpisode } from '../ts/render/episodes/polarAbyssal/dvm.js';
import { HUD_PILL_PAD, type HudLayout } from '../ts/render/hudLayout.js';
import type { EpisodeRenderContext } from '../ts/render/episodesShared.js';

interface RecordedBadge {
  readonly textY: number;
  readonly boxX: number;
  readonly boxY: number;
  readonly boxW: number;
  readonly boxH: number;
}

function renderAndMeasureIsolumeBadge(opts: {
  viewportW: number;
  viewportH: number;
  isolumeY: number;
  hudLayout: HudLayout | null;
}): RecordedBadge {
  const { viewportW, viewportH, isolumeY, hudLayout } = opts;
  const boxes: Array<{ x: number; y: number; w: number; h: number }> = [];
  let badgeTextY: number | null = null;
  let badgeBox: { x: number; y: number; w: number; h: number } | null = null;

  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (own, key) =>
      key === 'measureText'
        ? (t: string) => ({ width: t.length * 7 })
        : key === 'fillText'
          ? (t: string, _x: number, y: number) => {
              if (t === 'Isolume • the light level they follow') {
                badgeTextY = y;
                badgeBox = boxes[boxes.length - 1] ?? null;
              }
            }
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

  const rctx = {
    hudLayout,
    depthToY: (depthM: number) => (depthM === 0 ? -400 : isolumeY),
    drawGlowSprite: () => {},
    roundRect: (_c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
      boxes.push({ x, y, w, h });
    },
    getCachedGradient: () => ({ addColorStop: () => {} }) as unknown as CanvasGradient,
  } as unknown as EpisodeRenderContext;

  const ep = createDvmEpisodeState(viewportW * 0.5);
  drawDvmEpisode(ctx, rctx, ep, null, 0, ep.isolumeDepthM, 1.5, 5, viewportW, viewportH, 1);

  assert.ok(badgeTextY !== null && badgeBox !== null, 'Expected Isolume badge to be drawn');
  return {
    textY: badgeTextY,
    boxX: (badgeBox as { x: number; y: number; w: number; h: number }).x,
    boxY: (badgeBox as { x: number; y: number; w: number; h: number }).y,
    boxW: (badgeBox as { x: number; y: number; w: number; h: number }).w,
    boxH: (badgeBox as { x: number; y: number; w: number; h: number }).h,
  };
}

describe('DVM Isolume badge vertical HUD clamping', () => {
  it('clamps the Isolume badge above the bottom edge on 844x390 landscape phone when isolumeY is low', () => {
    const hud: HudLayout = {
      topInset: 52,
      bottomInset: 24,
      obstacles: [],
      viewportW: 844,
      viewportH: 390,
    };
    const badge = renderAndMeasureIsolumeBadge({
      viewportW: 844,
      viewportH: 390,
      isolumeY: 260,
      hudLayout: hud,
    });
    assert.ok(
      badge.boxY + badge.boxH <= 390 - hud.bottomInset - HUD_PILL_PAD,
      `Expected badge bottom (${badge.boxY + badge.boxH}) <= ${390 - hud.bottomInset - HUD_PILL_PAD}`
    );
    assert.ok(
      badge.boxY >= hud.topInset + HUD_PILL_PAD,
      `Expected badge top (${badge.boxY}) >= ${hud.topInset + HUD_PILL_PAD}`
    );
  });

  it('clamps the Isolume badge above the bottom edge on 844x390 even when hudLayout is null', () => {
    const badge = renderAndMeasureIsolumeBadge({
      viewportW: 844,
      viewportH: 390,
      isolumeY: 280,
      hudLayout: null,
    });
    assert.ok(
      badge.boxY + badge.boxH <= 390 - 24 - HUD_PILL_PAD,
      `Expected badge bottom (${badge.boxY + badge.boxH}) <= ${390 - 24 - HUD_PILL_PAD}`
    );
  });

  it('keeps the Isolume badge clear of the open Story Panel on 390x844 upright phone', () => {
    const hud: HudLayout = {
      topInset: 104,
      bottomInset: 310,
      obstacles: [],
      viewportW: 390,
      viewportH: 844,
    };
    const badge = renderAndMeasureIsolumeBadge({
      viewportW: 390,
      viewportH: 844,
      isolumeY: 460,
      hudLayout: hud,
    });
    const maxBottom = 844 - hud.bottomInset - HUD_PILL_PAD;
    assert.ok(
      badge.boxY + badge.boxH <= maxBottom,
      `Expected badge bottom (${badge.boxY + badge.boxH}) <= ${maxBottom} (above open Story Panel)`
    );
    assert.ok(
      badge.boxY >= hud.topInset + HUD_PILL_PAD,
      `Expected badge top (${badge.boxY}) >= ${hud.topInset + HUD_PILL_PAD}`
    );
  });

  it('lifts the Isolume badge above overlapping bottom-half HUD obstacles', () => {
    const toast = { x: 60, y: 740, w: 270, h: 48 };
    const hud: HudLayout = {
      topInset: 104,
      bottomInset: 24,
      obstacles: [toast],
      viewportW: 390,
      viewportH: 844,
    };
    const badge = renderAndMeasureIsolumeBadge({
      viewportW: 390,
      viewportH: 844,
      isolumeY: 660,
      hudLayout: hud,
    });
    assert.ok(
      badge.boxY + badge.boxH <= toast.y - HUD_PILL_PAD,
      `Expected badge bottom (${badge.boxY + badge.boxH}) <= ${toast.y - HUD_PILL_PAD} (clear of obstacle)`
    );
  });
});
