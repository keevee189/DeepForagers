import test from 'node:test';
import assert from 'node:assert/strict';
import { WILDLIFE_CATALOG } from '../ts/content.js';
import {
  ANIMAL_NAME_COOLDOWN_SEC,
  ANIMAL_NAME_LIFETIME_SEC,
  ANIMAL_NAME_MAX_WAIT_SEC,
  activateWaitingAnimalNames,
  animalNameAlpha,
  computeAnimalCircleRadius,
  computeAnimalRarity,
  pickAnimalNameSide,
  queueAnimalName,
  tickAnimalNames,
} from '../ts/sim/animalNames.js';
import { createSimRuntime, addPopup } from '../ts/sim/runtime.js';
import { updateWildlife } from '../ts/sim/wildlife.js';
import { createDiveTripState } from '../ts/sim/tripState.js';
import type { CreatureInstance, SimulationState, WildlifeItem } from '../ts/types.js';

function makeCreature(
  uid: number,
  data: WildlifeItem,
  x: number,
  depth: number
): CreatureInstance {
  return {
    uid,
    data,
    x,
    depth,
    vx: 10,
    vy: 0,
    phase: 0,
    interacted: false,
    flashTimer: 0,
  };
}

function makeState(diver: SimulationState['diver'] = 'whale'): SimulationState {
  const s = createDiveTripState(diver, 'typical');
  s.phase = 'HUNTING';
  s.whale.x = 500;
  s.whale.depth = 100;
  s.cameraX = 0;
  s.cameraDepth = 100;
  s.pxPerMeter = 4;
  s.popups = [];
  s.animalNames = [];
  return s;
}

const EXPECTED_RARITY_AND_NAME: Record<string, { rarity: number; shortName: string }> = {
  // Rarity 1: Midnight, not well known
  dragonfish: { rarity: 1, shortName: 'Dragonfish!' },
  biolum_jelly: { rarity: 1, shortName: 'Burglar alarm!' },
  sea_spider: { rarity: 1, shortName: 'Sea spider!' },
  yeti_crab: { rarity: 1, shortName: 'Yeti crab!' },
  vent_octopus: { rarity: 1, shortName: 'Ghost octopus!' },
  vent_shrimp: { rarity: 1, shortName: 'Vent shrimp!' },
  hagfish: { rarity: 1, shortName: 'Hagfish!' },
  rattail_fish: { rarity: 1, shortName: 'Rattail!' },
  osedax_worm: { rarity: 1, shortName: 'Bone worms!' },
  // Rarity 2: Midnight, well known
  dumbo: { rarity: 2, shortName: 'Dumbo octopus!' },
  giant_isopod: { rarity: 2, shortName: 'Giant isopod!' },
  // Rarity 3: Twilight, not well known
  comb_jelly: { rarity: 3, shortName: 'Comb jelly!' },
  lanternfish: { rarity: 3, shortName: 'Cyan flash!' },
  icefish: { rarity: 3, shortName: 'Icefish!' },
  bottlenose_whale: { rarity: 3, shortName: 'Bottlenose whale!' },
  sleeper_shark: { rarity: 3, shortName: 'Sleeper shark!' },
  // Rarity 4: Twilight, well known
  southern_elephant_seal: { rarity: 4, shortName: 'Sleeping seal!' },
  bull_sperm_whale_neighbor: { rarity: 4, shortName: 'Click-click!' },
  greenland_shark: { rarity: 4, shortName: 'Greenland shark!' },
  // Rarity 5: Sunlight, not well known
  crabeater_seal: { rarity: 5, shortName: 'Crabeater seals!' },
  ringed_seal: { rarity: 5, shortName: 'Ringed seal!' },
  seal: { rarity: 5, shortName: 'Weddell seal!' },
  // Rarity 6: Sunlight, well known
  penguin: { rarity: 6, shortName: 'Penguins!' },
  krill: { rarity: 6, shortName: 'Krill swarm' },
  orca: { rarity: 6, shortName: 'Orca nearby!' },
  leopard_seal: { rarity: 6, shortName: 'Leopard seal!' },
  beluga_whale: { rarity: 6, shortName: 'Beluga whale!' },
  antarctic_sea_star: { rarity: 6, shortName: 'Sea star!' },
  antarctic_sea_urchin: { rarity: 6, shortName: 'Sea urchin!' },
};

function byId(id: string): WildlifeItem {
  const item = WILDLIFE_CATALOG.find((w) => w.id === id);
  assert.ok(item, `Missing wildlife item ${id}`);
  return item;
}

test('1. All 29 animals have a shortName and expected rarity rank', () => {
  assert.equal(WILDLIFE_CATALOG.length, 29);
  for (const item of WILDLIFE_CATALOG) {
    const exp = EXPECTED_RARITY_AND_NAME[item.id];
    assert.ok(exp, `Unexpected wildlife id in catalog: ${item.id}`);
    assert.equal(item.shortName, exp.shortName, `shortName mismatch for ${item.id}`);
    assert.equal(computeAnimalRarity(item), exp.rarity, `rarity mismatch for ${item.id}`);
  }
});

test('2. Three animals at once: single rarest shows; same rarity picks nearer one', () => {
  const s = makeState();
  const cCommon = makeCreature(1, byId('penguin'), 500, 100); // rarity 6
  const cMidFar = makeCreature(2, byId('icefish'), 620, 100); // rarity 3, dist 120
  const cMidNear = makeCreature(3, byId('lanternfish'), 520, 100); // rarity 3, dist 20
  const cRare = makeCreature(4, byId('dumbo'), 700, 100); // rarity 2
  s.creatures = [cCommon, cMidFar, cMidNear, cRare];

  queueAnimalName(s, cCommon, '#74f2ff');
  queueAnimalName(s, cMidFar, '#bae6fd');
  queueAnimalName(s, cMidNear, '#38e8ff');
  queueAnimalName(s, cRare, '#5bf5c8');

  const geom = new Map([
    [1, { sx: 200, sy: 300, radius: 36, textW: 80, textH: 20 }],
    [2, { sx: 450, sy: 300, radius: 36, textW: 80, textH: 20 }],
    [3, { sx: 700, sy: 300, radius: 36, textW: 80, textH: 20 }],
    [4, { sx: 950, sy: 300, radius: 36, textW: 80, textH: 20 }],
  ]);

  activateWaitingAnimalNames(s.animalNames!, geom, 1280, 800, 80, 40, []);
  assert.deepEqual(
    s.animalNames!.filter((e) => e.active).map((e) => e.creatureUid),
    [4],
    'expected single rarest (dumbo) to show'
  );

  // After dumbo finishes, 3 s cooldown prevents immediate start; then nearer rarity 3 (lanternfish) goes next
  tickAnimalNames(s, ANIMAL_NAME_LIFETIME_SEC + 0.05);
  activateWaitingAnimalNames(s.animalNames!, geom, 1280, 800, 80, 40, [], s.highlightedSpecies, s.animalNameCooldownSec ?? 0);
  assert.equal(s.animalNames!.filter((e) => e.active).length, 0, 'waits during 3 s cooldown');

  tickAnimalNames(s, ANIMAL_NAME_COOLDOWN_SEC);
  activateWaitingAnimalNames(s.animalNames!, geom, 1280, 800, 80, 40, [], s.highlightedSpecies, s.animalNameCooldownSec ?? 0);
  assert.deepEqual(
    s.animalNames!.filter((e) => e.active).map((e) => e.creatureUid),
    [3],
    'expected nearer rarity 3 (lanternfish) next after cooldown'
  );
});

test('3. A rarer animal arriving later does not cut off an active name, and goes next after cooldown', () => {
  const s = makeState();
  const c1 = makeCreature(1, byId('penguin'), 500, 100); // rarity 6
  const cRare = makeCreature(3, byId('dragonfish'), 520, 100); // rarity 1
  s.creatures = [c1, cRare];

  queueAnimalName(s, c1, '#74f2ff');

  const geom = new Map([
    [1, { sx: 300, sy: 300, radius: 36, textW: 80, textH: 20 }],
    [3, { sx: 900, sy: 300, radius: 36, textW: 80, textH: 20 }],
  ]);

  activateWaitingAnimalNames(s.animalNames!, geom, 1280, 800, 80, 40, []);
  // Now rarer animal arrives while the single slot is active
  queueAnimalName(s, cRare, '#fb7185');
  activateWaitingAnimalNames(s.animalNames!, geom, 1280, 800, 80, 40, []);

  assert.equal(s.animalNames!.find((e) => e.creatureUid === 1)?.active, true);
  assert.equal(s.animalNames!.find((e) => e.creatureUid === 3)?.active, false);

  // Advance past lifetime so slot frees and 3 s cooldown starts
  tickAnimalNames(s, ANIMAL_NAME_LIFETIME_SEC + 0.05);
  assert.equal(s.animalNames!.length, 1);
  assert.equal(s.animalNames![0]!.creatureUid, 3);
  assert.ok((s.animalNameCooldownSec ?? 0) > 2.9, '3 s cooldown started after active name expired');

  // Wait 2.5 s -> still blocked by cooldown
  tickAnimalNames(s, 2.5);
  activateWaitingAnimalNames(s.animalNames!, geom, 1280, 800, 80, 40, [], s.highlightedSpecies, s.animalNameCooldownSec ?? 0);
  assert.equal(s.animalNames![0]!.active, false, 'still waiting during cooldown');

  // Wait remaining 0.6 s -> now starts with full 3.5 s
  tickAnimalNames(s, 0.6);
  activateWaitingAnimalNames(s.animalNames!, geom, 1280, 800, 80, 40, [], s.highlightedSpecies, s.animalNameCooldownSec ?? 0);
  assert.equal(s.animalNames![0]!.active, true);
  assert.equal(s.animalNames![0]!.elapsedSec, 0);
});

test('4. Off screen: waits, then shows for full 3.5 s once on screen; dropped after 8 s', () => {
  const s = makeState();
  const cWait = makeCreature(1, byId('dumbo'), 500, 100);
  const cDrop = makeCreature(2, byId('sea_spider'), 520, 100);
  s.creatures = [cWait, cDrop];

  queueAnimalName(s, cWait, '#5bf5c8');
  queueAnimalName(s, cDrop, '#fecdd3');

  // Both off-screen (margin is 24 px)
  const offGeom = new Map([
    [1, { sx: 10, sy: 300, radius: 36, textW: 80, textH: 20 }],
    [2, { sx: 1300, sy: 300, radius: 36, textW: 80, textH: 20 }],
  ]);
  activateWaitingAnimalNames(s.animalNames!, offGeom, 1280, 800, 80, 40, []);
  assert.equal(s.animalNames!.filter((e) => e.active).length, 0);

  tickAnimalNames(s, 3.0);
  assert.equal(s.animalNames!.length, 2, 'should still be waiting at 3 s');

  // cWait comes on screen; cDrop stays off screen
  const partialGeom = new Map([
    [1, { sx: 400, sy: 300, radius: 36, textW: 80, textH: 20 }],
    [2, { sx: 1300, sy: 300, radius: 36, textW: 80, textH: 20 }],
  ]);
  activateWaitingAnimalNames(s.animalNames!, partialGeom, 1280, 800, 80, 40, []);
  const activeEntry = s.animalNames!.find((e) => e.creatureUid === 1)!;
  assert.equal(activeEntry.active, true);
  assert.equal(activeEntry.elapsedSec, 0, 'gets full 3.5 s starting when visible');

  // Verify fade envelope
  assert.equal(animalNameAlpha(0), 0);
  assert.ok(animalNameAlpha(0.1) > 0 && animalNameAlpha(0.1) < 1);
  assert.equal(animalNameAlpha(1.5), 1);
  assert.ok(animalNameAlpha(3.4) > 0 && animalNameAlpha(3.4) < 1);
  assert.equal(animalNameAlpha(3.5), 0);

  // cWait expires at 3.5 s; cDrop stays until 8 s total wait
  tickAnimalNames(s, ANIMAL_NAME_LIFETIME_SEC);
  assert.equal(s.animalNames!.find((e) => e.creatureUid === 1), undefined);
  assert.ok(s.animalNames!.find((e) => e.creatureUid === 2), 'still waiting at 6.5 s');

  tickAnimalNames(s, ANIMAL_NAME_MAX_WAIT_SEC - 6.5 + 0.1);
  assert.equal(s.animalNames!.find((e) => e.creatureUid === 2), undefined, 'dropped after 8 s');
});

test('5. No animal name in popups except DANGER!; hero words stay without a target', () => {
  const s = makeState('seal');
  const runtime = createSimRuntime();
  const cSeal = makeCreature(1, byId('southern_elephant_seal'), 610, 118);
  const cOrca = makeCreature(2, byId('orca'), 630, 100);
  const cDumbo = makeCreature(3, byId('dumbo'), 650, 118);
  s.creatures = [cSeal, cOrca, cDumbo];

  addPopup(s, s.whale.x, s.whale.depth, 'WHOOSH!', '#e0f2fe');
  updateWildlife(s, 0.016, { viewportWidth: 1280, pxPerMeter: 4 }, runtime, [], () => 0.5);

  const popupTexts = s.popups.map((p) => p.text);
  assert.ok(popupTexts.includes('WHOOSH!'));
  assert.equal(s.popups.find((p) => p.text === 'WHOOSH!')?.target, undefined);
  assert.ok(popupTexts.includes('DANGER!'));
  assert.deepEqual(s.popups.find((p) => p.text === 'DANGER!')?.target, { kind: 'creature', uid: 2 });
  assert.ok(!popupTexts.includes('Sleeping seal!'));
  assert.ok(!popupTexts.includes('Dumbo octopus!'));

  const nameTexts = s.animalNames!.map((n) => n.text);
  assert.ok(nameTexts.includes('Sleeping seal!'));
  assert.ok(nameTexts.includes('Dumbo octopus!'));
});

test('6. An animal that starts a spotlight gets no name', () => {
  const s = makeState('whale');
  const runtime = createSimRuntime();
  s.whale.depth = 400;
  const cLantern = makeCreature(10, byId('lanternfish'), 660, 405);
  s.creatures = [cLantern];

  updateWildlife(s, 0.016, { viewportWidth: 1280, pxPerMeter: 4 }, runtime, [], () => 0.5);
  assert.equal(s.activeSpotlight?.id, 'lanternfish_counter_illum');
  assert.equal(s.animalNames!.length, 0, 'no name when spotlight starts');
  assert.equal(s.popups.length, 0, 'no popup when spotlight starts');
});

test('7. Place: above, else below, else wait; side stays locked and circle scales >= 24 px', () => {
  assert.equal(computeAnimalCircleRadius(10, 0.5), 24);
  assert.equal(computeAnimalCircleRadius(30, 1.5), 57);

  // Clear above -> picks above
  const p1 = pickAnimalNameSide(400, 300, 36, 90, 20, 1280, 800, 80, 40, []);
  assert.equal(p1?.side, 'above');

  // Block above -> picks below
  const blockAbove = [{ x: 350, y: 230, w: 120, h: 30 }];
  const p2 = pickAnimalNameSide(400, 300, 36, 90, 20, 1280, 800, 80, 40, blockAbove);
  assert.equal(p2?.side, 'below');

  // Block both -> returns null (keep waiting)
  const blockBoth = [
    { x: 350, y: 230, w: 120, h: 30 },
    { x: 350, y: 340, w: 120, h: 30 },
  ];
  const p3 = pickAnimalNameSide(400, 300, 36, 90, 20, 1280, 800, 80, 40, blockBoth);
  assert.equal(p3, null);

  // Once side is locked, re-running activateWaitingAnimalNames never flips it
  const s = makeState();
  const c = makeCreature(1, byId('dumbo'), 500, 100);
  s.creatures = [c];
  queueAnimalName(s, c, '#5bf5c8');
  const geom = new Map([[1, { sx: 400, sy: 300, radius: 36, textW: 90, textH: 20 }]]);
  activateWaitingAnimalNames(s.animalNames!, geom, 1280, 800, 80, 40, []);
  assert.equal(s.animalNames![0]!.side, 'above');
  activateWaitingAnimalNames(s.animalNames!, geom, 1280, 800, 80, 40, blockAbove);
  assert.equal(s.animalNames![0]!.side, 'above', 'side never changes while showing');
});

test('8. Wider highlight range queues distant animals; each species highlights only once per dive', () => {
  const s = makeState('whale');
  s.highlightedSpecies = new Set();
  const runtime = createSimRuntime();
  // Distant penguin outside encounter range (maxDx = 195), inside wider highlight range
  const cFar1 = makeCreature(21, byId('penguin'), 950, 150);
  const cFar2 = makeCreature(22, byId('penguin'), 980, 155);
  s.creatures = [cFar1, cFar2];

  updateWildlife(s, 0.016, { viewportWidth: 1280, viewportHeight: 800, pxPerMeter: 4 }, runtime, [], () => 0.5);
  assert.equal(cFar1.interacted, false, 'distant penguin does not trigger encounter effects');
  assert.equal(s.animalNames!.length, 2);

  const geom = new Map([
    [21, { sx: 400, sy: 300, radius: 36, textW: 80, textH: 20 }],
    [22, { sx: 700, sy: 300, radius: 36, textW: 80, textH: 20 }],
  ]);
  activateWaitingAnimalNames(s.animalNames!, geom, 1280, 800, 80, 40, [], s.highlightedSpecies);
  assert.equal(s.highlightedSpecies.has('penguin'), true);
  assert.equal(s.animalNames!.filter((e) => e.active).length, 1, 'only one penguin shows');

  // Tick drops the duplicate waiting entry once penguin is already marked shown
  tickAnimalNames(s, 0.05);
  assert.equal(s.animalNames!.length, 1);

  // Even a new penguin encountered later in the same dive will not highlight again
  const cLater = makeCreature(23, byId('penguin'), 610, 118);
  s.creatures.push(cLater);
  updateWildlife(s, 0.016, { viewportWidth: 1280, viewportHeight: 800, pxPerMeter: 4 }, runtime, [], () => 0.5);
  assert.equal(s.animalNames!.length, 1, 'no second penguin highlight in the same dive');
});

test('9. Removing an active creature starts the 3 s cooldown before the next name shows', () => {
  const s = makeState();
  const c1 = makeCreature(1, byId('dumbo'), 500, 100); // rarity 2
  const c2 = makeCreature(2, byId('penguin'), 520, 100); // rarity 6
  s.creatures = [c1, c2];
  queueAnimalName(s, c1, '#5bf5c8');
  queueAnimalName(s, c2, '#fecdd3');

  const geom = new Map([
    [1, { sx: 400, sy: 300, radius: 36, textW: 80, textH: 20 }],
    [2, { sx: 700, sy: 300, radius: 36, textW: 80, textH: 20 }],
  ]);
  activateWaitingAnimalNames(s.animalNames!, geom, 1280, 800, 80, 40, [], s.highlightedSpecies, s.animalNameCooldownSec ?? 0);
  assert.equal(s.animalNames!.find((e) => e.creatureUid === 1)?.active, true);

  // Active animal disappears -> cooldown begins
  s.creatures = [c2];
  tickAnimalNames(s, 0.1);
  assert.equal(s.animalNameCooldownSec, ANIMAL_NAME_COOLDOWN_SEC);

  // Blocked at 2.9 s, allowed after 3.0 s
  tickAnimalNames(s, 2.9);
  activateWaitingAnimalNames(s.animalNames!, geom, 1280, 800, 80, 40, [], s.highlightedSpecies, s.animalNameCooldownSec ?? 0);
  assert.equal(s.animalNames!.filter((e) => e.active).length, 0);

  tickAnimalNames(s, 0.2);
  activateWaitingAnimalNames(s.animalNames!, geom, 1280, 800, 80, 40, [], s.highlightedSpecies, s.animalNameCooldownSec ?? 0);
  assert.equal(s.animalNames!.find((e) => e.creatureUid === 2)?.active, true);
});
