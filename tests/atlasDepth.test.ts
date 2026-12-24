import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  DEPTH_START_IDS,
  DEPTH_START_STORAGE_KEY,
  anchorDepthM,
  computeDepthBands,
  computeDepthLayout,
  depthBandAt,
  depthCardLeft,
  depthSpreadOptions,
  depthToYFraction,
  formatDepthM,
  formatDepthRange,
  isHeadingToRect,
  loadDepthStart,
  nextDepthTarget,
  pickDepthStart,
  saveDepthStart,
  spreadDepthRows,
  validateDepthRange,
  visibleClusterMembers,
  yFractionToDepth,
  type DepthEntry,
  type DepthLayoutOptions,
} from '../ts/atlasDepth.js';
import { DIVER_ORDER, DIVER_SPECS } from '../ts/divers.js';
import { EPISODE_CATALOG } from '../ts/episodes.js';

const CATALOG: readonly DepthEntry[] = [
  ...DIVER_ORDER.map((id) => ({
    id: `diver:${id}`,
    title: DIVER_SPECS[id].chatLabel,
    depthRangeM: DIVER_SPECS[id].depthRangeM,
  })),
  ...Object.values(EPISODE_CATALOG).map((ep) => ({
    id: `episode:${ep.id}`,
    title: ep.title,
    depthRangeM: ep.depthRangeM,
  })),
];
const BANDS = computeDepthBands(CATALOG);
const DESKTOP: DepthLayoutOptions = { width: 1160, height: 473, leftInset: 104, rightInset: 200, pitchX: 54, pitchY: 44, splitWideRows: true };
const PHONE: DepthLayoutOptions = { width: 340, height: 620, leftInset: 58, rightInset: 8, pitchX: 46, pitchY: 44, splitWideRows: false };

const TABLET: DepthLayoutOptions = { ...DESKTOP, width: 762, height: 376 };

const numbersIn = (text: string): number[] =>
  [...text.replace(/,/g, '').matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));

describe('Atlas Depth view data', () => {
  it('gives all 32 expeditions a valid depth range', () => {
    assert.equal(CATALOG.length, 32);
    for (const e of CATALOG) assert.deepEqual(validateDepthRange(e.depthRangeM), [], e.id);
    assert.ok(validateDepthRange({ minDepthM: 10, maxDepthM: 5 }).length > 0);
    assert.ok(validateDepthRange({ minDepthM: -80, maxDepthM: 5 }).length > 0);
  });

  it('matches the depths the app already shows', () => {
    for (const id of DIVER_ORDER) {
      const spec = DIVER_SPECS[id];
      const deepest = Math.max(...numbersIn(spec.modeLabels.deep));
      assert.deepEqual(spec.depthRangeM, { minDepthM: 0, maxDepthM: deepest }, id);
    }
    for (const ep of Object.values(EPISODE_CATALOG)) {
      const { minDepthM, maxDepthM, cursorLabel } = ep.depthRangeM;
      if (cursorLabel) continue;
      const shown = numbersIn(ep.depthLabel);
      assert.equal(maxDepthM, ep.id === 'gannet_plunge_dive' ? 12 : Math.max(...shown), ep.id);
      assert.equal(Math.abs(minDepthM), ep.id === 'gannet_plunge_dive' ? 30 : Math.min(...shown), ep.id);
    }
  });

  it('never shows a bare depth for the two stories that avoid one', () => {
    const labeled = Object.values(EPISODE_CATALOG).filter((ep) => ep.depthRangeM.cursorLabel);
    assert.deepEqual(labeled.map((ep) => ep.id).sort(), ['larvacean_mucus_palace', 'octopus_long_watch']);
  });
});

describe('Atlas Depth view scale', () => {
  it('maps depth to height without gaps or reversals', () => {
    assert.equal(BANDS[0]!.top, 0);
    assert.ok(Math.abs(BANDS[BANDS.length - 1]!.bottom - 1) < 1e-9);
    let prev = -1;
    for (let d = -50; d <= 4000; d += 5) {
      const y = depthToYFraction(d, BANDS);
      assert.ok(y > prev, `depth ${d} must sit below ${d - 5}`);
      assert.ok(Math.abs(yFractionToDepth(y, BANDS) - d) < 1e-6, `round trip at ${d}`);
      prev = y;
    }
  });

  it('keeps Cape Gannet in the sky', () => {
    const range = EPISODE_CATALOG.gannet_plunge_dive.depthRangeM;
    assert.equal(anchorDepthM(range), -30);
    assert.equal(depthBandAt(anchorDepthM(range), BANDS).id, 'sky');
    assert.equal(formatDepthRange(range), '+30 m → 12 m');
  });

  it('formats depths', () => {
    assert.equal(formatDepthM(2150), '2,150 m');
    assert.equal(formatDepthRange({ minDepthM: 0, maxDepthM: 2150 }), '0–2,150 m');
    assert.equal(formatDepthRange({ minDepthM: 1800, maxDepthM: 1800 }), '1,800 m');
    assert.equal(formatDepthRange({ minDepthM: 0.3, maxDepthM: 1 }), '0.3–1 m');
  });

  it('opens the 3,000 m+ band once an expedition goes deeper', () => {
    const height = (bands: typeof BANDS): number => bands[4]!.bottom - bands[4]!.top;
    const trench: DepthEntry = { id: 'trench', title: 'Trench', depthRangeM: { minDepthM: 0, maxDepthM: 10900 } };
    const opened = computeDepthBands([...CATALOG, trench]);
    assert.equal(opened[4]!.toM, 11000);
    assert.ok(height(opened) > 2 * height(BANDS));
    const rows = computeDepthLayout([...CATALOG, trench], opened, DESKTOP);
    assert.deepEqual(rows[rows.length - 1]!.markers.map((m) => m.id), ['trench']);
  });
});

describe('Atlas Depth view layout', () => {
  for (const [name, opts] of [['desktop', DESKTOP], ['tablet', TABLET], ['phone', PHONE]] as const) {
    it(`places every expedition once, inside its own zone, without overlaps (${name})`, () => {
      const rows = computeDepthLayout(CATALOG, BANDS, opts);
      const byId = new Map(CATALOG.map((e) => [e.id, e]));
      const ids = rows.flatMap((r) => r.cluster?.memberIds ?? r.markers.map((m) => m.id));
      assert.deepEqual([...ids].sort(), CATALOG.map((e) => e.id).sort());

      rows.forEach((row, i) => {
        assert.ok(row.y >= 20, `row ${i} is clipped at the top`);
        const members = row.cluster?.memberIds ?? row.markers.map((m) => m.id);
        for (const id of members) {
          const band = depthBandAt(anchorDepthM(byId.get(id)!.depthRangeM), BANDS);
          assert.ok(row.y >= band.top * opts.height && row.y <= band.bottom * opts.height, `${id} left ${band.id}`);
        }
        for (const m of row.cluster ? [row.cluster] : row.markers) {
          assert.ok(m.x - opts.pitchX / 2 >= opts.leftInset - 0.5, `${m.id} covers the ruler`);
          assert.ok(m.x + opts.pitchX / 2 <= opts.width - opts.rightInset + 0.5, `${m.id} is clipped`);
        }
      });
      const placed = rows.flatMap((r) => (r.cluster ? [r.cluster] : r.markers));
      placed.forEach((a, i) => {
        for (const b of placed.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 38, `${a.id} overlaps ${b.id}`);
      });
    });
  }

  it('keeps icons apart and hides placeholder depths at every size the page can have', () => {
    const problems: string[] = [];
    for (let width = 278; width <= 1162; width += 4) {
      for (const height of width < 700 ? [620] : [300, 358, 376, 412, 473, 575]) {
        const base = width < 700 ? PHONE : DESKTOP;
        const rows = computeDepthLayout(CATALOG, BANDS, { ...base, width, height });
        const placed = rows.flatMap((r) => (r.cluster ? [r.cluster] : r.markers));
        placed.forEach((a, i) => {
          for (const b of placed.slice(i + 1)) {
            if (Math.hypot(a.x - b.x, a.y - b.y) < 36) problems.push(`${width}x${height}: ${a.id} touches ${b.id}`);
          }
        });
        for (const { cluster } of rows) {
          if (cluster && /1,001/.test(formatDepthRange(cluster.range))) problems.push(`${width}x${height}: placeholder depth`);
        }
      }
    }
    assert.deepEqual(problems, []);
  });

  it('keeps the 1,800 m and 2,992 m heroes on separate rows on a small laptop', () => {
    const rowOf = (id: string): number =>
      computeDepthLayout(CATALOG, BANDS, DESKTOP).findIndex((r) => r.markers.some((m) => m.id === id));
    assert.ok(rowOf('diver:narwhal') < rowOf('diver:beaked_whale'));
  });

  it('sorts a shared row alphabetically', () => {
    const at = (title: string): DepthEntry => ({ id: title, title, depthRangeM: { minDepthM: 0, maxDepthM: 100 } });
    const rows = computeDepthLayout([at('Orca'), at('Coral'), at('Manta')], BANDS, DESKTOP);
    assert.equal(rows.length, 1);
    assert.deepEqual(rows[0]!.markers.map((m) => m.id), ['Coral', 'Manta', 'Orca']);
  });

  it('collapses a row into a cluster only when it does not fit', () => {
    const wide = computeDepthLayout(CATALOG, BANDS, DESKTOP);
    assert.equal(wide.filter((r) => r.cluster).length, 0, 'desktop shows every icon');
    const tall = computeDepthLayout(CATALOG, BANDS, TABLET);
    assert.equal(tall.filter((r) => r.cluster).length, 0, 'a tablet uses a second row instead');
    const narrow = computeDepthLayout(CATALOG, BANDS, PHONE).filter((r) => r.cluster);
    assert.ok(narrow.length >= 1, 'the crowded shallows collapse on a phone');
    for (const row of narrow) assert.ok(row.cluster!.memberIds.length > 5);
  });

  it('moves by rows with the arrow keys', () => {
    const grid = [
      { id: 'a', x: 100, y: 20 }, { id: 'b', x: 150, y: 22 }, { id: 'c', x: 300, y: 20 },
      { id: 'd', x: 160, y: 64 }, { id: 'e', x: 290, y: 64 },
      { id: 'f', x: 600, y: 110 },
    ];
    const go = (id: string, dir: 'left' | 'right' | 'up' | 'down'): string => nextDepthTarget(grid, id, dir);
    assert.equal(go('a', 'right'), 'b');
    assert.equal(go('c', 'left'), 'b');
    assert.equal(go('c', 'right'), 'c', 'stops at the end of the row');
    assert.equal(go('f', 'left'), 'f', 'never leaves the row sideways');
    assert.equal(go('c', 'down'), 'e');
    assert.equal(go('a', 'down'), 'd', 'takes the next row even when it is far to the side');
    assert.equal(go('e', 'down'), 'f');
    assert.equal(go('d', 'up'), 'b');
    assert.equal(go('a', 'up'), 'a');
  });

  it('reaches every expedition with the arrow keys', () => {
    for (const opts of [DESKTOP, TABLET, PHONE]) {
      const targets = computeDepthLayout(CATALOG, BANDS, opts).flatMap((r) => (r.cluster ? [r.cluster] : r.markers));
      const seen = new Set([targets[0]!.id]);
      for (const id of seen) {
        for (const dir of ['left', 'right', 'up', 'down'] as const) seen.add(nextDepthTarget(targets, id, dir));
      }
      assert.equal(seen.size, targets.length);
    }
  });

  it('shows only matching members of a cluster during a search', () => {
    assert.deepEqual(visibleClusterMembers(['a', 'b', 'c'], new Set(['b'])), ['b']);
    assert.deepEqual(visibleClusterMembers(['a', 'b'], new Set(['z'])), []);
    assert.deepEqual(visibleClusterMembers(['a', 'b'], null), ['a', 'b']);
  });
});

describe('Atlas Depth view beside the fixed preview card', () => {
  /** Column sizes measured in the app, with the tallest card any expedition has there. */
  const SCREENS = [
    { name: '1280x800', width: 1160, height: 526, cardHeight: 321, pitchX: 54, mayCover: 0 },
    { name: '834x1194', width: 762, height: 376, cardHeight: 353, pitchX: 54, mayCover: 0 },
    { name: '768x1024', width: 701, height: 452, cardHeight: 353, pitchX: 54, mayCover: 6 },
    { name: '641x900', width: 581, height: 618, cardHeight: 353, pitchX: 46, mayCover: 6 },
  ] as const;

  for (const { name, width, height, cardHeight, pitchX, mayCover } of SCREENS) {
    const base = width < 700 ? PHONE : DESKTOP;
    const before = computeDepthLayout(CATALOG, BANDS, { ...base, width, height });
    const spread = (): typeof before => spreadDepthRows(before, depthSpreadOptions(width, pitchX));

    it(`keeps rows, order and tap spacing, always in the same place (${name})`, () => {
      const rows = spread();
      const shape = (r: typeof before): unknown => r.map(({ y, markers, cluster }) => [y, markers.map((m) => [m.id, m.y]), cluster?.id]);
      assert.deepEqual(shape(rows), shape(before));
      assert.deepEqual(spread(), rows);
      for (const { markers } of rows) {
        markers.slice(1).forEach((m, i) => assert.ok(m.x - markers[i]!.x >= pitchX - 1e-6, `${m.id} is too close`));
        assert.ok(markers.every((m) => m.x - 21 > 36 && m.x + 21 < width), 'an icon is clipped');
      }
    });

    it(`covers at most ${mayCover} icons with the card (${name})`, () => {
      const covered = spread().flatMap((r) => r.markers).filter((m) => m.x + 21 > depthCardLeft(width) && m.y - 21 < 10 + cardHeight);
      assert.ok(covered.length <= mayCover, `covers ${covered.map((m) => m.id).join(', ')}`);
    });
  }

  it('knows when the mouse is on its way to the card', () => {
    const card = { left: 800, top: 10, right: 1100, bottom: 330 };
    const from = { x: 300, y: 450 };
    assert.ok(isHeadingToRect(from, { x: 330, y: 435 }, card, 0));
    assert.ok(!isHeadingToRect(from, { x: 270, y: 465 }, card, 0), 'away from it');
    assert.ok(!isHeadingToRect(from, { x: 300, y: 420 }, card, 0), 'straight up');
    assert.ok(!isHeadingToRect(from, { x: 330, y: 450 }, card, 0), 'passes below it');
    assert.ok(!isHeadingToRect(from, from, card, 0), 'not moving');
    assert.ok(isHeadingToRect({ x: 300, y: 100 }, { x: 330, y: 100 }, card, 0));
  });
});

describe('Atlas Depth view starting animal', () => {
  const WHALE = 'diver:whale';
  const storage = (initial: string | null): { getItem: () => string | null; setItem: (key: string, value: string) => void } => {
    let value = initial;
    return {
      getItem: () => value,
      setItem: (key, next) => {
        assert.equal(key, DEPTH_START_STORAGE_KEY);
        value = next;
      },
    };
  };

  it('offers five expeditions that exist', () => {
    assert.equal(DEPTH_START_IDS.length, 5);
    for (const id of DEPTH_START_IDS) assert.ok(CATALOG.some((e) => e.id === id), id);
  });

  it('starts with the sperm whale when nothing usable is saved', () => {
    const blocked = (): never => {
      throw new Error('storage blocked');
    };
    for (const saved of [null, '', 'diver:unicorn', '{"broken"']) {
      assert.equal(pickDepthStart(loadDepthStart(() => storage(saved)), () => 0.99), WHALE);
    }
    assert.equal(pickDepthStart(loadDepthStart(blocked), () => 0.99), WHALE);
    assert.doesNotThrow(() => saveDepthStart(WHALE, blocked));
  });

  it('never shows the same animal twice in a row, also after a reload', () => {
    const device = storage(null);
    const seen = new Set<string>();
    let last = '';
    for (let i = 0; i < 200; i++) {
      // Reading the saved value each time is what a reload does
      const id = pickDepthStart(loadDepthStart(() => device), () => (i * 0.618034) % 1);
      assert.notEqual(id, last);
      saveDepthStart(id, () => device);
      seen.add(id);
      last = id;
    }
    assert.equal(seen.size, 5);
  });
});
