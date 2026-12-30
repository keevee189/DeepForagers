import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WILDLIFE_CATALOG } from '../ts/content.js';
import { depthToScreenY } from '../ts/data.js';
import { spawnEpisodeWildlife } from '../ts/app/wildlife.js';
import { dvmSleepingPredatorPositions } from '../ts/episodes/dvm.js';
import {
  ANIMAL_NAME_COOLDOWN_SEC,
  activateWaitingAnimalNames,
  computeAnimalCircleRadius,
  pickAnimalNameSide,
} from '../ts/sim/animalNames.js';
import {
  ANIMAL_NAME_SPOTLIGHT_GAP_SEC,
  EPISODE_ANIMAL_NAME_BEATS,
} from '../ts/sim/episodeAnimalNames.js';
import { EPISODE_SPOTLIGHT_BEATS } from '../ts/sim/episodeSpotlights.js';
import { projectCreature25d } from '../ts/render/sceneMath.js';
import { createSimRuntime, stepSpotlight, triggerPhenomenonSpotlight } from '../ts/sim/runtime.js';
import { createEpisodeTripState } from '../ts/sim/tripState.js';
import { seekEpisodeToChapter, stepSimulation, episodeAnchorX } from '../ts/simEngine.js';
import type { SimulationState } from '../ts/types.js';

function makeRng(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function makeHost(state: SimulationState, viewportWidth: number) {
  let nextUid = 1;
  return {
    state,
    pxPerMeter: state.pxPerMeter,
    viewportWidth,
    allocCreatureUid: () => nextUid++,
  };
}

interface NameRecord {
  text: string;
  startSec: number;
  endSec: number;
}

interface SpotlightRecord {
  id: string;
  startSec: number;
  endSec: number;
}

function runDvm(
  viewportW: number,
  viewportH: number,
  diver: SimulationState['diver'] = 'whale',
  startChapter?: 0 | 1 | 2 | 3,
  simSpeed = 1
) {
  const rng = makeRng(123);
  const state = createEpisodeTripState('dvm', diver, {
    viewportWidth: viewportW,
    viewportHeight: viewportH,
    pxPerMeter: 4,
    rng,
  });
  const host = makeHost(state, viewportW);
  const anchorX = episodeAnchorX(viewportW);
  state.creatures = spawnEpisodeWildlife(host, 'dvm', anchorX);
  const runtime = createSimRuntime(1, rng);
  const env = { viewportWidth: viewportW, viewportHeight: viewportH, pxPerMeter: state.pxPerMeter, rng };

  if (startChapter !== undefined) {
    seekEpisodeToChapter(state, startChapter, env, runtime, { creatures: state.creatures });
  }

  const names: NameRecord[] = [];
  const spotlights: SpotlightRecord[] = [];
  const activeNameByKey = new Map<string, NameRecord>();
  let currentSpotlight: SpotlightRecord | null = null;
  let overlapFound = false;

  const realDt = 0.05;
  const maxSteps = Math.ceil(110 / (realDt * simSpeed));
  for (let i = 0; i < maxSteps && state.phase !== 'COMPLETE'; i++) {
    stepSimulation(state, realDt * simSpeed, env, runtime);
    stepSpotlight(state, realDt, runtime, env);

    const epElapsed = state.episode?.elapsed ?? 0;

    // Simulate renderer calling activateWaitingAnimalNames with real 2.5D projected geometry.
    const geom = new Map<number, { sx: number; sy: number; radius: number; textW: number; textH: number }>();
    const dvmPos =
      state.episode?.kind === 'dvm'
        ? dvmSleepingPredatorPositions(
            state.episode.anchorX - state.cameraX,
            (d) => depthToScreenY(d, state.cameraDepth, state.pxPerMeter, viewportH),
            state.time
          )
        : null;

    for (const entry of state.animalNames ?? []) {
      if (entry.storyTarget && dvmPos) {
        const t = dvmPos.targets[entry.storyTarget.key as keyof typeof dvmPos.targets];
        if (t) {
          geom.set(entry.creatureUid, {
            sx: t.x,
            sy: t.y,
            radius: t.radiusPx,
            textW: entry.text.length * 9 + 6,
            textH: 20,
          });
        }
      } else {
        const c = state.creatures.find((cr) => cr.uid === entry.creatureUid);
        if (c) {
          const { depthInfo, sx } = projectCreature25d(c, state.cameraX, viewportW);
          const sy = depthToScreenY(c.depth, state.cameraDepth, state.pxPerMeter, viewportH);
          geom.set(entry.creatureUid, {
            sx,
            sy,
            radius: computeAnimalCircleRadius(c.data.size, depthInfo.scale),
            textW: entry.text.length * 9 + 6,
            textH: 20,
          });
        }
      }
    }

    state.highlightedSpecies ??= new Set();
    const spotlightBlocked =
      state.activeSpotlight !== null || (state.animalNameSpotlightCooldownSec ?? 0) > 0;
    activateWaitingAnimalNames(
      state.animalNames ?? [],
      geom,
      viewportW,
      viewportH,
      80,
      120,
      [],
      state.highlightedSpecies,
      state.animalNameCooldownSec ?? 0,
      spotlightBlocked
    );

    const activeNames = (state.animalNames ?? []).filter((e) => e.active);
    if (activeNames.length > 1) overlapFound = true;
    if (activeNames.length > 0 && state.activeSpotlight !== null) overlapFound = true;

    for (const e of activeNames) {
      const k = e.storyKey ?? String(e.creatureUid);
      if (!activeNameByKey.has(k)) {
        const rec: NameRecord = { text: e.text, startSec: epElapsed, endSec: epElapsed };
        activeNameByKey.set(k, rec);
        names.push(rec);
      } else {
        activeNameByKey.get(k)!.endSec = epElapsed;
      }
    }
    for (const [k] of [...activeNameByKey]) {
      if (!activeNames.some((e) => (e.storyKey ?? String(e.creatureUid)) === k)) {
        activeNameByKey.delete(k);
      }
    }

    if (state.activeSpotlight) {
      if (!currentSpotlight || currentSpotlight.id !== state.activeSpotlight.id) {
        currentSpotlight = { id: state.activeSpotlight.id, startSec: epElapsed, endSec: epElapsed };
        spotlights.push(currentSpotlight);
      } else {
        currentSpotlight.endSec = epElapsed;
      }
    } else {
      currentSpotlight = null;
    }
  }

  return { names, spotlights, overlapFound };
}

function assertGaps(names: NameRecord[], spotlights: SpotlightRecord[], label: string): void {
  for (let i = 1; i < names.length; i++) {
    const gap = names[i]!.startSec - names[i - 1]!.endSec;
    assert.ok(
      gap >= ANIMAL_NAME_COOLDOWN_SEC - 0.12,
      `${label}: gap between "${names[i - 1]!.text}" and "${names[i]!.text}" was ${gap.toFixed(2)}s (< ${ANIMAL_NAME_COOLDOWN_SEC}s)`
    );
  }
  for (const n of names) {
    for (const s of spotlights) {
      const before = s.startSec - n.endSec;
      const after = n.startSec - s.endSec;
      const separated = before >= ANIMAL_NAME_SPOTLIGHT_GAP_SEC - 0.12 || after >= ANIMAL_NAME_SPOTLIGHT_GAP_SEC - 0.12;
      assert.ok(
        separated,
        `${label}: name "${n.text}" [${n.startSec.toFixed(2)}..${n.endSec.toFixed(2)}] too close to spotlight "${s.id}" [${s.startSec.toFixed(2)}..${s.endSec.toFixed(2)}]`
      );
    }
  }
}

test('1. DVM at 1280x800: five names in order, no overlap, 3 s between names, 0.5 s to spotlights', () => {
  const { names, spotlights, overlapFound } = runDvm(1280, 800);
  assert.equal(overlapFound, false, 'never two highlights at once');
  assert.deepEqual(
    names.map((n) => n.text),
    [
      'Lanternfish',
      'Sleeping sperm whale',
      'Sleeping penguins',
      'Sleeping leopard seal',
      'Sleeping orca',
    ]
  );
  assert.ok(
    !spotlights.some((s) => s.id === 'dvm_sleeping_predators'),
    'Snoozing Top Predators is off on desktop'
  );
  assert.ok(
    !spotlights.some((s) => s.id === 'lanternfish_counter_illum' || s.id === 'burglar_alarm'),
    'encounter spotlights are off in dvm'
  );
  assertGaps(names, spotlights, '1280x800');
});

test('2. DVM at 768x1024: the same five names in order with valid gaps', () => {
  const { names, spotlights, overlapFound } = runDvm(768, 1024);
  assert.equal(overlapFound, false);
  assert.deepEqual(
    names.map((n) => n.text),
    [
      'Lanternfish',
      'Sleeping sperm whale',
      'Sleeping penguins',
      'Sleeping leopard seal',
      'Sleeping orca',
    ]
  );
  assert.ok(!spotlights.some((s) => s.id === 'dvm_sleeping_predators'));
  assertGaps(names, spotlights, '768x1024');
});

test('3. DVM at 390x844: Lanternfish & Sleeping sperm whale only; Snoozing Top Predators at ~66 s', () => {
  const { names, spotlights, overlapFound } = runDvm(390, 844);
  assert.equal(overlapFound, false);
  assert.deepEqual(
    names.map((n) => n.text),
    ['Lanternfish', 'Sleeping sperm whale']
  );
  const sleeping = spotlights.find((s) => s.id === 'dvm_sleeping_predators');
  assert.ok(sleeping, 'Snoozing Top Predators runs on upright phone');
  assert.ok(sleeping.startSec >= 65.5 && sleeping.startSec <= 67.0, `unexpected start ${sleeping.startSec}`);
  assertGaps(names, spotlights, '390x844');
});

test('4. DVM at 844x390: Lanternfish only; Snoozing Top Predators at ~66 s', () => {
  const { names, spotlights, overlapFound } = runDvm(844, 390);
  assert.equal(overlapFound, false);
  assert.deepEqual(
    names.map((n) => n.text),
    ['Lanternfish']
  );
  const sleeping = spotlights.find((s) => s.id === 'dvm_sleeping_predators');
  assert.ok(sleeping, 'Snoozing Top Predators runs on landscape phone');
  assert.ok(sleeping.startSec >= 65.5 && sleeping.startSec <= 67.0, `unexpected start ${sleeping.startSec}`);
  assertGaps(names, spotlights, '844x390');
});

test('5. DVM with whale and seal heroes: no spotlight starts more than 0.5 s after its planned time', () => {
  for (const diver of ['whale', 'seal'] as const) {
    const { spotlights } = runDvm(1280, 800, diver);
    for (const beat of EPISODE_SPOTLIGHT_BEATS) {
      if (beat.episode !== 'dvm' || beat.phonesOnly) continue;
      const found = spotlights.find((s) => s.id === beat.featureKey);
      assert.ok(found, `${diver}: missing spotlight ${beat.featureKey}`);
      assert.ok(
        found.startSec <= beat.minElapsedSec + 0.5,
        `${diver}: spotlight ${beat.featureKey} started at ${found.startSec.toFixed(2)}s (> ${(beat.minElapsedSec + 0.5).toFixed(2)}s)`
      );
    }
  }
});

test('6. Jump to chapter 3 and back: right names come, none twice in one pass', () => {
  const rng = makeRng(7);
  const state = createEpisodeTripState('dvm', 'whale', {
    viewportWidth: 1280,
    viewportHeight: 800,
    pxPerMeter: 4,
    rng,
  });
  const host = makeHost(state, 1280);
  state.creatures = spawnEpisodeWildlife(host, 'dvm', episodeAnchorX(1280));
  const runtime = createSimRuntime(1, rng);
  const env = { viewportWidth: 1280, viewportHeight: 800, pxPerMeter: state.pxPerMeter, rng };

  // Jump forward to Chapter 2 (index 2, "chapter 3" in 1-based naming, 50 s)
  seekEpisodeToChapter(state, 2, env, runtime, { creatures: state.creatures });
  const shown = state.highlightedSpecies ?? new Set();
  assert.ok(shown.has('dvm_lanternfish'), 'past beat skipped after jump forward');
  assert.ok(shown.has('dvm_sleeping_sperm_whale'), 'past beat skipped after jump forward');
  assert.ok(shown.has('dvm_sleeping_penguins'), 'past beat skipped after jump forward');
  assert.ok(!shown.has('dvm_sleeping_leopard_seal'), 'upcoming beat available after jump forward');
  assert.ok(!shown.has('dvm_sleeping_orca'), 'upcoming beat available after jump forward');

  // Step forward from Chapter 2 and verify only the two remaining names show, once each.
  const ch2Run = runDvm(1280, 800, 'whale', 2);
  assert.equal(ch2Run.overlapFound, false);
  assert.deepEqual(
    ch2Run.names.map((n) => n.text),
    ['Sleeping leopard seal', 'Sleeping orca']
  );

  // Jump back to Chapter 0 (0 s): all 5 beats are available again and show once each.
  seekEpisodeToChapter(state, 0, env, runtime, { creatures: state.creatures });
  for (const beat of EPISODE_ANIMAL_NAME_BEATS.filter((b) => b.episode === 'dvm')) {
    assert.ok(!state.highlightedSpecies?.has(beat.key), `${beat.key} available again after jump back`);
  }
  const ch0Run = runDvm(1280, 800, 'whale', 0);
  assert.equal(ch0Run.overlapFound, false);
  assert.deepEqual(
    ch0Run.names.map((n) => n.text),
    [
      'Lanternfish',
      'Sleeping sperm whale',
      'Sleeping penguins',
      'Sleeping leopard seal',
      'Sleeping orca',
    ]
  );
});

test('9. Activating a spotlight clears any active animal name and starts the 3 s cooldown (also at 1.5x/2x)', () => {
  const rng = makeRng(11);
  const state = createEpisodeTripState('dvm', 'whale', {
    viewportWidth: 1280,
    viewportHeight: 800,
    pxPerMeter: 4,
    rng,
  });
  const runtime = createSimRuntime(1, rng);
  state.animalNames = [
    {
      creatureUid: -1001,
      creatureId: 'dvm_sleeping_sperm_whale',
      storyKey: 'dvm_sleeping_sperm_whale',
      storyTarget: { episode: 'dvm', key: 'sperm_whale_deep', radiusPx: 44 },
      text: 'Sleeping sperm whale',
      color: '#c4b5fd',
      rarity: 1,
      active: true,
      waitSec: 0,
      elapsedSec: 1.0,
      side: 'above',
      distPx: 0,
    },
  ];
  state.animalNameCooldownSec = 0;

  triggerPhenomenonSpotlight(state, runtime, [], {
    id: 'dvm_krill_vanguard',
    badgeText: 'Krill Swarm Leads Ascent',
    accent: '#ff9aa2',
    radiusPx: 82,
    anchor: { kind: 'episode_feature', episode: 'dvm', featureKey: 'dvm_krill_vanguard' },
    priority: 'high',
    storyMode: 'chapter_sync',
    category: 'episode',
    storyIcon: '',
    storyPhase: '',
    storyTitle: '',
    storyText: '',
  });

  assert.equal(state.animalNames.filter((e) => e.active).length, 0, 'active animal name cleared');
  assert.equal(state.animalNameCooldownSec, ANIMAL_NAME_COOLDOWN_SEC, '3 s cooldown started');

  // Verify zero overlap across full DVM runs at 1.5x and 2x simulation speed
  assert.equal(runDvm(1280, 800, 'whale', undefined, 1.5).overlapFound, false, '1.5x has no overlap');
  assert.equal(runDvm(1280, 800, 'whale', undefined, 2).overlapFound, false, '2x has no overlap');
});

test('7. Every ID requested by spawnEpisodeWildlife() exists in WILDLIFE_CATALOG for all stories', () => {
  const catalogIds = new Set(WILDLIFE_CATALOG.map((w) => w.id));
  const src = fs.readFileSync(new URL('../../ts/app/wildlife.ts', import.meta.url), 'utf8');
  const requested = [...src.matchAll(/pushItem\(\s*'([^']+)'/g)].map((m) => m[1]!);
  assert.ok(requested.length > 0, 'found pushItem calls in ts/app/wildlife.ts');
  const missing = [...new Set(requested.filter((id) => !catalogIds.has(id)))];
  assert.deepEqual(missing, []);
});

test('8. Story without a list (brinicle) still gets automatic names with the 3 s break', () => {
  const rng = makeRng(9);
  const state = createEpisodeTripState('brinicle', 'weddell', {
    viewportWidth: 1280,
    viewportHeight: 800,
    pxPerMeter: 4,
    rng,
  });
  const host = makeHost(state, 1280);
  state.creatures = spawnEpisodeWildlife(host, 'brinicle', episodeAnchorX(1280));
  const runtime = createSimRuntime(1, rng);
  const env = { viewportWidth: 1280, viewportHeight: 800, pxPerMeter: state.pxPerMeter, rng };

  let sawQueuedName = false;
  let sawCooldown = false;
  const dt = 0.1;
  for (let i = 0; i < 400 && state.phase !== 'COMPLETE'; i++) {
    stepSimulation(state, dt, env, runtime);
    stepSpotlight(state, dt, runtime, env);
    if ((state.animalNames?.length ?? 0) > 0) sawQueuedName = true;
    const geom = new Map<number, { sx: number; sy: number; radius: number; textW: number; textH: number }>();
    for (const e of state.animalNames ?? []) {
      geom.set(e.creatureUid, { sx: 640, sy: 400, radius: 36, textW: 80, textH: 20 });
    }
    activateWaitingAnimalNames(
      state.animalNames ?? [],
      geom,
      1280,
      800,
      80,
      120,
      [],
      state.highlightedSpecies,
      state.animalNameCooldownSec ?? 0,
      state.activeSpotlight !== null || (state.animalNameSpotlightCooldownSec ?? 0) > 0
    );
    if ((state.animalNameCooldownSec ?? 0) >= ANIMAL_NAME_COOLDOWN_SEC - 0.15) {
      sawCooldown = true;
    }
  }
  assert.equal(sawQueuedName, true, 'brinicle still queues automatic animal names');
  assert.equal(sawCooldown, true, 'brinicle still enforces the 3 s cooldown');
});

test('10. Active animal name flips or hides when an obstacle blocks its preferred side (G.261230173055)', () => {
  // Shrimp at (520, 210) on 844×390 landscape phone, radius 30, label "Vent shrimp!" ~100×18.
  const keepBelow = pickAnimalNameSide(520, 210, 30, 100, 18, 844, 390, 56, 48, [], 'below');
  assert.equal(keepBelow?.side, 'below', 'keeps preferredSide when clear');

  // Place a badge matching the "380°C • 241 atm (No Boil!)" pill directly over the below label rect.
  const pillObstacle = { x: 460, y: 242, w: 220, h: 32 };
  const flipped = pickAnimalNameSide(
    520,
    210,
    30,
    100,
    18,
    844,
    390,
    56,
    48,
    [pillObstacle],
    'below'
  );
  assert.equal(flipped?.side, 'above', 'flips to above when below is blocked by a scene exclusion');

  // Block both above and below → returns null so the label is hidden rather than overlapping.
  const topObstacle = { x: 460, y: 150, w: 220, h: 32 };
  const blocked = pickAnimalNameSide(
    520,
    210,
    30,
    100,
    18,
    844,
    390,
    56,
    48,
    [pillObstacle, topObstacle],
    'below'
  );
  assert.equal(blocked, null, 'returns null when both sides are blocked');
});
