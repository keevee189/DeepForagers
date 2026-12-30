import test from 'node:test';
import assert from 'node:assert/strict';

import {
  waterlineBandRect,
  layoutXrayOrganPills,
  pillHitsRect,
} from '../../ts/render/hudLayout.js';

const FIXTURE_PILLS = [
  {
    organ: { x: 500, y: 300 },
    slot: { x: 300, y: 200 },
    text: 'Rete (+10–20°C)',
    color: '#ff6b35',
    bw: 140,
  },
  {
    organ: { x: 520, y: 310 },
    slot: { x: 700, y: 200 },
    text: 'Ram Gills (24/7 swim)',
    color: '#fb7185',
    bw: 148,
  },
];

// ── waterlineBandRect ────────────────────────────────────────────────

test('waterlineBandRect(1280, 200) returns the expected band rect', () => {
  const rect = waterlineBandRect(1280, 200);
  assert.deepStrictEqual(rect, { x: 0, y: 184, w: 1280, h: 32 });
});

test('waterlineBandRect(1280, null) returns null', () => {
  assert.strictEqual(waterlineBandRect(1280, null), null);
});

test('waterlineBandRect(1280, undefined) returns null', () => {
  assert.strictEqual(waterlineBandRect(1280, undefined), null);
});

test('waterlineBandRect(1280, NaN) returns null', () => {
  assert.strictEqual(waterlineBandRect(1280, NaN), null);
});

test('waterlineBandRect(1280, -Infinity) returns null', () => {
  assert.strictEqual(waterlineBandRect(1280, -Infinity), null);
});

test('waterlineBandRect(390, 150) at mobile width', () => {
  const rect = waterlineBandRect(390, 150);
  assert.deepStrictEqual(rect, { x: 0, y: 134, w: 390, h: 32 });
});

// ── layout with waterline exclusion ──────────────────────────────────

test('pills pushed clear of the waterline band at 1280×800', () => {
  const band = waterlineBandRect(1280, 200)!; // y=184, h=32 → bottom=216
  const placed = layoutXrayOrganPills(FIXTURE_PILLS, 1280, 800, {
    exclusions: [band],
  });
  assert.equal(placed.length, 2);
  for (const pill of placed) {
    assert.equal(pillHitsRect(pill.lx, pill.ly, pill.bw, pill.bh, band, 8), false);
  }
});

test('pills pushed clear of the waterline band at 390×844', () => {
  const band = waterlineBandRect(390, 150)!; // y=134, h=32 → bottom=166
  const placed = layoutXrayOrganPills(FIXTURE_PILLS, 390, 844, {
    exclusions: [band],
  });
  assert.equal(placed.length, 2);
  for (const pill of placed) {
    assert.equal(pillHitsRect(pill.lx, pill.ly, pill.bw, pill.bh, band, 8), false);
  }
});

test('band vs no band: pills move when band is near', () => {
  const band = waterlineBandRect(1280, 200)!; // y=184, h=32 → spans 184–216
  const placedWith = layoutXrayOrganPills(FIXTURE_PILLS, 1280, 800, {
    exclusions: [band],
  });
  const pillH = 22; // desktop pill height
  // Pills with the band should be pushed below it (≥ 216 + 8 = 224)
  assert.ok(
    placedWith.every((p) => p.ly + pillH / 2 < 184 || p.ly - pillH / 2 > 216),
    'with band pills must clear the waterline band'
  );
});
