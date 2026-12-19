import type { ExperienceId } from '../passportStore.js';
import type { QuizQuestion, SpeciesStickerMeta } from './types.js';

export const PELAGIC_HUNTERS_EPISODE_QUIZZES: Partial<Record<ExperienceId, readonly QuizQuestion[]>> = {
  thresher_whip: [
    {
      id: 'thresher_whip-q1',
      prompt: 'How does a Pelagic Thresher Shark stun multiple sardines at once?',
      options: [
        'It stalls on its pectoral fins and whips its scythe-like tail overhead at nearly 80 km/h',
        'It blasts 230 dB sonar clicks',
        'It stings them with tentacles',
        'It builds a mud ring',
      ],
      correctIndex: 0,
      explanation:
        'Using its broad pectoral fins as a brake, the shark coils its spine and snaps its long upper caudal lobe overhead.',
      kameContext: 'Pelagic Thresher Shark ~80 km/h overhead caudal tail whip.',
    },
    {
      id: 'thresher_whip-q2',
      prompt: 'What physical phenomenon appears as a crescent of tiny bubbles at the whip’s tip?',
      options: [
        'Cavitation—rapid pressure drop briefly vaporizes seawater into collapsing shockwave bubbles',
        'Boiling from hydrothermal heat',
        'Whale blowhole air',
        'Photosynthesis',
      ],
      correctIndex: 0,
      explanation:
        'At ~80 km/h underwater, low pressure around the tail tip triggers cavitation bubbles that collapse with a stun shockwave.',
      kameContext: 'Cavitation bubble crescent during thresher tail-whip.',
    },
    {
      id: 'thresher_whip-q3',
      prompt: 'What role do the Thresher Shark’s large pectoral fins play right before the whip?',
      options: [
        'They act as a hydrofoil brake to stall forward lunge speed and pivot the tail overhead',
        'They glow in the dark',
        'They chew sardines',
        'They store air',
      ],
      correctIndex: 0,
      explanation:
        'Dropping its pectoral fins halts forward momentum so the shark can whip its caudal fin vertically over its head.',
      kameContext: 'Thresher pectoral-fin braking before tail slap.',
    },
    {
      id: 'thresher_whip-q4',
      prompt: 'How long is a Pelagic Thresher Shark’s upper tail lobe compared to its body?',
      options: [
        'Nearly half its total body length',
        'Only 5 cm long',
        'Shorter than its snout',
        'Equal to its pectoral fin',
      ],
      correctIndex: 0,
      explanation:
        'The scythe-shaped upper caudal lobe makes up nearly half the shark’s length, acting like a living bullwhip.',
      kameContext: 'Thresher Shark elongated scythe caudal fin.',
    },
    {
      id: 'thresher_whip-q5',
      prompt: 'At what depth range does the Pelagic Thresher episode take place near Pescador Island?',
      options: ['10–25 m sunlit water column', '1,800 m abyssal plain', '0.3 m mud flats', '2,400 m vents'],
      correctIndex: 0,
      explanation:
        'Steep coral drop-offs and cleaning seamounts draw Pelagic Threshers into 10–25 m water to hunt sardine baitballs.',
      kameContext: 'Pescador Island 10-25 m thresher hunting zone.',
    },
    {
      id: 'thresher_whip-q6',
      prompt: 'Why is a single overhead tail whip more efficient than chasing sardines one by one?',
      options: [
        'Shockwaves and direct strikes stun several schooling sardines in one pass',
        'Sardines swim into the shark’s gills',
        'It freezes the baitball',
        'It scares away dolphins',
      ],
      correctIndex: 0,
      explanation:
        'Stunning multiple fish at once lets the shark turn around and pick off motionless sardines easily.',
      kameContext: 'Multi-fish stunning efficiency of thresher tail whips.',
    },
    {
      id: 'thresher_whip-q7',
      prompt: 'What happens first before the Thresher Shark commits to a whip strike?',
      options: [
        'It circles the sardine baitball to herd fish into a tighter cluster',
        'It buries in sand',
        'It basks on black lava',
        'It sleeps vertically',
      ],
      correctIndex: 0,
      explanation:
        'Circling compacts the baitball so the overhead whip hits a dense target.',
      kameContext: 'Thresher Shark circling to compact sardine baitballs.',
    },
    {
      id: 'thresher_whip-q8',
      prompt: 'Which side of the shark’s body does the tail whip travel during a strike?',
      options: [
        'Overhead—arching vertically above the shark’s head',
        'Straight downward into sand',
        'Sideways like a sawfish only',
        'It detaches',
      ],
      correctIndex: 0,
      explanation:
        'Pelagic Threshers uniquely whip their tail vertically overhead (dorso-ventrally) rather than side-to-side.',
      kameContext: 'Overhead vertical trajectory of Pelagic Thresher whip.',
    },
    {
      id: 'thresher_whip-q9',
      prompt: 'Why do Pelagic Threshers also visit sunlit seamounts like Pescador Island?',
      options: [
        'For cleaner fish stations alongside hunting baitballs',
        'To lay eggs on coral',
        'To breathe air',
        'To eat kelp',
      ],
      correctIndex: 0,
      explanation:
        'Cleaning stations on sunlit seamounts attract pelagic threshers up from deeper offshore waters.',
      kameContext: 'Seamount cleaning stations and thresher visits.',
    },
    {
      id: 'thresher_whip-q10',
      prompt: 'What happens to the sardines caught in the cavitation shockwave?',
      options: [
        'They are stunned or disoriented, floating motionless for easy capture',
        'They swim faster',
        'They turn into eels',
        'They sink to 2,000 m',
      ],
      correctIndex: 0,
      explanation:
        'The combined tail-tip impact and cavitation shockwave immobilize nearby sardines.',
      kameContext: 'Thresher cavitation shockwave stunning sardines.',
    },
  ],
  swordfish_bullet_time: [
    {
      id: 'swordfish_bullet_time-q1',
      prompt: 'How does a Swordfish see fast-moving squid clearly in 9°C Midnight Zone water?',
      options: [
        'A specialized eye-muscle heater keeps its eyes and brain ~12°C warmer than the 9°C sea',
        'It uses 230 dB sonar',
        'Its entire body stays at 37°C',
        'It has 16 color channels',
      ],
      correctIndex: 0,
      explanation:
        'Modified superior rectus eye-muscle cells burn energy as heat, warming the retina and brain ~10–15°C above ambient water.',
      kameContext: 'Swordfish cranial/ocular heater warming eyes ~12°C above 9°C water.',
    },
    {
      id: 'swordfish_bullet_time-q2',
      prompt: 'How much better can a Swordfish’s warmed retina track rapid motion ("bullet-time")?',
      options: ['Up to ~10× faster temporal resolution than cold eyes', '2× slower', 'No difference', '100× slower'],
      correctIndex: 0,
      explanation:
        'Warm retinal cells fire far faster, giving the swordfish up to ~10× higher flicker-fusion / motion resolution so darting squid look like slow motion!',
      kameContext: 'Swordfish ~10× faster visual temporal resolution.',
    },
    {
      id: 'swordfish_bullet_time-q3',
      prompt: 'How does a Swordfish use its flat, smooth-edged sword to catch squid?',
      options: [
        'It swings the flat sword sideways to slash and stun agile squid',
        'It spears whales',
        'It digs in mud',
        'It uses it as a snorkel',
      ],
      correctIndex: 0,
      explanation:
        'Quick lateral slashes with its flat bill stun or disable squid before swallowing.',
      kameContext: 'Swordfish sideways bill slash.',
    },
    {
      id: 'swordfish_bullet_time-q4',
      prompt: 'What is the daily vertical pattern of tagged Swordfish in the Straits of Florida?',
      options: [
        'Dive to 300–600 m at sunrise and rise near the surface at night, following squid',
        'Stay at 0 m all day',
        'Stay on the 2,000 m seafloor permanently',
        'Only swim in winter',
      ],
      correctIndex: 0,
      explanation:
        'Swordfish track diel-migrating squid—plunging into cold 300–600 m twilight/midnight by day and rising at dusk.',
      kameContext: 'Swordfish 300-600 m daily vertical dives.',
    },
    {
      id: 'swordfish_bullet_time-q5',
      prompt: 'Does a Swordfish heat its entire body like a mammal, or only its eyes and brain?',
      options: [
        'Only its eyes and brain—the rest of the body runs close to ambient cold water temperature',
        'Its entire body stays at 38°C',
        'Only its tail',
        'Neither',
      ],
      correctIndex: 0,
      explanation:
        'Regional cranial endothermy saves huge energy by warming just the eyes and brain.',
      kameContext: 'Swordfish selective cranial endothermy vs cold body.',
    },
    {
      id: 'swordfish_bullet_time-q6',
      prompt: 'What tissue was evolutionarily repurposed to become the Swordfish’s eye heater?',
      options: [
        'Modified extraocular eye-muscle tissue packed with mitochondria',
        'Blubber',
        'Baleen',
        'Gill arches',
      ],
      correctIndex: 0,
      explanation:
        'A brown-fat-like modified eye muscle generates heat without contracting.',
      kameContext: 'Modified eye-muscle heater organ in Swordfish.',
    },
    {
      id: 'swordfish_bullet_time-q7',
      prompt: 'What keeps heat from escaping the Swordfish’s warmed eyes into cold 9°C seawater?',
      options: [
        'A counter-current heat exchanger (rete mirabile) and insulating fat around the eye socket',
        'Feathers',
        'A bony shell',
        'Boiling blood',
      ],
      correctIndex: 0,
      explanation:
        'Vascular heat exchangers trap warmth inside the eye and optic nerve.',
      kameContext: 'Swordfish ocular heat-retention rete.',
    },
    {
      id: 'swordfish_bullet_time-q8',
      prompt: 'Why is the Straits of Florida a dramatic place to watch Swordfish dives?',
      options: [
        'The warm Gulf Stream sits directly above cold 9°C deep water, creating a steep temperature drop',
        'It is covered in fast ice',
        'It is 1 m deep',
        'There are no squid',
      ],
      correctIndex: 0,
      explanation:
        'Plunging through the Gulf Stream thermocline drops water temperature sharply within a few hundred meters.',
      kameContext: 'Straits of Florida Gulf Stream thermal drop.',
    },
    {
      id: 'swordfish_bullet_time-q9',
      prompt: 'How big are a Swordfish’s eyes?',
      options: [
        'Giant—roughly grapefruit-sized to gather dim Twilight/Midnight Zone light',
        'Microscopic',
        'Pinhead-sized',
        'It has no eyes',
      ],
      correctIndex: 0,
      explanation:
        'Huge light-gathering eyes paired with the thermal heater make Swordfish formidable deep-water visual hunters.',
      kameContext: 'Swordfish giant light-gathering eyes.',
    },
    {
      id: 'swordfish_bullet_time-q10',
      prompt: 'Why would a cold-eyed predator struggle to catch darting squid at 500 m?',
      options: [
        'Cold retinas process motion frames slowly, making fast squid blur away',
        'Squid only move in winter',
        'Cold eyes freeze solid',
        'Squid emit 200 V shocks',
      ],
      correctIndex: 0,
      explanation:
        'Low temperatures slow retinal chemical reactions; heating the eye restores crisp high-frame-rate vision.',
      kameContext: 'Cold vs warm retinal motion tracking.',
    },
  ],
  hammerhead_breath_hold: [
    {
      id: 'hammerhead_breath_hold-q1',
      prompt: 'How does a Scalloped Hammerhead keep its muscles warm at 800 m in 4.8°C water without blubber?',
      options: [
        'It clamps its 5 gill slits shut—turning its body into a living thermos',
        'It uses an eye heater',
        'It swims at 110 km/h',
        'It swallows hot vent water',
      ],
      correctIndex: 0,
      explanation:
        'Sealing all 5 gill slits stops freezing 4.8°C water from chilling blood across paper-thin gill lamellae!',
      kameContext: 'Scalloped Hammerhead gill-closing "living thermos" dive.',
    },
    {
      id: 'hammerhead_breath_hold-q2',
      prompt: 'When does a diving Scalloped Hammerhead chill sharpest during its 800 m dive?',
      options: [
        'At ~290 m on the way UP, when low oxygen forces its gills back open in 11.5°C water',
        'At 0 m before diving',
        'At the very bottom (800 m)',
        'Never',
      ],
      correctIndex: 0,
      explanation:
        'While gills are clamped shut at 800 m, core temperature drops < 0.1°C; opening gills at ~290 m on ascent floods cold water over the blood.',
      kameContext: 'Hammerhead ~290 m ascent chill when gills reopen.',
    },
    {
      id: 'hammerhead_breath_hold-q3',
      prompt: 'How warm does the Hammerhead’s core stay at 800 m compared to the 4.8°C abyss?',
      options: ['~25.4°C core (+20.6°C warmer than the surrounding 4.8°C water)', '5°C', '0°C', '40°C'],
      correctIndex: 0,
      explanation:
        'Breath-holding preserves ~25.4°C surface warmth all the way down to 800 m.',
      kameContext: 'Hammerhead 25.4°C core vs 4.8°C water (+20.6°C ΔT).',
    },
    {
      id: 'hammerhead_breath_hold-q4',
      prompt: 'What two sensory advantages does the scalloped T-bar cephalofoil ("hammer") provide?',
      options: [
        '~42° forward binocular vision overlap and wide-spread Ampullae of Lorenzini electro-pores (5 nV/cm)',
        'Echolocation clicks and tusks',
        'Baleen and airbags',
        'Mud stirring',
      ],
      correctIndex: 0,
      explanation:
        'The wide hammer improves depth perception and sweeps a broad electro-sensory wing to pinpoint squid within 1 m.',
      kameContext: 'Hammerhead 42° binocular cone and 5 nV/cm electro-pores.',
    },
    {
      id: 'hammerhead_breath_hold-q5',
      prompt: 'Above what depth does the Hammerhead clamp its 5 gill slits shut on descent?',
      options: ['Below ~90 m', 'At 0 m only', 'At 2,000 m', 'Never'],
      correctIndex: 0,
      explanation:
        'Passing ~90 m into cooler water, the shark seals its gill slits to lock in surface heat.',
      kameContext: 'Hammerhead gill closure below ~90 m.',
    },
    {
      id: 'hammerhead_breath_hold-q6',
      prompt: 'What prey does the Scalloped Hammerhead hunt at 780–800 m off Oahu?',
      options: ['Deep-sea Jewel Squid (Histioteuthis)', 'Kelp', 'Mullet', 'Penguins'],
      correctIndex: 0,
      explanation:
        'In pitch-black midnight water, it tracks faint squid bioluminescence and close-range bioelectric fields.',
      kameContext: 'Hammerhead hunting Deep-Sea Jewel Squid at 800 m.',
    },
    {
      id: 'hammerhead_breath_hold-q7',
      prompt: 'Why would normal continuous gill breathing fail at 800 m in 4.8°C water?',
      options: [
        'Pumping 4.8°C water across thin gill membranes would chill the shark’s blood and muscles in minutes',
        'There is no oxygen at 800 m',
        'Gills freeze solid',
        'Water is too salty',
      ],
      correctIndex: 0,
      explanation:
        'Gills are massive heat exchangers; clamping them shut prevents rapid convective heat loss.',
      kameContext: 'Why gill closure prevents rapid cooling at depth.',
    },
    {
      id: 'hammerhead_breath_hold-q8',
      prompt: 'How does the Hammerhead detect a Jewel Squid once it closes within 1 meter?',
      options: [
        'Cephalofoil electro-pores sense the squid’s ~5 nV/cm muscle bioelectric dipole',
        '230 dB sonar',
        'Whiskers',
        'Tail slap',
      ],
      correctIndex: 0,
      explanation:
        'Long-range hunting uses bioluminescence and wakes, then close-range (< 1 m) locks onto electric fields.',
      kameContext: 'Hammerhead close-range <1 m electro-reception.',
    },
    {
      id: 'hammerhead_breath_hold-q9',
      prompt: 'What happens once the Hammerhead climbs back into 26°C Oahu surface water?',
      options: [
        'Open gills recharge oxygen and rewarm its chilled blood',
        'It crawls onto lava',
        'It closes its gills permanently',
        'It freezes',
      ],
      correctIndex: 0,
      explanation:
        'Warm surface water restores both oxygen and core temperature before the next plunge.',
      kameContext: 'Hammerhead surface recharge and rewarming.',
    },
    {
      id: 'hammerhead_breath_hold-q10',
      prompt: 'How many gill slits does a Scalloped Hammerhead clamp shut on each side?',
      options: ['5 paired gill slits', '1 gill slit', '12 gill slits', 'None'],
      correctIndex: 0,
      explanation:
        'All 5 paired gill slits seal tight during the breath-hold dive.',
      kameContext: 'Hammerhead 5 paired gill slits.',
    },
  ],
  sailfish_invisible_sword: [
    {
      id: 'sailfish_invisible_sword-q1',
      prompt: 'What is the Sailfish’s real hunting superpower instead of the mythical "110 km/h" speed?',
      options: [
        'Stealthy bill insertion into sardine schools, ~13 g sideways slashes, and turn-taking pack teamwork',
        '200 V electric shocks',
        '2,000 m dives',
        'Bubble nets',
      ],
      correctIndex: 0,
      explanation:
        'Its needle-thin bill slips unnoticed among sardines, then whips sideways at ~6 m/s and ~13 g while packmates take turns.',
      kameContext: 'Sailfish stealth bill, ~13 g slash, and pack teamwork.',
    },
    {
      id: 'sailfish_invisible_sword-q2',
      prompt: 'Why do Sailfish packs include both "lefties" and "righties"?',
      options: [
        'Many individuals favor slashing from one side—wearing micro-teeth on that side of the bill—so a mixed pack keeps pressure on the baitball',
        'Left-handed fish cannot swim straight',
        'Only males slash right',
        'They switch fins every minute',
      ],
      correctIndex: 0,
      explanation:
        'Individual lateralization shows up as asymmetrical wear on bill micro-teeth!',
      kameContext: 'Sailfish left/right lateralization and bill micro-tooth wear.',
    },
    {
      id: 'sailfish_invisible_sword-q3',
      prompt: 'What role does raising the tall dorsal sail and pelvic fins play during a Sailfish attack?',
      options: [
        'Acts as a stabilizing control surface so the thin bill hits more accurately',
        'Catches wind above water',
        'Frightens whales',
        'Breathes air',
      ],
      correctIndex: 0,
      explanation:
        'Raising the tall dorsal sail steadies the body against side-slip when whipping the bill sideways.',
      kameContext: 'Sailfish dorsal sail hydrodynamic stabilization.',
    },
    {
      id: 'sailfish_invisible_sword-q4',
      prompt: 'How often does a single Sailfish slash end in an immediate catch vs. wounding fish?',
      options: [
        'A slash catches ~1 in 10 directly, but wounds/slows several sardines for the next hunter in the pack',
        '100% catch rate every time',
        'Zero effect',
        'They only eat plankton',
      ],
      correctIndex: 0,
      explanation:
        'Even when a slash misses a direct grab (tap ~1 in 3, overall ~1 in 4), knocked scales and injuries slow prey for packmates.',
      kameContext: 'Sailfish tap (~1 in 3) vs slash (~1 in 10) and pack benefit.',
    },
    {
      id: 'sailfish_invisible_sword-q5',
      prompt: 'How fast does the tip of a Sailfish’s bill accelerate during a sideways whip?',
      options: ['Tip ~6 m/s at ~13 g peak acceleration', '0.1 m/s', '100 m/s', '1,000 g'],
      correctIndex: 0,
      explanation:
        'Fast lateral head flicks whip the serrated bill tip at ~6 m/s (~13 g) right through dense sardinella.',
      kameContext: 'Sailfish bill tip ~6 m/s and ~13 g acceleration.',
    },
    {
      id: 'sailfish_invisible_sword-q6',
      prompt: 'Why don’t Round Sardinella scatter before the Sailfish’s bill gets inside the school?',
      options: [
        'The needle-thin bill presents a tiny silhouette ("invisible sword") that slips in without alarming prey',
        'Sardines are blind',
        'Sailfish glow like sardines',
        'Sardines are frozen',
      ],
      correctIndex: 0,
      explanation:
        'The slender bill reaches strike position before the baitball’s escape wave triggers.',
      kameContext: 'Sailfish "invisible sword" stealth approach.',
    },
    {
      id: 'sailfish_invisible_sword-q7',
      prompt: 'Where did scientists film this turn-taking Sailfish pack behavior?',
      options: [
        '30–70 km off Cancún and Isla Mujeres, Mexico, at the surface (0–5 m)',
        'Antarctica',
        'Puget Sound',
        'Upper Spencer Gulf',
      ],
      correctIndex: 0,
      explanation:
        'Every winter, Round Sardinella gather off Cancún/Isla Mujeres, drawing coordinated Sailfish packs.',
      kameContext: 'Cancún / Isla Mujeres winter Sailfish hunting grounds.',
    },
    {
      id: 'sailfish_invisible_sword-q8',
      prompt: 'What kind of sardines are the Sailfish herding at the surface?',
      options: ['Round Sardinella (~19 cm)', 'Antarctic Silverfish', 'Greenland Halibut', 'Lanternfish'],
      correctIndex: 0,
      explanation:
        'Sailfish packs cut small groups of ~19 cm Round Sardinella away from the main school and pin them against the surface.',
      kameContext: 'Round Sardinella (~19 cm) prey.',
    },
    {
      id: 'sailfish_invisible_sword-q9',
      prompt: 'How do Sailfish packs keep a small sardine ball from escaping downward?',
      options: [
        'They herd and pin the school against the bright 0–5 m ocean surface',
        'They build a mud ring',
        'They blow bubbles',
        'They freeze the water',
      ],
      correctIndex: 0,
      explanation:
        'The air-water surface acts as a ceiling while circling sailfish take turns attacking.',
      kameContext: 'Pinning sardine baitballs against the surface.',
    },
    {
      id: 'sailfish_invisible_sword-q10',
      prompt: 'How do Sailfish use their bill differently when tapping vs. slashing?',
      options: [
        'A precise tap targets one sardine (~1 in 3 catch); a wide slash wounds multiple fish at once',
        'They never tap',
        'They chew with the bill',
        'They only poke rocks',
      ],
      correctIndex: 0,
      explanation:
        'Both tactics work together in a pack hunt, wounding fish and picking off isolated targets.',
      kameContext: 'Sailfish tap vs slash hunting tactics.',
    },
  ],
};

export const PELAGIC_HUNTERS_ANIMAL_QUIZZES: Record<string, readonly QuizQuestion[]> = {
  thresher_tail: [
    {
      id: 'animal-thresher_tail-q1',
      prompt: 'How fast does a Pelagic Thresher Shark’s scythe tail whip overhead?',
      options: ['Nearly 80 km/h', '5 km/h', '200 km/h', '1 km/h'],
      correctIndex: 0,
      explanation:
        'Its elongated upper caudal lobe snaps overhead at nearly 80 km/h to stun sardines.',
      kameContext: 'Thresher tail ~80 km/h whip speed.',
    },
    {
      id: 'animal-thresher_tail-q2',
      prompt: 'How long is the Thresher’s upper caudal lobe relative to its body?',
      options: ['Nearly half its total body length', '5 cm', '10% of body length', '2× longer than a whale'],
      correctIndex: 0,
      explanation:
        'The whip-like upper tail fin accounts for roughly half of the shark’s total length.',
      kameContext: 'Thresher caudal fin proportion.',
    },
  ],
  thresher_cavitation: [
    {
      id: 'animal-thresher_cavitation-q1',
      prompt: 'What causes the crescent of bubbles at the tip of a Thresher’s tail whip?',
      options: [
        'Cavitation—extreme speed drops water pressure low enough to form collapsing vapor bubbles',
        'Whale breath',
        'Vent gas',
        'Salt crystals',
      ],
      correctIndex: 0,
      explanation:
        'Collapsing cavitation bubbles release a sharp pressure shockwave that helps stun nearby fish.',
      kameContext: 'Thresher tail cavitation shockwave.',
    },
    {
      id: 'animal-thresher_cavitation-q2',
      prompt: 'How does cavitation help the Thresher Shark catch sardines?',
      options: [
        'The collapse shockwave stuns multiple fish around the tail tip',
        'It cooks the fish',
        'It lifts the shark into the sky',
        'It scares away light',
      ],
      correctIndex: 0,
      explanation:
        'Even sardines missed by direct tail contact can be immobilized by the shockwave.',
      kameContext: 'Cavitation stunning multiple sardines.',
    },
  ],
  thresher_pectorals: [
    {
      id: 'animal-thresher_pectorals-q1',
      prompt: 'Why does the Pelagic Thresher drop its broad pectoral fins mid-lunge?',
      options: [
        'To brake forward momentum and pivot its spine for an overhead tail whip',
        'To dig in sand',
        'To clap for fish',
        'To cool its eyes',
      ],
      correctIndex: 0,
      explanation:
        'Braking with the pectoral fins converts forward speed into a vertical whip.',
      kameContext: 'Thresher pectoral-fin braking mechanics.',
    },
    {
      id: 'animal-thresher_pectorals-q2',
      prompt: 'What happens to the Thresher’s spine right after the pectoral brake?',
      options: [
        'It coils and snaps the tail vertically overhead',
        'It goes rigid and sinks',
        'It swims backward',
        'It rolls upside down',
      ],
      correctIndex: 0,
      explanation:
        'Stopping forward travel lets the flexible spine whip the caudal fin over the head.',
      kameContext: 'Thresher spine coil during overhead whip.',
    },
  ],
  thresher_baitball: [
    {
      id: 'animal-thresher_baitball-q1',
      prompt: 'Why do sardines pack into a tight baitball around Pescador Island?',
      options: [
        'Group defense against predators, though a Thresher’s tail whip turns density against them',
        'To sleep',
        'To warm the ocean',
        'To eat coral',
      ],
      correctIndex: 0,
      explanation:
        'Tight schooling confuses single-target hunters, but overhead tail whips can stun several fish at once.',
      kameContext: 'Sardine baitball vs Thresher tail-whip.',
    },
    {
      id: 'animal-thresher_baitball-q2',
      prompt: 'At what depth do Pelagic Threshers ambush baitballs off Pescador Island?',
      options: ['10–25 m', '2,000 m', '0.5 m', '500 m'],
      correctIndex: 0,
      explanation:
        'Sunlit 10–25 m water near steep reef drop-offs is prime thresher hunting ground.',
      kameContext: 'Pescador Island 10-25 m baitball depth.',
    },
  ],
  swordfish_heater: [
    {
      id: 'animal-swordfish_heater-q1',
      prompt: 'What organ turned into the swordfish’s brown, mitochondria-packed eye heater?',
      options: [
        'A modified eye muscle that makes heat instead of moving the eye',
        'A hollow gill arch filled with warm air',
        'A fatty pouch inside the dorsal sail',
        'A specialized tooth root behind the jaw',
      ],
      correctIndex: 0,
      explanation:
        'One of the swordfish’s eye muscles evolved into a brown, mitochondria-packed heater organ that generates heat rather than moving the eye.',
      kameContext: 'Swordfish modified eye muscle heater organ.',
    },
    {
      id: 'animal-swordfish_heater-q2',
      prompt: 'How much warmer than the surrounding water does the heater keep the swordfish’s eyes and brain?',
      options: ['About 1–2°C warmer', 'About 10–15°C warmer', 'About 35–40°C warmer', 'It cools them by 10°C'],
      correctIndex: 1,
      explanation:
        'Wrapped in fat and fed by a heat-saving blood exchanger, the heater keeps the eyes and brain about 10–15°C warmer than the water while the rest of the body stays cold (Carey, 1982).',
      kameContext: 'Swordfish eye heater ~10–15°C above ambient water (Carey, 1982).',
    },
  ],
  swordfish_eye: [
    {
      id: 'animal-swordfish_eye-q1',
      prompt: 'How much warmer is a Swordfish’s heated eye than 9°C Midnight Zone water?',
      options: ['~12°C warmer', '1°C colder', '50°C warmer', 'Same temperature'],
      correctIndex: 0,
      explanation:
        'A modified eye-muscle heater warms the retina ~10–15°C above ambient water.',
      kameContext: 'Swordfish ~12°C ocular warming.',
    },
    {
      id: 'animal-swordfish_eye-q2',
      prompt: 'What visual advantage does a ~12°C warmer eye give a Swordfish?',
      options: [
        'Up to ~10× faster motion tracking so darting squid look like slow motion',
        'X-ray vision',
        'Ability to see behind its tail',
        'Color vision in pitch black',
      ],
      correctIndex: 0,
      explanation:
        'Warm photoreceptors fire much faster, boosting temporal resolution ("bullet-time").',
      kameContext: 'Swordfish 10× temporal resolution boost.',
    },
  ],
  swordfish_bill: [
    {
      id: 'animal-swordfish_bill-q1',
      prompt: 'How does a Swordfish use its flat, broad-bladed sword?',
      options: [
        'Swinging it sideways to slash and stun agile squid',
        'Drilling into coral',
        'Filtering krill',
        'Digging mud rings',
      ],
      correctIndex: 0,
      explanation:
        'Lateral slashes disable fast-moving squid in dark deep water.',
      kameContext: 'Swordfish sideways bill slash.',
    },
    {
      id: 'animal-swordfish_bill-q2',
      prompt: 'How is a Swordfish’s bill shaped compared to a Sailfish’s?',
      options: [
        'Flatter and broader like a double-edged blade rather than a round needle',
        'Spiraled like a narwhal tusk',
        'Forked',
        'Curved into a hook',
      ],
      correctIndex: 0,
      explanation:
        'The flat, smooth-edged sword slices cleanly sideways through water.',
      kameContext: 'Flat blade shape of Swordfish bill.',
    },
  ],
  swordfish_squid: [
    {
      id: 'animal-swordfish_squid-q1',
      prompt: 'Why do deep-water squid migrate upward at night and sink to 300–600 m by day?',
      options: [
        'To feed in surface waters under cover of darkness and hide from daytime visual predators at depth',
        'To sunbathe',
        'To freeze',
        'To lay eggs on beaches',
      ],
      correctIndex: 0,
      explanation:
        'Swordfish follow these diel-migrating squid up and down the water column.',
      kameContext: 'Deep-sea squid diel migration followed by Swordfish.',
    },
    {
      id: 'animal-swordfish_squid-q2',
      prompt: 'How do Swordfish spot squid in 300–600 m twilight/midnight darkness?',
      options: [
        'Grapefruit-sized heated eyes pick up faint squid bioluminescence and rapid movement',
        'Echolocation',
        'Whiskers',
        'Electric organs',
      ],
      correctIndex: 0,
      explanation:
        'Giant warmed eyes combine high light sensitivity with fast motion tracking.',
      kameContext: 'Swordfish visual tracking of glowing squid.',
    },
  ],
  hammerhead_hero: [
    {
      id: 'animal-hammerhead_hero-q1',
      prompt: 'How warm does a Scalloped Hammerhead’s core stay at 800 m in 4.8°C water?',
      options: ['~25.4°C (+20.6°C warmer than the surrounding water)', '4.8°C', '0°C', '37°C'],
      correctIndex: 0,
      explanation:
        'Clamping its gills shut keeps surface heat locked inside like a thermos.',
      kameContext: 'Hammerhead 25.4°C core at 800 m.',
    },
    {
      id: 'animal-hammerhead_hero-q2',
      prompt: 'How much does the Hammerhead’s core cool while gills stay sealed at 800 m?',
      options: ['Less than 0.1°C', '20°C', '15°C', '50°C'],
      correctIndex: 0,
      explanation:
        'Heat loss is minimal until gills reopen at ~290 m on ascent.',
      kameContext: 'Hammerhead <0.1°C cooling during breath-hold.',
    },
  ],
  hammerhead_cephalofoil: [
    {
      id: 'animal-hammerhead_cephalofoil-q1',
      prompt: 'How wide is the forward binocular overlap given by a Scalloped Hammerhead’s T-bar head?',
      options: ['~42°', '5°', '180°', '0°'],
      correctIndex: 0,
      explanation:
        'Wide-set eyes give ~42° binocular depth perception plus a broad electro-sensory wing.',
      kameContext: 'Hammerhead 42° binocular overlap.',
    },
    {
      id: 'animal-hammerhead_cephalofoil-q2',
      prompt: 'How sensitive are the cephalofoil’s Ampullae of Lorenzini pores at < 1 m?',
      options: ['~5 nV/cm (detecting squid muscle bioelectric dipoles)', '100 V', '1,000 V', 'None'],
      correctIndex: 0,
      explanation:
        'Nano-volt sensitivity lets the shark strike accurately in pitch-black water.',
      kameContext: 'Hammerhead 5 nV/cm electro-reception.',
    },
  ],
  hammerhead_gills: [
    {
      id: 'animal-hammerhead_gills-q1',
      prompt: 'At what ascent depth do low oxygen levels force the Hammerhead’s 5 gill slits back open?',
      options: ['~290 m on the way UP', '800 m', '0 m', '2,000 m'],
      correctIndex: 0,
      explanation:
        'Opening gills in 11.5°C water at ~290 m causes the sharpest core chill of the entire dive.',
      kameContext: 'Hammerhead ~290 m ascent gill reopening.',
    },
    {
      id: 'animal-hammerhead_gills-q2',
      prompt: 'Why does the shark seal all 5 gill slits below ~90 m on descent?',
      options: [
        'To stop freezing deep water from chilling blood across thin gill lamellae',
        'To store air bubbles',
        'To swim backward',
        'To make sonar',
      ],
      correctIndex: 0,
      explanation:
        'Gills act as rapid heat exchangers; closing them preserves surface warmth.',
      kameContext: 'Hammerhead gill-closure thermoregulation.',
    },
  ],
  hammerhead_squid: [
    {
      id: 'animal-hammerhead_squid-q1',
      prompt: 'What kind of squid do Scalloped Hammerheads hunt at 780–800 m off Oahu?',
      options: ['Deep-Sea Jewel Squid (Histioteuthis)', 'Tropical reef squid only', 'Colossal squid', 'Krill'],
      correctIndex: 0,
      explanation:
        'Jewel Squid pulse faint cyan-violet photophores in the 4.8°C midnight zone.',
      kameContext: 'Deep-Sea Jewel Squid prey of Scalloped Hammerhead.',
    },
    {
      id: 'animal-hammerhead_squid-q2',
      prompt: 'How does the Hammerhead track Jewel Squid from far away vs. < 1 m?',
      options: [
        'Bioluminescence and wakes from afar, then 5 nV/cm electro-pores at < 1 m',
        'Echolocation at all ranges',
        'Smell only',
        'Sight only',
      ],
      correctIndex: 0,
      explanation:
        'Combining visual bioluminescence, hydrodynamic wakes, and electro-reception makes it a lethal midnight hunter.',
      kameContext: 'Hammerhead multi-sensory squid tracking.',
    },
  ],
  sailfish_sail: [
    {
      id: 'animal-sailfish_sail-q1',
      prompt: 'Why does a Sailfish raise its tall dorsal sail and pelvic fins during an attack?',
      options: [
        'As a stabilizing control surface so the thin bill strikes more accurately',
        'To catch ocean wind',
        'To slow down to 0 km/h',
        'To breathe air',
      ],
      correctIndex: 0,
      explanation:
        'The tall sail resists lateral roll and yaw during high-acceleration bill whips.',
      kameContext: 'Sailfish dorsal sail stabilization.',
    },
    {
      id: 'animal-sailfish_sail-q2',
      prompt: 'How tall is a Sailfish’s dorsal sail compared to its body depth?',
      options: ['Taller than its body is deep', '1 cm tall', 'Hidden inside skin', 'Tiny'],
      correctIndex: 0,
      explanation:
        'Folded into a groove when cruising fast, the sail flares taller than the body during attacks.',
      kameContext: 'Sailfish dorsal sail proportion.',
    },
  ],
  sailfish_bill: [
    {
      id: 'animal-sailfish_bill-q1',
      prompt: 'What evidence on a Sailfish’s bill proves many individuals are "lefties" or "righties"?',
      options: [
        'Micro-teeth along one side of the bill wear down more from favoring one slash direction',
        'One side is painted blue',
        'The bill bends permanently',
        'None',
      ],
      correctIndex: 0,
      explanation:
        'Lateralized slashing leaves asymmetrical wear on the bill’s fine micro-teeth.',
      kameContext: 'Sailfish bill micro-tooth lateralization wear.',
    },
    {
      id: 'animal-sailfish_bill-q2',
      prompt: 'What is the peak acceleration of a Sailfish’s sideways bill whip?',
      options: ['~13 g (tip ~6 m/s)', '0.5 g', '1,000 g', '1 g'],
      correctIndex: 0,
      explanation:
        'Rapid ~13 g whips slash through sardinella schools before fish can scatter.',
      kameContext: 'Sailfish ~13 g bill whip.',
    },
  ],
  sailfish_pack: [
    {
      id: 'animal-sailfish_pack-q1',
      prompt: 'Roughly how many Sailfish pack attacks end in an immediate catch?',
      options: ['About 1 in 4 overall', '100%', '1 in 1,000', 'None'],
      correctIndex: 0,
      explanation:
        'Even missed grabs wound and slow sardines, raising group success as the pack takes turns.',
      kameContext: 'Sailfish pack ~1 in 4 catch rate and turn-taking.',
    },
    {
      id: 'animal-sailfish_pack-q2',
      prompt: 'Why does hunting in a mixed pack of lefties and righties help Sailfish?',
      options: [
        'Packmates attack from both sides and take turns finishing off wounded sardines',
        'They share one bill',
        'They scare whales',
        'They build bubble nets',
      ],
      correctIndex: 0,
      explanation:
        'Turn-taking keeps the baitball pinned and exhausted.',
      kameContext: 'Sailfish pack turn-taking teamwork.',
    },
  ],
  sailfish_sardines: [
    {
      id: 'animal-sailfish_sardines-q1',
      prompt: 'What happens when a Sailfish’s serrated bill slashes through Round Sardinella?',
      options: [
        'Each slash usually hits at least two sardines and knocks off scales, wounding and slowing them',
        'It boils them',
        'It makes them swim faster',
        'Nothing',
      ],
      correctIndex: 0,
      explanation:
        'Cumulative scale loss and injuries make stragglers easy targets for the next packmate.',
      kameContext: 'Round Sardinella wounding during Sailfish slashes.',
    },
    {
      id: 'animal-sailfish_sardines-q2',
      prompt: 'How big are the Round Sardinella hunted off Cancún and Isla Mujeres?',
      options: ['~19 cm long', '~2 m long', '~1 cm long', '~5 m long'],
      correctIndex: 0,
      explanation:
        'Schools of ~19 cm Round Sardinella gather 30–70 km offshore each winter.',
      kameContext: 'Round Sardinella ~19 cm size.',
    },
  ],
};

export const PELAGIC_HUNTERS_STICKER_META: Record<string, SpeciesStickerMeta> = {
  thresher_tail: {
    key: 'thresher_tail',
    name: 'Scythe Caudal Whip',
    emoji: '🦈',
    zoneLabel: 'Pescador Seamount • 10–25 m',
    relatedExperiences: [{ id: 'thresher_whip', label: 'Pelagic Thresher Whip' }],
  },
  thresher_cavitation: {
    key: 'thresher_cavitation',
    name: 'Cavitation Bubble Crescent',
    emoji: '🫧',
    zoneLabel: 'Shockwave Stun • ~80 km/h',
    relatedExperiences: [
      { id: 'thresher_whip', label: 'Pelagic Thresher Whip' },
      { id: 'mantis_shrimp_strike', label: 'Mantis Shrimp Strike' },
    ],
  },
  thresher_pectorals: {
    key: 'thresher_pectorals',
    name: 'Braking Pectoral Fins',
    emoji: '🪽',
    zoneLabel: 'Hydrofoil Brake • 10–25 m',
    relatedExperiences: [{ id: 'thresher_whip', label: 'Pelagic Thresher Whip' }],
  },
  thresher_baitball: {
    key: 'thresher_baitball',
    name: 'Sardine Baitball',
    emoji: '🐟',
    zoneLabel: 'Sunlit Column • 10–25 m',
    relatedExperiences: [{ id: 'thresher_whip', label: 'Pelagic Thresher Whip' }],
  },
  swordfish_heater: {
    key: 'swordfish_heater',
    name: 'Eye Heater Organ',
    emoji: '🔥',
    zoneLabel: 'Behind the Eye • ~+12°C',
    relatedExperiences: [{ id: 'swordfish_bullet_time', label: 'Swordfish Bullet-Time' }],
  },
  swordfish_eye: {
    key: 'swordfish_eye',
    name: 'Heated Swordfish Eye',
    emoji: '👁️',
    zoneLabel: 'Midnight Hunt • 300–600 m',
    relatedExperiences: [{ id: 'swordfish_bullet_time', label: 'Swordfish Bullet-Time' }],
  },
  swordfish_bill: {
    key: 'swordfish_bill',
    name: 'Flat Swordfish Bill',
    emoji: '🗡️',
    zoneLabel: 'Straits of Florida • 300–600 m',
    relatedExperiences: [
      { id: 'swordfish_bullet_time', label: 'Swordfish Bullet-Time' },
      { id: 'sailfish_invisible_sword', label: 'Sailfish Invisible Sword' },
    ],
  },
  swordfish_squid: {
    key: 'swordfish_squid',
    name: 'Deep-Sea Squid',
    emoji: '🦑',
    zoneLabel: 'Twilight & Midnight • 300–600 m',
    relatedExperiences: [{ id: 'swordfish_bullet_time', label: 'Swordfish Bullet-Time' }],
  },
  hammerhead_hero: {
    key: 'hammerhead_hero',
    name: 'Scalloped Hammerhead',
    emoji: '🦈',
    zoneLabel: 'Oahu Seamount • 0–800 m',
    relatedExperiences: [{ id: 'hammerhead_breath_hold', label: 'Hammerhead Breath-Hold' }],
  },
  hammerhead_cephalofoil: {
    key: 'hammerhead_cephalofoil',
    name: 'Scalloped Cephalofoil',
    emoji: '🔨',
    zoneLabel: '42° Vision • 5 nV/cm',
    relatedExperiences: [{ id: 'hammerhead_breath_hold', label: 'Hammerhead Breath-Hold' }],
  },
  hammerhead_gills: {
    key: 'hammerhead_gills',
    name: '5 Paired Gill Slits',
    emoji: '🌡️',
    zoneLabel: 'Sealed > 90 m • Open ~290 m',
    relatedExperiences: [{ id: 'hammerhead_breath_hold', label: 'Hammerhead Breath-Hold' }],
  },
  hammerhead_squid: {
    key: 'hammerhead_squid',
    name: 'Deep-Sea Jewel Squid',
    emoji: '🦑',
    zoneLabel: 'Midnight Zone • 780–800 m',
    relatedExperiences: [{ id: 'hammerhead_breath_hold', label: 'Hammerhead Breath-Hold' }],
  },
  sailfish_sail: {
    key: 'sailfish_sail',
    name: 'Sailfish Dorsal Sail',
    emoji: '⛵',
    zoneLabel: 'Cancún Surface • 0–5 m',
    relatedExperiences: [{ id: 'sailfish_invisible_sword', label: 'Sailfish Invisible Sword' }],
  },
  sailfish_bill: {
    key: 'sailfish_bill',
    name: 'Serrated Sailfish Bill',
    emoji: '🗡️',
    zoneLabel: 'Tip ~6 m/s • ~13 g',
    relatedExperiences: [{ id: 'sailfish_invisible_sword', label: 'Sailfish Invisible Sword' }],
  },
  sailfish_pack: {
    key: 'sailfish_pack',
    name: 'Turn-Taking Sailfish Pack',
    emoji: '🐟',
    zoneLabel: 'Lefties & Righties • 0–5 m',
    relatedExperiences: [{ id: 'sailfish_invisible_sword', label: 'Sailfish Invisible Sword' }],
  },
  sailfish_sardines: {
    key: 'sailfish_sardines',
    name: 'Round Sardinella',
    emoji: '🐟',
    zoneLabel: '~19 cm Surface Baitball',
    relatedExperiences: [{ id: 'sailfish_invisible_sword', label: 'Sailfish Invisible Sword' }],
  },
};
