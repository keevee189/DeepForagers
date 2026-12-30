import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { replayBadgeY, replayPillTopY } from '../../ts/render/hudLayout.js';
import { listSources } from '../helpers/repo.js';

describe('replayBadgeY: stacked cleanly above bottom-center replay pill', () => {
  // Case 1: null HUD at phone viewport (pill at 730 → badge at 698)
  it('null HUD at 390×844: badge bottom clears pill top', () => {
    const pillTop = replayPillTopY(null, 390, 844);
    const badgeY = replayBadgeY(null, 390, 844);
    // Badge box height 22 → bottom = badgeY + 11. Must sit above pillTop.
    assert.ok(badgeY + 11 <= pillTop,
      `badge bottom ${badgeY + 11} must be ≤ pill top ${pillTop}`);
  });

  // Case 2: live HUD at phone viewport with Story Panel open
  it('live HUD { topInset: 104, bottomInset: 380 } at 390×844: badge bottom clears pill top', () => {
    const hud = { topInset: 104, bottomInset: 380, obstacles: [], viewportW: 390, viewportH: 844 };
    const pillTop = replayPillTopY(hud, 390, 844);
    const badgeY = replayBadgeY(hud, 390, 844);
    assert.ok(badgeY + 11 <= pillTop,
      `badge bottom ${badgeY + 11} must be ≤ pill top ${pillTop}`);
  });

  // Case 3: live HUD at desktop viewport with Story Panel open
  it('live HUD { topInset: 60, bottomInset: 190 } at 1280×800: badge bottom clears pill top', () => {
    const hud = { topInset: 60, bottomInset: 190, obstacles: [], viewportW: 1280, viewportH: 800 };
    const pillTop = replayPillTopY(hud, 1280, 800);
    const badgeY = replayBadgeY(hud, 1280, 800);
    assert.ok(badgeY + 11 <= pillTop,
      `badge bottom ${badgeY + 11} must be ≤ pill top ${pillTop}`);
  });

  // Case 4: desktop Story Panel open → pill at 574, badge at 542
  it('desktop layout: replayBadgeY === 542', () => {
    const hud = { topInset: 60, bottomInset: 190, obstacles: [], viewportW: 1280, viewportH: 800 };
    assert.strictEqual(replayBadgeY(hud, 1280, 800), 542);
  });
});

describe('Source scan: no remaining 138 badge Y literals', () => {
  it('sensoryReef and cetaceanPack renderers have no inline 138 badge Y', () => {
    const files = [
      ...listSources('ts/render/episodes/sensoryReef'),
      ...listSources('ts/render/episodes/cetaceanPack'),
    ];
    let totalHits = 0;
    for (const absPath of files) {
      const src = fs.readFileSync(absPath, 'utf8');
      const lines = src.split('\n');
      for (const line of lines) {
        if (/^\s*138,\s*$/.test(line)) totalHits++;
        if (/replayCenterX,\s*138\s*,/.test(line)) totalHits++;
      }
    }
    assert.strictEqual(totalHits, 0,
      `expected 0 badge-y 138 literals, found ${totalHits}`);
  });
});
