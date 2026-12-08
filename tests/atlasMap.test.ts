import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ATLAS_CLUSTERS,
  collectAtlasNavTargets,
  computeAtlasClusterLayout,
  findNextAtlasTarget,
  pickCenterAtlasTarget,
  type AtlasNavTarget,
  type AtlasPinInput,
} from '../ts/atlasMap.js';

const SAMPLE_TARGETS: readonly AtlasNavTarget[] = [
  { id: 'west', x: 120, y: 300 },
  { id: 'center', x: 500, y: 300 },
  { id: 'east', x: 880, y: 305 },
  { id: 'north', x: 500, y: 100 },
  { id: 'south', x: 495, y: 510 },
  // Near-vertical outlier slightly to the right of `center` — ArrowRight must prefer `east`, not `steepUp`
  { id: 'steepUp', x: 520, y: 140 },
];

test('pickCenterAtlasTarget selects the target closest to viewport center', () => {
  assert.equal(pickCenterAtlasTarget(SAMPLE_TARGETS, 1000, 600), 'center');
  assert.equal(pickCenterAtlasTarget([], 1000, 600), null);
});

test('findNextAtlasTarget prefers directional cone over steep off-axis targets', () => {
  assert.equal(findNextAtlasTarget(SAMPLE_TARGETS, 'center', 'right', 1000), 'east');
  assert.equal(findNextAtlasTarget(SAMPLE_TARGETS, 'center', 'left', 1000), 'west');
  assert.equal(findNextAtlasTarget(SAMPLE_TARGETS, 'center', 'up', 1000), 'north');
  assert.equal(findNextAtlasTarget(SAMPLE_TARGETS, 'center', 'down', 1000), 'south');
});

test('findNextAtlasTarget wraps horizontally across globe edges but stops vertically at poles', () => {
  assert.equal(findNextAtlasTarget(SAMPLE_TARGETS, 'east', 'right', 1000), 'west');
  assert.equal(findNextAtlasTarget(SAMPLE_TARGETS, 'west', 'left', 1000), 'east');
  assert.equal(findNextAtlasTarget(SAMPLE_TARGETS, 'north', 'up', 1000), 'north');
  assert.equal(findNextAtlasTarget(SAMPLE_TARGETS, 'south', 'down', 1000), 'south');
});

test('collectAtlasNavTargets includes both standalone pins and cluster orbs', () => {
  const pins: AtlasPinInput[] = [
    { id: 'narwhal', kind: 'diver', lat: 72, lon: -80, label: 'Narwhal' },
    { id: 'brine_pool', kind: 'episode', lat: 27.7, lon: -91.3, label: 'Brine Pool' },
    { id: 'lanternfish', kind: 'episode', lat: 26.8, lon: -79.2, label: 'Lanternfish' },
  ];
  const world = computeAtlasClusterLayout(
    pins,
    { width: 1000, height: 540, centerLat: 0, centerLon: 0, zoom: 1 },
    null
  );
  const targets = collectAtlasNavTargets(world);
  assert.ok(targets.some((t) => t.id === 'narwhal'));
  assert.ok(targets.some((t) => t.id === 'cluster:gulf_florida'));

  const def = ATLAS_CLUSTERS.gulf_florida;
  const cluster = computeAtlasClusterLayout(
    pins,
    { width: 1000, height: 540, centerLat: def.zoomLat, centerLon: def.zoomLon, zoom: def.targetZoom },
    'gulf_florida'
  );
  const clusterTargets = collectAtlasNavTargets(cluster);
  assert.ok(clusterTargets.some((t) => t.id === 'brine_pool'));
  assert.ok(clusterTargets.some((t) => t.id === 'lanternfish'));
  assert.equal(clusterTargets.some((t) => t.id.startsWith('cluster:')), false);
});

test('findNextAtlasTarget handles unknown currentId, single-target, and half-plane fallback', () => {
  assert.equal(findNextAtlasTarget(SAMPLE_TARGETS, 'missing', 'right', 1000), 'west');
  assert.equal(findNextAtlasTarget([{ id: 'only', x: 100, y: 100 }], 'only', 'right', 1000), 'only');

  const steepOnly: readonly AtlasNavTarget[] = [
    { id: 'origin', x: 200, y: 300 },
    // Outside +-49deg cone (along = 20, perp = 200), so half-plane fallback must still find it
    { id: 'steep', x: 220, y: 100 },
  ];
  assert.equal(findNextAtlasTarget(steepOnly, 'origin', 'right', 1000), 'steep');
});
