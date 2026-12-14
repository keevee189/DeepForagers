import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { scanSources } from './helpers/repo.js';

describe('replayPillTopY', async () => {
  const { replayPillTopY } = await import('../ts/render/hudLayout.js');

  it('falls back to HUD_FALLBACK_TOP_INSET + HUD_PILL_PAD when hud is null', () => {
    assert.equal(replayPillTopY(null, 390, 844), 112);
  });

  it('uses live topInset + HUD_PILL_PAD when layout matches viewport', () => {
    const hud = { topInset: 104, bottomInset: 0, obstacles: [], viewportW: 390, viewportH: 844 };
    assert.equal(replayPillTopY(hud, 390, 844), 112);
  });

  it('clamps to 94 on desktop (topInset: 60 at 1280×800)', () => {
    const hud = { topInset: 60, bottomInset: 0, obstacles: [], viewportW: 1280, viewportH: 800 };
    assert.equal(replayPillTopY(hud, 1280, 800), 94);
  });

  it('falls back when viewport size mismatches', () => {
    const hud = { topInset: 104, bottomInset: 0, obstacles: [], viewportW: 1280, viewportH: 844 };
    assert.equal(replayPillTopY(hud, 390, 844), 112);
  });
});

describe('source scan: no hardcoded pillY = 94', () => {
  it('none of ts/render/episodes/*.ts contain const pillY = 94;', () => {
    const hits = scanSources('ts/render/episodes', 'const pillY = 94;');
    assert.equal(hits.length, 0, `found ${hits.length} hit(s): ${hits.join(', ')}`);
  });
});
