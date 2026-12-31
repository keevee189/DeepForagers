import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createKameChallengesStore, generateKameChallenges, recordKameChallenge, type KameChallengeProgress,
} from '../../ts/kameChallenges.js';

test('partial progress round-trips and a third distinct event awards the stamp once', () => {
  const entries = new Map<string, string>();
  const getStorage = () => ({
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, json: string) => { entries.set(key, json); },
  });
  const first = createKameChallengesStore(getStorage);
  const initial: KameChallengeProgress = {
    experienceId: 'penguin', accepted: true, challenges: generateKameChallenges(true, false), completedIds: [],
  };
  const one = recordKameChallenge(initial, 'creature');
  assert.equal(recordKameChallenge(one, 'creature'), one);
  const two = recordKameChallenge(one, 'xray');
  first.save(two);
  const reloaded = createKameChallengesStore(getStorage);
  assert.deepEqual(reloaded.get('penguin'), two);
  assert.equal(two.stampAwardedAt, undefined);
  const date = new Date('2026-12-30T12:00:00.000Z');
  const stamped = recordKameChallenge(two, 'story', date);
  reloaded.save(stamped);
  assert.equal(first.get('penguin')?.stampAwardedAt, date.toISOString());
  assert.equal(recordKameChallenge(stamped, 'story'), stamped);
});
