import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ANIMAL_LEARNING_QUIZZES,
  getAnimalLearningQuiz,
  getEpisodeQuiz,
  type QuizQuestion,
} from '../ts/quizData.js';

function assertValidQuestions(questions: readonly QuizQuestion[], label: string): void {
  assert.ok(questions.length > 0, `${label} must not be empty`);
  const ids = new Set<string>();
  for (const q of questions) {
    assert.ok(q.id.trim().length > 0, `${label}: question id missing`);
    assert.ok(!ids.has(q.id), `${label}: duplicate question id ${q.id}`);
    ids.add(q.id);
    assert.ok(q.prompt.trim().length > 0, `${label} (${q.id}): prompt missing`);
    assert.equal(q.options.length, 4, `${label} (${q.id}): must have 4 options`);
    for (const opt of q.options) {
      assert.ok(opt.trim().length > 0, `${label} (${q.id}): empty option`);
    }
    assert.ok(
      q.correctIndex === 0 || q.correctIndex === 1 || q.correctIndex === 2 || q.correctIndex === 3,
      `${label} (${q.id}): invalid correctIndex`
    );
    assert.ok(q.explanation.trim().length > 0, `${label} (${q.id}): explanation missing`);
    assert.ok(q.kameContext.trim().length > 0, `${label} (${q.id}): kameContext missing`);
  }
}

test('EPISODE_QUIZZES.penguin has 10 valid science-verified questions', () => {
  const penguinQuiz = getEpisodeQuiz('penguin');
  assert.ok(penguinQuiz);
  assert.equal(penguinQuiz.length, 10);
  assertValidQuestions(penguinQuiz, 'EPISODE_QUIZZES.penguin');
});

test('ANIMAL_LEARNING_QUIZZES covers penguin targets and normalizes krill alias', () => {
  for (const [key, questions] of Object.entries(ANIMAL_LEARNING_QUIZZES)) {
    assertValidQuestions(questions, `ANIMAL_LEARNING_QUIZZES.${key}`);
  }
  for (const target of ['penguin', 'seal', 'crabeater_seal', 'leopard_seal', 'orca', 'krill', 'antarctic_krill', 'silverfish']) {
    const q = getAnimalLearningQuiz(target);
    assert.ok(q && q.length >= 2, `Expected learning quiz for ${target}`);
  }
  assert.equal(getAnimalLearningQuiz('unknown_creature'), null);
});
