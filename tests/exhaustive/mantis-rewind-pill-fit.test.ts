import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeMantisShrimpKinematics,
  createMantisShrimpState,
} from '../../ts/episodes/mantisShrimpStrike.js';
import { drawMantisTelemetryCard } from '../../ts/render/episodes/sensoryReef/mantisShrimpStrikeCard.js';
import {
  mantisTelemetryCardRect,
  type EpisodeRenderContext,
} from '../../ts/render/episodesShared.js';

function fontPx(font: string): number {
  const m = /(\d+(?:\.\d+)?)px/.exec(font);
  return m ? Number(m[1]) : 10;
}

describe('mantis-rewind-pill-fit: STRIKE & STRAIN status badge stays padded inside pill', () => {
  const sampleTimes = [
    2,    // Ch 1 Burrow Emergence
    14,   // Ch 1 3-Pupil Lock • 16 Ch
    30,   // Ch 2 Loading Saddle Spring
    45,   // Ch 2 Latch Locked • 100%
    48.4, // Ch 3a Latch Ready…
    50.0, // Ch 3a 1.0× Real Speed • 2.7 ms!
    52.2, // Ch 3b ↺ Rewinding 2.7 ms Strike…
    54.0, // Ch 3c ↺ 500× Slow-Mo • 23 m/s
    59.0, // Ch 3c ↺ Hit #1 • 1,500 N
    64.0, // Ch 3c ↺ Hit #2 • 4,700°C Flash
    67.5, // Ch 3c ↺ Shell Shattered
    70.0, // Ch 3d Live • Shell Shattered
    79.0, // Ch 4 Burrow Feast
    83.5, // Ch 4 Meral Threat Display
    92.0, // Ch 4 Bouligand Armor Intact
  ];

  for (const [w, h] of [[844, 390], [1280, 800]] as const) {
    it(`keeps every phase badge padded inside its pill at ${w}x${h}`, () => {
      const card = mantisTelemetryCardRect(w, h);
      const overflows: string[] = [];

      for (const storyT of sampleTimes) {
        const ep = createMantisShrimpState(0, w, h);
        const k = computeMantisShrimpKinematics(storyT);
        Object.assign(ep, {
          chapter: k.chapter,
          ch3Beat: k.ch3Beat,
          strikeU: k.strikeU,
          saddleLoad: k.saddleLoad,
          latchLocked: k.latchLocked,
          clubSpeedMps: k.clubSpeedMps,
          impactForceN: k.impactForceN,
          cavTempC: k.cavTempC,
          flashAlpha: k.flashAlpha,
          inBulletTime: k.inBulletTime,
          meralSpread: k.meralSpread,
          phaseLabel: k.phaseLabel,
        });

        const expectedText = ep.phaseLabel.toUpperCase();
        const rects: Array<{ x: number; y: number; w: number; h: number }> = [];
        let drawnBadge: { text: string; measuredW: number; font: string } | null = null;
        let currentFont = '10px sans-serif';

        const ctx = new Proxy(
          {},
          {
            get(_target, key) {
              if (key === 'font') return currentFont;
              if (key === 'measureText') {
                return (text: string) => ({ width: text.length * 0.6 * fontPx(currentFont) });
              }
              if (key === 'fillText') {
                return (text: string) => {
                  if (text === expectedText) {
                    drawnBadge = {
                      text,
                      measuredW: text.length * 0.6 * fontPx(currentFont),
                      font: currentFont,
                    };
                  }
                };
              }
              return () => undefined;
            },
            set(_target, key, value) {
              if (key === 'font') currentFont = String(value);
              return true;
            },
          }
        ) as unknown as CanvasRenderingContext2D;

        const rctx = {
          roundRect(_c: CanvasRenderingContext2D, x: number, y: number, rw: number, rh: number) {
            rects.push({ x, y, w: rw, h: rh });
          },
        } as unknown as EpisodeRenderContext;

        drawMantisTelemetryCard(ctx, rctx, ep, storyT, w, h);

        assert.ok(drawnBadge !== null, `expected badge "${expectedText}" to be drawn at t=${storyT}s`);
        const badge = drawnBadge as { text: string; measuredW: number; font: string };
        const pillRect = rects[rects.length - 1];
        assert.ok(pillRect, `expected pill roundRect before badge text at t=${storyT}s`);
        assert.ok(
          pillRect.x >= card.x + 6 && pillRect.x + pillRect.w <= card.x + card.w - 6,
          `pill rect [${pillRect.x}, ${pillRect.x + pillRect.w}] must stay inside card [${card.x}, ${card.x + card.w}]`
        );
        const minHorizontalPad = 8; // >= 4 px on each side
        if (badge.measuredW > pillRect.w - minHorizontalPad) {
          overflows.push(
            `t=${storyT}s "${badge.text}" (${badge.measuredW.toFixed(1)}px at ${badge.font} > ${pillRect.w - minHorizontalPad}px)`
          );
        }
      }

      assert.deepEqual(overflows, [], `phase badge overflow at ${w}x${h}:\n${overflows.join('\n')}`);
    });
  }
});
