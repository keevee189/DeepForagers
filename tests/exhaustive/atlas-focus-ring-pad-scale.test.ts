import test from 'node:test';
import assert from 'node:assert/strict';

import { pickCenterAtlasTarget, type AtlasNavTarget } from '../../ts/atlasMap.js';

// Marker positions measured in the running app at 390x844 (map 342.5 x 298 px) on 2027-01-01.
test('Americas & Hawaii on a phone: first focus goes to Beaked Whale, whose drawn ring touches nothing', () => {
  const targets: readonly AtlasNavTarget[] = [
    { id: 'cluster:gulf_florida', x: 196.8, y: 174.9, kind: 'orb', label: 'Gulf & Florida', narrowLabel: 'Gulf & FL' },
    { id: 'diver:beaked_whale', x: 201.9, y: 103.9, kind: 'pin', label: 'Beaked Whale' },
    { id: 'cluster:california_current', x: 116.4, y: 134.5, kind: 'orb', label: 'Pacific Coast', narrowLabel: 'Pacific Coast' },
    { id: 'episode:iguana_cold_dive', x: 177.9, y: 240.9, kind: 'pin', label: 'Marine Iguana' },
    { id: 'diver:leatherback', x: 269.5, y: 168.5, kind: 'pin', label: 'Leatherback' },
    { id: 'episode:hammerhead_breath_hold', x: 65.4, y: 200.6, kind: 'pin', label: 'Hammerhead' },
    { id: 'diver:narwhal', x: 275.3, y: 84.3, kind: 'pin', label: 'Narwhal' },
  ];
  assert.equal(pickCenterAtlasTarget(targets, 342.5, 298), 'diver:beaked_whale');
});

test('California Current on a phone: first focus goes to Blue Whale, whose round ring passes the corner of the next name tag', () => {
  const targets: readonly AtlasNavTarget[] = [
    { id: 'episode:blue_whale_gulp', x: 185.3, y: 187.2, kind: 'pin', label: 'Blue Whale' },
    { id: 'episode:barreleye_thief', x: 140.3, y: 120.4, kind: 'pin', label: 'Barreleye' },
    { id: 'episode:larvacean_mucus_palace', x: 95.2, y: 184.5, kind: 'pin', label: 'Giant Larvacean' },
    { id: 'episode:octopus_long_watch', x: 198.1, y: 56.4, kind: 'pin', label: 'Octopus Mother' },
    { id: 'episode:humboldt_squid_double_life', x: 172.4, y: 251.2, kind: 'pin', label: 'Humboldt Squid' },
  ];
  assert.equal(pickCenterAtlasTarget(targets, 342.5, 298), 'episode:blue_whale_gulp');
});

test('the 5 px ring grows with the disc: 6.1 px around a focused pin', () => {
  // Narrow pin: disc radius 18, drawn ring radius (18 + 5) * 1.22 = 28.06 (an unscaled 5 px would give 26.96).
  // `above` ends at 230.5 + 42 = 272.5, which is 27.5 px above the middle of `center`'s disc: inside the drawn ring.
  // `above` itself is clear when focused, and nearer to the middle than `clear_west`.
  const targets: readonly AtlasNavTarget[] = [
    { id: 'center', x: 200, y: 300, kind: 'pin', label: '' },
    { id: 'above', x: 200, y: 230.5, kind: 'pin', label: '' },
    { id: 'clear_west', x: 40, y: 300, kind: 'pin', label: '' },
  ];
  assert.equal(pickCenterAtlasTarget(targets, 400, 600), 'above');
});
