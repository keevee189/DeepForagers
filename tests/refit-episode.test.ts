import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createEpisodeTripState, createSimRuntime, refitEpisodeToScreen, seekEpisodeToSec, stepSimulation } from '../ts/simEngine.js';
import { computeGannetPlungeKinematics, gannetCameraAltM } from '../ts/episodes.js';
import { SCREENSAVER_CLIPS } from '../ts/screensaver.js';
import type { PhenomenonSpotlight, RareEpisodeId, SimulationState } from '../ts/types.js';

const PX = 4.5;
const seeded = (): (() => number) => {
  let seed = 7;
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
};

/** Numbers within half a pixel count as equal: positions that ease towards a goal differ by rounding only. */
function assertSame(a: unknown, b: unknown, path: string): void {
  if (typeof a === 'number' && typeof b === 'number') {
    assert.ok(Math.abs(a - b) <= 0.5 || Object.is(a, b), `${path}: turned ${a}, opened that way ${b}`);
  } else if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      assertSame((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key], `${path}.${key}`);
    }
  } else assert.deepEqual(a, b, path);
}

/** `plans/features/phone-view` §3: a turned phone shows the story as if it had been opened that way. */
describe('turning the phone during a story', () => {
  const at = (id: RareEpisodeId, width: number, sec: number): SimulationState => {
    const rng = seeded();
    const runtime = createSimRuntime(0, rng);
    const state = createEpisodeTripState(id, 'whale', { viewportWidth: width, pxPerMeter: PX, rng });
    seekEpisodeToSec(state, id, sec, { viewportWidth: width, pxPerMeter: PX, rng }, runtime);
    return state;
  };

  for (const id of Object.keys(SCREENSAVER_CLIPS) as RareEpisodeId[]) {
    it(`${id}: is placed as if it had been opened that way, also while paused`, () => {
      for (const sec of [3, 40, 70, 90]) {
        for (const [from, to] of [[390, 844], [844, 390]] as const) {
          const turned = at(id, from, sec);
          refitEpisodeToScreen(turned, createSimRuntime(0), to);
          const opened = at(id, to, sec);
          assertSame(turned.episode, opened.episode, `${id} ${from}→${to} at ${sec} s`);
          assert.equal(turned.cameraX, 0);
          if (id !== 'dvm') assertSame(turned.whale.x, opened.whale.x, `${id} ${from}→${to} at ${sec} s: hero`);
        }
      }
    });
  }

  it('moves everything in the water along, and does nothing in a dive or at the same width', () => {
    const state = at('brinicle', 390, 10);
    const runtime = createSimRuntime(0);
    state.popups = [{ x: 100, depth: 5, text: 'a', color: '#fff', life: 1 }];
    const spot = (anchor: PhenomenonSpotlight['anchor']): PhenomenonSpotlight => ({ anchor }) as PhenomenonSpotlight;
    state.activeSpotlight = spot({ kind: 'world', x: 120, depth: 5 });
    runtime.pendingSpotlight = spot({ kind: 'creature', creatureId: 'krill', fallbackX: 140, fallbackDepth: 6 });
    const before = structuredClone({ whale: state.whale });
    const dx = 844 * 0.56 - 260;
    refitEpisodeToScreen(state, runtime, 844);
    assertSame([state.popups[0]!.x, state.whale.x], [100 + dx, before.whale.x + dx], 'moved');
    assertSame(state.activeSpotlight.anchor, { kind: 'world', x: 120 + dx, depth: 5 }, 'the spotlight moves along');
    assertSame(runtime.pendingSpotlight.anchor, { kind: 'creature', creatureId: 'krill', fallbackX: 140 + dx, fallbackDepth: 6 }, 'and so does the next one');
    state.activeSpotlight = runtime.pendingSpotlight = null;
    refitEpisodeToScreen(state, runtime, 844);
    assertSame(state.whale.x, before.whale.x + dx, 'not moved twice');
    refitEpisodeToScreen(state, runtime, 390);
    assertSame(state.whale.x, before.whale.x, 'back again');
    assert.doesNotThrow(() => stepSimulation(state, 0.05, { viewportWidth: 390, pxPerMeter: PX }, runtime));
  });
});

describe('Cape Gannet on a sideways phone', () => {
  it('keeps the bird under the top bar in every chapter, without jumps, and leaves taller screens alone', () => {
    for (const h of [320, 375, 390, 430]) {
      let last: number | null = null;
      for (let t = 0; t <= 96; t += 0.02) {
        const k = computeGannetPlungeKinematics(t);
        const y = h * 0.44 - (k.altM - gannetCameraAltM(k.cameraAltM, k.altM, k.scenePxPerM, h)) * k.scenePxPerM;
        assert.ok(y >= 90 && y <= h, `${h} px high at ${t.toFixed(2)} s: the bird is at ${y.toFixed(0)}`);
        if (last !== null && t > 0.1 && t < 33) assert.ok(Math.abs(y - last) < 6, `${h} px high at ${t.toFixed(2)} s: a jump`);
        last = y;
      }
    }
    for (const h of [568, 800]) assert.equal(gannetCameraAltM(12, 29, 18, h), 12);
  });
});
