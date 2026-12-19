import test from 'node:test';
import assert from 'node:assert/strict';

import { PREY_CATALOG, WILDLIFE_CATALOG } from '../ts/data.js';
import { DIVER_ORDER } from '../ts/divers.js';
import { EPISODE_SUB_FEATURE_FACTS } from '../ts/episodeFeatureFacts.js';
import { ALL_EXPERIENCE_IDS } from '../ts/passportStore.js';
import { shuffleQuiz, shuffleQuizQuestionOptions } from '../ts/ui/quizModal.js';
import { PREGENERATED_STAMP_IDS } from '../ts/ui/stampArt.js';
import {
  ANIMAL_LEARNING_QUIZZES,
  SPECIES_STICKER_META,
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

test('EPISODE_QUIZZES covers all 32 experiences with 10 valid science-verified questions each', () => {
  assert.equal(ALL_EXPERIENCE_IDS.length, 32);
  for (const id of ALL_EXPERIENCE_IDS) {
    const quiz = getEpisodeQuiz(id);
    assert.ok(quiz, `Expected quiz for ${id}`);
    assert.equal(quiz.length, 10, `Expected 10 questions for ${id}`);
    assertValidQuestions(quiz, `EPISODE_QUIZZES.${id}`);
  }
});

test('ANIMAL_LEARNING_QUIZZES covers all diver & episode targets, normalizes krill alias, and aligns with SPECIES_STICKER_META', () => {
  for (const [key, questions] of Object.entries(ANIMAL_LEARNING_QUIZZES)) {
    assertValidQuestions(questions, `ANIMAL_LEARNING_QUIZZES.${key}`);
    if (key !== 'krill') {
      assert.ok(SPECIES_STICKER_META[key], `Expected SPECIES_STICKER_META entry for ${key}`);
    }
  }
  for (const target of [
    'penguin', 'seal', 'crabeater_seal', 'leopard_seal', 'orca', 'krill', 'antarctic_krill', 'silverfish',
    'toothfish', 'colossal_squid', 'halibut', 'arctic_cod', 'lions_mane_jelly', 'moon_jelly',
    'hatteras_squid', 'japanese_anchovy', 'japanese_sardine', 'beluga_whale', 'greenland_shark',
    'ringed_seal', 'southern_elephant_seal', 'bull_sperm_whale_neighbor',
    'yeti_crab', 'osedax_worm', 'brine_halocline', 'orca_wave_pod', 'bluewhale_pouch',
    'gannet_airbags', 'dolphin_ring_maker', 'thresher_tail', 'iguana_body', 'swordfish_eye',
    'cuttlefish_skin', 'mantis_saddle_spring', 'manta_cephalic_lobes', 'electric_ray_organs',
    'hammerhead_hero', 'sailfish_sail', 'barreleye_dome', 'octopus_mother', 'humboldt_squid',
    'larvacean_hero', 'coral_polyp_colony',
  ]) {
    const q = getAnimalLearningQuiz(target);
    assert.ok(q && q.length >= 2, `Expected learning quiz for ${target}`);
  }
  assert.equal(getAnimalLearningQuiz('unknown_creature'), null);
});

test('PREGENERATED_STAMP_IDS covers all 32 experiences', () => {
  assert.equal(PREGENERATED_STAMP_IDS.size, 32);
  for (const id of ALL_EXPERIENCE_IDS) {
    assert.ok(PREGENERATED_STAMP_IDS.has(id), `Expected pregenerated stamp for ${id}`);
  }
});

test('ANIMAL_LEARNING_QUIZZES exhaustively covers DIVER_ORDER, PREY_CATALOG, WILDLIFE_CATALOG, and EPISODE_SUB_FEATURE_FACTS', () => {
  const catalogIds = new Set<string>([
    ...DIVER_ORDER,
    ...PREY_CATALOG.map((p) => p.id),
    ...WILDLIFE_CATALOG.map((w) => w.id),
    ...Object.keys(EPISODE_SUB_FEATURE_FACTS),
  ]);
  for (const id of catalogIds) {
    const quiz = getAnimalLearningQuiz(id);
    assert.ok(quiz && quiz.length >= 2, `Expected learning quiz (>=2 Qs) for catalog target "${id}"`);
  }
});

test('shuffleQuizQuestionOptions preserves options, remaps correctIndex, never mutates input, and permutes slots', () => {
  const base: QuizQuestion = {
    id: 'shuffle-test',
    prompt: 'Pick the right answer',
    options: ['Right', 'Wrong 1', 'Wrong 2', 'Wrong 3'],
    correctIndex: 0,
    explanation: 'Because Right is right.',
    kameContext: 'Shuffle unit test.',
  };
  const origOptions = [...base.options];

  // Deterministic RNG that reverses order on each step
  let step = 0;
  const values = [0.0, 0.0, 0.0];
  const shuffled = shuffleQuizQuestionOptions(base, () => values[step++] ?? 0);

  assert.deepEqual(base.options, origOptions, 'must not mutate input options');
  assert.equal(base.correctIndex, 0, 'must not mutate input correctIndex');
  assert.deepEqual([...shuffled.options].sort(), [...origOptions].sort(), 'must preserve all options');
  assert.equal(shuffled.options[shuffled.correctIndex], 'Right', 'remapped correctIndex must point to winning answer');
  assert.notEqual(shuffled.correctIndex, 0, 'deterministic shuffle should move option out of slot 0');
});

test('shuffleQuiz shuffles question order & options uniformly without mutating sources', () => {
  function mulberry32(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const base: QuizQuestion[] = Array.from({ length: 6 }, (_, i) => ({
    id: `q-${i}`,
    prompt: `Question ${i}`,
    options: [`Right ${i}`, `W1-${i}`, `W2-${i}`, `W3-${i}`],
    correctIndex: 0,
    explanation: `Exp ${i}`,
    kameContext: `Ctx ${i}`,
  }));
  const origIds = base.map((q) => q.id);
  const origOptions = base.map((q) => [...q.options]);

  const s1 = shuffleQuiz(base, mulberry32(101));
  const s2 = shuffleQuiz(base, mulberry32(202));

  // Source unchanged
  assert.deepEqual(base.map((q) => q.id), origIds, 'source question order must not mutate');
  assert.deepEqual(base.map((q) => q.options), origOptions, 'source options must not mutate');
  assert.ok(base.every((q) => q.correctIndex === 0), 'source correctIndex must not mutate');

  // Same multiset of IDs & every correctIndex points to authored answer
  assert.deepEqual(s1.map((q) => q.id).sort(), [...origIds].sort());
  assert.deepEqual(s2.map((q) => q.id).sort(), [...origIds].sort());
  for (const q of [...s1, ...s2]) {
    const idxNum = q.id.slice(2);
    assert.equal(q.options[q.correctIndex], `Right ${idxNum}`);
  }

  // Question order varies across seeds
  assert.notDeepEqual(s1.map((q) => q.id), s2.map((q) => q.id));

  // Over 2,000 runs, each slot holds the correct answer 20–30% of the time
  const slotCounts = [0, 0, 0, 0];
  const single = base[0]!;
  const rng = mulberry32(424242);
  for (let i = 0; i < 2000; i += 1) {
    const out = shuffleQuiz([single], rng)[0]!;
    slotCounts[out.correctIndex]! += 1;
  }
  for (let slot = 0; slot < 4; slot += 1) {
    const pct = slotCounts[slot]! / 2000;
    assert.ok(pct >= 0.2 && pct <= 0.3, `slot ${slot} expected 20–30%, got ${(pct * 100).toFixed(1)}%`);
  }
});
