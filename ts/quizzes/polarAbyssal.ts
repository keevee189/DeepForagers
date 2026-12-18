import type { ExperienceId } from '../passportStore.js';
import type { QuizQuestion, SpeciesStickerMeta } from './types.js';

export const POLAR_ABYSSAL_EPISODE_QUIZZES: Partial<Record<ExperienceId, readonly QuizQuestion[]>> = {
  brinicle: [
    {
      id: 'brinicle-q1',
      prompt: 'Why does brine rejected from freezing Antarctic sea ice sink instead of floating?',
      options: [
        'It is pure freshwater',
        'It is hyper-salty (~115 PSU) and much denser than surrounding -1.9°C seawater',
        'It is warmer than 20°C',
        'Penguins push it down',
      ],
      correctIndex: 1,
      explanation:
        'Pure sea ice rejects salt, creating dense ~115 PSU brine that stays liquid down past -6°C and sinks straight toward the seafloor.',
      kameContext: 'Antarctic Brinicle ~115 PSU brine density and sinking.',
    },
    {
      id: 'brinicle-q2',
      prompt: 'What temperature is the super-cold sinking brine inside a forming brinicle?',
      options: ['+10°C', '0°C', 'Down past -6°C (-6.2°C)', '-100°C'],
      correctIndex: 2,
      explanation:
        'Salt lowers water’s freezing point, allowing rejected brine to stay liquid at around -6.2°C—far colder than the -1.9°C ocean around it.',
      kameContext: 'Brinicle -6.2°C brine vs -1.9°C ambient polar seawater.',
    },
    {
      id: 'brinicle-q3',
      prompt: 'How does the hollow ice tube of a brinicle actually grow downward?',
      options: [
        'Warm vents melt ice upward',
        'The -6.2°C brine plume flash-freezes surrounding -1.9°C seawater around itself as it sinks',
        'Sea stars stack ice cubes',
        'Snow falls underwater',
      ],
      correctIndex: 1,
      explanation:
        'As the super-cold brine stream descends, it freezes a fragile hollow sheath of ice around its outer boundary all the way to the seabed.',
      kameContext: 'Brinicle hollow ice tube formation.',
    },
    {
      id: 'brinicle-q4',
      prompt: 'What happens when a brinicle’s brine plume reaches the 0–85 m Antarctic seabed?',
      options: [
        'It turns into steam',
        'It spreads across the seafloor as a freezing frost web',
        'It evaporates immediately',
        'It turns into coral',
      ],
      correctIndex: 1,
      explanation:
        'Once the dense cold brine hits the seabed, it fans outward into a creeping sheet of anchor ice.',
      kameContext: 'Brinicle seabed frost web at 0-85 m.',
    },
    {
      id: 'brinicle-q5',
      prompt: 'Which benthic animals must stay clear of the spreading seabed frost web?',
      options: [
        'Slow-moving sea stars and sea urchins',
        'Flying gannets',
        'Warm-blooded sperm whales',
        'Tropical clownfish',
      ],
      correctIndex: 0,
      explanation:
        'Slow benthic sea stars and urchins can get trapped if overtaken by the rapidly spreading seafloor anchor-ice web.',
      kameContext: 'Sea stars and urchins avoiding the brinicle frost web.',
    },
    {
      id: 'brinicle-q6',
      prompt: 'How cold is the polar air above McMurdo Sound that drives brinicle formation?',
      options: ['Around +15°C', 'Around 0°C', 'Around -22°C', 'Around -200°C'],
      correctIndex: 2,
      explanation:
        'Frigid -22°C polar air freezes surface seawater into sea ice, squeezing out super-cold salty brine.',
      kameContext: 'McMurdo Sound -22°C polar air freezing sea ice.',
    },
    {
      id: 'brinicle-q7',
      prompt: 'Why are calm under-ice currents important for a brinicle to reach the seabed?',
      options: [
        'Strong currents would disperse the delicate brine plume and snap the brittle ice tube',
        'Currents make ice float upward',
        'Currents boil the brine',
        'Fish need calm water to sleep',
      ],
      correctIndex: 0,
      explanation:
        'Brinicle tubes are paper-thin and brittle, so calm under-ice currents are needed for the column to grow intact to the bottom.',
      kameContext: 'Calm currents required for fragile brinicle growth.',
    },
    {
      id: 'brinicle-q8',
      prompt: 'Which agile marine mammal glides swiftly around the brittle brinicle column?',
      options: ['Weddell Seal', 'Marine Iguana', 'Bluefin Tuna', 'Manta Ray'],
      correctIndex: 0,
      explanation:
        'Weddell Seals patrol beneath McMurdo Sound’s fast ice and easily steer clear of brittle brinicles.',
      kameContext: 'Weddell Seal gliding around Antarctic brinicles.',
    },
    {
      id: 'brinicle-q9',
      prompt: 'Where in Antarctica is the Brinicle episode set?',
      options: [
        'McMurdo Sound (Little Razorback Island)',
        'Florida Bay',
        'Monterey Canyon',
        'Galápagos Islands',
      ],
      correctIndex: 0,
      explanation:
        'McMurdo Sound’s calm, super-cold fast-ice shelf is famous for documented brinicle formations.',
      kameContext: 'McMurdo Sound setting for Antarctic Brinicle.',
    },
    {
      id: 'brinicle-q10',
      prompt: 'What is the popular nickname for an Antarctic brinicle?',
      options: [
        'Black Smoker',
        'Icicle of Death',
        'Bubble Net',
        'Mucus Palace',
      ],
      correctIndex: 1,
      explanation:
        'Because of the deadly seafloor frost web it spawns, brinicles are famously nicknamed the "Icicle of Death."',
      kameContext: 'Brinicle nickname ("Icicle of Death").',
    },
  ],

  hydrothermal: [
    {
      id: 'hydrothermal-q1',
      prompt: 'How hot is the mineral-rich fluid blasting out of Antarctic Black Smoker chimneys?',
      options: ['20°C', '80°C', '380°C', '1,500°C'],
      correctIndex: 2,
      explanation:
        'East Scotia Ridge black smokers vent superheated 380°C iron-sulfide plumes into the freezing abyss.',
      kameContext: 'Black smoker 380°C hydrothermal fluid.',
    },
    {
      id: 'hydrothermal-q2',
      prompt: 'Why doesn’t 380°C water boil into steam at the 2,400 m East Scotia Ridge vents?',
      options: [
        'Salt stops boiling completely',
        'Crushing 241 atm deep-sea pressure suppresses steam bubbles',
        'The water is frozen',
        'Yeti crabs cool it down first',
      ],
      correctIndex: 1,
      explanation:
        'At 2,400 m depth, ~241 atmospheres of hydrostatic pressure raise water’s boiling point far above 380°C.',
      kameContext: '241 atm pressure preventing 380°C vent water from boiling.',
    },
    {
      id: 'hydrothermal-q3',
      prompt: 'How do fluffy white Antarctic Yeti Crabs get their food with zero sunlight?',
      options: [
        'They wave hairy claws in the ~20°C mixing halo to farm chemosynthetic bacteria',
        'They swim to the surface for kelp',
        'They photosynthesize with green shells',
        'They eat icebergs',
      ],
      correctIndex: 0,
      explanation:
        'Yeti Crabs cultivate dense gardens of sulfur-oxidizing bacteria on their bristly chest and claw hairs and comb them off to eat.',
      kameContext: 'Antarctic Yeti Crab chemosynthetic bacteria farming.',
    },
    {
      id: 'hydrothermal-q4',
      prompt: 'When were the first Antarctic Yeti Crab hydrothermal vents discovered?',
      options: ['1912', '1965', '2010', '2025'],
      correctIndex: 2,
      explanation:
        'Researchers discovered the East Scotia Ridge black smokers (Vents E2/E9) and Antarctic Yeti Crabs in 2010.',
      kameContext: '2010 discovery of East Scotia Ridge Antarctic vents.',
    },
    {
      id: 'hydrothermal-q5',
      prompt: 'What energy source powers the entire hydrothermal vent food web instead of sunlight?',
      options: [
        'Chemosynthesis using dissolved hydrogen sulfide and volcanic minerals',
        'Moonlight',
        'Tidal waves',
        'Wind currents',
      ],
      correctIndex: 0,
      explanation:
        'Chemosynthetic microbes oxidize volcanic chemicals like hydrogen sulfide to fix carbon in total darkness.',
      kameContext: 'Chemosynthesis powering sunless hydrothermal vent ecosystems.',
    },
    {
      id: 'hydrothermal-q6',
      prompt: 'Around what temperature is the warm "Goldilocks" mixing halo where Yeti Crabs cluster?',
      options: ['-10°C', 'Around 20°C', '380°C', '100°C'],
      correctIndex: 1,
      explanation:
        'As 380°C vent fluid mixes with near-freezing abyssal water, Yeti Crabs pack into the ~20°C mixing zone.',
      kameContext: '20°C mixing halo around black smokers.',
    },
    {
      id: 'hydrothermal-q7',
      prompt: 'What builds the tall dark "Black Smoker" chimney walls?',
      options: [
        'Coral skeletons',
        'Metal sulfides (like iron sulfide) precipitating instantly when hot fluid hits cold water',
        'Frozen brine',
        'Whale bones',
      ],
      correctIndex: 1,
      explanation:
        'Dissolved iron and sulfide minerals crash out of solution on contact with cold seawater, growing chimney spires.',
      kameContext: 'Mineral precipitation forming black smoker chimneys.',
    },
    {
      id: 'hydrothermal-q8',
      prompt: 'Which two deep-diving predators cruise near the 2,400 m East Scotia Ridge slope?',
      options: [
        'Elephant Seals and Sperm Whales',
        'Cape Gannets and Marine Iguanas',
        'Bottlenose Dolphins and Mullet',
        'Emperor Penguins and Pelicans',
      ],
      correctIndex: 0,
      explanation:
        'Deep-diving Bull Sperm Whales and Southern Elephant Seals can reach ~2,150–2,388 m near Antarctic volcanic slopes.',
      kameContext: 'Sperm Whales and Elephant Seals near deep Antarctic slopes.',
    },
    {
      id: 'hydrothermal-q9',
      prompt: 'What geological process creates the East Scotia Ridge vents?',
      options: [
        'A 2,400 m volcanic seam pulling tectonic plates apart',
        'Meteor impacts',
        'Glacial scraping',
        'Coral reef growth',
      ],
      correctIndex: 0,
      explanation:
        'Seafloor spreading along a back-arc volcanic rift lets seawater circulate past hot magma and erupt as vents.',
      kameContext: 'Tectonic seafloor spreading at East Scotia Ridge.',
    },
    {
      id: 'hydrothermal-q10',
      prompt: 'Which pale predator lurks on the vent chimney rocks alongside Yeti Crabs and Vent Shrimp?',
      options: ['Ghost Vent Octopus', 'Polar Bear', 'Sailfish', 'Hammerhead Shark'],
      correctIndex: 0,
      explanation:
        'Pale Ghost Vent Octopuses patrol the warm mineral ledges around East Scotia Ridge black smokers.',
      kameContext: 'Ghost Vent Octopus at Antarctic hydrothermal vents.',
    },
  ],

  whalefall: [
    {
      id: 'whalefall-q1',
      prompt: 'How many years of deep-sea food can a single sinking whale deliver to the abyssal plain?',
      options: ['2 days', '2 months', '~2,000 years of background food, fueling a reef for 50+ years', '10 weeks'],
      correctIndex: 2,
      explanation:
        'One whale carcass drops roughly 2,000 years’ worth of marine-snow carbon onto one spot, sustaining an abyssal reef for 50+ years.',
      kameContext: 'Whale fall carbon pulse (2,000 years of food, 50+ year reef).',
    },
    {
      id: 'whalefall-q2',
      prompt: 'What are Osedax ("bone-eating worms") famous for doing on a whale fall?',
      options: [
        'Using acid-secreting rootlets and symbiotic bacteria to dissolve whale bones for fats and proteins',
        'Eating only surface krill',
        'Building coral shells',
        'Swimming to the surface',
      ],
      correctIndex: 0,
      explanation:
        'Crimson-plumed Osedax worms bore rootlets into lipid-rich whale bones and digest marrow with internal bacteria.',
      kameContext: 'Osedax bone-eating worms on abyssal whale falls.',
    },
    {
      id: 'whalefall-q3',
      prompt: 'Which scavengers arrive early during the mobile-scavenger stage of a whale fall?',
      options: [
        'Sleeper sharks, hagfish, and abyssal rattails',
        'Cape Gannets and penguins',
        'Marine Iguanas',
        'Manta Rays',
      ],
      correctIndex: 0,
      explanation:
        'Southern Sleeper Sharks, slime-producing Hagfish, and Rattail grenadiers strip soft tissue first.',
      kameContext: 'Whale fall mobile scavenger stage (sleeper sharks, hagfish, rattails).',
    },
    {
      id: 'whalefall-q4',
      prompt: 'What sustains the long-lived "sulfophilic" stage after soft tissue is gone?',
      options: [
        'Sunlight',
        'Bacteria breaking down bone lipids and releasing hydrogen sulfide',
        'Falling leaves',
        'Icebergs',
      ],
      correctIndex: 1,
      explanation:
        'Anaerobic bacteria digest deep bone oils and release sulfide, powering chemosynthetic mats for decades.',
      kameContext: 'Whale fall sulfophilic stage powered by bone lipids.',
    },
    {
      id: 'whalefall-q5',
      prompt: 'At what depth and pressure is the Kemp Caldera Whale Fall set?',
      options: ['50 m (6 atm)', '500 m (51 atm)', '2,200 m (221 atm)', '10,000 m (1,000 atm)'],
      correctIndex: 2,
      explanation:
        'Kemp Caldera in the South Sandwich Islands lies at ~2,200 m (~221 atm) in the Southern Ocean.',
      kameContext: 'Kemp Caldera 2,200 m (221 atm) whale fall setting.',
    },
    {
      id: 'whalefall-q6',
      prompt: 'How do Deep-Sea Hagfish defend themselves while feeding inside a whale carcass?',
      options: [
        'They release thick clouds of defensive slime',
        'They shoot venom darts',
        'They emit 230 dB sonar',
        'They inflate like pufferfish',
      ],
      correctIndex: 0,
      explanation:
        'Hagfish secrete protein threads that expand instantly in seawater into suffocating slime, deterring sharks.',
      kameContext: 'Hagfish defensive slime at whale falls.',
    },
    {
      id: 'whalefall-q7',
      prompt: 'Why was the Kemp Caldera whale fall discovery scientifically exciting?',
      options: [
        'It was the first natural Southern Ocean whale-fall reef discovered in the abyss',
        'It was made of plastic',
        'It floated at 0 m',
        'It had tropical corals',
      ],
      correctIndex: 0,
      explanation:
        'Researchers found the first natural Antarctic whale-fall ecosystem thriving in Kemp Caldera.',
      kameContext: 'First natural Southern Ocean whale-fall reef discovery.',
    },
    {
      id: 'whalefall-q8',
      prompt: 'Which giant scavenging crustacean crawls across deep-sea whale falls?',
      options: ['Giant Deep-Sea Isopod', 'Hermit Crab', 'Fiddler Crab', 'Lobster larva'],
      correctIndex: 0,
      explanation:
        'Armored Giant Deep-Sea Isopods scavenge alongside hagfish and rattails on abyssal carcasses.',
      kameContext: 'Giant Deep-Sea Isopod scavenging at whale falls.',
    },
    {
      id: 'whalefall-q9',
      prompt: 'How does the Whale Fall episode begin before the carcass sinks to 2,200 m?',
      options: [
        'With a pod’s quiet farewell at the surface',
        'With a hydrothermal eruption',
        'With a brinicle',
        'With a coral spawn',
      ],
      correctIndex: 0,
      explanation:
        'After a pod’s final surface farewell, the sinking whale carries an oasis of nutrients to the dark seafloor.',
      kameContext: 'Whale fall surface farewell and descent to 2,200 m.',
    },
    {
      id: 'whalefall-q10',
      prompt: 'Do whale falls act as stepping stones for deep-sea vent species?',
      options: [
        'Yes—sulfide-loving worms and microbes can bridge distances between vents and seeps',
        'No, nothing lives on bones',
        'Only for flying birds',
        'Only in shallow tidepools',
      ],
      correctIndex: 0,
      explanation:
        'Whale falls create temporary sulfide-rich oases across the abyssal plain, linking chemosynthetic communities.',
      kameContext: 'Whale falls as chemosynthetic stepping stones.',
    },
  ],

  dvm: [
    {
      id: 'dvm-q1',
      prompt: 'What is Diel Vertical Migration (DVM) often called on Earth?',
      options: [
        'The smallest tide',
        'The largest daily animal migration on Earth (580 m → 38 m)',
        'A yearly bird flight',
        'A volcanic eruption',
      ],
      correctIndex: 1,
      explanation:
        'Every dusk and dawn, billions of krill, lanternfish, and plankton ride a ~540 m vertical light elevator.',
      kameContext: 'Diel Vertical Migration as Earth’s largest daily migration.',
    },
    {
      id: 'dvm-q2',
      prompt: 'Why did early sonar operators nickname the migrating layer the "Phantom Seafloor"?',
      options: [
        'The dense layer of fish and swim bladders bounced sonar back like a false ocean floor',
        'Submarines painted the seafloor',
        'Icebergs sank to 500 m',
        'Whales sang too loudly',
      ],
      correctIndex: 0,
      explanation:
        'The Deep Scattering Layer is packed so tightly with lanternfish and krill that it reflects acoustic beams like a solid bottom.',
      kameContext: 'Deep Scattering Layer ("Phantom Seafloor") sonar reflection.',
    },
    {
      id: 'dvm-q3',
      prompt: 'What environmental cue triggers the evening upward rush of the Deep Scattering Layer?',
      options: [
        'Fading dusk light—so creatures rise to feed in surface plankton safely under cover of darkness',
        'Midnight moonrise only',
        'Volcanoes',
        'Summer snowstorms',
      ],
      correctIndex: 0,
      explanation:
        'As sunlight dims at dusk, twilight dwellers ascend toward 38 m to graze while visual daytime predators rest.',
      kameContext: 'Dusk light cue driving upward DVM.',
    },
    {
      id: 'dvm-q4',
      prompt: 'How do Lanternfish (Myctophids) hide their silhouettes from predators looking upward?',
      options: [
        'Belly photophores emit blue-green light matching downwelling starlight (counter-illumination)',
        'They bury in sand',
        'They turn bright red',
        'They inflate like balloons',
      ],
      correctIndex: 0,
      explanation:
        'Counter-illumination erases their dark shadow against the dim sky above.',
      kameContext: 'Lanternfish counter-illumination.',
    },
    {
      id: 'dvm-q5',
      prompt: 'How does Diel Vertical Migration help Earth’s climate ("biological carbon pump")?',
      options: [
        'Creatures eat carbon-rich surface plankton at night and carry it down to 580 m by day',
        'It boils the ocean',
        'It melts polar ice',
        'It stops ocean currents',
      ],
      correctIndex: 0,
      explanation:
        'By feeding near the surface at night and respiring/excreting at depth by day, migrating animals pump carbon into the deep ocean.',
      kameContext: 'DVM biological carbon pump.',
    },
    {
      id: 'dvm-q6',
      prompt: 'Between what depths does the Scotia Sea DVM wave travel in this episode?',
      options: ['0–5 m', '580 m up to 38 m', '2,000 m to 4,000 m', '10 m to 20 m'],
      correctIndex: 1,
      explanation:
        'At polar equinox twilight, dense shoals rise roughly 540 m from ~580 m up to ~38 m.',
      kameContext: 'DVM 580 m to 38 m vertical range.',
    },
    {
      id: 'dvm-q7',
      prompt: 'Which predators use echolocation clicks that bounce off the rising scattering layer?',
      options: ['Sperm Whales and Narwhals', 'Marine Iguanas', 'Sea Stars', 'Cape Gannets'],
      correctIndex: 0,
      explanation:
        'Echolocating cetaceans like Sperm Whales and Narwhals detect the dense migrating layer acoustically.',
      kameContext: 'Sperm Whales and Narwhals echolocating the DVM layer.',
    },
    {
      id: 'dvm-q8',
      prompt: 'Which predators rely on giant night-vision eyes and whiskers to hunt the rising shoals?',
      options: ['Elephant Seals and Weddell Seals', 'Bluefin Tuna only', 'Manta Rays', 'Coral polyps'],
      correctIndex: 0,
      explanation:
        'Pinnipeds like Elephant and Weddell Seals track lanternfish and krill visually and with sensitive whiskers.',
      kameContext: 'Elephant and Weddell Seals hunting DVM shoals.',
    },
    {
      id: 'dvm-q9',
      prompt: 'What happens to the Deep Scattering Layer at dawn?',
      options: [
        'It stays at the surface all day',
        'It dives back down toward ~580 m darkness to hide from daytime visual hunters',
        'It freezes into sea ice',
        'It swims onto land',
      ],
      correctIndex: 1,
      explanation:
        'As morning sunlight returns, the migration reverses back into the dim Twilight Zone.',
      kameContext: 'Dawn downward migration in DVM.',
    },
    {
      id: 'dvm-q10',
      prompt: 'Which shimmering gelatinous animals migrate alongside krill and lanternfish, flashing rainbow cilia?',
      options: ['Rainbow Comb Jellies', 'Yeti Crabs', 'Osedax Worms', 'Iguanas'],
      correctIndex: 0,
      explanation:
        'Comb jellies diffract light along beating rows of cilia as they drift through the migrating water column.',
      kameContext: 'Rainbow Comb Jellies in DVM water column.',
    },
  ],

  brine_pool: [
    {
      id: 'brine_pool-q1',
      prompt: 'How salty is the Gulf of Mexico Brine Pool (NR-1) compared to normal 35 PSU seawater?',
      options: [
        '10 PSU (fresher)',
        '35 PSU (same)',
        '165 PSU (~5× saltier than seawater)',
        '500 PSU (solid salt)',
      ],
      correctIndex: 2,
      explanation:
        'Dissolving ancient Jurassic salt beds creates 165 PSU hypersaline brine—nearly 5× saltier and denser (1,137 kg/m³) than seawater.',
      kameContext: 'Brine pool 165 PSU salinity vs 35 PSU seawater.',
    },
    {
      id: 'brine_pool-q2',
      prompt: 'Why does the 12°C brine stay pooled beneath colder 2.2°C ocean water?',
      options: [
        'Its extreme 165 PSU salt density (1,137 kg/m³) outweighs the warmth',
        'Ice holds it down',
        'Eels push it down',
        'Gravity reverses at 1,800 m',
      ],
      correctIndex: 0,
      explanation:
        'High salinity makes the 12°C brine ~10% denser than 2.2°C seawater (1,036 kg/m³), forming a mirror-smooth underwater lake.',
      kameContext: 'Brine pool density stratification (1,137 vs 1,036 kg/m³).',
    },
    {
      id: 'brine_pool-q3',
      prompt: 'Why do sinking carcasses bounce and float on top of the brine pool’s halocline?',
      options: [
        'The razor-sharp density barrier acts like an invisible liquid trampoline',
        'Magnetic fields repel them',
        'Mussels catch them',
        'Warm bubbles lift them to 0 m',
      ],
      correctIndex: 0,
      explanation:
        'The abrupt density jump across the centimeters-thick halocline supports carcasses right on the surface of the brine lake.',
      kameContext: 'Halocline density barrier supporting floating carcasses.',
    },
    {
      id: 'brine_pool-q4',
      prompt: 'What happens to a Cutthroat Eel (Synaphobranchus) that plunges into the anoxic brine to snatch food?',
      options: [
        'It sleeps peacefully inside',
        'Instant osmotic and toxic H₂S shock triggers a coiled spasm and explosive recoil back to oxygenated water',
        'It turns into a mussel',
        'It breathes methane',
      ],
      correctIndex: 1,
      explanation:
        'The oxygen-free, hydrogen-sulfide-rich 165 PSU brine causes immediate osmotic/toxic shock, forcing rapid escape.',
      kameContext: 'Cutthroat eel osmotic shock and recoil in brine pool.',
    },
    {
      id: 'brine_pool-q5',
      prompt: 'How do dense golden-brown Bathymodiolus mussels survive along the brine pool’s rim?',
      options: [
        'They farm methanotrophic bacteria in their gills that oxidize leaking methane (CH₄) with oxygen',
        'They eat sunlight',
        'They live inside the anoxic brine',
        'They hunt sharks',
      ],
      correctIndex: 0,
      explanation:
        'Sitting just above the toxic line, the mussels combine leaking methane with ambient oxygen via gill bacteria.',
      kameContext: 'Bathymodiolus mussel methanotrophic gill symbiosis.',
    },
    {
      id: 'brine_pool-q6',
      prompt: 'What gas bubbles up from seafloor fissures to fuel the brine-pool mussel reef?',
      options: ['Methane (CH₄)', 'Helium', 'Neon', 'Ozone'],
      correctIndex: 0,
      explanation:
        'Dissolved methane seeps upward with the brine, powering the sunless cold-seep oasis.',
      kameContext: 'Methane (CH₄) cold seep fueling brine pool rim.',
    },
    {
      id: 'brine_pool-q7',
      prompt: 'What can survive INSIDE the anoxic 165 PSU brine lake itself?',
      options: [
        'Zero animals—only halophilic archaea and eerily preserved, pickled shells',
        'Giant squid',
        'Schools of sardines',
        'Sixgill sharks',
      ],
      correctIndex: 0,
      explanation:
        'No multicellular animals survive inside the oxygen-free, sulfide-laced brine; only salt-loving microbes persist.',
      kameContext: 'No animal life inside anoxic brine; only halophilic archaea.',
    },
    {
      id: 'brine_pool-q8',
      prompt: 'Why do internal ripples along the brine pool’s surface glide in eerie slow motion?',
      options: [
        'Reduced gravity (g′ ≈ 0.96 m/s²) between two liquids of similar density slows waves down',
        'The water is frozen solid',
        'There is no gravity at 1,800 m',
        'Time slows down near salt',
      ],
      correctIndex: 0,
      explanation:
        'Because the density difference between seawater and brine is smaller than air-to-water, reduced gravity makes internal waves move slowly.',
      kameContext: 'Reduced gravity (g′ ≈ 0.96 m/s²) internal halocline waves.',
    },
    {
      id: 'brine_pool-q9',
      prompt: 'At what depth and pressure is Brine Pool NR-1 located?',
      options: ['100 m (11 atm)', '1,800 m (181 atm)', '5,000 m (501 atm)', '15 m (2.5 atm)'],
      correctIndex: 1,
      explanation:
        'Brine Pool NR-1 sits at ~1,800 m depth (181 atm) on the Gulf of Mexico continental slope.',
      kameContext: 'Brine Pool NR-1 1,800 m (181 atm) depth.',
    },
    {
      id: 'brine_pool-q10',
      prompt: 'What happens if a curious deep-sea squid dips its feeding tentacles into the brine?',
      options: [
        'Instant osmotic and sensory shock sends it rocketing back to safety',
        'It catches shrimp inside the brine',
        'Its tentacles glow gold',
        'Nothing happens',
      ],
      correctIndex: 0,
      explanation:
        'Just like cutthroat eels and patrolling sharks, squids recoil immediately from the sulfide-laced hypersaline brine.',
      kameContext: 'Squid and shark sensory recoil at the brine halocline.',
    },
  ],
};

export const POLAR_ABYSSAL_ANIMAL_QUIZZES: Record<string, readonly QuizQuestion[]> = {
  antarctic_sea_star: [
    {
      id: 'animal-antarctic_sea_star-q1',
      prompt: 'Why are slow-moving Antarctic Sea Stars vulnerable when a brinicle reaches the seabed?',
      options: [
        'They cannot outpace the spreading -6.2°C anchor-ice frost web',
        'They swim into the ice tube',
        'They melt at -1.9°C',
        'They breathe air',
      ],
      correctIndex: 0,
      explanation:
        'Benthic sea stars crawl slowly on tube feet, so they must stay clear when super-cold brine fans across the seafloor.',
      kameContext: 'Antarctic Sea Star vulnerability to brinicle frost webs.',
    },
    {
      id: 'animal-antarctic_sea_star-q2',
      prompt: 'How does an Antarctic Sea Star move across the 0–85 m McMurdo Sound seafloor?',
      options: [
        'With hundreds of hydraulic tube feet underneath its arms',
        'With tail flukes',
        'With webbed wings',
        'By jet propulsion',
      ],
      correctIndex: 0,
      explanation:
        'Sea stars glide steadily over cold seafloor rocks using rows of water-vascular tube feet.',
      kameContext: 'Antarctic Sea Star tube-foot locomotion.',
    },
  ],
  antarctic_sea_urchin: [
    {
      id: 'animal-antarctic_sea_urchin-q1',
      prompt: 'What do Antarctic Sea Urchins graze on along the polar seafloor?',
      options: [
        'Algal films, sponges, and benthic detritus',
        'Sperm whales',
        'Hydrothermal chimneys',
        'Flying gannets',
      ],
      correctIndex: 0,
      explanation:
        'Slow benthic sea urchins scrape biofilms and detritus with their five-toothed Aristotle’s lantern.',
      kameContext: 'Antarctic Sea Urchin benthic grazing.',
    },
    {
      id: 'animal-antarctic_sea_urchin-q2',
      prompt: 'What danger does a descending brinicle pose to Antarctic Sea Urchins?',
      options: [
        'Spreading seabed anchor ice can encase slow urchins in its path',
        'Brinicles boil the water',
        'Brinicles attract sharks',
        'None—urchins fly away',
      ],
      correctIndex: 0,
      explanation:
        'When -6.2°C brine hits the seafloor, fast-growing anchor ice can trap slow benthic invertebrates.',
      kameContext: 'Antarctic Sea Urchin vs brinicle anchor ice.',
    },
  ],
  yeti_crab: [
    {
      id: 'animal-yeti_crab-q1',
      prompt: 'Why do Antarctic Yeti Crabs wave their hairy claws near black smoker plumes?',
      options: [
        'To bathe chemosynthetic bacteria gardens in warm, mineral-rich vent mixing water',
        'To signal airplanes',
        'To catch sunlight',
        'To cool down the volcano',
      ],
      correctIndex: 0,
      explanation:
        'Waving their bristly claws circulates oxygen and hydrogen sulfide over the bacteria they farm and eat.',
      kameContext: 'Yeti Crab bacterial farming behavior.',
    },
    {
      id: 'animal-yeti_crab-q2',
      prompt: 'Where do Antarctic Yeti Crabs cluster around East Scotia Ridge vents?',
      options: [
        'In the ~20°C mixing halo between 380°C plumes and freezing abyssal water',
        'Inside the 380°C chimney core',
        'At 0 m on sea ice',
        'In coral lagoons',
      ],
      correctIndex: 0,
      explanation:
        'They pack densely into the ~20°C mixing zone where vent chemicals meet oxygenated seawater.',
      kameContext: 'Yeti Crab ~20°C vent mixing halo.',
    },
  ],
  vent_octopus: [
    {
      id: 'animal-vent_octopus-q1',
      prompt: 'Why are Ghost Vent Octopuses pale and nearly pigment-free?',
      options: [
        'In total 2,400 m darkness, camouflage pigments are unnecessary',
        'They are covered in snow',
        'They reflect sunlight',
        'They are made of salt',
      ],
      correctIndex: 0,
      explanation:
        'Living around 2,400 m hydrothermal vents with zero sunlight, pale vent octopuses conserve energy by lacking dark pigments.',
      kameContext: 'Ghost Vent Octopus pale coloration at 2,400 m.',
    },
    {
      id: 'animal-vent_octopus-q2',
      prompt: 'What do Ghost Vent Octopuses hunt around black smoker ledges?',
      options: ['Vent shrimp, crabs, and small vent invertebrates', 'Sardines', 'Kelp', 'Penguins'],
      correctIndex: 0,
      explanation:
        'They prowl mineral chimneys for abundant vent shrimp and crustaceans.',
      kameContext: 'Ghost Vent Octopus diet at vents.',
    },
  ],
  vent_shrimp: [
    {
      id: 'animal-vent_shrimp-q1',
      prompt: 'How do Thermal Vent Shrimp survive around 380°C black smokers without getting cooked?',
      options: [
        'Heat-sensitive sensors keep them in the warm mixing zone right outside the scalding jet',
        'They have asbestos shells',
        'They live at 0 m',
        'They freeze the plume',
      ],
      correctIndex: 0,
      explanation:
        'Vent shrimp swarm along chimney walls in the warm mixing halo, grazing on chemosynthetic bacteria.',
      kameContext: 'Thermal Vent Shrimp navigating vent temperature gradients.',
    },
    {
      id: 'animal-vent_shrimp-q2',
      prompt: 'What is the main food source for Thermal Vent Shrimp?',
      options: ['Chemosynthetic bacteria mats', 'Sunlit algae', 'Whale blubber', 'Mullet'],
      correctIndex: 0,
      explanation:
        'Vent shrimp graze on bacteria powered by volcanic minerals rather than sunlight.',
      kameContext: 'Thermal Vent Shrimp chemosynthetic diet.',
    },
  ],
  hagfish: [
    {
      id: 'animal-hagfish-q1',
      prompt: 'How does a Deep-Sea Hagfish tear bites off a whale fall without jaws?',
      options: [
        'It ties its flexible body into a knot for leverage and rasps flesh with tooth-like plates',
        'It chews with molars',
        'It uses a spear beak',
        'It swallows the whole whale',
      ],
      correctIndex: 0,
      explanation:
        'Jawless hagfish tie themselves in a sliding knot to brace against the carcass and pull off chunks.',
      kameContext: 'Hagfish knot-tying feeding at whale falls.',
    },
    {
      id: 'animal-hagfish-q2',
      prompt: 'What instant defense protects Hagfish from sleeper sharks at a whale fall?',
      options: [
        'Clouds of expanding defensive slime that clog predator gills',
        'Electric shocks',
        'Ink decoys',
        'Loud sonar clicks',
      ],
      correctIndex: 0,
      explanation:
        'A pinch of hagfish slime threads turns liters of seawater into thick gel in seconds.',
      kameContext: 'Hagfish defensive slime.',
    },
  ],
  giant_isopod: [
    {
      id: 'animal-giant_isopod-q1',
      prompt: 'Why can a Giant Deep-Sea Isopod survive months or years between whale-fall meals?',
      options: [
        'Cold abyssal temperatures and a slow metabolism let it fast for huge stretches',
        'It swims to tropical reefs weekly',
        'It photosynthesizes',
        'It eats volcanic rock',
      ],
      correctIndex: 0,
      explanation:
        'Adapted to feast-or-famine abyssal life, giant isopods gorge when a carcass arrives and fast effortlessly afterward.',
      kameContext: 'Giant Deep-Sea Isopod slow metabolism and feasting.',
    },
    {
      id: 'animal-giant_isopod-q2',
      prompt: 'To what familiar backyard creature is the Giant Deep-Sea Isopod closely related?',
      options: ['Pillbugs (rolly-pollies / woodlice)', 'Sea turtles', 'Octopuses', 'Sardines'],
      correctIndex: 0,
      explanation:
        'Giant isopods are crustaceans in the same order as terrestrial pillbugs, exhibiting deep-sea gigantism.',
      kameContext: 'Giant Deep-Sea Isopod crustacean relationship.',
    },
  ],
  rattail_fish: [
    {
      id: 'animal-rattail_fish-q1',
      prompt: 'How do Abyssal Rattails (Grenadiers) find a sinking whale fall in pitch-black water?',
      options: [
        'Sensitive chemical/odor receptors and lateral-line sensors detect scent plumes from far away',
        'Bright sunlight',
        '230 dB echolocation',
        'Following seabirds',
      ],
      correctIndex: 0,
      explanation:
        'Rattails cruise effortlessly with tapering tails and keen olfaction to locate rare abyssal food falls.',
      kameContext: 'Abyssal Rattail scent tracking of whale falls.',
    },
    {
      id: 'animal-rattail_fish-q2',
      prompt: 'What gives the Rattail (Grenadier) its name?',
      options: [
        'A long, tapering rat-like tail built for slow, energy-saving cruising',
        'Eating land rats',
        'A bushy fur tail',
        'A rattling noise',
      ],
      correctIndex: 0,
      explanation:
        'Its elongated tapering tail minimizes drag during slow abyssal patrols.',
      kameContext: 'Rattail fish morphology.',
    },
  ],
  osedax_worm: [
    {
      id: 'animal-osedax_worm-q1',
      prompt: 'How do Osedax ("bone-eating worms") digest solid whale bones without a mouth or gut?',
      options: [
        'Acid-secreting rootlets dissolve bone while symbiotic bacteria digest the fats and collagen',
        'They chew with sharp jaws',
        'They swallow whole ribs',
        'They wait for sunlight',
      ],
      correctIndex: 0,
      explanation:
        'Osedax extend branching green/pale rootlets into bone and wave crimson gill plumes in the abyssal current.',
      kameContext: 'Osedax bone-eating symbiosis.',
    },
    {
      id: 'animal-osedax_worm-q2',
      prompt: 'What do the bright crimson plumes of an Osedax worm do?',
      options: [
        'Act as gills absorbing oxygen from deep-sea water',
        'Catch falling krill',
        'Sting whales',
        'Emit sonar',
      ],
      correctIndex: 0,
      explanation:
        'Their feathery red plumes extract scarce oxygen from bottom currents for their bone-boring rootlets.',
      kameContext: 'Osedax crimson respiratory plumes.',
    },
  ],
  sleeper_shark: [
    {
      id: 'animal-sleeper_shark-q1',
      prompt: 'Why do Southern Sleeper Sharks cruise slowly around abyssal whale falls?',
      options: [
        'Slow cruising saves energy in freezing deep water while scavenging huge carcasses',
        'They are asleep',
        'They cannot swim forward',
        'They are waiting for sunlight',
      ],
      correctIndex: 0,
      explanation:
        'Low-speed cruising matches freezing abyssal temperatures and turns a single whale fall into months of calories.',
      kameContext: 'Southern Sleeper Shark energy-saving abyssal scavenging.',
    },
    {
      id: 'animal-sleeper_shark-q2',
      prompt: 'What role do Sleeper Sharks play when a whale first reaches the 2,200 m seafloor?',
      options: [
        'Early mobile scavengers tearing open tough skin and blubber',
        'Bone-dissolving worms',
        'Photosynthetic algae',
        'Bubble-net builders',
      ],
      correctIndex: 0,
      explanation:
        'Large sleeper sharks help open the carcass during the mobile-scavenger stage.',
      kameContext: 'Sleeper Shark role in whale-fall succession.',
    },
  ],
  lanternfish: [
    {
      id: 'animal-lanternfish-q1',
      prompt: 'How do Lanternfish camouflage themselves during their 540 m twilight migration?',
      options: [
        'Belly photophores match overhead light (counter-illumination) to erase their silhouette',
        'They turn into rocks',
        'They hide in whale mouths',
        'They glow bright orange',
      ],
      correctIndex: 0,
      explanation:
        'By tuning their belly lights to match dim starlight/twilight above, predators below cannot spot their shadow.',
      kameContext: 'Lanternfish counter-illumination.',
    },
    {
      id: 'animal-lanternfish-q2',
      prompt: 'Why do Lanternfish show up so strongly on ship sonar during DVM?',
      options: [
        'Gas-filled swim bladders in vast shoals scatter sound waves like a "Phantom Seafloor"',
        'They bang rocks together',
        'They are made of iron',
        'They emit 230 dB clicks',
      ],
      correctIndex: 0,
      explanation:
        'Millions of tiny gas swim bladders reflect sonar strongly, creating the Deep Scattering Layer.',
      kameContext: 'Lanternfish swim bladders creating the Deep Scattering Layer.',
    },
  ],
  comb_jelly: [
    {
      id: 'animal-comb_jelly-q1',
      prompt: 'What creates the rainbow shimmer along a Comb Jelly’s body?',
      options: [
        'Light diffracting off eight rows of beating hair-like cilia ("combs")',
        'Venomous stingers',
        'Reflected coral',
        'Electric batteries',
      ],
      correctIndex: 0,
      explanation:
        'Beating comb rows propel the jelly and scatter light into shimmering rainbow waves.',
      kameContext: 'Comb Jelly cilia light diffraction.',
    },
    {
      id: 'animal-comb_jelly-q2',
      prompt: 'Do Comb Jellies sting like true jellyfish?',
      options: [
        'No—they lack stinging cells and drift harmlessly through the water column',
        'Yes, worse than Lion’s Mane',
        'They bite with tusks',
        'They shock with 220 V',
      ],
      correctIndex: 0,
      explanation:
        'Ctenophores (comb jellies) have no nematocyst stinging cells.',
      kameContext: 'Comb Jelly biology (non-stinging ctenophore).',
    },
  ],
  dragonfish: [
    {
      id: 'animal-dragonfish-q1',
      prompt: 'What superpower do some deep-sea Black Dragonfish have with light?',
      options: [
        'They emit and see far-red bioluminescence invisible to most other deep-sea animals',
        'They focus sunlight with mirrors',
        'They shoot lasers',
        'They are blind',
      ],
      correctIndex: 0,
      explanation:
        'Most deep-sea creatures only see blue light, giving red-seeing dragonfish a private "sniper scope" flashlight.',
      kameContext: 'Dragonfish far-red bioluminescence.',
    },
    {
      id: 'animal-dragonfish-q2',
      prompt: 'How do Black Dragonfish lure curious Twilight Zone prey?',
      options: [
        'With a glowing chin barbel dangling like a fishing lure',
        'With a 3-meter tusk',
        'With mud rings',
        'With bubble nets',
      ],
      correctIndex: 0,
      explanation:
        'A bioluminescent chin barbel attracts small fish and crustaceans within striking range of needle-like teeth.',
      kameContext: 'Dragonfish glowing chin barbel.',
    },
  ],
  dumbo: [
    {
      id: 'animal-dumbo-q1',
      prompt: 'How does an Antarctic Dumbo Octopus swim gracefully in deep water?',
      options: [
        'By flapping ear-like mantle fins above its eyes',
        'With jet-black ink blasts',
        'By chewing sea ice',
        'With a lunate tuna tail',
      ],
      correctIndex: 0,
      explanation:
        'Dumbo octopuses glide gently by pulsing two prominent ear-like fins and umbrella-webbed arms.',
      kameContext: 'Dumbo Octopus ear-like fin swimming.',
    },
    {
      id: 'animal-dumbo-q2',
      prompt: 'Why do deep-sea Dumbo Octopuses lack an ink sac?',
      options: [
        'In pitch-black abyssal darkness, dark ink clouds are useless',
        'They shoot fire instead',
        'They live in mud rings',
        'They only eat kelp',
      ],
      correctIndex: 0,
      explanation:
        'Saving energy in the Midnight Zone, cirrate octopuses like Dumbos have no ink sac.',
      kameContext: 'Dumbo Octopus lack of ink sac in dark deep water.',
    },
  ],
  brine_halocline: [
    {
      id: 'animal-brine_halocline-q1',
      prompt: 'How thick is the razor-sharp halocline frontier above Brine Pool NR-1?',
      options: ['Only centimeters thick', '500 meters thick', '10 kilometers thick', '0.001 mm'],
      correctIndex: 0,
      explanation:
        'Within just a few centimeters, salinity jumps from 35 PSU seawater to 165 PSU anoxic brine.',
      kameContext: 'Brine pool centimeters-thick halocline barrier.',
    },
    {
      id: 'animal-brine_halocline-q2',
      prompt: 'What happens to density across the Brine Pool halocline?',
      options: [
        'It jumps from 1,036 kg/m³ (seawater) to 1,137 kg/m³ (brine)',
        'It drops to zero',
        'It turns into ice',
        'It stays identical',
      ],
      correctIndex: 0,
      explanation:
        'That ~100 kg/m³ density leap makes carcasses bounce and slow internal waves glide across the surface.',
      kameContext: 'Brine pool halocline density jump.',
    },
  ],
  brine_eel: [
    {
      id: 'animal-brine_eel-q1',
      prompt: 'Why do Cutthroat Eels risk brief plunges into the lethal brine pool?',
      options: [
        'To snatch preserved, pickled carcasses floating on or just inside the anoxic edge',
        'To lay eggs in 165 PSU salt',
        'To warm up permanently',
        'To hide from gannets',
      ],
      correctIndex: 0,
      explanation:
        'Eels patrol millimeters above the shoreline and dart briefly for food before toxic shock forces an explosive recoil.',
      kameContext: 'Cutthroat eel foraging gambles at the brine pool.',
    },
    {
      id: 'animal-brine_eel-q2',
      prompt: 'What forces a Cutthroat Eel to recoil violently back into oxygenated water?',
      options: [
        'Instant osmotic and hydrogen-sulfide toxic shock across its gills',
        'Too much sunlight',
        'Freezing ice',
        'Loud whale clicks',
      ],
      correctIndex: 0,
      explanation:
        'Zero oxygen and high H₂S/salinity trigger a coiled spasm and rapid escape above the halocline.',
      kameContext: 'Cutthroat eel gill shock and recoil.',
    },
  ],
  brine_mussels: [
    {
      id: 'animal-brine_mussels-q1',
      prompt: 'What fuels the dense golden-brown Bathymodiolus mussel ring around the brine pool?',
      options: [
        'Methanotrophic bacteria inside their gills oxidizing leaking methane (CH₄) with oxygen',
        'Sunlight filtering to 1,800 m',
        'Dead seabirds',
        'Seaweed',
      ],
      correctIndex: 0,
      explanation:
        'These specialized cold-seep mussels farm methane-eating bacteria right inside their gill tissues.',
      kameContext: 'Bathymodiolus mussel methanotrophic symbiosis.',
    },
    {
      id: 'animal-brine_mussels-q2',
      prompt: 'Why do Bathymodiolus mussels stop right at the brine pool shoreline?',
      options: [
        'They need both leaking methane from the pool and dissolved oxygen from the seawater above',
        'They prefer dry land',
        'Eels carry them there',
        'The water is too cold above',
      ],
      correctIndex: 0,
      explanation:
        'Sitting on the oxygenated rim gives them access to both CH₄ and O₂ without suffocating in the anoxic brine.',
      kameContext: 'Brine pool shoreline positioning of methane mussels.',
    },
  ],
  brine_seep: [
    {
      id: 'animal-brine_seep-q1',
      prompt: 'Where does the 165 PSU brine in Gulf of Mexico cold-seep pools come from?',
      options: [
        'Ancient buried Jurassic salt domes dissolving beneath the seafloor',
        'Evaporating tidepools',
        'Melting sea ice',
        'Rainwater',
      ],
      correctIndex: 0,
      explanation:
        'Sub-seafloor salt beds dissolve and push hypersaline brine and methane up through seabed fissures.',
      kameContext: 'Jurassic salt domes feeding Gulf brine pools.',
    },
    {
      id: 'animal-brine_seep-q2',
      prompt: 'Which organisms can actually live inside the anoxic 165 PSU brine?',
      options: [
        'Halophilic (salt-loving) archaea—zero animals survive inside',
        'Sixgill sharks',
        'Cutthroat eels',
        'Mussels',
      ],
      correctIndex: 0,
      explanation:
        'Only extremophile halophilic archaea tolerate the oxygen-free, sulfide-rich brine.',
      kameContext: 'Halophilic archaea inside anoxic brine.',
    },
  ],
  brine_predator: [
    {
      id: 'animal-brine_predator-q1',
      prompt: 'Why do patrolling Sixgill Sharks and Deep-Sea Squids stay strictly above the brine pool?',
      options: [
        'Crossing into the 165 PSU sulfide-laced brine causes instant osmotic and sensory shock',
        'The water above is warmer',
        'They are afraid of mussels',
        'They cannot swim down to 1,800 m',
      ],
      correctIndex: 0,
      explanation:
        'If a fin tip or tentacle grazes the toxic brine, instant sensory jolt sends them rocketing back into oxygenated water.',
      kameContext: 'Brine pool frontier patrollers avoiding toxic brine.',
    },
    {
      id: 'animal-brine_predator-q2',
      prompt: 'What draws Sixgill Sharks and Deep-Sea Squids to cruise above the brine pool?',
      options: [
        'The dense buffet of rim-grazing shrimp, squat lobsters, and cutthroat eels',
        'Sunlight',
        'Coral reefs',
        'Sea ice',
      ],
      correctIndex: 0,
      explanation:
        'The thriving cold-seep rim community concentrates prey in an otherwise barren abyssal plain.',
      kameContext: 'Cold-seep oasis attracting abyssal predators.',
    },
  ],
};

export const POLAR_ABYSSAL_STICKER_META: Record<string, SpeciesStickerMeta> = {
  antarctic_sea_star: {
    key: 'antarctic_sea_star',
    name: 'Antarctic Sea Star',
    emoji: '⭐',
    zoneLabel: 'Fast-Ice Seabed • 0–85 m',
    relatedExperiences: [{ id: 'brinicle', label: 'Antarctic Brinicle' }],
  },
  antarctic_sea_urchin: {
    key: 'antarctic_sea_urchin',
    name: 'Antarctic Sea Urchin',
    emoji: '🟣',
    zoneLabel: 'Fast-Ice Seabed • 0–85 m',
    relatedExperiences: [{ id: 'brinicle', label: 'Antarctic Brinicle' }],
  },
  yeti_crab: {
    key: 'yeti_crab',
    name: 'Antarctic Yeti Crab',
    emoji: '🦀',
    zoneLabel: 'Hydrothermal Rift • 2,400 m',
    relatedExperiences: [{ id: 'hydrothermal', label: 'Black Smokers & Yeti Crabs' }],
  },
  vent_octopus: {
    key: 'vent_octopus',
    name: 'Ghost Vent Octopus',
    emoji: '🐙',
    zoneLabel: 'Hydrothermal Rift • 2,400 m',
    relatedExperiences: [{ id: 'hydrothermal', label: 'Black Smokers & Yeti Crabs' }],
  },
  vent_shrimp: {
    key: 'vent_shrimp',
    name: 'Thermal Vent Shrimp',
    emoji: '🦐',
    zoneLabel: 'Hydrothermal Rift • 2,400 m',
    relatedExperiences: [{ id: 'hydrothermal', label: 'Black Smokers & Yeti Crabs' }],
  },
  hagfish: {
    key: 'hagfish',
    name: 'Deep-Sea Hagfish',
    emoji: '🐍',
    zoneLabel: 'Abyssal Whale Fall • 2,200 m',
    relatedExperiences: [{ id: 'whalefall', label: 'Abyssal Whale Fall' }],
  },
  giant_isopod: {
    key: 'giant_isopod',
    name: 'Giant Deep-Sea Isopod',
    emoji: '🪳',
    zoneLabel: 'Abyssal Whale Fall • 2,200 m',
    relatedExperiences: [{ id: 'whalefall', label: 'Abyssal Whale Fall' }],
  },
  rattail_fish: {
    key: 'rattail_fish',
    name: 'Abyssal Rattail',
    emoji: '🐟',
    zoneLabel: 'Abyssal Whale Fall • 2,200 m',
    relatedExperiences: [{ id: 'whalefall', label: 'Abyssal Whale Fall' }],
  },
  osedax_worm: {
    key: 'osedax_worm',
    name: 'Osedax Bone-Eating Worm',
    emoji: '🪱',
    zoneLabel: 'Abyssal Whale Fall • 2,200 m',
    relatedExperiences: [{ id: 'whalefall', label: 'Abyssal Whale Fall' }],
  },
  sleeper_shark: {
    key: 'sleeper_shark',
    name: 'Southern Sleeper Shark',
    emoji: '🦈',
    zoneLabel: 'Abyssal Plain • 1,000–2,200 m',
    relatedExperiences: [
      { id: 'whalefall', label: 'Abyssal Whale Fall' },
      { id: 'whale', label: 'Bull Sperm Whale' },
    ],
  },
  lanternfish: {
    key: 'lanternfish',
    name: 'Antarctic Lanternfish',
    emoji: '🐟',
    zoneLabel: 'Deep Scattering Layer • 38–580 m',
    relatedExperiences: [{ id: 'dvm', label: 'The Great Vertical Migration' }],
  },
  comb_jelly: {
    key: 'comb_jelly',
    name: 'Rainbow Comb Jelly',
    emoji: '🪼',
    zoneLabel: 'Twilight Column • 38–580 m',
    relatedExperiences: [{ id: 'dvm', label: 'The Great Vertical Migration' }],
  },
  dragonfish: {
    key: 'dragonfish',
    name: 'Antarctic Black Dragonfish',
    emoji: '🐟',
    zoneLabel: 'Twilight Zone • 200–600 m',
    relatedExperiences: [{ id: 'dvm', label: 'The Great Vertical Migration' }],
  },
  dumbo: {
    key: 'dumbo',
    name: 'Antarctic Dumbo Octopus',
    emoji: '🐙',
    zoneLabel: 'Midnight Zone • 1,000–2,200 m',
    relatedExperiences: [
      { id: 'whalefall', label: 'Abyssal Whale Fall' },
      { id: 'whale', label: 'Bull Sperm Whale' },
    ],
  },
  brine_halocline: {
    key: 'brine_halocline',
    name: 'Brine Pool Halocline',
    emoji: '🪞',
    zoneLabel: 'Cold-Seep Basin • 1,800 m',
    relatedExperiences: [{ id: 'brine_pool', label: 'Abyssal Brine Pool' }],
  },
  brine_eel: {
    key: 'brine_eel',
    name: 'Cutthroat Eel',
    emoji: '🐍',
    zoneLabel: 'Halocline Frontier • 1,792–1,803 m',
    relatedExperiences: [{ id: 'brine_pool', label: 'Abyssal Brine Pool' }],
  },
  brine_mussels: {
    key: 'brine_mussels',
    name: 'Bathymodiolus Mussel Rim',
    emoji: '🦪',
    zoneLabel: 'Brine Shoreline • 1,796–1,799 m',
    relatedExperiences: [{ id: 'brine_pool', label: 'Abyssal Brine Pool' }],
  },
  brine_seep: {
    key: 'brine_seep',
    name: 'Methane Cold Seep',
    emoji: '🫧',
    zoneLabel: 'Sub-Basin Salt Bed • 1,800 m',
    relatedExperiences: [{ id: 'brine_pool', label: 'Abyssal Brine Pool' }],
  },
  brine_predator: {
    key: 'brine_predator',
    name: 'Abyssal Frontier Patrollers',
    emoji: '🦈',
    zoneLabel: 'Above Brine • 1,780–1,799 m',
    relatedExperiences: [{ id: 'brine_pool', label: 'Abyssal Brine Pool' }],
  },
};
