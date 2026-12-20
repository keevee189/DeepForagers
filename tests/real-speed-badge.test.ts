import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { realSpeedBadgeY } from '../ts/render/episodesShared.js';
import type { HudLayout } from '../ts/render/hudLayout.js';
import { repoRoot } from './helpers/repo.js';

describe('realSpeedBadgeY', () => {
  it('null falls back to HUD_FALLBACK_TOP_INSET + 22 = 126, top 115 >= fallback 104', () => {
    const y = realSpeedBadgeY(null);
    assert.strictEqual(y, 126);
    assert.ok(y - 11 >= 104, `badge top ${y - 11} should be >= fallback bar 104`);
  });

  it('undefined also falls back to 126', () => {
    const y = realSpeedBadgeY(undefined);
    assert.strictEqual(y, 126);
    assert.ok(y - 11 >= 104);
  });

  it('measured phone HUD: topInset 118 → y = 140, top 129 >= 118', () => {
    const hud = { topInset: 118 } as HudLayout;
    const y = realSpeedBadgeY(hud);
    assert.strictEqual(y, 140);
    assert.ok(y - 11 >= 118, `badge top ${y - 11} should be >= measured topInset 118`);
  });

  it('desktop-like topInset 60 → clamp to 108 (no desktop move)', () => {
    const hud = { topInset: 60 } as HudLayout;
    const y = realSpeedBadgeY(hud);
    assert.strictEqual(y, 108);
  });
});

describe('source scan: no remaining literal 108 on real-speed badge calls', () => {
  it('the three files must not contain , 108, \'1.0× on the same line', () => {
    const files = [
      'ts/render/episodes/sensoryReef/cuttlefishHypnosis.ts',
      'ts/render/episodes/sensoryReef/electricRayBattery.ts',
      'ts/render/episodes/cetaceanPack/gannetPlungeDive.ts',
    ];
    const needle = "1.0× REAL SPEED";
    const badHits: string[] = [];
    const root = repoRoot();
    for (const rel of files) {
      const abs = path.join(root, rel);
      const content = fs.readFileSync(abs, 'utf8');
      const lines = content.split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes(needle) && lines[i].includes(', 108,')) {
          badHits.push(`${rel}:${i + 1}`);
        }
      }
    }
    assert.strictEqual(badHits.length, 0, `Expected no lines with '1.0× REAL SPEED' and ', 108,' but found: ${badHits.join(', ')}`);
    // Positive check (catches multi-line calls such as electricRayBattery's): every file uses the helper.
    for (const rel of files) {
      assert.ok(fs.readFileSync(path.join(root, rel), 'utf8').includes('realSpeedBadgeY(rctx.hudLayout)'), `${rel} must use realSpeedBadgeY`);
    }
  });
});
