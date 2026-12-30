import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { realSpeedBadgeY } from '../../ts/render/episodesShared.js';
import type { HudLayout } from '../../ts/render/hudLayout.js';
import { scanSources } from '../helpers/repo.js';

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

describe('source scan: scanSources helper', () => {
  it('no remaining literal 108 on real-speed badge calls', () => {
    const hits = scanSources('ts/render/episodes', /, 108,.*1\.0× REAL SPEED/);
    assert.deepStrictEqual(hits, []);
  });

  it('three files use realSpeedBadgeY helper', () => {
    // With the measured HUD, or with the HUD and the phone's side card (`hudBelowSideCard`)
    const hits = ['realSpeedBadgeY(signHud)', 'realSpeedBadgeY(hudBelowSideCard(rctx.hudLayout'].flatMap((call) => scanSources('ts/render/episodes', call));
    const files = [
      'ts/render/episodes/sensoryReef/cuttlefishHypnosis.ts',
      'ts/render/episodes/sensoryReef/electricRayBattery.ts',
      'ts/render/episodes/cetaceanPack/gannetPlungeDive.ts',
    ];
    for (const rel of files) {
      assert.ok(
        hits.some((h) => h.includes(rel)),
        `${rel} must have at least one realSpeedBadgeY() call with the measured HUD`,
      );
    }
  });
});
