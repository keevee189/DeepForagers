/**
 * @fileoverview Pure Equal-Earth flat world projection, antimeridian-split Antarctica landmass
 * preparation, regional habitat clustering, deterministic auto-spiderfy layout, and translucent
 * HiDPI canvas renderer for the Living Ocean Atlas Expedition Atlas (Idea 15).
 *
 * Pure math and layout functions carry zero DOM dependencies so Node tests can import and verify
 * them directly; `renderExpeditionAtlas` accepts a `CanvasRenderingContext2D` only when painting.
 */

import { LAND_POLYGONS, type LandPolygon } from './geoMap.js';

export type AtlasClusterId = 'peninsula_scotia' | 'ross_sea' | 'california_current' | 'gulf_florida';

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
}

export interface AtlasClusterDef {
  readonly id: AtlasClusterId;
  readonly title: string;
  /** Compact label shown under the World-View cluster orb. */
  readonly shortLabel: string;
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
    subtitle: 'Salish Sea, Monterey Canyon & the Gulf of California',
    // Orb sits offshore, north-west of the coast pins, so it covers none of them and clears the Gulf & Florida orb
    centerLat: 40.0,
    centerLon: -134.0,
    zoomLat: 37.5,
    zoomLon: -118.0,
    targetZoom: 4.0,
    // Narrow maps zoom in further (up to 8.0 on a phone) so Puget Sound stays north and the Gulf of California south
    compactBelowWidth: 646,
  },
  gulf_florida: {
    id: 'gulf_florida',
    title: 'Gulf of Mexico & Florida Straits',
    shortLabel: 'Gulf & Florida',
    subtitle: 'Brine lakes, the Gulf Stream twilight zone & Caribbean sailfish',
    centerLat: 26.6,
    centerLon: -85.5,
    zoomLat: 26.6,
    zoomLon: -85.5,
    targetZoom: 5.0,
  },
};

export const ATLAS_CLUSTER_ORDER: readonly AtlasClusterId[] = ['peninsula_scotia', 'ross_sea', 'california_current', 'gulf_florida'];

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
    const clusterMembers: Record<AtlasClusterId, AtlasPinInput[]> = {
      peninsula_scotia: [],
      ross_sea: [],
      california_current: [],
      gulf_florida: [],
    };
    const standalone: AtlasPlacedPin[] = [];

    for (const entry of entries) {
      const cid = classifyAtlasCluster(entry.lat, entry.lon);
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
        });
      }
    }

    const clusters: AtlasPlacedCluster[] = [];
    for (const cid of ATLAS_CLUSTER_ORDER) {
      const members = clusterMembers[cid];
      if (members.length === 0) continue;
      const def = ATLAS_CLUSTERS[cid];
      const pt = projectEqualEarthToScreen(def.centerLat, def.centerLon, view);
      const clampedY = Math.max(46, Math.min(view.height - 58, pt.y));
      const clampedX = Math.max(76, Math.min(view.width - 76, pt.x));
      clusters.push({
        id: cid,
        title: def.title,
        subtitle: def.subtitle,
        x: clampedX,
        y: clampedY,
        memberIds: members.map((m) => m.id),
        def,
      });
    }

    return {
      mode: 'world',
      activeCluster: null,
      pins: standalone,
      clusters,
    };
  }

  const def = ATLAS_CLUSTERS[activeClusterId];
  const members = entries.filter((e) => classifyAtlasCluster(e.lat, e.lon) === activeClusterId);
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

  // 2. Deterministic elliptical/box-aware pairwise relaxation pass so pin discs AND their label pills never overlap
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
    }
    for (const item of raw) {
      item.x = Math.max(minX, Math.min(maxX, item.x));
      item.y = Math.max(minY, Math.min(maxY, item.y));
    }
    if (!moved) break;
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
  }));

  return {
    mode: 'cluster',
    activeCluster: def,
    pins,
    clusters: [],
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
  layout: AtlasLayoutResult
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
  ctx.font = `600 ${Math.max(10, Math.min(12, width * 0.011))}px "Outfit", system-ui, sans-serif`;

  const labels: readonly { text: string; lat: number; lon: number }[] =
    layout.mode === 'world'
      ? [
          { text: 'ARCTIC OCEAN', lat: 79, lon: 15 },
          { text: 'PACIFIC OCEAN', lat: -8, lon: -145 },
          { text: 'ATLANTIC OCEAN', lat: 14, lon: -38 },
          { text: 'INDIAN OCEAN', lat: -22, lon: 78 },
          { text: 'SOUTHERN OCEAN', lat: -62, lon: 48 },
        ]
      : layout.activeCluster?.id === 'gulf_florida'
        ? [
            { text: 'GULF OF MEXICO', lat: 24.2, lon: -90.0 },
            { text: 'ATLANTIC OCEAN', lat: 30.5, lon: -73.5 },
          ]
      : layout.activeCluster?.id === 'california_current'
        ? [
            // Each pin sits on its own state or sea, so the labels name the ocean and the two countries,
            // placed inside them (Utah; Coahuila / Nuevo León) and clear of the pins.
            { text: 'PACIFIC OCEAN', lat: 33.0, lon: -128.5 },
            { text: 'UNITED STATES', lat: 40.5, lon: -111.5 },
            { text: 'MEXICO', lat: 25.5, lon: -100.5 },
          ]
        : layout.activeCluster?.id === 'peninsula_scotia'
        ? [
            { text: 'DRAKE PASSAGE', lat: -58.5, lon: -66.0 },
            { text: 'SCOTIA SEA', lat: -56.5, lon: -44.0 },
            { text: 'ANTARCTIC PENINSULA', lat: -68.0, lon: -63.0 },
          ]
        : [
            { text: 'ROSS SEA', lat: -73.0, lon: 175.0 },
            { text: 'McMURDO SOUND', lat: -78.4, lon: 165.0 },
            { text: 'VICTORIA LAND', lat: -74.0, lon: 156.0 },
          ];

  for (const lbl of labels) {
    const pt = projectEqualEarthToScreen(lbl.lat, lbl.lon, view);
    if (pt.x > 40 && pt.x < width - 40 && pt.y > 24 && pt.y < height - 24) {
      ctx.fillText(lbl.text, pt.x, pt.y);
    }
  }
  ctx.restore();

  // Spiderfy leader stems & exact true-coordinate dots when zoomed in
  for (const pin of layout.pins) {
    if (!pin.spiderfied) continue;
    const isDiver = pin.kind === 'diver';
    ctx.save();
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
