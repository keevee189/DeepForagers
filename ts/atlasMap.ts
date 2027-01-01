/**
 * @fileoverview Pure Equal-Earth flat world projection, antimeridian-split Antarctica landmass
 * preparation, regional habitat clustering, deterministic auto-spiderfy layout, and translucent
 * HiDPI canvas renderer for the Living Ocean Atlas Expedition Atlas (Idea 15).
 *
 * Pure math and layout functions carry zero DOM dependencies so Node tests can import and verify
 * them directly; `renderExpeditionAtlas` accepts a `CanvasRenderingContext2D` only when painting.
 */

import { LAND_POLYGONS, type LandPolygon } from './geoMap.js';

export type AtlasClusterId =
  | 'peninsula_scotia'
  | 'ross_sea'
  | 'california_current'
  | 'gulf_florida'
  | 'americas_hawaii'
  | 'euro_africa'
  | 'indo_pacific';

/** Map width (CSS px) below which World View switches to 5 coarse macro-region orbs. */
export const NARROW_ATLAS_WIDTH_PX = 700;

export interface AtlasPoint2D {
  readonly x: number;
  readonly y: number;
}

export interface AtlasViewport {
  readonly width: number;
  readonly height: number;
  readonly centerLat: number;
  readonly centerLon: number;
  readonly zoom: number;
  readonly paddingX?: number;
  readonly paddingY?: number;
}

export interface AtlasPinInput {
  readonly id: string;
  readonly kind: 'diver' | 'episode';
  readonly lat: number;
  readonly lon: number;
  /** Name tag shown under the pin; sizes its footprint. */
  readonly label?: string;
}

export interface AtlasClusterDef {
  readonly id: AtlasClusterId;
  readonly title: string;
  /** Compact label shown under the World-View cluster orb. */
  readonly shortLabel: string;
  /** Ultra-compact label used on narrow (< 700 px) maps so orbs + labels never collide. */
  readonly narrowLabel?: string;
  /** Optional parent macro-region when stepped into from the narrow World View. */
  readonly parentClusterId?: AtlasClusterId;
  readonly subtitle: string;
  readonly centerLat: number;
  readonly centerLon: number;
  readonly zoomLat: number;
  readonly zoomLon: number;
  readonly targetZoom: number;
  /**
   * Optional: below this map width (CSS px) the regional zoom grows as `targetZoom × compactBelowWidth / width`
   * (capped at 2×), so pins keep their real geographic order on narrow maps instead of fanning out around one point.
   */
  readonly compactBelowWidth?: number;
}

/** Regional camera zoom for `def` on a map `mapWidth` CSS px wide (see `AtlasClusterDef.compactBelowWidth`). */
export function regionalZoomForWidth(def: AtlasClusterDef, mapWidth: number): number {
  if (!def.compactBelowWidth || mapWidth <= 0 || mapWidth >= def.compactBelowWidth) return def.targetZoom;
  return def.targetZoom * Math.min(2, def.compactBelowWidth / mapWidth);
}

export interface AtlasPlacedPin {
  readonly id: string;
  readonly kind: 'diver' | 'episode';
  readonly lat: number;
  readonly lon: number;
  readonly anchorX: number;
  readonly anchorY: number;
  readonly x: number;
  readonly y: number;
  readonly spiderfied: boolean;
  /** Name tag shown under the pin (from `AtlasPinInput.label`); sizes its footprint. */
  readonly label?: string;
}

export interface AtlasPlacedCluster {
  readonly id: AtlasClusterId;
  readonly title: string;
  readonly subtitle: string;
  readonly x: number;
  readonly y: number;
  readonly memberIds: readonly string[];
  readonly def: AtlasClusterDef;
}

export interface AtlasLayoutResult {
  readonly mode: 'world' | 'cluster';
  readonly activeCluster: AtlasClusterDef | null;
  readonly pins: readonly AtlasPlacedPin[];
  readonly clusters: readonly AtlasPlacedCluster[];
}

export interface AtlasPreviewObstacle {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

export interface AtlasPreviewCardInput {
  readonly anchorX: number;
  readonly anchorY: number;
  readonly anchorRadiusX: number;
  readonly anchorRadiusY: number;
  readonly cardWidth: number;
  readonly cardHeight: number;
  readonly wrapWidth: number;
  readonly wrapHeight: number;
  readonly margin?: number;
  readonly gap?: number;
  readonly obstacles?: readonly AtlasPreviewObstacle[];
}

export interface AtlasPreviewCardPlacement {
  readonly left: number;
  readonly top: number;
  readonly side: 'right' | 'left' | 'above' | 'below';
}

const DEG = Math.PI / 180;
const EE_A1 = 1.340264;
const EE_A2 = -0.081106;
const EE_A3 = 0.000893;
const EE_A4 = 0.003796;
const EE_M = Math.sqrt(3) / 2;

/**
 * Projects geographic `(lat, lon)` degrees into Equal Earth pseudocylindrical plane coordinates
 * (Šavrič et al., 2018), with North negative-`y` and South positive-`y` for direct canvas mapping.
 */
export function projectEqualEarth(latDeg: number, lonDeg: number): AtlasPoint2D {
  const clampedLat = Math.max(-90, Math.min(90, latDeg));
  const clampedLon = Math.max(-180, Math.min(180, lonDeg));
  const phi = clampedLat * DEG;
  const lam = clampedLon * DEG;
  const sinTheta = Math.max(-1, Math.min(1, EE_M * Math.sin(phi)));
  const theta = Math.asin(sinTheta);
  const t2 = theta * theta;
  const t6 = t2 * t2 * t2;
  const denom = 3 * (EE_A1 + 3 * EE_A2 * t2 + t6 * (7 * EE_A3 + 9 * EE_A4 * t2));
  const x = (2 * Math.sqrt(3) * lam * Math.cos(theta)) / denom;
  const y = -theta * (EE_A1 + EE_A2 * t2 + t6 * (EE_A3 + EE_A4 * t2));
  return { x, y };
}

export const EQUAL_EARTH_BOUNDS: Readonly<{ maxX: number; maxY: number }> = {
  maxX: Math.abs(projectEqualEarth(0, 180).x),
  maxY: Math.abs(projectEqualEarth(-90, 0).y),
};

/** Computes the uniform pixels-per-unit scale fitting the full Equal-Earth globe into `view`. */
export function computeAtlasBaseScale(view: AtlasViewport): number {
  const padX = view.paddingX ?? Math.max(22, view.width * 0.036);
  const padY = view.paddingY ?? Math.max(28, view.height * 0.08);
  const availW = Math.max(40, view.width - padX * 2);
  const availH = Math.max(40, view.height - padY * 2);
  return Math.min(availW / (EQUAL_EARTH_BOUNDS.maxX * 2), availH / (EQUAL_EARTH_BOUNDS.maxY * 2));
}

/** Projects `(lat, lon)` degrees into screen-space pixel coordinates for the active atlas camera. */
export function projectEqualEarthToScreen(latDeg: number, lonDeg: number, view: AtlasViewport): AtlasPoint2D {
  const scale = computeAtlasBaseScale(view) * view.zoom;
  const center = projectEqualEarth(view.centerLat, view.centerLon);
  const pt = projectEqualEarth(latDeg, lonDeg);
  return {
    x: view.width * 0.5 + (pt.x - center.x) * scale,
    y: view.height * 0.5 + (pt.y - center.y) * scale,
  };
}

/**
 * Splits polar polygons that cross the `±180°` antimeridian (notably Antarctica) and closes
 * them along `-89.5°S` so flat Equal-Earth rendering has zero cross-map horizontal chord artifacts.
 */
export function buildFlatLandPolygons(polygons: readonly LandPolygon[]): readonly LandPolygon[] {
  return polygons.map((poly) => {
    const pts = poly.points;
    let crossIdx = -1;
    for (let i = 0; i < pts.length - 1; i++) {
      if (Math.abs(pts[i + 1]![0] - pts[i]![0]) > 180) {
        crossIdx = i;
        break;
      }
    }
    if (crossIdx < 0) {
      return poly;
    }

    const a = pts[crossIdx]!;
    const b = pts[crossIdx + 1]!;
    const bLonUnwrapped = b[0] < a[0] ? b[0] + 360 : b[0] - 360;
    const edgeSign = bLonUnwrapped > a[0] ? 180 : -180;
    const t = (edgeSign - a[0]) / (bLonUnwrapped - a[0]);
    const crossLat = a[1] + (b[1] - a[1]) * t;

    const openRing = pts.slice(0, -1);
    const reordered: [number, number][] = [[-edgeSign, crossLat]];
    for (let k = 1; k <= openRing.length; k++) {
      const idx = (crossIdx + k) % openRing.length;
      const p = openRing[idx]!;
      reordered.push([p[0], p[1]]);
    }
    reordered.push([edgeSign, crossLat]);

    const poleLat = -89.5;
    for (let lon = edgeSign; edgeSign > 0 ? lon >= -edgeSign : lon <= -edgeSign; lon += edgeSign > 0 ? -30 : 30) {
      reordered.push([lon, poleLat]);
    }
    reordered.push([-edgeSign, crossLat]);

    return {
      ice: poly.ice,
      points: reordered,
    };
  });
}

export const FLAT_LAND_POLYGONS: readonly LandPolygon[] = buildFlatLandPolygons(LAND_POLYGONS);

export const ATLAS_CLUSTERS: Readonly<Record<AtlasClusterId, AtlasClusterDef>> = {
  peninsula_scotia: {
    id: 'peninsula_scotia',
    title: 'Antarctic Peninsula & Scotia Sea',
    shortLabel: 'Antarctic Peninsula & Scotia',
    narrowLabel: 'Scotia Sea',
    subtitle: 'Krill fjords, pack-ice leads & abyssal rifts',
    centerLat: -60.1,
    centerLon: -48.2,
    zoomLat: -60.2,
    zoomLon: -47.0,
    targetZoom: 4.0,
  },
  ross_sea: {
    id: 'ross_sea',
    title: 'Ross Sea & McMurdo Sound',
    shortLabel: 'Ross Sea & McMurdo',
    narrowLabel: 'Ross Sea',
    subtitle: 'Fast-ice shelves, brinicles & penguin colonies',
    centerLat: -76.6,
    centerLon: 166.1,
    zoomLat: -75.6,
    zoomLon: 164.0,
    targetZoom: 4.2,
  },
  // Id kept as `california_current` so `?atlas=california_current` deep links keep working; the cluster now
  // spans the whole Pacific coast of North America (fix atlas-pacific-coast-cluster). Puget Sound and the
  // Gulf of California are not part of the California Current, so the labels never call it that.
  california_current: {
    id: 'california_current',
    title: 'Pacific Coast of North America',
    shortLabel: 'Pacific Coast',
    narrowLabel: 'Pacific Coast',
    parentClusterId: 'americas_hawaii',
    subtitle: 'Salish Sea, Monterey Canyon & the Gulf of California',
    // Orb sits offshore, north-west of the coast pins, so it covers none of them and clears the Gulf & Florida orb
    centerLat: 40.0,
    centerLon: -134.0,
    zoomLat: 37.5,
    zoomLon: -118.0,
    // 4.8 / 720 (were 4.0 / 646) since Ep 10 added a 2nd Monterey Canyon pin: the Monterey + Santa Barbara group
    // fans out to 3 pins, so the view zooms in a little more to keep every pin, label and preview card clear
    targetZoom: 4.8,
    // Narrow maps zoom in further (up to 9.6 on a phone) so Puget Sound stays north and the Gulf of California south
    compactBelowWidth: 720,
  },
  gulf_florida: {
    id: 'gulf_florida',
    title: 'Gulf of Mexico & Florida Straits',
    shortLabel: 'Gulf & Florida',
    narrowLabel: 'Gulf & FL',
    parentClusterId: 'americas_hawaii',
    subtitle: 'Brine lakes, the Gulf Stream twilight zone & Caribbean sailfish',
    centerLat: 26.6,
    centerLon: -85.5,
    zoomLat: 26.6,
    zoomLon: -85.5,
    targetZoom: 5.0,
  },
  americas_hawaii: {
    id: 'americas_hawaii',
    title: 'Americas & Hawaii',
    shortLabel: 'Americas & Hawaii',
    narrowLabel: 'Americas & HI',
    subtitle: 'Arctic pack ice, Pacific & Gulf coasts, Hawaii & Galápagos',
    centerLat: 36.0,
    centerLon: -112.0,
    zoomLat: 36.0,
    zoomLon: -104.0,
    targetZoom: 2.2,
  },
  euro_africa: {
    id: 'euro_africa',
    title: 'Europe & Africa',
    shortLabel: 'Europe & Africa',
    narrowLabel: 'Euro-Africa',
    subtitle: 'Mediterranean volcanic coasts & the Wild Coast sardine run',
    centerLat: 16.0,
    centerLon: 20.0,
    zoomLat: 4.0,
    zoomLon: 22.0,
    targetZoom: 2.4,
  },
  indo_pacific: {
    id: 'indo_pacific',
    title: 'Indo-Pacific & Australia',
    shortLabel: 'Indo-Pacific & Australia',
    narrowLabel: 'Indo-Pacific',
    subtitle: 'Maldives atolls, Philippine reefs, Great Barrier Reef & Spencer Gulf',
    centerLat: 0.0,
    centerLon: 128.0,
    zoomLat: -10.0,
    zoomLon: 114.0,
    targetZoom: 2.6,
  },
};

export const ATLAS_CLUSTER_ORDER: readonly AtlasClusterId[] = ['peninsula_scotia', 'ross_sea', 'california_current', 'gulf_florida'];
export const ATLAS_NARROW_WORLD_ORDER: readonly AtlasClusterId[] = [
  'americas_hawaii',
  'euro_africa',
  'indo_pacific',
  'peninsula_scotia',
  'ross_sea',
];

/** Classifies a geographic coordinate into its regional World-View cluster, or `null` if standalone. */
export function classifyAtlasCluster(lat: number, lon: number): AtlasClusterId | null {
  if (lat < -50 && lon >= -80 && lon <= -15) {
    return 'peninsula_scotia';
  }
  if (lat < -65 && lon >= 140 && lon <= 180) {
    return 'ross_sea';
  }
  // Pacific coast of North America: Salish Sea (Puget Sound) down to the Gulf of California; excludes Hawaii.
  if (lat >= 22 && lat <= 50 && lon >= -132 && lon <= -105) {
    return 'california_current';
  }
  if (lat >= 20 && lat <= 31 && lon >= -98 && lon <= -76) {
    return 'gulf_florida';
  }
  return null;
}

/** Classifies any geographic coordinate into its narrow-viewport macro-region. */
export function classifyAtlasMacroRegion(lat: number, lon: number): AtlasClusterId {
  if (lat < -50 && lon >= -80 && lon <= -15) {
    return 'peninsula_scotia';
  }
  if (lat < -65 && lon >= 140 && lon <= 180) {
    return 'ross_sea';
  }
  if (lon < -30) {
    return 'americas_hawaii';
  }
  if (lon <= 55) {
    return 'euro_africa';
  }
  return 'indo_pacific';
}

/** Smallest gap (CSS px) between two different markers' boxes on a narrow (< 700 px) map. */
export const ATLAS_MARKER_GAP_PX = 4;

/** Pin clearance used for co-located spiderfying: tighter on narrow maps, where markers are smaller. */
export function atlasMinClearancePx(mapWidth: number): number {
  return mapWidth < NARROW_ATLAS_WIDTH_PX ? 42 : 54;
}

/** Box a marker covers around its centre, in CSS px (`left` / `top` are negative). */
export interface AtlasMarkerFootprint {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

const ATLAS_NARROW_GLYPHS = new Set("iljtfr .,'-|!I");
const ATLAS_WIDE_GLYPHS = new Set('mwMWH&');

/**
 * Upper bound on a narrow-map name tag's width (`0.62rem` Nunito, `1px 5px` padding), by character class.
 * Fitted to all 34 live tags measured on 2026-12-04 (41–94 px): always 1–9 px wider than the real tag.
 */
export function atlasNarrowLabelWidth(label: string): number {
  let w = 19;
  for (const ch of label) {
    if (ATLAS_WIDE_GLYPHS.has(ch)) w += 7.4;
    else if (ATLAS_NARROW_GLYPHS.has(ch)) w += 3.1;
    else if (ch !== ch.toLowerCase()) w += 4.9;
    else w += 5.8;
  }
  return w;
}

/**
 * Whole box of one marker on a narrow (< 700 px) map, from the measured `.is-narrow` styles:
 * - pin: 36 px disc, then a 17 px name tag 6.7 px below it → `-18 … +42`;
 * - orb: 44 px orb whose count badge overhangs 3 px up and 4 px right, then a 17 px tag 5 px below → `-25 … +44`.
 */
export function atlasNarrowMarkerFootprint(kind: 'pin' | 'orb', label: string): AtlasMarkerFootprint {
  const half = atlasNarrowLabelWidth(label) / 2;
  if (kind === 'pin') {
    const r = 18;
    const h = Math.max(r, half);
    return { left: -h, right: h, top: -r, bottom: r + 7 + 17 };
  }
  const r = 22;
  return { left: -Math.max(r, half), right: Math.max(r + 4, half), top: -(r + 3), bottom: r + 5 + 17 };
}

/**
 * Whole box of one marker on a wide (≥ 700 px) World View, around its button's centre (`styles/07-atlas.css`):
 * - pin: 44 px disc over its name tag → `-34 … +34`;
 * - orb: 64 px orb whose count badge overhangs 4 px up and right, over its tag → `-50 … +46`.
 * Tag widths are the narrow estimate scaled to the larger type: 3–14 px wider than all 17 live tags (2026-12-22).
 */
export function atlasWideMarkerFootprint(kind: 'pin' | 'orb', label: string): AtlasMarkerFootprint {
  const glyphs = atlasNarrowLabelWidth(label) - 12;
  if (kind === 'pin') {
    const h = Math.max(22, (glyphs * (0.7 / 0.62) + 16) / 2);
    return { left: -h, right: h, top: -34, bottom: 34 };
  }
  const half = (glyphs * (0.74 / 0.62) + 20) / 2;
  return { left: -Math.max(32, half), right: Math.max(36, half), top: -50, bottom: 46 };
}

export interface AtlasBasinLabel {
  readonly text: string;
  readonly lat: number;
  readonly lon: number;
}

/** Faint ocean / country names drawn on the map canvas for World View (`null`) or one region. */
export function atlasBasinLabels(activeClusterId: AtlasClusterId | null): readonly AtlasBasinLabel[] {
  switch (activeClusterId) {
    case null:
      return [
        { text: 'ARCTIC OCEAN', lat: 79, lon: 15 },
        { text: 'PACIFIC OCEAN', lat: -8, lon: -145 },
        { text: 'ATLANTIC OCEAN', lat: 14, lon: -38 },
        { text: 'INDIAN OCEAN', lat: -22, lon: 78 },
        { text: 'SOUTHERN OCEAN', lat: -62, lon: 48 },
      ];
    case 'gulf_florida':
      return [
        { text: 'GULF OF MEXICO', lat: 24.2, lon: -90.0 },
        { text: 'ATLANTIC OCEAN', lat: 30.5, lon: -73.5 },
      ];
    case 'california_current':
      // Each pin sits on its own state or sea, so the labels name the ocean and the two countries,
      // placed inside them (Utah; Coahuila / Nuevo León) and clear of the pins.
      return [
        { text: 'PACIFIC OCEAN', lat: 28.5, lon: -128.5 },
        { text: 'UNITED STATES', lat: 40.5, lon: -111.5 },
        { text: 'MEXICO', lat: 25.5, lon: -100.5 },
      ];
    case 'peninsula_scotia':
      return [
        { text: 'DRAKE PASSAGE', lat: -58.5, lon: -66.0 },
        { text: 'SCOTIA SEA', lat: -56.5, lon: -44.0 },
        { text: 'ANTARCTIC PENINSULA', lat: -68.0, lon: -63.0 },
      ];
    case 'ross_sea':
      return [
        { text: 'ROSS SEA', lat: -73.0, lon: 175.0 },
        { text: 'McMURDO SOUND', lat: -78.4, lon: 165.0 },
        { text: 'VICTORIA LAND', lat: -74.0, lon: 156.0 },
      ];
    default:
      // Macro-regions (`americas_hawaii`, `euro_africa`, `indo_pacific`) draw no basin names
      return [];
  }
}

/** Basin labels are drawn only when their point sits this far inside the map. */
export function atlasBasinLabelVisible(pt: AtlasPoint2D, width: number, height: number): boolean {
  return pt.x > 40 && pt.x < width - 40 && pt.y > 24 && pt.y < height - 24;
}

/** Canvas font size (px) of the basin labels on a map `width` px wide. */
export function atlasBasinLabelFontPx(width: number): number {
  return Math.max(10, Math.min(12, width * 0.011));
}

/** Box of a basin label around its point, matching the renderer's centred `600` Outfit text, plus 4 px of air. */
export function atlasBasinLabelFootprint(text: string, width: number): AtlasMarkerFootprint {
  const fontPx = atlasBasinLabelFontPx(width);
  const halfW = (text.length * fontPx * 0.62) / 2 + 4;
  const halfH = fontPx / 2 + 3;
  return { left: -halfW, right: halfW, top: -halfH, bottom: halfH };
}

/**
 * Basin names the map actually draws for `layout`: those whose point is inside the map and, inside a region
 * on a narrow (< 700 px) map, whose box no marker covers (the faint name gives way to the marker, never the
 * reverse). World View keeps every ocean name, drawn faintly under the orbs as before.
 */
export function atlasDrawnBasinLabels(
  layout: AtlasLayoutResult,
  view: AtlasViewport
): { readonly text: string; readonly x: number; readonly y: number }[] {
  const narrow = view.width < NARROW_ATLAS_WIDTH_PX && layout.mode === 'cluster';
  const markers: FootprintBody[] = narrow ? narrowMarkerBodies(layout) : [];
  const out: { text: string; x: number; y: number }[] = [];
  for (const lbl of atlasBasinLabels(layout.mode === 'world' ? null : (layout.activeCluster?.id ?? null))) {
    const pt = projectEqualEarthToScreen(lbl.lat, lbl.lon, view);
    if (!atlasBasinLabelVisible(pt, view.width, view.height)) continue;
    if (narrow) {
      const body: FootprintBody = { x: pt.x, y: pt.y, fp: atlasBasinLabelFootprint(lbl.text, view.width), mobility: 0 };
      if (markers.some((m) => {
        const { ox, oy } = footprintOverlap(m, body, ATLAS_MARKER_GAP_PX);
        return ox > 0.05 && oy > 0.05;
      })) continue;
    }
    out.push({ text: lbl.text, x: pt.x, y: pt.y });
  }
  return out;
}

function narrowMarkerBodies(layout: AtlasLayoutResult): (FootprintBody & { id: string })[] {
  return [
    ...layout.pins.map((p) => ({ id: p.id, x: p.x, y: p.y, fp: atlasNarrowMarkerFootprint('pin', p.label ?? ''), mobility: 1 })),
    ...layout.clusters.map((c) => ({
      id: c.id,
      x: c.x,
      y: c.y,
      fp: atlasNarrowMarkerFootprint('orb', c.def.narrowLabel ?? c.def.shortLabel),
      mobility: 1,
    })),
  ];
}

interface FootprintBody {
  x: number;
  y: number;
  readonly fp: AtlasMarkerFootprint;
  /** Share of each push this body takes (pins 1, sub-region orbs less so they stay near their real spot, basin labels 0). */
  readonly mobility: number;
}

function footprintOverlap(a: FootprintBody, b: FootprintBody, gap: number): { ox: number; oy: number } {
  const ox = Math.min(a.x + a.fp.right, b.x + b.fp.right) - Math.max(a.x + a.fp.left, b.x + b.fp.left) + gap;
  const oy = Math.min(a.y + a.fp.bottom, b.y + b.fp.bottom) - Math.max(a.y + a.fp.top, b.y + b.fp.top) + gap;
  return { ox, oy };
}

function clampBodyToMap(b: FootprintBody, width: number, height: number, margin: number): void {
  if (b.mobility <= 0) return; // fixed obstacles (basin labels) stay where the map draws them
  const minX = margin - b.fp.left;
  const maxX = width - margin - b.fp.right;
  const minY = margin - b.fp.top;
  const maxY = height - margin - b.fp.bottom;
  b.x = minX <= maxX ? Math.max(minX, Math.min(maxX, b.x)) : width / 2;
  b.y = minY <= maxY ? Math.max(minY, Math.min(maxY, b.y)) : height / 2;
}

/**
 * Deterministic pairwise box separation (narrow maps, and the World View on wide ones): pushes each
 * overlapping pair apart along the axis that needs less movement (split by mobility), then keeps every box inside the map.
 */
function separateMarkerFootprints(bodies: FootprintBody[], width: number, height: number, margin = 6): void {
  const obstacles = bodies.filter((b) => b.mobility <= 0);
  const hits = (p: FootprintBody, q: FootprintBody): boolean => {
    const { ox, oy } = footprintOverlap(p, q, ATLAS_MARKER_GAP_PX);
    return ox > 0 && oy > 0;
  };
  for (const b of bodies) clampBodyToMap(b, width, height, margin);
  for (let iter = 0; iter < 60; iter++) {
    let moved = false;
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i]!;
        const b = bodies[j]!;
        const { ox, oy } = footprintOverlap(a, b, ATLAS_MARKER_GAP_PX);
        if (ox <= 0 || oy <= 0) continue;
        const total = a.mobility + b.mobility;
        if (total <= 0) continue;
        const sa = a.mobility / total;
        const sb = b.mobility / total;
        const pushAlong = (axis: 'x' | 'y', overlap: number): void => {
          const ca = axis === 'x' ? a.x + (a.fp.left + a.fp.right) / 2 : a.y + (a.fp.top + a.fp.bottom) / 2;
          const cb = axis === 'x' ? b.x + (b.fp.left + b.fp.right) / 2 : b.y + (b.fp.top + b.fp.bottom) / 2;
          const dir = cb - ca >= 0 ? 1 : -1;
          const push = overlap + 0.01;
          a[axis] -= dir * push * sa;
          b[axis] += dir * push * sb;
          clampBodyToMap(a, width, height, margin);
          clampBodyToMap(b, width, height, margin);
        };
        const cheap: 'x' | 'y' = ox <= oy ? 'x' : 'y';
        const other: 'x' | 'y' = cheap === 'x' ? 'y' : 'x';
        if (sa === 0 || sb === 0) {
          // A marker against a fixed map label: take the cheaper axis unless that lands it on another label
          // (e.g. squeezed between two basin names), then go round the other way.
          const mover = sa === 0 ? b : a;
          const sx = mover.x;
          const sy = mover.y;
          pushAlong(cheap, cheap === 'x' ? ox : oy);
          if (obstacles.some((o) => o !== a && o !== b && hits(mover, o))) {
            mover.x = sx;
            mover.y = sy;
            pushAlong(other, other === 'x' ? ox : oy);
          }
          moved = true;
          continue;
        }
        // Push along the cheaper axis; if the map edge blocks it, separate along the other axis instead
        pushAlong(cheap, Math.min(ox, oy));
        const after = footprintOverlap(a, b, ATLAS_MARKER_GAP_PX);
        if (after.ox > 0 && after.oy > 0) {
          pushAlong(other, other === 'x' ? after.ox : after.oy);
        }
        moved = true;
      }
    }
    for (const b of bodies) clampBodyToMap(b, width, height, margin);
    if (!moved) break;
  }
}

/**
 * Lists every pair of different markers in a narrow-map layout whose boxes come closer than `gapPx`
 * (empty = clean). Pin tags come from the placed pin's `label`; orb tags from `narrowLabel`.
 */
export function findAtlasNarrowOverlaps(layout: AtlasLayoutResult, gapPx = ATLAS_MARKER_GAP_PX): string[] {
  const bodies = narrowMarkerBodies(layout);
  const out: string[] = [];
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const { ox, oy } = footprintOverlap(bodies[i]!, bodies[j]!, gapPx);
      // 0.05 px tolerance for floating-point rounding after an exact separation
      if (ox > 0.05 && oy > 0.05) out.push(`${bodies[i]!.id} ↔ ${bodies[j]!.id}`);
    }
  }
  return out;
}

/**
 * Regional camera zoom, with a one-step safety net on narrow maps: if the region's markers still crowd
 * at the normal zoom, zoom out to `0.85×` so more of them fit. Decided per map size, never per frame.
 */
export function atlasRegionZoom(
  def: AtlasClusterDef,
  entries: readonly AtlasPinInput[],
  mapWidth: number,
  mapHeight: number
): number {
  const base = regionalZoomForWidth(def, mapWidth);
  if (mapWidth >= NARROW_ATLAS_WIDTH_PX || mapWidth <= 0 || mapHeight <= 0) return base;
  const view: AtlasViewport = { width: mapWidth, height: mapHeight, centerLat: def.zoomLat, centerLon: def.zoomLon, zoom: base };
  const layout = computeAtlasClusterLayout(entries, view, def.id, atlasMinClearancePx(mapWidth));
  return findAtlasNarrowOverlaps(layout).length === 0 ? base : base * 0.85;
}

/**
 * Computes deterministic World-View or Regional-Zoom marker placement.
 * At World View (`activeClusterId === null`), groups dense Antarctic sectors into living habitat clusters.
 * At Regional Zoom, projects all cluster members and auto-spiderfies any pins within `minClearancePx`
 * onto a non-overlapping radial ring linked by leader stems to their exact geographic coordinates.
 */
export function computeAtlasClusterLayout(
  entries: readonly AtlasPinInput[],
  view: AtlasViewport,
  activeClusterId: AtlasClusterId | null,
  minClearancePx = 52
): AtlasLayoutResult {
  if (activeClusterId === null) {
    const isNarrow = view.width < NARROW_ATLAS_WIDTH_PX;
    const clusterMembers: Record<AtlasClusterId, AtlasPinInput[]> = {
      peninsula_scotia: [],
      ross_sea: [],
      california_current: [],
      gulf_florida: [],
      americas_hawaii: [],
      euro_africa: [],
      indo_pacific: [],
    };
    const standalone: AtlasPlacedPin[] = [];

    for (const entry of entries) {
      const cid = isNarrow ? classifyAtlasMacroRegion(entry.lat, entry.lon) : classifyAtlasCluster(entry.lat, entry.lon);
      if (cid) {
        clusterMembers[cid].push(entry);
      } else {
        const pt = projectEqualEarthToScreen(entry.lat, entry.lon, view);
        standalone.push({
          id: entry.id,
          kind: entry.kind,
          lat: entry.lat,
          lon: entry.lon,
          anchorX: pt.x,
          anchorY: pt.y,
          x: pt.x,
          y: pt.y,
          spiderfied: false,
          label: entry.label,
        });
      }
    }

    const order = isNarrow ? ATLAS_NARROW_WORLD_ORDER : ATLAS_CLUSTER_ORDER;
    const padX = isNarrow ? 46 : 76;
    const padTop = isNarrow ? 34 : 46;
    const padBottom = isNarrow ? 48 : 58;
    const placed: {
      id: AtlasClusterId;
      title: string;
      subtitle: string;
      x: number;
      y: number;
      memberIds: string[];
      def: AtlasClusterDef;
    }[] = [];
    for (const cid of order) {
      const members = clusterMembers[cid];
      if (members.length === 0) continue;
      const def = ATLAS_CLUSTERS[cid];
      const pt = projectEqualEarthToScreen(def.centerLat, def.centerLon, view);
      const clampedY = Math.max(padTop, Math.min(view.height - padBottom, pt.y));
      const clampedX = Math.max(padX, Math.min(view.width - padX, pt.x));
      placed.push({
        id: cid,
        title: def.title,
        subtitle: def.subtitle,
        x: clampedX,
        y: clampedY,
        memberIds: members.map((m) => m.id),
        def,
      });
    }

    // Narrow maps: push macro-region orbs apart until no orb, badge or name tag comes within 4 px of another
    if (isNarrow) {
      const bodies: FootprintBody[] = placed.map((p) => ({
        x: p.x,
        y: p.y,
        fp: atlasNarrowMarkerFootprint('orb', p.def.narrowLabel ?? p.def.shortLabel),
        mobility: 1,
      }));
      separateMarkerFootprints(bodies, view.width, view.height);
      placed.forEach((p, i) => {
        p.x = bodies[i]!.x;
        p.y = bodies[i]!.y;
      });
    }

    // Wide maps: the same whole-box spacing, always solved for the map at rest. While the camera zooms back out,
    // each marker keeps its resting offset from its real place, so none hops or piles up at the map's edge.
    // A pin moved clearly off its real place keeps a dotted line to it.
    if (!isNarrow) {
      const rest: AtlasViewport = { width: view.width, height: view.height, centerLat: 0, centerLon: 0, zoom: 1 };
      const pinRest = standalone.map((p) => projectEqualEarthToScreen(p.lat, p.lon, rest));
      const orbRest = placed.map((c) => projectEqualEarthToScreen(c.def.centerLat, c.def.centerLon, rest));
      const pinBodies: FootprintBody[] = standalone.map((p, i) => ({
        x: pinRest[i]!.x,
        y: pinRest[i]!.y,
        fp: atlasWideMarkerFootprint('pin', p.label ?? ''),
        mobility: 1,
      }));
      const orbBodies: FootprintBody[] = placed.map((c, i) => ({
        x: Math.max(padX, Math.min(view.width - padX, orbRest[i]!.x)),
        y: Math.max(padTop, Math.min(view.height - padBottom, orbRest[i]!.y)),
        fp: atlasWideMarkerFootprint('orb', c.def.shortLabel),
        mobility: 0.4,
      }));
      separateMarkerFootprints([...pinBodies, ...orbBodies], view.width, view.height);
      standalone.forEach((p, i) => {
        const dx = pinBodies[i]!.x - pinRest[i]!.x;
        const dy = pinBodies[i]!.y - pinRest[i]!.y;
        standalone[i] = { ...p, x: p.anchorX + dx, y: p.anchorY + dy, spiderfied: Math.hypot(dx, dy) > 24 };
      });
      placed.forEach((c, i) => {
        const real = projectEqualEarthToScreen(c.def.centerLat, c.def.centerLon, view);
        c.x = real.x + orbBodies[i]!.x - orbRest[i]!.x;
        c.y = real.y + orbBodies[i]!.y - orbRest[i]!.y;
      });
    }

    const clusters: AtlasPlacedCluster[] = placed;

    return {
      mode: 'world',
      activeCluster: null,
      pins: standalone,
      clusters,
    };
  }

  const def = ATLAS_CLUSTERS[activeClusterId];
  const isMacro = activeClusterId === 'americas_hawaii' || activeClusterId === 'euro_africa' || activeClusterId === 'indo_pacific';
  const regionMembers = entries.filter((e) =>
    isMacro ? classifyAtlasMacroRegion(e.lat, e.lon) === activeClusterId : classifyAtlasCluster(e.lat, e.lon) === activeClusterId
  );

  // Macro-region `americas_hawaii` shows its 2 regional sub-clusters as orbs plus remaining standalone pins
  const subClusters: AtlasPlacedCluster[] = [];
  const members: AtlasPinInput[] = [];
  if (activeClusterId === 'americas_hawaii') {
    const subMembers: Record<'california_current' | 'gulf_florida', AtlasPinInput[]> = {
      california_current: [],
      gulf_florida: [],
    };
    for (const entry of regionMembers) {
      const subCid = classifyAtlasCluster(entry.lat, entry.lon);
      if (subCid === 'california_current' || subCid === 'gulf_florida') {
        subMembers[subCid].push(entry);
      } else {
        members.push(entry);
      }
    }
    for (const subCid of ['california_current', 'gulf_florida'] as const) {
      const list = subMembers[subCid];
      if (list.length === 0) continue;
      const subDef = ATLAS_CLUSTERS[subCid];
      const pt = projectEqualEarthToScreen(subDef.centerLat, subDef.centerLon, view);
      subClusters.push({
        id: subCid,
        title: subDef.title,
        subtitle: subDef.subtitle,
        x: Math.max(46, Math.min(view.width - 46, pt.x)),
        y: Math.max(34, Math.min(view.height - 44, pt.y)),
        memberIds: list.map((m) => m.id),
        def: subDef,
      });
    }
  } else {
    members.push(...regionMembers);
  }

  const raw = members.map((m) => {
    const pt = projectEqualEarthToScreen(m.lat, m.lon, view);
    return {
      entry: m,
      anchorX: pt.x,
      anchorY: pt.y,
      x: pt.x,
      y: pt.y,
    };
  });

  // 1. Group co-located pins (< minClearancePx) via single-linkage connected components
  const visited = new Array<boolean>(raw.length).fill(false);
  for (let i = 0; i < raw.length; i++) {
    if (visited[i]) continue;
    const comp: number[] = [i];
    visited[i] = true;
    for (let head = 0; head < comp.length; head++) {
      const a = raw[comp[head]!]!;
      for (let j = 0; j < raw.length; j++) {
        if (visited[j]) continue;
        const b = raw[j]!;
        if (Math.hypot(a.anchorX - b.anchorX, a.anchorY - b.anchorY) < minClearancePx) {
          visited[j] = true;
          comp.push(j);
        }
      }
    }

    if (comp.length >= 2) {
      comp.sort((ia, ib) => raw[ia]!.entry.id.localeCompare(raw[ib]!.entry.id));
      let cx = 0;
      let cy = 0;
      for (const idx of comp) {
        cx += raw[idx]!.anchorX;
        cy += raw[idx]!.anchorY;
      }
      cx /= comp.length;
      cy /= comp.length;

      const radius = Math.max(
        minClearancePx * 0.92,
        (minClearancePx * comp.length) / (Math.PI * 2) + 24
      );
      const startAngle = -Math.PI * 0.5 - (comp.length === 2 ? Math.PI * 0.25 : 0);
      for (let k = 0; k < comp.length; k++) {
        const ang = startAngle + (k * Math.PI * 2) / comp.length;
        const item = raw[comp[k]!]!;
        item.x = cx + Math.cos(ang) * radius * 1.18;
        item.y = cy + Math.sin(ang) * radius * 0.92;
      }
    }
  }

  if (view.width < NARROW_ATLAS_WIDTH_PX) {
    // 2a. Narrow maps: box-based separation of whole markers (disc/orb, count badge, name tag) so no tag lands on
    //     another marker; sub-region orbs move too, but less than pins, so they stay near their real spot.
    const pinBodies: FootprintBody[] = raw.map((item) => ({
      x: item.x,
      y: item.y,
      fp: atlasNarrowMarkerFootprint('pin', item.entry.label ?? ''),
      mobility: 1,
    }));
    const orbBodies: FootprintBody[] = subClusters.map((c) => ({
      x: c.x,
      y: c.y,
      fp: atlasNarrowMarkerFootprint('orb', c.def.narrowLabel ?? c.def.shortLabel),
      mobility: 0.4,
    }));
    const labelBodies: FootprintBody[] = [];
    for (const lbl of atlasBasinLabels(activeClusterId)) {
      const pt = projectEqualEarthToScreen(lbl.lat, lbl.lon, view);
      if (atlasBasinLabelVisible(pt, view.width, view.height)) {
        labelBodies.push({ x: pt.x, y: pt.y, fp: atlasBasinLabelFootprint(lbl.text, view.width), mobility: 0 });
      }
    }
    separateMarkerFootprints([...pinBodies, ...orbBodies, ...labelBodies], view.width, view.height);
    raw.forEach((item, i) => {
      item.x = pinBodies[i]!.x;
      item.y = pinBodies[i]!.y;
    });
    subClusters.forEach((c, i) => {
      subClusters[i] = { ...c, x: orbBodies[i]!.x, y: orbBodies[i]!.y };
    });
  } else {
    // 2b. Wide maps: deterministic elliptical/box-aware pairwise relaxation pass so pin discs AND their label pills never overlap
    const padX = Math.min(72, Math.max(44, view.width * 0.08));
    const padY = Math.min(52, Math.max(36, view.height * 0.1));
    const minX = padX;
    const maxX = Math.max(padX + 1, view.width - padX);
    const minY = padY;
    const maxY = Math.max(padY + 1, view.height - padY - 12);
    const sepX = Math.max(minClearancePx, 118);
    const sepY = Math.max(minClearancePx, 78);

    for (let iter = 0; iter < 42; iter++) {
      let moved = false;
      for (let i = 0; i < raw.length; i++) {
        for (let j = i + 1; j < raw.length; j++) {
          const a = raw[i]!;
          const b = raw[j]!;
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          const nx = dx / sepX;
          const ny = dy / sepY;
          const normDist = Math.hypot(nx, ny);
          if (normDist < 1) {
            if (normDist < 0.001) {
              dx = 1;
              dy = 0;
            }
            const angle = Math.atan2(dy / sepY, dx / sepX);
            const overlap = (1 - normDist) * 0.54;
            const pushX = Math.cos(angle) * sepX * overlap;
            const pushY = Math.sin(angle) * sepY * overlap;
            a.x -= pushX;
            a.y -= pushY;
            b.x += pushX;
            b.y += pushY;
            moved = true;
          }
        }
        // Also push pins clear of any sub-cluster orbs (e.g. inside `americas_hawaii`)
        for (const orb of subClusters) {
          const a = raw[i]!;
          let dx = a.x - orb.x;
          let dy = a.y - orb.y;
          const nx = dx / sepX;
          const ny = dy / sepY;
          const normDist = Math.hypot(nx, ny);
          if (normDist < 1) {
            if (normDist < 0.001) {
              dx = 1;
              dy = 0;
            }
            const angle = Math.atan2(dy / sepY, dx / sepX);
            const overlap = (1 - normDist) * 0.72;
            a.x += Math.cos(angle) * sepX * overlap;
            a.y += Math.sin(angle) * sepY * overlap;
            moved = true;
          }
        }
      }
      for (const item of raw) {
        const clampedX = Math.max(minX, Math.min(maxX, item.x));
        const clampedY = Math.max(minY, Math.min(maxY, item.y));
        if (clampedX !== item.x || clampedY !== item.y) {
          item.x = clampedX;
          item.y = clampedY;
          moved = true;
        }
      }
      if (!moved) break;
    }
  }

  const pins: AtlasPlacedPin[] = raw.map((item) => ({
    id: item.entry.id,
    kind: item.entry.kind,
    lat: item.entry.lat,
    lon: item.entry.lon,
    anchorX: item.anchorX,
    anchorY: item.anchorY,
    x: item.x,
    y: item.y,
    spiderfied: Math.hypot(item.x - item.anchorX, item.y - item.anchorY) > 4,
    label: item.entry.label,
  }));

  return {
    mode: 'cluster',
    activeCluster: def,
    pins,
    clusters: subClusters,
  };
}

function rectOverlapArea(
  ax1: number,
  ay1: number,
  ax2: number,
  ay2: number,
  bx1: number,
  by1: number,
  bx2: number,
  by2: number
): number {
  const ox = Math.max(0, Math.min(ax2, bx2) - Math.max(ax1, bx1));
  const oy = Math.max(0, Math.min(ay2, by2) - Math.max(ay1, by1));
  return ox * oy;
}

/**
 * Computes a collision-free `(left, top)` position for the Expedition Atlas preview card inside the
 * map stage so the card never occludes the hovered/tapped pin or cluster (preserving a clickable
 * clearance gap) and minimizes overlap with neighboring markers.
 */
export function computeAtlasPreviewCardPosition(
  input: AtlasPreviewCardInput
): AtlasPreviewCardPlacement {
  const {
    anchorX,
    anchorY,
    anchorRadiusX,
    anchorRadiusY,
    cardWidth,
    cardHeight,
    wrapWidth,
    wrapHeight,
  } = input;
  const margin = input.margin ?? 12;
  const gap = input.gap ?? 16;
  const obstacles = input.obstacles ?? [];

  const maxLeft = Math.max(margin, wrapWidth - cardWidth - margin);
  const maxTop = Math.max(margin, wrapHeight - cardHeight - margin);
  const clampX = (x: number): number => Math.max(margin, Math.min(maxLeft, x));
  const clampY = (y: number): number => Math.max(margin, Math.min(maxTop, y));

  const coreX1 = anchorX - anchorRadiusX;
  const coreX2 = anchorX + anchorRadiusX;
  const coreY1 = anchorY - anchorRadiusY;
  const coreY2 = anchorY + anchorRadiusY;

  const exclX1 = coreX1 - gap;
  const exclX2 = coreX2 + gap;
  const exclY1 = coreY1 - gap;
  const exclY2 = coreY2 + gap;

  const candidates: readonly {
    side: AtlasPreviewCardPlacement['side'];
    left: number;
    top: number;
    sideOrder: number;
  }[] = [
    // Right of marker (centered, bottom-biased, top-biased)
    { side: 'right', left: clampX(exclX2), top: clampY(anchorY - cardHeight * 0.5), sideOrder: 0 },
    { side: 'right', left: clampX(exclX2), top: clampY(anchorY - cardHeight + anchorRadiusY), sideOrder: 0.2 },
    { side: 'right', left: clampX(exclX2), top: clampY(anchorY - anchorRadiusY), sideOrder: 0.3 },
    // Left of marker (centered, bottom-biased, top-biased)
    { side: 'left', left: clampX(exclX1 - cardWidth), top: clampY(anchorY - cardHeight * 0.5), sideOrder: 1 },
    { side: 'left', left: clampX(exclX1 - cardWidth), top: clampY(anchorY - cardHeight + anchorRadiusY), sideOrder: 1.2 },
    { side: 'left', left: clampX(exclX1 - cardWidth), top: clampY(anchorY - anchorRadiusY), sideOrder: 1.3 },
    // Above marker (centered, right-aligned, left-aligned)
    { side: 'above', left: clampX(anchorX - cardWidth * 0.5), top: clampY(exclY1 - cardHeight), sideOrder: 2 },
    { side: 'above', left: clampX(anchorX - cardWidth + anchorRadiusX), top: clampY(exclY1 - cardHeight), sideOrder: 2.2 },
    { side: 'above', left: clampX(anchorX - anchorRadiusX), top: clampY(exclY1 - cardHeight), sideOrder: 2.3 },
    // Below marker (centered, right-aligned, left-aligned)
    { side: 'below', left: clampX(anchorX - cardWidth * 0.5), top: clampY(exclY2), sideOrder: 3 },
    { side: 'below', left: clampX(anchorX - cardWidth + anchorRadiusX), top: clampY(exclY2), sideOrder: 3.2 },
    { side: 'below', left: clampX(anchorX - anchorRadiusX), top: clampY(exclY2), sideOrder: 3.3 },
  ];

  let best = candidates[0]!;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const c of candidates) {
    const x1 = c.left;
    const y1 = c.top;
    const x2 = x1 + cardWidth;
    const y2 = y1 + cardHeight;

    // 1. Hardest penalty: overlapping the hovered pin/cluster's clickable disc/orb
    const coreOverlap = rectOverlapArea(x1, y1, x2, y2, coreX1, coreY1, coreX2, coreY2);
    // 2. Second penalty: encroaching into the clearance gap around the hovered pin/cluster
    const gapOverlap = rectOverlapArea(x1, y1, x2, y2, exclX1, exclY1, exclX2, exclY2);
    // 3. Third penalty: covering other visible pins/clusters
    let siblingOverlap = 0;
    for (const obs of obstacles) {
      const pad = obs.radius + 8;
      siblingOverlap += rectOverlapArea(x1, y1, x2, y2, obs.x - pad, obs.y - pad, obs.x + pad, obs.y + pad);
    }
    // 4. Subtle tie-breaker: keep card close to its anchor with gentle horizontal preference
    const cx = x1 + cardWidth * 0.5;
    const cy = y1 + cardHeight * 0.5;
    const dist = Math.hypot(cx - anchorX, cy - anchorY);

    const score = coreOverlap * 1e9 + gapOverlap * 1e6 + siblingOverlap * 1e3 + c.sideOrder * 40 + dist * 0.1;
    if (score < bestScore) {
      bestScore = score;
      best = c;
    }
  }

  return {
    left: best.left,
    top: best.top,
    side: best.side,
  };
}

function traceEqualEarthBoundary(ctx: CanvasRenderingContext2D, view: AtlasViewport): void {
  ctx.beginPath();
  let first = true;
  for (let lat = -90; lat <= 90; lat += 3) {
    const pt = projectEqualEarthToScreen(lat, -180, view);
    if (first) {
      ctx.moveTo(pt.x, pt.y);
      first = false;
    } else {
      ctx.lineTo(pt.x, pt.y);
    }
  }
  for (let lat = 90; lat >= -90; lat -= 3) {
    const pt = projectEqualEarthToScreen(lat, 180, view);
    ctx.lineTo(pt.x, pt.y);
  }
  ctx.closePath();
}

function drawAtlasPolyPath(
  ctx: CanvasRenderingContext2D,
  points: readonly (readonly [number, number])[],
  view: AtlasViewport
): void {
  ctx.beginPath();
  let started = false;
  for (let i = 0; i < points.length - 1; i++) {
    const [lon1, lat1] = points[i]!;
    const [lon2, lat2] = points[i + 1]!;
    const dist = Math.hypot(lon2 - lon1, lat2 - lat1);
    const steps = Math.max(1, Math.ceil(dist / 5));
    for (let s = 0; s <= steps; s++) {
      if (i > 0 && s === 0) continue;
      const f = s / steps;
      const pt = projectEqualEarthToScreen(lat1 + (lat2 - lat1) * f, lon1 + (lon2 - lon1) * f, view);
      if (!started) {
        ctx.moveTo(pt.x, pt.y);
        started = true;
      } else {
        ctx.lineTo(pt.x, pt.y);
      }
    }
  }
  ctx.closePath();
}

/**
 * Paints the translucent Equal-Earth Expedition Atlas backdrop, coastlines, graticule,
 * ocean labels, and spiderfy leader stems onto a HiDPI `<canvas>`.
 */
export function renderExpeditionAtlas(
  ctx: CanvasRenderingContext2D,
  view: AtlasViewport,
  layout: AtlasLayoutResult,
  matchedIds: ReadonlySet<string> | null = null
): void {
  const { width, height } = view;
  ctx.clearRect(0, 0, width, height);

  ctx.save();
  traceEqualEarthBoundary(ctx, view);
  ctx.clip();

  const bg = ctx.createRadialGradient(
    width * 0.5,
    height * 0.42,
    Math.min(width, height) * 0.05,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.65
  );
  bg.addColorStop(0, 'rgba(9, 46, 86, 0.54)');
  bg.addColorStop(0.58, 'rgba(4, 24, 52, 0.66)');
  bg.addColorStop(1, 'rgba(2, 11, 26, 0.78)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Graticule lines
  ctx.lineWidth = 0.8;
  for (let lat = -60; lat <= 60; lat += 30) {
    ctx.strokeStyle = lat === 0 ? 'rgba(130, 215, 255, 0.16)' : 'rgba(130, 215, 255, 0.08)';
    ctx.beginPath();
    for (let lon = -180; lon <= 180; lon += 6) {
      const pt = projectEqualEarthToScreen(lat, lon, view);
      if (lon === -180) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
  }

  // Subtle Polar Circles (±66.5°)
  ctx.save();
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = 'rgba(165, 232, 255, 0.14)';
  for (const polarLat of [-66.5, 66.5]) {
    ctx.beginPath();
    for (let lon = -180; lon <= 180; lon += 6) {
      const pt = projectEqualEarthToScreen(polarLat, lon, view);
      if (lon === -180) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
  }
  ctx.restore();

  for (let lon = -150; lon <= 150; lon += 30) {
    ctx.strokeStyle = lon === 0 ? 'rgba(130, 215, 255, 0.12)' : 'rgba(130, 215, 255, 0.07)';
    ctx.beginPath();
    for (let lat = -88; lat <= 88; lat += 4) {
      const pt = projectEqualEarthToScreen(lat, lon, view);
      if (lat === -88) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
  }

  // Landmasses
  for (const poly of FLAT_LAND_POLYGONS) {
    drawAtlasPolyPath(ctx, poly.points, view);
    ctx.fillStyle = poly.ice ? 'rgba(220, 240, 255, 0.24)' : 'rgba(42, 122, 120, 0.34)';
    ctx.fill();
    ctx.strokeStyle = poly.ice ? 'rgba(224, 246, 255, 0.62)' : 'rgba(126, 232, 218, 0.56)';
    ctx.lineWidth = view.zoom > 2 ? 1.35 : 1.0;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  // Subtle geographic basin labels
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(154, 220, 255, 0.24)';
  ctx.font = `600 ${atlasBasinLabelFontPx(width)}px "Outfit", system-ui, sans-serif`;

  for (const lbl of atlasDrawnBasinLabels(layout, view)) {
    ctx.fillText(lbl.text, lbl.x, lbl.y);
  }
  ctx.restore();

  // Spiderfy leader stems & exact true-coordinate dots when zoomed in
  for (const pin of layout.pins) {
    if (!pin.spiderfied) continue;
    const isDiver = pin.kind === 'diver';
    const isDimmed = matchedIds !== null && !matchedIds.has(pin.id);
    ctx.save();
    ctx.globalAlpha = isDimmed ? 0.15 : 1;
    ctx.strokeStyle = isDiver ? 'rgba(56, 232, 255, 0.85)' : 'rgba(245, 185, 66, 0.85)';
    ctx.lineWidth = 2.1;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(pin.anchorX, pin.anchorY);
    ctx.lineTo(pin.x, pin.y);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = isDiver ? '#38e8ff' : '#f5b942';
    ctx.beginPath();
    ctx.arc(pin.anchorX, pin.anchorY, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  // Crisp outer Equal-Earth map rim
  ctx.save();
  traceEqualEarthBoundary(ctx, view);
  ctx.strokeStyle = 'rgba(130, 215, 255, 0.28)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.restore();
}

export type AtlasNavDirection = 'left' | 'right' | 'up' | 'down';

export interface AtlasNavTarget {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly kind?: 'pin' | 'orb';
  readonly label?: string;
  readonly narrowLabel?: string;
}

const ATLAS_PIN_FOCUS_SCALE = 1.22;
const ATLAS_ORB_FOCUS_SCALE = 1.14;
const ATLAS_FOCUS_RING_PAD_PX = 5;

/** Collects all currently visible pins and cluster orbs into one uniform navigation target list. */
export function collectAtlasNavTargets(layout: AtlasLayoutResult): AtlasNavTarget[] {
  return [
    ...layout.pins.map((p) => ({ id: p.id, x: p.x, y: p.y, kind: 'pin' as const, label: p.label ?? '' })),
    ...layout.clusters.map((c) => ({ id: `cluster:${c.id}`, x: c.x, y: c.y, kind: 'orb' as const, label: c.def.shortLabel, narrowLabel: c.def.narrowLabel })),
  ];
}

/** Picks the closest-to-center target whose drawn ring (scaled disc + 5px) and resting box clear all neighbors (ties: id); else largest min clearance. */
export function pickCenterAtlasTarget(targets: readonly AtlasNavTarget[], viewWidth: number, viewHeight: number): string | null {
  if (targets.length === 0) return null;
  if (targets.length === 1) return targets[0].id;
  const cx = viewWidth / 2;
  const cy = viewHeight / 2;
  const isWide = viewWidth >= NARROW_ATLAS_WIDTH_PX;
  const items = targets
    .map((t) => {
      const kind = t.kind ?? 'pin';
      const lbl = isWide ? (t.label ?? '') : (t.narrowLabel ?? t.label ?? '');
      const fp = isWide ? atlasWideMarkerFootprint(kind, lbl) : atlasNarrowMarkerFootprint(kind, lbl);
      const s = kind === 'orb' ? ATLAS_ORB_FOCUS_SCALE : ATLAS_PIN_FOCUS_SCALE;
      const discR = kind === 'orb' ? (isWide ? 32 : 22) : isWide ? 22 : 18;
      const discY = t.y + fp.top + discR + (kind === 'orb' ? (isWide ? 4 : 3) : 0); // orb count badge overhang
      return { id: t.id, x: t.x, y: t.y, d2: (t.x - cx) ** 2 + (t.y - cy) ** 2, fp, discY, ringR: (discR + ATLAS_FOCUS_RING_PAD_PX) * s };
    })
    .sort((a, b) => a.d2 - b.d2 || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  let best = items[0];
  let bestClear = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < items.length; i++) {
    const a = items[i];
    let minClear = Number.POSITIVE_INFINITY;
    for (let j = 0; j < items.length; j++) {
      if (i === j) continue;
      const b = items[j];
      const dx = Math.max(b.x + b.fp.left - a.x, a.x - (b.x + b.fp.right), 0);
      const dy = Math.max(b.y + b.fp.top - a.discY, a.discY - (b.y + b.fp.bottom), 0);
      const gx = Math.max(b.x + b.fp.left - (a.x + a.fp.right), a.x + a.fp.left - (b.x + b.fp.right));
      const gy = Math.max(b.y + b.fp.top - (a.y + a.fp.bottom), a.y + a.fp.top - (b.y + b.fp.bottom));
      minClear = Math.min(minClear, Math.hypot(dx, dy) - a.ringR, Math.max(gx, gy));
    }
    if (minClear >= -1e-9) return a.id;
    if (minClear > bestClear + 1e-9) { bestClear = minClear; best = a; }
  }
  return best.id;
}

function scoreDirectionalCandidate(
  candidates: readonly { id: string; along: number; perp: number }[]
): string | null {
  if (candidates.length === 0) return null;
  let best = candidates[0];
  let bestScore = best.along + 2.5 * best.perp;
  for (let i = 1; i < candidates.length; i++) {
    const c = candidates[i];
    const score = c.along + 2.5 * c.perp;
    if (score < bestScore || (score === bestScore && c.id < best.id)) {
      best = c;
      bestScore = score;
    }
  }
  return best.id;
}

/**
 * Finds the next target in `direction` from `currentId` using a directional cone (`perp <= 1.15 * along`)
 * with a bounded fallback (`perp <= 2.5 * along`), plus horizontal globe wrapping when `wrapWidth > 0` for `'left'` / `'right'`.
 */
export function findNextAtlasTarget(
  targets: readonly AtlasNavTarget[],
  currentId: string,
  direction: AtlasNavDirection,
  wrapWidth = 0
): string | null {
  if (targets.length === 0) return null;
  const current = targets.find((t) => t.id === currentId);
  if (!current) return targets[0].id;
  if (targets.length === 1) return current.id;

  const cone: { id: string; along: number; perp: number }[] = [];
  const halfPlane: { id: string; along: number; perp: number }[] = [];

  for (const t of targets) {
    if (t.id === currentId) continue;
    const dx = t.x - current.x;
    const dy = t.y - current.y;
    const along =
      direction === 'right' ? dx : direction === 'left' ? -dx : direction === 'down' ? dy : -dy;
    const perp = direction === 'left' || direction === 'right' ? Math.abs(dy) : Math.abs(dx);
    if (along > 1) {
      const item = { id: t.id, along, perp };
      if (perp <= along * 2.5) {
        halfPlane.push(item);
      }
      if (perp <= along * 1.15) {
        cone.push(item);
      }
    }
  }

  const direct = scoreDirectionalCandidate(cone) ?? scoreDirectionalCandidate(halfPlane);
  if (direct) return direct;

  if ((direction === 'left' || direction === 'right') && wrapWidth > 0) {
    const wrapped: { id: string; along: number; perp: number }[] = [];
    for (const t of targets) {
      if (t.id === currentId) continue;
      const dx = t.x - current.x;
      const along = direction === 'right' ? dx + wrapWidth : -dx + wrapWidth;
      if (along > 1) {
        wrapped.push({ id: t.id, along, perp: Math.abs(t.y - current.y) });
      }
    }
    return scoreDirectionalCandidate(wrapped) ?? current.id;
  }

  return current.id;
}

// ==================== EXPEDITION ATLAS SPECIES SEARCH & ESC STACK ====================

export interface AtlasSearchableExpedition {
  readonly id: string;
  readonly title: string;
  readonly shortLabel: string;
  readonly placeName: string;
  readonly scientificName?: string;
  readonly tag?: string;
  readonly keywords?: readonly string[];
}

export const ATLAS_SPECIES_ALIASES: Readonly<Record<string, readonly string[]>> = {
  'diver:whale': ['sperm whale', 'whale', 'cachalot', 'physeter macrocephalus', 'sonar', 'echolocation', 'colossal squid', 'deep diver', 'antarctica'],
  'diver:seal': ['southern elephant seal', 'elephant seal', 'seal', 'mirounga leonina', 'sleep spiral', 'deep diver', 'south georgia'],
  'diver:weddell': ['weddell seal', 'seal', 'leptonychotes weddellii', 'under-ice', 'ice', 'mcmurdo', 'antarctica'],
  'diver:narwhal': ['narwhal', 'whale', 'unicorn of the sea', 'monodon monoceros', 'tusk', 'sonar', 'echolocation', 'arctic', 'baffin bay'],
  'diver:penguin': ['emperor penguin', 'penguin', 'bird', 'seabird', 'aptenodytes forsteri', 'bubble boost', 'ross sea', 'antarctica'],
  'diver:leatherback': ['leatherback sea turtle', 'leatherback turtle', 'sea turtle', 'turtle', 'reptile', 'dermochelys coriacea', 'jellyfish', 'gigantothermy', 'nova scotia'],
  'diver:beaked_whale': ["cuvier's beaked whale", 'cuviers beaked whale', 'beaked whale', 'whale', 'ziphius cavirostris', 'sonar', 'echolocation', 'record dive', 'cape hatteras'],
  'diver:bluefin_tuna': ['pacific bluefin tuna', 'bluefin tuna', 'tuna', 'fish', 'thunnus orientalis', 'endothermic', 'warm muscle', 'kuroshio', 'japan'],
  'episode:brinicle': ['brinicle', 'icicle of death', 'sea ice', 'brine', 'starfish', 'mcmurdo', 'antarctica'],
  'episode:hydrothermal': ['black smokers', 'hydrothermal vent', 'yeti crab', 'crab', 'chemosynthesis', 'volcano', 'deep sea', 'antarctica'],
  'episode:whalefall': ['whale fall', 'whalefall', 'whale', 'zombie worm', 'osedax', 'hagfish', 'sleeper shark', 'deep sea'],
  'episode:dvm': ['vertical migration', 'dvm', 'lanternfish', 'myctophid', 'bioluminescence', 'twilight zone', 'deep scattering layer', 'krill'],
  'episode:bubble_net': ['humpback whale', 'humpback', 'whale', 'bubble net', 'megaptera novaeangliae', 'krill', 'cooperative hunting', 'antarctica'],
  'episode:orca_wave_wash': ['orca', 'killer whale', 'orcinus orca', 'wave washing', 'seal', 'weddell seal', 'ice floe', 'antarctica'],
  'episode:brine_pool': ['brine pool', 'underwater lake', 'mussel', 'cold seep', 'extremophile', 'gulf of mexico'],
  'episode:barreleye_thief': ['barreleye fish', 'barreleye', 'fish', 'macropinna microstoma', 'glass dome', 'transparent head', 'siphonophore', 'monterey bay'],
  'episode:thresher_whip': ['pelagic thresher shark', 'thresher shark', 'shark', 'alopias pelagicus', 'tail whip', 'cavitation', 'sardine', 'philippines'],
  'episode:blue_whale_gulp': ['blue whale', 'whale', 'balaenoptera musculus', 'baleen', 'lunge feeding', 'krill', 'santa barbara', 'california'],
  'episode:iguana_cold_dive': ['marine iguana', 'iguana', 'lizard', 'reptile', 'amblyrhynchus cristatus', 'algae', 'galapagos', 'cold dive'],
  'episode:swordfish_bullet_time': ['swordfish', 'billfish', 'fish', 'xiphias gladius', 'eye heater', 'squid', 'florida'],
  'episode:gannet_plunge_dive': ['cape gannet', 'gannet', 'bird', 'seabird', 'morus capensis', 'plunge dive', 'sardine run', 'south africa'],
  'episode:cuttlefish_hypnosis': ['giant australian cuttlefish', 'giant cuttlefish', 'cuttlefish', 'cephalopod', 'sepia apama', 'chromatophore', 'camouflage', 'hypnosis', 'passing cloud', 'ink decoy', 'australia'],
  'episode:mantis_shrimp_strike': ['peacock mantis shrimp', 'mantis shrimp', 'shrimp', 'crustacean', 'odontodactylus scyllarus', 'cavitation', 'sonoluminescence', 'dactyl club', 'coral reef', 'australia'],
  'episode:manta_ricochet': ['reef manta ray', 'manta ray', 'ray', 'mobula alfredi', 'plankton', 'ricochet filter', 'hanifaru bay', 'maldives'],
  'episode:electric_ray_battery': ['marbled electric ray', 'electric ray', 'ray', 'torpedo marmorata', 'electric shock', 'voltage', 'mediterranean'],
  'episode:hammerhead_breath_hold': ['scalloped hammerhead', 'hammerhead shark', 'hammerhead', 'shark', 'sphyrna lewini', 'breath hold', 'thermal', 'cocos island'],
  'episode:sailfish_invisible_sword': ['sailfish', 'billfish', 'fish', 'istiophorus platypterus', 'pack hunt', 'fastest fish', 'isla mujeres', 'mexico'],
  'episode:octopus_long_watch': ['giant pacific octopus', 'octopus', 'cephalopod', 'enteroctopus dofleini', 'brooding', 'eggs', 'puget sound', 'salish sea', 'washington'],
  'episode:humboldt_squid_double_life': ['humboldt squid', 'jumbo squid', 'red devil', 'squid', 'cephalopod', 'dosidicus gigas', 'bioluminescence', 'chromatophore', 'oxygen minimum zone', 'california'],
  'episode:larvacean_mucus_palace': ['giant larvacean', 'larvacean', 'tunicate', 'bathochordaeus', 'mucus house', 'marine snow', 'filter feeder', 'monterey canyon'],
  'episode:coral_spawning': ['coral spawning', 'coral', 'acropora', 'reef', 'great barrier reef', 'lunar', 'australia'],
  'episode:dolphin_mud_ring': ['bottlenose dolphin', 'dolphin', 'tursiops truncatus', 'mud ring', 'mullet', 'echolocation', 'sonar', 'florida'],
};

function normalizeAtlasSearchText(text: string): string {
  const folded = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’‘`]/g, "'");
  const strippedQuotes = folded.replace(/'/g, '');
  const spaced = folded.replace(/[^a-z0-9]+/g, ' ').trim();
  const strippedSpaced = strippedQuotes.replace(/[^a-z0-9]+/g, ' ').trim();
  return strippedSpaced === spaced ? spaced : `${spaced} ${strippedSpaced}`;
}

/** Splits a user search string into normalized AND tokens. */
export function tokenizeAtlasQuery(query: string): readonly string[] {
  const norm = query
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’‘'`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  return norm ? norm.split(/\s+/) : [];
}

/** Returns true if `entry` matches all space-separated tokens in `query`. */
export function matchAtlasExpedition(entry: AtlasSearchableExpedition, query: string): boolean {
  const tokens = tokenizeAtlasQuery(query);
  if (tokens.length === 0) return true;
  const aliases = ATLAS_SPECIES_ALIASES[entry.id] ?? [];
  const haystack = normalizeAtlasSearchText(
    [
      entry.title,
      entry.shortLabel,
      entry.placeName,
      entry.scientificName ?? '',
      entry.tag ?? '',
      ...(entry.keywords ?? []),
      ...aliases,
    ].join(' ')
  );
  return tokens.every((tok) => haystack.includes(tok));
}

/** Filters an expedition list using `matchAtlasExpedition`. */
export function filterAtlasExpeditions<T extends AtlasSearchableExpedition>(
  entries: readonly T[],
  query: string
): T[] {
  if (tokenizeAtlasQuery(query).length === 0) return [...entries];
  return entries.filter((entry) => matchAtlasExpedition(entry, query));
}

/** Counts how many members of `cluster` are in `matchedIds`. */
export function countAtlasClusterMatches(
  cluster: Pick<AtlasPlacedCluster, 'memberIds'>,
  matchedIds: ReadonlySet<string>
): number {
  let count = 0;
  for (const id of cluster.memberIds) {
    if (matchedIds.has(id)) count += 1;
  }
  return count;
}

export type AtlasEscAction =
  | 'close-shortcuts'
  | 'close-guide'
  | 'dismiss-preview'
  | 'step-out-cluster'
  | 'clear-search'
  | 'blur-search'
  | 'none';

/** Resolves the layered `Esc` unwind action on the Expedition Atlas landing page. */
export function resolveAtlasEscAction(state: {
  shortcutsOpen?: boolean;
  guideOpen: boolean;
  previewOpen: boolean;
  zoomedIn: boolean;
  hasSearchQuery: boolean;
  searchFocused: boolean;
}): AtlasEscAction {
  if (state.shortcutsOpen) return 'close-shortcuts';
  if (state.guideOpen) return 'close-guide';
  if (state.previewOpen) return 'dismiss-preview';
  if (state.zoomedIn) return 'step-out-cluster';
  if (state.hasSearchQuery) return 'clear-search';
  if (state.searchFocused) return 'blur-search';
  return 'none';
}

/** Creates a non-repeating Fisher–Yates shuffle order for the landing-page Expedition Carousel. */
export function createAtlasCarouselOrder(
  ids: readonly string[],
  rng: () => number = Math.random,
  avoidFirstId?: string
): string[] {
  const out = [...ids];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i]!;
    out[i] = out[j]!;
    out[j] = tmp;
  }
  if (avoidFirstId && out.length > 1 && out[0] === avoidFirstId) {
    const tmp = out[0]!;
    out[0] = out[1]!;
    out[1] = tmp;
  }
  return out;
}
