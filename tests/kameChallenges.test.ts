import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  generateKameChallenges, KameChallengeSession, recordKameChallenge,
  shouldOfferKameChallenge, useLocalCuriosity, type KameChallengeProgress,
} from '../ts/kameChallenges.js';
import { ALL_EXPERIENCE_IDS } from '../ts/passportStore.js';

test('Kame invites only on the second eligible launch or later, once per session', () => {
  const eligible = {
    settingEnabled: true,
    alreadyCompletedForEpisode: false,
    isCinemaHudOverride: false,
    isTestMode: false,
    isHighlightsMode: false,
  };
  const session = new KameChallengeSession();
  assert.equal(session.start({ ...eligible, isHighlightsMode: true }), false);
  assert.equal(session.start(eligible), false);
  assert.equal(session.start({ ...eligible, settingEnabled: false }), false);
  assert.equal(session.start({ ...eligible, isCinemaHudOverride: true }), false);
  assert.equal(session.start({ ...eligible, isTestMode: true }), false);
  assert.equal(session.start({ ...eligible, alreadyCompletedForEpisode: true }), false);
  assert.equal(shouldOfferKameChallenge({
    ...eligible,
    isCinemaHudOverride: new URLSearchParams('?hud=1').get('hud') === '0',
    episodesStartedThisSession: 2,
    challengeOfferedThisSession: false,
  }), true);
  assert.equal(session.start(eligible, true), false);
  assert.equal(session.start(eligible), true);
  assert.equal(session.start(eligible), false);
});

test('all 32 experiences get three offline-completable challenges', () => {
  assert.equal(ALL_EXPERIENCE_IDS.length, 32);
  for (const experienceId of ALL_EXPERIENCE_IDS) {
    const online: KameChallengeProgress = {
      experienceId, accepted: true, challenges: generateKameChallenges(true, true), completedIds: [],
    };
    assert.deepEqual(online.challenges.map(({ id }) => id), ['creature', 'xray', 'question']);
    const offline = useLocalCuriosity(online);
    assert.deepEqual(offline.challenges, generateKameChallenges(true, false));
    assert.deepEqual(offline.challenges.map(({ id }) => id), ['creature', 'xray', 'story']);
    for (const hasXray of [true, false]) {
      let value = { ...offline, challenges: generateKameChallenges(hasXray, false) };
      for (const { id } of value.challenges) value = recordKameChallenge(value, id);
      assert.equal(value.completedIds.length, 3, experienceId);
      assert.ok(value.stampAwardedAt);
    }
  }
});
