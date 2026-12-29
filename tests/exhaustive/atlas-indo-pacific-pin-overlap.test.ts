import { it } from 'node:test';
import assert from 'node:assert/strict';
import { ATLAS_CLUSTERS, atlasMinClearancePx, atlasRegionZoom, atlasWideMarkerFootprint, computeAtlasClusterLayout } from '../../ts/atlasMap.js';
import { buildAtlasCatalog } from '../../ts/ui/atlasCatalog.js';

/** Real map sizes from 700 px: sideways phones (773×360, 788×360), tablets, desktops. */
const MAP_SIZES = [[703, 454], [751, 372], [773, 360], [788, 360], [854, 360], [938, 396], [938, 464], [1083, 536], [1162, 507], [1162, 528], [1162, 575]] as const;

interface Rect { readonly part: string; readonly l: number; readonly r: number; readonly t: number; readonly b: number }

it('Indo-Pacific map: the circles and names of Bluefin Tuna and Thresher stay clear of each other', () => {
  const pins = buildAtlasCatalog().map((e) => ({ id: e.id, kind: e.kind, lat: e.lat, lon: e.lon, label: e.shortLabel }));
  const def = ATLAS_CLUSTERS.indo_pacific;
  const overlaps: string[] = [];
  for (const [width, height] of MAP_SIZES) {
    const zoom = atlasRegionZoom(def, pins, width, height);
    const view = { width, height, centerLat: def.zoomLat, centerLon: def.zoomLon, zoom };
    const layout = computeAtlasClusterLayout(pins, view, 'indo_pacific', atlasMinClearancePx(width));
    // A pin is a 44 px circle over its 20 px name, 68 px in all
    const partsOf = (id: string): Rect[] => {
      const p = layout.pins.find((q) => q.id === id);
      assert.ok(p, `${id} is on the map`);
      const fp = atlasWideMarkerFootprint('pin', p.label ?? '');
      assert.ok(p.x + fp.left >= 0 && p.x + fp.right <= width && p.y + fp.top >= 0 && p.y + fp.bottom <= height, `${width}×${height}: ${id} is inside the map`);
      return [
        { part: `${p.label} circle`, l: p.x - 22, r: p.x + 22, t: p.y - 34, b: p.y + 10 },
        { part: `${p.label} name`, l: p.x + fp.left, r: p.x + fp.right, t: p.y + 14, b: p.y + 34 },
      ];
    };
    for (const a of partsOf('diver:bluefin_tuna')) {
      for (const b of partsOf('episode:thresher_whip')) {
        const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l);
        const oy = Math.min(a.b, b.b) - Math.max(a.t, b.t);
        if (ox > 0 && oy > 0) overlaps.push(`${width}×${height}: ${a.part} and ${b.part} overlap by ${ox.toFixed(0)}×${oy.toFixed(0)} px`);
      }
    }
  }
  assert.deepEqual(overlaps, []);
});
