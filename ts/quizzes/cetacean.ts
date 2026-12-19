import type { ExperienceId } from '../passportStore.js';
import type { QuizQuestion, SpeciesStickerMeta } from './types.js';

export const CETACEAN_EPISODE_QUIZZES: Partial<Record<ExperienceId, readonly QuizQuestion[]>> = {
  bubble_net: [
    {
      id: 'bubble_net-q1',
      prompt: 'How do Humpback Whales trap krill in Wilhelmina Bay’s bubble-net tactic?',
      options: [
        'One or more whales blow a rising 50 m spiral of bubbles to herd krill into a tight column',
        'They freeze the bay with brine',
        'They stir mud on the seafloor',
        'They zap krill with electricity',
      ],
      correctIndex: 0,
      explanation:
        'A ring-blowing whale exhales a rising spiral curtain of bubbles that concentrates krill inside an acoustic and visual wall.',
      kameContext: 'Humpback Whale 50 m spiral bubble-net trap.',
    },
    {
      id: 'bubble_net-q2',
      prompt: 'Why do the bubbles in a Humpback’s spiral net grow larger as they rise toward the surface?',
      options: [
        'Boyle’s Law: decreasing water pressure lets trapped air expand as it rises',
        'Krill blow extra air into them',
        'The sun heats them to 100°C',
        'They absorb salt',
      ],
      correctIndex: 0,
      explanation:
        'By Boyle’s Law, pressure drops toward 1 atm at the surface, so rising air bubbles expand continuously.',
      kameContext: 'Boyle’s Law bubble expansion in Humpback bubble nets.',
    },
    {
      id: 'bubble_net-q3',
      prompt: 'What role do podmates play beneath the bubble net while the lead whale lunges?',
      options: [
        'They seal the bottom of the net and broadcast feeding calls so krill cannot dive out',
        'They swim away to sleep',
        'They push icebergs over the net',
        'They catch fish on land',
      ],
      correctIndex: 0,
      explanation:
        'Podmates coordinate beneath the swarm with booming feeding cries, herding krill upward into the trap.',
      kameContext: 'Cooperative Humpback pod sealing the net floor.',
    },
    {
      id: 'bubble_net-q4',
      prompt: 'How wide can the lead Humpback open its jaw as it lunges skyward through the bubble net?',
      options: ['15°', '30°', 'Up to ~80°', '180°'],
      correctIndex: 2,
      explanation:
        'The lead whale surges vertically with an ~80° scoop jaw, ballooning its pleated throat pouch.',
      kameContext: 'Humpback 80-degree scoop jaw during bubble-net lunge.',
    },
    {
      id: 'bubble_net-q5',
      prompt: 'Roughly how much water can a lunging Humpback engulf and filter in one massive scoop?',
      options: ['50 gallons', '500 gallons', '~15,000 gallons', '1 million gallons'],
      correctIndex: 2,
      explanation:
        'Its pleated ventral throat grooves expand like an accordion to hold ~15,000 gallons of krill-filled water.',
      kameContext: 'Humpback ~15,000-gallon throat pouch filtration.',
    },
    {
      id: 'bubble_net-q6',
      prompt: 'What material are a Humpback Whale’s baleen plates made of?',
      options: ['Ivory bone', 'Keratin (the same protein as human fingernails)', 'Calcium shell', 'Cartilage'],
      correctIndex: 1,
      explanation:
        'Rows of fringed keratin baleen plates act like a comb, letting water stream out while trapping krill inside.',
      kameContext: 'Keratin baleen sieve in Humpback Whales.',
    },
    {
      id: 'bubble_net-q7',
      prompt: 'Why is Wilhelmina Bay on the Antarctic Peninsula a famous bubble-net feeding hotspot?',
      options: [
        'Sheltered glacial fjords funnel dense summer swarms of Antarctic krill',
        'It has warm tropical reefs',
        'It is 5,000 m deep',
        'No krill live there',
      ],
      correctIndex: 0,
      explanation:
        'Protected glacial fjords trap nutrient-rich summer krill blooms, creating an ideal buffet for cooperative pods.',
      kameContext: 'Wilhelmina Bay krill swarms and Humpback feeding.',
    },
    {
      id: 'bubble_net-q8',
      prompt: 'What happens to the seawater trapped inside the Humpback’s ballooned throat pouch?',
      options: [
        'The whale swallows all 15,000 gallons',
        'The whale presses its tongue upward to push seawater out through the fringed baleen',
        'It boils inside the stomach',
        'It shoots out the blowhole',
      ],
      correctIndex: 1,
      explanation:
        'Contraction of the throat pleats and upward tongue pressure squeeze seawater out while retaining the krill.',
      kameContext: 'Humpback baleen filtration mechanics.',
    },
    {
      id: 'bubble_net-q9',
      prompt: 'What keeps the krill inside the bubble-net cylinder before the lunge?',
      options: [
        'The dense curtain of bubbles scatters light and sound, acting as a sensory barrier',
        'Electric shocks',
        'Solid ice walls',
        'Mud curtains',
      ],
      correctIndex: 0,
      explanation:
        'Krill avoid crossing the noisy, shimmering wall of rising bubbles, packing tighter toward the center.',
      kameContext: 'Sensory barrier effect of Humpback bubble curtains.',
    },
    {
      id: 'bubble_net-q10',
      prompt: 'Which depth band does the Bubble-Net Feeding episode span?',
      options: ['0–60 m', '1,000–2,000 m', '3,000–4,000 m', '0–1 m only'],
      correctIndex: 0,
      explanation:
        'Humpbacks spiral from ~50–60 m upward to breach the sunlit Antarctic surface.',
      kameContext: 'Humpback bubble-net 0-60 m depth range.',
    },
  ],

  orca_wave_wash: [
    {
      id: 'orca_wave_wash-q1',
      prompt: 'How do four Type B1 Antarctic Orcas generate a wave tall enough to wash a seal off an ice floe?',
      options: [
        'They swim abreast at the exact same speed so their four Kelvin wakes add in phase (constructive interference)',
        'They jump onto the ice floe',
        'They blow bubbles underneath',
        'They slap the seal directly with beaks',
      ],
      correctIndex: 0,
      explanation:
        'By surging side-by-side in tight formation, their four bow wakes combine constructively into a +1.8 to +2.4 m wave wall!',
      kameContext: 'Type B1 Orca constructive wave interference (+1.8 to +2.4 m).',
    },
    {
      id: 'orca_wave_wash-q2',
      prompt: 'Why do Type B1 Antarctic Orcas carry a subtle golden-yellow sheen on their skin?',
      options: [
        'Microscopic Antarctic diatoms growing on their skin in cold polar water',
        'Sunburn',
        'Gold dust from hydrothermal vents',
        'Krill oil',
      ],
      correctIndex: 0,
      explanation:
        'Cold-water diatom films tint Type B1 orcas slightly golden-yellow between migrations to warmer waters.',
      kameContext: 'Type B1 Orca diatom skin tint.',
    },
    {
      id: 'orca_wave_wash-q3',
      prompt: 'What do the orcas do first before launching a coordinated wave-wash pass?',
      options: [
        'Spy-hop vertically above the water to inspect the floe and locate the seal',
        'Dive to 2,000 m',
        'Sleep for 2 hours',
        'Chew through the ice',
      ],
      correctIndex: 0,
      explanation:
        'Orcas spy-hop to assess the size, thickness, and target position on the drifting pack-ice floe.',
      kameContext: 'Orca spy-hopping to scout ice floes.',
    },
    {
      id: 'orca_wave_wash-q4',
      prompt: 'Roughly how much of a drifting tabular sea-ice floe sits underwater?',
      options: ['~10%', '~50%', '~90% (the submerged turquoise ice apron)', '0%'],
      correctIndex: 2,
      explanation:
        'About 90% of sea ice floats below the waterline, forming a glowing turquoise submerged apron.',
      kameContext: 'Sea ice ~90% submerged apron.',
    },
    {
      id: 'orca_wave_wash-q5',
      prompt: 'Why do orcas often make 2–3 wave-wash passes at a large ice floe?',
      options: [
        'Repeated wave crests bend and crack chunks off the floe until it is small enough to wash over',
        'They forget where the seal is',
        'They wait for low tide',
        'To warm up the ice',
      ],
      correctIndex: 0,
      explanation:
        'Each pass fractures the floe smaller until a single crest can tilt and sweep across the entire slab.',
      kameContext: 'Multi-pass ice floe fracturing by Orca waves.',
    },
    {
      id: 'orca_wave_wash-q6',
      prompt: 'What do the four surging orcas do right as their towering bow wave strikes the ice floe?',
      options: [
        'They dive straight underneath the ice shelf to avoid slamming into it and catch anything washed off',
        'They beach themselves on top',
        'They stop swimming 100 m away',
        'They turn backward',
      ],
      correctIndex: 0,
      explanation:
        'Timed to the split second, the pod dips underneath the floe while the momentum of their merged wave rolls onward.',
      kameContext: 'Orcas diving beneath the ice floe as the wave strikes.',
    },
    {
      id: 'orca_wave_wash-q7',
      prompt: 'How do young Type B1 Orcas learn this complex wave-washing skill?',
      options: [
        'It is a learned family tradition passed down from mothers to calves',
        'Every whale is born knowing it without practice',
        'They learn it from penguins',
        'Only males ever do it',
      ],
      correctIndex: 0,
      explanation:
        'Wave-washing is a specialized cultural hunting tradition taught across generations within Type B1 family pods.',
      kameContext: 'Type B1 Orca cultural transmission of wave-washing.',
    },
    {
      id: 'orca_wave_wash-q8',
      prompt: 'How can a Weddell Seal escape once washed into the pack-ice lead?',
      options: [
        'Weaving tight underwater S-turns through brash ice toward thick, anchored fast ice',
        'Flying into the sky',
        'Diving to 3,000 m',
        'Out-swimming an orca in straight open water',
      ],
      correctIndex: 0,
      explanation:
        'Agile turns through brash ice help the Weddell Seal dodge fluke-slap bubble bursts and haul out onto unbreakable fast ice.',
      kameContext: 'Weddell Seal brash-ice evasion toward anchored fast ice.',
    },
    {
      id: 'orca_wave_wash-q9',
      prompt: 'What is the difference between a drifting pack-ice floe and anchored fast ice?',
      options: [
        'Drifting floes can be cracked and tilted by waves, whereas thick anchored fast ice is too solid to wash over',
        'Fast ice melts faster',
        'Pack-ice floes are 100 m thick',
        'There is no difference',
      ],
      correctIndex: 0,
      explanation:
        'Once a seal reaches thick, shore-anchored fast ice, even four 7-ton orcas cannot fracture or wash over it.',
      kameContext: 'Drifting floe vs unbreakable anchored fast ice.',
    },
    {
      id: 'orca_wave_wash-q10',
      prompt: 'Where along the Western Antarctic Peninsula is this episode set?',
      options: ['Gerlache Strait', 'Florida Bay', 'Kuroshio Current', 'Straits of Florida'],
      correctIndex: 0,
      explanation:
        'The sheltered glacial channels of the Gerlache Strait are a classic stage for Type B1 orca wave-washing.',
      kameContext: 'Gerlache Strait setting for Type B1 Orca wave-washing.',
    },
  ],

  blue_whale_gulp: [
    {
      id: 'blue_whale_gulp-q1',
      prompt: 'How does a Blue Whale get its giant mouthful of krill into its throat pouch?',
      options: [
        'It sucks krill in like a vacuum',
        'No suction—it rams its open mouth forward so overtaken water pressure balloons the pleated pouch',
        'It scoops with its tail',
        'It blows a bubble net',
      ],
      correctIndex: 1,
      explanation:
        'Ram-pressure engulfment: accelerating into the swarm forces water into the mouth, inflating ~70–100 ventral pleats.',
      kameContext: 'Blue Whale ram-pressure engulfment (no suction).',
    },
    {
      id: 'blue_whale_gulp-q2',
      prompt: 'How much water and krill can a single Blue Whale lunge hold?',
      options: [
        'About 100 liters',
        'Roughly its own body weight in water and krill—the biggest mouthful on Earth',
        '10 gallons',
        '1 ton max',
      ],
      correctIndex: 1,
      explanation:
        'Its accordion-like ventral groove blubber balloons to hold roughly the whale’s entire body weight in water!',
      kameContext: 'Blue Whale engulfment volume (~own body weight).',
    },
    {
      id: 'blue_whale_gulp-q3',
      prompt: 'How many accordion-like ventral throat grooves run from a Blue Whale’s chin to its belly button?',
      options: ['5–10', 'About 70–100', '500', 'None'],
      correctIndex: 1,
      explanation:
        'Roughly 70–100 pleated ventral grooves stretch dramatically during the ~6-second lunge.',
      kameContext: 'Blue Whale 70-100 ventral throat grooves.',
    },
    {
      id: 'blue_whale_gulp-q4',
      prompt: 'How many keratin baleen plates hang on each side of a Blue Whale’s upper jaw?',
      options: ['~30', '~300 plates per side', '~3,000', '12'],
      correctIndex: 1,
      explanation:
        'About 300 fringed keratin baleen plates per side sieve out water while trapping ~2 cm krill inside.',
      kameContext: 'Blue Whale ~300 baleen plates per side.',
    },
    {
      id: 'blue_whale_gulp-q5',
      prompt: 'How slow can a Blue Whale’s car-sized heart beat during a deep feeding dive?',
      options: ['60 bpm', '25 bpm', 'Just ~2 beats per minute', '100 bpm'],
      correctIndex: 2,
      explanation:
        'Heart-rate tags (Goldbogen et al., 2019) recorded Blue Whale hearts slowing to ~2 bpm at depth, then racing to 25–37 bpm at the surface.',
      kameContext: 'Blue Whale heart rate (~2 bpm diving, 25-37 bpm at surface).',
    },
    {
      id: 'blue_whale_gulp-q6',
      prompt: 'Why is a Blue Whale’s lunge only energetically worthwhile in a dense krill swarm?',
      options: [
        'Ballooning the pouch acts like a parachute brake—thin swarms cost more energy than they return',
        'Krill are poisonous in small groups',
        'The whale cannot open its mouth in thin water',
        'Baleen only works at 0 m',
      ],
      correctIndex: 0,
      explanation:
        'Because lunge-feeding creates huge drag, dense California Current krill patches return dozens of times the energy spent.',
      kameContext: 'Blue Whale lunge energetics and dense krill patch selectivity.',
    },
    {
      id: 'blue_whale_gulp-q7',
      prompt: 'Roughly how long does it take a Blue Whale to filter one full pouch of water through its baleen?',
      options: ['0.1 seconds', '~1 minute per gulp', '2 hours', '10 seconds'],
      correctIndex: 1,
      explanation:
        'After the ~6-second engulfment, the whale spends roughly ~1 minute squeezing water out through its baleen sieve.',
      kameContext: 'Blue Whale ~6 s engulfment and ~1 min filtration.',
    },
    {
      id: 'blue_whale_gulp-q8',
      prompt: 'How big is an individual krill that fuels the largest animal ever to live?',
      options: ['~2 cm long', '~30 cm long', '~1 m long', 'Microscopic'],
      correctIndex: 0,
      explanation:
        'Upwelling in the Santa Barbara Channel packs ~2 cm krill (Thysanoessa spinifera & Euphausia pacifica) into massive swarms.',
      kameContext: '2 cm krill fueling the Blue Whale.',
    },
    {
      id: 'blue_whale_gulp-q9',
      prompt: 'What happens to a Blue Whale’s heart rate when it surfaces and spouts after a lunge dive?',
      options: [
        'It races up to ~25–37 beats per minute to reload oxygen',
        'It drops to 0 bpm',
        'It stays locked at 2 bpm',
        'It beats at 200 bpm',
      ],
      correctIndex: 0,
      explanation:
        'At the surface, heart rate rebounds to ~25–37 bpm to rapidly recharge blood and muscle oxygen stores.',
      kameContext: 'Blue Whale surface heart-rate rebound (25-37 bpm).',
    },
    {
      id: 'blue_whale_gulp-q10',
      prompt: 'Where is the Blue Whale Gulp episode set?',
      options: [
        'Santa Barbara Channel, California Current (~0–140 m)',
        'McMurdo Sound, Antarctica',
        'Florida Bay',
        'East Scotia Ridge',
      ],
      correctIndex: 0,
      explanation:
        'Seasonal upwelling along California’s Channel Islands feeds the largest remaining Blue Whale population on Earth.',
      kameContext: 'Santa Barbara Channel setting for Blue Whale feeding.',
    },
  ],

  gannet_plunge_dive: [
    {
      id: 'gannet_plunge_dive-q1',
      prompt: 'At what speed does a Cape Gannet slam into the sea from 30 m above the Agulhas swell?',
      options: ['~15 km/h', '~40 km/h', '~98–100 km/h', '~300 km/h'],
      correctIndex: 2,
      explanation:
        'Folding into a living dart, Cape Gannets hit the water at highway speed (~98–100 km/h).',
      kameContext: 'Cape Gannet ~98-100 km/h plunge-dive impact speed.',
    },
    {
      id: 'gannet_plunge_dive-q2',
      prompt: 'What protects a Cape Gannet’s torso from the ~15–20 g water impact?',
      options: [
        'Spongy subcutaneous air-sac airbags under its throat, neck, and chest',
        'A thick bony turtle shell',
        'Lead weights in its wings',
        'Blubber',
      ],
      correctIndex: 0,
      explanation:
        'Inflatable air sacs beneath the breast and neck skin cushion and spread the ~15–20 g impact pulse across the torso.',
      kameContext: 'Cape Gannet subcutaneous air-sac airbags.',
    },
    {
      id: 'gannet_plunge_dive-q3',
      prompt: 'Why can’t 100 km/h seawater blast up into a Cape Gannet’s nostrils on impact?',
      options: [
        'Its external nostrils are permanently sealed shut (it breathes through the corners of its mouth)',
        'It plugs them with feathers',
        'It dives tail-first',
        'It has no lungs',
      ],
      correctIndex: 0,
      explanation:
        'Gannets have no external nares—permanently sealed nostrils and a conical spear-beak keep high-speed water out.',
      kameContext: 'Cape Gannet sealed nostrils and conical spear-beak.',
    },
    {
      id: 'gannet_plunge_dive-q4',
      prompt: 'What acts as built-in underwater goggles for a plunge-diving Cape Gannet?',
      options: [
        'A clear third eyelid (nictitating membrane) that snaps shut before impact',
        'Opaque black eyelids',
        'Echolocation clicks',
        'Air bubbles over the beak',
      ],
      correctIndex: 0,
      explanation:
        'A transparent third eyelid protects the eyes at impact while letting the gannet spot sardines underwater.',
      kameContext: 'Cape Gannet clear third eyelid underwater goggles.',
    },
    {
      id: 'gannet_plunge_dive-q5',
      prompt: 'How do Cape Gannets use their 1.75 m wings during the plunge and underwater chase?',
      options: [
        'M-tuck to steer in air → lock razor-straight at impact → open and beat like penguin flippers down to 12 m',
        'They keep wings folded tight the entire time underwater',
        'They never fold their wings',
        'They only kick their feet',
      ],
      correctIndex: 0,
      explanation:
        'Dual-mode wings steer in an M-shape, lock into a spear for impact, and then row underwater like flippers!',
      kameContext: 'Cape Gannet dual-mode wings (M-tuck, spear, underwater flippers).',
    },
    {
      id: 'gannet_plunge_dive-q6',
      prompt: 'How deep underwater can a Cape Gannet pursue sardines after its plunge?',
      options: ['0.5 m', 'Down to ~12 m', '500 m', '2,000 m'],
      correctIndex: 1,
      explanation:
        'Momentum from the 30 m plunge plus underwater wingbeats carry the gannet down to ~12 m.',
      kameContext: 'Cape Gannet 12 m underwater pursuit depth.',
    },
    {
      id: 'gannet_plunge_dive-q7',
      prompt: 'What oceanographic feature funnels billions of sardines along South Africa’s Wild Coast every May–July?',
      options: [
        'A narrow 17°C coastal counter-current squeezed inside the warm Agulhas Current',
        'Antarctic sea ice',
        'A hydrothermal vent',
        'A brine pool',
      ],
      correctIndex: 0,
      explanation:
        'The cool 17°C coastal corridor creates a sardine superhighway where common dolphins herd baitballs.',
      kameContext: 'Wild Coast 17°C cold corridor and Sardine Run.',
    },
    {
      id: 'gannet_plunge_dive-q8',
      prompt: 'Which marine mammals help herd sardines into dense surface baitballs for Cape Gannets?',
      options: ['Common dolphins', 'Narwhals', 'Weddell seals', 'Manatees'],
      correctIndex: 0,
      explanation:
        'Common dolphins corral migrating sardines into tight baitballs near the surface, triggering gannet squadrons.',
      kameContext: 'Common dolphins herding Sardine Run baitballs.',
    },
    {
      id: 'gannet_plunge_dive-q9',
      prompt: 'Why doesn’t a Cape Gannet’s neck buckle when slamming into water at 98 km/h?',
      options: [
        'A smooth conical bill slices cleanly into water and neck muscles brace the spine straight',
        'Water is soft like air at 100 km/h',
        'Its neck is made of rubber',
        'It slows to 5 km/h first',
      ],
      correctIndex: 0,
      explanation:
        'Hydrodynamic conical geometry plus braced neck musculature keep impact forces safely below buckling limits.',
      kameContext: 'Conical beak hydrodynamics and braced neck impact safety.',
    },
    {
      id: 'gannet_plunge_dive-q10',
      prompt: 'What happens to a Cape Gannet’s buoyancy once it catches a sardine underwater?',
      options: [
        'Natural buoyancy from its air sacs helps pop it back up to the surface for sky launch',
        'It sinks to 1,000 m',
        'It stays underwater for 40 minutes',
        'It swims to Antarctica',
      ],
      correctIndex: 0,
      explanation:
        'After gulping sardines underwater, positive buoyancy and wingbeats launch the gannet back into the air.',
      kameContext: 'Cape Gannet ascent and sky launch.',
    },
  ],

  dolphin_mud_ring: [
    {
      id: 'dolphin_mud_ring-q1',
      prompt: 'How do Florida Bay Bottlenose Dolphins build a circular "mud-ring net"?',
      options: [
        'One ring-maker swims a tight circle, beating its flukes against the shallow carbonate bottom to whip up a ~3–14 m silt curtain',
        'They blow bubbles from 50 m down',
        'They stack mangrove branches',
        'They dig with their beaks',
      ],
      correctIndex: 0,
      explanation:
        'In 0.3–1.0 m shallows, a single ring-maker stirs powdery calcium-carbonate mud into a dense circular wall.',
      kameContext: 'Bottlenose Dolphin mud-ring construction in Florida Bay.',
    },
    {
      id: 'dolphin_mud_ring-q2',
      prompt: 'How do waiting podmates catch the fish trapped inside the mud ring?',
      options: [
        'Podmates line up outside the ring with open mouths to catch startled mullet leaping into the air',
        'They dive 100 m beneath the mud',
        'They stun them with tusks',
        'They filter mud through baleen',
      ],
      correctIndex: 0,
      explanation:
        'As the silt wall closes in, panicked mullet leap over the murky barrier—often landing straight into waiting jaws.',
      kameContext: 'Perimeter catcher podmates catching leaping mullet.',
    },
    {
      id: 'dolphin_mud_ring-q3',
      prompt: 'What is Florida Bay’s pale, powdery seafloor mud made of?',
      options: [
        'Crushed shells and tiny chalky algae (Penicillus) forming fine calcium-carbonate silt',
        'Volcanic black ash',
        'Glacial ice crystals',
        'Oil droplets',
      ],
      correctIndex: 0,
      explanation:
        'Powdery carbonate silt is so fine that a single tail beat lifts a thick curtain that hangs in the water.',
      kameContext: 'Florida Bay calcium-carbonate mud composition.',
    },
    {
      id: 'dolphin_mud_ring-q4',
      prompt: 'How deep is the water where Florida Bay dolphins perform mud-ring feeding?',
      options: ['0.3–1.0 m (knee-deep mud banks)', '50–100 m', '500 m', '2,000 m'],
      correctIndex: 0,
      explanation:
        'This rare foraging tactic happens on ultra-shallow 0.3–1.0 m carbonate banks in Everglades National Park.',
      kameContext: 'Florida Bay 0.3-1.0 m shallow water depth.',
    },
    {
      id: 'dolphin_mud_ring-q5',
      prompt: 'What effect can thick carbonate mud clouds have on a dolphin’s sonar?',
      options: [
        'Thick mud clouds scatter high-frequency echolocation clicks',
        'Mud amplifies sonar to 300 dB',
        'Mud turns sonar into light',
        'Dolphins have no sonar',
      ],
      correctIndex: 0,
      explanation:
        'Dense suspended silt scatters high-frequency clicks, which is why catcher podmates watch the waterline visually for leaping mullet!',
      kameContext: 'Mud curtain scattering high-frequency echolocation clicks.',
    },
    {
      id: 'dolphin_mud_ring-q6',
      prompt: 'Which two anatomical structures focus and receive sound in a Bottlenose Dolphin’s head?',
      options: [
        'Fatty melon sound lens (outgoing) and mandibular jaw fats + pan bone (incoming)',
        'Ears on the tail',
        'Baleen plates and air sacs',
        'Spiraled tusk and gills',
      ],
      correctIndex: 0,
      explanation:
        'Outgoing clicks focus through the fatty melon, while returning echoes travel through lower-jaw fats and the thin pan bone to the inner ear.',
      kameContext: 'Dolphin fatty melon and mandibular pan bone acoustics.',
    },
    {
      id: 'dolphin_mud_ring-q7',
      prompt: 'How do coastal Florida Bay Bottlenose Dolphins compare in size to offshore Bottlenose Dolphins?',
      options: [
        'Coastal Florida Bay dolphins (~2.2–2.7 m) are smaller and more agile in shallow banks',
        'They are 17 m long',
        'They are 30 cm long',
        'They are identical',
      ],
      correctIndex: 0,
      explanation:
        'Compact ~2.2–2.7 m bodies let coastal dolphins pivot tightly in knee-deep seagrass and mud flats.',
      kameContext: 'Florida Bay coastal Bottlenose Dolphin size (~2.2-2.7 m).',
    },
    {
      id: 'dolphin_mud_ring-q8',
      prompt: 'What keeps water out of a Bottlenose Dolphin’s airway when it surfaces or snaps at mullet?',
      options: [
        'A voluntary muscular blowhole nasal plug',
        'Sealed nostrils like a gannet',
        'Gills',
        'A throat spike',
      ],
      correctIndex: 0,
      explanation:
        'Dolphins actively control their blowhole with a muscular nasal plug, snapping it shut before submerging.',
      kameContext: 'Dolphin voluntary blowhole nasal plug.',
    },
    {
      id: 'dolphin_mud_ring-q9',
      prompt: 'Which fish is the primary target leaping over Florida Bay mud rings?',
      options: ['Mullet (Mugil spp.)', 'Antarctic Silverfish', 'Greenland Halibut', 'Lanternfish'],
      correctIndex: 0,
      explanation:
        'Schooling mullet instinctively jump over surface obstacles—a reflex the dolphins exploit.',
      kameContext: 'Leaping mullet escaping mud-ring nets.',
    },
    {
      id: 'dolphin_mud_ring-q10',
      prompt: 'What happens to the carbonate mud curtain after the pod finishes hunting?',
      options: [
        'It slowly settles back down onto the turtle-grass bank',
        'It turns into stone chimneys',
        'It freezes into ice',
        'It floats into space',
      ],
      correctIndex: 0,
      explanation:
        'Once the dolphins move on, suspended carbonate silt gradually drifts back onto the seagrass seafloor.',
      kameContext: 'Mud curtain settling back onto turtle-grass banks.',
    },
  ],
};

export const CETACEAN_ANIMAL_QUIZZES: Record<string, readonly QuizQuestion[]> = {
  orca_wave_pod: [
    {
      id: 'animal-orca_wave_pod-q1',
      prompt: 'How do four Type B1 Orcas turn small wakes into a towering wave wall?',
      options: [
        'By swimming abreast at matching speed so their four Kelvin wakes add in phase',
        'By diving to 1,000 m',
        'By slapping rocks',
        'By blowing bubbles',
      ],
      correctIndex: 0,
      explanation:
        'Constructive wave interference merges four individual wakes into a +1.8 to +2.4 m crest.',
      kameContext: 'Type B1 Orca constructive wake interference.',
    },
    {
      id: 'animal-orca_wave_pod-q2',
      prompt: 'What gives Type B1 Orcas their subtle golden-yellow sheen?',
      options: [
        'Microscopic Antarctic diatoms on their skin',
        'Yellow paint',
        'Sunlight reflection only',
        'Krill scales',
      ],
      correctIndex: 0,
      explanation:
        'Polar diatom algae accumulate on their skin in frigid Antarctic waters.',
      kameContext: 'Type B1 Orca diatom film.',
    },
  ],
  orca_wave_seal: [
    {
      id: 'animal-orca_wave_seal-q1',
      prompt: 'What kind of sea ice finally keeps a Weddell Seal safe from Orca wave-washing?',
      options: [
        'Thick, shore-anchored fast ice that waves cannot fracture or tilt',
        'Small drifting brash ice',
        'Thin slush',
        'Open water',
      ],
      correctIndex: 0,
      explanation:
        'Unlike drifting floes, thick anchored fast ice cannot be tilted or broken by pod waves.',
      kameContext: 'Weddell Seal escaping to anchored fast ice.',
    },
    {
      id: 'animal-orca_wave_seal-q2',
      prompt: 'How does a Weddell Seal evade Orcas once washed into the water?',
      options: [
        'Tight underwater S-turns through brash ice',
        'Out-running them in straight open ocean',
        'Flying into the air',
        'Hiding in mud',
      ],
      correctIndex: 0,
      explanation:
        'Tight turns around brash ice blocks help it dodge fluke-slap bubble bursts.',
      kameContext: 'Weddell Seal brash-ice evasion.',
    },
  ],
  orca_wave_crest: [
    {
      id: 'animal-orca_wave_crest-q1',
      prompt: 'What physics principle explains why four abreast orcas create a +1.8 to +2.4 m wave?',
      options: [
        'Constructive wave interference of synchronized Kelvin wakes',
        'Boyle’s Law',
        'Chemosynthesis',
        'Thermal inversion',
      ],
      correctIndex: 0,
      explanation:
        'Synchronized wakes align crest-on-crest, multiplying wave height and energy.',
      kameContext: 'Constructive wave interference in Orca wave-washing.',
    },
    {
      id: 'animal-orca_wave_crest-q2',
      prompt: 'What does a single Orca’s wake look like on its own?',
      options: [
        'A small V-shaped Kelvin wake',
        'A 10 m tsunami',
        'A hollow ice tube',
        'A mud ring',
      ],
      correctIndex: 0,
      explanation:
        'One whale makes a modest V-shaped Kelvin wake; four abreast add them together.',
      kameContext: 'Kelvin wake of a swimming whale.',
    },
  ],
  orca_wave_floe: [
    {
      id: 'animal-orca_wave_floe-q1',
      prompt: 'Why do drifting ice floes glow turquoise around their underwater rim?',
      options: [
        'Roughly 90% of sea ice sits underwater as a submerged ice apron',
        'Green algae light bulbs',
        'Volcanic vents',
        'Painted edges',
      ],
      correctIndex: 0,
      explanation:
        'Sunlight refracting through the submerged 90% ice apron creates the bright turquoise glow.',
      kameContext: 'Submerged turquoise sea-ice apron (~90% underwater).',
    },
    {
      id: 'animal-orca_wave_floe-q2',
      prompt: 'How do Orcas break down a large drifting floe?',
      options: [
        'Across 2–3 wave passes that bend and fracture chunks off the edges',
        'With their teeth',
        'With warm spouts',
        'With a single tail tap',
      ],
      correctIndex: 0,
      explanation:
        'Repeated wave crests flex and crack the floe smaller until a wave washes right over it.',
      kameContext: 'Progressive fracturing of ice floes by Orca waves.',
    },
  ],
  bluewhale_pouch: [
    {
      id: 'animal-bluewhale_pouch-q1',
      prompt: 'How many ventral throat grooves expand during a Blue Whale lunge?',
      options: ['~70–100 grooves', '4 grooves', '1,000 grooves', 'None'],
      correctIndex: 0,
      explanation:
        'About 70–100 accordion-like pleats stretch from chin to belly button.',
      kameContext: 'Blue Whale ventral groove blubber.',
    },
    {
      id: 'animal-bluewhale_pouch-q2',
      prompt: 'What inflates the Blue Whale’s throat pouch during a ~6-second lunge?',
      options: [
        'Ram pressure of overtaken seawater—not suction',
        'Air from the lungs',
        'Swallowed krill jumping in',
        'Heartbeats',
      ],
      correctIndex: 0,
      explanation:
        'Forward momentum forces water into the open mouth, ballooning the pouch.',
      kameContext: 'Blue Whale ram-pressure pouch inflation.',
    },
  ],
  bluewhale_baleen: [
    {
      id: 'animal-bluewhale_baleen-q1',
      prompt: 'What are Blue Whale baleen plates made of?',
      options: ['Keratin (like human fingernails)', 'Solid ivory', 'Limestone', 'Cartilage'],
      correctIndex: 0,
      explanation:
        'Keratin plates with hairy inner fringes form a giant comb-like krill sieve.',
      kameContext: 'Blue Whale keratin baleen.',
    },
    {
      id: 'animal-bluewhale_baleen-q2',
      prompt: 'How many baleen plates hang on each side of a Blue Whale’s upper jaw?',
      options: ['~300 plates per side', '10 plates', '5,000 plates', '2 plates'],
      correctIndex: 0,
      explanation:
        'Roughly 300 plates per side filter water out while keeping 2 cm krill trapped.',
      kameContext: 'Blue Whale ~300 baleen plates per side.',
    },
  ],
  bluewhale_krill: [
    {
      id: 'animal-bluewhale_krill-q1',
      prompt: 'Why must a Blue Whale target dense California Current krill swarms?',
      options: [
        'Lunging creates huge parachute-like drag, so only dense patches pay back the energy cost',
        'Thin krill taste bitter',
        'Whales cannot see thin swarms',
        'Krill live on beaches',
      ],
      correctIndex: 0,
      explanation:
        'In a dense swarm, one gulp returns dozens of times the energy spent lunging.',
      kameContext: 'Blue Whale foraging efficiency on dense krill swarms.',
    },
    {
      id: 'animal-bluewhale_krill-q2',
      prompt: 'How big is each individual California Current krill?',
      options: ['~2 cm long', '~25 cm long', '~1 m long', '0.1 mm'],
      correctIndex: 0,
      explanation:
        'Tiny ~2 cm crustaceans fuel the largest animal ever to live on Earth.',
      kameContext: 'California Current ~2 cm krill.',
    },
  ],
  bluewhale_heart: [
    {
      id: 'animal-bluewhale_heart-q1',
      prompt: 'How low did tags record a Blue Whale’s heart rate dropping during feeding dives?',
      options: ['~2 beats per minute', '30 bpm', '60 bpm', '120 bpm'],
      correctIndex: 0,
      explanation:
        'Its car-sized heart slows to ~2 bpm underwater, then rebounds to 25–37 bpm at the surface.',
      kameContext: 'Blue Whale 2 bpm diving heart rate.',
    },
    {
      id: 'animal-bluewhale_heart-q2',
      prompt: 'Roughly how big is a Blue Whale’s heart?',
      options: ['About the size of a small car', 'Size of a walnut', 'Size of a basketball', 'Size of a bus'],
      correctIndex: 0,
      explanation:
        'A Blue Whale’s heart is roughly the size of a small car and pumps thousands of liters of blood.',
      kameContext: 'Blue Whale heart size.',
    },
  ],
  gannet_airbags: [
    {
      id: 'animal-gannet_airbags-q1',
      prompt: 'Where do Cape Gannet impact airbags sit?',
      options: [
        'Under the skin of the throat, neck, and breast',
        'Inside the tail feathers',
        'On the wingtips',
        'Inside the beak',
      ],
      correctIndex: 0,
      explanation:
        'Spongy subcutaneous air sacs inflate before impact to cushion ~15–20 g shock across the torso.',
      kameContext: 'Cape Gannet subcutaneous chest/neck airbags.',
    },
    {
      id: 'animal-gannet_airbags-q2',
      prompt: 'How strong is the deceleration force cushioned by a Cape Gannet’s airbags at ~98 km/h?',
      options: ['~15–20 g', '1 g', '0.1 g', '500 g'],
      correctIndex: 0,
      explanation:
        'The airbags spread the ~15–20 g water-impact pulse safely across the bird’s body.',
      kameContext: 'Cape Gannet 15-20 g impact cushioning.',
    },
  ],
  gannet_beak_skull: [
    {
      id: 'animal-gannet_beak_skull-q1',
      prompt: 'How does a Cape Gannet breathe if its external nostrils are permanently sealed shut?',
      options: [
        'Through the corners of its mouth',
        'Through gills',
        'Through its wings',
        'Through its eyes',
      ],
      correctIndex: 0,
      explanation:
        'Sealed nares prevent 100 km/h water from blasting into the skull; air enters at the mouth corners.',
      kameContext: 'Cape Gannet sealed nostrils and mouth-corner breathing.',
    },
    {
      id: 'animal-gannet_beak_skull-q2',
      prompt: 'What protects a Cape Gannet’s eyes while still letting it see sardines underwater?',
      options: [
        'A clear third eyelid that snaps shut as underwater goggles',
        'Sunglasses',
        'Echolocation',
        'Closing eyes completely',
      ],
      correctIndex: 0,
      explanation:
        'A transparent nictitating membrane shields the eye at impact and sharpens underwater focus.',
      kameContext: 'Cape Gannet clear third eyelid.',
    },
  ],
  gannet_wings: [
    {
      id: 'animal-gannet_wings-q1',
      prompt: 'What shape do a Cape Gannet’s 1.75 m wings take halfway down the plunge to steer?',
      options: [
        'An M-shape to fine-tune steering before locking razor-straight at impact',
        'Fully spread wide at impact',
        'Tucked backward like a parachute',
        'Spinning like a propeller',
      ],
      correctIndex: 0,
      explanation:
        'The M-tuck adjusts trajectory toward the shifting baitball before final spear lock.',
      kameContext: 'Cape Gannet M-tuck steering and spear lock.',
    },
    {
      id: 'animal-gannet_wings-q2',
      prompt: 'How does a Cape Gannet use its wings once deep inside its bubble cone?',
      options: [
        'It opens and beats them underwater like penguin flippers down to 12 m',
        'It keeps them locked shut',
        'It drops them',
        'It uses them as sails',
      ],
      correctIndex: 0,
      explanation:
        'Dual-mode wings switch from aerial darts to underwater flippers to chase sardines.',
      kameContext: 'Cape Gannet underwater flipper propulsion.',
    },
  ],
  gannet_baitball: [
    {
      id: 'animal-gannet_baitball-q1',
      prompt: 'What water temperature characterizes South Africa’s Wild Coast Sardine Run corridor?',
      options: ['Cool ~17°C coastal counter-current', '0°C', '35°C', '-2°C'],
      correctIndex: 0,
      explanation:
        'Every May–July, a ~17°C corridor opens inside the warm Agulhas Current, funneling billions of sardines.',
      kameContext: 'Wild Coast 17°C Sardine Run corridor.',
    },
    {
      id: 'animal-gannet_baitball-q2',
      prompt: 'Who herds the migrating sardines into dense surface baitballs?',
      options: ['Common dolphins', 'Polar bears', 'Yeti crabs', 'Leatherbacks'],
      correctIndex: 0,
      explanation:
        'Common dolphins corral sardines upward, creating prime targets for plunge-diving gannets.',
      kameContext: 'Common dolphins herding Sardine Run baitballs.',
    },
  ],
  dolphin_ring_maker: [
    {
      id: 'animal-dolphin_ring_maker-q1',
      prompt: 'How wide is the circular mud curtain whipped up by a Florida Bay ring-maker dolphin?',
      options: ['Roughly 3 to 14 meters across', '100 meters across', '30 cm across', '1 km across'],
      correctIndex: 0,
      explanation:
        'Beating its flukes against the 0.3–1.0 m bottom raises a ~3–14 m silt ring.',
      kameContext: 'Dolphin mud-ring diameter (3-14 m).',
    },
    {
      id: 'animal-dolphin_ring_maker-q2',
      prompt: 'What structures let a Bottlenose Dolphin focus and receive echolocation clicks?',
      options: [
        'Fatty melon lens (outgoing) and mandibular jaw fats + pan bone (incoming)',
        'Horn tusk',
        'Baleen plates',
        'Swim bladder',
      ],
      correctIndex: 0,
      explanation:
        'Sound leaves through the melon and returns through the fat-filled lower jaw and thin pan bone.',
      kameContext: 'Bottlenose Dolphin melon and pan-bone acoustics.',
    },
  ],
  dolphin_catcher: [
    {
      id: 'animal-dolphin_catcher-q1',
      prompt: 'Where do catcher podmates wait during a mud-ring hunt?',
      options: [
        'Lined up around the outside of the mud curtain with open mouths',
        'Inside the center of the ring',
        'On dry land',
        '50 m deep',
      ],
      correctIndex: 0,
      explanation:
        'Catcher podmates station themselves along the outer perimeter to snap up leaping mullet.',
      kameContext: 'Catcher podmates outside the mud ring.',
    },
    {
      id: 'animal-dolphin_catcher-q2',
      prompt: 'What kind of teeth help a Bottlenose Dolphin grip slippery airborne mullet?',
      options: ['Conical interlocking teeth', 'Baleen plates', 'Flat molars', 'Lobed krill-sieve teeth'],
      correctIndex: 0,
      explanation:
        'Conical teeth snap shut cleanly on leaping fish in mid-air.',
      kameContext: 'Bottlenose Dolphin conical teeth.',
    },
  ],
  dolphin_leaping_mullet: [
    {
      id: 'animal-dolphin_leaping_mullet-q1',
      prompt: 'Why do schooling mullet leap into the air when surrounded by a mud ring?',
      options: [
        'Startled by the closing carbonate silt curtain, they jump over the murky barrier to escape',
        'They are hunting birds',
        'They breathe air',
        'They are cold',
      ],
      correctIndex: 0,
      explanation:
        'Dolphins exploit the mullet’s natural instinct to jump over surface obstacles.',
      kameContext: 'Mullet jumping reflex over mud curtains.',
    },
    {
      id: 'animal-dolphin_leaping_mullet-q2',
      prompt: 'In what habitat do Florida Bay mullet school?',
      options: [
        'Shallow 0.3–1.0 m turtle-grass and carbonate mud banks',
        '2,000 m abyssal vents',
        'Antarctic fast ice',
        'Open 4,000 m ocean',
      ],
      correctIndex: 0,
      explanation:
        'Warm ~26°C shallow seagrass banks in Florida Bay host dense mullet schools.',
      kameContext: 'Florida Bay shallow seagrass mullet habitat.',
    },
  ],
  dolphin_mud_curtain: [
    {
      id: 'animal-dolphin_mud_curtain-q1',
      prompt: 'What creates Florida Bay’s pale, powdery carbonate mud?',
      options: [
        'Crushed shells and tiny chalky algae (Penicillus)',
        'Black volcanic ash',
        'Glacial rock flour',
        'Whale bones',
      ],
      correctIndex: 0,
      explanation:
        'Calcium-carbonate fragments from shells and Penicillus algae form fine silt that whips easily into a dense wall.',
      kameContext: 'Penicillus algae and crushed-shell carbonate mud.',
    },
    {
      id: 'animal-dolphin_mud_curtain-q2',
      prompt: 'How does thick suspended mud affect high-frequency echolocation clicks?',
      options: [
        'It scatters high-frequency clicks',
        'It makes them louder',
        'It turns them into blue light',
        'It has zero effect',
      ],
      correctIndex: 0,
      explanation:
        'Dense silt clouds scatter high-frequency sonar, so catcher dolphins rely on vision at the surface.',
      kameContext: 'Acoustic scattering in carbonate mud clouds.',
    },
  ],
};

export const CETACEAN_STICKER_META: Record<string, SpeciesStickerMeta> = {
  orca_wave_pod: {
    key: 'orca_wave_pod',
    name: 'Type B1 Orca Pod',
    emoji: '🐋',
    zoneLabel: 'Antarctic Pack Ice • 0–15 m',
    relatedExperiences: [{ id: 'orca_wave_wash', label: 'Orca Wave-Wash' }],
  },
  orca_wave_seal: {
    key: 'orca_wave_seal',
    name: 'Weddell Seal (Floe)',
    emoji: '🦭',
    zoneLabel: 'Pack-Ice Floe → Fast Ice',
    relatedExperiences: [
      { id: 'orca_wave_wash', label: 'Orca Wave-Wash' },
      { id: 'weddell', label: 'Weddell Seal Dive' },
    ],
  },
  orca_wave_crest: {
    key: 'orca_wave_crest',
    name: 'Constructive Wave Crest',
    emoji: '🌊',
    zoneLabel: 'Surface-Gravity Wave • +2.4 m',
    relatedExperiences: [{ id: 'orca_wave_wash', label: 'Orca Wave-Wash' }],
  },
  orca_wave_floe: {
    key: 'orca_wave_floe',
    name: 'Tabular Ice Floe',
    emoji: '🧊',
    zoneLabel: 'Sea Ice • ~90% Submerged',
    relatedExperiences: [{ id: 'orca_wave_wash', label: 'Orca Wave-Wash' }],
  },
  bluewhale_pouch: {
    key: 'bluewhale_pouch',
    name: 'Pleated Throat Pouch',
    emoji: '🎈',
    zoneLabel: 'Lunge Engulfment • ~6 s',
    relatedExperiences: [{ id: 'blue_whale_gulp', label: 'Blue Whale Gulp' }],
  },
  bluewhale_baleen: {
    key: 'bluewhale_baleen',
    name: 'Keratin Baleen Sieve',
    emoji: '🪮',
    zoneLabel: 'Filtration • ~300 Plates/Side',
    relatedExperiences: [
      { id: 'blue_whale_gulp', label: 'Blue Whale Gulp' },
      { id: 'bubble_net', label: 'Humpback Bubble-Net' },
    ],
  },
  bluewhale_krill: {
    key: 'bluewhale_krill',
    name: 'California Current Krill',
    emoji: '🦐',
    zoneLabel: 'Channel Islands • ~140 m',
    relatedExperiences: [{ id: 'blue_whale_gulp', label: 'Blue Whale Gulp' }],
  },
  bluewhale_heart: {
    key: 'bluewhale_heart',
    name: 'Blue Whale Heart',
    emoji: '❤️',
    zoneLabel: 'Dive ~2 bpm • Surface ~37 bpm',
    relatedExperiences: [{ id: 'blue_whale_gulp', label: 'Blue Whale Gulp' }],
  },
  gannet_airbags: {
    key: 'gannet_airbags',
    name: 'Cape Gannet Airbags',
    emoji: '🛡️',
    zoneLabel: 'Impact Cushion • ~15–20 g',
    relatedExperiences: [{ id: 'gannet_plunge_dive', label: 'Cape Gannet Plunge' }],
  },
  gannet_beak_skull: {
    key: 'gannet_beak_skull',
    name: 'Conical Spear-Beak',
    emoji: '🎯',
    zoneLabel: 'Sealed Nostrils • ~98 km/h',
    relatedExperiences: [{ id: 'gannet_plunge_dive', label: 'Cape Gannet Plunge' }],
  },
  gannet_wings: {
    key: 'gannet_wings',
    name: 'Dual-Mode Gannet Wings',
    emoji: '🪽',
    zoneLabel: '1.75 m Span • Air & Sea',
    relatedExperiences: [{ id: 'gannet_plunge_dive', label: 'Cape Gannet Plunge' }],
  },
  gannet_baitball: {
    key: 'gannet_baitball',
    name: 'Sardine Run Baitball',
    emoji: '🐟',
    zoneLabel: 'Wild Coast • 17°C • 0–14 m',
    relatedExperiences: [{ id: 'gannet_plunge_dive', label: 'Cape Gannet Plunge' }],
  },
  dolphin_ring_maker: {
    key: 'dolphin_ring_maker',
    name: 'Ring-Maker Dolphin',
    emoji: '🐬',
    zoneLabel: 'Florida Bay • 0.3–1.0 m',
    relatedExperiences: [{ id: 'dolphin_mud_ring', label: 'Dolphin Mud-Ring' }],
  },
  dolphin_catcher: {
    key: 'dolphin_catcher',
    name: 'Perimeter Catcher Dolphin',
    emoji: '🎯',
    zoneLabel: 'Outside Silt Curtain • 0–1 m',
    relatedExperiences: [{ id: 'dolphin_mud_ring', label: 'Dolphin Mud-Ring' }],
  },
  dolphin_leaping_mullet: {
    key: 'dolphin_leaping_mullet',
    name: 'Leaping Mullet',
    emoji: '🐟',
    zoneLabel: 'Florida Bay Shallows • 0–1 m',
    relatedExperiences: [{ id: 'dolphin_mud_ring', label: 'Dolphin Mud-Ring' }],
  },
  dolphin_mud_curtain: {
    key: 'dolphin_mud_curtain',
    name: 'Carbonate Mud Curtain',
    emoji: '🌫️',
    zoneLabel: 'Florida Bay • 0.3–1.0 m',
    relatedExperiences: [{ id: 'dolphin_mud_ring', label: 'Dolphin Mud-Ring' }],
  },
};
