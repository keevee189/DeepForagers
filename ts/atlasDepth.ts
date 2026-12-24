/**
 * @fileoverview Pure layout helpers for the Atlas `Depth` view: a non-linear ocean cross-section that places
 * every expedition by how deep it goes. No DOM access.
 */

import type { DepthRangeM } from './types.js';

export type DepthBandId = 'sky' | 'sunlight' | 'twilight' | 'midnight' | 'trench';

export interface DepthBand {
  readonly id: DepthBandId;
  readonly title: string;
  readonly fromM: number;
  readonly toM: number;
  /** Top and bottom edges as fractions of the column height. */
  readonly top: number;
  readonly bottom: number;
}

export interface DepthEntry {
  readonly id: string;
  readonly title: string;
  readonly depthRangeM: DepthRangeM;
}

export interface DepthLayoutOptions {
  readonly width: number;
  readonly height: number;
  /** Space kept free of markers on each side (ruler on the left, zone captions on the right). */
  readonly leftInset: number;
  readonly rightInset: number;
  /** Center-to-center spacing of neighboring markers in a row. */
  readonly pitchX: number;
  /** Center-to-center spacing of neighboring rows. */
  readonly pitchY: number;
  /** Split a too-wide row into several while its zone has room. Off on phones, where groups read better. */
  readonly splitWideRows: boolean;
}

export interface PlacedDepthMarker {
  readonly id: string;
  readonly x: number;
  readonly y: number;
}

export interface PlacedDepthCluster {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly memberIds: readonly string[];
  readonly range: DepthRangeM;
}

/** One horizontal row: individual markers, or a single cluster badge when they would not fit. */
export interface DepthRow {
  readonly y: number;
  readonly markers: readonly PlacedDepthMarker[];
  readonly cluster: PlacedDepthCluster | null;
}

const SKY_TOP_M = -50;
const TRENCH_FROM_M = 3000;
const TRENCH_TEASER_WEIGHT = 6;
const TRENCH_OPEN_WEIGHT = 18;
/** Row centers drift by these fractions of the free width, so the rows do not stack in one block. */
const ROW_DRIFT = [-0.28, 0.16, -0.08, 0.3, -0.2, 0.06] as const;

/** The five vertical bands. The `3,000 m+` strip opens up once any entry goes deeper than 3,000 m. */
export function computeDepthBands(entries: readonly Pick<DepthEntry, 'depthRangeM'>[]): readonly DepthBand[] {
  const deepest = entries.reduce((d, e) => Math.max(d, e.depthRangeM.maxDepthM), 0);
  const hasTrench = deepest > TRENCH_FROM_M;
  const trenchTo = hasTrench ? Math.ceil(deepest / 1000) * 1000 : 4000;
  const defs: readonly (Omit<DepthBand, 'top' | 'bottom'> & { weight: number })[] = [
    { id: 'sky', title: 'Sky', fromM: SKY_TOP_M, toM: 0, weight: 9 },
    { id: 'sunlight', title: 'Sunlight Zone', fromM: 0, toM: 200, weight: 31 },
    { id: 'twilight', title: 'Twilight Zone', fromM: 200, toM: 1000, weight: 26 },
    { id: 'midnight', title: 'Midnight Zone', fromM: 1000, toM: TRENCH_FROM_M, weight: 28 },
    {
      id: 'trench',
      title: 'Abyss & Trenches',
      fromM: TRENCH_FROM_M,
      toM: trenchTo,
      weight: hasTrench ? TRENCH_OPEN_WEIGHT : TRENCH_TEASER_WEIGHT,
    },
  ];
  const total = defs.reduce((sum, d) => sum + d.weight, 0);
  let used = 0;
  return defs.map(({ weight, ...def }) => {
    const top = used / total;
    used += weight;
    return { ...def, top, bottom: used / total };
  });
}

/** The band a depth belongs to. A boundary depth belongs to the shallower band (200 m is still Sunlight). */
export function depthBandAt(depthM: number, bands: readonly DepthBand[]): DepthBand {
  if (depthM < 0) return bands[0]!;
  return bands.slice(1).find((b) => depthM <= b.toM) ?? bands[bands.length - 1]!;
}

/** Maps a depth to a `0..1` fraction of the column height, linear inside each band. */
export function depthToYFraction(depthM: number, bands: readonly DepthBand[]): number {
  const band = depthBandAt(depthM, bands);
  const t = Math.max(0, Math.min(1, (depthM - band.fromM) / (band.toM - band.fromM)));
  return band.top + t * (band.bottom - band.top);
}

/** Inverse of `depthToYFraction`, for the ruler cursor that follows the pointer. */
export function yFractionToDepth(fraction: number, bands: readonly DepthBand[]): number {
  const f = Math.max(0, Math.min(1, fraction));
  const band = bands.find((b) => f <= b.bottom) ?? bands[bands.length - 1]!;
  return band.fromM + ((f - band.top) / (band.bottom - band.top)) * (band.toM - band.fromM);
}

/** Where an entry's icon sits: its deepest point, or its sky height when it starts above the water. */
export function anchorDepthM(range: DepthRangeM): number {
  return range.minDepthM < 0 ? range.minDepthM : range.maxDepthM;
}

/** `2,150 m`, or `+30 m` above the water. */
export function formatDepthM(depthM: number): string {
  const n = Math.abs(depthM).toLocaleString('en-US', { maximumFractionDigits: 1 });
  return depthM < 0 ? `+${n} m` : `${n} m`;
}

/** `0–2,150 m`, `1,800 m`, or `+30 m → 12 m` across the waterline. */
export function formatDepthRange(range: DepthRangeM): string {
  if (range.minDepthM === range.maxDepthM) return formatDepthM(range.maxDepthM);
  if (range.minDepthM < 0) return `${formatDepthM(range.minDepthM)} → ${formatDepthM(range.maxDepthM)}`;
  return `${formatDepthM(range.minDepthM).replace(' m', '')}–${formatDepthM(range.maxDepthM)}`;
}

/** Problems with a depth range, empty when valid. */
export function validateDepthRange(range: DepthRangeM): string[] {
  const issues: string[] = [];
  if (!Number.isFinite(range.minDepthM) || !Number.isFinite(range.maxDepthM)) issues.push('depths must be finite');
  if (range.minDepthM > range.maxDepthM) issues.push('minDepthM must not be deeper than maxDepthM');
  if (range.minDepthM < SKY_TOP_M) issues.push(`minDepthM must not be above ${formatDepthM(SKY_TOP_M)}`);
  if (range.maxDepthM < 0) issues.push('maxDepthM must reach the water');
  return issues;
}

/** Cluster members to show: all of them, or only the search matches while a search is active. */
export function visibleClusterMembers(
  memberIds: readonly string[],
  matchedIds: ReadonlySet<string> | null
): readonly string[] {
  return matchedIds ? memberIds.filter((id) => matchedIds.has(id)) : memberIds;
}

interface Bucket {
  entries: DepthEntry[];
  /** Mean of the members' true vertical positions. */
  y: number;
}

function mergeBuckets(a: Bucket, b: Bucket): Bucket {
  const n = a.entries.length + b.entries.length;
  return {
    entries: [...a.entries, ...b.entries],
    y: (a.y * a.entries.length + b.y * b.entries.length) / n,
  };
}

/**
 * Groups one band's entries into rows at least `pitch` apart, keeping them inside the band. Rows that are too
 * wide split by depth when `splitWideRows` is set and the band has room; the caller clusters the rest.
 */
function layoutBand(
  entries: readonly DepthEntry[],
  yOf: (e: DepthEntry) => number,
  top: number,
  bottom: number,
  prevRowY: number,
  opts: DepthLayoutOptions,
  maxPerRow: number
): Bucket[] {
  const pitch = opts.pitchY;
  // A sky strip thinner than an icon lets it dip into the water rather than clip at the top edge
  const middle = Math.max((top + bottom) / 2, pitch / 2 - 1);
  const hi = Math.max(bottom - pitch / 2, middle);
  const lo = Math.min(Math.max(Math.min(top + pitch / 2, middle), prevRowY + pitch), hi);
  const maxRows = Math.max(1, Math.floor((hi - lo) / pitch + 1e-6) + 1);
  const buckets: Bucket[] = [...entries]
    .sort((a, b) => yOf(a) - yOf(b))
    .map((e) => ({ entries: [e], y: yOf(e) }));

  // Merge the closest neighbors until every gap is at least half a row and the band has room for all rows
  while (buckets.length > 1) {
    let closest = 0;
    for (let i = 1; i < buckets.length - 1; i++) {
      if (buckets[i + 1]!.y - buckets[i]!.y < buckets[closest + 1]!.y - buckets[closest]!.y) closest = i;
    }
    const gap = buckets[closest + 1]!.y - buckets[closest]!.y;
    if (gap >= pitch / 2 && buckets.length <= maxRows) break;
    buckets.splice(closest, 2, mergeBuckets(buckets[closest]!, buckets[closest + 1]!));
  }

  for (let i = 0; opts.splitWideRows && i < buckets.length; i++) {
    const wide = buckets[i]!;
    const parts = Math.ceil(wide.entries.length / maxPerRow);
    if (parts === 1 || buckets.length + parts - 1 > maxRows) continue;
    const size = Math.ceil(wide.entries.length / parts);
    const split = Array.from({ length: parts }, (_, k) => {
      const part = wide.entries.slice(k * size, (k + 1) * size);
      return { entries: part, y: part.reduce((sum, e) => sum + yOf(e), 0) / part.length };
    });
    buckets.splice(i, 1, ...split);
    i += parts - 1;
  }

  // Still too wide, but the band as a whole has room: share its entries evenly, shallowest row first
  if (opts.splitWideRows && entries.length <= maxRows * maxPerRow && buckets.some((b) => b.entries.length > maxPerRow)) {
    const all = buckets.flatMap((b) => b.entries).sort((a, b) => yOf(a) - yOf(b));
    const size = Math.ceil(all.length / maxRows);
    buckets.length = 0;
    for (let i = 0; i < all.length; i += size) {
      const part = all.slice(i, i + size);
      buckets.push({ entries: part, y: part.reduce((sum, e) => sum + yOf(e), 0) / part.length });
    }
  }

  // Spread the rows to a full pitch: push down from the top, then back up from the bottom
  let prev = Number.NEGATIVE_INFINITY;
  for (const b of buckets) {
    b.y = Math.max(b.y, lo, prev + pitch);
    prev = b.y;
  }
  let next = Number.POSITIVE_INFINITY;
  for (const b of [...buckets].reverse()) {
    b.y = Math.min(b.y, hi, next - pitch);
    next = b.y;
  }
  return buckets;
}

/**
 * Places every entry in rows, shallowest first and alphabetical inside a row. A row that would be wider than
 * the free width becomes one cluster badge.
 */
export function computeDepthLayout(
  entries: readonly DepthEntry[],
  bands: readonly DepthBand[],
  opts: DepthLayoutOptions
): readonly DepthRow[] {
  const freeW = Math.max(opts.pitchX, opts.width - opts.leftInset - opts.rightInset);
  const maxPerRow = Math.max(1, Math.floor(freeW / opts.pitchX));
  const centerX = opts.leftInset + freeW / 2;
  const yOf = (e: DepthEntry): number => depthToYFraction(anchorDepthM(e.depthRangeM), bands) * opts.height;

  const rows: DepthRow[] = [];
  for (const band of bands) {
    const members = entries.filter((e) => depthBandAt(anchorDepthM(e.depthRangeM), bands).id === band.id);
    if (members.length === 0) continue;
    const top = band.top * opts.height;
    const bottom = band.bottom * opts.height;
    for (const bucket of layoutBand(members, yOf, top, bottom, rows.at(-1)?.y ?? Number.NEGATIVE_INFINITY, opts, maxPerRow)) {
      const sorted = [...bucket.entries].sort((a, b) => a.title.localeCompare(b.title, 'en'));
      const clustered = sorted.length > maxPerRow;
      const rowW = clustered ? opts.pitchX : sorted.length * opts.pitchX;
      const drift = ROW_DRIFT[rows.length % ROW_DRIFT.length]! * (freeW - rowW);
      const rowCenter = centerX + drift;
      if (clustered) {
        // Entries with a `cursorLabel` have only a placeholder depth, which must not be shown
        const exact = sorted.filter((e) => !e.depthRangeM.cursorLabel);
        const anchors = (exact.length > 0 ? exact : sorted).map((e) => anchorDepthM(e.depthRangeM));
        const id = `depth:${sorted[0]!.id}`;
        rows.push({
          y: bucket.y,
          markers: [],
          cluster: {
            id,
            x: rowCenter,
            y: bucket.y,
            memberIds: sorted.map((e) => e.id),
            range: { minDepthM: Math.min(...anchors), maxDepthM: Math.max(...anchors) },
          },
        });
      } else {
        rows.push({
          y: bucket.y,
          markers: sorted.map((e, i) => ({
            id: e.id,
            x: rowCenter + (i - (sorted.length - 1) / 2) * opts.pitchX,
            y: bucket.y,
          })),
          cluster: null,
        });
      }
    }
  }
  return rows;
}

/** Icons whose centers are this close vertically count as one row. */
const SAME_ROW_PX = 8;

/**
 * Arrow-key movement by rows: left/right step along the current row and stop at its ends; up/down go to the
 * horizontally nearest icon of the adjacent row. Returns `currentId` when there is nowhere to go.
 */
export function nextDepthTarget(
  targets: readonly { readonly id: string; readonly x: number; readonly y: number }[],
  currentId: string,
  direction: 'left' | 'right' | 'up' | 'down'
): string {
  const current = targets.find((t) => t.id === currentId);
  if (!current) return currentId;
  const horizontal = direction === 'left' || direction === 'right';
  const sign = direction === 'right' || direction === 'down' ? 1 : -1;
  const ahead = targets.filter((t) =>
    horizontal
      ? Math.abs(t.y - current.y) <= SAME_ROW_PX && (t.x - current.x) * sign > 1
      : (t.y - current.y) * sign > SAME_ROW_PX
  );
  if (ahead.length === 0) return currentId;
  const rowDistance = Math.min(...ahead.map((t) => Math.abs(t.y - current.y)));
  return ahead
    .filter((t) => horizontal || Math.abs(t.y - current.y) <= rowDistance + SAME_ROW_PX)
    .reduce((best, t) => (Math.abs(t.x - current.x) < Math.abs(best.x - current.x) ? t : best)).id;
}

export interface DepthSpreadOptions {
  /** Preferred center of the leftmost icon, and how far left it may move when a row needs the room. */
  readonly left: number;
  readonly minLeft: number;
  /** Center of the rightmost icon that still clears the preview card. */
  readonly right: number;
  /** Rows from this height down lie below the card, so a long one may run past `right`. */
  readonly belowCardY: number;
  /** Smallest center-to-center spacing. */
  readonly pitchX: number;
}

/** Below this column width the fixed preview card uses its tablet size. */
export const DEPTH_TABLET_WIDTH_PX = 1000;
/** Must match `--ruler-w` and the card widths of `.has-fixed-card` in styles/10-depth-column.css. */
export const DEPTH_SLIM_RULER_PX = 36;
export const DEPTH_CARD_MARGIN_PX = 10;
/** Room kept for the card's height, whichever animal it shows. */
export const DEPTH_CARD_COLUMN_PX = 360;
export const DEPTH_ICON_RADIUS_PX = 22;

/** Left edge of the preview card at the top right of a column. */
export function depthCardLeft(columnWidth: number): number {
  return columnWidth - DEPTH_CARD_MARGIN_PX - (columnWidth < DEPTH_TABLET_WIDTH_PX ? 280 : 320);
}

/** Where the icons may sit on tablets and desktop: between the slim ruler and the card. */
export function depthSpreadOptions(columnWidth: number, pitchX: number): DepthSpreadOptions {
  return {
    // The depth pill crosses the ruler's line, so icons start a little further right when there is room
    left: DEPTH_SLIM_RULER_PX + 40,
    minLeft: DEPTH_SLIM_RULER_PX + DEPTH_ICON_RADIUS_PX + 1,
    right: depthCardLeft(columnWidth) - DEPTH_ICON_RADIUS_PX - 6,
    belowCardY: DEPTH_CARD_MARGIN_PX + DEPTH_CARD_COLUMN_PX + DEPTH_ICON_RADIUS_PX,
    pitchX,
  };
}

/** Largest extra gap between two icons, as a fraction of the pitch. */
const MAX_EXTRA_GAP = 0.6;

/** A fixed `0..1` value for a text, so that an icon is in the same place on every visit. */
function seededFraction(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Moves the icons of each row left of the preview card, with slightly uneven gaps. Rows, their order and their
 * heights stay as they are. A row that does not fit keeps the smallest spacing and runs on to the right.
 */
export function spreadDepthRows(rows: readonly DepthRow[], opts: DepthSpreadOptions): readonly DepthRow[] {
  return rows.map((row) => {
    const icons = row.cluster ? [row.cluster] : row.markers;
    const gaps = icons.length - 1;
    const need = gaps * opts.pitchX;
    const left = row.y >= opts.belowCardY ? opts.left : Math.max(opts.minLeft, Math.min(opts.left, opts.right - need));
    const slack = Math.max(0, opts.right - left - need);
    const maxExtra = gaps > 0 ? Math.min(slack / gaps, opts.pitchX * MAX_EXTRA_GAP) : 0;
    const extras = icons.slice(1).map((m) => maxExtra * (0.2 + 0.8 * seededFraction(m.id)));
    const spare = slack - extras.reduce((sum, e) => sum + e, 0);
    // At most half of what is left over, so that rows lean to the left
    let x = left + spare * 0.5 * seededFraction(`row:${icons[0]!.id}`);
    const xs = [x, ...extras.map((extra) => (x += opts.pitchX + extra))];
    return {
      y: row.y,
      markers: row.markers.map((m, i) => ({ ...m, x: xs[i]! })),
      cluster: row.cluster && { ...row.cluster, x: xs[0]! },
    };
  });
}

export interface DepthRect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** True when moving from `from` through `to` leads to `rect`, or passes it by less than `pad`. */
export function isHeadingToRect(
  from: { readonly x: number; readonly y: number },
  to: { readonly x: number; readonly y: number },
  rect: DepthRect,
  pad: number
): boolean {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.hypot(dx, dy) < 2) return false;
  let near = 0;
  let far = Number.POSITIVE_INFINITY;
  for (const [start, d, lo, hi] of [
    [from.x, dx, rect.left - pad, rect.right + pad],
    [from.y, dy, rect.top - pad, rect.bottom + pad],
  ] as const) {
    if (d === 0) {
      if (start < lo || start > hi) return false;
      continue;
    }
    const a = (lo - start) / d;
    const b = (hi - start) / d;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return near <= far;
}

/** Animals that can be open when the Depth view appears. The first one greets a first visit. */
export const DEPTH_START_IDS = [
  'diver:whale',
  'episode:cuttlefish_hypnosis',
  'episode:humboldt_squid_double_life',
  'episode:gannet_plunge_dive',
  'diver:beaked_whale',
] as const;

export const DEPTH_START_STORAGE_KEY = 'deepforagers.depthStart';

/** The last starting animal, or `null` when nothing valid is saved or storage is blocked. */
export function loadDepthStart(getStorage: () => Pick<Storage, 'getItem'>): string | null {
  try {
    const saved = getStorage().getItem(DEPTH_START_STORAGE_KEY);
    return (DEPTH_START_IDS as readonly (string | null)[]).includes(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function saveDepthStart(id: string, getStorage: () => Pick<Storage, 'setItem'>): void {
  try {
    getStorage().setItem(DEPTH_START_STORAGE_KEY, id);
  } catch {
    // Storage blocked or full: the next visit counts as the first one
  }
}

/** The animal to open next: the sperm whale after `null`, otherwise a random one other than the last. */
export function pickDepthStart(lastId: string | null, random: () => number): string {
  if (lastId === null) return DEPTH_START_IDS[0];
  const others = DEPTH_START_IDS.filter((id) => id !== lastId);
  return others[Math.min(others.length - 1, Math.floor(random() * others.length))]!;
}
