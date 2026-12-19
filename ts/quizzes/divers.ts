import type { ExperienceId } from '../passportStore.js';
import type { QuizQuestion, SpeciesStickerMeta } from './types.js';

export const DIVER_EPISODE_QUIZZES: Partial<Record<ExperienceId, readonly QuizQuestion[]>> = {
  whale: [
    {
      id: 'whale-q1',
      prompt: 'How deep can a Bull Sperm Whale dive in the Southern Ocean?',
      options: ['Up to 350 m', 'Up to 900 m', 'Up to 2,150 m', 'Up to 4,500 m'],
      correctIndex: 2,
      explanation:
        'Bull Sperm Whales plunge past 2,000 m down to 2,150 m along Antarctic continental slopes hunting giant and colossal squid.',
      kameContext: 'Bull Sperm Whale 2,150 m max dive depth in Southern Ocean.',
    },
    {
      id: 'whale-q2',
      prompt: 'How loud are the echolocation clicks focused by a Sperm Whale’s spermaceti head?',
      options: ['85 dB', '140 dB', '230 dB', '310 dB'],
      correctIndex: 2,
      explanation:
        'A Sperm Whale’s massive boxy head focuses booming 230-decibel sonar clicks—the loudest biological sound on Earth.',
      kameContext: 'Sperm Whale 230 dB echolocation clicks.',
    },
    {
      id: 'whale-q3',
      prompt: 'Where does a Sperm Whale store roughly 50% of its dive oxygen?',
      options: [
        'In its air-filled lungs',
        'In dark-red muscle myoglobin',
        'In its stomach',
        'In its tail flukes only',
      ],
      correctIndex: 1,
      explanation:
        'Roughly 50% of a Sperm Whale’s oxygen is packed into dark-red muscle myoglobin (plus ~41% in blood and only ~9% in lungs).',
      kameContext: 'Sperm Whale oxygen distribution: 50% muscle myoglobin, 41% blood, 9% lung.',
    },
    {
      id: 'whale-q4',
      prompt: 'Why do a Sperm Whale’s flexible ribs let its lungs fold flat around 110–120 m?',
      options: [
        'To swim faster at the surface',
        'To push air out of alveoli and lower "the bends" risk',
        'To store extra food',
        'To make louder spouts',
      ],
      correctIndex: 1,
      explanation:
        'Alveolar collapse pushes air into rigid airways, sharply reducing nitrogen uptake into the blood under high pressure.',
      kameContext: 'Sperm Whale lung collapse and reduced nitrogen bends risk.',
    },
    {
      id: 'whale-q5',
      prompt: 'How does the waxy spermaceti oil in a Sperm Whale’s head help with buoyancy?',
      options: [
        'Icy water cools and solidifies it to sink; warm blood melts it to float',
        'It turns into oxygen bubbles',
        'It attracts krill',
        'It glows in the Midnight Zone',
      ],
      correctIndex: 0,
      explanation:
        'Drawing cold water into the nose cools spermaceti oil to make it denser for gliding down; pumping warm blood melts it for buoyant ascent.',
      kameContext: 'Spermaceti organ buoyancy control via cooling and warming.',
    },
    {
      id: 'whale-q6',
      prompt: 'At what angle does a Sperm Whale’s left-front blowhole spout shoot into the air?',
      options: ['Straight down', '45° forward', '90° straight up', 'Sideways to the right'],
      correctIndex: 1,
      explanation:
        'The Sperm Whale’s asymmetrical left-front blowhole produces a unmistakable bushy 45° forward spout.',
      kameContext: 'Sperm Whale 45-degree forward blowhole spout.',
    },
    {
      id: 'whale-q7',
      prompt: 'How does a Sperm Whale’s heart rate change during a deep Midnight Zone hunt?',
      options: [
        'Rises from 60 bpm to 140 bpm',
        'Stays constant at 60 bpm',
        'Drops from ~60 bpm down toward ~14–16 bpm',
        'Stops for 10 minutes at a time',
      ],
      correctIndex: 2,
      explanation:
        'Dive bradycardia slows the bull’s heart rate from ~60 bpm at the surface down toward ~14–16 bpm to conserve oxygen.',
      kameContext: 'Sperm Whale dive bradycardia (~60 bpm down to ~14–16 bpm).',
    },
    {
      id: 'whale-q8',
      prompt: 'What happens to a Sperm Whale’s echolocation clicks right before it catches prey?',
      options: [
        'They stop completely',
        'Slow clicks ramp into a rapid 10–30 kHz terminal buzz',
        'They switch to whale song',
        'They drop to 1 click per minute',
      ],
      correctIndex: 1,
      explanation:
        'As the whale closes in, slow search clicks accelerate into a rapid 10–30 kHz terminal buzz to pinpoint fleeing squid.',
      kameContext: 'Sperm Whale 10-30 kHz terminal buzz during prey capture.',
    },
    {
      id: 'whale-q9',
      prompt: 'How do Sperm Whales take brief daytime naps in the open ocean?',
      options: [
        'Lying on the 2,000 m seafloor',
        'Hanging vertically nose-up at ~14–20 m in silent pod drift-sleep',
        'Floating upside-down at 0 m',
        'Sleeping inside ice caves',
      ],
      correctIndex: 1,
      explanation:
        'Buoyed head-up by warm spermaceti oil, pods hang motionless vertically 10–20 m underwater for ~12-minute drift-sleep naps.',
      kameContext: 'Sperm Whale vertical pod drift-sleep (~14-20 m, ~7% of day).',
    },
    {
      id: 'whale-q10',
      prompt: 'Why is Antarctic deep water at ~650 m slightly warmer (+0.5°C) than surface water (-1.3°C)?',
      options: [
        'Sunlight heats the 650 m layer directly',
        'Extra-cold ice-melt water floats above warmer Circumpolar Deep Water',
        'Whale blubber heats the entire ocean',
        'Volcanoes boil the surface',
      ],
      correctIndex: 1,
      explanation:
        'Polar temperature inversion traps cold, fresh ice-melt water at the surface above slightly warmer Circumpolar Deep Water below.',
      kameContext: 'Southern Ocean polar temperature inversion and Circumpolar Deep Water.',
    },
  ],

  seal: [
    {
      id: 'seal-q1',
      prompt: 'What is the documented record dive depth for a Southern Elephant Seal?',
      options: ['565 m', '1,280 m', '2,388 m', '3,500 m'],
      correctIndex: 2,
      explanation:
        'Male Southern Elephant Seals hold the pinniped dive record at 2,388 m along the Antarctic shelf.',
      kameContext: 'Southern Elephant Seal 2,388 m record dive depth.',
    },
    {
      id: 'seal-q2',
      prompt: 'What does a Southern Elephant Seal do right before pitching down into a dive?',
      options: [
        'Takes a giant deep breath and holds it',
        'Exhales through its snout to dive with empty lungs',
        'Swallows air into its stomach',
        'Inflates its proboscis underwater',
      ],
      correctIndex: 1,
      explanation:
        'Unlike whales, Elephant Seals exhale before diving so their lungs fold flat easily and carry almost no nitrogen at depth.',
      kameContext: 'Elephant Seal pre-dive exhalation.',
    },
    {
      id: 'seal-q3',
      prompt: 'Where does a Southern Elephant Seal store most of its dive oxygen (~65%)?',
      options: [
        'In its lungs',
        'In its huge oxygen-rich blood volume (~20% of body weight)',
        'In its blubber layer',
        'In its whiskers',
      ],
      correctIndex: 1,
      explanation:
        'Blood makes up ~20% of an Elephant Seal’s weight and stores ~65% of its dive oxygen (with ~30% in muscle and ~5% in lungs).',
      kameContext: 'Elephant Seal blood oxygen storage (65% blood, 30% muscle, 5% lung).',
    },
    {
      id: 'seal-q4',
      prompt: 'How low can an Elephant Seal’s heart rate drop during a deep dive?',
      options: ['45 bpm', '30 bpm', '8–10 bpm (and ~6 bpm in sleep)', '95 bpm'],
      correctIndex: 2,
      explanation:
        'Dive bradycardia plunges the heart rate from ~100 bpm at the surface down to 8–10 bpm (and ~6 bpm during drift sleep).',
      kameContext: 'Elephant Seal extreme bradycardia (100 bpm to 8-10 bpm).',
    },
    {
      id: 'seal-q5',
      prompt: 'How does vasoconstriction protect an Elephant Seal in freezing deep water?',
      options: [
        'It pumps extra warm blood to the skin',
        'It tightens blood vessels to skin/flippers, routing blood to brain, heart, and core',
        'It freezes the flippers solid',
        'It stops blood flow to the brain',
      ],
      correctIndex: 1,
      explanation:
        'Peripheral vasoconstriction cools the skin and flippers while rationing warm, oxygenated blood strictly to vital organs.',
      kameContext: 'Elephant Seal peripheral vasoconstriction.',
    },
    {
      id: 'seal-q6',
      prompt: 'Without sonar, how does a Southern Elephant Seal track prey in pitch-black water?',
      options: [
        'Bumpy whiskers feel tiny water ripples, and huge eyes spot faint bioluminescence',
        'It uses radar from its nose',
        'It listens for penguin chirps at 2,000 m',
        'It tastes salt changes with its tongue',
      ],
      correctIndex: 0,
      explanation:
        'Beaded, super-sensitive whiskers detect hydrodynamic wakes left by swimming fish and squid, paired with giant night-adapted eyes.',
      kameContext: 'Elephant Seal bumpy whiskers and large night-vision eyes.',
    },
    {
      id: 'seal-q7',
      prompt: 'How do Southern Elephant Seals sleep safely during long ocean trips?',
      options: [
        'On tropical coral reefs',
        'In dedicated ~30-minute drift-sleep dives around ~300 m, spiraling upside down like a falling leaf',
        'Standing upright at 0 m',
        'Inside polar bear dens',
      ],
      correctIndex: 1,
      explanation:
        'Around ~300 m—safely below surface predators—they enter full-brain REM sleep and spiral slowly downward like a falling leaf.',
      kameContext: 'Elephant Seal ~300 m falling-leaf REM drift sleep.',
    },
    {
      id: 'seal-q8',
      prompt: 'Why must an Elephant Seal actively kick its rear flippers on ascent?',
      options: [
        'They are slightly heavier than water (negatively buoyant)',
        'They have no muscles in their front flippers',
        'To scare away krill',
        'To cool down their blood',
      ],
      correctIndex: 0,
      explanation:
        'Because Elephant Seals are slightly denser than seawater, they glide effortlessly downward and kick steadily upward to surface.',
      kameContext: 'Elephant Seal negative buoyancy and rear-flipper ascent kicking.',
    },
    {
      id: 'seal-q9',
      prompt: 'Roughly how big is a full-grown bull Southern Elephant Seal?',
      options: ['1.2 m and 40 kg', '4.5–5 m and ~3 tons', '17 m and 45 tons', '0.5 m and 5 kg'],
      correctIndex: 1,
      explanation:
        'Bulls reach 4.5–5 meters in length and ~3 tons, making them the largest pinnipeds on Earth.',
      kameContext: 'Southern Elephant Seal bull size (4.5-5 m, ~3 tons).',
    },
    {
      id: 'seal-q10',
      prompt: 'At ~520 m in the Southern Ocean, why does the water temperature gauge tick slightly warmer?',
      options: [
        'Sunlight penetrates deepest at 520 m',
        'It enters warmer Circumpolar Deep Water beneath cold surface meltwater',
        'Thermal vents heat the entire water column',
        'Whale tails stir warm air downward',
      ],
      correctIndex: 1,
      explanation:
        'Below the cold, fresh surface layer lies slightly warmer (~+1.1°C) salty Circumpolar Deep Water.',
      kameContext: 'Circumpolar Deep Water temperature inversion.',
    },
  ],

  weddell: [
    {
      id: 'weddell-q1',
      prompt: 'What is the documented under-ice dive record for a Weddell Seal?',
      options: ['150 m', '400 m', '723 m', '2,500 m'],
      correctIndex: 2,
      explanation:
        'Weddell Seals dive beneath solid Antarctic fast ice down to a documented record of 723 m.',
      kameContext: 'Weddell Seal 723 m under-ice dive record.',
    },
    {
      id: 'weddell-q2',
      prompt: 'How do Weddell Seals keep their breathing holes open through thick Antarctic fast ice?',
      options: [
        'They melt it with warm breath',
        'They rasp and ream the ice with specialized teeth',
        'They smash it with their tail',
        'They wait for penguins to dig them',
      ],
      correctIndex: 1,
      explanation:
        'Weddell Seals use forward-angled canine and incisor teeth to saw and ream breathing holes through thick sea ice.',
      kameContext: 'Weddell Seal ice-reaming teeth.',
    },
    {
      id: 'weddell-q3',
      prompt: 'Which organ acts like a "turbo oxygen sponge" during a Weddell Seal’s dive?',
      options: [
        'The spleen, contracting to pump stored red blood cells into circulation',
        'The swim bladder',
        'The liver, releasing air bubbles',
        'The ear canal',
      ],
      correctIndex: 0,
      explanation:
        'A Weddell Seal’s spleen contracts early in the dive, squeezing a reserve of oxygen-rich red blood cells into the bloodstream.',
      kameContext: 'Weddell Seal spleen contraction oxygen boost.',
    },
    {
      id: 'weddell-q4',
      prompt: 'How are a Weddell Seal’s dive oxygen stores roughly split?',
      options: [
        '90% lung, 10% muscle',
        '60% blood, 35% muscle myoglobin, 5% lung',
        '50% air sacs, 50% flippers',
        '100% blubber',
      ],
      correctIndex: 1,
      explanation:
        'Weddell Seals exhale before diving and rely on ~60% blood oxygen and ~35% muscle myoglobin, with only ~5% in the lungs.',
      kameContext: 'Weddell Seal oxygen stores: 60% blood, 35% muscle, 5% lung.',
    },
    {
      id: 'weddell-q5',
      prompt: 'What eerie sounds are Weddell Seals famous for making beneath the Antarctic fast ice?',
      options: [
        '230 dB whale bangs',
        'Descending sci-fi "laser-beam" trills and chirps',
        'Silent clicks only',
        'Frog croaks',
      ],
      correctIndex: 1,
      explanation:
        'Weddell Seals broadcast haunting, descending electronic-sounding trills and chirps that echo for kilometers under the ice.',
      kameContext: 'Weddell Seal sci-fi acoustic trills beneath fast ice.',
    },
    {
      id: 'weddell-q6',
      prompt: 'How do Weddell Seals flush hiding Antarctic Silverfish out of ice cracks?',
      options: [
        'They flash bioluminescent spots',
        'They blow bursts of bubbles into icy crevices',
        'They clap their flippers',
        'They use electric shocks',
      ],
      correctIndex: 1,
      explanation:
        'Blowing streams of bubbles into cracks beneath the sea ice startles hiding silverfish out into open water.',
      kameContext: 'Weddell Seal bubble-flushing hunting tactic.',
    },
    {
      id: 'weddell-q7',
      prompt: 'How does a Weddell Seal find its breathing hole again in dim under-ice water?',
      options: [
        'By following the glowing turquoise shaft of sunlight pouring through the hole',
        'By smelling snow from 500 m down',
        'By asking Leopard Seals',
        'It can breathe underwater',
      ],
      correctIndex: 0,
      explanation:
        'Openings in the fast ice shine like bright turquoise beacons from below, guiding the seal straight back to air.',
      kameContext: 'Weddell Seal navigating back to glowing turquoise ice holes.',
    },
    {
      id: 'weddell-q8',
      prompt: 'How low does a Weddell Seal’s heart rate slow during an under-ice dive?',
      options: ['120 bpm', '75 bpm', 'Toward ~14 bpm', '0 bpm'],
      correctIndex: 2,
      explanation:
        'Dive bradycardia drops the seal’s heart rate toward ~14 bpm, stretching oxygen for long under-ice hunts.',
      kameContext: 'Weddell Seal dive bradycardia (~14 bpm).',
    },
    {
      id: 'weddell-q9',
      prompt: 'Why is living under solid Antarctic fast ice helpful for Weddell Seals?',
      options: [
        'It keeps surface predators like Orcas and Leopard Seals away from their core haul-out holes',
        'The water is boiling hot',
        'There is no pressure under ice',
        'Fish fall from the sky',
      ],
      correctIndex: 0,
      explanation:
        'Thick fast ice blocks Orcas and limits Leopard Seals, giving Weddell Seals a safer nursery and foraging zone.',
      kameContext: 'Antarctic fast ice shelter from surface predators.',
    },
    {
      id: 'weddell-q10',
      prompt: 'What is a typical adult Weddell Seal’s size?',
      options: ['~3 m long and ~450 kg', '17 m and 45 tons', '50 cm and 5 kg', '8 m and 6 tons'],
      correctIndex: 0,
      explanation:
        'Adult Weddell Seals measure around 3 meters long and weigh roughly 450 kg.',
      kameContext: 'Weddell Seal size (~3 m, ~450 kg).',
    },
  ],

  narwhal: [
    {
      id: 'narwhal-q1',
      prompt: 'How deep can an Arctic Narwhal dive beneath Baffin Bay winter pack ice?',
      options: ['200 m', '600 m', 'Up to 1,800 m', '3,500 m'],
      correctIndex: 2,
      explanation:
        'Narwhals routinely plunge past 1,000 m down to 1,800 m in Baffin Bay hunting Greenland halibut in winter.',
      kameContext: 'Narwhal 1,800 m winter dive depth in Baffin Bay.',
    },
    {
      id: 'narwhal-q2',
      prompt: 'What actually IS a Narwhal’s iconic 3-meter spiraled tusk?',
      options: [
        'A bone horn growing from the nose',
        'An overgrown upper-left canine tooth packed with ~10 million nerve endings',
        'A hardened whisker',
        'A hollow breathing snorkel',
      ],
      correctIndex: 1,
      explanation:
        'The tusk is a sensory spiral tooth with ~10 million nerve endings that sample water temperature, pressure, and salinity.',
      kameContext: 'Narwhal tusk anatomy (sensory tooth with 10 million nerve endings).',
    },
    {
      id: 'narwhal-q3',
      prompt: 'Why does a Narwhal have NO dorsal fin on its back?',
      options: [
        'So it can swim faster than tuna',
        'To glide cleanly beneath jagged shifting Arctic sea ice without snagging',
        'Because it is a fish',
        'To hide from birds',
      ],
      correctIndex: 1,
      explanation:
        'Lacking a dorsal fin lets Narwhals press right up against narrow ice leads and swim beneath jagged pack ice.',
      kameContext: 'Narwhal dorsal-finless adaptation for Arctic pack ice.',
    },
    {
      id: 'narwhal-q4',
      prompt: 'What is special about a Narwhal’s echolocation beam?',
      options: [
        'It sprays backward from the tail',
        'It is a razor-thin 5° laser-beam cone—the narrowest sonar beam on Earth',
        'It only works above water',
        'It glows red',
      ],
      correctIndex: 1,
      explanation:
        'Narwhals focus the most directional (~5°) echolocation beam of any animal to scan dark Arctic trenches and ice gaps.',
      kameContext: 'Narwhal 5-degree narrowest sonar beam on Earth.',
    },
    {
      id: 'narwhal-q5',
      prompt: 'How do Narwhals sometimes use their tusk when hunting Greenland halibut?',
      options: [
        'They spear fish like a harpoon',
        'They deliver a quick lateral "tusk-tap" stun before vacuum-suctioning prey whole',
        'They use it as a fishing rod',
        'They dig holes in mud',
      ],
      correctIndex: 1,
      explanation:
        'Drone and field observations show Narwhals tapping and stunning fleeing fish with a quick lateral swipe of the tusk before suction-feeding.',
      kameContext: 'Narwhal lateral tusk-tap stun and suction feeding.',
    },
    {
      id: 'narwhal-q6',
      prompt: 'How low can a Narwhal’s heart rate drop during a deep Baffin Bay dive?',
      options: ['60 bpm', '40 bpm', '6–10 bpm', '120 bpm'],
      correctIndex: 2,
      explanation:
        'Extreme dive bradycardia slows the Narwhal’s heart down toward 6–10 bpm while myoglobin-rich muscles fuel the dive.',
      kameContext: 'Narwhal dive bradycardia (6-10 bpm) and 50% muscle myoglobin.',
    },
    {
      id: 'narwhal-q7',
      prompt: 'How do Narwhals rest safely beneath shifting Arctic pack ice?',
      options: [
        'They sleep with one brain hemisphere at a time while the other watches the ice lead',
        'They crawl onto icebergs',
        'They sink to 1,800 m and sleep for 6 hours',
        'They never sleep',
      ],
      correctIndex: 0,
      explanation:
        'Unihemispheric sleep lets one half of the brain rest while the other tracks shifting sea ice and breathing cracks.',
      kameContext: 'Narwhal half-brain (unihemispheric) rest under pack ice.',
    },
    {
      id: 'narwhal-q8',
      prompt: 'Where does a Narwhal store ~50% of its dive oxygen?',
      options: [
        'In its hollow tusk',
        'In dark-red muscle myoglobin (plus ~41% in blood and ~9% in lungs)',
        'In its skin',
        'In its tail flukes only',
      ],
      correctIndex: 1,
      explanation:
        'Like other deep-diving cetaceans, Narwhals pack ~50% of their oxygen in muscle myoglobin and ~41% in blood.',
      kameContext: 'Narwhal oxygen distribution (50% muscle, 41% blood, 9% lung).',
    },
    {
      id: 'narwhal-q9',
      prompt: 'At ~520 m under Baffin Bay, how strong is the water pressure?',
      options: ['5 atmospheres', '15 atmospheres', '~53 atmospheres', '500 atmospheres'],
      correctIndex: 2,
      explanation:
        'Hydrostatic pressure adds ~1 atm every 10 m, reaching ~53 atm at 520 m where the Narwhal’s lungs are folded flat.',
      kameContext: 'Narwhal 53 atm pressure and lung collapse at 520 m.',
    },
    {
      id: 'narwhal-q10',
      prompt: 'Which deep-water Arctic flatfish is a prime winter target for Baffin Bay Narwhals?',
      options: ['Greenland Halibut', 'Coral Trout', 'Flying Fish', 'Parrotfish'],
      correctIndex: 0,
      explanation:
        'Greenland Halibut thrive on deep Baffin Bay slopes past 1,000 m, making them a key winter prey for Narwhals.',
      kameContext: 'Greenland Halibut as winter deep-dive prey for Narwhals.',
    },
  ],

  leatherback: [
    {
      id: 'leatherback-q1',
      prompt: 'What is the deepest documented dive for a Leatherback Sea Turtle (a reptile record)?',
      options: ['120 m', '450 m', '1,280 m', '2,500 m'],
      correctIndex: 2,
      explanation:
        'During ocean migrations, a tracked Leatherback reached 1,280 m—the deepest dive recorded for any reptile.',
      kameContext: 'Leatherback Sea Turtle 1,280 m reptile dive record.',
    },
    {
      id: 'leatherback-q2',
      prompt: 'How is a Leatherback’s shell different from hard-shelled sea turtles?',
      options: [
        'It has no shell at all',
        'It has a flexible 7-ridge leathery dermal carapace with no rigid scutes',
        'It is made of solid steel-hard bone plates',
        'It inflates like a balloon',
      ],
      correctIndex: 1,
      explanation:
        'Its flexible, 7-ridge leathery shell lacks rigid scutes so it can flex safely under rising water pressure.',
      kameContext: 'Leatherback 7-ridge flexible leathery carapace.',
    },
    {
      id: 'leatherback-q3',
      prompt: 'How can a Leatherback stay active in cold Nova Scotia shelf water?',
      options: [
        'Giant body mass, thick fat, nonstop swimming, and flipper-base heat exchangers keep its core up to +18°C warmer than the sea',
        'It drinks hot vent water',
        'It grows thick fur in winter',
        'It hibernates on the beach',
      ],
      correctIndex: 0,
      explanation:
        'Gigantothermy—large body size, insulating fat, continuous muscle heat, and counter-current heat exchangers—keeps its core up to +18°C warmer.',
      kameContext: 'Leatherback gigantothermy (+18°C core warmth) and flipper heat exchangers.',
    },
    {
      id: 'leatherback-q4',
      prompt: 'What is the main food Leatherbacks migrate thousands of kilometers to Nova Scotia to eat?',
      options: ['Crabs and clams', 'Jellyfish (such as Lion’s Mane and Moon Jellyfish)', 'Seaweed', 'Tuna'],
      correctIndex: 1,
      explanation:
        'Leatherbacks are specialized gelatinous-prey hunters, migrating from tropical beaches to feast on cold-water jellyfish.',
      kameContext: 'Leatherback specialized jellyfish diet off Nova Scotia.',
    },
    {
      id: 'leatherback-q5',
      prompt: 'What prevents a slippery jellyfish from escaping once a Leatherback swallows it?',
      options: [
        'Sharp molar teeth',
        'Backward-pointing throat spikes (papillae) while seawater squirts back out',
        'Sticky venom',
        'A hard beak clamp',
      ],
      correctIndex: 1,
      explanation:
        'Rows of backward-pointing spines line the mouth and esophagus, trapping jellies while excess seawater is expelled.',
      kameContext: 'Leatherback backward-pointing throat spikes for trapping jellyfish.',
    },
    {
      id: 'leatherback-q6',
      prompt: 'Roughly how many jellyfish might a Leatherback eat in a single day off Nova Scotia?',
      options: ['1 or 2', 'Around 10', 'Around 200', 'Over 50,000'],
      correctIndex: 2,
      explanation:
        'Because jellyfish are mostly water, scientists estimate a Leatherback off Nova Scotia may consume around 200 in a day.',
      kameContext: 'Leatherback daily intake (~200 jellyfish/day).',
    },
    {
      id: 'leatherback-q7',
      prompt: 'How do Leatherback windpipes handle pressure during a deep dive?',
      options: [
        'The cartilaginous windpipe folds flat instead of being crushed',
        'They fill with concrete-like bone',
        'They detach at 50 m',
        'They pump out water',
      ],
      correctIndex: 0,
      explanation:
        'Its flexible cartilaginous trachea folds flat under pressure and re-expands smoothly on ascent.',
      kameContext: 'Leatherback folding cartilaginous windpipe.',
    },
    {
      id: 'leatherback-q8',
      prompt: 'How typical are Leatherback foraging dives on the Nova Scotia shelf (< 200 m)?',
      options: [
        'Usually shallower than ~50 m in daylight waters',
        'Always deeper than 1,000 m',
        'Only at midnight on the seafloor',
        'Never deeper than 1 m',
      ],
      correctIndex: 0,
      explanation:
        'On the Nova Scotia shelf, foraging dives are usually shallower than ~50 m; dives past 300 m occur mostly during ocean crossings.',
      kameContext: 'Leatherback shallow shelf foraging (<50 m) vs migration plunges.',
    },
    {
      id: 'leatherback-q9',
      prompt: 'How does a Leatherback propel itself through the water?',
      options: [
        'Sweeping figure-8 "wing-flight" strokes with broad front flippers wider than its shell',
        'Jet propulsion from its mouth',
        'Wiggling its tail fin side to side',
        'Walking on the seabed',
      ],
      correctIndex: 0,
      explanation:
        'Long, wing-like front flippers drive smooth figure-8 lift strokes like underwater flight.',
      kameContext: 'Leatherback figure-8 front-flipper wing-flight.',
    },
    {
      id: 'leatherback-q10',
      prompt: 'Where does a Leatherback store most of its dive oxygen?',
      options: [
        'Mostly in blood (~48%) and muscle (~32%), with ~20% in lungs',
        '100% in its shell',
        'Zero in blood',
        'Only in throat spikes',
      ],
      correctIndex: 0,
      explanation:
        'Leatherbacks carry ~48% of oxygen in blood, ~32% in muscle, and ~20% in lungs.',
      kameContext: 'Leatherback oxygen stores (48% blood, 32% muscle, 20% lung).',
    },
  ],

  beaked_whale: [
    {
      id: 'beaked_whale-q1',
      prompt: 'What are the documented depth and breath-hold records for Cuvier’s Beaked Whale?',
      options: [
        '900 m and 30 minutes',
        '1,500 m and 60 minutes',
        '2,992 m (~300 atm) and 222 minutes (3 h 42 min)',
        '5,000 m and 12 hours',
      ],
      correctIndex: 2,
      explanation:
        'A tagged Cuvier’s Beaked Whale off Southern California reached 2,992 m, and one off Cape Hatteras held its breath for 222 minutes!',
      kameContext: 'Cuvier’s Beaked Whale 2,992 m depth and 222-minute breath-hold records.',
    },
    {
      id: 'beaked_whale-q2',
      prompt: 'Why does Cuvier’s Beaked Whale stay in total "radio silence" above ~450–525 m?',
      options: [
        'Its sonar does not work in warm water',
        'To stay acoustically invisible to killer whales listening near the surface',
        'To avoid waking up squid',
        'Because its lungs are too loud',
      ],
      correctIndex: 1,
      explanation:
        'Staying silent near the surface prevents eavesdropping killer whales (Orcas) from tracking the whale during descent and ascent.',
      kameContext: 'Cuvier’s Beaked Whale acoustic silence above ~450-525 m to evade Orcas.',
    },
    {
      id: 'beaked_whale-q3',
      prompt: 'What does Cuvier’s Beaked Whale do with its small flippers during a steep dive?',
      options: [
        'Spreads them wide like wings',
        'Tucks them neatly into recessed flank pockets for sleek streamlining',
        'Flaps them rapidly',
        'Uses them to dig',
      ],
      correctIndex: 1,
      explanation:
        'Recessed flipper pockets on its flanks let the whale streamline its torpedo body during steep descents.',
      kameContext: 'Cuvier’s Beaked Whale recessed flank flipper pockets.',
    },
    {
      id: 'beaked_whale-q4',
      prompt: 'What are typical foraging dive depths and durations off Cape Hatteras?',
      options: [
        'Average ~1,456 m and ~59 minutes',
        'Average ~50 m and ~3 minutes',
        'Average ~4,000 m and ~5 hours',
        'Average ~200 m and ~10 minutes',
      ],
      correctIndex: 0,
      explanation:
        'Off Cape Hatteras, routine deep foraging dives average ~1,456 m and ~59 minutes.',
      kameContext: 'Cape Hatteras routine foraging (~1,456 m, ~59 min).',
    },
    {
      id: 'beaked_whale-q5',
      prompt: 'When does progressive alveolar collapse begin in Cuvier’s Beaked Whale?',
      options: [
        'Below ~50–100 m, limiting further nitrogen uptake at depth',
        'Only below 2,500 m',
        'Never',
        'At 1 m',
      ],
      correctIndex: 0,
      explanation:
        'Progressive alveolar collapse below ~50–100 m shunts air away from gas-exchange surfaces to sharply limit nitrogen uptake.',
      kameContext: 'Cuvier’s Beaked Whale progressive alveolar collapse (~50-100 m).',
    },
    {
      id: 'beaked_whale-q6',
      prompt: 'How are Cuvier’s Beaked Whale oxygen stores distributed?',
      options: [
        '~48% in myoglobin-rich muscle, ~42% in blood, ~10% in lungs',
        '90% in lungs',
        '100% in blubber',
        '80% in the beak',
      ],
      correctIndex: 0,
      explanation:
        'Myoglobin-packed muscles (~48%) and blood (~42%) carry 90% of its dive oxygen, with only ~10% in lungs.',
      kameContext: 'Cuvier’s Beaked Whale oxygen stores (48% muscle, 42% blood, 10% lung).',
    },
    {
      id: 'beaked_whale-q7',
      prompt: 'What happens to Cuvier’s Beaked Whale echolocation around ~450–525 m on descent?',
      options: [
        'It switches ON focused cyan echolocation clicks to scan for deep-sea squid',
        'It turns OFF for the rest of the dive',
        'It switches to singing',
        'It emits light flashes',
      ],
      correctIndex: 0,
      explanation:
        'Once safely below ~450–525 m, the whale switches on focused echolocation clicks to hunt deep-sea squid and fish.',
      kameContext: 'Cuvier’s Beaked Whale echolocation activation past ~450-525 m.',
    },
    {
      id: 'beaked_whale-q8',
      prompt: 'How does Cuvier’s Beaked Whale climb back from a 1,500 m+ hunt?',
      options: [
        'Usually in a long, silent diagonal climb rather than straight vertical',
        'By breaching straight out at 60 km/h',
        'By riding hydrothermal plumes',
        'Only at noon',
      ],
      correctIndex: 0,
      explanation:
        'After turning off sonar on ascent, it climbs diagonally and quietly back toward the surface.',
      kameContext: 'Cuvier’s Beaked Whale diagonal silent ascent.',
    },
    {
      id: 'beaked_whale-q9',
      prompt: 'What is the main prey Cuvier’s Beaked Whales hunt in the Cape Hatteras Midnight Zone?',
      options: ['Deep-sea squid and deep-sea fish', 'Kelp', 'Krill only', 'Sea turtles'],
      correctIndex: 0,
      explanation:
        'They suction-feed on deep-sea squid and abyssal fish along steep continental slopes.',
      kameContext: 'Cuvier’s Beaked Whale deep-sea squid and fish diet.',
    },
    {
      id: 'beaked_whale-q10',
      prompt: 'At 2,992 m, roughly how many atmospheres of pressure crush down on the whale?',
      options: ['~30 atm', '~100 atm', '~300 atm', '~1,000 atm'],
      correctIndex: 2,
      explanation:
        'At nearly 3,000 m depth, hydrostatic pressure reaches roughly 300 atmospheres!',
      kameContext: 'Hydrostatic pressure (~300 atm at 2,992 m).',
    },
  ],

  bluefin_tuna: [
    {
      id: 'bluefin_tuna-q1',
      prompt: 'Why can a Pacific Bluefin Tuna NEVER stop swimming motionless?',
      options: [
        'It will sink to the seafloor immediately',
        'It is an obligate ram ventilator that must force water over its gills 24/7',
        'Its fins lock if it slows down',
        'It has lungs that collapse at 5 m',
      ],
      correctIndex: 1,
      explanation:
        'Bluefin Tuna cruise with mouths slightly parted—stopping motionless halts oxygen flow over their gills.',
      kameContext: 'Pacific Bluefin Tuna obligate ram ventilation.',
    },
    {
      id: 'bluefin_tuna-q2',
      prompt: 'How does a Pacific Bluefin Tuna cut water drag when diving rapidly?',
      options: [
        'It tucks its 1st dorsal and pectoral fins flush into recessed body grooves',
        'It sheds its scales',
        'It inflates its belly',
        'It swims backward',
      ],
      correctIndex: 0,
      explanation:
        'Folding its 1st dorsal and pectoral fins into body grooves turns it into a sleek hydrodynamic torpedo.',
      kameContext: 'Bluefin Tuna recessed fin grooves for drag reduction.',
    },
    {
      id: 'bluefin_tuna-q3',
      prompt: 'What keeps a Bluefin Tuna’s deep swimming muscles warm in cold water?',
      options: [
        'Thick whale blubber',
        'Counter-current heat exchangers called retia mirabilia',
        'Swallowing warm volcanic rocks',
        'Air-filled feathers',
      ],
      correctIndex: 1,
      explanation:
        'Retia mirabilia recycle metabolic heat from dark red swimming muscles, keeping the propulsion engine warm.',
      kameContext: 'Bluefin Tuna retia mirabilia regional endothermy.',
    },
    {
      id: 'bluefin_tuna-q4',
      prompt: 'What happens to a Bluefin Tuna’s heart during a deep sub-thermocline pursuit?',
      options: [
        'It stays hot while muscles freeze',
        'Because the heart is fed directly by gill-chilled blood, it chills to match the cold water',
        'It doubles in size',
        'It stops beating for 20 minutes',
      ],
      correctIndex: 1,
      explanation:
        'While retia mirabilia keep red muscle warm, the gill-fed heart chills toward ambient water temperature and slows down.',
      kameContext: 'Bluefin Tuna hot muscle vs cold gill-fed heart.',
    },
    {
      id: 'bluefin_tuna-q5',
      prompt: 'Why do Pacific Bluefin Tuna perform vertical "bounce dives" back to the surface?',
      options: [
        'To breathe air',
        'To rapidly rewarm their chilled gill-fed heart in warm Kuroshio surface water',
        'To sunbathe on rocks',
        'To escape krill',
      ],
      correctIndex: 1,
      explanation:
        'Steep cold-induced slowing of the heart triggers a bounce dive back into warm surface water to rewarm cardiac output.',
      kameContext: 'Bluefin Tuna bounce-dive thermal reset.',
    },
    {
      id: 'bluefin_tuna-q6',
      prompt: 'How deep do Pacific Bluefin Tuna routinely dive below the ~200 m thermocline?',
      options: [
        '300–550 m (with occasional plunges past 600 m)',
        'Only 5 m',
        '3,000 m',
        '5,000 m',
      ],
      correctIndex: 0,
      explanation:
        'Pacific Bluefin routinely hunt sub-thermocline prey at 300–550 m, with occasional deeper plunges past 600 m.',
      kameContext: 'Pacific Bluefin Tuna routine 300-550 m dive band.',
    },
    {
      id: 'bluefin_tuna-q7',
      prompt: 'How far can Pacific Bluefin Tuna migrate across the ocean?',
      options: ['Up to 50 km', 'Over 7,600 km across the Pacific', 'Only 500 km', 'They never migrate'],
      correctIndex: 1,
      explanation:
        'Juvenile and adult Pacific Bluefin make trans-Pacific migrations exceeding 7,600 km between Japan and North America.',
      kameContext: 'Pacific Bluefin Tuna 7,600+ km trans-Pacific migration.',
    },
    {
      id: 'bluefin_tuna-q8',
      prompt: 'How much of a Bluefin Tuna’s oxygen is stored in lungs?',
      options: ['45%', '20%', '0% — fish use gills, not lungs', '80%'],
      correctIndex: 2,
      explanation:
        'As a bony fish, a Bluefin Tuna has 0% lung oxygen; it extracts dissolved oxygen continuously via gills (~52% muscle, ~48% blood).',
      kameContext: 'Bluefin Tuna 0% lung / 24/7 ram gill oxygen.',
    },
    {
      id: 'bluefin_tuna-q9',
      prompt: 'Which major warm western boundary current off Japan is featured in the Bluefin Tuna dive?',
      options: ['Kuroshio Current', 'Humboldt Current', 'Antarctic Circumpolar Current', 'Benguela Current'],
      correctIndex: 0,
      explanation:
        'Off Japan’s Kuroshio Current, warm surface fronts meet prey-rich deep scattering layers.',
      kameContext: 'Kuroshio Current habitat for Pacific Bluefin Tuna.',
    },
    {
      id: 'bluefin_tuna-q10',
      prompt: 'At what gentle speed does a Bluefin Tuna cruise on "autopilot" at night?',
      options: ['~3–6 km/h', '0 km/h (dead stop)', '150 km/h', '0.1 km/h'],
      correctIndex: 0,
      explanation:
        'Even during calm autopilot cruising at ~3–6 km/h, steady tail beats keep oxygenated water flowing over its gills.',
      kameContext: 'Bluefin Tuna ~3-6 km/h autopilot ram-cruise.',
    },
  ],
};

export const DIVER_ANIMAL_QUIZZES: Record<string, readonly QuizQuestion[]> = {
  toothfish: [
    {
      id: 'animal-toothfish-q1',
      prompt: 'What helps Antarctic Toothfish thrive in sub-zero Southern Ocean water?',
      options: [
        'Thick blubber like a whale',
        'Antifreeze glycoproteins in their blood',
        'Warm hydrothermal vents',
        'Air-filled lungs',
      ],
      correctIndex: 1,
      explanation:
        'Antarctic Toothfish produce biological antifreeze proteins that keep ice crystals from growing in their blood.',
      kameContext: 'Antarctic Toothfish antifreeze blood adaptation.',
    },
    {
      id: 'animal-toothfish-q2',
      prompt: 'Which deep-diving Antarctic predators hunt Toothfish down past 1,000 m?',
      options: [
        'Sperm Whales and Southern Elephant Seals',
        'Marine Iguanas',
        'Manta Rays',
        'Northern Gannets',
      ],
      correctIndex: 0,
      explanation:
        'Both Bull Sperm Whales and Southern Elephant Seals dive past 1,000 m to hunt large, oily Antarctic Toothfish.',
      kameContext: 'Antarctic Toothfish as deep prey for Sperm Whales and Elephant Seals.',
    },
  ],
  colossal_squid: [
    {
      id: 'animal-colossal-squid-q1',
      prompt: 'What makes a Colossal Squid’s arms different from a Giant Squid’s?',
      options: [
        'Rotating sharp hooks on its tentacle clubs and arms',
        'Glowing feathers',
        'Bony teeth along its fins',
        'Suction-only pads with zero hooks',
      ],
      correctIndex: 0,
      explanation:
        'Colossal Squid carry swiveling hooks on their tentacle clubs—often leaving circular scars on Bull Sperm Whales!',
      kameContext: 'Colossal Squid swiveling hooks and Sperm Whale battles.',
    },
    {
      id: 'animal-colossal-squid-q2',
      prompt: 'Why do Colossal Squid have the largest eyes in the animal kingdom (dinner-plate sized)?',
      options: [
        'To see sunlight at 0 m',
        'To detect faint bioluminescent ripples of approaching Sperm Whales in the Midnight Zone',
        'To focus solar beams',
        'To scare away krill',
      ],
      correctIndex: 1,
      explanation:
        'Huge eyes let Colossal Squid spot faint bioluminescent flashes triggered by diving predators in pitch-black water.',
      kameContext: 'Colossal Squid giant eyes for Midnight Zone bioluminescence.',
    },
  ],
  halibut: [
    {
      id: 'animal-halibut-q1',
      prompt: 'Where do Baffin Bay Narwhals hunt Greenland Halibut in winter?',
      options: [
        'On sunny coral reefs',
        'Along deep Arctic trenches past 1,000 m',
        'Inside shallow tidepools',
        'On top of icebergs',
      ],
      correctIndex: 1,
      explanation:
        'Greenland Halibut inhabit deep, cold Arctic slopes where Narwhals dive up to 1,800 m to stun and suction-feed on them.',
      kameContext: 'Greenland Halibut deep Baffin Bay habitat.',
    },
    {
      id: 'animal-halibut-q2',
      prompt: 'What is unusual about a Greenland Halibut’s eyes compared to most flatfish?',
      options: [
        'Its left eye sits near the dorsal ridge, giving it wider upward vision',
        'It has eight eyes',
        'It has no eyes',
        'Its eyes glow bright red',
      ],
      correctIndex: 0,
      explanation:
        'Unlike bottom-hugging flatfish, Greenland Halibut often swim upright in midwater with one eye perched on the top edge.',
      kameContext: 'Greenland Halibut dorsal-edge eye and midwater swimming.',
    },
  ],
  arctic_cod: [
    {
      id: 'animal-arctic_cod-q1',
      prompt: 'Where do Arctic Cod often shelter beneath Baffin Bay pack ice?',
      options: [
        'Inside crevices and brine channels on the underside of sea ice',
        'In tropical lagoons',
        'At 4,000 m vents',
        'Inside whale blowholes',
      ],
      correctIndex: 0,
      explanation:
        'Arctic Cod hide in under-ice crevices and feed on ice-algae grazers, forming a keystone link for Narwhals and seals.',
      kameContext: 'Arctic Cod under-ice crevice habitat.',
    },
    {
      id: 'animal-arctic_cod-q2',
      prompt: 'How do Arctic Cod survive in sub-zero Arctic seawater?',
      options: [
        'Antifreeze proteins in their blood prevent freezing',
        'They migrate to the equator every night',
        'They grow thick fur',
        'They breathe warm air',
      ],
      correctIndex: 0,
      explanation:
        'Like Antarctic Silverfish, Arctic Cod evolved antifreeze glycoproteins to thrive in freezing polar water.',
      kameContext: 'Arctic Cod antifreeze blood proteins.',
    },
  ],
  lions_mane_jelly: [
    {
      id: 'animal-lions_mane_jelly-q1',
      prompt: 'How does a Leatherback Sea Turtle eat stinging Lion’s Mane Jellyfish safely?',
      options: [
        'Backward-pointing throat spikes trap the jelly while seawater squirts out',
        'It cooks them first',
        'It only eats the tentacles after drying them',
        'It uses molar teeth to chew',
      ],
      correctIndex: 0,
      explanation:
        'Leatherbacks are immune to the stings and use backward-pointing esophageal papillae to swallow jellies whole.',
      kameContext: 'Leatherback feeding on Lion’s Mane Jellyfish.',
    },
    {
      id: 'animal-lions_mane_jelly-q2',
      prompt: 'Why are Lion’s Mane Jellyfish so abundant on the cold Nova Scotia shelf?',
      options: [
        'Cold, nutrient-rich shelf currents fuel massive summer-autumn jellyfish blooms',
        'They only live in freshwater rivers',
        'They grow on coral reefs',
        'They are planted by turtles',
      ],
      correctIndex: 0,
      explanation:
        'Nutrient-rich North Atlantic shelf waters support dense Lion’s Mane blooms that draw migrating Leatherbacks.',
      kameContext: 'Lion’s Mane Jellyfish blooms on Nova Scotia shelf.',
    },
  ],
  moon_jelly: [
    {
      id: 'animal-moon_jelly-q1',
      prompt: 'How can you recognize a Moon Jellyfish by its translucent bell?',
      options: [
        'Four horseshoe-shaped gonads arranged like a clover in the center',
        'A hard bony shell',
        'Bright electric-blue fins',
        'A 3-meter spiral tusk',
      ],
      correctIndex: 0,
      explanation:
        'Moon Jellies have four distinctive clover-like horseshoe rings visible right through their umbrella bell.',
      kameContext: 'Moon Jellyfish clover-shaped gonads.',
    },
    {
      id: 'animal-moon_jelly-q2',
      prompt: 'Why must a Leatherback eat ~200 Moon or Lion’s Mane jellies a day?',
      options: [
        'Jellyfish are ~95% water and very low in calories',
        'Each jelly weighs 50 kg',
        'Turtles store them in their shell',
        'Jellies swim faster than tuna',
      ],
      correctIndex: 0,
      explanation:
        'Because gelatinous prey is mostly water, a 600 kg Leatherback needs huge daily volumes to fuel its warm core.',
      kameContext: 'Low-calorie water-rich jellyfish diet of Leatherbacks.',
    },
  ],
  hatteras_squid: [
    {
      id: 'animal-hatteras_squid-q1',
      prompt: 'How do Cuvier’s Beaked Whales catch deep-sea squid off Cape Hatteras?',
      options: [
        'With focused echolocation past ~500 m followed by rapid suction-feeding',
        'With giant baleen plates',
        'With a 3-meter tusk',
        'With electric shocks',
      ],
      correctIndex: 0,
      explanation:
        'Cuvier’s Beaked Whales have almost no functional teeth for chewing; they lock on with sonar and vacuum-suction squid whole.',
      kameContext: 'Cuvier’s Beaked Whale echolocation and suction feeding on squid.',
    },
    {
      id: 'animal-hatteras_squid-q2',
      prompt: 'At what depths do Cape Hatteras deep-sea squid dwell during the day?',
      options: [
        'In the dark Twilight and Midnight Zones (~500–2,000+ m)',
        'Only in sunlit tidepools',
        'Inside coral heads at 2 m',
        'On sandy beaches',
      ],
      correctIndex: 0,
      explanation:
        'Deep-sea squid shelter in dark mesopelagic and bathypelagic waters where Cuvier’s Beaked Whales forage.',
      kameContext: 'Deep-sea squid Twilight/Midnight Zone habitat.',
    },
  ],
  japanese_anchovy: [
    {
      id: 'animal-japanese_anchovy-q1',
      prompt: 'Why do Japanese Anchovies form dense, shimmering baitballs in the Kuroshio Current?',
      options: [
        'Safety in numbers—confusing visual predators like Pacific Bluefin Tuna',
        'To sleep motionless at the bottom',
        'To heat the water by 20°C',
        'To build coral reefs',
      ],
      correctIndex: 0,
      explanation:
        'Schooling in tight synchronized baitballs makes it harder for fast predators to single out one fish.',
      kameContext: 'Japanese Anchovy schooling defense in Kuroshio Current.',
    },
    {
      id: 'animal-japanese_anchovy-q2',
      prompt: 'What do Japanese Anchovies filter from Kuroshio surface fronts?',
      options: ['Plankton and tiny crustaceans', 'Giant squid', 'Whale blubber', 'Seaweed roots'],
      correctIndex: 0,
      explanation:
        'Anchovies strain abundant copepods and plankton from nutrient-rich current fronts.',
      kameContext: 'Japanese Anchovy plankton diet.',
    },
  ],
  japanese_sardine: [
    {
      id: 'animal-japanese_sardine-q1',
      prompt: 'How does a Pacific Bluefin Tuna track Japanese Sardine schools?',
      options: [
        'With sharp vision and warm-muscle bursts along Kuroshio fronts',
        'With 230 dB sonar clicks',
        'With bumpy seal whiskers',
        'By waiting motionless on the seafloor',
      ],
      correctIndex: 0,
      explanation:
        'Bluefin Tuna rely on sharp eyesight and warm-muscle acceleration to intercept fast-moving sardine shoals.',
      kameContext: 'Bluefin Tuna visual hunting of Japanese Sardines.',
    },
    {
      id: 'animal-japanese_sardine-q2',
      prompt: 'How do Japanese Sardines feed as they swim in open water?',
      options: [
        'Gill rakers strain plankton as water passes through their open mouths',
        'They ambush whales',
        'They sting prey with tentacles',
        'They crack crabs with molars',
      ],
      correctIndex: 0,
      explanation:
        'Sardines sweep through productive fronts using fine gill rakers to filter plankton.',
      kameContext: 'Japanese Sardine filter feeding.',
    },
  ],
  beluga_whale: [
    {
      id: 'animal-beluga_whale-q1',
      prompt: 'Why are Beluga Whales nicknamed "sea canaries" in the Arctic?',
      options: [
        'For their rich variety of whistles, chirps, and clicks',
        'Because they have yellow feathers',
        'Because they fly over icebergs',
        'Because they only sing at dawn on land',
      ],
      correctIndex: 0,
      explanation:
        'Belugas are among the most vocal cetaceans, sharing Arctic pack-ice leads with Narwhals.',
      kameContext: 'Beluga Whale Arctic vocalizations and pack-ice neighbor.',
    },
    {
      id: 'animal-beluga_whale-q2',
      prompt: 'What feature do Belugas share with Narwhals for swimming under Arctic sea ice?',
      options: [
        'No dorsal fin, replaced by a tough dorsal ridge',
        'A 3-meter spiral tusk',
        'Green feathers',
        'Gills instead of lungs',
      ],
      correctIndex: 0,
      explanation:
        'Both Belugas and Narwhals lack a dorsal fin so they can swim smoothly beneath shifting pack ice.',
      kameContext: 'Beluga and Narwhal dorsal-finless ice adaptation.',
    },
  ],
  greenland_shark: [
    {
      id: 'animal-greenland_shark-q1',
      prompt: 'What makes the Greenland Shark one of the most extraordinary vertebrates in the Arctic?',
      options: [
        'It can live for centuries (250–500+ years) in icy deep water',
        'It sprints at 110 km/h',
        'It breathes air every 5 minutes',
        'It glows neon pink',
      ],
      correctIndex: 0,
      explanation:
        'Slow-cruising Greenland Sharks have the longest known vertebrate lifespan, thriving in frigid Arctic depths.',
      kameContext: 'Greenland Shark extreme longevity in cold Arctic water.',
    },
    {
      id: 'animal-greenland_shark-q2',
      prompt: 'How fast does a Greenland Shark typically cruise through cold Arctic water?',
      options: ['Very slowly (~1–2 km/h)', 'Over 80 km/h', '50 km/h', 'Only backward'],
      correctIndex: 0,
      explanation:
        'Its slow, energy-saving ~1–2 km/h glide matches its ultra-low cold-water metabolism.',
      kameContext: 'Greenland Shark slow energy-saving cruise.',
    },
  ],
  ringed_seal: [
    {
      id: 'animal-ringed_seal-q1',
      prompt: 'How do Arctic Ringed Seals maintain breathing holes in winter sea ice?',
      options: [
        'They scrape the ice with heavy claws on their front flippers',
        'They use a 3-meter tusk',
        'They melt it with laser sonar',
        'They never surface in winter',
      ],
      correctIndex: 0,
      explanation:
        'Ringed Seals use stout front-flipper claws to scratch open breathing holes through freezing Arctic ice.',
      kameContext: 'Ringed Seal front-flipper ice-clawing.',
    },
    {
      id: 'animal-ringed_seal-q2',
      prompt: 'How can you recognize a Ringed Seal’s coat?',
      options: [
        'Dark spots encircled by pale light-gray rings',
        'Bright orange stripes',
        'Pure white feathers',
        'Seven leathery ridges',
      ],
      correctIndex: 0,
      explanation:
        'Ringed Seals get their name from the pale rings surrounding darker spots on their back.',
      kameContext: 'Ringed Seal coat pattern.',
    },
  ],
  southern_elephant_seal: [
    {
      id: 'animal-southern_elephant_seal-q1',
      prompt: 'Why do Southern Elephant Seals exhale right before diving?',
      options: [
        'To empty their lungs and rely on oxygen stored in their huge blood volume (~65%)',
        'To float higher at the surface',
        'To make echolocation clicks',
        'To warm up the sea ice',
      ],
      correctIndex: 0,
      explanation:
        'Exhaling prevents nitrogen bends and lets their lungs fold flat while blood myoglobin/hemoglobin carries the dive.',
      kameContext: 'Southern Elephant Seal pre-dive exhalation.',
    },
    {
      id: 'animal-southern_elephant_seal-q2',
      prompt: 'How deep is the Southern Elephant Seal’s documented pinniped dive record?',
      options: ['2,388 m', '400 m', '723 m', '120 m'],
      correctIndex: 0,
      explanation:
        'Bulls dive up to 2,388 m—deeper than any other seal or sea lion.',
      kameContext: 'Southern Elephant Seal 2,388 m dive record.',
    },
  ],
  bull_sperm_whale_neighbor: [
    {
      id: 'animal-bull_sperm_whale_neighbor-q1',
      prompt: 'How do Sperm Whales sleep together in the open ocean?',
      options: [
        'Hanging vertically nose-up in silent pod drift-sleep at ~14–20 m',
        'Curled up on icebergs',
        'Buried in seafloor mud',
        'Swimming at 50 km/h',
      ],
      correctIndex: 0,
      explanation:
        'Pods drift vertically head-up near the surface for ~12-minute power naps buoyed by warm spermaceti oil.',
      kameContext: 'Sperm Whale vertical pod drift-sleep.',
    },
    {
      id: 'animal-bull_sperm_whale_neighbor-q2',
      prompt: 'How loud are a Sperm Whale’s echolocation clicks?',
      options: ['230 dB — the loudest animal sound on Earth', '40 dB', '90 dB', 'Silent'],
      correctIndex: 0,
      explanation:
        'Focused through the spermaceti organ, 230 dB clicks scan kilometers of pitch-black Midnight Zone water.',
      kameContext: 'Sperm Whale 230 dB clicks.',
    },
  ],
};

export const DIVER_STICKER_META: Record<string, SpeciesStickerMeta> = {
  toothfish: {
    key: 'toothfish',
    name: 'Antarctic Toothfish',
    emoji: '🐟',
    zoneLabel: 'Twilight & Midnight • 500–1,800 m',
    relatedExperiences: [
      { id: 'whale', label: 'Bull Sperm Whale' },
      { id: 'seal', label: 'Southern Elephant Seal' },
    ],
  },
  colossal_squid: {
    key: 'colossal_squid',
    name: 'Colossal Squid',
    emoji: '🦑',
    zoneLabel: 'Midnight Zone • 1,050–2,150 m',
    relatedExperiences: [
      { id: 'whale', label: 'Bull Sperm Whale' },
      { id: 'seal', label: 'Southern Elephant Seal' },
    ],
  },
  halibut: {
    key: 'halibut',
    name: 'Greenland Halibut',
    emoji: '🐟',
    zoneLabel: 'Arctic Midnight • 800–1,800 m',
    relatedExperiences: [{ id: 'narwhal', label: 'Arctic Narwhal' }],
  },
  arctic_cod: {
    key: 'arctic_cod',
    name: 'Arctic Cod',
    emoji: '🐟',
    zoneLabel: 'Pack-Ice Sunlight • 10–300 m',
    relatedExperiences: [{ id: 'narwhal', label: 'Arctic Narwhal' }],
  },
  lions_mane_jelly: {
    key: 'lions_mane_jelly',
    name: 'Lion’s Mane Jellyfish',
    emoji: '🪼',
    zoneLabel: 'Nova Scotia Shelf • 5–60 m',
    relatedExperiences: [{ id: 'leatherback', label: 'Leatherback Sea Turtle' }],
  },
  moon_jelly: {
    key: 'moon_jelly',
    name: 'Moon Jellyfish',
    emoji: '🪼',
    zoneLabel: 'Sunlit Shelf • 2–50 m',
    relatedExperiences: [{ id: 'leatherback', label: 'Leatherback Sea Turtle' }],
  },
  hatteras_squid: {
    key: 'hatteras_squid',
    name: 'Deep-Sea Squid',
    emoji: '🦑',
    zoneLabel: 'Midnight Slope • 800–2,200 m',
    relatedExperiences: [{ id: 'beaked_whale', label: 'Cuvier’s Beaked Whale' }],
  },
  japanese_anchovy: {
    key: 'japanese_anchovy',
    name: 'Japanese Anchovy',
    emoji: '🐟',
    zoneLabel: 'Kuroshio Front • 10–180 m',
    relatedExperiences: [{ id: 'bluefin_tuna', label: 'Pacific Bluefin Tuna' }],
  },
  japanese_sardine: {
    key: 'japanese_sardine',
    name: 'Japanese Sardine',
    emoji: '🐟',
    zoneLabel: 'Kuroshio Front • 15–200 m',
    relatedExperiences: [{ id: 'bluefin_tuna', label: 'Pacific Bluefin Tuna' }],
  },
  beluga_whale: {
    key: 'beluga_whale',
    name: 'Beluga Whale',
    emoji: '🐋',
    zoneLabel: 'Arctic Pack Ice • 0–400 m',
    relatedExperiences: [{ id: 'narwhal', label: 'Arctic Narwhal' }],
  },
  greenland_shark: {
    key: 'greenland_shark',
    name: 'Greenland Shark',
    emoji: '🦈',
    zoneLabel: 'Arctic Deep • 200–1,500 m',
    relatedExperiences: [{ id: 'narwhal', label: 'Arctic Narwhal' }],
  },
  ringed_seal: {
    key: 'ringed_seal',
    name: 'Arctic Ringed Seal',
    emoji: '🦭',
    zoneLabel: 'Arctic Ice Lead • 0–150 m',
    relatedExperiences: [{ id: 'narwhal', label: 'Arctic Narwhal' }],
  },
  southern_elephant_seal: {
    key: 'southern_elephant_seal',
    name: 'Southern Elephant Seal',
    emoji: '🦭',
    zoneLabel: 'Southern Ocean • 0–2,388 m',
    relatedExperiences: [
      { id: 'seal', label: 'Southern Elephant Seal' },
      { id: 'whale', label: 'Bull Sperm Whale' },
    ],
  },
  bull_sperm_whale_neighbor: {
    key: 'bull_sperm_whale_neighbor',
    name: 'Bull Sperm Whale',
    emoji: '🐋',
    zoneLabel: 'Southern Ocean • 0–2,150 m',
    relatedExperiences: [
      { id: 'whale', label: 'Bull Sperm Whale' },
      { id: 'beaked_whale', label: 'Cuvier’s Beaked Whale' },
    ],
  },
};
