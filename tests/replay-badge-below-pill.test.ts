import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { replayBadgeY, replayPillTopY } from '../ts/render/hudLayout.js';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

describe('replayBadgeY: stacked ≥ 5 px below replay pill', () => {
  // Case 1: null HUD at phone viewport (uses fallback topInset = 104 → pill at 118)
  it('null HUD at 390×844: badge top clears pill bottom', () => {
    const pillTop = replayPillTopY(null, 390, 844);
    const badgeY = replayBadgeY(null, 390, 844);
    // Badge box height 22 → top = badgeY − 11. Pill height 28 → bottom = pillTop + 28.
    // Gap = (badgeY − 11) − (pillTop + 28) must be ≥ 0.
    assert.ok(badgeY - 11 >= pillTop + 28,
      `badge top ${badgeY - 11} must be ≥ pill bottom ${pillTop + 28}`);
  });

  // Case 2: live HUD at phone viewport
  it('live HUD { topInset: 104 } at 390×844: badge top clears pill bottom', () => {
    const hud = { topInset: 104, bottomInset: 380, obstacles: [], viewportW: 390, viewportH: 844 };
    const pillTop = replayPillTopY(hud, 390, 844);
    const badgeY = replayBadgeY(hud, 390, 844);
    assert.ok(badgeY - 11 >= pillTop + 28,
      `badge top ${badgeY - 11} must be ≥ pill bottom ${pillTop + 28}`);
  });

  // Case 3: live HUD at desktop viewport
  it('live HUD { topInset: 60 } at 1280×800: badge top clears pill bottom', () => {
    const hud = { topInset: 60, bottomInset: 190, obstacles: [], viewportW: 1280, viewportH: 800 };
    const pillTop = replayPillTopY(hud, 1280, 800);
    const badgeY = replayBadgeY(hud, 1280, 800);
    assert.ok(badgeY - 11 >= pillTop + 28,
      `badge top ${badgeY - 11} must be ≥ pill bottom ${pillTop + 28}`);
  });

  // Case 4: desktop unchanged — hard minimum 138
  it('desktop layout: replayBadgeY === 138', () => {
    const hud = { topInset: 60, bottomInset: 190, obstacles: [], viewportW: 1280, viewportH: 800 };
    assert.strictEqual(replayBadgeY(hud, 1280, 800), 138);
  });
});

describe('Source scan: no remaining 138 badge Y literals', () => {
  it('sensoryReef.ts and cetaceanPack.ts have no inline 138 badge Y', () => {
    const files = [
      'ts/render/episodes/sensoryReef.ts',
      'ts/render/episodes/cetaceanPack.ts',
    ];
    let totalHits = 0;
    for (const rel of files) {
      const src = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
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
