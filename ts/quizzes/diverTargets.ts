import type { QuizQuestion, SpeciesStickerMeta } from './types.js';

export const DIVER_TARGET_ANIMAL_QUIZZES: Record<string, readonly QuizQuestion[]> = {
  whale: [
    {
      id: 'animal-whale-q1',
      prompt: 'How do Sperm Whales locate prey in the pitch-black Midnight and Bathyal zones?',
      options: [
        'Bright bioluminescent lure fins',
        'High-powered echolocation sonar clicks',
        'Electroreceptors along their tail fluke',
        'Keen color vision in starlight',
      ],
      correctIndex: 1,
      explanation:
        'Sperm Whales emit powerful echolocation clicks through the spermaceti organ to map squid and fish far below the sunlit ocean.',
      kameContext: 'Sperm Whale echolocation hunting in deep dark water.',
    },
    {
      id: 'animal-whale-q2',
      prompt: 'What protein packs extra oxygen inside a Sperm Whale’s dark diving muscles?',
      options: ['Keratin', 'Chitin', 'Myoglobin', 'Collagen'],
      correctIndex: 2,
      explanation:
        'Dense muscle myoglobin stores oxygen for long, deep dives while the lungs collapse safely under high water pressure.',
      kameContext: 'Sperm Whale myoglobin oxygen storage for deep dives.',
    },
  ],
  weddell: [
    {
      id: 'animal-weddell-q1',
      prompt: 'What helps a Weddell Seal keep its Antarctic breathing hole open in winter?',
      options: [
        'Strong angled teeth that ream the ice edge',
        'Hot water jets from its blowhole',
        'Sharp claws on its front flippers',
        'A bony ramming crest on its forehead',
      ],
      correctIndex: 0,
      explanation:
        'Weddell Seals use their specialized incisors and canines to rasp and maintain breathing holes through thick Antarctic fast ice.',
      kameContext: 'Weddell Seal ice-reaming teeth for fast-ice breathing holes.',
    },
    {
      id: 'animal-weddell-q2',
      prompt: 'How does a Weddell Seal prepare its lungs right before diving under the ice?',
      options: [
        'It swallows extra seawater for buoyancy',
        'It inhales deeply to stay inflated at depth',
        'It puffs air into throat pouches',
        'It exhales to reduce lung air before descent',
      ],
      correctIndex: 3,
      explanation:
        'Like elephant seals, Weddell Seals exhale before diving so lung compression happens safely at depth and they rely on blood and muscle oxygen stores.',
      kameContext: 'Weddell Seal pre-dive exhalation strategy.',
    },
  ],
  narwhal: [
    {
      id: 'animal-narwhal-q1',
      prompt: 'What is a Narwhal’s iconic spiral tusk actually?',
      options: [
        'A hollow breathing snorkel',
        'A bone spike growing from its skull',
        'An elongated spiraling tooth packed with nerves',
        'A hardened cartilage spear',
      ],
      correctIndex: 2,
      explanation:
        'The Narwhal’s spiral tusk is an elongated upper left canine tooth threaded with millions of nerve endings that sense seawater changes.',
      kameContext: 'Narwhal spiral tusk as a sensory tooth.',
    },
    {
      id: 'animal-narwhal-q2',
      prompt: 'Where do Narwhals spend the winter hunting Greenland halibut and Arctic cod?',
      options: [
        'Under dense Arctic pack ice in deep fjords',
        'Along tropical coral barrier reefs',
        'In warm shallow mangrove lagoons',
        'Near Antarctic volcanic vents',
      ],
      correctIndex: 0,
      explanation:
        'Narwhals overwinter beneath heavy Arctic pack ice, diving deep through narrow leads to forage on halibut, squid, and Arctic cod.',
      kameContext: 'Narwhal winter pack-ice diving habitat.',
    },
  ],
  leatherback: [
    {
      id: 'animal-leatherback-q1',
      prompt: 'What makes the Leatherback Sea Turtle’s shell different from other sea turtles?',
      options: [
        'It is made of fused volcanic basalt',
        'It is a flexible leathery carapace over tiny bone plates',
        'It sheds completely once every winter',
        'It traps air pockets like a hard submarine hull',
      ],
      correctIndex: 1,
      explanation:
        'Instead of a rigid bony shell, the Leatherback wears a flexible leathery skin covering a mosaic of small osteoderms that tolerate extreme pressure.',
      kameContext: 'Leatherback flexible leathery carapace.',
    },
    {
      id: 'animal-leatherback-q2',
      prompt: 'Does a Leatherback Sea Turtle use echolocation clicks to hunt jellyfish?',
      options: [
        'Yes, ultrasonic beak clicks',
        'Yes, low-frequency chest pings',
        'Only during midnight dives',
        'No — it does not echolocate',
      ],
      correctIndex: 3,
      explanation:
        'Leatherbacks never echolocate; they rely on vision and other cues to track gelatinous prey such as jellyfish and pyrosomes.',
      kameContext: 'Leatherback never echolocates (vision/non-sonar foraging).',
    },
  ],
  beaked_whale: [
    {
      id: 'animal-beaked_whale-q1',
      prompt: 'What makes Cuvier’s Beaked Whale famous among marine mammals?',
      options: [
        'It holds the deepest and longest known mammal dive records',
        'It leaps higher than any dolphin species',
        'It filters krill through giant baleen plates',
        'It basks on rocky lava beaches to warm up',
      ],
      correctIndex: 0,
      explanation:
        'Cuvier’s Beaked Whales are extreme deep-diving champions, hunting squid and deep-sea fishes across the midnight and abyssal zones.',
      kameContext: 'Cuvier’s Beaked Whale extreme deep-diving champion.',
    },
    {
      id: 'animal-beaked_whale-q2',
      prompt: 'Which zone’s squid and slow-cruising fish make up a Cuvier’s Beaked Whale’s diet?',
      options: [
        'Tide pools at low tide',
        'Continental slope midnight and abyssal waters',
        'Sunlit coral lagoon sands',
        'Surface kelp forest canopies',
      ],
      correctIndex: 1,
      explanation:
        'Cuvier’s Beaked Whales hunt deep along continental slopes, combining echolocation with suction feeding on squid and deep-sea fish.',
      kameContext: 'Cuvier’s Beaked Whale continental slope foraging.',
    },
  ],
  bluefin_tuna: [
    {
      id: 'animal-bluefin_tuna-q1',
      prompt: 'How can a Pacific Bluefin Tuna stay active when diving below a cold thermocline?',
      options: [
        'It hibernates on the seafloor between chases',
        'It grows thick seasonal fur under its scales',
        'Heat-exchanging blood vessels keep key muscles and eyes warm',
        'It swallows warm surface water into its stomach',
      ],
      correctIndex: 2,
      explanation:
        'Regional endothermy lets Bluefin Tuna conserve metabolic heat in swimming muscles, eyes, and brain while patrolling cool mesopelagic water.',
      kameContext: 'Pacific Bluefin Tuna regional endothermy.',
    },
    {
      id: 'animal-bluefin_tuna-q2',
      prompt: 'Which ocean current edge do Pacific Bluefin Tuna patrol in this dive?',
      options: [
        'The Antarctic Circumpolar Current',
        'The Arctic Fram Strait drift',
        'The Humboldt brine seep',
        'The Kuroshio thermocline edge',
      ],
      correctIndex: 3,
      explanation:
        'Pacific Bluefin Tuna patrol the Kuroshio thermocline edge from epipelagic to upper mesopelagic waters, hunting mackerel, anchovy, sardine, and flying squid.',
      kameContext: 'Pacific Bluefin Tuna Kuroshio thermocline habitat.',
    },
  ],
  armhook_squid: [
    {
      id: 'animal-armhook_squid-q1',
      prompt: 'What gives the Armhook Squid its name?',
      options: [
        'Tiny hooks on its arms for gripping slippery prey',
        'Curved horns on top of its mantle',
        'Spiny tail fins shaped like anchors',
        'Bony claws inside its siphon',
      ],
      correctIndex: 0,
      explanation:
        'Armhook Squid carry tiny hooks along their arms that lock onto slippery fish and crustaceans in dark Arctic and North Atlantic waters.',
      kameContext: 'Armhook Squid gripping arm hooks.',
    },
    {
      id: 'animal-armhook_squid-q2',
      prompt: 'In which ocean regions is the Armhook Squid the most common squid?',
      options: [
        'Tropical coral lagoons',
        'Cold Arctic and North Atlantic waters',
        'Shallow desert salt flats',
        'Warm equatorial tide pools',
      ],
      correctIndex: 1,
      explanation:
        'The Armhook Squid thrives in the cold Arctic and North Atlantic, where it forms a staple food for deep-diving predators like narwhals.',
      kameContext: 'Armhook Squid cold Arctic and North Atlantic distribution.',
    },
  ],
  warty_squid: [
    {
      id: 'animal-warty_squid-q1',
      prompt: 'How big can the Antarctic Giant Warty Squid grow?',
      options: ['Under 10 cm', 'About 30 cm', 'Over 2 meters long', 'Over 30 meters long'],
      correctIndex: 2,
      explanation:
        'The Antarctic Giant Warty Squid is a muscular, bumpy-skinned deep-sea squid growing over 2 meters long.',
      kameContext: 'Antarctic Giant Warty Squid > 2 m length.',
    },
    {
      id: 'animal-warty_squid-q2',
      prompt: 'What role does the Antarctic Giant Warty Squid play in the Southern Ocean food web?',
      options: [
        'It builds shallow coral reefs',
        'It feeds exclusively on land insects',
        'It lives only on top of sea ice',
        'It is one of the most important prey meals for deep divers',
      ],
      correctIndex: 3,
      explanation:
        'Muscular warty squids are a critical energy-rich meal for deep-diving Southern Ocean predators such as sperm whales and elephant seals.',
      kameContext: 'Antarctic Giant Warty Squid Southern Ocean food web role.',
    },
  ],
  glass_squid: [
    {
      id: 'animal-glass_squid-q1',
      prompt: 'How does the Glacial Glass Squid hide in the dim Twilight Zone?',
      options: [
        'By letting faint light pass right through its nearly see-through body',
        'By burying itself under warm beach sand',
        'By painting its skin bright neon yellow',
        'By hiding inside hollow bamboo stems',
      ],
      correctIndex: 0,
      explanation:
        'Transparency acts as camouflage in the open Twilight Zone because faint downwelling light passes straight through the squid’s crystal-clear body.',
      kameContext: 'Glacial Glass Squid transparency camouflage.',
    },
    {
      id: 'animal-glass_squid-q2',
      prompt: 'Which ocean zone is home to the Glacial Glass Squid?',
      options: ['Intertidal rock pools', 'The dim Twilight Zone', 'Freshwater mountain streams', 'Dry sunlit ice floes'],
      correctIndex: 1,
      explanation:
        'Glacial Glass Squid drift in the dim Twilight Zone, where transparency breaks up their silhouette against faint blue light from above.',
      kameContext: 'Glacial Glass Squid Twilight Zone habitat.',
    },
  ],
  antarctic_lanternfish: [
    {
      id: 'animal-antarctic_lanternfish-q1',
      prompt: 'Why are Deep Antarctic Lanternfish studded with glowing cyan belly photophores?',
      options: [
        'To signal birds flying high above the clouds',
        'To boil tiny plankton before eating them',
        'To camouflage themselves against dim twilight from above',
        'To melt thick sea ice overhead',
      ],
      correctIndex: 2,
      explanation:
        'Downward-facing cyan photophores match the faint light filtering down from the surface, hiding the lanternfish’s dark silhouette from predators below.',
      kameContext: 'Antarctic lanternfish counter-illumination photophores.',
    },
    {
      id: 'animal-antarctic_lanternfish-q2',
      prompt: 'What is the scientific name of this silvery mesopelagic Antarctic lanternfish?',
      options: [
        'Scomber japonicus',
        'Todarodes pacificus',
        'Kiwa hirsuta',
        'Electrona antarctica',
      ],
      correctIndex: 3,
      explanation:
        'Deep Antarctic Lanternfish (*Electrona antarctica*) are silvery mesopelagic fish carrying glowing cyan belly photophores.',
      kameContext: 'Antarctic lanternfish species Electrona antarctica.',
    },
  ],
  pyrosome: [
    {
      id: 'animal-pyrosome-q1',
      prompt: 'What is a pelagic pyrosome actually made of?',
      options: [
        'A glowing tube-shaped colony of tiny animals',
        'A single giant bony fish',
        'A floating bundle of dry kelp stems',
        'A hollow shell dropped by a crab',
      ],
      correctIndex: 0,
      explanation:
        'Pyrosomes are glowing, tube-shaped colonies of tiny gelatinous animals linked together in the open ocean.',
      kameContext: 'Pyrosome colonial tube structure.',
    },
    {
      id: 'animal-pyrosome-q2',
      prompt: 'Which deep-diving hero diver is documented eating pyrosomes?',
      options: ['Emperor Penguin', 'Leatherback Sea Turtle', 'Marine Iguana', 'Cape Gannet'],
      correctIndex: 1,
      explanation:
        'Leatherback Sea Turtles feed on pelagic pyrosomes as these glowing colonies migrate vertically in the open ocean.',
      kameContext: 'Leatherback feeding on pelagic pyrosomes.',
    },
  ],
  abyssal_grenadier: [
    {
      id: 'animal-abyssal_grenadier-q1',
      prompt: 'Where do these slow-cruising deep-sea fishes live along the seafloor?',
      options: [
        'Inside sunny surface surf zones',
        'Along shallow freshwater riverbeds',
        'Along the continental slope in midnight and abyssal waters',
        'On exposed polar ice shelves',
      ],
      correctIndex: 2,
      explanation:
        'Slow-cruising deep-sea fishes patrol the continental slope in the midnight and abyssal zones.',
      kameContext: 'Continental slope deep-sea fish habitat.',
    },
    {
      id: 'animal-abyssal_grenadier-q2',
      prompt: 'Which Hero Diver’s squid-rich diet do these deep-sea fish supplement?',
      options: ['Emperor Penguin', 'Bluefin Tuna', 'Leatherback Sea Turtle', 'Cuvier’s Beaked Whale'],
      correctIndex: 3,
      explanation:
        'Deep-sea fishes supplement a Cuvier’s Beaked Whale’s squid-rich diet during deep foraging dives along the continental slope.',
      kameContext: 'Deep-sea fishes supplementing Cuvier’s Beaked Whale diet.',
    },
  ],
  chub_mackerel: [
    {
      id: 'animal-chub_mackerel-q1',
      prompt: 'What is the scientific name of Chub Mackerel?',
      options: [
        'Scomber japonicus',
        'Electrona antarctica',
        'Todarodes pacificus',
        'Macropinna microstoma',
      ],
      correctIndex: 0,
      explanation:
        'Chub Mackerel (*Scomber japonicus*) are fast-swimming schooling fish along the Kuroshio thermocline.',
      kameContext: 'Chub Mackerel scientific name Scomber japonicus.',
    },
    {
      id: 'animal-chub_mackerel-q2',
      prompt: 'Which ocean layer edge do Chub Mackerel patrol?',
      options: [
        'Abyssal hydrothermal vents',
        'The Kuroshio thermocline from epipelagic to upper mesopelagic waters',
        'Antarctic brine pool shorelines',
        'Shallow tropical coral flats',
      ],
      correctIndex: 1,
      explanation:
        'Fast-swimming Chub Mackerel patrol the Kuroshio thermocline edge from epipelagic to upper mesopelagic waters, where Bluefin Tuna hunt them.',
      kameContext: 'Chub Mackerel Kuroshio thermocline edge.',
    },
  ],
  japanese_flying_squid: [
    {
      id: 'animal-japanese_flying_squid-q1',
      prompt: 'To what cool twilight depth range does Japanese Flying Squid descend by day?',
      options: ['5–15 m', '20–40 m', '300–750 m', '3,500–4,000 m'],
      correctIndex: 2,
      explanation:
        'By day, Japanese Flying Squid (*Todarodes pacificus*) descend below the Kuroshio thermocline into cool 300–750 m twilight waters.',
      kameContext: 'Japanese Flying Squid daytime depth (300–750 m).',
    },
    {
      id: 'animal-japanese_flying_squid-q2',
      prompt: 'What is the scientific name of the Japanese Flying Squid?',
      options: [
        'Electrona antarctica',
        'Scomber japonicus',
        'Architeuthis dux',
        'Todarodes pacificus',
      ],
      correctIndex: 3,
      explanation:
        'The Japanese Flying Squid (*Todarodes pacificus*) is a key Kuroshio prey species hunted by deep-diving Pacific Bluefin Tuna.',
      kameContext: 'Japanese Flying Squid species Todarodes pacificus.',
    },
  ],
  starry_skate: [
    {
      id: 'animal-starry_skate-q1',
      prompt: 'Which group of ocean animals is the Antarctic Starry Skate closely related to?',
      options: ['Sharks and rays', 'Sea turtles and iguanas', 'Penguins and gannets', 'Octopuses and squids'],
      correctIndex: 0,
      explanation:
        'The Antarctic Starry Skate is a wide, wing-shaped cousin of sharks and rays.',
      kameContext: 'Starry Skate cartilaginous relative of sharks and rays.',
    },
    {
      id: 'animal-starry_skate-q2',
      prompt: 'How does the Antarctic Starry Skate move through its habitat?',
      options: [
        'It leaps above sea ice in groups',
        'It glides silently just above the cold Antarctic seafloor',
        'It jet-propels backward using ink clouds',
        'It swims only inside sunlit surface kelp',
      ],
      correctIndex: 1,
      explanation:
        'Its broad wing-shaped fins let it glide silently just above the cold Antarctic seafloor.',
      kameContext: 'Starry Skate silent gliding above cold Antarctic seafloor.',
    },
  ],
  grenadier: [
    {
      id: 'animal-grenadier-q1',
      prompt: 'What nickname do Whiptail Grenadiers share because of their long tapering tails?',
      options: ['Glass eels', 'Ribbon fins', 'Rattails', 'Ice whips'],
      correctIndex: 2,
      explanation:
        'Whiptail Grenadiers are also called “rattails” for their long tapering tails.',
      kameContext: 'Whiptail Grenadier nickname rattails.',
    },
    {
      id: 'animal-grenadier-q2',
      prompt: 'How do Whiptail Grenadiers travel through the Twilight Zone?',
      options: [
        'Burrowed solo under coral sand',
        'Riding floating icebergs at the surface',
        'Attached permanently to whale bones',
        'In shimmering big-eyed groups along the Twilight Zone',
      ],
      correctIndex: 3,
      explanation:
        'Big-eyed Whiptail Grenadiers swim in shimmering groups along the Twilight Zone.',
      kameContext: 'Whiptail Grenadier shimmering shoals in Twilight Zone.',
    },
  ],
  deep_octopus: [
    {
      id: 'animal-deep_octopus-q1',
      prompt: 'What color is the Antarctic Deep-Sea Octopus’s copper-based blood?',
      options: ['Blue', 'Bright yellow', 'Emerald green', 'Pure white'],
      correctIndex: 0,
      explanation:
        'Its copper-based blood is blue and works efficiently in freezing, oxygen-poor deep Antarctic water.',
      kameContext: 'Antarctic Deep-Sea Octopus blue copper-based blood.',
    },
    {
      id: 'animal-deep_octopus-q2',
      prompt: 'Why is copper-based blood especially useful for this seafloor octopus?',
      options: [
        'It turns the octopus invisible in sunlight',
        'It carries oxygen effectively in freezing, oxygen-poor deep water',
        'It helps the octopus float to the surface',
        'It freezes into protective ice armor',
      ],
      correctIndex: 1,
      explanation:
        'Hemocyanin (copper-based blood) binds oxygen reliably in freezing, low-oxygen deep water where red hemoglobin struggles.',
      kameContext: 'Antarctic Deep-Sea Octopus cold-water blood adaptation.',
    },
  ],
  icefish: [
    {
      id: 'animal-icefish-q1',
      prompt: 'What makes the Antarctic Crocodile Icefish unique among all vertebrates on Earth?',
      options: [
        'It breathes air through feathers',
        'It has glowing green bones',
        'It has completely clear, colorless blood with no red blood cells',
        'It sleeps standing upright on icebergs',
      ],
      correctIndex: 2,
      explanation:
        'The Antarctic Crocodile Icefish is the only vertebrate on Earth with completely clear, colorless blood.',
      kameContext: 'Antarctic Crocodile Icefish clear colorless blood.',
    },
    {
      id: 'animal-icefish-q2',
      prompt: 'Why can the Crocodile Icefish survive without red blood cells?',
      options: [
        'It gets oxygen from volcanic ash clouds',
        'It stores air bubbles inside its tail fin',
        'It swims only in boiling surface pools',
        'Cold Antarctic water holds so much dissolved oxygen',
      ],
      correctIndex: 3,
      explanation:
        'Frigid Antarctic seawater holds far more dissolved oxygen than warm water, allowing icefish to survive without red blood cells.',
      kameContext: 'Antarctic cold water dissolved oxygen for icefish.',
    },
  ],
  bottlenose_whale: [
    {
      id: 'animal-bottlenose_whale-q1',
      prompt: 'How deep can a Southern Bottlenose Whale dive to hunt deep-sea squids?',
      options: ['Over 1,400 meters deep', 'At most 50 meters', 'About 150 meters', 'Under 10 meters'],
      correctIndex: 0,
      explanation:
        'Southern Bottlenose Whales are sleek Antarctic beaked whales that dive over 1,400 m deep to hunt deep-sea squids.',
      kameContext: 'Southern Bottlenose Whale > 1,400 m dive depth.',
    },
    {
      id: 'animal-bottlenose_whale-q2',
      prompt: 'Roughly how long can a Southern Bottlenose Whale stay underwater on a deep hunt?',
      options: ['Up to 3 minutes', 'Up to an hour', 'Exactly 12 hours', 'Less than 30 seconds'],
      correctIndex: 1,
      explanation:
        'A Southern Bottlenose Whale can hold its breath for up to an hour while hunting deep-sea squids.',
      kameContext: 'Southern Bottlenose Whale up to 1 hour dive duration.',
    },
  ],
  biolum_jelly: [
    {
      id: 'animal-biolum_jelly-q1',
      prompt: 'What happens when a Crown Bioluminescent Jelly is bumped in the dark?',
      options: [
        'It turns into solid ice',
        'It leaps out of the ocean',
        'It sets off a flashing neon purple and cyan “burglar alarm” ring',
        'It plays a loud whale song',
      ],
      correctIndex: 2,
      explanation:
        'When disturbed in the dark, the Crown Jelly triggers a dazzling “burglar alarm” ring of flashing neon purple and cyan light.',
      kameContext: 'Crown Jelly burglar alarm bioluminescent ring.',
    },
    {
      id: 'animal-biolum_jelly-q2',
      prompt: 'Which colors light up the Crown Jelly’s flashing defense ring?',
      options: [
        'Brown and gray',
        'Red and orange only',
        'Silver and matte black',
        'Neon purple and cyan',
      ],
      correctIndex: 3,
      explanation:
        'Its bioluminescent alarm ring flashes neon purple and cyan to startle attackers in the deep sea.',
      kameContext: 'Crown Jelly neon purple and cyan flash colors.',
    },
  ],
  sea_spider: [
    {
      id: 'animal-sea_spider-q1',
      prompt: 'What scientific phenomenon explains the Giant Antarctic Sea Spider’s huge size?',
      options: ['Polar gigantism', 'Coral bleaching', 'Brine buoyancy', 'Sun-powered warming'],
      correctIndex: 0,
      explanation:
        'The Giant Antarctic Sea Spider is a classic example of “polar gigantism” on the cold Antarctic seafloor.',
      kameContext: 'Giant Antarctic Sea Spider polar gigantism.',
    },
    {
      id: 'animal-sea_spider-q2',
      prompt: 'Roughly how wide can a Giant Antarctic Sea Spider grow in cold oxygen-rich water?',
      options: ['The size of a grain of sand', 'As wide as a dinner plate', 'Wider than a school bus', 'Smaller than a krill eye'],
      correctIndex: 1,
      explanation:
        'Cold, oxygen-rich Antarctic water allows deep seafloor sea spiders to grow as wide as a dinner plate.',
      kameContext: 'Giant Antarctic Sea Spider dinner-plate leg span.',
    },
  ],
};

export const DIVER_TARGET_STICKER_META: Record<string, SpeciesStickerMeta> = {
  whale: {
    key: 'whale',
    name: 'Sperm Whale',
    emoji: '🐋',
    zoneLabel: 'Midnight & Bathyal • 0–2,250 m',
    relatedExperiences: [{ id: 'whale', label: 'Sperm Whale Dive' }],
  },
  weddell: {
    key: 'weddell',
    name: 'Weddell Seal',
    emoji: '🦭',
    zoneLabel: 'Antarctic Fast Ice • 0–600 m',
    relatedExperiences: [{ id: 'weddell', label: 'Weddell Seal Dive' }],
  },
  narwhal: {
    key: 'narwhal',
    name: 'Arctic Narwhal',
    emoji: '🦄',
    zoneLabel: 'Arctic Pack Ice • 0–1,800 m',
    relatedExperiences: [{ id: 'narwhal', label: 'Arctic Narwhal Dive' }],
  },
  leatherback: {
    key: 'leatherback',
    name: 'Leatherback Sea Turtle',
    emoji: '🐢',
    zoneLabel: 'Open Ocean • 0–1,200 m',
    relatedExperiences: [{ id: 'leatherback', label: 'Leatherback Dive' }],
  },
  beaked_whale: {
    key: 'beaked_whale',
    name: 'Cuvier’s Beaked Whale',
    emoji: '🐳',
    zoneLabel: 'Continental Slope • 0–2,992 m',
    relatedExperiences: [{ id: 'beaked_whale', label: 'Beaked Whale Dive' }],
  },
  bluefin_tuna: {
    key: 'bluefin_tuna',
    name: 'Pacific Bluefin Tuna',
    emoji: '🐟',
    zoneLabel: 'Kuroshio Edge • 0–1,000 m',
    relatedExperiences: [{ id: 'bluefin_tuna', label: 'Bluefin Tuna Dive' }],
  },
  armhook_squid: {
    key: 'armhook_squid',
    name: 'Armhook Squid',
    emoji: '🦑',
    zoneLabel: 'Arctic & North Atlantic',
    relatedExperiences: [{ id: 'narwhal', label: 'Arctic Narwhal Dive' }],
  },
  warty_squid: {
    key: 'warty_squid',
    name: 'Antarctic Giant Warty Squid',
    emoji: '🦑',
    zoneLabel: 'Southern Ocean • >2 m',
    relatedExperiences: [{ id: 'whale', label: 'Sperm Whale Dive' }],
  },
  glass_squid: {
    key: 'glass_squid',
    name: 'Glacial Glass Squid',
    emoji: '🫧',
    zoneLabel: 'Twilight Zone',
    relatedExperiences: [{ id: 'dvm', label: 'Vertical Migration' }],
  },
  antarctic_lanternfish: {
    key: 'antarctic_lanternfish',
    name: 'Deep Antarctic Lanternfish',
    emoji: '🔦',
    zoneLabel: 'Mesopelagic Southern Ocean',
    relatedExperiences: [{ id: 'dvm', label: 'Vertical Migration' }],
  },
  pyrosome: {
    key: 'pyrosome',
    name: 'Pelagic Pyrosome',
    emoji: '✨',
    zoneLabel: 'Open Ocean Column',
    relatedExperiences: [{ id: 'leatherback', label: 'Leatherback Dive' }],
  },
  abyssal_grenadier: {
    key: 'abyssal_grenadier',
    name: 'Deep-Sea Fish',
    emoji: '🐟',
    zoneLabel: 'Midnight & Abyssal Slope',
    relatedExperiences: [{ id: 'beaked_whale', label: 'Beaked Whale Dive' }],
  },
  chub_mackerel: {
    key: 'chub_mackerel',
    name: 'Chub Mackerel',
    emoji: '🐠',
    zoneLabel: 'Kuroshio Thermocline',
    relatedExperiences: [{ id: 'bluefin_tuna', label: 'Bluefin Tuna Dive' }],
  },
  japanese_flying_squid: {
    key: 'japanese_flying_squid',
    name: 'Japanese Flying Squid',
    emoji: '🦑',
    zoneLabel: 'Kuroshio • 300–750 m',
    relatedExperiences: [{ id: 'bluefin_tuna', label: 'Bluefin Tuna Dive' }],
  },
  starry_skate: {
    key: 'starry_skate',
    name: 'Antarctic Starry Skate',
    emoji: '🪁',
    zoneLabel: 'Antarctic Seafloor',
    relatedExperiences: [{ id: 'weddell', label: 'Weddell Seal Dive' }],
  },
  grenadier: {
    key: 'grenadier',
    name: 'Whiptail Grenadier Shoal',
    emoji: '🐠',
    zoneLabel: 'Twilight Zone',
    relatedExperiences: [{ id: 'whale', label: 'Sperm Whale Dive' }],
  },
  deep_octopus: {
    key: 'deep_octopus',
    name: 'Antarctic Deep-Sea Octopus',
    emoji: '🐙',
    zoneLabel: 'Cold Antarctic Seafloor',
    relatedExperiences: [{ id: 'octopus_long_watch', label: 'Giant Pacific Octopus' }],
  },
  icefish: {
    key: 'icefish',
    name: 'Antarctic Crocodile Icefish',
    emoji: '🧊',
    zoneLabel: 'Antarctic Shelf Water',
    relatedExperiences: [{ id: 'brinicle', label: 'Antarctic Brinicle' }],
  },
  bottlenose_whale: {
    key: 'bottlenose_whale',
    name: 'Southern Bottlenose Whale',
    emoji: '🐬',
    zoneLabel: 'Southern Ocean • >1,400 m',
    relatedExperiences: [{ id: 'beaked_whale', label: 'Beaked Whale Dive' }],
  },
  biolum_jelly: {
    key: 'biolum_jelly',
    name: 'Crown Bioluminescent Jelly',
    emoji: '🪼',
    zoneLabel: 'Deep Sea Twilight/Midnight',
    relatedExperiences: [{ id: 'dvm', label: 'Vertical Migration' }],
  },
  sea_spider: {
    key: 'sea_spider',
    name: 'Giant Antarctic Sea Spider',
    emoji: '🕷️',
    zoneLabel: 'Cold Antarctic Seafloor',
    relatedExperiences: [{ id: 'brinicle', label: 'Antarctic Brinicle' }],
  },
};
