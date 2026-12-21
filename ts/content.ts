/**
 * @fileoverview Pure static catalogs, ocean depth zones, physiological adaptation lore,
 * coda rhythm patterns, and Planet-Earth-style documentary narration scripts.
 * Zero DOM or runtime engine dependencies so UI overlays, renderers, physics, and tests
 * can import content cleanly without circular edges.
 */

import type {
  NarrationCueId,
  OceanZone,
  PreyItem,
  SpermWhaleCodaPattern,
  WhaleAdaptation,
  WildlifeItem,
} from './types.js';

export type NarrationPriority = 'major' | 'standard';

export interface NarrationCue {
  id: NarrationCueId;
  priority: NarrationPriority;
  text: string;
  clipPath: string;
}

export const OCEAN_ZONES: readonly OceanZone[] = [
  {
    id: 'surface',
    name: 'Antarctic Surface',
    range: '0 m',
    minDepth: -20,
    maxDepth: 5,
    dotColor: '#74f2ff',
    lightLabel: '☀️ Polar Sunlight',
  },
  {
    id: 'sunlight',
    name: 'Sunlight Zone',
    range: '0 – 200 m',
    minDepth: 5,
    maxDepth: 200,
    dotColor: '#38e8ff',
    lightLabel: '🌊 Bright Blue',
  },
  {
    id: 'twilight',
    name: 'Twilight Zone',
    range: '200 – 1,000 m',
    minDepth: 200,
    maxDepth: 1000,
    dotColor: '#4c6ef5',
    lightLabel: '🌆 Twilight Dark',
  },
  {
    id: 'midnight',
    name: 'Midnight Zone',
    range: '1,000 – 2,000 m+',
    minDepth: 1000,
    maxDepth: 2500,
    dotColor: '#c066ff',
    lightLabel: '🌑 Pitch Black',
  },
];

// Typical prey (80–1600m) + Colossal Squid (1050–2150m, Sperm Whale only)
export const PREY_CATALOG: readonly PreyItem[] = [
  {
    id: 'halibut',
    name: 'Greenland Halibut',
    emoji: '🐟',
    type: 'typical',
    habitat: 'benthic',
    struggleLevel: 'medium',
    minDepth: 600,
    maxDepth: 1600,
    color: '#7c94a8',
    accent: '#cce4f6',
    size: 1.02,
    region: 'arctic',
    description:
      'Deep-sea Arctic flatfish living on dark Baffin Bay mud slopes down to 1,800 m — the #1 winter energy staple of deep-diving Narwhals!',
    huntFact:
      'Narwhals scan the pitch-black Arctic seafloor with their 5° laser-beam sonar, tap fleeing halibut with their tusk, and vacuum-suction them whole!',
    whaleInteraction:
      'Lives in the Arctic North Atlantic rather than Antarctica — its southern ecological twin is the Antarctic Toothfish!',
    sealInteraction:
      'An Arctic deep-water flatfish far to the north of Southern Elephant Seals.',
    narwhalInteraction:
      'The #1 winter meal of Baffin Bay Narwhals! Our Narwhal tracks it with a surgical 5° sonar beam, delivers a quick Tusk-Tap Stun, and suction-swallows it whole!',
  },
  {
    id: 'arctic_cod',
    name: 'Arctic Cod',
    emoji: '🐟',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'none',
    minDepth: 80,
    maxDepth: 450,
    color: '#9ec4d6',
    accent: '#e2f4ff',
    size: 0.8,
    region: 'arctic',
    description:
      'Antifreeze-blooded under-ice schooling fish that swarm along the jagged underside of Arctic pack ice — famous from real drone footage of Narwhal tusk-tapping!',
    huntFact:
      'Real Arctic drone footage captured Narwhals swinging their 3-meter tusk sideways to tap and stun fleeing Arctic cod before gulping them down!',
    whaleInteraction:
      'Lives strictly beneath Arctic sea ice at the opposite pole from Antarctic sperm whales.',
    sealInteraction:
      'An Arctic pack-ice schooling fish — the northern cousin of Antarctic silverfish.',
    narwhalInteraction:
      'Watch closely! Our Narwhal swings his 3-meter sensory tusk sideways to tap and stun the darting Arctic cod, then vacuums them right in!',
  },
  {
    // plans/fixed/known-text-leaks Group 6: the narwhal's top winter prey (Laidre & Heide-Jørgensen 2005,
    // Mar Ecol Prog Ser 296:265 — Gonatus fabricii in 73% of late-fall/winter stomachs; mean squid mass ~23 g).
    id: 'armhook_squid',
    name: 'Armhook Squid',
    emoji: '🦑',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'none',
    minDepth: 450,
    maxDepth: 980,
    color: '#c4614f',
    accent: '#ffd2c2',
    size: 0.7,
    region: 'arctic',
    description:
      'The most common squid of the cold Arctic and North Atlantic. Tiny hooks on its arms help it grip slippery prey in the dark.',
    huntFact:
      'Scientists found armhook squid in nearly three out of four Narwhal stomachs collected in late fall and winter. The squid they eat are small, only about 23 g each!',
    whaleInteraction:
      'Lives in the Arctic and North Atlantic, at the opposite end of the planet from Antarctic sperm whales.',
    sealInteraction:
      'A northern squid, far from the Southern Ocean home of elephant seals.',
    narwhalInteraction:
      'A top winter meal in Baffin Bay! Our Narwhal homes in with its clicks and suction-swallows the small squid whole.',
  },
  {
    id: 'silverfish',
    name: 'Antarctic Silverfish',
    emoji: '🐟',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'none',
    minDepth: 120,
    maxDepth: 450,
    color: '#c8ecff',
    accent: '#ffffff',
    size: 0.78,
    description:
      'Shimmering, antifreeze-blooded schooling fish that make up over 90% of the coastal midwater fish biomass beneath Antarctic sea ice!',
    huntFact:
      'Weddell seals blow bursts of bubbles into icy pockets to startle hiding silverfish out into open water, snapping them up one after another!',
    whaleInteraction:
      'Too small for a 45-ton sperm whale to chase individually, though schools flash past in the bright upper Twilight Zone.',
    sealInteraction:
      'Quick, energy-packed under-ice snacks that elephant seals occasionally scoop up while descending through coastal shelf waters.',
    weddellInteraction:
      'The #1 favorite meal of Weddell seals! Our seal flushes silverfish out of icy crevices with streams of bubbles and snaps them up effortlessly!',
    penguinInteraction:
      'An Emperor Penguin’s #1 under-ice prize! Using flattened-cornea vision, our penguin corkscrews at high speed through shimmering silverfish shoals!',
  },
  {
    id: 'antarctic_krill',
    name: 'Antarctic Krill Swarm',
    emoji: '🦐',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'none',
    minDepth: 80,
    maxDepth: 250,
    color: '#ff7b89',
    accent: '#ffd166',
    size: 0.72,
    description:
      'Dense, shimmering clouds of pink Antarctic krill (*Euphausia superba*) feeding beneath coastal sea ice—the keystone super-fuel of Southern Ocean predators.',
    huntFact:
      'Emperor penguins weave through krill swarms at high speed, snapping dozens of shrimp-like crustaceans in seconds using rigid backward-pointing tongue spines!',
    whaleInteraction:
      'Toothed sperm whales swim right past tiny krill swarms in search of giant deep-sea squids and toothfish below.',
    sealInteraction:
      'Bull elephant seals ignore tiny krill clouds on their way down to mesopelagic fish and deep-water squid.',
    weddellInteraction:
      'Weddell seals sometimes nibble krill beneath the fast ice, though they prefer larger silverfish and toothfish.',
    penguinInteraction:
      'Pure high-octane rocket fuel! Our Emperor Penguin banks through the pink krill cloud, snapping them up one after another before climbing for air!',
  },
  {
    id: 'toothfish',
    name: 'Antarctic Toothfish',
    emoji: '🐟',
    type: 'typical',
    habitat: 'benthic',
    struggleLevel: 'medium',
    minDepth: 620,
    maxDepth: 960,
    color: '#6ec4db',
    accent: '#c2f0ff',
    size: 1.0,
    description:
      'A giant 2-meter-long Antarctic seafloor fish with special "antifreeze" proteins in its blood so it never freezes in icy polar water!',
    huntFact:
      'Both bull sperm whales and male Southern elephant seals patrol the Antarctic continental shelf for these huge, energy-packed fish!',
    whaleInteraction:
      'Darts across the silty shelf, but the bull sperm whale locks on with rapid 10–30 kHz buzzes, wrestles it briefly, and slurps it up!',
    sealInteraction:
      'Male elephant seals love toothfish on the seafloor! The seal tracks its water wake with sensitive whiskers and subdues the big fish in its jaws.',
  },
  {
    id: 'warty_squid',
    name: 'Antarctic Giant Warty Squid',
    emoji: '🦑',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'medium',
    minDepth: 640,
    maxDepth: 980,
    color: '#e85d75',
    accent: '#ffb3c1',
    size: 0.72,
    description:
      'A muscular, bumpy-skinned deep-sea squid that grows over 2 meters long and is one of the most important meals in the Southern Ocean!',
    huntFact:
      'Sperm whales and elephant seals both feast heavily on warty squids in the Twilight Zone!',
    whaleInteraction:
      'Puffs out glowing decoy ink and jets backward in jerky bursts before the bull whale banks horizontally and reverse-suctions it whole!',
    sealInteraction:
      'Jets away in pulsing bursts, but the agile elephant seal follows its wake ripples with bumpy whiskers and snaps it up!',
  },
  {
    id: 'glass_squid',
    name: 'Glacial Glass Squid',
    emoji: '🫧',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'none',
    minDepth: 500,
    maxDepth: 760,
    color: '#7ef9ff',
    accent: '#ffffff',
    size: 0.64,
    description:
      'A nearly see-through squid that hides in the dim Twilight Zone by letting faint light pass right through its crystal-clear body!',
    huntFact:
      'Being see-through hides it from casual eyes, but cannot fool echolocation sonar or wake-sensing whiskers!',
    whaleInteraction:
      'Flashes its glowing eye-lights and jets in short spurts, then gets effortlessly vacuumed up in a quick suction slurp!',
    sealInteraction:
      'Even crystal-clear squids leave tiny water swirls behind—the elephant seal’s whiskers feel the trail and snatch it right up!',
    penguinInteraction:
      'On rare 500 m+ twilight dives, an Emperor Penguin’s giant low-light eyes spot the faint silhouette of a Glacial Glass Squid!',
  },
  {
    id: 'antarctic_lanternfish',
    name: 'Deep Antarctic Lanternfish',
    emoji: '🔦',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'none',
    minDepth: 360,
    maxDepth: 565,
    color: '#60a5fa',
    accent: '#7ef9ff',
    size: 0.76,
    description:
      'Silvery mesopelagic lanternfish (*Electrona antarctica*) studded with glowing cyan belly photophores that camouflage them against dim twilight above.',
    huntFact:
      'During deep 500 m+ Antarctic dives, Emperor Penguins plunge right into the lanternfish scattering layer, snatching calorie-rich twilight fish at 15 bpm!',
    whaleInteraction:
      'Too small for a 45-ton sperm whale’s main meal, though vast schools shimmer through his booming twilight sonar.',
    sealInteraction:
      'A favorite energy-dense snack for diving Southern Elephant Seals tracking bioluminescent trails in the Twilight Zone.',
    weddellInteraction:
      'Rarely drops shallow enough for coastal fast-ice Weddell seals, though stray twilight schools shimmer near deep shelf edges.',
    penguinInteraction:
      'A 565-meter Twilight Record feast! Our Emperor Penguin tracks their faint glowing photophores in dim blue water powered by 45% air-sac oxygen!',
  },
  {
    id: 'lions_mane_jelly',
    name: 'Lion’s Mane Jellyfish',
    emoji: '🎐',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'none',
    minDepth: 15,
    maxDepth: 95,
    color: '#f97316',
    accent: '#fb7185',
    size: 0.98,
    region: 'north_atlantic',
    description:
      'Trailing amber-crimson tentacles in cool Northwest Atlantic shelf water, Lion’s mane jellyfish (*Cyanea capillata*) are mostly water—yet make up the bulk of a leatherback’s summer diet off Nova Scotia.',
    huntFact:
      'Leatherbacks approach Lion’s mane jellyfish by sight in daylight—gripping the slippery bell and tentacles with backward-pointing throat spikes while seawater squirts out!',
    whaleInteraction:
      'Sperm whales hunt deep-sea squid far below the Nova Scotia shelf.',
    sealInteraction:
      'Elephant seals forage in the Southern Ocean rather than Northwest Atlantic jellyfish blooms.',
    leatherbackInteraction:
      'The #1 summer prize off Nova Scotia! Because jellyfish are mostly water, scientists estimate a leatherback here may eat around 200 in a day—and one summer here may power most of its year.',
  },
  {
    id: 'moon_jelly',
    name: 'Moon Jellyfish',
    emoji: '🫧',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'none',
    minDepth: 12,
    maxDepth: 85,
    color: '#e0f2fe',
    accent: '#93c5fd',
    size: 0.88,
    region: 'north_atlantic',
    description:
      'Translucent, four-leaf-clover-patterned jellyfish (*Aurelia aurita*) drifting in sunlit Northwest Atlantic shelf waters—mostly water with very little energy per bite.',
    huntFact:
      'Because a single Moon jelly holds almost no calories, leatherbacks must swallow dozens per hour, using keratinized throat spikes to keep every slippery bell from sliding back out.',
    whaleInteraction:
      'Too small and watery for a 45-ton sperm whale.',
    sealInteraction:
      'Drifts in northern temperate shelf waters far from sub-Antarctic elephant seal foraging grounds.',
    leatherbackInteraction:
      'Swallowed whole on the Nova Scotia shelf! Backward-pointing throat papillae lock the soft bell in place while seawater is expelled.',
  },
  {
    id: 'pyrosome',
    name: 'Pelagic Pyrosome',
    emoji: '✨',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'none',
    minDepth: 520,
    maxDepth: 1150,
    color: '#38e8ff',
    accent: '#7dd3fc',
    size: 0.94,
    region: 'north_atlantic',
    description:
      'Leatherbacks are known to eat pyrosomes—glowing, tube-shaped colonies of tiny animals that migrate up and down in the open ocean.',
    huntFact:
      'On rare deep dives during ocean migration—up to the 1,280 m reptile record—a leatherback may be chasing gelatinous prey that sinks deep by day.',
    whaleInteraction:
      'Drifts quietly through open-ocean twilight and midnight waters far above deep squid canyons.',
    sealInteraction:
      'Found in temperate and tropical open-ocean water columns.',
    leatherbackInteraction:
      'Gripped by backward-pointing throat spikes during rare open-Atlantic migration plunges, perhaps as leatherbacks follow vertically migrating jelly prey.',
  },
  {
    id: 'hatteras_squid',
    name: 'Deep-Sea Squid',
    emoji: '🦑',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'medium',
    minDepth: 520,
    maxDepth: 2992,
    color: '#fb7185',
    accent: '#fda4af',
    size: 0.96,
    region: 'north_atlantic',
    description:
      'Mesopelagic and bathypelagic squids (such as histioteuthids and cranchiids) hovering in the dark scattering layers along the Cape Hatteras continental slope.',
    huntFact:
      'Functionally toothless, Cuvier’s beaked whale flares V-shaped throat grooves and pulls its muscular tongue back like a piston to vacuum deep-sea squid whole.',
    whaleInteraction:
      'Hunted in deep ocean canyons around 1,000–2,000 m.',
    sealInteraction:
      'Related deep-sea squids form a key part of elephant seal midnight foraging.',
    beakedWhaleInteraction:
      'Target #1 off Cape Hatteras! Cuvier’s beaked whale flares its V-throat grooves and retracts its piston-like tongue to draw the squid straight into its mouth without chewing.',
  },
  {
    id: 'abyssal_grenadier',
    name: 'Deep-Sea Fish',
    emoji: '🐟',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'none',
    minDepth: 620,
    maxDepth: 2992,
    color: '#94a3b8',
    accent: '#cbd5e1',
    size: 0.92,
    region: 'north_atlantic',
    description:
      'Slow-cruising deep-sea fishes along the continental slope that supplement a Cuvier’s beaked whale’s squid-rich diet in the midnight and abyssal zones.',
    huntFact:
      'Rapid intra-oral negative pressure from the piston tongue pulls water and deep-sea fish straight into the throat—no grasping teeth required.',
    whaleInteraction:
      'Occasionally taken alongside deep-sea squid in continental slope canyons.',
    sealInteraction:
      'Deep-slope fishes occupy the same bathypelagic layer as deep-diving pinnipeds.',
    beakedWhaleInteraction:
      'Vacuumed whole by piston-tongue suction when Cuvier’s beaked whale encounters deep-slope fish below 500 m.',
  },
  {
    id: 'japanese_anchovy',
    name: 'Japanese Anchovy',
    emoji: '🐟',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'none',
    minDepth: 15,
    maxDepth: 180,
    color: '#93c5fd',
    accent: '#e0f2fe',
    size: 0.72,
    region: 'north_pacific',
    description:
      'Dense, shimmering schools of Engraulis japonicus that gather along warm Kuroshio Current thermal fronts off Japan.',
    huntFact:
      'Pacific bluefin fold their 1st dorsal and pectoral fins into grooves, lock their 2nd dorsal and anal fins via lymphatic hydraulics, and carve tight turns through anchovy schools.',
    whaleInteraction: 'Small epipelagic schooling fish typical of temperate coastal fronts.',
    sealInteraction: 'Similar schooling clupeids are pursued in temperate shelf waters.',
    bluefinTunaInteraction:
      'Primary Kuroshio forage! Bluefin accelerate in tight banked turns with hydraulically stiffened rear fins to engulf Japanese anchovies.',
  },
  {
    id: 'japanese_sardine',
    name: 'Japanese Sardine',
    emoji: '🐟',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'none',
    minDepth: 25,
    maxDepth: 220,
    color: '#60a5fa',
    accent: '#bae6fd',
    size: 0.78,
    region: 'north_pacific',
    description:
      'Oil-rich Sardinops melanostictus that migrate along Japan’s Pacific coast and concentrate at Kuroshio eddies.',
    huntFact:
      'High-calorie sardines fuel the enormous metabolic cost of continuous 24/7 ram-ventilation swimming and trans-Pacific migrations.',
    whaleInteraction: 'Mid-sized schooling forage fish in productive boundary currents.',
    sealInteraction: 'Rich in lipids needed by wide-ranging marine predators.',
    bluefinTunaInteraction:
      'High-energy Kuroshio staple! Bluefin burst within the ~36–54 km/h cavitation-free limit to intercept darting sardine schools.',
  },
  {
    id: 'chub_mackerel',
    name: 'Chub Mackerel',
    emoji: '🐠',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'medium',
    minDepth: 40,
    maxDepth: 250,
    color: '#38bdf8',
    accent: '#fde047',
    size: 0.88,
    region: 'north_pacific',
    description:
      'Fast-swimming Scomber japonicus patrolling the Kuroshio thermocline edge from epipelagic to upper mesopelagic waters.',
    huntFact:
      'Even against agile mackerel, a bluefin’s warm red-muscle core keeps power output high across cool thermocline water.',
    whaleInteraction: 'Agile scombrid swimmer of temperate pelagic waters.',
    sealInteraction: 'Swift schooling fish chased in midwater fronts.',
    bluefinTunaInteraction:
      'Fast thermocline quarry! Warmed by retia mirabilia, the bluefin’s deep red muscle powers sustained pursuit across temperature fronts.',
  },
  {
    id: 'japanese_flying_squid',
    name: 'Japanese Flying Squid',
    emoji: '🦑',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'medium',
    minDepth: 300,
    maxDepth: 760,
    color: '#fb7185',
    accent: '#fecdd3',
    size: 0.96,
    region: 'north_pacific',
    description:
      'Todarodes pacificus descending below the Kuroshio thermocline by day into cool 300–750 m twilight waters.',
    huntFact:
      'Chasing flying squid below the thermocline chills the bluefin’s gill-fed heart, forcing dramatic vertical bounce dives back to warm surface water.',
    whaleInteraction: 'Muscular ommastrephid squid performing strong diel vertical migrations.',
    sealInteraction: 'Deep twilight squid targeted by oceanic predators.',
    bluefinTunaInteraction:
      'Deep twilight target! Diving to 300–750 m chills the bluefin’s ambient-temperature heart, triggering a bounce dive back to the warm Kuroshio surface.',
  },
  {
    id: 'starry_skate',
    name: 'Antarctic Starry Skate',
    emoji: '🐟',
    type: 'typical',
    habitat: 'benthic',
    struggleLevel: 'medium',
    minDepth: 780,
    maxDepth: 990,
    color: '#a98467',
    accent: '#ffe5a5',
    size: 1.05,
    description:
      'A wide, wing-shaped cousin of sharks and rays that glides silently just above the cold Antarctic seafloor.',
    huntFact:
      'Deep divers sweep right along the silty seabed to find skates and other bottom-dwellers!',
    whaleInteraction:
      'Flaps its wide wings to kick up a cloud of seafloor silt, but the sperm whale’s rapid buzz locks right onto it!',
    sealInteraction:
      'Male elephant seals hug the continental shelf seafloor, feeling the skate’s wing-swirl ripples with their whiskers!',
  },
  {
    id: 'grenadier',
    name: 'Whiptail Grenadier Shoal',
    emoji: '🐠',
    type: 'typical',
    habitat: 'pelagic',
    struggleLevel: 'none',
    minDepth: 500,
    maxDepth: 780,
    color: '#88d4ab',
    accent: '#e0fbfc',
    size: 0.82,
    description:
      'Also called "rattails," these big-eyed deep-sea fish have long tapering tails and swim in shimmering groups along the Twilight Zone.',
    huntFact:
      'Small rattails are an easy, effortless snack—no giant wrestling match required!',
    whaleInteraction:
      'The shimmering shoal darts forward, and the whale glides smoothly through to suction-slurp dinner effortlessly!',
    sealInteraction:
      'Our agile elephant seal weaves through the Twilight Zone, tracking the shoal’s wake with its whiskers for a quick catch!',
  },
  {
    id: 'deep_octopus',
    name: 'Antarctic Deep-Sea Octopus',
    emoji: '🐙',
    type: 'typical',
    habitat: 'benthic',
    struggleLevel: 'medium',
    minDepth: 820,
    maxDepth: 995,
    color: '#c77dff',
    accent: '#ffd6ff',
    size: 0.9,
    description:
      'A clever eight-armed seafloor octopus with blue copper-based blood that works brilliantly in freezing, oxygen-poor deep water.',
    huntFact:
      'Deep octopuses crawl and jet right along the sponge-covered Antarctic seabed!',
    whaleInteraction:
      'Changes color against the muddy seafloor until the sperm whale’s sonar buzz locates and suction-catches it!',
    sealInteraction:
      'Hugs the rocky silt bed, but the diving elephant seal spots it with sensitive night-vision eyes and whisker touch!',
  },
  {
    id: 'colossal_squid',
    name: 'Colossal Squid',
    emoji: '🦑',
    type: 'colossal',
    habitat: 'pelagic',
    struggleLevel: 'epic',
    minDepth: 1050,
    maxDepth: 2150,
    color: '#ff3864',
    accent: '#ffdd57',
    size: 1.08,
    description:
      'The heaviest invertebrate on Earth (~500 kg)! Up to 10–14 meters long with tentacles stretched—still only 1/50th the weight of a 45-ton bull sperm whale!',
    huntFact:
      'Almost every old bull sperm whale wears circular battle scars on its forehead from chasing colossal squids in the pitch-black Midnight Zone (1,050–2,150 m)!',
    whaleInteraction:
      'Sucks water into its mantle and jets away in jerky bursts! Once caught in the whale’s jaws, it thrashes wildly before the 45-ton bull overpowers and reverse-suctions it whole!',
    sealInteraction:
      'Far too massive for a 3-ton elephant seal to eat—only giant bull sperm whales hunt full-grown Colossal Squids!',
  },
];

// 100% Authentic Antarctic & Arctic polar wildlife catalog
export const WILDLIFE_CATALOG: readonly WildlifeItem[] = [
  {
    id: 'penguin',
    name: 'Emperor Penguin',
    emoji: '🐧',
    kind: 'penguin',
    minDepth: 15,
    maxDepth: 175,
    color: '#1f2937',
    accent: '#fbbf24',
    speed: 135,
    size: 28,
    zoneLabel: 'Sunlight Zone • 0–200m',
    description:
      'The tallest penguin in the world! Emperor penguins fly underwater like torpedoes, leaving trails of sparkling silver bubbles as they chase krill and silverfish.',
    whaleInteraction:
      'Too fast and small for a sperm whale—when the giant whale glides past, the penguins zip playfully out of the way in a shimmering bubble arc!',
    sealInteraction:
      'Unlike Leopard seals, giant bull elephant seals mostly eat deep-water fish and squid—so Emperor penguins zip safely past in bubble trails!',
    penguinInteraction:
      'A colony mate on patrol! Two Emperor Penguins sweep gracefully past each other in matching silver bubble arcs beneath the fast ice!',
  },
  {
    id: 'krill',
    name: 'Antarctic Krill Swarm',
    emoji: '🦐',
    kind: 'krill',
    minDepth: 10,
    maxDepth: 140,
    color: '#ff7b89',
    accent: '#ffd166',
    speed: 45,
    size: 36,
    zoneLabel: 'Sunlight Zone • 0–150m',
    description:
      'Tiny pink shrimp-like creatures that gather in clouds of millions! They are the super-fuel of the entire Antarctic food web.',
    whaleInteraction:
      'Unlike blue whales, sperm whales have teeth instead of baleen—so our bull swims right past the krill cloud without taking a bite!',
    sealInteraction:
      'Bull elephant seals ignore tiny krill swarms too, diving straight past them toward much bigger toothfish and squid below!',
    penguinInteraction:
      'Our Emperor Penguin banks sharply through the pink krill swarm, snapping up quick energy before diving deeper!',
  },
  {
    id: 'seal',
    name: 'Weddell Seal',
    emoji: '🦭',
    kind: 'seal',
    minDepth: 20,
    maxDepth: 180,
    color: '#7c8ea6',
    accent: '#dbeafe',
    speed: 90,
    size: 40,
    zoneLabel: 'Sunlight Zone • 0–200m',
    description:
      'A plump, whiskered Antarctic seal that sings space-age laser-beam chirps underwater and chews breathing holes in the sea ice.',
    whaleInteraction:
      'Pauses curiously to watch the giant bull whale dive past, then swims safely back toward its favorite ice floe.',
    sealInteraction:
      'Two true Antarctic seals pass under the pack ice—the smaller Weddell seal gives the huge 3-ton bull elephant seal plenty of room!',
    penguinInteraction:
      'Mostly interested in silverfish and toothfish beneath the fast ice—giving our nimble Emperor Penguin plenty of open swimming lanes!',
  },
  {
    id: 'crabeater_seal',
    name: 'Crabeater Seal',
    emoji: '🫧',
    kind: 'crabeater_seal',
    minDepth: 18,
    maxDepth: 135,
    color: '#cbd5e1',
    accent: '#f8fafc',
    speed: 112,
    size: 36,
    zoneLabel: 'Sunlight Zone • 0–150m',
    description:
      'Despite its name, it doesn’t eat crabs! Its fancy lobed teeth act like a strainer to filter thousands of pink Antarctic krill from icy water!',
    whaleInteraction:
      'Darts gracefully near the pack-ice ceiling while the giant sperm whale descends below.',
    sealInteraction:
      'Slim and silvery, the Crabeater seal feasts near the surface krill clouds while our bull elephant seal heads deep!',
  },
  {
    id: 'leopard_seal',
    name: 'Leopard Seal',
    emoji: '🐆',
    kind: 'leopard_seal',
    minDepth: 12,
    maxDepth: 125,
    color: '#475569',
    accent: '#e2e8f0',
    speed: 128,
    size: 44,
    zoneLabel: 'Sunlight Zone • 0–130m',
    description:
      'A sleek, spotted pack-ice hunter with a wide reptilian head—famous for patrolling sea-ice edges to catch penguins and krill!',
    whaleInteraction:
      'Fierce near the ice, yet tiny compared to a 45-ton bull sperm whale! It steers respectfully clear as the giant whale dives.',
    sealInteraction:
      'Two big Antarctic predators cross paths near the surface—the massive 3-ton bull elephant seal is far too heavy for a Leopard seal to bother!',
    penguinInteraction:
      'ALERT! Leopard Seals ambush Emperor Penguins right below the sea-ice edge—that’s why our penguin triggers its 2× Micro-Bubble Turbo Boost on ascent!',
  },
  {
    id: 'orca',
    name: 'Antarctic Orca',
    emoji: '🐋',
    kind: 'orca',
    minDepth: 25,
    maxDepth: 165,
    color: '#0f172a',
    accent: '#f8fafc',
    speed: 125,
    size: 56,
    zoneLabel: 'Sunlight Zone • 0–180m',
    description:
      'Sleek black-and-white apex predators that patrol the Antarctic pack ice in coordinated family pods.',
    whaleInteraction:
      'A full-grown bull sperm whale is HUGE and fearless! Our whale lets out a booming defensive sonar bang—the orcas respect his space and steer clear!',
    sealInteraction:
      'DANGER near the surface! Orcas DO hunt elephant seals—that’s why our seal dives quickly past the Sunlight Zone into safe, dark deep water!',
    penguinInteraction:
      'Fast-moving pack-ice orcas keep Emperor Penguins alert near the ice edge—one good reason to dive deep and rocket quickly onto the shelf!',
  },
  {
    id: 'comb_jelly',
    name: 'Rainbow Comb Jelly',
    emoji: '✨',
    kind: 'comb_jelly',
    minDepth: 210,
    maxDepth: 950,
    color: '#38e8ff',
    accent: '#ff66d9',
    speed: 24,
    size: 26,
    zoneLabel: 'Twilight Zone • 200–1000m',
    description:
      'A delicate, transparent jelly covered in rows of tiny pulsing hairs that shimmer like neon rainbows in the cold Antarctic dark!',
    whaleInteraction:
      'Drifts peacefully in the whale’s wake, lighting up like floating Christmas lights when swirled by the current.',
    sealInteraction:
      'Flashes rainbow waves in the elephant seal’s flipper wake as the seal glides silently deeper.',
  },
  {
    id: 'lanternfish',
    name: 'Antarctic Lanternfish',
    emoji: '🔦',
    kind: 'lanternfish',
    minDepth: 260,
    maxDepth: 880,
    color: '#60a5fa',
    accent: '#7ef9ff',
    speed: 82,
    size: 32,
    zoneLabel: 'Twilight Zone • 250–900m',
    description:
      'Tiny silvery Southern Ocean fish with rows of glowing blue-green belly lights called photophores that help them hide from shadows below!',
    whaleInteraction:
      'When the sperm whale’s sonar click washes over them, the whole school flashes bright cyan and darts in a synchronized wave!',
    sealInteraction:
      'Their glowing belly lights catch the elephant seal’s giant night-vision eyes as the school scatters away!',
    penguinInteraction:
      'During deep 450–565 m Twilight Record dives, our Emperor Penguin spots their glowing belly photophores and darts through the school!',
  },
  {
    id: 'icefish',
    name: 'Antarctic Crocodile Icefish',
    emoji: '🧊',
    kind: 'icefish',
    minDepth: 280,
    maxDepth: 750,
    color: '#bae6fd',
    accent: '#f0f9ff',
    speed: 62,
    size: 34,
    zoneLabel: 'Twilight Zone • 250–750m',
    description:
      'The ONLY vertebrate on Earth with completely clear, colorless blood! Cold Antarctic water holds so much oxygen that it doesn’t need red blood cells.',
    whaleInteraction:
      'Hovers ghostly and still in the cold dim water, watching the giant bull sperm whale cruise silently overhead.',
    sealInteraction:
      'Freezes ghostly still as the bull elephant seal sweeps past along the twilight slope.',
    penguinInteraction:
      'Hovers ghostly still beneath the ice as our Emperor Penguin’s torpedo silhouette zips past in search of silverfish!',
  },
  {
    id: 'bottlenose_whale',
    name: 'Southern Bottlenose Whale',
    emoji: '🐬',
    kind: 'bottlenose_whale',
    minDepth: 450,
    maxDepth: 1200,
    color: '#64748b',
    accent: '#cbd5e1',
    speed: 98,
    size: 50,
    zoneLabel: 'Twilight & Midnight • 450–1200m',
    description:
      'A sleek Antarctic beaked whale that dives over 1,400 meters deep for up to an hour to hunt deep-sea squids!',
    whaleInteraction:
      'Two deep-diving toothed whales share the twilight squid layers, banking politely past each other in the gloom.',
    sealInteraction:
      'Another Antarctic deep-diving champion! The bottlenose whale cruises past with ultrasonic clicks while the seal hunts silently with whiskers.',
  },
  {
    id: 'sleeper_shark',
    name: 'Southern Sleeper Shark',
    emoji: '🦈',
    kind: 'shark',
    minDepth: 500,
    maxDepth: 1150,
    color: '#475569',
    accent: '#94a3b8',
    speed: 44,
    size: 62,
    zoneLabel: 'Twilight & Midnight • 500–1150m',
    description:
      'A slow-motion deep-sea shark that lives for hundreds of years in freezing polar darkness.',
    whaleInteraction:
      'Two deep-sea giants meet in the gloom! Neither wants a fight—the sleeper shark slowly banks away while the bull whale tracks prey.',
    sealInteraction:
      'At depth, the slow-moving sleeper shark occasionally crosses paths with foraging elephant seals—both keep a cautious distance.',
  },
  {
    id: 'dragonfish',
    name: 'Antarctic Black Dragonfish',
    emoji: '🐲',
    kind: 'dragonfish',
    minDepth: 1020,
    maxDepth: 1950,
    color: '#1e1b4b',
    accent: '#f43f5e',
    speed: 46,
    size: 34,
    zoneLabel: 'Midnight Zone • 1000–2000m',
    description:
      'A real jet-black Antarctic deep-sea fish with a glowing chin barbel and a secret red spotlight under its eye that other deep-sea fish cannot even see!',
    whaleInteraction:
      'Blinks its eerie bioluminescent lights and darts aside as the 45-ton bull sperm whale sweeps through with booming sonar!',
    sealInteraction:
      'Dims its glowing chin lure instantly when it feels the water wake of the huge diving elephant seal!',
  },
  {
    id: 'dumbo',
    name: 'Antarctic Dumbo Octopus',
    emoji: '🐙',
    kind: 'dumbo',
    minDepth: 1150,
    maxDepth: 2100,
    color: '#f472b6',
    accent: '#fbcfe8',
    speed: 40,
    size: 28,
    zoneLabel: 'Midnight Zone • 1150–2100m',
    description:
      'One of the cutest deep-sea animals! It flaps two ear-like fins on its head to fly gracefully through the freezing pitch-black abyss.',
    whaleInteraction:
      'Flaps its little pink fins cheerfully in the dark—way too small to interest a hungry bull sperm whale!',
    sealInteraction:
      'Floats gently above the dark abyssal floor—much too tiny for a 3-ton bull elephant seal to chase!',
  },
  {
    id: 'biolum_jelly',
    name: 'Crown Bioluminescent Jelly',
    emoji: '🪼',
    kind: 'jellyfish',
    minDepth: 1020,
    maxDepth: 2150,
    color: '#a855f7',
    accent: '#22d3ee',
    speed: 26,
    size: 32,
    zoneLabel: 'Midnight Zone • 1000–2150m',
    description:
      'When bumped in the dark, this deep-sea jelly sets off a dazzling "burglar alarm" ring of flashing neon purple and cyan light!',
    whaleInteraction:
      'Pulses with brilliant neon rings as the whale’s giant tail fluke creates a gentle swirl nearby.',
    sealInteraction:
      'Lights up like a neon firework ring in the elephant seal’s flipper wake!',
  },
  {
    id: 'sea_spider',
    name: 'Giant Antarctic Sea Spider',
    emoji: '🕷️',
    kind: 'sea_spider',
    minDepth: 1050,
    maxDepth: 2350,
    color: '#fb923c',
    accent: '#fed7aa',
    speed: 22,
    size: 34,
    zoneLabel: 'Midnight Seafloor • 1050–2350m',
    description:
      'An example of "polar gigantism"! Cold oxygen-rich Antarctic water lets deep seafloor sea spiders grow as wide as a dinner plate!',
    whaleInteraction:
      'Tiptoes slowly across the icy seabed far below, ignoring the giant whale sweeping overhead.',
    sealInteraction:
      'Crawls across the glass-sponge shelf right as the male elephant seal glides past hunting toothfish!',
  },
  {
    id: 'southern_elephant_seal',
    name: 'Southern Elephant Seal',
    emoji: '🦭',
    kind: 'elephant_seal',
    minDepth: 250,
    maxDepth: 900,
    color: '#8b7355',
    accent: '#d6c3a5',
    speed: 65,
    size: 46,
    zoneLabel: 'Twilight Zone • 250–900m',
    description:
      'The largest seal on Earth and the deepest-diving pinniped (up to 2,388 m)! It takes upside-down "sleep spiral" naps around 300 m to stay safe from surface predators!',
    whaleInteraction:
      'Two deep-sea champions cross paths in the Twilight Zone! The elephant seal drifts gently by—sometimes snoozing in a slow spiral—while hunting without sonar.',
    sealInteraction:
      'Another bull elephant seal foraging across the Southern Ocean shelf!',
  },
  {
    id: 'bull_sperm_whale_neighbor',
    name: 'Bull Sperm Whale',
    emoji: '🐋',
    kind: 'sperm_whale',
    minDepth: 450,
    maxDepth: 1500,
    color: '#3b506e',
    accent: '#9be9ff',
    speed: 78,
    size: 68,
    zoneLabel: 'Twilight & Midnight • 450–1500m',
    description:
      'A 45-ton toothed giant using 230-decibel echolocation sonar to hunt deep-sea squids and toothfish in total darkness!',
    whaleInteraction:
      'Exchanges rhythmic golden click "codas" (like deep-sea Morse code!) to greet its clan mate across the dark trench!',
    sealInteraction:
      'The bull sperm whale glides past with booming sonar clicks—way too big to bother an agile elephant seal, as both share the deep Antarctic hunting grounds!',
  },
  {
    id: 'beluga_whale',
    name: 'Beluga Whale',
    emoji: '🐋',
    kind: 'beluga',
    minDepth: 15,
    maxDepth: 550,
    color: '#eef8ff',
    accent: '#bae6fd',
    speed: 62,
    size: 46,
    region: 'arctic',
    zoneLabel: 'Arctic Sunlight & Twilight • 15–550m',
    description:
      'The Narwhal’s closest living cousin! Pure snowy white with a flexible neck and no dorsal fin, nicknamed the "Canary of the Sea" for its rich chirps and whistles.',
    whaleInteraction: 'Lives in the Arctic Ocean at the opposite pole from Antarctic sperm whales.',
    sealInteraction: 'An Arctic cousin of the Narwhal living in northern sea ice.',
    narwhalInteraction:
      'Close Arctic cousins! Belugas and Narwhals share icy Baffin Bay leads and occasionally even travel in mixed pods!',
  },
  {
    id: 'greenland_shark',
    name: 'Greenland Shark',
    emoji: '🦈',
    kind: 'greenland_shark',
    minDepth: 320,
    maxDepth: 1750,
    color: '#5b6673',
    accent: '#94a3b8',
    speed: 24,
    size: 62,
    region: 'arctic',
    zoneLabel: 'Arctic Twilight & Midnight • 320–1750m',
    description:
      'The longest-lived vertebrate on Earth — capable of living 250 to 400+ years in freezing -1°C Arctic depths while cruising at less than 1 mph!',
    whaleInteraction: 'An ancient Arctic deep-sea sleeper shark living at the opposite pole.',
    sealInteraction: 'Slow-gliding Arctic sleeper shark inhabiting frigid northern canyons.',
    narwhalInteraction:
      'This 400-year-old Arctic giant cruises silently through the pitch-black Baffin Bay trenches — far too slow to catch an agile, sonar-guided Narwhal!',
  },
  {
    id: 'ringed_seal',
    name: 'Arctic Ringed Seal',
    emoji: '🦭',
    kind: 'ringed_seal',
    minDepth: 10,
    maxDepth: 240,
    color: '#7e8c99',
    accent: '#d6e4f0',
    speed: 66,
    size: 32,
    region: 'arctic',
    zoneLabel: 'Arctic Sunlight Zone • 10–240m',
    description:
      'A small, silver-ringed Arctic seal that claws breathing holes through thick winter sea ice and hunts Arctic cod right beside Narwhals!',
    whaleInteraction: 'Small northern ice seal living strictly in the Arctic Ocean.',
    sealInteraction: 'The Arctic counterpart to Antarctic ice seals.',
    narwhalInteraction:
      'Shares the same narrow Arctic pack-ice leads and hunts the same schools of Arctic cod beneath the ice!',
  },
  {
    id: 'antarctic_sea_star',
    name: 'Antarctic Sea Star',
    emoji: '⭐',
    kind: 'sea_star',
    minDepth: 15,
    maxDepth: 95,
    color: '#fb7185',
    accent: '#fecdd3',
    speed: 6,
    size: 22,
    region: 'antarctic',
    episodeOnly: 'brinicle',
    zoneLabel: 'Antarctic Sea-Ice Shelf • 15–95m',
    description:
      'A bright coral-red polar starfish (Odontaster validus) that inches across the shallow Antarctic seabed. During rare winter brinicle events, slow sea stars must inch out of the sinking brine web before it freezes!',
    whaleInteraction: 'Lives on sunlit shallow Antarctic reefs above the deep-diving sperm whale trenches.',
    sealInteraction: 'Slow seabed inhabitant patrolling shallower coastal shelves.',
    weddellInteraction: 'Rests right on the sunlit rocky shelf beneath the Weddell seal’s fast-ice hunting grounds!',
  },
  {
    id: 'antarctic_sea_urchin',
    name: 'Antarctic Sea Urchin',
    emoji: '🟣',
    kind: 'sea_urchin',
    minDepth: 15,
    maxDepth: 95,
    color: '#c084fc',
    accent: '#e9d5ff',
    speed: 4,
    size: 20,
    region: 'antarctic',
    episodeOnly: 'brinicle',
    zoneLabel: 'Antarctic Sea-Ice Shelf • 15–95m',
    description:
      'A spiny polar sea urchin grazing on seabed algae in -1.9°C Antarctic shallows—covered in delicate calcified spines that trap frost crystals if touched by a descending brinicle.',
    whaleInteraction: 'Grazes on shallow polar shelves far above deep pelagic sperm whale zones.',
    sealInteraction: 'Benthic grazer anchored along coastal Antarctic ledges.',
    weddellInteraction: 'Often spotted across sandy shallow shelves directly below fast-ice breathing holes!',
  },
  {
    id: 'yeti_crab',
    name: 'Antarctic Yeti ("Hoff") Crab',
    emoji: '🦀',
    kind: 'yeti_crab',
    minDepth: 2340,
    maxDepth: 2410,
    color: '#f8fafc',
    accent: '#fbbf24',
    speed: 8,
    size: 24,
    region: 'antarctic',
    episodeOnly: 'hydrothermal',
    zoneLabel: 'Midnight Vent Oasis • 2,340–2,410m',
    description:
      'Discovered in 2010 on Antarctica’s East Scotia Ridge! This fluffy white crab piles hundreds-deep on the warm 20°C flanks of black smokers, waving hairy chest bristles to farm chemosynthetic bacteria in total darkness!',
    whaleInteraction: 'Thrives on deep volcanic chimneys along the same abyssal ridges visited by deep-diving bull sperm whales!',
    sealInteraction: 'Lives along Antarctica’s 2,400 m volcanic vents near the deepest record dives of Southern elephant seals!',
  },
  {
    id: 'vent_octopus',
    name: 'Ghost Vent Octopus',
    emoji: '🐙',
    kind: 'vent_octopus',
    minDepth: 2330,
    maxDepth: 2405,
    color: '#e2e8f0',
    accent: '#bae6fd',
    speed: 44,
    size: 30,
    region: 'antarctic',
    episodeOnly: 'hydrothermal',
    zoneLabel: 'Midnight Vent Oasis • 2,330–2,405m',
    description:
      'A ghostly pale abyssal octopus lacking ink sacs or camouflage pigments—hunting Yeti crabs and vent shrimp right beside glowing 380°C mineral chimneys at 241 atm pressure!',
    whaleInteraction: 'A rare abyssal neighbor patrolling volcanic rift basalt around 2,400 meters.',
    sealInteraction: 'Glides silently along deep basaltic vent fields near elephant seals’ maximum diving depth.',
  },
  {
    id: 'vent_shrimp',
    name: 'Thermal Vent Shrimp',
    emoji: '🦐',
    kind: 'vent_shrimp',
    minDepth: 2340,
    maxDepth: 2400,
    color: '#cbd5e1',
    accent: '#fb923c',
    speed: 58,
    size: 22,
    region: 'antarctic',
    episodeOnly: 'hydrothermal',
    zoneLabel: 'Midnight Vent Oasis • 2,340–2,400m',
    description:
      'Swarming around pitch-black hydrothermal chimneys, these specialized vent shrimp have traded normal eyes for glowing orange dorsal heat-sensors that detect faint thermal glow around scalding water!',
    whaleInteraction: 'Swarms near mineral plumes in the pitch-black Midnight Zone while farming vent microbes.',
    sealInteraction: 'Darts through warm mineral currents along the deep East Scotia Ridge rift.',
  },
  {
    id: 'hagfish',
    name: 'Deep-Sea Hagfish',
    emoji: '🐍',
    kind: 'hagfish',
    minDepth: 2100,
    maxDepth: 2210,
    color: '#c08497',
    accent: '#f4a2b8',
    speed: 36,
    size: 34,
    region: 'both',
    episodeOnly: 'whalefall',
    zoneLabel: 'Abyssal Whale Fall • 2,100–2,200m',
    description:
      'Ancient jawless scavengers with no backbone and four hearts! Hagfish can tie their flexible bodies into knots for leverage and instantly release gallons of micro-fiber slime to deter predators.',
    whaleInteraction: 'One of the very first abyssal scavengers to follow scent plumes to a sunken whale fall.',
    sealInteraction: 'Burrows in muddy abyssal plains far below most polar seal dives, thriving on sunken nutrients.',
  },
  {
    id: 'giant_isopod',
    name: 'Giant Deep-Sea Isopod',
    emoji: '🪲',
    kind: 'giant_isopod',
    minDepth: 2140,
    maxDepth: 2210,
    color: '#94a3b8',
    accent: '#e2e8f0',
    speed: 22,
    size: 28,
    region: 'both',
    episodeOnly: 'whalefall',
    zoneLabel: 'Abyssal Whale Fall • 2,140–2,200m',
    description:
      'A football-sized armored cousin of the backyard roly-poly! Built for extreme feast-or-famine deep-sea living, a giant isopod can survive over four years without eating between whale falls.',
    whaleInteraction: 'Scuttles across the abyssal mud to feast when a sunken whale delivers a rare windfall of food.',
    sealInteraction: 'Lives peacefully along the freezing 2,200-meter abyssal plain, curling into an armored ball if startled.',
  },
  {
    id: 'rattail_fish',
    name: 'Abyssal Rattail (Grenadier)',
    emoji: '🐟',
    kind: 'rattail_fish',
    minDepth: 2050,
    maxDepth: 2205,
    color: '#64748b',
    accent: '#93c5fd',
    speed: 44,
    size: 36,
    region: 'both',
    episodeOnly: 'whalefall',
    zoneLabel: 'Abyssal Whale Fall • 2,050–2,200m',
    description:
      'One of the most abundant deep-sea fishes on Earth! With a bulbous head, sensitive chin barbel, and long tapering tail, rattails cruise miles of pitch-black seabed sniffing out sunken feasts.',
    whaleInteraction: 'Arrives within hours of a whale fall, hovering gently above the seafloor alongside sleeper sharks.',
    sealInteraction: 'A slow-metabolism abyssal cruiser that conserves energy in near-freezing 1.1°C deep currents.',
  },
  {
    id: 'osedax_worm',
    name: 'Osedax ("Bone-Eating Worm")',
    emoji: '🌺',
    kind: 'osedax_worm',
    minDepth: 2170,
    maxDepth: 2205,
    color: '#e11d48',
    accent: '#fda4af',
    speed: 8,
    size: 24,
    region: 'both',
    episodeOnly: 'whalefall',
    zoneLabel: 'Whale Fall Skeleton • 2,200m',
    description:
      'Nicknamed "zombie worms," Osedax have NO mouth and NO stomach! Their bright crimson feathery plumes breathe oxygen while green acid-secreting roots tunnel into solid whale bone with help from symbiotic bacteria.',
    whaleInteraction: 'Transforms a whale’s skeleton into a swaying crimson garden for years, unlocking nutrients locked inside dense bone.',
    sealInteraction: 'Turns bare abyssal skeletons into bustling micro-habitats for deep-sea crabs, clams, and octopuses.',
  },
];

// Educational superpowers for the Field Guide & live narration
export const WHALE_ADAPTATIONS: readonly WhaleAdaptation[] = [
  {
    diver: 'whale',
    emoji: '💨',
    title: '45° Angled Blowhole',
    depth: '0 m • Surface',
    text: 'A sperm whale’s blowhole sits on the front-left of its giant head, making a unique bushy spout that shoots forward at a 45° angle!',
  },
  {
    diver: 'whale',
    emoji: '🩸',
    title: 'Super-Oxygen Muscles',
    depth: '0 – 100 m',
    text: 'Instead of keeping oxygen in its lungs, a sperm whale packs it into its dark-red muscles using a protein called myoglobin—holding its breath for up to 90 minutes!',
  },
  {
    diver: 'whale',
    emoji: '🫁',
    title: 'Collapsible Lungs',
    depth: '100 – 200 m',
    text: 'Its flexible, hinged ribcage lets its lungs safely fold flat under deep-sea pressure. This keeps most nitrogen out of its blood, lowering its risk of "the bends"!',
  },
  {
    diver: 'whale',
    emoji: '🧊',
    title: 'Built-in Submarine Buoyancy',
    depth: '200 – 500 m',
    text: 'Its giant boxy head holds tons of waxy spermaceti oil. By pulling freezing Antarctic water into its nose, it cools the wax so it becomes heavy and helps the whale sink effortlessly!',
  },
  {
    diver: 'whale',
    emoji: '❤️',
    title: 'Slow-Motion Heartbeat',
    depth: '400 – 1,000 m',
    text: 'Called "bradycardia," its heart slows from ~60 beats per minute down to just 10–15 beats per minute, saving precious oxygen for its brain and swimming muscles.',
  },
  {
    diver: 'whale',
    emoji: '📡',
    title: 'Loudest Sound on Earth!',
    depth: '300 – 2,150 m',
    text: 'Sperm whale echolocation clicks reach 230 decibels—louder than a rocket launch! As it closes in on prey, clicks speed into a 10–30 kHz hunting buzz!',
  },
  {
    diver: 'whale',
    emoji: '😴',
    title: 'Vertical Drift-Sleep Pod',
    depth: '10 – 20 m',
    text: 'Buoyed up by warm, lighter spermaceti oil in their giant boxy heads, sperm whales sink tails-first and hang motionless vertically just beneath the waves in silent groups for ~10–15 minutes!',
  },
  {
    diver: 'whale',
    emoji: '🗜️',
    title: '200-Atmosphere Armor',
    depth: '1,000 – 2,150 m',
    text: 'At 2,000+ meters deep, water pressure is over 200 times stronger than at the surface! Thick blubber and fluid-filled tissues keep deep divers safe and uncrushed.',
  },
  {
    diver: 'seal',
    emoji: '💨',
    title: 'Exhale Before Diving!',
    depth: '0 m • Surface',
    text: 'Unlike sperm whales, elephant seals breathe out right before diving! Starting with nearly empty lungs keeps nitrogen out of their blood and helps them sink cleanly.',
  },
  {
    diver: 'seal',
    emoji: '🩸',
    title: 'Super-Blood Oxygen Tank',
    depth: '0 – 2,388 m',
    text: 'Over 20% of an elephant seal’s body weight is oxygen-rich blood (almost 3× a human’s ratio!), packed with hemoglobin and dark myoglobin muscles for 20–120 minute dives!',
  },
  {
    diver: 'seal',
    emoji: '❤️',
    title: 'Extreme 6-BPM Bradycardia',
    depth: '200 – 2,388 m',
    text: 'Its heart plummets from ~100 beats per minute on the ice down to just 6–10 beats per minute underwater—saving huge amounts of oxygen!',
  },
  {
    diver: 'seal',
    emoji: '🧠',
    title: 'Core-Only Blood Flow',
    depth: '100 – 2,388 m',
    text: 'Via "peripheral vasoconstriction," the seal squeezes blood vessels to its skin and flippers, routing warm oxygen strictly to its brain, heart, and swimming core!',
  },
  {
    diver: 'seal',
    emoji: '💤',
    title: 'Dedicated Sleep-Spiral Dives',
    depth: '260 – 380 m',
    text: 'On dedicated ~30-minute drift dives (separate from hunting!), elephant seals sink to predator-safe Twilight waters, flip upside-down in REM sleep, and spiral like a falling leaf!',
  },
  {
    diver: 'seal',
    emoji: '〰️',
    title: 'Radar-Sensitive Whiskers',
    depth: 'Hunting Zone',
    text: 'With no sonar, elephant seals use giant night-vision eyes and bumpy, ultra-sensitive whiskers (vibrissae) to feel the invisible water wakes left behind by fleeing fish and squid!',
  },
  {
    diver: 'weddell',
    emoji: '❄️',
    title: 'Ice-Sawing Canine Teeth',
    depth: '0 m (Fast Ice)',
    text: 'Weddell seals live farther south than any other mammal! They use protruding upper canine and incisor teeth to continuously ream and saw breathing holes open through solid Antarctic sea ice.',
  },
  {
    diver: 'weddell',
    emoji: '🩸',
    title: 'Spleen Oxygen Turbo',
    depth: '40 – 240 m',
    text: 'Like a biological scuba reserve, a Weddell seal’s massive spleen contracts mid-dive—squeezing a surge of oxygen-rich red blood cells directly into its bloodstream to extend dives past an hour!',
  },
  {
    diver: 'weddell',
    emoji: '🫧',
    title: 'Bubble-Flush Hunting',
    depth: '120 – 450 m',
    text: 'To catch hiding Antarctic silverfish and cod tucked into icy crevices, Weddell seals blow sharp streams of air bubbles straight into the ice pockets to startle prey out into open water!',
  },
  {
    diver: 'weddell',
    emoji: '🛸',
    title: 'Sci-Fi Underwater Trills',
    depth: '110 – 723 m',
    text: 'Weddell seals are among the most vocal seals on Earth! Their eerie, descending "laser-beam" trills and chirps echo for miles under the ice to defend breathing holes and navigate.',
  },
  {
    diver: 'weddell',
    emoji: '❤️',
    title: 'Under-Ice Bradycardia',
    depth: '150 – 723 m',
    text: 'Their heart rate drops from ~75 bpm at the breathing hole down to 12–14 bpm under the ice, allowing 45 to 82 minute dives down to 723 meters without surfacing!',
  },
  {
    diver: 'weddell',
    emoji: '💤',
    title: 'Breathing-Hole Float Nap',
    depth: '4 – 10 m',
    text: 'Between under-ice hunts, Weddell seals hang peacefully suspended just meters beneath their glowing turquoise breathing hole—safe from killer whales and leopard seals patrolling the open pack ice!',
  },
  {
    diver: 'narwhal',
    emoji: '🦄',
    title: '10-Million-Nerve Sensory Tusk',
    depth: '0 – 1,800 m',
    text: 'A Narwhal’s iconic 3-meter spiraled tusk is actually an inside-out left canine tooth packed with ~10 million microscopic nerve tubules that sense water salinity, temperature, and pressure!',
  },
  {
    diver: 'narwhal',
    emoji: '⚡',
    title: 'Tusk-Tap Stun & Suction',
    depth: 'Hunting Zone',
    text: 'With no chewing teeth in their mouth, Narwhals swing their tusk sideways to tap and stun darting Arctic cod and halibut—then reverse-suction them whole!',
  },
  {
    diver: 'narwhal',
    emoji: '🎯',
    title: '5° Laser-Beam Sonar',
    depth: '140 – 1,800 m',
    text: 'Narwhals emit the narrowest, most directional echolocation beam (~5°) ever measured in any animal—acting like a surgical flashlight to scan Baffin Bay trenches and thread tight ice cracks!',
  },
  {
    diver: 'narwhal',
    emoji: '❄️',
    title: 'Dorsal-Finless Ice Glider',
    depth: '0 m (Pack Ice)',
    text: 'Evolution erased the Narwhal’s dorsal fin (leaving only a low ridge) so it can glide belly-up or upright directly beneath jagged Arctic winter pack ice without scraping or getting snagged!',
  },
  {
    diver: 'narwhal',
    emoji: '❤️',
    title: 'Deep-Freeze Bradycardia',
    depth: '600 – 1,800 m',
    text: 'In pitch-black winter dives to 1,800 m (180 atmospheres!), a Narwhal’s heart slows from ~60 bpm down to 6 bpm while dark-red myoglobin muscles power 15–20 deep dives every single day!',
  },
  {
    diver: 'narwhal',
    emoji: '🧠',
    title: 'Half-Brain Ice-Lead Sleep',
    depth: '6 – 14 m',
    text: 'Because shifting Arctic sea ice can freeze shut at any moment, Narwhals rest in unihemispheric slow-wave sleep—shutting down one brain hemisphere at a time while the other stays alert for open water!',
  },
  {
    diver: 'penguin',
    emoji: '🫧',
    title: 'Micro-Bubble Drag Reduction',
    depth: '45 – 0 m (Ascent)',
    text: 'Emperor penguins trap a compressed air-coat inside tightly interlocked feathers, then flush millions of microscopic bubbles during sprints and ascent—cutting water friction to double burst speed and rocket +2 m onto fast ice!',
  },
  {
    diver: 'penguin',
    emoji: '🫁',
    title: 'Air Sacs & Rigid Avian Lungs (45% O₂)',
    depth: '0 – 565 m',
    text: 'Unlike seals that exhale first, penguins inhale before plunging! Compressible air sacs cushion 57 atm pressure while rigid, flow-through parabronchial lungs hold ~45% of total oxygen reserves.',
  },
  {
    diver: 'penguin',
    emoji: '❤️',
    title: '15 bpm Bradycardia & 12 mmHg Hypoxia',
    depth: '150 – 565 m',
    text: 'Heart rate drops from ~92 bpm to ~15 bpm while ultra-high-affinity blood (30% O₂) and crimson pectoral flight-keel myoglobin (25% O₂) keep muscles firing down to ~12 mmHg oxygen!',
  },
  {
    diver: 'penguin',
    emoji: '👁️',
    title: 'Flattened-Cornea Underwater Vision',
    depth: '0 – 565 m',
    text: 'With no sonar clicks or seal whiskers, Emperor penguins rely on a flattened cornea and super-flexible eye lens to focus crisply in both polar air and dim 500 m twilight water!',
  },
  {
    diver: 'penguin',
    emoji: '💤',
    title: '4-Second Ice-Shelf Micro-Naps',
    depth: '0 m (Snow Shelf)',
    text: 'Emperor penguins never sleep underwater—instead they take thousands of 4-second microsleeps right atop the fast-ice shelf, blinking open every few seconds to watch for patrolling Leopard seals below!',
  },
  {
    diver: 'leatherback',
    emoji: '🔥',
    title: 'Gigantothermy (+18°C Core)',
    depth: '10 m+',
    text: 'A giant ~600 kg body, thick insulating fat, and nonstop wing-flight swimming keep a leatherback’s core up to 18°C warmer than cold Nova Scotia water.',
  },
  {
    diver: 'leatherback',
    emoji: '🔁',
    title: 'Flipper-Base Heat Exchangers',
    depth: '10 m+',
    text: 'Blood-vessel bundles in the flipper bases hand heat from warm outgoing blood back to cold returning blood instead of losing it to the sea.',
  },
  {
    diver: 'leatherback',
    emoji: '🛡️',
    title: '7-Ridge Flexible Shell & Flat Windpipe',
    depth: '35 m+',
    text: 'Unlike hard-shelled sea turtles, a leatherback’s leathery carapace has no rigid plates so it flexes under pressure, while its cartilaginous windpipe folds flat instead of being crushed.',
  },
  {
    diver: 'leatherback',
    emoji: '🦷',
    title: 'Spiky Esophageal Ratchet',
    depth: 'All Depths',
    text: 'Backward-pointing keratinized spikes line its throat—gripping slippery jellyfish and pyrosomes while excess seawater squirts back out the mouth.',
  },
  {
    diver: 'beaked_whale',
    emoji: '🔇',
    title: 'Radio Silence & Diagonal Ascent',
    depth: '0–760 m',
    text: 'Descends in vocal silence until ~450–525 m, stops clicking around ~760 m on the climb, and glides diagonally ~1 km away—a stealth tactic modeled to cut killer whale ambush risk.',
  },
  {
    diver: 'beaked_whale',
    emoji: '🫁',
    title: 'Progressive Lung Collapse & Myoglobin',
    depth: '100 m+',
    text: 'Progressive alveolar collapse below ~50–100 m sharply limits nitrogen uptake at depth, while myoglobin-packed muscles store extra oxygen for hour-long plunges.',
  },
  {
    diver: 'beaked_whale',
    emoji: '🫧',
    title: 'Recessed Flipper Pockets',
    depth: 'All Depths',
    text: 'Shallow flank pockets let the small pectoral flippers tuck flush against the torso, streamlining the body for long, energy-saving glides.',
  },
  {
    diver: 'beaked_whale',
    emoji: '🦑',
    title: 'Piston-Tongue Suction Vacuum',
    depth: '500–2,992 m',
    text: 'Functionally toothless, it flares V-shaped throat grooves and retracts its muscular tongue like a piston to vacuum deep-sea squid and fish whole.',
  },
  {
    diver: 'bluefin_tuna',
    emoji: '🔥',
    title: 'Hot Engine, Cold Gill-Fed Heart',
    depth: '0–800 m',
    text: 'Countercurrent retia mirabilia keep deep red swimming muscle up to 10–20°C warmer than cold water in large adults, while the gill-fed heart chills to ocean temperature—driving vertical bounce dives to rewarm.',
  },
  {
    diver: 'bluefin_tuna',
    emoji: '⚙️',
    title: 'Lymphatic Hydraulic Turning Fins',
    depth: 'All Depths',
    text: 'Skeletal muscles pump lymphatic fluid into vascular sinuses at the base of the 2nd dorsal and anal fins to stiffen them for sharp turns, while the 1st dorsal and pectorals fold into body grooves.',
  },
  {
    diver: 'bluefin_tuna',
    emoji: '🌊',
    title: '24/7 Obligate Ram Ventilation',
    depth: 'All Depths',
    text: 'Without effective buccal pumping, Pacific bluefin must swim continuously with mouth slightly parted—even at night they keep gliding or hunting in the dark.',
  },
  {
    diver: 'bluefin_tuna',
    emoji: '⚡',
    title: 'Cavitation Speed Limit (~36–54 km/h)',
    depth: '0–50 m',
    text: 'Bluefin cruise steadily around 3–6 km/h; near the surface, cavitation physics limits burst speeds to roughly 36–54 km/h—busting the 70+ km/h myth.',
  },
];

export const SPERM_WHALE_CODA_PATTERNS: readonly SpermWhaleCodaPattern[] = [
  { name: 'Antarctic 3+2', label: '••• — ••', beatsSec: [0, 0.24, 0.48, 0.96, 1.2] },
  { name: 'Southern 5R', label: '• • • • •', beatsSec: [0, 0.28, 0.56, 0.84, 1.12] },
  { name: 'Polar 1+1+3', label: '• — • — •••', beatsSec: [0, 0.4, 0.8, 1.02, 1.24] },
];

/**
 * Information-dense naturalist documentary scripts (~20–32 words, ~6–9 s each) crafted
 * for warm, unhurried vocal delivery—highlighting deep-sea physics, physiological
 * adaptations, prey biology, and species-unique foraging and surfacing behaviors.
 */
export const NARRATION_CUES: Record<NarrationCueId, NarrationCue> = {
  // Episode 1 — The Antarctic Brinicle
  brinicle_ch0: {
    id: 'brinicle_ch0',
    priority: 'major',
    text: 'Above us, minus twenty degree polar air freezes pure water into sea ice—expelling concentrated, hyper-salty liquid brine through microscopic channels.',
    clipPath: 'audio/narration/brinicle_ch0.wav',
  },
  brinicle_ch1: {
    id: 'brinicle_ch1',
    priority: 'major',
    text: 'Too salty to freeze at minus six degrees, this dense brine plume sinks through warmer seawater—instantly crystallizing a hollow, porous stalactite of ice.',
    clipPath: 'audio/narration/brinicle_ch1.wav',
  },
  brinicle_ch2: {
    id: 'brinicle_ch2',
    priority: 'major',
    text: 'Contact with the Antarctic seabed. Guided by the slope, the supercooled brine fans outward into a creeping, crystalline sheet of anchor ice.',
    clipPath: 'audio/narration/brinicle_ch2.wav',
  },
  brinicle_ch3: {
    id: 'brinicle_ch3',
    priority: 'major',
    text: 'Warm-blooded Weddell seals and antifreeze-blooded icefish dart clear, while slow-moving sea stars and urchins risk being entombed in solid frost.',
    clipPath: 'audio/narration/brinicle_ch3.wav',
  },

  // Episode 2 — Black Smokers & Yeti Crabs
  hydrothermal_ch0: {
    id: 'hydrothermal_ch0',
    priority: 'major',
    text: 'Two thousand four hundred meters down, tectonic fissures split Antarctica’s East Scotia Ridge—drawing frigid seawater deep into superheated volcanic rock.',
    clipPath: 'audio/narration/hydrothermal_ch0.wav',
  },
  hydrothermal_ch1: {
    id: 'hydrothermal_ch1',
    priority: 'major',
    text: 'Superheated to three hundred eighty degrees, mineral-rich fluid erupts skyward—yet under two hundred forty atmospheres of pressure, it cannot boil.',
    clipPath: 'audio/narration/hydrothermal_ch1.wav',
  },
  hydrothermal_ch2: {
    id: 'hydrothermal_ch2',
    priority: 'major',
    text: 'Crowded into the narrow twenty-degree thermal halo, blind pale Yeti crabs wave hairy claws to cultivate dense gardens of sulfur-eating bacteria.',
    clipPath: 'audio/narration/hydrothermal_ch2.wav',
  },
  hydrothermal_ch3: {
    id: 'hydrothermal_ch3',
    priority: 'major',
    text: 'No photon of sunlight ever penetrates here. Chemosynthesis—converting toxic hydrogen sulfide into living energy—powers an entire polar oasis.',
    clipPath: 'audio/narration/hydrothermal_ch3.wav',
  },

  // Episode 3 — Abyssal Whale Fall
  whalefall_ch0: {
    id: 'whalefall_ch0',
    priority: 'major',
    text: 'At the sunlit surface, pod mates gently prop up a weakened elder for one final breath—a documented act of cetacean compassion before it slips silently into the abyss.',
    clipPath: 'audio/narration/whalefall_ch0.wav',
  },
  whalefall_ch1: {
    id: 'whalefall_ch1',
    priority: 'major',
    text: 'Two thousand two hundred meters down, one whale delivers two thousand years of marine snow—drawing sleeper sharks, knot-tying hagfish, rattails, and giant isopods across the dark seabed.',
    clipPath: 'audio/narration/whalefall_ch1.wav',
  },
  whalefall_ch2: {
    id: 'whalefall_ch2',
    priority: 'major',
    text: 'Months later, crimson feathery Osedax—mouthless bone-eating zombie worms—bloom across the ivory skeleton, using acid-secreting roots and symbiotic bacteria to unlock deep bone lipids.',
    clipPath: 'audio/narration/whalefall_ch2.wav',
  },
  whalefall_ch3: {
    id: 'whalefall_ch3',
    priority: 'major',
    text: 'Five years on, anaerobic bacteria convert marrow lipids into hydrogen sulfide—powering a glowing chemosynthetic reef of clams, crabs, and octopuses that can thrive for fifty years.',
    clipPath: 'audio/narration/whalefall_ch3.wav',
  },

  // Episode 4 — The Great Diel Vertical Migration
  dvm_ch0: {
    id: 'dvm_ch0',
    priority: 'major',
    text: 'As the polar autumn sun dips behind the icebergs, daytime hunters like penguins and leopard seals settle in to snooze—while five hundred meters below, Earth’s largest daily migration wakes up.',
    clipPath: 'audio/narration/dvm_ch0.wav',
  },
  dvm_ch1: {
    id: 'dvm_ch1',
    priority: 'major',
    text: 'Following a moving band of dim twilight called an isolume, billions of lanternfish, krill, glass squids, and comb jellies ride a five-hundred-meter living elevator toward the starry surface.',
    clipPath: 'audio/narration/dvm_ch1.wav',
  },
  dvm_ch2: {
    id: 'dvm_ch2',
    priority: 'major',
    text: 'Under starlight, lanternfish match the sky with glowing belly lights to erase their shadows—while their packed gas-filled swim bladders bounce sonar back like a solid Phantom Seafloor!',
    clipPath: 'audio/narration/dvm_ch2.wav',
  },
  dvm_ch3: {
    id: 'dvm_ch3',
    priority: 'major',
    text: 'The first pale rays of polar dawn stir the surface predators awake—sending the entire glowing city racing back down five hundred meters into protective darkness.',
    clipPath: 'audio/narration/dvm_ch3.wav',
  },
  bubble_net_ch0: {
    id: 'bubble_net_ch0',
    priority: 'major',
    text: 'Off the Antarctic Peninsula, three humpback whales locate a scattered swarm of krill and dive in a tightening downward spiral to lock their prey in the open water.',
    clipPath: 'audio/narration/bubble_net_ch0.wav',
  },
  bubble_net_ch1: {
    id: 'bubble_net_ch1',
    priority: 'major',
    text: 'Fifty meters down, the lead whale unleashes a wall of rising air bubbles. By Boyle’s Law, falling hydrostatic pressure expands every bubble as it climbs, weaving a shimmering acoustic cage.',
    clipPath: 'audio/narration/bubble_net_ch1.wav',
  },
  bubble_net_ch2: {
    id: 'bubble_net_ch2',
    priority: 'major',
    text: 'A one-hundred-twenty-decibel trumpet blast echoes below as pod mates seal the bottom of the net—while the lead humpback rockets vertically upward with an eighty-degree scoop jaw wide open to engulf the entire krill swarm.',
    clipPath: 'audio/narration/bubble_net_ch2.wav',
  },
  bubble_net_ch3: {
    id: 'bubble_net_ch3',
    priority: 'major',
    text: 'Jaws clamped around fifteen thousand gallons of seawater, the whale presses up with its giant tongue—squeezing the water out through its baleen and trapping every krill inside.',
    clipPath: 'audio/narration/bubble_net_ch3.wav',
  },
  orca_wave_wash_ch0: {
    id: 'orca_wave_wash_ch0',
    priority: 'major',
    text: 'Beside a drifting Antarctic ice floe, a Type B1 killer whale rises straight up in a spy-hop—spotting a Weddell seal above and pulsing family calls beneath the water.',
    clipPath: 'audio/narration/orca_wave_wash_ch0.wav',
  },
  orca_wave_wash_ch1: {
    id: 'orca_wave_wash_ch1',
    priority: 'major',
    text: 'Four orcas align wing-to-wing and charge in unison. Their bow wakes merge into one towering wave crest that slams the ice and cracks a slab clean away.',
    clipPath: 'audio/narration/orca_wave_wash_ch1.wav',
  },
  orca_wave_wash_ch2: {
    id: 'orca_wave_wash_ch2',
    priority: 'major',
    text: 'Pass after pass, wave energy fractures the ice floe smaller until the final surge tilts the remaining slab and washes the Weddell seal into the open lead.',
    clipPath: 'audio/narration/orca_wave_wash_ch2.wav',
  },
  orca_wave_wash_ch3: {
    id: 'orca_wave_wash_ch3',
    priority: 'major',
    text: 'Fluke-slap bubble bursts boil to the surface, yet the agile Weddell seal weaves in tight turns through brash ice and hauls out safely onto solid fast ice.',
    clipPath: 'audio/narration/orca_wave_wash_ch3.wav',
  },
  orca_wave_wash_ch3_capture: {
    id: 'orca_wave_wash_ch3_capture',
    priority: 'major',
    text: 'Fluke-slap bubble bursts cut off the seal’s path to the coast. The four Type B1 orcas close a tight pincer in crimson churn—and circle together to share their catch.',
    clipPath: 'audio/narration/orca_wave_wash_ch3_capture.wav',
  },
  brine_pool_ch0: {
    id: 'brine_pool_ch0',
    priority: 'major',
    text: 'Eighteen hundred meters beneath the waves, ancient buried salt dissolves into a seafloor basin—forming a mirror-smooth underwater lake with slow-motion waves lapping against a rocky shore.',
    clipPath: 'audio/narration/brine_pool_ch0.wav',
  },
  brine_pool_ch1: {
    id: 'brine_pool_ch1',
    priority: 'major',
    text: 'Even though this hypersaline brine is twelve degrees warmer than the frigid ocean above, five times the salt makes it so dense that salt beats heat—and sinking carcasses physically bounce and float on top of the invisible boundary.',
    clipPath: 'audio/narration/brine_pool_ch1.wav',
  },
  brine_pool_ch2: {
    id: 'brine_pool_ch2',
    priority: 'major',
    text: 'A daring cutthroat eel darts below the frontier to snatch a preserved meal, but the oxygen-free, sulfide-laced brine triggers instant toxic shock—coiling its body until it thrashes back up into breathable ocean water.',
    clipPath: 'audio/narration/brine_pool_ch2.wav',
  },
  brine_pool_ch3: {
    id: 'brine_pool_ch3',
    priority: 'major',
    text: 'Millimeters above the lethal lake, golden Bathymodiolus mussels farm methane-eating bacteria in their gills, while pale squat lobsters and white shrimp graze bacterial mats along the thriving sunless oasis.',
    clipPath: 'audio/narration/brine_pool_ch3.wav',
  },
  barreleye_thief_ch0: {
    id: 'barreleye_thief_ch0',
    priority: 'major',
    text: 'Seven hundred meters down, a tiny fish hangs perfectly still. Those two dark spots are not eyes—they are nostrils. Its real emerald eyes glow inside a clear glass dome, beneath a drifting siphonophore chandelier.',
    clipPath: 'audio/narration/barreleye_thief_ch0.wav',
  },
  barreleye_thief_ch1: {
    id: 'barreleye_thief_ch1',
    priority: 'major',
    text: 'A wandering copepod brushes a ghostly filament, triggering a violet alarm ripple. Below, the barreleye’s green-tinted lenses filter out dim blue skylight haze—snapping the trapped crustacean into sharp silhouette.',
    clipPath: 'audio/narration/barreleye_thief_ch1.wav',
  },
  barreleye_thief_ch2: {
    id: 'barreleye_thief_ch2',
    priority: 'major',
    text: 'As the fish pitches nose-up, its emerald eyes swivel forward from ninety degrees to zero like a camera gimbal—threading between venomous tentacles to snatch the stolen meal while its fluid dome deflects stinging cells harmlessly off the glass.',
    clipPath: 'audio/narration/barreleye_thief_ch2.wav',
  },
  barreleye_thief_ch3: {
    id: 'barreleye_thief_ch3',
    priority: 'major',
    text: 'With its stolen prize secured, the barreleye glides clear and levels out—rotating its emerald eyes smoothly back upward as the giant siphonophore drifts silently into the twilight.',
    clipPath: 'audio/narration/barreleye_thief_ch3.wav',
  },
  thresher_whip_ch0: {
    id: 'thresher_whip_ch0',
    priority: 'major',
    text: 'Twenty-two meters down in sunlit pelagic water, a pelagic thresher shark circles a shimmering sardine baitball—trailing a scythe-like upper tail fin as long as its entire body.',
    clipPath: 'audio/narration/thresher_whip_ch0.wav',
  },
  thresher_whip_ch1: {
    id: 'thresher_whip_ch1',
    priority: 'major',
    text: 'Lunging straight at the baitball flank, the shark flares its broad pectoral fins like underwater air-brakes, pitches nose-down, and coils elastic tension along its dorsal spine.',
    clipPath: 'audio/narration/thresher_whip_ch1.wav',
  },
  thresher_whip_ch2: {
    id: 'thresher_whip_ch2',
    priority: 'major',
    text: 'In about four-tenths of a second, the scythe tail whips overhead at nearly eighty kilometers an hour! Watch again in quarter-speed slow motion: bubbles burst from the tail tip, and the blow leaves several sardines stunned and easy to catch.',
    clipPath: 'audio/narration/thresher_whip_ch2.wav',
  },
  thresher_whip_ch3: {
    id: 'thresher_whip_ch3',
    priority: 'major',
    text: 'As the panicked school scatters into the sunlit blue, stunned silver sardines tumble slowly amid glittering loose scales—letting the thresher loop back calmly for an effortless harvest.',
    clipPath: 'audio/narration/thresher_whip_ch3.wav',
  },
  blue_whale_gulp_ch0: {
    id: 'blue_whale_gulp_ch0',
    priority: 'major',
    text: 'Off California’s Channel Islands, a shadow longer than two school buses glides down to a crimson cloud of krill—each one barely the size of a paperclip. The largest animal that has ever lived is about to go fishing.',
    clipPath: 'audio/narration/blue_whale_gulp_ch0.wav',
  },
  blue_whale_gulp_ch1: {
    id: 'blue_whale_gulp_ch1',
    priority: 'major',
    text: 'Her great flukes pump faster and faster. She rolls onto her side, aims for the thickest part of the swarm, and drops her jaw almost straight down. Every lunge is a gamble: if the swarm is too thin, she will spend more energy than she gains.',
    clipPath: 'audio/narration/blue_whale_gulp_ch1.wav',
  },
  blue_whale_gulp_ch2: {
    id: 'blue_whale_gulp_ch2',
    priority: 'major',
    text: 'Her pleated throat unfolds like an accordion and balloons around her own body weight of water. The open mouth brakes her like a parachute. Then she squeezes the water out through her baleen—and keeps the krill.',
    clipPath: 'audio/narration/blue_whale_gulp_ch2.wav',
  },
  blue_whale_gulp_ch3: {
    id: 'blue_whale_gulp_ch3',
    priority: 'major',
    text: 'Rising toward the light, her enormous heart beats just twice a minute. At the surface she blows a towering spout and her heart races to refill with oxygen—fuel for about sixteen tonnes of krill a day.',
    clipPath: 'audio/narration/blue_whale_gulp_ch3.wav',
  },
  iguana_cold_dive_ch0: {
    id: 'iguana_cold_dive_ch0',
    priority: 'major',
    text: 'On the black lava of Fernandina Island, a big marine iguana lies flat in the morning sun. He is the only lizard on Earth that feeds in the sea—but he is cold-blooded, and his food grows in cold water. So first, he charges up like a solar panel.',
    clipPath: 'audio/narration/iguana_cold_dive_ch0.wav',
  },
  iguana_cold_dive_ch1: {
    id: 'iguana_cold_dive_ch1',
    priority: 'major',
    text: 'Splash! He slides into the seventeen-degree Cromwell Current. Legs tucked flat, his tall tail sweeps side to side as he swims down to a garden of red seaweed. His heart slows to save oxygen—and the cold water starts draining his heat.',
    clipPath: 'audio/narration/iguana_cold_dive_ch1.wav',
  },
  iguana_cold_dive_ch2: {
    id: 'iguana_cold_dive_ch2',
    priority: 'major',
    text: 'Long claws hook into the rock as the waves surge back and forth. He crops the red algae with tiny three-pointed teeth. But every minute he gets colder, and a cold lizard is a slow swimmer. At about twenty-seven degrees, it is time to go.',
    clipPath: 'audio/narration/iguana_cold_dive_ch2.wav',
  },
  iguana_cold_dive_ch3: {
    id: 'iguana_cold_dive_ch3',
    priority: 'major',
    text: 'Back on the lava, blood rushes to his skin and he warms up about twice as fast as he cooled down. His seaweed lunch was salty, so glands in his nose have been collecting the extra salt and… achoo! He sneezes it out, leaving a crusty white salt wig.',
    clipPath: 'audio/narration/iguana_cold_dive_ch3.wav',
  },
  swordfish_bullet_time_ch0: {
    id: 'swordfish_bullet_time_ch0',
    priority: 'major',
    text: 'As the sun rises over the Gulf Stream, a swordfish tips its sword downward and dives. It is following its food—a layer of tiny glowing fish and squid that sinks every morning—down to five hundred metres, where it is as dark as midnight and the water is only nine degrees.',
    clipPath: 'audio/narration/swordfish_bullet_time_ch0.wav',
  },
  swordfish_bullet_time_ch1: {
    id: 'swordfish_bullet_time_ch1',
    priority: 'major',
    text: 'The cold soaks into its body—but not its eyes. Behind each eye sits a special muscle that has forgotten how to move, and makes heat instead. Wrapped in fat, it keeps the eyes and brain about twelve degrees warmer than the sea around them.',
    clipPath: 'audio/narration/swordfish_bullet_time_ch1.wav',
  },
  swordfish_bullet_time_ch2: {
    id: 'swordfish_bullet_time_ch2',
    priority: 'major',
    text: 'Glowing squid dart through the dark. Through a cold eye, they would flicker past in a few jerky snapshots. But warm eyes catch fast motion up to ten times better—so to the swordfish, the squid seem to move in slow motion. Bullet-time.',
    clipPath: 'audio/narration/swordfish_bullet_time_ch2.wav',
  },
  swordfish_bullet_time_ch3: {
    id: 'swordfish_bullet_time_ch3',
    priority: 'major',
    text: 'Now it strikes. The flat sword swings sideways through the school, stunning squid, and with no teeth at all, the swordfish swallows its prize whole. It will hunt down here all day, then rise toward the surface as the sun sets.',
    clipPath: 'audio/narration/swordfish_bullet_time_ch3.wav',
  },
  gannet_plunge_dive_ch0: {
    id: 'gannet_plunge_dive_ch0',
    priority: 'major',
    text: 'Every winter along South Africa’s Wild Coast, a narrow river of cool water funnels billions of sardines along the Indian Ocean shore. Below the waves, dolphins herd them into a shimmering baitball—while thirty metres overhead, Cape Gannets lock on.',
    clipPath: 'audio/narration/gannet_plunge_dive_ch0.wav',
  },
  gannet_plunge_dive_ch1: {
    id: 'gannet_plunge_dive_ch1',
    priority: 'major',
    text: 'Nose down—wings fold into an M, then snap razor-straight to slam the sea at one hundred kilometres an hour! Too fast to see—let’s rewind in slow motion: sealed nostrils and inflatable chest airbags cushion nineteen g’s.',
    clipPath: 'audio/narration/gannet_plunge_dive_ch1.wav',
  },
  gannet_plunge_dive_ch2: {
    id: 'gannet_plunge_dive_ch2',
    priority: 'major',
    text: 'Momentum rockets the bird six metres deep inside a glowing silver cone of bubbles, as squadron mates rain down all around. Then it opens its wings underwater—beating them like flippers down to twelve metres to chase scattering sardines.',
    clipPath: 'audio/narration/gannet_plunge_dive_ch2.wav',
  },
  gannet_plunge_dive_ch3: {
    id: 'gannet_plunge_dive_ch3',
    priority: 'major',
    text: 'Got one. The gannet swallows its sardine whole underwater so waiting gulls at the surface cannot steal it. Tucked wings and trapped air launch it buoyantly back through the waves and into the Wild Coast sky.',
    clipPath: 'audio/narration/gannet_plunge_dive_ch3.wav',
  },
  cuttlefish_hypnosis_ch0: {
    id: 'cuttlefish_hypnosis_ch0',
    priority: 'major',
    text: 'Every winter in South Australia’s Upper Spencer Gulf, hundreds of thousands of meter-long Giant Australian Cuttlefish gather along a rocky kelp reef. Watch that spiky boulder closely—it blinks a W-shaped pupil, flattens its three-D skin bumps smooth, and lifts effortlessly off the ledge.',
    clipPath: 'audio/narration/cuttlefish_hypnosis_ch0.wav',
  },
  cuttlefish_hypnosis_ch1: {
    id: 'cuttlefish_hypnosis_ch1',
    priority: 'major',
    text: 'Even though cuttlefish are color-blind, they see polarized light and wire their skin directly to the brain. Rolling dark chromatophore waves edged in shimmering cyan sweep down its body—a Passing Cloud display that hides its glide and freezes the crab in place.',
    clipPath: 'audio/narration/cuttlefish_hypnosis_ch1.wav',
  },
  cuttlefish_hypnosis_ch2: {
    id: 'cuttlefish_hypnosis_ch2',
    priority: 'major',
    text: 'Its eight outer arms flare—blink, and you missed it! In twenty-five milliseconds, the crab is already caught. Let’s rewind in slow motion: twin hidden tentacles rocket from cheek pouches while its chambered cuttlebone holds it level.',
    clipPath: 'audio/narration/cuttlefish_hypnosis_ch2.wav',
  },
  cuttlefish_hypnosis_ch3: {
    id: 'cuttlefish_hypnosis_ch3',
    priority: 'major',
    text: 'Watch out—a bottlenose dolphin dives through the kelp! The cuttlefish blasts backward on a siphon jet and leaves behind a sculpted, body-sized ink decoy. As the dolphin strikes the fake cloud, the real cuttlefish drops onto the rock and vanishes in under a second.',
    clipPath: 'audio/narration/cuttlefish_hypnosis_ch3.wav',
  },
  mantis_shrimp_strike_ch0: {
    id: 'mantis_shrimp_strike_ch0',
    priority: 'major',
    text: 'On a sunlit coral-rubble slope of Australia’s Great Barrier Reef, a rainbow-armored Peacock Mantis Shrimp peeks out of its burrow. Each stalked eye moves on its own, using sixteen photoreceptor channels, circular-polarized vision, and three stacked pupils to lock onto a heavily armored turban snail.',
    clipPath: 'audio/narration/mantis_shrimp_strike_ch0.wav',
  },
  mantis_shrimp_strike_ch1: {
    id: 'mantis_shrimp_strike_ch1',
    priority: 'major',
    text: 'Stepping into boxing range, the mantis shrimp cocks a biological crossbow inside its arm. Slow muscles bend a saddle-shaped exoskeleton spring tighter and tighter until a rigid latch clicks shut—storing immense elastic power while the snail slams its shell door closed.',
    clipPath: 'audio/narration/mantis_shrimp_strike_ch1.wav',
  },
  mantis_shrimp_strike_ch2: {
    id: 'mantis_shrimp_strike_ch2',
    priority: 'major',
    text: 'Blink—and you missed it! In less than three milliseconds, that real-speed punch already shattered the shell. Let’s rewind and slow it down five hundred times: Hit one slams at fifteen hundred newtons, then a collapsing vapor bubble flashes at four thousand seven hundred degrees to finish the break.',
    clipPath: 'audio/narration/mantis_shrimp_strike_ch2.wav',
  },
  mantis_shrimp_strike_ch3: {
    id: 'mantis_shrimp_strike_ch3',
    priority: 'major',
    text: 'Spiral Bouligand armor inside the shrimp’s own fist twists micro-cracks harmlessly away, leaving its boxing gloves unscathed. Hauling the feast home to its burrow, it flares iridescent emerald, crimson, and polarized warning spots—convincing a curious Picasso triggerfish to swim right past.',
    clipPath: 'audio/narration/mantis_shrimp_strike_ch3.wav',
  },
  manta_ricochet_ch0: {
    id: 'manta_ricochet_ch0',
    priority: 'major',
    text: 'In the Maldives’ Hanifaru Bay, lunar spring tides and monsoon currents pour over a shallow coral lip into a dead-end cul-de-sac—trapping a glowing ribbon of microscopic plankton. A four-meter Reef Manta Ray glides in, unfurls its rolled cephalic horns into a funnel, and opens wide.',
    clipPath: 'audio/narration/manta_ricochet_ch0.wav',
  },
  manta_ricochet_ch1: {
    id: 'manta_ricochet_ch1',
    priority: 'major',
    text: 'Hitting the richest pocket of zooplankton, the manta does not swim straight through and leave the meal behind. Instead, it pitches backward into graceful vertical barrel-rolls—flashing its pearl-white belly and five ventral gill slits while staying locked right inside the densest cloud.',
    clipPath: 'audio/narration/manta_ricochet_ch1.wav',
  },
  manta_ricochet_ch2: {
    id: 'manta_ricochet_ch2',
    priority: 'major',
    text: 'How does it filter tiny plankton without clogging its gills? Inside its mouth, angled wing-shaped gill lobes force water to bend out the gill slits with spinning micro-vortices. Denser plankton cannot make that sharp turn—so particles ricochet like pinballs straight down the throat at zero percent clog!',
    clipPath: 'audio/narration/manta_ricochet_ch2.wav',
  },
  manta_ricochet_ch3: {
    id: 'manta_ricochet_ch3',
    priority: 'major',
    text: 'Now six companion Reef Mantas link nose-to-tail in a drafting chain that curves into Hanifaru Bay’s iconic feeding cyclone. Rather than spinning a giant whirlpool from scratch, their living spiral wall corrals the trapped plankton column until the tide turns and the giants glide back to open blue.',
    clipPath: 'audio/narration/manta_ricochet_ch3.wav',
  },
  electric_ray_battery_ch0: {
    id: 'electric_ray_battery_ch0',
    priority: 'major',
    text: 'Along Sicily’s volcanic coast, a Marbled Electric Ray vanishes beneath golden sand, breathing through dorsal spiracles like built-in snorkels. As a red mullet sifts the seabed, jelly-filled pores on the ray’s snout sense the tiny fifteen-microvolt electrical pulse of the mullet’s beating heart.',
    clipPath: 'audio/narration/electric_ray_battery_ch0.wav',
  },
  electric_ray_battery_ch1: {
    id: 'electric_ray_battery_ch1',
    priority: 'major',
    text: 'The mullet drifts right over the hidden ambush. Inside the ray’s flat disc, two kidney-shaped electric organs pack five hundred hexagonal columns of stacked electrocytes wired in series like biological batteries—charging smoothly to one hundred percent while fatty tissue insulates its own brain.',
    clipPath: 'audio/narration/electric_ray_battery_ch1.wav',
  },
  electric_ray_battery_ch2: {
    id: 'electric_ray_battery_ch2',
    priority: 'major',
    text: 'Blink—and you missed it! In a fraction of a second, the ray erupted from the sand and stunned the mullet solid. Let’s rewind and slow it down twenty-five times: one synchronous brain command fires all stacked cells together, unleashing two hundred volts at two hundred pulses per second.',
    clipPath: 'audio/narration/electric_ray_battery_ch2.wav',
  },
  electric_ray_battery_ch3: {
    id: 'electric_ray_battery_ch3',
    priority: 'major',
    text: 'With its prey completely immobilized, the ray settles downward and swallows the whole mullet cleanly. Slowly, its bioelectric cells pump ions back across their membranes to recharge to full voltage, while a gentle flutter of its wings dusts a fresh sand cloak overhead.',
    clipPath: 'audio/narration/electric_ray_battery_ch3.wav',
  },
  hammerhead_breath_hold_ch0: {
    id: 'hammerhead_breath_hold_ch0',
    priority: 'major',
    text: 'Above Oahu’s volcanic seamounts, a school of scalloped hammerheads cruises in warm twenty-six-degree tropical water. With no lungs and no swim bladder, our shark generates lift with its flattened cephalofoil wing—then peels away at dusk toward the abyssal drop-off.',
    clipPath: 'audio/narration/hammerhead_breath_hold_ch0.wav',
  },
  hammerhead_breath_hold_ch1: {
    id: 'hammerhead_breath_hold_ch1',
    priority: 'major',
    text: 'Past ninety meters, freezing five-degree water would chill a fish’s blood through its gills within minutes. So the hammerhead clamps all five gill slits shut and slows its heart to eighteen beats per minute—sealing warm muscle heat inside like a living thermos.',
    clipPath: 'audio/narration/hammerhead_breath_hold_ch1.wav',
  },
  hammerhead_breath_hold_ch2: {
    id: 'hammerhead_breath_hold_ch2',
    priority: 'major',
    text: 'Eight hundred meters down in pitch-black water, a jewel squid pulses faint bioluminescence. Still holding its breath, the hammerhead closes within one meter and sweeps its hammer side to side—locking onto the squid’s tiny bioelectric field for the strike.',
    clipPath: 'audio/narration/hammerhead_breath_hold_ch2.wav',
  },
  hammerhead_breath_hold_ch3: {
    id: 'hammerhead_breath_hold_ch3',
    priority: 'major',
    text: 'Now comes the strangest twist: at two hundred ninety meters on the way back up, falling oxygen forces the shark to open its gills in eleven-degree water. Cold blood rushes inward—chilling its core sharpest on the ascent before sunlit shallows warm it back up.',
    clipPath: 'audio/narration/hammerhead_breath_hold_ch3.wav',
  },
  sailfish_invisible_sword_ch0: {
    id: 'sailfish_invisible_sword_ch0',
    priority: 'major',
    text: 'Winter, off Mexico’s Yucatán coast, a team of sailfish hunts sardines near the surface. They cut a small group away from the big school. Up go the sails!',
    clipPath: 'audio/narration/sailfish_invisible_sword_ch0.wav',
  },
  sailfish_invisible_sword_ch1: {
    id: 'sailfish_invisible_sword_ch1',
    priority: 'major',
    text: 'The thin bill can slip right into the school, and the sardines don’t seem to notice it. Scientists think the raised sail may help keep the sailfish steady. Divers have seen sailfish flash darker before an attack. Nobody knows why yet.',
    clipPath: 'audio/narration/sailfish_invisible_sword_ch1.wav',
  },
  sailfish_invisible_sword_ch2: {
    id: 'sailfish_invisible_sword_ch2',
    priority: 'major',
    text: 'Slash! Blink and you missed it. Let’s rewind and slow it down. The bill tip whips sideways at about 13 g, one of the fastest accelerations measured in a water animal. Each slash usually wounds at least two sardines.',
    clipPath: 'audio/narration/sailfish_invisible_sword_ch2.wav',
  },
  sailfish_invisible_sword_ch3: {
    id: 'sailfish_invisible_sword_ch3',
    priority: 'major',
    text: 'Sailfish mostly take turns, and many have a favorite side. Only about 1 attack in 4 ends with a catch, but wounded sardines are slower, so scientists think teamwork helps everyone. And 110 kilometers per hour? Probably a fishing-reel myth. Scientists think sailfish top out nearer 30.',
    clipPath: 'audio/narration/sailfish_invisible_sword_ch3.wav',
  },
  octopus_long_watch_ch0: {
    id: 'octopus_long_watch_ch0',
    priority: 'major',
    text: 'Night on a cold Puget Sound reef. One of the biggest octopuses on Earth is hunting. She throws her arm web over a crab, and she can drill right through a shell. She has babies only once.',
    clipPath: 'audio/narration/octopus_long_watch_ch0.wav',
  },
  octopus_long_watch_ch1: {
    id: 'octopus_long_watch_ch1',
    priority: 'major',
    text: 'She squeezes into a rocky den and lays tens of thousands of eggs, each the size of a grain of rice. She braids them into strings and hangs them from the ceiling. Then she stops hunting.',
    clipPath: 'audio/narration/octopus_long_watch_ch1.wav',
  },
  octopus_long_watch_ch2: {
    id: 'octopus_long_watch_ch2',
    priority: 'major',
    text: 'For five to ten months she never leaves, and never eats. She blows fresh water over her eggs and chases away hungry egg thieves. She grows thinner and paler. In octopuses, scientists found two tiny glands behind the eyes that switch on this last stage.',
    clipPath: 'audio/narration/octopus_long_watch_ch2.wav',
  },
  octopus_long_watch_ch3: {
    id: 'octopus_long_watch_ch3',
    priority: 'major',
    text: 'Tonight her babies hatch and swim up toward the light. Only a few will grow up, so a mother makes many. Soon her long watch ends. Far below, one deep-sea mother guarded her eggs for more than four years.',
    clipPath: 'audio/narration/octopus_long_watch_ch3.wav',
  },
  humboldt_squid_double_life_ch0: {
    id: 'humboldt_squid_double_life_ch0',
    priority: 'major',
    text: 'Daytime, three hundred metres down off Mexico. There’s very little oxygen here, so few big fish stay. A Humboldt squid waits, its energy turned way down. Scientists think tiny light organs make its skin patterns glow.',
    clipPath: 'audio/narration/humboldt_squid_double_life_ch0.wav',
  },
  humboldt_squid_double_life_ch1: {
    id: 'humboldt_squid_double_life_ch1',
    priority: 'major',
    text: 'Sunset. The squid rises like a jet, squeezing water out of a tube while its fins steer. Lanternfish, its main food here, rise at the same time.',
    clipPath: 'audio/narration/humboldt_squid_double_life_ch1.wav',
  },
  humboldt_squid_double_life_ch2: {
    id: 'humboldt_squid_double_life_ch2',
    priority: 'major',
    text: 'Night, near the surface. Beside other squid, it flashes red-white-red. Then — snap! Two tentacles shoot out. Blink and you missed it, so let’s rewind. Toothed suckers grip, and the arms pass the fish to a super-hard beak.',
    clipPath: 'audio/narration/humboldt_squid_double_life_ch2.wav',
  },
  humboldt_squid_double_life_ch3: {
    id: 'humboldt_squid_double_life_ch3',
    priority: 'major',
    text: 'Dawn. The squid sinks back into the low-oxygen dark. But a sperm whale breathes air, so it can follow. A last-second push of water warns the squid. Ink probably can’t fool sonar. One huge jet, a sharp turn. Missed! Scientists think some squid escape like this.',
    clipPath: 'audio/narration/humboldt_squid_double_life_ch3.wav',
  },
  // Ep 10 Giant Larvacean: DESIGN.md §10 lines (revised after the 1c adversarial check)
  larvacean_mucus_palace_ch0: {
    id: 'larvacean_mucus_palace_ch0',
    priority: 'major',
    text: 'A hundred metres down, the light turns blue. This see-through palace is a house made of mucus, and it can grow more than a metre across. Its builder, a giant larvacean, is about the size of your finger.',
    clipPath: 'audio/narration/larvacean_mucus_palace_ch0.wav',
  },
  larvacean_mucus_palace_ch1: {
    id: 'larvacean_mucus_palace_ch1',
    priority: 'major',
    text: 'Its tail is a pump. Coarse screens keep big bits out; a finer inner filter sieves out tiny specks of food. A big one was measured filtering about seventy-six litres an hour, more than any other plankton filter-feeder on record.',
    clipPath: 'audio/narration/larvacean_mucus_palace_ch1.wav',
  },
  larvacean_mucus_palace_ch2: {
    id: 'larvacean_mucus_palace_ch2',
    priority: 'major',
    text: 'But the filters clog. Scientists think each house lasts about a day. So it wriggles out and swims free. It already wears the start of a new house, and builds again.',
    clipPath: 'audio/narration/larvacean_mucus_palace_ch2.wav',
  },
  larvacean_mucus_palace_ch3: {
    id: 'larvacean_mucus_palace_ch3',
    priority: 'major',
    text: 'The empty house collapses. It can sink about eight hundred metres a day. Many animals, in midwater and on the seafloor, feed on it. In this bay, falling houses may carry up to a third of the food reaching the deep floor.',
    clipPath: 'audio/narration/larvacean_mucus_palace_ch3.wav',
  },
  // Ep 23 Great Barrier Reef Mass Coral Spawning: DESIGN.md §10 lines
  coral_spawning_ch0: {
    id: 'coral_spawning_ch0',
    priority: 'major',
    text: 'Across the 2,300-kilometre Great Barrier Reef, warming spring waters around 27°C pace coral growth. Nights after the full moon, as currents ease, cryptochrome proteins sense blue moonlight.',
    clipPath: 'audio/narration/coral_spawning_ch0.wav',
  },
  coral_spawning_ch1: {
    id: 'coral_spawning_ch1',
    priority: 'major',
    text: 'In most broadcast-spawning corals like Acropora, each polyp packs eggs and sperm into one tiny bundle. For roughly fifteen to thirty minutes, glowing pearls bulge ready at every polyp mouth.',
    clipPath: 'audio/narration/coral_spawning_ch1.wav',
  },
  coral_spawning_ch2: {
    id: 'coral_spawning_ch2',
    priority: 'major',
    text: 'Suddenly, polyps across the reef contract together and erupt—sending billions of bundles drifting upward like an inverted snowstorm. Packed with buoyant lipids, they float at half a centimetre per second, overwhelming hungry fish.',
    clipPath: 'audio/narration/coral_spawning_ch2.wav',
  },
  coral_spawning_ch3: {
    id: 'coral_spawning_ch3',
    priority: 'major',
    text: 'At the calm surface, bundles break open into a pink slick so different colonies can cross-fertilize. Days later, swimming planula larvae follow coralline algae cues to settle and start a new reef.',
    clipPath: 'audio/narration/coral_spawning_ch3.wav',
  },
  // Ep 24 Bottlenose Dolphin — "The Mud-Ring Net": DESIGN.md §10 lines
  dolphin_mud_ring_ch0: {
    id: 'dolphin_mud_ring_ch0',
    priority: 'major',
    text: 'In the knee-deep turquoise shallows of Florida Bay, a pod of coastal bottlenose dolphins glides over pale carbonate mud made from crushed shells and chalky algae. Notice how each dolphin rises to breathe through its blowhole before diving back to scout a silver school of mullet.',
    clipPath: 'audio/narration/dolphin_mud_ring_ch0.wav',
  },
  dolphin_mud_ring_ch1: {
    id: 'dolphin_mud_ring_ch1',
    priority: 'major',
    text: 'Now the pod splits into roles. One ring-maker swims a tight circle, beating its tail against the mud to whip up a glowing silt curtain roughly eight meters wide, while catchers line up outside. Through the murky shallows, melon-focused clicks and jaw fats help track the school.',
    clipPath: 'audio/narration/dolphin_mud_ring_ch1.wav',
  },
  dolphin_mud_ring_ch2: {
    id: 'dolphin_mud_ring_ch2',
    priority: 'major',
    text: 'The mud wall closes! Startled mullet leap into the air over the muddy wall. Blink and you missed that snap! Let’s rewind and watch in slow motion as a leaping mullet arcs in reach of waiting open jaws.',
    clipPath: 'audio/narration/dolphin_mud_ring_ch2.wav',
  },
  dolphin_mud_ring_ch3: {
    id: 'dolphin_mud_ring_ch3',
    priority: 'major',
    text: 'Two more mullet leap and get snatched as the powdery silt drifts back onto the turtle-grass bank. The pod surfaces together for synchronized breaths. Mud-ring feeding is a rare local skill—seen mainly in Florida Bay and Belize—not something all bottlenose dolphins know.',
    clipPath: 'audio/narration/dolphin_mud_ring_ch3.wav',
  },

  // Core Polar Deep Diver Launches
  launch_whale: {
    id: 'launch_whale',
    priority: 'major',
    text: 'At the Antarctic ice edge, a forty-five-ton bull sperm whale packs his muscles with oxygen-rich myoglobin, lifts his flukes, and plunges toward the abyss.',
    clipPath: 'audio/narration/launch_whale.wav',
  },
  launch_seal: {
    id: 'launch_seal',
    priority: 'major',
    text: 'Unlike whales, this three-ton Southern elephant seal exhales before diving—emptying his lungs to cut buoyancy and lower the risk of nitrogen bubbles at extreme depth.',
    clipPath: 'audio/narration/launch_seal.wav',
  },
  launch_weddell: {
    id: 'launch_weddell',
    priority: 'major',
    text: 'Slipping through a glowing fast-ice breathing hole, our Weddell seal leaves the freezing air behind—relying on massive blood volume for an hour-long under-ice hunt.',
    clipPath: 'audio/narration/launch_weddell.wav',
  },
  launch_narwhal: {
    id: 'launch_narwhal',
    priority: 'major',
    text: 'Beneath Baffin Bay’s winter pack ice and emerald aurora, a lone Arctic narwhal angles downward—his three-meter spiral tusk sensing salinity and temperature.',
    clipPath: 'audio/narration/launch_narwhal.wav',
  },
  launch_penguin: {
    id: 'launch_penguin',
    priority: 'major',
    text: 'Poised on the Antarctic fast-ice shelf, an Emperor penguin inhales into rigid lungs and air sacs, seals a compressed air-coat in its feathers, and plunges head-first into the glowing ice opening.',
    clipPath: 'audio/narration/launch_penguin.wav',
  },
  launch_leatherback: {
    id: 'launch_leatherback',
    priority: 'major',
    text: 'Off Nova Scotia, a leatherback surfaces for air. It swam here from tropical beaches thousands of kilometres away, all for one food: jellyfish.',
    clipPath: 'audio/narration/launch_leatherback.wav',
  },
  launch_beaked_whale: {
    id: 'launch_beaked_whale',
    priority: 'major',
    text: 'Off Cape Hatteras, a Cuvier’s beaked whale takes a brief breath, tucks its flippers into body pockets, and vanishes downward in total silence.',
    clipPath: 'audio/narration/launch_beaked_whale.wav',
  },
  launch_bluefin_tuna: {
    id: 'launch_bluefin_tuna',
    priority: 'major',
    text: 'Off Japan’s Kuroshio Current, this Pacific bluefin tuna never stops swimming—its parted mouth forces water over its gills twenty-four hours a day.',
    clipPath: 'audio/narration/launch_bluefin_tuna.wav',
  },

  // Signature X-Ray & Depth Adaptation Milestones
  adapt_whale_lungs: {
    id: 'adapt_whale_lungs',
    priority: 'standard',
    text: 'At one hundred meters—eleven atmospheres of pressure—flexible hinged ribs let his lungs collapse completely, keeping most nitrogen out of his blood to lower his risk of the bends.',
    clipPath: 'audio/narration/adapt_whale_lungs.wav',
  },
  adapt_whale_spermaceti: {
    id: 'adapt_whale_spermaceti',
    priority: 'standard',
    text: 'Cold water drawn through his nasal passage chills tons of waxy spermaceti oil, increasing its density so he glides effortlessly downward without burning oxygen.',
    clipPath: 'audio/narration/adapt_whale_spermaceti.wav',
  },
  adapt_whale_midnight: {
    id: 'adapt_whale_midnight',
    priority: 'standard',
    text: 'One thousand meters down—the midnight zone, over one hundred atmospheres of pressure. Two-hundred-thirty-decibel sonar clicks paint the pitch-black trench in acoustic detail.',
    clipPath: 'audio/narration/adapt_whale_midnight.wav',
  },
  adapt_seal_vaso: {
    id: 'adapt_seal_vaso',
    priority: 'standard',
    text: 'Extreme vasoconstriction clamps blood flow to his skin and flippers, rerouting warm, oxygen-packed blood exclusively to his heart, brain, and swimming muscles.',
    clipPath: 'audio/narration/adapt_seal_vaso.wav',
  },
  adapt_seal_bradycardia: {
    id: 'adapt_seal_bradycardia',
    priority: 'standard',
    text: 'His heart rate plunges from ninety down to just six beats per minute—conserving enough oxygen in his dark red muscles to stay submerged for two hours.',
    clipPath: 'audio/narration/adapt_seal_bradycardia.wav',
  },
  adapt_seal_record: {
    id: 'adapt_seal_record',
    priority: 'standard',
    text: 'Past one thousand meters into Antarctica’s inverted warmer deep current—over one hundred atmospheres of crushing pressure, deeper than any other seal on Earth.',
    clipPath: 'audio/narration/adapt_seal_record.wav',
  },
  adapt_weddell_spleen: {
    id: 'adapt_weddell_spleen',
    priority: 'standard',
    text: 'His oversized spleen contracts like a living scuba tank, injecting millions of freshly oxygenated red blood cells straight into his bloodstream mid-dive.',
    clipPath: 'audio/narration/adapt_weddell_spleen.wav',
  },
  adapt_weddell_trill: {
    id: 'adapt_weddell_trill',
    priority: 'standard',
    text: 'Descending laser-like trills reverberate off the solid ice ceiling while his giant, rod-rich eyes pick out faint silhouettes against the backlit frost above.',
    clipPath: 'audio/narration/adapt_weddell_trill.wav',
  },
  adapt_narwhal_sonar: {
    id: 'adapt_narwhal_sonar',
    priority: 'standard',
    text: 'He focuses a razor-thin five-degree sonar beam—the narrowest acoustic spotlight of any animal—cutting cleanly through ice echoes to map dark Arctic trenches.',
    clipPath: 'audio/narration/adapt_narwhal_sonar.wav',
  },
  adapt_narwhal_tusk: {
    id: 'adapt_narwhal_tusk',
    priority: 'standard',
    text: 'Ten million microscopic nerve tubules inside his inside-out spiral tooth detect tiny shifts in pressure, salinity, and cold Arctic currents five hundred meters down.',
    clipPath: 'audio/narration/adapt_narwhal_tusk.wav',
  },
  adapt_penguin_vision: {
    id: 'adapt_penguin_vision',
    priority: 'standard',
    text: 'With no echolocation, flattened corneas focus crisp light beneath the ice—tracking darting silverfish while crimson pectoral flight muscles fly him downward like a feathered torpedo.',
    clipPath: 'audio/narration/adapt_penguin_vision.wav',
  },
  adapt_penguin_airsacs: {
    id: 'adapt_penguin_airsacs',
    priority: 'standard',
    text: 'Under rising pressure, flexible thoracic air sacs compress smoothly while rigid avian lungs keep pumping forty-five percent of his stored oxygen straight into the blood.',
    clipPath: 'audio/narration/adapt_penguin_airsacs.wav',
  },
  adapt_penguin_hypoxia: {
    id: 'adapt_penguin_hypoxia',
    priority: 'standard',
    text: 'Approaching five hundred meters and fifty atmospheres, his heart slows toward fifteen beats per minute—tolerating extreme low oxygen levels that would knock out any land animal.',
    clipPath: 'audio/narration/adapt_penguin_hypoxia.wav',
  },
  adapt_leatherback_warmth: {
    id: 'adapt_leatherback_warmth',
    priority: 'standard',
    text: 'Most reptiles would be sluggish here. But a giant body, thick fat and nonstop swimming keep it up to eighteen degrees warmer than the sea.',
    clipPath: 'audio/narration/adapt_leatherback_warmth.wav',
  },
  adapt_leatherback_shell: {
    id: 'adapt_leatherback_shell',
    priority: 'standard',
    text: 'Its leathery shell has no rigid plates, so it flexes under pressure, and its windpipe folds flat instead of being crushed.',
    clipPath: 'audio/narration/adapt_leatherback_shell.wav',
  },
  adapt_leatherback_deep: {
    id: 'adapt_leatherback_deep',
    priority: 'standard',
    text: 'On migration it sometimes plunges far deeper. One leatherback reached 1,280 metres, a reptile record, perhaps chasing jellies that sink deep by day.',
    clipPath: 'audio/narration/adapt_leatherback_deep.wav',
  },
  adapt_beaked_lungs: {
    id: 'adapt_beaked_lungs',
    priority: 'standard',
    text: 'Its lungs compress under pressure, sharply limiting nitrogen uptake, while myoglobin-packed muscles hold extra oxygen for the long dark plunge.',
    clipPath: 'audio/narration/adapt_beaked_lungs.wav',
  },
  adapt_beaked_sonar: {
    id: 'adapt_beaked_sonar',
    priority: 'standard',
    text: 'Past roughly 475 meters, radio silence ends. Focused echolocation clicks switch on to scan the twilight for deep-sea squid.',
    clipPath: 'audio/narration/adapt_beaked_sonar.wav',
  },
  adapt_beaked_deep: {
    id: 'adapt_beaked_deep',
    priority: 'standard',
    text: 'A tagged whale once reached 2,992 meters—nearly 300 atmospheres of pressure—and another held its breath for 3 hours and 42 minutes.',
    clipPath: 'audio/narration/adapt_beaked_deep.wav',
  },
  adapt_bluefin_rete: {
    id: 'adapt_bluefin_rete',
    priority: 'standard',
    text: 'Below the thermocline, heat exchangers keep its swimming muscles warm—while its gill-fed heart chills to match the cold water.',
    clipPath: 'audio/narration/adapt_bluefin_rete.wav',
  },

  // Sleep Reveals
  sleep_whale: {
    id: 'sleep_whale',
    priority: 'major',
    text: 'Suspended vertically nose-up in the quiet upper column, the pod enters the briefest sleep of any mammal—drifting completely motionless for twelve restorative minutes.',
    clipPath: 'audio/narration/sleep_whale.wav',
  },
  sleep_seal: {
    id: 'sleep_seal',
    priority: 'major',
    text: 'Three hundred meters below patrolling orcas and sharks, his brain enters REM sleep—flipping belly-up into a slow, corkscrewing drift like a falling leaf.',
    clipPath: 'audio/narration/sleep_seal.wav',
  },
  sleep_weddell: {
    id: 'sleep_weddell',
    priority: 'major',
    text: 'Buoyant just beneath his glowing fast-ice breathing hole, the Weddell seal naps in total safety—shielded from open-ocean killer whales by meters of solid ice.',
    clipPath: 'audio/narration/sleep_weddell.wav',
  },
  sleep_narwhal: {
    id: 'sleep_narwhal',
    priority: 'major',
    text: 'With unihemispheric sleep, one half of his brain shuts down to rest while the other keeps one eye open—tracking shifting pack ice so his air lead never closes.',
    clipPath: 'audio/narration/sleep_narwhal.wav',
  },
  sleep_penguin: {
    id: 'sleep_penguin',
    priority: 'major',
    text: 'Emperor penguins never sleep underwater—resting atop the snow shelf in four-second micro-naps while keeping one eye sharp for patrolling leopard seals below.',
    clipPath: 'audio/narration/sleep_penguin.wav',
  },
  sleep_leatherback: {
    id: 'sleep_leatherback',
    priority: 'major',
    text: 'Leatherbacks rarely stop swimming for long. When they do rest, scientists think they drift quietly in shallow water.',
    clipPath: 'audio/narration/sleep_leatherback.wav',
  },
  sleep_beaked_whale: {
    id: 'sleep_beaked_whale',
    priority: 'major',
    text: 'Between deep plunges, it performs silent shallow dives whose exact role is still debated—and spends more time resting near the surface at night.',
    clipPath: 'audio/narration/sleep_beaked_whale.wav',
  },
  sleep_bluefin_tuna: {
    id: 'sleep_bluefin_tuna',
    priority: 'major',
    text: 'Even while resting on autopilot, a bluefin keeps gliding forward—slowing its pace without ever stopping, or it could not breathe.',
    clipPath: 'audio/narration/sleep_bluefin_tuna.wav',
  },

  // Species- & Prey-Specific Hunt Reveals
  hunt_colossal: {
    id: 'hunt_colossal',
    priority: 'major',
    text: 'In the pitch-black midnight zone, six-hundred-click-per-second sonar buzzes lock onto a colossal squid—armed with swiveling hooks and dinner-plate eyes—for a sudden suction ambush.',
    clipPath: 'audio/narration/hunt_colossal.wav',
  },
  hunt_whale_pelagic: {
    id: 'hunt_whale_pelagic',
    priority: 'major',
    text: 'Clicks accelerate into a rapid terminal creak. Pinpointing a bioluminescent deep-sea squid in total darkness, the bull opens his narrow jaw to engulf it by suction.',
    clipPath: 'audio/narration/hunt_whale_pelagic.wav',
  },
  hunt_whale_benthic: {
    id: 'hunt_whale_benthic',
    priority: 'major',
    text: 'Skimming the muddy abyssal shelf, his booming sonar flushes out giant Antarctic toothfish—deep-sea predators whose blood carries natural antifreeze proteins.',
    clipPath: 'audio/narration/hunt_whale_benthic.wav',
  },
  hunt_seal_pelagic: {
    id: 'hunt_seal_pelagic',
    priority: 'major',
    text: 'Without echolocation, his beaded whiskers read faint hydrodynamic wakes left thirty seconds earlier by glowing lanternfish—and strike through the dark water column.',
    clipPath: 'audio/narration/hunt_seal_pelagic.wav',
  },
  hunt_seal_benthic: {
    id: 'hunt_seal_benthic',
    priority: 'major',
    text: 'Hugging the freezing continental slope, his hypersensitive whiskers pick up subtle fin-beats of camouflaged skates and deep-sea cod buried in the glacial silt.',
    clipPath: 'audio/narration/hunt_seal_benthic.wav',
  },
  hunt_weddell_ice: {
    id: 'hunt_weddell_ice',
    priority: 'major',
    text: 'Blowing sudden bursts of air into icy crevices, the Weddell seal flushes out hiding Antarctic silverfish and antifreeze-blooded toothfish for a swift under-ice pursuit.',
    clipPath: 'audio/narration/hunt_weddell_ice.wav',
  },
  hunt_narwhal_trench: {
    id: 'hunt_narwhal_trench',
    priority: 'major',
    text: 'Sweeping his five-degree laser sonar across Baffin Bay’s muddy floor, the narwhal zeroes in on camouflaged Greenland halibut and Arctic cod—using his tusk to tap and stun prey.',
    clipPath: 'audio/narration/hunt_narwhal_trench.wav',
  },
  hunt_penguin_silverfish: {
    id: 'hunt_penguin_silverfish',
    priority: 'major',
    text: 'Stiff hydrofoil wings carve tight turns beneath the emerald ice ceiling as the Emperor penguin overtakes shimmering Antarctic silverfish and krill at blistering speed.',
    clipPath: 'audio/narration/hunt_penguin_silverfish.wav',
  },
  hunt_penguin_deep: {
    id: 'hunt_penguin_deep',
    priority: 'major',
    text: 'Five hundred meters down in the twilight zone, ultra-high-affinity blood fuels one last deep pursuit of glowing lanternfish and crystal-clear glass squid.',
    clipPath: 'audio/narration/hunt_penguin_deep.wav',
  },
  hunt_leatherback_pelagic: {
    id: 'hunt_leatherback_pelagic',
    priority: 'standard',
    text: 'Got one! Backward-pointing spikes line its throat. They grip the slippery jelly while the seawater squirts back out.',
    clipPath: 'audio/narration/hunt_leatherback_pelagic.wav',
  },
  hunt_beaked_pelagic: {
    id: 'hunt_beaked_pelagic',
    priority: 'standard',
    text: 'No chewing teeth needed: its throat grooves flare and a muscular tongue pulls back like a piston, vacuuming the squid whole.',
    clipPath: 'audio/narration/hunt_beaked_pelagic.wav',
  },
  hunt_bluefin_pelagic: {
    id: 'hunt_bluefin_pelagic',
    priority: 'standard',
    text: 'It tucks its front fins into body grooves, pumps lymphatic fluid to lock its rear turning fins, and bursts within physical speed limits.',
    clipPath: 'audio/narration/hunt_bluefin_pelagic.wav',
  },
  dodge_penguin_leopard: {
    id: 'dodge_penguin_leopard',
    priority: 'major',
    text: 'A patrolling leopard seal lunges from beneath the ice edge! Instantly, the penguin flushes millions of trapped plumage micro-bubbles—slashing drag to double burst speed.',
    clipPath: 'audio/narration/dodge_penguin_leopard.wav',
  },

  // Species-Unique Surfacing & Recovery Cues
  return_whale: {
    id: 'return_whale',
    priority: 'standard',
    text: 'Ascending from the abyss, his collapsed lungs reinflate and his heart rebounds to sixty beats per minute—erupting in a forty-five-degree spout of warm vapor.',
    clipPath: 'audio/narration/return_whale.wav',
  },
  return_seal: {
    id: 'return_seal',
    priority: 'standard',
    text: 'Breaking the swell, his heart surges past ninety beats per minute—flushing lactic acid and recharging his myoglobin in just two minutes before his next deep plunge.',
    clipPath: 'audio/narration/return_seal.wav',
  },
  return_weddell: {
    id: 'return_weddell',
    priority: 'standard',
    text: 'Gliding home to his glowing fast-ice breathing hole, his spleen relaxes to store fresh red blood cells while his teeth keep the icy rim from freezing shut.',
    clipPath: 'audio/narration/return_weddell.wav',
  },
  return_narwhal: {
    id: 'return_narwhal',
    priority: 'standard',
    text: 'Surfacing into a narrow Arctic ice lead beneath the northern lights, his heart accelerates from a four-beat-per-minute freeze to repay his deep winter oxygen debt.',
    clipPath: 'audio/narration/return_narwhal.wav',
  },
  return_penguin: {
    id: 'return_penguin',
    priority: 'standard',
    text: 'Riding twin ribbons of micro-bubbles, the Emperor penguin rockets two meters clear of the sea ice—skidding into a triumphant belly-toboggan slide before popping upright on the snow.',
    clipPath: 'audio/narration/return_penguin.wav',
  },
  return_leatherback: {
    id: 'return_leatherback',
    priority: 'standard',
    text: 'But jellyfish are mostly water, so one barely counts. Scientists estimate a leatherback here may eat around two hundred in a day.',
    clipPath: 'audio/narration/return_leatherback.wav',
  },
  return_beaked_whale: {
    id: 'return_beaked_whale',
    priority: 'standard',
    text: 'Clicks cut off early on the climb. Gliding up a shallow diagonal path surfaces it roughly a kilometer away—hiding from killer whales.',
    clipPath: 'audio/narration/return_beaked_whale.wav',
  },
  return_bluefin_tuna: {
    id: 'return_bluefin_tuna',
    priority: 'standard',
    text: 'Shooting back into warm Kuroshio surface water rewarms its chilled heart, fueling migrations of over seven thousand kilometers across the Pacific.',
    clipPath: 'audio/narration/return_bluefin_tuna.wav',
  },
  return_sleep: {
    id: 'return_sleep',
    priority: 'standard',
    text: 'Rested and alert, our polar diver rises gently to the surface—oxygen reserves barely touched after a quiet, predator-free recovery nap.',
    clipPath: 'audio/narration/return_sleep.wav',
  },
  meet_kame_name: {
    id: 'meet_kame_name',
    priority: 'major',
    text: "Kah-meh. Hello, I'm Kame.",
    clipPath: 'audio/narration/meet_kame_name.wav',
  },
};
