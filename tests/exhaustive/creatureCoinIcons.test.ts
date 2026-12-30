import test from 'node:test';
import assert from 'node:assert/strict';
import { DIVER_ORDER } from '../../ts/divers.js';
import { createDiveTripState } from '../../ts/simEngine.js';
import { buildLiveSceneFactData, resolveSubjectFactData } from '../../ts/ui/sceneText.js';

test('every diver in DIVER_ORDER resolves to a non-empty emoji for unified header, card, and coin icons', () => {
  for (const diver of DIVER_ORDER) {
    const state = createDiveTripState(diver, 'typical');
    const live = buildLiveSceneFactData(state);
    assert.ok(live.emoji.trim().length > 0, `Expected non-empty live emoji for diver ${diver}`);
    const fact = resolveSubjectFactData(state, live.name);
    assert.ok(fact, `Expected fact data for diver ${diver}`);
    assert.ok(fact.emoji.trim().length > 0, `Expected non-empty fact emoji for diver ${diver}`);
  }
});
