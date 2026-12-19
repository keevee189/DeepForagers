import type { ExperienceId } from './passportStore.js';
import type { QuizQuestion, SpeciesStickerMeta } from './quizzes/types.js';
import { DIVER_ANIMAL_QUIZZES, DIVER_EPISODE_QUIZZES, DIVER_STICKER_META } from './quizzes/divers.js';
import {
  DIVER_TARGET_ANIMAL_QUIZZES,
  DIVER_TARGET_STICKER_META,
} from './quizzes/diverTargets.js';
import {
  POLAR_ABYSSAL_ANIMAL_QUIZZES,
  POLAR_ABYSSAL_EPISODE_QUIZZES,
  POLAR_ABYSSAL_STICKER_META,
} from './quizzes/polarAbyssal.js';
import {
  CETACEAN_ANIMAL_QUIZZES,
  CETACEAN_EPISODE_QUIZZES,
  CETACEAN_STICKER_META,
} from './quizzes/cetacean.js';
import {
  PELAGIC_HUNTERS_ANIMAL_QUIZZES,
  PELAGIC_HUNTERS_EPISODE_QUIZZES,
  PELAGIC_HUNTERS_STICKER_META,
} from './quizzes/pelagicHunters.js';
import {
  SENSORY_REEF_ANIMAL_QUIZZES,
  SENSORY_REEF_EPISODE_QUIZZES,
  SENSORY_REEF_STICKER_META,
} from './quizzes/sensoryReef.js';
import {
  DEEP_LIFE_ANIMAL_QUIZZES,
  DEEP_LIFE_EPISODE_QUIZZES,
  DEEP_LIFE_STICKER_META,
} from './quizzes/deepLife.js';

export type { QuizQuestion, SpeciesStickerMeta };

export const EPISODE_QUIZZES: Partial<Record<ExperienceId, readonly QuizQuestion[]>> = {
  ...DIVER_EPISODE_QUIZZES,
  ...POLAR_ABYSSAL_EPISODE_QUIZZES,
  ...CETACEAN_EPISODE_QUIZZES,
  ...PELAGIC_HUNTERS_EPISODE_QUIZZES,
  ...SENSORY_REEF_EPISODE_QUIZZES,
  ...DEEP_LIFE_EPISODE_QUIZZES,
  penguin: [
    {
      id: 'penguin-q1',
      prompt: 'How deep is the Emperor Penguin’s documented avian dive record?',
      options: ['120 m', '280 m', '565 m', '1,200 m'],
      correctIndex: 2,
      explanation:
        'Emperor Penguins are the deepest-diving birds on Earth, reaching 565 m (around 57 atm of pressure) for over 25 minutes.',
      kameContext: 'Emperor Penguin dive depth record (565 m, 57 atm, 25+ minutes).',
    },
    {
      id: 'penguin-q2',
      prompt: 'What does an Emperor Penguin do right before plunging beneath the fast ice?',
      options: [
        'Exhales all air like a seal',
        'Inhales to fill rigid lungs and air sacs',
        'Swallows ice chunks for ballast',
        'Closes its nostrils with bone flaps',
      ],
      correctIndex: 1,
      explanation:
        'Unlike seals that exhale before diving, Emperor Penguins inhale to pack 45% of their oxygen into rigid lungs and compressible air sacs.',
      kameContext: 'Emperor Penguin pre-dive inhalation vs seals exhaling; 45% O2 in air sacs.',
    },
    {
      id: 'penguin-q3',
      prompt: 'How do Emperor Penguins see clearly underwater without echolocation?',
      options: [
        'They emit sonar clicks from their beak',
        'A flattened cornea and flexible lens snap light into focus',
        'They hunt strictly by whisker vibrations',
        'Bioluminescent eyelids light up the ice',
      ],
      correctIndex: 1,
      explanation:
        'Without echolocation, their flattened cornea and flexible lens compensate for water’s refraction so they can spot silverfish beneath the ice.',
      kameContext: 'Emperor Penguin flattened cornea and flexible lens underwater vision.',
    },
    {
      id: 'penguin-q4',
      prompt: 'What happens to an Emperor Penguin’s heart rate during a deep dive?',
      options: [
        'It doubles to 180+ BPM',
        'It stays locked at 92 BPM',
        'It slows dramatically from ~92 BPM down toward 15 BPM',
        'It stops completely below 200 m',
      ],
      correctIndex: 2,
      explanation:
        'Dive bradycardia drops the penguin’s heart rate from ~92 BPM at the surface down toward ~15 BPM at depth to ration oxygen.',
      kameContext: 'Emperor Penguin dive bradycardia (92 BPM down toward 15 BPM).',
    },
    {
      id: 'penguin-q5',
      prompt: 'Why does an Emperor Penguin trap a layer of air inside its interlocked feathers?',
      options: [
        'To glow green under moonlight',
        'For thermal insulation and a micro-bubble turbo boost on ascent',
        'To attract krill swarms',
        'To make loud mating calls underwater',
      ],
      correctIndex: 1,
      explanation:
        'The compressed plumage air-coat insulates against freezing water and can be flushed as millions of micro-bubbles to cut drag and double ascent speed.',
      kameContext: 'Emperor Penguin plumage air-coat insulation and micro-bubble drag reduction.',
    },
    {
      id: 'penguin-q6',
      prompt: 'At roughly what depth does an Emperor Penguin’s micro-bubble release help it outrun a Leopard Seal?',
      options: ['Around 45 m near the ice edge', 'At 565 m on the seafloor', 'Only on dry snow', 'At 2,000 m in the abyss'],
      correctIndex: 0,
      explanation:
        'Flushing micro-bubbles around 45 m cuts drag and rockets the penguin upward at +2 m onto the fast-ice shelf past patrolling Leopard Seals.',
      kameContext: 'Micro-bubble turbo boost at ~45 m to escape Leopard Seals onto the ice shelf.',
    },
    {
      id: 'penguin-q7',
      prompt: 'Which fish makes up over 90% of coastal midwater fish biomass and is a favorite Emperor Penguin prize?',
      options: ['Atlantic Bluefin Tuna', 'Antarctic Silverfish', 'Lanternfish', 'Pacific Sardine'],
      correctIndex: 1,
      explanation:
        'Antarctic Silverfish have antifreeze blood and form shimmering shoals beneath the sea ice, making them a prime under-ice target.',
      kameContext: 'Antarctic Silverfish as the #1 under-ice prize with antifreeze blood.',
    },
    {
      id: 'penguin-q8',
      prompt: 'How do Emperor Penguins rest during the day on the Antarctic fast-ice shelf?',
      options: [
        'They sleep suspended upside-down underwater',
        'They take thousands of rapid 4-second microsleeps on the ice',
        'They hibernate for 3 weeks at a time',
        'They never sleep at all',
      ],
      correctIndex: 1,
      explanation:
        'Emperor Penguins never sleep underwater; on the fast ice they cycle through thousands of 4-second micro-naps while checking for predators.',
      kameContext: 'Emperor Penguin 4-second avian microsleeps on the fast-ice shelf.',
    },
    {
      id: 'penguin-q9',
      prompt: 'Which feature on an Emperor Penguin’s tongue helps it grip slippery krill and silverfish?',
      options: [
        'Magnetic taste buds',
        'Rigid backward-pointing spines',
        'A hinged suction cup',
        'Venomous fangs',
      ],
      correctIndex: 1,
      explanation:
        'Rigid backward-pointing spines along the tongue prevent wet, wriggling krill and fish from slipping back out of the bill.',
      kameContext: 'Backward-pointing tongue spines for gripping krill and silverfish.',
    },
    {
      id: 'penguin-q10',
      prompt: 'How does an Emperor Penguin propel itself underwater?',
      options: [
        'By kicking webbed feet like a frog',
        'By undulating its tail feathers',
        'By flying on stiff hydrofoil wings (flippers)',
        'By jet-propelling water through its bill',
      ],
      correctIndex: 2,
      explanation:
        'Emperor Penguins fly underwater using stiff, flattened hydrofoil wings that generate thrust on both the downstroke and upstroke.',
      kameContext: 'Emperor Penguin underwater flight with stiff hydrofoil wings.',
    },
  ],
};

const KRILL_QUIZ: readonly QuizQuestion[] = [
  {
    id: 'krill-q1',
    prompt: 'Why are Antarctic krill swarms called the "super-fuel" of the Southern Ocean?',
    options: [
      'They produce crude oil under the ice',
      'Clouds of millions feed penguins, seals, whales, and fish',
      'They swim faster than orcas',
      'They live inside hydrothermal vents',
    ],
    correctIndex: 1,
    explanation:
      'Antarctic krill gather in swarms of millions beneath sea ice, forming the keystone energy link for penguins, seals, and baleen whales.',
    kameContext: 'Antarctic Krill Swarm as keystone Southern Ocean food-web fuel.',
  },
  {
    id: 'krill-q2',
    prompt: 'How do Emperor Penguins hold onto tiny krill snapped up mid-swim?',
    options: [
      'Sticky saliva',
      'Rigid backward-pointing tongue spines',
      'Cheek pouches',
      'Flat grinding molars',
    ],
    correctIndex: 1,
    explanation:
      'Backward-pointing spines on the penguin’s tongue trap krill so they cannot slip out in the water.',
    kameContext: 'How penguins catch and retain Antarctic krill.',
  },
];

export const ANIMAL_LEARNING_QUIZZES: Record<string, readonly QuizQuestion[]> = {
  ...DIVER_ANIMAL_QUIZZES,
  ...DIVER_TARGET_ANIMAL_QUIZZES,
  ...POLAR_ABYSSAL_ANIMAL_QUIZZES,
  ...CETACEAN_ANIMAL_QUIZZES,
  ...PELAGIC_HUNTERS_ANIMAL_QUIZZES,
  ...SENSORY_REEF_ANIMAL_QUIZZES,
  ...DEEP_LIFE_ANIMAL_QUIZZES,
  penguin: [
    {
      id: 'animal-penguin-q1',
      prompt: 'Unlike diving seals, what does an Emperor Penguin do before submerging?',
      options: [
        'Exhales completely',
        'Inhales to store 45% of its oxygen in rigid lungs and air sacs',
        'Swallows seawater',
        'Freezes its outer feathers',
      ],
      correctIndex: 1,
      explanation:
        'Inhaling fills both rigid parabronchial lungs and compressible air sacs while trapping an insulating air-coat in its feathers.',
      kameContext: 'Emperor Penguin pre-dive breath and air sacs.',
    },
    {
      id: 'animal-penguin-q2',
      prompt: 'How do plumage micro-bubbles help an ascending Emperor Penguin?',
      options: [
        'They blind silverfish',
        'They reduce water drag for a high-speed burst onto the fast ice',
        'They warm the surrounding ocean',
        'They attract Leopard Seals',
      ],
      correctIndex: 1,
      explanation:
        'Flushing trapped micro-bubbles coats the body in a lubricating layer, helping the penguin rocket +2 m onto the ice shelf.',
      kameContext: 'Emperor Penguin micro-bubble drag reduction.',
    },
  ],
  seal: [
    {
      id: 'animal-weddell-q1',
      prompt: 'How do Weddell Seals keep breathing holes open in thick Antarctic sea ice?',
      options: [
        'They melt it with body heat',
        'They chew and ream the ice with their teeth',
        'They ram it with their tail',
        'They breathe dissolved oxygen through skin',
      ],
      correctIndex: 1,
      explanation:
        'Weddell Seals use specialized teeth to rasp and chew breathing holes through sea ice—and are famous for their space-age underwater chirps!',
      kameContext: 'Weddell Seal ice-chewing teeth and underwater vocalizations.',
    },
    {
      id: 'animal-weddell-q2',
      prompt: 'How do Weddell Seals flush hiding Antarctic Silverfish out of icy crevices?',
      options: [
        'They flash bioluminescent spots',
        'They blow bursts of bubbles into ice pockets',
        'They slap the ice with flippers',
        'They dig with claws',
      ],
      correctIndex: 1,
      explanation:
        'Weddell Seals blow streams of bubbles into cracks beneath the ice to startle silverfish into open water.',
      kameContext: 'Weddell Seal bubble-flushing hunting technique.',
    },
  ],
  crabeater_seal: [
    {
      id: 'animal-crabeater-q1',
      prompt: 'Despite its name, what does a Crabeater Seal actually eat?',
      options: ['King crabs', 'Pink Antarctic krill', 'Giant squid', 'Seaweed'],
      correctIndex: 1,
      explanation:
        'Crabeater Seals don’t eat crabs! Their intricate lobed teeth act like a sieve to strain thousands of Antarctic krill from icy water.',
      kameContext: 'Crabeater Seal lobed teeth and krill diet.',
    },
    {
      id: 'animal-crabeater-q2',
      prompt: 'What special adaptation lets a Crabeater Seal strain krill?',
      options: [
        'Baleen plates',
        'Fancy lobed, interlocking teeth',
        'A long sticky tongue',
        'Gill rakers',
      ],
      correctIndex: 1,
      explanation:
        'Their multi-cusped lobed teeth interlock when the jaw closes, letting water squirt out while trapping krill inside.',
      kameContext: 'Crabeater Seal sieve-like lobed teeth.',
    },
  ],
  leopard_seal: [
    {
      id: 'animal-leopard-q1',
      prompt: 'Where do Leopard Seals commonly ambush Emperor Penguins?',
      options: [
        'At 2,000 m on the abyssal plain',
        'Right below the sea-ice edge',
        'Inside hydrothermal vents',
        'High up in mountain glaciers',
      ],
      correctIndex: 1,
      explanation:
        'Leopard Seals patrol just beneath the fast-ice edge, waiting for penguins returning to hop onto the snow shelf.',
      kameContext: 'Leopard Seal sea-ice edge ambush behavior.',
    },
    {
      id: 'animal-leopard-q2',
      prompt: 'How does an Emperor Penguin outpace a patrolling Leopard Seal on ascent?',
      options: [
        'It sprays dark ink',
        'It flushes plumage micro-bubbles for a turbo boost onto the ice',
        'It dives to 3,000 m',
        'It mimics a Weddell Seal chirp',
      ],
      correctIndex: 1,
      explanation:
        'Releasing trapped plumage micro-bubbles cuts drag and launches the penguin onto the fast ice out of reach.',
      kameContext: 'Penguin micro-bubble escape from Leopard Seal.',
    },
  ],
  orca: [
    {
      id: 'animal-orca-q1',
      prompt: 'How do Antarctic Orcas patrol the pack ice?',
      options: [
        'Strictly alone in total silence',
        'In coordinated family pods',
        'Buried in mud flats',
        'Only during summer storms',
      ],
      correctIndex: 1,
      explanation:
        'Antarctic Orcas hunt and patrol in tightly coordinated family pods along pack-ice leads.',
      kameContext: 'Antarctic Orca coordinated family pod hunting.',
    },
    {
      id: 'animal-orca-q2',
      prompt: 'Why does a Sperm Whale’s booming sonar bang make Orcas steer clear while penguins must rocket onto ice?',
      options: [
        'Penguins are tiny compared to a 45-ton bull sperm whale',
        'Orcas cannot swim below 5 m',
        'Penguins have louder sonar than sperm whales',
        'Sperm whales live in freshwater',
      ],
      correctIndex: 0,
      explanation:
        'A 45-ton bull sperm whale towers over orcas and uses booming defensive clicks, whereas smaller penguins rely on speed onto the ice shelf.',
      kameContext: 'Antarctic Orca interactions with sperm whales vs penguins.',
    },
  ],
  antarctic_krill: KRILL_QUIZ,
  krill: KRILL_QUIZ,
  silverfish: [
    {
      id: 'animal-silverfish-q1',
      prompt: 'What helps Antarctic Silverfish survive in sub-zero water beneath the sea ice?',
      options: [
        'Thick wool fur',
        'Antifreeze proteins in their blood',
        'Volcanic vent heat',
        'Air-filled feathers',
      ],
      correctIndex: 1,
      explanation:
        'Antarctic Silverfish carry antifreeze glycoproteins in their blood, letting them thrive in icy coastal midwater.',
      kameContext: 'Antarctic Silverfish antifreeze blood adaptation.',
    },
    {
      id: 'animal-silverfish-q2',
      prompt: 'Roughly how much of coastal midwater fish biomass beneath Antarctic sea ice do silverfish represent?',
      options: ['About 5%', 'About 25%', 'Over 90%', 'Less than 1%'],
      correctIndex: 2,
      explanation:
        'Antarctic Silverfish make up over 90% of the coastal midwater fish biomass, feeding penguins, Weddell seals, and toothfish.',
      kameContext: 'Antarctic Silverfish ecological dominance (>90% midwater biomass).',
    },
  ],
};

export function normalizeAnimalQuizKey(entityId: string): string {
  const clean = entityId.trim().toLowerCase();
  if (clean === 'krill') return 'antarctic_krill';
  return clean;
}

export function getAnimalLearningQuiz(entityId: string): readonly QuizQuestion[] | null {
  const key = normalizeAnimalQuizKey(entityId);
  return ANIMAL_LEARNING_QUIZZES[key] ?? null;
}

export function getEpisodeQuiz(id: ExperienceId): readonly QuizQuestion[] | null {
  return EPISODE_QUIZZES[id] ?? null;
}

export const SPECIES_STICKER_META: Record<string, SpeciesStickerMeta> = {
  ...DIVER_STICKER_META,
  ...DIVER_TARGET_STICKER_META,
  ...POLAR_ABYSSAL_STICKER_META,
  ...CETACEAN_STICKER_META,
  ...PELAGIC_HUNTERS_STICKER_META,
  ...SENSORY_REEF_STICKER_META,
  ...DEEP_LIFE_STICKER_META,
  penguin: {
    key: 'penguin',
    name: 'Emperor Penguin',
    emoji: '🐧',
    zoneLabel: 'Antarctic Fast Ice • 0–565 m',
    relatedExperiences: [
      { id: 'orca_wave_wash', label: 'Orca Wave-Wash' },
      { id: 'brinicle', label: 'Antarctic Brinicle' },
    ],
  },
  seal: {
    key: 'seal',
    name: 'Weddell Seal',
    emoji: '🦭',
    zoneLabel: 'Sunlight Zone • 0–200 m',
    relatedExperiences: [
      { id: 'weddell', label: 'Weddell Seal Dive' },
      { id: 'brinicle', label: 'Antarctic Brinicle' },
    ],
  },
  crabeater_seal: {
    key: 'crabeater_seal',
    name: 'Crabeater Seal',
    emoji: '🫧',
    zoneLabel: 'Sunlight Zone • 0–150 m',
    relatedExperiences: [
      { id: 'penguin', label: 'Emperor Penguin' },
      { id: 'blue_whale_gulp', label: 'Blue Whale Gulp' },
    ],
  },
  leopard_seal: {
    key: 'leopard_seal',
    name: 'Leopard Seal',
    emoji: '🐆',
    zoneLabel: 'Sunlight Zone • 0–130 m',
    relatedExperiences: [
      { id: 'penguin', label: 'Emperor Penguin' },
      { id: 'orca_wave_wash', label: 'Orca Wave-Wash' },
    ],
  },
  orca: {
    key: 'orca',
    name: 'Antarctic Orca',
    emoji: '🐋',
    zoneLabel: 'Sunlight Zone • 0–180 m',
    relatedExperiences: [
      { id: 'orca_wave_wash', label: 'Orca Wave-Wash' },
      { id: 'penguin', label: 'Emperor Penguin' },
    ],
  },
  antarctic_krill: {
    key: 'antarctic_krill',
    name: 'Antarctic Krill Swarm',
    emoji: '🦐',
    zoneLabel: 'Sunlight Zone • 10–250 m',
    relatedExperiences: [
      { id: 'penguin', label: 'Emperor Penguin' },
      { id: 'blue_whale_gulp', label: 'Blue Whale Gulp' },
    ],
  },
  silverfish: {
    key: 'silverfish',
    name: 'Antarctic Silverfish',
    emoji: '🐟',
    zoneLabel: 'Under-Ice Midwater • 120–450 m',
    relatedExperiences: [
      { id: 'penguin', label: 'Emperor Penguin' },
      { id: 'weddell', label: 'Weddell Seal Dive' },
    ],
  },
};
