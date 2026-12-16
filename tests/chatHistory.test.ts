import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  buildPair,
  CHAT_HISTORY_PAIR_CAP,
  groupIntoPairs,
  MAX_MESSAGE_CONTENT_CHARS,
  pairsToDrop,
  recentTurnsForContext,
  type ChatHistoryMessage,
} from '../ts/chatHistory.js';
import { ChatHistoryStore } from '../ts/chatHistoryStore.js';

describe('local chat history pure core', () => {
  it('buildPair creates linked user and gemini records with deterministic ordering', () => {
    const now = new Date('2026-12-16T12:00:00.000Z');
    const [u, g] = buildPair('episode:whale_fall', '  How deep?  ', '  About 1,800 m.  ', 'text', 'Sperm Whale', now);
    assert.equal(u.experience_key, 'episode:whale_fall');
    assert.equal(g.experience_key, 'episode:whale_fall');
    assert.equal(u.turn_id, g.turn_id);
    assert.equal(u.role, 'user');
    assert.equal(g.role, 'gemini');
    assert.equal(u.mode, 'text');
    assert.equal(g.mode, 'text');
    assert.equal(u.content, 'How deep?');
    assert.equal(g.content, 'About 1,800 m.');
    assert.equal(u.subject_name, 'Sperm Whale');
    assert.ok(g.created_at >= u.created_at);
  });

  it('buildPair clamps oversized content to MAX_MESSAGE_CONTENT_CHARS', () => {
    const longText = 'a'.repeat(MAX_MESSAGE_CONTENT_CHARS + 500);
    const [u, g] = buildPair('diver:sperm_whale', longText, longText, 'voice');
    assert.equal(u.content.length, MAX_MESSAGE_CONTENT_CHARS);
    assert.equal(g.content.length, MAX_MESSAGE_CONTENT_CHARS);
  });

  it('groupIntoPairs drops orphaned half-pairs and sorts oldest-first', () => {
    const [u1, g1] = buildPair('diver:sperm_whale', 'Q1', 'A1', 'text', undefined, new Date('2026-12-16T10:00:00.000Z'));
    const [u2, g2] = buildPair('diver:sperm_whale', 'Q2', 'A2', 'voice', undefined, new Date('2026-12-16T11:00:00.000Z'));
    const [orphanUser] = buildPair('diver:sperm_whale', 'Orphan Q', 'Unused', 'text', undefined, new Date('2026-12-16T10:30:00.000Z'));
    const [, orphanGemini] = buildPair('diver:sperm_whale', 'Unused', 'Orphan A', 'text', undefined, new Date('2026-12-16T10:45:00.000Z'));

    const pairs = groupIntoPairs([g2, orphanUser, u1, orphanGemini, u2, g1]);
    assert.equal(pairs.length, 2);
    assert.equal(pairs[0]?.question.content, 'Q1');
    assert.equal(pairs[1]?.question.content, 'Q2');
    assert.equal(pairs[1]?.mode, 'voice');
  });

  it('pairsToDrop trims oldest pairs beyond cap', () => {
    const pairs = [];
    for (let i = 0; i < CHAT_HISTORY_PAIR_CAP + 3; i++) {
      const t = new Date(Date.UTC(2026, 11, 16, 0, i, 0));
      const [u, g] = buildPair('diver:sperm_whale', `Q${i}`, `A${i}`, 'text', undefined, t, `turn-${String(i).padStart(3, '0')}`);
      pairs.push(...groupIntoPairs([u, g]));
    }
    const dropped = pairsToDrop(pairs, CHAT_HISTORY_PAIR_CAP);
    assert.deepEqual(dropped, ['turn-000', 'turn-001', 'turn-002']);
  });

  it('recentTurnsForContext returns newest-last whole pairs within turn and char caps', () => {
    const msgs: ChatHistoryMessage[] = [];
    for (let i = 0; i < 8; i++) {
      const t = new Date(Date.UTC(2026, 11, 16, 1, i, 0));
      const [u, g] = buildPair('diver:sperm_whale', `Question ${i}`, `Answer ${i}`, i % 2 === 0 ? 'text' : 'voice', undefined, t);
      msgs.push(u, g);
    }

    const slice = recentTurnsForContext(msgs, 10, 6000, 600);
    assert.equal(slice.length, 10);
    assert.equal(slice[0]?.role, 'user');
    assert.equal(slice[0]?.text, 'Question 3');
    assert.equal(slice[1]?.role, 'gemini');
    assert.equal(slice[1]?.text, 'Answer 3');
    assert.equal(slice[8]?.text, 'Question 7');
    assert.equal(slice[9]?.text, 'Answer 7');

    // Tight total char cap stops at whole-pair boundary
    const tight = recentTurnsForContext(msgs, 10, 40, 600);
    assert.equal(tight.length % 2, 0);
    assert.ok(tight.length <= 4);
  });

  it('ChatHistoryStore falls back to in-memory storage when indexedDB is unavailable', async () => {
    const store = new ChatHistoryStore();
    const saved1 = await store.savePair({
      experienceKey: 'episode:sailfish_baitball',
      question: 'Why the sail?',
      answer: 'To herd sardines.',
      mode: 'text',
      subjectName: 'Sailfish',
    });
    assert.ok(saved1);

    const saved2 = await store.savePair({
      experienceKey: 'episode:sailfish_baitball',
      question: 'How fast?',
      answer: 'Very fast.',
      mode: 'voice',
      subjectName: 'Sailfish',
    });
    assert.ok(saved2);

    const loaded = await store.load('episode:sailfish_baitball');
    assert.equal(loaded.length, 2);

    // Replace existing turn on replay
    await store.savePair({
      experienceKey: 'episode:sailfish_baitball',
      question: 'How fast?',
      answer: 'Updated answer.',
      mode: 'text',
      subjectName: 'Sailfish',
      turnId: saved2.turnId,
    });
    const afterReplay = await store.load('episode:sailfish_baitball');
    assert.equal(afterReplay.length, 2);
    assert.equal(
      afterReplay.find((p) => p.turnId === saved2.turnId)?.answer.content,
      'Updated answer.'
    );

    await store.deletePair(saved1.turnId);
    assert.equal((await store.load('episode:sailfish_baitball')).length, 1);

    await store.clearExperience('episode:sailfish_baitball');
    assert.equal((await store.load('episode:sailfish_baitball')).length, 0);

    await store.savePair({
      experienceKey: 'diver:whale',
      question: 'Whale Q',
      answer: 'Whale A',
      mode: 'text',
    });
    await store.clearAll();
    assert.equal((await store.load('diver:whale')).length, 0);
  });
});
