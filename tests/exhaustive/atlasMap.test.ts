import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ATLAS_CLUSTERS,
  collectAtlasNavTargets,
  computeAtlasClusterLayout,
  findNextAtlasTarget,
  pickCenterAtlasTarget,
  renderExpeditionAtlas,
  type AtlasLayoutResult,
  type AtlasNavTarget,
  type AtlasPinInput,
} from '../../ts/atlasMap.js';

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
  assert.equal(pickCenterAtlasTarget([{ id: 'only', x: 100, y: 100 }], 1000, 600), 'only');
});

test('pickCenterAtlasTarget skips crowded center target for next outward clear target', () => {
  // Center pin overlaps neighbor horizontally when focused; outward pin has plenty of room
  const crowded: readonly AtlasNavTarget[] = [
    { id: 'center_crowded', x: 500, y: 300, kind: 'pin', label: 'Center Pin' },
    { id: 'neighbor', x: 560, y: 300, kind: 'pin', label: 'Neighbor' },
    { id: 'outward_clear', x: 250, y: 300, kind: 'pin', label: 'Clear Pin' },
  ];
  assert.equal(pickCenterAtlasTarget(crowded, 1000, 600), 'outward_clear');

  // Same check when all targets are clear: closest to center still wins
  const spacious: readonly AtlasNavTarget[] = [
    { id: 'center_clear', x: 500, y: 300, kind: 'pin', label: 'Center Pin' },
    { id: 'neighbor_far', x: 720, y: 300, kind: 'pin', label: 'Neighbor' },
    { id: 'outward_clear', x: 200, y: 300, kind: 'pin', label: 'Clear Pin' },
  ];
  assert.equal(pickCenterAtlasTarget(spacious, 1000, 600), 'center_clear');
});

test('pickCenterAtlasTarget uses cluster orb (1.14x) vs pin (1.22x) focus scale footprints', () => {
  // Wide empty label: orb rest top=-50, bottom=46, disc middle 14 above y, drawn ring (32 + 5) * 1.14 = 42.18;
  // pin rest left=-22, right=22, top=-34, bottom=34, disc middle 12 above y, drawn ring (22 + 5) * 1.22 = 32.94.
  const orbCenter: readonly AtlasNavTarget[] = [
    { id: 'orb_mid', x: 500, y: 300, kind: 'orb', label: '' },
    { id: 'above_neighbor', x: 500, y: 213, kind: 'pin', label: '' }, // restBottom = 247 > 243.82 -> orb ring overlaps
    { id: 'clear_west', x: 200, y: 300, kind: 'pin', label: '' },
  ];
  assert.equal(pickCenterAtlasTarget(orbCenter, 1000, 600), 'above_neighbor');

  const pinCenter: readonly AtlasNavTarget[] = [
    { id: 'pin_mid', x: 500, y: 300, kind: 'pin', label: '' },
    { id: 'above_neighbor', x: 500, y: 213, kind: 'pin', label: '' }, // restBottom = 247 <= 255.06 -> pin ring clears
    { id: 'clear_west', x: 200, y: 300, kind: 'pin', label: '' },
  ];
  assert.equal(pickCenterAtlasTarget(pinCenter, 1000, 600), 'pin_mid');

  // Pin ring-only overlap: dx = 46 leaves the resting boxes 2 px apart, but the neighbor starts 24 px from the disc middle (ring 32.94).
  const pinFocusOnlyOverlap: readonly AtlasNavTarget[] = [
    { id: 'pin_center', x: 500, y: 300, kind: 'pin', label: '' },
    { id: 'pin_neighbor', x: 546, y: 300, kind: 'pin', label: '' },
    { id: 'pin_clear', x: 200, y: 300, kind: 'pin', label: '' },
  ];
  assert.equal(pickCenterAtlasTarget(pinFocusOnlyOverlap, 1000, 600), 'pin_clear');
});

test('pickCenterAtlasTarget uses narrow (< 700 px) footprints, narrowLabel, and 5 px ring padding', () => {
  // Empty narrow pin: rest top=-18, bottom=42, disc middle at y, drawn ring (18 + 5) * 1.22 = 28.06.
  // Empty wide pin: rest top=-34, bottom=34, disc middle 12 above y, drawn ring (22 + 5) * 1.22 = 32.94.
  // With neighbor at y=364 (narrow restTop=346 >= 342 clears; wide restTop=330 < 334 overlaps).
  const targets: readonly AtlasNavTarget[] = [
    { id: 'center', x: 200, y: 300, kind: 'pin', label: '' },
    { id: 'below', x: 200, y: 364, kind: 'pin', label: '' },
    { id: 'clear_west', x: 40, y: 300, kind: 'pin', label: '' },
  ];
  assert.equal(pickCenterAtlasTarget(targets, 400, 600), 'center');
  assert.equal(pickCenterAtlasTarget(targets, 1000, 600), 'clear_west');

  // 5 px focus ring pad (S3): at y=233 the neighbor ends at 275, clear of the scaled disc alone (starts at 278.04)
  // but not of the ring around it (starts at 271.94), so center skips to above_graze (its box ends at 275, center starts at 282).
  const ringGraze: readonly AtlasNavTarget[] = [
    { id: 'center', x: 200, y: 300, kind: 'pin', label: '' },
    { id: 'above_graze', x: 200, y: 233, kind: 'pin', label: '' },
    { id: 'clear_west', x: 40, y: 300, kind: 'pin', label: '' },
  ];
  assert.equal(pickCenterAtlasTarget(ringGraze, 400, 600), 'above_graze');

  // S1: narrow orb uses narrowLabel below 700 px instead of wider shortLabel.
  const narrowOrbTargets: readonly AtlasNavTarget[] = [
    {
      id: 'cluster:peninsula_scotia',
      x: 200,
      y: 300,
      kind: 'orb',
      label: 'Antarctic Peninsula & Scotia',
      narrowLabel: 'Scotia Sea',
    },
    // Positioned right outside the resting "Scotia Sea" box and its ring, inside "Antarctic Peninsula & Scotia".
    { id: 'side_pin', x: 280, y: 300, kind: 'pin', label: '' },
    { id: 'far_west', x: 40, y: 300, kind: 'pin', label: '' },
  ];
  assert.equal(pickCenterAtlasTarget(narrowOrbTargets, 400, 600), 'cluster:peninsula_scotia');
});

test('pickCenterAtlasTarget falls back to largest minimum clearance when all targets overlap', () => {
  // Pair a+b sit very close (5px apart); target c is slightly further from pair (10px overlap)
  // Using empty wide pins in a row: the neighbor's box starts (distance - 22) from the disc middle, the ring reaches 32.94
  // Distance 40 -> ring gap = -14.94; Distance 20 -> ring gap = -32.94 (disc middle inside the neighbor's box)
  const allOverlap: readonly AtlasNavTarget[] = [
    { id: 'a_center', x: 500, y: 300, kind: 'pin', label: '' },
    { id: 'b_tight', x: 505, y: 300, kind: 'pin', label: '' },
    { id: 'c_least_bad', x: 545, y: 300, kind: 'pin', label: '' },
  ];
  // a_center overlaps b_tight heavily (dx=5 -> boxes -39); b_tight overlaps both;
  // c_least_bad is 40px from b_tight (dx=40 -> ring -14.94) -> largest min clearance
  assert.equal(pickCenterAtlasTarget(allOverlap, 1000, 600), 'c_least_bad');

  // Same minClearance, different center distances: closer-to-center wins even with larger id.
  // Tight pair (445, 450) overlaps itself badly (dx=5). a_outer (420, dist=80) and z_closer (475, dist=25)
  // are each 25px from the nearest pair member -> equal minClearance, z_closer wins on distance.
  const centerTieBreak: readonly AtlasNavTarget[] = [
    { id: 'a_outer', x: 420, y: 300, kind: 'pin', label: '' },
    { id: 'm1_tight', x: 445, y: 300, kind: 'pin', label: '' },
    { id: 'm2_tight', x: 450, y: 300, kind: 'pin', label: '' },
    { id: 'z_closer', x: 475, y: 300, kind: 'pin', label: '' },
  ];
  assert.equal(pickCenterAtlasTarget(centerTieBreak, 1000, 600), 'z_closer');

  // Exact tie in clearance & distance breaks deterministically by id
  const tiedOverlap: readonly AtlasNavTarget[] = [
    { id: 'z_tie', x: 510, y: 300, kind: 'pin', label: '' },
    { id: 'a_tie', x: 490, y: 300, kind: 'pin', label: '' },
  ];
  assert.equal(pickCenterAtlasTarget(tiedOverlap, 1000, 600), 'a_tie');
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
  const narwhal = targets.find((t) => t.id === 'narwhal');
  const gulf = targets.find((t) => t.id === 'cluster:gulf_florida');
  assert.ok(narwhal);
  assert.equal(narwhal.kind, 'pin');
  assert.equal(narwhal.label, 'Narwhal');
  assert.ok(gulf);
  assert.equal(gulf.kind, 'orb');
  assert.equal(gulf.label, ATLAS_CLUSTERS.gulf_florida.shortLabel);
  assert.equal(gulf.narrowLabel, ATLAS_CLUSTERS.gulf_florida.narrowLabel);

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

test('findNextAtlasTarget handles unknown currentId, single-target, bounded fallback, and sideways outlier rejection', () => {
  assert.equal(findNextAtlasTarget(SAMPLE_TARGETS, 'missing', 'right', 1000), 'west');
  assert.equal(findNextAtlasTarget([{ id: 'only', x: 100, y: 100 }], 'only', 'right', 1000), 'only');

  const moderateFallback: readonly AtlasNavTarget[] = [
    { id: 'origin', x: 200, y: 300 },
    // Outside +-49deg cone (along = 60, perp = 120) but within 2.5x fallback
    { id: 'diagonal', x: 260, y: 180 },
  ];
  assert.equal(findNextAtlasTarget(moderateFallback, 'origin', 'right', 1000), 'diagonal');

  // Extreme sideways outlier (Bluefin -> Electric Ray geometry: 10px up, 264px left) must stop rather than jump sideways
  const verticalOutlier: readonly AtlasNavTarget[] = [
    { id: 'bluefin', x: 937, y: 471 },
    { id: 'electric_ray', x: 673, y: 461 },
  ];
  assert.equal(findNextAtlasTarget(verticalOutlier, 'bluefin', 'up', 1280), 'bluefin');

  // Steep vertical outlier ahead must not block horizontal globe wrap on ArrowRight
  const wrapPastOutlier: readonly AtlasNavTarget[] = [
    { id: 'far_left', x: 120, y: 300 },
    { id: 'origin', x: 900, y: 300 },
    { id: 'steep_outlier', x: 910, y: 80 },
  ];
  assert.equal(findNextAtlasTarget(wrapPastOutlier, 'origin', 'right', 1000), 'far_left');
});

test('renderExpeditionAtlas dims spiderfy stems for filtered-out pins and keeps matched pins opaque', () => {
  const layout: AtlasLayoutResult = {
    mode: 'world',
    activeCluster: null,
    pins: [
      {
        id: 'matched_pin',
        kind: 'episode',
        lat: -18,
        lon: 147,
        x: 780,
        y: 320,
        anchorX: 760,
        anchorY: 300,
        spiderfied: true,
        label: 'Matched',
      },
      {
        id: 'filtered_pin',
        kind: 'episode',
        lat: -18,
        lon: 147,
        x: 790,
        y: 340,
        anchorX: 760,
        anchorY: 300,
        spiderfied: true,
        label: 'Filtered',
      },
    ],
    clusters: [],
  };

  const makeMockCtx = () => {
    const alphas: number[] = [];
    const stack: number[] = [];
    const ctx = {
      globalAlpha: 1,
      strokeStyle: '',
      fillStyle: '',
      lineWidth: 1,
      lineJoin: 'miter',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      font: '',
      save() { stack.push(this.globalAlpha); },
      restore() { this.globalAlpha = stack.pop() ?? 1; },
      clearRect() {},
      clip() {},
      createRadialGradient() { return { addColorStop() {} }; },
      fillRect() {},
      beginPath() {},
      moveTo() {},
      lineTo() {},
      closePath() {},
      arc() {},
      setLineDash() {},
      fillText() {},
      fill() { alphas.push(this.globalAlpha); },
      stroke() { alphas.push(this.globalAlpha); },
    };
    return { ctx: ctx as unknown as CanvasRenderingContext2D, alphas };
  };

  const view = { width: 1000, height: 540, centerLat: 0, centerLon: 0, zoom: 1 };

  const unfiltered = makeMockCtx();
  renderExpeditionAtlas(unfiltered.ctx, view, layout);
  assert.ok(unfiltered.alphas.every((a) => a === 1), 'unfiltered render keeps all alphas at 1');

  const filtered = makeMockCtx();
  renderExpeditionAtlas(filtered.ctx, view, layout, new Set(['matched_pin']));
  // Each spiderfied pin runs stroke (stem) + fill (dot) + stroke (ring) = 3 calls, followed by 1 outer rim stroke()
  assert.deepEqual(filtered.alphas.slice(-7, -1), [1, 1, 1, 0.15, 0.15, 0.15]);
  assert.deepEqual(filtered.alphas.slice(-1), [1]);
});
