import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ALL_EXPERIENCE_IDS,
  computeMedal,
  parsePassportState,
  PassportStore,
} from '../ts/passportStore.js';

test('ALL_EXPERIENCE_IDS includes all 32 experiences (8 divers + 24 episodes)', () => {
  assert.equal(ALL_EXPERIENCE_IDS.length, 32);
  assert.equal(new Set(ALL_EXPERIENCE_IDS).size, 32);
  assert.ok(ALL_EXPERIENCE_IDS.includes('penguin'));
  assert.ok(ALL_EXPERIENCE_IDS.includes('brinicle'));
});

test('computeMedal enforces Bronze (6-7/10), Silver (8-9/10), Gold (10/10)', () => {
  assert.equal(computeMedal(0, 10), 'none');
  assert.equal(computeMedal(5, 10), 'none');
  assert.equal(computeMedal(6, 10), 'bronze');
  assert.equal(computeMedal(7, 10), 'bronze');
  assert.equal(computeMedal(8, 10), 'silver');
  assert.equal(computeMedal(9, 10), 'silver');
  assert.equal(computeMedal(10, 10), 'gold');
  assert.equal(computeMedal(11, 10), 'gold');
  assert.equal(computeMedal(5, 0), 'none');
});

test('PassportStore preserves bestScore and highest medal on lower-score retake', () => {
  const store = new PassportStore();
  store.reset();

  const first = store.recordEpisodeQuizScore('penguin', 10, 10, 1000);
  assert.equal(first.visited, true);
  assert.equal(first.lastScore, 10);
  assert.equal(first.bestScore, 10);
  assert.equal(first.medal, 'gold');

  const retake = store.recordEpisodeQuizScore('penguin', 6, 10, 2000);
  assert.equal(retake.lastScore, 6);
  assert.equal(retake.bestScore, 10);
  assert.equal(retake.medal, 'gold');
});

test('PassportStore idempotency: repeated visits and species spotting do not duplicate', () => {
  const store = new PassportStore();
  store.reset();

  store.recordEpisodeVisit('penguin', 100);
  store.recordEpisodeVisit('penguin', 200);
  assert.equal(store.getEpisodeRecord('penguin')?.updatedAt, 100);

  assert.equal(store.recordSpeciesSpotted('seal'), true);
  assert.equal(store.recordSpeciesSpotted('seal'), false);
  assert.equal(store.recordSpeciesSpotted('   '), false);

  const summary = store.getPassportSummary();
  assert.equal(summary.visitedCount, 1);
  assert.equal(summary.spottedSpeciesCount, 1);
  assert.deepEqual(summary.earnedIds, ['penguin']);
});

test('parsePassportState tolerates corrupt JSON and partial/tri-state records', () => {
  assert.deepEqual(parsePassportState(null), { version: 1, episodes: {}, spottedSpecies: [] });
  assert.deepEqual(parsePassportState('{bad json'), { version: 1, episodes: {}, spottedSpecies: [] });

  const parsed = parsePassportState(
    JSON.stringify({
      version: 1,
      episodes: {
        penguin: { visited: true, lastScore: 8, medal: 'silver' },
        unknown_id: { visited: true, medal: 'gold' },
      },
      spottedSpecies: ['seal', 'seal', '', 42, 'orca'],
    })
  );

  assert.equal(parsed.episodes.penguin?.visited, true);
  assert.equal(parsed.episodes.penguin?.bestScore, 8);
  assert.equal(parsed.episodes.penguin?.medal, 'silver');
  assert.equal((parsed.episodes as Record<string, unknown>).unknown_id, undefined);
  assert.deepEqual(parsed.spottedSpecies, ['seal', 'orca']);
});

test('PassportStore.seedTestModeIfEmpty populates missing experiences while preserving existing earned medals', () => {
  const store = new PassportStore();
  store.reset();
  store.recordEpisodeQuizScore('penguin', 8, 10, 1000);

  assert.equal(store.seedTestModeIfEmpty(5000), true);
  assert.equal(store.getEpisodeRecord('penguin')?.bestScore, 8);
  assert.equal(store.getEpisodeRecord('penguin')?.medal, 'silver');

  const summary = store.getPassportSummary();
  assert.equal(summary.visitedCount, 32);
  assert.equal(summary.totalExperiences, 32);
  assert.equal(summary.completionPercent, 100);
  assert.ok(summary.goldCount > 0 && summary.silverCount > 0 && summary.bronzeCount > 0);
  assert.ok(summary.spottedSpeciesCount > 0);

  // Calling again when all 32 are already present is a no-op
  assert.equal(store.seedTestModeIfEmpty(6000), false);
});
