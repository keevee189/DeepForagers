/**
 * @fileoverview Pure 3D orthographic mini-globe projection, great-circle slerp choreography,
 * Sutherland-Hodgman front-hemisphere polygon clipping, bundled offline landmass vectors,
 * and on-demand HiDPI canvas renderer for the Living Ocean Atlas Expedition Mini-Globe.
 *
 * Pure math and state-machine functions carry zero DOM dependencies so Node tests can import
 * and verify them directly; `renderGeoGlobe` accepts a `CanvasRenderingContext2D` only when painting.
 */

import type { GeoLocation } from './types.js';

export const NEUTRAL_HOME_LOCATION: Readonly<{ lat: number; lon: number }> = {
  lat: 39.0,
  lon: -98.0,
};

export const EARTH_RADIUS_KM = 6371;

export type Vec3 = readonly [number, number, number];
export type GeoGlobePhase = 'idle' | 'zoomOut' | 'rotate' | 'zoomIn' | 'landed';

export interface LandPolygon {
  readonly ice?: boolean;
  readonly points: readonly (readonly [number, number])[];
}

export interface CameraBasis {
  readonly forward: Vec3;
  readonly right: Vec3;
  readonly up: Vec3;
}

export interface ClippedVertex {
  readonly vx: number;
  readonly vy: number;
  readonly onLimb: boolean;
  readonly limbExit?: boolean;
  readonly limbEnter?: boolean;
  readonly limbStitch?: boolean;
}

export interface GeoGlobeState {
  activeExperienceKey: string | null;
  location: GeoLocation | null;
  curVec: Vec3;
  fromVec: Vec3;
  toVec: Vec3;
  curZoom: number;
  fromZoom: number;
  toZoom: number;
  manualFullEarth: boolean;
  phase: GeoGlobePhase;
  phaseT: number;
  rotateProgress: number;
  arcFadeAlpha: number;
  needsPaint: boolean;
}

export interface GeoGlobeStepResult {
  readonly shouldPaint: boolean;
  readonly showCanvasBeacon: boolean;
  readonly settled: boolean;
}

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;
const ZOOM_OUT_DURATION_SEC = 0.35;
const ROTATE_DURATION_SEC = 1.25;
const ZOOM_IN_DURATION_SEC = 0.9;
const SETTLE_EPSILON = 0.002;

/**
 * Enriched offline world landmass vectors (`[lon, lat]`) including polar & island hotspots:
 * Baffin & Ellesmere Islands, South Georgia, Falklands, Cuba, Baja California, Philippines, and Antarctica.
 */
export const LAND_POLYGONS: readonly LandPolygon[] = [
  // North America
  {
    points: [
      [-168, 66], [-166, 60], [-162, 55], [-152, 59], [-140, 59], [-131, 55], [-125, 49], [-124, 42], [-122, 37],
      [-117, 32], [-114, 28], [-110, 23], [-112, 27], [-110, 30], [-106, 22], [-99, 18], [-92, 15], [-84, 9],
      [-78, 8.5], [-82, 13], [-87, 21], [-90, 21], [-91, 18.5], [-96, 19], [-97.5, 26], [-94, 29.5], [-89, 29],
      [-84, 30], [-82.5, 27], [-81, 25], [-80, 27], [-81.5, 31], [-76, 35], [-75, 38], [-71, 41.5], [-67, 45],
      [-61, 46], [-64, 49], [-56, 52], [-60, 57], [-65, 60], [-74, 62], [-78, 59], [-79, 52], [-84, 54], [-93, 58],
      [-94, 63], [-86, 67], [-95, 69], [-106, 68.5], [-120, 69.5], [-136, 69.5], [-156, 71.2], [-166, 68.5], [-168, 66],
    ],
  },
  // Baffin Island
  { points: [[-85, 73.2], [-76, 73.6], [-68, 70.5], [-62, 66.5], [-66, 62.5], [-72, 63.5], [-78, 65.5], [-83, 70], [-85, 73.2]] },
  // Ellesmere Island
  { points: [[-85, 82], [-64, 82.5], [-61, 80], [-74, 77.5], [-81, 76.5], [-88, 78], [-85, 82]] },
  // Victoria Island
  { points: [[-118, 72], [-104, 72.5], [-102, 69.5], [-115, 69], [-118, 72]] },
  // Greenland (Ice Sheet)
  { ice: true, points: [[-52, 60], [-43, 60], [-34, 67.5], [-21, 72], [-18, 80.5], [-36, 83.2], [-62, 81.5], [-70, 76.5], [-58, 70], [-52, 60]] },
  // Iceland
  { points: [[-24, 65.5], [-15, 66.2], [-13.8, 64.8], [-19, 63.4], [-23.5, 64], [-24, 65.5]] },
  // Cuba
  { points: [[-84.8, 22.0], [-80.5, 23.2], [-74.2, 20.2], [-76.5, 19.8], [-81.5, 21.6], [-84.8, 22.0]] },
  // Hispaniola
  { points: [[-74.4, 19.9], [-69.0, 19.2], [-68.4, 18.4], [-72.5, 18.1], [-74.4, 19.9]] },
  // South America
  {
    points: [
      [-78, 9], [-75, 11], [-69, 12], [-61, 10], [-51, 1], [-35, -6], [-38, -14], [-41, -22], [-48, -28],
      [-53, -34], [-58, -38], [-63, -41], [-65, -46], [-67, -51], [-66, -54.8], [-70, -55.4], [-74, -52.8],
      [-75, -46], [-73, -37], [-71, -28], [-70, -18], [-78, -12], [-81, -5], [-79, 2], [-78, 9],
    ],
  },
  // Falkland Islands
  { points: [[-61.2, -51.3], [-57.8, -51.5], [-58.8, -52.3], [-61.2, -52.0], [-61.2, -51.3]] },
  // South Georgia
  { points: [[-38.2, -54.0], [-35.8, -54.7], [-36.4, -55.0], [-38.4, -54.3], [-38.2, -54.0]] },
  // Europe
  {
    points: [
      [-9.3, 37], [-9.2, 43], [-2, 43.4], [-4.5, 48.3], [2, 51], [8.5, 54], [9, 57.5], [5.2, 61],
      [12, 67], [22, 70.5], [31, 70], [42, 67.2], [58, 69], [58, 52], [40, 46], [29, 41.2], [23, 37],
      [19, 40], [16, 38], [12, 41.8], [9, 44.3], [3, 42.6], [-5.5, 36], [-9.3, 37],
    ],
  },
  // UK & Ireland
  { points: [[-5.8, 50.1], [-4.8, 55], [-5.5, 58], [-2, 57.8], [1.7, 52.5], [-1.5, 50.6], [-5.8, 50.1]] },
  { points: [[-10.2, 51.8], [-9.5, 54.5], [-6.2, 55.2], [-6.0, 52.2], [-10.2, 51.8]] },
  // Africa
  {
    points: [
      [-17.2, 14.8], [-16, 22], [-13, 28], [-6, 35.8], [10, 37.2], [25, 31.8], [32.5, 31.2], [40, 18],
      [43.4, 12.5], [51.2, 11.8], [44, 2], [40.5, -10], [35, -24], [28, -33], [18.5, -34.4], [14.5, -24],
      [12, -14], [9, 4], [2, 6], [-8, 4.6], [-15, 11], [-17.2, 14.8],
    ],
  },
  // Madagascar
  { points: [[44, -25], [49.2, -12.5], [50.2, -17.5], [46.8, -25.2], [44, -25]] },
  // Asia
  {
    points: [
      [29, 41], [40, 46], [58, 52], [58, 69], [72, 73], [95, 76.5], [118, 74], [142, 72], [172, 66],
      [163, 56], [156, 51], [142, 54], [136, 44], [129, 35.5], [126, 35], [121, 31], [120, 23], [109, 20],
      [109, 12], [103.8, 1.5], [99.5, 10], [96, 16.5], [90, 22], [80, 8.2], [73, 20], [66, 25], [57, 26],
      [50, 29.5], [56, 22], [44, 13], [35, 28], [35, 36], [27, 37], [29, 41],
    ],
  },
  // Sri Lanka
  { points: [[79.8, 9.6], [81.8, 7.8], [80.5, 6.0], [79.7, 7.5], [79.8, 9.6]] },
  // Japan
  { points: [[130.5, 31.5], [135, 34.5], [140.5, 36], [141.5, 41], [145, 44], [141.5, 45.2], [139.5, 41], [136, 37], [131, 34], [130.5, 31.5]] },
  // Taiwan
  { points: [[120.2, 22.0], [121.8, 25.1], [121.6, 23.2], [120.2, 22.0]] },
  // Philippines (Luzon, Visayas, Mindanao)
  { points: [[120.0, 18.4], [122.2, 18.2], [122.5, 14.2], [120.5, 13.8], [119.8, 16.2], [120.0, 18.4]] },
  { points: [[122.3, 11.6], [124.5, 11.8], [124.2, 9.8], [122.5, 9.6], [122.3, 11.6]] },
  { points: [[122.0, 7.2], [126.3, 9.5], [126.2, 6.2], [124.0, 5.8], [122.0, 7.2]] },
  // Sumatra & Java
  { points: [[95.4, 5.5], [104.5, -1.5], [105.8, -5.9], [102.5, -4.5], [96.5, 2.8], [95.4, 5.5]] },
  { points: [[105.5, -6.2], [114.4, -7.8], [114.2, -8.6], [106.2, -7.1], [105.5, -6.2]] },
  // Borneo
  { points: [[109.2, 1.8], [117.6, 6.8], [118.8, 4.2], [117.5, -3.6], [110.2, -3.2], [109.2, 1.8]] },
  // Sulawesi
  { points: [[119.3, 1.2], [125.0, 1.6], [122.8, -4.5], [119.4, -5.4], [119.3, 1.2]] },
  // New Guinea
  { points: [[131, -1.5], [141, -2.6], [150.5, -10.2], [144, -8.2], [136, -4.5], [131, -1.5]] },
  // Australia & Tasmania
  { points: [[114.2, -22.0], [122.5, -17.8], [131, -11.8], [136.8, -12.2], [142.5, -10.8], [153.5, -26.5], [150.0, -37.5], [141, -38.3], [131, -32.0], [115.1, -34.2], [114.2, -22.0]] },
  { points: [[144.8, -40.9], [148.2, -41.2], [147.2, -43.4], [145.2, -42.5], [144.8, -40.9]] },
  // New Zealand (North & South Islands)
  { points: [[172.7, -34.5], [178.5, -37.7], [175.4, -41.4], [173.8, -38.8], [172.7, -34.5]] },
  { points: [[171.2, -41.0], [174.2, -41.7], [168.5, -46.6], [166.5, -45.8], [171.2, -41.0]] },
  // Antarctica (Ice Sheet)
  {
    ice: true,
    points: [
      [-64.2, -63.2], [-57.5, -63.5], [-58.5, -66.5], [-61.5, -71.5], [-52, -76.5], [-36, -77.8],
      [-20, -73.0], [0, -70.0], [28, -69.5], [58, -67.5], [74, -68.5], [95, -66.5], [125, -66.5],
      [148, -67.5], [165, -71.0], [166, -75.2], [167, -77.8], [178, -78.2], [-160, -78.0],
      [-145, -75.8], [-122, -74.0], [-98, -72.8], [-78, -73.0], [-71, -69.5], [-66, -66.0], [-64.2, -63.2],
    ],
  },
];

/** Converts geographic `(lat, lon)` degrees into a 3D unit vector on the Earth sphere. */
export function latLonToVec3(latDeg: number, lonDeg: number): Vec3 {
  const phi = latDeg * DEG;
  const lam = lonDeg * DEG;
  const cosPhi = Math.cos(phi);
  return [cosPhi * Math.cos(lam), cosPhi * Math.sin(lam), Math.sin(phi)];
}

/** Converts a 3D unit vector back into geographic `{ lat, lon }` degrees. */
export function vec3ToLatLon(v: Vec3): { lat: number; lon: number } {
  const lat = Math.asin(Math.max(-1, Math.min(1, v[2]))) * RAD;
  const lon = Math.atan2(v[1], v[0]) * RAD;
  return { lat, lon };
}

function dotVec3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function normalizeVec3(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function crossVec3(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/**
 * Spherical linear interpolation between two 3D unit vectors along the shortest great-circle arc.
 * Uses linear fallback for nearly identical endpoints and an orthogonal waypoint for antipodes.
 */
export function slerpVec3(v0: Vec3, v1: Vec3, t: number): Vec3 {
  const clampedT = Math.max(0, Math.min(1, t));
  const d = Math.max(-1, Math.min(1, dotVec3(v0, v1)));
  if (d > 0.99995) {
    return normalizeVec3([
      v0[0] + (v1[0] - v0[0]) * clampedT,
      v0[1] + (v1[1] - v0[1]) * clampedT,
      v0[2] + (v1[2] - v0[2]) * clampedT,
    ]);
  }
  if (d < -0.9999) {
    const ref: Vec3 = Math.abs(v0[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const ortho = normalizeVec3(crossVec3(v0, ref));
    return clampedT < 0.5
      ? slerpVec3(v0, ortho, clampedT * 2)
      : slerpVec3(ortho, v1, (clampedT - 0.5) * 2);
  }
  const omega = Math.acos(d);
  const sinO = Math.sin(omega);
  const w0 = Math.sin((1 - clampedT) * omega) / sinO;
  const w1 = Math.sin(clampedT * omega) / sinO;
  return [
    v0[0] * w0 + v1[0] * w1,
    v0[1] * w0 + v1[1] * w1,
    v0[2] * w0 + v1[2] * w1,
  ];
}

function easeInOutCubic(x: number): number {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/** Formats decimal `(lat, lon)` into unsigned human-readable coordinates (e.g. `62.5°S, 61.0°W`). */
export function formatGeoCoordinates(lat: number, lon: number): string {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(1)}°${ns}, ${Math.abs(lon).toFixed(1)}°${ew}`;
}

/** Computes exact spherical great-circle distance in kilometers between two `(lat, lon)` points. */
export function computeGreatCircleDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const d = Math.max(-1, Math.min(1, dotVec3(latLonToVec3(lat1, lon1), latLonToVec3(lat2, lon2))));
  return Math.acos(d) * EARTH_RADIUS_KM;
}

/**
 * Formats a concise two-anchor geographic scale readout from Central North America
 * and the nearest pole (`|lat| >= 50°`) or the Equator (`|lat| < 50°`), rounded to 10 km.
 */
export function formatGeoScaleSummary(lat: number, lon: number): string {
  const round10 = (km: number): string => (Math.round(km / 10) * 10).toLocaleString('en-US');
  const fromHomeKm = computeGreatCircleDistanceKm(
    NEUTRAL_HOME_LOCATION.lat,
    NEUTRAL_HOME_LOCATION.lon,
    lat,
    lon
  );
  const refLabel = lat <= -50 ? 'South Pole' : lat >= 50 ? 'North Pole' : 'Equator';
  const refLat = lat <= -50 ? -90 : lat >= 50 ? 90 : 0;
  const refLon = Math.abs(lat) >= 50 ? 0 : lon;
  const fromRefKm = computeGreatCircleDistanceKm(lat, lon, refLat, refLon);
  return `${round10(fromHomeKm)} km from N. America • ${round10(fromRefKm)} km from ${refLabel}`;
}

function subdividePolygon(points: readonly (readonly [number, number])[], maxStepDeg = 4): Vec3[] {
  const out: Vec3[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [lon1, lat1] = points[i]!;
    const [lon2, lat2] = points[i + 1]!;
    const dLon = ((lon2 - lon1 + 540) % 360) - 180;
    const dist = Math.hypot(dLon, lat2 - lat1);
    const steps = Math.max(1, Math.ceil(dist / maxStepDeg));
    for (let s = 0; s < steps; s++) {
      const f = s / steps;
      out.push(latLonToVec3(lat1 + (lat2 - lat1) * f, lon1 + dLon * f));
    }
  }
  return out;
}

export const PRECOMPUTED_LAND_POLYGONS: readonly { readonly ice: boolean; readonly vecs: readonly Vec3[] }[] =
  LAND_POLYGONS.map((poly) => ({
    ice: Boolean(poly.ice),
    vecs: subdividePolygon(poly.points, 4),
  }));

/**
 * Builds an orthonormal North-up camera basis centered on `centerVec`.
 * Clamps center latitude to `[-89.5°, 89.5°]` to avoid North-up gimbal flip at exact poles.
 */
export function buildOrthographicBasis(centerVec: Vec3): CameraBasis {
  const { lat, lon } = vec3ToLatLon(centerVec);
  const clampedLat = Math.max(-89.5, Math.min(89.5, lat));
  const forward = latLonToVec3(clampedLat, lon);
  const lam = lon * DEG;
  const right: Vec3 = [-Math.sin(lam), Math.cos(lam), 0];
  const up = crossVec3(forward, right);
  return { forward, right, up };
}

/** Projects a 3D unit vector into camera space `(vx, vy, vz)` where `vz >= 0` is visible. */
export function projectToCameraSpace(v: Vec3, basis: CameraBasis): { vx: number; vy: number; vz: number } {
  return {
    vx: dotVec3(v, basis.right),
    vy: dotVec3(v, basis.up),
    vz: dotVec3(v, basis.forward),
  };
}

/**
 * Clips a closed 3D spherical polygon against the front hemisphere (`vz >= 0`) via Sutherland-Hodgman
 * and stitches circular limb arcs between `limbExit` -> `limbEnter` crossings to avoid chord artifacts.
 */
export function clipPolygonFrontHemisphere(vecs: readonly Vec3[], basis: CameraBasis): ClippedVertex[] | null {
  const camPts = vecs.map((v) => projectToCameraSpace(v, basis));
  if (!camPts.some((p) => p.vz >= 0)) return null;

  const clipped: ClippedVertex[] = [];
  const n = camPts.length;
  for (let i = 0; i < n; i++) {
    const a = camPts[i]!;
    const b = camPts[(i + 1) % n]!;
    const aIn = a.vz >= 0;
    const bIn = b.vz >= 0;

    if (aIn && bIn) {
      clipped.push({ vx: b.vx, vy: b.vy, onLimb: false });
    } else if (aIn && !bIn) {
      const t = a.vz / (a.vz - b.vz);
      const ix = a.vx + t * (b.vx - a.vx);
      const iy = a.vy + t * (b.vy - a.vy);
      const len = Math.hypot(ix, iy) || 1;
      clipped.push({ vx: ix / len, vy: iy / len, onLimb: true, limbExit: true });
    } else if (!aIn && bIn) {
      const t = a.vz / (a.vz - b.vz);
      const ix = a.vx + t * (b.vx - a.vx);
      const iy = a.vy + t * (b.vy - a.vy);
      const len = Math.hypot(ix, iy) || 1;
      clipped.push({ vx: ix / len, vy: iy / len, onLimb: true, limbEnter: true });
      clipped.push({ vx: b.vx, vy: b.vy, onLimb: false });
    }
  }
  if (clipped.length < 3) return null;

  const stitched: ClippedVertex[] = [];
  const m = clipped.length;
  for (let i = 0; i < m; i++) {
    const curr = clipped[i]!;
    const next = clipped[(i + 1) % m]!;
    stitched.push(curr);
    if (curr.limbExit && next.limbEnter) {
      const a1 = Math.atan2(curr.vy, curr.vx);
      const a2 = Math.atan2(next.vy, next.vx);
      const dAng = ((a2 - a1 + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const steps = Math.max(1, Math.ceil(Math.abs(dAng) / (6 * DEG)));
      for (let s = 1; s < steps; s++) {
        const ang = a1 + (dAng * s) / steps;
        stitched.push({ vx: Math.cos(ang), vy: Math.sin(ang), onLimb: true, limbStitch: true });
      }
    }
  }
  return stitched;
}

/** Creates an idle mini-globe state anchored at Neutral Home (Central North America). */
export function createGeoGlobeState(): GeoGlobeState {
  const homeVec = latLonToVec3(NEUTRAL_HOME_LOCATION.lat, NEUTRAL_HOME_LOCATION.lon);
  return {
    activeExperienceKey: null,
    location: null,
    curVec: homeVec,
    fromVec: homeVec,
    toVec: homeVec,
    curZoom: 1.0,
    fromZoom: 1.0,
    toZoom: 1.0,
    manualFullEarth: false,
    phase: 'idle',
    phaseT: 0,
    rotateProgress: 0,
    arcFadeAlpha: 0,
    needsPaint: false,
  };
}

/** Resets the mini-globe back to Neutral Home (`39.0°N, 98.0°W`) when returning to the Landing Page. */
export function resetGeoGlobeToNeutralHome(state: GeoGlobeState): void {
  const homeVec = latLonToVec3(NEUTRAL_HOME_LOCATION.lat, NEUTRAL_HOME_LOCATION.lon);
  state.activeExperienceKey = null;
  state.location = null;
  state.curVec = homeVec;
  state.fromVec = homeVec;
  state.toVec = homeVec;
  state.curZoom = 1.0;
  state.fromZoom = 1.0;
  state.toZoom = 1.0;
  state.manualFullEarth = false;
  state.phase = 'idle';
  state.phaseT = 0;
  state.rotateProgress = 0;
  state.arcFadeAlpha = 0;
  state.needsPaint = false;
}

/**
 * Initiates a fly-to transition toward `location`.
 * Re-selecting the already active experience without `forceNeutral` returns `false` so
 * Replay (`R`) or Trip #2+ keeps the globe calmly locked on without re-spinning.
 */
export function flyGeoGlobeTo(
  state: GeoGlobeState,
  experienceKey: string,
  location: GeoLocation,
  opts?: { forceNeutral?: boolean; reducedMotion?: boolean }
): boolean {
  const forceNeutral = Boolean(opts?.forceNeutral);
  if (!forceNeutral && state.activeExperienceKey === experienceKey) {
    return false;
  }

  const prevKey = state.activeExperienceKey;
  const targetVec = latLonToVec3(location.lat, location.lon);
  state.activeExperienceKey = experienceKey;
  state.location = location;
  state.manualFullEarth = false;
  state.toVec = targetVec;
  state.toZoom = location.targetZoom;

  if (opts?.reducedMotion) {
    state.curVec = targetVec;
    state.fromVec = targetVec;
    state.curZoom = location.targetZoom;
    state.fromZoom = location.targetZoom;
    state.phase = 'landed';
    state.phaseT = 1;
    state.rotateProgress = 1;
    state.arcFadeAlpha = 0;
    state.needsPaint = true;
    return true;
  }

  if (forceNeutral || prevKey === null) {
    const homeVec = latLonToVec3(NEUTRAL_HOME_LOCATION.lat, NEUTRAL_HOME_LOCATION.lon);
    state.curVec = homeVec;
    state.fromVec = homeVec;
    state.curZoom = 1.0;
    state.fromZoom = 1.0;
    state.phase = 'rotate';
  } else {
    state.fromVec = state.curVec;
    state.fromZoom = state.curZoom;
    state.phase = state.curZoom > 1.05 ? 'zoomOut' : 'rotate';
  }

  state.phaseT = 0;
  state.rotateProgress = 0;
  state.arcFadeAlpha = 1;
  state.needsPaint = true;
  return true;
}

/** Replays the full Neutral Home (`39.0°N, 98.0°W`) → active experience fly-to choreography. */
export function replayGeoGlobeFromHome(
  state: GeoGlobeState,
  opts?: { reducedMotion?: boolean }
): boolean {
  if (!state.activeExperienceKey || !state.location) {
    return false;
  }
  return flyGeoGlobeTo(state, state.activeExperienceKey, state.location, {
    forceNeutral: true,
    reducedMotion: opts?.reducedMotion,
  });
}

/** Toggles between regional `targetZoom` and Full Earth (`1.0×`) once landed. */
export function toggleGeoGlobeZoom(
  state: GeoGlobeState,
  opts?: { reducedMotion?: boolean }
): boolean {
  if (state.phase !== 'landed') {
    return false;
  }
  state.manualFullEarth = !state.manualFullEarth;
  if (opts?.reducedMotion) {
    state.curZoom = state.manualFullEarth ? 1.0 : state.toZoom;
  }
  state.needsPaint = true;
  return true;
}

/** Returns true when the globe is landed and within `SETTLE_EPSILON` of its desired zoom level. */
export function isGeoGlobeSettled(state: GeoGlobeState): boolean {
  if (state.phase !== 'landed') return false;
  const desiredZ = state.manualFullEarth ? 1.0 : state.toZoom;
  return Math.abs(state.curZoom - desiredZ) < SETTLE_EPSILON;
}

/**
 * Advances the globe choreography on real wall-clock `rawDt`.
 * Once landed and settled, clears `needsPaint = false` so the canvas paints one final
 * beacon-free base sphere and hands off to the CSS beacon overlay (`0%` idle JS/Canvas CPU).
 */
export function stepGeoGlobeTransition(
  state: GeoGlobeState,
  rawDt: number,
  reducedMotion = false
): GeoGlobeStepResult {
  if (!state.needsPaint) {
    return { shouldPaint: false, showCanvasBeacon: false, settled: isGeoGlobeSettled(state) };
  }

  const dt = Math.max(0, Math.min(0.05, rawDt));

  if (state.phase === 'zoomOut') {
    state.phaseT = Math.min(1, state.phaseT + dt / ZOOM_OUT_DURATION_SEC);
    state.curZoom = state.fromZoom - (state.fromZoom - 1.0) * easeInOutCubic(state.phaseT);
    if (state.phaseT >= 1) {
      state.curZoom = 1.0;
      state.phase = 'rotate';
      state.phaseT = 0;
      state.rotateProgress = 0;
    }
  } else if (state.phase === 'rotate') {
    state.phaseT = Math.min(1, state.phaseT + dt / ROTATE_DURATION_SEC);
    const e = easeInOutCubic(state.phaseT);
    state.rotateProgress = e;
    state.curVec = slerpVec3(state.fromVec, state.toVec, e);
    state.curZoom = 1.0;
    state.arcFadeAlpha = 1.0;
    if (state.phaseT >= 1) {
      state.curVec = state.toVec;
      state.phase = 'zoomIn';
      state.phaseT = 0;
      state.rotateProgress = 1;
    }
  } else if (state.phase === 'zoomIn') {
    state.phaseT = Math.min(1, state.phaseT + dt / ZOOM_IN_DURATION_SEC);
    const e = easeInOutCubic(state.phaseT);
    state.curZoom = 1.0 + (state.toZoom - 1.0) * e;
    state.arcFadeAlpha = Math.max(0, 1 - e * 1.15);
    if (state.phaseT >= 1) {
      state.curZoom = state.toZoom;
      state.arcFadeAlpha = 0;
      state.phase = 'landed';
      state.phaseT = 1;
    }
  } else if (state.phase === 'landed') {
    const desiredZ = state.manualFullEarth ? 1.0 : state.toZoom;
    if (reducedMotion || Math.abs(desiredZ - state.curZoom) < SETTLE_EPSILON) {
      state.curZoom = desiredZ;
      state.arcFadeAlpha = 0;
      state.needsPaint = false;
      return { shouldPaint: true, showCanvasBeacon: false, settled: true };
    }
    state.curZoom += (desiredZ - state.curZoom) * Math.min(1, dt * 10);
  } else {
    state.needsPaint = false;
    return { shouldPaint: false, showCanvasBeacon: false, settled: false };
  }

  const settledNow = isGeoGlobeSettled(state);
  if (settledNow) {
    state.curZoom = state.manualFullEarth ? 1.0 : state.toZoom;
    state.arcFadeAlpha = 0;
    state.needsPaint = false;
  }
  return {
    shouldPaint: true,
    showCanvasBeacon: !settledNow,
    settled: settledNow,
  };
}

function drawGraticule(
  ctx: CanvasRenderingContext2D,
  basis: CameraBasis,
  cx: number,
  cy: number,
  R: number,
  W: number
): void {
  ctx.strokeStyle = 'rgba(130, 210, 255, 0.13)';
  ctx.lineWidth = Math.max(0.8, W * 0.004);

  for (let lat = -60; lat <= 60; lat += 30) {
    ctx.beginPath();
    let started = false;
    for (let lon = -180; lon <= 180; lon += 4) {
      const p = projectToCameraSpace(latLonToVec3(lat, lon), basis);
      if (p.vz >= 0) {
        const px = cx + R * p.vx;
        const py = cy - R * p.vy;
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      } else {
        started = false;
      }
    }
    ctx.stroke();
  }

  for (let lon = -180; lon < 180; lon += 30) {
    ctx.beginPath();
    let started = false;
    for (let lat = -88; lat <= 88; lat += 4) {
      const p = projectToCameraSpace(latLonToVec3(lat, lon), basis);
      if (p.vz >= 0) {
        const px = cx + R * p.vx;
        const py = cy - R * p.vy;
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      } else {
        started = false;
      }
    }
    ctx.stroke();
  }
}

function drawLandmasses(
  ctx: CanvasRenderingContext2D,
  basis: CameraBasis,
  cx: number,
  cy: number,
  R: number,
  W: number
): void {
  for (const poly of PRECOMPUTED_LAND_POLYGONS) {
    const pts = clipPolygonFrontHemisphere(poly.vecs, basis);
    if (!pts) continue;

    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const pt = pts[i]!;
      const px = cx + R * pt.vx;
      const py = cy - R * pt.vy;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = poly.ice ? 'rgba(224, 242, 254, 0.90)' : 'rgba(59, 155, 143, 0.80)';
    ctx.fill();

    // Stroke genuine coastlines only (skip artificial circular limb stitches)
    ctx.beginPath();
    let drawing = false;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]!;
      const b = pts[(i + 1) % pts.length]!;
      if ((a.limbExit && b.limbEnter) || (a.limbStitch && b.limbStitch)) {
        drawing = false;
        continue;
      }
      const ax = cx + R * a.vx;
      const ay = cy - R * a.vy;
      const bx = cx + R * b.vx;
      const by = cy - R * b.vy;
      if (!drawing) {
        ctx.moveTo(ax, ay);
        drawing = true;
      }
      ctx.lineTo(bx, by);
    }
    ctx.strokeStyle = poly.ice ? 'rgba(255, 255, 255, 0.96)' : 'rgba(153, 246, 228, 0.92)';
    ctx.lineWidth = Math.max(1.0, W * 0.0075);
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

/** Paints the orthographic 3D globe frame onto `ctx` (called only while transitioning or on resize). */
export function renderGeoGlobe(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: GeoGlobeState,
  showCanvasBeacon: boolean
): void {
  const W = width;
  const H = height;
  const cx = W / 2;
  const cy = H / 2;
  const baseR = Math.min(W, H) * 0.445;
  const R = baseR * state.curZoom;
  const basis = buildOrthographicBasis(state.curVec);

  ctx.clearRect(0, 0, W, H);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
  ctx.clip();

  const oceanGrad = ctx.createRadialGradient(
    cx - baseR * 0.28,
    cy - baseR * 0.28,
    baseR * 0.08,
    cx,
    cy,
    baseR
  );
  oceanGrad.addColorStop(0, '#093463');
  oceanGrad.addColorStop(0.62, '#051d3b');
  oceanGrad.addColorStop(1, '#020b1a');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, W, H);

  drawGraticule(ctx, basis, cx, cy, R, W);
  drawLandmasses(ctx, basis, cx, cy, R, W);

  if (state.arcFadeAlpha > 0.02 && state.rotateProgress > 0.02) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 140, 150, ${0.72 * state.arcFadeAlpha})`;
    ctx.lineWidth = Math.max(1.4, W * 0.011);
    ctx.setLineDash([W * 0.025, W * 0.02]);
    ctx.beginPath();
    let started = false;
    const arcSteps = 28;
    for (let i = 0; i <= arcSteps; i++) {
      const t = (i / arcSteps) * state.rotateProgress;
      const p = projectToCameraSpace(slerpVec3(state.fromVec, state.toVec, t), basis);
      if (p.vz >= 0) {
        const px = cx + R * p.vx;
        const py = cy - R * p.vy;
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      } else {
        started = false;
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  if (showCanvasBeacon) {
    const targetCam = projectToCameraSpace(state.toVec, basis);
    if (targetCam.vz >= 0) {
      const tx = cx + R * targetCam.vx;
      const ty = cy - R * targetCam.vy;
      ctx.fillStyle = '#ff4d5a';
      ctx.beginPath();
      ctx.arc(tx, ty, Math.max(3.2, W * 0.024), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff1f2';
      ctx.lineWidth = Math.max(1.1, W * 0.009);
      ctx.stroke();
    }
  }

  const rim = ctx.createRadialGradient(cx, cy, baseR * 0.76, cx, cy, baseR);
  rim.addColorStop(0, 'rgba(56, 232, 255, 0)');
  rim.addColorStop(1, 'rgba(56, 232, 255, 0.25)');
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(56, 232, 255, 0.45)';
  ctx.shadowBlur = Math.max(6, W * 0.05);
  ctx.strokeStyle = 'rgba(165, 232, 255, 0.74)';
  ctx.lineWidth = Math.max(1.5, W * 0.013);
  ctx.beginPath();
  ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
