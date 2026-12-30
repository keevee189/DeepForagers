import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { scanSources } from '../helpers/repo.js';

describe('replayPillTopY', async () => {
  const { replayPillTopY } = await import('../../ts/render/hudLayout.js');

  it('anchors ~100 px above bottom (topY = h - 114) when hud is null', () => {
    assert.equal(replayPillTopY(null, 390, 844), 730);
  });

  it('anchors ~100 px above bottom when bottomInset is 0', () => {
    const hud = { topInset: 104, bottomInset: 0, obstacles: [], viewportW: 390, viewportH: 844 };
    assert.equal(replayPillTopY(hud, 390, 844), 730);
  });

  it('lifts 8 px above an open Story Panel (bottomInset: 190 at 1280×800)', () => {
    const hud = { topInset: 60, bottomInset: 190, obstacles: [], viewportW: 1280, viewportH: 800 };
    assert.equal(replayPillTopY(hud, 1280, 800), 574);
  });

  it('falls back when viewport size mismatches', () => {
    const hud = { topInset: 104, bottomInset: 240, obstacles: [], viewportW: 1280, viewportH: 844 };
    assert.equal(replayPillTopY(hud, 390, 844), 730);
  });

  it('lifts above #chapter-circle and Kame on narrow phones when horizontally overlapping (M3)', () => {
    for (const [w, h] of [[320, 568], [360, 640], [375, 667], [390, 844]] as const) {
      const circle = { x: 16, y: h - 126, w: 56, h: 126 };
      const kame = { x: w - 16 - 48, y: h - 87, w: 48, h: 48 };
      const hud = { topInset: 104, bottomInset: 24, obstacles: [circle, kame], viewportW: w, viewportH: h };
      for (const pillW of [180, 220, 260]) {
        const pillX = Math.max(12, (w - pillW) * 0.5);
        const pillH = 28;
        const y = replayPillTopY(hud, w, h, { x: pillX, w: pillW, h: pillH });
        for (const obs of [circle, kame]) {
          const overlapsX = pillX + pillW > obs.x - 8 && pillX < obs.x + obs.w + 8;
          if (overlapsX) {
            assert.ok(y + pillH <= obs.y - 8, `${w}x${h} pillW=${pillW}: pill bottom ${y + pillH} must clear obstacle top ${obs.y}`);
          }
        }
      }
    }
  });
});

describe('source scan: no hardcoded pillY = 94', () => {
  it('none of ts/render/episodes/*.ts contain const pillY = 94;', () => {
    const hits = scanSources('ts/render/episodes', 'const pillY = 94;');
    assert.equal(hits.length, 0, `found ${hits.length} hit(s): ${hits.join(', ')}`);
  });
});
