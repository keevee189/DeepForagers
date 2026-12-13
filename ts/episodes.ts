/**
 * @fileoverview Pure marine physics models and 4-chapter state-machine steppers for
 * Living Ocean Atlas Rare Ocean Episodes (`brinicle`, `hydrothermal`, `whalefall`, `dvm`, `bubble_net`, `orca_wave_wash`,
 * `brine_pool`, `barreleye_thief`, `thresher_whip`, `blue_whale_gulp`, `iguana_cold_dive`, and `swordfish_bullet_time`).
 * All functions are deterministic and DOM-free so they can be unit-tested directly in Node.
 */

import { DIVER_SPECS } from './divers.js';
import { cuttlefishStageLift, isLandscapePhone, landscapePhoneRightCardY } from './render/hudLayout.js';
import type {
  BarreleyeState,
  BlueWhaleGulpState,
  BrineEelAgent,
  BrineFloater,
  BrineMethaneBubble,
  BrinePoolState,
  BrinePredatorAgent,
  BrineRimCrab,
  BrinicleState,
  BubbleNetState,
  CoralSpawningState,
  CreatureInstance,
  CuttlefishCh3Beat,
  CuttlefishHypnosisState,
  DiveMode,
  DivePhase,
  DiverSpecies,
  DolphinMudRingCh3Beat,
  DolphinMudRingState,
  DvmState,
  ElectricRayBatteryState,
  ElectricRayCh3Beat,
  EpisodeHazard,
  EpisodeSpotlightFeatureKey,
  EpisodeState,
  GannetCh2Beat,
  GannetPlungeState,
  GeoLocation,
  HammerheadBreathHoldState,
  HumboldtCh3Beat,
  HumboldtSquidState,
  HydrothermalState,
  LarvaceanState,
  IguanaColdDiveState,
  MantisCh3Beat,
  MantisShrimpStrikeState,
  MantaRicochetState,
  SwordfishBulletTimeState,
  SwordfishSquidSample,
  OrcaAgentState,
  OrcaWaveWashState,
  RareEpisodeId,
  SailfishCh3Beat,
  SailfishInvisibleSwordState,
  OctopusLongWatchState,
  OctopusScene,
  SimulationState,
  ThresherWhipState,
  WaveWashOutcome,
  WhaleFallState,
} from './types.js';

export interface EpisodeFeatureFact {
  emoji: string;
  name: string;
  depthLabel: string;
  desc: string;
  interaction: string;
}

export interface EpisodeMeta {
  id: RareEpisodeId;
  title: string;
  shortTitle: string;
  emoji: string;
  depthLabel: string;
  durationLabel: string;
  accentColor: string;
  recommendedDiver: DiverSpecies;
  surfaceZoneName?: string;
  location: GeoLocation;
  chapters: readonly [string, string, string, string];
  chapterBoundariesSec: readonly [number, number, number];
  scienceHook: string;
  featureFact: EpisodeFeatureFact;
}

export function isPolarEpisode(kind: RareEpisodeId): boolean {
  const reg = EPISODE_CATALOG[kind].location.region;
  return /antarctic|southern ocean|arctic|ross sea/i.test(reg);
}

export function getEpisodeSurfaceZoneName(kind: RareEpisodeId): string {
  const meta = EPISODE_CATALOG[kind];
  if (meta.surfaceZoneName) return meta.surfaceZoneName;
  return isPolarEpisode(kind) ? 'Polar Surface' : 'Sunlit Surface';
}

export const EPISODE_CATALOG: Record<RareEpisodeId, EpisodeMeta> = {
  brinicle: {
    id: 'brinicle',
    title: 'The Antarctic Brinicle',
    shortTitle: 'Antarctic Brinicle',
    emoji: '🧊',
    depthLabel: '0–85 m',
    durationLabel: '~90 s',
    accentColor: '#74f2ff',
    recommendedDiver: 'weddell',
    location: {
      name: 'McMurdo Sound (Little Razorback I.)',
      region: 'Ross Sea, Antarctica',
      lat: -77.7,
      lon: 166.5,
      targetZoom: 3.2,
      whyHere:
        'Calm, frigid -1.9°C under-ice currents let super-cold -6.2°C rejected sea-ice brine freeze a fragile hollow icicle to the seabed.',
    },
    chapters: ['Brine Reject', 'Ice Chimney', 'Seabed Touch', 'Frost Web'],
    chapterBoundariesSec: [18, 44, 62],
    scienceHook:
      'Salt lowers water’s freezing point! Super-cold -6.2°C brine sinks and flash-freezes an underwater icicle to the seabed.',
    featureFact: {
      emoji: '🧊',
      name: 'Antarctic Brinicle ("Icicle of Death")',
      depthLabel: 'Polar Fast-Ice Shelf • 0–85 m',
      desc: 'When -22°C polar air freezes ocean water into sea ice, pure ice pushes out the salt! The leftover ~115 PSU brine stays liquid down past -6°C and sinks faster than surrounding -1.9°C water—flash-freezing a hollow tube of ice straight down to the seabed.',
      interaction:
        'Our Weddell Seal glides swiftly around the brittle ice column, while slow benthic sea stars and urchins stay clear of the spreading seabed frost web!',
    },
  },
  hydrothermal: {
    id: 'hydrothermal',
    title: 'Black Smokers & Yeti Crabs',
    shortTitle: 'Black Smokers',
    emoji: '🌋',
    depthLabel: '2,400 m',
    durationLabel: '~90 s',
    accentColor: '#f59e0b',
    recommendedDiver: 'seal',
    location: {
      name: 'East Scotia Ridge (Vents E2/E9)',
      region: 'Southern Ocean',
      lat: -56.1,
      lon: -30.3,
      targetZoom: 2.4,
      whyHere:
        'A 2,400 m volcanic seam pulling tectonic plates apart beneath Antarctica—home to the first Antarctic Yeti Crab vents found in 2010.',
    },
    chapters: ['Rift Descent', '380°C Plume', 'Yeti Farm', 'No-Sun Life'],
    chapterBoundariesSec: [19, 41, 67],
    scienceHook:
      'Under 241 atm crushing weight, 380°C volcanic water cannot boil! Fluffy Yeti Crabs farm bacteria with zero sunlight.',
    featureFact: {
      emoji: '🌋',
      name: 'Antarctic Black Smokers & East Scotia Ridge Vents',
      depthLabel: 'Abyssal Volcanic Rift • 2,400 m (241 atm)',
      desc: 'Discovered deep beneath Antarctica’s icy Southern Ocean in 2010, volcanic mineral chimneys blast out 380°C iron-sulfide plumes. Crushing 241 atm deep-sea pressure suppresses steam bubbles so 380°C water never boils!',
      interaction:
        'Elephant Seals and Sperm Whales cruise near the warm 20°C mixing halo where fluffy white Yeti Crabs wave hairy claws to farm chemosynthetic bacteria without any sunlight!',
    },
  },
  whalefall: {
    id: 'whalefall',
    title: 'Abyssal Whale Fall',
    shortTitle: 'Whale Fall',
    emoji: '🦴',
    depthLabel: '0 → 2,200 m',
    durationLabel: '~96 s',
    accentColor: '#f472b6',
    recommendedDiver: 'whale',
    location: {
      name: 'Kemp Caldera, South Sandwich Is.',
      region: 'Southern Ocean',
      lat: -59.7,
      lon: -28.3,
      targetZoom: 2.5,
      whyHere:
        'A remote volcanic seafloor caldera where researchers discovered the first natural Southern Ocean whale-fall reef thriving in the abyss.',
    },
    chapters: ['Pod Vigil', 'Weeks: Feast', 'Months: Osedax', 'Year 5: Reef'],
    chapterBoundariesSec: [24, 48, 72],
    scienceHook:
      'After a pod’s final farewell at the surface, one sinking whale delivers 2,000 years of food to the abyss—feeding a hidden reef for 50+ years!',
    featureFact: {
      emoji: '🦴',
      name: 'Abyssal Whale Fall — 5-Year Deep-Sea Reef',
      depthLabel: 'Abyssal Plain • 2,200 m (221 atm)',
      desc: 'After cetacean pod mates gently prop up a weak elder at the surface, its 40-ton body sinks into the pitch-black abyss—delivering ~2,000 years of normal marine snow in one afternoon. Over 5 to 50+ years, it fuels sleeper sharks, hagfish, mouthless crimson Osedax bone-eating worms, and sulfur-powered microbial reefs!',
      interaction:
        'Passing deep-diving whales and elephant seals glide respectfully above the glowing sulfophilic bone reef while sleeper sharks, hagfish, rattails, and crimson Osedax worms thrive below.',
    },
  },
  dvm: {
    id: 'dvm',
    title: 'The Great Vertical Migration',
    shortTitle: 'Vertical Migration',
    emoji: '🌌',
    depthLabel: '580 → 38 m',
    durationLabel: '~100 s',
    accentColor: '#818cf8',
    recommendedDiver: 'whale',
    location: {
      name: 'Antarctic Polar Front, Scotia Sea',
      region: 'Southern Ocean',
      lat: -58.5,
      lon: -55.0,
      targetZoom: 2.5,
      whyHere:
        'Where icy Antarctic water meets sub-Antarctic currents, upwelling fuels colossal twilight shoals of krill and lanternfish.',
    },
    chapters: ['Polar Dusk', 'The Rising Wave', 'Phantom Seafloor', 'Pre-Dawn Retreat'],
    chapterBoundariesSec: [22, 50, 78],
    scienceHook:
      'Every night at dusk, daytime hunters snooze while a hidden city of glowing deep-sea creatures rides a 540 m light elevator to the surface—fooling sonar into seeing a fake ocean floor!',
    featureFact: {
      emoji: '🌌',
      name: 'Deep Scattering Layer ("Phantom Seafloor")',
      depthLabel: 'Polar Equinox Twilight • 38–580 m',
      desc: 'Every evening, billions of tons of lanternfish, krill, glass squids, and comb jellies track a dim comfort-light contour (isolume) 500+ meters up to the surface to feast while visual daytime predators like penguins and leopard seals sleep on the ice. Their packed gas-filled swim bladders bounce sonar waves back so strongly that WWII operators mistook the living cloud for a moving seafloor!',
      interaction:
        'Sperm Whales and Narwhals bounce echolocation clicks off the dense rising layer like a false seabed, while Elephant and Weddell Seals use giant night-vision eyes and whiskers to glide through the glowing shoals as surface predators catch some Zs above.',
    },
  },
  bubble_net: {
    id: 'bubble_net',
    title: 'Humpback Bubble-Net Feeding',
    shortTitle: 'Bubble Net',
    emoji: '🫧',
    depthLabel: '0–60 m',
    durationLabel: '~94 s',
    accentColor: '#38bdf8',
    recommendedDiver: 'whale',
    location: {
      name: 'Wilhelmina Bay, Antarctic Peninsula',
      region: 'Antarctica',
      lat: -64.6,
      lon: -62.2,
      targetZoom: 3.1,
      whyHere:
        'Sheltered glacial fjords funnel dense summer swarms of Antarctic krill—turning the bay into a cooperative humpback whale buffet.',
    },
    chapters: ['Spiral Dive', 'Bubble Curtain', 'Vertical Lunge', 'Baleen Filter'],
    chapterBoundariesSec: [22, 50, 74],
    scienceHook:
      'Humpbacks blow a rising 50 m spiral of air that expands by Boyle’s Law—pod mates seal the net floor while the lead giant surges skyward with an 80° scoop jaw, submerges, and filters 15,000 gallons through keratin baleen!',
    featureFact: {
      emoji: '🫧',
      name: 'Cooperative Humpback Pod & Bubble-Net Trap',
      depthLabel: 'Antarctic Peninsula • 0–60 m',
      desc: 'Three cooperating humpbacks herd scattered Antarctic krill by diving to 50 m and exhaling a rising curtain of air. Under Boyle’s Law (r ∝ (1 + d/10)⁻¹/³), every bubble swells as pressure drops on its climb, weaving an acoustic cage. A 120 dB trumpet call pins the swarm while pod mates guard the net floor and the lead giant rockets upward with an 80° gaping jaw—engulfing the krill and 15,000 gallons of water before clamping shut, submerging, and pressing seawater out through keratin baleen.',
      interaction:
        'Toggle X-Ray (X) during the lunge and filter chapters to inspect the pleated ventral throat pouch, krill swirl, and keratin baleen sieve—or click the pod anytime to ask Kame about whale acoustics!',
    },
  },
  orca_wave_wash: {
    id: 'orca_wave_wash',
    title: 'Antarctic Orca Wave-Washing',
    shortTitle: 'Wave Wash',
    emoji: '🌊',
    depthLabel: '0–40 m • Aerial',
    durationLabel: '~115 s',
    accentColor: '#22d3ee',
    recommendedDiver: 'weddell',
    location: {
      name: 'Gerlache Strait, W. Antarctic Pen.',
      region: 'Antarctica',
      lat: -65.1,
      lon: -64.0,
      targetZoom: 3.1,
      whyHere:
        'Drifting pack-ice floes resting along steep glacial channels give Type B1 orca pods ideal flat slabs for coordinated wave-washing.',
    },
    chapters: ['Pack-Ice Scout', 'Formation Surge', 'Wash & Fracture', 'Bubble Escape'],
    chapterBoundariesSec: [19, 51, 91],
    scienceHook:
      'Four Type B1 orcas swim abreast to merge their bow wakes into one giant wave—cracking an ice floe smaller across multiple passes until the seal washes off!',
    featureFact: {
      emoji: '🌊',
      name: 'Type B1 Orca Cooperative Wave-Washing',
      depthLabel: 'Antarctic Pack-Ice Lead • 0–15 m (Aerial View)',
      desc: 'Off the Antarctic Peninsula, Type B1 killer whales scout seals by spy-hopping beside pack ice, then charge abreast in lockstep so their individual Kelvin bow wakes add together into a single destructive wave crest. Across 2–3 coordinated passes, flexural wave stress snaps chunks off the floe until the shrunken slab tilts and washes the seal into the lead!',
      interaction:
        'Click the Orca Pod, the Weddell Seal, the Constructive Wave Crest, or the Ice Floe/Shelf anytime—or toggle X-Ray (X) to see the pod gliding underneath the ice plus a live side-profile Wave-Lift diagram!',
    },
  },
  brine_pool: {
    id: 'brine_pool',
    title: 'Abyssal Brine Pool — The Underwater Lake',
    shortTitle: 'Brine Pool',
    emoji: '🧪',
    depthLabel: '1,800 m',
    durationLabel: '~96 s',
    accentColor: '#34d399',
    recommendedDiver: 'whale',
    location: {
      name: 'Gulf of Mexico (Brine Pool NR-1)',
      region: 'Gulf of Mexico',
      lat: 27.7,
      lon: -91.3,
      targetZoom: 3.2,
      whyHere:
        'Ancient Jurassic salt beds buried under the Gulf seafloor dissolve into 165 PSU brine, pooling into razor-sharp underwater lakes.',
    },
    chapters: ['Underwater Shore', 'Salt Beats Heat', 'Toxic Plunge', 'Methane Oasis'],
    chapterBoundariesSec: [24, 48, 72],
    scienceHook:
      'Nearly 5× saltier than seawater (165 PSU), warm 12°C brine sinks beneath cold 2.2°C ocean water to form a mirror-smooth underwater lake rimmed by methane-eating mussels!',
    featureFact: {
      emoji: '🧪',
      name: 'Abyssal Brine Pool — The Underwater Lake',
      depthLabel: 'Abyssal Cold-Seep Basin • 1,800 m (181 atm)',
      desc: 'Ancient buried salt beds dissolve into seafloor basins, creating 165 PSU hypersaline brine (~1,137 kg/m³) that refuses to mix with overlying 35 PSU seawater (~1,036 kg/m³). Even though the brine is warmer (+12°C vs. +2.2°C), salt beats heat and traps a razor-sharp liquid shoreline at the bottom of the sea!',
      interaction:
        'Click the Halocline Frontier, Cutthroat Eels, Bathymodiolus Mussel Rim, or Methane Seep—or toggle X-Ray (X) to inspect the 165 PSU density barrier, eel osmotic shock, and methanotrophic gill symbiosis!',
    },
  },
  barreleye_thief: {
    id: 'barreleye_thief',
    title: 'Deep-Sea Barreleye Fish — The Glass-Domed Thief',
    shortTitle: 'Barreleye',
    emoji: '🔮',
    depthLabel: '600–800 m',
    durationLabel: '~101 s',
    accentColor: '#34d399',
    recommendedDiver: 'whale',
    location: {
      name: 'Monterey Bay Canyon, California',
      region: 'Eastern Pacific',
      lat: 36.7,
      lon: -122.2,
      targetZoom: 3.2,
      whyHere:
        'A massive underwater canyon drops straight into the twilight zone just miles offshore, letting MBARI ROVs film live barreleyes.',
    },
    chapters: [
      'Ghost of the Twilight',
      'Green-Lens Silhouette',
      'The Tentacle Heist',
      'Living Optical Instrument',
    ],
    chapterBoundariesSec: [26, 50, 77],
    scienceHook:
      'Emerald tubular eyes rotate 90° → 0° inside a transparent fluid-filled skull dome, filtering 475 nm blue skylight to steal prey from a 10 m venomous siphonophore!',
    featureFact: {
      emoji: '🔮',
      name: 'Deep-Sea Barreleye Fish (Macropinna microstoma)',
      depthLabel: 'Mesopelagic Twilight Boundary • 600–800 m (71 atm)',
      desc: 'Those two dark spots above the barreleye’s mouth are nostrils—its real glowing emerald eyes rotate inside a crystal-clear, fluid-filled head dome! Green-tinted lenses strip away dim 475 nm blue skylight glare so prey trapped in giant colonial siphonophores pop into sharp silhouette.',
      interaction:
        'Click the Transparent Fluid Dome, Rotating Emerald Eyes, Siphonophore Chandelier, or Copepod Prey—or toggle X-Ray (X) to see the live "Through the Emerald Lens" optical filter inset!',
    },
  },
  thresher_whip: {
    id: 'thresher_whip',
    title: 'Pelagic Thresher Shark — The Underwater Bullwhip',
    shortTitle: 'Thresher',
    emoji: '🦈',
    depthLabel: '18–25 m',
    durationLabel: '~90 s',
    accentColor: '#38e8ff',
    recommendedDiver: 'whale',
    location: {
      name: 'Pescador Island, Philippines',
      region: 'Visayan Sea, Philippines',
      lat: 9.9,
      lon: 123.3,
      targetZoom: 3.2,
      whyHere:
        'Steep coral drop-offs and sunlit cleaning seamounts draw pelagic thresher sharks into the shallow 10–25 m water column to tail-slap sardine baitballs.',
    },
    chapters: [
      'Circling the Baitball',
      'The Pectoral Brake',
      'Sonic Whip & Slow-Mo Replay',
      'Calm Harvest',
    ],
    chapterBoundariesSec: [20, 42, 68],
    scienceHook:
      'Stalls mid-lunge on its pectoral fins and whips its scythe tail overhead at nearly 80 km/h—stunning several sardines at once.',
    featureFact: {
      emoji: '🦈',
      name: 'Pelagic Thresher Shark (Alopias pelagicus)',
      depthLabel: 'Sunlit Upper Pelagic • 10–25 m (3.2 atm)',
      desc: 'Filmed in the wild at 10–25 m by Oliver et al. (2013), the pelagic thresher’s scythe-like tail makes up about half its total length! By stalling its lunge on its pectoral fins and pitching nose-down, it whips its tail overhead at nearly 80 km/h in ~0.4 s—a successful slap leaves 2–7 sardines stunned for the taking.',
      interaction:
        'Click the Scythe Caudal Whip, Cavitation Bubble Crescent, Braking Pectoral Fins, or Sardine Baitball—or toggle X-Ray (X) during the 0.25× Slow-Mo Replay to inspect the spine coil and pressure shockwaves!',
    },
  },
  blue_whale_gulp: {
    id: 'blue_whale_gulp',
    title: 'Blue Whale — The Biggest Gulp on Earth',
    shortTitle: 'Blue Whale',
    emoji: '🐋',
    depthLabel: '0–140 m',
    durationLabel: '~96 s',
    accentColor: '#60a5fa',
    recommendedDiver: 'whale',
    location: {
      name: 'Santa Barbara Channel, California',
      region: 'California Current, Eastern Pacific',
      lat: 34.1,
      lon: -119.8,
      targetZoom: 3.2,
      whyHere:
        'Every summer, upwelling along the Channel Islands builds dense krill swarms that draw the largest blue whale population left on Earth.',
    },
    chapters: [
      'A Giant Meets a Swarm',
      'The Lunge',
      'The Biggest Gulp on Earth',
      'Heartbeat of a Giant',
    ],
    chapterBoundariesSec: [24, 49, 75],
    scienceHook:
      'The largest animal ever lives on 2 cm krill: it rams its wide-open mouth through the swarm—no suction!—ballooning its pleated throat around its own body weight of water and braking like a parachute!',
    featureFact: {
      emoji: '🐋',
      name: 'Blue Whale (Balaenoptera musculus)',
      depthLabel: 'California Current Krill Layer • 0–140 m',
      desc: 'The largest animal that has ever lived (~25 m, ~75 t here) eats krill the size of a paperclip. Each lunge engulfs about its own body weight of water; the open mouth brakes the whale almost to a stop, and ~300 baleen plates per side sieve out the krill. In summer it eats about 16 tonnes of krill a day.',
      interaction:
        'Click the Pleated Throat Pouch, Baleen Sieve, Krill Swarm, or Giant Heart—or toggle X-Ray (X) to see the drag arrows, the water-filled pouch, and the slow booming heartbeat!',
    },
  },
  iguana_cold_dive: {
    id: 'iguana_cold_dive',
    title: 'Marine Iguana — The Sun-Powered Cold-Current Diver',
    shortTitle: 'Marine Iguana',
    emoji: '🦎',
    depthLabel: '0–5 m',
    durationLabel: '~102 s',
    accentColor: '#fb923c',
    recommendedDiver: 'seal',
    location: {
      name: 'Punta Espinoza, Fernandina Island',
      region: 'Galápagos Islands, Eastern Tropical Pacific',
      lat: -0.27,
      lon: -91.44,
      targetZoom: 3.2,
      whyHere:
        'The cold Cromwell Current wells up against western Fernandina, growing rich seaweed—and the biggest marine iguanas on Earth pile up on the black lava right at the waterline.',
    },
    chapters: [
      'Charging Up on Black Lava',
      'The Plunge',
      'Lunch Against the Clock',
      'Warm-Up & Salt Sneeze',
    ],
    chapterBoundariesSec: [25, 51, 76],
    scienceHook:
      'The only lizard on Earth that feeds in the sea is cold-blooded—so every dive is a race against its own thermometer. It charges up on black lava, grazes seaweed until the 17°C current chills it, warms up about twice as fast as it cooled, and sneezes out the extra salt!',
    featureFact: {
      emoji: '🦎',
      name: 'Galápagos Marine Iguana (Amblyrhynchus cristatus)',
      depthLabel: 'Lava Shore & Cold Current • 0–5 m',
      desc: 'The only modern lizard that feeds in the ocean, found nowhere but the Galápagos. Only the biggest adults dive below the low-tide line to graze red algae. Being cold-blooded, they bask on black lava to about 36°C, cool by close to 10°C while feeding in the cold upwelling, and must haul out before they get too slow to swim against the waves.',
      interaction:
        'Click the Iguana’s Body, its Rock-Gripping Claws, its Salt-Sneezing Nose, or the Red Algae Garden—or toggle X-Ray (X) for the thermal camera: watch heat drain away underwater and rush back in the sun!',
    },
  },  swordfish_bullet_time: {
    id: 'swordfish_bullet_time',
    title: 'Swordfish — Bullet-Time at Midnight',
    shortTitle: 'Swordfish',
    emoji: '🗡️',
    depthLabel: '0–500 m',
    durationLabel: '~108 s',
    accentColor: '#fbbf24',
    recommendedDiver: 'seal',
    location: {
      name: 'Straits of Florida',
      region: 'Gulf Stream, Western North Atlantic',
      lat: 25.4,
      lon: -79.6,
      targetZoom: 3.2,
      whyHere:
        'Tagged swordfish here dive to 300–600 m every day and rise at night, following squid—and the warm Gulf Stream over cold deep water makes the temperature drop dramatic.',
    },
    chapters: ['Sunrise: Diving into Midnight', 'The Heater Behind the Eyes', 'Bullet-Time', 'The Sword Strike'],
    chapterBoundariesSec: [30, 58, 82],
    scienceHook:
      'At sunrise the swordfish dives into water as dark as midnight. A heater behind its eyes keeps them ~12°C warmer than the 9°C sea, so they catch fast motion up to ~10× better—darting squid look like slow motion. Then the flat sword swings sideways!',
    featureFact: {
      emoji: '🗡️',
      name: 'Swordfish (Xiphias gladius)',
      depthLabel: 'Sunlit Surface → Twilight Zone • 0–500 m',
      desc: 'A single species found in warm and temperate oceans worldwide. By day it hunts squid and fish around 300–600 m deep, where it is as dark as midnight and only ~9°C; at night it rises toward the surface. Adults have no teeth and no scales, a tall stiff dorsal fin, a crescent tail, and a long, flat bill—a true sword.',
      interaction:
        'Click the Eye Heater, the Giant Eye, the Flat Sword, or the Glowing Squid—or toggle X-Ray (X) to see the heater glow behind the eye while the rest of the body runs cold. In Chapter 3, watch the same squid chase through a cold eye, then a warm one!',
    },
  },
  gannet_plunge_dive: {
    id: 'gannet_plunge_dive',
    title: 'Cape Gannet — 100 km/h Plunge-Dive',
    shortTitle: 'Cape Gannet',
    emoji: '🐦',
    depthLabel: '+30 m sky → 12 m sea',
    durationLabel: '~106 s',
    accentColor: '#38bdf8',
    recommendedDiver: 'penguin',
    location: {
      name: 'Wild Coast (Port St Johns), South Africa',
      region: 'Indian Ocean / Agulhas Current',
      lat: -31.6,
      lon: 29.6,
      targetZoom: 3.1,
      whyHere:
        'Every May–July, a narrow 17°C coastal counter-current squeezes between South Africa’s Wild Coast and the warm Agulhas Current, funneling billions of sardines—and plunge-diving Cape Gannets—into one of Earth’s greatest ocean spectacles.',
    },
    chapters: [
      'The Cold Corridor & Baitball',
      'The 100 km/h Living Dart',
      'Bubble Spear & Underwater Flight',
      'Underwater Gulp & Sky Launch',
    ],
    chapterBoundariesSec: [28, 56, 82],
    scienceHook:
      'Thirty meters above the Agulhas swell, Cape Gannets fold into living spears and slam into the sea at ~98 km/h—surviving highway-speed water impact with conical beaks, braced necks, sealed nostrils, and inflatable chest-and-neck air-sac airbags!',
    featureFact: {
      emoji: '🐦',
      name: 'Cape Gannet (Morus capensis)',
      depthLabel: 'Wild Coast Sky & Sea • +30 m → 12 m',
      desc: 'A 1.75 m-wingspan seabird with snow-white plumage, a saffron-gold crown, and black wingtips. By actively flapping early in its dive, it exceeds free-fall speed to hit the sea at nearly 100 km/h, then unfolds its wings underwater to fly through sardine baitballs.',
      interaction:
        'Click the Chest Airbags, Spear-Beak & Sealed Nostrils, Dual-Mode Wings, or Sardine Baitball—or toggle X-Ray (X) during Chapter 2’s real-speed splash, rewind, and 0.22× slow-mo replay to watch the subcutaneous airbags cushion 19 g!',
    },
  },
  cuttlefish_hypnosis: {
    id: 'cuttlefish_hypnosis',
    title: 'Giant Australian Cuttlefish — The Living Hypnotic Billboard',
    shortTitle: 'Giant Cuttlefish',
    emoji: '🦑',
    depthLabel: '2–8 m kelp reef',
    durationLabel: '~116 s',
    accentColor: '#34d399',
    recommendedDiver: 'seal',
    location: {
      name: 'Stony Point, Upper Spencer Gulf, South Australia',
      region: 'Southern Australia / Temperate Indo-Pacific',
      lat: -33.0,
      lon: 137.7,
      targetZoom: 3.2,
      whyHere:
        'Every austral winter (May–August), up to 100,000+ meter-long Giant Australian Cuttlefish gather along an 8 km limestone kelp reef in Upper Spencer Gulf—the only mass cuttlefish aggregation of its kind on Earth.',
    },
    chapters: [
      'The Invisible Rock',
      'The Passing Cloud',
      'The 20-Millisecond Harpoon',
      'Ink Decoy & Vanishing Act',
    ],
    chapterBoundariesSec: [32, 61, 90],
    scienceHook:
      'Color-blind yet a master of polarized light, this meter-long cephalopod morphs its 3D skin papillae from spiky rock to glossy billboard in under a second, sweeps 2.5 Hz Passing Cloud strobe waves to freeze crabs, and fires twin tentacles in 25 milliseconds!',
    featureFact: {
      emoji: '🦑',
      name: 'Giant Australian Cuttlefish (Sepia apama)',
      depthLabel: 'Upper Spencer Gulf Kelp Reef • 2–8 m • 14°C',
      desc: 'The world’s largest cuttlefish (up to 1 m long and 10.5 kg). Wired directly from brain to skin, millions of chromatophores and iridophores change patterns in < 200 ms, while an internal porous aragonite cuttlebone keeps it weightlessly hovering.',
      interaction:
        'Click the Dynamic Skin, Cuttlebone, Ballistic Tentacles, or Ink Pseudomorph—or toggle X-Ray (X) to see Living Ocean Atlas’ first invertebrate blueprint: 3 beating hearts, blue copper blood, and brain-to-skin nerve waves!',
    },
  },
  mantis_shrimp_strike: {
    id: 'mantis_shrimp_strike',
    title: 'Peacock Mantis Shrimp — The Crossbow Cavitation Boxer',
    shortTitle: 'Mantis Shrimp',
    emoji: '🥊',
    depthLabel: '5–15 m reef',
    durationLabel: '~126 s',
    accentColor: '#34d399',
    recommendedDiver: 'seal',
    location: {
      name: 'Outer Ribbon Reefs / Lizard Island',
      region: 'Great Barrier Reef, Australia',
      lat: -18.3,
      lon: 147.7,
      targetZoom: 3.1,
      whyHere:
        'Sunlit 26°C Coral Sea rubble slopes shelter adult Odontodactylus scyllarus burrows alongside thick-shelled reef turban snails.',
    },
    chapters: [
      '16-Ch Scan',
      'Crossbow Load',
      'Double-Hit Flash',
      'Burrow Victory',
    ],
    chapterBoundariesSec: [33, 63, 96],
    scienceHook:
      'Compressing a Pringle-shaped meral saddle spring behind a rigid sclerite latch, this 15 cm reef boxer fires its Bouligand-armored club at 23 m/s (10,400 g)—delivering a 1,500 N direct punch followed 0.5 ms later by a 4,700°C cavitation sonoluminescence flash!',
    featureFact: {
      emoji: '🥊',
      name: 'Peacock Mantis Shrimp (Odontodactylus scyllarus)',
      depthLabel: 'Great Barrier Reef Coral Rubble • 8 m • 26°C',
      desc: 'Neither a true shrimp nor a mantis, this rainbow-armored stomatopod pairs 16-channel circular-polarized trinocular eyes with a spring-loaded meral saddle crossbow that fires its club faster than a .22 caliber bullet underwater.',
      interaction:
        'Click the Meral Saddle Crossbow, Bouligand Dactyl Club, Cavitation Flash, or 16-Channel Eyes—or toggle X-Ray (X) to watch elastic spring strain load inside the merus and blue hemocyanin pulse through its dorsal heart!',
    },
  },
  manta_ricochet: {
    id: 'manta_ricochet',
    title: 'Reef Manta Ray — The Ricochet Cyclone',
    shortTitle: 'Reef Manta',
    emoji: '🌊',
    depthLabel: '6–14 m bay',
    durationLabel: '~129 s',
    accentColor: '#38e8ff',
    recommendedDiver: 'whale',
    location: {
      name: 'Hanifaru Bay, Baa Atoll',
      region: 'Maldives, Tropical Indian Ocean',
      lat: 5.17,
      lon: 73.15,
      targetZoom: 3.1,
      whyHere:
        'During the southwest monsoon and lunar spring tides, currents funnel rich zooplankton blooms over the outer coral lip into Hanifaru Bay’s dead-end cul-de-sac—gathering dozens of Reef Manta Rays into synchronized barrel-rolls and feeding cyclones.',
    },
    chapters: [
      'Lunar Tidal Trap',
      'Barrel-Roll Somersaults',
      'Zero-Clog Ricochet Filter',
      'Living Feeding Cyclone',
    ],
    chapterBoundariesSec: [31, 62, 95],
    scienceHook:
      'Lunar spring tides trap a glowing plankton river inside Hanifaru Bay’s coral cul-de-sac—where Reef Mantas unfurl cephalic horns, perform 360° barrel-rolls, and bounce microscopic prey down angled gill lobes via zero-clog ricochet filtration!',
    featureFact: {
      emoji: '🌊',
      name: 'Reef Manta Ray (Mobula alfredi)',
      depthLabel: 'Hanifaru Bay Coral Cul-de-Sac • 8 m • 28°C',
      desc: 'With a 4.2 m cartilaginous wingspan and the largest brain-to-body ratio of any fish, the Reef Manta Ray filters microscopic zooplankton continuously while ram-ventilating—bouncing particles off angled airfoil gill lobes so its filter never clogs.',
      interaction:
        'Click the Cephalic Lobes, Ricochet Gill Filter Lobes, Cartilaginous Pectoral Wings, or Tidal Plankton Ribbon—or toggle X-Ray (X) to inspect the cartilaginous wing radials, 5 gill arches, pulsing heart, and zero-clog pinball throat!',
    },
  },
  electric_ray_battery: {
    id: 'electric_ray_battery',
    title: 'Marbled Electric Ray — The 200-Volt Living Battery',
    shortTitle: 'Electric Ray',
    emoji: '⚡',
    depthLabel: '8–20 m sand',
    durationLabel: '~132 s',
    accentColor: '#ffd166',
    recommendedDiver: 'seal',
    location: {
      name: 'Aci Trezza & Cyclops Coast, Sicily',
      region: 'Mediterranean Sea, Euro-African Atlantic',
      lat: 37.5,
      lon: 15.2,
      targetZoom: 3.1,
      whyHere:
        'Sunlit Mediterranean volcanic basalt boulders border golden-ochre sand flats where Torpedo marmorata buries itself to ambush red mullet with 200-volt bioelectric shocks.',
    },
    chapters: [
      'Sand Cloak & 15 µV Sense',
      'The 500-Cell Series Battery',
      '200-Volt Ambush & Replay',
      'Swallow, Recharge & Vanish',
    ],
    chapterBoundariesSec: [32, 66, 100],
    scienceHook:
      'Buried invisibly under Sicilian sand, a Marbled Electric Ray senses a red mullet’s 15-microvolt heartbeat through snout pores, then fires 500 stacked electrocyte columns in series—delivering a 200-volt stun volley at 200 pulses per second!',
    featureFact: {
      emoji: '⚡',
      name: 'Marbled Electric Ray (Torpedo marmorata)',
      depthLabel: 'Sicilian Volcanic Sand Seabed • 12 m • 19°C',
      desc: 'Equipped with paired kidney-shaped electric organs made of ~500 hexagonal columns of 400–500 modified muscle cells (electrocytes) wired in series, this flat-bodied elasmobranch generates up to ~200 V discharges to immobilize fish in fractions of a second.',
      interaction:
        'Click the Paired Electric Organs, Ampullae of Lorenzini, 200 V Seawater Dipole, or Dorsal Spiracles—or toggle X-Ray (X) to inspect the stacked electrocyte batteries, synchronous electric lobe wiring, and insulated brain!',
    },
  },
  hammerhead_breath_hold: {
    id: 'hammerhead_breath_hold',
    title: 'Scalloped Hammerhead — The Breath-Holding Shark',
    shortTitle: 'Hammerhead',
    emoji: '🦈',
    depthLabel: '18–800 m',
    durationLabel: '~116 s',
    accentColor: '#38e8ff',
    recommendedDiver: 'seal',
    location: {
      name: 'Oahu Seamounts, Hawaii',
      region: 'Central Pacific Ocean',
      lat: 21.4,
      lon: -157.8,
      targetZoom: 3.1,
      whyHere:
        'Sunlit 26°C Oahu seamount crests plunge steeply into 4.8°C midnight waters, where scalloped hammerheads clamp their gills shut to hold warm blood inside like a thermos—then chill sharpest at 290 m on the way back up.',
    },
    chapters: [
      'Seamount School',
      'The Living Thermos',
      'Midnight Electro-Sweep',
      'Ascent Chill & Recharge',
    ],
    chapterBoundariesSec: [30, 59, 87],
    scienceHook:
      'To hunt squid at 800 m in 4.8°C abyssal water without freezing its blood, a scalloped hammerhead clamps its 5 gill slits shut—turning its body into a living thermos—then chills sharpest at 290 m on the way UP when low oxygen forces its gills back open!',
    featureFact: {
      emoji: '🦈',
      name: 'Scalloped Hammerhead (Sphyrna lewini)',
      depthLabel: 'Oahu Seamounts, Hawaii • 18 → 800 m • 26.0°C → 4.8°C',
      desc: 'Fish gills are giant heat-exchangers. By closing its 5 gill slits past 90 m and slowing its heart from 44 to 18 bpm, this ectothermic shark holds ~25°C core muscle warmth through an 800 m hunt, losing ~2.8°C only when gills reopen at ~290 m on ascent.',
      interaction:
        'Click the Hero Shark, Scalloped Cephalofoil, 5 Gill Slits, or Jewel Squid—or toggle X-Ray (X) and watch the synchronized Top-Down Dorsal Inset to see both gill banks seal and chill!',
    },
  },
  sailfish_invisible_sword: {
    id: 'sailfish_invisible_sword',
    title: 'Sailfish — The Invisible Sword',
    shortTitle: 'Sailfish',
    emoji: '🗡️',
    depthLabel: '0–5 m',
    durationLabel: '~134 s',
    accentColor: '#38e8ff',
    recommendedDiver: 'seal',
    location: {
      name: 'Off Isla Mujeres',
      region: 'Yucatán Channel, Mexican Caribbean',
      lat: 21.6,
      lon: -86.6,
      targetZoom: 3.2,
      whyHere:
        'Each winter, sardine schools gather 30–70 km off Cancún and Isla Mujeres, and groups of sailfish hunt them right at the surface. Scientists filmed the bill-hunting and turn-taking here.',
    },
    chapters: [
      'Raise the Sails',
      'The Invisible Sword',
      'Blink — Slash!',
      'Lefties & Righties',
    ],
    chapterBoundariesSec: [25, 60, 94],
    scienceHook:
      'Famous for a 110 km/h speed it never had, the sailfish’s real superpower is stealth and teamwork: its needle-thin bill slips inside a sardine school unnoticed, whips sideways at ~13 g, and a pack takes turns—lefties and righties—so every slash wounds prey for the next hunter.',
    featureFact: {
      emoji: '🗡️',
      name: 'Sailfish (Istiophorus platypterus)',
      depthLabel: 'Off Isla Mujeres, Mexican Caribbean • 0–5 m • ~26°C',
      desc: 'Adults reach ~2–2.7 m (the Yucatán pack ~1.8 m with bill), with a dorsal sail taller than their body is deep. Scientists still debate whether Atlantic and Pacific sailfish are one species or two—and estimate top swimming speed nearer ~30 km/h, not the 110 km/h fishing-reel myth.',
      interaction:
        'Click the Dorsal Sail, Serrated Bill, Hunting Pack, or Sardine Ball—or toggle X-Ray (X) to inspect the one-side-worn bill micro-teeth, sail erector muscles, and filling stomach!',
    },
  },  octopus_long_watch: {
    id: 'octopus_long_watch',
    title: 'Giant Pacific Octopus — The Hunter Who Stopped Eating',
    shortTitle: 'Octopus Mother',
    emoji: '🐙',
    depthLabel: 'Shallow rocky den',
    durationLabel: '~138 s',
    accentColor: '#e9805f',
    recommendedDiver: 'seal',
    location: {
      name: 'Puget Sound, Washington',
      region: 'Salish Sea, Northeast Pacific',
      lat: 47.6,
      lon: -122.5,
      targetZoom: 3.2,
      whyHere:
        'Divers in Puget Sound find giant Pacific octopus mothers guarding eggs in rocky dens, and have filmed the babies hatching.',
    },
    chapters: ['Master Forager', 'The Chandelier', 'The Long Watch', 'The Release'],
    chapterBoundariesSec: [33, 65, 103],
    scienceHook:
      'One of the biggest octopuses on Earth is a clever hunter that can drill right through a shell. But she has babies just once: she hangs tens of thousands of eggs in a rocky den, then never leaves and never eats, blowing fresh water over them for five to ten months until they hatch.',
    featureFact: {
      emoji: '🐙',
      name: 'Giant Pacific Octopus (Enteroctopus dofleini)',
      depthLabel: 'Puget Sound, Washington • Shallow rocky den • ~10°C',
      desc: 'One of the biggest octopuses on Earth, usually about as heavy as a big dog. It hunts crabs, clams and more, often at night, and lives only a few years. A mother has babies just once, and guards her eggs until they hatch.',
      interaction:
        'Click the Octopus Mother, her Optic Glands, the Egg Strings, or the Hatchlings—or toggle X-Ray (X) to watch her stomach empty while tiny eyes appear inside the eggs!',
    },
  },
  humboldt_squid_double_life: {
    id: 'humboldt_squid_double_life',
    title: 'Humboldt Squid — The Red Devil’s Double Life',
    shortTitle: 'Humboldt Squid',
    emoji: '🦑',
    depthLabel: '0–~400 m',
    durationLabel: '~133 s',
    accentColor: '#f87171',
    recommendedDiver: 'whale',
    location: {
      name: 'Off Santa Rosalía',
      region: 'Gulf of California, Mexico',
      lat: 27.3,
      lon: -112.2,
      targetZoom: 3.2,
      whyHere:
        'By day these squid hide in a deep low-oxygen layer here; by night they rise to hunt lanternfish near the surface.',
    },
    chapters: ['Basement', 'Rise', 'Flash & Strike', 'Dawn Dive'],
    chapterBoundariesSec: [32, 58, 94],
    scienceHook:
      'By day it hides where the ocean runs out of air; by night it lights itself up and hunts at the surface — the squid that lives two lives.',
    featureFact: {
      emoji: '🦑',
      name: 'Humboldt Squid (Dosidicus gigas)',
      depthLabel: 'Off Santa Rosalía, Gulf of California • 0–~400 m',
      desc: 'Big adults can grow over a metre long (body only, not counting arms) and weigh about as much as a 10-year-old child. Most live only about a year; the biggest may reach two. By day it mostly stays deeper than 250 metres, where there is very little oxygen, and rises toward the surface after sunset.',
      interaction:
        'Click the Humboldt Squid, Beak & Suckers, Lanternfish, or Sperm Whale—or toggle X-Ray (X) to inspect its 3 hearts, copper blood, giant nerve fibres, and glowing photophores!',
    },
  },
  larvacean_mucus_palace: {
    id: 'larvacean_mucus_palace',
    title: 'Giant Larvacean — The 1-Meter Mucus Palace',
    shortTitle: 'Giant Larvacean',
    emoji: '🫧',
    depthLabel: '~100 m → canyon floor',
    durationLabel: '~132 s',
    accentColor: '#38bdf8',
    recommendedDiver: 'whale',
    location: {
      name: 'Outer Monterey Bay (MBARI midwater site)',
      region: 'Eastern Pacific',
      lat: 36.75,
      lon: -122.03,
      targetZoom: 3.2,
      whyHere:
        'Their houses are too fragile to collect, so MBARI scientists study them here with lasers from underwater robots.',
    },
    chapters: ['Palace in the Blue', 'The Pump', 'Clog & Getaway', 'Sinking Carbon Elevator'],
    chapterBoundariesSec: [33, 68, 96],
    scienceHook:
      'A blue-tailed animal about the size of your finger builds a see-through house of mucus that can grow more than a metre across. It pumps water through it to catch tiny specks of food, wriggles out when it clogs and builds again — and the empty house sinks to feed the deep.',
    featureFact: {
      emoji: '🫧',
      name: 'Blue-Tailed Giant Larvacean (Bathochordaeus mcnutti)',
      depthLabel: 'Monterey Bay midwater • ~100 m • ~9°C',
      desc: 'About the size of your finger, and one of our closest relatives without a backbone: it keeps a stiff rod, like an early backbone, in its tail. Scientists only named this species in 2017, and it’s the one with the shimmering blue tail.',
      interaction:
        'Click the Giant Larvacean, its Mucus House, or the Sinker—or toggle X-Ray (X) to see its heart, its stomach filling with food specks, and the water flowing through the house!',
    },
  },
  coral_spawning: {
    id: 'coral_spawning',
    title: 'Great Barrier Reef Mass Coral Spawning — The Inverted Lunar Snowstorm',
    shortTitle: 'Coral Spawning',
    emoji: '🪸',
    depthLabel: '0–12 m Reef',
    durationLabel: '~122 s',
    accentColor: '#fb7185',
    recommendedDiver: 'whale',
    surfaceZoneName: 'Sunlit Reef Surface',
    location: {
      name: 'Orpheus Island, Great Barrier Reef',
      region: 'Coral Sea, Australia',
      lat: -18.6,
      lon: 146.5,
      targetZoom: 3.2,
      whyHere:
        'In the central Great Barrier Reef, late-spring full moons and warming water synchronize over a hundred coral species in an upward snowstorm of egg–sperm bundles.',
    },
    chapters: ['The Lunar Clock', 'The Setting', 'The Inverted Snowstorm', 'Surface Slick & New Reef'],
    chapterBoundariesSec: [28, 56, 90],
    scienceHook:
      'Following late-spring full moons, over 100 coral species on the Great Barrier Reef synchronize—cued by seasonal warming and blue-light sensors—to release millions of buoyant egg–sperm bundles that snow upward to the surface.',
    featureFact: {
      emoji: '🪸',
      name: 'Staghorn Coral (Acropora millepora)',
      depthLabel: 'Orpheus Island, Great Barrier Reef • 0–12 m • ~27°C',
      desc: 'Over a hundred coral species on the Great Barrier Reef spawn in synchronized bursts over a few nights following late-spring full moons, turning the dark reef into an upward snowstorm of glowing pink-and-gold bundles.',
      interaction:
        'Click the Coral Colony, Cryptochrome Sensor, Egg–Sperm Bundle, or Planula Larva—or toggle X-Ray (X) to see the aragonite cup, blue-light sensor ring, and buoyant lipid droplets!',
    },
  },
  dolphin_mud_ring: {
    id: 'dolphin_mud_ring',
    title: 'Bottlenose Dolphin — The Mud-Ring Net',
    shortTitle: 'Mud-Ring Dolphin',
    emoji: '🐬',
    depthLabel: '0.3–1.0 m Mud Bank',
    durationLabel: '~156 s',
    accentColor: '#38bdf8',
    recommendedDiver: 'whale',
    surfaceZoneName: 'Coastal Shallows',
    location: {
      name: 'Florida Bay, Everglades National Park',
      region: 'Florida, USA',
      lat: 25.0,
      lon: -80.7,
      targetZoom: 3.2,
      whyHere:
        'In Florida Bay’s knee-deep carbonate mud banks, coastal bottlenose dolphins whip circular silt curtains that drive startled mullet into the air—straight into waiting podmates’ jaws.',
    },
    chapters: ['The Chalky Shallows', 'Whip Up the Wall', 'Airborne Leap!', 'Share & Settle'],
    chapterBoundariesSec: [40, 80, 118],
    scienceHook:
      'In Florida Bay’s < 1 m carbonate mud flats, one ring-maker dolphin whips its tail to raise an ~8 m circular silt curtain, driving trapped mullet to leap into the air where some land right in reach of waiting podmates.',
    featureFact: {
      emoji: '🐬',
      name: 'Coastal Bottlenose Dolphin (Tursiops truncatus)',
      depthLabel: 'Florida Bay, Everglades • 0.3–1.0 m • ~26°C',
      desc: 'Florida Bay’s coastal bottlenose dolphins (~2.2–2.7 m long) use a rare cooperative tactic: one ring-maker stirs a circular curtain of powdery carbonate mud while podmates line the perimeter to catch leaping mullet.',
      interaction:
        'Click the Ring-Maker Dolphin, Catcher Podmate, Leaping Mullet, or Mud Curtain—or toggle X-Ray (X) to see the fatty melon, mandibular pan bone, and blowhole nasal plug!',
    },
  },
};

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

/**
 * UNESCO/Millero seawater freezing-point depression (°C) as a function of salinity (PSU).
 * At normal polar seawater (~34 PSU), Tf ≈ -1.87°C. In expelled winter sea-ice brine (~115 PSU), Tf < -6°C!
 */
export function computeFreezingPointDepressionC(salinityPsu: number): number {
  const s = Math.max(0, salinityPsu);
  return Number((-0.0575 * s + 1.710523e-3 * Math.pow(s, 1.5) - 2.154996e-4 * s * s).toFixed(2));
}

/**
 * Positive density surplus (kg/m³) of concentrated cold brine relative to 34 PSU ambient polar seawater,
 * driving downward convective plume acceleration.
 */
export function computeBrineDensityExcess(salinityPsu: number, tempC: number): number {
  const dS = Math.max(0, salinityPsu - 34);
  const dT = Math.max(0, -1.9 - tempC);
  return Number((0.78 * dS + 0.04 * dT).toFixed(2));
}

/**
 * High-pressure water boiling curve up to water's critical pressure (~218 atm, 374°C).
 * Above ~218 atm (such as 241 atm at 2,400 m), water enters the supercritical regime and never boils into steam!
 */
export function computeWaterBoilingPoint(pressureAtm: number): {
  boilingPointC: number;
  isSupercritical: boolean;
} {
  const p = Math.max(1, pressureAtm);
  if (p >= 218) {
    return { boilingPointC: 374, isSupercritical: true };
  }
  if (p <= 1) {
    return { boilingPointC: 100, isSupercritical: false };
  }
  const frac = Math.log(p) / Math.log(218);
  const boilingPointC = Math.round(100 + 274 * Math.pow(frac, 1.25));
  return { boilingPointC, isSupercritical: false };
}

/**
 * Models turbulent hydrothermal plume temperature (°C) and upward buoyancy speed (px/s)
 * from the 380°C chimney orifice out to the ~20°C Yeti Crab Goldilocks zone and +1.1°C abyss.
 */
export function computeVentThermalProfile(
  distFromOrificePx: number,
  heightAboveOrificePx: number
): { tempC: number; buoyancyVelPx: number } {
  const d = Math.max(0, distFromOrificePx);
  const h = Math.max(0, heightAboveOrificePx);
  const ambientC = 1.1;

  if (d <= 12 && h <= 22) {
    return { tempC: 380, buoyancyVelPx: 88 };
  }

  // Mixing cone cools exponentially upward & laterally via cold abyssal seawater entrainment
  const radSpread = 16 + h * 0.42;
  const latFactor = Math.exp(-(d * d) / (2 * radSpread * radSpread));
  const axialCool = Math.exp(-h / 46);
  const flankWarmth = Math.exp(-(Math.max(0, d - 18) * Math.max(0, d - 18)) / (2 * 44 * 44)) * (h < 80 ? 1 : 0.3);

  const orificeContribution = 378.9 * axialCool * latFactor;
  const mixingZoneWarmth = 24 * flankWarmth;
  const tempC = Number(Math.min(380, ambientC + orificeContribution + mixingZoneWarmth).toFixed(1));

  // Upward plume slows toward neutral buoyancy ~190 px above the chimney orifice
  const neutralDecay = Math.max(0.08, 1 - h / 215);
  const buoyancyVelPx = Number((85 * neutralDecay * Math.max(0.15, latFactor)).toFixed(1));

  return {
    tempC,
    buoyancyVelPx,
  };
}

/**
 * First-principles seawater / hypersaline brine density (kg/m³) from salinity (PSU),
 * temperature (°C), and hydrostatic depth (m).
 * Demonstrates "Salt Beats Heat": warm 12°C, 165 PSU brine (~1,137 kg/m³) is ~101 kg/m³
 * denser than cold 2.2°C, 35 PSU abyssal seawater (~1,036 kg/m³) at 1,800 m!
 */
export function computeBrineDensityKgM3(
  salinityPsu: number,
  tempC: number,
  depthM = 1800
): number {
  const s = Math.max(0, salinityPsu);
  const d = Math.max(0, depthM);
  const rhoBase = 1000.0;
  const halineTerm = 0.79 * s;
  const thermalTerm = -0.16 * (tempC - 4.0);
  const pressureTerm = 0.0045 * d;
  return Number((rhoBase + halineTerm + thermalTerm + pressureTerm).toFixed(1));
}

/**
 * Slow reduced-gravity internal wave elevation (px, positive downward) along the
 * brine–seawater halocline, smoothly tapering to 0 at the left/right rocky shores.
 */
export function computeHaloclineWaveOffsetPx(
  dxFromCenterPx: number,
  wavePhase: number,
  disturbance: number,
  poolHalfWidthPx: number
): number {
  const halfW = Math.max(40, poolHalfWidthPx);
  const norm = Math.abs(dxFromCenterPx) / halfW;
  if (norm >= 1) return 0;
  // Smooth shoreline taper (zero slope at shore bank)
  const envelope = Math.pow(Math.cos(norm * Math.PI * 0.5), 1.35);
  const amp = 2.8 + Math.max(0, Math.min(1.5, disturbance)) * 7.2;
  const primary = Math.sin(dxFromCenterPx * 0.022 - wavePhase);
  const secondary = 0.45 * Math.sin(dxFromCenterPx * 0.047 + wavePhase * 0.72 + 1.1);
  return Number((envelope * amp * (primary + secondary)).toFixed(2));
}

/**
 * Exponential Beer-Lambert attenuation of narrow-band 475 nm downwelling blue skylight
 * with depth (m), showing why <10⁻⁸ of surface light reaches the 700 m twilight boundary.
 */
export function computeBlueAttenuation(depthM: number): number {
  const d = Math.max(0, depthM);
  return Math.max(1e-12, Math.exp(-0.026 * d));
}

// ==================== EPISODE STATE FACTORIES & STEPPERS ====================

/** Initializes a fresh 4-chapter Antarctic Brinicle episode anchored at `anchorX` above `shelfDepth` (m). */
export function createBrinicleEpisodeState(anchorX: number, shelfDepth = 85): BrinicleState {
  return {
    kind: 'brinicle',
    elapsed: 0,
    duration: 82,
    chapter: 0,
    completed: false,
    anchorX,
    ceilingDepth: 3,
    shelfDepth,
    brineSalinityPsu: 34,
    brineTempC: -1.9,
    tipDepth: 3,
    chimneyRadiusPx: 8,
    touchedDown: false,
    webRadiusPx: 0,
    localTempC: -1.9,
    lastChapterAnnounced: -1,
  };
}

/** Advances the Antarctic Brinicle episode by `dt` seconds, updating brine salinity, chimney tip depth, and frost web. */
export function stepBrinicleEpisode(
  ep: BrinicleState,
  dt: number
): { chapterChanged: boolean; touchedDownNow: boolean; justCompleted: boolean } {
  if (ep.completed) {
    return { chapterChanged: false, touchedDownNow: false, justCompleted: false };
  }

  const prevChapter = ep.chapter;
  const prevTouched = ep.touchedDown;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const t = ep.elapsed;

  if (t < 18) {
    const f = t / 18;
    ep.chapter = 0;
    ep.brineSalinityPsu = Number((34 + f * 81).toFixed(1)); // 34 -> 115 PSU
    ep.brineTempC = Number((-1.9 - f * 4.3).toFixed(1)); // -1.9 -> -6.2°C
    ep.tipDepth = 3 + f * 13;
    ep.chimneyRadiusPx = 8 + f * 3;
    ep.localTempC = Number((-1.9 - f * 4.3).toFixed(1));
  } else if (t < 44) {
    const f = (t - 18) / 26;
    ep.chapter = 1;
    ep.brineSalinityPsu = 115;
    ep.brineTempC = -6.2;
    ep.tipDepth = 16 + f * (ep.shelfDepth - 16);
    ep.chimneyRadiusPx = 11 + f * 11;
    ep.localTempC = -6.2;
  } else if (t < 62) {
    const f = (t - 44) / 18;
    ep.chapter = 2;
    ep.brineSalinityPsu = 115;
    ep.brineTempC = -6.2;
    ep.tipDepth = ep.shelfDepth;
    ep.chimneyRadiusPx = 22 + Math.sin(f * Math.PI * 0.5) * 2;
    ep.touchedDown = true;
    ep.webRadiusPx = f * 265;
    ep.localTempC = -5.6;
  } else {
    const f = Math.min(1, (t - 62) / 20);
    ep.chapter = 3;
    ep.brineSalinityPsu = 115;
    ep.brineTempC = -6.2;
    ep.tipDepth = ep.shelfDepth;
    ep.chimneyRadiusPx = 24;
    ep.touchedDown = true;
    ep.webRadiusPx = 265 + f * 25;
    ep.localTempC = Number((-5.6 + f * 3.7).toFixed(1));
    if (ep.elapsed >= ep.duration) {
      ep.completed = true;
    }
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    touchedDownNow: !prevTouched && ep.touchedDown,
    justCompleted: ep.completed,
  };
}

/** Initializes a fresh 4-chapter Black Smokers & Yeti Crabs episode on the 2,400 m volcanic rift floor. */
export function createHydrothermalEpisodeState(
  anchorX: number,
  seafloorDepth = 2400
): HydrothermalState {
  return {
    kind: 'hydrothermal',
    elapsed: 0,
    duration: storyClockDuration('hydrothermal', 84),
    chapter: 0,
    completed: false,
    anchorX,
    seafloorDepth,
    chimneys: [
      { dx: -125, heightPx: 98, baseWidthPx: 44, tempC: 310, isPrimary: false },
      { dx: 0, heightPx: 148, baseWidthPx: 62, tempC: 380, isPrimary: true },
      { dx: 118, heightPx: 112, baseWidthPx: 48, tempC: 340, isPrimary: false },
    ],
    orificeTempC: 380,
    pressureAtm: Math.round(1 + seafloorDepth / 10),
    plumeHeightPx: 65,
    bacteriaIntensity: 0.25,
    localTempC: 1.1,
    lastChapterAnnounced: -1,
  };
}

/** Advances the Hydrothermal Vent episode by `dt` seconds, growing mineral plumes and Yeti Crab bacterial shimmer. */
export function stepHydrothermalEpisode(
  ep: HydrothermalState,
  dt: number
): { chapterChanged: boolean; justCompleted: boolean } {
  if (ep.completed) {
    return { chapterChanged: false, justCompleted: false };
  }

  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const t = getEpisodeStoryTime(ep);

  if (t < 16) {
    const f = t / 16;
    ep.chapter = 0;
    ep.plumeHeightPx = 65 + f * 85;
    ep.bacteriaIntensity = 0.25 + f * 0.2;
    ep.localTempC = Number((1.1 + f * 3.8).toFixed(1));
  } else if (t < 38) {
    const f = (t - 16) / 22;
    ep.chapter = 1;
    ep.plumeHeightPx = 150 + f * 65;
    ep.bacteriaIntensity = 0.45 + f * 0.25;
    // Highlights chimney throat peak before settling cleanly into Yeti Crab warm halo
    ep.localTempC = f < 0.65 ? Number((140 + f * 360).toFixed(0)) : 380;
  } else if (t < 64) {
    const f = (t - 38) / 26;
    ep.chapter = 2;
    ep.plumeHeightPx = 215;
    ep.bacteriaIntensity = 0.7 + f * 0.3;
    ep.localTempC = Number((22 - Math.sin(f * Math.PI) * 4.5).toFixed(1));
  } else {
    const f = Math.min(1, (t - 64) / 20);
    ep.chapter = 3;
    ep.plumeHeightPx = 215;
    ep.bacteriaIntensity = 1.0;
    ep.localTempC = Number((18 - f * 12).toFixed(1));
    if (ep.elapsed >= ep.duration) {
      ep.completed = true;
    }
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    justCompleted: ep.completed,
  };
}

/** Initializes a fresh 4-chapter Abyssal Whale Fall episode starting at the surface pod vigil (`6 m`) above `seafloorDepth` (m). */
export function createWhaleFallEpisodeState(
  anchorX: number,
  seafloorDepth = 2200
): WhaleFallState {
  return {
    kind: 'whalefall',
    elapsed: 0,
    duration: 96,
    chapter: 0,
    completed: false,
    anchorX,
    seafloorDepth,
    carcassDepth: 6,
    podSeparation: 0,
    breathSpoutProgress: 0,
    fleshAlpha: 1,
    skeletonAlpha: 0,
    osedaxBloom: 0,
    sulfideMatGlow: 0,
    scentPlumeStrength: 0,
    biomassRemainingPct: 100,
    timeLapseLabel: 'Day 1 • Surface Vigil',
    localTempC: -1.3,
    lastChapterAnnounced: -1,
  };
}

/**
 * Advances the 4-chapter (~96 s) Abyssal Whale Fall living time-lapse:
 * - Ch 0 (0..24s): Surface epimeletic pod vigil -> tender farewell -> serene descent to 2,200 m
 * - Ch 1 (24..48s): Weeks 1–6 Mobile Scavenger Stage (scent plume, sharks, hagfish, rattails, isopods)
 * - Ch 2 (48..72s): Months 2–12 Enrichment Opportunist Stage (clean skeleton + crimson Osedax plumes)
 * - Ch 3 (72..96s): Years 2–5+ Sulfophilic Reef Stage (hydrogen sulfide bacterial mats + abyssal reef)
 */
export function stepWhaleFallEpisode(
  ep: WhaleFallState,
  dt: number
): { chapterChanged: boolean; settledNow: boolean; justCompleted: boolean } {
  if (ep.completed) {
    return { chapterChanged: false, settledNow: false, justCompleted: false };
  }

  const prevChapter = ep.chapter;
  const wasSettled = ep.carcassDepth >= ep.seafloorDepth - 1;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const t = ep.elapsed;

  if (t < 24) {
    ep.chapter = 0;
    if (t < 11) {
      // Epimeletic pod care near the surface: propping up for a final misty breath
      const f = t / 11;
      ep.carcassDepth = 6 - Math.sin(f * Math.PI) * 3.2;
      ep.podSeparation = Math.max(0, (f - 0.65) / 0.35) * 0.25;
      ep.breathSpoutProgress = f > 0.22 && f < 0.72 ? Math.sin(((f - 0.22) / 0.5) * Math.PI) : 0;
      ep.timeLapseLabel = 'Day 1 • Surface Vigil';
      ep.localTempC = -1.3;
    } else {
      // Pod parts gently; elder whale glides peacefully down to the 2,200 m abyssal plain
      const f = (t - 11) / 13;
      const eased = f * f * (3 - 2 * f);
      ep.carcassDepth = 6 + eased * (ep.seafloorDepth - 6);
      ep.podSeparation = Math.min(1, 0.25 + f * 1.15);
      ep.breathSpoutProgress = 0;
      ep.timeLapseLabel = f < 0.85 ? 'Day 1 • Sinking to Abyss' : 'Day 1 • Abyssal Settlement';
      ep.localTempC = Number((-1.3 + eased * 2.4).toFixed(1));
    }
    ep.fleshAlpha = 1;
    ep.skeletonAlpha = 0;
    ep.osedaxBloom = 0;
    ep.sulfideMatGlow = 0;
    ep.scentPlumeStrength = t > 21 ? (t - 21) / 3 : 0;
    ep.biomassRemainingPct = 100;
  } else if (t < 48) {
    // Chapter 1: Mobile Scavenger Stage (Weeks 1–6)
    const f = (t - 24) / 24;
    ep.chapter = 1;
    ep.carcassDepth = ep.seafloorDepth;
    ep.podSeparation = 1;
    ep.breathSpoutProgress = 0;
    ep.fleshAlpha = Number((1 - f * 0.68).toFixed(3));
    ep.skeletonAlpha = Number((f * 0.78).toFixed(3));
    ep.osedaxBloom = 0;
    ep.sulfideMatGlow = 0;
    ep.scentPlumeStrength = Number((0.85 + Math.sin(f * Math.PI) * 0.15).toFixed(3));
    ep.biomassRemainingPct = Math.round(100 - f * 58);
    const week = Math.max(1, Math.min(6, Math.round(1 + f * 5)));
    ep.timeLapseLabel = `Week ${week} • Mobile Scavengers`;
    ep.localTempC = 1.1;
  } else if (t < 72) {
    // Chapter 2: Enrichment Opportunist Stage (Months 2–12)
    const f = (t - 48) / 24;
    ep.chapter = 2;
    ep.carcassDepth = ep.seafloorDepth;
    ep.podSeparation = 1;
    ep.fleshAlpha = Number(Math.max(0, 0.32 * (1 - f * 1.4)).toFixed(3));
    ep.skeletonAlpha = Number(Math.min(1, 0.78 + f * 0.22).toFixed(3));
    ep.osedaxBloom = Number(Math.min(1, f * 1.15).toFixed(3));
    ep.sulfideMatGlow = Number((Math.max(0, f - 0.55) / 0.45 * 0.25).toFixed(3));
    ep.scentPlumeStrength = Number((0.65 - f * 0.3).toFixed(3));
    ep.biomassRemainingPct = Math.round(42 - f * 16);
    const month = Math.max(2, Math.min(12, Math.round(2 + f * 10)));
    ep.timeLapseLabel = `Month ${month} • Osedax Bone-Eaters`;
    ep.localTempC = 1.1;
  } else {
    // Chapter 3: Sulfophilic Reef Stage (Years 2–5+)
    const f = Math.min(1, (t - 72) / 24);
    ep.chapter = 3;
    ep.carcassDepth = ep.seafloorDepth;
    ep.podSeparation = 1;
    ep.fleshAlpha = 0;
    ep.skeletonAlpha = 1;
    ep.osedaxBloom = Number((1 - f * 0.22).toFixed(3));
    ep.sulfideMatGlow = Number((0.25 + f * 0.75).toFixed(3));
    ep.scentPlumeStrength = Number((0.35 - f * 0.15).toFixed(3));
    ep.biomassRemainingPct = Math.round(26 - f * 8);
    const year = Math.max(2, Math.min(5, Math.round(2 + f * 3)));
    ep.timeLapseLabel = year >= 5 ? 'Year 5+ • Sulfophilic Reef' : `Year ${year} • Sulfophilic Reef`;
    ep.localTempC = 1.1;
    if (ep.elapsed >= ep.duration) {
      ep.completed = true;
    }
  }

  const settledNow = !wasSettled && ep.carcassDepth >= ep.seafloorDepth - 1;
  return {
    chapterChanged: ep.chapter !== prevChapter,
    settledNow,
    justCompleted: ep.completed,
  };
}

/**
 * Computes the isolume comfort-light depth (m) tracked by the Deep Scattering Layer (DSL)
 * as a function of polar equinox solar elevation angle (`+6°` dusk/dawn to `-14°` starlight midnight).
 * Follows a smooth logistic phototaxis response between `~38 m` (midnight) and `~580 m` (day/dusk).
 */
export function computeIsolumeDepth(solarElevationDeg: number): number {
  const minDepth = 38;
  const maxDepth = 580;
  // Inflection around -3.5° (civil/nautical polar twilight) where surface visual risk collapses
  const logistic = 1 / (1 + Math.exp(-(solarElevationDeg + 3.5) * 0.42));
  return Number((minDepth + (maxDepth - minDepth) * logistic).toFixed(1));
}

/**
 * Computes downward-facing ventral photophore counter-illumination intensity (0..1)
 * for migrating lanternfish and glass squids matching downwelling twilight/starlight.
 */
export function computeDvmCounterIllumination(
  depthMeters: number,
  solarElevationDeg: number
): number {
  const depthFactor = Math.exp(-Math.max(0, depthMeters - 30) / 165);
  // Under bright sunlight (> 4°), bioluminescence cannot match skylight; under twilight/starlight (-14°..+1°), it peaks!
  const skyMatch =
    solarElevationDeg <= 0
      ? 0.85 + 0.13 * Math.min(1, Math.abs(solarElevationDeg) / 12)
      : Math.max(0.15, 0.85 - solarElevationDeg * 0.12);
  return Number(Math.max(0.08, Math.min(0.98, depthFactor * skyMatch)).toFixed(2));
}

/** Initializes a fresh 4-chapter Great Diel Vertical Migration episode (`0–580 m`). */
export function createDvmEpisodeState(anchorX: number): DvmState {
  const initialSolar = 6.0;
  const initialIsolume = computeIsolumeDepth(initialSolar);
  return {
    kind: 'dvm',
    elapsed: 0,
    duration: 100,
    chapter: 0,
    completed: false,
    anchorX,
    solarElevationDeg: initialSolar,
    twilightFactor: 0.15,
    isolumeDepthM: initialIsolume,
    layerThicknessM: 86,
    counterIllumAlpha: computeDvmCounterIllumination(initialIsolume, initialSolar),
    sonarEchoStrength: 0,
    sonarEchoWaveX: anchorX,
    sonarEchoCooldown: 2.2,
    predatorSleepFactor: 0,
    timeOfDayLabel: 'Polar Dusk (20:30)',
    localTempC: 0.4,
    lastChapterAnnounced: -1,
  };
}

/**
 * Advances the Great Diel Vertical Migration episode by `dt` seconds across:
 * Ch 0 (`0–22 s` Polar Dusk), Ch 1 (`22–50 s` The Rising Wave),
 * Ch 2 (`50–78 s` Phantom Seafloor), and Ch 3 (`78–100 s` Pre-Dawn Retreat).
 */
export function stepDvmEpisode(
  ep: DvmState,
  dt: number
): { chapterChanged: boolean; sonarEchoTriggered: boolean; justCompleted: boolean } {
  if (ep.completed) {
    return { chapterChanged: false, sonarEchoTriggered: false, justCompleted: false };
  }

  const prevChapter = ep.chapter;
  const safeDt = Math.max(0, dt);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + safeDt);
  const t = ep.elapsed;
  let sonarEchoTriggered = false;

  // Decay active sonar backscatter ripple smoothly
  ep.sonarEchoStrength = Math.max(0, ep.sonarEchoStrength - safeDt * 0.48);

  if (t < 22) {
    const f = t / 22;
    ep.chapter = 0;
    ep.solarElevationDeg = Number((6.0 - f * 8.2).toFixed(2)); // +6° -> -2.2°
    ep.twilightFactor = Number((0.15 + f * 0.35).toFixed(2));
    ep.predatorSleepFactor = Number((Math.max(0, (f - 0.35) / 0.65) * 0.5).toFixed(2));
    ep.timeOfDayLabel = f < 0.5 ? 'Polar Dusk (20:30)' : 'Civil Twilight (21:15)';
  } else if (t < 50) {
    const f = (t - 22) / 28;
    ep.chapter = 1;
    ep.solarElevationDeg = Number((-2.2 - f * 10.6).toFixed(2)); // -2.2° -> -12.8°
    ep.twilightFactor = Number((0.5 + f * 0.46).toFixed(2));
    ep.predatorSleepFactor = Number((0.5 + f * 0.5).toFixed(2)); // 0.5 -> 1.0 (full ZZZ!)
    ep.timeOfDayLabel = f < 0.5 ? 'Rising Wave (22:10)' : 'Nautical Night (23:15)';
  } else if (t < 78) {
    const f = (t - 50) / 28;
    ep.chapter = 2;
    // Starlight midnight trough around -14°
    ep.solarElevationDeg = Number((-12.8 - Math.sin(f * Math.PI) * 1.4).toFixed(2));
    ep.twilightFactor = 0.98;
    ep.predatorSleepFactor = 1.0;
    ep.timeOfDayLabel = f < 0.5 ? 'Starlight Midnight (00:30)' : 'Phantom Seafloor (02:00)';

    ep.sonarEchoCooldown -= safeDt;
    if (ep.sonarEchoCooldown <= 0) {
      ep.sonarEchoCooldown = 5.4;
      ep.sonarEchoStrength = 1.0;
      ep.sonarEchoWaveX = ep.anchorX + Math.sin(t * 0.7) * 90;
      sonarEchoTriggered = true;
    }
  } else {
    const f = Math.min(1, (t - 78) / 22);
    ep.chapter = 3;
    ep.solarElevationDeg = Number((-12.8 + f * 18.0).toFixed(2)); // -12.8° -> +5.2°
    ep.twilightFactor = Number(Math.max(0.14, 0.98 - f * 0.84).toFixed(2));
    // Predators wake up early in Pre-Dawn Retreat, triggering the living wave's rapid plunge!
    ep.predatorSleepFactor = Number(Math.max(0, 1.0 - f * 2.2).toFixed(2));
    ep.timeOfDayLabel = f < 0.5 ? 'Pre-Dawn Glow (04:15)' : 'Polar Dawn (05:30)';
    if (ep.elapsed >= ep.duration) {
      ep.completed = true;
    }
  }

  ep.isolumeDepthM = computeIsolumeDepth(ep.solarElevationDeg);
  ep.layerThicknessM = Number((54 + (ep.isolumeDepthM / 580) * 34).toFixed(1));
  ep.counterIllumAlpha = computeDvmCounterIllumination(ep.isolumeDepthM, ep.solarElevationDeg);
  // Cold polar surface (-1.6°C) to slightly warmer Circumpolar Deep Water (+0.5°C) at 580 m
  ep.localTempC = Number((-1.6 + (ep.isolumeDepthM / 580) * 2.1).toFixed(1));

  return {
    chapterChanged: ep.chapter !== prevChapter,
    sonarEchoTriggered,
    justCompleted: ep.completed,
  };
}

/**
 * Computes expanding bubble radius under Boyle's Law (`P(d) = 1 + d / 10` atm)
 * as an exhaled bubble ascends from `releaseDepthM` to `currentDepthM`.
 */
export function computeBubbleExpansionRadius(
  initialRadius: number,
  releaseDepthM: number,
  currentDepthM: number
): number {
  const r0 = Math.max(0.1, initialRadius);
  const pRelease = 1 + Math.max(0, releaseDepthM) / 10;
  const pCurrent = 1 + Math.max(0, currentDepthM) / 10;
  return Number((r0 * Math.cbrt(pRelease / pCurrent)).toFixed(4));
}

/**
 * Keeps krill herded inside the tightening bubble-net curtain: any krill offset
 * beyond `curtainRadius * 0.9` is nudged inward toward the core by up to `maxStepPx`.
 */
export function applyBubbleNetHerding(
  offsetFromCenter: number,
  curtainRadius: number,
  maxStepPx: number
): number {
  const safeLimit = Math.max(8, curtainRadius * 0.9);
  const absOff = Math.abs(offsetFromCenter);
  if (absOff <= safeLimit) return offsetFromCenter;
  const excess = absOff - safeLimit;
  const nudge = Math.min(excess, Math.max(0.5, maxStepPx));
  return Math.sign(offsetFromCenter) * (absOff - nudge);
}

/** Initializes a fresh 4-chapter Humpback Bubble-Net Feeding episode (`0–60 m`). */
export function createBubbleNetEpisodeState(anchorX: number): BubbleNetState {
  return {
    kind: 'bubble_net',
    elapsed: 0,
    duration: storyClockDuration('bubble_net', 90),
    storyTimeSec: 0,
    chapter: 0,
    completed: false,
    anchorX,
    baitballDepthM: 18,
    baitballRadiusPx: 120,
    spiralAngleRad: 0,
    leadWhaleDepthM: 8,
    spiralRadiusPx: 145,
    flankerDepthM: 42,
    curtainStrength: 0,
    trumpetPulse: 0,
    trumpetCooldown: 0.4,
    lungeProgress: 0,
    throatExpansion: 0,
    jawGape: 0,
    tonguePress: 0,
    krillInPouch: 0,
    baleenFilterPhase: 0,
    boyleExpansionFactor: 6,
    phaseLabel: 'Spiral Approach • 8 m',
    localTempC: -1.1,
    lastChapterAnnounced: 0,
  };
}

/**
 * Advances the 4-chapter (~90 s) Humpback Bubble-Net Feeding episode:
 * - Ch 0 (0–22s): Spiral Dive — 3 whales circle and dive around scattered krill (`8 -> 52 m`).
 * - Ch 1 (22–50s): Bubble Curtain — lead whale blows rising Boyle's-Law spiral net (`52 -> 34 m`).
 * - Ch 2 (50–74s): Vertical Lunge — 120 dB trumpet, flankers guard floor, hero 80° scoop surge + clamp.
 * - Ch 3 (74–90s): Baleen Filter — full submersion (`~20 m`) & pressurized water filtration with krill trapped inside.
 */
export function stepBubbleNetEpisode(
  ep: BubbleNetState,
  dt: number
): {
  chapterChanged: boolean;
  trumpetTriggered: boolean;
  breachedNow: boolean;
  justCompleted: boolean;
} {
  if (ep.completed) {
    return {
      chapterChanged: false,
      trumpetTriggered: false,
      breachedNow: false,
      justCompleted: false,
    };
  }
  const prevChapter = ep.chapter;
  const prevLeadDepth = ep.leadWhaleDepthM;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  // Beats below are on the storyboard clock (Ch 4 stretched to fit its narration; see EPISODE_STORY_CLOCKS)
  const t = getEpisodeStoryTime(ep);
  ep.storyTimeSec = t;
  let trumpetTriggered = false;

  if (t < 22) {
    ep.chapter = 0;
    const p = t / 22;
    ep.spiralAngleRad = p * Math.PI * 3.4;
    ep.leadWhaleDepthM = 8 + p * 44;
    ep.spiralRadiusPx = 145 - p * 35;
    ep.baitballDepthM = 18 - p * 2;
    ep.baitballRadiusPx = 120 - p * 24;
    ep.flankerDepthM = 40 + Math.sin(t * 0.8) * 3;
    ep.curtainStrength = p * 0.2;
    ep.lungeProgress = 0;
    ep.throatExpansion = 0;
    ep.jawGape = 0;
    ep.tonguePress = 0;
    ep.krillInPouch = 0;
    ep.baleenFilterPhase = 0;
    ep.trumpetPulse = 0;
    ep.boyleExpansionFactor = Number((1 + ep.leadWhaleDepthM / 10).toFixed(1));
    ep.phaseLabel = `Spiral Dive • ${Math.round(ep.leadWhaleDepthM)} m`;
  } else if (t < 50) {
    ep.chapter = 1;
    const p = (t - 22) / 28;
    ep.spiralAngleRad = Math.PI * 3.4 + p * Math.PI * 5.2;
    ep.leadWhaleDepthM = 52 - p * 18;
    ep.spiralRadiusPx = 110 - p * 48;
    ep.baitballDepthM = 16 - p * 5;
    ep.baitballRadiusPx = 96 - p * 48;
    ep.flankerDepthM = 44 - p * 4;
    ep.curtainStrength = Math.min(1, 0.25 + p * 1.15);
    ep.lungeProgress = 0;
    ep.throatExpansion = 0;
    ep.jawGape = 0;
    ep.tonguePress = 0;
    ep.krillInPouch = 0;
    ep.baleenFilterPhase = 0;
    ep.trumpetPulse = Math.max(0, ep.trumpetPulse - dt * 1.2);
    ep.boyleExpansionFactor = Number((1 + 52 / 10).toFixed(1));
    ep.phaseLabel = `Boyle Net • ${ep.boyleExpansionFactor.toFixed(1)}× Vol Gain`;
  } else if (t < 74) {
    ep.chapter = 2;
    const p = (t - 50) / 24;
    if (prevChapter < 2) {
      ep.trumpetCooldown = 0.05;
    }
    ep.trumpetCooldown -= Math.max(0, dt);
    if (p < 0.55 && ep.trumpetCooldown <= 0) {
      ep.trumpetCooldown = 6.2;
      ep.trumpetPulse = 1.0;
      trumpetTriggered = true;
    } else {
      ep.trumpetPulse = Math.max(0, ep.trumpetPulse - dt * 0.7);
    }

    // Pod mates remain down at the base of the bubble cylinder guarding the net floor
    ep.flankerDepthM = 43 + Math.sin(t * 1.1) * 2.5;

    if (p < 0.22) {
      const stageP = p / 0.22;
      ep.leadWhaleDepthM = 34 + stageP * 4;
      ep.baitballDepthM = 11 - stageP * 2;
      ep.baitballRadiusPx = 48 - stageP * 14;
      ep.lungeProgress = 0;
      ep.jawGape = stageP * 0.22;
      ep.throatExpansion = stageP * 0.08;
      ep.tonguePress = 0;
      ep.krillInPouch = 0;
      ep.phaseLabel = '120 dB Trumpet • Krill Pinned';
    } else if (p < 0.88) {
      const lungeP = (p - 0.22) / 0.66;
      const easeOut = 1 - Math.pow(1 - lungeP, 2.0);
      const startD = 38;
      const peakD = -4.5;
      ep.leadWhaleDepthM = startD + (peakD - startD) * easeOut;
      ep.baitballDepthM = Math.max(2, 9 - easeOut * 7);
      ep.baitballRadiusPx = Math.max(12, 34 * (1 - lungeP * 0.65));
      ep.lungeProgress = lungeP;
      ep.jawGape =
        lungeP < 0.45
          ? 0.22 + (lungeP / 0.45) * 0.78
          : lungeP < 0.84
            ? 1.0
            : 1.0 - ((lungeP - 0.84) / 0.16) * 0.45;
      ep.throatExpansion = Math.min(1, 0.08 + Math.pow(lungeP, 1.15) * 0.96);
      ep.krillInPouch = Math.min(1, Math.max(0, (lungeP - 0.18) / 0.62));
      ep.tonguePress = 0;
      ep.phaseLabel =
        ep.leadWhaleDepthM <= 0
          ? 'Surface Breach • 15k Gal Engulfed'
          : '80° Scoop Lunge • Engulfing Krill';
    } else {
      const clampP = (p - 0.88) / 0.12;
      ep.leadWhaleDepthM = -4.5 + clampP * 3.0;
      ep.baitballDepthM = 2;
      ep.baitballRadiusPx = 12;
      ep.lungeProgress = 1.0;
      ep.jawGape = Math.max(0, 0.55 * (1 - clampP));
      ep.throatExpansion = 1.0;
      ep.krillInPouch = 1.0;
      ep.tonguePress = 0;
      ep.phaseLabel = 'Jaws Clamped • 15,000 Gal Locked';
    }
    ep.curtainStrength = Math.max(0.25, 1 - p * 0.65);
    ep.spiralRadiusPx = 62 - p * 12;
    ep.baleenFilterPhase = 0;
  } else {
    ep.chapter = 3;
    const p = (t - 74) / 16;
    ep.flankerDepthM = 43 - p * 8;
    ep.baitballDepthM = 2 + p * 6;
    ep.baitballRadiusPx = 12;
    ep.curtainStrength = Math.max(0, 0.35 * (1 - p * 1.4));
    ep.trumpetPulse = Math.max(0, ep.trumpetPulse - dt * 1.5);
    ep.jawGape = 0;

    if (p < 0.28) {
      // Submerge fully beneath surface waves before squeezing water out
      const subP = p / 0.28;
      const ease = subP * subP * (3 - 2 * subP);
      ep.leadWhaleDepthM = -1.5 + ease * 21.0; // -1.5 m -> 19.5 m
      ep.lungeProgress = 1 - ease;
      ep.throatExpansion = 1.0 - subP * 0.04;
      ep.tonguePress = subP * 0.12;
      ep.baleenFilterPhase = subP * 0.12;
      ep.krillInPouch = 1.0;
      ep.phaseLabel = 'Fully Submerged • Pouch Full';
    } else if (p < 0.88) {
      // Pressurized underwater filtration: water forced out while krill pack onto inner baleen
      const fP = (p - 0.28) / 0.6;
      ep.leadWhaleDepthM = 19.5 + Math.sin(fP * Math.PI) * 1.5;
      ep.lungeProgress = 0;
      ep.tonguePress = 0.12 + fP * 0.88;
      ep.throatExpansion = Math.max(0.08, 0.96 - fP * 0.88);
      ep.baleenFilterPhase = 0.12 + fP * 0.82;
      ep.krillInPouch = 1.0 - fP * 0.12;
      ep.phaseLabel = 'Keratin Baleen • Filtering Water';
    } else {
      const swP = (p - 0.88) / 0.12;
      ep.leadWhaleDepthM = 19.5 + swP * 2.5;
      ep.lungeProgress = 0;
      ep.tonguePress = 1.0 - swP * 0.4;
      ep.throatExpansion = Math.max(0.05, 0.08 - swP * 0.03);
      ep.baleenFilterPhase = Math.min(1, 0.94 + swP * 0.06);
      ep.krillInPouch = Math.max(0.15, 0.88 - swP * 0.73);
      ep.phaseLabel = 'Krill Trapped & Swallowed';
    }
  }

  if (ep.elapsed >= ep.duration) {
    ep.completed = true;
  }
  const breachedNow = prevLeadDepth > 0 && ep.leadWhaleDepthM <= 0;
  return {
    chapterChanged: ep.chapter !== prevChapter,
    trumpetTriggered,
    breachedNow,
    justCompleted: ep.completed,
  };
}

// ==================== EPISODE 6: ANTARCTIC ORCA WAVE-WASHING (AERIAL) ====================

export const AERIAL_TILT_Y_SCALE = 0.86;
export const AERIAL_Z_LIFT_PX_PER_M = 4.2;

/**
 * Projects horizontal aerial coordinates `(surfaceX, surfaceY)` relative to `anchorX` and vertical
 * elevation `zMeters` (+ above water, - below water) into ~75°-tilted screen coordinates.
 * Uses `viewportHeight * 0.44` as centerY so it aligns 1-to-1 with `depthToScreenY(..., cameraDepth=0)`.
 */
export function projectAerialToScreen(
  surfaceX: number,
  surfaceY: number,
  zMeters: number,
  anchorX: number,
  cameraX: number,
  viewportHeight: number
): { x: number; y: number } {
  return {
    x: anchorX + surfaceX - cameraX,
    y: viewportHeight * 0.44 + surfaceY * AERIAL_TILT_Y_SCALE - zMeters * AERIAL_Z_LIFT_PX_PER_M,
  };
}

/**
 * Deterministic Ch 1 camera blend for `orca_wave_wash`:
 * `0` (~75° aerial) → smooth ramp (`1.8–3.4 s`) → `1` (eye-level side-view spy-hop, `3.4–11.4 s`)
 * → smooth ramp (`11.4–13.4 s`) → `0` (aerial for Ch 2–4).
 */
export function computeOrcaSpyCamMix(storyT: number): number {
  if (storyT < 1.8) return 0;
  if (storyT < 3.4) return smoothstep01((storyT - 1.8) / 1.6);
  if (storyT < 11.4) return 1;
  if (storyT < 13.4) return 1 - smoothstep01((storyT - 11.4) / 2.0);
  return 0;
}

export interface OrcaSpyhopSideLayout {
  readonly surfaceY: number;
  readonly floeLeft: number;
  readonly floeRight: number;
  readonly freeboardH: number;
  readonly keelH: number;
  readonly spyBell: number;
  readonly leadX: number;
  readonly leadY: number;
  readonly leadLength: number;
  readonly sealX: number;
  readonly sealY: number;
  readonly sealScale: number;
  readonly leadAnchor: { readonly x: number; readonly y: number };
  readonly sealAnchor: { readonly x: number; readonly y: number };
  readonly apronAnchor: { readonly x: number; readonly y: number };
  readonly floeRect: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly companions: ReadonlyArray<{
    readonly x: number;
    readonly y: number;
    readonly length: number;
    readonly alpha: number;
  }>;
}

const ORCA_SPYHOP_COMPANION_SLOTS: readonly {
  readonly rx: number;
  readonly ry: number;
  readonly scale: number;
  readonly alpha: number;
}[] = [
  { rx: 0.14, ry: 0.62, scale: 0.62, alpha: 0.48 },
  { rx: 0.26, ry: 0.72, scale: 0.52, alpha: 0.38 },
  { rx: 0.36, ry: 0.58, scale: 0.68, alpha: 0.56 },
];

/**
 * Shared pure screen-space layout for the Ch 1 eye-level side-view spy-hop cutaway.
 * Used identically by `cetaceanPack.ts` rendering, `resolveEpisodeFeatureWorldPos` spotlights,
 * and `OceanRenderer` hit-testing.
 */
export function computeOrcaSpyhopSideLayout(
  ep: OrcaWaveWashState,
  viewportWidth: number,
  viewportHeight: number
): OrcaSpyhopSideLayout {
  const surfaceY = viewportHeight * 0.44;
  const floeLeft = viewportWidth * 0.54;
  const floeRight = viewportWidth * 0.94;
  const freeboardH = 24;
  const keelH = Math.min(240, Math.max(96, viewportHeight - surfaceY - (viewportWidth < 700 ? 345 : 190)));
  const spyBell = Math.max(0, Math.min(1, ep.pod[0]?.spyHop ?? 0));
  const leadX = floeLeft - Math.min(viewportWidth * 0.08, 58);
  const submergedY = surfaceY + 58;
  const peakY = surfaceY - freeboardH - 4;
  const leadY = submergedY + (peakY - submergedY) * spyBell;
  const leadLength = Math.min(viewportWidth * 0.34, 230);
  const sealX = floeLeft + (floeRight - floeLeft) * 0.46;
  const sealY = surfaceY - freeboardH - 4;
  const sealScale = Math.min(viewportWidth * 0.12, 84);
  const companionBase = Math.min(viewportWidth * 0.18, 125);

  return {
    surfaceY,
    floeLeft,
    floeRight,
    freeboardH,
    keelH,
    spyBell,
    leadX,
    leadY,
    leadLength,
    sealX,
    sealY,
    sealScale,
    leadAnchor: { x: leadX + 10, y: leadY - leadLength * 0.22 },
    sealAnchor: { x: sealX, y: sealY - 6 },
    apronAnchor: { x: (floeLeft + floeRight) * 0.5, y: surfaceY + keelH * 0.52 },
    floeRect: {
      x: floeLeft,
      y: surfaceY - freeboardH,
      w: floeRight - floeLeft,
      h: freeboardH + keelH,
    },
    companions: ORCA_SPYHOP_COMPANION_SLOTS.map((slot) => ({
      x: viewportWidth * slot.rx,
      y: viewportHeight * slot.ry,
      length: companionBase * slot.scale,
      alpha: slot.alpha,
    })),
  };
}

/**
 * Pure constructive-wave superposition model for a pod of `podCount` orcas swimming abreast.
 * As `syncFactor -> 1` and `speedNorm -> 1`, individual Kelvin bow wakes merge in phase
 * (`podCount^0.85` amplification) into a single coherent ~1.8–2.4 m wash crest.
 */
export function computeConstructiveWaveHeight(
  syncFactor: number,
  podCount: number,
  speedNorm: number
): number {
  const n = Math.max(1, podCount);
  const sync = Math.max(0, Math.min(1, syncFactor));
  const spd = Math.max(0, Math.min(1.2, speedNorm));
  const incoherentGain = Math.sqrt(n);
  const coherentGain = Math.pow(n, 0.85);
  const combinedGain = incoherentGain + (coherentGain - incoherentGain) * sync;
  const baseBowWakeM = 0.72 * Math.pow(spd, 1.25);
  return Number(Math.min(2.5, Math.max(0, baseBowWakeM * combinedGain)).toFixed(2));
}

/**
 * Pure flexural floe tilt, overwash foam, and fracture-threshold model when a wave crest
 * sweeps across a drifting pack-ice floe of remaining percentage `floeRemainingPct`.
 */
export function computeFloeTiltAndFracture(
  waveCrestX: number,
  floeX: number,
  floeHalfW: number,
  waveAmpM: number,
  floeRemainingPct: number
): { tiltDeg: number; overwash: number; shouldFracture: boolean } {
  const safeHalfW = Math.max(20, floeHalfW);
  const leftEdge = floeX - safeHalfW;
  const rightEdge = floeX + safeHalfW;
  if (waveCrestX < leftEdge - 36 || waveCrestX > rightEdge + 54 || waveAmpM <= 0.2) {
    return { tiltDeg: 0, overwash: 0, shouldFracture: false };
  }

  const spanProgress = Math.max(0, Math.min(1.15, (waveCrestX - leftEdge) / (safeHalfW * 2)));
  const crestProximity = Math.sin(Math.min(1, spanProgress) * Math.PI);
  const sizeFactor = 1 + (100 - Math.max(25, Math.min(100, floeRemainingPct))) / 90;
  const tiltDeg = Number(
    Math.min(27, Math.max(0, waveAmpM * 6.8 * crestProximity * sizeFactor)).toFixed(1)
  );
  const overwash = Number(
    Math.min(1, Math.max(0, spanProgress * 0.88 * Math.min(1.15, waveAmpM / 1.7))).toFixed(2)
  );
  const stressIndex = waveAmpM * (0.75 + 0.35 * crestProximity);
  const shouldFracture = spanProgress >= 0.24 && spanProgress <= 0.78 && stressIndex >= 1.45;
  return { tiltDeg, overwash, shouldFracture };
}

/**
 * Generates a deterministic, organic non-rectangular polygon contour around `(0, 0)`
 * scaled to `(rx, ry)` for drifting pack-ice floes and calved ice shards.
 */
export function generateOrganicIcePolygon(
  rx: number,
  ry: number,
  seed: number,
  vertices = 14
): ReadonlyArray<{ x: number; y: number }> {
  const n = Math.max(6, Math.floor(vertices));
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < n; i++) {
    const theta = (i / n) * Math.PI * 2;
    const rawHash = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    const jitter = rawHash - Math.floor(rawHash);
    const harmonic =
      Math.sin(theta * 2 + seed * 0.13) * 0.08 +
      Math.cos(theta * 3 - seed * 0.07) * 0.06;
    const rScale = Math.max(0.76, Math.min(1.15, 0.96 + harmonic + (jitter - 0.5) * 0.18));
    pts.push({
      x: Number((Math.cos(theta) * rx * rScale).toFixed(2)),
      y: Number((Math.sin(theta) * ry * rScale).toFixed(2)),
    });
  }
  return pts;
}

/**
 * Builds 15 jagged glacial coastline vertices spanning `y = -20..viewportHeight + 20`
 * around `baseX`, leaving a gentle snowy cove near the aerial center (`0.44 * H`) for haul-out.
 */
export function buildJaggedCoastlinePoints(
  baseX: number,
  viewportHeight: number,
  seed: number
): ReadonlyArray<{ x: number; y: number }> {
  const count = 15;
  const minY = -20;
  const maxY = viewportHeight + 20;
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < count; i++) {
    const frac = i / (count - 1);
    const y = Number((minY + frac * (maxY - minY)).toFixed(1));
    const rawHash = Math.sin(seed * 19.31 + i * 91.7) * 43758.5453;
    const h = rawHash - Math.floor(rawHash);
    const inLandingCove = Math.abs(frac - 0.44) < 0.12;
    const offset = inLandingCove
      ? 6 + h * 12
      : (h - 0.48) * 42 + Math.sin(i * 1.9 + seed * 0.11) * 7;
    pts.push({
      x: Number((baseX + Math.max(-22, Math.min(26, offset))).toFixed(1)),
      y,
    });
  }
  return pts;
}

/** Initializes a fresh 4-chapter aerial Antarctic Orca Wave-Washing episode (`0–40 m`, ~112 s). */
export function createOrcaWaveWashEpisodeState(
  anchorX: number,
  rng: () => number = Math.random,
  viewportWidth = 1280
): OrcaWaveWashState {
  const totalPasses: 2 | 3 = rng() < 0.5 ? 2 : 3;
  const outcome: WaveWashOutcome = rng() < 0.5 ? 'escape' : 'capture';
  const floeSeed = Math.floor(rng() * 100_000);
  const fastIceEdgeX = Math.max(290, Math.round(viewportWidth * 0.85 - anchorX));
  const pod: OrcaAgentState[] = [
    { id: 0, x: -126, y: -16, z: -2.6, headingRad: 0.12, speedNorm: 0.35, flukePhase: 0.0, spyHop: 0, underIce: false },
    { id: 1, x: -235, y: -96, z: -3.8, headingRad: 0.18, speedNorm: 0.32, flukePhase: 1.2, spyHop: 0, underIce: false },
    { id: 2, x: -258, y: 34, z: -4.2, headingRad: -0.1, speedNorm: 0.3, flukePhase: 2.4, spyHop: 0, underIce: false },
    { id: 3, x: -238, y: 112, z: -3.5, headingRad: -0.22, speedNorm: 0.34, flukePhase: 3.6, spyHop: 0, underIce: false },
  ];

  return {
    kind: 'orca_wave_wash',
    elapsed: 0,
    duration: storyClockDuration('orca_wave_wash', 112),
    storyTimeSec: 0,
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    localTempC: -1.8,
    totalPasses,
    outcome,
    currentPass: 0,
    pod,
    syncFactor: 0,
    callPulse: 0,
    callCooldown: 1.5,
    waveActive: false,
    waveCrestX: -280,
    waveAmplitudeM: 0,
    waveEnergy: 0,
    overwashProgress: 0,
    floeX: 46,
    floeY: 0,
    floeHalfW: 146,
    floeHalfH: 104,
    floeRemainingPct: 100,
    floeTiltDeg: 0,
    floeSeed,
    fractureCount: 0,
    fractureGlow: 0,
    calvedSlabs: [],
    fastIceEdgeX,
    sealX: 54,
    sealY: -4,
    sealZ: 0.9,
    sealHeadingRad: -0.25,
    sealState: 'resting',
    captureProgress: 0,
    bloodPlumeRadius: 0,
    captureX: 0,
    captureY: 0,
    bubbleTurbulence: 0,
    bubbleRings: [],
    phaseLabel: 'Pack-Ice Scout • Spy-Hop',
  };
}

const ABREAST_LANE_Y: readonly [number, number, number, number] = [-124, -41, 41, 124];

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function stepHeadingToward(currentRad: number, targetRad: number, dt: number, rate = 7.0): number {
  const diff = ((targetRad - currentRad + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return currentRad + diff * Math.min(1, dt * rate);
}

/** Shared pass stepper for synchronized formation surge, sub-ice dive, east emergence, and ~10 s swim-around loop. */
function updateWaveWashPass(
  ep: OrcaWaveWashState,
  passNumber: number,
  isFinalPass: boolean,
  u: number,
  dt: number,
  out: { waveCrestHit: boolean; fracturedNow: boolean; sealWashedOff: boolean }
): void {
  ep.currentPass = passNumber;
  const floeLeft = ep.floeX - ep.floeHalfW;
  const surgeStartX = -325;
  const diveStartX = floeLeft - 66;
  const passExitX = 46 + (passNumber === 1 ? 196 : passNumber === 2 ? 162 : 136);

  if (u < 0.1) {
    const r = smoothstep01(u / 0.1);
    ep.syncFactor = Number((0.28 + r * 0.72).toFixed(2));
    ep.waveActive = false;
    ep.waveAmplitudeM = Math.max(0, ep.waveAmplitudeM - dt * 1.4);
    ep.waveEnergy = Math.max(0, ep.waveEnergy - dt * 1.2);
    ep.overwashProgress = Math.max(0, ep.overwashProgress - dt * 0.9);
    ep.floeTiltDeg = Math.max(0, ep.floeTiltDeg - dt * 18);

    for (let i = 0; i < ep.pod.length; i++) {
      const orca = ep.pod[i]!;
      const laneY = ABREAST_LANE_Y[i]!;
      orca.x += (surgeStartX - orca.x) * Math.min(1, dt * 6 + r * 0.4);
      orca.y += (laneY - orca.y) * Math.min(1, dt * 6 + r * 0.4);
      orca.z += (-1.0 - orca.z) * Math.min(1, dt * 5 + r * 0.4);
      orca.headingRad = stepHeadingToward(orca.headingRad, 0, dt, 9.0);
      orca.speedNorm = 0.45 + r * 0.2;
      orca.spyHop = 0;
      orca.underIce = false;
    }
    ep.sealState = ep.fractureCount > 0 ? 'bracing' : 'resting';
    ep.phaseLabel = `Pass ${passNumber}/${ep.totalPasses} • Abreast Align`;
    return;
  }

  if (u < 0.36) {
    const s = (u - 0.1) / 0.26;
    const ease = s * s * (1.6 - 0.6 * s);
    const lineX = surgeStartX + (diveStartX - surgeStartX) * ease;
    ep.syncFactor = 1.0;
    const speedNorm = 0.64 + s * 0.36 + (isFinalPass ? 0.08 : 0);

    for (let i = 0; i < ep.pod.length; i++) {
      const orca = ep.pod[i]!;
      orca.x = lineX;
      orca.y = ABREAST_LANE_Y[i]!;
      orca.z = -0.95;
      orca.headingRad = 0;
      orca.speedNorm = speedNorm;
      orca.spyHop = 0;
      orca.underIce = false;
    }

    const prevWaveX = ep.waveCrestX;
    ep.waveActive = true;
    ep.waveCrestX = lineX + 54 + s * 8;
    if (prevWaveX < floeLeft - 6 && ep.waveCrestX >= floeLeft - 6) {
      out.waveCrestHit = true;
    }
    ep.waveAmplitudeM = computeConstructiveWaveHeight(ep.syncFactor, 4, speedNorm);
    ep.waveEnergy = Number(Math.min(1, 0.35 + s * 0.65).toFixed(2));
    ep.overwashProgress = 0;
    ep.floeTiltDeg = 0;
    ep.sealState = 'bracing';
    ep.phaseLabel = `Pass ${passNumber}/${ep.totalPasses} • ${ep.waveAmplitudeM.toFixed(1)} m Crest`;
    return;
  }

  if (u < 0.58) {
    // Sub-ice dive underneath floe -> emerge cleanly on the far east side!
    const d = (u - 0.36) / 0.22;
    const prevWaveX = ep.waveCrestX;
    ep.waveActive = true;
    ep.waveCrestX = diveStartX + 62 + d * (ep.floeHalfW * 2 + 120);
    if (prevWaveX < floeLeft - 6 && ep.waveCrestX >= floeLeft - 6) {
      out.waveCrestHit = true;
    }

    const diveCurve = Math.sin(d * Math.PI);
    for (let i = 0; i < ep.pod.length; i++) {
      const orca = ep.pod[i]!;
      const sideSign = i < 2 ? -1 : 1;
      orca.x = diveStartX + d * (passExitX - diveStartX);
      orca.y = ABREAST_LANE_Y[i]! + (d > 0.72 ? ((d - 0.72) / 0.28) * sideSign * 22 : 0);
      orca.z = -1.0 - diveCurve * 8.2;
      const bankTarget = d > 0.72 && !isFinalPass ? sideSign * -0.45 : 0;
      orca.headingRad = stepHeadingToward(orca.headingRad, bankTarget, dt, 7.0);
      orca.speedNorm = 0.92 - d * 0.22;
      orca.spyHop = 0;
      orca.underIce =
        orca.z < -2.2 &&
        orca.x >= ep.floeX - ep.floeHalfW - 14 &&
        orca.x <= ep.floeX + ep.floeHalfW + 14 &&
        Math.abs(orca.y - ep.floeY) <= ep.floeHalfH + 16;
    }

    const waveEval = computeFloeTiltAndFracture(
      ep.waveCrestX,
      ep.floeX,
      ep.floeHalfW,
      ep.waveAmplitudeM,
      ep.floeRemainingPct
    );
    ep.floeTiltDeg = waveEval.tiltDeg;
    ep.overwashProgress = isFinalPass
      ? Math.max(ep.overwashProgress, waveEval.overwash)
      : Number((waveEval.overwash * 0.72).toFixed(2));
    ep.waveEnergy = Number(Math.max(0.1, 1 - d * 0.78).toFixed(2));

    // Trigger one progressive ice fracture per pass once the crest reaches the floe stress zone
    if (ep.fractureCount < passNumber && (waveEval.shouldFracture || d >= 0.34)) {
      ep.fractureCount = passNumber;
      ep.fractureGlow = 1.0;
      out.fracturedNow = true;

      const side = passNumber % 2 === 1 ? -1 : 1;
      const chunkW = isFinalPass ? 30 : 34;
      const chunkH = Math.max(32, ep.floeHalfH * 0.44);
      ep.calvedSlabs.push({
        id: passNumber,
        x: ep.floeX - ep.floeHalfW * 0.65,
        y: ep.floeY + side * (ep.floeHalfH * 0.56),
        vx: -14 - passNumber * 4,
        vy: side * (16 + passNumber * 3),
        halfW: chunkW,
        halfH: chunkH,
        rotationRad: side * 0.18,
        vRot: side * 0.14,
        alpha: 1,
      });

      ep.floeHalfW = Math.max(66, Math.round(ep.floeHalfW * (isFinalPass ? 0.8 : 0.77)));
      ep.floeHalfH = Math.max(58, Math.round(ep.floeHalfH * (isFinalPass ? 0.86 : 0.85)));
      ep.floeX = Math.min(72, ep.floeX + 8);
      ep.floeRemainingPct = Math.max(36, Math.round(ep.floeRemainingPct * 0.72));
    }

    if (!isFinalPass) {
      ep.sealState = 'bracing';
      ep.sealX = ep.floeX + 6;
      ep.sealY = ep.floeY - 2;
      ep.sealZ = 0.9 + Math.sin(d * Math.PI) * 0.35;
      ep.phaseLabel = `Pass ${passNumber}/${ep.totalPasses} • Sub-Ice Pass`;
    } else if (d < 0.42) {
      ep.sealState = 'bracing';
      ep.sealX = ep.floeX + 8;
      ep.sealY = ep.floeY;
      ep.sealZ = 0.9 + (d / 0.42) * 0.45;
      ep.phaseLabel = `Pass ${passNumber}/${ep.totalPasses} • Crest Wash!`;
    } else if (d < 0.78) {
      const slideP = (d - 0.42) / 0.36;
      ep.sealState = 'sliding';
      ep.sealX = ep.floeX + 8 + slideP * (ep.floeHalfW + 18);
      ep.sealY = ep.floeY + slideP * 14;
      ep.sealZ = Math.max(-0.6, 1.35 - slideP * 1.95);
      ep.sealHeadingRad = 0.15;
      ep.phaseLabel = `Pass ${passNumber}/${ep.totalPasses} • Seal Washed Off!`;
    } else {
      if (ep.sealState !== 'swimming' && ep.sealState !== 'escaped') {
        out.sealWashedOff = true;
      }
      const swimP = (d - 0.78) / 0.22;
      ep.sealState = 'swimming';
      ep.sealX = ep.floeX + ep.floeHalfW + 24 + swimP * 20;
      ep.sealY = ep.floeY + 14 + Math.sin(swimP * Math.PI) * 14;
      ep.sealZ = -0.8;
      ep.sealHeadingRad = 0.08;
      ep.phaseLabel = 'Seal Into Open Lead!';
    }
    return;
  }

  // u >= 0.58: Clear ~10 s split-pod swim-around loop on non-final passes, or hold lead on final pass
  ep.waveActive = false;
  ep.waveEnergy = Math.max(0, ep.waveEnergy - dt * 1.4);
  ep.waveAmplitudeM = Math.max(0, ep.waveAmplitudeM - dt * 1.8);
  ep.floeTiltDeg = Math.max(0, ep.floeTiltDeg - dt * 18);
  ep.overwashProgress = isFinalPass ? Math.max(0.25, ep.overwashProgress - dt * 0.4) : Math.max(0, ep.overwashProgress - dt * 0.9);

  if (!isFinalPass) {
    const tau = smoothstep01((u - 0.58) / 0.42);
    const theta = tau * Math.PI;
    const cx = (passExitX + surgeStartX) * 0.5;
    const rx = (passExitX - surgeStartX) * 0.5;
    const startYOffset = 22;

    for (let i = 0; i < ep.pod.length; i++) {
      const orca = ep.pod[i]!;
      const laneY = ABREAST_LANE_Y[i]!;
      const sideSign = i < 2 ? -1 : 1;
      const startY = laneY + sideSign * startYOffset;
      const apexY = sideSign * (ep.floeHalfH + 66 + (i === 0 || i === 3 ? 34 : 0));

      orca.x = cx + rx * Math.cos(theta);
      orca.y =
        startY * (1 - tau) +
        laneY * tau +
        (apexY - (startY * (1 - tau) + laneY * tau)) * Math.sin(theta);
      orca.z = -1.4 - Math.sin(theta) * 0.8;
      orca.speedNorm = 0.62;
      orca.spyHop = 0;
      orca.underIce = false;

      const dxDt = -rx * Math.sin(theta);
      const dyDt = (apexY - laneY) * Math.cos(theta);
      const tangent = tau > 0.86 ? 0 : Math.atan2(dyDt, dxDt);
      orca.headingRad = stepHeadingToward(orca.headingRad, tangent, dt, 7.5);
    }

    ep.sealState = 'bracing';
    ep.sealX = ep.floeX + 6;
    ep.sealY = ep.floeY - 2;
    ep.sealZ = 0.9;
    ep.phaseLabel = `Pass ${passNumber}/${ep.totalPasses} • Circling Around`;
    return;
  }

  // Final pass exit (u >= 0.58): seal sprints away in an S-curve while pod peels into active forward-swimming herding arcs
  const tailP = Math.max(0, Math.min(1, (u - 0.58) / 0.42));
  if (ep.sealState !== 'swimming' && ep.sealState !== 'escaped') {
    out.sealWashedOff = true;
  }
  ep.sealState = 'swimming';
  const sealStartX = ep.floeX + ep.floeHalfW + 44;
  ep.sealX = sealStartX + tailP * 40;
  ep.sealY = ep.floeY + 14 * (1 - tailP) + Math.sin(tailP * Math.PI * 2.0) * 26 * Math.sin(tailP * Math.PI);
  ep.sealZ = -0.8 + 0.1 * tailP - Math.sin(tailP * Math.PI) * 0.45;
  const dSealX = 40;
  const dSealY =
    -14 +
    26 *
      (2 * Math.PI * Math.cos(2 * Math.PI * tailP) * Math.sin(Math.PI * tailP) +
        Math.PI * Math.sin(2 * Math.PI * tailP) * Math.cos(Math.PI * tailP));
  ep.sealHeadingRad = Math.atan2(dSealY, dSealX);

  for (let i = 0; i < ep.pod.length; i++) {
    const orca = ep.pod[i]!;
    const sideSign = i < 2 ? -1 : 1;
    const isInner = i === 1 || i === 2;
    const startY = ABREAST_LANE_Y[i]! + sideSign * 22;
    const rx = isInner ? 68 : 82;
    const flareY = isInner ? 28 : 36;
    const sweepInY = isInner ? 32 : 42;
    const xPhase = tailP * Math.PI * 0.88;
    orca.x = passExitX + rx * Math.sin(xPhase);
    orca.y = startY + sideSign * (flareY * Math.sin(tailP * Math.PI) - sweepInY * smoothstep01(tailP));
    orca.z = -1.0 - Math.sin(tailP * Math.PI) * 1.4;
    const vx = rx * Math.PI * 0.88 * Math.cos(xPhase);
    const vy = sideSign * (flareY * Math.PI * Math.cos(tailP * Math.PI) - sweepInY * 6 * tailP * (1 - tailP));
    orca.headingRad = Math.atan2(vy, vx);
    orca.speedNorm = 0.72 + 0.06 * Math.sin(tailP * Math.PI);
    orca.spyHop = 0;
    orca.underIce = false;
  }
  ep.phaseLabel = 'Seal Into Open Lead!';
}

/**
 * Advances the 4-chapter (~112 s) aerial Antarctic Orca Wave-Washing episode:
 * - Ch 0 (`0–16 s`): Pack-Ice Scout — Spy-hop beside the floe & pulsed pod coordination calls.
 * - Ch 1 (`16–48 s`): Formation Surge — Pass 1 wave surge, sub-ice pass, east emergence & ~13 s swim-around loop.
 * - Ch 2 (`48–88 s`): Wash & Fracture — Pass 2 (and Pass 3 on 3-pass runs) shrinks the floe & washes the seal off.
 * - Ch 3 (`88–112 s`): Bubble Escape — Fluke-slap bubble bursts & agile S-turn Weddell Seal haul-out on Antarctic coast.
 */
export function stepOrcaWaveWashEpisode(
  ep: OrcaWaveWashState,
  dt: number
): {
  chapterChanged: boolean;
  callTriggered: boolean;
  waveCrestHit: boolean;
  fracturedNow: boolean;
  sealWashedOff: boolean;
  bubbleBurstTriggered: boolean;
  sealEscapedNow: boolean;
  sealCapturedNow: boolean;
  justCompleted: boolean;
} {
  if (ep.completed) {
    return {
      chapterChanged: false,
      callTriggered: false,
      waveCrestHit: false,
      fracturedNow: false,
      sealWashedOff: false,
      bubbleBurstTriggered: false,
      sealEscapedNow: false,
      sealCapturedNow: false,
      justCompleted: false,
    };
  }

  const prevChapter = ep.chapter;
  const safeDt = Math.max(0, dt);
  // Beats below are on the storyboard clock (Ch 1 stretched to fit its narration; see EPISODE_STORY_CLOCKS)
  const prevT = getEpisodeStoryTime(ep);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + safeDt);
  const t = getEpisodeStoryTime(ep);
  ep.storyTimeSec = t;

  let callTriggered = false;
  let waveCrestHit = false;
  let fracturedNow = false;
  let sealWashedOff = false;
  let bubbleBurstTriggered = false;
  let sealEscapedNow = false;
  let sealCapturedNow = false;

  // Decay visual pulses & advance continuous fluke swimming phases
  ep.callPulse = Math.max(0, ep.callPulse - safeDt * 0.9);
  ep.fractureGlow = Math.max(0, ep.fractureGlow - safeDt * 0.55);
  for (const orca of ep.pod) {
    orca.flukePhase += safeDt * (2.6 + orca.speedNorm * 4.2);
  }
  for (const slab of ep.calvedSlabs) {
    slab.x += slab.vx * safeDt;
    slab.y += slab.vy * safeDt;
    slab.vx *= Math.max(0, 1 - safeDt * 0.35);
    slab.vy *= Math.max(0, 1 - safeDt * 0.35);
    slab.rotationRad += slab.vRot * safeDt;
    slab.vRot *= Math.max(0, 1 - safeDt * 0.45);
  }
  for (let i = ep.bubbleRings.length - 1; i >= 0; i--) {
    const ring = ep.bubbleRings[i]!;
    ring.radiusPx += safeDt * 42;
    ring.alpha = Math.max(0, 1 - ring.radiusPx / Math.max(1, ring.maxRadiusPx));
    if (ring.alpha <= 0.02) {
      ep.bubbleRings.splice(i, 1);
    }
  }

  if (t < 16) {
    ep.chapter = 0;
    ep.currentPass = 0;
    const p = t / 16;
    ep.syncFactor = 0;
    ep.waveActive = false;
    ep.waveAmplitudeM = 0;
    ep.waveEnergy = 0;
    ep.overwashProgress = 0;
    ep.floeTiltDeg = 0;
    ep.bubbleTurbulence = 0;

    // Lead orca approaches floe west edge & spy-hops vertically (z: -2.4 -> +2.4 -> -1.4 m)
    const spyBell = Math.sin(smoothstep01(Math.max(0, Math.min(1, (t - 2) / 11))) * Math.PI);
    const lead = ep.pod[0]!;
    lead.x = ep.floeX - ep.floeHalfW - 26 + Math.sin(p * Math.PI) * 10;
    lead.y = -16 + Math.sin(t * 0.5) * 8;
    lead.z = -2.2 + spyBell * 4.6;
    lead.spyHop = Number(spyBell.toFixed(2));
    lead.headingRad = 0.08 * Math.cos(t * 0.7);
    lead.speedNorm = 0.25;
    lead.underIce = false;

    const restOffsets: readonly [number, number, number][] = [
      [-235, -96, -3.6],
      [-258, 34, -4.4],
      [-238, 112, -3.4],
    ];
    for (let i = 1; i < ep.pod.length; i++) {
      const orca = ep.pod[i]!;
      const [bx, by, bz] = restOffsets[i - 1]!;
      orca.x = bx - p * 65 + Math.sin(t * 0.6 + i) * 10;
      orca.y = by + Math.cos(t * 0.55 + i * 1.3) * 12;
      orca.z = bz + p * 1.4;
      orca.headingRad = p < 0.6 ? 0.25 - i * 0.15 : 0.08;
      orca.speedNorm = 0.35;
      orca.spyHop = 0;
      orca.underIce = false;
    }

    ep.sealState = 'resting';
    ep.sealX = ep.floeX + 8;
    ep.sealY = -4;
    ep.sealZ = 0.9;
    ep.phaseLabel = spyBell > 0.35 ? 'Spy-Hopping • Size-Up' : 'Pack-Ice Scout';

    for (const callTime of [4.2, 9.2, 13.5]) {
      if (prevT < callTime && t >= callTime) {
        ep.callPulse = 1.0;
        callTriggered = true;
      }
    }
  } else if (t < 48) {
    ep.chapter = 1;
    const u = (t - 16) / 32;
    const passOut = { waveCrestHit: false, fracturedNow: false, sealWashedOff: false };
    updateWaveWashPass(ep, 1, false, u, safeDt, passOut);
    waveCrestHit = passOut.waveCrestHit;
    fracturedNow = passOut.fracturedNow;
    sealWashedOff = passOut.sealWashedOff;
  } else if (t < 88) {
    ep.chapter = 2;
    const passOut = { waveCrestHit: false, fracturedNow: false, sealWashedOff: false };
    if (ep.totalPasses === 2) {
      const u = (t - 48) / 40;
      updateWaveWashPass(ep, 2, true, u, safeDt, passOut);
    } else if (t < 70) {
      const u = (t - 48) / 22;
      updateWaveWashPass(ep, 2, false, u, safeDt, passOut);
    } else {
      const u = (t - 70) / 18;
      updateWaveWashPass(ep, 3, true, u, safeDt, passOut);
    }
    waveCrestHit = passOut.waveCrestHit;
    fracturedNow = passOut.fracturedNow;
    sealWashedOff = passOut.sealWashedOff;
  } else {
    ep.chapter = 3;
    const p = (t - 88) / 24;
    ep.waveActive = false;
    ep.waveEnergy = Math.max(0, ep.waveEnergy - safeDt * 1.1);
    ep.waveAmplitudeM = Math.max(0, ep.waveAmplitudeM - safeDt * 1.5);
    ep.overwashProgress = Math.max(0, ep.overwashProgress - safeDt * 0.7);
    ep.floeTiltDeg = Math.max(0, ep.floeTiltDeg - safeDt * 16);

    if (ep.outcome === 'capture') {
      // Capture branch: bubble pincer blocks the seal before it reaches the coast, then cooperative pod feast!
      ep.bubbleTurbulence = t < 95 ? Number(Math.sin(Math.min(1, (t - 88) / 7) * Math.PI).toFixed(2)) : 0;
      if (t < 94.5) {
        for (const burstTime of [89.4, 92.0]) {
          if (prevT < burstTime && t >= burstTime) {
            bubbleBurstTriggered = true;
            ep.bubbleRings.push(
              {
                x: ep.floeX + ep.floeHalfW + 102,
                y: -22,
                radiusPx: 14,
                maxRadiusPx: 88,
                alpha: 1,
              },
              {
                x: ep.floeX + ep.floeHalfW + 106,
                y: 22,
                radiusPx: 12,
                maxRadiusPx: 82,
                alpha: 1,
              }
            );
          }
        }

        const chaseFrac = Math.min(1, (t - 88) / 6.5);
        const startX = ep.floeX + ep.floeHalfW + 84;
        const targetX = Math.min(ep.fastIceEdgeX - 28, ep.floeX + ep.floeHalfW + 122);
        const ease = smoothstep01(chaseFrac);
        ep.sealState = 'swimming';
        ep.sealX = startX + (targetX - startX) * ease;
        ep.sealY = Math.sin(chaseFrac * Math.PI * 3.0) * 34 * (1 - chaseFrac * 0.5);
        ep.sealZ = -0.7;
        ep.sealHeadingRad = stepHeadingToward(ep.sealHeadingRad, Math.cos(chaseFrac * Math.PI * 3.0) * 0.6, safeDt, 7.5);

        const pincerAngles = [-Math.PI * 0.72, -Math.PI * 0.25, Math.PI * 0.25, Math.PI * 0.72];
        const pincerDist = 115 - ease * 68;
        const ch4Ramp = smoothstep01((t - 88) / 0.7);
        const ch4Gain = Math.min(1, safeDt * 4.2 * ch4Ramp);
        for (let i = 0; i < ep.pod.length; i++) {
          const orca = ep.pod[i]!;
          const ang = pincerAngles[i]!;
          const tx = ep.sealX + Math.cos(ang) * pincerDist;
          const ty = ep.sealY + Math.sin(ang) * pincerDist * 0.78;
          orca.x += (tx - orca.x) * ch4Gain;
          orca.y += (ty - orca.y) * ch4Gain;
          orca.z += (-0.9 - orca.z) * ch4Gain;
          orca.headingRad = stepHeadingToward(
            orca.headingRad,
            Math.atan2(ep.sealY - orca.y, ep.sealX - orca.x),
            safeDt,
            8.0
          );
          orca.speedNorm = 0.85;
          orca.spyHop = 0;
          orca.underIce = false;
        }
        ep.phaseLabel = 'Pod Closing In • Pincer!';
      } else {
        if (ep.sealState !== 'captured') {
          sealCapturedNow = true;
          ep.sealState = 'captured';
          ep.captureX = ep.sealX;
          ep.captureY = ep.sealY;
        }
        const feedFrac = Math.min(1, (t - 94.5) / 17.5);
        ep.captureProgress = feedFrac;
        ep.bloodPlumeRadius = Number((18 + smoothstep01(Math.min(1, feedFrac * 1.55)) * 96).toFixed(1));
        ep.sealX = ep.captureX;
        ep.sealY = ep.captureY;
        ep.sealZ = -1.4;

        for (const callTime of [97.5, 104.5]) {
          if (prevT < callTime && t >= callTime) {
            ep.callPulse = 1.0;
            callTriggered = true;
          }
        }
        for (const splashTime of [94.6, 98.2, 102.5]) {
          if (prevT < splashTime && t >= splashTime) {
            bubbleBurstTriggered = true;
            ep.bubbleRings.push({
              x: ep.captureX + (Math.sin(splashTime * 3.1) * 14),
              y: ep.captureY + (Math.cos(splashTime * 2.7) * 12),
              radiusPx: 14,
              maxRadiusPx: 78,
              alpha: 0.9,
            });
          }
        }

        for (let i = 0; i < ep.pod.length; i++) {
          const orca = ep.pod[i]!;
          const orbitAngle = i * (Math.PI * 0.5) + feedFrac * Math.PI * 2.8;
          const lungeWave = Math.sin(feedFrac * Math.PI * 3 + i);
          const orbitRx = 62 - lungeWave * 16;
          const orbitRy = 48 - lungeWave * 12;
          const tx = ep.captureX + Math.cos(orbitAngle) * orbitRx;
          const ty = ep.captureY + Math.sin(orbitAngle) * orbitRy;
          const tz = -0.55 - (0.5 + 0.5 * Math.cos(feedFrac * Math.PI * 4 + i * 1.4)) * 1.35;
          orca.x += (tx - orca.x) * Math.min(1, safeDt * 4.5);
          orca.y += (ty - orca.y) * Math.min(1, safeDt * 4.5);
          orca.z += (tz - orca.z) * Math.min(1, safeDt * 4.0);
          orca.headingRad = stepHeadingToward(orca.headingRad, orbitAngle + Math.PI * 0.5, safeDt, 7.5);
          orca.speedNorm = 0.65;
          orca.spyHop = 0;
          orca.underIce = false;
        }
        ep.phaseLabel = feedFrac < 0.35 ? 'Pod Capture • Crimson Churn!' : 'Happy Meal • Pod Sharing!';
      }
    } else {
      // Escape branch: Trigger underwater fluke-slap bubble bursts in early Ch 3
      ep.bubbleTurbulence = p < 0.65 ? Number((Math.sin((p / 0.65) * Math.PI)).toFixed(2)) : 0;
      for (const burstTime of [89.4, 92.8, 96.4]) {
        if (prevT < burstTime && t >= burstTime) {
          bubbleBurstTriggered = true;
          ep.bubbleRings.push(
            {
              x: ep.floeX + ep.floeHalfW + 32,
              y: -22,
              radiusPx: 12,
              maxRadiusPx: 86,
              alpha: 1,
            },
            {
              x: ep.floeX + ep.floeHalfW + 48,
              y: 28,
              radiusPx: 10,
              maxRadiusPx: 76,
              alpha: 1,
            }
          );
        }
      }

      // Pod patrols smoothly in lead & glides away as seal escapes onto coastal land
      const podOffsets: readonly [number, number][] = [
        [-65, -96],
        [-28, -32],
        [-32, 34],
        [-68, 98],
      ];
      const ch4EscGain = Math.min(1, safeDt * 2.5 * smoothstep01((t - 88) / 0.7));
      for (let i = 0; i < ep.pod.length; i++) {
        const orca = ep.pod[i]!;
        const [ox, oy] = podOffsets[i]!;
        const targetX = p < 0.55 ? ep.floeX + ox + p * 75 : ep.floeX + ox + 42 - (p - 0.55) * 165;
        const targetY = oy + Math.sin(t * 0.8 + i) * 14;
        orca.x += (targetX - orca.x) * ch4EscGain;
        orca.y += (targetY - orca.y) * ch4EscGain;
        orca.z += (-3.4 - orca.z) * ch4EscGain;
        orca.headingRad = stepHeadingToward(orca.headingRad, p < 0.55 ? 0.15 : Math.PI * 0.78, safeDt, 4.5);
        orca.speedNorm = 0.52;
        orca.spyHop = 0;
        orca.underIce = false;
      }

      // Weddell Seal weaves agile S-turns across the lead & hauls out onto jagged coastal land at t ≈ 100.5 s
      const escapeFrac = Math.min(1, (t - 88) / 12.5);
      if (escapeFrac < 1) {
        const startX = ep.floeX + ep.floeHalfW + 84;
        const targetX = ep.fastIceEdgeX + 26;
        const ease = smoothstep01(escapeFrac);
        ep.sealState = 'swimming';
        ep.sealX = startX + (targetX - startX) * ease;
        ep.sealY = Math.sin(escapeFrac * Math.PI * 2.4) * 52 * (1 - escapeFrac * 0.45);
        ep.sealZ = escapeFrac > 0.86 ? -0.6 + ((escapeFrac - 0.86) / 0.14) * 1.6 : -0.7;
        ep.sealHeadingRad = stepHeadingToward(ep.sealHeadingRad, Math.cos(escapeFrac * Math.PI * 2.4) * 0.55, safeDt, 7.5);
        ep.phaseLabel = 'Bubble Bursts • Seal Weaving';
      } else {
        if (ep.sealState !== 'escaped') {
          sealEscapedNow = true;
        }
        ep.sealState = 'escaped';
        ep.sealX = ep.fastIceEdgeX + 28;
        ep.sealY = 6;
        ep.sealZ = 1.05;
        ep.sealHeadingRad = -0.3;
        ep.phaseLabel = 'Safe on Antarctic Coast!';
      }
    }
  }

  if (ep.elapsed >= ep.duration) {
    ep.completed = true;
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    callTriggered,
    waveCrestHit,
    fracturedNow,
    sealWashedOff,
    bubbleBurstTriggered,
    sealEscapedNow,
    sealCapturedNow,
    justCompleted: ep.completed,
  };
}

/** Returns the active physical obstacle corridor for wildlife avoidance during an episode. */
export function getEpisodeHazard(ep: EpisodeState): EpisodeHazard | null {
  if (
    ep.kind === 'dvm' ||
    ep.kind === 'bubble_net' ||
    ep.kind === 'orca_wave_wash' ||
    ep.kind === 'barreleye_thief' ||
    ep.kind === 'thresher_whip' ||
    ep.kind === 'blue_whale_gulp' ||
    ep.kind === 'iguana_cold_dive' ||
    ep.kind === 'swordfish_bullet_time' ||
    ep.kind === 'gannet_plunge_dive' ||
    ep.kind === 'cuttlefish_hypnosis' ||
    ep.kind === 'mantis_shrimp_strike' ||
    ep.kind === 'manta_ricochet' ||
    ep.kind === 'electric_ray_battery' ||
    ep.kind === 'hammerhead_breath_hold' ||
    ep.kind === 'sailfish_invisible_sword' ||
    ep.kind === 'octopus_long_watch' ||
    ep.kind === 'humboldt_squid_double_life' ||
    ep.kind === 'larvacean_mucus_palace' ||
    ep.kind === 'coral_spawning' ||
    ep.kind === 'dolphin_mud_ring'
  ) {
    return null;
  }
  if (ep.kind === 'brinicle') {
    if (ep.tipDepth <= 10) return null;
    return {
      x: ep.anchorX,
      minDepth: ep.ceilingDepth,
      maxDepth: ep.tipDepth,
      halfWidthPx: ep.chimneyRadiusPx + 24,
    };
  }
  if (ep.kind === 'whalefall') {
    if (ep.chapter < 1) return null;
    return {
      x: ep.anchorX,
      minDepth: ep.seafloorDepth - 24,
      maxDepth: ep.seafloorDepth,
      halfWidthPx: 145,
    };
  }
  if (ep.chapter < 1) return null;
  return {
    x: ep.anchorX,
    minDepth: ep.seafloorDepth - 68,
    maxDepth: ep.seafloorDepth,
    halfWidthPx: 62,
  };
}

/**
 * Occasionally surfaces a region-matched Rare Ocean Episode (~12% probability) during Random Adventure:
 * - Weddell Seal -> Antarctic Brinicle
 * - Elephant Seal -> Antarctic Hydrothermal Black Smokers
 * - Sperm Whale -> Abyssal Whale Fall or Hydrothermal Black Smokers
 * - Arctic Narwhal -> null (preserves Arctic Baffin Bay ecosystem authenticity)
 */
export function maybePickRareEpisode(
  diver: DiverSpecies,
  rng: () => number = Math.random
): RareEpisodeId | null {
  if (rng() >= 0.12) return null;
  if (diver === 'weddell') return 'brinicle';
  if (diver === 'seal') return 'hydrothermal';
  if (diver === 'whale') {
    const pick = rng();
    if (pick < 0.34) return 'whalefall';
    if (pick < 0.67) return 'bubble_net';
    return 'hydrothermal';
  }
  return null;
}

export interface EpisodeProgressSnapshot {
  fraction: number;
  percent: number;
  chapterTicksPct: readonly [number, number, number];
}

/**
 * Returns the canonical start timestamp (in seconds) for `chapterIndex` (`0`..`3`)
 * of the given `episodeId`, derived directly from `EPISODE_CATALOG[episodeId].chapterBoundariesSec`.
 */
export function getEpisodeChapterStartSec(
  episodeId: RareEpisodeId,
  chapterIndex: 0 | 1 | 2 | 3
): number {
  if (chapterIndex === 0) return 0;
  const boundaries = EPISODE_CATALOG[episodeId].chapterBoundariesSec;
  return boundaries[chapterIndex - 1] ?? 0;
}

/** Formats an episode timestamp in seconds as `M:SS` (e.g. `0` -> `"0:00"`, `72` -> `"1:12"`). */
export function formatEpisodeTimestamp(sec: number): string {
  const clamped = Math.max(0, Math.round(sec));
  const mins = Math.floor(clamped / 60);
  const rem = clamped % 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
}

/**
 * Computes clamped episode completion progress (0..1 / 0..100%) and normalized
 * chapter boundary percentages for the full-width bottom timeline bar.
 */
export function computeEpisodeProgress(ep: EpisodeState): EpisodeProgressSnapshot {
  const duration = ep.duration > 0 ? ep.duration : 1;
  const fraction = Math.max(0, Math.min(1, ep.elapsed / duration));
  const [c1, c2, c3] = EPISODE_CATALOG[ep.kind].chapterBoundariesSec;
  return {
    fraction,
    percent: Number((fraction * 100).toFixed(2)),
    chapterTicksPct: [
      Number(((c1 / duration) * 100).toFixed(2)),
      Number(((c2 / duration) * 100).toFixed(2)),
      Number(((c3 / duration) * 100).toFixed(2)),
    ],
  };
}

export interface DiveProgressInput {
  diver: DiverSpecies;
  phase: DivePhase;
  phaseTimer: number;
  depth: number;
  targetDepth: number;
  maxDepthReached: number;
  sleepDepth: number;
  isSleepDive: boolean;
  huntDuration: number;
  foragingDuration?: number;
  currentStopIndex: number;
  totalStops: number;
}

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

/**
 * Computes clamped completion progress (0..1 / 0..100%) across any regular
 * Polar Deep Diver expedition (foraging dives and REM sleep dives) aligned
 * with the phase bands: Surface Prep [0..16%], Descent [16..42%],
 * Foraging/Sleep [42..80%], and Ascent & Recovery [80..100%].
 */
export function computeDiveProgress(input: DiveProgressInput): EpisodeProgressSnapshot {
  const {
    diver,
    phase,
    phaseTimer,
    depth,
    targetDepth,
    maxDepthReached,
    sleepDepth,
    isSleepDive,
    huntDuration,
    foragingDuration = 4.0,
    currentStopIndex,
    totalStops,
  } = input;

  const spec = DIVER_SPECS[diver];
  let fraction = 0;
  if (phase === 'IDLE') {
    fraction = 0;
  } else if (phase === 'COMPLETE') {
    fraction = 1;
  } else if (phase === 'BREACHING') {
    fraction = 0.05 * clamp01(phaseTimer / spec.kinematics.breachDurationSec);
  } else if (phase === 'BREATHING') {
    const skipsBreaching = !spec.breachesAtStart || (isSleepDive && spec.calmSleepStart);
    const start = skipsBreaching ? 0 : 0.05;
    const isCalmSleep = isSleepDive && spec.calmSleepStart;
    const dur = isCalmSleep
      ? spec.kinematics.calmSleepBreathingDurationSec
      : spec.kinematics.breathingDurationSec;
    fraction = start + (0.12 - start) * clamp01(phaseTimer / dur);
  } else if (phase === 'FLUKING') {
    fraction = 0.12 + 0.04 * clamp01(phaseTimer / spec.kinematics.flukingDurationSec);
  } else if (phase === 'DESCENDING') {
    const goalDepth = Math.max(
      10,
      isSleepDive ? sleepDepth : targetDepth > 0 ? targetDepth : maxDepthReached
    );
    fraction = 0.16 + 0.26 * clamp01(depth / goalDepth);
  } else if (phase === 'SLEEPING') {
    fraction = 0.42 + 0.38 * clamp01(phaseTimer / spec.kinematics.sleepDurationSec);
  } else if (phase === 'REPOSITIONING' || phase === 'FORAGING' || phase === 'HUNTING') {
    const stopCount = Math.max(1, totalStops);
    const stopIdx = Math.min(stopCount - 1, Math.max(0, currentStopIndex));
    const sliceStart = 0.42 + (0.38 * stopIdx) / stopCount;
    const sliceSpan = 0.38 / stopCount;
    const withinStop =
      phase === 'REPOSITIONING'
        ? 0.25 * clamp01(phaseTimer / 3.5)
        : phase === 'FORAGING'
          ? 0.25 + 0.30 * clamp01(phaseTimer / Math.max(1, foragingDuration))
          : 0.55 + 0.45 * clamp01(phaseTimer / Math.max(1, huntDuration));
    fraction = sliceStart + sliceSpan * withinStop;
  } else if (phase === 'ASCENDING') {
    const peakDepth = Math.max(10, maxDepthReached, sleepDepth);
    fraction = 0.8 + 0.14 * clamp01(1 - Math.max(0, depth) / peakDepth);
  } else if (phase === 'SURFACING') {
    const dur = isSleepDive ? 2.6 : 3.8;
    fraction = 0.94 + 0.06 * clamp01(phaseTimer / dur);
  }

  fraction = clamp01(fraction);
  return {
    fraction,
    percent: Number((fraction * 100).toFixed(2)),
    chapterTicksPct: [16, 42, 80],
  };
}

/** Creates the initial deterministic state for Episode 7: Abyssal Brine Pool ("The Underwater Lake"). */
export function createBrinePoolState(
  anchorX: number,
  seafloorDepth = 1806
): BrinePoolState {
  const haloclineDepthM = seafloorDepth - 6;
  const ambientTempC = 2.2;
  const brineTempC = 12.0;
  const ambientSalinityPsu = 35;
  const brineSalinityPsu = 165;
  const ambientDensityKgM3 = computeBrineDensityKgM3(ambientSalinityPsu, ambientTempC, haloclineDepthM);
  const brineDensityKgM3 = computeBrineDensityKgM3(brineSalinityPsu, brineTempC, haloclineDepthM);
  const reducedGravityMps2 = Number(
    (9.81 * Math.max(0.01, (brineDensityKgM3 - ambientDensityKgM3) / ambientDensityKgM3)).toFixed(2)
  );
  const poolHalfWidthPx = 235;

  const eels: BrineEelAgent[] = [
    {
      id: 0,
      x: -115,
      depthM: haloclineDepthM - 5.2,
      vx: 16,
      vDepth: 0,
      headingRad: 0,
      swimPhase: 0.2,
      shockLevel: 0,
      phase: 'patrol',
      phaseTimer: 0,
      side: -1,
      lengthScale: 1.05,
    },
    {
      id: 1,
      x: 128,
      depthM: haloclineDepthM - 6.8,
      vx: -14,
      vDepth: 0,
      headingRad: Math.PI,
      swimPhase: 2.1,
      shockLevel: 0,
      phase: 'patrol',
      phaseTimer: 0,
      side: 1,
      lengthScale: 0.94,
    },
    {
      id: 2,
      x: -35,
      depthM: haloclineDepthM - 9.4,
      vx: 12,
      vDepth: 0,
      headingRad: 0,
      swimPhase: 4.3,
      shockLevel: 0,
      phase: 'patrol',
      phaseTimer: 0,
      side: -1,
      lengthScale: 0.86,
    },
  ];

  const floaters: BrineFloater[] = [
    {
      id: 0,
      kind: 'crab_carcass',
      x: -22,
      depthM: haloclineDepthM - 16,
      vDepth: 0,
      densityKgM3: 1072,
      bounced: false,
      ripplePulse: 0,
      tiltRad: 0.14,
      releaseAtSec: 25.0,
      active: false,
    },
    {
      id: 1,
      kind: 'detritus',
      x: 54,
      depthM: haloclineDepthM - 15,
      vDepth: 0,
      densityKgM3: 1058,
      bounced: false,
      ripplePulse: 0,
      tiltRad: -0.22,
      releaseAtSec: 30.5,
      active: false,
    },
    {
      id: 2,
      kind: 'pickled_shell',
      x: -96,
      depthM: haloclineDepthM - 14.5,
      vDepth: 0,
      densityKgM3: 1086,
      bounced: false,
      ripplePulse: 0,
      tiltRad: 0.3,
      releaseAtSec: 36.5,
      active: false,
    },
  ];

  const rimCrabs: BrineRimCrab[] = [
    {
      id: 0,
      side: -1,
      x: -(poolHalfWidthPx + 24),
      homeX: -(poolHalfWidthPx + 24),
      depthM: haloclineDepthM - 1.1,
      retreatProgress: 0,
      walkPhase: 0.4,
    },
    {
      id: 1,
      side: -1,
      x: -(poolHalfWidthPx + 66),
      homeX: -(poolHalfWidthPx + 66),
      depthM: haloclineDepthM - 2.3,
      retreatProgress: 0,
      walkPhase: 2.0,
    },
    {
      id: 2,
      side: 1,
      x: poolHalfWidthPx + 26,
      homeX: poolHalfWidthPx + 26,
      depthM: haloclineDepthM - 1.0,
      retreatProgress: 0,
      walkPhase: 1.2,
    },
    {
      id: 3,
      side: 1,
      x: poolHalfWidthPx + 70,
      homeX: poolHalfWidthPx + 70,
      depthM: haloclineDepthM - 2.4,
      retreatProgress: 0,
      walkPhase: 3.5,
    },
  ];

  const methaneBubbles: BrineMethaneBubble[] = [];
  for (let i = 0; i < 18; i++) {
    const originSide: -1 | 1 = i % 2 === 0 ? -1 : 1;
    const baseOffset = poolHalfWidthPx + 14 + (i % 5) * 22;
    methaneBubbles.push({
      id: i,
      x: originSide * baseOffset,
      depthM: haloclineDepthM - 0.8 - ((i * 1.15) % 16),
      radiusPx: 2.1 + (i % 4) * 0.75,
      riseSpeedMps: 1.35 + (i % 3) * 0.35,
      wobblePhase: i * 1.17,
      originSide,
    });
  }

  const predators: BrinePredatorAgent[] = [
    {
      id: 0,
      kind: 'shark',
      x: -420,
      depthM: haloclineDepthM - 15,
      vx: 36,
      vDepth: 0,
      headingRad: 0,
      swimPhase: 0,
      phase: 'patrol',
      phaseTimer: 0,
      shockFlash: 0,
      tentacleReachPx: 0,
      inkPuffAlpha: 0,
      inkPuffX: 0,
      inkPuffDepthM: haloclineDepthM,
      active: false,
      hasDipped: false,
    },
    {
      id: 1,
      kind: 'squid',
      x: 410,
      depthM: haloclineDepthM - 12,
      vx: -34,
      vDepth: 0,
      headingRad: Math.PI,
      swimPhase: 1.2,
      phase: 'patrol',
      phaseTimer: 0,
      shockFlash: 0,
      tentacleReachPx: 0,
      inkPuffAlpha: 0,
      inkPuffX: 0,
      inkPuffDepthM: haloclineDepthM,
      active: false,
      hasDipped: false,
    },
  ];

  return {
    kind: 'brine_pool',
    elapsed: 0,
    duration: 96,
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    seafloorDepth,
    haloclineDepthM,
    ambientTempC,
    brineTempC,
    ambientSalinityPsu,
    brineSalinityPsu,
    ambientDensityKgM3,
    brineDensityKgM3,
    reducedGravityMps2,
    pressureAtm: Math.round(1 + haloclineDepthM / 10),
    wavePhase: 0,
    waveDisturbance: 0.18,
    poolHalfWidthPx,
    eels,
    floaters,
    rimCrabs,
    methaneBubbles,
    predators,
    musselSymbiosisGlow: 0.25,
    localTempC: ambientTempC,
    phaseLabel: 'Ch 1/4: Underwater Shoreline',
  };
}

/**
 * Deterministic 4-chapter stepper for Episode 7: Abyssal Brine Pool ("The Underwater Lake").
 * Advances reduced-gravity halocline waves, buoyancy-bounce floaters, cutthroat eel toxic plunges,
 * wave-avoiding rim crabs, patrolling abyssal apex predators, and cold-seep CH₄ methane bubble streams.
 */
export function stepBrinePoolEpisode(
  ep: BrinePoolState,
  dt: number
): {
  chapterChanged: boolean;
  chapter: 0 | 1 | 2 | 3;
  bounceEvent: boolean;
  eelPlungeEvent: boolean;
  eelRecoilEvent: boolean;
  predatorShockEvent: 'shark' | 'squid' | null;
} {
  const stepDt = Math.max(0, Math.min(0.25, dt));
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + stepDt);

  const chapter: 0 | 1 | 2 | 3 =
    ep.elapsed < 24 ? 0 : ep.elapsed < 48 ? 1 : ep.elapsed < 72 ? 2 : 3;
  ep.chapter = chapter;
  if (ep.elapsed >= ep.duration - 1e-6) {
    ep.elapsed = ep.duration;
    ep.completed = true;
  }

  const chapterChanged = chapter !== prevChapter;
  let bounceEvent = false;
  let eelPlungeEvent = false;
  let eelRecoilEvent = false;
  let predatorShockEvent: 'shark' | 'squid' | null = null;

  // Slow reduced-gravity internal wave progression (g' ≈ 0.96 m/s²)
  ep.wavePhase += stepDt * (0.95 + ep.waveDisturbance * 0.65);
  ep.waveDisturbance = Math.max(0.14, ep.waveDisturbance * Math.exp(-stepDt * 0.42));

  if (chapter === 0) {
    ep.phaseLabel = 'Ch 1/4: Underwater Shoreline';
    ep.localTempC = ep.ambientTempC;
    ep.musselSymbiosisGlow = 0.28 + 0.08 * Math.sin(ep.elapsed * 1.1);
  } else if (chapter === 1) {
    ep.phaseLabel = 'Ch 2/4: Salt Beats Heat (165 PSU)';
    const tFrac = clamp01((ep.elapsed - 26) / 14);
    ep.localTempC = Number((ep.ambientTempC + (ep.brineTempC - ep.ambientTempC) * tFrac).toFixed(1));
    ep.musselSymbiosisGlow = 0.35;
  } else if (chapter === 2) {
    ep.phaseLabel = 'Ch 3/4: Toxic Plunge & Recoil';
    const anySubmerged = ep.eels.some((e) => e.depthM > ep.haloclineDepthM);
    ep.localTempC = anySubmerged ? ep.brineTempC : Number((ep.ambientTempC + 3.6).toFixed(1));
    ep.musselSymbiosisGlow = 0.42;
  } else {
    ep.phaseLabel = 'Ch 4/4: Methane Oasis Rim';
    ep.localTempC = ep.ambientTempC;
    ep.musselSymbiosisGlow = Number(
      (0.55 + 0.4 * clamp01((ep.elapsed - 72) / 14) + 0.05 * Math.sin(ep.elapsed * 2.0)).toFixed(2)
    );
  }

  // 1. Update sinking & halocline-bouncing floaters (Archimedes' principle demo)
  for (const f of ep.floaters) {
    if (!f.active && ep.elapsed >= f.releaseAtSec) {
      f.active = true;
    }
    if (!f.active) continue;

    f.ripplePulse = Math.max(0, f.ripplePulse - stepDt * 0.55);

    const targetEqDepth =
      ep.haloclineDepthM +
      ((f.densityKgM3 - ep.ambientDensityKgM3) /
        Math.max(10, ep.brineDensityKgM3 - ep.ambientDensityKgM3)) *
        0.55 -
      0.22;

    if (f.depthM < ep.haloclineDepthM) {
      const sinkAccel = 9.81 * ((f.densityKgM3 - ep.ambientDensityKgM3) / f.densityKgM3);
      f.vDepth += sinkAccel * 1.45 * stepDt;
      f.vDepth *= Math.exp(-stepDt * 0.85);
    } else {
      if (!f.bounced) {
        f.bounced = true;
        f.ripplePulse = 1.0;
        ep.waveDisturbance = Math.min(1.25, ep.waveDisturbance + 0.62);
        bounceEvent = true;
      }
      const disp = f.depthM - targetEqDepth;
      const springAccel = -14.5 * disp - 2.35 * f.vDepth;
      f.vDepth += springAccel * stepDt;
    }

    f.depthM += f.vDepth * stepDt;
    if (f.bounced) {
      f.x += Math.sin(ep.wavePhase * 0.7 + f.id * 1.8) * 3.5 * stepDt;
      f.x = Math.max(-(ep.poolHalfWidthPx - 36), Math.min(ep.poolHalfWidthPx - 36, f.x));
      f.tiltRad = Math.sin(ep.wavePhase * 1.15 + f.id * 2.1) * 0.16;
    }
  }

  // 2. Update Cutthroat Eels (patrol -> diving -> spasm -> recoil -> recover)
  const carcassTarget = ep.floaters[0];
  for (const eel of ep.eels) {
    eel.phaseTimer += stepDt;
    const swimSpeedMult =
      eel.phase === 'spasm' ? 4.4 : eel.phase === 'recoil' ? 3.2 : eel.phase === 'diving' ? 2.1 : 1.0;
    eel.swimPhase += stepDt * (4.2 * swimSpeedMult);

    const shouldPlunge =
      chapter === 2 &&
      eel.phase === 'patrol' &&
      ((eel.id === 0 &&
        ((ep.elapsed >= 49.5 && ep.elapsed < 51.5) || (ep.elapsed >= 64.0 && ep.elapsed < 66.0))) ||
        (eel.id === 1 && ep.elapsed >= 56.5 && ep.elapsed < 58.5));

    if (shouldPlunge) {
      eel.phase = 'diving';
      eel.phaseTimer = 0;
      eelPlungeEvent = true;
    }

    if (eel.phase === 'patrol') {
      const patrolSpan = ep.poolHalfWidthPx * 0.78;
      const targetDepth =
        ep.haloclineDepthM - (4.2 + eel.id * 2.2) + Math.sin(ep.elapsed * 0.8 + eel.id * 1.9) * 1.1;
      eel.vx += (eel.side * 24 - eel.vx) * Math.min(1, stepDt * 2.0);
      eel.vDepth = (targetDepth - eel.depthM) * 1.6;
      eel.x += eel.vx * stepDt;
      eel.depthM += eel.vDepth * stepDt;
      if (eel.x > patrolSpan) {
        eel.x = patrolSpan;
        eel.side = -1;
      } else if (eel.x < -patrolSpan) {
        eel.x = -patrolSpan;
        eel.side = 1;
      }
      eel.headingRad = Math.atan2(eel.vDepth * 2.5, eel.vx);
      eel.shockLevel = Math.max(0, eel.shockLevel - stepDt * 0.9);
    } else if (eel.phase === 'diving') {
      const aimX = carcassTarget ? carcassTarget.x + (eel.id === 1 ? 38 : -10) : eel.id * 35 - 20;
      const aimDepth = ep.haloclineDepthM + 2.6;
      const dx = aimX - eel.x;
      const dDepth = aimDepth - eel.depthM;
      eel.vx = Math.max(-68, Math.min(68, dx * 1.8));
      eel.vDepth = Math.max(2.6, Math.min(6.4, dDepth * 2.4));
      eel.x += eel.vx * stepDt;
      eel.depthM += eel.vDepth * stepDt;
      eel.headingRad = Math.atan2(eel.vDepth * 5.0, eel.vx || eel.side * 12);

      if (eel.depthM >= ep.haloclineDepthM + 0.15) {
        eel.shockLevel = Math.min(1, eel.shockLevel + stepDt * 2.2);
      }
      if (eel.depthM >= ep.haloclineDepthM + 2.1 || eel.phaseTimer >= 2.2) {
        eel.phase = 'spasm';
        eel.phaseTimer = 0;
        eel.shockLevel = 1.0;
        ep.waveDisturbance = Math.min(1.4, ep.waveDisturbance + 0.72);
      }
    } else if (eel.phase === 'spasm') {
      eel.shockLevel = 1.0;
      eel.vx = Math.sin(eel.phaseTimer * 18.0 + eel.id) * 18;
      eel.vDepth = Math.cos(eel.phaseTimer * 14.0) * 0.9;
      eel.x += eel.vx * stepDt;
      eel.depthM = Math.max(
        ep.haloclineDepthM + 1.1,
        Math.min(ep.seafloorDepth - 1.2, eel.depthM + eel.vDepth * stepDt)
      );
      eel.headingRad = Math.sin(eel.phaseTimer * 12.0) * 0.95;

      if (eel.phaseTimer >= 1.75) {
        eel.phase = 'recoil';
        eel.phaseTimer = 0;
        eel.side = eel.x >= 0 ? 1 : -1;
        ep.waveDisturbance = Math.min(1.45, ep.waveDisturbance + 0.65);
        eelRecoilEvent = true;
      }
    } else if (eel.phase === 'recoil') {
      eel.vx = eel.side * 52;
      eel.vDepth = -6.8;
      eel.x += eel.vx * stepDt;
      eel.depthM += eel.vDepth * stepDt;
      eel.headingRad = Math.atan2(eel.vDepth * 4.2, eel.vx);
      if (eel.depthM < ep.haloclineDepthM) {
        eel.shockLevel = Math.max(0.25, eel.shockLevel - stepDt * 0.55);
      }
      if (eel.depthM <= ep.haloclineDepthM - 6.8 || eel.phaseTimer >= 1.8) {
        eel.phase = 'recover';
        eel.phaseTimer = 0;
      }
    } else {
      eel.vx *= Math.exp(-stepDt * 1.1);
      eel.vDepth *= Math.exp(-stepDt * 1.8);
      eel.x += eel.vx * stepDt;
      eel.depthM += eel.vDepth * stepDt;
      eel.shockLevel = Math.max(0, eel.shockLevel - stepDt * 0.65);
      eel.headingRad = Math.atan2(eel.vDepth * 2.0, eel.vx || eel.side * 10);
      if (eel.phaseTimer >= 2.2) {
        eel.phase = 'patrol';
        eel.phaseTimer = 0;
      }
    }
  }

  // 3. Update rim-grazing Munidopsis squat lobsters / crabs
  for (const crab of ep.rimCrabs) {
    crab.walkPhase += stepDt * (2.6 + ep.waveDisturbance * 2.2);
    const edgeWave = computeHaloclineWaveOffsetPx(
      crab.side * (ep.poolHalfWidthPx - 14),
      ep.wavePhase,
      ep.waveDisturbance,
      ep.poolHalfWidthPx
    );
    const waveThreat = clamp01((-edgeWave + ep.waveDisturbance * 2.8) / 6.5);
    crab.retreatProgress += (waveThreat - crab.retreatProgress) * Math.min(1, stepDt * 3.8);
    crab.x =
      crab.homeX + crab.side * crab.retreatProgress * 22 + Math.sin(crab.walkPhase * 0.45) * 4.5;
    crab.depthM =
      ep.haloclineDepthM - (crab.id % 2 === 0 ? 1.05 : 2.3) - crab.retreatProgress * 0.85;
  }

  // 4. Update rising CH₄ methane seep bubbles escaping the oxygenated rim
  for (const b of ep.methaneBubbles) {
    b.wobblePhase += stepDt * 2.8;
    b.depthM -= b.riseSpeedMps * stepDt;
    b.x += Math.sin(b.wobblePhase) * 6.5 * stepDt;
    if (b.depthM < ep.haloclineDepthM - 18.5) {
      b.depthM = ep.haloclineDepthM - 0.6 - (b.id % 3) * 0.35;
      b.x = b.originSide * (ep.poolHalfWidthPx + 14 + (b.id % 5) * 22);
    }
  }

  // 5. Update visiting abyssal "Big Boys" (Sleeper/Sixgill Shark & "Head-Foot" Deep-Sea Squid)
  for (const pred of ep.predators) {
    pred.shockFlash = Math.max(0, pred.shockFlash - stepDt * 0.72);
    pred.inkPuffAlpha = Math.max(0, pred.inkPuffAlpha - stepDt * 0.38);

    if (pred.kind === 'shark') {
      // Ch 1 patrol + accidental tail-graze jolt (t = 4..23 s), then calm high patrol in Ch 4 (t = 76..95 s)
      if (!pred.active && ep.elapsed >= 4.0 && ep.elapsed < 23.0) {
        pred.active = true;
        pred.x = -380;
        pred.depthM = ep.haloclineDepthM - 13.5;
        pred.vx = 42;
        pred.vDepth = 0;
        pred.phase = 'patrol';
        pred.phaseTimer = 0;
      } else if (!pred.active && ep.elapsed >= 76.0 && pred.hasDipped) {
        pred.active = true;
        pred.x = 390;
        pred.depthM = ep.haloclineDepthM - 16.5;
        pred.vx = -34;
        pred.vDepth = 0;
        pred.phase = 'patrol';
        pred.phaseTimer = 0;
      }
      if (!pred.active) continue;

      pred.phaseTimer += stepDt;
      pred.swimPhase += stepDt * (pred.phase === 'fleeing' ? 6.4 : 2.8);

      if (pred.phase === 'patrol') {
        pred.x += pred.vx * stepDt;
        const cruiseDepth =
          ep.elapsed < 24
            ? ep.haloclineDepthM - 11.5 + Math.sin(ep.elapsed * 0.7) * 1.4
            : ep.haloclineDepthM - 16.5 + Math.sin(ep.elapsed * 0.55) * 1.2;
        pred.vDepth = (cruiseDepth - pred.depthM) * 1.4;
        pred.depthM += pred.vDepth * stepDt;
        pred.headingRad = Math.atan2(pred.vDepth * 3.5, pred.vx);

        // In Ch 1 near center of pool, curiosity pulls the shark low enough to graze its tail/fin on the brine!
        if (!pred.hasDipped && ep.elapsed >= 13.5 && Math.abs(pred.x) < 90) {
          pred.phase = 'dipping';
          pred.phaseTimer = 0;
        }
      } else if (pred.phase === 'dipping') {
        pred.vx = 36;
        pred.vDepth = 3.8;
        pred.x += pred.vx * stepDt;
        pred.depthM += pred.vDepth * stepDt;
        pred.headingRad = Math.atan2(pred.vDepth * 3.8, pred.vx);

        if (pred.depthM >= ep.haloclineDepthM - 2.4) {
          pred.hasDipped = true;
          pred.phase = 'shocked';
          pred.phaseTimer = 0;
          pred.shockFlash = 1.0;
          ep.waveDisturbance = Math.min(1.25, ep.waveDisturbance + 0.48);
          predatorShockEvent = 'shark';
        }
      } else if (pred.phase === 'shocked') {
        pred.vx = 54;
        pred.vDepth = -4.2;
        pred.x += pred.vx * stepDt;
        pred.depthM += pred.vDepth * stepDt;
        pred.headingRad = Math.atan2(pred.vDepth * 4.0, pred.vx);
        if (pred.phaseTimer >= 0.75) {
          pred.phase = 'fleeing';
          pred.phaseTimer = 0;
        }
      } else {
        pred.vx = 78;
        pred.vDepth = -2.8;
        pred.x += pred.vx * stepDt;
        pred.depthM = Math.max(ep.haloclineDepthM - 22, pred.depthM + pred.vDepth * stepDt);
        pred.headingRad = Math.atan2(pred.vDepth * 3.0, pred.vx);
      }

      if (Math.abs(pred.x) > 460) {
        pred.active = false;
      }
    } else {
      // Deep-Sea Squid ("Head-Foot" tentacle dip in Ch 2, t = 33..47 s!)
      if (!pred.active && !pred.hasDipped && ep.elapsed >= 33.0 && ep.elapsed < 46.0) {
        pred.active = true;
        pred.x = 370;
        pred.depthM = ep.haloclineDepthM - 11.5;
        pred.vx = -48;
        pred.vDepth = 0;
        pred.phase = 'patrol';
        pred.phaseTimer = 0;
        pred.tentacleReachPx = 0;
      }
      if (!pred.active) continue;

      pred.phaseTimer += stepDt;
      pred.swimPhase += stepDt * (pred.phase === 'fleeing' ? 9.5 : 3.6);

      if (pred.phase === 'patrol') {
        pred.x += pred.vx * stepDt;
        const targetD = ep.haloclineDepthM - 9.2 + Math.sin(ep.elapsed * 1.4) * 0.8;
        pred.vDepth = (targetD - pred.depthM) * 2.0;
        pred.depthM += pred.vDepth * stepDt;
        pred.headingRad = Math.atan2(pred.vDepth * 3.0, pred.vx);

        // Slow over the floating carcass and lower its two feeding tentacles ("head-foot"!)
        if (!pred.hasDipped && pred.x <= 72) {
          pred.phase = 'dipping';
          pred.phaseTimer = 0;
        }
      } else if (pred.phase === 'dipping') {
        pred.vx += (-10 - pred.vx) * Math.min(1, stepDt * 3.0);
        pred.vDepth = 1.9;
        pred.x += pred.vx * stepDt;
        pred.depthM = Math.min(ep.haloclineDepthM - 4.8, pred.depthM + pred.vDepth * stepDt);
        pred.tentacleReachPx = Math.min(48, pred.tentacleReachPx + stepDt * 24);
        pred.headingRad = Math.PI - 0.25;

        // Tentacle tips break the 165 PSU halocline -> SHOCK OF ITS LIFE!
        if (pred.tentacleReachPx >= 40 && pred.depthM >= ep.haloclineDepthM - 5.4) {
          pred.hasDipped = true;
          pred.phase = 'shocked';
          pred.phaseTimer = 0;
          pred.shockFlash = 1.0;
          pred.inkPuffAlpha = 0.95;
          pred.inkPuffX = pred.x - 10;
          pred.inkPuffDepthM = ep.haloclineDepthM - 3.0;
          ep.waveDisturbance = Math.min(1.35, ep.waveDisturbance + 0.56);
          predatorShockEvent = 'squid';
        }
      } else if (pred.phase === 'shocked') {
        // Snap tentacles back + chromatophore strobe before rocketing away
        pred.tentacleReachPx = Math.max(0, pred.tentacleReachPx - stepDt * 120);
        pred.vx = 45;
        pred.vDepth = -5.5;
        pred.x += pred.vx * stepDt;
        pred.depthM += pred.vDepth * stepDt;
        pred.headingRad = Math.atan2(pred.vDepth * 4.0, pred.vx);
        if (pred.phaseTimer >= 0.45) {
          pred.phase = 'fleeing';
          pred.phaseTimer = 0;
        }
      } else {
        // Jet-propulsion escape diagonally upward!
        pred.tentacleReachPx = 0;
        pred.vx = 135;
        pred.vDepth = -6.8;
        pred.x += pred.vx * stepDt;
        pred.depthM += pred.vDepth * stepDt;
        pred.headingRad = Math.atan2(pred.vDepth * 3.5, pred.vx);
      }

      if (Math.abs(pred.x) > 480 || pred.depthM < ep.haloclineDepthM - 36) {
        pred.active = false;
      }
    }
  }

  return { chapterChanged, chapter, bounceEvent, eelPlungeEvent, eelRecoilEvent, predatorShockEvent };
}

function smoothRange(a: number, b: number, x: number): number {
  if (b <= a) return x >= a ? 1 : 0;
  return smoothstep01((x - a) / (b - a));
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Initializes Episode 8: Deep-Sea Barreleye Fish ("The Glass-Domed Thief")
 * anchored at `anchorX` in the 600–800 m twilight-midnight boundary.
 */
export function createBarreleyeState(anchorX: number, baseDepthM = 700): BarreleyeState {
  const state: BarreleyeState = {
    kind: 'barreleye_thief',
    elapsed: 0,
    duration: storyClockDuration('barreleye_thief', 96),
    storyTimeSec: 0,
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    baseDepthM,
    pressureAtm: Math.round(1 + baseDepthM / 10),
    localTempC: 4.5,
    blueLightFraction: computeBlueAttenuation(baseDepthM + 20),
    domeSweep: 0,
    scanConeAlpha: 0,
    snareAlarm: 0,
    shieldHit: 0,
    captureGlint: 0,
    strikePos: 0,
    siphonophoreX: anchorX + 540,
    siphonophoreDepthM: baseDepthM - 34,
    siphSpanPx: 560,
    bellCount: 20,
    snareBellIdx: 11,
    guardBellIdx: 9,
    preyX: anchorX + 165,
    preyDepthM: baseDepthM - 5,
    preyEaten: false,
    snareTriggered: false,
    snatchTriggered: false,
    deflectTriggered: false,
    fishX: anchorX - 54,
    fishDepthM: baseDepthM + 20,
    bodyPitchRad: 0,
    eyeLocalAngleRad: -Math.PI * 0.5,
    eyeWorldX: anchorX - 24,
    eyeWorldDepthM: baseDepthM + 18,
    eyePitchDeg: 90,
    bodyPitchDeg: 0,
    phaseLabel: '475 nm Skylight • 90° Up',
  };
  stepBarreleyeEpisode(state, 0);
  return state;
}

/**
 * Advances Episode 8 across its 4 chapters & harmonized 4-WOW sub-beats:
 *   - Ch 1 (0–24 s): Nostril misdirection -> 475 nm dome reveal -> siphonophore chandelier arrival
 *   - Ch 2 (24–48 s): Copepod snare ripple -> green-lens 475 nm silhouette filter cone
 *   - Ch 3 (48–72 s): Gimbal lock (90° -> 0°) -> parting-tentacle snatch -> nematocyst dome deflection
 *   - Ch 4 (72–96 s): Clean exit & reset (0° -> 90° upward scan)
 */
export function stepBarreleyeEpisode(
  ep: BarreleyeState,
  dt: number
): {
  chapterChanged: boolean;
  chapter: 0 | 1 | 2 | 3;
  snareEvent: boolean;
  snatchEvent: boolean;
  deflectEvent: boolean;
  completed: boolean;
} {
  const prevChapter = ep.chapter;
  const safeDt = Math.max(0, dt);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + safeDt);
  // Beats below are on the storyboard clock (stretched to fit the narration; see EPISODE_STORY_CLOCKS)
  const t = getEpisodeStoryTime(ep);
  ep.storyTimeSec = t;

  const newChapter: 0 | 1 | 2 | 3 = t < 24 ? 0 : t < 48 ? 1 : t < 72 ? 2 : 3;
  ep.chapter = newChapter;
  const chapterChanged = newChapter !== prevChapter;
  if (ep.elapsed >= ep.duration - 1e-6) {
    ep.elapsed = ep.duration;
    ep.completed = true;
  }

  const pxPerM = 4.5;
  // Siphonophore chandelier enters Beat 1C (14..24 s), lingers Ch 2–3, drifts left Ch 4 (76..95 s)
  const enterT = smoothRange(14, 24, t);
  const exitT = smoothRange(76, 95, t);
  ep.siphonophoreX =
    lerpNum(ep.anchorX + 540, ep.anchorX + 10, enterT) - exitT * 980;
  ep.siphonophoreDepthM = ep.baseDepthM - 34 + (Math.sin(t * 0.7) * 7) / pxPerM;

  const siphStartX = ep.siphonophoreX - ep.siphSpanPx * 0.5;
  const snareFrac = ep.snareBellIdx / (ep.bellCount - 1);
  const snareBellX = siphStartX + snareFrac * ep.siphSpanPx;
  const snareBellDepthM =
    ep.siphonophoreDepthM + (Math.sin(snareFrac * 4.6 + t * 0.85) * 14) / pxPerM;

  // Copepod drift -> snare -> reel upward -> snatched at t = 60.5 s
  const snareT = smoothRange(24, 28, t);
  const reelT = smoothRange(28, 34, t);
  const preyStartX = snareBellX + 115;
  const preyStartDepthM = snareBellDepthM + 132 / pxPerM;
  const preyHookX = snareBellX + Math.sin(t * 1.4) * 5;
  const preyHookDepthM =
    snareBellDepthM + (lerpNum(128, 96, reelT) + Math.sin(t * 2.1) * 3) / pxPerM;

  ep.preyX = lerpNum(preyStartX, preyHookX, snareT);
  ep.preyDepthM = lerpNum(preyStartDepthM, preyHookDepthM, snareT);

  let snareEvent = false;
  if (!ep.snareTriggered && t >= 25.5) {
    ep.snareTriggered = true;
    snareEvent = true;
  }

  let snatchEvent = false;
  if (!ep.snatchTriggered && t >= 60.5) {
    ep.snatchTriggered = true;
    ep.preyEaten = true;
    snatchEvent = true;
  }

  let deflectEvent = false;
  if (!ep.deflectTriggered && t >= 64.5) {
    ep.deflectTriggered = true;
    deflectEvent = true;
  }

  // Barreleye hover -> approach & heist -> smooth return
  const hoverX = ep.anchorX - 54;
  const hoverDepthM = ep.baseDepthM + 20 + (Math.sin(t * 1.15) * 6) / pxPerM;
  ep.strikePos = smoothRange(55.5, 60.2, t) * (1 - smoothRange(62.5, 76, t));
  const strikeX = preyHookX - 58;
  const strikeDepthM = preyHookDepthM + 12.5;
  ep.fishX = lerpNum(hoverX, strikeX, ep.strikePos);
  ep.fishDepthM = lerpNum(hoverDepthM, strikeDepthM, ep.strikePos);

  // Body pitches nose-up during Ch 3 heist (48.5..55.5 s), levels in Ch 4 (72.5..81.5 s)
  const pitchUp = smoothRange(48.5, 55.5, t) * (1 - smoothRange(72.5, 81.5, t));
  ep.bodyPitchRad = -0.73 * pitchUp;
  ep.bodyPitchDeg = Math.round((-ep.bodyPitchRad * 180) / Math.PI);

  // Gimbal eye lock: stays ~90° upward in Ch 1-2, counter-rotates 90° -> 0° during heist, resets Ch 4
  const eyeOffsetLocalX = 30;
  const eyeOffsetLocalY = -10;
  ep.eyeWorldX =
    ep.fishX +
    Math.cos(ep.bodyPitchRad) * eyeOffsetLocalX -
    Math.sin(ep.bodyPitchRad) * eyeOffsetLocalY;
  ep.eyeWorldDepthM =
    ep.fishDepthM +
    (Math.sin(ep.bodyPitchRad) * eyeOffsetLocalX +
      Math.cos(ep.bodyPitchRad) * eyeOffsetLocalY) /
      pxPerM;

  const gimbalBlend = smoothRange(48.5, 55.5, t) * (1 - smoothRange(75.5, 83.5, t));
  const trackBias = smoothRange(34, 38, t) * (1 - smoothRange(48, 52, t)) * 0.14;
  const worldAimToPrey = Math.atan2(
    (ep.preyDepthM - ep.eyeWorldDepthM) * pxPerM,
    ep.preyX - ep.eyeWorldX
  );
  const worldGaze = lerpNum(-Math.PI * 0.5 + trackBias, worldAimToPrey, gimbalBlend);
  ep.eyeLocalAngleRad = Math.max(-Math.PI * 0.5, Math.min(0.14, worldGaze - ep.bodyPitchRad));
  ep.eyePitchDeg = Math.round(
    Math.max(0, Math.min(1, -ep.eyeLocalAngleRad / (Math.PI * 0.5))) * 90
  );

  // Effect envelopes
  ep.domeSweep = smoothRange(10, 13, t) * (1 - smoothRange(14, 16.5, t));
  ep.scanConeAlpha = smoothRange(34, 37, t) * (1 - smoothRange(49, 53, t));
  ep.snareAlarm = smoothRange(25, 26.5, t) * (1 - smoothRange(31.5, 34.5, t));
  ep.shieldHit = smoothRange(64, 65.2, t) * (1 - smoothRange(68.8, 70.8, t));
  ep.captureGlint = smoothRange(60.3, 60.7, t) * (1 - smoothRange(61.1, 62.2, t));
  ep.blueLightFraction = computeBlueAttenuation(ep.fishDepthM);
  ep.pressureAtm = Math.round(1 + ep.fishDepthM / 10);

  ep.phaseLabel =
    t < 10
      ? 'Nostril Illusion • 90° Up'
      : t < 16
        ? '475 nm Dome Reveal'
        : t < 24
          ? '10 m Siphonophore Drift'
          : t < 34
            ? 'Copepod Snare Ripple'
            : t < 48
              ? 'Green-Lens 475 nm Filter'
              : t < 56
                ? 'Gimbal Lock • 90° → 0°'
                : t < 64
                  ? 'Tentacle Heist Snatch'
                  : t < 72
                    ? 'Dome Deflected Venom!'
                    : '90° Upward Scan Reset';

  return {
    chapterChanged,
    chapter: newChapter,
    snareEvent,
    snatchEvent,
    deflectEvent,
    completed: ep.completed,
  };
}

/**
 * Plain dynamic pressure of a fin tip moving through seawater, q = ½ρv² (atm).
 * At the fastest tail-slap Oliver et al. (2013) filmed (21.8 m/s) this is ≈ 2.4 atm, *below* the
 * ≈ 3.2 atm ambient pressure at 22 m. The bubbles they saw at the tail tip therefore need a further,
 * unmeasured low-pressure drop in the tip vortex core; the paper only says pressure *may* fall below
 * vapour pressure. This value is used by tests and explainers only, never as a cavitation claim.
 */
export function computeTipDynamicPressureAtm(tipSpeedMps: number): number {
  const v = Math.max(0, tipSpeedMps);
  const rho = 1025; // kg/m^3 seawater
  return Number(((0.5 * rho * v * v) / 101325).toFixed(2));
}

/** Pelagic thresher total length drawn on screen (m): mean PCL 1.55 m × ~2 (Oliver et al., 2013, Table 1). */
export const THRESHER_SHARK_TL_M = 3.1;
/** In-situ sardine length (m): 11.588 ± 0.142 cm, n = 56 (Oliver et al., 2013, Methods). */
export const THRESHER_SARDINE_LEN_M = 0.116;
/** Shark sprite length in local drawing units (snout +76 → caudal base −66 → 9 × 17.5 tail ≈ 300). */
export const THRESHER_SHARK_LOCAL_TL = 300;
/** Fastest tail-tip speed filmed (m/s); strike-phase mean was 14.03 m/s (Oliver et al., 2013). */
export const THRESHER_PEAK_TIP_SPEED_MPS = 21.8;

/** Fixed stage positions (metres from the stage focus, +y = deeper). */
const THRESHER_BALL_XM = 1.3;
const THRESHER_BALL_YM = 0.2;
const THRESHER_STRIKE_XM = 0.0;
const THRESHER_STRIKE_YM = 0.45;
/**
 * Horizontal stage extent the lens must fit, measured over the whole episode: the Ch 1 tail tip
 * (≈ −4.3 m) → the Ch 4 tail tip when the shark turns back to face left (≈ +2.9 m).
 */
const THRESHER_STAGE_MIN_XM = -4.4;
const THRESHER_STAGE_MAX_XM = 2.95;
const THRESHER_TAIL_SEG_LEN = 17.5;
const THRESHER_TAIL_SEGS = 9;
const THRESHER_CAUDAL_BASE_LOCAL_X = -66;

export interface ThresherLens {
  /** Close-up lens scale (screen px per real metre). Independent of the global 4.5 px/m depth scale. */
  pxPerM: number;
  /** Screen position of the stage focus (the bait ball's home, at the episode's base depth). */
  focusX: number;
  focusY: number;
}

/**
 * Episode-local close-up lens: the shark fills ~38% of the width on desktop (≥ 768 px) and up to 55%
 * on mobile, capped so the whole stage (resting tail tip → far edge of the ball) stays on screen.
 */
export function computeThresherLens(viewportWidth: number, viewportHeight: number): ThresherLens {
  const w = Math.max(320, viewportWidth);
  const h = Math.max(320, viewportHeight);
  const frac = w >= 768 ? 0.38 : 0.55;
  const span = THRESHER_STAGE_MAX_XM - THRESHER_STAGE_MIN_XM;
  const pxPerM = Math.min((w * frac) / THRESHER_SHARK_TL_M, (w - 24) / span);
  const stageCenterXM = (THRESHER_STAGE_MIN_XM + THRESHER_STAGE_MAX_XM) * 0.5;
  // Desktop: focus a little below centre so the overhead whip arc clears the top HUD and replay pill.
  // Mobile: the Story Dock covers the lower third, so the stage sits higher.
  const focusY = h * (w >= 768 ? 0.53 : 0.42);
  return { pxPerM, focusX: w * 0.5 - stageCenterXM * pxPerM, focusY };
}

/**
 * Shared 9-segment scythe-tail chain in shark-local drawing units (caudal base first, tip last).
 * Used by the renderer (with ambient sway) and by hit-testing / spotlights (sway = 0), so they agree.
 */
export function computeThresherTailLocalPoints(
  coil: number,
  whipProgress: number,
  swimSway = 0
): Array<[number, number]> {
  let px = THRESHER_CAUDAL_BASE_LOCAL_X;
  let py = 0;
  const pts: Array<[number, number]> = [[px, py]];
  const baseAngle = Math.PI + coil * 0.18 + whipProgress * 1.72 + swimSway;
  for (let i = 1; i <= THRESHER_TAIL_SEGS; i++) {
    const f = i / THRESHER_TAIL_SEGS;
    const lag = whipProgress > 0 && whipProgress < 1 ? Math.sin(whipProgress * Math.PI) * f * 0.55 : 0;
    const ang = baseAngle + f * (0.34 + whipProgress * 0.42) - lag;
    px += Math.cos(ang) * THRESHER_TAIL_SEG_LEN;
    py += Math.sin(ang) * THRESHER_TAIL_SEG_LEN;
    pts.push([px, py]);
  }
  return pts;
}

/** Maps a shark-local point (drawing units) to stage metres for a given pose. */
function thresherLocalToStage(
  lx: number,
  ly: number,
  sharkXM: number,
  sharkYM: number,
  pitchRad: number,
  facing: 1 | -1
): { xM: number; yM: number } {
  const m = THRESHER_SHARK_TL_M / THRESHER_SHARK_LOCAL_TL;
  const c = Math.cos(pitchRad);
  const s = Math.sin(pitchRad);
  return {
    xM: sharkXM + (lx * c - ly * s) * m * facing,
    yM: sharkYM + (lx * s + ly * c) * m,
  };
}

export interface ThresherScreenLayout {
  lens: ThresherLens;
  /** Shark-local drawing units → screen px. */
  sharkScale: number;
  sharkX: number;
  sharkY: number;
  tipX: number;
  tipY: number;
  /** Middle of the scythe tail (segment 5 of 9): a spotlight anchor that stays on screen. */
  midTailX: number;
  midTailY: number;
  bubbleX: number;
  bubbleY: number;
  strikeX: number;
  strikeY: number;
  ballX: number;
  ballY: number;
  ballRadiusPx: number;
  sardineLenPx: number;
}

/** Single screen-space layout for drawing, hit-testing, spotlights, and popups. */
export function computeThresherScreenLayout(
  ep: Pick<
    ThresherWhipState,
    | 'sceneWidthPx'
    | 'sceneHeightPx'
    | 'sharkXM'
    | 'sharkYM'
    | 'sharkPitchRad'
    | 'sharkFacing'
    | 'coil'
    | 'whipProgress'
    | 'bubbleXM'
    | 'bubbleYM'
    | 'strikeZoneXM'
    | 'strikeZoneYM'
    | 'baitballXM'
    | 'baitballYM'
    | 'baitballRadiusM'
  >,
  swimSway = 0
): ThresherScreenLayout {
  const lens = computeThresherLens(ep.sceneWidthPx, ep.sceneHeightPx);
  const P = lens.pxPerM;
  const toX = (xM: number) => lens.focusX + xM * P;
  const toY = (yM: number) => lens.focusY + yM * P;
  const tail = computeThresherTailLocalPoints(ep.coil, ep.whipProgress, swimSway);
  const tipLocal = tail[tail.length - 1]!;
  const tip = thresherLocalToStage(tipLocal[0], tipLocal[1], ep.sharkXM, ep.sharkYM, ep.sharkPitchRad, ep.sharkFacing);
  const midLocal = tail[Math.floor(tail.length / 2)]!;
  const mid = thresherLocalToStage(midLocal[0], midLocal[1], ep.sharkXM, ep.sharkYM, ep.sharkPitchRad, ep.sharkFacing);
  return {
    lens,
    sharkScale: (THRESHER_SHARK_TL_M * P) / THRESHER_SHARK_LOCAL_TL,
    sharkX: toX(ep.sharkXM),
    sharkY: toY(ep.sharkYM),
    tipX: toX(tip.xM),
    tipY: toY(tip.yM),
    midTailX: toX(mid.xM),
    midTailY: toY(mid.yM),
    bubbleX: toX(ep.bubbleXM),
    bubbleY: toY(ep.bubbleYM),
    strikeX: toX(ep.strikeZoneXM),
    strikeY: toY(ep.strikeZoneYM),
    ballX: toX(ep.baitballXM),
    ballY: toY(ep.baitballYM),
    ballRadiusPx: ep.baitballRadiusM * P,
    sardineLenPx: THRESHER_SARDINE_LEN_M * P,
  };
}

/** Inverts the shared `depthToScreenY` mapping so lens screen points can feed world-space popups & spotlights. */
export function thresherScreenToWorld(
  sx: number,
  sy: number,
  camera: { cameraX: number; cameraDepth: number; pxPerMeter: number },
  viewportHeight: number
): { x: number; depth: number } {
  const ppm = Math.max(1e-6, camera.pxPerMeter);
  return { x: camera.cameraX + sx, depth: camera.cameraDepth + (sy - viewportHeight * 0.44) / ppm };
}

export interface ThresherStrikeKinematics {
  coil: number;
  whipProgress: number;
  post: number;
  pitchRad: number;
  pectoralFlare: number;
  tipSpeedMps: number;
  tipSpeedKmh: number;
  cavitationAlpha: number;
  shockwaveProgress: number;
  scatterAmt: number;
}

/**
 * Pure parametric strike evaluator shared identically by Ch 3a (1.0× Full-Speed)
 * and Ch 3b (0.25× Documentary Instant Replay) so zero frame-recording buffer is needed.
 *   strikeU ∈ [0.00, 0.30): pectoral brake, nose-down pitch, dorsal elastic coil
 *   strikeU ∈ [0.30, 0.46): explosive overhead bullwhip snap (~0.4 s at 1.0×; strike phase 0.39 s, Oliver et al. 2013)
 *   strikeU ∈ [0.46, 1.00]: tail-tip bubble plume, water ripple & baitball scatter
 */
export function evaluateThresherStrike(strikeU: number): ThresherStrikeKinematics {
  const u = Math.max(0, Math.min(1, strikeU));
  const coil = Math.max(0, Math.min(1, u / 0.3));
  const whipRaw = Math.max(0, Math.min(1, (u - 0.3) / 0.16));
  const whipProgress =
    whipRaw < 0.5 ? 2 * whipRaw * whipRaw : 1 - Math.pow(-2 * whipRaw + 2, 2) / 2;
  const post = Math.max(0, Math.min(1, (u - 0.44) / 0.56));
  const pitchRad = 0.18 + coil * 0.44 - post * 0.16;
  const pectoralFlare = Math.max(0, Math.min(1, coil * (1 - post * 0.65)));

  const tipSpeedMps =
    whipRaw > 0 && whipRaw < 1
      ? Number((9.5 + Math.sin(whipRaw * Math.PI) * (THRESHER_PEAK_TIP_SPEED_MPS - 9.5)).toFixed(1))
      : u >= 0.44
        ? THRESHER_PEAK_TIP_SPEED_MPS
        : 5.0;
  const tipSpeedKmh = Math.round(tipSpeedMps * 3.6);
  const cavitationAlpha =
    u > 0.36 ? Math.max(0, Math.sin(Math.max(0, Math.min(1, (u - 0.36) / 0.64)) * Math.PI)) : 0;
  const shockwaveProgress = u > 0.4 ? Math.max(0, Math.min(1, (u - 0.4) / 0.6)) : 0;
  const scatterAmt = u > 0.42 ? Math.max(0, Math.min(1, (u - 0.42) / 0.25)) : 0;

  return {
    coil,
    whipProgress,
    post,
    pitchRad,
    pectoralFlare,
    tipSpeedMps,
    tipSpeedKmh,
    cavitationAlpha,
    shockwaveProgress,
    scatterAmt,
  };
}

/**
 * Initializes Episode 9: Pelagic Thresher Shark ("The Underwater Bullwhip")
 * at 22 m (3.2 atm, 22.0°C), inside the 10–25 m water column where Oliver et al. (2013) filmed.
 * Actors live in stage metres around a fixed focus and are drawn through the close-up lens
 * (`computeThresherLens`), so the 3.1 m shark and 11.6 cm sardines keep their true proportions.
 */
export function createThresherWhipState(
  anchorX: number,
  baseDepthM = 22,
  viewportWidth?: number,
  viewportHeight?: number
): ThresherWhipState {
  const state: ThresherWhipState = {
    kind: 'thresher_whip',
    elapsed: 0,
    duration: 90,
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    baseDepthM,
    pressureAtm: Number((1 + baseDepthM / 10).toFixed(1)),
    localTempC: 22.0,
    sceneWidthPx: Math.round(Math.max(320, viewportWidth ?? anchorX / 0.56)),
    sceneHeightPx: Math.round(Math.max(320, viewportHeight ?? 800)),
    ch3Beat: 'none',
    replayActive: false,
    rewindFlash: 0,
    strikeU: 0,
    coil: 0,
    whipProgress: 0,
    pectoralFlare: 0,
    cavitationAlpha: 0,
    shockwaveProgress: 0,
    scatterAmt: 0,
    tipSpeedMps: 4.5,
    tipSpeedKmh: 16,
    sharkXM: -1.1,
    sharkYM: 0.3,
    sharkDepthM: baseDepthM,
    sharkPitchRad: 0.04,
    sharkFacing: 1,
    bubbleXM: 0,
    bubbleYM: 0,
    strikeZoneXM: 0,
    strikeZoneYM: 0,
    baitballXM: THRESHER_BALL_XM,
    baitballYM: THRESHER_BALL_YM,
    baitballRadiusM: 1.1,
    stunnedCount: 0,
    harvestedCount: 0,
    fullSpeedCrackTriggered: false,
    rewindTriggered: false,
    slowMoBoomTriggered: false,
    phaseLabel: 'Circling the Bait Ball • 22 m',
  };
  stepThresherWhipEpisode(state, 0);
  return state;
}

/** Ch 1 circling orbit around the bait ball (stage metres). */
function thresherCh1Pose(t: number): { xM: number; yM: number; pitch: number } {
  return {
    xM: -1.6 + Math.cos(t * 0.72) * 0.5,
    yM: 0.2 + Math.sin(t * 0.72) * 0.45,
    pitch: Math.cos(t * 0.72) * 0.16,
  };
}

/** Ch 4 harvest loop (stage metres); `harvestT` runs 0 → 1 over 68–90 s. */
function thresherCh4Pose(harvestT: number): { xM: number; yM: number; pitch: number; facing: 1 | -1 } {
  return {
    xM: -0.3 + Math.sin(harvestT * Math.PI * 1.45) * 0.9,
    yM: 0.1 + Math.cos(harvestT * Math.PI * 2.1) * 0.45,
    pitch: Math.sin(harvestT * Math.PI * 2.1) * -0.14,
    facing: Math.cos(harvestT * Math.PI * 1.45) >= 0 ? 1 : -1,
  };
}

/**
 * Stage position (m) of the tail tip at strike clock `u`, with the shark parked at its strike spot.
 * u = 0.38 is peak tip speed at the top of the arc (where Oliver et al. saw bubbles form);
 * u = 0.46 is the end of the whip, where the tip sweeps into the near edge of the ball.
 */
export function computeThresherStrikeTipStageM(u: number): { xM: number; yM: number } {
  const k = evaluateThresherStrike(u);
  const tail = computeThresherTailLocalPoints(k.coil, k.whipProgress);
  const tip = tail[tail.length - 1]!;
  return thresherLocalToStage(tip[0], tip[1], THRESHER_STRIKE_XM, THRESHER_STRIKE_YM, k.pitchRad, 1);
}

/** Bubble plume (top of the arc, peak speed) and strike zone (tip enters the ball): fixed, since the shark is parked. */
const THRESHER_BUBBLE_STAGE_M = computeThresherStrikeTipStageM(0.38);
const THRESHER_STRIKE_ZONE_STAGE_M = computeThresherStrikeTipStageM(0.46);

/** Fixed bait-ball home on the stage (m) and its compressed radius after Ch 1. */
export const THRESHER_BALL_STAGE_M = { xM: THRESHER_BALL_XM, yM: THRESHER_BALL_YM, compressedRadiusM: 0.8 };

/**
 * Advances Episode 9 across its 4 chapters & Ch 3 Full-Speed -> 0.25× Slow-Mo Replay sequence:
 *   - Ch 1 (0–20 s): Circling a dense sardine ball (1.1 m → 0.8 m radius)
 *   - Ch 2 (20–42 s): Lunge -> pectoral stall -> nose-down spine coil
 *   - Ch 3 (42–68 s): Beat 3a Full-Speed 1.0× Whip-Crack -> Rewind -> Beat 3b 0.25× Slow-Mo Replay -> Beat 3c Live
 *   - Ch 4 (68–90 s): Ball scatters while the shark loops back to collect stunned sardines
 */
export function stepThresherWhipEpisode(
  ep: ThresherWhipState,
  dt: number
): {
  chapterChanged: boolean;
  chapter: 0 | 1 | 2 | 3;
  fullSpeedCrackEvent: boolean;
  rewindStarted: boolean;
  slowMoBoomEvent: boolean;
  completed: boolean;
} {
  const prevChapter = ep.chapter;
  const safeDt = Math.max(0, dt);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + safeDt);
  const t = ep.elapsed;

  const newChapter: 0 | 1 | 2 | 3 = t < 20 ? 0 : t < 42 ? 1 : t < 68 ? 2 : 3;
  ep.chapter = newChapter;
  const chapterChanged = newChapter !== prevChapter;
  if (t >= ep.duration - 1e-6) {
    ep.elapsed = ep.duration;
    ep.completed = true;
  }

  ep.baitballXM = THRESHER_BALL_XM;
  ep.baitballYM = THRESHER_BALL_YM;
  ep.ch3Beat = 'none';
  ep.replayActive = false;
  ep.rewindFlash = 0;

  let fullSpeedCrackEvent = false;
  let rewindStarted = false;
  let slowMoBoomEvent = false;

  if (t < 20) {
    // Ch 1: Circling orbits while the sardine ball tightens
    const herdT = t / 20;
    const pose = thresherCh1Pose(t);
    ep.baitballRadiusM = lerpNum(1.1, 0.8, herdT);
    ep.sharkXM = pose.xM;
    ep.sharkYM = pose.yM;
    ep.sharkPitchRad = pose.pitch;
    ep.sharkFacing = 1;
    ep.strikeU = 0;
    ep.coil = 0;
    ep.whipProgress = 0;
    ep.pectoralFlare = 0;
    ep.cavitationAlpha = 0;
    ep.shockwaveProgress = 0;
    ep.scatterAmt = 0;
    ep.tipSpeedMps = 5.2;
    ep.tipSpeedKmh = 19;
    ep.stunnedCount = 0;
    ep.harvestedCount = 0;
    ep.phaseLabel = 'Circling the Bait Ball • 22 m';
  } else if (t < 42) {
    // Ch 2: Lunge toward the ball flank -> pectoral stall -> nose-down elastic coil
    // Exact C0 handoff from Ch 1 (t = 20 s) into Ch 3a (u = 0.28)
    const ch1End = thresherCh1Pose(20);
    const k28 = evaluateThresherStrike(0.28);

    const approachT = smoothRange(20, 29, t);
    const brakeT = smoothRange(29, 36, t);
    const coilT = smoothRange(34, 42, t);
    ep.baitballRadiusM = 0.8;
    ep.sharkXM = lerpNum(ch1End.xM, THRESHER_STRIKE_XM, approachT);
    ep.sharkYM = lerpNum(ch1End.yM, THRESHER_STRIKE_YM, approachT);
    ep.sharkPitchRad = lerpNum(ch1End.pitch, k28.pitchRad, brakeT);
    ep.sharkFacing = 1;
    ep.strikeU = coilT * 0.28;
    ep.coil = lerpNum(0, k28.coil, coilT);
    ep.whipProgress = 0;
    ep.pectoralFlare = lerpNum(0, k28.pectoralFlare, brakeT);
    ep.cavitationAlpha = 0;
    ep.shockwaveProgress = 0;
    ep.scatterAmt = 0;
    ep.tipSpeedMps = Number(lerpNum(9.5, k28.tipSpeedMps, brakeT).toFixed(1));
    ep.tipSpeedKmh = Math.round(ep.tipSpeedMps * 3.6);
    ep.stunnedCount = 0;
    ep.harvestedCount = 0;
    ep.phaseLabel = brakeT < 0.5 ? 'Lunge' : 'Pectoral Stall • Spine Coil';
  } else if (t < 68) {
    // Ch 3: 3-Beat Climax — Beat 3a Full-Speed 1.0x (42-49.5s) -> Rewind (49.5-50s) -> Beat 3b 0.25x Replay (50-62.8s) -> Beat 3c Live (62.8-68s)
    ep.baitballRadiusM = 0.8;
    ep.sharkXM = THRESHER_STRIKE_XM;
    ep.sharkYM = THRESHER_STRIKE_YM;
    ep.sharkFacing = 1;

    if (t < 49.5) {
      ep.ch3Beat = 'full_speed';
      const u = t < 43.5 ? 0.28 : Math.min(1, 0.28 + ((t - 43.5) / 2.6) * 0.72);
      const k = evaluateThresherStrike(u);
      ep.strikeU = u;
      ep.coil = k.coil;
      ep.whipProgress = k.whipProgress;
      ep.pectoralFlare = k.pectoralFlare;
      ep.sharkPitchRad = k.pitchRad;
      ep.tipSpeedMps = k.tipSpeedMps;
      ep.tipSpeedKmh = k.tipSpeedKmh;
      ep.cavitationAlpha = k.cavitationAlpha;
      ep.shockwaveProgress = k.shockwaveProgress;
      ep.scatterAmt = k.scatterAmt;
      ep.stunnedCount = u >= 0.44 ? 6 : 0;
      ep.phaseLabel = u < 0.36 ? '1.0× Full-Speed Strike!' : '~80 km/h Whip-Crack!';

      if (!ep.fullSpeedCrackTriggered && u >= 0.38) {
        ep.fullSpeedCrackTriggered = true;
        fullSpeedCrackEvent = true;
      }
    } else if (t < 50.0) {
      ep.ch3Beat = 'rewind';
      if (!ep.rewindTriggered) {
        ep.rewindTriggered = true;
        rewindStarted = true;
      }
      ep.rewindFlash = Math.sin(((t - 49.5) / 0.5) * Math.PI);
      const k = evaluateThresherStrike(0);
      ep.strikeU = 0;
      ep.coil = k.coil;
      ep.whipProgress = 0;
      ep.pectoralFlare = k.pectoralFlare;
      ep.sharkPitchRad = k.pitchRad;
      ep.tipSpeedMps = k.tipSpeedMps;
      ep.tipSpeedKmh = k.tipSpeedKmh;
      ep.cavitationAlpha = 0;
      ep.shockwaveProgress = 0;
      ep.scatterAmt = 0;
      ep.stunnedCount = 0;
      ep.phaseLabel = '↺ Rewinding Strike…';
    } else if (t < 62.8) {
      ep.ch3Beat = 'slow_mo';
      ep.replayActive = true;
      const u = Math.min(1, (t - 50.0) / 12.8);
      const k = evaluateThresherStrike(u);
      ep.strikeU = u;
      ep.coil = k.coil;
      ep.whipProgress = k.whipProgress;
      ep.pectoralFlare = k.pectoralFlare;
      ep.sharkPitchRad = k.pitchRad;
      ep.tipSpeedMps = k.tipSpeedMps;
      ep.tipSpeedKmh = k.tipSpeedKmh;
      ep.cavitationAlpha = k.cavitationAlpha;
      ep.shockwaveProgress = k.shockwaveProgress;
      ep.scatterAmt = k.scatterAmt;
      ep.stunnedCount = u >= 0.44 ? 6 : 0;
      ep.phaseLabel = '↺ Slow-Mo Replay • 0.25×';

      if (!ep.slowMoBoomTriggered && u >= 0.38) {
        ep.slowMoBoomTriggered = true;
        slowMoBoomEvent = true;
      }
    } else {
      ep.ch3Beat = 'back_to_live';
      const settleT = smoothRange(62.8, 68.0, t);
      const kEnd = evaluateThresherStrike(1);
      const ch4Start = thresherCh4Pose(0);
      ep.strikeU = 1;
      ep.sharkXM = lerpNum(THRESHER_STRIKE_XM, ch4Start.xM, settleT);
      ep.sharkYM = lerpNum(THRESHER_STRIKE_YM, ch4Start.yM, settleT);
      ep.coil = lerpNum(kEnd.coil, 0, settleT);
      ep.whipProgress = lerpNum(kEnd.whipProgress, 0, settleT);
      ep.pectoralFlare = lerpNum(kEnd.pectoralFlare, 0, settleT);
      ep.sharkPitchRad = lerpNum(kEnd.pitchRad, ch4Start.pitch, settleT);
      ep.tipSpeedMps = 4.6;
      ep.tipSpeedKmh = 17;
      ep.cavitationAlpha = 0;
      ep.shockwaveProgress = 1;
      ep.scatterAmt = 1;
      ep.stunnedCount = 6;
      ep.phaseLabel = 'Live • Stunned Sardines Sink';
    }
  } else {
    // Ch 4: Calm Harvest — ball disperses, shark loops back collecting stunned sardines
    const harvestT = (t - 68) / 22;
    const pose = thresherCh4Pose(harvestT);
    ep.baitballRadiusM = 0.8;
    ep.sharkXM = pose.xM;
    ep.sharkYM = pose.yM;
    ep.sharkPitchRad = pose.pitch;
    ep.sharkFacing = pose.facing;
    ep.strikeU = 0;
    ep.coil = 0;
    ep.whipProgress = 0;
    ep.pectoralFlare = 0;
    ep.cavitationAlpha = 0;
    ep.shockwaveProgress = 1;
    ep.scatterAmt = 1;
    ep.tipSpeedMps = 4.2;
    ep.tipSpeedKmh = 15;
    ep.stunnedCount = 6;
    ep.harvestedCount = Math.min(6, Math.floor(harvestT * 6.5));
    ep.phaseLabel = `Calm Harvest • ${ep.harvestedCount}/6 Stunned`;
  }

  // True depth: the stage focus sits at the episode's base depth; +y is deeper.
  ep.sharkDepthM = Number((ep.baseDepthM + ep.sharkYM).toFixed(2));
  ep.pressureAtm = Number((1 + ep.sharkDepthM / 10).toFixed(1));

  // Bubble plume at the top of the tail's arc (peak speed) and the strike zone where the tip enters the ball
  ep.bubbleXM = THRESHER_BUBBLE_STAGE_M.xM;
  ep.bubbleYM = THRESHER_BUBBLE_STAGE_M.yM;
  ep.strikeZoneXM = THRESHER_STRIKE_ZONE_STAGE_M.xM;
  ep.strikeZoneYM = THRESHER_STRIKE_ZONE_STAGE_M.yM;

  return {
    chapterChanged,
    chapter: newChapter,
    fullSpeedCrackEvent,
    rewindStarted,
    slowMoBoomEvent,
    completed: ep.completed,
  };
}

// ---------------------------------------------------------------------------
// Episode 11: Blue Whale — "The Biggest Gulp on Earth"
// ---------------------------------------------------------------------------

/** Eastern North Pacific blue whale body mass used for the engulfment ratio (t). */
export const BLUE_WHALE_BODY_MASS_T = 75;
/** Engulfed water mass relative to body mass for a full lunge (~1.1×). */
export const BLUE_WHALE_ENGULF_RATIO = 1.1;
/** Depth of the daytime krill layer feeding stage in the Santa Barbara Channel (m). */
export const BLUE_WHALE_KRILL_DEPTH_M = 140;

/**
 * Engulfed water mass (t) at engulfment progress `progress` (0..1):
 *   m_water = progress × ratio × m_body
 * A full lunge takes in roughly the whale's own body mass of water.
 */
export function computeEngulfedWaterTonnes(
  progress: number,
  bodyMassT = BLUE_WHALE_BODY_MASS_T,
  ratio = BLUE_WHALE_ENGULF_RATIO
): number {
  const p = Math.max(0, Math.min(1, progress));
  return Math.round(p * ratio * bodyMassT);
}

/**
 * "Parachute" braking: with quadratic drag (dv/dt = -k·v²) the speed after `seconds` is
 *   v(t) = v0 / (1 + k·v0·t)
 * With the jaw open and the pouch ballooning (k ≈ 0.2 /m), a 4 m/s lunge slows below 1 m/s in ~6–7 s.
 */
export function computeParachuteSpeedMps(v0: number, dragK: number, seconds: number): number {
  const v = Math.max(0, v0);
  const k = Math.max(0, dragK);
  const s = Math.max(0, seconds);
  return v / (1 + k * v * s);
}

/**
 * Distance travelled (m) while parachute-braking under quadratic drag:
 *   x(t) = ln(1 + k·v0·t) / k
 * A 4 m/s lunge (k ≈ 0.2 /m) still coasts ~9–11 m while the pouch fills: the mouth overtakes the krill.
 */
export function computeParachuteDistanceM(v0: number, dragK: number, seconds: number): number {
  const v = Math.max(0, v0);
  const k = Math.max(1e-6, dragK);
  const s = Math.max(0, seconds);
  return Math.log(1 + k * v * s) / k;
}

/** Linear water temperature profile for the summer Santa Barbara Channel (≈15°C surface → ≈9°C at 140 m). */
export function computeChannelTempC(depthM: number): number {
  const d = Math.max(0, Math.min(BLUE_WHALE_KRILL_DEPTH_M, depthM));
  return Number((15 - (d / BLUE_WHALE_KRILL_DEPTH_M) * 6).toFixed(1));
}

export interface BlueWhaleJawGeometry {
  /** Jaw hinge (fixed, just behind the eye). */
  hinge: { x: number; y: number };
  /** Lower-jaw tip after rotating open by `gapeRad`. */
  jawTip: { x: number; y: number };
  /** Belly point where the pleated pouch ends (navel). */
  navel: { x: number; y: number };
  /** Quadratic control point of the ballooning pouch outline. */
  pouchCtrl: { x: number; y: number };
  gapeRad: number;
}

/**
 * Pure side-view jaw & pouch geometry in body-length units (origin = body center, facing +x, +y = down).
 * Shared by the simulation (feature positions) and the renderer so click targets match the drawing.
 */
export function computeBlueWhaleJawGeometry(gape: number, pouchInflation: number): BlueWhaleJawGeometry {
  const g = Math.max(0, Math.min(1, gape));
  const p = Math.max(0, Math.min(1, pouchInflation));
  const gapeRad = g * 1.3;
  const hinge = { x: 0.27, y: 0.012 };
  const jx = 0.235;
  const jy = 0.008;
  const jawTip = {
    x: hinge.x + jx * Math.cos(gapeRad) - jy * Math.sin(gapeRad),
    y: hinge.y + jx * Math.sin(gapeRad) + jy * Math.cos(gapeRad),
  };
  const navel = { x: -0.03, y: 0.068 };
  const sag = p * 0.2 + g * 0.02;
  const pouchCtrl = {
    x: (jawTip.x + navel.x) / 2 + 0.03,
    y: Math.max(jawTip.y, navel.y) + 0.03 + sag * 1.9,
  };
  return { hinge, jawTip, navel, pouchCtrl, gapeRad };
}

/** Maps a body-local point (body-length units) to world `{x, depthM}` using the whale's pose. */
export function blueWhaleLocalToWorld(
  ep: Pick<BlueWhaleGulpState, 'whaleX' | 'whaleDepthM' | 'pitchRad' | 'bodyLengthPx'>,
  lx: number,
  ly: number,
  pxPerMeter = 4.5
): { x: number; depthM: number } {
  const L = ep.bodyLengthPx;
  const c = Math.cos(ep.pitchRad);
  const s = Math.sin(ep.pitchRad);
  const rx = (lx * c - ly * s) * L;
  const ry = (lx * s + ly * c) * L;
  return { x: ep.whaleX + rx, depthM: ep.whaleDepthM + ry / pxPerMeter };
}

/**
 * Initializes Episode 11: Blue Whale ("The Biggest Gulp on Earth") in the Santa Barbara Channel.
 * `bodyLengthPx` is clamped from the anchor so the whale fills roughly half the viewport.
 */
export function createBlueWhaleGulpState(anchorX: number, krillDepthM = BLUE_WHALE_KRILL_DEPTH_M): BlueWhaleGulpState {
  const bodyLengthPx = Math.round(Math.max(380, Math.min(600, anchorX * 0.88)));
  const state: BlueWhaleGulpState = {
    kind: 'blue_whale_gulp',
    elapsed: 0,
    duration: storyClockDuration('blue_whale_gulp', 96),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    bodyLengthPx,
    krillDepthM,
    pressureAtm: 1,
    localTempC: 15,
    whaleX: anchorX - bodyLengthPx * 1.17,
    whaleDepthM: 104,
    pitchRad: 0.16,
    speedMps: 1.4,
    flukeRate: 0.9,
    roll: 0,
    gape: 0,
    pouchInflation: 0,
    engulfProgress: 0,
    filterProgress: 0,
    engulfedWaterT: 0,
    heartBpm: 8,
    spoutAlpha: 0,
    swarmX: anchorX + bodyLengthPx * 0.3,
    swarmDepthM: krillDepthM,
    swarmRadiusPx: bodyLengthPx * 0.36,
    swarmDispersal: 0,
    mouthX: 0,
    mouthDepthM: 0,
    heartX: 0,
    heartDepthM: 0,
    baleenX: 0,
    baleenDepthM: 0,
    pouchX: 0,
    pouchDepthM: 0,
    sweepStartX: 0,
    sweepEndX: 0,
    apertureTopDepthM: 0,
    apertureBottomDepthM: 0,
    bowWave: 0,
    lungeWhooshTriggered: false,
    gulpTriggered: false,
    spoutTriggered: false,
    heartBeatPhase: 0,
    phaseLabel: 'Gliding to the Krill Layer',
  };
  stepBlueWhaleGulpEpisode(state, 0);
  return state;
}

/**
 * Advances Episode 11 across its 4 chapters. Every pose value is a pure function of `elapsed`:
 *   - Ch 1 (0–22 s): scale reveal; whale glides 104 → 140 m, heart 8 → 4 bpm
 *   - Ch 2 (22–44 s): flukes power to ~4 m/s, side roll (30–37 s), jaw drops ~80° (37–44 s)
 *   - Ch 3 (44–70 s): engulfment (44–51 s) with parachute braking, jaw closes (51–54 s), baleen filter (54–68 s)
 *   - Ch 4 (70–96 s): shallow ascent at ~2 bpm (surfaces by ~86 s), 9 m spout (~88 s), heart races to ~30 bpm
 */
export function stepBlueWhaleGulpEpisode(
  ep: BlueWhaleGulpState,
  dt: number
): {
  chapterChanged: boolean;
  chapter: 0 | 1 | 2 | 3;
  lungeWhooshEvent: boolean;
  gulpEvent: boolean;
  spoutEvent: boolean;
  heartbeatEvent: boolean;
  completed: boolean;
} {
  const prevChapter = ep.chapter;
  const safeDt = Math.max(0, dt);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + safeDt);
  const t = getEpisodeStoryTime(ep);
  const L = ep.bodyLengthPx;
  const A = ep.anchorX;
  const K = ep.krillDepthM;

  const newChapter: 0 | 1 | 2 | 3 = t < 22 ? 0 : t < 44 ? 1 : t < 70 ? 2 : 3;
  ep.chapter = newChapter;
  const chapterChanged = newChapter !== prevChapter;
  if (ep.elapsed >= ep.duration - 1e-6) {
    ep.elapsed = ep.duration;
    ep.completed = true;
  }

  ep.swarmX = A + L * 0.3;
  // Ram engulfment: during 44–54 s the whale coasts forward under quadratic parachute drag,
  // so the open mouth physically overtakes the krill (no suction). Body lengths are ~25 m.
  const BODY_M = 25;
  const engulfX = (sec: number): number =>
    A - L * 0.32 + (L * computeParachuteDistanceM(4.0, 0.2, Math.min(10, Math.max(0, sec)))) / BODY_M;
  ep.swarmDepthM = K;
  ep.swarmRadiusPx = L * 0.36;
  ep.swarmDispersal = 0;
  ep.roll = 0;
  ep.gape = 0;
  ep.pouchInflation = 0;
  ep.engulfProgress = 0;
  ep.filterProgress = 0;
  ep.spoutAlpha = 0;

  if (t < 22) {
    const u = smoothRange(0, 22, t);
    ep.whaleX = lerpNum(A - L * 1.17, A - L * 0.5, u);
    ep.whaleDepthM = lerpNum(104, K, u);
    ep.pitchRad = lerpNum(0.16, 0.02, u);
    ep.speedMps = 1.4;
    ep.flukeRate = 0.9;
    ep.heartBpm = Math.round(lerpNum(8, 4, u));
    ep.phaseLabel = u < 0.5 ? 'A 25 m Shadow Arrives' : 'Gliding to the Krill Layer';
  } else if (t < 44) {
    const acc = smoothRange(22, 32, t);
    const u2 = Math.max(0, Math.min(1, (t - 22) / 22));
    ep.whaleX = lerpNum(A - L * 0.5, A - L * 0.32, u2 * u2); // accelerating into the lunge
    ep.whaleDepthM = K;
    ep.pitchRad = lerpNum(0.02, -0.06, acc);
    ep.speedMps = lerpNum(1.4, 4.0, acc);
    ep.flukeRate = lerpNum(0.9, 2.6, acc);
    ep.roll = smoothRange(30, 37, t);
    ep.gape = smoothRange(37, 44, t);
    ep.heartBpm = 4;
    ep.phaseLabel = ep.gape > 0.05 ? 'Jaw Dropping ~80°' : ep.roll > 0.05 ? 'Rolling onto Its Side' : 'Flukes Power Up';
  } else if (t < 70) {
    const engulf = smoothRange(44, 51, t);
    const close = smoothRange(51, 54, t);
    const filter = smoothRange(54, 68, t);
    ep.engulfProgress = engulf;
    ep.filterProgress = filter;
    ep.whaleX = engulfX(t - 44);
    ep.whaleDepthM = K;
    ep.pitchRad = lerpNum(-0.06, 0.03, engulf);
    ep.gape = 1 - close;
    ep.pouchInflation = engulf * (1 - filter * 0.72);
    ep.roll = 1 - smoothRange(56, 64, t);
    // Parachute braking from 4 m/s with drag growing as the mouth opens and pouch inflates
    const openSec = Math.min(7, Math.max(0, t - 44));
    ep.speedMps = t < 54 ? computeParachuteSpeedMps(4.0, 0.2, openSec) : lerpNum(computeParachuteSpeedMps(4.0, 0.2, 7), 0.9, smoothRange(54, 70, t));
    ep.flukeRate = lerpNum(2.6, 0.4, engulf);
    ep.heartBpm = t < 53 ? 4 : 6; // brief rise in heart rate right after the lunge
    ep.phaseLabel =
      t < 51 ? 'Pouch Ballooning • Parachute Brake' : t < 54 ? 'Jaw Closing' : filter < 0.98 ? 'Baleen Filtering' : 'Krill Kept';
  } else {
    // Surface with the back and blowhole just breaking the waterline (body center sits ~0.058 L below it)
    const surfaceDepthM = Math.max(1.2, (0.058 * L) / 4.5);
    const rise = smoothRange(70, 86, t);
    ep.engulfProgress = 1;
    ep.filterProgress = 1;
    ep.pouchInflation = 0.28 * (1 - smoothRange(70, 80, t));
    ep.whaleX = lerpNum(engulfX(10), A + L * 0.22, smoothRange(70, 96, t));
    ep.whaleDepthM = lerpNum(K, surfaceDepthM, rise);
    ep.pitchRad = t < 78 ? lerpNum(0.03, -0.14, smoothRange(70, 74, t)) : lerpNum(-0.14, 0, smoothRange(78, 86, t));
    ep.speedMps = 1.6;
    ep.flukeRate = 1.1;
    ep.swarmDispersal = smoothRange(70, 84, t);
    ep.spoutAlpha = t > 88 ? Math.sin(Math.min(1, (t - 88) / 5) * Math.PI) : 0;
    ep.heartBpm = t < 88 ? 2 : Math.round(lerpNum(2, 30, smoothRange(88, 94, t)));
    ep.phaseLabel = t < 88 ? 'Rising at 2 Beats a Minute' : 'Spout! Heart Racing';
  }

  ep.engulfedWaterT = computeEngulfedWaterTonnes(ep.engulfProgress);

  // Mouth sweep: the open aperture (snout underside → jaw tip at full gape) swept forward from 44 s
  // until the jaw closes. Krill inside this swept band are engulfed; it is frozen afterward.
  const fullGape = computeBlueWhaleJawGeometry(1, 1);
  ep.sweepStartX = engulfX(0) + L * 0.495;
  ep.sweepEndX = t < 44 ? ep.sweepStartX : engulfX(Math.min(10, t - 44)) + L * 0.495;
  ep.apertureTopDepthM = K + (0.008 * L) / 4.5;
  ep.apertureBottomDepthM = K + (fullGape.jawTip.y * L) / 4.5;
  // Bow wave: positive pressure pushed ahead of the open mouth while it is still moving fast
  ep.bowWave = t >= 37 && t < 54 ? Math.max(0, Math.min(1, ep.gape * (ep.speedMps / 3))) : 0;
  ep.pressureAtm = Number((1 + ep.whaleDepthM / 10).toFixed(1));
  ep.localTempC = computeChannelTempC(ep.whaleDepthM);

  // Feature anchors in world space (shared with spotlights & hit-testing)
  const geo = computeBlueWhaleJawGeometry(ep.gape, ep.pouchInflation);
  const mouth = blueWhaleLocalToWorld(ep, (0.49 + geo.jawTip.x) / 2, (0.01 + geo.jawTip.y) / 2);
  const heart = blueWhaleLocalToWorld(ep, 0.1, 0.028);
  const baleen = blueWhaleLocalToWorld(ep, 0.4, 0.02);
  const pouch = blueWhaleLocalToWorld(
    ep,
    (geo.jawTip.x + geo.navel.x) / 2,
    (0.04 + geo.pouchCtrl.y) / 2
  );
  ep.mouthX = mouth.x;
  ep.mouthDepthM = mouth.depthM;
  ep.heartX = heart.x;
  ep.heartDepthM = heart.depthM;
  ep.baleenX = baleen.x;
  ep.baleenDepthM = baleen.depthM;
  ep.pouchX = pouch.x;
  ep.pouchDepthM = pouch.depthM;

  // Heartbeats accumulate deterministically from the live bpm
  const prevBeats = Math.floor(ep.heartBeatPhase);
  ep.heartBeatPhase += (safeDt * ep.heartBpm) / 60;
  const heartbeatEvent = safeDt > 0 && Math.floor(ep.heartBeatPhase) > prevBeats;

  let lungeWhooshEvent = false;
  let gulpEvent = false;
  let spoutEvent = false;
  if (!ep.lungeWhooshTriggered && t >= 30) {
    ep.lungeWhooshTriggered = true;
    lungeWhooshEvent = true;
  }
  if (!ep.gulpTriggered && t >= 44.6) {
    ep.gulpTriggered = true;
    gulpEvent = true;
  }
  if (!ep.spoutTriggered && t >= 88.2) {
    ep.spoutTriggered = true;
    spoutEvent = true;
  }

  return {
    chapterChanged,
    chapter: newChapter,
    lungeWhooshEvent,
    gulpEvent,
    spoutEvent,
    heartbeatEvent,
    completed: ep.completed,
  };
}

// ---------------------------------------------------------------------------
// Episode 12: Galápagos Marine Iguana — "The Sun-Powered Cold-Current Diver"
// ---------------------------------------------------------------------------

/** Close-up zoom for the split-waterline scene (px per real metre). */
export const IGUANA_SCENE_PX_PER_M = 56;
/** Cromwell Current upwelling temperature off western Fernandina in the cool season (°C). */
export const IGUANA_WATER_TEMP_C = 17;
/** Core temperature at which the iguana turns for shore ("too cold = too slow"). */
export const IGUANA_TURN_BACK_TEMP_C = 27;
/** Sun-warmed lava air temperature used for the surroundings readout on land (°C). */
export const IGUANA_LAVA_AIR_TEMP_C = 31;
/** Time the iguana's body centre crosses the waterline on the plunge, and when it hauls back out (s). */
export const IGUANA_ENTER_WATER_SEC = 24.6;
export const IGUANA_EXIT_WATER_SEC = 75;
/** Newtonian rate constants (1/s, time-compressed): basking, cooling in water, re-warming in the sun. */
export const IGUANA_BASK_RATE = 0.14;
export const IGUANA_COOL_RATE = 0.016;
export const IGUANA_WARM_RATE = 0.056;

/**
 * Shoreline profile across the scene: `[fraction of scene width, ground depth in m]` (negative = lava above water).
 * Black lava shelf on the left (clear of the mission HUD panel), the surf line at ≈45%, then a rocky slope down to the
 * algae garden at ≈4 m.
 */
export const IGUANA_SHORE_PROFILE: readonly (readonly [number, number])[] = [
  [0, -1.0],
  [0.15, -1.1],
  [0.3, -0.95],
  [0.38, -0.7],
  [0.44, -0.25],
  [0.48, 0.6],
  [0.53, 1.6],
  [0.6, 2.8],
  [0.67, 3.8],
  [0.76, 4.2],
  [0.86, 4.9],
  [1.0, 5.6],
];
/** Fraction of the scene width where the lava meets the sea surface. */
export const IGUANA_SHORE_XF = 0.4518;
/** Fraction of the scene width where the iguana grips the rock to graze. */
export const IGUANA_GRAZE_XF = 0.7;

/** Ground depth (m, negative = above water) at fraction `xf` of the scene width. */
export function computeIguanaGroundDepthM(xf: number): number {
  const p = IGUANA_SHORE_PROFILE;
  const x = Math.max(0, Math.min(1, xf));
  for (let i = 1; i < p.length; i++) {
    const [x1, d1] = p[i]!;
    if (x <= x1) {
      const [x0, d0] = p[i - 1]!;
      return lerpNum(d0, d1, (x - x0) / (x1 - x0));
    }
  }
  return p[p.length - 1]![1];
}

/**
 * Piecewise Newtonian body temperature (°C) at `elapsed` seconds:
 *   - Bask on lava:  T = 37 − 9·e^(−k_b·t)                       (≈28 → 36.7°C)
 *   - In the water:  T = T_w + (T_in − T_w)·e^(−k_c·(t − t_in))   (cools toward 17°C; ≈27°C at the turn-back)
 *   - Warm-up:       T = 38 − (38 − T_out)·e^(−k_h·(t − t_out))   (k_h ≈ 3.5 k_c → about 2× faster on average)
 */
export function computeIguanaBodyTempC(elapsed: number): number {
  const t = Math.max(0, elapsed);
  const bask = (s: number): number => 37 - 9 * Math.exp(-IGUANA_BASK_RATE * s);
  const tIn = bask(IGUANA_ENTER_WATER_SEC);
  const cool = (s: number): number =>
    IGUANA_WATER_TEMP_C + (tIn - IGUANA_WATER_TEMP_C) * Math.exp(-IGUANA_COOL_RATE * (s - IGUANA_ENTER_WATER_SEC));
  if (t < IGUANA_ENTER_WATER_SEC) return bask(t);
  if (t < IGUANA_EXIT_WATER_SEC) return cool(t);
  const tOut = cool(IGUANA_EXIT_WATER_SEC);
  return 38 - (38 - tOut) * Math.exp(-IGUANA_WARM_RATE * (t - IGUANA_EXIT_WATER_SEC));
}

/** Illustrative heart rate (bpm): rises with body temperature and roughly halves underwater (bradycardia). */
export function computeIguanaHeartBpm(bodyTempC: number, submerged: boolean): number {
  return Math.round((10 + bodyTempC * 1.2) * (submerged ? 0.5 : 1));
}

export interface IguanaPathSample {
  /** Body centre (scene px, real metres). */
  x: number;
  depthM: number;
  pose: 'bask' | 'walk' | 'swim' | 'grip';
  /** Direction of travel used for the heading (+1 right, −1 left). */
  dir: 1 | -1;
}

function quadBezier(
  p0: { x: number; d: number },
  p1: { x: number; d: number },
  p2: { x: number; d: number },
  u: number
): { x: number; d: number } {
  const m = 1 - u;
  return { x: m * m * p0.x + 2 * m * u * p1.x + u * u * p2.x, d: m * m * p0.d + 2 * m * u * p1.d + u * u * p2.d };
}

/** Sideways surge sway (px) while gripping the rock (40–68.5 s). */
export function computeIguanaSurgeSwayPx(elapsed: number, sceneWidthPx: number): number {
  const t = elapsed;
  if (t < 40 || t > 68.5) return 0;
  return Math.sin((t - 40) * 0.9) * 0.006 * sceneWidthPx * smoothRange(40, 44, t);
}

/**
 * Parametric path of the iguana's body centre (no surge sway):
 * bask (0–17 s) → walk to the surf (17–23.5) → plunge (23.5–26.5) → swim down (26.5–40) → grip & graze (40–68)
 * → swim back (68–75) → climb out (75–80) → bask & sneeze (80–96).
 */
export function evaluateIguanaPath(elapsed: number, sceneWidthPx: number, bodyLengthPx: number): IguanaPathSample {
  const t = elapsed;
  const W = sceneWidthPx;
  const pxm = IGUANA_SCENE_PX_PER_M;
  // Lift the body centre off the ground along the surface normal so it rides on steep rock instead of sinking in
  const stand = (xf: number, lift: number): number => {
    const slope = ((computeIguanaGroundDepthM(xf + 0.01) - computeIguanaGroundDepthM(xf - 0.01)) * pxm) / (0.02 * W);
    return computeIguanaGroundDepthM(xf) - (lift * bodyLengthPx * Math.sqrt(1 + slope * slope)) / pxm;
  };
  if (t < 17) return { x: 0.3 * W, depthM: stand(0.3, 0.095), pose: 'bask', dir: 1 };
  if (t < 23.5) {
    const xf = lerpNum(0.3, 0.435, smoothRange(17, 23.5, t));
    return { x: xf * W, depthM: stand(xf, lerpNum(0.095, 0.105, smoothRange(17, 18, t))), pose: 'walk', dir: 1 };
  }
  if (t < 26.5) {
    const p = quadBezier(
      { x: 0.435 * W, d: stand(0.435, 0.105) },
      { x: 0.475 * W, d: -0.3 },
      { x: 0.505 * W, d: 0.7 },
      (t - 23.5) / 3
    );
    return { x: p.x, depthM: p.d, pose: 'swim', dir: 1 };
  }
  if (t < 40) {
    const p = quadBezier(
      { x: 0.505 * W, d: 0.7 },
      { x: 0.6 * W, d: 1.8 },
      { x: IGUANA_GRAZE_XF * W, d: stand(IGUANA_GRAZE_XF, 0.1) },
      smoothRange(26.5, 40, t)
    );
    return { x: p.x, depthM: p.d, pose: 'swim', dir: 1 };
  }
  if (t < 68) return { x: IGUANA_GRAZE_XF * W, depthM: stand(IGUANA_GRAZE_XF, 0.1), pose: 'grip', dir: 1 };
  if (t < 75) {
    const p = quadBezier(
      { x: IGUANA_GRAZE_XF * W + computeIguanaSurgeSwayPx(68, W), d: stand(IGUANA_GRAZE_XF, 0.1) },
      { x: 0.6 * W, d: 2.2 },
      { x: 0.49 * W, d: stand(0.49, 0.105) },
      smoothRange(68, 75, t)
    );
    return { x: p.x, depthM: p.d, pose: 'swim', dir: -1 };
  }
  if (t < 80) {
    const xf = lerpNum(0.49, 0.33, smoothRange(75, 80, t));
    return { x: xf * W, depthM: stand(xf, 0.105), pose: 'walk', dir: -1 };
  }
  return { x: 0.33 * W, depthM: stand(0.33, lerpNum(0.105, 0.095, smoothRange(80, 81.5, t))), pose: 'bask', dir: 1 };
}

/**
 * Full pose at `elapsed`: body heading blends the ground slope (when slow) with the direction of travel
 * (when swimming), and the facing scale squashes through zero for the two turn-arounds (68 s and 80 s).
 */
/** Iguana storyboard length (s); the real episode is longer (see EPISODE_STORY_CLOCKS). */
export const IGUANA_STORY_DURATION_SEC = 96;

export function evaluateIguanaPose(
  elapsed: number,
  sceneWidthPx: number,
  bodyLengthPx: number,
  duration = 96
): IguanaPathSample & { pitchRad: number; dirScale: number } {
  const W = sceneWidthPx;
  const pxm = IGUANA_SCENE_PX_PER_M;
  const p = evaluateIguanaPath(elapsed, W, bodyLengthPx);
  const a0 = evaluateIguanaPath(Math.max(0, elapsed - 0.08), W, bodyLengthPx);
  const a1 = evaluateIguanaPath(Math.min(duration - 0.001, elapsed + 0.08), W, bodyLengthPx);
  const vx = (a1.x - a0.x) / 0.16;
  const vy = ((a1.depthM - a0.depthM) * pxm) / 0.16;
  const speed = Math.hypot(vx, vy);
  const xf = p.x / W;
  const slope = ((computeIguanaGroundDepthM(xf + 0.01) - computeIguanaGroundDepthM(xf - 0.01)) * pxm) / (0.02 * W);
  const slopeA = Math.atan(slope);
  const velA = Math.atan2(p.dir * vy, p.dir * vx);
  let w = Math.max(0, Math.min(1, speed / (0.05 * W)));
  if (p.pose === 'swim') w = Math.max(w, 0.85);
  let da = velA - slopeA;
  while (da > Math.PI) da -= Math.PI * 2;
  while (da < -Math.PI) da += Math.PI * 2;
  let pitchRad = Math.max(-1.1, Math.min(1.1, slopeA + da * w));
  const t = elapsed;
  // Ease the heading through the 68 s turn-around so the body pivots instead of snapping
  if (t >= 68 && t < 68.8) {
    const gripPitch = evaluateIguanaPose(67.999, W, bodyLengthPx, duration).pitchRad;
    pitchRad = lerpNum(gripPitch, pitchRad, smoothRange(68, 68.8, t));
  }
  const dirScale =
    t < 68 ? 1 : t < 68.8 ? lerpNum(1, -1, smoothRange(68, 68.8, t)) : t < 80 ? -1 : lerpNum(-1, 1, smoothRange(80, 80.9, t));
  return { ...p, x: p.x + computeIguanaSurgeSwayPx(t, W), pitchRad, dirScale };
}

/** Maps an iguana body-local point (body-length units, facing +x, +y down) to scene `{x, depthM}`. */
export function iguanaLocalToScene(
  ep: Pick<IguanaColdDiveState, 'iguanaX' | 'iguanaDepthM' | 'pitchRad' | 'dirScale' | 'bodyLengthPx' | 'scenePxPerM'>,
  lx: number,
  ly: number
): { x: number; depthM: number } {
  const L = ep.bodyLengthPx;
  const x = ep.dirScale * lx * L;
  const y = ly * L;
  const c = Math.cos(ep.pitchRad);
  const s = Math.sin(ep.pitchRad);
  return { x: ep.iguanaX + x * c - y * s, depthM: ep.iguanaDepthM + (x * s + y * c) / ep.scenePxPerM };
}

/**
 * Converts a real depth in the close-up scene into the "world depth" used by the global camera
 * (`depthToScreenY` at `pxPerMeter`), so spotlights and click targets line up with the zoomed drawing
 * while the camera sits at the surface (`cameraDepth = 0`).
 */
export function iguanaSceneDepthToWorld(depthM: number, pxPerMeter = 4.5, scenePxPerM = IGUANA_SCENE_PX_PER_M): number {
  return (depthM * scenePxPerM) / pxPerMeter;
}

/**
 * Initializes Episode 12 at Punta Espinoza. The scene spans the viewport (`viewportWidth`, or `anchorX / 0.56`)
 * and the iguana is drawn ~2.5–3× life size so kids can read its claws, teeth and salt gland.
 */
export function createIguanaColdDiveState(anchorX: number, viewportWidth?: number): IguanaColdDiveState {
  // The scene spans the viewport; without an explicit width, recover it from the anchor (anchorX ≈ 0.56 W).
  const sceneWidthPx = Math.round(Math.max(320, viewportWidth ?? anchorX / 0.56));
  const bodyLengthPx = Math.round(Math.max(96, Math.min(200, sceneWidthPx * 0.2)));
  const state: IguanaColdDiveState = {
    kind: 'iguana_cold_dive',
    elapsed: 0,
    duration: storyClockDuration('iguana_cold_dive', 96),
    storyTimeSec: 0,
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx,
    scenePxPerM: IGUANA_SCENE_PX_PER_M,
    bodyLengthPx,
    waterTempC: IGUANA_WATER_TEMP_C,
    turnBackTempC: IGUANA_TURN_BACK_TEMP_C,
    bodyTempC: 28,
    heartBpm: 44,
    submerged: false,
    warming: false,
    iguanaX: 0,
    iguanaDepthM: 0,
    pitchRad: 0,
    dirScale: 1,
    pose: 'bask',
    headTilt: 0,
    jawOpen: 0,
    grazeProgress: 0,
    saltGland: 0.12,
    saltCrust: 0.25,
    sneezeAgeSec: -1,
    pressureAtm: 1,
    localTempC: IGUANA_LAVA_AIR_TEMP_C,
    headX: 0,
    headDepthM: 0,
    clawX: 0,
    clawDepthM: 0,
    algaeX: 0,
    algaeDepthM: 0,
    heartBeatPhase: 0,
    splashTriggered: false,
    turnBackTriggered: false,
    hauledOutTriggered: false,
    sneezeTriggered: false,
    phaseLabel: 'Charging Up on Black Lava',
  };
  stepIguanaColdDiveEpisode(state, 0);
  return state;
}

/**
 * Advances Episode 12 across its 4 chapters. Every value is a pure function of `elapsed`:
 *   - Ch 1 (0–24 s): bask 28 → 36.7°C, walk to the surf, slide in
 *   - Ch 2 (24–48 s): splash (~24.6 s), legs tucked, tail sculls down to the algae at ~4 m; heart slows; grips at 40 s
 *   - Ch 3 (48–72 s): graze 47–67 s while cooling to the 27°C turn-back line (~66 s, "Brrr" cue); lets go at 68 s
 *   - Ch 4 (72–96 s): swim back, haul out (~75 s), warm ~2× faster, salt sneeze at ~87.7 s, salt crust grows
 */
export function stepIguanaColdDiveEpisode(
  ep: IguanaColdDiveState,
  dt: number
): {
  chapterChanged: boolean;
  chapter: 0 | 1 | 2 | 3;
  splashEvent: boolean;
  turnBackEvent: boolean;
  hauledOutEvent: boolean;
  sneezeEvent: boolean;
  heartbeatEvent: boolean;
  completed: boolean;
} {
  const prevChapter = ep.chapter;
  const safeDt = Math.max(0, dt);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + safeDt);
  // Beats below are on the storyboard clock (stretched to fit the narration; see EPISODE_STORY_CLOCKS)
  const t = getEpisodeStoryTime(ep);
  ep.storyTimeSec = t;

  const newChapter: 0 | 1 | 2 | 3 = t < 24 ? 0 : t < 48 ? 1 : t < 72 ? 2 : 3;
  ep.chapter = newChapter;
  const chapterChanged = newChapter !== prevChapter;
  if (ep.elapsed >= ep.duration - 1e-6) {
    ep.elapsed = ep.duration;
    ep.completed = true;
  }

  const pose = evaluateIguanaPose(t, ep.sceneWidthPx, ep.bodyLengthPx, IGUANA_STORY_DURATION_SEC);
  ep.iguanaX = pose.x;
  ep.iguanaDepthM = pose.depthM;
  ep.pitchRad = pose.pitchRad;
  ep.dirScale = pose.dirScale;
  ep.pose = pose.pose;

  ep.bodyTempC = Number(computeIguanaBodyTempC(t).toFixed(2));
  ep.submerged = ep.iguanaDepthM > 0;
  ep.warming = t >= IGUANA_EXIT_WATER_SEC;
  ep.heartBpm = computeIguanaHeartBpm(ep.bodyTempC, ep.submerged);
  ep.grazeProgress = smoothRange(47, 67, t);
  ep.saltGland = t < 87.8 ? 0.12 + 0.83 * smoothRange(47, 68, t) : 0.95 - 0.85 * smoothRange(87.8, 88.6, t);
  ep.saltCrust = 0.25 + 0.75 * smoothRange(88, 92, t);
  ep.sneezeAgeSec = t >= 87.7 ? t - 87.7 : -1;

  // Head: lifted while basking, bobbing down to crop algae, then the sneeze wind-up → snap → recover
  ep.headTilt = ep.pose === 'bask' ? -0.08 : 0;
  ep.jawOpen = 0;
  if (t > 47 && t < 67) {
    ep.headTilt = 0.18 + Math.sin(t * 4.2) * 0.12;
    ep.jawOpen = Math.max(0, Math.sin(t * 4.2)) * 0.25;
  }
  if (t > 86.6 && t < 88.8) {
    ep.headTilt =
      t < 87.6
        ? lerpNum(-0.08, -0.38, smoothRange(86.6, 87.6, t))
        : t < 87.85
          ? lerpNum(-0.38, 0.16, smoothRange(87.6, 87.85, t))
          : lerpNum(0.16, -0.08, smoothRange(87.85, 88.8, t));
    ep.jawOpen = t > 87.6 && t < 88.2 ? 0.1 : 0;
  }

  ep.pressureAtm = Number((1 + Math.max(0, ep.iguanaDepthM) / 10).toFixed(2));
  ep.localTempC = ep.submerged ? ep.waterTempC : IGUANA_LAVA_AIR_TEMP_C;

  const head = iguanaLocalToScene(ep, 0.29, -0.02);
  const claw = iguanaLocalToScene(ep, 0.19, 0.11);
  ep.headX = head.x;
  ep.headDepthM = head.depthM;
  ep.clawX = claw.x;
  ep.clawDepthM = claw.depthM;
  ep.algaeX = 0.76 * ep.sceneWidthPx;
  ep.algaeDepthM = computeIguanaGroundDepthM(0.76) - 0.45;

  if (t < 17) ep.phaseLabel = 'Charging Up on Black Lava';
  else if (t < 23.5) ep.phaseLabel = 'Walking to the Surf';
  else if (t < 40) ep.phaseLabel = 'Plunging into the Cold Current';
  else if (t < 47) ep.phaseLabel = 'Claws Hooked on the Rock';
  else if (t < 66) ep.phaseLabel = 'Grazing Red Algae';
  else if (t < 68) ep.phaseLabel = 'Too Cold! Time to Go';
  else if (t < 75) ep.phaseLabel = 'Racing Back to Shore';
  else if (t < 86.5) ep.phaseLabel = 'Warming Up 2× Faster';
  else if (t < 89.5) ep.phaseLabel = 'ACHOO! Salt Sneeze';
  else ep.phaseLabel = 'Wearing the Salt Wig';

  const prevBeats = Math.floor(ep.heartBeatPhase);
  ep.heartBeatPhase += (safeDt * ep.heartBpm) / 60;
  const heartbeatEvent = safeDt > 0 && Math.floor(ep.heartBeatPhase) > prevBeats;

  let splashEvent = false;
  let turnBackEvent = false;
  let hauledOutEvent = false;
  let sneezeEvent = false;
  if (!ep.splashTriggered && t >= IGUANA_ENTER_WATER_SEC) {
    ep.splashTriggered = true;
    splashEvent = true;
  }
  if (!ep.turnBackTriggered && t >= 66) {
    ep.turnBackTriggered = true;
    turnBackEvent = true;
  }
  if (!ep.hauledOutTriggered && t >= IGUANA_EXIT_WATER_SEC) {
    ep.hauledOutTriggered = true;
    hauledOutEvent = true;
  }
  if (!ep.sneezeTriggered && t >= 87.7) {
    ep.sneezeTriggered = true;
    sneezeEvent = true;
  }

  return {
    chapterChanged,
    chapter: newChapter,
    splashEvent,
    turnBackEvent,
    hauledOutEvent,
    sneezeEvent,
    heartbeatEvent,
    completed: ep.completed,
  };
}

// ---------------------------------------------------------------------------
// Episode 13: Swordfish — "Bullet-Time at Midnight"
// ---------------------------------------------------------------------------

/** Close-up zoom for the vertical tracking scene (px per real metre). */
export const SWORDFISH_SCENE_PX_PER_M = 18;
/** Daytime hunting depth in the Straits of Florida (m). */
export const SWORDFISH_HUNT_DEPTH_M = 500;
/** Story beats (s): cold-eye what-if, warm-eye bullet-time, burst attack, slash contact, gulp. */
export const SWORDFISH_COLD_EYE_SEC = 48;
export const SWORDFISH_BULLET_SEC = 58;
export const SWORDFISH_STRIKE_SEC = 72;
export const SWORDFISH_HIT_SEC = 75.55;
export const SWORDFISH_GULP_SEC = 79.5;
/**
 * Narration-fitted "story clocks". Episodes are storyboarded with fixed beat times, but some chapters' voiceover
 * runs longer than the chapter. Rather than freezing at a chapter boundary while the narrator finishes
 * (`clampEpisodeDtForNarration`), each such episode maps real `elapsed` onto its storyboard time piecewise
 * linearly between knots (chapter starts + end), stretching only the chapters that need it. Every beat constant,
 * spotlight `minElapsedSec` and renderer story check stays on the story clock; `duration` and
 * `chapterBoundariesSec` are real seconds.
 */
export interface EpisodeStoryClock {
  /** Real seconds: 0, chapter starts, duration (strictly increasing). */
  elapsedKnots: readonly number[];
  /** Matching storyboard seconds (strictly increasing). */
  storyKnots: readonly number[];
}

function mapKnots(from: readonly number[], to: readonly number[], x: number): number {
  const n = from.length - 1;
  const v = Math.max(from[0]!, Math.min(from[n]!, x));
  let c = 0;
  while (c < n - 1 && v >= from[c + 1]!) c++;
  return to[c]! + ((v - from[c]!) * (to[c + 1]! - to[c]!)) / (from[c + 1]! - from[c]!);
}

/** Real elapsed seconds → storyboard seconds (monotonic and exact at the knots). */
export function episodeStoryTime(clock: EpisodeStoryClock, elapsed: number): number {
  return mapKnots(clock.elapsedKnots, clock.storyKnots, elapsed);
}

/** Inverse of `episodeStoryTime`: the real elapsed second at which a storyboard beat plays. */
export function episodeElapsedForStory(clock: EpisodeStoryClock, storySec: number): number {
  return mapKnots(clock.storyKnots, clock.elapsedKnots, storySec);
}

/**
 * Chapter stretches (real chapter length ≥ narration clip + ~1.5 s, checked by tests/narration.test.ts):
 *   - Swordfish: 24/24/24/24 → 30/28/24/26 s (storyboard 96 s + a 2 s longer final cruise)
 *   - Barreleye: Ch 1 24 → 26 s, Ch 3 24 → 27 s, Ch 4 24 s → 101 s
 *   - Bubble Net: Ch 4 Baleen Filter 16 → 20 s → 94 s
 *   - Orca Wave-Wash: Ch 1 Pack-Ice Scout 16 → 19 s → 115 s
 *   - Marine Iguana: 24/24/24/24 → 25/26/25/26 s (Ch 4 overran; the others had < 1.5 s spare) → 102 s
 */
export const EPISODE_STORY_CLOCKS: Partial<Record<RareEpisodeId, EpisodeStoryClock>> = {
  hydrothermal: { elapsedKnots: [0, 19, 41, 67, 87], storyKnots: [0, 16, 38, 64, 84] },
  blue_whale_gulp: { elapsedKnots: [0, 24, 49, 75, 101], storyKnots: [0, 22, 44, 70, 96] },
  swordfish_bullet_time: { elapsedKnots: [0, 30, 58, 82, 108], storyKnots: [0, 24, 48, 72, 98] },
  barreleye_thief: { elapsedKnots: [0, 26, 50, 77, 101], storyKnots: [0, 24, 48, 72, 96] },
  bubble_net: { elapsedKnots: [0, 22, 50, 74, 94], storyKnots: [0, 22, 50, 74, 90] },
  orca_wave_wash: { elapsedKnots: [0, 19, 51, 91, 115], storyKnots: [0, 16, 48, 88, 112] },
  iguana_cold_dive: { elapsedKnots: [0, 25, 51, 76, 102], storyKnots: [0, 24, 48, 72, 96] },
  gannet_plunge_dive: { elapsedKnots: [0, 28, 56, 82, 106], storyKnots: [0, 24, 48, 72, 96] },
  cuttlefish_hypnosis: { elapsedKnots: [0, 32, 61, 90, 116], storyKnots: [0, 24, 48, 72, 96] },
  mantis_shrimp_strike: { elapsedKnots: [0, 33, 63, 96, 126], storyKnots: [0, 24, 48, 72, 96] },
  manta_ricochet: { elapsedKnots: [0, 31, 62, 95, 129], storyKnots: [0, 24, 48, 72, 96] },
  electric_ray_battery: { elapsedKnots: [0, 32, 66, 100, 132], storyKnots: [0, 24, 48, 72, 96] },
  hammerhead_breath_hold: { elapsedKnots: [0, 30, 59, 87, 116], storyKnots: [0, 24, 48, 72, 96] },
  humboldt_squid_double_life: { elapsedKnots: [0, 32, 58, 94, 133], storyKnots: [0, 24, 48, 72, 96] },
  coral_spawning: { elapsedKnots: [0, 28, 56, 90, 122], storyKnots: [0, 28, 56, 90, 122] },
  dolphin_mud_ring: { elapsedKnots: [0, 40, 80, 118, 156], storyKnots: [0, 40, 80, 118, 156] },
};

/** Real duration (s) of a story-clocked episode: the last real knot. */
function storyClockDuration(kind: RareEpisodeId, fallback: number): number {
  const k = EPISODE_STORY_CLOCKS[kind]?.elapsedKnots;
  return k ? k[k.length - 1]! : fallback;
}

/** Storyboard time for an episode at real `elapsed` (identity for episodes without a story clock). */
export function getEpisodeStoryTime(ep: Pick<EpisodeState, 'kind' | 'elapsed'>): number {
  const clock = EPISODE_STORY_CLOCKS[ep.kind];
  return clock ? episodeStoryTime(clock, ep.elapsed) : ep.elapsed;
}

/** Swordfish chapter knots (real / story), kept as named exports for its tests. */
export const SWORDFISH_CHAPTER_ELAPSED_SEC: readonly number[] = EPISODE_STORY_CLOCKS.swordfish_bullet_time!.elapsedKnots;
export const SWORDFISH_CHAPTER_STORY_SEC: readonly number[] = EPISODE_STORY_CLOCKS.swordfish_bullet_time!.storyKnots;
export const SWORDFISH_DURATION_SEC = 108;
export const SWORDFISH_STORY_DURATION_SEC = 98;

/** Real elapsed seconds → Swordfish story-clock seconds. */
export function computeSwordfishStoryTime(elapsed: number): number {
  return episodeStoryTime(EPISODE_STORY_CLOCKS.swordfish_bullet_time!, elapsed);
}

/** Inverse of `computeSwordfishStoryTime`. */
export function swordfishStoryToElapsed(storySec: number): number {
  return episodeElapsedForStory(EPISODE_STORY_CLOCKS.swordfish_bullet_time!, storySec);
}

/** Playback rate of the bullet-time slow motion (scene seconds per real second). */
export const SWORDFISH_BULLET_RATE = 0.3;
/** Illustrative motion "snapshots per second" for a ~9°C eye; warming adds up to ~10×. */
export const SWORDFISH_COLD_SNAPSHOTS_PER_SEC = 4;
export const SWORDFISH_SQUID_COUNT = 14;
/** Squid stunned by the slash (index 0 is the target the swordfish swallows). */
export const SWORDFISH_STUNNED_SQUID: ReadonlySet<number> = new Set([0, 2, 5]);

/**
 * Elapsed → scene time. Bullet-time is a fixed mapping, not a changed clock, so the chapter jumper,
 * pause and 2× speed stay exact: scene time runs at 0.3× between 58 s and 72 s.
 */
export function computeSwordfishSceneTime(elapsed: number): number {
  const t = Math.max(0, elapsed);
  if (t < SWORDFISH_BULLET_SEC) return t;
  if (t < SWORDFISH_STRIKE_SEC) return SWORDFISH_BULLET_SEC + SWORDFISH_BULLET_RATE * (t - SWORDFISH_BULLET_SEC);
  return SWORDFISH_BULLET_SEC + SWORDFISH_BULLET_RATE * (SWORDFISH_STRIKE_SEC - SWORDFISH_BULLET_SEC) + (t - SWORDFISH_STRIKE_SEC);
}

export function computeSwordfishVisionMode(elapsed: number): 'normal' | 'cold_eye' | 'bullet_time' {
  if (elapsed >= SWORDFISH_COLD_EYE_SEC && elapsed < SWORDFISH_BULLET_SEC) return 'cold_eye';
  if (elapsed >= SWORDFISH_BULLET_SEC && elapsed < SWORDFISH_STRIKE_SEC) return 'bullet_time';
  return 'normal';
}

/** Swordfish depth (m) before bobbing: cruise at 3 m, dive 3 → 500 m over 3–22 s, then hunt at 500 m. */
export function computeSwordfishDiveDepthM(elapsed: number): number {
  if (elapsed < 3) return 3;
  if (elapsed < 22) return 3 + (SWORDFISH_HUNT_DEPTH_M - 3) * smoothRange(3, 22, elapsed);
  return SWORDFISH_HUNT_DEPTH_M;
}

/** Straits of Florida water temperature (°C): ~28°C at the surface, ~9°C at 500 m. */
export function computeSwordfishWaterTempC(depthM: number): number {
  return 9 + 19 * Math.exp(-Math.max(0, depthM) / 120);
}

/** Eye/brain temperature (°C): the heater adds +2°C near the surface, rising to ~+12°C in cold water. */
export function computeSwordfishEyeTempC(depthM: number): number {
  const d = Math.max(0, depthM);
  return computeSwordfishWaterTempC(d) + 2 + 10 * (1 - Math.exp(-d / 150));
}

/** Body temperature (°C): follows the water with a ~6 s on-screen lag (only the eye and brain are heated). */
export function computeSwordfishBodyTempC(elapsed: number): number {
  return computeSwordfishWaterTempC(computeSwordfishDiveDepthM(Math.max(0, elapsed - 6)));
}

/** Illustrative motion snapshots per second: ~4 for a 9°C eye, ×10 per +11.8°C, capped at ~40. */
export function computeSwordfishSnapshotsPerSec(eyeTempC: number): number {
  return Math.min(40, SWORDFISH_COLD_SNAPSHOTS_PER_SEC * Math.pow(10, (eyeTempC - 9.3) / 11.8));
}

/** Sideways head swing (rad) of the slash: wind-up (75.0 s) → swing through the school → recover (76.6 s). */
export function computeSwordfishBladeYaw(elapsed: number): number {
  const t = elapsed;
  if (t < 75.0 || t > 76.6) return 0;
  if (t < 75.35) return lerpNum(0, -0.9, smoothRange(75.0, 75.35, t));
  if (t < 75.75) return lerpNum(-0.9, 1.0, smoothRange(75.35, 75.75, t));
  return lerpNum(1.0, 0, smoothRange(75.75, 76.6, t));
}

/** Scene layout shared by the model, renderer and hit-testing. */
export interface SwordfishLayout {
  sceneWidthPx: number;
  bodyLengthPx: number;
  scenePxPerM: number;
}

function sfHash(i: number, k: number): number {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

const SF_FRONT_HOMES: readonly (readonly [number, number])[] = [
  [-0.075, 0],
  [-0.02, -4.8],
  [-0.045, 3.7],
  [0.03, 1.8],
  [0, -2.2],
  [-0.06, -1.8],
];
/** School member homes: x offset (fraction of scene width from the school centre) and depth offset (m). */
const SF_SQUID_HOMES = Array.from({ length: SWORDFISH_SQUID_COUNT }, (_, i) => ({
  hx: i < SF_FRONT_HOMES.length ? SF_FRONT_HOMES[i]![0] : -0.01 + sfHash(i, 10) * 0.1,
  dyM: i < SF_FRONT_HOMES.length ? SF_FRONT_HOMES[i]![1] : (sfHash(i, 11) - 0.5) * 13,
  period: 1.15 + sfHash(i, 12) * 0.55,
  ph: sfHash(i, 13) * 3,
  size: 0.85 + sfHash(i, 14) * 0.35,
}));

export function computeSwordfishSchoolX(layout: SwordfishLayout): number {
  // Keeps the school clear of the temperature panel on the right edge
  return layout.sceneWidthPx * (layout.sceneWidthPx < 640 ? 0.7 : 0.62);
}

/** Free-swimming squid position (jet burst, then hover) before the strike; `sceneSec` is warped scene time. */
function sfSquidFree(i: number, sceneSec: number, layout: SwordfishLayout): { x: number; depthM: number; angleRad: number; jet: number } {
  const q = SF_SQUID_HOMES[i]!;
  const pxm = layout.scenePxPerM;
  const hx = computeSwordfishSchoolX(layout) + q.hx * layout.sceneWidthPx;
  const hd = SWORDFISH_HUNT_DEPTH_M + q.dyM;
  const phase = (sceneSec + q.ph) / q.period;
  const k = Math.floor(phase);
  const u = phase - k;
  const tgt = (kk: number) => ({ x: hx + (sfHash(i, kk * 3 + 100) - 0.5) * 90, d: hd + ((sfHash(i, kk * 3 + 101) - 0.5) * 60) / pxm });
  const a = tgt(k - 1);
  const b = tgt(k);
  const e = 1 - Math.pow(1 - Math.min(1, u / 0.2), 3);
  return {
    x: lerpNum(a.x, b.x, e),
    depthM: lerpNum(a.d, b.d, e),
    // Squid jet mantle-first: the body points along the direction of travel
    angleRad: Math.atan2((b.d - a.d) * pxm, b.x - a.x),
    jet: u < 0.2 ? 1 - u / 0.2 : 0,
  };
}

/** Position of a stunned squid after the slash: frozen at contact, then tumbling and sinking slowly. */
function sfSquidStunned(i: number, elapsed: number, layout: SwordfishLayout): { x: number; depthM: number; angleRad: number; jet: number } {
  const p = sfSquidFree(i, computeSwordfishSceneTime(SWORDFISH_HIT_SEC), layout);
  const tau = Math.max(0, elapsed - SWORDFISH_HIT_SEC);
  return { x: p.x + 10 * tau, depthM: p.depthM + (28 * tau) / layout.scenePxPerM, angleRad: p.angleRad + tau * 2.2 * (i % 2 ? 1 : -1), jet: 0 };
}

interface SwordfishPathSample {
  x: number;
  depthM: number;
}

/** Key x positions (scene px) for the stalk, burst and slash, derived from the target squid's home. */
function sfKeyX(layout: SwordfishLayout): { x0: number; xb: number; xc: number } {
  const W = layout.sceneWidthPx;
  const L = layout.bodyLengthPx;
  const x0 = Math.max(W * (W < 640 ? 0.22 : 0.27), 0.53 * L);
  const sq0x = computeSwordfishSchoolX(layout) + SF_SQUID_HOMES[0]!.hx * W;
  return { x0, xb: Math.max(x0, sq0x - 0.68 * L), xc: Math.max(x0, sq0x - 0.47 * L) };
}

/**
 * Parametric path of the swordfish body centre: dive (3–22 s) → cruise in the dark (22–48) → stalk (48–72)
 * → burst (72–75.2) → slash (75.2–76.6) → glide to the stunned target and swallow (76.6–79.5) → cruise on.
 */
function sfFishBase(elapsed: number, layout: SwordfishLayout): SwordfishPathSample {
  const t = elapsed;
  const L = layout.bodyLengthPx;
  const W = layout.sceneWidthPx;
  const pxm = layout.scenePxPerM;
  const K = sfKeyX(layout);
  const bobM = (Math.sin(computeSwordfishSceneTime(t) * 0.8) * 4) / pxm;
  const H = SWORDFISH_HUNT_DEPTH_M;
  if (t < 48) return { x: K.x0 + (t > 24 ? (t - 24) * 0.6 : 0), depthM: computeSwordfishDiveDepthM(t) + (t > 22 ? bobM * smoothRange(22, 24, t) : 0) };
  const x48 = K.x0 + 24 * 0.6;
  if (t < SWORDFISH_STRIKE_SEC) return { x: lerpNum(x48, Math.max(x48, K.xb), smoothRange(48, SWORDFISH_STRIKE_SEC, t)), depthM: H + bobM };
  const xb = Math.max(x48, K.xb);
  const xc = Math.max(xb, K.xc);
  const bobEnd = (Math.sin(computeSwordfishSceneTime(SWORDFISH_STRIKE_SEC) * 0.8) * 4) / pxm;
  if (t < 75.2) return { x: lerpNum(xb, xc, Math.pow(smoothRange(SWORDFISH_STRIKE_SEC, 75.2, t), 1.6)), depthM: H + bobEnd * (1 - smoothRange(72, 73, t)) };
  if (t < 76.6) return { x: xc + 0.03 * L * smoothRange(75.2, 76.6, t), depthM: H };
  const q = sfSquidStunned(0, SWORDFISH_GULP_SEC, layout);
  const target = { x: q.x - 0.215 * L * Math.cos(0.22), d: q.depthM - (0.215 * L * Math.sin(0.22)) / pxm };
  if (t < SWORDFISH_GULP_SEC) {
    const u = smoothRange(76.6, SWORDFISH_GULP_SEC, t);
    const p0 = { x: xc + 0.03 * L, d: H };
    const p1 = { x: xc + 0.16 * L, d: H + 6 / pxm };
    const m = 1 - u;
    return { x: m * m * p0.x + 2 * m * u * p1.x + u * u * target.x, depthM: m * m * p0.d + 2 * m * u * p1.d + u * u * target.d };
  }
  const endX = Math.max(target.x, Math.min(target.x + W * 0.1, W - 0.52 * L));
  return {
    x: lerpNum(target.x, endX, smoothRange(SWORDFISH_GULP_SEC, SWORDFISH_STORY_DURATION_SEC, t)),
    depthM: lerpNum(target.d, H - 10 / pxm, smoothRange(SWORDFISH_GULP_SEC + 1, SWORDFISH_STORY_DURATION_SEC, t)),
  };
}

/** Full swordfish pose: position plus pitch (nose-down during the dive, along the velocity afterwards). */
export function evaluateSwordfishPose(elapsed: number, layout: SwordfishLayout, duration = SWORDFISH_STORY_DURATION_SEC): SwordfishPathSample & { pitchRad: number } {
  const p = sfFishBase(elapsed, layout);
  let pitchRad: number;
  if (elapsed < 22) {
    const u = Math.max(0, Math.min(1, (elapsed - 3) / 19));
    pitchRad = 0.8 * 4 * u * (1 - u);
  } else {
    const a0 = sfFishBase(Math.max(0, elapsed - 0.1), layout);
    const a1 = sfFishBase(Math.min(duration - 0.001, elapsed + 0.1), layout);
    const vx = (a1.x - a0.x) / 0.2 + 0.03 * layout.sceneWidthPx;
    const vy = ((a1.depthM - a0.depthM) * layout.scenePxPerM) / 0.2;
    pitchRad = Math.max(-0.5, Math.min(0.5, Math.atan2(vy, vx)));
    // Blend out of the dive so the body levels off smoothly at the bottom
    if (elapsed < 23) pitchRad = lerpNum(0, pitchRad, smoothRange(22, 23, elapsed));
  }
  return { ...p, pitchRad };
}

/** Maps a swordfish body-local point (body-length units, facing +x, +y down) to scene `{x, depthM}`. */
export function swordfishLocalToScene(
  ep: Pick<SwordfishBulletTimeState, 'fishX' | 'fishDepthM' | 'pitchRad' | 'bodyLengthPx' | 'scenePxPerM'>,
  lx: number,
  ly: number
): { x: number; depthM: number } {
  const L = ep.bodyLengthPx;
  const c = Math.cos(ep.pitchRad);
  const s = Math.sin(ep.pitchRad);
  const x = lx * L;
  const y = ly * L;
  return { x: ep.fishX + x * c - y * s, depthM: ep.fishDepthM + (x * s + y * c) / ep.scenePxPerM };
}

/** Bill tip in body-local units for a given sideways swing: foreshortened, tilted by a slightly raised camera. */
export function swordfishBillTipLocal(yawRad: number): { x: number; y: number } {
  const Lb = 0.3;
  return { x: 0.205 + Lb * Math.cos(yawRad), y: -0.004 - 0.22 * Lb * Math.sin(yawRad) };
}

/**
 * One squid of the school at `elapsed`, with an optional scene-time override (the renderer samples earlier
 * scene times for cold-eye ghosts and bullet-time trails). Pure function of time and layout.
 */
export function evaluateSwordfishSquid(i: number, elapsed: number, layout: SwordfishLayout, sceneSecOverride?: number): SwordfishSquidSample {
  const t = elapsed;
  const sceneSec = sceneSecOverride ?? computeSwordfishSceneTime(t);
  const q = SF_SQUID_HOMES[i]!;
  const stunned = SWORDFISH_STUNNED_SQUID.has(i) && t >= SWORDFISH_HIT_SEC;
  const eaten = i === 0 && t >= SWORDFISH_GULP_SEC;
  let alpha = t < 24 ? 0 : 0.3 + 0.7 * smoothRange(42, 50, t);
  let lights = 1;
  const size = q.size * (0.7 + 0.3 * smoothRange(30, 48, t));
  if (eaten) {
    const p = sfSquidStunned(i, SWORDFISH_GULP_SEC, layout);
    return { ...p, alpha: 0, lights: 0, size, stunned: true, eaten: true };
  }
  if (stunned) {
    const p = sfSquidStunned(i, t, layout);
    const tau = t - SWORDFISH_HIT_SEC;
    lights = (0.4 + 0.6 * Math.abs(Math.sin(tau * 14))) * Math.exp(-tau * 0.25);
    if (t > 86) alpha *= 1 - smoothRange(86, 92, t);
    return { ...p, alpha, lights, size, stunned: true, eaten: false };
  }
  const p = sfSquidFree(i, sceneSec, layout);
  // The school drifts in from the dark during Ch 2
  p.x += (1 - smoothRange(30, 48, t)) * layout.sceneWidthPx * 0.14;
  if (t >= SWORDFISH_HIT_SEC) {
    // The rest of the school jets away from the strike point
    const tau = t - SWORDFISH_HIT_SEC;
    const hit = sfHitPoint(layout);
    const dx = p.x - hit.x;
    const dy = (p.depthM - hit.depthM) * layout.scenePxPerM;
    const n = Math.hypot(dx, dy) || 1;
    const push = (1 - Math.exp(-tau * 3)) * layout.sceneWidthPx * 0.4;
    p.x += (dx / n) * push;
    p.depthM += ((dy / n) * push * 0.7) / layout.scenePxPerM;
    p.angleRad = Math.atan2(dy, dx);
    p.jet = Math.exp(-tau * 2);
    alpha *= 1 - smoothRange(SWORDFISH_HIT_SEC + 0.5, SWORDFISH_HIT_SEC + 2.5, t);
  }
  return { ...p, alpha, lights, size, stunned: false, eaten: false };
}

/** Where the bill sweeps through the school (scene px / real metres): the un-yawed bill tip at contact. */
function sfHitPoint(layout: SwordfishLayout): { x: number; depthM: number } {
  const pose = evaluateSwordfishPose(SWORDFISH_HIT_SEC, layout);
  return swordfishLocalToScene(
    { fishX: pose.x, fishDepthM: pose.depthM, pitchRad: pose.pitchRad, bodyLengthPx: layout.bodyLengthPx, scenePxPerM: layout.scenePxPerM },
    0.5,
    0
  );
}

/**
 * Converts a real depth in the tracking scene into the "world depth" used by the global camera
 * (`depthToScreenY` at `pxPerMeter`, camera parked at 0), so spotlights and click targets line up with the
 * zoomed drawing: the scene camera depth `cameraDepthM` sits on the global camera's anchor line.
 */
export function swordfishSceneDepthToWorld(
  depthM: number,
  cameraDepthM: number,
  pxPerMeter = 4.5,
  scenePxPerM = SWORDFISH_SCENE_PX_PER_M
): number {
  return ((depthM - cameraDepthM) * scenePxPerM) / pxPerMeter;
}

/** Initializes Episode 13 in the Straits of Florida; the swordfish is drawn ~2× life size for readability. */
export function createSwordfishBulletTimeState(anchorX: number, viewportWidth?: number): SwordfishBulletTimeState {
  const sceneWidthPx = Math.round(Math.max(320, viewportWidth ?? anchorX / 0.56));
  const bodyLengthPx = Math.round(Math.max(220, Math.min(480, sceneWidthPx * (sceneWidthPx < 640 ? 0.6 : 0.33))));
  const state: SwordfishBulletTimeState = {
    kind: 'swordfish_bullet_time',
    elapsed: 0,
    duration: SWORDFISH_DURATION_SEC,
    storyTimeSec: 0,
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx,
    scenePxPerM: SWORDFISH_SCENE_PX_PER_M,
    bodyLengthPx,
    sceneTimeSec: 0,
    visionMode: 'normal',
    bulletAmt: 0,
    lockAmt: 0,
    cameraDepthM: 3,
    fishX: 0,
    fishDepthM: 3,
    pitchRad: 0,
    bladeYawRad: 0,
    jawOpen: 0,
    tailEffort: 0,
    waterTempC: 28,
    eyeTempC: 30,
    bodyTempC: 28,
    lightPct: 100,
    snapshotsPerSec: 40,
    pressureAtm: 1,
    localTempC: 28,
    scatteringLayerDepthM: 10,
    squid: [],
    eyeX: 0,
    eyeDepthM: 0,
    heaterX: 0,
    heaterDepthM: 0,
    billBaseX: 0,
    billBaseDepthM: 0,
    billTipX: 0,
    billTipDepthM: 0,
    schoolX: 0,
    schoolDepthM: SWORDFISH_HUNT_DEPTH_M,
    slashAgeSec: -1,
    gulpAgeSec: -1,
    diveTriggered: false,
    coldEyeTriggered: false,
    bulletTriggered: false,
    lockTriggered: false,
    slashTriggered: false,
    gulpTriggered: false,
    phaseLabel: 'Sunrise at the Surface',
  };
  stepSwordfishBulletTimeEpisode(state, 0);
  return state;
}

/**
 * Advances Episode 13 across its 4 chapters. Every value is a pure function of `elapsed`, mapped onto the
 * 96 s storyboard by `computeSwordfishStoryTime` (story-clock times below; real chapters are 30/28/24/26 s):
 *   - Ch 1 (0–24 s): sunrise, dive 3 → 500 m following the scattering layer; water 28 → 9°C
 *   - Ch 2 (24–48 s): cold body, warm eyes (+12°C) from the heater organ; the squid school drifts in
 *   - Ch 3 (48–72 s): the chase through a cold eye (48–58, ~4 snapshots/s), then warm-eye bullet-time (58–72, 0.3×)
 *   - Ch 4 (72–98 s): burst, sideways slash (~75.55 s), swallow the stunned target (~79.5 s), cruise on
 */
export function stepSwordfishBulletTimeEpisode(
  ep: SwordfishBulletTimeState,
  dt: number
): {
  chapterChanged: boolean;
  chapter: 0 | 1 | 2 | 3;
  diveEvent: boolean;
  coldEyeEvent: boolean;
  bulletEvent: boolean;
  lockEvent: boolean;
  slashEvent: boolean;
  gulpEvent: boolean;
  completed: boolean;
} {
  const prevChapter = ep.chapter;
  const safeDt = Math.max(0, dt);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + safeDt);
  // Everything below runs on the story clock (see SWORDFISH_CHAPTER_ELAPSED_SEC)
  const t = getEpisodeStoryTime(ep);
  ep.storyTimeSec = t;
  const newChapter: 0 | 1 | 2 | 3 = t < 24 ? 0 : t < 48 ? 1 : t < 72 ? 2 : 3;
  ep.chapter = newChapter;
  const chapterChanged = newChapter !== prevChapter;
  if (ep.elapsed >= ep.duration - 1e-6) {
    ep.elapsed = ep.duration;
    ep.completed = true;
  }

  const layout: SwordfishLayout = { sceneWidthPx: ep.sceneWidthPx, bodyLengthPx: ep.bodyLengthPx, scenePxPerM: ep.scenePxPerM };
  ep.sceneTimeSec = computeSwordfishSceneTime(t);
  ep.visionMode = computeSwordfishVisionMode(t);
  ep.bulletAmt = t >= SWORDFISH_BULLET_SEC && t < SWORDFISH_STRIKE_SEC + 0.6 ? smoothRange(58, 58.6, t) * (1 - smoothRange(72, 72.6, t)) : 0;
  ep.lockAmt = t < SWORDFISH_STRIKE_SEC ? smoothRange(59, 62, t) : 0;

  const pose = evaluateSwordfishPose(t, layout);
  ep.fishX = pose.x;
  ep.fishDepthM = pose.depthM;
  ep.pitchRad = pose.pitchRad;
  ep.cameraDepthM = computeSwordfishDiveDepthM(t);
  ep.bladeYawRad = computeSwordfishBladeYaw(t);
  ep.jawOpen = t > SWORDFISH_GULP_SEC - 0.5 && t < SWORDFISH_GULP_SEC + 0.4 ? 0.35 * Math.sin((Math.PI * (t - (SWORDFISH_GULP_SEC - 0.5))) / 0.9) : 0;
  ep.tailEffort = t > SWORDFISH_STRIKE_SEC && t < 75.4 ? smoothRange(72, 72.4, t) : t > 3 && t < 20 ? 0.35 : 0;

  const d = Math.max(0, ep.fishDepthM);
  ep.waterTempC = Number(computeSwordfishWaterTempC(d).toFixed(2));
  ep.eyeTempC = Number(computeSwordfishEyeTempC(d).toFixed(2));
  ep.bodyTempC = Number(computeSwordfishBodyTempC(t).toFixed(2));
  ep.lightPct = 100 * Math.exp(-d / 45);
  ep.snapshotsPerSec = ep.visionMode === 'cold_eye' ? SWORDFISH_COLD_SNAPSHOTS_PER_SEC : computeSwordfishSnapshotsPerSec(ep.eyeTempC);
  ep.pressureAtm = Number((1 + d / 10).toFixed(1));
  ep.localTempC = ep.waterTempC;
  // The scattering layer sinks just ahead of the swordfish ("following the food elevator")
  ep.scatteringLayerDepthM = Math.min(SWORDFISH_HUNT_DEPTH_M, computeSwordfishDiveDepthM(t + 1.5) + 4);

  const squid: SwordfishSquidSample[] = [];
  for (let i = 0; i < SWORDFISH_SQUID_COUNT; i++) squid.push(evaluateSwordfishSquid(i, t, layout));
  ep.squid = squid;

  const eye = swordfishLocalToScene(ep, 0.165, -0.018);
  const heater = swordfishLocalToScene(ep, 0.135, -0.03);
  const base = swordfishLocalToScene(ep, 0.205, -0.004);
  const tipL = swordfishBillTipLocal(ep.bladeYawRad);
  const tip = swordfishLocalToScene(ep, tipL.x, tipL.y);
  ep.eyeX = eye.x;
  ep.eyeDepthM = eye.depthM;
  ep.heaterX = heater.x;
  ep.heaterDepthM = heater.depthM;
  ep.billBaseX = base.x;
  ep.billBaseDepthM = base.depthM;
  ep.billTipX = tip.x;
  ep.billTipDepthM = tip.depthM;
  ep.schoolX = computeSwordfishSchoolX(layout) + (1 - smoothRange(30, 48, t)) * ep.sceneWidthPx * 0.14;
  ep.schoolDepthM = SWORDFISH_HUNT_DEPTH_M;
  ep.slashAgeSec = t >= SWORDFISH_HIT_SEC ? t - SWORDFISH_HIT_SEC : -1;
  ep.gulpAgeSec = t >= SWORDFISH_GULP_SEC ? t - SWORDFISH_GULP_SEC : -1;

  if (t < 3) ep.phaseLabel = 'Sunrise at the Surface';
  else if (t < 22) ep.phaseLabel = 'Diving into Midnight';
  else if (t < 26) ep.phaseLabel = '500 m: Dark as Midnight';
  else if (t < 38) ep.phaseLabel = 'The Heater Behind the Eyes';
  else if (t < 48) ep.phaseLabel = 'Warm Eyes, Cold Body';
  else if (t < SWORDFISH_BULLET_SEC) ep.phaseLabel = 'If Its Eyes Were Cold…';
  else if (t < SWORDFISH_STRIKE_SEC) ep.phaseLabel = ep.lockAmt < 0.95 ? 'Bullet-Time Vision' : 'Bullet-Time: Target Locked';
  else if (t < 75.2) ep.phaseLabel = 'Burst Attack';
  else if (t < 77) ep.phaseLabel = 'The Sword Strike';
  else if (t < 81) ep.phaseLabel = 'Swallowed Whole';
  else ep.phaseLabel = 'Hunting in the Dark All Day';

  const fire = (flag: 'diveTriggered' | 'coldEyeTriggered' | 'bulletTriggered' | 'lockTriggered' | 'slashTriggered' | 'gulpTriggered', cond: boolean): boolean => {
    if (ep[flag] || !cond) return false;
    ep[flag] = true;
    return true;
  };
  const diveEvent = fire('diveTriggered', t >= 3);
  const coldEyeEvent = fire('coldEyeTriggered', t >= SWORDFISH_COLD_EYE_SEC);
  const bulletEvent = fire('bulletTriggered', t >= SWORDFISH_BULLET_SEC);
  const lockEvent = fire('lockTriggered', t >= 62);
  const slashEvent = fire('slashTriggered', t >= SWORDFISH_HIT_SEC);
  const gulpEvent = fire('gulpTriggered', t >= SWORDFISH_GULP_SEC);

  return { chapterChanged, chapter: newChapter, diveEvent, coldEyeEvent, bulletEvent, lockEvent, slashEvent, gulpEvent, completed: ep.completed };
}

/** Canonical list of Rare Episode spotlight feature keys (12 per episode, 3 per chapter). */
export const EPISODE_SPOTLIGHT_KEYS_BY_EPISODE: Record<
  RareEpisodeId,
  readonly EpisodeSpotlightFeatureKey[]
> = {
  brinicle: [
    'brinicle_sea_ice_rejection',
    'brinicle_supercooled_brine',
    'brinicle_density_plunge',
    'brinicle_ice_chimney',
    'brinicle_crystal_tip',
    'brinicle_icefish_dodge',
    'brinicle_seabed_touchdown',
    'brinicle_frost_web',
    'brinicle_benthic_encase',
    'brinicle_icefish_escape',
    'brinicle_haline_halo',
    'brinicle_freezing_physics',
  ],
  hydrothermal: [
    'vent_rift_crack',
    'vent_sulfide_chimney',
    'vent_pressure_wall',
    'vent_supercritical_plume',
    'vent_black_smoke',
    'vent_thermal_gradient',
    'vent_yeti_farming',
    'vent_goldilocks_zone',
    'vent_bacteria_snow',
    'vent_chemosynthesis',
    'vent_ghost_octopus',
    'vent_europa_blueprint',
  ],
  whalefall: [
    'whalefall_pod_vigil',
    'whalefall_final_breath',
    'whalefall_abyssal_sink',
    'whalefall_scent_plume',
    'whalefall_scavengers',
    'whalefall_giant_isopods',
    'whalefall_ivory_skeleton',
    'whalefall_osedax',
    'whalefall_lipid_harvest',
    'whalefall_sulfide_mats',
    'whalefall_reef',
    'whalefall_stepping_stone',
  ],
  dvm: [
    'dvm_polar_dusk',
    'dvm_isolume_elevator',
    'dvm_krill_vanguard',
    'dvm_counter_illum',
    'dvm_jellies_squids',
    'dvm_largest_migration',
    'dvm_phantom_seafloor',
    'dvm_swim_bladders',
    'dvm_sleeping_predators',
    'dvm_dawn_alarm',
    'dvm_predawn_retreat',
    'dvm_carbon_pump',
  ],
  bubble_net: [
    'bubblenet_spiral_dive',
    'bubblenet_krill_baitball',
    'bubblenet_flanker_guard',
    'bubblenet_boyle_curtain',
    'bubblenet_acoustic_wall',
    'bubblenet_tightening_net',
    'bubblenet_trumpet_call',
    'bubblenet_jaw_gape',
    'bubblenet_trumpet_lunge',
    'bubblenet_clamped_pouch',
    'bubblenet_baleen_sieve',
    'bubblenet_tongue_press',
  ],
  orca_wave_wash: [
    'orcawash_spy_hop',
    'orcawash_pulsed_calls',
    'orcawash_submerged_apron',
    'orcawash_abreast_formation',
    'orcawash_kelvin_superposition',
    'orcawash_first_fracture',
    'orcawash_sub_ice_dive',
    'orcawash_shrinking_floe',
    'orcawash_wash_off',
    'orcawash_bubble_burst',
    'orcawash_seal_escape',
    'orcawash_fast_ice_refuge',
  ],
  brine_pool: [
    'brine_underwater_shore',
    'brine_salt_diapir_rim',
    'brine_internal_wave',
    'brine_buoyancy_bounce',
    'brine_density_wall',
    'brine_salt_beats_heat',
    'brine_eel_plunge',
    'brine_toxic_spasm',
    'brine_oxygen_recoil',
    'brine_mussel_ring',
    'brine_rim_grazers',
    'brine_methane_seep',
  ],
  barreleye_thief: [
    'barreleye_nostril_illusion',
    'barreleye_glass_dome',
    'barreleye_siphonophore_chandelier',
    'barreleye_copepod_snare',
    'barreleye_green_filter',
    'barreleye_counter_illum_break',
    'barreleye_gimbal_rotate',
    'barreleye_tentacle_part',
    'barreleye_dome_deflect',
    'barreleye_smooth_escape',
    'barreleye_eye_reset',
    'barreleye_optical_instrument',
  ],
  thresher_whip: [
    'thresher_scythe_tail',
    'thresher_baitball_herd',
    'thresher_pelagic_depth',
    'thresher_pectoral_brake',
    'thresher_nose_pitch',
    'thresher_spine_coil',
    'thresher_fullspeed_crack',
    'thresher_slowmo_replay',
    'thresher_cavitation_arc',
    'thresher_loose_scales',
    'thresher_stunned_drift',
    'thresher_calm_harvest',
  ],
  blue_whale_gulp: [
    'bluewhale_krill_swarm',
    'bluewhale_scale',
    'bluewhale_slow_heart',
    'bluewhale_fluke_power',
    'bluewhale_side_roll',
    'bluewhale_jaw_drop',
    'bluewhale_pleats_unfold',
    'bluewhale_parachute',
    'bluewhale_baleen_filter',
    'bluewhale_two_bpm',
    'bluewhale_daily_krill',
    'bluewhale_spout',
  ],
  iguana_cold_dive: [
    'iguana_only_sea_lizard',
    'iguana_black_skin',
    'iguana_heat_charge',
    'iguana_cold_current',
    'iguana_tail_scull',
    'iguana_slow_heart',
    'iguana_claw_grip',
    'iguana_three_point_teeth',
    'iguana_turn_back',
    'iguana_double_speed_warmup',
    'iguana_salt_sneeze',
    'iguana_salt_wig',
  ],
  swordfish_bullet_time: [
    'swordfish_dawn_dive',
    'swordfish_scattering_layer',
    'swordfish_cold_water',
    'swordfish_heater_organ',
    'swordfish_heat_exchanger',
    'swordfish_cold_body',
    'swordfish_cold_eye_view',
    'swordfish_bullet_time',
    'swordfish_giant_eye',
    'swordfish_flat_sword',
    'swordfish_side_slash',
    'swordfish_no_teeth',
  ],
  gannet_plunge_dive: [
    'gannet_cold_corridor',
    'gannet_dolphin_herd',
    'gannet_binocular_lock',
    'gannet_m_tuck',
    'gannet_airbag_inflate',
    'gannet_spear_entry',
    'gannet_bubble_cone',
    'gannet_squadron_rain',
    'gannet_underwater_flight',
    'gannet_underwater_gulp',
    'gannet_diving_heart',
    'gannet_buoyant_launch',
  ],
  cuttlefish_hypnosis: [
    'cuttlefish_spencer_reef',
    'cuttlefish_3d_papillae',
    'cuttlefish_w_pupil',
    'cuttlefish_skirt_fin',
    'cuttlefish_passing_cloud',
    'cuttlefish_neural_skin',
    'cuttlefish_arm_crown',
    'cuttlefish_bullet_harpoon',
    'cuttlefish_cuttlebone_trim',
    'cuttlefish_dolphin_ambush',
    'cuttlefish_ink_pseudomorph',
    'cuttlefish_instant_vanish',
  ],
  mantis_shrimp_strike: [
    'mantis_gbr_reef',
    'mantis_16ch_barcode',
    'mantis_trinocular_lock',
    'mantis_extensor_load',
    'mantis_saddle_crossbow',
    'mantis_sclerite_latch',
    'mantis_lamsa_launch',
    'mantis_direct_hit1',
    'mantis_cavitation_hit2',
    'mantis_bouligand_survives',
    'mantis_burrow_feast',
    'mantis_meral_display',
  ],
  manta_ricochet: [
    'manta_hanifaru_bay',
    'manta_tidal_culdesac',
    'manta_lobe_unfurl',
    'manta_barrel_roll',
    'manta_ram_ventilation',
    'manta_wing_radials',
    'manta_ricochet_physics',
    'manta_micro_vortices',
    'manta_zero_clog',
    'manta_drafting_chain',
    'manta_cyclone_wall',
    'manta_spiral_stomach',
  ],
  electric_ray_battery: [
    'ray_sicily_seabed',
    'ray_sand_cloak',
    'ray_lorenzini_sense',
    'ray_electric_organs',
    'ray_series_stack',
    'ray_insulation_shield',
    'ray_real_speed_shock',
    'ray_sync_command',
    'ray_200v_dipole',
    'ray_whole_swallow',
    'ray_battery_recharge',
    'ray_camouflage_reset',
  ],
  hammerhead_breath_hold: [
    'hammerhead_seamount_school',
    'hammerhead_cephalofoil_lift',
    'hammerhead_dusk_plunge',
    'hammerhead_thermocline_dive',
    'hammerhead_gill_seal',
    'hammerhead_core_thermos',
    'hammerhead_squid_biolum',
    'hammerhead_electro_sweep',
    'hammerhead_ampullae_lock',
    'hammerhead_ascent_chill',
    'hammerhead_290m_gills_open',
    'hammerhead_surface_recharge',
  ],
  sailfish_invisible_sword: [
    'sailfish_pack_spot',
    'sailfish_small_school',
    'sailfish_sails_up',
    'sailfish_bill_tip',
    'sailfish_calm_school',
    'sailfish_dark_flash',
    'sailfish_slash_arc',
    'sailfish_top_view',
    'sailfish_scale_spray',
    'sailfish_active_attacker',
    'sailfish_wounded_straggler',
    'sailfish_myth_badge',
  ],
  octopus_long_watch: [
    'octopus_web_pounce',
    'octopus_shell_drill',
    'octopus_midden',
    'octopus_den_squeeze',
    'octopus_egg_strings',
    'octopus_hunting_stops',
    'octopus_siphon_jets',
    'octopus_egg_thief',
    'octopus_embryo_eyes',
    'octopus_hatchling_rise',
    'octopus_moon_light',
    'octopus_last_watch',
  ],
  humboldt_squid_double_life: [
    'humboldt_hero_mantle',
    'humboldt_neighbour_glow',
    'humboldt_o2_gradient',
    'humboldt_jet_funnel',
    'humboldt_lanternfish_col',
    'humboldt_depth_climb',
    'humboldt_flash_signal',
    'humboldt_tentacle_clubs',
    'humboldt_beak_handoff',
    'humboldt_water_push',
    'humboldt_ink_cloud',
    'humboldt_whale_jaw',
  ],
  larvacean_mucus_palace: [
    'larvacean_outer_house',
    'larvacean_architect',
    'larvacean_inner_filter',
    'larvacean_tail_pump',
    'larvacean_coarse_screens',
    'larvacean_food_stream',
    'larvacean_clogged_screen',
    'larvacean_getaway',
    'larvacean_new_house',
    'larvacean_sinker_fall',
    'larvacean_midwater_diner',
    'larvacean_seafloor_diner',
  ],
  coral_spawning: [
    'coral_moonlight_cue',
    'coral_cryptochrome_ring',
    'coral_spring_warmth',
    'coral_bundle_setting',
    'coral_lipid_droplets',
    'coral_colony_sync',
    'coral_polyp_erupt',
    'coral_upward_snow',
    'coral_predator_swamp',
    'coral_surface_slick',
    'coral_planula_swim',
    'coral_algae_settle',
  ],
  dolphin_mud_ring: [
    'dolphin_shallow_bank',
    'dolphin_blowhole_breath',
    'dolphin_mullet_school',
    'dolphin_ring_maker_spin',
    'dolphin_silt_wall',
    'dolphin_melon_sonar',
    'dolphin_ring_closes',
    'dolphin_airborne_leap',
    'dolphin_pan_bone_jaw',
    'dolphin_share_catches',
    'dolphin_mud_settles',
    'dolphin_rare_skill',
  ],
};

// ============================================================================
// Episode 14: Cape Gannet & The Sardine Run — "The 100 km/h Plunge-Dive"
// ============================================================================

export const GANNET_DURATION_SEC = 96;
export const GANNET_SLOW_START_SEC = 37.0;
export const GANNET_IMPACT_SEC = 43.57;
export const GANNET_SLOW_END_SEC = 46.8;

function gnClamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function gnLerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function gnSmoothstep(a: number, b: number, x: number): number {
  const t = gnClamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

export interface GannetImpactEval {
  impactU: number;
  altM: number;
  speedKmh: number;
  gForce: number;
  impactPulse: number;
  airbagInflate: number;
  bpm: number;
  pitchRad: number;
  splashProg: number;
  bubbleConeAlpha: number;
  cameraAltM: number;
  scenePxPerM: number;
}

/**
 * Pure parametric water-entry evaluator shared identically by Beat 2a (1.0x Real-Speed Plunge),
 * Beat 2b (Rewind Scrub), and Beat 2c (0.22x Slow-Mo Replay) so zero frame-recording buffer
 * is needed (per `rules/standards/high-speed-replay-spec.md`).
 *   impactU ∈ [0.00, 0.67]: +4.5 m -> 0.0 m aerial spear rush at 98 km/h
 *   impactU ≈ 0.67:         0.0 m surface breach -> 19.0 g deceleration peak
 *   impactU ∈ [0.67, 1.00]: 0.0 m -> -2.2 m silver bubble-cone spear & bradycardia
 */
export function evaluateGannetImpact(impactU: number, viewportHeight = 800): GannetImpactEval {
  const H = Math.max(420, viewportHeight);
  const u = gnClamp(impactU, 0, 1);
  const altM = gnLerp(4.5, -2.2, u);
  const dImpact = u - 0.67;
  const impactPulse =
    Math.exp(-(dImpact * dImpact) / 0.025) *
    gnSmoothstep(0.05, 0.35, u) *
    (1 - gnSmoothstep(0.92, 1.0, u));
  const gForce = 1.4 + impactPulse * 17.6;
  const speedKmh = gnLerp(98, 56, gnSmoothstep(0.65, 1.0, u));
  const airbagInflate = gnLerp(0.94, 0.8, gnSmoothstep(0.75, 1.0, u)) + impactPulse * 0.06;
  const bpm = gnLerp(184, 72, gnSmoothstep(0.68, 1.0, u));
  const pitchRad = Math.PI * 0.5;
  const splashProg = gnSmoothstep(0.62, 1.0, u);
  const bubbleConeAlpha = gnSmoothstep(0.66, 0.86, u);
  const cameraAltM = gnLerp(0.6, 0.3, gnSmoothstep(0.0, 0.35, u));
  const scenePxPerM = gnLerp(H / 14, H / 12.5, gnSmoothstep(0.0, 0.35, u));

  return {
    impactU: u,
    altM,
    speedKmh,
    gForce,
    impactPulse,
    airbagInflate,
    bpm,
    pitchRad,
    splashProg,
    bubbleConeAlpha,
    cameraAltM,
    scenePxPerM,
  };
}

export interface GannetKinematicsSample {
  altM: number;
  xNorm: number;
  pitchRad: number;
  facing: 1 | -1;
  speedKmh: number;
  gForce: number;
  wingFold: number;
  flapPhase: number;
  flapAmp: number;
  airbagInflate: number;
  impactPulse: number;
  bpm: number;
  slowMoAmt: number;
  ch2Beat: GannetCh2Beat;
  impactU: number;
  splashProg: number;
  bubbleConeAlpha: number;
  replayActive: boolean;
  rewindFlash: number;
  caughtSardine: number;
  stomachFill: number;
  cameraAltM: number;
  scenePxPerM: number;
  chapter: 0 | 1 | 2 | 3;
  phaseLabel: string;
}

/**
 * Pure deterministic kinematics for Episode 14 (Cape Gannet & The Sardine Run).
 * Altitude is in meters: `+30 m` sky -> `0 m` waterline -> `-12 m` underwater.
 */
export function computeGannetPlungeKinematics(
  elapsed: number,
  viewportHeight = 800
): GannetKinematicsSample {
  const t = gnClamp(elapsed, 0, GANNET_DURATION_SEC);
  const H = Math.max(420, viewportHeight);

  let altM = 27.5;
  let xNorm = 0;
  let pitchRad = 0;
  let facing: 1 | -1 = 1;
  let speedKmh = 46;
  let gForce = 1.0;
  let wingFold = 0;
  let flapPhase = t * 5.5;
  let flapAmp = 0.25;
  let airbagInflate = 0.08;
  let impactPulse = 0;
  let bpm = 162;
  let slowMoAmt = 0;
  let ch2Beat: GannetCh2Beat = t < 48 ? 'plunge' : 'live_after';
  let impactU = t < 48 ? 0 : 1;
  let splashProg = 0;
  let bubbleConeAlpha = 0;
  let replayActive = false;
  let rewindFlash = 0;
  let caughtSardine = 0;
  let stomachFill = 0;
  let cameraAltM = 10;
  let scenePxPerM = H / 44;
  let chapter: 0 | 1 | 2 | 3 = 0;
  let phaseLabel = 'Soaring over the Cold Corridor';

  if (t < 24) {
    chapter = 0;
    const loop = t * 0.55;
    const soarFade = 1 - gnSmoothstep(19, 24, t);
    xNorm = gnLerp(0.14, Math.sin(loop) * 0.22, soarFade);
    facing = soarFade < 0.05 || Math.cos(loop) >= 0 ? 1 : -1;
    altM = gnLerp(25.0, 27.5 + Math.sin(t * 0.9) * 1.4, soarFade);
    pitchRad = gnSmoothstep(20, 24, t) * 0.55;
    speedKmh = gnLerp(48, 44 + Math.sin(t * 0.8) * 5, soarFade);
    wingFold = gnSmoothstep(21, 24, t) * 0.15;
    flapAmp = gnLerp(0.75, 0.3 + 0.15 * Math.sin(t * 1.1), soarFade);
    airbagInflate = gnLerp(0.08, 0.1, gnSmoothstep(20, 24, t));
    cameraAltM = gnLerp(15, 7.5, gnSmoothstep(3, 18, t));
    scenePxPerM = H / 44;
    phaseLabel = t < 14 ? 'Soaring at +30 m' : 'Binocular Target Lock';
  } else if (t < 33.4) {
    chapter = 1;
    ch2Beat = 'plunge';
    const u = (t - 24) / 9.4;
    altM = gnLerp(25.0, 4.5, Math.pow(u, 1.48));
    xNorm = gnLerp(0.14, 0, gnSmoothstep(0, 0.6, u));
    facing = 1;
    pitchRad = gnLerp(0.55, Math.PI * 0.5, gnSmoothstep(0, 0.25, u));
    speedKmh = gnLerp(48, 98, Math.pow(u, 0.85));
    if (u < 0.42) {
      wingFold = gnLerp(0.15, 0.48, u / 0.42);
      flapAmp = gnLerp(0.75, 0.25, u / 0.42);
      flapPhase = 24 * 5.5 + (t - 24) * 14;
      phaseLabel = 'Powered Plunge Acceleration';
    } else if (u < 0.78) {
      wingFold = gnLerp(0.48, 0.62, (u - 0.42) / 0.36);
      flapAmp = gnLerp(0.25, 0.08, gnSmoothstep(0.42, 0.56, u));
      phaseLabel = 'M-Tuck Mid-Air Steering';
    } else {
      wingFold = gnLerp(0.62, 1.0, (u - 0.78) / 0.22);
      flapAmp = gnLerp(0.08, 0.0, gnSmoothstep(0.78, 0.92, u));
      phaseLabel = 'Needle-Spear Lock • Airbags Ready';
    }
    airbagInflate = gnLerp(0.1, 0.94, gnSmoothstep(0.55, 0.98, u));
    gForce = 1.0 + gnSmoothstep(0.6, 1.0, u) * 0.4;
    bpm = gnLerp(162, 184, gnSmoothstep(0, 0.7, u));
    cameraAltM = gnLerp(7.5, 0.6, gnSmoothstep(0.15, 1.0, u));
    scenePxPerM = gnLerp(H / 44, H / 14, gnSmoothstep(0.2, 1.0, u));
  } else if (t < 36.0) {
    // Beat 2a: 1.0x Real-Speed 98 km/h plunge splash (0.26 s entry + 2.34 s aftermath)
    chapter = 1;
    ch2Beat = 'real_speed';
    const u = t < 33.66 ? (t - 33.4) / 0.26 : 1;
    const k = evaluateGannetImpact(u, H);
    impactU = k.impactU;
    altM = k.altM;
    xNorm = 0;
    facing = 1;
    pitchRad = k.pitchRad;
    wingFold = 1.0;
    flapAmp = 0;
    speedKmh = k.speedKmh;
    gForce = k.gForce;
    impactPulse = k.impactPulse;
    airbagInflate = k.airbagInflate;
    bpm = k.bpm;
    splashProg = k.splashProg;
    bubbleConeAlpha = k.bubbleConeAlpha;
    cameraAltM = k.cameraAltM;
    scenePxPerM = k.scenePxPerM;
    phaseLabel = '1.0× Real Speed • 98 km/h!';
  } else if (t < GANNET_SLOW_START_SEC) {
    // Beat 2b: Rewind scrub (impactU: 1 -> 0 + cyan rewind flash)
    chapter = 1;
    ch2Beat = 'rewind';
    const rewindP = gnSmoothstep(36.0, GANNET_SLOW_START_SEC, t);
    rewindFlash = Math.sin(rewindP * Math.PI);
    const k = evaluateGannetImpact(1 - rewindP, H);
    impactU = k.impactU;
    altM = k.altM;
    xNorm = 0;
    facing = 1;
    pitchRad = k.pitchRad;
    wingFold = 1.0;
    flapAmp = 0;
    speedKmh = k.speedKmh;
    gForce = k.gForce;
    impactPulse = k.impactPulse;
    airbagInflate = k.airbagInflate;
    bpm = k.bpm;
    splashProg = k.splashProg;
    bubbleConeAlpha = k.bubbleConeAlpha;
    cameraAltM = k.cameraAltM;
    scenePxPerM = k.scenePxPerM;
    phaseLabel = '↺ Rewinding 98 km/h Entry…';
  } else if (t < GANNET_SLOW_END_SEC) {
    // Beat 2c: 0.22x Slow-Mo Forensic Replay
    chapter = 1;
    ch2Beat = 'slow_mo';
    replayActive = true;
    slowMoAmt = gnSmoothstep(37.0, 37.8, t) * (1 - gnSmoothstep(46.0, 46.8, t));
    const u = gnClamp((t - GANNET_SLOW_START_SEC) / (GANNET_SLOW_END_SEC - GANNET_SLOW_START_SEC), 0, 1);
    const k = evaluateGannetImpact(u, H);
    impactU = k.impactU;
    altM = k.altM;
    xNorm = 0;
    facing = 1;
    pitchRad = k.pitchRad;
    wingFold = 1.0;
    flapAmp = 0;
    speedKmh = k.speedKmh;
    gForce = k.gForce;
    impactPulse = k.impactPulse;
    airbagInflate = k.airbagInflate;
    bpm = k.bpm;
    splashProg = k.splashProg;
    bubbleConeAlpha = k.bubbleConeAlpha;
    cameraAltM = k.cameraAltM;
    scenePxPerM = k.scenePxPerM;
    phaseLabel = '0.22× Impact Slow-Mo • Airbags Cushioning';
  } else if (t < 48) {
    // Beat 2d: Live Settle into Ch 3
    chapter = 1;
    ch2Beat = 'live_after';
    const settle = gnSmoothstep(GANNET_SLOW_END_SEC, 48, t);
    const k = evaluateGannetImpact(1, H);
    impactU = 1;
    altM = k.altM;
    xNorm = 0;
    facing = 1;
    pitchRad = k.pitchRad;
    wingFold = 1.0;
    flapAmp = gnLerp(0, 0.05, settle);
    speedKmh = k.speedKmh;
    gForce = gnLerp(k.gForce, 1.0, settle);
    impactPulse = 0;
    airbagInflate = gnLerp(k.airbagInflate, 0.72 / (1 + 2.2 / 10), settle);
    bpm = k.bpm;
    splashProg = 1.0;
    bubbleConeAlpha = 1.0;
    cameraAltM = k.cameraAltM;
    scenePxPerM = k.scenePxPerM;
    phaseLabel = 'Live • Silver Bubble Spear';
  } else if (t < 72) {
    chapter = 2;
    splashProg = 1 - gnSmoothstep(48, 50.5, t);
    bubbleConeAlpha = 1 - gnSmoothstep(56, 64, t);
    const u = (t - 48) / 24;
    if (u < 0.28) {
      const v = u / 0.28;
      altM = gnLerp(-2.2, -6.5, gnSmoothstep(0, 1, v));
      pitchRad = gnLerp(Math.PI * 0.5, Math.PI * 0.34, v);
      xNorm = gnLerp(0, -0.09, v);
      wingFold = gnLerp(1.0, 0.65, gnSmoothstep(0.5, 1.0, v));
      flapAmp = 0.05;
      speedKmh = gnLerp(56, 20, v);
      phaseLabel = 'Silver Bubble-Cone Spear Glide';
    } else {
      const v = (u - 0.28) / 0.72;
      const oscFade = 1 - gnSmoothstep(0.82, 1.0, v);
      // Swoop slightly beneath the -9.0 m baitball (-10.4 m) and arc up right into its center (-9.0 m)
      altM = gnLerp(-6.5, -9.0, gnSmoothstep(0, 0.55, v)) - Math.sin(v * Math.PI) * 1.45;
      xNorm = gnLerp(-0.09, 0.015, gnSmoothstep(0, 0.92, v)) + Math.sin(v * Math.PI * 1.5) * 0.03 * oscFade;
      pitchRad = gnLerp(0.62, -0.06, gnSmoothstep(0, 0.65, v)) + Math.cos(v * Math.PI) * 0.14 * oscFade;
      wingFold = gnLerp(0.65, 0.18, gnSmoothstep(0, 0.22, v));
      flapPhase = t * 8.5;
      flapAmp = gnLerp(0.05, 0.92, gnSmoothstep(0, 0.18, v));
      speedKmh = 18 + Math.sin(t * 8.5) * 3.5 * oscFade;
      phaseLabel = 'Underwater Wing-Propelled Pursuit';
    }
    facing = 1;
    gForce = 1.0;
    airbagInflate = gnClamp(0.72 / (1 + Math.max(0, -altM) / 10), 0.28, 0.72);
    bpm = gnLerp(72, 48, gnSmoothstep(48, 56, t));
    cameraAltM = gnLerp(0.3, -8.2, gnSmoothstep(48, 56, t));
    scenePxPerM = gnLerp(H / 12.5, H / 17.5, gnSmoothstep(48, 54, t));
  } else {
    chapter = 3;
    const u = (t - 72) / 24;
    if (u < 0.36) {
      const v = u / 0.36;
      // Catch occurs right inside the -9.0 m baitball, then tilt slightly upward to swallow whole
      altM = gnLerp(-9.0, -8.4, gnSmoothstep(0.2, 1.0, v));
      xNorm = gnLerp(0.015, 0.03, v);
      pitchRad = gnLerp(-0.06, -0.42, gnSmoothstep(0.18, 0.85, v));
      wingFold = gnLerp(0.18, 0.72, gnSmoothstep(0.4, 1.0, v));
      flapAmp = gnLerp(0.92, 0.12, v);
      speedKmh = gnLerp(18, 9, v);
      caughtSardine = gnSmoothstep(0.06, 0.86, v);
      stomachFill = gnSmoothstep(0.45, 0.95, v);
      bpm = 48;
      cameraAltM = gnLerp(-8.2, -8.5, v);
      scenePxPerM = gnLerp(H / 17.5, H / 16.5, gnSmoothstep(0, 0.35, v));
      phaseLabel = 'Swallowing Sardine Underwater';
    } else if (u < 0.74) {
      const v = (u - 0.36) / 0.38;
      altM = gnLerp(-8.4, 0.4, gnSmoothstep(0, 1, v));
      xNorm = gnLerp(0.03, -0.02, v);
      pitchRad = gnLerp(-0.42, -Math.PI * 0.44, gnSmoothstep(0, 0.35, v));
      wingFold = gnLerp(0.72, 0.88, gnSmoothstep(0, 0.25, v));
      flapAmp = 0.06;
      speedKmh = gnLerp(9, 26, Math.sin(v * Math.PI * 0.8));
      caughtSardine = 1;
      stomachFill = 1;
      bpm = gnLerp(48, 125, gnSmoothstep(0.55, 1.0, v));
      cameraAltM = gnLerp(-8.5, 2.0, gnSmoothstep(0.15, 1.0, v));
      scenePxPerM = gnLerp(H / 16.5, H / 20, v);
      phaseLabel = 'Buoyant Trapped-Air Ascent';
    } else {
      const v = (u - 0.74) / 0.26;
      altM = gnLerp(0.4, 10.5, gnSmoothstep(0, 1, v));
      xNorm = gnLerp(-0.02, 0.2, gnSmoothstep(0, 1, v));
      pitchRad = gnLerp(-Math.PI * 0.44, -0.22, gnSmoothstep(0, 0.6, v));
      wingFold = gnLerp(0.88, 0.05, gnSmoothstep(0, 0.35, v));
      flapPhase = t * 10.5;
      flapAmp = gnLerp(0.06, 0.95, gnSmoothstep(0, 0.25, v));
      speedKmh = gnLerp(24, 48, v);
      caughtSardine = 1;
      stomachFill = 1;
      bpm = gnLerp(125, 165, v);
      cameraAltM = gnLerp(2.0, 6.2, v);
      scenePxPerM = gnLerp(H / 20, H / 24, v);
      phaseLabel = 'Bursting Back into the Wild Coast Sky';
    }
    facing = 1;
    gForce = 1.0;
    airbagInflate = gnClamp(gnLerp(0.72, 0.65, gnSmoothstep(72, 76, t)) / (1 + Math.max(0, -altM) / 10), 0.15, 0.72);
  }

  return {
    altM,
    xNorm,
    pitchRad,
    facing,
    speedKmh,
    gForce,
    wingFold,
    flapPhase,
    flapAmp,
    airbagInflate,
    impactPulse,
    bpm,
    slowMoAmt,
    ch2Beat,
    impactU,
    splashProg,
    bubbleConeAlpha,
    replayActive,
    rewindFlash,
    caughtSardine,
    stomachFill,
    cameraAltM,
    scenePxPerM,
    chapter,
    phaseLabel,
  };
}

/**
 * Maps an Episode 14 altitude (`+30 m` sky -> `-12 m` underwater) into global world depth
 * coordinates aligned with `OceanRenderer`'s camera (`cameraDepth = 10`, anchor ~`0.52 * H`).
 */
export function gannetAltToWorldDepth(
  altM: number,
  cameraAltM: number,
  pxPerMeter: number,
  scenePxPerM: number
): number {
  const safePxPerM = Math.max(0.25, pxPerMeter);
  // Global renderer puts `cameraDepth = 10` at `surfaceY + 10 * pxPerMeter` (~viewport center).
  return 10 - ((altM - cameraAltM) * scenePxPerM) / safePxPerM;
}

export function createGannetPlungeState(
  anchorX: number,
  sceneWidthPx = 1280,
  viewportHeight = 800
): GannetPlungeState {
  const k = computeGannetPlungeKinematics(0, viewportHeight);
  return {
    kind: 'gannet_plunge_dive',
    elapsed: 0,
    duration: storyClockDuration('gannet_plunge_dive', GANNET_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    scenePxPerM: k.scenePxPerM,
    cameraAltM: k.cameraAltM,
    altM: k.altM,
    birdOffsetX: k.xNorm * Math.max(320, sceneWidthPx),
    pitchRad: k.pitchRad,
    facing: k.facing,
    speedKmh: k.speedKmh,
    gForce: k.gForce,
    wingFold: k.wingFold,
    flapPhase: k.flapPhase,
    flapAmp: k.flapAmp,
    airbagInflate: k.airbagInflate,
    impactPulse: k.impactPulse,
    slowMoAmt: k.slowMoAmt,
    ch2Beat: k.ch2Beat,
    impactU: k.impactU,
    splashProg: k.splashProg,
    bubbleConeAlpha: k.bubbleConeAlpha,
    replayActive: k.replayActive,
    rewindFlash: k.rewindFlash,
    bpm: k.bpm,
    caughtSardine: k.caughtSardine,
    stomachFill: k.stomachFill,
    pressureAtm: 1.0,
    localTempC: 17.2,
    plungeTriggered: false,
    realImpactTriggered: false,
    rewindTriggered: false,
    slowMoTriggered: false,
    splashTriggered: false,
    underwaterFlightTriggered: false,
    gulpTriggered: false,
    launchTriggered: false,
    phaseLabel: k.phaseLabel,
  };
}

export interface GannetPlungeStepResult {
  chapterChanged: boolean;
  plungeStarted: boolean;
  realImpactStarted: boolean;
  rewindStarted: boolean;
  slowMoStarted: boolean;
  splashHit: boolean;
  underwaterFlightStarted: boolean;
  gulpStarted: boolean;
  skyLaunchStarted: boolean;
}

export function stepGannetPlungeEpisode(
  ep: GannetPlungeState,
  dt: number,
  sceneWidthPx = ep.sceneWidthPx,
  viewportHeight = 800
): GannetPlungeStepResult {
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  ep.sceneWidthPx = Math.max(320, sceneWidthPx);
  const storyT = getEpisodeStoryTime(ep);
  const k = computeGannetPlungeKinematics(storyT, viewportHeight);

  ep.chapter = k.chapter;
  ep.cameraAltM = k.cameraAltM;
  ep.scenePxPerM = k.scenePxPerM;
  ep.altM = k.altM;
  ep.birdOffsetX = k.xNorm * ep.sceneWidthPx;
  ep.pitchRad = k.pitchRad;
  ep.facing = k.facing;
  ep.speedKmh = k.speedKmh;
  ep.gForce = k.gForce;
  ep.wingFold = k.wingFold;
  ep.flapPhase = k.flapPhase;
  ep.flapAmp = k.flapAmp;
  ep.airbagInflate = k.airbagInflate;
  ep.impactPulse = k.impactPulse;
  ep.slowMoAmt = k.slowMoAmt;
  ep.ch2Beat = k.ch2Beat;
  ep.impactU = k.impactU;
  ep.splashProg = k.splashProg;
  ep.bubbleConeAlpha = k.bubbleConeAlpha;
  ep.replayActive = k.replayActive;
  ep.rewindFlash = k.rewindFlash;
  ep.bpm = k.bpm;
  ep.caughtSardine = k.caughtSardine;
  ep.stomachFill = k.stomachFill;
  ep.pressureAtm = ep.altM < 0 ? 1 + Math.abs(ep.altM) / 10 : 1.0;
  ep.localTempC = ep.altM < 0 ? 17.2 : 19.4;
  ep.phaseLabel = k.phaseLabel;
  ep.completed = ep.elapsed >= ep.duration;

  let plungeStarted = false;
  if (!ep.plungeTriggered && storyT >= 24.2) {
    ep.plungeTriggered = true;
    plungeStarted = true;
  }
  let realImpactStarted = false;
  if (!ep.realImpactTriggered && storyT >= 33.57) {
    ep.realImpactTriggered = true;
    realImpactStarted = true;
  }
  let rewindStarted = false;
  if (!ep.rewindTriggered && storyT >= 36.0) {
    ep.rewindTriggered = true;
    rewindStarted = true;
  }
  let slowMoStarted = false;
  if (!ep.slowMoTriggered && storyT >= GANNET_SLOW_START_SEC) {
    ep.slowMoTriggered = true;
    slowMoStarted = true;
  }
  let splashHit = false;
  if (!ep.splashTriggered && storyT >= GANNET_IMPACT_SEC) {
    ep.splashTriggered = true;
    splashHit = true;
  }
  let underwaterFlightStarted = false;
  if (!ep.underwaterFlightTriggered && storyT >= 54.5) {
    ep.underwaterFlightTriggered = true;
    underwaterFlightStarted = true;
  }
  let gulpStarted = false;
  if (!ep.gulpTriggered && storyT >= 73.2) {
    ep.gulpTriggered = true;
    gulpStarted = true;
  }
  let skyLaunchStarted = false;
  if (!ep.launchTriggered && storyT >= 89.2) {
    ep.launchTriggered = true;
    skyLaunchStarted = true;
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    plungeStarted,
    realImpactStarted,
    rewindStarted,
    slowMoStarted,
    splashHit,
    underwaterFlightStarted,
    gulpStarted,
    skyLaunchStarted,
  };
}

// ============================================================================
// Episode 15: Giant Australian Cuttlefish — "The Living Hypnotic Billboard"
// ============================================================================

export const CUTTLEFISH_DURATION_SEC = 96;
export const CUTTLEFISH_BULLET_START_SEC = 53.2;
export const CUTTLEFISH_BULLET_END_SEC = 67.6;

export interface CuttlefishStrikeEval {
  strikeU: number;
  strikeMs: number;
  tentacleExt: number;
  clubSpeedMps: number;
  armFlare: number;
  crabHeld: boolean;
  reel: number;
  bodyRecoilX: number;
  pitchOffset: number;
  stomachFill: number;
}

/**
 * Pure parametric strike evaluator shared identically by Beat 3a (1.0x Real-Speed Snap),
 * Beat 3b (Rewind Scrub), and Beat 3c (50x Slow-Mo Replay) so zero frame-recording
 * buffer is needed (per `rules/standards/high-speed-replay-spec.md`).
 */
export function evaluateCuttlefishStrike(strikeU: number): CuttlefishStrikeEval {
  const u = gnClamp(strikeU, 0, 1);
  const strikeMs = Number((u * 80.0).toFixed(1));
  const shootRaw = gnClamp((u - 0.04) / 0.26, 0, 1);
  const extend = 1 - Math.pow(1 - shootRaw, 2.2);
  const reel = gnSmoothstep(0.34, 0.88, u);
  const tentacleExt = gnClamp(extend * (1 - reel), 0, 1);
  const clubSpeedMps = Number(
    (gnSmoothstep(0.04, 0.16, u) * (1 - gnSmoothstep(0.26, 0.33, u)) * 15.0).toFixed(1)
  );
  const armFlare = 1 - gnSmoothstep(0.86, 1.0, u);
  const crabHeld = u >= 0.30;
  const bodyRecoilX =
    -gnSmoothstep(0.04, 0.30, u) * 0.012 + gnSmoothstep(0.34, 0.88, u) * 0.015;
  const pitchOffset = -gnSmoothstep(0.34, 0.88, u) * 0.16;
  const stomachFill = gnSmoothstep(0.84, 1.0, u) * 0.6;

  return {
    strikeU: u,
    strikeMs,
    tentacleExt,
    clubSpeedMps,
    armFlare,
    crabHeld,
    reel,
    bodyRecoilX,
    pitchOffset,
    stomachFill,
  };
}

export interface CuttlefishKinematics {
  chapter: 0 | 1 | 2 | 3;
  cx: number;
  cy: number;
  pitchRad: number;
  camoAmount: number;
  papillaeAmount: number;
  cloudAmp: number;
  cloudHz: number;
  armFlare: number;
  tentacleExt: number;
  clubSpeedMps: number;
  ch3Beat: CuttlefishCh3Beat;
  strikeU: number;
  strikeMs: number;
  replayActive: boolean;
  rewindFlash: number;
  inBulletTime: boolean;
  bulletBlend: number;
  crabHeld: boolean;
  stomachFill: number;
  inkSacFill: number;
  jetBurst: number;
  skirtDir: 1 | -1;
  bpm: number;
  depthM: number;
  crabX: number;
  crabY: number;
  crabFrozen: number;
  crabLegPhase: number;
  inkActive: boolean;
  inkAge: number;
  inkX: number;
  inkY: number;
  inkAlpha: number;
  dolphinActive: boolean;
  dolphinX: number;
  dolphinY: number;
  dolphinAngle: number;
  phaseLabel: string;
}

/**
 * Pure deterministic kinematics for Episode 15 (Giant Australian Cuttlefish).
 * Every visual and physiological parameter is a pure function of story time `t` (0..96 s).
 */
export function computeCuttlefishHypnosisKinematics(storyT: number): CuttlefishKinematics {
  const t = gnClamp(storyT, 0, CUTTLEFISH_DURATION_SEC);
  const chapter: 0 | 1 | 2 | 3 = t < 24 ? 0 : t < 48 ? 1 : t < 72 ? 2 : 3;

  let ch3Beat: CuttlefishCh3Beat = t < 72 ? 'real_speed' : 'live_after';
  let strikeU = t < 72 ? 0.0 : 1.0;
  let strikeMs = t < 72 ? 0.0 : 80.0;
  let clubSpeedMps = 0.0;
  let replayActive = false;
  let rewindFlash = 0.0;
  let inBulletTime = false;
  let bulletBlend = 0.0;

  let cx = 0.28;
  let cy = 0.72;
  let pitchRad = -0.04;
  let camoAmount = 1.0;
  let papillaeAmount = 1.0;
  let cloudAmp = 0.0;
  let cloudHz = 0.0;
  let armFlare = 0.0;
  let tentacleExt = 0.0;
  let crabHeld = false;
  let stomachFill = 0.0;
  let inkSacFill = 1.0;
  let jetBurst = 0.0;
  let skirtDir: 1 | -1 = 1;
  let bpm = 38;
  let depthM = 5.8;
  let phaseLabel = 'Camouflaged Rock';

  let crabX = 0.78;
  let crabY = 0.785;
  let crabFrozen = 0;
  let crabLegPhase = t * 8;

  if (t < 24) {
    const p = gnSmoothstep(0, 22, t);
    crabX = gnLerp(0.84, 0.69, p);
    // Taper crab scuttle bob to 0 before t = 24 for C0 continuity into Ch 2
    crabY = 0.785 + Math.sin(t * 5) * 0.003 * (1 - gnSmoothstep(21, 24, t));
    const reveal = gnSmoothstep(8.5, 16.5, t);
    camoAmount = 1 - reveal * 0.85;
    papillaeAmount = 1 - reveal;
    cy = gnLerp(0.72, 0.56, gnSmoothstep(11, 21, t));
    cx = gnLerp(0.26, 0.31, gnSmoothstep(13, 24, t));
    pitchRad = gnLerp(-0.05, 0.06, gnSmoothstep(11, 22, t));
    depthM = gnLerp(5.8, 4.9, gnSmoothstep(11, 21, t));
    bpm = Math.round(gnLerp(36, 48, reveal));
    phaseLabel = t < 8.5 ? 'Invisible Rock' : t < 15 ? '3D Papillae Flat' : 'Cuttlebone Hover';
  } else if (t < 48) {
    const stalk = gnSmoothstep(24, 46, t);
    const hoverEnv = gnSmoothstep(24, 26, t) * (1 - gnSmoothstep(46, 48, t));
    cx = gnLerp(0.31, 0.44, stalk);
    cy = gnLerp(0.56, 0.62, stalk) + Math.sin(t * 1.4) * 0.008 * hoverEnv;
    pitchRad = gnLerp(0.06, 0.14, stalk);
    camoAmount = gnLerp(0.15, 0.0, gnSmoothstep(24, 28, t));
    papillaeAmount = 0.0;
    cloudAmp = gnSmoothstep(25.5, 30, t);
    cloudHz = gnLerp(0.0, 2.5, cloudAmp);
    crabX = gnLerp(0.69, 0.655, gnSmoothstep(24, 33, t));
    crabFrozen = gnSmoothstep(31, 36, t);
    crabLegPhase = t < 33 ? 192 + (t - 24) * 7 : 255;
    depthM = gnLerp(4.9, 5.3, stalk);
    bpm = Math.round(gnLerp(48, 62, cloudAmp));
    phaseLabel = cloudAmp > 0.35 ? 'Passing Cloud 2.5 Hz' : 'Silent Skirt-Fin Stalk';
  } else if (t < 72) {
    // Ch 3: 4-Beat Forensic Replay (high-speed-replay-spec.md)
    //   48.0..49.4: Lead-in arm-crown flare
    //   49.4..52.2: Beat 3a — 1.0x Real-Speed 25 ms snap (0.28 s) + aftermath hold
    //   52.2..53.2: Beat 3b — Rewind scrub (u: 1 -> 0 + cyan flash)
    //   53.2..67.6: Beat 3c — 50x Slow-Mo Instant Replay (u: 0 -> 1)
    //   67.6..72.0: Beat 3d — Live settle & swallow into Ch 4
    camoAmount = 0.0;
    papillaeAmount = 0.0;
    depthM = 5.3;
    crabFrozen = 1;
    crabLegPhase = 255;

    if (t < 49.4) {
      ch3Beat = 'real_speed';
      const pLead = gnSmoothstep(48.0, 49.4, t);
      cloudAmp = 1 - pLead;
      cloudHz = 2.5 * cloudAmp;
      armFlare = pLead;
      cx = 0.44;
      cy = 0.62;
      pitchRad = gnLerp(0.14, 0.22, pLead);
      crabX = 0.655;
      crabY = 0.785;
      crabHeld = false;
      bpm = Math.round(gnLerp(62, 74, pLead));
      phaseLabel = 'Arm Crown Flare';
    } else if (t < 52.2) {
      ch3Beat = 'real_speed';
      cloudAmp = 0;
      cloudHz = 0;
      const u = t < 49.68 ? (t - 49.4) / 0.28 : 1;
      const k = evaluateCuttlefishStrike(u);
      strikeU = k.strikeU;
      strikeMs = k.strikeMs;
      armFlare = k.armFlare;
      tentacleExt = k.tentacleExt;
      clubSpeedMps = k.clubSpeedMps;
      cx = 0.44 + k.bodyRecoilX;
      cy = 0.62;
      pitchRad = 0.22 + k.pitchOffset;
      const mouthX = cx + 0.09;
      const mouthY = cy + 0.045;
      crabHeld = k.crabHeld;
      crabX = gnLerp(0.655, mouthX, k.reel);
      crabY = gnLerp(0.785, mouthY, k.reel);
      stomachFill = k.stomachFill;
      bpm = Math.round(gnLerp(74, 86, gnSmoothstep(49.4, 50.6, t)));
      phaseLabel = '1.0× Real Speed • 25 ms!';
    } else if (t < 53.2) {
      ch3Beat = 'rewind';
      cloudAmp = 0;
      cloudHz = 0;
      const rewindP = gnSmoothstep(52.2, 53.2, t);
      rewindFlash = Math.sin(rewindP * Math.PI);
      const k = evaluateCuttlefishStrike(1 - rewindP);
      strikeU = k.strikeU;
      strikeMs = k.strikeMs;
      armFlare = k.armFlare;
      tentacleExt = k.tentacleExt;
      clubSpeedMps = k.clubSpeedMps;
      cx = 0.44 + k.bodyRecoilX;
      cy = 0.62;
      pitchRad = 0.22 + k.pitchOffset;
      const mouthX = cx + 0.09;
      const mouthY = cy + 0.045;
      crabHeld = k.crabHeld;
      crabX = gnLerp(0.655, mouthX, k.reel);
      crabY = gnLerp(0.785, mouthY, k.reel);
      stomachFill = k.stomachFill;
      bpm = Math.round(gnLerp(86, 74, rewindP));
      phaseLabel = '↺ Rewinding 25 ms Strike…';
    } else if (t < 67.6) {
      ch3Beat = 'slow_mo';
      replayActive = true;
      inBulletTime = true;
      bulletBlend = gnSmoothstep(53.2, 53.8, t) * (1 - gnSmoothstep(67.0, 67.6, t));
      cloudAmp = 0;
      cloudHz = 0;
      const u = gnClamp((t - 53.2) / 14.4, 0, 1);
      const k = evaluateCuttlefishStrike(u);
      strikeU = k.strikeU;
      strikeMs = k.strikeMs;
      armFlare = k.armFlare;
      tentacleExt = k.tentacleExt;
      clubSpeedMps = k.clubSpeedMps;
      cx = 0.44 + k.bodyRecoilX;
      cy = 0.62;
      pitchRad = 0.22 + k.pitchOffset;
      const mouthX = cx + 0.09;
      const mouthY = cy + 0.045;
      crabHeld = k.crabHeld;
      crabX = gnLerp(0.655, mouthX, k.reel);
      crabY = gnLerp(0.785, mouthY, k.reel);
      stomachFill = k.stomachFill;
      bpm = Math.round(gnLerp(74, 86, gnSmoothstep(53.2, 62.0, t)));
      phaseLabel =
        u < 0.34
          ? '↺ 50× Slow-Mo • 25 ms'
          : u < 0.85
            ? '↺ Tentacle Reel-In'
            : '↺ Parrot Beak Lock';
    } else {
      ch3Beat = 'live_after';
      cloudAmp = 0;
      cloudHz = 0;
      const settle = gnSmoothstep(67.6, 71.4, t);
      strikeU = 1.0;
      strikeMs = 80.0;
      armFlare = 0.0;
      tentacleExt = 0.0;
      cx = 0.443;
      cy = 0.62;
      pitchRad = 0.06;
      stomachFill = gnLerp(0.6, 1.0, settle);
      crabHeld = settle < 0.45;
      crabX = settle < 0.45 ? cx + 0.09 : -1;
      crabY = cy + 0.045;
      bpm = 86;
      phaseLabel = 'Live • Crab Captured';
    }
  } else {
    stomachFill = 1.0;
    crabHeld = false;
    crabX = -1;

    const jetP = gnSmoothstep(75.5, 81.5, t);
    jetBurst = gnSmoothstep(75.2, 76.4, t) * (1 - gnSmoothstep(79.5, 82.0, t));
    inkSacFill = 1 - gnSmoothstep(75.5, 77.5, t) * 0.78;
    skirtDir = jetBurst > 0.1 ? -1 : 1;

    const settle = gnSmoothstep(81.5, 86.5, t);
    cx = gnLerp(0.443, 0.23, jetP) + settle * 0.02;
    cy = gnLerp(0.62, 0.52, Math.sin(jetP * Math.PI)) * (1 - settle) + 0.72 * settle;
    pitchRad = gnLerp(0.06, -0.18, jetBurst) * (1 - settle) + -0.04 * settle;
    depthM = gnLerp(5.3, 5.8, settle);

    const vanish = gnSmoothstep(85.2, 87.2, t);
    camoAmount = vanish;
    papillaeAmount = vanish;
    const adrenaline = gnSmoothstep(72, 76, t);
    const calmDown = gnSmoothstep(82, 92, t);
    bpm = Math.round(gnLerp(gnLerp(86, 94, adrenaline), 42, calmDown));
    phaseLabel =
      t < 75.5
        ? 'Dolphin Ambush!'
        : t < 83
          ? 'Ink Pseudomorph!'
          : t < 88
            ? 'Vanishing (< 1 s)'
            : 'Invisible Rock';
  }

  const inkAge = Math.max(0, t - 75.8);
  const inkActive = t >= 75.8;
  const inkX = 0.46 + Math.min(inkAge, 14) * 0.004;
  const inkY = 0.61 - Math.min(inkAge, 14) * 0.002;
  const inkAlpha = inkActive
    ? gnClamp(gnSmoothstep(0, 0.6, inkAge) * (1 - gnSmoothstep(9.5, 18.5, inkAge)), 0, 1)
    : 0;

  const dolphinActive = t >= 72 && t <= 89;
  const dp = gnClamp((t - 72) / 16, 0, 1);
  let dolphinX = 1.15;
  let dolphinY = 0.2;
  let dolphinAngle = 2.65;
  if (dolphinActive) {
    if (dp < 0.45) {
      const s = gnSmoothstep(0, 0.45, dp);
      dolphinX = gnLerp(1.12, 0.54, s);
      dolphinY = gnLerp(0.19, 0.56, s);
      dolphinAngle = gnLerp(2.58, 2.75, s);
    } else {
      const s = gnSmoothstep(0.45, 1.0, dp);
      dolphinX = gnLerp(0.54, -0.22, s);
      dolphinY = gnLerp(0.56, 0.21, s);
      dolphinAngle = gnLerp(2.75, 3.62, s);
    }
  }

  return {
    chapter,
    cx,
    cy,
    pitchRad,
    camoAmount,
    papillaeAmount,
    cloudAmp,
    cloudHz,
    armFlare,
    tentacleExt,
    clubSpeedMps,
    ch3Beat,
    strikeU,
    strikeMs,
    replayActive,
    rewindFlash,
    inBulletTime,
    bulletBlend,
    crabHeld,
    stomachFill,
    inkSacFill,
    jetBurst,
    skirtDir,
    bpm,
    depthM,
    crabX,
    crabY,
    crabFrozen,
    crabLegPhase,
    inkActive,
    inkAge,
    inkX,
    inkY,
    inkAlpha,
    dolphinActive,
    dolphinX,
    dolphinY,
    dolphinAngle,
    phaseLabel,
  };
}

export function createCuttlefishHypnosisState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): CuttlefishHypnosisState {
  const k = computeCuttlefishHypnosisKinematics(0);
  return {
    kind: 'cuttlefish_hypnosis',
    elapsed: 0,
    duration: storyClockDuration('cuttlefish_hypnosis', CUTTLEFISH_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    cx: k.cx,
    cy: k.cy,
    pitchRad: k.pitchRad,
    camoAmount: k.camoAmount,
    papillaeAmount: k.papillaeAmount,
    cloudAmp: k.cloudAmp,
    cloudHz: k.cloudHz,
    armFlare: k.armFlare,
    tentacleExt: k.tentacleExt,
    clubSpeedMps: k.clubSpeedMps,
    ch3Beat: k.ch3Beat,
    strikeU: k.strikeU,
    strikeMs: k.strikeMs,
    replayActive: k.replayActive,
    rewindFlash: k.rewindFlash,
    inBulletTime: k.inBulletTime,
    bulletBlend: k.bulletBlend,
    crabHeld: k.crabHeld,
    stomachFill: k.stomachFill,
    inkSacFill: k.inkSacFill,
    jetBurst: k.jetBurst,
    skirtDir: k.skirtDir,
    bpm: k.bpm,
    depthM: k.depthM,
    pressureAtm: 1 + k.depthM / 10,
    localTempC: 14.0,
    cuttleboneGasPct: 78,
    crabX: k.crabX,
    crabY: k.crabY,
    crabFrozen: k.crabFrozen,
    crabLegPhase: k.crabLegPhase,
    inkActive: k.inkActive,
    inkAge: k.inkAge,
    inkX: k.inkX,
    inkY: k.inkY,
    inkAlpha: k.inkAlpha,
    dolphinActive: k.dolphinActive,
    dolphinX: k.dolphinX,
    dolphinY: k.dolphinY,
    dolphinAngle: k.dolphinAngle,
    passingCloudTriggered: false,
    realStrikeTriggered: false,
    rewindTriggered: false,
    bulletStrikeTriggered: false,
    siphonInkTriggered: false,
    vanishTriggered: false,
    phaseLabel: k.phaseLabel,
  };
}

export interface CuttlefishHypnosisStepResult {
  chapterChanged: boolean;
  passingCloudStarted: boolean;
  realStrikeStarted: boolean;
  rewindStarted: boolean;
  slowMoStarted: boolean;
  bulletStrikeStarted: boolean;
  siphonInkFired: boolean;
  vanishStarted: boolean;
}

export function stepCuttlefishHypnosisEpisode(
  ep: CuttlefishHypnosisState,
  dt: number
): CuttlefishHypnosisStepResult {
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const storyT = getEpisodeStoryTime(ep);
  const k = computeCuttlefishHypnosisKinematics(storyT);

  ep.chapter = k.chapter;
  ep.cx = k.cx;
  ep.cy = k.cy;
  ep.pitchRad = k.pitchRad;
  ep.camoAmount = k.camoAmount;
  ep.papillaeAmount = k.papillaeAmount;
  ep.cloudAmp = k.cloudAmp;
  ep.cloudHz = k.cloudHz;
  ep.armFlare = k.armFlare;
  ep.tentacleExt = k.tentacleExt;
  ep.clubSpeedMps = k.clubSpeedMps;
  ep.ch3Beat = k.ch3Beat;
  ep.strikeU = k.strikeU;
  ep.strikeMs = k.strikeMs;
  ep.replayActive = k.replayActive;
  ep.rewindFlash = k.rewindFlash;
  ep.inBulletTime = k.inBulletTime;
  ep.bulletBlend = k.bulletBlend;
  ep.crabHeld = k.crabHeld;
  ep.stomachFill = k.stomachFill;
  ep.inkSacFill = k.inkSacFill;
  ep.jetBurst = k.jetBurst;
  ep.skirtDir = k.skirtDir;
  ep.bpm = k.bpm;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + k.depthM / 10;
  ep.localTempC = 14.0;
  ep.cuttleboneGasPct = 78;
  ep.crabX = k.crabX;
  ep.crabY = k.crabY;
  ep.crabFrozen = k.crabFrozen;
  ep.crabLegPhase = k.crabLegPhase;
  ep.inkActive = k.inkActive;
  ep.inkAge = k.inkAge;
  ep.inkX = k.inkX;
  ep.inkY = k.inkY;
  ep.inkAlpha = k.inkAlpha;
  ep.dolphinActive = k.dolphinActive;
  ep.dolphinX = k.dolphinX;
  ep.dolphinY = k.dolphinY;
  ep.dolphinAngle = k.dolphinAngle;
  ep.phaseLabel = k.phaseLabel;
  ep.completed = ep.elapsed >= ep.duration;

  let passingCloudStarted = false;
  if (!ep.passingCloudTriggered && storyT >= 26.0) {
    ep.passingCloudTriggered = true;
    passingCloudStarted = true;
  }
  let realStrikeStarted = false;
  if (!ep.realStrikeTriggered && storyT >= 49.42) {
    ep.realStrikeTriggered = true;
    realStrikeStarted = true;
  }
  let rewindStarted = false;
  if (!ep.rewindTriggered && storyT >= 52.2) {
    ep.rewindTriggered = true;
    rewindStarted = true;
  }
  let slowMoStarted = false;
  if (!ep.bulletStrikeTriggered && storyT >= CUTTLEFISH_BULLET_START_SEC) {
    ep.bulletStrikeTriggered = true;
    slowMoStarted = true;
  }
  let siphonInkFired = false;
  if (!ep.siphonInkTriggered && storyT >= 75.5) {
    ep.siphonInkTriggered = true;
    siphonInkFired = true;
  }
  let vanishStarted = false;
  if (!ep.vanishTriggered && storyT >= 85.2) {
    ep.vanishTriggered = true;
    vanishStarted = true;
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    passingCloudStarted,
    realStrikeStarted,
    rewindStarted,
    slowMoStarted,
    bulletStrikeStarted: slowMoStarted,
    siphonInkFired,
    vanishStarted,
  };
}

// ============================================================================
// Episode 16: Peacock Mantis Shrimp — "The Crossbow Cavitation Boxer"
// ============================================================================

export const MANTIS_DURATION_SEC = 96;
export const MANTIS_BULLET_START_SEC = 52.7;
export const MANTIS_BULLET_END_SEC = 68.2;

export interface MantisStrikeEval {
  strikeU: number;
  strikeMs: number;
  latchLocked: number;
  saddleLoad: number;
  clubExt: number;
  clubSpeedMps: number;
  impactForceN: number;
  cavTempC: number;
  cavBubbleR: number;
  flashAlpha: number;
  hit1Wave: number;
  hit2Wave: number;
  shellCrack: number;
  shellBroken: number;
  operculumShut: number;
  snailRecoil: number;
  bodyRecoilX: number;
  pitchOffset: number;
}

/**
 * Pure parametric strike evaluator shared identically by Beat 3a (1.0× Real-Speed Snap),
 * Beat 3b (Rewind Scrub), and Beat 3c (500× Slow-Mo Replay) so zero frame-recording
 * buffer is needed (per `rules/standards/high-speed-replay-spec.md`).
 *   strikeU ∈ [0.00, 0.30]: sclerite latch pops, Pringle saddle snaps, club reaches 23 m/s -> Hit #1 (1,500 N)
 *   strikeU ∈ [0.30, 0.62]: rebound + boiling vapor cavitation bubble -> Hit #2 (4,700°C flash + 650 N)
 *   strikeU ∈ [0.62, 1.00]: shell shatters open and club tucks smoothly
 */
export function evaluateMantisStrike(strikeU: number): MantisStrikeEval {
  const u = gnClamp(strikeU, 0, 1);
  const strikeMs = Number((u * 5.0).toFixed(2));
  const latchLocked = 1 - gnSmoothstep(0.0, 0.04, u);
  const saddleLoad = 1 - gnSmoothstep(0.02, 0.3, u);

  const shootRaw = gnClamp((u - 0.02) / 0.26, 0, 1);
  const shoot = 1 - Math.pow(1 - shootRaw, 2.2);
  const rebound = gnSmoothstep(0.32, 0.56, u);
  const tuck = gnSmoothstep(0.64, 0.94, u);
  const clubExt = gnClamp(shoot - rebound * 0.52 - tuck * 0.48, 0, 1);

  const clubSpeedMps = gnSmoothstep(0.02, 0.28, u) * (1 - gnSmoothstep(0.29, 0.35, u)) * 23.0;

  const h1Pulse = Math.exp(-Math.pow((u - 0.3) / 0.055, 2));
  const h2Pulse = Math.exp(-Math.pow((u - 0.62) / 0.05, 2));
  const impactForceN = Math.round(1500 * h1Pulse + 650 * h2Pulse);

  const hit1Wave = gnSmoothstep(0.29, 0.57, u) * (1 - gnSmoothstep(0.54, 0.61, u));
  const shellCrack = gnSmoothstep(0.3, 0.42, u);

  const cavBubbleR = gnSmoothstep(0.32, 0.55, u) * (1 - gnSmoothstep(0.57, 0.62, u));
  const flashAlpha = Math.exp(-Math.pow((u - 0.62) / 0.045, 2));
  const cavTempC = Math.round(26 + (4700 - 26) * Math.exp(-Math.pow((u - 0.62) / 0.06, 2)));

  const hit2Wave = gnSmoothstep(0.61, 0.9, u) * (1 - gnSmoothstep(0.86, 0.96, u));
  const shellBroken = gnSmoothstep(0.62, 0.78, u);
  const operculumShut = 1 - shellBroken * 0.5;
  const snailRecoil = gnSmoothstep(0.3, 0.38, u) * 0.008 + gnSmoothstep(0.62, 0.7, u) * 0.014;
  const bodyRecoilX = -gnSmoothstep(0.25, 0.34, u) * 0.012 + gnSmoothstep(0.74, 0.98, u) * 0.012;
  const pitchOffset = gnSmoothstep(0.0, 0.14, u) * 0.03 - gnSmoothstep(0.7, 1.0, u) * 0.03;

  return {
    strikeU: u,
    strikeMs,
    latchLocked,
    saddleLoad,
    clubExt,
    clubSpeedMps,
    impactForceN,
    cavTempC,
    cavBubbleR,
    flashAlpha,
    hit1Wave,
    hit2Wave,
    shellCrack,
    shellBroken,
    operculumShut,
    snailRecoil,
    bodyRecoilX,
    pitchOffset,
  };
}

export interface MantisShrimpKinematics {
  chapter: 0 | 1 | 2 | 3;
  mx: number;
  my: number;
  pitchRad: number;
  eyeScanAngle: number;
  scanAlpha: number;
  saddleLoad: number;
  latchLocked: number;
  clubExt: number;
  clubSpeedMps: number;
  impactForceN: number;
  cavTempC: number;
  cavBubbleR: number;
  flashAlpha: number;
  hit1Wave: number;
  hit2Wave: number;
  shellCrack: number;
  shellBroken: number;
  operculumShut: number;
  meralSpread: number;
  stomachFill: number;
  bpm: number;
  depthM: number;
  snailX: number;
  snailY: number;
  fishActive: boolean;
  fishX: number;
  fishY: number;
  fishDir: 1 | -1;
  ch3Beat: MantisCh3Beat;
  strikeU: number;
  strikeMs: number;
  replayActive: boolean;
  rewindFlash: number;
  inBulletTime: boolean;
  bulletBlend: number;
  phaseLabel: string;
}

/**
 * Pure deterministic, C0-continuous kinematics for Episode 16 (Peacock Mantis Shrimp).
 * Evaluates all LaMSA spring-latch, Real-Speed -> Rewind -> 500x Slow-Mo Replay,
 * and meral display state purely from storyboard time `storyT` (0..96 s).
 */
export function computeMantisShrimpKinematics(storyT: number): MantisShrimpKinematics {
  const t = gnClamp(storyT, 0, MANTIS_DURATION_SEC);
  const chapter: 0 | 1 | 2 | 3 = t < 24 ? 0 : t < 48 ? 1 : t < 72 ? 2 : 3;

  let mx = 0.24;
  let my = 0.745;
  let pitchRad = 0.0;
  let eyeScanAngle = 0.0;
  let scanAlpha = 0.0;
  let saddleLoad = 0.0;
  let latchLocked = 0.0;
  let clubExt = 0.0;
  let clubSpeedMps = 0.0;
  let impactForceN = 0.0;
  let cavTempC = 26;
  let cavBubbleR = 0.0;
  let flashAlpha = 0.0;
  let hit1Wave = 0.0;
  let hit2Wave = 0.0;
  let shellCrack = 0.0;
  let shellBroken = 0.0;
  let operculumShut = 0.0;
  let meralSpread = 0.0;
  let stomachFill = 0.0;
  let bpm = 86;
  const depthM = 8.0;
  let snailX = 0.635;
  const snailY = 0.755;
  let fishX = 1.18;
  let fishY = 0.42;
  let fishDir: 1 | -1 = -1;
  let ch3Beat: MantisCh3Beat = 'real_speed';
  let strikeU = 0.0;
  let strikeMs = 0.0;
  let replayActive = false;
  let rewindFlash = 0.0;
  let inBulletTime = false;
  let bulletBlend = 0.0;
  let phaseLabel = '16-Ch Reef Scan';

  if (t < 24) {
    const emerge = gnSmoothstep(2.0, 12.0, t);
    const stepForward = gnSmoothstep(12.0, 24.0, t);
    mx = gnLerp(0.19, 0.34, emerge) + stepForward * 0.04;
    my = gnLerp(0.758, 0.742, emerge);
    // Taper pitch back to -0.02 at t=24 for exact C0 seam into Ch 2
    pitchRad = gnLerp(-0.04, -0.02, emerge);

    const scanWin = gnSmoothstep(7.5, 11.0, t) * (1 - gnSmoothstep(22.2, 24.0, t));
    scanAlpha = scanWin;
    eyeScanAngle = Math.sin((t - 7.5) * 2.2) * 0.32 * scanWin;

    const crawl = gnSmoothstep(0, 18.0, t);
    snailX = gnLerp(0.71, 0.635, crawl);
    bpm = Math.round(gnLerp(84, 102, emerge));
    phaseLabel = scanAlpha > 0.2 ? '3-Pupil Lock • 16 Ch' : 'Burrow Emergence';
  } else if (t < 48) {
    const stance = gnSmoothstep(24.0, 31.0, t);
    mx = gnLerp(0.38, 0.44, stance);
    my = gnLerp(0.742, 0.736, stance);
    pitchRad = gnLerp(-0.02, 0.04, stance);

    saddleLoad = gnSmoothstep(27.0, 43.0, t);
    latchLocked = gnSmoothstep(41.5, 44.0, t);
    operculumShut = gnSmoothstep(33.0, 39.0, t);
    bpm = Math.round(gnLerp(102, 134, saddleLoad));
    phaseLabel = latchLocked > 0.5 ? 'Latch Locked • 100%' : 'Loading Saddle Spring';
  } else if (t < 72) {
    // Ch 3: 4-Beat Forensic Replay (high-speed-replay-spec.md)
    // Beat 3a: 48.0..51.7 (1.0x Real Speed Snap + aftermath pause)
    // Beat 3b: 51.7..52.7 (Rewind Scrub u: 1 -> 0 + cyan flash)
    // Beat 3c: 52.7..68.2 (500x Slow-Mo Instant Replay u: 0 -> 1)
    // Beat 3d: 68.2..72.0 (Live Settle into Ch 4)
    my = 0.736;
    if (t < 51.7) {
      ch3Beat = 'real_speed';
      const u = t < 48.8 ? 0 : t < 48.98 ? (t - 48.8) / 0.18 : 1;
      const k = evaluateMantisStrike(u);
      strikeU = k.strikeU;
      strikeMs = k.strikeMs;
      latchLocked = k.latchLocked;
      saddleLoad = k.saddleLoad;
      clubExt = k.clubExt;
      clubSpeedMps = k.clubSpeedMps;
      impactForceN = k.impactForceN;
      cavTempC = k.cavTempC;
      cavBubbleR = k.cavBubbleR;
      flashAlpha = k.flashAlpha;
      hit1Wave = k.hit1Wave;
      hit2Wave = k.hit2Wave;
      shellCrack = k.shellCrack;
      shellBroken = k.shellBroken;
      operculumShut = k.operculumShut;
      snailX = 0.635 + k.snailRecoil;
      mx = 0.44 + k.bodyRecoilX;
      pitchRad = 0.04 + k.pitchOffset;
      bpm = Math.round(gnLerp(134, 150, gnSmoothstep(48.8, 50.2, t)));
      phaseLabel = t < 48.8 ? 'Latch Ready…' : '1.0× Real Speed • 2.7 ms!';
    } else if (t < 52.7) {
      ch3Beat = 'rewind';
      const rewindP = gnSmoothstep(51.7, 52.7, t);
      rewindFlash = Math.sin(rewindP * Math.PI);
      const k = evaluateMantisStrike(1 - rewindP);
      strikeU = k.strikeU;
      strikeMs = k.strikeMs;
      latchLocked = k.latchLocked;
      saddleLoad = k.saddleLoad;
      clubExt = k.clubExt;
      clubSpeedMps = k.clubSpeedMps;
      impactForceN = k.impactForceN;
      cavTempC = k.cavTempC;
      cavBubbleR = k.cavBubbleR;
      flashAlpha = k.flashAlpha;
      hit1Wave = k.hit1Wave;
      hit2Wave = k.hit2Wave;
      shellCrack = k.shellCrack;
      shellBroken = k.shellBroken;
      operculumShut = k.operculumShut;
      snailX = 0.635 + k.snailRecoil;
      mx = 0.44 + k.bodyRecoilX;
      pitchRad = 0.04 + k.pitchOffset;
      bpm = Math.round(gnLerp(150, 136, rewindP));
      phaseLabel = '↺ Rewinding 2.7 ms Strike…';
    } else if (t < 68.2) {
      ch3Beat = 'slow_mo';
      replayActive = true;
      inBulletTime = true;
      bulletBlend = gnSmoothstep(52.7, 53.3, t) * (1 - gnSmoothstep(67.6, 68.2, t));
      const u = gnClamp((t - 52.7) / (68.2 - 52.7), 0, 1);
      const k = evaluateMantisStrike(u);
      strikeU = k.strikeU;
      strikeMs = k.strikeMs;
      latchLocked = k.latchLocked;
      saddleLoad = k.saddleLoad;
      clubExt = k.clubExt;
      clubSpeedMps = k.clubSpeedMps;
      impactForceN = k.impactForceN;
      cavTempC = k.cavTempC;
      cavBubbleR = k.cavBubbleR;
      flashAlpha = k.flashAlpha;
      hit1Wave = k.hit1Wave;
      hit2Wave = k.hit2Wave;
      shellCrack = k.shellCrack;
      shellBroken = k.shellBroken;
      operculumShut = k.operculumShut;
      snailX = 0.635 + k.snailRecoil;
      mx = 0.44 + k.bodyRecoilX;
      pitchRad = 0.04 + k.pitchOffset;
      bpm = Math.round(gnLerp(136, 152, gnSmoothstep(52.7, 62.5, t)));
      phaseLabel =
        u < 0.28
          ? '↺ 500× Slow-Mo • 23 m/s'
          : u < 0.56
            ? '↺ Hit #1 • 1,500 N'
            : u < 0.86
              ? '↺ Hit #2 • 4,700°C Flash'
              : '↺ Shell Shattered';
    } else {
      ch3Beat = 'live_after';
      const settle = gnSmoothstep(68.2, 72.0, t);
      const k = evaluateMantisStrike(1);
      strikeU = 1;
      strikeMs = k.strikeMs;
      latchLocked = 0;
      saddleLoad = 0;
      clubExt = k.clubExt;
      clubSpeedMps = 0;
      impactForceN = 0;
      cavTempC = 26;
      cavBubbleR = 0;
      flashAlpha = 0;
      hit1Wave = 0;
      hit2Wave = 0;
      shellCrack = 1;
      shellBroken = 1;
      operculumShut = 0.5;
      snailX = 0.635 + k.snailRecoil;
      mx = 0.44;
      pitchRad = gnLerp(0.04, 0.0, settle);
      bpm = Math.round(gnLerp(152, 132, settle));
      phaseLabel = 'Live • Shell Shattered';
    }
  } else {
    ch3Beat = 'live_after';
    strikeU = 1;
    strikeMs = 5.0;
    const returnHome = gnSmoothstep(72.0, 80.5, t);
    mx = gnLerp(0.44, 0.255, returnHome);
    my = gnLerp(0.736, 0.748, returnHome);
    pitchRad = gnLerp(0.0, -0.03, returnHome) * (1 - gnSmoothstep(90.0, 95.0, t));

    shellCrack = 1.0;
    shellBroken = 1.0;
    operculumShut = 0.5;
    snailX = gnLerp(0.657, 0.41, gnSmoothstep(72.5, 79.5, t));
    stomachFill = gnSmoothstep(77.5, 84.5, t);

    const fishEnter = gnSmoothstep(78.5, 84.0, t);
    const fishRetreat = gnSmoothstep(86.2, 92.5, t);
    if (t >= 78.5 && t <= 93.5) {
      fishX = gnLerp(1.16, 0.56, fishEnter) + fishRetreat * 0.62;
      fishY = gnLerp(0.36, 0.54, fishEnter) - fishRetreat * 0.22;
      fishDir = fishRetreat > 0.12 ? 1 : -1;
    }

    meralSpread = gnSmoothstep(82.0, 84.2, t) * (1 - gnSmoothstep(89.2, 92.2, t));
    bpm = Math.round(gnLerp(132, 92, gnSmoothstep(85, 95, t)));
    phaseLabel =
      meralSpread > 0.25
        ? 'Meral Threat Display'
        : stomachFill > 0.3 && t < 82.5
          ? 'Burrow Feast'
          : 'Bouligand Armor Intact';
  }

  return {
    chapter,
    mx,
    my,
    pitchRad,
    eyeScanAngle,
    scanAlpha,
    saddleLoad,
    latchLocked,
    clubExt,
    clubSpeedMps,
    impactForceN,
    cavTempC,
    cavBubbleR,
    flashAlpha,
    hit1Wave,
    hit2Wave,
    shellCrack,
    shellBroken,
    operculumShut,
    meralSpread,
    stomachFill,
    bpm,
    depthM,
    snailX,
    snailY,
    fishActive: t >= 78.5 && t <= 93.5,
    fishX,
    fishY,
    fishDir,
    ch3Beat,
    strikeU,
    strikeMs,
    replayActive,
    rewindFlash,
    inBulletTime,
    bulletBlend,
    phaseLabel,
  };
}

export function createMantisShrimpState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): MantisShrimpStrikeState {
  const k = computeMantisShrimpKinematics(0);
  return {
    kind: 'mantis_shrimp_strike',
    elapsed: 0,
    duration: storyClockDuration('mantis_shrimp_strike', MANTIS_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    mx: k.mx,
    my: k.my,
    pitchRad: k.pitchRad,
    eyeScanAngle: k.eyeScanAngle,
    scanAlpha: k.scanAlpha,
    saddleLoad: k.saddleLoad,
    latchLocked: k.latchLocked,
    clubExt: k.clubExt,
    clubSpeedMps: k.clubSpeedMps,
    impactForceN: k.impactForceN,
    cavTempC: k.cavTempC,
    cavBubbleR: k.cavBubbleR,
    flashAlpha: k.flashAlpha,
    hit1Wave: k.hit1Wave,
    hit2Wave: k.hit2Wave,
    shellCrack: k.shellCrack,
    shellBroken: k.shellBroken,
    operculumShut: k.operculumShut,
    meralSpread: k.meralSpread,
    stomachFill: k.stomachFill,
    bpm: k.bpm,
    depthM: k.depthM,
    pressureAtm: 1 + k.depthM / 10,
    localTempC: 26.0,
    snailX: k.snailX,
    snailY: k.snailY,
    fishActive: k.fishActive,
    fishX: k.fishX,
    fishY: k.fishY,
    fishDir: k.fishDir,
    ch3Beat: k.ch3Beat,
    strikeU: k.strikeU,
    strikeMs: k.strikeMs,
    replayActive: k.replayActive,
    rewindFlash: k.rewindFlash,
    inBulletTime: k.inBulletTime,
    bulletBlend: k.bulletBlend,
    saddleLoadTriggered: false,
    realSpeedSnapTriggered: false,
    rewindTriggered: false,
    hit1Triggered: false,
    hit2Triggered: false,
    meralDisplayTriggered: false,
    phaseLabel: k.phaseLabel,
  };
}

export interface MantisShrimpStepResult {
  chapterChanged: boolean;
  saddleLoadStarted: boolean;
  realSpeedSnapFired: boolean;
  rewindStarted: boolean;
  hit1ImpactFired: boolean;
  hit2CavitationFired: boolean;
  meralDisplayStarted: boolean;
}

export function stepMantisShrimpEpisode(
  ep: MantisShrimpStrikeState,
  dt: number
): MantisShrimpStepResult {
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const storyT = getEpisodeStoryTime(ep);
  const k = computeMantisShrimpKinematics(storyT);

  ep.chapter = k.chapter;
  ep.mx = k.mx;
  ep.my = k.my;
  ep.pitchRad = k.pitchRad;
  ep.eyeScanAngle = k.eyeScanAngle;
  ep.scanAlpha = k.scanAlpha;
  ep.saddleLoad = k.saddleLoad;
  ep.latchLocked = k.latchLocked;
  ep.clubExt = k.clubExt;
  ep.clubSpeedMps = k.clubSpeedMps;
  ep.impactForceN = k.impactForceN;
  ep.cavTempC = k.cavTempC;
  ep.cavBubbleR = k.cavBubbleR;
  ep.flashAlpha = k.flashAlpha;
  ep.hit1Wave = k.hit1Wave;
  ep.hit2Wave = k.hit2Wave;
  ep.shellCrack = k.shellCrack;
  ep.shellBroken = k.shellBroken;
  ep.operculumShut = k.operculumShut;
  ep.meralSpread = k.meralSpread;
  ep.stomachFill = k.stomachFill;
  ep.bpm = k.bpm;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + k.depthM / 10;
  ep.localTempC = 26.0;
  ep.snailX = k.snailX;
  ep.snailY = k.snailY;
  ep.fishActive = k.fishActive;
  ep.fishX = k.fishX;
  ep.fishY = k.fishY;
  ep.fishDir = k.fishDir;
  ep.ch3Beat = k.ch3Beat;
  ep.strikeU = k.strikeU;
  ep.strikeMs = k.strikeMs;
  ep.replayActive = k.replayActive;
  ep.rewindFlash = k.rewindFlash;
  ep.inBulletTime = k.inBulletTime;
  ep.bulletBlend = k.bulletBlend;
  ep.phaseLabel = k.phaseLabel;
  ep.completed = ep.elapsed >= ep.duration;

  let saddleLoadStarted = false;
  if (!ep.saddleLoadTriggered && storyT >= 28.0) {
    ep.saddleLoadTriggered = true;
    saddleLoadStarted = true;
  }
  let realSpeedSnapFired = false;
  if (!ep.realSpeedSnapTriggered && storyT >= 48.85) {
    ep.realSpeedSnapTriggered = true;
    realSpeedSnapFired = true;
  }
  let rewindStarted = false;
  if (!ep.rewindTriggered && storyT >= 51.7) {
    ep.rewindTriggered = true;
    rewindStarted = true;
  }
  let hit1ImpactFired = false;
  if (!ep.hit1Triggered && storyT >= 57.3) {
    ep.hit1Triggered = true;
    hit1ImpactFired = true;
  }
  let hit2CavitationFired = false;
  if (!ep.hit2Triggered && storyT >= 62.25) {
    ep.hit2Triggered = true;
    hit2CavitationFired = true;
  }
  let meralDisplayStarted = false;
  if (!ep.meralDisplayTriggered && storyT >= 82.5) {
    ep.meralDisplayTriggered = true;
    meralDisplayStarted = true;
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    saddleLoadStarted,
    realSpeedSnapFired,
    rewindStarted,
    hit1ImpactFired,
    hit2CavitationFired,
    meralDisplayStarted,
  };
}

export interface MantisActorScreenCoords {
  L: number;
  floorY: number;
  arenaCenterX: number;
  shrimpX: number;
  shrimpY: number;
  snailX: number;
  snailY: number;
  burrowX: number;
  burrowY: number;
  contactX: number;
  contactY: number;
  zoom: number;
  zoomPivotX: number;
  zoomPivotY: number;
}

/**
 * Computes aspect-ratio-locked screen coordinates (in pixels, scaled by `L = min(w, h) * 0.44`)
 * so the Peacock Mantis Shrimp and Turban Snail stay at authentic close-quarters boxing range
 * across 16:9 desktops and narrow mobile viewports alike.
 */
export function computeMantisActorScreenCoords(
  ep: Pick<MantisShrimpStrikeState, 'mx' | 'my' | 'snailX' | 'snailY' | 'bulletBlend'>,
  w: number,
  h: number
): MantisActorScreenCoords {
  const safeW = Math.max(320, w);
  const safeH = Math.max(320, h);
  const L = Math.min(safeW, safeH) * 0.44;
  const floorY = safeH * 0.695;
  const arenaCenterX = Math.min(safeW * 0.44, (safeW - 178) * 0.5);
  const shrimpX = arenaCenterX + (ep.mx - 0.44) * L * 1.85;
  const shrimpY = floorY - L * 0.045 + (ep.my - 0.736) * L * 1.4;
  const snailX = arenaCenterX + (ep.snailX - 0.44) * L * 3.18;
  const snailY = floorY + L * 0.01 + (ep.snailY - 0.755) * L * 1.4;
  const burrowX = arenaCenterX - 0.56 * L;
  const burrowY = floorY + L * 0.02;
  const contactX = shrimpX + 0.48 * L;
  const contactY = shrimpY + 0.02 * L;
  const zoom = 1 + 0.14 * ep.bulletBlend;
  const zoomPivotX = contactX - 0.12 * L;
  const zoomPivotY = shrimpY;

  return {
    L,
    floorY,
    arenaCenterX,
    shrimpX,
    shrimpY,
    snailX,
    snailY,
    burrowX,
    burrowY,
    contactX,
    contactY,
    zoom,
    zoomPivotX,
    zoomPivotY,
  };
}

// ============================================================================
// Episode 17: Reef Manta Ray — "The Ricochet Cyclone"
// ============================================================================

export const MANTA_DURATION_SEC = 96;

export interface MantaRicochetKinematics {
  chapter: 0 | 1 | 2 | 3;
  mantaX: number;
  mantaY: number;
  pitchRad: number;
  bellyFlash: number;
  lobeUnfurl: number;
  mouthGape: number;
  ramSpeedMps: number;
  buccalFlowLps: number;
  capturePct: number;
  clogPct: number;
  stomachFill: number;
  bpm: number;
  depthM: number;
  ricochetLensAlpha: number;
  companionAlpha: number;
  cycloneBlend: number;
  cycTheta: number;
  phaseLabel: string;
}

/**
 * Pure C0-continuous parametric kinematics for Episode 17 (Reef Manta Ray — Hanifaru Bay).
 * Every channel uses smoothstep envelopes across chapter boundaries (24, 48, 72 s) so
 * there are zero position, pitch, or morph blips when stepping or seeking.
 */
export function computeMantaRicochetKinematics(storyT: number): MantaRicochetKinematics {
  const t = gnClamp(storyT, 0, MANTA_DURATION_SEC);
  const chapter: 0 | 1 | 2 | 3 = t < 24 ? 0 : t < 48 ? 1 : t < 72 ? 2 : 3;

  const ch1In = gnSmoothstep(0, 18, t);
  const ch2Env = gnSmoothstep(24, 27, t) * (1 - gnSmoothstep(45, 48, t));
  const ch3Env = gnSmoothstep(48, 52, t) * (1 - gnSmoothstep(68, 72, t));
  const ch4Env = gnSmoothstep(72, 76, t);
  const ch4Exit = gnSmoothstep(90, 96, t);

  // Two continuous 360-deg vertical barrel-roll loops across 25.5..46.5 s (0 -> 4*PI)
  const rollProgress = gnSmoothstep(25.5, 46.5, t);
  const rollAngle = rollProgress * Math.PI * 4;

  let mantaX = gnLerp(0.18, 0.48, ch1In);
  let mantaY = gnLerp(0.62, 0.52, ch1In);

  // At rollAngle = 0 and 4*PI, sin=0 and 1-cos=0 -> exact C0 continuity
  mantaX += Math.sin(rollAngle) * 0.105 * ch2Env;
  mantaY -= (1 - Math.cos(rollAngle)) * 0.145 * ch2Env;

  // Ch 3 shifts hero slightly right so the upper-left Micro Ricochet Lens has breathing room
  mantaX = gnLerp(mantaX, 0.58, ch3Env);
  mantaY = gnLerp(mantaY, 0.56, ch3Env);

  // Ch 4 cyclone spiral herding wall -> graceful exit glide
  const cycTheta = Math.max(0, t - 72) * 0.55;
  const cycX = 0.46 + Math.cos(cycTheta) * 0.21;
  const cycY = 0.52 + Math.sin(cycTheta) * 0.13;
  const cycloneBlend = ch4Env * (1 - ch4Exit);
  mantaX = gnLerp(mantaX, cycX, cycloneBlend);
  mantaY = gnLerp(mantaY, cycY, cycloneBlend);
  mantaX = gnLerp(mantaX, 0.84, ch4Exit);
  mantaY = gnLerp(mantaY, 0.34, ch4Exit);

  let pitchRad = -0.14 * (1 - ch1In) * Math.sin(ch1In * Math.PI);
  pitchRad -= rollAngle * ch2Env;
  pitchRad += Math.cos(cycTheta) * 0.14 * cycloneBlend;

  const bellyFlash = ((1 - Math.cos(rollAngle)) * 0.5) * ch2Env;
  const lobeUnfurl = gnSmoothstep(11, 18, t) * (1 - gnSmoothstep(91, 96, t));
  const mouthGape = gnSmoothstep(14, 21, t) * (1 - gnSmoothstep(91, 96, t));

  const ramSpeedMps = Number(
    (0.95 + 0.52 * lobeUnfurl + 0.18 * ch2Env + 0.12 * ch3Env - 0.35 * ch4Exit).toFixed(2)
  );
  const buccalFlowLps = Math.round(ramSpeedMps * 165 * (0.25 + 0.75 * mouthGape));
  const capturePct = Math.round((88 + 6 * ch3Env) * mouthGape);
  const stomachFill = gnClamp(
    0.08 +
      0.12 * gnSmoothstep(16, 24, t) +
      0.28 * gnSmoothstep(24, 48, t) +
      0.28 * gnSmoothstep(48, 72, t) +
      0.22 * gnSmoothstep(72, 92, t),
    0,
    1
  );
  const bpm = Math.round(32 + 12 * ch2Env + 6 * ch3Env + 8 * cycloneBlend);
  const depthM = Number((8.0 + (mantaY - 0.52) * 14).toFixed(1));

  const ricochetLensAlpha = gnSmoothstep(49.5, 52.5, t) * (1 - gnSmoothstep(69.0, 71.8, t));
  const companionAlpha = gnSmoothstep(72.5, 76.5, t) * (1 - gnSmoothstep(92, 96, t));

  let phaseLabel = 'Lunar Tidal Plankton Trap';
  if (chapter === 0) {
    phaseLabel = lobeUnfurl > 0.5 ? 'Cephalic Lobes Unfurled' : 'Lunar Tidal Plankton Trap';
  } else if (chapter === 1) {
    phaseLabel = '360° Barrel-Roll Somersaults';
  } else if (chapter === 2) {
    phaseLabel = 'Ricochet Filter';
  } else {
    phaseLabel = ch4Exit > 0.35 ? 'Tide Slackens • Open Blue' : 'Living Feeding Cyclone';
  }

  return {
    chapter,
    mantaX,
    mantaY,
    pitchRad,
    bellyFlash,
    lobeUnfurl,
    mouthGape,
    ramSpeedMps,
    buccalFlowLps,
    capturePct,
    clogPct: 0.0,
    stomachFill,
    bpm,
    depthM,
    ricochetLensAlpha,
    companionAlpha,
    cycloneBlend,
    cycTheta,
    phaseLabel,
  };
}

export function createMantaRicochetState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): MantaRicochetState {
  const k = computeMantaRicochetKinematics(0);
  return {
    kind: 'manta_ricochet',
    anchorX,
    elapsed: 0,
    duration: storyClockDuration('manta_ricochet', MANTA_DURATION_SEC),
    chapter: 0,
    completed: false,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    mantaX: k.mantaX,
    mantaY: k.mantaY,
    pitchRad: k.pitchRad,
    bellyFlash: k.bellyFlash,
    lobeUnfurl: k.lobeUnfurl,
    mouthGape: k.mouthGape,
    ramSpeedMps: k.ramSpeedMps,
    buccalFlowLps: k.buccalFlowLps,
    capturePct: k.capturePct,
    clogPct: 0.0,
    stomachFill: k.stomachFill,
    bpm: k.bpm,
    depthM: k.depthM,
    pressureAtm: 1 + k.depthM / 10,
    localTempC: 28.0,
    ricochetLensAlpha: k.ricochetLensAlpha,
    companionAlpha: k.companionAlpha,
    cycloneBlend: k.cycloneBlend,
    cycTheta: k.cycTheta,
    lobeUnfurlTriggered: false,
    barrelRollTriggered: false,
    ricochetLensTriggered: false,
    cycloneJoinedTriggered: false,
    phaseLabel: k.phaseLabel,
  };
}

export interface MantaRicochetStepResult {
  chapterChanged: boolean;
  lobeUnfurlStarted: boolean;
  barrelRollStarted: boolean;
  ricochetLensOpened: boolean;
  cycloneJoined: boolean;
}

export function stepMantaRicochetEpisode(
  ep: MantaRicochetState,
  dt: number
): MantaRicochetStepResult {
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const storyT = getEpisodeStoryTime(ep);
  const k = computeMantaRicochetKinematics(storyT);

  ep.chapter = k.chapter;
  ep.mantaX = k.mantaX;
  ep.mantaY = k.mantaY;
  ep.pitchRad = k.pitchRad;
  ep.bellyFlash = k.bellyFlash;
  ep.lobeUnfurl = k.lobeUnfurl;
  ep.mouthGape = k.mouthGape;
  ep.ramSpeedMps = k.ramSpeedMps;
  ep.buccalFlowLps = k.buccalFlowLps;
  ep.capturePct = k.capturePct;
  ep.clogPct = 0.0;
  ep.stomachFill = k.stomachFill;
  ep.bpm = k.bpm;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + k.depthM / 10;
  ep.localTempC = 28.0;
  ep.ricochetLensAlpha = k.ricochetLensAlpha;
  ep.companionAlpha = k.companionAlpha;
  ep.cycloneBlend = k.cycloneBlend;
  ep.cycTheta = k.cycTheta;
  ep.phaseLabel = k.phaseLabel;
  ep.completed = ep.elapsed >= ep.duration;

  let lobeUnfurlStarted = false;
  if (!ep.lobeUnfurlTriggered && storyT >= 11.5) {
    ep.lobeUnfurlTriggered = true;
    lobeUnfurlStarted = true;
  }
  let barrelRollStarted = false;
  if (!ep.barrelRollTriggered && storyT >= 25.5) {
    ep.barrelRollTriggered = true;
    barrelRollStarted = true;
  }
  let ricochetLensOpened = false;
  if (!ep.ricochetLensTriggered && storyT >= 49.8) {
    ep.ricochetLensTriggered = true;
    ricochetLensOpened = true;
  }
  let cycloneJoined = false;
  if (!ep.cycloneJoinedTriggered && storyT >= 73.0) {
    ep.cycloneJoinedTriggered = true;
    cycloneJoined = true;
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    lobeUnfurlStarted,
    barrelRollStarted,
    ricochetLensOpened,
    cycloneJoined,
  };
}

export interface MantaActorScreenCoords {
  cx: number;
  cy: number;
  scale: number;
  mouthX: number;
  mouthY: number;
  lobesX: number;
  lobesY: number;
  wingX: number;
  wingY: number;
  stomachX: number;
  stomachY: number;
  planktonX: number;
  planktonY: number;
}

/** Projects hero Reef Manta Ray anatomy into screen pixel coordinates. */
export function computeMantaActorScreenCoords(
  ep: Pick<MantaRicochetState, 'mantaX' | 'mantaY' | 'pitchRad'>,
  w: number,
  h: number
): MantaActorScreenCoords {
  const safeW = Math.max(320, w);
  const safeH = Math.max(320, h);
  const cx = safeW * ep.mantaX;
  const cy = safeH * ep.mantaY;
  const scale = Math.min(safeW, safeH) / 480;
  const cos = Math.cos(ep.pitchRad);
  const sin = Math.sin(ep.pitchRad);
  const toScreen = (lx: number, ly: number) => ({
    x: cx + (lx * cos - ly * sin) * scale,
    y: cy + (lx * sin + ly * cos) * scale,
  });
  const mouth = toScreen(62, 0);
  const lobes = toScreen(88, -10);
  const wing = toScreen(-8, -56);
  const stomach = toScreen(-28, 2);
  return {
    cx,
    cy,
    scale,
    mouthX: mouth.x,
    mouthY: mouth.y,
    lobesX: lobes.x,
    lobesY: lobes.y,
    wingX: wing.x,
    wingY: wing.y,
    stomachX: stomach.x,
    stomachY: stomach.y,
    planktonX: safeW * 0.34,
    planktonY: safeH * 0.5,
  };
}

// ============================================================================
// Episode 18: Marbled Electric Ray — "The 200-Volt Living Battery"
// ============================================================================

export const ELECTRIC_RAY_DURATION_SEC = 96;

export interface ElectricRayDischargeSample {
  strikeU: number;
  strikeMs: number;
  liftY: number;
  discArch: number;
  sandBurst: number;
  sandCloak: number;
  nerveWave: number;
  voltageV: number;
  eodFreqHz: number;
  dipoleAlpha: number;
  mulletStunned: number;
  chargePct: number;
}

/**
 * Pure zero-buffer parametric evaluator (`strikeU ∈ [0, 1]`) shared by Beat 3a
 * (`1.0×` Real-Speed 0.35 s ambush) and Beat 3c (`↺ 25× Slow-Mo Replay`), guaranteeing
 * deterministic pause, speed toggle, Chapter Jumper, and C0 continuity.
 */
export function evaluateElectricRayDischarge(strikeU: number): ElectricRayDischargeSample {
  const u = gnClamp(strikeU, 0, 1);
  const strikeMs = u * 300;
  // Electric lobe fires synchronous nerve impulse down 4 paired electromotor nerves
  const nerveWave = gnSmoothstep(0.02, 0.24, u) * (1 - gnSmoothstep(0.74, 0.92, u));
  // Ray bursts clear of sand cloak and arches pectoral disc above prey
  const burstUp = gnSmoothstep(0.06, 0.3, u);
  const liftY = burstUp * 0.055;
  const discArch = gnSmoothstep(0.08, 0.34, u) * (1 - gnSmoothstep(0.76, 1.0, u) * 0.72);
  const sandBurst = gnSmoothstep(0.05, 0.2, u) * (1 - gnSmoothstep(0.28, 0.62, u));
  const sandCloak = 0.92 * (1 - gnSmoothstep(0.05, 0.25, u));

  // Synchronous series volley across ~450 electrocytes per column (~200 V at 200+ Hz)
  const volleyEnv = gnSmoothstep(0.2, 0.34, u) * (1 - gnSmoothstep(0.72, 0.92, u));
  const pulseRipple = 0.88 + 0.12 * Math.sin(u * Math.PI * 12);
  const voltageV = Math.round(200 * volleyEnv * pulseRipple);
  const eodFreqHz = Math.round(215 * volleyEnv);
  const dipoleAlpha = volleyEnv;
  const mulletStunned = gnSmoothstep(0.28, 0.56, u);
  const chargePct = gnLerp(100, 24, gnSmoothstep(0.22, 0.85, u));

  return {
    strikeU: u,
    strikeMs,
    liftY,
    discArch,
    sandBurst,
    sandCloak,
    nerveWave,
    voltageV,
    eodFreqHz,
    dipoleAlpha,
    mulletStunned,
    chargePct,
  };
}

export interface ElectricRayKinematics {
  chapter: 0 | 1 | 2 | 3;
  rayX: number;
  rayY: number;
  pitchRad: number;
  discArch: number;
  sandCloak: number;
  sandBurst: number;
  lorenziniGlow: number;
  preyBioMicroV: number;
  chargePct: number;
  voltageV: number;
  eodFreqHz: number;
  dipoleAlpha: number;
  nerveWave: number;
  stomachFill: number;
  bpm: number;
  depthM: number;
  mulletX: number;
  mulletY: number;
  mulletStunned: number;
  mulletSwallowed: number;
  wrasseActive: boolean;
  wrasseX: number;
  wrasseY: number;
  wrasseDir: 1 | -1;
  ch3Beat: ElectricRayCh3Beat;
  strikeU: number;
  strikeMs: number;
  replayActive: boolean;
  rewindFlash: number;
  inBulletTime: boolean;
  bulletBlend: number;
  phaseLabel: string;
}

/**
 * Pure deterministic, C0-continuous kinematics for Episode 18 (Marbled Electric Ray).
 * Evaluates electroreception, series battery charge, Real-Speed -> Rewind -> 25x Slow-Mo Replay,
 * and whole-prey swallowing purely from storyboard time `storyT` (0..96 s).
 */
export function computeElectricRayKinematics(storyT: number): ElectricRayKinematics {
  const t = gnClamp(storyT, 0, ELECTRIC_RAY_DURATION_SEC);
  const chapter: 0 | 1 | 2 | 3 = t < 24 ? 0 : t < 48 ? 1 : t < 72 ? 2 : 3;

  const baseRayX = 0.42;
  const baseRayY = 0.745;
  let rayX = baseRayX;
  let rayY = baseRayY;
  let pitchRad = 0.0;
  let discArch = 0.0;
  let sandCloak = 0.92;
  let sandBurst = 0.0;
  let lorenziniGlow = 0.0;
  let preyBioMicroV = 1.5;
  let chargePct = 92;
  let voltageV = 0;
  let eodFreqHz = 0;
  let dipoleAlpha = 0.0;
  let nerveWave = 0.0;
  let stomachFill = 0.0;
  let bpm = 36;
  const depthM = 12.0;
  let mulletX = 0.455;
  let mulletY = 0.675;
  let mulletStunned = 0.0;
  let mulletSwallowed = 0.0;
  let wrasseX = 1.15;
  let wrasseY = 0.42;
  const wrasseDir: 1 | -1 = -1;
  let ch3Beat: ElectricRayCh3Beat = 'real_speed';
  let strikeU = 0.0;
  let strikeMs = 0.0;
  let replayActive = false;
  let rewindFlash = 0.0;
  let inBulletTime = false;
  let bulletBlend = 0.0;
  let phaseLabel = 'Sand Cloak • 15 µV Sense';

  if (t < 24) {
    // Ch 1: Buried under Sicilian sand, sensing approaching red mullet (~15 µV)
    sandCloak = gnLerp(1.0, 0.92, gnSmoothstep(10.0, 24.0, t));
    lorenziniGlow = gnSmoothstep(6.0, 14.0, t);
    const swimIn = gnSmoothstep(1.5, 22.5, t);
    mulletX = gnLerp(0.84, 0.455, swimIn);
    mulletY = gnLerp(0.695, 0.675, swimIn);
    preyBioMicroV = gnLerp(1.5, 16.2, gnSmoothstep(4.0, 22.0, t));
    bpm = Math.round(gnLerp(34, 42, gnSmoothstep(10.0, 24.0, t)));
    phaseLabel = lorenziniGlow > 0.4 ? '15 µV Prey Locked' : 'Sand-Cloak Ambush';
  } else if (t < 48) {
    // Ch 2: Mullet hovers over buried snout; ray charges paired 500-cell electric organs
    sandCloak = 0.92;
    lorenziniGlow = 1.0;
    preyBioMicroV =
      16.2 + Math.sin((t - 24) * 1.8) * 0.4 * gnSmoothstep(24.0, 26.0, t) * (1 - gnSmoothstep(46.0, 48.0, t));
    chargePct = gnLerp(92, 100, gnSmoothstep(25.0, 44.0, t));
    nerveWave = 0.16 * gnSmoothstep(36.0, 42.0, t) * (1 - gnSmoothstep(45.0, 48.0, t));
    bpm = Math.round(gnLerp(42, 54, gnSmoothstep(26.0, 45.0, t)));
    phaseLabel = chargePct > 98.5 ? 'Battery 100% Primed' : 'Charging 500-Cell Stack';
  } else if (t < 72) {
    // Ch 3: 4-Beat Forensic Replay (high-speed-replay-spec.md)
    // Beat 3a: 48.0..51.5 (1.0x Real Speed 0.35 s ambush + aftermath)
    // Beat 3b: 51.5..52.5 (Rewind Scrub u: 1 -> 0 + cyan flash)
    // Beat 3c: 52.5..68.2 (25x Slow-Mo Instant Replay u: 0 -> 1)
    // Beat 3d: 68.2..72.0 (Live Settle into Ch 4)
    lorenziniGlow = 1.0 * (1 - gnSmoothstep(49.0, 51.0, t));
    preyBioMicroV = 16.2 * (1 - gnSmoothstep(48.6, 51.0, t));

    if (t < 51.5) {
      ch3Beat = 'real_speed';
      const u = t < 48.6 ? 0 : t < 48.95 ? (t - 48.6) / 0.35 : 1;
      const k = evaluateElectricRayDischarge(u);
      strikeU = k.strikeU;
      strikeMs = k.strikeMs;
      rayY = baseRayY - k.liftY;
      discArch = k.discArch;
      sandBurst = k.sandBurst;
      sandCloak = k.sandCloak;
      nerveWave = k.nerveWave;
      voltageV = k.voltageV;
      eodFreqHz = k.eodFreqHz;
      dipoleAlpha = k.dipoleAlpha;
      mulletStunned = k.mulletStunned;
      chargePct = k.chargePct;
      pitchRad = -0.05 * discArch;
      bpm = Math.round(gnLerp(54, 66, gnSmoothstep(48.6, 50.2, t)));
      phaseLabel = t < 48.6 ? 'Ambush Poised…' : '1.0× Real Speed • 200 V!';
    } else if (t < 52.5) {
      ch3Beat = 'rewind';
      const rewindP = gnSmoothstep(51.5, 52.5, t);
      rewindFlash = Math.sin(rewindP * Math.PI);
      const k = evaluateElectricRayDischarge(1 - rewindP);
      strikeU = k.strikeU;
      strikeMs = k.strikeMs;
      rayY = baseRayY - k.liftY;
      discArch = k.discArch;
      sandBurst = k.sandBurst;
      sandCloak = k.sandCloak;
      nerveWave = k.nerveWave;
      voltageV = k.voltageV;
      eodFreqHz = k.eodFreqHz;
      dipoleAlpha = k.dipoleAlpha;
      mulletStunned = k.mulletStunned;
      chargePct = k.chargePct;
      pitchRad = -0.05 * discArch;
      bpm = Math.round(gnLerp(66, 54, rewindP));
      phaseLabel = '↺ Rewinding 200 V Strike…';
    } else if (t < 68.2) {
      ch3Beat = 'slow_mo';
      replayActive = true;
      inBulletTime = true;
      bulletBlend = gnSmoothstep(52.5, 53.2, t) * (1 - gnSmoothstep(67.4, 68.2, t));
      const u = gnClamp((t - 52.5) / (68.2 - 52.5), 0, 1);
      const k = evaluateElectricRayDischarge(u);
      strikeU = k.strikeU;
      strikeMs = k.strikeMs;
      rayY = baseRayY - k.liftY;
      discArch = k.discArch;
      sandBurst = k.sandBurst;
      sandCloak = k.sandCloak;
      nerveWave = k.nerveWave;
      voltageV = k.voltageV;
      eodFreqHz = k.eodFreqHz;
      dipoleAlpha = k.dipoleAlpha;
      mulletStunned = k.mulletStunned;
      chargePct = k.chargePct;
      pitchRad = -0.05 * discArch;
      bpm = Math.round(gnLerp(54, 68, gnSmoothstep(52.5, 62.0, t)));
      phaseLabel =
        u < 0.26
          ? '↺ 25× Slow-Mo • Nerve Sync'
          : u < 0.74
            ? '↺ 200 V • 200 Hz Volley'
            : '↺ Prey Immobilized';
    } else {
      ch3Beat = 'live_after';
      const settle = gnSmoothstep(68.2, 72.0, t);
      const k = evaluateElectricRayDischarge(1);
      strikeU = 1;
      strikeMs = k.strikeMs;
      rayY = baseRayY - k.liftY;
      discArch = k.discArch;
      sandBurst = 0;
      sandCloak = 0;
      nerveWave = 0;
      voltageV = 0;
      eodFreqHz = 0;
      dipoleAlpha = 0;
      mulletStunned = 1;
      chargePct = 24;
      pitchRad = -0.05 * discArch * (1 - settle * 0.35);
      bpm = Math.round(gnLerp(68, 52, settle));
      phaseLabel = 'Live • Mullet Stunned';
    }
  } else {
    // Ch 4: Descend over immobilized mullet, swallow whole, recharge battery, re-cloak in sand
    ch3Beat = 'live_after';
    strikeU = 1;
    strikeMs = 300;
    const descend = gnSmoothstep(72.0, 77.0, t);
    rayY = gnLerp(baseRayY - 0.055, baseRayY, descend);
    discArch = gnLerp(0.28, 0.0, gnSmoothstep(72.0, 76.5, t));
    pitchRad = gnLerp(-0.05 * 0.28 * 0.65, 0.0, descend);

    mulletStunned = 1.0;
    mulletSwallowed = gnSmoothstep(74.5, 79.5, t);
    mulletX = gnLerp(0.455, baseRayX, mulletSwallowed);
    mulletY = gnLerp(0.675, baseRayY - 0.008, mulletSwallowed);
    stomachFill = gnSmoothstep(76.5, 83.0, t) * 0.94;

    chargePct = gnLerp(24, 100, gnSmoothstep(78.0, 92.0, t));
    sandCloak = gnSmoothstep(82.5, 92.5, t) * 0.96;
    preyBioMicroV = 0;
    bpm = Math.round(gnLerp(52, 36, gnSmoothstep(78.0, 93.0, t)));

    const wrasseSweep = gnSmoothstep(79.0, 94.5, t);
    wrasseX = gnLerp(1.16, -0.16, wrasseSweep);
    wrasseY = 0.42 - Math.sin(wrasseSweep * Math.PI) * 0.05;

    phaseLabel =
      mulletSwallowed < 0.95
        ? 'Whole-Prey Capture'
        : chargePct < 96
          ? 'Recharging Electrocytes'
          : 'Sand Cloak Restored';
  }

  return {
    chapter,
    rayX,
    rayY,
    pitchRad,
    discArch,
    sandCloak,
    sandBurst,
    lorenziniGlow,
    preyBioMicroV,
    chargePct,
    voltageV,
    eodFreqHz,
    dipoleAlpha,
    nerveWave,
    stomachFill,
    bpm,
    depthM,
    mulletX,
    mulletY,
    mulletStunned,
    mulletSwallowed,
    wrasseActive: t >= 79.0 && t <= 94.5,
    wrasseX,
    wrasseY,
    wrasseDir,
    ch3Beat,
    strikeU,
    strikeMs,
    replayActive,
    rewindFlash,
    inBulletTime,
    bulletBlend,
    phaseLabel,
  };
}

export function createElectricRayBatteryState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): ElectricRayBatteryState {
  const k = computeElectricRayKinematics(0);
  return {
    kind: 'electric_ray_battery',
    elapsed: 0,
    duration: storyClockDuration('electric_ray_battery', ELECTRIC_RAY_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    rayX: k.rayX,
    rayY: k.rayY,
    pitchRad: k.pitchRad,
    discArch: k.discArch,
    sandCloak: k.sandCloak,
    sandBurst: k.sandBurst,
    lorenziniGlow: k.lorenziniGlow,
    preyBioMicroV: k.preyBioMicroV,
    chargePct: k.chargePct,
    voltageV: k.voltageV,
    eodFreqHz: k.eodFreqHz,
    dipoleAlpha: k.dipoleAlpha,
    nerveWave: k.nerveWave,
    stomachFill: k.stomachFill,
    bpm: k.bpm,
    depthM: k.depthM,
    pressureAtm: 1 + k.depthM / 10,
    localTempC: 19.0,
    mulletX: k.mulletX,
    mulletY: k.mulletY,
    mulletStunned: k.mulletStunned,
    mulletSwallowed: k.mulletSwallowed,
    wrasseActive: k.wrasseActive,
    wrasseX: k.wrasseX,
    wrasseY: k.wrasseY,
    wrasseDir: k.wrasseDir,
    ch3Beat: k.ch3Beat,
    strikeU: k.strikeU,
    strikeMs: k.strikeMs,
    replayActive: k.replayActive,
    rewindFlash: k.rewindFlash,
    inBulletTime: k.inBulletTime,
    bulletBlend: k.bulletBlend,
    lorenziniPingTriggered: false,
    chargeHumTriggered: false,
    realSpeedShockTriggered: false,
    rewindTriggered: false,
    slowMoVolleyTriggered: false,
    sandBuryTriggered: false,
    phaseLabel: k.phaseLabel,
  };
}

export interface ElectricRayStepResult {
  chapterChanged: boolean;
  lorenziniPingFired: boolean;
  chargeHumStarted: boolean;
  realSpeedShockFired: boolean;
  rewindStarted: boolean;
  slowMoVolleyFired: boolean;
  sandBuryStarted: boolean;
}

export function stepElectricRayBatteryEpisode(
  ep: ElectricRayBatteryState,
  dt: number
): ElectricRayStepResult {
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const storyT = getEpisodeStoryTime(ep);
  const k = computeElectricRayKinematics(storyT);

  ep.chapter = k.chapter;
  ep.rayX = k.rayX;
  ep.rayY = k.rayY;
  ep.pitchRad = k.pitchRad;
  ep.discArch = k.discArch;
  ep.sandCloak = k.sandCloak;
  ep.sandBurst = k.sandBurst;
  ep.lorenziniGlow = k.lorenziniGlow;
  ep.preyBioMicroV = k.preyBioMicroV;
  ep.chargePct = k.chargePct;
  ep.voltageV = k.voltageV;
  ep.eodFreqHz = k.eodFreqHz;
  ep.dipoleAlpha = k.dipoleAlpha;
  ep.nerveWave = k.nerveWave;
  ep.stomachFill = k.stomachFill;
  ep.bpm = k.bpm;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + k.depthM / 10;
  ep.localTempC = 19.0;
  ep.mulletX = k.mulletX;
  ep.mulletY = k.mulletY;
  ep.mulletStunned = k.mulletStunned;
  ep.mulletSwallowed = k.mulletSwallowed;
  ep.wrasseActive = k.wrasseActive;
  ep.wrasseX = k.wrasseX;
  ep.wrasseY = k.wrasseY;
  ep.wrasseDir = k.wrasseDir;
  ep.ch3Beat = k.ch3Beat;
  ep.strikeU = k.strikeU;
  ep.strikeMs = k.strikeMs;
  ep.replayActive = k.replayActive;
  ep.rewindFlash = k.rewindFlash;
  ep.inBulletTime = k.inBulletTime;
  ep.bulletBlend = k.bulletBlend;
  ep.phaseLabel = k.phaseLabel;
  ep.completed = ep.elapsed >= ep.duration;

  let lorenziniPingFired = false;
  if (!ep.lorenziniPingTriggered && storyT >= 8.0) {
    ep.lorenziniPingTriggered = true;
    lorenziniPingFired = true;
  }
  let chargeHumStarted = false;
  if (!ep.chargeHumTriggered && storyT >= 26.0) {
    ep.chargeHumTriggered = true;
    chargeHumStarted = true;
  }
  let realSpeedShockFired = false;
  if (!ep.realSpeedShockTriggered && storyT >= 48.62) {
    ep.realSpeedShockTriggered = true;
    realSpeedShockFired = true;
  }
  let rewindStarted = false;
  if (!ep.rewindTriggered && storyT >= 51.5) {
    ep.rewindTriggered = true;
    rewindStarted = true;
  }
  let slowMoVolleyFired = false;
  if (!ep.slowMoVolleyTriggered && storyT >= 56.2) {
    ep.slowMoVolleyTriggered = true;
    slowMoVolleyFired = true;
  }
  let sandBuryStarted = false;
  if (!ep.sandBuryTriggered && storyT >= 82.8) {
    ep.sandBuryTriggered = true;
    sandBuryStarted = true;
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    lorenziniPingFired,
    chargeHumStarted,
    realSpeedShockFired,
    rewindStarted,
    slowMoVolleyFired,
    sandBuryStarted,
  };
}

export interface ElectricRayActorScreenCoords {
  L: number;
  floorY: number;
  arenaCenterX: number;
  rayX: number;
  rayY: number;
  snoutX: number;
  snoutY: number;
  organX: number;
  organY: number;
  spiracleX: number;
  spiracleY: number;
  mulletX: number;
  mulletY: number;
  zoom: number;
  zoomPivotX: number;
  zoomPivotY: number;
}

/**
 * Projects Marbled Electric Ray and Red Mullet anatomy into screen coordinates,
 * reserving right-edge clearance (`rightMargin = 180 px`) for the Tier 4 Oscilloscope card.
 */
export function computeElectricRayActorScreenCoords(
  ep: Pick<ElectricRayBatteryState, 'rayX' | 'rayY' | 'mulletX' | 'mulletY' | 'bulletBlend'>,
  w: number,
  h: number
): ElectricRayActorScreenCoords {
  const safeW = Math.max(320, w);
  const safeH = Math.max(320, h);
  const L = Math.min(safeW, safeH) * 0.44;
  const floorY = safeH * 0.72;
  const arenaCenterX = Math.min(safeW * 0.43, (safeW - 180) * 0.5);
  const rayX = arenaCenterX + (ep.rayX - 0.42) * L * 1.8;
  const rayY = floorY - L * 0.02 + (ep.rayY - 0.745) * L * 1.6;
  const snoutX = rayX + 0.34 * L;
  const snoutY = rayY + 0.01 * L;
  const organX = rayX + 0.14 * L;
  const organY = rayY - 0.02 * L;
  const spiracleX = rayX + 0.18 * L;
  const spiracleY = rayY - 0.075 * L;
  const mulletX = arenaCenterX + (ep.mulletX - 0.42) * L * 2.25;
  const mulletY = floorY - L * 0.02 + (ep.mulletY - 0.745) * L * 1.6;
  const zoom = 1 + 0.12 * ep.bulletBlend;
  const zoomPivotX = rayX + 0.12 * L;
  const zoomPivotY = rayY - 0.04 * L;

  return {
    L,
    floorY,
    arenaCenterX,
    rayX,
    rayY,
    snoutX,
    snoutY,
    organX,
    organY,
    spiracleX,
    spiracleY,
    mulletX,
    mulletY,
    zoom,
    zoomPivotX,
    zoomPivotY,
  };
}

// ============================================================================
// Episode 19: Scalloped Hammerhead — "The Breath-Holding Shark"
// ============================================================================

export const HAMMERHEAD_DURATION_SEC = 96;

/** Oahu tropical ocean temperature profile: 26.0°C surface -> thermocline (80..280 m) -> 4.8°C at 800 m. */
export function computeHammerheadWaterTempC(depthM: number): number {
  const d = Math.max(0, Math.min(850, depthM));
  if (d <= 55) return 26.0;
  if (d <= 290) {
    const u = smoothstep01((d - 55) / (290 - 55));
    return lerpNum(26.0, 11.5, u);
  }
  const u = smoothstep01((d - 290) / (800 - 290));
  return lerpNum(11.5, 4.8, u);
}

export interface HammerheadKinematics {
  chapter: 0 | 1 | 2 | 3;
  sharkX: number;
  sharkY: number;
  pitchRad: number;
  depthM: number;
  waterTempC: number;
  coreTempC: number;
  gillOpenAmount: number;
  chillDip: number;
  oxygenPct: number;
  bpm: number;
  yawSweepRad: number;
  electroSweepAmp: number;
  squidX: number;
  squidY: number;
  squidDistM: number;
  squidBiolum: number;
  squidCaptured: number;
  schoolAlpha: number;
  thermoclineAlpha: number;
  phaseLabel: string;
}

/**
 * Pure C0-continuous storyboard evaluator for Episode 19 (`storyT ∈ [0, 96]`).
 * Drives both the side-profile main stage and the synchronized Top-Down Dorsal Inset 1:1.
 */
export function evaluateHammerheadState(storyT: number): HammerheadKinematics {
  const t = Math.max(0, Math.min(HAMMERHEAD_DURATION_SEC, storyT));
  const chapter: 0 | 1 | 2 | 3 = t < 24 ? 0 : t < 48 ? 1 : t < 72 ? 2 : 3;

  // Depth profile: 18 -> 45 m (Ch1) -> 800 m (Ch2) -> 780 m (Ch3) -> 290 m (t=82) -> 25 m (Ch4)
  let depthM = 18;
  if (t < 24) {
    depthM = lerpNum(18, 45, smoothstep01(t / 24));
  } else if (t < 48) {
    depthM = lerpNum(45, 800, smoothstep01((t - 24) / 24));
  } else if (t < 72) {
    depthM = lerpNum(800, 780, smoothstep01((t - 48) / 24));
  } else if (t < 82) {
    depthM = lerpNum(780, 290, smoothstep01((t - 72) / 10));
  } else {
    depthM = lerpNum(290, 25, smoothstep01((t - 82) / 14));
  }

  const waterTempC = computeHammerheadWaterTempC(depthM);

  // Gills open in Ch1 (1.0), clamp shut across 65..110 m in Ch2 (0.0), stay sealed in Ch3,
  // and reopen at ~290 m (t ≈ 80..83.5) on ascent!
  const sealDown = 1 - smoothstep01((t - 26) / 3.5);
  const openUp = smoothstep01((t - 80) / 3.0);
  const gillOpenAmount = t < 50 ? sealDown : openUp;

  // Chill dip peaks right after gills open in 11.5°C water at ~290 m (t ≈ 82..86)
  const chillRise = smoothstep01((t - 80.5) / 2.5);
  const chillFade = 1 - smoothstep01((t - 86.5) / 5.5);
  const chillDip = Math.max(0, Math.min(1, chillRise * chillFade));

  // Core muscle temperature: holds ~25.3°C at 800 m (+20.5°C ΔT), drops -2.9°C once gills open at 290 m,
  // plateaus through the cold lower thermocline, then rewarms in the upper thermocline via active swimming
  let coreTempC = 26.2;
  if (t < 24) {
    coreTempC = 26.2;
  } else if (t < 48) {
    coreTempC = lerpNum(26.2, 25.3, smoothstep01((t - 24) / 24));
  } else if (t < 72) {
    coreTempC = lerpNum(25.3, 24.7, smoothstep01((t - 48) / 24));
  } else if (t < 80.5) {
    coreTempC = 24.7;
  } else if (t < 84.5) {
    coreTempC = lerpNum(24.7, 21.8, smoothstep01((t - 80.5) / 4.0));
  } else if (t < 88.5) {
    coreTempC = 21.8;
  } else {
    coreTempC = lerpNum(21.8, 25.4, smoothstep01((t - 88.5) / 7.5));
  }

  // Oxygen reserve & heart rate (bradycardia 44 -> 18 bpm during deep breath-hold)
  let oxygenPct = 100;
  let bpm = 44;
  if (t < 24) {
    oxygenPct = 100;
    bpm = 44;
  } else if (t < 48) {
    const u = smoothstep01((t - 24) / 24);
    oxygenPct = lerpNum(100, 58, u);
    bpm = Math.round(lerpNum(44, 18, smoothstep01((t - 25) / 8)));
  } else if (t < 72) {
    const u = smoothstep01((t - 48) / 24);
    oxygenPct = lerpNum(58, 26, u);
    bpm = Math.round(lerpNum(18, 22, u));
  } else if (t < 82) {
    const u = smoothstep01((t - 72) / 10);
    oxygenPct = lerpNum(26, 22, u);
    bpm = Math.round(lerpNum(22, 34, smoothstep01((t - 78) / 4)));
  } else {
    const u = smoothstep01((t - 82) / 14);
    oxygenPct = lerpNum(22, 100, u);
    bpm = Math.round(lerpNum(34, 44, u));
  }

  // Shark screen-normalized position & pitch (C0 smooth)
  let sharkX = 0.42;
  let sharkY = 0.44;
  let pitchRad = 0.03;
  if (t < 24) {
    const u = smoothstep01((t - 16) / 8);
    sharkX = lerpNum(0.42, 0.44, u);
    sharkY = lerpNum(0.44, 0.47, u);
    pitchRad = lerpNum(0.03, 0.42, u);
  } else if (t < 48) {
    const uIn = smoothstep01((t - 24) / 5);
    const uOut = smoothstep01((t - 42) / 6);
    sharkX = lerpNum(0.44, 0.39, smoothstep01((t - 24) / 24));
    sharkY = lerpNum(0.47, 0.54, smoothstep01((t - 24) / 14)) * (1 - uOut) + 0.50 * uOut;
    pitchRad = lerpNum(0.42, 0.62, uIn) * (1 - uOut) + 0.06 * uOut;
  } else if (t < 72) {
    const u = smoothstep01((t - 48) / 24);
    const uAsc = smoothstep01((t - 69) / 3);
    const lungeEnv =
      smoothstep01((t - 65.5) / 1.2) * (1 - smoothstep01((t - 68.5) / 2.2));
    sharkX = lerpNum(0.39, 0.44, u) + 0.055 * lungeEnv;
    sharkY = lerpNum(0.50, 0.49, u);
    pitchRad = lerpNum(0.06, 0.02, u) * (1 - uAsc) + -0.52 * uAsc;
  } else {
    const uLevel = smoothstep01((t - 88) / 7);
    const uClimb = smoothstep01((t - 72) / 10);
    sharkX = lerpNum(0.44, 0.42, smoothstep01((t - 72) / 24));
    sharkY = lerpNum(0.49, 0.40, uClimb) * (1 - uLevel) + 0.43 * uLevel;
    pitchRad = lerpNum(-0.52, -0.58, smoothstep01((t - 72) / 4)) * (1 - uLevel) + -0.04 * uLevel;
  }

  // Ch 3 Jewel Squid & <1 m close-range electro-sweep (C0-continuous across t=48 and t=72)
  const squidApproach = smoothstep01((t - 49) / 10);
  const squidDistM =
    t < 48
      ? 6.0
      : t < 70
        ? lerpNum(6.0, 0.35, squidApproach)
        : lerpNum(0.35, 6.0, smoothstep01((t - 70) / 4));
  const electroEnvelope =
    smoothstep01((t - 54) / 3) * (1 - smoothstep01((t - 68) / 3));
  const electroSweepAmp = Math.max(0, Math.min(1, electroEnvelope));
  const yawSweepRad = Math.sin(t * 4.2) * 0.28 * electroSweepAmp;

  const squidX = lerpNum(0.78, 0.61, squidApproach);
  const squidY = 0.50;
  const squidBiolum =
    smoothstep01((t - 47) / 3) * (1 - smoothstep01((t - 68.8) / 1.6));
  const squidCaptured = smoothstep01((t - 66.0) / 2.2) * (1 - smoothstep01((t - 73) / 2));

  const schoolAlpha = 1 - smoothstep01((t - 20) / 4);
  const thermoclineAlpha =
    smoothstep01((depthM - 70) / 40) * (1 - smoothstep01((depthM - 240) / 70));

  const phaseLabel =
    chapter === 0
      ? 'Ch 1 · Seamount School (26.0°C)'
      : chapter === 1
        ? 'Ch 2 · Living Thermos (Gills Sealed)'
        : chapter === 2
          ? 'Ch 3 · Midnight Electro-Sweep (<1 m)'
          : gillOpenAmount < 0.35
            ? 'Ch 4 · Deep Ascent (Gills Sealed)'
            : chillDip > 0.25 || waterTempC < 18.0
              ? 'Ch 4 · 290 m Ascent Chill (-2.8°C!)'
              : 'Ch 4 · Surface Warm Recharge';

  return {
    chapter,
    sharkX,
    sharkY,
    pitchRad,
    depthM,
    waterTempC,
    coreTempC,
    gillOpenAmount,
    chillDip,
    oxygenPct,
    bpm,
    yawSweepRad,
    electroSweepAmp,
    squidX,
    squidY,
    squidDistM,
    squidBiolum,
    squidCaptured,
    schoolAlpha,
    thermoclineAlpha,
    phaseLabel,
  };
}

export function createHammerheadBreathHoldState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): HammerheadBreathHoldState {
  const k = evaluateHammerheadState(0);
  return {
    kind: 'hammerhead_breath_hold',
    elapsed: 0,
    duration: storyClockDuration('hammerhead_breath_hold', HAMMERHEAD_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    sharkX: k.sharkX,
    sharkY: k.sharkY,
    pitchRad: k.pitchRad,
    depthM: k.depthM,
    pressureAtm: 1 + k.depthM / 10,
    waterTempC: k.waterTempC,
    localTempC: k.waterTempC,
    coreTempC: k.coreTempC,
    gillOpenAmount: k.gillOpenAmount,
    chillDip: k.chillDip,
    oxygenPct: k.oxygenPct,
    bpm: k.bpm,
    heartPhase: 0,
    yawSweepRad: k.yawSweepRad,
    electroSweepAmp: k.electroSweepAmp,
    squidX: k.squidX,
    squidY: k.squidY,
    squidDistM: k.squidDistM,
    squidBiolum: k.squidBiolum,
    squidCaptured: k.squidCaptured,
    schoolAlpha: k.schoolAlpha,
    thermoclineAlpha: k.thermoclineAlpha,
    gillSealTriggered: false,
    electroLockTriggered: false,
    ascentChillTriggered: false,
    phaseLabel: k.phaseLabel,
  };
}

export interface HammerheadStepResult {
  chapterChanged: boolean;
  gillSealFired: boolean;
  electroLockFired: boolean;
  ascentChillFired: boolean;
}

export function stepHammerheadBreathHoldEpisode(
  ep: HammerheadBreathHoldState,
  dt: number
): HammerheadStepResult {
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const storyT = getEpisodeStoryTime(ep);
  const k = evaluateHammerheadState(storyT);

  ep.chapter = k.chapter;
  ep.sharkX = k.sharkX;
  ep.sharkY = k.sharkY;
  ep.pitchRad = k.pitchRad;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + k.depthM / 10;
  ep.waterTempC = k.waterTempC;
  ep.localTempC = k.waterTempC;
  ep.coreTempC = k.coreTempC;
  ep.gillOpenAmount = k.gillOpenAmount;
  ep.chillDip = k.chillDip;
  ep.oxygenPct = k.oxygenPct;
  ep.bpm = k.bpm;
  ep.heartPhase += Math.max(0, dt) * (ep.bpm / 60) * Math.PI * 2;
  ep.yawSweepRad = k.yawSweepRad;
  ep.electroSweepAmp = k.electroSweepAmp;
  ep.squidX = k.squidX;
  ep.squidY = k.squidY;
  ep.squidDistM = k.squidDistM;
  ep.squidBiolum = k.squidBiolum;
  ep.squidCaptured = k.squidCaptured;
  ep.schoolAlpha = k.schoolAlpha;
  ep.thermoclineAlpha = k.thermoclineAlpha;
  ep.phaseLabel = k.phaseLabel;
  ep.completed = ep.elapsed >= ep.duration;

  let gillSealFired = false;
  if (!ep.gillSealTriggered && storyT >= 27.5) {
    ep.gillSealTriggered = true;
    gillSealFired = true;
  }
  let electroLockFired = false;
  if (!ep.electroLockTriggered && ep.chapter === 2 && ep.squidDistM < 1.0 && ep.squidCaptured < 0.5) {
    ep.electroLockTriggered = true;
    electroLockFired = true;
  }
  let ascentChillFired = false;
  if (!ep.ascentChillTriggered && storyT >= 81.5) {
    ep.ascentChillTriggered = true;
    ascentChillFired = true;
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    gillSealFired,
    electroLockFired,
    ascentChillFired,
  };
}

export interface HammerheadActorScreenCoords {
  L: number;
  sharkX: number;
  sharkY: number;
  cephalofoilX: number;
  cephalofoilY: number;
  gillX: number;
  gillY: number;
  squidX: number;
  squidY: number;
}

export function computeHammerheadActorScreenCoords(
  ep: Pick<HammerheadBreathHoldState, 'sharkX' | 'sharkY' | 'pitchRad' | 'squidX' | 'squidY'>,
  w: number,
  h: number
): HammerheadActorScreenCoords {
  const safeW = Math.max(320, w);
  const safeH = Math.max(320, h);
  const stageW = safeW < 540 ? safeW - 24 : Math.max(220, safeW - 168);
  const L = Math.min(340, stageW * 0.40, safeH * 0.48);
  const sharkX = stageW * ep.sharkX + 18;
  const sharkY = safeH * ep.sharkY;
  const cos = Math.cos(ep.pitchRad);
  const sin = Math.sin(ep.pitchRad);
  const cephalofoilX = sharkX + 0.42 * L * cos;
  const cephalofoilY = sharkY + 0.42 * L * sin;
  const gillX = sharkX + 0.16 * L * cos;
  const gillY = sharkY + 0.16 * L * sin;
  const squidX = stageW * ep.squidX + 18;
  const squidY = safeH * ep.squidY;
  return { L, sharkX, sharkY, cephalofoilX, cephalofoilY, gillX, gillY, squidX, squidY };
}

// ============================================================================
// Episode 20: Sailfish — "The Invisible Sword"
// ============================================================================

export const SAILFISH_DURATION_SEC = 134;

export interface SailfishSlashEval {
  strikeU: number;
  /** Bill yaw angle (rad; -40° -> +40°). */
  billYawRad: number;
  /** Slight coupled head yaw (rad). */
  headYawRad: number;
  /** Side-view foreshortening factor cos(yaw) and ellipse vertical offset sin(yaw). */
  tipRelX: number;
  tipRelY: number;
  /** Top-view inset sweep angle (rad). */
  topViewAngleRad: number;
  /** Contact flags for the two clipped sardines (C9). */
  contact1: boolean;
  contact2: boolean;
  hitCount: number;
  /** Scale-spray emission intensity (0..1). */
  scaleSprayAmp: number;
}

/**
 * Pure zero-buffer parametric slash evaluator shared identically by Ch 3 Beat A (1.0x Real Speed),
 * Beat B (Rewind Scrub), and Beat C (70x Slow-Mo Replay) per `rules/standards/high-speed-replay-spec.md`.
 */
export function evaluateSailfishSlash(strikeU: number): SailfishSlashEval {
  const u = Math.max(0, Math.min(1, strikeU));
  const eased = u * u * (3 - 2 * u);
  const maxYaw = (40 * Math.PI) / 180;
  const billYawRad = -maxYaw + eased * (2 * maxYaw);
  const headYawRad = billYawRad * 0.22;
  const contact1 = u >= 0.36;
  const contact2 = u >= 0.68;
  const hitCount = (contact1 ? 1 : 0) + (contact2 ? 1 : 0);
  const sprayIn = Math.max(0, Math.min(1, (u - 0.32) / 0.14));
  const sprayOut = 1 - Math.max(0, Math.min(1, (u - 0.85) / 0.15));
  return {
    strikeU: u,
    billYawRad,
    headYawRad,
    tipRelX: Math.cos(billYawRad),
    tipRelY: Math.sin(billYawRad),
    topViewAngleRad: billYawRad,
    contact1,
    contact2,
    hitCount,
    scaleSprayAmp: sprayIn * sprayOut,
  };
}

function sfClamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function sfLerp(a: number, b: number, t: number): number {
  return a + (b - a) * sfClamp(t, 0, 1);
}

function sfSmooth(a: number, b: number, x: number): number {
  const t = sfClamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

export interface SailfishStateEval {
  chapter: 0 | 1 | 2 | 3;
  depthM: number;
  heroX: number;
  heroY: number;
  heroPitchRad: number;
  heroZoom: number;
  sailRaise: number;
  darkFlash: number;
  billYawRad: number;
  ch3Beat: SailfishCh3Beat;
  strikeU: number;
  rewindFlash: number;
  topViewAlpha: number;
  slowMoBlend: number;
  stomachFill: number;
  attacksCount: number;
  catchesCount: number;
  activeAttackerIndex: number;
  activeAttackerSide: 'L' | 'R';
  attackerBadgeAlpha: number;
  mythBadgeAlpha: number;
  phaseLabel: string;
}

/** Attack-side preference per pack member (index 0 = the lefty hero; 3 lefties + 3 righties, C12). */
export const SAILFISH_PACK_SIDES: readonly ('L' | 'R')[] = ['L', 'R', 'R', 'L', 'L', 'R'];

/**
 * Ch 4 turn-taking order (pack indices, one 6 s slot each, 94..118 s). The hero (index 0) makes the
 * 4th attack, and that attack is the single catch, so the counter ends at 4 attacks / 1 catch (C10).
 */
export const SAILFISH_CH4_ATTACK_ORDER: readonly number[] = [1, 2, 3, 0];

/** Story time (s) at which the hero's Ch 4 attack lands its catch (counter, stomach fill, and SFX). */
export const SAILFISH_HERO_CATCH_SEC = 118.5;

/**
 * Deterministic, C0-continuous storyboard evaluator for Episode 20 (Sailfish).
 * Chapter boundaries: [25, 60, 94], end 134 s (1:1 with DESIGN.md §10).
 */
export function evaluateSailfishState(storyT: number): SailfishStateEval {
  const t = sfClamp(storyT, 0, SAILFISH_DURATION_SEC);
  const chapter: 0 | 1 | 2 | 3 = t < 25 ? 0 : t < 60 ? 1 : t < 94 ? 2 : 3;

  // Smooth C0 camera & posture blends across chapter seams (25 s, 60 s, 94 s)
  const toClose = sfSmooth(24.2, 27.2, t);
  const toWideCh4 = sfSmooth(83.5, 93.0, t);

  const heroX = sfLerp(sfLerp(0.30, 0.34, toClose), 0.28, toWideCh4);
  const heroY = sfLerp(sfLerp(0.45, 0.49, toClose), 0.45, toWideCh4);
  const heroZoom = sfLerp(sfLerp(1.0, 2.05, toClose), 0.95, toWideCh4);
  const depthM = sfLerp(sfLerp(3.2, 1.8, toClose), 2.1, toWideCh4);
  const heroPitchRad = sfLerp(-0.08 * (1 - toClose), 0.0, toWideCh4);

  // Sail & pelvic fins flare open by 18 s in Ch 1 and remain raised through attacks
  const sailRaise = sfLerp(0.35, 1.0, sfSmooth(12.0, 18.5, t));

  // Ch 2 dark attack flash (48..60 s) persists through Ch 3 slash, fades gently in Ch 4
  const darkFlash =
    sfSmooth(46.5, 51.0, t) * (1 - 0.65 * sfSmooth(85.0, 93.5, t));

  // Ch 3 Forensic High-Speed Replay (60..94 s; Beat A 60..63.4, B 63.4..64.4, C 64.4..78.4, D 78.4..82.4)
  let ch3Beat: SailfishCh3Beat = 'none';
  let strikeU = 0;
  let billYawRad = 0;
  let rewindFlash = 0;
  let topViewAlpha = 0;
  let slowMoBlend = 0;

  if (t >= 60 && t < 94) {
    const c3 = t - 60;
    const maxYaw = (40 * Math.PI) / 180;
    if (c3 < 0.8) {
      // Cocking from Ch 2's straight bill (0 rad) to -40° loaded posture
      ch3Beat = 'real_speed';
      strikeU = 0;
      billYawRad = sfLerp(0, -maxYaw, sfSmooth(0, 0.75, c3));
    } else if (c3 < 1.0) {
      // Beat A: 1.0x real-speed blink-fast slash (0.2 s)
      ch3Beat = 'real_speed';
      strikeU = sfClamp((c3 - 0.8) / 0.2, 0, 1);
      billYawRad = evaluateSailfishSlash(strikeU).billYawRad;
    } else if (c3 < 3.4) {
      // Beat A aftermath hold (2.4 s)
      ch3Beat = 'real_speed';
      strikeU = 1;
      billYawRad = evaluateSailfishSlash(1).billYawRad;
    } else if (c3 < 4.4) {
      // Beat B: Rewind scrub (1.0 s)
      ch3Beat = 'rewind';
      const rw = sfClamp((c3 - 3.4) / 1.0, 0, 1);
      strikeU = 1 - rw;
      billYawRad = evaluateSailfishSlash(strikeU).billYawRad;
      rewindFlash = Math.sin(rw * Math.PI);
      topViewAlpha = sfSmooth(3.4, 4.3, c3);
    } else if (c3 < 18.4) {
      // Beat C: 70x Slow-Mo Replay (14.0 s)
      ch3Beat = 'slow_mo';
      strikeU = sfClamp((c3 - 4.4) / 14.0, 0, 1);
      billYawRad = evaluateSailfishSlash(strikeU).billYawRad;
      topViewAlpha = 1;
      slowMoBlend = sfSmooth(4.4, 5.0, c3);
    } else if (c3 < 22.4) {
      // Beat D: Back to live settle (C0 return of bill to 0)
      ch3Beat = 'live_settle';
      strikeU = 1;
      billYawRad = sfLerp(maxYaw, 0, sfSmooth(18.4, 21.8, c3));
      topViewAlpha = 1 - sfSmooth(18.4, 21.4, c3);
      slowMoBlend = 1 - sfSmooth(18.4, 19.6, c3);
    } else {
      // Scale-drift beat (22.4..34 s)
      ch3Beat = 'live_settle';
      strikeU = 1;
      billYawRad = 0;
    }
  }

  // Ch 4 turn-taking cycle (94..118 s), hero's catch (118..126 s), myth badge (126..134 s)
  const stomachFill = sfSmooth(SAILFISH_HERO_CATCH_SEC, SAILFISH_HERO_CATCH_SEC + 5, t);
  let attacksCount = 0;
  let catchesCount = 0;
  let activeAttackerIndex = 0;
  let activeAttackerSide: 'L' | 'R' = 'L';
  let attackerBadgeAlpha = 0;
  if (t >= 94) {
    const c4 = t - 94;
    catchesCount = t >= SAILFISH_HERO_CATCH_SEC ? 1 : 0;
    if (c4 < 24) {
      // 4 turn-taking attacks over 24 s (6 s each); the hero's 4th attack (112..118 s) lands the 1 catch
      const slot = Math.min(3, Math.floor(c4 / 6));
      const local = c4 - slot * 6;
      activeAttackerIndex = SAILFISH_CH4_ATTACK_ORDER[slot]!;
      activeAttackerSide = SAILFISH_PACK_SIDES[activeAttackerIndex]!;
      attacksCount = Math.min(4, Math.floor((c4 + 4.5) / 6));
      attackerBadgeAlpha =
        local < 2.5
          ? sfSmooth(0.1, 0.45, local) * (1 - sfSmooth(2.0, 2.5, local))
          : 0;
    } else {
      attacksCount = 4;
      activeAttackerIndex = 0;
      activeAttackerSide = SAILFISH_PACK_SIDES[0]!;
      attackerBadgeAlpha = 0;
    }
  }

  const mythBadgeAlpha = sfSmooth(126.0, 127.0, t);

  const phaseLabel =
    chapter === 0
      ? sailRaise > 0.7
        ? 'Sails Raised • Ball Herded'
        : 'Pack Forms • Herd Up'
      : chapter === 1
        ? darkFlash > 0.4
          ? 'Dark Flash • Bill Inside'
          : 'Invisible Bill • 0 Flinch'
        : chapter === 2
          ? ch3Beat === 'real_speed'
            ? '1.0× Real Speed Slash'
            : ch3Beat === 'rewind'
              ? '↺ Rewinding Strike'
              : ch3Beat === 'slow_mo'
                ? '70× Slow-Mo • ~13 g Tip'
                : 'Drifting Silver Scales'
          : mythBadgeAlpha > 0.4
            ? '110 km/h Myth • ~30 km/h'
            : `Team Hunt • ${catchesCount}/${Math.max(1, attacksCount)} Catch`;

  return {
    chapter,
    depthM,
    heroX,
    heroY,
    heroPitchRad,
    heroZoom,
    sailRaise,
    darkFlash,
    billYawRad,
    ch3Beat,
    strikeU,
    rewindFlash,
    topViewAlpha,
    slowMoBlend,
    stomachFill,
    attacksCount,
    catchesCount,
    activeAttackerIndex,
    activeAttackerSide,
    attackerBadgeAlpha,
    mythBadgeAlpha,
    phaseLabel,
  };
}

export interface SailfishActorScreenCoords {
  L: number;
  heroX: number;
  heroY: number;
  sailX: number;
  sailY: number;
  billTipX: number;
  billTipY: number;
  teethX: number;
  teethY: number;
  heartX: number;
  heartY: number;
  gillsX: number;
  gillsY: number;
  stomachX: number;
  stomachY: number;
  ballX: number;
  ballY: number;
  ballR: number;
  packX: number;
  packY: number;
  stragglerX: number;
  stragglerY: number;
}

/** Pure Tier 4 Hunt Card rect for Episode 20, shared by rendering and `layoutXrayOrganPills` exclusions. */
export function sailfishHuntCardRect(
  w: number,
  h: number
): { x: number; y: number; w: number; h: number } {
  if (isLandscapePhone(w, h)) {
    const ch = 124;
    return { x: w - 114 - 12, y: landscapePhoneRightCardY(h, ch), w: 114, h: ch };
  }
  const mob = w < 700;
  const cw = mob ? 96 : 128;
  return {
    x: w - cw - (mob ? 12 : 16),
    y: mob ? 116 : 264,
    w: cw,
    h: mob ? 118 : 148,
  };
}

export interface SailfishTopViewLayout {
  x: number;
  y: number;
  w: number;
  h: number;
  /**
   * True only on short desktop windows with no free space beside or below the action: the inset then
   * takes the Hunt Card's column while visible, and the Hunt Card fades out (DESIGN.md §9).
   */
  replacesHuntCard: boolean;
}

const _sailfishTopViewCache = new Map<string, SailfishTopViewLayout>();

/**
 * Pure Ch 3 Top-View Inset layout for Episode 20, shared by rendering, `layoutXrayOrganPills`
 * exclusions, spotlight badges and tests. Never covers the sardine ball or the hero; never overlaps a
 * visible Hunt Card.
 */
export function sailfishTopViewLayout(w: number, h: number): SailfishTopViewLayout {
  const key = `${w}x${h}`;
  const cached = _sailfishTopViewCache.get(key);
  if (cached) return cached;

  const mob = w < 700;
  const card = sailfishHuntCardRect(w, h);
  let out: SailfishTopViewLayout;
  if (mob) {
    const th = 124;
    out = { x: 12, y: Math.max(116, h - 326 - th - 14), w: 190, h: th, replacesHuntCard: false };
  } else {
    // The inset only shows during Ch 3 Beats B–D, whose framing is fixed, so the hero + sardine-ball
    // bounds are a pure function of the viewport.
    const FULL_W = 340;
    const ASPECT = 210 / 340;
    const MIN_W = 150;
    const FLOOR_W = 110;
    const GAP = 12;
    const TOP_Y = 258;
    const STORY_RESERVE = 172;
    const frame = evaluateSailfishState(70);
    const layout = computeSailfishActorScreenCoords({ ...frame, billYawRad: 0 }, w, h);
    const k = layout.L / 166;
    const actionRight = layout.ballX + layout.ballR;
    const actionBottom = Math.max(layout.ballY + layout.ballR, layout.heroY + 16 * k);
    const maxBottom = h - STORY_RESERVE;
    const fitH = (maxBottom - TOP_Y) / ASPECT;

    // A: beside the action, left of the Hunt Card
    const besideRight = card.x - GAP;
    const besideW = Math.min(FULL_W, besideRight - (actionRight + GAP), fitH);
    // B: below the action and the Hunt Card, right-aligned
    const belowY = Math.max(actionBottom, card.y + card.h) + GAP;
    const belowW = Math.min(FULL_W, (maxBottom - belowY) / ASPECT, w - 32);

    if (besideW >= MIN_W && besideW >= belowW) {
      const tw = Math.floor(besideW);
      out = { x: besideRight - tw, y: TOP_Y, w: tw, h: Math.round(tw * ASPECT), replacesHuntCard: false };
    } else if (belowW >= MIN_W) {
      const tw = Math.floor(belowW);
      const th = Math.round(tw * ASPECT);
      out = { x: w - 16 - tw, y: Math.round(Math.min(belowY, maxBottom - th)), w: tw, h: th, replacesHuntCard: false };
    } else {
      // C: short window — take over the Hunt Card's column (card fades out while the inset is visible)
      const colRight = w - 16;
      const tw = Math.floor(Math.max(FLOOR_W, Math.min(FULL_W, colRight - (actionRight + GAP), fitH)));
      out = { x: colRight - tw, y: TOP_Y, w: tw, h: Math.round(tw * ASPECT), replacesHuntCard: true };
    }
  }
  if (_sailfishTopViewCache.size > 32) _sailfishTopViewCache.clear();
  _sailfishTopViewCache.set(key, out);
  return out;
}

/** Pure Ch 3 Top-View Inset rect for Episode 20 (see `sailfishTopViewLayout`). */
export function sailfishTopViewRect(
  w: number,
  h: number
): { x: number; y: number; w: number; h: number } {
  const { x, y, w: rw, h: rh } = sailfishTopViewLayout(w, h);
  return { x, y, w: rw, h: rh };
}

/**
 * Hunt Card opacity (0..1). It fades out only while the Top-View Inset has taken its column on a short
 * window, so the inset never sits on top of a visible card.
 */
export function sailfishHuntCardAlpha(topViewAlpha: number, w: number, h: number): number {
  return sailfishTopViewLayout(w, h).replacesHuntCard ? 1 - Math.max(0, Math.min(1, topViewAlpha)) : 1;
}

/**
 * Screen-space rects an episode draws on its own canvas (Tier 4 cards, insets) that generic overlays
 * such as chapter spotlight badges must avoid. Empty for episodes without such rects.
 */
export function getEpisodeCanvasExclusions(
  ep: EpisodeState | null,
  w: number,
  h: number
): { x: number; y: number; w: number; h: number }[] {
  if (!ep) return [];
  if (ep.kind === 'octopus_long_watch') return [octopusBroodCardRect(w, h)];
  if (ep.kind === 'larvacean_mucus_palace') return [larvaceanCardRect(w, h)];
  if (ep.kind === 'coral_spawning') return [coralSpawningCardRect(w, h)];
  if (ep.kind === 'dolphin_mud_ring') return [dolphinHuntCardRect(w, h)];
  if (ep.kind === 'mantis_shrimp_strike') {
    const boxW = 152;
    const boxH = 204;
    return [{ x: w - boxW - 14, y: Math.max(96, Math.min(h - 142 - boxH, h * 0.5 - boxH * 0.5)), w: boxW, h: boxH }];
  }
  if (ep.kind === 'humboldt_squid_double_life') {
    return [humboldtCardRect(w, h)];
  }
  if (ep.kind !== 'sailfish_invisible_sword') return [];
  const rects: { x: number; y: number; w: number; h: number }[] = [];
  if (sailfishHuntCardAlpha(ep.topViewAlpha, w, h) > 0.05) rects.push(sailfishHuntCardRect(w, h));
  if (ep.topViewAlpha > 0.05) rects.push(sailfishTopViewRect(w, h));
  return rects;
}

export function computeSailfishActorScreenCoords(
  ep: Pick<SailfishInvisibleSwordState, 'chapter' | 'heroX' | 'heroY' | 'heroPitchRad' | 'heroZoom' | 'sailRaise' | 'billYawRad'>,
  w: number,
  h: number
): SailfishActorScreenCoords {
  const safeW = Math.max(320, w);
  const safeH = Math.max(320, h);
  const mob = safeW < 700;
  const unit = Math.min(safeW, safeH);
  const baseL = Math.min(safeW * 0.28, mob ? 195 : 230);
  const L = baseL * ep.heroZoom;
  const k = L / 166;

  const heroX = safeW * (mob ? ep.heroX * 0.85 : ep.heroX);
  const heroY = safeH * (mob ? ep.heroY * 0.78 : ep.heroY);

  const cos = Math.cos(ep.heroPitchRad);
  const sin = Math.sin(ep.heroPitchRad);
  const pt = (u: number, v: number) => ({
    x: heroX + (u * cos - v * sin) * k,
    y: heroY + (u * sin + v * cos) * k,
  });

  const bl = 40 * Math.cos(ep.billYawRad);
  const by = 7 * Math.sin(ep.billYawRad);

  const sailPt = pt(10, -5 - 26 * (0.25 + 0.75 * ep.sailRaise));
  const billTipPt = pt(62 + bl, by);
  const teethPt = pt(62 + bl * 0.6, by * 0.6);
  const heartPt = pt(38, 4);
  const gillsPt = pt(45, 2);
  const stomachPt = pt(18, 3);

  const ballR = ep.chapter === 3 ? unit * 0.065 : ep.chapter === 0 ? unit * 0.095 : unit * 0.14;
  const ballX =
    ep.chapter === 0
      ? safeW * (mob ? 0.40 : 0.52)
      : ep.chapter === 3
        ? safeW * 0.50
        : billTipPt.x + ballR * 0.28;
  const ballY =
    ep.chapter === 0
      ? Math.max(58, safeH * 0.12) + unit * 0.20
      : ep.chapter === 3
        ? Math.max(58, safeH * 0.12) + unit * 0.22
        : billTipPt.y;

  const packX = ballX + ballR * 2.8;
  const packY = ballY - ballR * 0.2;
  const stragglerX = ballX + ballR * 2.4;
  const stragglerY = ballY + ballR * 1.4;

  return {
    L,
    heroX,
    heroY,
    sailX: sailPt.x,
    sailY: sailPt.y,
    billTipX: billTipPt.x,
    billTipY: billTipPt.y,
    teethX: teethPt.x,
    teethY: teethPt.y,
    heartX: heartPt.x,
    heartY: heartPt.y,
    gillsX: gillsPt.x,
    gillsY: gillsPt.y,
    stomachX: stomachPt.x,
    stomachY: stomachPt.y,
    ballX,
    ballY,
    ballR,
    packX,
    packY,
    stragglerX,
    stragglerY,
  };
}

export function createSailfishInvisibleSwordState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): SailfishInvisibleSwordState {
  const k = evaluateSailfishState(0);
  return {
    kind: 'sailfish_invisible_sword',
    elapsed: 0,
    duration: storyClockDuration('sailfish_invisible_sword', SAILFISH_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    depthM: k.depthM,
    pressureAtm: 1 + k.depthM / 10,
    localTempC: 26,
    heroX: k.heroX,
    heroY: k.heroY,
    heroPitchRad: k.heroPitchRad,
    heroZoom: k.heroZoom,
    sailRaise: k.sailRaise,
    darkFlash: k.darkFlash,
    billYawRad: k.billYawRad,
    ch3Beat: k.ch3Beat,
    strikeU: k.strikeU,
    rewindFlash: k.rewindFlash,
    topViewAlpha: k.topViewAlpha,
    slowMoBlend: k.slowMoBlend,
    stomachFill: k.stomachFill,
    attacksCount: k.attacksCount,
    catchesCount: k.catchesCount,
    activeAttackerIndex: k.activeAttackerIndex,
    activeAttackerSide: k.activeAttackerSide,
    attackerBadgeAlpha: k.attackerBadgeAlpha,
    mythBadgeAlpha: k.mythBadgeAlpha,
    heartPhase: 0,
    realSpeedSlashTriggered: false,
    rewindTriggered: false,
    slowMoSlashTriggered: false,
    heroCatchTriggered: false,
    phaseLabel: k.phaseLabel,
  };
}

export interface SailfishStepResult {
  chapterChanged: boolean;
  realSpeedSlashFired: boolean;
  rewindFired: boolean;
  slowMoSlashFired: boolean;
  heroCatchFired: boolean;
}

export function stepSailfishInvisibleSwordEpisode(
  ep: SailfishInvisibleSwordState,
  dt: number
): SailfishStepResult {
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const storyT = getEpisodeStoryTime(ep);
  const k = evaluateSailfishState(storyT);

  ep.chapter = k.chapter;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + k.depthM / 10;
  ep.heroX = k.heroX;
  ep.heroY = k.heroY;
  ep.heroPitchRad = k.heroPitchRad;
  ep.heroZoom = k.heroZoom;
  ep.sailRaise = k.sailRaise;
  ep.darkFlash = k.darkFlash;
  ep.billYawRad = k.billYawRad;
  ep.ch3Beat = k.ch3Beat;
  ep.strikeU = k.strikeU;
  ep.rewindFlash = k.rewindFlash;
  ep.topViewAlpha = k.topViewAlpha;
  ep.slowMoBlend = k.slowMoBlend;
  ep.stomachFill = k.stomachFill;
  ep.attacksCount = k.attacksCount;
  ep.catchesCount = k.catchesCount;
  ep.activeAttackerIndex = k.activeAttackerIndex;
  ep.activeAttackerSide = k.activeAttackerSide;
  ep.attackerBadgeAlpha = k.attackerBadgeAlpha;
  ep.mythBadgeAlpha = k.mythBadgeAlpha;
  ep.phaseLabel = k.phaseLabel;
  ep.heartPhase += Math.max(0, dt) * 1.2 * Math.PI * 2;
  ep.completed = ep.elapsed >= ep.duration;

  let realSpeedSlashFired = false;
  if (!ep.realSpeedSlashTriggered && storyT >= 60.8) {
    ep.realSpeedSlashTriggered = true;
    realSpeedSlashFired = true;
  }
  let rewindFired = false;
  if (!ep.rewindTriggered && storyT >= 63.4) {
    ep.rewindTriggered = true;
    rewindFired = true;
  }
  let slowMoSlashFired = false;
  if (!ep.slowMoSlashTriggered && storyT >= 69.0) {
    ep.slowMoSlashTriggered = true;
    slowMoSlashFired = true;
  }
  let heroCatchFired = false;
  if (!ep.heroCatchTriggered && storyT >= SAILFISH_HERO_CATCH_SEC) {
    ep.heroCatchTriggered = true;
    heroCatchFired = true;
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    realSpeedSlashFired,
    rewindFired,
    slowMoSlashFired,
    heroCatchFired,
  };
}

// ============================================================================
// Episode 21: Giant Pacific Octopus — "The Hunter Who Stopped Eating"
// ============================================================================

export const OCTOPUS_DURATION_SEC = 138;

export interface OctopusStateEval {
  chapter: 0 | 1 | 2 | 3;
  scene: OctopusScene;
  webSpread: number;
  crabCaught: number;
  stomachFill: number;
  eggStrings: number;
  denSealed: number;
  broodProgress: number;
  fade: number;
  thiefApproach: number;
  embryoEyes: number;
  siphonJet: number;
  opticGlow: number;
  hatch: number;
  heartRate: number;
  pounceBadgeAlpha: number;
  huntingStopsBadgeAlpha: number;
  thiefBadgeAlpha: number;
  hatchBadgeAlpha: number;
  phaseLabel: string;
}

/** Number of egg strings in the finished chandelier (back + front layers, DESIGN.md §11.6). */
export const OCTOPUS_EGG_STRING_COUNT = 14;

/** Story time (s) of the Ch 1 web pounce (crab captured, Tier 3 badge, SFX). */
export const OCTOPUS_POUNCE_SEC = 11.5;
/** Story time (s) at which the Ch 3 egg thief is pushed away (Tier 3 badge, SFX). */
export const OCTOPUS_THIEF_CHASED_SEC = 82.5;

/** Short Tier 3 badge envelope: fades in over 0.4 s, holds, fades out by `start + len` (len < 4 s). */
function ocBadge(t: number, start: number, len: number): number {
  return sfSmooth(start, start + 0.4, t) * (1 - sfSmooth(start + len - 0.5, start + len, t));
}

/**
 * Deterministic, C0-continuous storyboard evaluator for Episode 21 (Giant Pacific Octopus).
 * Chapter boundaries: [33, 65, 103], end 138 s (1:1 with DESIGN.md §10). Ch 1 → 2 (reef → den) and
 * Ch 3 → 4 (den → night water column) are scene cuts; every morph value below is continuous across all
 * seams, and the den geometry is identical at the Ch 2/3 seam.
 */
export function evaluateOctopusState(storyT: number): OctopusStateEval {
  const t = sfClamp(storyT, 0, OCTOPUS_DURATION_SEC);
  const chapter: 0 | 1 | 2 | 3 = t < 33 ? 0 : t < 65 ? 1 : t < 103 ? 2 : 3;
  const scene: OctopusScene = t < 33 ? 'reef' : t < 103 ? 'den' : 'release';

  // Ch 1: the web billows over the crab (C3 visual), then relaxes back to a walking pose before the cut.
  const webSpread =
    sfSmooth(8, OCTOPUS_POUNCE_SEC, t) * (1 - 0.75 * sfSmooth(17, 24, t)) * (1 - sfSmooth(29, 32.5, t));
  const crabCaught = sfSmooth(10.5, 15, t);
  // Stomach (C9): fills after the crab, drains through Ch 2 while she lays, empty from Ch 3 on.
  const stomachFill = sfSmooth(14, 26, t) * (1 - sfSmooth(38, 62, t));
  // Ch 2 chandelier (C7): strings appear one by one, then she closes the entrance with stones.
  const eggStrings = OCTOPUS_EGG_STRING_COUNT * sfSmooth(34, 52, t);
  const denSealed = sfSmooth(52, 60, t);
  // Ch 3 calendar ring (Q4: no month numbers) runs across the whole chapter and stays full after.
  const broodProgress = sfClamp((t - 65) / 37, 0, 1);
  // C12: thinner and paler over the brood; continuous across Ch 3 → 4.
  const fade = 0.08 * sfSmooth(33, 65, t) + 0.77 * broodProgress + 0.07 * sfSmooth(103, 120, t);
  // C11: one unnamed scavenger creeps in and is pushed away.
  const thiefApproach = sfSmooth(73, 80, t) * (1 - sfSmooth(OCTOPUS_THIEF_CHASED_SEC, 88, t));
  // C25: tiny eyes appear late in the brood and stay until the eggs hatch.
  const hatch = sfClamp((t - 103.5) / 30, 0, 1);
  const embryoEyes = sfSmooth(86, 92, t) * (1 - sfSmooth(104, 112, t));
  // C10 siphon jets over the eggs from Ch 2; in Ch 4 only a soft puff in the first seconds (C22 visual only).
  const siphonJet = sfSmooth(38, 44, t) * (1 - sfSmooth(105, 108, t));
  // C16 (hedged): optic glands steady in Ch 1–2, slow pulse from Ch 3.
  const opticGlow = sfSmooth(64, 68, t);
  // Visual-only heart slowdown from Ch 1 to Ch 3 (no number shown).
  const heartRate = 1 - 0.45 * sfSmooth(33, 100, t);

  const pounceBadgeAlpha = ocBadge(t, OCTOPUS_POUNCE_SEC - 0.3, 3.4);
  const huntingStopsBadgeAlpha = ocBadge(t, 56, 3.5);
  const thiefBadgeAlpha = ocBadge(t, OCTOPUS_THIEF_CHASED_SEC, 3.5);
  const hatchBadgeAlpha = ocBadge(t, 104, 3.5);

  const phaseLabel =
    chapter === 0
      ? t < 8
        ? 'Night Hunt • Reef'
        : t < 18
          ? 'Web Pounce • Crab'
          : 'Shell Drill • Midden'
      : chapter === 1
        ? eggStrings < OCTOPUS_EGG_STRING_COUNT - 0.5
          ? 'Laying Egg Strings'
          : 'Hunting Stops'
        : chapter === 2
          ? 'Months Pass • No Meals'
          : 'Hatching Night';

  return {
    chapter,
    scene,
    webSpread,
    crabCaught,
    stomachFill,
    eggStrings,
    denSealed,
    broodProgress,
    fade,
    thiefApproach,
    embryoEyes,
    siphonJet,
    opticGlow,
    hatch,
    heartRate,
    pounceBadgeAlpha,
    huntingStopsBadgeAlpha,
    thiefBadgeAlpha,
    hatchBadgeAlpha,
    phaseLabel,
  };
}

export interface OctopusRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Pure Tier 4 Brood Card rect for Episode 21, shared by rendering, `layoutXrayOrganPills` exclusions and
 * spotlight badges (no full-height `rightMargin` strip; canvas-callouts-spec.md §2 rule 2).
 */
export function octopusBroodCardRect(w: number, h: number): OctopusRect {
  if (isLandscapePhone(w, h)) {
    const cw = 114;
    const ch = 136;
    return { x: w - cw - 12, y: landscapePhoneRightCardY(h, ch), w: cw, h: ch };
  }
  const mob = w < 700;
  const cw = mob ? 104 : 136;
  return { x: w - cw - (mob ? 12 : 16), y: mob ? 116 : 264, w: cw, h: mob ? 132 : 150 };
}

/** Fallback HUD insets (canvas-callouts-spec.md §2) used by the pure layout so sim, hit tests and renderer agree. */
function octopusStageInsets(w: number): { top: number; bottom: number } {
  return { top: 104, bottom: w > 768 ? 190 : 380 };
}

export interface OctopusActorScreenCoords {
  /** Hero size unit (px): the mantle is ~1.1·s tall, arms reach ~2.3·s. */
  s: number;
  heroX: number;
  heroY: number;
  /** Mantle tilt (rad) for the current pose. */
  tilt: number;
  mantleX: number;
  mantleY: number;
  opticX: number;
  opticY: number;
  siphonX: number;
  siphonY: number;
  /** Ch 1 reef: crab and shell midden; seabed line. */
  crabX: number;
  crabY: number;
  middenX: number;
  middenY: number;
  floorY: number;
  /** Ch 2–3 den cutaway (ellipse) and the egg chandelier anchor. */
  denCx: number;
  denCy: number;
  denRx: number;
  denRy: number;
  eggsX: number;
  eggsY: number;
  /** Longest (front) egg string anchor for the Tier 2 callout. */
  frontStringX: number;
  frontStringY: number;
  /** Ch 3 egg thief. */
  thiefX: number;
  thiefY: number;
  /** Ch 4 night water column: surface line, den mouth, hatchling spiral centre, moon shaft. */
  surfaceY: number;
  denMouthX: number;
  denMouthY: number;
  spiralX: number;
  spiralY: number;
  moonX: number;
  moonY: number;
}

/** Ch 1 hunt pose tilt and the brooding pose tilt (radians, before the `state.time` sway). */
export const OCTOPUS_HUNT_TILT = -0.35;
export const OCTOPUS_BROOD_TILT = -0.12;

/**
 * Pure screen-space layout for Episode 21 (shared by the renderer, hit tests, spotlights and tests).
 * The den fits between the top chrome and the Story card and stays left of the Brood Card.
 */
export function computeOctopusActorScreenCoords(
  ep: Pick<OctopusLongWatchState, 'scene' | 'crabCaught' | 'thiefApproach' | 'hatch'>,
  w: number,
  h: number
): OctopusActorScreenCoords {
  const W = Math.max(320, w);
  const H = Math.max(320, h);
  const mob = W < 700;
  const ins = octopusStageInsets(W);
  const card = octopusBroodCardRect(W, H);
  const bandTop = ins.top;
  const bandBot = H - ins.bottom;
  const baseS = Math.max(34, Math.min(W * (mob ? 0.13 : 0.11), H * 0.13, 150));

  // Den cutaway geometry (Ch 2–3; Ch 4 reuses the den floor line)
  const left = 12;
  const right = card.x - 12;
  const rxWanted = Math.min(W * 0.34, 420);
  let denRx = rxWanted;
  let denCx = W * 0.5;
  if (right - left < 2 * rxWanted) {
    denRx = (right - left) / 2;
    denCx = (left + right) / 2;
  } else {
    denCx = Math.max(left + rxWanted, Math.min(right - rxWanted, denCx));
  }
  const denRy = Math.max(60, Math.min((bandBot - bandTop) / 2 - 10, denRx * (mob ? 1.15 : 0.72)));
  const denCy = (bandTop + bandBot) / 2;

  let s = baseS;
  let heroX: number;
  let heroY: number;
  let tilt: number;
  if (ep.scene === 'reef') {
    heroX = W * (mob ? 0.46 : 0.42);
    heroY = mob ? Math.min(H * 0.4, bandBot - s * 2.4) : Math.min(H * 0.44, bandBot - s * 2.35);
    tilt = OCTOPUS_HUNT_TILT;
  } else if (ep.scene === 'den') {
    s = Math.min(baseS * 1.05, denRy * 0.62);
    heroX = denCx;
    heroY = denCy + denRy * 0.55;
    tilt = OCTOPUS_BROOD_TILT;
  } else {
    s = baseS * 0.7;
    heroX = W * (mob ? 0.42 : 0.5);
    heroY = bandBot - 14 - s * 0.55;
    tilt = OCTOPUS_BROOD_TILT;
  }

  const local = (u: number, v: number) => {
    const c = Math.cos(tilt);
    const sn = Math.sin(tilt);
    return { x: heroX + (u * c - v * sn) * s, y: heroY + (u * sn + v * c) * s };
  };
  const mantle = local(0, -0.72);
  const optic = local(0.09, -0.24);
  const siphon = local(0.32, -0.27);

  // Ch 1 reef: crab starts beside her and is pulled under the web (C3); seabed sits just above the Story card.
  const floorY = bandBot - 4;
  const crabX = heroX + s * (0.4 + 0.9 * (1 - ep.crabCaught));
  const crabY = heroY + s * 1.05 + s * 0.15 * (1 - ep.crabCaught);
  const middenX = Math.min(card.x - 30, heroX + s * (mob ? 1.6 : 2.4));
  const middenY = floorY - 8;

  // Ch 2–3: chandelier anchor under the den ceiling; front string = middle of the front layer.
  const eggsX = denCx;
  const eggsY = denCy - denRy * 0.55;
  const frontStringX = denCx - denRx * 0.62 + 7 * ((denRx * 1.24) / 13);
  const ceil = denCy - denRy * Math.sqrt(Math.max(0, 1 - ((frontStringX - denCx) / denRx) ** 2));
  const frontStringY = ceil + 8 + denRy * 0.18;
  const thiefK = ep.thiefApproach;
  const thiefX = denCx - denRx * (1.05 - 0.5 * thiefK);
  const thiefY = denCy + denRy * 0.75;

  // Ch 4: night water column above the den
  const surfaceY = Math.max(70, H * 0.14);
  const denMouthX = heroX;
  const denMouthY = heroY - s * 0.6;
  const spiralX = heroX;
  const spiralY = denMouthY + (surfaceY + 30 - denMouthY) * (0.35 + 0.25 * ep.hatch);
  const moonX = W * 0.8;
  const moonY = surfaceY + (bandBot - surfaceY) * 0.3;

  return {
    s,
    heroX,
    heroY,
    tilt,
    mantleX: mantle.x,
    mantleY: mantle.y,
    opticX: optic.x,
    opticY: optic.y,
    siphonX: siphon.x,
    siphonY: siphon.y,
    crabX,
    crabY,
    middenX,
    middenY,
    floorY,
    denCx,
    denCy,
    denRx,
    denRy,
    eggsX,
    eggsY,
    frontStringX,
    frontStringY,
    thiefX,
    thiefY,
    surfaceY,
    denMouthX,
    denMouthY,
    spiralX,
    spiralY,
    moonX,
    moonY,
  };
}

export function createOctopusLongWatchState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): OctopusLongWatchState {
  const k = evaluateOctopusState(0);
  return {
    kind: 'octopus_long_watch',
    elapsed: 0,
    duration: storyClockDuration('octopus_long_watch', OCTOPUS_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    depthM: OCTOPUS_CAMERA_DEPTH_M,
    pressureAtm: 1 + OCTOPUS_CAMERA_DEPTH_M / 10,
    localTempC: 10,
    scene: k.scene,
    webSpread: k.webSpread,
    crabCaught: k.crabCaught,
    stomachFill: k.stomachFill,
    eggStrings: k.eggStrings,
    denSealed: k.denSealed,
    broodProgress: k.broodProgress,
    fade: k.fade,
    thiefApproach: k.thiefApproach,
    embryoEyes: k.embryoEyes,
    siphonJet: k.siphonJet,
    opticGlow: k.opticGlow,
    hatch: k.hatch,
    heartRate: k.heartRate,
    heartPhase: 0,
    pounceBadgeAlpha: k.pounceBadgeAlpha,
    huntingStopsBadgeAlpha: k.huntingStopsBadgeAlpha,
    thiefBadgeAlpha: k.thiefBadgeAlpha,
    hatchBadgeAlpha: k.hatchBadgeAlpha,
    pounceTriggered: false,
    thiefTriggered: false,
    phaseLabel: k.phaseLabel,
  };
}

/**
 * Internal camera depth (m) for the sim only (placing the stage, zone colour). Never printed: the HUD
 * shows `Shallow den` instead (C24 Weakened: no sourced den depth; DESIGN.md Decision Log 2026-12-04).
 */
export const OCTOPUS_CAMERA_DEPTH_M = 12;

/** Mission HUD depth text for Episode 21 (C24; DESIGN.md §9). */
export const OCTOPUS_HUD_DEPTH_TEXT = 'Shallow den';

export interface OctopusStepResult {
  chapterChanged: boolean;
  pounceFired: boolean;
  thiefChasedFired: boolean;
}

export function stepOctopusLongWatchEpisode(ep: OctopusLongWatchState, dt: number): OctopusStepResult {
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const storyT = getEpisodeStoryTime(ep);
  const k = evaluateOctopusState(storyT);

  ep.chapter = k.chapter;
  ep.scene = k.scene;
  ep.webSpread = k.webSpread;
  ep.crabCaught = k.crabCaught;
  ep.stomachFill = k.stomachFill;
  ep.eggStrings = k.eggStrings;
  ep.denSealed = k.denSealed;
  ep.broodProgress = k.broodProgress;
  ep.fade = k.fade;
  ep.thiefApproach = k.thiefApproach;
  ep.embryoEyes = k.embryoEyes;
  ep.siphonJet = k.siphonJet;
  ep.opticGlow = k.opticGlow;
  ep.hatch = k.hatch;
  ep.heartRate = k.heartRate;
  ep.pounceBadgeAlpha = k.pounceBadgeAlpha;
  ep.huntingStopsBadgeAlpha = k.huntingStopsBadgeAlpha;
  ep.thiefBadgeAlpha = k.thiefBadgeAlpha;
  ep.hatchBadgeAlpha = k.hatchBadgeAlpha;
  ep.phaseLabel = k.phaseLabel;
  ep.heartPhase += Math.max(0, dt) * 0.9 * k.heartRate * Math.PI * 2;
  ep.completed = ep.elapsed >= ep.duration;

  let pounceFired = false;
  if (!ep.pounceTriggered && storyT >= OCTOPUS_POUNCE_SEC) {
    ep.pounceTriggered = true;
    pounceFired = true;
  }
  let thiefChasedFired = false;
  if (!ep.thiefTriggered && storyT >= OCTOPUS_THIEF_CHASED_SEC) {
    ep.thiefTriggered = true;
    thiefChasedFired = true;
  }
  return { chapterChanged: ep.chapter !== prevChapter, pounceFired, thiefChasedFired };
}

// Episode 22: Humboldt Squid — "The Red Devil's Double Life"
// ============================================================================

export const HUMBOLDT_DURATION_SEC = 133;

export interface TentacleStrikeEval {
  /** 0..1 tentacle extension from resting head to target lanternfish. */
  tentacleExt: number;
  /** 0..1 club sucker-ring grip engagement. */
  clubGrip: number;
  /** 0..1 pull-back of prey toward the beak (0 = at target, 1 = at beak). */
  preyPull: number;
  /** True once prey is caught by the clubs. */
  preyCaught: boolean;
  /** 0..1 beak opening for the hand-off. */
  beakGape: number;
}

/**
 * Pure parametric evaluator for Chapter 3's tentacle strike (shared by Beat A
 * real-speed snap and Beat C slow-mo replay, per high-speed-replay-spec.md).
 */
export function evaluateTentacleStrike(strikeU: number): TentacleStrikeEval {
  const u = Math.max(0, Math.min(1, strikeU));
  // 0.00..0.32: rapid tentacle shoot-out
  // 0.32..0.48: club grip & suckerin lock
  // 0.48..0.88: arms pull lanternfish to the beak
  // 0.72..1.00: beak opens for hand-off
  const tentacleExt =
    u < 0.32
      ? 1 - Math.pow(1 - u / 0.32, 3)
      : u < 0.48
        ? 1
        : Math.max(0.15, 1 - ((u - 0.48) / 0.52) * 0.85);
  const clubGrip = u < 0.28 ? 0 : u < 0.44 ? (u - 0.28) / 0.16 : 1;
  const preyCaught = u >= 0.36;
  const preyPull = u < 0.48 ? 0 : Math.min(1, (u - 0.48) / 0.42);
  const beakGape =
    u < 0.68
      ? 0
      : u < 0.86
        ? Math.sin(((u - 0.68) / 0.18) * Math.PI * 0.5)
        : Math.max(0, 1 - (u - 0.86) / 0.14);
  return { tentacleExt, clubGrip, preyPull, preyCaught, beakGape };
}

/** Pure Tier 4 Squid Card rect for Episode 22, shared by rendering and `layoutXrayOrganPills` exclusions. */
export function humboldtCardRect(
  w: number,
  h: number
): { x: number; y: number; w: number; h: number } {
  if (isLandscapePhone(w, h)) {
    const ch = 128;
    return { x: w - 120 - 12, y: landscapePhoneRightCardY(h, ch), w: 120, h: ch };
  }
  const mob = w < 700;
  if (mob) {
    return {
      x: 12,
      y: 106,
      w: 96,
      h: 122,
    };
  }
  const cw = 128;
  return {
    x: w - cw - 16,
    y: 264,
    w: cw,
    h: 144,
  };
}

interface HumboldtEval {
  chapter: 0 | 1 | 2 | 3;
  depthM: number;
  localTempC: number;
  oxygenLevel: number;
  oxygenLabel: 'Very low' | 'Low' | 'Rising' | 'High';
  heroX: number;
  heroY: number;
  heroPitchRad: number;
  heroZoom: number;
  mantlePulse: number;
  beakGape: number;
  ch3Beat: HumboldtCh3Beat;
  strikeU: number;
  rewindFlash: number;
  slowMoBlend: number;
  catchesCount: number;
  stomachFill: number;
  whaleApproach: number;
  waterPushAlpha: number;
  inkAlpha: number;
  inkX: number;
  inkY: number;
  escapeJetAlpha: number;
  missedBadgeAlpha: number;
  phaseLabel: string;
}

function hbSmooth(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function evaluateHumboldtState(storyT: number): HumboldtEval {
  const t = Math.max(0, Math.min(96, storyT));
  const chapter: 0 | 1 | 2 | 3 = t < 24 ? 0 : t < 48 ? 1 : t < 72 ? 2 : 3;

  let depthM = 300;
  let localTempC = 10.0;
  let oxygenLevel = 0.12;
  let oxygenLabel: 'Very low' | 'Low' | 'Rising' | 'High' = 'Very low';
  let heroX = 0.42;
  let heroY = 0.50;
  let heroPitchRad = 0;
  let heroZoom = 1.0;
  let mantlePulse = 0.14;
  let beakGape = 0;
  let ch3Beat: HumboldtCh3Beat = 'none';
  let strikeU = 0;
  let rewindFlash = 0;
  let slowMoBlend = 0;
  let catchesCount = 0;
  let stomachFill = 0;
  let whaleApproach = 0;
  let waterPushAlpha = 0;
  let inkAlpha = 0;
  const inkX = 0.50;
  const inkY = 0.48;
  let escapeJetAlpha = 0;
  let missedBadgeAlpha = 0;
  let phaseLabel = 'Ch 1/4 · Low-O₂ Refuge (~300 m)';

  if (chapter === 0) {
    const u = t / 24;
    depthM = 300 - 5 * hbSmooth(u);
    localTempC = 10.0;
    oxygenLevel = 0.12;
    oxygenLabel = 'Very low';
    heroX = 0.42;
    heroY = 0.50;
    heroPitchRad = 0;
    heroZoom = 1.0;
    mantlePulse = 0.14 + 0.04 * Math.sin(u * Math.PI * 2);
  } else if (chapter === 1) {
    const u = (t - 24) / 24;
    const s = hbSmooth(u);
    const climbEnv = Math.sin(u * Math.PI);
    // 8 Suck -> Squirt -> Surge jet cycles over the ascent
    const cyc = (u * 8) % 1;
    const pulseWave =
      cyc < 0.42
        ? -0.38 * Math.sin((cyc / 0.42) * Math.PI * 0.5) // Suck: mantle expands wide
        : cyc < 0.70
          ? -0.38 + 1.38 * hbSmooth((cyc - 0.42) / 0.28) // Squirt: rapid squeeze
          : 1.0 - hbSmooth((cyc - 0.70) / 0.30); // Coast: relax
    depthM = 295 - 270 * s;
    localTempC = 10.0 + 14.0 * s;
    oxygenLevel = 0.12 + 0.83 * s;
    oxygenLabel = s < 0.72 ? 'Rising' : 'High';
    heroX = 0.42 + 0.14 * s;
    mantlePulse = 0.14 + (pulseWave - 0.14) * climbEnv;
    // Steep vertical climb (mantle-tip up ~76°), easing smoothly from/to 0 at both seams (C0)
    heroPitchRad = -1.32 * climbEnv;
    heroY = 0.50 - 0.02 * s - 0.045 * Math.max(0, pulseWave) * climbEnv;
    heroZoom = 1.0 + 0.12 * s;
    phaseLabel = 'Ch 2/4 · Dusk Jet Ascent';
  } else if (chapter === 2) {
    const c = t - 48; // 0..24
    const approach = hbSmooth(Math.min(1, c / 5));
    const exit = c > 21 ? hbSmooth((c - 21) / 3) : 0;
    depthM = 25 - 5 * approach;
    localTempC = 24.0;
    oxygenLevel = 0.95;
    oxygenLabel = 'High';
    heroX = 0.56 + 0.04 * approach - 0.10 * exit;
    heroY = 0.48 - 0.02 * approach - 0.02 * exit;
    heroPitchRad = 0;
    heroZoom = 1.12 - 0.12 * exit;
    mantlePulse = 0.18;
    phaseLabel = 'Ch 3/4 · Flash & Strike';

    if (c < 6) {
      ch3Beat = 'none';
      strikeU = 0;
    } else if (c < 10) {
      ch3Beat = 'real_speed';
      strikeU = Math.max(0, Math.min(1, (c - 7.0) / 0.18));
    } else if (c < 11.5) {
      ch3Beat = 'rewind';
      const rw = (c - 10) / 1.5;
      strikeU = 1 - hbSmooth(rw);
      rewindFlash = Math.sin(rw * Math.PI);
    } else if (c < 20) {
      ch3Beat = 'slow_mo';
      strikeU = Math.max(0, Math.min(1, (c - 12.0) / 6.5));
      const fadeIn = hbSmooth((c - 11.5) / 0.6);
      const fadeOut = hbSmooth((20 - c) / 0.6);
      slowMoBlend = Math.min(fadeIn, fadeOut);
    } else {
      ch3Beat = 'live_settle';
      strikeU = 1;
      catchesCount = c >= 20.4 ? 1 : 0;
      stomachFill = hbSmooth((c - 20.4) / 2.2);
    }
    beakGape = evaluateTentacleStrike(strikeU).beakGape;
  } else {
    const c = t - 72; // 0..24
    const sink = hbSmooth(Math.min(1, c / 7));
    depthM = 20 + 280 * sink;
    localTempC = 24.0 - 14.0 * sink;
    oxygenLevel = 0.95 - 0.83 * sink;
    oxygenLabel = sink < 0.45 ? 'Low' : 'Very low';
    catchesCount = 1;
    stomachFill = 1;
    heroZoom = 1.0;

    // 0..7 sink; 7..12 whale closes; 12..13.5 water push; 13.5 ink; 14..15 jet+turn; 15.5..18 jaw miss; 17..24 fade
    const pitchDown = hbSmooth(Math.min(1, c / 4)) * (1 - (c > 13.5 ? hbSmooth(Math.min(1, (c - 13.5) / 1.2)) : 0));
    const turnAway = c > 13.8 ? hbSmooth(Math.min(1, (c - 13.8) / 1.0)) : 0;
    heroPitchRad = 0.95 * pitchDown - 0.45 * turnAway;

    const jetSlide = c > 14.0 ? hbSmooth(Math.min(1, (c - 14.0) / 1.8)) : 0;
    heroX = 0.50 - 0.26 * jetSlide;
    heroY = 0.44 + 0.04 * sink - 0.14 * jetSlide;
    mantlePulse = c >= 14.0 && c <= 15.6 ? 1.0 : 0.16;

    whaleApproach = c < 7 ? 0 : hbSmooth(Math.min(1, (c - 7) / 9));
    waterPushAlpha =
      c >= 12.0 && c <= 14.0 ? Math.sin(((c - 12.0) / 2.0) * Math.PI) : 0;
    inkAlpha =
      c < 13.5
        ? 0
        : c < 15.0
          ? hbSmooth((c - 13.5) / 0.5)
          : Math.max(0, 1 - (c - 15.0) / 5.5);
    escapeJetAlpha =
      c >= 14.0 && c <= 15.5 ? Math.sin(((c - 14.0) / 1.5) * Math.PI) : 0;
    missedBadgeAlpha =
      c >= 15.5 && c <= 18.5 ? Math.sin(((c - 15.5) / 3.0) * Math.PI) : 0;
    phaseLabel = 'Ch 4/4 · Dawn Dive — Escape';
  }

  return {
    chapter,
    depthM,
    localTempC,
    oxygenLevel,
    oxygenLabel,
    heroX,
    heroY,
    heroPitchRad,
    heroZoom,
    mantlePulse,
    beakGape,
    ch3Beat,
    strikeU,
    rewindFlash,
    slowMoBlend,
    catchesCount,
    stomachFill,
    whaleApproach,
    waterPushAlpha,
    inkAlpha,
    inkX,
    inkY,
    escapeJetAlpha,
    missedBadgeAlpha,
    phaseLabel,
  };
}

export interface HumboldtActorScreenCoords {
  L: number;
  heroX: number;
  heroY: number;
  mantleX: number;
  mantleY: number;
  funnelX: number;
  funnelY: number;
  beakX: number;
  beakY: number;
  heartX: number;
  heartY: number;
  gillsX: number;
  gillsY: number;
  nerveX: number;
  nerveY: number;
  photophoreX: number;
  photophoreY: number;
  neighbourX: number;
  neighbourY: number;
  lanternfishX: number;
  lanternfishY: number;
  whaleX: number;
  whaleY: number;
  whaleJawX: number;
  whaleJawY: number;
  inkX: number;
  inkY: number;
}

export function computeHumboldtActorScreenCoords(
  ep: Pick<
    HumboldtSquidState,
    'chapter' | 'heroX' | 'heroY' | 'heroPitchRad' | 'heroZoom' | 'strikeU' | 'whaleApproach' | 'inkX' | 'inkY'
  >,
  w: number,
  h: number
): HumboldtActorScreenCoords {
  const safeW = Math.max(320, w);
  const safeH = Math.max(320, h);
  const mob = safeW < 700;
  const baseL = Math.min(safeW * 0.24, mob ? 175 : 225);
  const L = baseL * ep.heroZoom;
  const k = L / 180;

  const heroX = safeW * ep.heroX;
  const heroY = safeH * (mob ? ep.heroY * 0.80 : ep.heroY);
  const cos = Math.cos(ep.heroPitchRad);
  const sin = Math.sin(ep.heroPitchRad);
  // Squid faces left (arms on -u, mantle/fins on +u)
  const pt = (u: number, v: number) => ({
    x: heroX + (u * cos - v * sin) * k,
    y: heroY + (u * sin + v * cos) * k,
  });

  const mantlePt = pt(24, 0);
  const funnelPt = pt(-8, 16);
  const beakPt = pt(-34, 0);
  const heartPt = pt(16, 2);
  const gillsPt = pt(8, -6);
  const nervePt = pt(26, -7);
  const photophorePt = pt(38, 4);

  const neighbourX = mob ? safeW * 0.72 : safeW * 0.74;
  const neighbourY = mob ? safeH * 0.30 : safeH * 0.42;

  const strike = evaluateTentacleStrike(ep.strikeU);
  const baseFishX = heroX - L * 0.62;
  const baseFishY = heroY;
  const lanternfishX =
    ep.chapter === 2
      ? baseFishX + (beakPt.x - baseFishX) * strike.preyPull
      : ep.chapter === 1
        ? safeW * 0.30
        : safeW * 0.70;
  const lanternfishY =
    ep.chapter === 2
      ? baseFishY + (beakPt.y - baseFishY) * strike.preyPull
      : ep.chapter === 1
        ? safeH * 0.38
        : safeH * 0.56;

  const whaleX = safeW * (0.94 - 0.34 * ep.whaleApproach);
  const whaleY = safeH * (mob ? 0.40 : 0.50);
  const whaleJawX = whaleX - (mob ? 62 : 95);
  const whaleJawY = whaleY + 6;

  return {
    L,
    heroX,
    heroY,
    mantleX: mantlePt.x,
    mantleY: mantlePt.y,
    funnelX: funnelPt.x,
    funnelY: funnelPt.y,
    beakX: beakPt.x,
    beakY: beakPt.y,
    heartX: heartPt.x,
    heartY: heartPt.y,
    gillsX: gillsPt.x,
    gillsY: gillsPt.y,
    nerveX: nervePt.x,
    nerveY: nervePt.y,
    photophoreX: photophorePt.x,
    photophoreY: photophorePt.y,
    neighbourX,
    neighbourY,
    lanternfishX,
    lanternfishY,
    whaleX,
    whaleY,
    whaleJawX,
    whaleJawY,
    inkX: safeW * ep.inkX,
    inkY: safeH * (mob ? ep.inkY * 0.80 : ep.inkY),
  };
}

export function createHumboldtSquidState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): HumboldtSquidState {
  const k = evaluateHumboldtState(0);
  return {
    kind: 'humboldt_squid_double_life',
    elapsed: 0,
    duration: storyClockDuration('humboldt_squid_double_life', HUMBOLDT_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    depthM: k.depthM,
    pressureAtm: 1 + k.depthM / 10,
    localTempC: k.localTempC,
    oxygenLevel: k.oxygenLevel,
    oxygenLabel: k.oxygenLabel,
    heroX: k.heroX,
    heroY: k.heroY,
    heroPitchRad: k.heroPitchRad,
    heroZoom: k.heroZoom,
    mantlePulse: k.mantlePulse,
    beakGape: k.beakGape,
    ch3Beat: k.ch3Beat,
    strikeU: k.strikeU,
    rewindFlash: k.rewindFlash,
    slowMoBlend: k.slowMoBlend,
    catchesCount: k.catchesCount,
    stomachFill: k.stomachFill,
    whaleApproach: k.whaleApproach,
    waterPushAlpha: k.waterPushAlpha,
    inkAlpha: k.inkAlpha,
    inkX: k.inkX,
    inkY: k.inkY,
    escapeJetAlpha: k.escapeJetAlpha,
    missedBadgeAlpha: k.missedBadgeAlpha,
    heartPhase: 0,
    realSnapTriggered: false,
    rewindTriggered: false,
    slowMoGripTriggered: false,
    inkPuffTriggered: false,
    escapeJetTriggered: false,
    whaleJawMissTriggered: false,
    phaseLabel: k.phaseLabel,
  };
}

export interface HumboldtStepResult {
  chapterChanged: boolean;
  realSnapFired: boolean;
  rewindFired: boolean;
  slowMoGripFired: boolean;
  inkPuffFired: boolean;
  escapeJetFired: boolean;
  whaleJawMissFired: boolean;
}

export function stepHumboldtSquidEpisode(
  ep: HumboldtSquidState,
  dt: number
): HumboldtStepResult {
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const storyT = getEpisodeStoryTime(ep);
  const k = evaluateHumboldtState(storyT);

  ep.chapter = k.chapter;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + k.depthM / 10;
  ep.localTempC = k.localTempC;
  ep.oxygenLevel = k.oxygenLevel;
  ep.oxygenLabel = k.oxygenLabel;
  ep.heroX = k.heroX;
  ep.heroY = k.heroY;
  ep.heroPitchRad = k.heroPitchRad;
  ep.heroZoom = k.heroZoom;
  ep.mantlePulse = k.mantlePulse;
  ep.beakGape = k.beakGape;
  ep.ch3Beat = k.ch3Beat;
  ep.strikeU = k.strikeU;
  ep.rewindFlash = k.rewindFlash;
  ep.slowMoBlend = k.slowMoBlend;
  ep.catchesCount = k.catchesCount;
  ep.stomachFill = k.stomachFill;
  ep.whaleApproach = k.whaleApproach;
  ep.waterPushAlpha = k.waterPushAlpha;
  ep.inkAlpha = k.inkAlpha;
  ep.inkX = k.inkX;
  ep.inkY = k.inkY;
  ep.escapeJetAlpha = k.escapeJetAlpha;
  ep.missedBadgeAlpha = k.missedBadgeAlpha;
  ep.phaseLabel = k.phaseLabel;
  ep.heartPhase += Math.max(0, dt) * (0.45 + 0.75 * ep.oxygenLevel) * Math.PI * 2;
  ep.completed = ep.elapsed >= ep.duration;

  let realSnapFired = false;
  if (!ep.realSnapTriggered && storyT >= 55.0) {
    ep.realSnapTriggered = true;
    realSnapFired = true;
  }
  let rewindFired = false;
  if (!ep.rewindTriggered && storyT >= 58.0) {
    ep.rewindTriggered = true;
    rewindFired = true;
  }
  let slowMoGripFired = false;
  if (!ep.slowMoGripTriggered && storyT >= 60.0) {
    ep.slowMoGripTriggered = true;
    slowMoGripFired = true;
  }
  let inkPuffFired = false;
  if (!ep.inkPuffTriggered && storyT >= 85.5) {
    ep.inkPuffTriggered = true;
    inkPuffFired = true;
  }
  let escapeJetFired = false;
  if (!ep.escapeJetTriggered && storyT >= 86.0) {
    ep.escapeJetTriggered = true;
    escapeJetFired = true;
  }
  let whaleJawMissFired = false;
  if (!ep.whaleJawMissTriggered && storyT >= 87.5) {
    ep.whaleJawMissTriggered = true;
    whaleJawMissFired = true;
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    realSnapFired,
    rewindFired,
    slowMoGripFired,
    inkPuffFired,
    escapeJetFired,
    whaleJawMissFired,
  };
}

/**
 * Pure single-source-of-truth world coordinate resolver for all 60 Rare Ocean Episode
 * spotlight features across Brinicle, Hydrothermal, Whale Fall, DVM, and Bubble-Net.
 * Shared by `simEngine` viewport checks, `OceanRenderer`, and unit tests.
 */
export function resolveEpisodeFeatureWorldPos(
  state: SimulationState,
  episode: RareEpisodeId,
  featureKey: EpisodeSpotlightFeatureKey,
  viewportWidth = 1280,
  viewportHeight = 800
): { x: number; depth: number; visible: boolean; creature?: CreatureInstance } {
  const ep = state.episode;
  if (!ep || ep.kind !== episode) {
    return { x: 0, depth: 0, visible: false };
  }

  const findNearest = (kinds: readonly string[]): { x: number; depth: number; creature: CreatureInstance } | null => {
    let best: { x: number; depth: number; creature: CreatureInstance } | null = null;
    let bestDist = Infinity;
    for (const c of state.creatures) {
      if (!kinds.includes(c.data.kind)) continue;
      const dist = Math.abs(c.x - ep.anchorX);
      if (dist < bestDist) {
        bestDist = dist;
        best = { x: c.x, depth: c.depth, creature: c };
      }
    }
    return best;
  };

  if (ep.kind === 'brinicle') {
    switch (featureKey) {
      case 'brinicle_sea_ice_rejection':
        return { x: ep.anchorX, depth: ep.ceilingDepth + 2, visible: true };
      case 'brinicle_supercooled_brine':
      case 'brinicle_density_plunge':
      case 'brinicle_crystal_tip':
        return { x: ep.anchorX, depth: ep.tipDepth, visible: true };
      case 'brinicle_ice_chimney':
      case 'brinicle_freezing_physics':
        return {
          x: ep.anchorX,
          depth: ep.ceilingDepth + (ep.tipDepth - ep.ceilingDepth) * 0.52,
          visible: true,
        };
      case 'brinicle_seabed_touchdown':
        return { x: ep.anchorX, depth: ep.shelfDepth - 3, visible: true };
      case 'brinicle_frost_web':
        return {
          x: ep.anchorX + Math.min(Math.max(40, ep.webRadiusPx * 0.65), 125),
          depth: ep.shelfDepth - 2,
          visible: true,
        };
      case 'brinicle_benthic_encase':
      case 'brinicle_haline_halo': {
        const benthic = findNearest(['sea_star', 'sea_urchin']);
        return benthic
          ? { x: benthic.x, depth: benthic.depth, visible: true, creature: benthic.creature }
          : { x: ep.anchorX - 88, depth: ep.shelfDepth - 2, visible: true };
      }
      case 'brinicle_icefish_dodge':
      case 'brinicle_icefish_escape': {
        const fish = findNearest(['icefish']);
        return fish
          ? { x: fish.x, depth: fish.depth, visible: true, creature: fish.creature }
          : { x: ep.anchorX + 120, depth: ep.shelfDepth - 14, visible: true };
      }
    }
  }

  if (ep.kind === 'hydrothermal') {
    const primary = ep.chimneys.find((c) => c.isPrimary) ?? ep.chimneys[0];
    const secondary = ep.chimneys.find((c) => !c.isPrimary) ?? primary;
    const primaryDx = primary?.dx ?? 0;
    const primaryHeightM = (primary?.heightPx ?? 148) / Math.max(1, state.pxPerMeter);
    const plumeHeightM = ep.plumeHeightPx / Math.max(1, state.pxPerMeter);
    switch (featureKey) {
      case 'vent_rift_crack':
        return { x: ep.anchorX + (secondary?.dx ?? -95), depth: ep.seafloorDepth - 4, visible: true };
      case 'vent_sulfide_chimney':
      case 'vent_pressure_wall':
        return {
          x: ep.anchorX + primaryDx,
          depth: ep.seafloorDepth - primaryHeightM * 0.45,
          visible: true,
        };
      case 'vent_supercritical_plume':
      case 'vent_thermal_gradient':
        return {
          x: ep.anchorX + primaryDx,
          depth: ep.seafloorDepth - primaryHeightM,
          visible: true,
        };
      case 'vent_black_smoke':
        return {
          x: ep.anchorX + primaryDx,
          depth: ep.seafloorDepth - primaryHeightM - plumeHeightM * 0.48,
          visible: true,
        };
      case 'vent_yeti_farming':
      case 'vent_goldilocks_zone': {
        const crab = findNearest(['yeti_crab']);
        return crab
          ? { x: crab.x, depth: crab.depth, visible: true, creature: crab.creature }
          : { x: ep.anchorX - 75, depth: ep.seafloorDepth - 4, visible: true };
      }
      case 'vent_bacteria_snow':
        return { x: ep.anchorX + 42, depth: ep.seafloorDepth - 15, visible: true };
      case 'vent_chemosynthesis':
      case 'vent_europa_blueprint': {
        const worm = findNearest(['giant_tube_worm']);
        return worm
          ? { x: worm.x, depth: worm.depth, visible: true, creature: worm.creature }
          : { x: ep.anchorX + 85, depth: ep.seafloorDepth - 8, visible: true };
      }
      case 'vent_ghost_octopus': {
        const octo = findNearest(['octopus', 'shrimp']);
        return octo
          ? { x: octo.x, depth: octo.depth, visible: true, creature: octo.creature }
          : { x: ep.anchorX + 135, depth: ep.seafloorDepth - 12, visible: true };
      }
    }
  }

  if (ep.kind === 'whalefall') {
    switch (featureKey) {
      case 'whalefall_pod_vigil':
      case 'whalefall_abyssal_sink':
        return { x: ep.anchorX, depth: ep.carcassDepth, visible: true };
      case 'whalefall_final_breath':
        return { x: ep.anchorX + 75, depth: Math.max(2, ep.carcassDepth - 3), visible: true };
      case 'whalefall_scent_plume':
        return { x: ep.anchorX + 125, depth: ep.seafloorDepth - 18, visible: true };
      case 'whalefall_scavengers': {
        const scav = findNearest(['shark', 'hagfish']);
        return scav
          ? { x: scav.x, depth: scav.depth, visible: true, creature: scav.creature }
          : { x: ep.anchorX - 65, depth: ep.seafloorDepth - 12, visible: true };
      }
      case 'whalefall_giant_isopods': {
        const iso = findNearest(['isopod', 'rattail']);
        return iso
          ? { x: iso.x, depth: iso.depth, visible: true, creature: iso.creature }
          : { x: ep.anchorX + 60, depth: ep.seafloorDepth - 5, visible: true };
      }
      case 'whalefall_ivory_skeleton':
      case 'whalefall_stepping_stone':
        return { x: ep.anchorX - 24, depth: ep.seafloorDepth - 6, visible: true };
      case 'whalefall_osedax':
      case 'whalefall_lipid_harvest':
        return { x: ep.anchorX + 14, depth: ep.seafloorDepth - 7, visible: true };
      case 'whalefall_sulfide_mats':
      case 'whalefall_reef':
        return { x: ep.anchorX + 42, depth: ep.seafloorDepth - 8, visible: true };
    }
  }

  if (ep.kind === 'dvm') {
    switch (featureKey) {
      case 'dvm_polar_dusk':
      case 'dvm_sleeping_predators':
      case 'dvm_dawn_alarm':
        return { x: ep.anchorX - 90, depth: Math.max(8, ep.isolumeDepthM - 34), visible: true };
      case 'dvm_isolume_elevator':
      case 'dvm_largest_migration':
      case 'dvm_predawn_retreat':
      case 'dvm_carbon_pump':
        return { x: ep.anchorX, depth: ep.isolumeDepthM, visible: true };
      case 'dvm_krill_vanguard': {
        const krill = findNearest(['krill']);
        return krill
          ? { x: krill.x, depth: krill.depth, visible: true, creature: krill.creature }
          : { x: ep.anchorX + 68, depth: Math.max(12, ep.isolumeDepthM - 20), visible: true };
      }
      case 'dvm_counter_illum':
      case 'dvm_swim_bladders': {
        const lant = findNearest(['lanternfish']);
        return lant
          ? { x: lant.x, depth: lant.depth, visible: true, creature: lant.creature }
          : { x: ep.anchorX - 42, depth: ep.isolumeDepthM + 4, visible: true };
      }
      case 'dvm_jellies_squids': {
        const gel = findNearest(['comb_jelly', 'jellyfish']);
        return gel
          ? { x: gel.x, depth: gel.depth, visible: true, creature: gel.creature }
          : { x: ep.anchorX + 85, depth: ep.isolumeDepthM + 22, visible: true };
      }
      case 'dvm_phantom_seafloor':
        return { x: ep.sonarEchoWaveX, depth: ep.isolumeDepthM, visible: true };
    }
  }

  if (ep.kind === 'bubble_net') {
    switch (featureKey) {
      case 'bubblenet_spiral_dive':
      case 'bubblenet_krill_baitball':
        return { x: ep.anchorX, depth: ep.baitballDepthM, visible: true };
      case 'bubblenet_flanker_guard':
        return { x: ep.anchorX - 78, depth: ep.flankerDepthM, visible: true };
      case 'bubblenet_boyle_curtain':
      case 'bubblenet_acoustic_wall':
        return {
          x: ep.anchorX + ep.spiralRadiusPx * 0.72,
          depth: (ep.baitballDepthM + ep.leadWhaleDepthM) * 0.5,
          visible: true,
        };
      case 'bubblenet_tightening_net':
        return {
          x: ep.anchorX - ep.spiralRadiusPx * 0.68,
          depth: ep.baitballDepthM + 4,
          visible: true,
        };
      case 'bubblenet_trumpet_call':
      case 'bubblenet_jaw_gape':
      case 'bubblenet_trumpet_lunge':
        return { x: ep.anchorX, depth: Math.max(2, ep.leadWhaleDepthM), visible: true };
      case 'bubblenet_clamped_pouch':
      case 'bubblenet_baleen_sieve':
      case 'bubblenet_tongue_press':
        return { x: ep.anchorX + 24, depth: Math.max(4, ep.leadWhaleDepthM), visible: true };
    }
  }

  if (ep.kind === 'orca_wave_wash') {
    const pxM = Math.max(1, state.pxPerMeter);
    const toWorld = (sx: number, sy: number, zm: number): { x: number; depth: number; visible: boolean } => ({
      x: ep.anchorX + sx,
      depth: state.cameraDepth + (sy * AERIAL_TILT_Y_SCALE - zm * AERIAL_Z_LIFT_PX_PER_M) / pxM,
      visible: true,
    });
    const spyMix = computeOrcaSpyCamMix(ep.storyTimeSec);
    const blendSideAnchor = (
      aerial: { x: number; depth: number; visible: boolean },
      sidePt: { readonly x: number; readonly y: number }
    ): { x: number; depth: number; visible: boolean } => {
      if (spyMix <= 0.001) return aerial;
      const sideX = state.cameraX + sidePt.x;
      const sideDepth = state.cameraDepth + (sidePt.y - viewportHeight * 0.44) / pxM;
      return {
        x: aerial.x + (sideX - aerial.x) * spyMix,
        depth: aerial.depth + (sideDepth - aerial.depth) * spyMix,
        visible: true,
      };
    };
    const lead = ep.pod[0];
    const midPod = ep.pod[1] ?? lead;
    switch (featureKey) {
      case 'orcawash_spy_hop':
      case 'orcawash_pulsed_calls': {
        const aerial = toWorld(lead?.x ?? -62, lead?.y ?? -12, lead?.z ?? 1.5);
        if (spyMix <= 0.001) return aerial;
        const sideLayout = computeOrcaSpyhopSideLayout(ep, viewportWidth, viewportHeight);
        return blendSideAnchor(aerial, sideLayout.leadAnchor);
      }
      case 'orcawash_submerged_apron': {
        const aerial = toWorld(ep.floeX - ep.floeHalfW, ep.floeY + ep.floeHalfH * 0.55, -1);
        if (spyMix <= 0.001) return aerial;
        const sideLayout = computeOrcaSpyhopSideLayout(ep, viewportWidth, viewportHeight);
        return blendSideAnchor(aerial, sideLayout.apronAnchor);
      }
      case 'orcawash_abreast_formation':
        return toWorld(midPod?.x ?? -180, 0, -1);
      case 'orcawash_kelvin_superposition':
        return toWorld(ep.waveActive ? ep.waveCrestX : (lead?.x ?? -90) + 32, 0, ep.waveAmplitudeM);
      case 'orcawash_first_fracture':
      case 'orcawash_shrinking_floe':
        return toWorld(ep.floeX - ep.floeHalfW * 0.4, ep.floeY, 0.4);
      case 'orcawash_sub_ice_dive':
        return toWorld(lead?.x ?? ep.floeX, lead?.y ?? -20, lead?.z ?? -6);
      case 'orcawash_wash_off':
        return toWorld(ep.sealX, ep.sealY, ep.sealZ);
      case 'orcawash_bubble_burst': {
        const ring = ep.bubbleRings[0];
        return toWorld(
          ring?.x ?? ep.floeX + ep.floeHalfW + 32,
          ring?.y ?? 0,
          0
        );
      }
      case 'orcawash_seal_escape':
        return toWorld(ep.sealX, ep.sealY, ep.sealZ);
      case 'orcawash_fast_ice_refuge':
        return ep.outcome === 'capture'
          ? toWorld(ep.captureX || ep.sealX, ep.captureY || ep.sealY, 0)
          : toWorld(ep.fastIceEdgeX + 26, 6, 1.0);
    }
  }

  if (ep.kind === 'brine_pool') {
    const leadEel = ep.eels.find((e) => e.phase === 'spasm' || e.phase === 'diving' || e.phase === 'recoil') ?? ep.eels[0];
    const floater = ep.floaters.find((f) => f.active) ?? ep.floaters[0];
    const rimCrab = ep.rimCrabs[0];
    const bubble = ep.methaneBubbles[0];
    switch (featureKey) {
      case 'brine_underwater_shore':
        return { x: ep.anchorX - ep.poolHalfWidthPx * 0.55, depth: ep.haloclineDepthM, visible: true };
      case 'brine_salt_diapir_rim':
        return { x: ep.anchorX + ep.poolHalfWidthPx + 36, depth: ep.haloclineDepthM - 1.5, visible: true };
      case 'brine_internal_wave':
        return { x: ep.anchorX + 24, depth: ep.haloclineDepthM, visible: true };
      case 'brine_buoyancy_bounce':
        return {
          x: ep.anchorX + (floater?.x ?? -22),
          depth: floater?.active ? floater.depthM : ep.haloclineDepthM - 1.2,
          visible: true,
        };
      case 'brine_density_wall':
        return { x: ep.anchorX + 68, depth: ep.haloclineDepthM + 0.6, visible: true };
      case 'brine_salt_beats_heat':
        return { x: ep.anchorX - 42, depth: ep.haloclineDepthM + 2.8, visible: true };
      case 'brine_eel_plunge':
      case 'brine_toxic_spasm':
      case 'brine_oxygen_recoil':
        return {
          x: ep.anchorX + (leadEel?.x ?? -20),
          depth: leadEel?.depthM ?? ep.haloclineDepthM - 2,
          visible: true,
        };
      case 'brine_mussel_ring':
        return { x: ep.anchorX - (ep.poolHalfWidthPx + 42), depth: ep.haloclineDepthM - 1.6, visible: true };
      case 'brine_rim_grazers':
        return {
          x: ep.anchorX + (rimCrab?.x ?? -(ep.poolHalfWidthPx + 28)),
          depth: rimCrab?.depthM ?? ep.haloclineDepthM - 1.4,
          visible: true,
        };
      case 'brine_methane_seep':
        return {
          x: ep.anchorX + (bubble?.x ?? ep.poolHalfWidthPx + 28),
          depth: bubble?.depthM ?? ep.haloclineDepthM - 5.5,
          visible: true,
        };
    }
  }

  if (ep.kind === 'barreleye_thief') {
    switch (featureKey) {
      case 'barreleye_nostril_illusion':
        return { x: ep.fishX + 58, depth: ep.fishDepthM + 1, visible: true };
      case 'barreleye_glass_dome':
      case 'barreleye_dome_deflect':
        return { x: ep.fishX + 26, depth: ep.fishDepthM - 7, visible: true };
      case 'barreleye_siphonophore_chandelier':
        return { x: ep.siphonophoreX, depth: ep.siphonophoreDepthM, visible: true };
      case 'barreleye_copepod_snare':
      case 'barreleye_counter_illum_break':
        return { x: ep.preyX, depth: ep.preyDepthM, visible: true };
      case 'barreleye_green_filter':
      case 'barreleye_optical_instrument':
        return { x: ep.eyeWorldX, depth: ep.eyeWorldDepthM - 10, visible: true };
      case 'barreleye_gimbal_rotate':
      case 'barreleye_eye_reset':
        return { x: ep.eyeWorldX, depth: ep.eyeWorldDepthM, visible: true };
      case 'barreleye_tentacle_part':
        return { x: ep.fishX + 42, depth: ep.fishDepthM - 10, visible: true };
      case 'barreleye_smooth_escape':
        return { x: ep.fishX, depth: ep.fishDepthM, visible: true };
    }
  }

  if (ep.kind === 'thresher_whip') {
    // Actors are drawn through the close-up lens; convert lens screen points back to world space.
    const layout = computeThresherScreenLayout(ep);
    const toWorld = (sx: number, sy: number) => ({
      ...thresherScreenToWorld(sx, sy, state, ep.sceneHeightPx),
      visible: true,
    });
    const L = layout.sharkScale;
    switch (featureKey) {
      case 'thresher_scythe_tail':
        return toWorld(layout.midTailX, layout.midTailY);
      case 'thresher_fullspeed_crack':
        return toWorld(layout.tipX, layout.tipY);
      case 'thresher_baitball_herd':
      case 'thresher_loose_scales':
        return toWorld(layout.ballX, layout.ballY);
      case 'thresher_stunned_drift':
        return toWorld(layout.strikeX, layout.strikeY);
      case 'thresher_pelagic_depth':
      case 'thresher_nose_pitch':
      case 'thresher_calm_harvest':
        return toWorld(layout.sharkX, layout.sharkY);
      case 'thresher_pectoral_brake':
        return toWorld(layout.sharkX + 12 * L * ep.sharkFacing, layout.sharkY + 30 * L);
      case 'thresher_spine_coil':
        return toWorld(layout.sharkX - 18 * L * ep.sharkFacing, layout.sharkY - 8 * L);
      case 'thresher_slowmo_replay':
        return toWorld(layout.sharkX, layout.sharkY);
      case 'thresher_cavitation_arc':
        return toWorld(layout.bubbleX, layout.bubbleY);
    }
  }

  if (ep.kind === 'blue_whale_gulp') {
    switch (featureKey) {
      case 'bluewhale_krill_swarm':
        return { x: ep.swarmX, depth: ep.swarmDepthM, visible: true };
      case 'bluewhale_scale':
        return { x: ep.whaleX, depth: ep.whaleDepthM, visible: true };
      case 'bluewhale_slow_heart':
      case 'bluewhale_two_bpm':
        return { x: ep.heartX, depth: ep.heartDepthM, visible: true };
      case 'bluewhale_fluke_power': {
        const tail = blueWhaleLocalToWorld(ep, -0.45, 0);
        return { x: tail.x, depth: tail.depthM, visible: true };
      }
      case 'bluewhale_side_roll': {
        const flipper = blueWhaleLocalToWorld(ep, 0.15, 0.06);
        return { x: flipper.x, depth: flipper.depthM, visible: true };
      }
      case 'bluewhale_jaw_drop':
      case 'bluewhale_daily_krill':
        return { x: ep.mouthX, depth: ep.mouthDepthM, visible: true };
      case 'bluewhale_pleats_unfold':
      case 'bluewhale_parachute':
        return { x: ep.pouchX, depth: ep.pouchDepthM, visible: true };
      case 'bluewhale_baleen_filter':
        return { x: ep.baleenX, depth: ep.baleenDepthM, visible: true };
      case 'bluewhale_spout': {
        const blowhole = blueWhaleLocalToWorld(ep, 0.33, -0.06);
        return { x: blowhole.x, depth: Math.max(-6, Math.min(blowhole.depthM, 0) - 6), visible: true };
      }
    }
  }

  if (ep.kind === 'iguana_cold_dive') {
    // Scene depths are real metres at the close-up zoom; convert to global-camera world depth.
    const toWorld = (x: number, depthM: number) => ({
      x,
      depth: iguanaSceneDepthToWorld(depthM, state.pxPerMeter, ep.scenePxPerM),
      visible: true,
    });
    const local = (lx: number, ly: number) => {
      const p = iguanaLocalToScene(ep, lx, ly);
      return toWorld(p.x, p.depthM);
    };
    switch (featureKey) {
      case 'iguana_only_sea_lizard':
      case 'iguana_black_skin':
      case 'iguana_heat_charge':
      case 'iguana_turn_back':
      case 'iguana_double_speed_warmup':
        return local(0, -0.02);
      case 'iguana_cold_current':
        return toWorld(0.62 * ep.sceneWidthPx, 1.8);
      case 'iguana_tail_scull':
        return local(-0.42, 0);
      case 'iguana_slow_heart':
        return local(0.08, 0.012);
      case 'iguana_claw_grip':
        return toWorld(ep.clawX, ep.clawDepthM);
      case 'iguana_three_point_teeth':
      case 'iguana_salt_sneeze':
      case 'iguana_salt_wig':
        return toWorld(ep.headX, ep.headDepthM);
    }
  }

  if (ep.kind === 'swordfish_bullet_time') {
    // Scene depths are real metres around the tracking camera; clamp anchors into the visible band.
    const toWorld = (x: number, depthM: number) => ({
      x,
      depth: swordfishSceneDepthToWorld(
        Math.max(ep.cameraDepthM - 10, Math.min(ep.cameraDepthM + 14, depthM)),
        ep.cameraDepthM,
        state.pxPerMeter,
        ep.scenePxPerM
      ),
      visible: true,
    });
    const local = (lx: number, ly: number) => {
      const p = swordfishLocalToScene(ep, lx, ly);
      return toWorld(p.x, p.depthM);
    };
    const target = ep.squid[0];
    switch (featureKey) {
      case 'swordfish_dawn_dive':
      case 'swordfish_cold_water':
        return local(-0.05, 0);
      case 'swordfish_scattering_layer':
        return toWorld(0.62 * ep.sceneWidthPx, ep.scatteringLayerDepthM);
      case 'swordfish_heater_organ':
        return toWorld(ep.heaterX, ep.heaterDepthM);
      case 'swordfish_heat_exchanger':
        return local(0.06, -0.004);
      case 'swordfish_cold_body':
        return local(-0.12, 0);
      case 'swordfish_cold_eye_view':
        return toWorld(ep.schoolX, ep.schoolDepthM);
      case 'swordfish_bullet_time':
        return target ? toWorld(target.x, target.depthM) : toWorld(ep.schoolX, ep.schoolDepthM);
      case 'swordfish_giant_eye':
        return toWorld(ep.eyeX, ep.eyeDepthM);
      case 'swordfish_flat_sword':
        return toWorld((ep.billBaseX + ep.billTipX) / 2, (ep.billBaseDepthM + ep.billTipDepthM) / 2);
      case 'swordfish_side_slash':
        return toWorld(ep.billTipX, ep.billTipDepthM);
      case 'swordfish_no_teeth':
        return local(0.2, 0.012);
    }
  }

  if (ep.kind === 'gannet_plunge_dive') {
    const birdX = ep.anchorX + ep.birdOffsetX;
    const toWorld = (x: number, altM: number) => ({
      x,
      depth: gannetAltToWorldDepth(altM, ep.cameraAltM, state.pxPerMeter, ep.scenePxPerM),
      visible: true,
    });
    switch (featureKey) {
      case 'gannet_cold_corridor':
        return toWorld(ep.anchorX - ep.sceneWidthPx * 0.16, -2.5);
      case 'gannet_dolphin_herd':
        return toWorld(ep.anchorX + ep.sceneWidthPx * 0.15, -8.5);
      case 'gannet_binocular_lock':
      case 'gannet_m_tuck':
      case 'gannet_airbag_inflate':
      case 'gannet_spear_entry':
      case 'gannet_underwater_flight':
      case 'gannet_underwater_gulp':
      case 'gannet_diving_heart':
      case 'gannet_buoyant_launch':
        return toWorld(birdX, ep.altM);
      case 'gannet_bubble_cone':
        return toWorld(ep.anchorX, Math.max(-5.5, ep.altM * 0.55));
      case 'gannet_squadron_rain':
        return toWorld(ep.anchorX - 180, -4.5);
    }
  }

  if (ep.kind === 'cuttlefish_hypnosis') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const zoom = 1 + ep.bulletBlend * 0.13;
    const pivotX = w * 0.54;
    const pivotY = h * 0.68;
    // Compact phone stage lift (plans/fixed/xray-pill-followup): spotlights follow the lifted stage.
    const lift = cuttlefishStageLift(w, h);
    const stageToWorld = (nx: number, ny: number) => {
      const zx = pivotX + (nx * w - pivotX) * zoom;
      const zy = pivotY + (ny * h - pivotY) * zoom - lift;
      return {
        x: ep.anchorX + (zx - w * 0.5),
        depth: state.cameraDepth + (zy - h * 0.44) / ppm,
        visible: true,
      };
    };
    switch (featureKey) {
      case 'cuttlefish_spencer_reef':
        return stageToWorld(0.55, 0.72);
      case 'cuttlefish_3d_papillae':
      case 'cuttlefish_w_pupil':
      case 'cuttlefish_skirt_fin':
      case 'cuttlefish_passing_cloud':
      case 'cuttlefish_neural_skin':
      case 'cuttlefish_arm_crown':
      case 'cuttlefish_cuttlebone_trim':
      case 'cuttlefish_instant_vanish':
        return stageToWorld(ep.cx, ep.cy);
      case 'cuttlefish_bullet_harpoon':
        return stageToWorld(
          ep.crabX > 0 ? (ep.cx + ep.crabX) * 0.52 : ep.cx + 0.14,
          ep.crabX > 0 ? (ep.cy + ep.crabY) * 0.52 : ep.cy + 0.05
        );
      case 'cuttlefish_dolphin_ambush':
        return stageToWorld(ep.dolphinActive ? ep.dolphinX : 0.75, ep.dolphinActive ? ep.dolphinY : 0.34);
      case 'cuttlefish_ink_pseudomorph':
        return stageToWorld(ep.inkActive ? ep.inkX : 0.46, ep.inkActive ? ep.inkY : 0.61);
    }
  }

  if (ep.kind === 'mantis_shrimp_strike') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const layout = computeMantisActorScreenCoords(ep, w, h);
    const screenToWorld = (sx: number, sy: number) => {
      const zx = layout.zoomPivotX + (sx - layout.zoomPivotX) * layout.zoom;
      const zy = layout.zoomPivotY + (sy - layout.zoomPivotY) * layout.zoom;
      return {
        x: ep.anchorX + (zx - w * 0.5),
        depth: state.cameraDepth + (zy - h * 0.44) / ppm,
        visible: true,
      };
    };
    switch (featureKey) {
      case 'mantis_gbr_reef':
        return screenToWorld(layout.arenaCenterX, layout.floorY - layout.L * 0.08);
      case 'mantis_16ch_barcode':
      case 'mantis_trinocular_lock':
        return screenToWorld(layout.shrimpX + 0.28 * layout.L, layout.shrimpY - 0.14 * layout.L);
      case 'mantis_extensor_load':
      case 'mantis_saddle_crossbow':
      case 'mantis_sclerite_latch':
        return screenToWorld(layout.shrimpX + 0.18 * layout.L, layout.shrimpY + 0.03 * layout.L);
      case 'mantis_lamsa_launch':
      case 'mantis_direct_hit1':
      case 'mantis_cavitation_hit2':
      case 'mantis_bouligand_survives':
        return screenToWorld(layout.contactX, layout.contactY);
      case 'mantis_burrow_feast':
      case 'mantis_meral_display':
        return screenToWorld(layout.shrimpX, layout.shrimpY);
    }
  }

  if (ep.kind === 'manta_ricochet') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const layout = computeMantaActorScreenCoords(ep, w, h);
    const screenToWorld = (sx: number, sy: number) => ({
      x: ep.anchorX + (sx - w * 0.5),
      depth: state.cameraDepth + (sy - h * 0.44) / ppm,
      visible: true,
    });
    switch (featureKey) {
      case 'manta_hanifaru_bay':
      case 'manta_tidal_culdesac':
        return screenToWorld(layout.planktonX, layout.planktonY);
      case 'manta_lobe_unfurl':
        return screenToWorld(layout.lobesX, layout.lobesY);
      case 'manta_barrel_roll':
      case 'manta_drafting_chain':
      case 'manta_cyclone_wall':
        return screenToWorld(layout.cx, layout.cy);
      case 'manta_ram_ventilation':
      case 'manta_ricochet_physics':
      case 'manta_micro_vortices':
      case 'manta_zero_clog':
        return screenToWorld(layout.mouthX, layout.mouthY);
      case 'manta_wing_radials':
        return screenToWorld(layout.wingX, layout.wingY);
      case 'manta_spiral_stomach':
        return screenToWorld(layout.stomachX, layout.stomachY);
    }
  }

  if (ep.kind === 'electric_ray_battery') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const layout = computeElectricRayActorScreenCoords(ep, w, h);
    const screenToWorld = (sx: number, sy: number) => {
      const zx = layout.zoomPivotX + (sx - layout.zoomPivotX) * layout.zoom;
      const zy = layout.zoomPivotY + (sy - layout.zoomPivotY) * layout.zoom;
      return {
        x: ep.anchorX + (zx - w * 0.5),
        depth: state.cameraDepth + (zy - h * 0.44) / ppm,
        visible: true,
      };
    };
    switch (featureKey) {
      case 'ray_sicily_seabed':
        return screenToWorld(layout.arenaCenterX, layout.floorY - layout.L * 0.08);
      case 'ray_sand_cloak':
      case 'ray_camouflage_reset':
        return screenToWorld(layout.rayX, layout.rayY + 0.02 * layout.L);
      case 'ray_lorenzini_sense':
        return screenToWorld(layout.snoutX, layout.snoutY);
      case 'ray_electric_organs':
      case 'ray_series_stack':
      case 'ray_battery_recharge':
        return screenToWorld(layout.organX, layout.organY);
      case 'ray_insulation_shield':
      case 'ray_sync_command':
        return screenToWorld(layout.spiracleX, layout.spiracleY);
      case 'ray_real_speed_shock':
      case 'ray_200v_dipole':
        return screenToWorld(layout.rayX + 0.14 * layout.L, layout.rayY - 0.1 * layout.L);
      case 'ray_whole_swallow':
        return screenToWorld(layout.mulletX, layout.mulletY);
    }
  }

  if (ep.kind === 'hammerhead_breath_hold') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const layout = computeHammerheadActorScreenCoords(ep, w, h);
    const screenToWorld = (sx: number, sy: number) => ({
      x: ep.anchorX + (sx - w * 0.5),
      depth: state.cameraDepth + (sy - h * 0.44) / ppm,
      visible: true,
    });
    switch (featureKey) {
      case 'hammerhead_seamount_school':
      case 'hammerhead_dusk_plunge':
      case 'hammerhead_thermocline_dive':
      case 'hammerhead_core_thermos':
      case 'hammerhead_surface_recharge':
        return screenToWorld(layout.sharkX, layout.sharkY);
      case 'hammerhead_cephalofoil_lift':
      case 'hammerhead_electro_sweep':
      case 'hammerhead_ampullae_lock':
        return screenToWorld(layout.cephalofoilX, layout.cephalofoilY);
      case 'hammerhead_gill_seal':
      case 'hammerhead_ascent_chill':
      case 'hammerhead_290m_gills_open':
        return screenToWorld(layout.gillX, layout.gillY);
      case 'hammerhead_squid_biolum':
        return screenToWorld(layout.squidX, layout.squidY);
    }
  }

  if (ep.kind === 'sailfish_invisible_sword') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const layout = computeSailfishActorScreenCoords(ep, w, h);
    const tvRect = sailfishTopViewRect(w, h);
    // The sailfish stage is drawn in screen space, so invert the renderer's exact world->screen
    // mapping (x = worldX - cameraX, y = depthToScreenY(...)) rather than assuming anchorX = w / 2.
    const screenToWorld = (sx: number, sy: number) => ({
      x: state.cameraX + sx,
      depth: state.cameraDepth + (sy - h * 0.44) / ppm,
      visible: true,
    });
    switch (featureKey) {
      case 'sailfish_pack_spot':
      case 'sailfish_active_attacker':
        return screenToWorld(layout.packX, layout.packY);
      case 'sailfish_small_school':
      case 'sailfish_calm_school':
        return screenToWorld(layout.ballX, layout.ballY);
      case 'sailfish_sails_up':
        return screenToWorld(layout.sailX, layout.sailY);
      case 'sailfish_bill_tip':
      case 'sailfish_slash_arc':
      case 'sailfish_scale_spray':
        return screenToWorld(layout.billTipX, layout.billTipY);
      case 'sailfish_dark_flash':
        return screenToWorld(layout.heroX, layout.heroY);
      case 'sailfish_top_view':
        return screenToWorld(tvRect.x + tvRect.w * 0.5, tvRect.y + tvRect.h * 0.5);
      case 'sailfish_wounded_straggler':
        return screenToWorld(layout.stragglerX, layout.stragglerY);
      case 'sailfish_myth_badge':
        return screenToWorld(w * 0.5, Math.max(96, h * 0.16));
    }
  }

  if (ep.kind === 'larvacean_mucus_palace') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const L = computeLarvaceanActorScreenCoords(ep, w, h);
    // Screen-space stage: invert the renderer's exact world->screen mapping (see the sailfish resolver).
    const screenToWorld = (sx: number, sy: number) => ({
      x: state.cameraX + sx,
      depth: state.cameraDepth + (sy - h * 0.44) / ppm,
      visible: true,
    });
    switch (featureKey) {
      case 'larvacean_outer_house':
      case 'larvacean_clogged_screen':
        return screenToWorld(L.screenX, L.screenY);
      case 'larvacean_architect':
      case 'larvacean_tail_pump':
        return screenToWorld(L.heroX, L.heroY);
      case 'larvacean_inner_filter':
        return screenToWorld(L.innerCx, L.innerCy - L.innerRy * 0.6);
      case 'larvacean_coarse_screens':
        return screenToWorld(L.houseCx - L.houseRx * 0.7, L.houseCy + L.houseRy * 0.3);
      case 'larvacean_food_stream':
        return screenToWorld(L.mouthX, L.mouthY);
      case 'larvacean_getaway':
      case 'larvacean_new_house':
        return screenToWorld(L.budX, L.budY);
      case 'larvacean_sinker_fall':
        return screenToWorld(L.sinkerX, L.sinkerY);
      case 'larvacean_midwater_diner':
        return screenToWorld(L.diverX, L.diverRestY);
      case 'larvacean_seafloor_diner':
        return screenToWorld(L.cucumberX, L.cucumberY);
    }
  }

  if (ep.kind === 'octopus_long_watch') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const layout = computeOctopusActorScreenCoords(ep, w, h);
    // Screen-space stage: invert the renderer's exact world->screen mapping (see the sailfish resolver).
    const screenToWorld = (sx: number, sy: number) => ({
      x: state.cameraX + sx,
      depth: state.cameraDepth + (sy - h * 0.44) / ppm,
      visible: true,
    });
    switch (featureKey) {
      case 'octopus_web_pounce':
        return screenToWorld(layout.crabX, layout.crabY);
      case 'octopus_shell_drill':
        return screenToWorld(layout.heroX, layout.heroY);
      case 'octopus_midden':
        return screenToWorld(layout.middenX, layout.middenY);
      case 'octopus_den_squeeze':
      case 'octopus_last_watch':
        return screenToWorld(layout.mantleX, layout.mantleY);
      case 'octopus_egg_strings':
      case 'octopus_embryo_eyes':
        return screenToWorld(layout.frontStringX, layout.frontStringY);
      case 'octopus_hunting_stops':
        return screenToWorld(layout.denCx - layout.denRx * 0.82, layout.denCy + layout.denRy * 0.35);
      case 'octopus_siphon_jets':
        return screenToWorld(layout.siphonX, layout.siphonY);
      case 'octopus_egg_thief':
        return screenToWorld(layout.thiefX, layout.thiefY);
      case 'octopus_hatchling_rise':
        return screenToWorld(layout.spiralX, layout.spiralY);
      case 'octopus_moon_light':
        return screenToWorld(layout.moonX, layout.moonY);
    }
  }

  if (ep.kind === 'humboldt_squid_double_life') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const layout = computeHumboldtActorScreenCoords(ep, w, h);
    const screenToWorld = (sx: number, sy: number) => ({
      x: state.cameraX + sx,
      depth: state.cameraDepth + (sy - h * 0.44) / ppm,
      visible: true,
    });
    switch (featureKey) {
      case 'humboldt_hero_mantle':
      case 'humboldt_depth_climb':
        return screenToWorld(layout.mantleX, layout.mantleY);
      case 'humboldt_neighbour_glow':
      case 'humboldt_flash_signal':
        return screenToWorld(layout.neighbourX, layout.neighbourY);
      case 'humboldt_o2_gradient':
        return screenToWorld(w * 0.16, h * 0.56);
      case 'humboldt_jet_funnel':
        return screenToWorld(layout.funnelX, layout.funnelY);
      case 'humboldt_lanternfish_col':
        return screenToWorld(layout.lanternfishX, layout.lanternfishY);
      case 'humboldt_tentacle_clubs':
        return screenToWorld(layout.beakX - layout.L * 0.26, layout.beakY);
      case 'humboldt_beak_handoff':
        return screenToWorld(layout.beakX, layout.beakY);
      case 'humboldt_water_push':
        return screenToWorld(layout.heroX + layout.L * 0.22, layout.heroY);
      case 'humboldt_ink_cloud':
        return screenToWorld(layout.inkX, layout.inkY);
      case 'humboldt_whale_jaw':
        return screenToWorld(layout.whaleJawX, layout.whaleJawY);
    }
  }

  if (ep.kind === 'coral_spawning') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const layout = computeCoralSpawningActorScreenCoords(ep, w, h);
    const screenToWorld = (sx: number, sy: number) => ({
      x: state.cameraX + sx,
      depth: state.cameraDepth + (sy - h * 0.44) / ppm,
      visible: true,
    });
    switch (featureKey) {
      case 'coral_moonlight_cue':
        return screenToWorld(layout.moonX, layout.moonY + 46);
      case 'coral_cryptochrome_ring':
      case 'coral_bundle_setting':
      case 'coral_polyp_erupt':
        return screenToWorld(layout.polypX, layout.polypY);
      case 'coral_spring_warmth':
      case 'coral_colony_sync':
        return screenToWorld(layout.colonyX, layout.colonyY);
      case 'coral_lipid_droplets':
      case 'coral_upward_snow':
        return screenToWorld(layout.bundleX, layout.bundleY);
      case 'coral_predator_swamp':
        return screenToWorld(layout.fishX, layout.fishY);
      case 'coral_surface_slick':
        return screenToWorld(layout.slickX, layout.slickY);
      case 'coral_planula_swim':
      case 'coral_algae_settle':
        return screenToWorld(layout.planulaX, layout.planulaY);
    }
  }

  if (ep.kind === 'dolphin_mud_ring') {
    const w = Math.max(320, ep.sceneWidthPx);
    const h = Math.max(320, ep.sceneHeightPx);
    const ppm = Math.max(1, state.pxPerMeter);
    const layout = computeDolphinMudRingActorScreenCoords(ep, w, h);
    const screenToWorld = (sx: number, sy: number) => ({
      x: state.cameraX + sx,
      depth: state.cameraDepth + (sy - h * 0.44) / ppm,
      visible: true,
    });
    switch (featureKey) {
      case 'dolphin_shallow_bank':
      case 'dolphin_mud_settles':
        return screenToWorld(layout.siltX, layout.seafloorY - 22);
      case 'dolphin_blowhole_breath':
      case 'dolphin_ring_maker_spin':
      case 'dolphin_melon_sonar':
      case 'dolphin_rare_skill':
        return screenToWorld(layout.heroX, layout.heroY);
      case 'dolphin_mullet_school':
      case 'dolphin_airborne_leap':
        return screenToWorld(layout.mulletX, layout.mulletY);
      case 'dolphin_silt_wall':
      case 'dolphin_ring_closes':
        return screenToWorld(layout.siltX, layout.siltY);
      case 'dolphin_pan_bone_jaw':
      case 'dolphin_share_catches':
        return screenToWorld(layout.catcherX, layout.catcherY);
    }
  }

  return { x: 0, depth: 0, visible: false };
}

export interface EpisodeTelemetrySnapshot {
  depthM: number;
  pressureAtm: number;
  tempText: string;
  showEnvStrip: boolean;
  /**
   * Optional text shown instead of the numeric depth (`N m`) wherever the HUD prints depth, for episodes
   * whose depth is not sourced (Ep 21: `Shallow den`, C24). `depthM` then only places the ruler marker.
   */
  depthText?: string;
  /** Optional text shown instead of `N atm` when pressure would be derived from an unsourced depth. */
  pressureText?: string;
}

/**
 * Returns true live environmental telemetry (Depth, Pressure, Temp) for any active
 * Rare Ocean Episode, replacing offscreen Hero Diver vitals with real phenomenon physics.
 */
export function getEpisodeTelemetry(ep: EpisodeState): EpisodeTelemetrySnapshot {
  let depthM = 0;
  switch (ep.kind) {
    case 'brinicle':
      depthM = Math.max(0, Math.round(ep.tipDepth));
      break;
    case 'hydrothermal':
      depthM = Math.max(0, Math.round(ep.seafloorDepth));
      break;
    case 'whalefall':
      depthM = Math.max(0, Math.round(ep.carcassDepth));
      break;
    case 'dvm':
      depthM = Math.max(0, Math.round(ep.isolumeDepthM));
      break;
    case 'bubble_net':
      depthM = Math.max(0, Math.round(ep.leadWhaleDepthM));
      break;
    case 'orca_wave_wash':
      depthM = Math.max(0, Math.round(-(ep.pod[0]?.z ?? 0)));
      break;
    case 'brine_pool':
      depthM = Math.max(0, Math.round(ep.haloclineDepthM));
      break;
    case 'barreleye_thief':
      depthM = Math.max(0, Math.round(ep.fishDepthM));
      break;
    case 'thresher_whip':
      depthM = Math.max(0, Math.round(ep.sharkDepthM));
      break;
    case 'blue_whale_gulp':
      depthM = Math.max(0, Math.round(ep.whaleDepthM));
      break;
    case 'iguana_cold_dive':
      depthM = Math.max(0, Math.round(ep.iguanaDepthM * 10) / 10);
      break;
    case 'swordfish_bullet_time':
      depthM = Math.max(0, Math.round(ep.fishDepthM));
      break;
    case 'gannet_plunge_dive':
      depthM = Math.max(0, Math.round(Math.max(0, -ep.altM) * 10) / 10);
      break;
    case 'cuttlefish_hypnosis':
      depthM = Math.max(0, Math.round(ep.depthM * 10) / 10);
      break;
    case 'mantis_shrimp_strike':
      depthM = Math.max(0, Math.round(ep.depthM * 10) / 10);
      break;
    case 'manta_ricochet':
      depthM = Math.max(0, Math.round(ep.depthM * 10) / 10);
      break;
    case 'electric_ray_battery':
      depthM = Math.max(0, Math.round(ep.depthM * 10) / 10);
      break;
    case 'hammerhead_breath_hold':
      depthM = Math.max(0, Math.round(ep.depthM));
      break;
    case 'sailfish_invisible_sword':
      depthM = Math.max(0, Math.round(ep.depthM * 10) / 10);
      break;
    case 'octopus_long_watch':
    case 'humboldt_squid_double_life':
    case 'larvacean_mucus_palace':
    case 'coral_spawning':
      depthM = Math.max(0, Math.round(ep.depthM));
      break;
    case 'dolphin_mud_ring':
      depthM = Math.max(0, Math.round(ep.depthM * 10) / 10);
      break;
  }

  const pressureAtm =
    ep.kind === 'iguana_cold_dive' ||
    ep.kind === 'gannet_plunge_dive' ||
    ep.kind === 'cuttlefish_hypnosis' ||
    ep.kind === 'mantis_shrimp_strike' ||
    ep.kind === 'manta_ricochet' ||
    ep.kind === 'electric_ray_battery' ||
    ep.kind === 'sailfish_invisible_sword' ||
    ep.kind === 'coral_spawning' ||
    ep.kind === 'dolphin_mud_ring'
      ? Math.max(1, Math.round(ep.pressureAtm * 10) / 10)
      : ep.kind === 'hydrothermal' ||
          ep.kind === 'brine_pool' ||
          ep.kind === 'barreleye_thief' ||
          ep.kind === 'thresher_whip' ||
          ep.kind === 'blue_whale_gulp' ||
          ep.kind === 'swordfish_bullet_time' ||
          ep.kind === 'hammerhead_breath_hold' ||
          ep.kind === 'humboldt_squid_double_life'
        ? Math.max(1, Math.round(ep.pressureAtm))
      : Math.max(1, Math.round(1 + depthM / 10));

  if (ep.kind === 'larvacean_mucus_palace') {
    // C18/C19: ~11 atm and ~9 °C at ~100 m; no sourced temperature for the Ch 4 fall, so it shows a dash.
    // C13: the floor is 1,000–3,600 m, so the landing reads `1,000+ m` / `100+ atm`, never a bare number.
    const onFloor = larvaceanOnFloor(ep);
    return {
      depthM,
      pressureAtm: Math.max(1, Math.round(ep.pressureAtm)),
      tempText: ep.chapter === 3 ? '—' : '~9°C',
      showEnvStrip: true,
      ...(onFloor ? { depthText: LARVACEAN_FLOOR_DEPTH_TEXT, pressureText: LARVACEAN_FLOOR_PRESSURE_TEXT } : {}),
    };
  }

  if (ep.kind === 'octopus_long_watch') {
    // C24: no sourced den depth, so the HUD shows text, never metres or a derived pressure.
    return {
      depthM,
      pressureAtm: Math.max(1, Math.round(ep.pressureAtm)),
      tempText: '~10°C',
      showEnvStrip: true,
      depthText: OCTOPUS_HUD_DEPTH_TEXT,
      pressureText: '—',
    };
  }

  const tempText =
    ep.localTempC >= 100
      ? `${Math.round(ep.localTempC)}°C`
      : `${ep.localTempC.toFixed(1)}°C`;

  return {
    depthM,
    pressureAtm,
    tempText,
    showEnvStrip: ep.kind !== 'orca_wave_wash',
    ...(ep.kind === 'dolphin_mud_ring' ? { depthText: ep.depthM.toFixed(1) } : {}),
  };
}

/** Resolves the target mode for a user-initiated Replay action (hover Replay chip or `R` hotkey). */
export function resolveReplayMode(
  activeEpisodeKind: RareEpisodeId | null,
  preferredDiveMode: 'typical' | 'deep' | 'sleep' = 'typical'
): {
  mode: DiveMode;
  allowSurpriseEpisode: boolean;
} {
  if (activeEpisodeKind !== null) {
    return { mode: activeEpisodeKind, allowSurpriseEpisode: false };
  }
  return { mode: preferredDiveMode, allowSurpriseEpisode: false };
}

// ============================================================================
// Episode 10: Giant Larvacean — "The 1-Meter Mucus Palace"
// ============================================================================

/** One 132 s storyboard; chapters [33, 68, 96] (DESIGN.md §10). No story clock. */
export const LARVACEAN_DURATION_SEC = 132;
/** Story time (s) when the animal wriggles out of its clogged house (Ch 3, C11). */
export const LARVACEAN_GETAWAY_SEC = 86;
/** Hero depth (m) in Ch 1–3 (B. mcnutti mostly 90–120 m, C17) and the floor depth shown at landing (Ch 4). */
export const LARVACEAN_HERO_DEPTH_M = 100;
// Just past the shared 1,000 m twilight/midnight boundary, so the zone pill reads Midnight on the floor
// (1,000–3,600 m, C13). Never shown as a number: the landing reads LARVACEAN_FLOOR_DEPTH_TEXT.
export const LARVACEAN_FLOOR_DEPTH_M = 1001;
/** The canyon floor is `1,000–3,600 m` (C13), so the landing never shows a bare floor depth (DESIGN.md §9). */
export const LARVACEAN_FLOOR_DEPTH_TEXT = '1,000+ m';
export const LARVACEAN_FLOOR_PRESSURE_TEXT = '100+ atm';

/** True once the sinker has reached the canyon floor (end of the Ch 4 fall). */
export function larvaceanOnFloor(ep: Pick<LarvaceanState, 'fall'>): boolean {
  return ep.fall >= 0.999;
}

/** Ch 4 marine-snow drift (px): slow sinking on `state.time`, plus a continuous upward stream while the camera falls. */
export function larvaceanSnowDrift(time: number, fall: number, h: number, front: boolean): number {
  return time * (front ? 6 : 3) - fall * h * (front ? 9 : 6);
}

/**
 * Phase (cycles) of the flow particles and X-Ray flow lanes: a constant speed on `state.time`, so the water
 * never runs backwards while `flow` ramps; pump strength shows through brightness and particle count instead.
 */
export function larvaceanFlowPhase(time: number): number {
  return time * 0.16;
}

export interface LarvaceanStateEval {
  chapter: 0 | 1 | 2 | 3;
  depthM: number;
  houseZoom: number;
  flow: number;
  clog: number;
  stomachFill: number;
  exit: number;
  bud: number;
  collapse: number;
  fall: number;
  darkness: number;
  diverPass: number;
  floorRise: number;
  cucumberApproach: number;
  palaceBadgeAlpha: number;
  pumpBadgeAlpha: number;
  wriggleBadgeAlpha: number;
  timeLapseAlpha: number;
  phaseLabel: string;
}

/** Short Tier 3 badge envelope: fades in over 0.4 s, holds, fades out by `start + len` (len < 4 s). */
function lvBadge(t: number, start: number, len: number): number {
  return sfSmooth(start, start + 0.4, t) * (1 - sfSmooth(start + len - 0.5, start + len, t));
}

/**
 * Deterministic, C0-continuous storyboard evaluator for Episode 10 (Giant Larvacean). Every value is a
 * sum or product of smoothsteps, so nothing jumps at the 33 / 68 / 96 s seams: the hero has swum out of
 * frame before the Ch 3 → 4 seam, and the empty house collapses in place across it before it falls.
 */
export function evaluateLarvaceanState(storyT: number): LarvaceanStateEval {
  const t = sfClamp(storyT, 0, LARVACEAN_DURATION_SEC);
  const chapter: 0 | 1 | 2 | 3 = t < 33 ? 0 : t < 68 ? 1 : t < 96 ? 2 : 3;
  // Ch 1 push-in, Ch 2 closer on the pump, Ch 3 wider so the getaway fits.
  const houseZoom = 0.45 * sfSmooth(0, 24, t) + 0.55 * sfSmooth(33, 40, t) - 0.4 * sfSmooth(68, 76, t);
  const clog = sfSmooth(70, 88, t);
  const flow = (0.45 * sfSmooth(3, 12, t) + 0.55 * sfSmooth(33, 38, t)) * (1 - 0.85 * sfSmooth(72, 86, t)) * (1 - sfSmooth(86, 92, t));
  const stomachFill = 0.3 * sfSmooth(5, 30, t) + 0.7 * sfSmooth(36, 64, t);
  const exit = sfSmooth(84, 93, t);
  const bud = sfSmooth(78, 88, t);
  const collapse = sfSmooth(93, 101, t);
  const fall = sfSmooth(99, 124, t);
  const darkness = sfSmooth(95, 110, t);
  const diverPass = sfClamp((t - 103) / 14, 0, 1);
  const floorRise = sfSmooth(116, 124, t);
  const cucumberApproach = sfSmooth(123, 130, t);
  const depthM = LARVACEAN_HERO_DEPTH_M + (LARVACEAN_FLOOR_DEPTH_M - LARVACEAN_HERO_DEPTH_M) * fall;

  const palaceBadgeAlpha = lvBadge(t, 7, 3.5);
  const pumpBadgeAlpha = lvBadge(t, 36, 3.5);
  const wriggleBadgeAlpha = lvBadge(t, LARVACEAN_GETAWAY_SEC, 3.5);
  const timeLapseAlpha = sfSmooth(99, 100.5, t) * (1 - sfSmooth(124, 126, t));

  const phaseLabel =
    chapter === 0
      ? 'Palace at ~100 m'
      : chapter === 1
        ? 'Tail Pump On'
        : chapter === 2
          ? exit < 0.5
            ? 'Screens Clogging'
            : 'Swimming Free'
          : floorRise < 0.5
            ? 'Sinker Falling • Time-lapse'
            : 'Landed • Canyon Floor';

  return {
    chapter,
    depthM,
    houseZoom,
    flow,
    clog,
    stomachFill,
    exit,
    bud,
    collapse,
    fall,
    darkness,
    diverPass,
    floorRise,
    cucumberApproach,
    palaceBadgeAlpha,
    pumpBadgeAlpha,
    wriggleBadgeAlpha,
    timeLapseAlpha,
    phaseLabel,
  };
}

export interface LarvaceanRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Pure Tier 4 card rect for Episode 10 (HOUSE & FLOW / SINKER), shared by rendering, `layoutXrayOrganPills`
 * exclusions and spotlight badges (no full-height `rightMargin` strip; DESIGN.md §9).
 */
export function larvaceanCardRect(w: number, h: number): LarvaceanRect {
  if (isLandscapePhone(w, h)) {
    const cw = 120;
    const ch = 136;
    return { x: w - cw - 12, y: landscapePhoneRightCardY(h, ch), w: cw, h: ch };
  }
  const mob = w < 700;
  const cw = mob ? 104 : 148;
  return { x: w - cw - (mob ? 12 : 16), y: mob ? 116 : 264, w: cw, h: mob ? 132 : 150 };
}

/** Fallback HUD insets (canvas-callouts-spec.md §2) used by the pure layout so sim, hit tests and renderer agree. */
function larvaceanStageInsets(w: number): { top: number; bottom: number } {
  return { top: 104, bottom: w > 768 ? 190 : 380 };
}

export interface LarvaceanActorScreenCoords {
  mob: boolean;
  /** Outer house (coarse screens) ellipse, already collapsed by `collapse`. */
  houseCx: number;
  houseCy: number;
  houseRx: number;
  houseRy: number;
  /** Inner house (fine filter). */
  innerCx: number;
  innerCy: number;
  innerRx: number;
  innerRy: number;
  /** Left outer screen point (where the water and the marine snow arrive). */
  screenX: number;
  screenY: number;
  /** Hero trunk centre, total length (trunk + tail) and mouth (front of the trunk). */
  heroX: number;
  heroY: number;
  heroL: number;
  mouthX: number;
  mouthY: number;
  /** Start of a new house on the trunk (C12). */
  budX: number;
  budY: number;
  /** Ch 4 sinker, seafloor line, passing vampire squid and the sea cucumber. */
  sinkerX: number;
  sinkerY: number;
  sinkerRx: number;
  sinkerRy: number;
  floorY: number;
  diverX: number;
  diverY: number;
  /** Mid-screen rest point of the passing squid (spotlight anchor). */
  diverRestY: number;
  cucumberX: number;
  cucumberY: number;
}

/**
 * Pure screen-space layout for Episode 10 (shared by the renderer, hit tests, spotlights and tests).
 * The house fits between the top chrome and the Story card and stays left of the Tier 4 card; on phones it
 * is drawn at 0.8× and shifted left (DESIGN.md §9, mobile framing).
 */
export function computeLarvaceanActorScreenCoords(
  ep: Pick<LarvaceanState, 'houseZoom' | 'exit' | 'collapse' | 'floorRise' | 'diverPass' | 'cucumberApproach'>,
  w: number,
  h: number
): LarvaceanActorScreenCoords {
  const W = Math.max(320, w);
  const H = Math.max(320, h);
  const mob = W < 640;
  const ins = larvaceanStageInsets(W);
  const card = larvaceanCardRect(W, H);
  const bandTop = ins.top;
  const bandBot = H - ins.bottom;
  const bandH = Math.max(120, bandBot - bandTop);

  const base = Math.min(W * 0.36, bandH * 0.62, 430);
  const fullRx = base * (0.82 + 0.3 * ep.houseZoom) * (mob ? 0.8 : 1);
  const fullRy = Math.min(fullRx * 0.66, bandH / 2 - 8);
  const houseCx = mob ? W * 0.38 : Math.min(W * 0.45, card.x - 24 - fullRx * 0.6);
  const houseCy = bandTop + bandH / 2;
  const houseRx = fullRx * (1 - 0.55 * ep.collapse);
  const houseRy = fullRy * (1 - 0.62 * ep.collapse);
  const innerCx = houseCx + fullRx * 0.06;
  const innerCy = houseCy;
  const innerRx = fullRx * 0.3 * (1 - 0.4 * ep.collapse);
  const innerRy = fullRy * 0.36 * (1 - 0.5 * ep.collapse);

  // Hero: ~6–7 cm in a ~1 m house (C1, C3, C23); swims out to the right in Ch 3 (C11).
  const heroL = Math.max(30, fullRx * 0.3);
  const heroX = innerCx - heroL * 0.05 + ep.exit * W * 0.75;
  // Swims out down-right, under the Tier 4 card and the Expedition panel rather than behind them.
  const heroY = innerCy + ep.exit * fullRy * 0.5;
  const mouthX = heroX + heroL * 0.2;
  const mouthY = heroY;
  const budX = heroX + heroL * 0.02;
  const budY = heroY - heroL * 0.15;

  // Ch 4: the camera follows the sinker; the floor rises to meet it at the end (time-lapse).
  const sinkerRx = houseRx;
  const sinkerRy = houseRy;
  const floorY = H + 60 + (bandBot - 14 - (H + 60)) * ep.floorRise;
  const sinkerX = houseCx;
  const sinkerY = houseCy + (floorY - sinkerRy * 0.7 - houseCy) * ep.floorRise;
  const diverX = Math.min(card.x - 40, houseCx + fullRx * 1.05);
  const diverRestY = houseCy - fullRy * 0.2;
  const diverY = bandBot + 40 + (bandTop - 40 - (bandBot + 40)) * ep.diverPass;
  const cucumberX = Math.min(card.x - 30, sinkerX + sinkerRx * (2.2 - 1.2 * ep.cucumberApproach));
  const cucumberY = floorY - 4;

  return {
    mob,
    houseCx,
    houseCy,
    houseRx,
    houseRy,
    innerCx,
    innerCy,
    innerRx,
    innerRy,
    screenX: houseCx - houseRx * 0.92,
    screenY: houseCy - houseRy * 0.2,
    heroX,
    heroY,
    heroL,
    mouthX,
    mouthY,
    budX,
    budY,
    sinkerX,
    sinkerY,
    sinkerRx,
    sinkerRy,
    floorY,
    diverX,
    diverY,
    diverRestY,
    cucumberX,
    cucumberY,
  };
}

function applyLarvaceanEval(ep: LarvaceanState, k: LarvaceanStateEval): void {
  ep.chapter = k.chapter;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + (k.depthM * 1025 * 9.81) / 101325;
  ep.houseZoom = k.houseZoom;
  ep.flow = k.flow;
  ep.clog = k.clog;
  ep.stomachFill = k.stomachFill;
  ep.exit = k.exit;
  ep.bud = k.bud;
  ep.collapse = k.collapse;
  ep.fall = k.fall;
  ep.darkness = k.darkness;
  ep.diverPass = k.diverPass;
  ep.floorRise = k.floorRise;
  ep.cucumberApproach = k.cucumberApproach;
  ep.palaceBadgeAlpha = k.palaceBadgeAlpha;
  ep.pumpBadgeAlpha = k.pumpBadgeAlpha;
  ep.wriggleBadgeAlpha = k.wriggleBadgeAlpha;
  ep.timeLapseAlpha = k.timeLapseAlpha;
  ep.phaseLabel = k.phaseLabel;
}

export function createLarvaceanState(anchorX: number, sceneWidthPx = 1280, sceneHeightPx = 800): LarvaceanState {
  const ep: LarvaceanState = {
    kind: 'larvacean_mucus_palace',
    elapsed: 0,
    duration: storyClockDuration('larvacean_mucus_palace', LARVACEAN_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    depthM: LARVACEAN_HERO_DEPTH_M,
    pressureAtm: 1,
    localTempC: 9,
    houseZoom: 0,
    flow: 0,
    clog: 0,
    stomachFill: 0,
    exit: 0,
    bud: 0,
    collapse: 0,
    fall: 0,
    darkness: 0,
    diverPass: 0,
    floorRise: 0,
    cucumberApproach: 0,
    palaceBadgeAlpha: 0,
    pumpBadgeAlpha: 0,
    wriggleBadgeAlpha: 0,
    timeLapseAlpha: 0,
    tailPhase: 0,
    heartPhase: 0,
    getawayTriggered: false,
    phaseLabel: '',
  };
  applyLarvaceanEval(ep, evaluateLarvaceanState(0));
  return ep;
}

export interface LarvaceanStepResult {
  chapterChanged: boolean;
  getawayFired: boolean;
}

export function stepLarvaceanEpisode(ep: LarvaceanState, dt: number): LarvaceanStepResult {
  const prevChapter = ep.chapter;
  const step = Math.max(0, dt);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + step);
  const storyT = getEpisodeStoryTime(ep);
  applyLarvaceanEval(ep, evaluateLarvaceanState(storyT));
  // C9: slow tail beat (~0.8 beats/s); no number on screen.
  ep.tailPhase += step * 0.8 * Math.PI * 2;
  ep.heartPhase += step * 1.1 * Math.PI * 2;
  ep.completed = ep.elapsed >= ep.duration;
  let getawayFired = false;
  if (!ep.getawayTriggered && storyT >= LARVACEAN_GETAWAY_SEC) {
    ep.getawayTriggered = true;
    getawayFired = true;
  }
  return { chapterChanged: ep.chapter !== prevChapter, getawayFired };
}

// ============================================================================
// Episode 23: Great Barrier Reef Mass Coral Spawning — "The Inverted Lunar Snowstorm"
// ============================================================================

export const CORAL_SPAWNING_DURATION_SEC = 122;
export const CORAL_ERUPT_SEC = 58.0;

function csClamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function csLerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function csSmoothstep(a: number, b: number, x: number): number {
  const t = csClamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

export interface CoralSpawningStateEval {
  chapter: 0 | 1 | 2 | 3;
  depthM: number;
  moonGlow: number;
  polypExtend: number;
  bundleSet: number;
  spawnSnow: number;
  fishSweep: number;
  surfaceSlick: number;
  planulaSettle: number;
  newPolypBud: number;
  lunarCueBadgeAlpha: number;
  bundlesSetBadgeAlpha: number;
  upwardSnowBadgeAlpha: number;
  newReefBadgeAlpha: number;
  timeLapseAlpha: number;
  phaseLabel: string;
}

/**
 * Pure C^0 state evaluator for Episode 23 at story-clock time `storyT` (0..122 s).
 * Chapters: Ch 0 [0..28), Ch 1 [28..56), Ch 2 [56..90), Ch 3 [90..122].
 */
export function evaluateCoralSpawningState(storyT: number): CoralSpawningStateEval {
  const t = csClamp(storyT, 0, CORAL_SPAWNING_DURATION_SEC);
  const chapter: 0 | 1 | 2 | 3 = t < 28 ? 0 : t < 56 ? 1 : t < 90 ? 2 : 3;

  const moonGlow = csSmoothstep(0.5, 9.0, t);
  const polypExtend = csLerp(0.18, 1.0, csSmoothstep(2.0, 14.0, t));
  const bundleSet =
    csSmoothstep(28.0, 44.0, t) * (1 - 0.85 * csSmoothstep(57.0, 68.0, t));
  const spawnSnow =
    csSmoothstep(56.5, 65.0, t) * (1 - 0.88 * csSmoothstep(92.0, 102.0, t));
  const fishSweep =
    csSmoothstep(68.0, 74.0, t) * (1 - csSmoothstep(84.0, 89.5, t));
  const surfaceSlick =
    csSmoothstep(88.0, 96.0, t) * (1 - 0.6 * csSmoothstep(106.0, 118.0, t));
  const timeLapseAlpha = csSmoothstep(98.0, 102.0, t);
  const planulaSettle = csSmoothstep(100.0, 113.0, t);
  const newPolypBud = csSmoothstep(112.0, 120.0, t);

  // Depth telemetry (0–12 m shallow reef): follows camera focus smoothly across chapters.
  let depthM = 8;
  if (t < 28) {
    depthM = csLerp(8, 7.5, csSmoothstep(0, 28, t));
  } else if (t < 56) {
    depthM = csLerp(7.5, 7, csSmoothstep(28, 56, t));
  } else if (t < 90) {
    depthM = csLerp(7, 2, csSmoothstep(58, 88, t));
  } else if (t < 103) {
    depthM = csLerp(2, 1, csSmoothstep(90, 98, t));
  } else {
    depthM = csLerp(1, 6, csSmoothstep(103, 115, t));
  }

  // Tier 3 transient story-beat badges (< 3.5 s each)
  const lunarCueBadgeAlpha = csSmoothstep(2.0, 2.5, t) * (1 - csSmoothstep(4.8, 5.4, t));
  const bundlesSetBadgeAlpha = csSmoothstep(30.0, 30.5, t) * (1 - csSmoothstep(32.8, 33.4, t));
  const upwardSnowBadgeAlpha = csSmoothstep(58.0, 58.5, t) * (1 - csSmoothstep(60.8, 61.4, t));
  const newReefBadgeAlpha = csSmoothstep(113.0, 113.5, t) * (1 - csSmoothstep(115.8, 116.4, t));

  const phaseLabel =
    chapter === 0
      ? 'Lunar Cue • 475 nm'
      : chapter === 1
        ? 'Setting • ~15–30 min'
        : chapter === 2
          ? 'Upward Snow • ~0.5 cm/s'
          : planulaSettle > 0.35
            ? 'Planula Settlement'
            : 'Surface Pink Slick';

  return {
    chapter,
    depthM,
    moonGlow,
    polypExtend,
    bundleSet,
    spawnSnow,
    fishSweep,
    surfaceSlick,
    planulaSettle,
    newPolypBud,
    lunarCueBadgeAlpha,
    bundlesSetBadgeAlpha,
    upwardSnowBadgeAlpha,
    newReefBadgeAlpha,
    timeLapseAlpha,
    phaseLabel,
  };
}

export interface CoralSpawningRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Pure Tier 4 card rect for Episode 23 (`Lunar & Spawn`, 136 px on desktop), shared by
 * rendering, `layoutXrayOrganPills` exclusions, and spotlight clearance.
 */
export function coralSpawningCardRect(w: number, h: number): CoralSpawningRect {
  if (isLandscapePhone(w, h)) {
    const cw = 116;
    const ch = 132;
    return { x: w - cw - 12, y: landscapePhoneRightCardY(h, ch), w: cw, h: ch };
  }
  const mob = w < 700;
  const cw = mob ? 104 : 136;
  return { x: w - cw - (mob ? 12 : 16), y: mob ? 116 : 264, w: cw, h: mob ? 128 : 146 };
}

export interface CoralSpawningActorScreenCoords {
  mob: boolean;
  waterlineY: number;
  moonX: number;
  moonY: number;
  colonyX: number;
  colonyY: number;
  colonyRx: number;
  colonyRy: number;
  polypX: number;
  polypY: number;
  bundleX: number;
  bundleY: number;
  fishX: number;
  fishY: number;
  slickX: number;
  slickY: number;
  planulaX: number;
  planulaY: number;
  basalPlateX: number;
  basalPlateY: number;
}

/**
 * Pure screen-space layout for Episode 23 (shared by renderer, hit-testing, spotlights, and tests).
 */
export function computeCoralSpawningActorScreenCoords(
  ep: Pick<CoralSpawningState, 'chapter' | 'spawnSnow' | 'fishSweep' | 'planulaSettle'>,
  w: number,
  h: number
): CoralSpawningActorScreenCoords {
  const W = Math.max(320, w);
  const H = Math.max(320, h);
  const mob = W < 640;
  const card = coralSpawningCardRect(W, H);
  const topInset = 104;
  const bottomInset = W > 768 ? 190 : 380;
  const bandBot = Math.max(topInset + 140, H - bottomInset);

  const waterlineY = Math.round(topInset + (bandBot - topInset) * 0.14);
  const moonX = Math.round(W * (mob ? 0.54 : 0.62));
  const moonY = Math.round(Math.max(54, waterlineY - 48));

  const colonyX = Math.round(mob ? W * 0.42 : Math.min(W * 0.46, card.x - 180));
  const colonyY = Math.round(bandBot - (mob ? 34 : 44));
  const colonyRx = Math.round(Math.min(W * 0.34, mob ? 135 : 220));
  const colonyRy = Math.round(mob ? 66 : 92);

  // Hero close-up polyp perched on the upper-center staghorn tip
  const polypX = colonyX + Math.round(colonyRx * 0.14);
  const polypY = colonyY - Math.round(colonyRy * 0.86);

  // Featured rising egg-sperm bundle (moves up cleanly in Ch 3)
  const bundleX = polypX - Math.round(colonyRx * 0.16);
  const bundleY = Math.round(
    csLerp(polypY - 12, waterlineY + (polypY - waterlineY) * 0.36, ep.spawnSnow)
  );

  // Nocturnal reef fish (cardinalfish) darting in during Ch 3
  const fishX = Math.round(
    csLerp(card.x - 42, colonyX + colonyRx * 0.55, ep.fishSweep)
  );
  const fishY = Math.round(csLerp(polypY - 38, waterlineY + 62, 0.45));

  // Surface pink slick (Ch 4)
  const slickX = colonyX;
  const slickY = waterlineY + 6;

  // Settling ciliated planula larva (Ch 4)
  const basalPlateX = Math.round(colonyX + colonyRx * 0.52);
  const basalPlateY = Math.round(bandBot - 16);
  const planulaX = Math.round(csLerp(colonyX + colonyRx * 0.28, basalPlateX, ep.planulaSettle));
  const planulaY = Math.round(
    csLerp(waterlineY + 26, basalPlateY - 14, ep.planulaSettle)
  );

  return {
    mob,
    waterlineY,
    moonX,
    moonY,
    colonyX,
    colonyY,
    colonyRx,
    colonyRy,
    polypX,
    polypY,
    bundleX,
    bundleY,
    fishX,
    fishY,
    slickX,
    slickY,
    planulaX,
    planulaY,
    basalPlateX,
    basalPlateY,
  };
}

function applyCoralSpawningEval(ep: CoralSpawningState, k: CoralSpawningStateEval): void {
  ep.chapter = k.chapter;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + k.depthM / 10;
  ep.moonGlow = k.moonGlow;
  ep.polypExtend = k.polypExtend;
  ep.bundleSet = k.bundleSet;
  ep.spawnSnow = k.spawnSnow;
  ep.fishSweep = k.fishSweep;
  ep.surfaceSlick = k.surfaceSlick;
  ep.planulaSettle = k.planulaSettle;
  ep.newPolypBud = k.newPolypBud;
  ep.lunarCueBadgeAlpha = k.lunarCueBadgeAlpha;
  ep.bundlesSetBadgeAlpha = k.bundlesSetBadgeAlpha;
  ep.upwardSnowBadgeAlpha = k.upwardSnowBadgeAlpha;
  ep.newReefBadgeAlpha = k.newReefBadgeAlpha;
  ep.timeLapseAlpha = k.timeLapseAlpha;
  ep.phaseLabel = k.phaseLabel;
}

export function createCoralSpawningState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): CoralSpawningState {
  const ep: CoralSpawningState = {
    kind: 'coral_spawning',
    elapsed: 0,
    duration: storyClockDuration('coral_spawning', CORAL_SPAWNING_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    depthM: 8,
    pressureAtm: 1.8,
    localTempC: 27,
    moonGlow: 0,
    polypExtend: 0.18,
    bundleSet: 0,
    spawnSnow: 0,
    fishSweep: 0,
    surfaceSlick: 0,
    planulaSettle: 0,
    newPolypBud: 0,
    lunarCueBadgeAlpha: 0,
    bundlesSetBadgeAlpha: 0,
    upwardSnowBadgeAlpha: 0,
    newReefBadgeAlpha: 0,
    timeLapseAlpha: 0,
    polypPhase: 0,
    eruptTriggered: false,
    phaseLabel: '',
  };
  applyCoralSpawningEval(ep, evaluateCoralSpawningState(0));
  return ep;
}

export interface CoralSpawningStepResult {
  chapterChanged: boolean;
  eruptFired: boolean;
}

export function stepCoralSpawningEpisode(
  ep: CoralSpawningState,
  dt: number
): CoralSpawningStepResult {
  const prevChapter = ep.chapter;
  const step = Math.max(0, dt);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + step);
  const storyT = getEpisodeStoryTime(ep);
  applyCoralSpawningEval(ep, evaluateCoralSpawningState(storyT));
  ep.polypPhase += step * 1.4;
  ep.completed = ep.elapsed >= ep.duration;
  let eruptFired = false;
  if (!ep.eruptTriggered && storyT >= CORAL_ERUPT_SEC) {
    ep.eruptTriggered = true;
    eruptFired = true;
  }
  return { chapterChanged: ep.chapter !== prevChapter, eruptFired };
}

// ============================================================================
// Episode 24: Bottlenose Dolphin — "The Mud-Ring Net"
// ============================================================================

export const DOLPHIN_MUD_RING_DURATION_SEC = 156;
export const DOLPHIN_REAL_LEAP_START_SEC = 82.0;
export const DOLPHIN_REAL_LEAP_DURATION_SEC = 0.35;
export const DOLPHIN_REWIND_START_SEC = 86.5;
export const DOLPHIN_SLOWMO_START_SEC = 89.5;
export const DOLPHIN_SLOWMO_END_SEC = 113.5;

function dmClamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function dmLerp(a: number, b: number, t: number): number {
  return a + (b - a) * dmClamp(t, 0, 1);
}

function dmSmooth(a: number, b: number, x: number): number {
  const t = dmClamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

export interface DolphinSnapEval {
  strikeU: number;
  /** 0..1 horizontal progress across the silt curtain. */
  mulletArcX: number;
  /** 0..1 normalized parabolic height above the waterline (peaks at ~0.52). */
  mulletArcY: number;
  /** Mullet body pitch (rad; negative = climbing, positive = diving). */
  mulletPitchRad: number;
  /** 0..1 catcher surge above the surface. */
  catcherSurge: number;
  /** 0..1 catcher lower-jaw gape (opens wide then snaps shut at u ~0.78). */
  jawOpen: number;
  /** True once the mid-air snap has closed on the mullet (u >= 0.78). */
  caught: boolean;
  /** 0..1 surface-break splash intensity. */
  splashAmp: number;
}

/**
 * Pure zero-buffer parametric evaluator for the < 0.4 s airborne mullet leap & mid-air catcher jaw snap,
 * shared identically by Ch 3 Beat A (1.0x Real Speed), Beat B (Rewind Scrub), and Beat C (Slow-Mo Replay).
 */
export function evaluateDolphinSnap(strikeU: number): DolphinSnapEval {
  const u = dmClamp(strikeU, 0, 1);
  const easedX = u * u * (3 - 2 * u);
  const mulletArcX = dmClamp(easedX * 1.04, 0, 1);
  // Parabolic arc above the waterline, intercepted at u = 0.78 by the catcher's jaws
  const arcRaw = Math.max(0, 4 * u * (1 - u));
  const mulletArcY = u < 0.78 ? arcRaw : dmLerp(arcRaw, 0.28, dmSmooth(0.78, 1.0, u));
  const mulletPitchRad = dmLerp(-0.78, 0.56, u);

  // Catcher surges up from outside the wall to meet the mullet at u = 0.78, then drops cleanly back to waterline
  const surgeUp = dmSmooth(0.18, 0.74, u);
  const surgeBack = dmSmooth(0.84, 1.0, u);
  const catcherSurge = dmClamp(surgeUp * (1 - surgeBack), 0, 1);

  // Jaws open wide (0.95) on approach, then snap shut (0.95 -> 0.04) at u = 0.72..0.82
  const openRamp = dmSmooth(0.10, 0.42, u) * 0.95;
  const snapClose = dmSmooth(0.72, 0.82, u);
  const jawOpen = dmClamp(openRamp * (1 - 0.96 * snapClose), 0.04, 0.95);

  const exitSplash = Math.exp(-Math.pow((u - 0.14) / 0.09, 2));
  const snapSplash = Math.exp(-Math.pow((u - 0.78) / 0.10, 2));
  return {
    strikeU: u,
    mulletArcX,
    mulletArcY,
    mulletPitchRad,
    catcherSurge,
    jawOpen,
    caught: u >= 0.78,
    splashAmp: dmClamp(Math.max(exitSplash * 0.75, snapSplash), 0, 1),
  };
}

export interface DolphinMudRingStateEval {
  chapter: 0 | 1 | 2 | 3;
  depthM: number;
  ringSpin: number;
  siltWall: number;
  ringDiameterM: number;
  catcherReady: number;
  ch3Beat: DolphinMudRingCh3Beat;
  strikeU: number;
  rewindFlash: number;
  slowMoBlend: number;
  settleProgress: number;
  mulletCaught: number;
  stomachFill: number;
  podRoleLabel: string;
  ringStageLabel: string;
  ringMakerBadgeAlpha: number;
  catcherReadyBadgeAlpha: number;
  rareSkillBadgeAlpha: number;
  phaseLabel: string;
}

/**
 * Deterministic C0-continuous storyboard evaluator for Episode 24 (Bottlenose Dolphin).
 * Chapter boundaries: [40, 80, 118], end 156 s (1:1 with DESIGN.md §10).
 */
export function evaluateDolphinMudRingState(storyT: number): DolphinMudRingStateEval {
  const t = dmClamp(storyT, 0, DOLPHIN_MUD_RING_DURATION_SEC);
  const chapter: 0 | 1 | 2 | 3 = t < 40 ? 0 : t < 80 ? 1 : t < 118 ? 2 : 3;

  // Shallow Florida Bay carbonate bank depth: 0.7 m cruising -> 0.5 m circling/bank -> 0.6 m settle
  const depthM = dmLerp(
    dmLerp(0.7, 0.5, dmSmooth(36, 46, t)),
    0.6,
    dmSmooth(115, 126, t)
  );

  // Ch 2 ring-maker spin & rising silt wall (~8.0 m mean ring diameter)
  const spinUp = dmSmooth(40.5, 48.0, t);
  const spinDown = dmSmooth(80.0, 84.0, t);
  const ringSpin = dmClamp(spinUp * (1 - spinDown), 0, 1);

  const wallUp = dmSmooth(42.0, 74.0, t);
  const wallSettle = dmSmooth(118.0, 134.0, t);
  const siltWall = dmClamp(wallUp * (1 - 0.96 * wallSettle), 0, 1);
  const ringDiameterM = dmClamp(wallUp * 8.0, 0, 8.0);

  // Catcher readiness ramps at end of Ch 2 into Ch 3, eases in Ch 4
  const catcherReady = dmClamp(
    dmSmooth(64.0, 79.0, t) * (1 - dmSmooth(132.0, 146.0, t)),
    0,
    1
  );

  // Ch 3 High-Speed Replay (80..118 s)
  let ch3Beat: DolphinMudRingCh3Beat = 'none';
  let strikeU = 0;
  let rewindFlash = 0;
  let slowMoBlend = 0;

  if (t >= 80 && t < 118) {
    if (t < 82.0) {
      ch3Beat = 'none';
      strikeU = 0;
    } else if (t < 82.35) {
      // Beat A: 1.0x Real Speed (0.35 s)
      ch3Beat = 'real_speed';
      strikeU = dmClamp((t - 82.0) / 0.35, 0, 1);
    } else if (t < 86.5) {
      // Beat A aftermath hold (4.15 s >= 2.0 s)
      ch3Beat = 'real_speed';
      strikeU = 1;
    } else if (t < 89.5) {
      // Beat B: Smooth rewind scrub (u: 1 -> 0)
      ch3Beat = 'rewind';
      const rw = dmClamp((t - 86.5) / 3.0, 0, 1);
      strikeU = 1 - rw;
      rewindFlash = Math.sin(rw * Math.PI);
    } else if (t < 113.5) {
      // Beat C: Slow-Mo Replay (24.0 s)
      ch3Beat = 'slow_mo';
      strikeU = dmClamp((t - 89.5) / 24.0, 0, 1);
      slowMoBlend = dmSmooth(89.5, 90.4, t);
    } else {
      // Beat D: Clean C0 live settle (113.5..118.0 s)
      ch3Beat = 'live_settle';
      strikeU = 1;
      slowMoBlend = 1 - dmSmooth(113.5, 117.2, t);
    }
  } else if (t >= 118) {
    strikeU = 1;
  }

  const settleProgress = dmSmooth(118.0, 152.0, t);

  // Mullet caught count: 1 after Beat A/C snap, 2 more in Ch 4 -> total 3
  let mulletCaught = 0;
  if (t >= 82.27 && t < 86.5) mulletCaught = 1;
  else if (t >= 86.5 && t < 89.5) mulletCaught = strikeU >= 0.78 ? 1 : 0;
  else if (t >= 89.5 && t < 118) mulletCaught = strikeU >= 0.78 ? 1 : 0;
  else if (t >= 118) {
    mulletCaught = t >= 134 ? 3 : t >= 124 ? 2 : 1;
  }

  const stomachFill = dmClamp(mulletCaught / 3, 0, 1);

  const podRoleLabel =
    chapter === 0
      ? 'Scouting Pod'
      : chapter === 1
        ? 'Ring-Maker + 3'
        : chapter === 2
          ? 'Perimeter Catchers'
          : 'Pod Regrouping';

  const ringStageLabel =
    chapter === 0
      ? 'Forming'
      : chapter === 1
        ? ringDiameterM < 0.5
          ? 'Forming...'
          : `Whipped (~${ringDiameterM.toFixed(1)} m)`
        : chapter === 2
          ? 'Closed (~8.0 m)'
          : settleProgress > 0.45
            ? 'Settling'
            : 'Fading (~8.0 m)';

  // Tier 3 transient badges (< 4 s each) placed early in each chapter so chapter jumps see them
  const badgeWindow = (start: number, end: number) =>
    dmSmooth(start, start + 0.45, t) * (1 - dmSmooth(end - 0.55, end, t));

  const ringMakerBadgeAlpha = badgeWindow(40.5, 44.2);
  const catcherReadyBadgeAlpha = badgeWindow(46.5, 50.2);
  const rareSkillBadgeAlpha = badgeWindow(119.5, 123.3);

  const phaseLabel =
    chapter === 0
      ? '1 · The Chalky Shallows'
      : chapter === 1
        ? '2 · Whip Up the Wall'
        : chapter === 2
          ? ch3Beat === 'slow_mo'
            ? '3 · Airborne Leap! (Slow-Mo)'
            : '3 · Airborne Leap!'
          : '4 · Share & Settle';

  return {
    chapter,
    depthM,
    ringSpin,
    siltWall,
    ringDiameterM,
    catcherReady,
    ch3Beat,
    strikeU,
    rewindFlash,
    slowMoBlend,
    settleProgress,
    mulletCaught,
    stomachFill,
    podRoleLabel,
    ringStageLabel,
    ringMakerBadgeAlpha,
    catcherReadyBadgeAlpha,
    rareSkillBadgeAlpha,
    phaseLabel,
  };
}

export interface DolphinHuntRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Pure Tier 4 card rect for Episode 24 (`MUD-RING HUNT`, 148 px desktop / 108 px mobile),
 * shared by rendering, `layoutXrayOrganPills` exclusions, and spotlight clearance.
 */
export function dolphinHuntCardRect(w: number, h: number): DolphinHuntRect {
  if (isLandscapePhone(w, h)) {
    const cw = 120;
    const ch = 148;
    return { x: w - cw - 12, y: landscapePhoneRightCardY(h, ch), w: cw, h: ch };
  }
  const mob = w < 700;
  const cw = mob ? 112 : 148;
  return { x: w - cw - (mob ? 12 : 16), y: mob ? 116 : 264, w: cw, h: mob ? 148 : 156 };
}

export interface DolphinMudRingActorScreenCoords {
  mob: boolean;
  waterlineY: number;
  seafloorY: number;
  ringX: number;
  ringY: number;
  ringRx: number;
  ringRy: number;
  heroX: number;
  heroY: number;
  catcherX: number;
  catcherY: number;
  mulletX: number;
  mulletY: number;
  siltX: number;
  siltY: number;
}

/**
 * Pure C0-continuous screen-space layout for Episode 24 (shared by renderer, hit-testing, spotlights, and tests).
 */
export function computeDolphinMudRingActorScreenCoords(
  ep: Pick<DolphinMudRingState, 'elapsed' | 'chapter' | 'ringSpin' | 'siltWall' | 'ch3Beat' | 'strikeU' | 'slowMoBlend' | 'settleProgress'>,
  w: number,
  h: number
): DolphinMudRingActorScreenCoords {
  const W = Math.max(320, w);
  const H = Math.max(320, h);
  const mob = W < 640;
  const card = dolphinHuntCardRect(W, H);
  const topInset = 104;
  const bottomInset = W > 768 ? 190 : 380;
  const bandBot = Math.max(topInset + 160, H - bottomInset);

  // Split-screen waterline sits high enough for sky leaps while keeping the bank visually knee-deep (< 1 m)
  const waterlineY = Math.round(topInset + (bandBot - topInset) * 0.48);
  const seafloorY = Math.round(Math.min(bandBot - (mob ? 14 : 18), waterlineY + (mob ? 72 : 96)));

  const ringX = Math.round(mob ? W * 0.44 : Math.min(W * 0.46, card.x - 190));
  const ringY = Math.round(dmLerp(waterlineY, seafloorY, 0.56));
  const ringRx = Math.round(Math.min(W * 0.30, mob ? 108 : 184));
  const ringRy = Math.round(mob ? 30 : 44);

  // Hero Ring-Maker Dolphin: cruises left in Ch 1, circles the mud ring in Ch 2, regroups in Ch 4
  const heroBaseX = ringX - Math.round(ringRx * 0.56);
  const heroBaseY = Math.round(dmLerp(waterlineY, seafloorY, 0.54));
  const heroReplayX = ringX - Math.round(ringRx * 0.72);
  const heroReplayY = Math.round(dmLerp(waterlineY, seafloorY, 0.62));
  // Smooth C0 replayBlend (0 -> 1 over 80..82 s, 1 during 82..113.5 s, 1 -> 0 over 113.5..118 s)
  const storyT = getEpisodeStoryTime({ kind: 'dolphin_mud_ring', elapsed: ep.elapsed });
  const zoomT = dmClamp(dmSmooth(78.0, 80.5, storyT) * (1 - ep.settleProgress), 0, 1);
  const heroX = Math.round(dmLerp(heroBaseX, heroReplayX, zoomT));
  const heroY = Math.round(dmLerp(heroBaseY, heroReplayY, zoomT));
  const replayBlend = dmClamp(
    dmSmooth(80.0, 82.0, storyT) * (1 - dmSmooth(113.5, 118.0, storyT)),
    0,
    1
  );

  // Catcher Podmate: stationed on right perimeter, surges above waterline during Ch 3 replay
  const snap = evaluateDolphinSnap(ep.strikeU);
  const catcherBaseX = ringX + Math.round(ringRx * 0.74);
  const catcherBaseY = Math.round(dmLerp(waterlineY, seafloorY, 0.38));
  const catcherSnapY = waterlineY - snap.catcherSurge * (mob ? 34 : 52);
  const catcherX = catcherBaseX;
  const catcherY = Math.round(dmLerp(catcherBaseY, catcherSnapY, replayBlend));

  // Leaping Mullet: inside the ring over the mud bank, arcing over the silt wall in Ch 3
  const mulletStartX = ringX + Math.round(ringRx * 0.16);
  const mulletEndX = catcherX - (mob ? 22 : 30);
  const mulletStartY = Math.round(dmLerp(waterlineY, seafloorY, 0.44));
  const mulletLeapPeak = mob ? 56 : 86;
  const mulletReplayX = dmLerp(mulletStartX, mulletEndX, snap.mulletArcX);
  const mulletReplayY =
    waterlineY - snap.mulletArcY * mulletLeapPeak + (1 - Math.min(1, snap.mulletArcY * 3)) * 14;
  const mulletX = Math.round(dmLerp(mulletStartX, mulletReplayX, replayBlend));
  const mulletY = Math.round(dmLerp(mulletStartY, mulletReplayY, replayBlend));

  // Carbonate Mud Curtain: rises between ring center and catcher
  const siltX = ringX + Math.round(ringRx * 0.34);
  const siltY = Math.round(dmLerp(seafloorY - 12, waterlineY + 18, Math.max(0.25, ep.siltWall)));

  return {
    mob,
    waterlineY,
    seafloorY,
    ringX,
    ringY,
    ringRx,
    ringRy,
    heroX,
    heroY,
    catcherX,
    catcherY,
    mulletX,
    mulletY,
    siltX,
    siltY,
  };
}

function applyDolphinMudRingEval(ep: DolphinMudRingState, k: DolphinMudRingStateEval): void {
  ep.chapter = k.chapter;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + k.depthM / 10;
  ep.ringSpin = k.ringSpin;
  ep.siltWall = k.siltWall;
  ep.ringDiameterM = k.ringDiameterM;
  ep.catcherReady = k.catcherReady;
  ep.ch3Beat = k.ch3Beat;
  ep.strikeU = k.strikeU;
  ep.rewindFlash = k.rewindFlash;
  ep.slowMoBlend = k.slowMoBlend;
  ep.settleProgress = k.settleProgress;
  ep.mulletCaught = k.mulletCaught;
  ep.stomachFill = k.stomachFill;
  ep.podRoleLabel = k.podRoleLabel;
  ep.ringStageLabel = k.ringStageLabel;
  ep.ringMakerBadgeAlpha = k.ringMakerBadgeAlpha;
  ep.catcherReadyBadgeAlpha = k.catcherReadyBadgeAlpha;
  ep.rareSkillBadgeAlpha = k.rareSkillBadgeAlpha;
  ep.phaseLabel = k.phaseLabel;
}

export function createDolphinMudRingState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): DolphinMudRingState {
  const ep: DolphinMudRingState = {
    kind: 'dolphin_mud_ring',
    elapsed: 0,
    duration: storyClockDuration('dolphin_mud_ring', DOLPHIN_MUD_RING_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    depthM: 0.7,
    pressureAtm: 1.07,
    localTempC: 26.0,
    ringSpin: 0,
    siltWall: 0,
    ringDiameterM: 0,
    catcherReady: 0,
    ch3Beat: 'none',
    strikeU: 0,
    rewindFlash: 0,
    slowMoBlend: 0,
    settleProgress: 0,
    mulletCaught: 0,
    stomachFill: 0,
    podRoleLabel: 'Scouting Pod',
    ringStageLabel: 'Forming',
    ringMakerBadgeAlpha: 0,
    catcherReadyBadgeAlpha: 0,
    rareSkillBadgeAlpha: 0,
    swimPhase: 0,
    realSnapTriggered: false,
    slowSnapTriggered: false,
    ch4CatchesTriggered: 0,
    phaseLabel: '',
  };
  applyDolphinMudRingEval(ep, evaluateDolphinMudRingState(0));
  return ep;
}

export interface DolphinMudRingStepResult {
  chapterChanged: boolean;
  realSnapFired: boolean;
  slowSnapFired: boolean;
  ch4CatchFired: boolean;
}

export function stepDolphinMudRingEpisode(
  ep: DolphinMudRingState,
  dt: number
): DolphinMudRingStepResult {
  const prevChapter = ep.chapter;
  const step = Math.max(0, dt);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + step);
  const storyT = getEpisodeStoryTime(ep);
  applyDolphinMudRingEval(ep, evaluateDolphinMudRingState(storyT));
  ep.swimPhase += step * (2.6 + ep.ringSpin * 2.4);
  ep.completed = ep.elapsed >= ep.duration;

  let realSnapFired = false;
  if (!ep.realSnapTriggered && ep.ch3Beat === 'real_speed' && ep.strikeU >= 0.78) {
    ep.realSnapTriggered = true;
    realSnapFired = true;
  }
  let slowSnapFired = false;
  if (!ep.slowSnapTriggered && ep.ch3Beat === 'slow_mo' && ep.strikeU >= 0.78) {
    ep.slowSnapTriggered = true;
    slowSnapFired = true;
  }
  let ch4CatchFired = false;
  if (ep.chapter === 3) {
    const expectedCh4 = ep.mulletCaught > 1 ? ep.mulletCaught - 1 : 0;
    if (expectedCh4 > ep.ch4CatchesTriggered) {
      ep.ch4CatchesTriggered = expectedCh4;
      ch4CatchFired = true;
    }
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    realSnapFired,
    slowSnapFired,
    ch4CatchFired,
  };
}
