import type { ExperienceId } from '../passportStore.js';
import type { QuizQuestion, SpeciesStickerMeta } from './types.js';

export const SENSORY_REEF_EPISODE_QUIZZES: Partial<Record<ExperienceId, readonly QuizQuestion[]>> = {
  iguana_cold_dive: [
    {
      id: 'iguana_cold_dive-q1',
      prompt: 'What makes the Galápagos Marine Iguana unique among all lizards on Earth?',
      options: [
        'It is the only lizard on Earth that feeds in the sea',
        'It breathes underwater with gills',
        'It is warm-blooded like a whale',
        'It flies between islands',
      ],
      correctIndex: 0,
      explanation:
        'Galápagos Marine Iguanas are the world’s only marine-foraging lizards, grazing red and green algae underwater.',
      kameContext: 'Marine Iguana as Earth’s only sea-foraging lizard.',
    },
    {
      id: 'iguana_cold_dive-q2',
      prompt: 'Why is every Marine Iguana dive a race against its own thermometer?',
      options: [
        'It is cold-blooded, so the cold ~17°C Cromwell Current drains body heat until muscles slow down',
        'Its lungs boil at 10 m',
        'Lava melts its claws',
        'It freezes into a brinicle',
      ],
      correctIndex: 0,
      explanation:
        'As an ectotherm, cooling in ~17°C upwelling water slows its muscles, forcing a return to black lava to rewarm.',
      kameContext: 'Ectothermic cooling in 17°C Cromwell Current.',
    },
    {
      id: 'iguana_cold_dive-q3',
      prompt: 'How fast does a Marine Iguana warm up on black volcanic lava compared to how fast it cools in the sea?',
      options: [
        'It warms up about twice as fast as it cooled',
        'It warms up 10× slower',
        'Exact same speed',
        'It never warms up on lava',
      ],
      correctIndex: 0,
      explanation:
        'By dilating skin blood vessels in tropical sun on dark heat-absorbing lava, it rewarms roughly twice as fast as it cooled.',
      kameContext: 'Marine Iguana 2× faster basking rewarming vs cooling.',
    },
    {
      id: 'iguana_cold_dive-q4',
      prompt: 'How does a Marine Iguana get rid of all the extra salt swallowed while grazing seaweed?',
      options: [
        'Special nasal salt glands concentrate salt and sneeze it out through the nose',
        'It sweats it out',
        'It stores it in its tail',
        'It never swallows salt',
      ],
      correctIndex: 0,
      explanation:
        'Cranial salt glands filter excess sodium/chloride from the blood and expel salty mist in sharp sneezes.',
      kameContext: 'Marine Iguana nasal salt glands and salt sneezing.',
    },
    {
      id: 'iguana_cold_dive-q5',
      prompt: 'What keeps a Marine Iguana anchored to wave-pounded rocks while grazing underwater?',
      options: [
        'Long, sharp, curved claws that hook tightly into volcanic rock',
        'Suction cups on its belly',
        'A heavy shell',
        'Baleen plates',
      ],
      correctIndex: 0,
      explanation:
        'Powerful, razor-sharp claws lock onto basalt ledges against crashing Pacific swells.',
      kameContext: 'Marine Iguana rock-gripping claws.',
    },
    {
      id: 'iguana_cold_dive-q6',
      prompt: 'Why is the largest Marine Iguana population found on western Fernandina (Punta Espinoza)?',
      options: [
        'Cold, nutrient-rich Cromwell Current upwelling fuels lush red and green algae beds',
        'Warm coral reefs grow there',
        'It has freshwater lakes',
        'Snow keeps them cool',
      ],
      correctIndex: 0,
      explanation:
        'Nutrient upwelling feeds dense intertidal and subtidal seaweed pastures right beside black lava.',
      kameContext: 'Cromwell Current upwelling at Punta Espinoza, Fernandina.',
    },
    {
      id: 'iguana_cold_dive-q7',
      prompt: 'What happens to a Marine Iguana’s heart rate during a cold-water dive?',
      options: [
        'It slows down (bradycardia) and skin vessels constrict to slow heat loss',
        'It triples',
        'It stops completely',
        'It stays unchanged',
      ],
      correctIndex: 0,
      explanation:
        'Slowing heart rate and constricting skin blood flow reduce heat transfer to cold seawater.',
      kameContext: 'Marine Iguana diving bradycardia and vasoconstriction.',
    },
    {
      id: 'iguana_cold_dive-q8',
      prompt: 'What color are the marine algae gardens that Marine Iguanas graze underwater?',
      options: ['Red and green algae', 'Black volcanic soot', 'Blue plankton', 'White coral'],
      correctIndex: 0,
      explanation:
        'They scrape short red and green macrophytic algae off submerged lava reefs.',
      kameContext: 'Marine Iguana red and green algae diet.',
    },
    {
      id: 'iguana_cold_dive-q9',
      prompt: 'How do Marine Iguanas absorb maximum sunlight after climbing out onto the lava?',
      options: [
        'Flattening their dark bodies broadside to the sun on black basalt rock',
        'Burying under sand',
        'Swimming in circles',
        'Turning bright white',
      ],
      correctIndex: 0,
      explanation:
        'Dark skin and flattened ribs maximize solar heat absorption on sun-baked lava.',
      kameContext: 'Marine Iguana solar basking posture on black lava.',
    },
    {
      id: 'iguana_cold_dive-q10',
      prompt: 'What happens if a Marine Iguana stays in 17°C water too long?',
      options: [
        'Its cold-blooded muscles stiffen, risking being swept away or unable to climb back onto lava',
        'It turns into a fish',
        'Its core heats to 40°C',
        'Nothing',
      ],
      correctIndex: 0,
      explanation:
        'Severe chilling impairs muscle power, so iguanas time dives carefully before returning to bask.',
      kameContext: 'Thermal dive limit of cold-blooded Marine Iguanas.',
    },
  ],
  cuttlefish_hypnosis: [
    {
      id: 'cuttlefish_hypnosis-q1',
      prompt: 'How fast can a Giant Australian Cuttlefish morph its 3D skin papillae and color pattern?',
      options: ['In under a second', 'Over 10 minutes', 'Only once a year', 'Over 1 hour'],
      correctIndex: 0,
      explanation:
        'Neurons wire directly from the brain to millions of pigment chromatophores and muscular 3D skin papillae for instant camouflage.',
      kameContext: 'Cuttlefish sub-second 3D skin morphing.',
    },
    {
      id: 'cuttlefish_hypnosis-q2',
      prompt: 'What is the "Passing Cloud" display a cuttlefish sweeps across its skin?',
      options: [
        '2.5 Hz moving dark-and-light strobe waves that mesmerize or freeze prey crabs',
        'A weather forecast',
        'A mud ring',
        'Glowing red bioluminescence',
      ],
      correctIndex: 0,
      explanation:
        'Hypnotic 2.5 Hz passing-cloud bands distract and freeze crabs while the cuttlefish creeps into strike range.',
      kameContext: 'Cuttlefish 2.5 Hz Passing Cloud hypnotic display.',
    },
    {
      id: 'cuttlefish_hypnosis-q3',
      prompt: 'How fast do a Giant Australian Cuttlefish’s twin feeding tentacles shoot out?',
      options: ['~20–25 milliseconds', '2 seconds', '10 seconds', '5 minutes'],
      correctIndex: 0,
      explanation:
        'Twin ballistic tentacles harpoon prey in ~20–25 milliseconds—faster than a crab can react.',
      kameContext: 'Cuttlefish 20-25 ms ballistic tentacle strike.',
    },
    {
      id: 'cuttlefish_hypnosis-q4',
      prompt: 'Can Cuttlefish see color—or what light superpower do they use instead?',
      options: [
        'They are color-blind (1 photoreceptor type) but see polarized light with W-shaped pupils',
        'They have 16 color cones',
        'They are completely blind',
        'They see X-rays',
      ],
      correctIndex: 0,
      explanation:
        'Despite being color-blind, cuttlefish detect light polarization angles and match backgrounds via chromatic/edge cues.',
      kameContext: 'Cuttlefish polarized-light vision and color-blindness.',
    },
    {
      id: 'cuttlefish_hypnosis-q5',
      prompt: 'How many hearts and what color blood does a Giant Australian Cuttlefish have?',
      options: [
        '3 beating hearts and blue copper-based (hemocyanin) blood',
        '1 heart and red blood',
        '5 hearts and green blood',
        'No heart',
      ],
      correctIndex: 0,
      explanation:
        'Two branchial hearts pump blood through gills and one systemic heart pumps blue hemocyanin blood to the body.',
      kameContext: 'Cuttlefish 3 hearts and blue copper hemocyanin blood.',
    },
    {
      id: 'cuttlefish_hypnosis-q6',
      prompt: 'What internal structure lets a Cuttlefish hover effortlessly at any reef depth?',
      options: [
        'The porous, gas-filled cuttlebone inside its mantle',
        'A swim bladder like a tuna',
        'Giant oily liver',
        'Air-filled feathers',
      ],
      correctIndex: 0,
      explanation:
        'By adjusting fluid and gas inside microscopic chambers of its chalky cuttlebone, it tunes neutral buoyancy.',
      kameContext: 'Cuttlebone buoyancy control.',
    },
    {
      id: 'cuttlefish_hypnosis-q7',
      prompt: 'What is an ink "pseudomorph" decoy?',
      options: [
        'A mucus-bound blob of dark ink shaped roughly like the cuttlefish to fool predators as it jets away',
        'A baby cuttlefish',
        'A rock',
        'A glowing worm',
      ],
      correctIndex: 0,
      explanation:
        'Mixing ink with mucus creates a decoy cloud that hangs in the water while the cuttlefish vanishes.',
      kameContext: 'Cuttlefish ink pseudomorph decoy.',
    },
    {
      id: 'cuttlefish_hypnosis-q8',
      prompt: 'Where do up to 100,000+ Giant Australian Cuttlefish gather every austral winter (May–August)?',
      options: [
        'Along an 8 km limestone kelp reef in Upper Spencer Gulf, South Australia',
        'In Antarctica',
        'In Florida Bay',
        'In Monterey Canyon',
      ],
      correctIndex: 0,
      explanation:
        'Upper Spencer Gulf hosts the only mass Giant Australian Cuttlefish spawning aggregation on Earth.',
      kameContext: 'Upper Spencer Gulf mass cuttlefish aggregation.',
    },
    {
      id: 'cuttlefish_hypnosis-q9',
      prompt: 'How big can a Giant Australian Cuttlefish (Sepia apama) grow?',
      options: ['Up to ~1 meter long (world’s largest cuttlefish)', '5 cm', '10 m', '2 mm'],
      correctIndex: 0,
      explanation:
        'Sepia apama is the largest cuttlefish species on Earth, reaching up to ~1 meter in length.',
      kameContext: 'Giant Australian Cuttlefish ~1 m size.',
    },
    {
      id: 'cuttlefish_hypnosis-q10',
      prompt: 'Why is the Cuttlefish’s skin called a "living billboard"?',
      options: [
        'Millions of pigment sacs, iridescent reflector cells, and 3D papillae flash rapid patterns and strobes',
        'It grows neon signs',
        'It reflects boat lights only',
        'It sheds its skin every minute',
      ],
      correctIndex: 0,
      explanation:
        'Stacked chromatophores, iridophores, and leucophores turn its entire body into a high-speed visual display.',
      kameContext: 'Cuttlefish chromatophore/iridophore skin display.',
    },
  ],
  mantis_shrimp_strike: [
    {
      id: 'mantis_shrimp_strike-q1',
      prompt: 'How fast does a Peacock Mantis Shrimp fire its club?',
      options: ['2 m/s', '23 m/s with ~10,400 g acceleration (~1,500 N impact)', '0.5 m/s', '100 m/s'],
      correctIndex: 1,
      explanation:
        'Launched by an elastic meral saddle spring, the dactyl club accelerates at ~10,400 g to ~23 m/s!',
      kameContext: 'Peacock Mantis Shrimp 23 m/s (10,400 g, 1,500 N) strike.',
    },
    {
      id: 'mantis_shrimp_strike-q2',
      prompt: 'What happens ~0.5 milliseconds after the direct punch hits a snail shell?',
      options: [
        'A cavitation bubble collapses with a ~4,700°C sonoluminescence flash and second shockwave',
        'The shrimp falls asleep',
        'Water freezes',
        'Nothing',
      ],
      correctIndex: 0,
      explanation:
        'Low pressure behind the fast club creates a cavitation bubble whose violent collapse emits a tiny flash of light and a second hit.',
      kameContext: 'Mantis shrimp 0.5 ms cavitation collapse and sonoluminescence.',
    },
    {
      id: 'mantis_shrimp_strike-q3',
      prompt: 'How does the Mantis Shrimp store so much elastic energy in a 15 cm body?',
      options: [
        'By compressing a Pringle-shaped meral saddle spring behind a rigid sclerite latch',
        'With a rubber band',
        'With electric batteries',
        'With compressed air',
      ],
      correctIndex: 0,
      explanation:
        'A saddle-shaped exoskeleton spring stores muscle work slowly, then releases it explosively when the latch slips.',
      kameContext: 'Mantis shrimp meral saddle spring and sclerite latch.',
    },
    {
      id: 'mantis_shrimp_strike-q4',
      prompt: 'Why doesn’t the Mantis Shrimp’s own dactyl club shatter when hitting 1,500 N?',
      options: [
        'A spiral "Bouligand" mineral-fiber architecture stops cracks from spreading',
        'It is made of soft jelly',
        'It grows a new club after every punch',
        'It punches softly',
      ],
      correctIndex: 0,
      explanation:
        'Helicoidal (Bouligand) chitin-hydroxyapatite layers deflect micro-cracks sideways so the club survives thousands of strikes.',
      kameContext: 'Mantis shrimp Bouligand-armored dactyl club.',
    },
    {
      id: 'mantis_shrimp_strike-q5',
      prompt: 'How many photoreceptor color/polarization channels are in a Peacock Mantis Shrimp’s eyes?',
      options: ['3 channels like humans', '16 channels (including UV and polarized light)', '1 channel', '2 channels'],
      correctIndex: 1,
      explanation:
        'Each compound eye has 16 specialized receptor types plus trinocular depth perception in every eye.',
      kameContext: 'Mantis shrimp 16-channel trinocular eyes.',
    },
    {
      id: 'mantis_shrimp_strike-q6',
      prompt: 'What does "trinocular vision" mean for a single Mantis Shrimp eye?',
      options: [
        'Three separate regions of ONE eye focus on the same target to judge distance independently',
        'It has three eyes',
        'It only sees in black and white',
        'It sees backward only',
      ],
      correctIndex: 0,
      explanation:
        'Upper, middle, and lower eye bands converge on prey so each stalked eye measures exact strike range on its own.',
      kameContext: 'Mantis shrimp single-eye trinocular depth perception.',
    },
    {
      id: 'mantis_shrimp_strike-q7',
      prompt: 'What color blood pumps through a Peacock Mantis Shrimp’s dorsal heart?',
      options: ['Blue copper-based hemocyanin blood', 'Red blood', 'Clear water', 'Yellow oil'],
      correctIndex: 0,
      explanation:
        'Like many crustaceans and cephalopods, mantis shrimp use copper-based hemocyanin.',
      kameContext: 'Mantis shrimp blue hemocyanin blood.',
    },
    {
      id: 'mantis_shrimp_strike-q8',
      prompt: 'What prey is the Peacock Mantis Shrimp smashing in this Coral Sea episode?',
      options: ['Thick-shelled reef turban snails', 'Blue whales', 'Kelp', 'Sardines'],
      correctIndex: 0,
      explanation:
        'Its double-whammy punch and cavitation shockwave crack open armored reef snails.',
      kameContext: 'Mantis shrimp cracking reef turban snails.',
    },
    {
      id: 'mantis_shrimp_strike-q9',
      prompt: 'How big is an adult Peacock Mantis Shrimp (Odontodactylus scyllarus)?',
      options: ['~15 cm long', '~2 m long', '~1 cm long', '~5 m long'],
      correctIndex: 0,
      explanation:
        'Only ~15 cm long, it packs one of the fastest biological accelerations in the animal kingdom.',
      kameContext: 'Peacock Mantis Shrimp ~15 cm body size.',
    },
    {
      id: 'mantis_shrimp_strike-q10',
      prompt: 'Why is the Mantis Shrimp’s strike compared to a crossbow?',
      options: [
        'Muscle slowly loads an elastic spring behind a latch, then releases all energy in milliseconds',
        'It shoots wooden arrows',
        'It uses gunpowder',
        'It pulls prey backward',
      ],
      correctIndex: 0,
      explanation:
        'Power amplification via spring-and-latch lets it beat normal muscle contraction speed by orders of magnitude.',
      kameContext: 'Crossbow spring-and-latch power amplification.',
    },
  ],
  manta_ricochet: [
    {
      id: 'manta_ricochet-q1',
      prompt: 'How do Reef Manta Rays filter microscopic plankton without clogging their gill plates?',
      options: [
        'Zero-clog ricochet filtration: solid particles bounce off angled gill lobes down the throat while water slips between them',
        'They swallow sand to scrub them',
        'They shed their gills daily',
        'They use keratin baleen',
      ],
      correctIndex: 0,
      explanation:
        'Tiny eddies and angled filter lobes make plankton ricochet like pinballs toward the esophagus while water exits cleanly.',
      kameContext: 'Manta Ray zero-clog ricochet filtration.',
    },
    {
      id: 'manta_ricochet-q2',
      prompt: 'Why do dozens of Reef Manta Rays gather in Hanifaru Bay, Maldives?',
      options: [
        'Lunar spring tides and monsoon currents funnel dense zooplankton blooms into a dead-end coral cul-de-sac',
        'To lay eggs on beaches',
        'To hunt sharks',
        'To escape cold brine',
      ],
      correctIndex: 0,
      explanation:
        'Hanifaru Bay’s cul-de-sac traps rich plankton rivers, triggering synchronized barrel-rolls and feeding cyclones.',
      kameContext: 'Hanifaru Bay lunar spring-tide plankton trap.',
    },
    {
      id: 'manta_ricochet-q3',
      prompt: 'What are the two horn-like flaps a Reef Manta unrolls in front of its mouth?',
      options: [
        'Cephalic lobes that funnel plankton-rich water into the mouth',
        'Tusks',
        'Venomous stingers',
        'Ears',
      ],
      correctIndex: 0,
      explanation:
        'Cephalic lobes curl up into streamlined tubes when cruising and unfurl into wide scoops when feeding.',
      kameContext: 'Manta Ray cephalic lobes.',
    },
    {
      id: 'manta_ricochet-q4',
      prompt: 'Why do Reef Mantas perform 360° barrel-roll somersaults inside a plankton patch?',
      options: [
        'To loop repeatedly through the densest heart of the plankton cloud',
        'To dry their wings',
        'To stun fish with cavitation',
        'To breathe air',
      ],
      correctIndex: 0,
      explanation:
        'Tight backward somersaults keep the manta’s open mouth inside the thickest plankton ribbon.',
      kameContext: 'Manta Ray 360-degree barrel-roll feeding.',
    },
    {
      id: 'manta_ricochet-q5',
      prompt: 'What is a Manta Ray’s skeleton made of?',
      options: ['Flexible cartilage (with cartilaginous wing radials)', 'Solid heavy bone', 'Chitin', 'Cuttlebone'],
      correctIndex: 0,
      explanation:
        'As elasmobranchs (relatives of sharks), mantas have lightweight cartilaginous skeletons supporting sweeping pectoral wings.',
      kameContext: 'Manta Ray cartilaginous wing radials.',
    },
    {
      id: 'manta_ricochet-q6',
      prompt: 'How many gill arches sit inside a Reef Manta Ray’s throat?',
      options: ['5 gill arches', '1 gill arch', '20 gill arches', 'None'],
      correctIndex: 0,
      explanation:
        'Five paired gill arches carry the specialized angled filter lobes.',
      kameContext: 'Manta Ray 5 gill arches.',
    },
    {
      id: 'manta_ricochet-q7',
      prompt: 'What is "cyclone feeding" in Hanifaru Bay?',
      options: [
        'Dozens of mantas spiraling head-to-tail in a giant vortex to concentrate plankton',
        'A tropical hurricane',
        'A mud ring',
        'A bubble net',
      ],
      correctIndex: 0,
      explanation:
        'When plankton density peaks, up to scores of mantas swim in a synchronized feeding spiral.',
      kameContext: 'Manta Ray synchronized feeding cyclone.',
    },
    {
      id: 'manta_ricochet-q8',
      prompt: 'How does ricochet filtration differ from a simple sieve or coffee filter?',
      options: [
        'Particles bounce off the filter surface into the throat instead of getting stuck in the pores',
        'It blocks all water completely',
        'It uses sticky mucus',
        'It burns plankton',
      ],
      correctIndex: 0,
      explanation:
        'Cross-flow ricochet keeps the filter self-cleaning even at high swim speeds.',
      kameContext: 'Self-cleaning cross-flow ricochet mechanics.',
    },
    {
      id: 'manta_ricochet-q9',
      prompt: 'Can Reef Manta Rays stop swimming and still breathe easily?',
      options: [
        'Like many pelagic rays/sharks, they rely heavily on forward swimming ram-flow over gills',
        'They breathe air through blowholes',
        'They have lungs',
        'They never need oxygen',
      ],
      correctIndex: 0,
      explanation:
        'Continuous graceful gliding keeps oxygenated water flowing across their 5 gill arches.',
      kameContext: 'Manta Ray gill respiration.',
    },
    {
      id: 'manta_ricochet-q10',
      prompt: 'What triggers the biggest Reef Manta gatherings in Hanifaru Bay?',
      options: [
        'Southwest monsoon currents combined with lunar spring tides',
        'Antarctic winter freezes',
        'Volcanic eruptions',
        'Full-moon coral spawning only',
      ],
      correctIndex: 0,
      explanation:
        'Strong spring-tide currents pack zooplankton against the bay’s coral rim.',
      kameContext: 'Monsoon and lunar spring-tide trigger at Hanifaru Bay.',
    },
  ],
  electric_ray_battery: [
    {
      id: 'electric_ray_battery-q1',
      prompt: 'How strong is the bioelectric shock delivered by a Marbled Electric Ray (Torpedo marmorata)?',
      options: ['5 volts', 'Up to ~200 volts at 200 pulses per second', '1,000,000 volts', '0.5 volts'],
      correctIndex: 1,
      explanation:
        'Firing 500 stacked electrocyte columns in series generates a ~200-volt seawater dipole that stuns red mullet.',
      kameContext: 'Marbled Electric Ray 200-volt, 200 Hz shock.',
    },
    {
      id: 'electric_ray_battery-q2',
      prompt: 'How are the ray’s ~500 electrocyte columns wired to reach 200 volts?',
      options: [
        'In series—like stacking hundreds of tiny biological batteries end-to-end',
        'In one single giant cell',
        'With copper wires',
        'Through its tail tip only',
      ],
      correctIndex: 0,
      explanation:
        'Stacking electrocytes in series adds their tiny voltages together into a high-voltage stun pulse.',
      kameContext: 'Series-stacked electrocyte columns in Electric Ray.',
    },
    {
      id: 'electric_ray_battery-q3',
      prompt: 'How does a buried Marbled Electric Ray detect a red mullet’s 15-microvolt heartbeat?',
      options: [
        'Through gel-filled Ampullae of Lorenzini electro-receptors around its snout',
        'With echolocation clicks',
        'With ears on its wings',
        'By smelling smoke',
      ],
      correctIndex: 0,
      explanation:
        'Snout pores sense faint ~15 µV bioelectric fields from a fish’s gill muscles and heartbeat even under sand.',
      kameContext: 'Electric Ray 15-microvolt Ampullae of Lorenzini detection.',
    },
    {
      id: 'electric_ray_battery-q4',
      prompt: 'How does the Electric Ray breathe while buried flush beneath Mediterranean sand?',
      options: [
        'Twin dorsal spiracles (one-way valves behind its eyes) draw clean overlying water down across its gills',
        'It holds its breath for 5 hours',
        'It breathes through its tail',
        'It surfaces every 10 seconds',
      ],
      correctIndex: 0,
      explanation:
        'Dorsal spiracles act like sand-snorkels so the ray avoids sucking gritty sand into its mouth.',
      kameContext: 'Electric Ray dorsal sand-snorkel spiracles.',
    },
    {
      id: 'electric_ray_battery-q5',
      prompt: 'Why doesn’t a 200-volt discharge fry the Electric Ray’s own brain?',
      options: [
        'Thick fatty connective tissue insulates the brain and nerves around the electric organs',
        'Its brain has no electricity',
        'It turns off its brain',
        'It jumps out of the water first',
      ],
      correctIndex: 0,
      explanation:
        'Fatty insulation shields the central nervous system while current loops through conductive seawater from ventral (−) to dorsal (+).',
      kameContext: 'Electric Ray brain fatty insulation and seawater dipole.',
    },
    {
      id: 'electric_ray_battery-q6',
      prompt: 'Why does the Electric Ray’s 200 V shock work so well in the Mediterranean Sea?',
      options: [
        'Salty seawater conducts electricity, completing the 3D dipole loop around the prey',
        'Freshwater conducts better',
        'Sand turns into metal',
        'The ray touches the fish with a wire',
      ],
      correctIndex: 0,
      explanation:
        'Conductive seawater carries the ventral-to-dorsal current field straight through nearby prey.',
      kameContext: 'Conductive seawater dipole in Electric Ray ambush.',
    },
    {
      id: 'electric_ray_battery-q7',
      prompt: 'What triggers all 500 electrocyte columns to fire at the exact same millisecond?',
      options: [
        'Synchronous command wiring from the brain’s electric lobe',
        'Random muscle twitches',
        'Sunlight',
        'Tidal waves',
      ],
      correctIndex: 0,
      explanation:
        'Equalized nerve delays from the electric lobe fire every column in lockstep.',
      kameContext: 'Synchronous electric lobe firing.',
    },
    {
      id: 'electric_ray_battery-q8',
      prompt: 'What prey does the Marbled Electric Ray ambush in Sicilian sand flats?',
      options: ['Red mullet', 'Colossal squid', 'Emperor penguins', 'Yeti crabs'],
      correctIndex: 0,
      explanation:
        'Camouflaged under golden sand beside volcanic basalt boulders, it ambushes passing red mullet.',
      kameContext: 'Marbled Electric Ray red mullet ambush.',
    },
    {
      id: 'electric_ray_battery-q9',
      prompt: 'Where are the paired electric organs located in a Torpedo ray?',
      options: [
        'In the broad disc-shaped pectoral wings on either side of the head',
        'In the tip of the tail',
        'In the eyeballs',
        'In the stomach',
      ],
      correctIndex: 0,
      explanation:
        'Modified muscle tissue in the wide pectoral disc forms the twin kidney-shaped electric batteries.',
      kameContext: 'Paired pectoral electric organs.',
    },
    {
      id: 'electric_ray_battery-q10',
      prompt: 'What must the Electric Ray do after delivering a 200 V stun volley?',
      options: [
        'Swallow the stunned prey and recharge its electrocyte ion gradients',
        'Swim to Antarctica',
        'Grow new eyes',
        'Shed its skin',
      ],
      correctIndex: 0,
      explanation:
        'Ion pumps reset the electrocyte membranes so the living battery is ready for the next ambush.',
      kameContext: 'Electric Ray recharge after volley.',
    },
  ],
};

export const SENSORY_REEF_ANIMAL_QUIZZES: Record<string, readonly QuizQuestion[]> = {
  iguana_body: [
    {
      id: 'animal-iguana_body-q1',
      prompt: 'How fast does a Marine Iguana rewarm on black lava compared to cooling in 17°C water?',
      options: ['About twice as fast', '10× slower', 'Same rate', 'Never'],
      correctIndex: 0,
      explanation:
        'Vasodilation on sun-baked black lava lets it heat up roughly twice as fast as it cooled.',
      kameContext: 'Marine Iguana 2× faster basking rewarming.',
    },
    {
      id: 'animal-iguana_body-q2',
      prompt: 'Why is the Galápagos Marine Iguana’s dive time limited by water temperature?',
      options: [
        'As a cold-blooded lizard, 17°C water chills its muscles until it must return to sunbathe',
        'It has no lungs',
        'It melts',
        'It breathes through skin',
      ],
      correctIndex: 0,
      explanation:
        'Every dive is a race against its own thermometer.',
      kameContext: 'Marine Iguana ectothermic dive limit.',
    },
  ],
  iguana_claws: [
    {
      id: 'animal-iguana_claws-q1',
      prompt: 'How do Marine Iguanas stay anchored while grazing seaweed in crashing Pacific surf?',
      options: [
        'Long, curved, razor-sharp claws hook into porous volcanic rock',
        'Suction cups',
        'Magnetic scales',
        'Wrapping their tail around kelp',
      ],
      correctIndex: 0,
      explanation:
        'Strong claws grip basalt ledges tightly against strong wave surge.',
      kameContext: 'Marine Iguana rock-gripping claws.',
    },
    {
      id: 'animal-iguana_claws-q2',
      prompt: 'What else do Marine Iguanas use their sharp claws for?',
      options: [
        'Climbing steep wave-washed black lava ledges to bask',
        'Digging 100 m tunnels',
        'Catching flying birds',
        'Opening clams',
      ],
      correctIndex: 0,
      explanation:
        'Sharp claws help them haul out onto slippery intertidal lava after every chilly dive.',
      kameContext: 'Marine Iguana climbing lava ledges.',
    },
  ],
  iguana_salt_gland: [
    {
      id: 'animal-iguana_salt_gland-q1',
      prompt: 'How does a Marine Iguana remove excess sea salt from its blood?',
      options: [
        'Specialized cranial salt glands concentrate salt and sneeze it out as salty spray',
        'It cries freshwater tears only',
        'It stores salt in bones',
        'It never swallows seawater',
      ],
      correctIndex: 0,
      explanation:
        'Nasal salt glands excrete concentrated brine, which the iguana sneezes out on the rocks.',
      kameContext: 'Marine Iguana nasal salt-sneezing gland.',
    },
    {
      id: 'animal-iguana_salt_gland-q2',
      prompt: 'Why do Marine Iguanas often have white crusty salt around their noses?',
      options: [
        'Dried salt crystals left behind from sneezing out concentrated sea salt',
        'Snow',
        'Volcanic ash',
        'Dried algae',
      ],
      correctIndex: 0,
      explanation:
        'Frequent salt sneezes leave harmless white salt crusts on their snouts.',
      kameContext: 'Marine Iguana salt crust on snout.',
    },
  ],
  iguana_algae: [
    {
      id: 'animal-iguana_algae-q1',
      prompt: 'What powers the lush red and green seaweed gardens off western Fernandina?',
      options: [
        'Cold, nutrient-rich Cromwell Current upwelling',
        'Hydrothermal vents',
        'Whale falls',
        'Rainforest rivers',
      ],
      correctIndex: 0,
      explanation:
        'Deep ocean upwelling feeds rich algal pastures right along the volcanic shore.',
      kameContext: 'Cromwell Current upwelling feeding Galápagos algae.',
    },
    {
      id: 'animal-iguana_algae-q2',
      prompt: 'How does a Marine Iguana’s snout shape help it graze short reef algae?',
      options: [
        'Blunt snout and three-cusped teeth scrape algae cleanly off lava rock',
        'A 2 m sword',
        'Baleen plates',
        'A long tongue',
      ],
      correctIndex: 0,
      explanation:
        'Its flattened face lets its teeth reach right down to the rock surface.',
      kameContext: 'Marine Iguana blunt snout algae grazing.',
    },
  ],
  cuttlefish_skin: [
    {
      id: 'animal-cuttlefish_skin-q1',
      prompt: 'What 3D structures let a Cuttlefish mimic bumpy rocks or kelp in under a second?',
      options: [
        'Muscular skin papillae paired with pigment chromatophores',
        'Hard scales',
        'Feathers',
        'Sand glued to mucus',
      ],
      correctIndex: 0,
      explanation:
        'Brain-controlled papillae raise and flatten skin texture instantly.',
      kameContext: 'Cuttlefish 3D skin papillae.',
    },
    {
      id: 'animal-cuttlefish_skin-q2',
      prompt: 'At what frequency does the Cuttlefish’s hypnotic Passing Cloud strobe wave move?',
      options: ['~2.5 Hz', '200 Hz', '0.01 Hz', '1,000 Hz'],
      correctIndex: 0,
      explanation:
        '2.5 Hz dark-light waves ripple down the mantle to freeze crabs.',
      kameContext: 'Cuttlefish 2.5 Hz Passing Cloud display.',
    },
  ],
  cuttlefish_cuttlebone: [
    {
      id: 'animal-cuttlefish_cuttlebone-q1',
      prompt: 'What is the function of the porous internal cuttlebone?',
      options: [
        'Fine-tuning neutral buoyancy by adjusting gas and liquid inside microscopic chambers',
        'Chewing crabs',
        'Pumping blood',
        'Focusing sonar',
      ],
      correctIndex: 0,
      explanation:
        'The chalky aragonite cuttlebone lets cuttlefish hover effortlessly at any depth.',
      kameContext: 'Cuttlebone buoyancy organ.',
    },
    {
      id: 'animal-cuttlefish_cuttlebone-q2',
      prompt: 'How many hearts pump blood inside a Giant Australian Cuttlefish?',
      options: ['3 hearts (2 gill hearts + 1 systemic heart)', '1 heart', '6 hearts', 'None'],
      correctIndex: 0,
      explanation:
        'Three hearts circulate blue copper-based hemocyanin blood.',
      kameContext: 'Cuttlefish 3-heart circulation.',
    },
  ],
  cuttlefish_tentacles: [
    {
      id: 'animal-cuttlefish_tentacles-q1',
      prompt: 'How quickly do a Cuttlefish’s twin feeding tentacles shoot out to grab prey?',
      options: ['~20–25 milliseconds', '1 second', '5 seconds', '1 minute'],
      correctIndex: 0,
      explanation:
        'Muscular hydrostats launch the twin tentacle clubs like harpoons in ~20–25 ms.',
      kameContext: 'Cuttlefish 20-25 ms tentacle strike.',
    },
    {
      id: 'animal-cuttlefish_tentacles-q2',
      prompt: 'How many arms and tentacles does a Cuttlefish have in total?',
      options: ['8 arms + 2 longer ballistic feeding tentacles (10 limbs)', '6 arms', '12 tentacles', '4 fins'],
      correctIndex: 0,
      explanation:
        'The 2 long feeding tentacles stay tucked in pouches until the strike.',
      kameContext: 'Cuttlefish 8 arms + 2 feeding tentacles.',
    },
  ],
  cuttlefish_ink_decoy: [
    {
      id: 'animal-cuttlefish_ink_decoy-q1',
      prompt: 'What is a Cuttlefish ink "pseudomorph"?',
      options: [
        'A mucus-bound ink blob shaped like the cuttlefish that hangs as a decoy while it jets away',
        'A glowing lure',
        'A mating song',
        'A shell',
      ],
      correctIndex: 0,
      explanation:
        'Mucus holds the ink together in a body-sized decoy to fool lunging predators.',
      kameContext: 'Cuttlefish ink pseudomorph defense.',
    },
    {
      id: 'animal-cuttlefish_ink_decoy-q2',
      prompt: 'How does the Cuttlefish escape after releasing an ink decoy?',
      options: [
        'By jet-propelling water through its funnel while flashing pale/invisible camouflage',
        'By burying in 10 m of rock',
        'By flying',
        'By freezing',
      ],
      correctIndex: 0,
      explanation:
        'A rapid mantle-jet burst carries it clear while the predator strikes the ink.',
      kameContext: 'Cuttlefish funnel jet escape.',
    },
  ],
  mantis_saddle_spring: [
    {
      id: 'animal-mantis_saddle_spring-q1',
      prompt: 'What shape is the Mantis Shrimp’s elastic meral saddle spring?',
      options: ['Pringle-shaped (hyperbolic paraboloid)', 'Flat square', 'Hollow tube', 'Sphere'],
      correctIndex: 0,
      explanation:
        'Its Pringle-shaped saddle stores huge elastic energy without buckling.',
      kameContext: 'Mantis shrimp Pringle-shaped meral saddle.',
    },
    {
      id: 'animal-mantis_saddle_spring-q2',
      prompt: 'What holds the compressed meral saddle spring until the exact moment of strike?',
      options: ['A rigid sclerite latch', 'Water pressure', 'Gravity', 'A snail shell'],
      correctIndex: 0,
      explanation:
        'Releasing the latch unleashes the stored elastic energy at ~10,400 g.',
      kameContext: 'Mantis shrimp sclerite latch mechanism.',
    },
  ],
  mantis_dactyl_club: [
    {
      id: 'animal-mantis_dactyl_club-q1',
      prompt: 'What internal architecture keeps the Mantis Shrimp’s dactyl club from shattering?',
      options: [
        'Spiral Bouligand mineral-fiber layers that deflect cracks',
        'Solid glass',
        'Soft sponge',
        'Hollow air',
      ],
      correctIndex: 0,
      explanation:
        'Helicoidal Bouligand layers absorb 1,500 N impacts repeatedly.',
      kameContext: 'Mantis shrimp Bouligand club armor.',
    },
    {
      id: 'animal-mantis_dactyl_club-q2',
      prompt: 'How fast does the dactyl club travel underwater?',
      options: ['~23 m/s', '1 m/s', '100 m/s', '0.2 m/s'],
      correctIndex: 0,
      explanation:
        '~23 m/s is fast enough to trigger cavitation behind the club.',
      kameContext: 'Mantis shrimp 23 m/s club speed.',
    },
  ],
  mantis_cavitation_flash: [
    {
      id: 'animal-mantis_cavitation_flash-q1',
      prompt: 'What temperature briefly occurs inside the collapsing cavitation bubble after a Mantis Shrimp punch?',
      options: ['~4,700°C (emitting a tiny sonoluminescence flash)', '0°C', '26°C', '100°C'],
      correctIndex: 0,
      explanation:
        'Violent bubble collapse ~0.5 ms after impact generates a second shockwave and a microscopic flash of light.',
      kameContext: 'Mantis shrimp 4,700°C cavitation sonoluminescence.',
    },
    {
      id: 'animal-mantis_cavitation_flash-q2',
      prompt: 'Why is the Mantis Shrimp punch called a "double-whammy"?',
      options: [
        'The snail gets hit first by the 1,500 N club and 0.5 ms later by the collapsing cavitation shockwave',
        'It punches with both eyes',
        'It punches twice a day',
        'It uses electricity',
      ],
      correctIndex: 0,
      explanation:
        'Even if the club bounces, cavitation delivers a second blow.',
      kameContext: 'Mantis shrimp double-hit cavitation mechanics.',
    },
  ],
  mantis_trinocular_eyes: [
    {
      id: 'animal-mantis_trinocular_eyes-q1',
      prompt: 'How many color/polarization channels do Peacock Mantis Shrimp eyes have?',
      options: ['16 channels', '3 channels', '2 channels', '1 channel'],
      correctIndex: 0,
      explanation:
        'Twelve color channels (including UV) plus four polarization channels.',
      kameContext: 'Mantis shrimp 16-channel photoreceptors.',
    },
    {
      id: 'animal-mantis_trinocular_eyes-q2',
      prompt: 'How does ONE Mantis Shrimp eye judge exact strike distance on its own?',
      options: [
        'Three separate eye bands (trinocular vision) converge on the target',
        'By echolocation',
        'By touching with antennae',
        'By swimming around it',
      ],
      correctIndex: 0,
      explanation:
        'Each stalked eye acts as an independent 3-lens rangefinder.',
      kameContext: 'Mantis shrimp trinocular depth perception.',
    },
  ],
  manta_cephalic_lobes: [
    {
      id: 'animal-manta_cephalic_lobes-q1',
      prompt: 'What do Reef Mantas do with their cephalic lobes when switching from cruising to feeding?',
      options: [
        'Unfurl them from rolled tubes into wide funnels that guide plankton into the mouth',
        'Drop them off',
        'Inflate them with air',
        'Use them to slap fish',
      ],
      correctIndex: 0,
      explanation:
        'Rolled lobes reduce drag while cruising; unfurled lobes widen the plankton intake.',
      kameContext: 'Manta Ray cephalic lobe funneling.',
    },
    {
      id: 'animal-manta_cephalic_lobes-q2',
      prompt: 'What are cephalic lobes evolutionarily modified from?',
      options: ['The front edges of the pectoral fins', 'Teeth', 'Gill arches', 'Eyelids'],
      correctIndex: 0,
      explanation:
        'They are flexible extensions of the manta’s sweeping pectoral wings.',
      kameContext: 'Manta cephalic lobe anatomy.',
    },
  ],
  manta_ricochet_lobes: [
    {
      id: 'animal-manta_ricochet_lobes-q1',
      prompt: 'Why don’t Reef Manta gill filters clog during heavy plankton blooms?',
      options: [
        'Angled gill lobes create tiny eddies that bounce particles toward the throat (ricochet filtration)',
        'They spit every 2 seconds',
        'They only eat large fish',
        'They stop swimming',
      ],
      correctIndex: 0,
      explanation:
        'Zero-clog ricochet filtration lets water pass while plankton bounces down into the stomach.',
      kameContext: 'Manta zero-clog ricochet gill lobes.',
    },
    {
      id: 'animal-manta_ricochet_lobes-q2',
      prompt: 'How many paired gill arches carry these ricochet filter lobes?',
      options: ['5 gill arches', '1 gill arch', '12 gill arches', 'None'],
      correctIndex: 0,
      explanation:
        'Five gill arches line the throat cavity.',
      kameContext: 'Manta Ray 5 gill arches.',
    },
  ],
  manta_pectoral_wings: [
    {
      id: 'animal-manta_pectoral_wings-q1',
      prompt: 'What supports a Reef Manta Ray’s broad sweeping pectoral wings?',
      options: ['Flexible cartilaginous wing radials', 'Hollow bird bones', 'Chitin', 'Steel-hard bone'],
      correctIndex: 0,
      explanation:
        'Cartilaginous radials give the wings fluid underwater "flight" flexibility.',
      kameContext: 'Manta cartilaginous wing radials.',
    },
    {
      id: 'animal-manta_pectoral_wings-q2',
      prompt: 'How do pectoral wings help during Hanifaru Bay barrel-rolls?',
      options: [
        'Asymmetric wingbeats pivot the manta through tight 360° loops inside the plankton patch',
        'They fold shut completely',
        'They stun plankton with shocks',
        'They dig mud',
      ],
      correctIndex: 0,
      explanation:
        'Smooth wing-flight keeps the manta turning tightly inside dense zooplankton ribbons.',
      kameContext: 'Manta wing propulsion in barrel-rolls.',
    },
  ],
  manta_plankton_bloom: [
    {
      id: 'animal-manta_plankton_bloom-q1',
      prompt: 'What concentrates zooplankton into Hanifaru Bay’s coral cul-de-sac?',
      options: [
        'Monsoon currents and lunar spring tides pushing blooms over the outer reef lip',
        'Hydrothermal vents',
        'Melting sea ice',
        'Dolphin mud rings',
      ],
      correctIndex: 0,
      explanation:
        'Tidal inflow traps a glowing river of microscopic plankton against the dead-end bay.',
      kameContext: 'Hanifaru Bay tidal plankton concentration.',
    },
    {
      id: 'animal-manta_plankton_bloom-q2',
      prompt: 'How do dozens of mantas respond when a plankton bloom peaks in Hanifaru Bay?',
      options: [
        'They form synchronized barrel-rolls and living feeding cyclones',
        'They leave the bay immediately',
        'They bury in sand',
        'They sleep at 0 m',
      ],
      correctIndex: 0,
      explanation:
        'Cooperative spiraling keeps the plankton concentrated in the water column.',
      kameContext: 'Manta feeding cyclone response to plankton blooms.',
    },
  ],
  electric_ray_organs: [
    {
      id: 'animal-electric_ray_organs-q1',
      prompt: 'How many electrocyte columns are stacked in series inside a Marbled Electric Ray?',
      options: ['~500 columns', '5 columns', '50,000 columns', '1 column'],
      correctIndex: 0,
      explanation:
        '500 series-stacked columns add up to ~200 volts of stunning power.',
      kameContext: 'Electric Ray 500 electrocyte columns.',
    },
    {
      id: 'animal-electric_ray_organs-q2',
      prompt: 'At what pulse rate does the Electric Ray fire its stun volley?',
      options: ['~200 pulses per second (200 Hz)', '1 pulse per minute', '10,000 Hz', '0.5 Hz'],
      correctIndex: 0,
      explanation:
        'Rapid 200 Hz pulses overwhelm prey muscles in milliseconds.',
      kameContext: 'Electric Ray 200 Hz pulse rate.',
    },
  ],
  electric_ray_lorenzini: [
    {
      id: 'animal-electric_ray_lorenzini-q1',
      prompt: 'How faint an electric signal can Ampullae of Lorenzini detect?',
      options: ['~15 microvolts from a red mullet’s heartbeat and gill muscles', 'Only 200 V lightning', '12 V car batteries', 'None'],
      correctIndex: 0,
      explanation:
        'Gel-filled snout pores sense microvolt bioelectric fields even when buried in sand.',
      kameContext: 'Ampullae of Lorenzini 15 µV sensitivity.',
    },
    {
      id: 'animal-electric_ray_lorenzini-q2',
      prompt: 'Why is electro-reception essential for a sand-buried Electric Ray?',
      options: [
        'It pinpoints hidden or passing fish in murky or pitch-black seafloor conditions',
        'It generates 200 V shocks',
        'It pumps water to gills',
        'It helps it fly',
      ],
      correctIndex: 0,
      explanation:
        'Passive sensing lets the ray wait invisibly until prey swims right over its disc.',
      kameContext: 'Electro-reception for sand-buried ambush.',
    },
  ],
  electric_ray_dipole: [
    {
      id: 'animal-electric_ray_dipole-q1',
      prompt: 'In which direction does current flow through seawater during an Electric Ray shock?',
      options: [
        'From ventral (−) belly to dorsal (+) back in 3D dipole loops',
        'Only inside the tail',
        'Into the air',
        'From nose to tail only',
      ],
      correctIndex: 0,
      explanation:
        'Conductive seawater completes the 3D ventral-to-dorsal circuit.',
      kameContext: 'Electric Ray ventral-to-dorsal seawater dipole.',
    },
    {
      id: 'animal-electric_ray_dipole-q2',
      prompt: 'What protects the Electric Ray’s own brain during a 200 V discharge?',
      options: [
        'Thick fatty connective tissue insulating the brain and nerves',
        'A metal helmet',
        'Holding its breath',
        'Closing its eyes',
      ],
      correctIndex: 0,
      explanation:
        'Fatty insulation routes current outward into seawater rather than through its own brain.',
      kameContext: 'Electric Ray fatty brain insulation.',
    },
  ],
  electric_ray_spiracles: [
    {
      id: 'animal-electric_ray_spiracles-q1',
      prompt: 'Where are a Marbled Electric Ray’s spiracles located?',
      options: ['Dorsally, right behind its eyes', 'On its belly', 'At the tail tip', 'Under its wings'],
      correctIndex: 0,
      explanation:
        'Twin dorsal spiracles stay above the sand like snorkels to draw clean water to the gills.',
      kameContext: 'Electric Ray dorsal spiracles behind eyes.',
    },
    {
      id: 'animal-electric_ray_spiracles-q2',
      prompt: 'Why does the buried ray breathe through spiracles instead of its mouth?',
      options: [
        'To avoid sucking gritty seafloor sand across its delicate gills',
        'It has no mouth',
        'Spiracles taste fish',
        'Mouths are for echolocation',
      ],
      correctIndex: 0,
      explanation:
        'One-way dorsal valves pull clean water from above the sand blanket.',
      kameContext: 'Spiracles preventing sand ingestion.',
    },
  ],
};

export const SENSORY_REEF_STICKER_META: Record<string, SpeciesStickerMeta> = {
  iguana_body: {
    key: 'iguana_body',
    name: 'Marine Iguana',
    emoji: '🦎',
    zoneLabel: 'Fernandina • 17°C Surf → Lava',
    relatedExperiences: [{ id: 'iguana_cold_dive', label: 'Marine Iguana Dive' }],
  },
  iguana_claws: {
    key: 'iguana_claws',
    name: 'Rock-Gripping Claws',
    emoji: '🐾',
    zoneLabel: 'Wave-Washed Basalt • 0–12 m',
    relatedExperiences: [{ id: 'iguana_cold_dive', label: 'Marine Iguana Dive' }],
  },
  iguana_salt_gland: {
    key: 'iguana_salt_gland',
    name: 'Salt-Sneezing Gland',
    emoji: '💦',
    zoneLabel: 'Black Lava Shore • 0 m',
    relatedExperiences: [{ id: 'iguana_cold_dive', label: 'Marine Iguana Dive' }],
  },
  iguana_algae: {
    key: 'iguana_algae',
    name: 'Red & Green Algae Garden',
    emoji: '🌿',
    zoneLabel: 'Cromwell Upwelling • 1–12 m',
    relatedExperiences: [{ id: 'iguana_cold_dive', label: 'Marine Iguana Dive' }],
  },
  cuttlefish_skin: {
    key: 'cuttlefish_skin',
    name: 'Dynamic Cuttlefish Skin',
    emoji: '🎨',
    zoneLabel: 'Spencer Gulf Reef • 2–15 m',
    relatedExperiences: [{ id: 'cuttlefish_hypnosis', label: 'Cuttlefish Hypnosis' }],
  },
  cuttlefish_cuttlebone: {
    key: 'cuttlefish_cuttlebone',
    name: 'Buoyancy Cuttlebone',
    emoji: '🦴',
    zoneLabel: 'Kelp Reef • 2–15 m',
    relatedExperiences: [{ id: 'cuttlefish_hypnosis', label: 'Cuttlefish Hypnosis' }],
  },
  cuttlefish_tentacles: {
    key: 'cuttlefish_tentacles',
    name: 'Ballistic Tentacles',
    emoji: '🦑',
    zoneLabel: '25 ms Harpoon • Reef',
    relatedExperiences: [{ id: 'cuttlefish_hypnosis', label: 'Cuttlefish Hypnosis' }],
  },
  cuttlefish_ink_decoy: {
    key: 'cuttlefish_ink_decoy',
    name: 'Ink Pseudomorph Decoy',
    emoji: '🖤',
    zoneLabel: 'Defense Cloud • Reef',
    relatedExperiences: [{ id: 'cuttlefish_hypnosis', label: 'Cuttlefish Hypnosis' }],
  },
  mantis_saddle_spring: {
    key: 'mantis_saddle_spring',
    name: 'Meral Saddle Crossbow',
    emoji: '🏹',
    zoneLabel: 'Coral Rubble • 26°C',
    relatedExperiences: [{ id: 'mantis_shrimp_strike', label: 'Mantis Shrimp Strike' }],
  },
  mantis_dactyl_club: {
    key: 'mantis_dactyl_club',
    name: 'Bouligand Dactyl Club',
    emoji: '🥊',
    zoneLabel: '23 m/s • 1,500 N Strike',
    relatedExperiences: [{ id: 'mantis_shrimp_strike', label: 'Mantis Shrimp Strike' }],
  },
  mantis_cavitation_flash: {
    key: 'mantis_cavitation_flash',
    name: 'Cavitation Sonoluminescence',
    emoji: '💥',
    zoneLabel: '4,700°C Flash • 0.5 ms',
    relatedExperiences: [{ id: 'mantis_shrimp_strike', label: 'Mantis Shrimp Strike' }],
  },
  mantis_trinocular_eyes: {
    key: 'mantis_trinocular_eyes',
    name: '16-Channel Trinocular Eyes',
    emoji: '👀',
    zoneLabel: 'UV & Polarized • Reef',
    relatedExperiences: [{ id: 'mantis_shrimp_strike', label: 'Mantis Shrimp Strike' }],
  },
  manta_cephalic_lobes: {
    key: 'manta_cephalic_lobes',
    name: 'Cephalic Funnel Lobes',
    emoji: '🦋',
    zoneLabel: 'Hanifaru Bay • 0–15 m',
    relatedExperiences: [{ id: 'manta_ricochet', label: 'Manta Ricochet' }],
  },
  manta_ricochet_lobes: {
    key: 'manta_ricochet_lobes',
    name: 'Ricochet Gill Filter',
    emoji: '🕸️',
    zoneLabel: 'Zero-Clog Throat • 5 Arches',
    relatedExperiences: [{ id: 'manta_ricochet', label: 'Manta Ricochet' }],
  },
  manta_pectoral_wings: {
    key: 'manta_pectoral_wings',
    name: 'Cartilaginous Pectoral Wings',
    emoji: '🪽',
    zoneLabel: 'Barrel-Roll Flight • Reef',
    relatedExperiences: [{ id: 'manta_ricochet', label: 'Manta Ricochet' }],
  },
  manta_plankton_bloom: {
    key: 'manta_plankton_bloom',
    name: 'Tidal Plankton Ribbon',
    emoji: '🦠',
    zoneLabel: 'Hanifaru Cul-de-Sac',
    relatedExperiences: [{ id: 'manta_ricochet', label: 'Manta Ricochet' }],
  },
  electric_ray_organs: {
    key: 'electric_ray_organs',
    name: 'Paired Electric Organs',
    emoji: '⚡',
    zoneLabel: '500 Columns • 200 V',
    relatedExperiences: [{ id: 'electric_ray_battery', label: 'Electric Ray Battery' }],
  },
  electric_ray_lorenzini: {
    key: 'electric_ray_lorenzini',
    name: 'Ampullae of Lorenzini',
    emoji: '📡',
    zoneLabel: '15 µV Heartbeat Sense',
    relatedExperiences: [{ id: 'electric_ray_battery', label: 'Electric Ray Battery' }],
  },
  electric_ray_dipole: {
    key: 'electric_ray_dipole',
    name: '200-Volt Seawater Dipole',
    emoji: '🔋',
    zoneLabel: '200 Hz Stun Volley',
    relatedExperiences: [{ id: 'electric_ray_battery', label: 'Electric Ray Battery' }],
  },
  electric_ray_spiracles: {
    key: 'electric_ray_spiracles',
    name: 'Dorsal Sand Spiracles',
    emoji: '🫧',
    zoneLabel: 'Sand-Snorkel Valves',
    relatedExperiences: [{ id: 'electric_ray_battery', label: 'Electric Ray Battery' }],
  },
};
