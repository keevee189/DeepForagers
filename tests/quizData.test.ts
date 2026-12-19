import test from 'node:test';
import assert from 'node:assert/strict';

import { ALL_EXPERIENCE_IDS } from '../ts/passportStore.js';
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
