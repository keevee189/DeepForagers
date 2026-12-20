import { cuttlefishSlowMoPill } from '../ts/render/episodes/sensoryReef/cuttlefishHypnosis.js';
import { cuttlefishTelemetryCardRect } from '../ts/render/episodesShared.js';
import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';

describe('cuttlefishSlowMoPill', () => {
  it('desktop 1280×800: label equals today\'s string for strikeMs=25 and minW===270', () => {
    const { label, minW } = cuttlefishSlowMoPill(1280, 800, 25);
    assert.strictEqual(label, '↺  SLOW-MO REPLAY • 50× SLOWER  (25.0 ms)');
    assert.strictEqual(minW, 270);
  });

  it('compact 390×844: label has no "50×", keeps SLOW-MO REPLAY and 25.0 ms, and pill clears card rect', () => {
    const { label, minW } = cuttlefishSlowMoPill(390, 844, 25);
    assert.ok(label.includes('SLOW-MO REPLAY'), 'label must include "SLOW-MO REPLAY"');
    assert.ok(label.includes('25.0 ms'), 'label must include strikeMs value');
    assert.ok(!label.includes('50×'), 'label must NOT include "50×" on phones');
    assert.strictEqual(minW, 190);
    // 165 is the measured text width at 800 11.5px Outfit for "↺  SLOW-MO REPLAY  (25.0 ms)"
    // pill left = 12, pill width = max(minW, measuredText + pad=38), pill right = pillLeft + pillW
    // card rect x at 390×844; pill must end at least 8 px left of card
    const card = cuttlefishTelemetryCardRect(390, 844);
    const pillW = Math.max(minW, 165 + 38);
    const pillRight = 12 + pillW;
    assert.ok(pillRight <= card.x - 8, `pill right ${pillRight} must be ≤ card.x - 8 = ${card.x - 8}`);
  });
});
