import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { WILDLIFE_CATALOG as CONTENT_WILDLIFE } from '../ts/content.js';
import {
  createDiveTripState,
  createEpisodeTripState,
  createSimRuntime,
  getDiverPhaseStepIndex,
  seekDiverToStep,
  seekEpisodeToChapter,
  stepSimulation,
} from '../ts/simEngine.js';
import {
  formatEpisodeTimestamp,
  getEpisodeChapterStartSec,
  EPISODE_CATALOG,
} from '../ts/episodes.js';
import {
  ATLAS_CLUSTERS,
  EQUAL_EARTH_BOUNDS,
  FLAT_LAND_POLYGONS,
  classifyAtlasCluster,
  computeAtlasClusterLayout,
  computeAtlasPreviewCardPosition,
  projectEqualEarth,
  projectEqualEarthToScreen,
  regionalZoomForWidth,
  atlasMinClearancePx,
  atlasNarrowLabelWidth,
  atlasNarrowMarkerFootprint,
  atlasWideMarkerFootprint,
  atlasRegionZoom,
  findAtlasNarrowOverlaps,
  atlasBasinLabels,
  ATLAS_SPECIES_ALIASES,
  atlasBasinLabelVisible,
  atlasDrawnBasinLabels,
  countAtlasClusterMatches,
  createAtlasCarouselOrder,
  filterAtlasExpeditions,
  matchAtlasExpedition,
  resolveAtlasEscAction,
  type AtlasClusterId,
  type AtlasPinInput,
  type AtlasSearchableExpedition,
} from '../ts/atlasMap.js';
import {
  EARTH_RADIUS_KM,
  LAND_POLYGONS,
  NEUTRAL_HOME_LOCATION,
  PRECOMPUTED_LAND_POLYGONS,
  buildOrthographicBasis,
  clipPolygonFrontHemisphere,
  computeGreatCircleDistanceKm,
  createGeoGlobeState,
  flyGeoGlobeTo,
  formatGeoCoordinates,
  formatGeoScaleSummary,
  isGeoGlobeSettled,
  latLonToVec3,
  replayGeoGlobeFromHome,
  resetGeoGlobeToNeutralHome,
  slerpVec3,
  stepGeoGlobeTransition,
  toggleGeoGlobeZoom,
  vec3ToLatLon,
} from '../ts/geoMap.js';
import { DIVER_ORDER, DIVER_SPECS, getDiverSpec } from '../ts/divers.js';
import { getHuntCueId, getReturnCueId } from '../ts/narrator.js';

describe('Expedition Mini-Globe Cartography & Transition State Machine (ts/geoMap.ts)', () => {
  it('defines valid location coordinates and targetZoom across all divers and episodes', () => {
    const diverEntries = Object.values(DIVER_SPECS);
    const episodeEntries = Object.values(EPISODE_CATALOG);
    assert.equal(diverEntries.length, 8);
    assert.equal(episodeEntries.length, 24);

    for (const entry of [...diverEntries, ...episodeEntries]) {
      const loc = entry.location;
      assert.ok(loc.name.length > 0);
      assert.ok(loc.region.length > 0);
      assert.ok(loc.whyHere.length > 20, `Expected descriptive whyHere hook for ${entry.id}`);
      assert.ok(loc.lat >= -90 && loc.lat <= 90, `Invalid lat for ${entry.id}: ${loc.lat}`);
      assert.ok(loc.lon >= -180 && loc.lon <= 180, `Invalid lon for ${entry.id}: ${loc.lon}`);
      assert.ok(
        loc.targetZoom >= 2.4 && loc.targetZoom <= 3.2,
        `Expected targetZoom in [2.4, 3.2] for ${entry.id}, got ${loc.targetZoom}`
      );
    }
  });

  it('provides 33 closed offline landmass polygons with explicit ice tags and valid 3D clipping', () => {
    assert.equal(LAND_POLYGONS.length, 33);
    assert.equal(LAND_POLYGONS.filter((p) => p.ice).length, 2);

    for (let i = 0; i < LAND_POLYGONS.length; i++) {
      const pts = LAND_POLYGONS[i]!.points;
      assert.ok(pts.length >= 4, `Polygon ${i} has too few vertices`);
      assert.deepEqual(pts[0], pts[pts.length - 1], `Polygon ${i} must be closed`);
    }

    const viewpoints = [
      NEUTRAL_HOME_LOCATION,
      { lat: 89.5, lon: 0 },
      { lat: -89.5, lon: 0 },
      ...Object.values(DIVER_SPECS).map((d) => d.location),
      ...Object.values(EPISODE_CATALOG).map((e) => e.location),
    ];

    for (const vp of viewpoints) {
      const basis = buildOrthographicBasis(latLonToVec3(vp.lat, vp.lon));
      let visiblePolys = 0;
      for (const poly of PRECOMPUTED_LAND_POLYGONS) {
        const clipped = clipPolygonFrontHemisphere(poly.vecs, basis);
        if (!clipped) continue;
        visiblePolys += 1;
        for (const pt of clipped) {
          assert.ok(Number.isFinite(pt.vx) && Number.isFinite(pt.vy));
          assert.ok(Math.hypot(pt.vx, pt.vy) <= 1.001);
        }
      }
      assert.ok(visiblePolys > 0, `Expected visible polygons at (${vp.lat}, ${vp.lon})`);
    }
  });

  it('round-trips 3D sphere vectors, formats coordinates without double signs, and slerps unit vectors cleanly', () => {
    assert.equal(formatGeoCoordinates(-62.5, -61.0), '62.5°S, 61.0°W');
    assert.equal(formatGeoCoordinates(-77.6, 166.4), '77.6°S, 166.4°E');
    assert.equal(formatGeoCoordinates(73.5, -76.0), '73.5°N, 76.0°W');

    const mcmurdo = latLonToVec3(-77.6, 166.4);
    const roundTrip = vec3ToLatLon(mcmurdo);
    assert.ok(Math.abs(roundTrip.lat - -77.6) < 1e-9);
    assert.ok(Math.abs(roundTrip.lon - 166.4) < 1e-9);

    const peninsula = latLonToVec3(-64.6, -62.2);
    const polarMid = slerpVec3(mcmurdo, peninsula, 0.5);
    assert.ok(Math.abs(Math.hypot(...polarMid) - 1) < 1e-6);
    // Great-circle midpoint between Ross Sea (77.6°S) and Antarctic Peninsula (64.6°S) passes over high Antarctica
    assert.ok(vec3ToLatLon(polarMid).lat < -78, 'Expected polar great-circle path across Antarctica');

    const antiMid = slerpVec3(latLonToVec3(90, 0), latLonToVec3(-90, 0), 0.5);
    assert.ok(Math.abs(Math.hypot(...antiMid) - 1) < 1e-6);

    // Great-circle distance checks (identical = 0, quarter-earth ~10,007 km, antipodal ~20,015 km)
    assert.equal(computeGreatCircleDistanceKm(39, -98, 39, -98), 0);
    const quarterKm = computeGreatCircleDistanceKm(0, 0, 90, 0);
    assert.ok(Math.abs(quarterKm - (Math.PI * EARTH_RADIUS_KM) / 2) < 1e-6);
    const antiKm = computeGreatCircleDistanceKm(90, 0, -90, 0);
    assert.ok(Math.abs(antiKm - Math.PI * EARTH_RADIUS_KM) < 1e-6);

    // Scale summary selects South Pole (<= -50), North Pole (>= 50), or Equator (-50 < lat < 50)
    assert.ok(formatGeoScaleSummary(-77.6, 166.4).includes('South Pole'));
    assert.ok(formatGeoScaleSummary(73.5, -76.0).includes('North Pole'));
    assert.ok(formatGeoScaleSummary(9.9, 123.3).includes('Equator'));
    assert.ok(formatGeoScaleSummary(36.7, -122.2).includes('from N. America'));
  });

  it('executes launch fly-to, zero-CPU settle handoff, experience switch, calm replay, zoom toggle, and home reset', () => {
    const state = createGeoGlobeState();
    assert.equal(state.phase, 'idle');
    assert.equal(state.needsPaint, false);

    // 1. First launch starts from Neutral Home -> rotates -> zooms in -> settles to 0% idle CPU
    const started = flyGeoGlobeTo(state, 'diver:whale', DIVER_SPECS.whale.location);
    assert.equal(started, true);
    assert.equal(state.phase, 'rotate');
    assert.equal(state.needsPaint, true);

    let sawZoomIn = false;
    let finalStep = stepGeoGlobeTransition(state, 0.05);
    for (let i = 0; i < 120 && !finalStep.settled; i++) {
      if (state.phase === 'zoomIn') sawZoomIn = true;
      assert.equal(finalStep.shouldPaint, true);
      assert.equal(finalStep.showCanvasBeacon, true);
      finalStep = stepGeoGlobeTransition(state, 0.05);
    }

    assert.equal(sawZoomIn, true);
    assert.equal(finalStep.shouldPaint, true);
    assert.equal(finalStep.showCanvasBeacon, false, 'Final settle frame hides canvas beacon for CSS handoff');
    assert.equal(finalStep.settled, true);
    assert.equal(state.needsPaint, false);
    assert.equal(isGeoGlobeSettled(state), true);

    // Subsequent idle ticks perform zero painting
    const idleStep = stepGeoGlobeTransition(state, 0.05);
    assert.equal(idleStep.shouldPaint, false);

    // 2. Re-selecting same experience (Replay R / Trip #2+) stays calmly locked on
    assert.equal(flyGeoGlobeTo(state, 'diver:whale', DIVER_SPECS.whale.location), false);
    assert.equal(state.needsPaint, false);

    // 3. Explicit replay from Neutral Home restarts from 39°N, 98°W
    assert.equal(replayGeoGlobeFromHome(state), true);
    assert.equal(state.phase, 'rotate');
    assert.equal(state.needsPaint, true);
    while (!stepGeoGlobeTransition(state, 0.05).settled) {
      // advance to landed
    }

    // 4. Switching directly to another experience zooms out -> rotates -> zooms in
    assert.equal(flyGeoGlobeTo(state, 'episode:thresher_whip', EPISODE_CATALOG.thresher_whip.location), true);
    assert.equal(state.phase, 'zoomOut');
    let sawRotateAfterZoomOut = false;
    for (let i = 0; i < 120 && !isGeoGlobeSettled(state); i++) {
      stepGeoGlobeTransition(state, 0.05);
      if (state.phase === 'rotate') sawRotateAfterZoomOut = true;
    }
    assert.equal(sawRotateAfterZoomOut, true);
    assert.equal(state.needsPaint, false);

    // 5. Click toggle switches targetZoom <-> 1.0x and re-settles cleanly
    assert.equal(toggleGeoGlobeZoom(state), true);
    assert.equal(state.manualFullEarth, true);
    assert.equal(state.needsPaint, true);
    for (let i = 0; i < 80 && state.needsPaint; i++) {
      stepGeoGlobeTransition(state, 0.05);
    }
    assert.equal(state.curZoom, 1.0);
    assert.equal(state.needsPaint, false);

    // 6. Reduced motion snaps immediately to landed targetZoom
    assert.equal(
      flyGeoGlobeTo(state, 'diver:narwhal', DIVER_SPECS.narwhal.location, { reducedMotion: true }),
      true
    );
    assert.equal(state.phase, 'landed');
    assert.equal(state.curZoom, DIVER_SPECS.narwhal.location.targetZoom);
    const reducedStep = stepGeoGlobeTransition(state, 0.016, true);
    assert.equal(reducedStep.settled, true);
    assert.equal(reducedStep.showCanvasBeacon, false);
    assert.equal(state.needsPaint, false);

    // 7. Returning to Landing Home resets activeExperienceKey and anchors back at North America
    resetGeoGlobeToNeutralHome(state);
    assert.equal(state.activeExperienceKey, null);
    assert.equal(state.phase, 'idle');
    assert.equal(state.needsPaint, false);
    const homeCoords = vec3ToLatLon(state.curVec);
    assert.ok(Math.abs(homeCoords.lat - NEUTRAL_HOME_LOCATION.lat) < 1e-6);
    assert.ok(Math.abs(homeCoords.lon - NEUTRAL_HOME_LOCATION.lon) < 1e-6);
  });
});

describe('Living Ocean Expedition Atlas Cartography, Clustering & Auto-Spiderfy (ts/atlasMap.ts)', () => {
  const buildAllAtlasPins = (): AtlasPinInput[] => [
    ...DIVER_ORDER.map((id) => ({
      id: `diver:${id}`,
      kind: 'diver' as const,
      lat: DIVER_SPECS[id].location.lat,
      lon: DIVER_SPECS[id].location.lon,
      label: DIVER_SPECS[id].shortLabel,
    })),
    ...Object.values(EPISODE_CATALOG).map((ep) => ({
      id: `episode:${ep.id}`,
      kind: 'episode' as const,
      lat: ep.location.lat,
      lon: ep.location.lon,
      label: ep.shortTitle,
    })),
  ];

  it('projects Equal Earth coordinates monotonically, symmetrically, and within finite bounds', () => {
    const eq0 = projectEqualEarth(0, 0);
    assert.ok(Math.abs(eq0.x) < 1e-9 && Math.abs(eq0.y) < 1e-9);

    const north = projectEqualEarth(60, 0);
    const south = projectEqualEarth(-60, 0);
    assert.ok(north.y < 0 && south.y > 0, 'North should map to negative canvas y and South to positive y');
    assert.ok(Math.abs(north.y + south.y) < 1e-9, 'Equal Earth latitude projection must be symmetric');

    const west = projectEqualEarth(30, -90);
    const east = projectEqualEarth(30, 90);
    assert.ok(west.x < 0 && east.x > 0);
    assert.ok(Math.abs(west.x + east.x) < 1e-9, 'Equal Earth longitude projection must be symmetric');

    // Monotonicity across longitudes and latitudes
    for (let lon = -180; lon < 180; lon += 30) {
      assert.ok(projectEqualEarth(0, lon + 30).x > projectEqualEarth(0, lon).x);
    }
    for (let lat = -90; lat < 90; lat += 15) {
      assert.ok(projectEqualEarth(lat + 15, 0).y < projectEqualEarth(lat, 0).y);
    }

    // All projected coordinates stay within EQUAL_EARTH_BOUNDS
    for (let lat = -90; lat <= 90; lat += 30) {
      for (let lon = -180; lon <= 180; lon += 45) {
        const pt = projectEqualEarth(lat, lon);
        assert.ok(Math.abs(pt.x) <= EQUAL_EARTH_BOUNDS.maxX + 1e-6);
        assert.ok(Math.abs(pt.y) <= EQUAL_EARTH_BOUNDS.maxY + 1e-6);
      }
    }

    const screen = projectEqualEarthToScreen(0, 0, {
      width: 1000,
      height: 500,
      centerLat: 0,
      centerLon: 0,
      zoom: 1,
    });
    assert.ok(Math.abs(screen.x - 500) < 1e-6 && Math.abs(screen.y - 250) < 1e-6);
  });

  it('splits antimeridian-crossing Antarctica cleanly in FLAT_LAND_POLYGONS with zero cross-map chords', () => {
    assert.equal(FLAT_LAND_POLYGONS.length, LAND_POLYGONS.length);
    for (const poly of FLAT_LAND_POLYGONS) {
      assert.ok(poly.points.length >= 4);
      const first = poly.points[0]!;
      const last = poly.points[poly.points.length - 1]!;
      assert.deepEqual(first, last, 'Flat landmass polygon must remain closed');
      for (let i = 0; i < poly.points.length - 1; i++) {
        const dLon = Math.abs(poly.points[i + 1]![0] - poly.points[i]![0]);
        assert.ok(
          dLon <= 180,
          `Adjacent flat polygon vertices must never jump > 180° (got ${dLon}°)`
        );
      }
    }
  });

  it('maintains 100% cluster membership parity across all divers and episodes', () => {
    const allPins = buildAllAtlasPins();
    assert.equal(allPins.length, 32);

    const world = computeAtlasClusterLayout(
      allPins,
      { width: 1080, height: 520, centerLat: 0, centerLon: 0, zoom: 1 },
      null
    );
    assert.equal(world.mode, 'world');
    assert.equal(
      world.pins.length,
      13,
      'World view should have 13 standalone markers (narwhal, leatherback, beaked_whale, bluefin_tuna, thresher, Galápagos iguana, Wild Coast Cape Gannet, Spencer Gulf Cuttlefish, Great Barrier Reef Mantis Shrimp, Hanifaru Bay Reef Manta Ray, Sicily Marbled Electric Ray, Oahu Scalloped Hammerhead, Orpheus Island Coral Spawning)'
    );
    assert.equal(world.clusters.length, 4, 'World view should have 2 Antarctic clusters + the Pacific Coast of North America + the Gulf & Florida');

    const pen = world.clusters.find((c) => c.id === 'peninsula_scotia');
    const ross = world.clusters.find((c) => c.id === 'ross_sea');
    const cal = world.clusters.find((c) => c.id === 'california_current');
    const gulf = world.clusters.find((c) => c.id === 'gulf_florida');
    assert.ok(pen && ross && cal && gulf);
    assert.deepEqual([...gulf.memberIds].sort(), [
      'episode:brine_pool',
      'episode:dolphin_mud_ring',
      'episode:sailfish_invisible_sword',
      'episode:swordfish_bullet_time',
    ]);
    assert.equal(pen.memberIds.length, 7);
    assert.equal(ross.memberIds.length, 3);
    assert.deepEqual([...cal.memberIds].sort(), [
      'episode:barreleye_thief',
      'episode:blue_whale_gulp',
      'episode:humboldt_squid_double_life',
      'episode:larvacean_mucus_palace',
      'episode:octopus_long_watch',
    ]);

    const accounted = new Set<string>([
      ...world.pins.map((p) => p.id),
      ...pen.memberIds,
      ...ross.memberIds,
      ...cal.memberIds,
      ...gulf.memberIds,
    ]);
    assert.equal(accounted.size, allPins.length);
    for (const pin of allPins) {
      assert.ok(accounted.has(pin.id), `Missing ${pin.id} from World Atlas layout`);
    }

    assert.equal(classifyAtlasCluster(DIVER_SPECS.narwhal.location.lat, DIVER_SPECS.narwhal.location.lon), null);
    assert.equal(classifyAtlasCluster(DIVER_SPECS.weddell.location.lat, DIVER_SPECS.weddell.location.lon), 'ross_sea');
    assert.equal(classifyAtlasCluster(DIVER_SPECS.whale.location.lat, DIVER_SPECS.whale.location.lon), 'peninsula_scotia');
  });

  it('groups the whole Pacific coast of North America into one cluster, without Hawaii or the Galápagos', () => {
    const at = (id: keyof typeof EPISODE_CATALOG) => classifyAtlasCluster(EPISODE_CATALOG[id].location.lat, EPISODE_CATALOG[id].location.lon);
    assert.equal(at('octopus_long_watch'), 'california_current', 'Puget Sound (Salish Sea)');
    assert.equal(at('barreleye_thief'), 'california_current', 'Monterey Canyon');
    assert.equal(at('blue_whale_gulp'), 'california_current', 'Santa Barbara Channel');
    assert.equal(at('humboldt_squid_double_life'), 'california_current', 'Gulf of California');
    assert.equal(at('hammerhead_breath_hold'), null, 'Hawaii stays standalone');
    assert.equal(at('iguana_cold_dive'), null, 'Galápagos stays standalone');
    assert.equal(at('brine_pool'), 'gulf_florida', 'Gulf of Mexico unchanged');
    assert.equal(classifyAtlasCluster(DIVER_SPECS.leatherback.location.lat, DIVER_SPECS.leatherback.location.lon), null);
    assert.equal(classifyAtlasCluster(DIVER_SPECS.beaked_whale.location.lat, DIVER_SPECS.beaked_whale.location.lon), null);
    // Labels never call Puget Sound or the Gulf of California "California Current"; the id stays for deep links.
    const def = ATLAS_CLUSTERS.california_current;
    assert.equal(def.title, 'Pacific Coast of North America');
    assert.equal(def.shortLabel, 'Pacific Coast');
    assert.doesNotMatch(`${def.title} ${def.shortLabel} ${def.subtitle}`, /California Current/);
  });

  it('never hides a standalone pin or cluster orb under another marker at desktop, mid, and phone widths (world view)', () => {
    const allPins = buildAllAtlasPins();
    const PIN_R = 22; // 44 px pin disc (styles.css .atlas-pin-disc)
    const ORB_R = 32; // 64 px desktop cluster orb (styles.css .atlas-cluster-orb)

    // Desktop (>= 700 px): 4 regional clusters + 10 standalone pins
    {
      const width = 1180;
      const height = 560;
      const world = computeAtlasClusterLayout(allPins, { width, height, centerLat: 0, centerLon: 0, zoom: 1 }, null);
      for (const pin of world.pins) {
        for (const orb of world.clusters) {
          const d = Math.hypot(pin.x - orb.x, pin.y - orb.y);
          assert.ok(d >= PIN_R + ORB_R, `${width}x${height}: ${pin.id} is ${d.toFixed(0)} px from the ${orb.id} orb (needs ${PIN_R + ORB_R})`);
        }
      }
      for (let i = 0; i < world.clusters.length; i++) {
        for (let j = i + 1; j < world.clusters.length; j++) {
          const a = world.clusters[i]!;
          const b = world.clusters[j]!;
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          assert.ok(d >= 2 * ORB_R, `${width}x${height}: ${a.id} and ${b.id} orbs are ${d.toFixed(0)} px apart`);
        }
      }
      for (let i = 0; i < world.pins.length; i++) {
        for (let j = i + 1; j < world.pins.length; j++) {
          const a = world.pins[i]!;
          const b = world.pins[j]!;
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          assert.ok(d >= 2 * PIN_R, `${width}x${height}: ${a.id} and ${b.id} pins are ${d.toFixed(0)} px apart`);
        }
      }
    }

    // Narrow (< 700 px) World View: 5 macro-regions (orb, badge and name-tag clearance is checked in the next test)
    for (const [width, height] of [[639, 412], [330, 300], [278, 300]] as const) {
      const world = computeAtlasClusterLayout(allPins, { width, height, centerLat: 0, centerLon: 0, zoom: 1 }, null);
      assert.equal(world.pins.length, 0, `${width}x${height} world view should have 0 loose pins`);
      assert.equal(world.clusters.length, 5, `${width}x${height} world view should have 5 macro-region orbs`);
      const totalMembers = world.clusters.reduce((sum, c) => sum + c.memberIds.length, 0);
      assert.equal(totalMembers, allPins.length, `${width}x${height}: all ${allPins.length} pins accounted for`);
    }
  });

  it('keeps every marker box clear of every other on wide World Views, near its real place (atlas-marker-badge-overlap)', () => {
    const allPins = buildAllAtlasPins();
    // Real map sizes, from a 768 px tablet and landscape phones (773×360, 854×360) up to a full desktop map
    const sizes = [[703, 454], [751, 372], [773, 360], [854, 360], [938, 464], [1083, 536], [1162, 507], [1162, 528], [1162, 575]] as const;
    for (const [width, height] of sizes) {
      const world = computeAtlasClusterLayout(allPins, { width, height, centerLat: 0, centerLon: 0, zoom: 1 }, null, atlasMinClearancePx(width));
      const boxes = [
        ...world.pins.map((p) => ({ id: p.id, x: p.x, y: p.y, fp: atlasWideMarkerFootprint('pin', p.label ?? '') })),
        ...world.clusters.map((c) => ({ id: c.id as string, x: c.x, y: c.y, fp: atlasWideMarkerFootprint('orb', c.def.shortLabel) })),
      ];
      const overlaps: string[] = [];
      boxes.forEach((a, i) => {
        assert.ok(
          a.x + a.fp.left >= 0 && a.x + a.fp.right <= width && a.y + a.fp.top >= 0 && a.y + a.fp.bottom <= height,
          `${width}x${height}: ${a.id} leaves the map`
        );
        for (const b of boxes.slice(i + 1)) {
          const ox = Math.min(a.x + a.fp.right, b.x + b.fp.right) - Math.max(a.x + a.fp.left, b.x + b.fp.left);
          const oy = Math.min(a.y + a.fp.bottom, b.y + b.fp.bottom) - Math.max(a.y + a.fp.top, b.y + b.fp.top);
          if (ox > 0 && oy > 0) overlaps.push(`${a.id} ↔ ${b.id}`);
        }
      });
      assert.deepEqual(overlaps, [], `${width}x${height} World View`);
      for (const p of world.pins) {
        const moved = Math.hypot(p.x - p.anchorX, p.y - p.anchorY);
        assert.ok(moved <= 140, `${width}x${height}: ${p.id} sits ${moved.toFixed(0)} px from its real place`);
        assert.equal(p.spiderfied, moved > 24, `${width}x${height}: ${p.id} moved ${moved.toFixed(0)} px, so its dotted line should ${moved > 24 ? '' : 'not '}show`);
      }
    }
  });

  it('moves wide World View markers with the map while it zooms back out of a region, without hops (atlas-marker-badge-overlap)', () => {
    const allPins = buildAllAtlasPins();
    const [width, height] = [1162, 528];
    const offsets = (centerLat: number, centerLon: number, zoom: number): Map<string, readonly [number, number]> => {
      const view = { width, height, centerLat, centerLon, zoom };
      const world = computeAtlasClusterLayout(allPins, view, null, atlasMinClearancePx(width));
      return new Map([
        ...world.pins.map((p) => [p.id, [p.x - p.anchorX, p.y - p.anchorY]] as const),
        ...world.clusters.map((c) => {
          const real = projectEqualEarthToScreen(c.def.centerLat, c.def.centerLon, view);
          return [c.id as string, [c.x - real.x, c.y - real.y]] as const;
        }),
      ]);
    };
    const atRest = offsets(0, 0, 1);
    for (const cid of ['peninsula_scotia', 'ross_sea', 'california_current', 'gulf_florida'] as const) {
      const def = ATLAS_CLUSTERS[cid];
      for (let step = 0; step <= 10; step++) {
        const k = 1 - step / 10;
        for (const [id, [dx, dy]] of offsets(def.zoomLat * k, def.zoomLon * k, 1 + (def.targetZoom - 1) * k)) {
          const [rx, ry] = atRest.get(id)!;
          assert.ok(Math.hypot(dx - rx, dy - ry) < 0.01, `leaving ${cid}, step ${step}: ${id} is ${dx.toFixed(0)},${dy.toFixed(0)} px off its real place, ${rx.toFixed(0)},${ry.toFixed(0)} at rest`);
        }
      }
    }
  });

  it('keeps every marker box (disc/orb, count badge, name tag) 4 px clear of every other on narrow maps, World View and all regions', () => {
    const allPins = buildAllAtlasPins();
    // Real map sizes: 320 px phone → 278 × 300, 375 px phone → 330 × 300, 700 px window → 639 × 412 (296 × 300 kept as a margin case)
    const sizes = [[278, 300], [296, 300], [330, 300], [639, 412]] as const;
    const regions: readonly AtlasClusterId[] = [
      'americas_hawaii',
      'euro_africa',
      'indo_pacific',
      'peninsula_scotia',
      'ross_sea',
      'california_current',
      'gulf_florida',
    ];
    for (const [width, height] of sizes) {
      const world = computeAtlasClusterLayout(allPins, { width, height, centerLat: 0, centerLon: 0, zoom: 1 }, null, atlasMinClearancePx(width));
      assert.deepEqual(findAtlasNarrowOverlaps(world), [], `${width}x${height} World View`);

      for (const clusterId of regions) {
        const def = ATLAS_CLUSTERS[clusterId];
        const zoom = regionalZoomForWidth(def, width);
        // The 0.85× zoom-out safety net must never be needed at real phone and window sizes
        assert.equal(atlasRegionZoom(def, allPins, width, height), zoom, `${width}x${height} ${clusterId} needed the zoom-out fallback`);
        const view = { width, height, centerLat: def.zoomLat, centerLon: def.zoomLon, zoom };
        const layout = computeAtlasClusterLayout(allPins, view, clusterId, atlasMinClearancePx(width));
        assert.deepEqual(findAtlasNarrowOverlaps(layout), [], `${width}x${height} ${clusterId}`);
        // Faint basin names give way to markers inside narrow regions (the solver steers pins round them first),
        // but every region that has names on screen keeps at least one of them
        const onMap = atlasBasinLabels(clusterId).filter((l) =>
          atlasBasinLabelVisible(projectEqualEarthToScreen(l.lat, l.lon, view), width, height)
        );
        if (onMap.length > 0) {
          assert.ok(atlasDrawnBasinLabels(layout, view).length >= 1, `${width}x${height} ${clusterId}: every basin name dropped`);
        }

        // No pin lost: every member of the region is shown, as a pin or inside a sub-region orb
        const expected =
          clusterId === 'california_current' || clusterId === 'gulf_florida'
            ? allPins.filter((p) => classifyAtlasCluster(p.lat, p.lon) === clusterId).length
            : world.clusters.find((c) => c.id === clusterId)!.memberIds.length;
        const shown = layout.pins.length + layout.clusters.reduce((sum, c) => sum + c.memberIds.length, 0);
        assert.equal(shown, expected, `${width}x${height} ${clusterId}: ${shown} of ${expected} pins shown`);

        // Every whole marker box stays inside the map
        for (const p of layout.pins) {
          const fp = atlasNarrowMarkerFootprint('pin', allPins.find((q) => q.id === p.id)!.label ?? '');
          assert.ok(
            p.x + fp.left >= 0 && p.x + fp.right <= width && p.y + fp.top >= 0 && p.y + fp.bottom <= height,
            `${width}x${height} ${clusterId}: ${p.id} box leaves the map (${p.x.toFixed(0)}, ${p.y.toFixed(0)})`
          );
        }
        for (const c of layout.clusters) {
          const fp = atlasNarrowMarkerFootprint('orb', c.def.narrowLabel ?? c.def.shortLabel);
          assert.ok(
            c.x + fp.left >= 0 && c.x + fp.right <= width && c.y + fp.top >= 0 && c.y + fp.bottom <= height,
            `${width}x${height} ${clusterId}: ${c.id} orb box leaves the map`
          );
        }
      }
    }
  });

  it('zooms a crowded narrow region out once (0.85×) and leaves wide maps and roomy regions alone', () => {
    const def = ATLAS_CLUSTERS.euro_africa;
    // 14 pins piled on one Mediterranean spot cannot all fit a 278 × 300 map at the normal zoom
    const crowded: AtlasPinInput[] = Array.from({ length: 14 }, (_, i) => ({
      id: `episode:crowd_${i}`,
      kind: 'episode' as const,
      lat: 37.5,
      lon: 15.1,
      label: `Crowded Pin ${i}`,
    }));
    const base = regionalZoomForWidth(def, 278);
    const crowdedLayout = computeAtlasClusterLayout(
      crowded,
      { width: 278, height: 300, centerLat: def.zoomLat, centerLon: def.zoomLon, zoom: base },
      'euro_africa',
      atlasMinClearancePx(278)
    );
    assert.ok(findAtlasNarrowOverlaps(crowdedLayout).length > 0, 'the fixture really is too crowded at the normal zoom');
    assert.equal(atlasRegionZoom(def, crowded, 278, 300), base * 0.85);
    // Same crowd on a wide map: the desktop zoom is never changed
    assert.equal(atlasRegionZoom(def, crowded, 1162, 480), regionalZoomForWidth(def, 1162));
    // Unmeasured map (0 × 0, before first layout): plain zoom, no layout attempted
    assert.equal(atlasRegionZoom(def, crowded, 0, 0), regionalZoomForWidth(def, 0));
    // The real 2 Euro-Africa pins fit: no fallback
    assert.equal(atlasRegionZoom(def, buildAllAtlasPins(), 278, 300), base);
  });

  it('keeps every ocean name on the narrow World View and hides names only inside regions', () => {
    const allPins = buildAllAtlasPins();
    for (const [width, height] of [[278, 300], [330, 300], [639, 412]] as const) {
      const view = { width, height, centerLat: 0, centerLon: 0, zoom: 1 };
      const world = computeAtlasClusterLayout(allPins, view, null, atlasMinClearancePx(width));
      const onMap = atlasBasinLabels(null).filter((l) =>
        atlasBasinLabelVisible(projectEqualEarthToScreen(l.lat, l.lon, view), width, height)
      );
      assert.deepEqual(
        atlasDrawnBasinLabels(world, view).map((l) => l.text),
        onMap.map((l) => l.text),
        `${width}x${height}: World View draws every ocean name it has room for`
      );
    }
    // Inside a narrow region, a name a marker covers gives way (Scotia Sea at a 375 px phone keeps SCOTIA SEA)
    const def = ATLAS_CLUSTERS.peninsula_scotia;
    const view = { width: 330, height: 300, centerLat: def.zoomLat, centerLon: def.zoomLon, zoom: regionalZoomForWidth(def, 330) };
    const scotia = computeAtlasClusterLayout(allPins, view, 'peninsula_scotia', atlasMinClearancePx(330));
    const drawn = atlasDrawnBasinLabels(scotia, view).map((l) => l.text);
    assert.ok(drawn.includes('SCOTIA SEA'), `Scotia Sea keeps its own name (drew ${drawn.join(', ')})`);
  });

  it('sizes narrow marker footprints at or above the measured live sizes', () => {
    // Measured in the live app at 0.62rem (2026-12-04): every pin and orb name-tag width in px
    const measured: readonly (readonly [string, number])[] = [
      ['Hammerhead', 75],
      ['Wave Wash', 65.1],
      ['Whale', 41.5],
      ['Narwhal', 51.3],
      ['Cape Gannet', 72.1],
      ['Octopus Mother', 85.6],
      ['Leatherback', 70.1],
      ['Reef Manta', 64.9],
      ['Humboldt Squid', 84.6],
      ['Weddell', 49.1],
      ['Black Smokers', 78.5],
      ['Thresher', 53.5],
      ['Penguin', 48.5],
      ['Blue Whale', 63.1],
      ['Marine Iguana', 77.7],
      ['Mantis Shrimp', 77.8],
      ['Elephant', 53.1],
      ['Swordfish', 57.6],
      ['Bubble Net', 62],
      ['Americas & HI', 75.7],
      ['Euro-Africa', 66.2],
      ['Ross Sea', 51.9],
      ['Barreleye', 56.4],
      ['Whale Fall', 60.2],
      ['Scotia Sea', 59.5],
      ['Indo-Pacific', 67.6],
      ['Vertical Migration', 94.3],
      ['Brine Pool', 58.2],
      ['Pacific Coast', 71.4],
      ['Gulf & FL', 53.7],
      ['Giant Cuttlefish', 83.3],
      ['Electric Ray', 65.9],
      ['Antarctic Brinicle', 91.2],
      ['Sailfish', 45.4],
    ];
    for (const [label, px] of measured) {
      assert.ok(atlasNarrowLabelWidth(label) >= px, `${label}: estimate ${atlasNarrowLabelWidth(label)} < measured ${px}`);
      assert.ok(atlasNarrowLabelWidth(label) <= px + 12, `${label}: estimate ${atlasNarrowLabelWidth(label)} far wider than measured ${px}`);
    }
    // Pin: 36 px disc + 6.7 px gap + 17 px tag; orb: 44 px orb, badge 3 px up / 4 px right, 5 px gap + 17 px tag
    const pin = atlasNarrowMarkerFootprint('pin', '');
    assert.ok(pin.top <= -18 && pin.bottom >= 18 + 6.7 + 17 && pin.left <= -18 && pin.right >= 18);
    const orb = atlasNarrowMarkerFootprint('orb', '');
    assert.ok(orb.top <= -25 && orb.bottom >= 22 + 5 + 17 && orb.left <= -22 && orb.right >= 26);
  });

  it('wide marker boxes cover the real circles, badges and measured name tags (atlas-marker-badge-overlap)', () => {
    // Tag widths in CSS px, read from the live World View at 1280×800 on 2026-12-22
    const pins = {
      Narwhal: 61, Leatherback: 82, 'Beaked Whale': 90, 'Bluefin Tuna': 78, Thresher: 62, 'Marine Iguana': 91, 'Cape Gannet': 84,
      'Giant Cuttlefish': 96, 'Mantis Shrimp': 91, 'Reef Manta': 76, 'Electric Ray': 78, Hammerhead: 88, 'Coral Spawning': 99,
    };
    const orbs = { 'Antarctic Peninsula & Scotia': 173, 'Ross Sea & McMurdo': 130, 'Pacific Coast': 91, 'Gulf & Florida': 94 };
    for (const [kind, tags] of [['pin', pins], ['orb', orbs]] as const) {
      for (const [label, px] of Object.entries(tags)) {
        const fp = atlasWideMarkerFootprint(kind, label);
        const w = fp.right - fp.left;
        assert.ok(w >= px && w <= px + 16, `${label}: box is ${w.toFixed(0)} px wide, tag measured ${px}`);
      }
    }
    // Heights from styles/07-atlas.css, centred on the button: 44 + 4 + 20 px pin; 64 + 5 + 23 px orb with its badge 4 px higher
    const pin = atlasWideMarkerFootprint('pin', 'Narwhal');
    const orb = atlasWideMarkerFootprint('orb', 'Gulf & Florida');
    assert.ok(pin.top <= -34 && pin.bottom >= 34 && pin.left <= -22 && pin.right >= 22);
    assert.ok(orb.top <= -50 && orb.bottom >= 46 && orb.left <= -32 && orb.right >= 36);
  });

  it('keeps the desktop (>= 700 px) Atlas layouts exactly as recorded', () => {
    // Snapshot taken from the 20261204 build (77ec0cc) before `atlas-narrow-zoom-label-clearance`, 0.1 px rounding
    const expected: Readonly<Record<string, string>> = {
      // World View re-snapshotted 2026-12-22: whole-box spacing (`atlas-marker-badge-overlap`); the regions are unchanged
      world: 'diver:narwhal@530.8,40 diver:leatherback@419.2,45.7 diver:beaked_whale@446,117.7 diver:bluefin_tuna@876.5,108.1 episode:thresher_whip@862.7,180.1 episode:iguana_cold_dive@370.6,289.7 episode:gannet_plunge_dive@644.2,335.3 episode:cuttlefish_hypnosis@928.5,396.1 episode:mantis_shrimp_strike@912.6,252.1 episode:manta_ricochet@749,224 episode:electric_ray_battery@612.5,128.2 episode:hammerhead_breath_hold@214.1,174.5 episode:coral_spawning@909.7,324.1 peninsula_scotia@497.5,406.8 ross_sea@801.6,428 california_current@314,98.9 gulf_florida@373.2,205.7',
      peninsula_scotia: 'diver:whale@497.9,199.2 diver:seal@688,149 episode:hydrothermal@754.4,234.9 episode:whalefall@638.6,219.8 episode:dvm@478,333 episode:bubble_net@549.5,270.9 episode:orca_wave_wash@423.3,259.7',
      ross_sea: 'diver:weddell@644.4,268.4 diver:penguin@584,198.2 episode:brinicle@525.2,267.6',
      // Re-snapshotted for Ep 10 (5th pin; cluster zoom 4.0 → 4.8); every other layout is unchanged
      california_current: 'episode:barreleye_thief@536.5,214.8 episode:blue_whale_gulp@596.3,285.5 episode:octopus_long_watch@616.3,113.1 episode:humboldt_squid_double_life@580.9,378.4 episode:larvacean_mucus_palace@477.1,285.2',
      gulf_florida: 'episode:brine_pool@497,222.5 episode:swordfish_bullet_time@677.9,294.8 episode:sailfish_invisible_sword@551.8,313.8 episode:dolphin_mud_ring@616.5,227.7',
      americas_hawaii: 'diver:narwhal@807,59.1 diver:leatherback@798.3,178.7 diver:beaked_whale@719.6,236.9 episode:iguana_cold_dive@595.9,420 episode:hammerhead_breath_hold@286.4,332.7 california_current@457.5,216 gulf_florida@648,298.9',
      euro_africa: 'episode:gannet_plunge_dive@611.4,420 episode:electric_ray_battery@535.2,48',
      // Indo-Pacific re-snapshotted 2026-12-29: wide-map clamp re-runs spacing (`atlas-indo-pacific-pin-overlap`)
      indo_pacific: 'diver:bluefin_tuna@697.6,48 episode:thresher_whip@611,101 episode:cuttlefish_hypnosis@663.5,417.7 episode:mantis_shrimp_strike@803.8,339.3 episode:manta_ricochet@340.7,118 episode:coral_spawning@720.8,274.7',
    };
    const allPins = buildAllAtlasPins();
    const W = 1162;
    const H = 480;
    const r = (n: number): number => Math.round(n * 10) / 10;
    for (const cid of [null, ...(Object.keys(ATLAS_CLUSTERS) as AtlasClusterId[])]) {
      const def = cid ? ATLAS_CLUSTERS[cid] : null;
      const view = def
        ? { width: W, height: H, centerLat: def.zoomLat, centerLon: def.zoomLon, zoom: atlasRegionZoom(def, allPins, W, H) }
        : { width: W, height: H, centerLat: 0, centerLon: 0, zoom: 1 };
      const layout = computeAtlasClusterLayout(allPins, view, cid, atlasMinClearancePx(W));
      const got = [...layout.pins.map((p) => `${p.id}@${r(p.x)},${r(p.y)}`), ...layout.clusters.map((c) => `${c.id}@${r(c.x)},${r(c.y)}`)].join(' ');
      assert.equal(got, expected[cid ?? 'world'], `desktop ${cid ?? 'world'} layout changed`);
    }
  });

  it('keeps all 5 Pacific Coast pins on the map, in true north-to-south order, at every map width', () => {
    const def = ATLAS_CLUSTERS.california_current;
    const allPins = buildAllAtlasPins();
    const north = ['episode:octopus_long_watch', 'episode:barreleye_thief', 'episode:humboldt_squid_double_life'];
    for (const [width, height] of [[1180, 560], [710, 430], [646, 415], [560, 360], [480, 330], [345, 300], [330, 290]] as const) {
      const zoom = regionalZoomForWidth(def, width);
      const layout = computeAtlasClusterLayout(allPins, { width, height, centerLat: def.zoomLat, centerLon: def.zoomLon, zoom }, 'california_current', 54);
      assert.equal(layout.pins.length, 5);
      for (const p of layout.pins) {
        assert.ok(p.x > 30 && p.x < width - 30 && p.y > 30 && p.y < height - 30, `${p.id} inside the ${width}x${height} regional view (${p.x.toFixed(0)}, ${p.y.toFixed(0)})`);
      }
      // Placed (spiderfied) pins keep the coast's real order: Puget Sound above Monterey above the Gulf of California
      const y = (id: string) => layout.pins.find((p) => p.id === id)!.y;
      assert.ok(y(north[0]!) < y(north[1]!) && y(north[1]!) < y(north[2]!), `${width}x${height}: octopus, barreleye, Humboldt stay north → south`);
      // Puget Sound and the Gulf of California are never pulled off their real spot (only the Monterey and Santa Barbara pins fan out)
      for (const id of ['episode:octopus_long_watch', 'episode:humboldt_squid_double_life']) {
        const p = layout.pins.find((q) => q.id === id)!;
        assert.ok(Math.hypot(p.x - p.anchorX, p.y - p.anchorY) <= 30, `${width}x${height}: ${id} moved ${Math.hypot(p.x - p.anchorX, p.y - p.anchorY).toFixed(0)} px`);
      }
    }
    assert.equal(regionalZoomForWidth(def, 1180), def.targetZoom);
    assert.equal(regionalZoomForWidth(def, 200), def.targetZoom * 2, 'capped at 2×');
    assert.equal(regionalZoomForWidth(ATLAS_CLUSTERS.ross_sea, 345), ATLAS_CLUSTERS.ross_sea.targetZoom, 'other clusters unchanged');
  });

  it('shows the Pacific Coast ocean and country labels on the map and clear of every pin at every map width', () => {
    // A placed pin is a 44 px disc + label pill centred on its point (styles.css .atlas-pin): about 110 × 66 px
    const atlasLabelHitsPin = (text: string, x: number, y: number, fontPx: number, pins: readonly { x: number; y: number }[]): boolean => {
      const halfW = (text.length * fontPx * 0.62) / 2 + 4;
      const halfH = fontPx / 2 + 3;
      return pins.some((p) => Math.abs(p.x - x) < halfW + 55 && Math.abs(p.y - y) < halfH + 33);
    };
    const def = ATLAS_CLUSTERS.california_current;
    const allPins = buildAllAtlasPins();
    const labels = [
      { text: 'PACIFIC OCEAN', lat: 28.5, lon: -128.5 },
      { text: 'UNITED STATES', lat: 40.5, lon: -111.5 },
      { text: 'MEXICO', lat: 25.5, lon: -100.5 },
    ];
    for (const [width, height] of [[1180, 560], [1162, 480], [710, 430], [646, 415], [345, 300], [330, 290]] as const) {
      const view = { width, height, centerLat: def.zoomLat, centerLon: def.zoomLon, zoom: regionalZoomForWidth(def, width) };
      const layout = computeAtlasClusterLayout(allPins, view, 'california_current', atlasMinClearancePx(width));
      const fontPx = Math.max(10, Math.min(12, width * 0.011));
      if (width < 700) {
        // Narrow maps use the smaller measured narrow markers: all 3 names are still drawn, so none sits under a pin
        assert.deepEqual(
          atlasDrawnBasinLabels(layout, view).map((l) => l.text),
          labels.map((l) => l.text),
          `${width}x${height}: every Pacific Coast name drawn clear of the pins`
        );
      }
      for (const l of labels) {
        const pt = projectEqualEarthToScreen(l.lat, l.lon, view);
        if (width >= 700) {
          assert.equal(atlasLabelHitsPin(l.text, pt.x, pt.y, fontPx, layout.pins), false, `${width}x${height}: ${l.text} clear of pins`);
        }
        assert.ok(pt.x > 40 && pt.x < width - 40 && pt.y > 24 && pt.y < height - 24, `${width}x${height}: ${l.text} on the map`);
      }
    }
    // The helper itself flags a label sitting on a pin
    assert.equal(atlasLabelHitsPin('CALIFORNIA', 100, 100, 12, [{ x: 110, y: 120 }]), true);
  });

  it('auto-spiderfies co-located regional pins with deterministic >= 48 px clearance', () => {
    const allPins = buildAllAtlasPins();

    for (const clusterId of ['peninsula_scotia', 'ross_sea', 'california_current', 'gulf_florida'] as const) {
      const def = ATLAS_CLUSTERS[clusterId];
      const layout = computeAtlasClusterLayout(
        allPins,
        {
          width: 1080,
          height: 520,
          centerLat: def.zoomLat,
          centerLon: def.zoomLon,
          zoom: def.targetZoom,
        },
        clusterId,
        52
      );
      assert.equal(layout.mode, 'cluster');
      assert.equal(layout.clusters.length, 0);
      assert.equal(layout.pins.length, clusterId === 'peninsula_scotia' ? 7 : clusterId === 'california_current' ? 5 : clusterId === 'gulf_florida' ? 4 : 3);

      for (let i = 0; i < layout.pins.length; i++) {
        for (let j = i + 1; j < layout.pins.length; j++) {
          const a = layout.pins[i]!;
          const b = layout.pins[j]!;
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          assert.ok(
            dist >= 48,
            `Expected >= 48 px clearance in ${clusterId} between ${a.id} and ${b.id}, got ${dist.toFixed(1)} px`
          );
        }
      }

      if (clusterId === 'ross_sea') {
        const weddell = layout.pins.find((p) => p.id === 'diver:weddell');
        const brinicle = layout.pins.find((p) => p.id === 'episode:brinicle');
        assert.ok(weddell && brinicle);
        assert.equal(weddell.spiderfied, true, 'Weddell Seal at McMurdo must spiderfy away from Brinicle');
        assert.equal(brinicle.spiderfied, true, 'Antarctic Brinicle at McMurdo must spiderfy away from Weddell Seal');
      }
    }
  });

  it('positions preview cards clear of every hovered pin/cluster and sibling pins in World View, all zoomed clusters, and narrow viewports', () => {
    const allPins = buildAllAtlasPins();
    const wrapW = 1080;
    const wrapH = 520;
    const cardW = 320;
    const cardH = 190;
    const margin = 12;
    const gap = 16;

    const overlapsRect = (
      ax1: number,
      ay1: number,
      ax2: number,
      ay2: number,
      bx1: number,
      by1: number,
      bx2: number,
      by2: number
    ): boolean => Math.min(ax2, bx2) - Math.max(ax1, bx1) > 0 && Math.min(ay2, by2) - Math.max(ay1, by1) > 0;

    // 1. World View: every standalone pin and cluster orb must have a clear gap to its preview card
    const world = computeAtlasClusterLayout(
      allPins,
      { width: wrapW, height: wrapH, centerLat: 0, centerLon: 0, zoom: 1 },
      null
    );
    for (const pin of world.pins) {
      const pos = computeAtlasPreviewCardPosition({
        anchorX: pin.x,
        anchorY: pin.y,
        anchorRadiusX: 30,
        anchorRadiusY: 34,
        cardWidth: cardW,
        cardHeight: cardH,
        wrapWidth: wrapW,
        wrapHeight: wrapH,
        margin,
        gap,
        obstacles: [
          ...world.pins.filter((p) => p.id !== pin.id).map((p) => ({ x: p.x, y: p.y, radius: 30 })),
          ...world.clusters.map((c) => ({ x: c.x, y: c.y, radius: 40 })),
        ],
      });
      assert.ok(pos.left >= margin && pos.left + cardW <= wrapW - margin + 1e-6);
      assert.ok(pos.top >= margin && pos.top + cardH <= wrapH - margin + 1e-6);
      assert.equal(
        overlapsRect(
          pos.left,
          pos.top,
          pos.left + cardW,
          pos.top + cardH,
          pin.x - 30 - gap,
          pin.y - 34 - gap,
          pin.x + 30 + gap,
          pin.y + 34 + gap
        ),
        false,
        `World pin ${pin.id} preview card must stay at least ${gap}px clear of the pin`
      );
    }

    // 2. All 4 regional zoomed clusters (including the Pacific Coast: Octopus, Barreleye, Larvacean, Blue Whale & Humboldt Squid)
    for (const clusterId of ['peninsula_scotia', 'ross_sea', 'california_current', 'gulf_florida'] as const) {
      const def = ATLAS_CLUSTERS[clusterId];
      const layout = computeAtlasClusterLayout(
        allPins,
        { width: wrapW, height: wrapH, centerLat: def.zoomLat, centerLon: def.zoomLon, zoom: def.targetZoom },
        clusterId,
        54
      );
      for (const pin of layout.pins) {
        const siblings = layout.pins.filter((p) => p.id !== pin.id);
        const pos = computeAtlasPreviewCardPosition({
          anchorX: pin.x,
          anchorY: pin.y,
          anchorRadiusX: 30,
          anchorRadiusY: 34,
          cardWidth: cardW,
          cardHeight: cardH,
          wrapWidth: wrapW,
          wrapHeight: wrapH,
          margin,
          gap,
          obstacles: siblings.map((p) => ({ x: p.x, y: p.y, radius: 30 })),
        });
        assert.ok(pos.left >= margin && pos.left + cardW <= wrapW - margin + 1e-6);
        assert.ok(pos.top >= margin && pos.top + cardH <= wrapH - margin + 1e-6);
        assert.equal(
          overlapsRect(
            pos.left,
            pos.top,
            pos.left + cardW,
            pos.top + cardH,
            pin.x - 30 - gap,
            pin.y - 34 - gap,
            pin.x + 30 + gap,
            pin.y + 34 + gap
          ),
          false,
          `Cluster ${clusterId} pin ${pin.id} preview card must not overlap the pin`
        );

        // In the 5-pin Pacific Coast cluster, the card must also avoid the sibling pins
        if (clusterId === 'california_current') {
          for (const sib of siblings) {
            assert.equal(
              overlapsRect(
                pos.left,
                pos.top,
                pos.left + cardW,
                pos.top + cardH,
                sib.x - 30,
                sib.y - 34,
                sib.x + 30,
                sib.y + 34
              ),
              false,
              `California Current preview card for ${pin.id} should not cover sibling pin ${sib.id}`
            );
          }
        }
      }
    }

    // 3. Narrow viewport fallback: when neither left nor right fits without overlapping the pin, place above/below
    const narrowPos = computeAtlasPreviewCardPosition({
      anchorX: 280,
      anchorY: 250,
      anchorRadiusX: 30,
      anchorRadiusY: 34,
      cardWidth: 320,
      cardHeight: 165,
      wrapWidth: 560,
      wrapHeight: 420,
      margin: 12,
      gap: 16,
    });
    assert.ok(narrowPos.side === 'above' || narrowPos.side === 'below', `Expected above/below fallback, got ${narrowPos.side}`);
    assert.equal(
      overlapsRect(
        narrowPos.left,
        narrowPos.top,
        narrowPos.left + 320,
        narrowPos.top + 165,
        280 - 30,
        250 - 34,
        280 + 30,
        250 + 34
      ),
      false,
      'Narrow viewport preview card must still stay clear of the pin core'
    );
  });
});

describe('Idea 11: Rare Episode Chapter Jumper', () => {
  it('computes canonical chapter start timestamps and M:SS formatting across all episodes', () => {
    assert.equal(formatEpisodeTimestamp(0), '0:00');
    assert.equal(formatEpisodeTimestamp(9), '0:09');
    assert.equal(formatEpisodeTimestamp(60), '1:00');
    assert.equal(formatEpisodeTimestamp(72), '1:12');

    const episodeIds = Object.keys(EPISODE_CATALOG) as (keyof typeof EPISODE_CATALOG)[];
    assert.ok(episodeIds.length > 0);
    for (const id of episodeIds) {
      const [b0, b1, b2] = EPISODE_CATALOG[id].chapterBoundariesSec;
      assert.equal(getEpisodeChapterStartSec(id, 0), 0);
      assert.equal(getEpisodeChapterStartSec(id, 1), b0);
      assert.equal(getEpisodeChapterStartSec(id, 2), b1);
      assert.equal(getEpisodeChapterStartSec(id, 3), b2);
    }
  });

  it('deterministically seeks forward and backward across episode chapters without state drift', () => {
    const env = { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.35 };
    const episodes = Object.keys(EPISODE_CATALOG) as (keyof typeof EPISODE_CATALOG)[];

    for (const epId of episodes) {
      const state = createEpisodeTripState(epId, 'seal', {
        viewportWidth: env.viewportWidth,
        pxPerMeter: env.pxPerMeter,
        xrayMode: true,
        rng: env.rng,
      });
      const initialSnapshot = {
        diver: state.diver,
        seafloorDepth: state.seafloorDepth,
        targetDepth: state.targetDepth,
        maxDepthReached: state.maxDepthReached,
        sonarLabel: state.sonarLabel,
        heroX: state.whale.x,
        heroDepth: state.whale.depth,
        heroLungVolume: state.whale.lungVolume,
        heroOxygen: state.whale.oxygen,
        heroBpm: state.whale.bpm,
      };
      const runtime = createSimRuntime(1, env.rng);

      // Jump forward to Ch 3 (index 2) and Ch 4 (index 3)
      for (const chIdx of [2, 3] as const) {
        const events = seekEpisodeToChapter(state, chIdx, env, runtime);
        assert.ok(state.episode);
        assert.equal(state.episode.chapter, chIdx);
        assert.equal(state.episode.elapsed, getEpisodeChapterStartSec(epId, chIdx));
        assert.equal(state.episode.completed, false);
        assert.equal(state.phase, 'DESCENDING');
        assert.ok(
          events.some((ev) => ev.kind === 'announce_episode_chapter' && ev.chapter === chIdx),
          `${epId}: expected announce_episode_chapter for ch ${chIdx}`
        );
      }

      // Advance to COMPLETE, then jump backward to Ch 1 (index 0)
      while (state.phase !== 'COMPLETE') {
        stepSimulation(state, 0.5, env, runtime);
      }
      assert.equal(state.episode?.completed, true);

      const backEvents = seekEpisodeToChapter(state, 0, env, runtime);
      assert.ok(state.episode);
      assert.equal(state.episode.chapter, 0);
      assert.equal(state.episode.elapsed, 0);
      assert.equal(state.episode.completed, false);
      assert.equal(state.phase, 'DESCENDING');
      assert.ok(backEvents.some((ev) => ev.kind === 'announce_episode_chapter' && ev.chapter === 0));

      // Verify chapter-0 seek preserves canonical setup fields identically
      assert.equal(state.diver, initialSnapshot.diver, `${epId}: diver`);
      assert.equal(state.seafloorDepth, initialSnapshot.seafloorDepth, `${epId}: seafloorDepth`);
      assert.equal(state.targetDepth, initialSnapshot.targetDepth, `${epId}: targetDepth`);
      assert.equal(state.maxDepthReached, initialSnapshot.maxDepthReached, `${epId}: maxDepthReached`);
      assert.equal(state.sonarLabel, initialSnapshot.sonarLabel, `${epId}: sonarLabel`);
      assert.equal(state.whale.x, initialSnapshot.heroX, `${epId}: hero.x`);
      assert.equal(state.whale.depth, initialSnapshot.heroDepth, `${epId}: hero.depth`);
      assert.equal(state.whale.lungVolume, initialSnapshot.heroLungVolume, `${epId}: hero.lungVolume`);
      assert.equal(state.whale.oxygen, initialSnapshot.heroOxygen, `${epId}: hero.oxygen`);
      assert.equal(state.whale.bpm, initialSnapshot.heroBpm, `${epId}: hero.bpm`);
    }

    // Regression checks for previously drifted episode setup fields
    const brine = createEpisodeTripState('brine_pool', 'seal', { viewportWidth: 1280 });
    assert.equal(brine.seafloorDepth, 1806);
    assert.equal(brine.targetDepth, 1800);
    assert.equal(brine.whale.depth, 1800);
    assert.equal(brine.whale.x, -360);
    assert.equal(brine.whale.lungVolume, 0.25);
    assert.equal(brine.whale.oxygen, 88);

    const barreleye = createEpisodeTripState('barreleye_thief', 'seal', { viewportWidth: 1280 });
    assert.equal(barreleye.whale.lungVolume, 0.4);
    assert.equal(barreleye.whale.oxygen, 92);

    const iguana = createEpisodeTripState('iguana_cold_dive', 'seal', { viewportWidth: 1280 });
    assert.equal(iguana.episode?.kind, 'iguana_cold_dive');
    if (iguana.episode?.kind === 'iguana_cold_dive') {
      assert.equal(iguana.whale.bpm, iguana.episode.heartBpm);
    }

    const swordfish = createEpisodeTripState('swordfish_bullet_time', 'seal', { viewportWidth: 1280 });
    assert.equal(swordfish.whale.bpm, 60);
  });

  it('preserves orca_wave_wash outcome, re-arms spotlights, and resets brinicle frozen creatures on backward seek', () => {
    const env = { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.9 };
    const orcaState = createEpisodeTripState('orca_wave_wash', 'weddell', {
      viewportWidth: env.viewportWidth,
      pxPerMeter: env.pxPerMeter,
      rng: env.rng,
    });
    assert.equal(orcaState.episode?.kind, 'orca_wave_wash');
    if (orcaState.episode?.kind === 'orca_wave_wash') {
      orcaState.episode.outcome = 'capture';
    }
    const orcaRuntime = createSimRuntime(1, env.rng);
    seekEpisodeToChapter(orcaState, 3, env, orcaRuntime);
    assert.equal(orcaState.episode?.kind, 'orca_wave_wash');
    if (orcaState.episode?.kind === 'orca_wave_wash') {
      assert.equal(orcaState.episode.outcome, 'capture');
    }

    // Brinicle: frozen sea star & triggered spotlight re-arm cleanly on seek back to Ch 1
    const seaStarTemplate = CONTENT_WILDLIFE.find((w) => w.kind === 'sea_star');
    assert.ok(seaStarTemplate);
    const makeCreatures = () => [
      {
        uid: 1,
        data: seaStarTemplate,
        x: 717,
        depth: 83,
        vx: 0,
        vy: 0,
        phase: 0,
        interacted: false,
        flashTimer: 0,
        baseSpeed: 4,
        yieldFactor: 1,
        evadeSide: 0 as const,
        evadeUrgency: 0,
        visualPitch: 0,
        frozenProgress: 0,
      },
    ];

    const brinicleState = createEpisodeTripState('brinicle', 'weddell', {
      viewportWidth: env.viewportWidth,
      pxPerMeter: env.pxPerMeter,
      creatures: makeCreatures(),
      rng: env.rng,
    });
    const brinicleRuntime = createSimRuntime(2, env.rng);
    seekEpisodeToChapter(brinicleState, 3, env, brinicleRuntime, { creatures: makeCreatures() });
    assert.ok(brinicleState.triggeredMilestones.size > 0);
    assert.ok((brinicleState.creatures[0]?.frozenProgress ?? 0) > 0);

    seekEpisodeToChapter(brinicleState, 0, env, brinicleRuntime, { creatures: makeCreatures() });
    assert.equal(brinicleState.creatures[0]?.frozenProgress, 0);
    assert.equal(brinicleState.triggeredMilestones.size, 0);
  });

  it('seeks forward and backward across all 4 dive steps for all Hero Foragers (foraging & sleep)', () => {
    const env = { viewportWidth: 1280, pxPerMeter: 4.5, rng: () => 0.42 };
    const divers = ['whale', 'seal', 'weddell', 'narwhal', 'penguin'] as const;

    for (const diver of divers) {
      const spec = getDiverSpec(diver);
      const firstMilestoneDepth = Object.keys(spec.narration.milestoneCues)
        .map(Number)
        .sort((a, b) => a - b)[0]!;
      const expectedDescentCue = spec.narration.milestoneCues[firstMilestoneDepth]!;

      for (const mode of ['typical', 'sleep'] as const) {
        const state = createDiveTripState(diver, mode, {
          viewportWidth: env.viewportWidth,
          pxPerMeter: env.pxPerMeter,
          xrayMode: true,
        });
        const runtime = createSimRuntime(1, env.rng);
        const plannedStops = state.foragingStops.length;
        const expectedCues = [
          spec.narration.launchCue,
          expectedDescentCue,
          mode === 'sleep'
            ? spec.narration.sleepCue
            : getHuntCueId(diver, state.targetPreyData.id, state.targetPreyData.habitat),
          getReturnCueId(diver, mode === 'sleep'),
        ] as const;

        // Seek forward across Descent (1), Hunt/Sleep (2), Ascent (3)
        for (const stepIdx of [1, 2, 3] as const) {
          const events = seekDiverToStep(state, stepIdx, env, runtime);
          assert.equal(
            getDiverPhaseStepIndex(state.phase),
            stepIdx,
            `${diver} (${mode}): expected step ${stepIdx}, got phase ${state.phase}`
          );
          if (stepIdx === 1) {
            assert.equal(state.phase, 'DESCENDING');
          } else if (stepIdx === 2) {
            assert.equal(state.phase, mode === 'sleep' ? 'SLEEPING' : 'HUNTING');
            if (mode === 'typical') {
              assert.equal(state.prey?.visible, true, `${diver}: expected visible prey on Hunt jump`);
            }
          } else {
            assert.equal(state.phase, 'ASCENDING');
          }
          assert.equal(state.foragingStops.length, plannedStops);
          assert.equal(state.isSleepDive, mode === 'sleep');
          assert.ok(events.some((ev) => ev.kind === 'story'));
          assert.ok(events.some((ev) => ev.kind === 'sync_mission_hud'));

          const narrateEv = events.find((ev) => ev.kind === 'narrate');
          assert.ok(narrateEv && narrateEv.kind === 'narrate');
          assert.equal(
            narrateEv.cueId,
            expectedCues[stepIdx],
            `${diver} (${mode}) step ${stepIdx}: expected cue ${expectedCues[stepIdx]}, got ${narrateEv.cueId}`
          );
          assert.notEqual(narrateEv.cueId, spec.narration.launchCue);
        }

        // Advance to COMPLETE, then jump backward to Descent (1) and Surface (0)
        let guard = 0;
        while (state.phase !== 'COMPLETE' && guard++ < 1500) {
          stepSimulation(state, 0.25, env, runtime);
        }
        assert.equal(state.phase, 'COMPLETE');

        const backDescent = seekDiverToStep(state, 1, env, runtime);
        assert.equal(getDiverPhaseStepIndex(state.phase), 1);
        const backDescentNarrate = backDescent.find((ev) => ev.kind === 'narrate');
        assert.equal(backDescentNarrate?.kind === 'narrate' && backDescentNarrate.cueId, expectedDescentCue);

        const backSurface = seekDiverToStep(state, 0, env, runtime);
        assert.equal(getDiverPhaseStepIndex(state.phase), 0);
        const backSurfaceNarrate = backSurface.find((ev) => ev.kind === 'narrate');
        assert.equal(
          backSurfaceNarrate?.kind === 'narrate' && backSurfaceNarrate.cueId,
          spec.narration.launchCue
        );
      }
    }
  });
});

describe('Expedition Atlas Species Search & Layered Esc Stack', () => {
  const buildCatalogEntries = (): AtlasSearchableExpedition[] => {
    const out: AtlasSearchableExpedition[] = [];
    for (const id of DIVER_ORDER) {
      const spec = DIVER_SPECS[id];
      out.push({
        id: `diver:${id}`,
        title: spec.chatLabel,
        shortLabel: spec.shortLabel,
        placeName: spec.location.name,
        scientificName: spec.bioCard.name,
        tag: spec.oxygenStores.pillLabel,
      });
    }
    for (const ep of Object.values(EPISODE_CATALOG)) {
      out.push({
        id: `episode:${ep.id}`,
        title: ep.title,
        shortLabel: ep.shortTitle,
        placeName: ep.location.name,
        scientificName: ep.featureFact.name,
        tag: `4 Chapters • ${ep.chapters[0]}`,
      });
    }
    return out;
  };

  it('matches species, kid-friendly aliases, phenomenon keywords, and AND tokens', () => {
    const entries = buildCatalogEntries();

    const killerWhaleIds = filterAtlasExpeditions(entries, 'killer whale').map((e) => e.id);
    assert.deepEqual(killerWhaleIds, ['episode:orca_wave_wash']);

    const humboldtIds = filterAtlasExpeditions(entries, 'humboldt').map((e) => e.id);
    assert.deepEqual(humboldtIds, ['episode:humboldt_squid_double_life']);

    const whaleIds = new Set(filterAtlasExpeditions(entries, 'whale').map((e) => e.id));
    for (const expected of [
      'diver:whale',
      'diver:beaked_whale',
      'diver:narwhal',
      'episode:blue_whale_gulp',
      'episode:bubble_net',
      'episode:whalefall',
      'episode:orca_wave_wash',
    ]) {
      assert.ok(whaleIds.has(expected), `Expected "whale" to match ${expected}`);
    }

    const sealIds = new Set(filterAtlasExpeditions(entries, 'seal').map((e) => e.id));
    assert.ok(sealIds.has('diver:seal'));
    assert.ok(sealIds.has('diver:weddell'));

    const sonarIds = new Set(filterAtlasExpeditions(entries, 'sonar').map((e) => e.id));
    assert.ok(sonarIds.has('diver:whale'));
    assert.ok(sonarIds.has('episode:dolphin_mud_ring'));
    assert.ok(!sonarIds.has('diver:leatherback'));

    // Accent-insensitive and multi-word AND matching
    assert.deepEqual(
      filterAtlasExpeditions(entries, 'galapagos').map((e) => e.id),
      ['episode:iguana_cold_dive']
    );
    assert.deepEqual(
      filterAtlasExpeditions(entries, 'california squid').map((e) => e.id),
      ['episode:humboldt_squid_double_life']
    );
    assert.equal(filterAtlasExpeditions(entries, 'nonexistent-leviathan-xyz').length, 0);
    assert.equal(matchAtlasExpedition(entries[0]!, '   '), true);
  });

  it('computes accurate cluster match counts', () => {
    const matched = new Set(['diver:whale', 'episode:orca_wave_wash', 'episode:blue_whale_gulp']);
    const count = countAtlasClusterMatches(
      { memberIds: ['diver:whale', 'diver:seal', 'episode:orca_wave_wash', 'episode:hydrothermal'] },
      matched
    );
    assert.equal(count, 2);
  });

  it('unwinds the layered Esc stack in strict priority order', () => {
    assert.equal(
      resolveAtlasEscAction({
        shortcutsOpen: true,
        guideOpen: true,
        previewOpen: true,
        zoomedIn: true,
        hasSearchQuery: true,
        searchFocused: true,
      }),
      'close-shortcuts'
    );
    assert.equal(
      resolveAtlasEscAction({
        shortcutsOpen: false,
        guideOpen: true,
        previewOpen: true,
        zoomedIn: true,
        hasSearchQuery: true,
        searchFocused: true,
      }),
      'close-guide'
    );
    assert.equal(
      resolveAtlasEscAction({
        guideOpen: false,
        previewOpen: true,
        zoomedIn: true,
        hasSearchQuery: true,
        searchFocused: true,
      }),
      'dismiss-preview'
    );
    assert.equal(
      resolveAtlasEscAction({
        guideOpen: false,
        previewOpen: false,
        zoomedIn: true,
        hasSearchQuery: true,
        searchFocused: true,
      }),
      'step-out-cluster'
    );
    assert.equal(
      resolveAtlasEscAction({
        guideOpen: false,
        previewOpen: false,
        zoomedIn: false,
        hasSearchQuery: true,
        searchFocused: true,
      }),
      'clear-search'
    );
    assert.equal(
      resolveAtlasEscAction({
        guideOpen: false,
        previewOpen: false,
        zoomedIn: false,
        hasSearchQuery: false,
        searchFocused: true,
      }),
      'blur-search'
    );
    assert.equal(
      resolveAtlasEscAction({
        guideOpen: false,
        previewOpen: false,
        zoomedIn: false,
        hasSearchQuery: false,
        searchFocused: false,
      }),
      'none'
    );
  });

  it('builds a non-repeating shuffle order for the landing carousel', () => {
    const ids = ['a', 'b', 'c', 'd', 'e'];
    let seed = 1;
    const rng = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const firstOrder = createAtlasCarouselOrder(ids, rng);
    assert.equal(firstOrder.length, ids.length);
    assert.deepEqual([...firstOrder].sort(), ids);

    const lastId = firstOrder[firstOrder.length - 1]!;
    const nextOrder = createAtlasCarouselOrder(ids, () => 0.99, lastId);
    assert.equal(nextOrder.length, ids.length);
    assert.deepEqual([...nextOrder].sort(), ids);
    assert.notEqual(nextOrder[0], lastId);
  });

  it('covers every diver and episode in ATLAS_SPECIES_ALIASES', () => {
    for (const id of DIVER_ORDER) {
      assert.ok(
        Array.isArray(ATLAS_SPECIES_ALIASES[`diver:${id}`]) && ATLAS_SPECIES_ALIASES[`diver:${id}`]!.length > 0,
        `Missing ATLAS_SPECIES_ALIASES entry for diver:${id}`
      );
    }
    for (const id of Object.keys(EPISODE_CATALOG)) {
      assert.ok(
        Array.isArray(ATLAS_SPECIES_ALIASES[`episode:${id}`]) && ATLAS_SPECIES_ALIASES[`episode:${id}`]!.length > 0,
        `Missing ATLAS_SPECIES_ALIASES entry for episode:${id}`
      );
    }
  });
});
