import type { ExperienceId } from '../passportStore.js';
import type { QuizQuestion, SpeciesStickerMeta } from './types.js';

export const DEEP_LIFE_EPISODE_QUIZZES: Partial<Record<ExperienceId, readonly QuizQuestion[]>> = {
  barreleye_thief: [
    {
      id: 'barreleye_thief-q1',
      prompt: 'What are the two dark spots right above a Deep-Sea Barreleye’s tiny mouth?',
      options: [
        'Its nostrils—the real eyes are the giant emerald-green tubes inside its transparent dome!',
        'Its ears',
        'Its gills',
        'Bioluminescent lures',
      ],
      correctIndex: 0,
      explanation:
        'Those dark dots above the mouth are nostrils; the real eyes are twin emerald barrels behind a clear fluid-filled skull dome.',
      kameContext: 'Barreleye nostrils vs emerald tubular eyes.',
    },
    {
      id: 'barreleye_thief-q2',
      prompt: 'How do a Barreleye’s tubular emerald eyes rotate as it approaches prey?',
      options: [
        'They rotate on gimbals from 90° straight upward to 0° forward toward its mouth',
        'They spin 360° continuously',
        'They cannot move at all',
        'They retract into the stomach',
      ],
      correctIndex: 0,
      explanation:
        'Gimbaling from 90° upward scanning to 0° forward alignment lets the barreleye track stolen prey right onto its snout.',
      kameContext: 'Barreleye 90° → 0° gimbal eye rotation.',
    },
    {
      id: 'barreleye_thief-q3',
      prompt: 'Why are the Barreleye’s tubular eye lenses tinted emerald green?',
      options: [
        'They filter out dim 475 nm downwelling blue skylight so bioluminescent silhouettes stand out sharply',
        'To absorb red laser light',
        'To make the fish look like seaweed',
        'To attract sharks',
      ],
      correctIndex: 0,
      explanation:
        'Green-pigmented lenses act like optical sunglasses against faint 475 nm blue glare from above.',
      kameContext: 'Barreleye 475 nm emerald-lens optical filter.',
    },
    {
      id: 'barreleye_thief-q4',
      prompt: 'From whom does the Deep-Sea Barreleye steal small crustaceans at 600–800 m?',
      options: [
        'A 10-meter venomous colonial siphonophore chandelier',
        'A humpback whale',
        'A mantis shrimp',
        'A marine iguana',
      ],
      correctIndex: 0,
      explanation:
        'Protected by its transparent fluid-filled skull dome, the barreleye plucks snared copepods from stinging siphonophore tentacles.',
      kameContext: 'Barreleye kleptoparasitism on 10 m siphonophores.',
    },
    {
      id: 'barreleye_thief-q5',
      prompt: 'Why did scientists not know what a living Barreleye’s dome looked like for 70 years after 1939?',
      options: [
        'Trawl nets shredded the fragile fluid-filled skull shield before MBARI ROVs filmed one intact in 2004–2009',
        'It only lives on land',
        'It dissolves in water',
        'It only appears every century',
      ],
      correctIndex: 0,
      explanation:
        'Only delicate ROV video in Monterey Canyon revealed the intact transparent dome.',
      kameContext: '1939 discovery vs 2004-2009 MBARI ROV dome revelation.',
    },
    {
      id: 'barreleye_thief-q6',
      prompt: 'What is a giant siphonophore (Apolemia / Praya) actually?',
      options: [
        'A colonial superorganism of hundreds of specialized zooid clones linked along one stem',
        'A single giant jellyfish',
        'A deep-sea whale',
        'A kelp plant',
      ],
      correctIndex: 0,
      explanation:
        'Swimming bells jet in coordination while trailing stinging feeding zooids.',
      kameContext: 'Colonial siphonophore superorganism biology.',
    },
    {
      id: 'barreleye_thief-q7',
      prompt: 'At what depth and pressure is the Monterey Bay Canyon Barreleye episode set?',
      options: ['600–800 m (~71 atm)', '5 m (1.5 atm)', '4,000 m (401 atm)', '50 m (6 atm)'],
      correctIndex: 0,
      explanation:
        'Monterey Canyon drops steeply into the 600–800 m Twilight Boundary just miles offshore.',
      kameContext: 'Monterey Canyon 600-800 m (71 atm) setting.',
    },
    {
      id: 'barreleye_thief-q8',
      prompt: 'What physical protection does the clear skull dome give the Barreleye during a tentacle heist?',
      options: [
        'It shields the delicate rotating eyes from stinging siphonophore tentacles',
        'It fires 200 V shocks',
        'It stores air bubbles',
        'It acts as a jaw',
      ],
      correctIndex: 0,
      explanation:
        'Sealed in clear fluid, the dome acts like a protective diving helmet around the upward-looking eyes.',
      kameContext: 'Barreleye dome shielding eyes from siphonophore stings.',
    },
    {
      id: 'barreleye_thief-q9',
      prompt: 'What prey does the Barreleye pluck from the siphonophore’s curtain?',
      options: ['Snared twilight crustaceans such as copepods', 'Bluefin tuna', 'Sea stars', 'Sardines'],
      correctIndex: 0,
      explanation:
        'Small twilight copepods drift into the siphonophore’s stinging curtain and become easy pickings.',
      kameContext: 'Twilight copepods stolen from siphonophores.',
    },
    {
      id: 'barreleye_thief-q10',
      prompt: 'How do MBARI scientists study fragile Monterey Canyon barreleyes today?',
      options: [
        'With remotely operated vehicles (ROVs) equipped with cameras and gentle samplers',
        'With bottom trawls',
        'From space satellites',
        'With beach seines',
      ],
      correctIndex: 0,
      explanation:
        'ROVs film the fish undisturbed in its 600–800 m twilight habitat.',
      kameContext: 'MBARI ROV observation of living barreleyes.',
    },
  ],

  octopus_long_watch: [
    {
      id: 'octopus_long_watch-q1',
      prompt: 'How long can a Giant Pacific Octopus mother guard her eggs without eating?',
      options: ['2 days', '2 weeks', '5 to 10 months (never leaving and never eating)', '5 years'],
      correctIndex: 2,
      explanation:
        'She hangs tens of thousands of rice-sized eggs from a rocky den ceiling and fans fresh water over them for 5–10 months until they hatch.',
      kameContext: 'Giant Pacific Octopus 5-10 month fasting brood watch.',
    },
    {
      id: 'octopus_long_watch-q2',
      prompt: 'Roughly how many eggs does a Giant Pacific Octopus mother lay in her rocky den?',
      options: ['12 eggs', '500 eggs', 'Tens of thousands (50,000 or more)', '1 egg'],
      correctIndex: 2,
      explanation:
        'Braided into chandelier-like strings of a few hundred each, she guards 50,000+ rice-sized eggs.',
      kameContext: 'Giant Pacific Octopus 50,000+ braided egg strings.',
    },
    {
      id: 'octopus_long_watch-q3',
      prompt: 'What tiny glands behind an octopus’s eyes control the shift to brooding, fasting, and end-of-life?',
      options: ['The optic glands', 'Salivary glands', 'Salt glands', 'Thyroid glands'],
      correctIndex: 0,
      explanation:
        'Experiments removing the two tiny optic glands caused brooding mothers to stop guarding, eat again, and live longer.',
      kameContext: 'Octopus optic glands hormonal switch.',
    },
    {
      id: 'octopus_long_watch-q4',
      prompt: 'Why does the Giant Pacific Octopus mother continuously blow water over her egg strings?',
      options: [
        'To supply fresh oxygen and keep mold, silt, and parasites off the developing eggs',
        'To freeze them',
        'To push them out to sea early',
        'To attract crabs',
      ],
      correctIndex: 0,
      explanation:
        'Gentle siphon jets and arm grooming keep every egg clean and oxygenated in cold ~10°C Puget Sound water.',
      kameContext: 'Octopus mother aerating and cleaning egg strings.',
    },
    {
      id: 'octopus_long_watch-q5',
      prompt: 'How many times in her life does a Giant Pacific Octopus mother reproduce?',
      options: ['Just once (semelparous)', 'Every summer for 20 years', 'Every month', 'Twice a week'],
      correctIndex: 0,
      explanation:
        'Living only a few years, she invests everything into one single brood.',
      kameContext: 'Giant Pacific Octopus single lifetime brood.',
    },
    {
      id: 'octopus_long_watch-q6',
      prompt: 'What clever hunting trick does a Giant Pacific Octopus use on armored clams before brooding?',
      options: [
        'Drilling a tiny hole right through the shell with its radula',
        'Swallowing clams whole',
        'Using 200 V shocks',
        'Dropping them from the sky',
      ],
      correctIndex: 0,
      explanation:
        'Before fasting, she hunts crabs and clams, using a toothed radula and salivary enzymes to drill shells.',
      kameContext: 'Giant Pacific Octopus shell-drilling hunting.',
    },
    {
      id: 'octopus_long_watch-q7',
      prompt: 'What can you see inside the rice-sized eggs late in the brood?',
      options: [
        'Tiny developing eyes and pigment spots inside the translucent egg capsules',
        'Hard shells',
        'Bubbles only',
        'Nothing',
      ],
      correctIndex: 0,
      explanation:
        'Weeks before hatching, miniature octopus eyes become clearly visible inside each egg.',
      kameContext: 'Visible developing eyes inside octopus eggs.',
    },
    {
      id: 'octopus_long_watch-q8',
      prompt: 'Where do newly hatched Giant Pacific Octopus paralarvae go right after leaving the den?',
      options: [
        'They swim up toward the moonlit surface and drift in the plankton for months',
        'They stay in the den for 3 years',
        'They crawl onto land',
        'They sink to 4,000 m',
      ],
      correctIndex: 0,
      explanation:
        'Attracted to light, tiny drifting paralarvae disperse in surface plankton where only a few survive to adulthood.',
      kameContext: 'Octopus paralarvae drifting toward moonlit surface.',
    },
    {
      id: 'octopus_long_watch-q9',
      prompt: 'What happens inside the mother’s body during her 5–10 month watch (visible in X-Ray)?',
      options: [
        'Her stomach stays empty as she burns stored body reserves to keep fanning the eggs',
        'Her stomach fills with crabs',
        'She grows a shell',
        'Her heart stops',
      ],
      correctIndex: 0,
      explanation:
        'She never leaves to hunt, gradually exhausting her own tissues until the hatchlings swim free.',
      kameContext: 'Octopus mother fasting and empty stomach during brooding.',
    },
    {
      id: 'octopus_long_watch-q10',
      prompt: 'Where in the Salish Sea is this episode set?',
      options: ['Puget Sound rocky reef (~10°C)', 'Florida Bay', 'Great Barrier Reef', 'McMurdo Sound'],
      correctIndex: 0,
      explanation:
        'Cold, oxygen-rich rocky reefs in Puget Sound are prime dens for Giant Pacific Octopus mothers.',
      kameContext: 'Puget Sound / Salish Sea setting (~10°C).',
    },
  ],

  humboldt_squid_double_life: [
    {
      id: 'humboldt_squid_double_life-q1',
      prompt: 'Where do Humboldt Squid spend the daytime in the Gulf of California?',
      options: [
        'Deeper than ~250 m inside a deep low-oxygen layer ("oxygen minimum zone")',
        'Basking on sunny beaches',
        'At 0 m in coral reefs',
        'Under Antarctic fast ice',
      ],
      correctIndex: 0,
      explanation:
        'By day they hide and slow down in low-oxygen midwater (> 250 m), then rise at night to hunt lanternfish near the surface.',
      kameContext: 'Humboldt Squid daytime low-oxygen layer (>250 m) vs night surface hunts.',
    },
    {
      id: 'humboldt_squid_double_life-q2',
      prompt: 'What is the Humboldt Squid’s main food in the Gulf of California?',
      options: ['Small glowing lanternfish (Myctophidae)', 'Kelp', 'Sea stars', 'Whales'],
      correctIndex: 0,
      explanation:
        'Both squid and lanternfish rise toward the surface each evening in synchronized diel migration.',
      kameContext: 'Humboldt Squid hunting glowing lanternfish.',
    },
    {
      id: 'humboldt_squid_double_life-q3',
      prompt: 'How does a Humboldt Squid’s sharp beak sit safely inside its soft flesh?',
      options: [
        'Its tip is super hard, then transitions smoothly to ~100× softer toward the base',
        'It is wrapped in metal',
        'It is detachable',
        'It is made of bone',
      ],
      correctIndex: 0,
      explanation:
        'A natural chitin-protein stiffness gradient prevents the razor-hard beak tip from slicing the squid’s own mouth.',
      kameContext: 'Humboldt Squid 100× hardness-gradient beak.',
    },
    {
      id: 'humboldt_squid_double_life-q4',
      prompt: 'What tough protein makes up the tiny sharp tooth rings inside a Humboldt Squid’s suckers?',
      options: ['Suckerin', 'Keratin', 'Cellulose', 'Hemocyanin'],
      correctIndex: 0,
      explanation:
        'Suckerin-protein tooth rings give every sucker a fierce grip on slippery fish.',
      kameContext: 'Humboldt Squid suckerin-protein toothed suckers.',
    },
    {
      id: 'humboldt_squid_double_life-q5',
      prompt: 'How big can adult Humboldt Squid (Dosidicus gigas) grow and how long do most live?',
      options: [
        'Over 1 meter mantle length (~weight of a 10-year-old child), living only ~1–2 years',
        '5 cm, living 100 years',
        '10 m, living 50 years',
        '2 mm, living 1 week',
      ],
      correctIndex: 0,
      explanation:
        'They grow explosively—reaching over 1 m body length in just ~1 year!',
      kameContext: 'Humboldt Squid rapid ~1-year growth to >1 m.',
    },
    {
      id: 'humboldt_squid_double_life-q6',
      prompt: 'Which air-breathing predator dives 200–500 m into the Gulf of California to hunt Humboldt Squid?',
      options: ['Sperm Whale (Physeter macrocephalus)', 'Cape Gannet', 'Marine Iguana', 'Electric Ray'],
      correctIndex: 0,
      explanation:
        'Because Sperm Whales breathe air, low dissolved oxygen in the midwater layer doesn’t slow them down!',
      kameContext: 'Sperm Whales hunting Humboldt Squid in low-O2 layers.',
    },
    {
      id: 'humboldt_squid_double_life-q7',
      prompt: 'How many hearts and what color blood does a Humboldt Squid have?',
      options: [
        '3 hearts and blue copper-based blood',
        '1 heart and red blood',
        '4 hearts and green blood',
        'No heart',
      ],
      correctIndex: 0,
      explanation:
        'Three hearts and copper hemocyanin blood power its rapid jet-propelled hunts.',
      kameContext: 'Humboldt Squid 3 hearts and copper blood.',
    },
    {
      id: 'humboldt_squid_double_life-q8',
      prompt: 'Why are Humboldt Squid nicknamed "Red Devils" (Diablos Rojos)?',
      options: [
        'Rapidly flashing crimson-red and white chromatophores across their skin',
        'They live in lava',
        'They have horns',
        'They glow only green',
      ],
      correctIndex: 0,
      explanation:
        'At night they flash vivid red-and-white strobe signals and internal photophores while hunting.',
      kameContext: 'Humboldt Squid crimson flashing chromatophores.',
    },
    {
      id: 'humboldt_squid_double_life-q9',
      prompt: 'What special nerve fibers help a Humboldt Squid trigger instant jet-escape bursts?',
      options: [
        'Giant nerve fibers (squid giant axons) running down the mantle',
        'Myelinated tusks',
        'Baleen nerves',
        'Whisker nerves',
      ],
      correctIndex: 0,
      explanation:
        'Wide giant axons conduct signals ultra-fast so the whole mantle contracts in sync.',
      kameContext: 'Squid giant nerve fibers for rapid mantle contraction.',
    },
    {
      id: 'humboldt_squid_double_life-q10',
      prompt: 'Why can’t a Sperm Whale be stopped by the daytime low-oxygen layer where Humboldt Squid hide?',
      options: [
        'The Sperm Whale carries its own oxygen from surface air in muscle myoglobin and blood',
        'The Sperm Whale has gills',
        'The Sperm Whale eats oxygen bubbles',
        'It only hunts at 0 m',
      ],
      correctIndex: 0,
      explanation:
        'Air-breathing mammals bring stored oxygen down with them, turning the squid’s low-O2 refuge into a hunting ground.',
      kameContext: 'Air-breathing Sperm Whale advantage in low-O2 water.',
    },
  ],

  larvacean_mucus_palace: [
    {
      id: 'larvacean_mucus_palace-q1',
      prompt: 'How big is a Giant Larvacean compared to the mucus house it builds?',
      options: [
        'The animal is about the size of your finger, while its mucus house can grow over 1 meter across (>10× its length)',
        'The animal is 10 m long',
        'The house is smaller than its eye',
        'They are the exact same size',
      ],
      correctIndex: 0,
      explanation:
        'A finger-sized blue-tailed larvacean secretes a complex transparent palace more than a meter wide!',
      kameContext: 'Giant Larvacean finger-size vs >1 m mucus house.',
    },
    {
      id: 'larvacean_mucus_palace-q2',
      prompt: 'How does the Giant Larvacean’s two-stage mucus house filter food specks?',
      options: [
        'A coarse outer wall keeps big bits out, while a finer fist-sized inner filter gathers tiny food particles',
        'It traps whales',
        'It dissolves rocks',
        'It uses baleen plates',
      ],
      correctIndex: 0,
      explanation:
        'Beating its tail pumps water through nested coarse and fine mucus meshes straight to its mouth.',
      kameContext: 'Larvacean nested coarse outer and fine inner mucus filters.',
    },
    {
      id: 'larvacean_mucus_palace-q3',
      prompt: 'What does a Giant Larvacean do when its mucus filter clogs?',
      options: [
        'It wriggles out, abandons the old house, and rapidly builds a brand-new one',
        'It dies immediately',
        'It washes the house on rocks',
        'It eats the entire 1 m house',
      ],
      correctIndex: 0,
      explanation:
        'At peak feeding they can abandon and rebuild a new house roughly every day!',
      kameContext: 'Larvacean abandoning clogged houses and rebuilding.',
    },
    {
      id: 'larvacean_mucus_palace-q4',
      prompt: 'How fast can a discarded Giant Larvacean mucus house ("sinker") fall toward the canyon floor?',
      options: ['About 800 meters a day', '1 cm per year', '100 km/h', 'It floats upward'],
      correctIndex: 0,
      explanation:
        'Collapsing into a dense carbon-rich "sinker," it drops ~800 m/day, feeding midwater and seafloor animals.',
      kameContext: 'Larvacean sinker ~800 m/day descent.',
    },
    {
      id: 'larvacean_mucus_palace-q5',
      prompt: 'Roughly how much of the carbon reaching Monterey Bay’s canyon floor may come from sinking larvacean houses?',
      options: ['Up to a third (~33%)', '0%', '100%', '0.001%'],
      correctIndex: 0,
      explanation:
        'Giant Larvaceans are a powerhouse of the ocean’s biological carbon pump in Monterey Bay.',
      kameContext: 'Larvacean sinkers delivering up to ~1/3 of canyon floor carbon.',
    },
    {
      id: 'larvacean_mucus_palace-q6',
      prompt: 'Why is the Giant Larvacean one of our closest invertebrate relatives?',
      options: [
        'It keeps a stiff rod (notochord)—like an early backbone—in its tail',
        'It has lungs',
        'It has a turtle shell',
        'It has feathers',
      ],
      correctIndex: 0,
      explanation:
        'As a tunicate (chordate), it retains a tail notochord throughout its life.',
      kameContext: 'Larvacean chordate tail notochord.',
    },
    {
      id: 'larvacean_mucus_palace-q7',
      prompt: 'How do MBARI scientists study Giant Larvacean houses when nets destroy them on contact?',
      options: [
        'With laser-sheet imaging from underwater robots (ROVs) right in Monterey Bay midwater',
        'With fishing hooks',
        'By drying them on beaches',
        'With sonar only',
      ],
      correctIndex: 0,
      explanation:
        'Because the houses are too fragile to collect, ROV laser sheets map their 3D internal chambers in situ.',
      kameContext: 'MBARI ROV laser imaging of fragile larvacean houses.',
    },
    {
      id: 'larvacean_mucus_palace-q8',
      prompt: 'When did scientists formally name this blue-tailed Giant Larvacean species?',
      options: ['2017', '1758', '1910', '2026'],
      correctIndex: 0,
      explanation:
        'Despite its size and ecological impact, Bathochordaeus mcnutti was formally named in 2017!',
      kameContext: '2017 naming of blue-tailed Giant Larvacean.',
    },
    {
      id: 'larvacean_mucus_palace-q9',
      prompt: 'How does the Giant Larvacean move water through its 1-meter mucus palace?',
      options: [
        'By steadily beating its muscular blue tail',
        'By kicking legs',
        'By flapping wings',
        'By boiling water',
      ],
      correctIndex: 0,
      explanation:
        'Continuous tail beats drive a steady stream of particle-rich seawater through the house.',
      kameContext: 'Larvacean tail-pumping flow.',
    },
    {
      id: 'larvacean_mucus_palace-q10',
      prompt: 'At what typical depth does the Giant Larvacean episode take place?',
      options: ['Monterey Bay midwater (~100 m)', '2,400 m vents', '0.3 m mud flats', 'Antarctic fast ice'],
      correctIndex: 0,
      explanation:
        'In ~100 m Monterey Bay midwater, houses filter drifting marine snow and plankton.',
      kameContext: 'Monterey Bay ~100 m midwater habitat.',
    },
  ],

  coral_spawning: [
    {
      id: 'coral_spawning-q1',
      prompt: 'What cues synchronize over 100 coral species on the Great Barrier Reef to spawn together?',
      options: [
        'Seasonal spring water warming (~27°C), late-spring full moons, and sunset timing',
        'Winter blizzards',
        'Whale songs',
        'Volcanic eruptions',
      ],
      correctIndex: 0,
      explanation:
        'Water temperature sets the month, the lunar cycle sets the night, and sunset triggers the exact hour.',
      kameContext: 'Great Barrier Reef mass coral spawning cues.',
    },
    {
      id: 'coral_spawning-q2',
      prompt: 'What light-sensing protein helps corals like Acropora detect 475 nm blue moonlight?',
      options: ['Cryptochrome blue-light sensors', 'Hemoglobin', 'Keratin', 'Suckerin'],
      correctIndex: 0,
      explanation:
        'Cryptochrome photoreceptors track subtle blue moonlight shifts to align spawning nights.',
      kameContext: 'Coral cryptochrome 475 nm blue-light sensor.',
    },
    {
      id: 'coral_spawning-q3',
      prompt: 'Why do millions of ~1 mm coral egg–sperm bundles "snow" UPWARD toward the surface?',
      options: [
        'They are packed with buoyant lipids (fats), floating upward at ~0.5 cm/s',
        'Bubbles from whales lift them',
        'Fish carry them up',
        'They swim with fins',
      ],
      correctIndex: 0,
      explanation:
        'Lipid-rich eggs give each ~1 mm bundle positive buoyancy, creating an inverted underwater snowstorm.',
      kameContext: 'Lipid-buoyant ~1 mm coral egg-sperm bundles.',
    },
    {
      id: 'coral_spawning-q4',
      prompt: 'Why do coral polyps hold their egg–sperm bundle at their mouth for ~15–30 minutes before release?',
      options: [
        'To stage synchronized mass release across the whole colony and reef',
        'To eat it',
        'To freeze it',
        'To wait for daylight',
      ],
      correctIndex: 0,
      explanation:
        'Setting the bundle at the mouth ("setting") primes millions of polyps to release in a unified burst.',
      kameContext: 'Coral bundle setting and synchronized release.',
    },
    {
      id: 'coral_spawning-q5',
      prompt: 'What happens when the buoyant egg–sperm bundles reach the calm 0–1 m ocean surface?',
      options: [
        'They break open so eggs and sperm from different colonies can mix and cross-fertilize',
        'They sink immediately to 2,000 m',
        'They turn into ice',
        'They evaporate',
      ],
      correctIndex: 0,
      explanation:
        'Concentrating gametes in a thin surface slick maximizes cross-fertilization within a few peak hours.',
      kameContext: 'Surface slick cross-fertilization.',
    },
    {
      id: 'coral_spawning-q6',
      prompt: 'How do swimming planula larvae later find a healthy reef to settle on?',
      options: [
        'By following chemical cues from crustose coralline algae on the reef',
        'With 230 dB sonar',
        'By following gannets',
        'By random luck only',
      ],
      correctIndex: 0,
      explanation:
        'Ciliated planula larvae swim down after days adrift and settle when they sense reef coralline algae.',
      kameContext: 'Planula larva settlement on coralline algae cues.',
    },
    {
      id: 'coral_spawning-q7',
      prompt: 'How does releasing millions of bundles all at once help protect coral eggs from reef predators?',
      options: [
        'Predator satiation—far too many bundles appear at once for fish to eat them all',
        'The bundles shock fish with 200 V',
        'Fish are asleep all year',
        'Bundles are made of rock',
      ],
      correctIndex: 0,
      explanation:
        'Swamping predators on a few synchronized nights ensures enough embryos survive.',
      kameContext: 'Predator satiation in mass coral spawning.',
    },
    {
      id: 'coral_spawning-q8',
      prompt: 'What mineral skeleton cup does each Acropora coral polyp sit inside?',
      options: ['An aragonite (calcium carbonate) cup', 'A chitin shell', 'A cartilage ring', 'A glass dome'],
      correctIndex: 0,
      explanation:
        'Thousands of polyps build branching calcium-carbonate (aragonite) reefs.',
      kameContext: 'Acropora polyp aragonite skeleton cup.',
    },
    {
      id: 'coral_spawning-q9',
      prompt: 'Roughly how long is the Great Barrier Reef system where this mass spawning occurs?',
      options: ['~2,300 kilometers', '~50 kilometers', '~5 kilometers', '~100 meters'],
      correctIndex: 0,
      explanation:
        'Across 2,300 km of reef, over 100 coral species synchronize their annual spawn.',
      kameContext: '2,300 km Great Barrier Reef scale.',
    },
    {
      id: 'coral_spawning-q10',
      prompt: 'At what depth does the Acropora Staghorn Colony sit in this episode?',
      options: ['2–12 m (~27°C)', '1,800 m', '600 m', '2,400 m'],
      correctIndex: 0,
      explanation:
        'Warm 2–12 m sunlit coral reefs host dense Acropora staghorn colonies.',
      kameContext: 'Acropora reef 2-12 m depth and ~27°C temperature.',
    },
  ],
};

export const DEEP_LIFE_ANIMAL_QUIZZES: Record<string, readonly QuizQuestion[]> = {
  barreleye_dome: [
    {
      id: 'animal-barreleye_dome-q1',
      prompt: 'What fills the Barreleye’s transparent skull dome?',
      options: ['Clear fluid protecting its rotating tubular eyes', 'Air bubbles', 'Solid glass', 'Brine'],
      correctIndex: 0,
      explanation:
        'The clear fluid-filled shield protects its eyes from stinging siphonophore tentacles.',
      kameContext: 'Barreleye fluid-filled transparent skull dome.',
    },
    {
      id: 'animal-barreleye_dome-q2',
      prompt: 'Why did 1939–2004 scientists rarely see the Barreleye’s dome intact?',
      options: [
        'Trawl nets shredded the delicate dome before MBARI ROVs filmed live fish in 2004–2009',
        'It only grows in winter',
        'It is invisible to cameras',
        'It dissolves in light',
      ],
      correctIndex: 0,
      explanation:
        'Gentle ROV video finally revealed the intact dome in Monterey Canyon.',
      kameContext: 'Barreleye dome discovery by MBARI ROVs.',
    },
  ],
  barreleye_eyes: [
    {
      id: 'animal-barreleye_eyes-q1',
      prompt: 'Which direction do a Barreleye’s emerald eyes point while scanning vs. eating?',
      options: [
        '90° straight upward while scanning, rotating to 0° forward when stealing prey',
        'Always backward',
        'Always downward',
        'Fixed sideways',
      ],
      correctIndex: 0,
      explanation:
        'Gimbal rotation lets it scan silhouettes above and then aim straight ahead at its mouth.',
      kameContext: 'Barreleye 90° → 0° gimbal eye rotation.',
    },
    {
      id: 'animal-barreleye_eyes-q2',
      prompt: 'What wavelength of blue skylight do the Barreleye’s green lenses filter out?',
      options: ['~475 nm downwelling blue glare', '700 nm red', 'UV only', 'Infrared'],
      correctIndex: 0,
      explanation:
        'Filtering 475 nm glare makes faint bioluminescent prey pop out clearly.',
      kameContext: 'Barreleye 475 nm optical filter.',
    },
  ],
  barreleye_siphonophore: [
    {
      id: 'animal-barreleye_siphonophore-q1',
      prompt: 'What is a 10 m giant siphonophore (Apolemia / Praya)?',
      options: [
        'A colonial superorganism of hundreds of specialized zooid clones on one stem',
        'A single jellyfish',
        'A giant worm',
        'A kelp frond',
      ],
      correctIndex: 0,
      explanation:
        'Coordinated swimming bells propel a curtain of stinging feeding zooids.',
      kameContext: 'Colonial siphonophore superorganism.',
    },
    {
      id: 'animal-barreleye_siphonophore-q2',
      prompt: 'How does the Barreleye interact with this venomous siphonophore?',
      options: [
        'It steals snared copepods right off the stinging tentacles',
        'It eats the entire 10 m colony',
        'It sleeps inside the swimming bells',
        'It shocks it with 200 V',
      ],
      correctIndex: 0,
      explanation:
        'Its fluid-filled skull shield lets it safely raid the siphonophore’s catch.',
      kameContext: 'Barreleye kleptoparasitism on siphonophores.',
    },
  ],
  barreleye_prey: [
    {
      id: 'animal-barreleye_prey-q1',
      prompt: 'How do twilight copepods end up trapped for the Barreleye to steal?',
      options: [
        'They drift blindly into the siphonophore’s invisible stinging curtain',
        'They swim into a mud ring',
        'They freeze in a brinicle',
        'They follow coral',
      ],
      correctIndex: 0,
      explanation:
        'Snared at ~688–695 m, the crustaceans are plucked off by the barreleye.',
      kameContext: 'Twilight copepods snared by siphonophores.',
    },
    {
      id: 'animal-barreleye_prey-q2',
      prompt: 'At what depth does the Barreleye raid siphonophores in Monterey Canyon?',
      options: ['600–800 m', '0–5 m', '2,400 m', '1 m'],
      correctIndex: 0,
      explanation:
        'The mesopelagic twilight boundary at 600–800 m is home to both siphonophores and barreleyes.',
      kameContext: 'Monterey Canyon 600-800 m twilight boundary.',
    },
  ],
  octopus_mother: [
    {
      id: 'animal-octopus_mother-q1',
      prompt: 'How long does a Giant Pacific Octopus mother guard her den without eating?',
      options: ['5 to 10 months', '3 days', '2 weeks', '5 years'],
      correctIndex: 0,
      explanation:
        'She fans oxygenated water over tens of thousands of eggs until they hatch.',
      kameContext: 'Giant Pacific Octopus 5-10 month brooding watch.',
    },
    {
      id: 'animal-octopus_mother-q2',
      prompt: 'How does a Giant Pacific Octopus open hard-shelled clams when hunting?',
      options: [
        'By drilling a tiny hole through the shell',
        'By smashing them with a mantis club',
        'By swallowing them whole',
        'By boiling them',
      ],
      correctIndex: 0,
      explanation:
        'She uses her toothed radula to drill straight through bivalve shells.',
      kameContext: 'Giant Pacific Octopus shell-drilling.',
    },
  ],
  octopus_optic_glands: [
    {
      id: 'animal-octopus_optic_glands-q1',
      prompt: 'Where are an octopus’s optic glands located?',
      options: ['Two tiny glands right behind the eyes', 'In the suction cups', 'In the funnel', 'On the eggs'],
      correctIndex: 0,
      explanation:
        'Hormones from the optic glands trigger brooding, fasting, and the end-of-life stage.',
      kameContext: 'Octopus optic gland location and function.',
    },
    {
      id: 'animal-octopus_optic_glands-q2',
      prompt: 'What happened when scientists removed the optic glands in a brooding octopus experiment?',
      options: [
        'The mothers stopped brooding, ate again, and lived longer',
        'They turned into squid',
        'They laid 10× more eggs',
        'Nothing changed',
      ],
      correctIndex: 0,
      explanation:
        'This proved the optic glands act as the hormonal "last-stage switch."',
      kameContext: 'Optic gland removal experiment.',
    },
  ],
  octopus_egg_strings: [
    {
      id: 'animal-octopus_egg_strings-q1',
      prompt: 'How many eggs can a Giant Pacific Octopus mother braid onto her den ceiling?',
      options: ['50,000 or more rice-sized eggs', '10 eggs', '200 eggs', '1 egg'],
      correctIndex: 0,
      explanation:
        'She braids hundreds of eggs into each hanging chandelier string.',
      kameContext: 'Giant Pacific Octopus 50,000+ eggs.',
    },
    {
      id: 'animal-octopus_egg_strings-q2',
      prompt: 'What becomes visible inside the translucent eggs late in the brood?',
      options: ['Tiny developing eyes', 'Hard shells', 'Air sacks', 'Wings'],
      correctIndex: 0,
      explanation:
        'Tiny eyes appear inside each egg weeks before hatching.',
      kameContext: 'Visible eyes in developing octopus eggs.',
    },
  ],
  octopus_hatchlings: [
    {
      id: 'animal-octopus_hatchlings-q1',
      prompt: 'Where do Giant Pacific Octopus paralarvae go right after hatching?',
      options: [
        'They swim up toward the moonlit surface and drift in plankton for months',
        'They stay in the den forever',
        'They crawl onto land',
        'They sink to 2,000 m',
      ],
      correctIndex: 0,
      explanation:
        'Only a tiny fraction survive the planktonic drift, which is why mothers lay 50,000+ eggs.',
      kameContext: 'Octopus paralarvae planktonic dispersal.',
    },
    {
      id: 'animal-octopus_hatchlings-q2',
      prompt: 'Why does a Giant Pacific Octopus mother lay tens of thousands of eggs?',
      options: [
        'Because very few drifting paralarvae survive to adulthood in the open plankton',
        'To feed whales',
        'To build a reef',
        'Because they sink to vents',
      ],
      correctIndex: 0,
      explanation:
        'High predation during months in surface plankton favors huge broods.',
      kameContext: 'Why octopuses produce 50,000+ paralarvae.',
    },
  ],
  humboldt_squid: [
    {
      id: 'animal-humboldt_squid-q1',
      prompt: 'How does the Humboldt Squid live a "double life" in the Gulf of California?',
      options: [
        'Hiding > 250 m in a low-oxygen layer by day, then rising to hunt lanternfish at night',
        'Living on land by day',
        'Sleeping at 0 m by day',
        'Migrating to Antarctica daily',
      ],
      correctIndex: 0,
      explanation:
        'It tolerates hypoxic daytime depths and flashes red-and-white while hunting at night.',
      kameContext: 'Humboldt Squid diel vertical double life.',
    },
    {
      id: 'animal-humboldt_squid-q2',
      prompt: 'How long do most Humboldt Squid live despite growing over 1 meter long?',
      options: ['Only ~1 to 2 years', '50 years', '200 years', '10 days'],
      correctIndex: 0,
      explanation:
        'They are among the fastest-growing large invertebrates on Earth.',
      kameContext: 'Humboldt Squid ~1-2 year lifespan.',
    },
  ],
  humboldt_beak: [
    {
      id: 'animal-humboldt_beak-q1',
      prompt: 'Why doesn’t a Humboldt Squid’s razor-hard beak slice its own soft mouth?',
      options: [
        'The beak transitions smoothly from a super-hard tip to ~100× softer at the base',
        'It is made of rubber',
        'It sits outside the body',
        'It is dull',
      ],
      correctIndex: 0,
      explanation:
        'A built-in chitin-protein stiffness gradient cushions the attachment to soft muscle.',
      kameContext: 'Humboldt Squid 100× beak stiffness gradient.',
    },
    {
      id: 'animal-humboldt_beak-q2',
      prompt: 'What tough protein forms the sharp tooth rings inside a Humboldt Squid’s suckers?',
      options: ['Suckerin', 'Keratin', 'Aragonite', 'Collagen'],
      correctIndex: 0,
      explanation:
        'Suckerin-protein teeth lock onto struggling lanternfish and squid.',
      kameContext: 'Suckerin protein in Humboldt Squid sucker teeth.',
    },
  ],
  humboldt_lanternfish: [
    {
      id: 'animal-humboldt_lanternfish-q1',
      prompt: 'When do Gulf of California lanternfish rise toward the surface?',
      options: [
        'Each evening at dusk as part of Diel Vertical Migration',
        'Only at noon',
        'Once a decade',
        'Never',
      ],
      correctIndex: 0,
      explanation:
        'Humboldt Squid ride the same evening elevator to feast on glowing lanternfish.',
      kameContext: 'Lanternfish evening migration in Gulf of California.',
    },
    {
      id: 'animal-humboldt_lanternfish-q2',
      prompt: 'What do lanternfish carry along their bellies?',
      options: ['Rows of tiny glowing photophores', 'Sharp tusks', 'Airbags', 'Mud curtains'],
      correctIndex: 0,
      explanation:
        'Belly photophores camouflage them from predators below via counter-illumination.',
      kameContext: 'Lanternfish belly photophores.',
    },
  ],
  humboldt_sperm_whale: [
    {
      id: 'animal-humboldt_sperm_whale-q1',
      prompt: 'Why can Sperm Whales hunt Humboldt Squid inside the low-oxygen layer at 200–500 m?',
      options: [
        'Sperm Whales breathe air at the surface, so low dissolved oxygen in water doesn’t stop them',
        'Sperm Whales have gills',
        'Squid swim up to 0 m for them',
        'There is extra oxygen there',
      ],
      correctIndex: 0,
      explanation:
        'Bringing surface oxygen stored in muscle myoglobin lets Sperm Whales exploit hypoxic squid refuges.',
      kameContext: 'Sperm Whales hunting Humboldt Squid in low-O2 depths.',
    },
    {
      id: 'animal-humboldt_sperm_whale-q2',
      prompt: 'What are most of a hunting Sperm Whale’s clicks at 200–500 m used for?',
      options: [
        'Echolocation—scanning the dark water column to track squid',
        'Heating the water',
        'Breathing',
        'Melting ice',
      ],
      correctIndex: 0,
      explanation:
        'Focused sonar clicks pinpoint fast-moving Humboldt Squid in dark midwater.',
      kameContext: 'Sperm Whale echolocation in Gulf of California.',
    },
  ],
  larvacean_hero: [
    {
      id: 'animal-larvacean_hero-q1',
      prompt: 'What chordate feature does the finger-sized Giant Larvacean keep in its blue tail?',
      options: [
        'A stiff rod (notochord), like an early backbone',
        'A bony skull',
        'Feathers',
        'Teeth',
      ],
      correctIndex: 0,
      explanation:
        'This makes larvaceans one of our closest invertebrate relatives.',
      kameContext: 'Giant Larvacean tail notochord.',
    },
    {
      id: 'animal-larvacean_hero-q2',
      prompt: 'When did scientists formally name this blue-tailed Giant Larvacean species?',
      options: ['2017', '1850', '1920', '1990'],
      correctIndex: 0,
      explanation:
        'MBARI researchers formally described Bathochordaeus mcnutti in 2017.',
      kameContext: '2017 naming of Giant Larvacean.',
    },
  ],
  larvacean_house: [
    {
      id: 'animal-larvacean_house-q1',
      prompt: 'How wide can a Giant Larvacean’s transparent mucus house grow?',
      options: ['More than 1 meter across (>10× its own body length)', '1 cm', '50 m', '5 mm'],
      correctIndex: 0,
      explanation:
        'Nested coarse outer and fine inner mucus filters trap microscopic marine snow.',
      kameContext: 'Giant Larvacean >1 m mucus house.',
    },
    {
      id: 'animal-larvacean_house-q2',
      prompt: 'How do MBARI scientists map the fragile chambers inside a Giant Larvacean house?',
      options: [
        'With laser-sheet scans from underwater ROVs, because nets destroy the houses',
        'By drying them in a lab',
        'With X-ray satellites',
        'By catching them in buckets',
      ],
      correctIndex: 0,
      explanation:
        'Laser sheets illuminate the clear mucus walls in situ without touching them.',
      kameContext: 'MBARI ROV laser imaging of larvacean houses.',
    },
  ],
  larvacean_sinker: [
    {
      id: 'animal-larvacean_sinker-q1',
      prompt: 'How fast does a discarded Giant Larvacean house sink toward the canyon floor?',
      options: ['~800 meters per day', '1 meter per year', '50 km/h', 'It floats up'],
      correctIndex: 0,
      explanation:
        'Rapid sinking delivers carbon-rich food to midwater and seafloor scavengers.',
      kameContext: 'Larvacean sinker ~800 m/day descent.',
    },
    {
      id: 'animal-larvacean_sinker-q2',
      prompt: 'Up to what fraction of seafloor carbon in Monterey Bay may come from sinking larvacean houses?',
      options: ['Up to a third (~33%)', '1%', '100%', '0%'],
      correctIndex: 0,
      explanation:
        'Discarded houses are a major driver of the deep-sea biological carbon pump.',
      kameContext: 'Larvacean sinker carbon export (~1/3 of canyon floor carbon).',
    },
  ],
  coral_polyp_colony: [
    {
      id: 'animal-coral_polyp_colony-q1',
      prompt: 'How many coral species synchronize during Great Barrier Reef mass spawning?',
      options: ['Over 100 coral species', '1 species', '5 species', 'None'],
      correctIndex: 0,
      explanation:
        'Following late-spring full moons, over 100 species release bundles together.',
      kameContext: '100+ coral species in GBR mass spawning.',
    },
    {
      id: 'animal-coral_polyp_colony-q2',
      prompt: 'What mineral forms the protective cup around each Acropora coral polyp?',
      options: ['Aragonite (calcium carbonate)', 'Chitin', 'Keratin', 'Silica glass'],
      correctIndex: 0,
      explanation:
        'Thousands of polyps secrete branching aragonite reef skeletons.',
      kameContext: 'Acropora aragonite skeleton.',
    },
  ],
  coral_cryptochrome: [
    {
      id: 'animal-coral_cryptochrome-q1',
      prompt: 'What cue do coral cryptochrome proteins help detect?',
      options: ['475 nm blue moonlight', '230 dB whale sonar', '200 V shocks', 'Salinity'],
      correctIndex: 0,
      explanation:
        'Cryptochrome blue-light sensors work with ~27°C spring warming and sunset timing to sync spawning.',
      kameContext: 'Coral cryptochrome 475 nm moonlight sensor.',
    },
    {
      id: 'animal-coral_cryptochrome-q2',
      prompt: 'Why is sunset timing important alongside the full moon and warm water?',
      options: [
        'It aligns the exact hour of bundle release after dark when visual reef fish predators are less active',
        'It freezes the reef',
        'It wakes up penguins',
        'It turns off lipids',
      ],
      correctIndex: 0,
      explanation:
        'Releasing bundles in darkness reduces predation on the rising egg–sperm slick.',
      kameContext: 'Sunset timing cue in coral spawning.',
    },
  ],
  coral_egg_bundle: [
    {
      id: 'animal-coral_egg_bundle-q1',
      prompt: 'What makes ~1 mm coral egg–sperm bundles float upward at ~0.5 cm/s?',
      options: ['Buoyant lipids (fats) packed inside the eggs', 'Air bubbles', 'Tiny fins', 'Salt crystals'],
      correctIndex: 0,
      explanation:
        'Lipid buoyancy carries millions of bundles up to the 0–1 m surface slick.',
      kameContext: 'Lipid-buoyant coral egg-sperm bundles.',
    },
    {
      id: 'animal-coral_egg_bundle-q2',
      prompt: 'How long does an Acropora polyp hold its bundle ready at its mouth before release?',
      options: ['Roughly 15 to 30 minutes', '3 months', '0.01 seconds', '10 days'],
      correctIndex: 0,
      explanation:
        'This "setting" phase lets neighboring colonies release in one synchronized snowstorm.',
      kameContext: '15-30 min coral bundle setting phase.',
    },
  ],
  coral_planula: [
    {
      id: 'animal-coral_planula-q1',
      prompt: 'What guides a swimming coral planula larva back down to settle on a reef?',
      options: [
        'Chemical cues from crustose coralline algae',
        'Echolocation',
        'Magnetic tusks',
        'Mud rings',
      ],
      correctIndex: 0,
      explanation:
        'After days adrift, ciliated planulae sense coralline algae chemicals and settle to grow a new colony.',
      kameContext: 'Planula larva coralline-algae settlement cue.',
    },
    {
      id: 'animal-coral_planula-q2',
      prompt: 'Where do coral eggs and sperm mix to form planula larvae?',
      options: [
        'In the calm 0–1 m surface slick where bundles break open',
        'At 2,000 m depth',
        'Inside the polyp’s stomach',
        'On dry sand',
      ],
      correctIndex: 0,
      explanation:
        'Cross-fertilization happens at the surface within a few peak hours.',
      kameContext: 'Surface slick cross-fertilization forming planulae.',
    },
  ],
};

export const DEEP_LIFE_STICKER_META: Record<string, SpeciesStickerMeta> = {
  barreleye_dome: {
    key: 'barreleye_dome',
    name: 'Transparent Fluid Dome',
    emoji: '🔮',
    zoneLabel: 'Monterey Canyon • 600–800 m',
    relatedExperiences: [{ id: 'barreleye_thief', label: 'Barreleye Thief' }],
  },
  barreleye_eyes: {
    key: 'barreleye_eyes',
    name: 'Emerald Tubular Eyes',
    emoji: '👁️',
    zoneLabel: '475 nm Filter • 90° → 0°',
    relatedExperiences: [{ id: 'barreleye_thief', label: 'Barreleye Thief' }],
  },
  barreleye_siphonophore: {
    key: 'barreleye_siphonophore',
    name: '10 m Siphonophore Chandelier',
    emoji: '🎐',
    zoneLabel: 'Mesopelagic • 600–800 m',
    relatedExperiences: [{ id: 'barreleye_thief', label: 'Barreleye Thief' }],
  },
  barreleye_prey: {
    key: 'barreleye_prey',
    name: 'Twilight Copepod',
    emoji: '🦐',
    zoneLabel: 'Siphonophore Curtain • 690 m',
    relatedExperiences: [{ id: 'barreleye_thief', label: 'Barreleye Thief' }],
  },
  octopus_mother: {
    key: 'octopus_mother',
    name: 'Giant Pacific Octopus Mother',
    emoji: '🐙',
    zoneLabel: 'Salish Sea • ~10°C Den',
    relatedExperiences: [{ id: 'octopus_long_watch', label: 'Octopus Long Watch' }],
  },
  octopus_optic_glands: {
    key: 'octopus_optic_glands',
    name: 'Optic Glands',
    emoji: '🧠',
    zoneLabel: 'Last-Stage Hormonal Switch',
    relatedExperiences: [{ id: 'octopus_long_watch', label: 'Octopus Long Watch' }],
  },
  octopus_egg_strings: {
    key: 'octopus_egg_strings',
    name: 'Octopus Egg Chandelier',
    emoji: '🥚',
    zoneLabel: 'Den Ceiling • 50,000+ Eggs',
    relatedExperiences: [{ id: 'octopus_long_watch', label: 'Octopus Long Watch' }],
  },
  octopus_hatchlings: {
    key: 'octopus_hatchlings',
    name: 'Octopus Paralarvae',
    emoji: '🐙',
    zoneLabel: 'Moonlit Surface Plankton',
    relatedExperiences: [{ id: 'octopus_long_watch', label: 'Octopus Long Watch' }],
  },
  humboldt_squid: {
    key: 'humboldt_squid',
    name: 'Humboldt Squid',
    emoji: '🦑',
    zoneLabel: 'Gulf of California • 0–400 m',
    relatedExperiences: [{ id: 'humboldt_squid_double_life', label: 'Humboldt Squid' }],
  },
  humboldt_beak: {
    key: 'humboldt_beak',
    name: 'Gradient Beak & Suckerin',
    emoji: '🦷',
    zoneLabel: '100× Hardness Gradient',
    relatedExperiences: [{ id: 'humboldt_squid_double_life', label: 'Humboldt Squid' }],
  },
  humboldt_lanternfish: {
    key: 'humboldt_lanternfish',
    name: 'Gulf Lanternfish',
    emoji: '🐟',
    zoneLabel: 'Diel Vertical Migrator',
    relatedExperiences: [
      { id: 'humboldt_squid_double_life', label: 'Humboldt Squid' },
      { id: 'dvm', label: 'The Great Vertical Migration' },
    ],
  },
  humboldt_sperm_whale: {
    key: 'humboldt_sperm_whale',
    name: 'Gulf Sperm Whale',
    emoji: '🐋',
    zoneLabel: '200–500 m Low-O₂ Hunts',
    relatedExperiences: [
      { id: 'humboldt_squid_double_life', label: 'Humboldt Squid' },
      { id: 'whale', label: 'Bull Sperm Whale' },
    ],
  },
  larvacean_hero: {
    key: 'larvacean_hero',
    name: 'Blue-Tailed Giant Larvacean',
    emoji: '🧬',
    zoneLabel: 'Monterey Bay • ~100 m',
    relatedExperiences: [{ id: 'larvacean_mucus_palace', label: 'Larvacean Mucus Palace' }],
  },
  larvacean_house: {
    key: 'larvacean_house',
    name: '1-Meter Mucus Palace',
    emoji: '🫧',
    zoneLabel: 'Two-Stage Filter • ~100 m',
    relatedExperiences: [{ id: 'larvacean_mucus_palace', label: 'Larvacean Mucus Palace' }],
  },
  larvacean_sinker: {
    key: 'larvacean_sinker',
    name: 'Larvacean Sinker',
    emoji: '❄️',
    zoneLabel: '~800 m/day → Canyon Floor',
    relatedExperiences: [{ id: 'larvacean_mucus_palace', label: 'Larvacean Mucus Palace' }],
  },
  coral_polyp_colony: {
    key: 'coral_polyp_colony',
    name: 'Acropora Staghorn Colony',
    emoji: '🪸',
    zoneLabel: 'Great Barrier Reef • 2–12 m',
    relatedExperiences: [{ id: 'coral_spawning', label: 'Mass Coral Spawning' }],
  },
  coral_cryptochrome: {
    key: 'coral_cryptochrome',
    name: 'Cryptochrome Sensor',
    emoji: '🌕',
    zoneLabel: '475 nm Moonlight Cue',
    relatedExperiences: [{ id: 'coral_spawning', label: 'Mass Coral Spawning' }],
  },
  coral_egg_bundle: {
    key: 'coral_egg_bundle',
    name: 'Lipid Egg–Sperm Bundle',
    emoji: '🫧',
    zoneLabel: '~1 mm • 0.5 cm/s Ascent',
    relatedExperiences: [{ id: 'coral_spawning', label: 'Mass Coral Spawning' }],
  },
  coral_planula: {
    key: 'coral_planula',
    name: 'Ciliated Planula Larva',
    emoji: '🌱',
    zoneLabel: 'Surface Slick → Reef',
    relatedExperiences: [{ id: 'coral_spawning', label: 'Mass Coral Spawning' }],
  },
};
