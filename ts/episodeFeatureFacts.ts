import { EPISODE_CATALOG, type EpisodeFeatureFact } from './episodeData.js';
import type { RareEpisodeId } from './types.js';

/** Tailored Fact Card entries for independently clickable sub-features inside Rare Episodes. */
export const EPISODE_SUB_FEATURE_FACTS: Record<string, EpisodeFeatureFact> = {
  // Ep 24 Bottlenose Dolphin — "The Mud-Ring Net": wording from DESIGN.md §4 (Use / Hedge rows only)
  dolphin_ring_maker: {
    emoji: '🐬',
    name: 'Ring-Maker Bottlenose Dolphin',
    depthLabel: 'Florida Bay Carbonate Bank • 0.3–1.0 m',
    desc: 'Florida Bay’s coastal bottlenose dolphins (~2.2–2.7 m long) are smaller than deep-water offshore dolphins. One ring-maker swims a tight circle, beating its flukes against the bottom to raise a circular mud curtain roughly 3 to 14 meters across.',
    interaction:
      'Pause with X-Ray (X) on and hover the ring-maker to zoom in 2×: see its fatty melon sound lens, mandibular jaw fats + pan bone, and voluntary blowhole nasal plug!',
  },
  dolphin_catcher: {
    emoji: '🎯',
    name: 'Perimeter Catcher Podmate',
    depthLabel: 'Outside the Silt Curtain • 0–1 m',
    desc: 'The pod hunts as a coordinated team: while one dolphin stirs up the mud ring, podmates line up around the outside with open mouths. When trapped mullet leap over the murky wall, some land right in reach.',
    interaction:
      'Watch Chapter 3’s Slow-Mo Replay to see the catcher surge above the waterline and snap its conical-toothed jaws shut on an airborne mullet!',
  },
  dolphin_leaping_mullet: {
    emoji: '🐟',
    name: 'Leaping Mullet (Mugil spp.)',
    depthLabel: 'Florida Bay Shallows • Surface–1 m',
    desc: 'Startled schooling mullet try to escape by leaping into the air over the dense carbonate silt curtain—where some land right in reach of waiting dolphins.',
    interaction:
      'Click during Chapter 3’s High-Speed Replay or press X to compare the mullet’s rapid airborne leap and jaw snap at 1.0× real speed and slow motion.',
  },
  dolphin_mud_curtain: {
    emoji: '🌫️',
    name: 'Carbonate Mud Curtain',
    depthLabel: 'Florida Bay Seafloor • 0.3–1.0 m • Seasonal ~15–34°C',
    desc: 'Florida Bay’s seafloor is blanketed in pale, powdery calcium-carbonate mud made from crushed shells and tiny chalky algae (Penicillus)—so fine that a single tail beat whips it into a thick curtain. Thick mud clouds can scatter high-frequency echolocation clicks.',
    interaction:
      'Watch the cream-gold silt wall spiral to the surface in Chapter 2 and slowly drift back onto the turtle-grass bank in Chapter 4.',
  },
  // Ep 23 Great Barrier Reef Mass Coral Spawning: wording from DESIGN.md §4 (Use / Hedge rows only)
  coral_polyp_colony: {
    emoji: '🪸',
    name: 'Acropora Staghorn Colony',
    depthLabel: 'Central Great Barrier Reef • 2–12 m • ~27°C',
    desc: 'Across the 2,300-kilometre Great Barrier Reef, over a hundred coral species spawn in synchronized bursts over a few nights after late-spring full moons. Each branching colony is built of thousands of tiny polyps sitting in calcium-carbonate aragonite cups.',
    interaction:
      'Pause with X-Ray (X) on and hover the colony to zoom in 2×: see the aragonite corallite cups, gastrovascular cavities, and setting bundles!',
  },
  coral_cryptochrome: {
    emoji: '🌙',
    name: 'Cryptochrome Blue-Light Sensor',
    depthLabel: '475 nm Moonlight Cue • ~27°C Spring Water',
    desc: 'Light-sensing proteins including cryptochromes—studied in staghorn corals like Acropora—help detect the blue glow of moonlight. Combined with rapidly warming spring water and sunset timing, they help polyps sync up across regional reefs.',
    interaction:
      'Toggle X-Ray (X) in Chapter 1 to see the cyan-blue cryptochrome sensor ring glowing inside the polyp’s oral disc!',
  },
  coral_egg_bundle: {
    emoji: '🫧',
    name: 'Lipid-Buoyant Egg–Sperm Bundle',
    depthLabel: '~1 mm Bundle • ~0.5 cm/s Upward Ascent',
    desc: 'In most broadcast-spawning corals like Acropora, each polyp packs eggs and sperm into one ~1 mm bundle and holds it ready at its mouth for roughly 15 to 30 minutes. Rich in buoyant lipids, released bundles float upward at roughly half a centimetre per second, overwhelming hungry fish.',
    interaction:
      'Watch Chapter 2 (“setting”) and Chapter 3 (the upward snowstorm), then click to inspect the lipid droplets inside!',
  },
  coral_planula: {
    emoji: '✨',
    name: 'Ciliated Planula Larva',
    depthLabel: '0–1 m Surface Slick → Reef Settlement',
    desc: 'At the calm surface, bundles break open so eggs and sperm from different colonies can mix and cross-fertilize within a few peak hours. Days later, swimming planula larvae follow chemical cues from coralline algae to settle onto reef rock and grow into a new polyp.',
    interaction:
      'Watch Chapter 4’s days-later time-lapse as the tiny glowing planula swims down to settle and bud a new aragonite basal plate!',
  },
  // Ep 10 Giant Larvacean: wording from DESIGN.md §4 (Use / Hedge rows only)
  larvacean_hero: {
    emoji: '🫧',
    name: 'Blue-Tailed Giant Larvacean',
    depthLabel: 'Monterey Bay midwater • ~100 m',
    desc: 'About the size of your finger, and one of our closest relatives without a backbone: it keeps a stiff rod, like an early backbone, in its tail. Scientists only named this species in 2017, and it’s the one with the shimmering blue tail. Its tail is a pump: a big one was measured filtering about 76 litres of water an hour.',
    interaction:
      'Pause with X-Ray (X) on and hover it to zoom in 2×: see its heart, its stomach full of specks, and the skin that makes its house.',
  },
  larvacean_house: {
    emoji: '🏛️',
    name: 'The Mucus House',
    depthLabel: 'Can grow more than 1 m across',
    desc: 'Its house of mucus can grow more than a metre across, more than ten times its own length. A coarse outer wall keeps big bits out; a finer inner filter, roughly fist-sized, gathers the food. At their busiest, they could filter their whole layer of the bay in about two weeks. Scientists think the outer house may also act as a shield.',
    interaction:
      'Toggle X-Ray (X) to see blue water flow in and gold food reach the mouth. In Chapter 3, watch marine snow clog the screens.',
  },
  larvacean_sinker: {
    emoji: '⬇️',
    name: 'Sinker — Food for the Deep',
    depthLabel: '~100 m → canyon floor • time-lapse: days',
    desc: 'When the filters clog, the empty house collapses. It can sink about 800 metres a day, and many animals, in midwater and on the seafloor, feed on it. In this bay, these falling houses may carry up to a third of the food that reaches the deep floor. In tests, larvaceans swallowed tiny plastic bits and packed them into their droppings.',
    interaction: 'Watch it fall in Chapter 4, past a midwater visitor, down to the canyon floor.',
  },
  octopus_mother: {
    emoji: '🐙',
    name: 'Giant Pacific Octopus Mother',
    depthLabel: 'Salish Sea rocky reef • ~10°C',
    desc: 'One of the biggest octopuses on Earth, usually about as heavy as a big dog. She lives only a few years and has babies just once. She hunts crabs, clams and more, often at night, and can drill a tiny hole right through a shell. In an aquarium, one even caught a small shark!',
    interaction:
      'Pause with X-Ray (X) on and hover her to zoom in 2×: see her three hearts, her blue blood, and her stomach emptying as the months pass.',
  },
  octopus_optic_glands: {
    emoji: '🟡',
    name: 'Optic Glands — The Last-Stage Switch',
    depthLabel: 'Two tiny glands behind the eyes',
    desc: 'In a small Caribbean octopus, scientists removed two tiny glands behind the eyes (the optic glands). The mothers stopped brooding, ate again and lived longer. In octopuses, these glands also change how the body makes cholesterol-based hormones after breeding. These studies were done on other octopus species.',
    interaction:
      'Toggle X-Ray (X): the two golden dots between her eyes glow steady at first, then pulse slowly during the long watch.',
  },
  octopus_egg_strings: {
    emoji: '🥚',
    name: 'The Chandelier: Egg Strings',
    depthLabel: 'Den ceiling • Tens of thousands of eggs',
    desc: 'She lays tens of thousands of eggs — fifty thousand or more. Each egg is about the size of a grain of rice, and she braids them into strings of a few hundred that hang from the ceiling. Late in the brood, tiny eyes appear inside the eggs. Far below, one deep-sea mother guarded her eggs for more than four years, the longest brooding known. At the Octopus Garden, 3,200 m deep off California, thousands of pearl octopus mothers brood near warm seeps, cutting the wait to about 1.8 years.',
    interaction:
      'Watch the strings appear one by one in Chapter 2, then look for tiny dark eyes inside the eggs late in Chapter 3 (stronger in X-Ray).',
  },
  octopus_hatchlings: {
    emoji: '✨',
    name: 'Paralarvae — Tiny Drifting Babies',
    depthLabel: 'Rising toward the moonlit surface',
    desc: 'Tiny babies swim up toward the light and drift away in the plankton for months. Only a few will grow up — so a mother makes many.',
    interaction: 'Follow the glowing spiral of hatchlings as it rises from the den to the surface in Chapter 4.',
  },
  orca_wave_pod: {
    emoji: '🐋',
    name: 'Type B1 Antarctic Pack-Ice Orca Pod',
    depthLabel: 'Antarctic Peninsula • 0–15 m',
    desc: 'Type B1 killer whales carry a subtle golden-yellow sheen from microscopic Antarctic diatoms on their skin and giant white eye patches. Wave-washing is a learned family tradition passed down from mothers to calves!',
    interaction:
      'Watch them spy-hop to inspect the floe, pulse underwater calls, and dive straight underneath the ice shelf right as their bow wave strikes!',
  },
  orca_wave_seal: {
    emoji: '🦭',
    name: 'Weddell Seal on Drifting Pack Ice',
    depthLabel: 'Pack-Ice Floe → Solid Fast Ice',
    desc: 'Weddell seals rest on sea ice between 40-minute fish hunts. On small drifting floes they brace low against crashing wash waves, then weave tight underwater S-turns through brash ice toward thick, anchored fast ice.',
    interaction:
      'Click to track how the agile Weddell seal twists clear of fluke-slap bubble bursts in Chapter 4 to haul out onto unbreakable fast ice!',
  },
  orca_wave_crest: {
    emoji: '🌊',
    name: 'Constructive Wave Interference & Kelvin Wakes',
    depthLabel: 'Surface-Gravity Wave • +1.8 to +2.4 m',
    desc: 'One swimming whale creates a small V-shaped Kelvin wake—but when four 7-ton orcas surge abreast at the exact same speed, their four wakes add in phase (constructive interference) into one towering, foaming wave wall!',
    interaction:
      'Turn X-Ray (X) on during Chapters 2–3 to inspect the phase-alignment lines, energy vectors, and live side-profile wave-lift diagram!',
  },
  orca_wave_floe: {
    emoji: '🧊',
    name: 'Tabular Ice Floe & Submerged Turquoise Apron',
    depthLabel: 'Sea Ice Freeboard • ~90% Underwater',
    desc: 'That glowing turquoise rim around each white floe is the submerged ice apron—roughly 90% of sea ice floats underwater! Repeated wave crests bend and fracture chunks off the floe pass by pass, unlike thick anchored fast ice.',
    interaction:
      'Watch the floe crack and shrink across 2–3 wave passes until it is small enough for a single wave to tilt and wash over!',
  },
  brine_halocline: {
    emoji: '🪞',
    name: 'Two-Liquid Halocline Frontier (35 PSU ↔ 165 PSU)',
    depthLabel: 'Abyssal Basin • 1,800 m (181 atm)',
    desc: 'Only centimeters thick, this razor-sharp density boundary separates cold oxygenated seawater (2.2°C, 35 PSU, 1,036 kg/m³) from warm, oxygen-free, hydrogen-sulfide-rich brine (12°C, 165 PSU, 1,137 kg/m³). Reduced gravity (g′ ≈ 0.96 m/s²) makes internal ripples glide in eerie slow motion!',
    interaction:
      'Watch sinking carcasses physically bounce and float on top of this invisible density wall, or toggle X-Ray (X) to see the live salinity, oxygen, and density profile!',
  },
  brine_eel: {
    emoji: '🐍',
    name: 'Deep-Sea Cutthroat Eel (Synaphobranchus)',
    depthLabel: 'Halocline Frontier • 1,792–1,803 m',
    desc: 'Fearless abyssal scavengers that patrol millimeters above the lethal shoreline, gambling on brief plunges into the anoxic brine to snatch pickled carcasses. Crossing the frontier triggers instant osmotic and toxic shock—forcing a coiled spasm and explosive recoil back into oxygenated water!',
    interaction:
      'Turn X-Ray (X) on during Chapter 3 to watch their gill arches flash crimson under anoxic brine shock and recover to cyan above the halocline!',
  },
  brine_mussels: {
    emoji: '🦪',
    name: 'Bathymodiolus Methane Mussel Rim & Rim Grazers',
    depthLabel: 'Oxygenated Shoreline Bank • 1,796–1,799 m',
    desc: 'Packed in dense golden-brown rings right above the toxic line, Bathymodiolus mussels farm methanotrophic bacteria inside their gills—oxidizing leaking methane (CH₄) with ambient oxygen. Pale Munidopsis squat lobsters and Alvinocaris shrimp graze white Beggiatoa bacterial mats along the edge, stepping back when brine waves lap upward!',
    interaction:
      'Toggle X-Ray (X) to illuminate the emerald-gold methanotrophic symbiosis powering this sunless cold-seep oasis!',
  },
  brine_seep: {
    emoji: '🫧',
    name: 'Salt-Diapir & Cold-Seep Methane Plume (CH₄)',
    depthLabel: 'Sub-Basin Salt Bed • 1,800–1,806 m',
    desc: 'Kilometers beneath the seafloor, ancient buried salt domes slowly dissolve and push hypersaline brine plus dissolved methane gas up through seafloor fissures. Inside the anoxic brine itself, zero animals survive—only halophilic archaea and eerily preserved, pickled shells!',
    interaction:
      'Follow the rising silver CH₄ bubbles escaping the oxygenated rim—fueling the mussel reef without a single ray of sunlight!',
  },
  brine_predator: {
    emoji: '🦈',
    name: 'Abyssal Frontier Patrollers (Sixgill Shark & Deep-Sea Squid)',
    depthLabel: 'Oxygenated Layer Above Brine • 1,780–1,799 m',
    desc: 'Deep-sea sleeper/sixgill sharks and abyssal squids cruise overhead, drawn by the dense mussel-rim buffet—but strictly avoid crossing into the 165 PSU anoxic lake! If a squid dips its long feeding tentacles (literally its "head-foot"!) or a shark grazes its fin tip into the sulfide-laced brine, instant osmotic and sensory shock sends them rocketing back to safety.',
    interaction:
      'Watch the shark bank sharply in Ch 1 and the curious squid get the shock of its life in Ch 2—or toggle X-Ray (X) to see the crimson sensory-jolt pulse!',
  },
  barreleye_dome: {
    emoji: '🫧',
    name: 'Transparent Fluid-Filled Skull Dome',
    depthLabel: 'Twilight Boundary • 600–800 m (71 atm)',
    desc: 'For 70 years after its 1939 discovery, trawl nets shredded this fragile refractive head shield before anyone ever saw it intact—until MBARI ROVs filmed a living barreleye in 2004–2009! Sealed in clear fluid, the dome lets the fish’s eyes swivel freely while deflecting venomous siphonophore stings.',
    interaction:
      'Watch recoiling nematocyst sparks bounce harmlessly off the dome’s outer meniscus in Chapter 3 while the emerald eyes stay protected inside!',
  },
  barreleye_eyes: {
    emoji: '👁️',
    name: 'Gimbal-Rotating Emerald Tubular Eyes',
    depthLabel: '475 nm Optical Filter • 90° Up → 0° Forward',
    desc: 'Those dark dots above the tiny mouth are nostrils! The real eyes are twin emerald-green tubular barrels packed with sensitive rod cells and green-pigmented lenses that filter out dim 475 nm downwelling blue glare—breaking counter-illumination camouflage and swiveling 90° → 0° on a biological gimbal.',
    interaction:
      'Toggle X-Ray (X) to inspect the internal brain, pivoting optic stalks, dashed FOV cones, and the live "Through the Emerald Lens" split contrast inset!',
  },
  barreleye_siphonophore: {
    emoji: '🎐',
    name: '10 m Colonial Siphonophore Chandelier',
    depthLabel: 'Mesopelagic Drift • 600–800 m',
    desc: 'Not a single jellyfish, a giant siphonophore (Apolemia / Praya) is a superorganism of hundreds of specialized zooid clones linked along one pulsing stem—firing coordinated swimming-bell jets while trailing a deadly curtain of venomous nematocyst filaments.',
    interaction:
      'Keep your eyes on the ghostly bells: when a copepod blunders into a filament in Ch 2, a violet-pink bioluminescent snare ripple cascades down the curtain!',
  },
  barreleye_prey: {
    emoji: '🦐',
    name: 'Snared Twilight Crustacean (Copepod)',
    depthLabel: 'Siphonophore Curtain • 688–695 m',
    desc: 'Small twilight copepods and crustaceans drift blindly into invisible siphonophore filaments and get reeled slowly upward toward digestive zooids—unless a kleptoparasitic barreleye spots their glowing silhouette first!',
    interaction:
      'Compare how dim the trapped copepod looks in 475 nm blue haze versus how brightly it pops inside the green-lens filter cone and X-Ray lens inset!',
  },
  thresher_tail: {
    emoji: '⚡',
    name: 'Elongated Scythe Caudal Whip (~50% Body Length)',
    depthLabel: 'Overhead Bullwhip • up to ~79 km/h (21.8 m/s)',
    desc: 'A pelagic thresher’s scythe tail is about as long as the rest of its body (~1.5 m on a ~3 m shark). A rapid dorsal spine flexion sends a traveling whip wave down the tail; the fastest slap scientists filmed reached 21.8 m/s (nearly 80 km/h) in a strike lasting ~0.4 s.',
    interaction:
      'Watch the full-speed strike first, then trace every flexing segment during the 0.25× Slow-Mo Instant Replay in Chapter 3!',
  },
  thresher_cavitation: {
    emoji: '🫧',
    name: 'Tail-Tip Bubble Plume',
    depthLabel: 'Shallow Pelagic • 22 m (3.2 atm)',
    desc: 'In some filmed strikes, a puff of bubbles appeared right where the tail tip reached its top speed and height. Scientists think the water pressure behind the speeding tip may drop low enough for the water to fizz into bubbles (cavitation)—but nobody has measured it yet.',
    interaction:
      'Toggle X-Ray (X) during Chapter 3 to see the low-pressure pocket at the tail tip and its measured peak speed!',
  },
  thresher_pectorals: {
    emoji: '🛑',
    name: 'Hydrodynamic Pectoral Braking Fins',
    depthLabel: 'Abrupt Deceleration & Nose-Down Pitch',
    desc: 'To turn its lunge into an overhead tail slap, the thresher swings its long, stiff pectoral fins to stall—like underwater air-brakes—stopping beside the baitball and pitching nose-down so its tail lifts and swings over its head.',
    interaction:
      'Look for the glowing cyan brake highlight and trailing fin-tip vortices during Chapter 2 and the Slow-Mo Replay!',
  },
  thresher_baitball: {
    emoji: '🐟',
    name: 'Compressed Pelagic Sardine Baitball',
    depthLabel: 'Sunlit Pelagic Zone • 10–25 m',
    desc: 'Hundreds of finger-length (~12 cm) sardines pack into a tight, spinning ball to confuse single-bite predators—exactly the target a thresher exploits: one successful tail slap leaves 2–7 sardines stunned, with glittering detached scales drifting in the sunbeams!',
    interaction:
      'Watch the baitball explode radially on impact while stunned silver sardines tumble slowly for the shark’s calm Chapter 4 harvest!',
  },
  bluewhale_pouch: {
    emoji: '🎈',
    name: 'Pleated Throat Pouch (Ventral Groove Blubber)',
    depthLabel: 'Lunge Engulfment • ~6 s',
    desc: 'About 70–100 accordion-like grooves run from the chin to the belly button. A blue whale does not suck its food in: it rams its wide-open mouth forward through the swarm, and the pressure of the water it overtakes pushes outward, ballooning the throat into a pouch holding roughly its own body weight of water and krill—the biggest single mouthful of any animal on Earth.',
    interaction:
      'Toggle X-Ray (X) in Chapter 3 to see the ram-pressure arrows pushing the pleats outward and the krill swirling inside the water-filled pouch!',
  },
  bluewhale_baleen: {
    emoji: '🪮',
    name: 'Baleen Sieve (~300 Plates per Side)',
    depthLabel: 'Filtration • ~1 min per gulp',
    desc: 'Instead of teeth, a blue whale has rows of baleen plates made of keratin (like your fingernails) hanging from its upper jaw. Their hairy inner fringes form a sieve: the tongue and shrinking pouch push the water out between the plates, and the krill stay trapped inside.',
    interaction:
      'Look for the sheets of water streaming out of the mouth late in Chapter 3—X-Ray (X) labels the water leaving and the krill staying.',
  },
  bluewhale_krill: {
    emoji: '🦐',
    name: 'Krill Swarm (Thysanoessa spinifera & Euphausia pacifica)',
    depthLabel: 'California Current Krill Layer • ~140 m',
    desc: 'Each krill is only about 2 cm long, but upwelling along the Channel Islands packs them into dense swarms. A lunge only pays off when the swarm is thick: in a dense patch one gulp returns dozens of times the energy it cost; in a thin patch the whale loses.',
    interaction:
      'Watch the bow wave push krill ahead of the open jaw, then see the mouth overtake and scoop up every krill in its path in Chapter 3!',
  },
  bluewhale_heart: {
    emoji: '❤️',
    name: 'The Heart of a Giant',
    depthLabel: 'Dive ~2 bpm • Surface ~25–37 bpm',
    desc: 'A blue whale’s heart is about the size of a small car. Heart-rate tags (Goldbogen et al., 2019) showed it slowing to just 2 beats a minute on feeding dives to save oxygen, then racing to 25–37 beats a minute at the surface to reload.',
    interaction:
      'Toggle X-Ray (X) and listen for the deep, slow boom of each heartbeat—then hear it speed up after the spout in Chapter 4!',
  },
  iguana_body: {
    emoji: '🌡️',
    name: 'Sun-Powered Body (Cold-Blooded Diver)',
    depthLabel: 'Basks to ~36°C • Cools ~10°C per dive',
    desc: 'A marine iguana cannot make its own body heat, so its dark skin works like a solar panel on the black lava. Underwater it squeezes the blood vessels in its skin to slow heat loss; back in the sun it opens them wide to soak heat in—warming about twice as fast as it cooled (Bartholomew & Lasiewski, 1965).',
    interaction:
      'Toggle X-Ray (X) for the thermal camera: the skin turns blue first in the cold current, then glows orange again on the lava. Keep an eye on the body-heat thermometer—it is the story’s clock!',
  },
  iguana_claws: {
    emoji: '🪝',
    name: 'Rock-Gripping Claws',
    depthLabel: 'Algae Garden • ~4 m',
    desc: 'Long, sharply curved claws hook into the rough volcanic rock so the waves surging back and forth cannot wash the iguana away while it eats. On land the same claws help it scramble up slippery, surf-splashed lava.',
    interaction: 'Watch the iguana rock back and forth with the surge in Chapter 3 while its claws stay locked on the rock!',
  },
  iguana_salt_gland: {
    emoji: '🤧',
    name: 'Salt-Sneezing Nose (Nasal Salt Glands)',
    depthLabel: 'Fills while grazing • Sneezed out on land',
    desc: 'Seaweed and seawater are salty. Special glands near the iguana’s nose pull the extra salt out of its blood and collect it as a strong brine—then the iguana sneezes it out in a spray. The salt often dries into a white crust on its head: the famous “salt wig.”',
    interaction: 'Toggle X-Ray (X) to watch the salt gland fill up while it grazes—then wait for the ACHOO! in Chapter 4.',
  },
  iguana_algae: {
    emoji: '🌿',
    name: 'Red Algae Garden',
    depthLabel: 'Cold-Current Reef • 3–5 m',
    desc: 'The cold, nutrient-rich Cromwell Current makes seaweed grow fast along western Fernandina. Marine iguanas prefer soft red algae, cropping it close to the rock with a short blunt snout and tiny three-pointed (tricuspid) teeth.',
    interaction: 'Watch the tufts shrink as the iguana grazes in Chapter 3—the “Algae eaten” readout climbs as it feeds.',
  },  swordfish_heater: {
    emoji: '🔥',
    name: 'Eye Heater Organ',
    depthLabel: 'Behind the Eye • Eye & Brain ~+12°C',
    desc: 'One of the swordfish’s eye muscles has changed into a brown, mitochondria-packed heater. It can no longer move the eye; instead it makes heat. Wrapped in fat and fed by a heat-saving blood exchanger, it keeps the eyes and brain about 10–15°C warmer than the water (Carey, 1982), while the rest of the body stays cold.',
    interaction: 'Toggle X-Ray (X): the body turns cold blue, but a crimson heater glows behind the eye. Watch the Water and Eye thermometers split apart as it dives.',
  },
  swordfish_eye: {
    emoji: '👁️',
    name: 'Softball-Sized Warm Eye',
    depthLabel: '~9–10 cm Across • ~10× Sharper Motion Vision When Warm',
    desc: 'Swordfish eyes are among the biggest of any fish, collecting what little light reaches 500 m. Keeping the retina warm makes it far better at following fast motion—up to about ten times better (Fritsches, Brill & Warrant, 2005). It takes more “snapshots” each second, so a darting squid looks slower and easier to track.',
    interaction: 'In Chapter 3, compare the cold-eye view (jerky snapshots) with the warm-eye bullet-time view (smooth slow motion and a target lock).',
  },
  swordfish_bill: {
    emoji: '🗡️',
    name: 'Flat Slashing Sword',
    depthLabel: 'About a Third of Its Length',
    desc: 'The swordfish’s bill is flat and wider than it is thick—a true sword, unlike the round spear of marlins and sailfish. Swordfish have been filmed swinging it sideways through prey to injure or stun it, then turning to swallow it whole. Adults have no teeth at all.',
    interaction: 'Watch Chapter 4: seen from the side, the sideways swing makes the bill shorten and lengthen as it sweeps toward you and away through the school.',
  },
  swordfish_squid: {
    emoji: '🦑',
    name: 'Glowing Squid School',
    depthLabel: 'Twilight Zone • ~500 m',
    desc: 'Many deep-sea squid carry light organs called photophores. In the dark, their glowing dots are almost the only thing to see. Squid swim by jet propulsion, shooting water out to dart backward—mantle first—in quick, hard-to-follow bursts.',
    interaction: 'Watch how differently the same darting squid look through a cold eye and a warm eye in Chapter 3.',
  },
  gannet_airbags: {
    emoji: '🛡️',
    name: 'Subcutaneous Air-Sac Airbags',
    depthLabel: 'Throat, Neck & Chest Cushion',
    desc: 'Under the skin of a Cape Gannet’s throat, neck, and breast sit spongy inflatable air sacs. Right before hitting the sea at ~98 km/h, these biological airbags inflate to spread the ~15–20 g impact pulse safely across its torso.',
    interaction: 'Toggle X-Ray (X) during Chapter 2’s 0.22× impact slow-mo to see the glowing cyan-gold airbags swell and absorb the shock!',
  },
  gannet_beak_skull: {
    emoji: '🎯',
    name: 'Conical Spear-Beak & Sealed Nostrils',
    depthLabel: 'Reinforced Skull • No External Nares',
    desc: 'A gannet’s smooth, conical bill slices cleanly into water instead of slamming flat, keeping neck forces far below buckling limits. Even wilder: its external nostrils are permanently sealed shut (it breathes through the corners of its mouth) so 100 km/h water cannot blast into its skull, while a clear third eyelid snaps shut as underwater goggles.',
    interaction: 'Watch the razor-sharp spear entry at 0 m in Chapter 2 and toggle X-Ray (X) to inspect the braced spine and sealed-nostril highlight.',
  },
  gannet_wings: {
    emoji: '🪽',
    name: 'Dual-Mode Wings (Air Dart & Underwater Flippers)',
    depthLabel: '1.75 m Wingspan • M-Tuck → Spear → Flippers',
    desc: 'Halfway down its plunge, the gannet sweeps its wings into an M-shape to fine-tune steering toward the moving baitball, then locks them razor-straight milliseconds before impact. Once deep inside its bubble cone, it opens those same wings underwater and beats them like penguin flippers down to 12 m!',
    interaction: 'Compare the M-tuck and spear lock in Chapter 2 with the full underwater wingbeats in Chapter 3.',
  },
  gannet_baitball: {
    emoji: '🐟',
    name: 'Sardine Run Baitball (Sardinops sagax)',
    depthLabel: 'Wild Coast Cold Corridor • 17°C • 0–14 m',
    desc: 'Each South African winter, a narrow ribbon of cool 17°C water opens along the Wild Coast inside the warm Agulhas Current. Billions of sardines migrate northward through this lane, where common dolphins herd them into dense, shimmering near-surface baitballs.',
    interaction: 'Watch common dolphins patrol the silver school in Chapter 1, then see the baitball scatter as squadron gannets rain down in Chapter 3!',
  },
  cuttlefish_skin: {
    emoji: '🌈',
    name: 'Brain-Wired Chromatophores, Iridophores & 3D Papillae',
    depthLabel: '< 200 ms Neural Skin • Polarized Vision',
    desc: 'Despite having only one visual pigment (color-blind!), cuttlefish read polarized light and use a W-shaped pupil to match brightness and edges. Direct motor neurons pull open elastic pigment sacs (chromatophores), shimmer structural reflectin plates (iridophores), and erect spiky 3D skin papillae in under a second!',
    interaction: 'Watch the spiky limestone boulder flatten into a smooth 2.5 Hz Passing Cloud screen in Chapters 1–2, or press X to see glowing brain-to-skin nerve waves.',
  },
  cuttlefish_cuttlebone: {
    emoji: '🦴',
    name: 'Chambered Aragonite Cuttlebone',
    depthLabel: 'Internal Porous Buoyancy Shell • 78% Gas',
    desc: 'Instead of a compressible swim bladder, cuttlefish carry a rigid, chalky aragonite internal shell packed with microscopic pillar-supported chambers. Osmotic ion pumps trade seawater for dissolved gas over time so the cuttlefish hovers effortlessly at 5 m without sinking—while its undulating ribbon skirt fin handles instant trim.',
    interaction: 'Press X for Radiographic X-Ray to inspect the arched aragonite chambers, 3 beating hearts, and icy-blue copper hemocyanin blood!',
  },
  cuttlefish_tentacles: {
    emoji: '🎯',
    name: 'Ballistic Feeding Tentacles & Parrot Beak',
    depthLabel: '25 ms Muscular-Hydrostat Harpoon',
    desc: 'Hidden inside cheek pouches behind its 8 outer arms sit two coiled club-tipped feeding tentacles. Circular muscles squeeze the incompressible fluid-filled stalks like a water balloon, launching both clubs forward in ~25 milliseconds to snare a frozen crab and reel it into a sharp chitinous parrot beak.',
    interaction: 'Watch Chapter 3’s real-speed 25 ms snap, rewind, and 50× slow-mo replay—and toggle X-Ray (X) to see the coiled tentacles tucked inside the cheek pouches before launch!',
  },
  cuttlefish_ink_decoy: {
    emoji: '💨',
    name: 'Sculpted Ink Pseudomorph & Siphon Jet',
    depthLabel: 'Melanin + Mucus Decoy • Jet Escape',
    desc: 'When a Spencer Gulf bottlenose dolphin dives out of the kelp, a cuttlefish doesn’t just make smoke—it mixes dark melanin with thick mucus to sculpt a cuttlefish-sized decoy (“pseudomorph”) that hangs in the water while a pressurized siphon jet rockets the real animal backward to vanish into rock.',
    interaction: 'Watch Chapter 4 as the dolphin strikes the floating ink decoy while the real cuttlefish disappears onto the limestone ledge in under a second!',
  },
  mantis_saddle_spring: {
    emoji: '🏹',
    name: 'Meral Saddle Spring & Calcified Sclerite Latch',
    depthLabel: 'LaMSA Biological Crossbow • 10,400 g Launch',
    desc: 'Slow extensor muscles compress a hyperbolic-paraboloid (Pringle-shaped) calcified meral saddle inside the raptorial arm while a rigid sclerite latch locks the joint shut. Unlatching releases stored elastic energy through a 4-bar linkage in ~2.7 milliseconds!',
    interaction: 'Watch Chapter 2 load the spring to 100%, then press X in Radiographic X-Ray to see the curved saddle flex and the sclerite latch pop open!',
  },
  mantis_dactyl_club: {
    emoji: '🥊',
    name: 'Bouligand Spiral Armor & Dactyl Club',
    depthLabel: '23 m/s Strike • 1,500 N Direct Impact',
    desc: 'The bulbous heel of the dactyl club has an ultra-hard hydroxyapatite ceramic impact face backed by Bouligand helicoidal chitin-fiber sheets. Microscopic spiral layers twist cracks sideways so the club survives thousands of 1,500 N impacts without shattering.',
    interaction: 'Inspect the concentric Bouligand spiral rings inside the club in X-Ray (X) during Chapter 3’s 0.04× bullet-time strike!',
  },
  mantis_cavitation_flash: {
    emoji: '💥',
    name: 'Vapor Cavitation Implosion & Sonoluminescence',
    depthLabel: '~0.5 ms Second Hit • ~4,700°C Core Flash',
    desc: 'Moving at 23 m/s, the club pulls ahead of the water and drops local pressure below vapor pressure, spawning a boiling cavitation bubble. Under 1.8 atm reef pressure, the bubble implodes ~0.5 ms later with a ~650 N secondary shockwave, ~4,700°C pinpoint heating, and a microsecond sonoluminescence light flash.',
    interaction: 'Watch Chapter 3’s double-impact: Hit #1 cracks the turban snail shell, and Hit #2’s collapsing bubble flashes bright white-gold to shatter it open!',
  },
  mantis_trinocular_eyes: {
    emoji: '👁️',
    name: '16-Channel Circular-Polarized Trinocular Eyes',
    depthLabel: '12 Spectral + 4 Polarization • 3 Pseudopupils',
    desc: 'Each stalked compound eye rotates independently and packs 16 photoreceptor types across a 6-row central midband: 12 narrow-band spectral barcode detectors for instant reef triage plus 4 polarization channels including circularly polarized light—and 3 stacked pseudopupils so one eye triangulates strike range alone.',
    interaction: 'Watch Chapter 1’s 3-ray trinocular lock onto the turban snail, and Chapter 4’s circular-polarized meral-spread display warning off a Picasso triggerfish!',
  },
  manta_cephalic_lobes: {
    emoji: '🌀',
    name: 'Unfurling Cephalic Lobes ("Devil Horns")',
    depthLabel: 'Modified Anterior Pectoral Fins • Drag-Cutter → Scoop',
    desc: 'While cruising between reefs, a Reef Manta rolls its two front cephalic lobes into tight hydrodynamic cones to slice cleanly through seawater. The moment it enters a plankton bloom, it unfurls them into a wide funnel guiding zooplankton straight into its gaping mouth.',
    interaction: 'Watch Chapter 1 as the manta unfurls its lobes from 0% to 100% upon hitting Hanifaru Bay’s glowing tidal plankton ribbon!',
  },
  manta_ricochet_lobes: {
    emoji: '⚡',
    name: 'Ricochet Gill Filter Lobes (0% Clog)',
    depthLabel: '0.5 mm Airfoil Gaps • Catches 0.15 mm Plankton',
    desc: 'Discovered by Divi, Strother & Paig-Tran (2018), manta gill plates do not work like a clogging sieve. Low-inertia seawater turns sharply around angled wing-shaped filter lobes and exits the 5 gill slits via spinning micro-vortices, while denser plankton particles carry forward momentum and ricochet like pinballs straight into the throat at 0% clog!',
    interaction: 'Watch Chapter 3’s Micro Cross-Section Lens and toggle X-Ray (X) to see water bend out the 5 gill arches while golden plankton bounces down into the stomach!',
  },
  manta_pectoral_wings: {
    emoji: '🪽',
    name: '4.2 m Cartilaginous Pectoral Wings',
    depthLabel: 'Zero Mineralized Bone • Mobuliform Underwater Flight',
    desc: 'A Reef Manta’s entire skeleton is flexible calcified cartilage—zero true bone. Radiating pectoral fin radials flex in smooth sinusoidal waves for high-lift underwater flight, effortless 360° barrel-roll backflips, and energy-saving nose-to-tail drafting.',
    interaction: 'Toggle X-Ray (X) during Chapter 2’s barrel-rolls to watch the ice-white cartilaginous wing radials flex smoothly with every wingbeat!',
  },
  manta_plankton_bloom: {
    emoji: '✨',
    name: 'Hanifaru Bay Lunar Tidal Plankton Trap',
    depthLabel: 'Baa Atoll Coral Cul-de-Sac • 8 m • 28°C',
    desc: 'Hanifaru Bay is a narrow 1,300 m blind coral funnel in the Maldives. During lunar spring tides and the southwest monsoon, oceanic currents surge over the outer reef lip and pile copepods, mysid shrimp, and fish eggs into a dense cloud before the mantas ever curve into a herding cyclone.',
    interaction: 'Watch Chapter 4 as six companion mantas link into a living spiral wall that corrals the trapped plankton column without needing to spin the bay like a blender!',
  },
  electric_ray_organs: {
    emoji: '🔋',
    name: 'Paired Kidney-Shaped Electric Organs',
    depthLabel: '~500 Hexagonal Columns × ~450 Stacked Electrocytes',
    desc: 'Modified from branchial jaw muscles, two large kidney-shaped organs flank the ray’s head. Each organ packs ~500 hexagonal columns, each stacking 400–500 flat disc-like electrocytes in series like AA batteries—summing tiny 0.15 V cell potentials up to ~200 volts!',
    interaction: 'Toggle X-Ray (X) during Chapters 2 and 3 to see the paired amber-gold battery columns charge to 100% and discharge synchronously!',
  },
  electric_ray_lorenzini: {
    emoji: '📡',
    name: 'Ampullae of Lorenzini Electroreceptors',
    depthLabel: 'Gel-Filled Snout Pores • ~15 µV Sensitivity',
    desc: 'Hundreds of jelly-filled canal pores around the ray’s snout detect the faint ~15-microvolt bioelectric potentials leaked by a buried or cruising fish’s gill muscles and heartbeat—even in pitch-black mud or beneath a full cloak of sand.',
    interaction: 'Watch Chapter 1 as the cyan snout sensors lock onto the approaching red mullet’s 15 µV bioelectric signature!',
  },
  electric_ray_dipole: {
    emoji: '⚡',
    name: '200-Volt Seawater Dipole & Brain Insulation',
    depthLabel: 'Ventral (−) → Dorsal (+) Current Loop • 200 Hz',
    desc: 'Because seawater conducts electricity, a synchronous discharge from ventral negative to dorsal positive creates glowing 3D dipole loops that stun prey in milliseconds. Thick fatty connective tissue insulates the ray’s own brain and spinal cord so it never shocks itself!',
    interaction: 'Watch Chapter 3’s 25× Slow-Mo Replay to inspect the ventral-to-dorsal dipole arcs and fatty brain shield in X-Ray (X)!',
  },
  electric_ray_spiracles: {
    emoji: '🫧',
    name: 'Dorsal Sand-Snorkel Spiracles',
    depthLabel: 'One-Way Respiratory Valves Behind the Eyes',
    desc: 'When buried flush under golden seafloor sand, the ray cannot suck gritty water through its mouth. Instead, twin dorsal spiracles perched right behind its eyes draw clean overlying Mediterranean water down across five pairs of ventral gill arches.',
    interaction: 'Look just behind the ray’s eyes in Chapter 1 and Chapter 4 to watch the dorsal spiracles pulse cleanly above the sand cloak!',
  },
  hammerhead_hero: {
    emoji: '🦈',
    name: 'Living Thermal Thermos (Sphyrna lewini)',
    depthLabel: 'Core 25.4°C vs. 4.8°C Abyss (+20.6°C ΔT)',
    desc: 'Unlike whales or swordfish, scalloped hammerheads have no blubber or regional heat-exchangers. Instead, sealing their gills halts cold seawater flow across the blood—keeping red swimming muscles warm at 800 m (< 0.1°C/min drift) with zero swim bladder or lungs.',
    interaction: 'Toggle X-Ray (X) to watch the warm inner core wash stay glowing coral-amber throughout the 800 m plunge, then cool to icy blue at 290 m on the ascent!',
  },
  hammerhead_cephalofoil: {
    emoji: '📡',
    name: 'Scalloped Cephalofoil & Ampullae (< 1 m)',
    depthLabel: '~42° Binocular Cone + 5 nV/cm Electro-Pores',
    desc: 'The wide scalloped T-bar hammer gives ~42° forward binocular overlap and spreads gel-filled Ampullae of Lorenzini pores across a broad wing. Long-range hunting uses bioluminescence and wakes, then a close-range (< 1 m) yaw sweep locks onto the squid’s micro-volt electric field.',
    interaction: 'Watch the synchronized Top-Down Dorsal Inset in Chapter 3 as the scalloped hammer sweeps side-to-side to lock onto the jewel squid!',
  },
  hammerhead_gills: {
    emoji: '🫧',
    name: '5 Paired Gill Slits (Breath-Hold Valve)',
    depthLabel: 'SEALED > 90 m • Reopens at ~290 m Ascent',
    desc: 'Pumping 5°C water across paper-thin gill lamellae would chill the shark’s blood in minutes. Clamping all 5 gill slits shut seals the thermos—until falling O₂ at ~290 m on the way up forces them open in 11.5°C water, causing the iconic -2.8°C ascent chill!',
    interaction: 'Watch both left and right 5-gill banks in the Top-Down Dorsal Inset under X-Ray (X): gold-locked in Ch 2–3, then flashing icy cyan at 290 m in Ch 4!',
  },
  hammerhead_squid: {
    emoji: '🦑',
    name: 'Deep-Sea Jewel Squid (Histioteuthis)',
    depthLabel: 'Midnight Zone • 780–800 m • 4.8°C',
    desc: 'In the pitch-black Oahu midnight zone, deep-sea squid pulse faint cyan-violet photophores. Once the hammerhead closes within 1 meter, its cephalofoil electro-pores detect the squid’s ~5 nV/cm muscle bioelectric dipole even in total darkness.',
    interaction: 'Watch Chapter 3 as the hammerhead tracks the glowing jewel squid, closes inside 1 meter, and sweeps its hammer to strike!',
  },
  sailfish_sail: {
    emoji: '⛵',
    name: 'Dorsal Sail & Pelvic Stabilizers',
    depthLabel: 'Sail Taller Than Its Body Is Deep',
    desc: 'Sailfish raise their tall dorsal sail and pelvic fins before and during attacks. Scientists think the raised sail may act as a stabilizing control surface, keeping the body steady so the thin bill hits more accurately.',
    interaction:
      'Toggle X-Ray (X) to see the radiating sail fin rays and the crimson erector-muscle band along the sail base!',
  },
  sailfish_bill: {
    emoji: '🗡️',
    name: 'Serrated Bill (Tap vs. Slash • ~13 g)',
    depthLabel: 'Tip ~6 m/s • ~13 g Peak Acceleration',
    desc: 'The thin bill slips into a school without alarming sardines, then whips sideways at ~6 m/s and ~13 g. A tap catches about 1 in 3; a slash catches about 1 in 10, but wounds many fish at once. Micro-teeth along the bill wear down more on the hunter’s favorite side!',
    interaction:
      'Watch Chapter 3’s Top-View Inset and toggle X-Ray (X) to see the lefty hero’s rostrum micro-teeth worn shorter on its left side!',
  },
  sailfish_pack: {
    emoji: '👥',
    name: 'Turn-Taking Pack (Lefties & Righties)',
    depthLabel: 'Mixed-Side Team • ~1 in 4 Attacks Catch',
    desc: 'Only about 1 attack in 4 ends with a catch, but sailfish mostly take turns—and many favor attacking from one side (lefty or righty). Each slash leaves sardines hurt and slower, so scientists think hunting as a team helps everyone catch more.',
    interaction:
      'Watch Chapter 4 as LEFTY and RIGHTY badges pop above each active hunter taking turns around the shrinking ball!',
  },
  sailfish_sardines: {
    emoji: '🐟',
    name: 'Round Sardinella (Sardinella aurita)',
    depthLabel: '~19 cm • Surface Baitball (0–5 m)',
    desc: 'A pack of sailfish cuts a small group of round sardinella away from the big school and pins them against the bright surface. Each slash usually hits at least two sardines and knocks off scales—wounding them rather than killing them outright.',
    interaction:
      'Watch wounded sardines with pink scale scars lag behind the ball in Chapter 4 as the hero finally catches one!',
  },
  humboldt_squid: {
    emoji: '🦑',
    name: 'Humboldt Squid (Dosidicus gigas)',
    depthLabel: 'Gulf of California • 0–~400 m',
    desc: 'Big adults can grow over a metre long (body only, not counting arms) and weigh about as much as a 10-year-old child. Most live only about a year; the biggest may reach two. By day it mostly stays deeper than 250 metres, where there is very little oxygen, and rises toward the surface after sunset. Myth: “man-eating red devil.” Truth: no evidence they hunt people, and many divers find them cautious—though they’re strong and grab at gear, so scientists dive with care.',
    interaction:
      'Toggle X-Ray (X) to see its 3 hearts, copper blood, giant nerve fibres, and tiny light organs inside the mantle!',
  },
  humboldt_beak: {
    emoji: '🦜',
    name: 'Hard-to-Soft Beak & Suckerin Rings',
    depthLabel: 'Chitin-Protein Gradient • Toothed Suckers',
    desc: 'The beak tip is super hard, but it gets about 100 times softer toward the base, which helps it sit safely in soft flesh. Its suckers have rings of tiny sharp teeth, made of a tough protein called suckerin.',
    interaction:
      'Watch Chapter 3’s Slow-Mo Replay to see the two tentacles grip a lanternfish and pass it to the beak!',
  },
  humboldt_lanternfish: {
    emoji: '🐟',
    name: 'Lanternfish (Myctophidae)',
    depthLabel: 'Gulf of California • Diel Vertical Migrators',
    desc: 'In the Gulf of California, its main food is small glowing lanternfish. Lanternfish rise toward the surface at the same time each evening, carrying rows of tiny belly light organs.',
    interaction:
      'Watch them rise alongside the squid in Chapter 2 and become the target of the Chapter 3 tentacle strike!',
  },
  humboldt_sperm_whale: {
    emoji: '🐋',
    name: 'Sperm Whale (Physeter macrocephalus)',
    depthLabel: 'Gulf of California • 200–500 m Hunts',
    desc: 'Sperm whales here dive to the same depths where the squid spend the day. Scientists think that’s where they hunt them. It breathes air, so low oxygen in the water doesn’t stop it. Most of the whale’s clicking is too high-pitched for squid, so they probably can’t hear it coming.',
    interaction:
      'Watch Chapter 4: the squid only senses the whale’s last-second water push, fires ink, and escapes with one huge jet!',
  },
};

/** Returns the Fact Card metadata for a clicked episode feature (or falls back to the episode default). */
export function getEpisodeFeatureFact(
  episodeKind: RareEpisodeId,
  featureId: string
): EpisodeFeatureFact {
  return EPISODE_SUB_FEATURE_FACTS[featureId] ?? EPISODE_CATALOG[episodeKind].featureFact;
}

