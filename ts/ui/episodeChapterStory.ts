import type { OceanAudio } from '../audio.js';
import type { NarrationCueId } from '../narrator.js';
import { SOUND_CUES, episodeChapterCues } from '../soundscape.js';
import type { HudController } from './controllers.js';
import type { SimulationState } from '../types.js';

export interface ChapterStoryHost {
  readonly state: SimulationState;
  readonly hud: HudController;
  readonly audio: OceanAudio;
  narrate(cueId: NarrationCueId): void;
  addPopup(x: number, depth: number, text: string, color?: string): void;
  emitSparkles(x: number, depth: number, color?: string, count?: number): void;
}

/** Triggers chapter-specific story cards, voiceover narration, SFX, and callout popups for the active episode. */
export function announceEpisodeChapter(host: ChapterStoryHost, chapter: 0 | 1 | 2 | 3): void {
  const ep = host.state.episode;
  if (!ep || ep.lastChapterAnnounced === chapter) return;
  ep.lastChapterAnnounced = chapter;

  const epCue: NarrationCueId =
    ep.kind === 'orca_wave_wash' && chapter === 3 && ep.outcome === 'capture'
      ? 'orca_wave_wash_ch3_capture'
      : (`${ep.kind}_ch${chapter}` as NarrationCueId);
  host.narrate(epCue);
  for (const cue of episodeChapterCues(ep, chapter)) {
    host.audio.playCue(SOUND_CUES[cue].audioMethod);
  }

  if (ep.kind === 'brinicle') {
    if (chapter === 0) {
      host.hud.setStory(
        '🧊',
        'BRINICLE CH 1/4 • SALTY BRINE REJECTION',
        'Super-Cold -6.2°C Brine Squeezes Out of Freezing Ice!',
        'When polar air at -22°C freezes the sea surface, pure ice crystals push out all salt! The concentrated salty water stays liquid past -6°C—just like salt melting winter roads—and sinks heavily downward.'
      );
    } else if (chapter === 1) {
      host.hud.setStory(
        '❄️',
        'BRINICLE CH 2/4 • HOLLOW ICE CHIMNEY GROWS',
        'Flash-Freezing a Crystal Icicle Under the Sea!',
        'As dense -6.2°C liquid brine plunges down the water column, it freezes surrounding -1.9°C seawater around its edges into a fragile hollow ice chimney—while agile icefish peel sideways out of its path!'
      );
    } else if (chapter === 2) {
      host.emitSparkles(ep.anchorX, ep.shelfDepth - 2, '#74f2ff', 24);
      host.addPopup(ep.anchorX, ep.shelfDepth - 14, 'SEABED TOUCHDOWN! 🧊', '#74f2ff');
      host.hud.setStory(
        '⚡',
        'BRINICLE CH 3/4 • SEABED FROST RIVER!',
        'The Icicle Hits the Seafloor at 85 Meters!',
        'Because sinking brine is denser than seawater, it hugs the rocky bottom and spreads outward like an icy fog—creating an underwater "icicle of death" frost web across the shelf!'
      );
    } else {
      host.hud.setStory(
        '⭐',
        'BRINICLE CH 4/4 • FROST WEB & SCIENCE HOOK',
        'Freezing-Point Depression in Real Polar Oceans!',
        'Slow benthic sea stars and urchins caught inside the frost web become coated in crystalline ice halos, while our swift Weddell Seal and swimming fish glide cleanly above it!'
      );
    }
  } else if (ep.kind === 'whalefall') {
    if (chapter === 0) {
      host.hud.setStory(
        '🐋',
        'WHALE FALL CH 1/4 • SURFACE POD VIGIL (DAY 1)',
        'Caring Pod Mates Prop Up a Weakened Elder for a Final Breath',
        'In real polar oceans, Sperm Whales—alongside Orcas and Pilot Whales—exhibit epimeletic ("caregiving") behavior—gently supporting a failing pod member at the surface before letting it slip peacefully toward the abyss.'
      );
    } else if (chapter === 1) {
      host.addPopup(ep.anchorX, ep.seafloorDepth - 28, 'WEEKS 1–6 • 2,000 YEARS OF FOOD! 🦈', '#fbcfe8');
      host.hud.setStory(
        '🦈',
        'WHALE FALL CH 2/4 • MOBILE SCAVENGERS (WEEKS 1–6)',
        'One Giant Delivers 2,000 Years of Food to the Barren Abyss!',
        'Resting at 2,200 m (221 atm), scent ribbons drift down-current—drawing Sleeper Sharks, knot-tying Hagfish, Rattail Fish, and Giant Deep-Sea Isopods across miles of pitch-black seabed!'
      );
    } else if (chapter === 2) {
      host.emitSparkles(ep.anchorX, ep.seafloorDepth - 10, '#f43f5e', 20);
      host.addPopup(ep.anchorX, ep.seafloorDepth - 30, 'MONTHS 2–12 • OSEDAX BONE-EATERS! 🌺', '#fda4af');
      host.hud.setStory(
        '🌺',
        'WHALE FALL CH 3/4 • BONE-EATER BLOOM (MONTHS 2–12)',
        'Crimson "Zombie Worms" Eat Solid Bone Without a Mouth!',
        'Once the articulated ivory skeleton is bare, feathery red Osedax worms sprout across the ribs and spine—sending acid-secreting green roots and symbiotic bacteria deep into bone lipids!'
      );
    } else {
      host.emitSparkles(ep.anchorX, ep.seafloorDepth - 12, '#fde047', 22);
      host.addPopup(ep.anchorX, ep.seafloorDepth - 32, 'YEAR 5+ • SULFOPHILIC REEF! ✨', '#fef08a');
      host.hud.setStory(
        '✨',
        'WHALE FALL CH 4/4 • SULFOPHILIC REEF (YEARS 2–5+)',
        'A Glowing Chemosynthetic Deep-Sea City for 50+ Years!',
        'Five years later, anaerobic bacteria convert deep bone marrow into hydrogen sulfide—powering glowing golden-white mats, deep-sea clams, crabs, and octopuses with zero sunlight!'
      );
    }
  } else if (ep.kind === 'dvm') {
    if (chapter === 0) {
      host.hud.setStory(
        '🌅',
        'MIGRATION CH 1/4 • POLAR DUSK (20:30)',
        'Daytime Hunters Settle In—The Hidden City Wakes Up!',
        'As the polar equinox sun dips behind the ice, visual daytime predators like penguins and leopard seals settle in to snooze. Down at 580 m, the dim comfort-light band (isolume) starts climbing!'
      );
    } else if (chapter === 1) {
      host.addPopup(ep.anchorX, ep.isolumeDepthM - 16, '540 m LIVING ELEVATOR RISING! 🌌', '#818cf8');
      host.hud.setStory(
        '🌌',
        'MIGRATION CH 2/4 • THE RISING WAVE (22:10)',
        'Earth’s Largest Daily Migration Climbs Toward the Stars!',
        'Billions of krill, lanternfish, glass squids, and comb jellies ride the rising twilight contour together—hundreds of meters upward to feast under the cover of darkness!'
      );
    } else if (chapter === 2) {
      host.addPopup(ep.anchorX, ep.isolumeDepthM - 14, 'PHANTOM SEAFLOOR • WWII SONAR MYSTERY! 📡', '#38e8ff');
      host.hud.setStory(
        '📡',
        'MIGRATION CH 3/4 • PHANTOM SEAFLOOR (00:30)',
        'Glowing Belly Lights & a Moving "False Ocean Floor"!',
        'Under starlight, lanternfish match the sky with glowing belly photophores while penguins, leopard seals, and vertical-bobbing Sperm Whales snooze above! Their packed swim bladders bounce sonar back like solid rock!'
      );
    } else {
      host.addPopup(ep.anchorX, ep.isolumeDepthM - 12, 'POLAR DAWN • BACK TO THE DARK! ☀️', '#fde047');
      host.hud.setStory(
        '🌅',
        'MIGRATION CH 4/4 • PRE-DAWN RETREAT (04:15)',
        'First Light Wakes the Predators—Dive Back to 580 Meters!',
        'As pale polar dawn breaks and surface hunters stir awake, the entire living city flips downward and races back into the protective dark of the Twilight Zone until tomorrow night!'
      );
    }
  } else if (ep.kind === 'bubble_net') {
    if (chapter === 0) {
      host.hud.setStory(
        '🫧',
        'BUBBLE NET CH 1/4 • SPIRAL DIVE',
        'Three Cooperating Humpbacks Corral the Krill Swarm!',
        'Off the Antarctic Peninsula, a three-whale pod dives in a tightening downward spiral around scattered krill—setting up a three-dimensional acoustic trap in open water.'
      );
    } else if (chapter === 1) {
      host.addPopup(ep.anchorX, ep.baitballDepthM - 6, 'BOYLE’S LAW • 6× VOLUME EXPANSION! 🫧', '#38bdf8');
      host.hud.setStory(
        '🌀',
        'BUBBLE NET CH 2/4 • BUBBLE CURTAIN',
        'Fifty Meters Down, Boyle’s Law Turns Air Into Walls!',
        'The lead whale exhales a rising ring of air at 52 m. As falling pressure lifts every bubble skyward, it expands roughly 6× in volume—forming a glittering wall krill refuse to cross!'
      );
    } else if (chapter === 2) {
      host.addPopup(ep.anchorX, 24, '120 dB TRUMPET CALL + 80° SCOOP LUNGE! 🎺', '#7dd3fc');
      host.hud.setStory(
        '🎺',
        'BUBBLE NET CH 3/4 • VERTICAL LUNGE',
        'Pod Mates Seal the Floor as the Lead Giant Scoops the Swarm!',
        'A 120-decibel blast pins the krill inside the net floor guarded by pod mates—while the lead humpback rockets upward with an 80° gaping jaw and accordion pleats to engulf the entire swarm!'
      );
    } else {
      host.addPopup(ep.anchorX, 18, 'SUBMERGED FILTER • 15,000 GAL OUT, KRILL TRAPPED! 🐋', '#fef08a');
      host.hud.setStory(
        '🧬',
        'BUBBLE NET CH 4/4 • BALEEN FILTER',
        'Submerged Underwater: Water Out, Krill Trapped on Baleen!',
        'Clamping its jaws around 15,000 gallons of krill-rich water, the whale submerges beneath the waves and presses its tongue upward—straining water out while trapping krill on keratin baleen!'
      );
    }
  } else if (ep.kind === 'orca_wave_wash') {
    if (chapter === 0) {
      host.hud.setStory(
        '👁️',
        'WAVE WASH CH 1/4 • PACK-ICE SCOUT',
        'Type B1 Orca Spy-Hops Beside the Pack-Ice Floe!',
        'Viewed from above, a Type B1 killer whale rises vertically to spot a Weddell seal resting on a turquoise-rimmed ice floe, pulsing underwater calls to align its pod!'
      );
    } else if (chapter === 1) {
      host.addPopup(ep.anchorX - 110, 0, '4-ABREAST CONSTRUCTIVE WAVE! 🌊', '#22d3ee');
      host.hud.setStory(
        '🌊',
        'WAVE WASH CH 2/4 • FORMATION SURGE',
        'Four Bow Wakes Merge Into One Giant Wave Crest!',
        `Swimming side-by-side at matching speed, the pod merges 4 V-shaped Kelvin wakes into one tall wave crest—cracking the floe smaller across ${ep.totalPasses} coordinated passes!`
      );
    } else if (chapter === 2) {
      host.addPopup(ep.anchorX + ep.floeX, 0, 'FLOE SHRINKING • SEAL WASHED OFF! 🧊', '#7dd3fc');
      host.hud.setStory(
        '🧊',
        'WAVE WASH CH 3/4 • WASH & FRACTURE',
        'Sub-Ice Dive & Wave Stress Break the Floe Smaller!',
        'The orcas dive straight underneath the ice while their wave rolls across the snow, fracturing chunks away until the shrunken floe tilts and washes the seal into the lead!'
      );
    } else if (ep.outcome === 'capture') {
      host.addPopup(ep.anchorX + ep.floeX + ep.floeHalfW + 86, 0, 'POD CAPTURE • SHARED FEAST! 🐋', '#f87171');
      host.hud.setStory(
        '🐋',
        'WAVE WASH CH 4/4 • POD CAPTURE & FEAST',
        'Bubble Pincer Cuts Off Escape — Dinner Time for the Pod!',
        'Underwater fluke-slap bubble rings disorient the Weddell seal before it can reach the coast. The four Type B1 orcas close in together, turning the lead crimson as the family circles to share their catch!'
      );
    } else {
      host.addPopup(ep.anchorX + ep.fastIceEdgeX, 0, 'BUBBLE BURSTS • FAST-ICE ESCAPE! 🦭', '#5bf5c8');
      host.hud.setStory(
        '🦭',
        'WAVE WASH CH 4/4 • BUBBLE-BURST ESCAPE',
        'Agile S-Turns Past Bubble Bursts to Solid Fast Ice!',
        'Underwater fluke-slap bubble rings boil up behind the Weddell seal—but the agile swimmer weaves through drifting ice chunks and hauls out safely onto unbreakable fast ice!'
      );
    }
  } else if (ep.kind === 'brine_pool') {
    if (chapter === 0) {
      host.hud.setStory(
        '🪞',
        'BRINE POOL CH 1/4 • THE UNDERWATER SHORE',
        'A Mirror-Smooth Lake at the Bottom of the Ocean!',
        'At 1,800 m (181 atm), dissolved ancient salt beds form a hypersaline lake with slow-motion ripples and a razor-sharp frontier where two completely different liquids meet.'
      );
    } else if (chapter === 1) {
      host.addPopup(ep.anchorX, ep.haloclineDepthM - 2, '165 PSU • SALT BEATS HEAT! 🧪', '#34d399');
      host.hud.setStory(
        '🧪',
        'BRINE POOL CH 2/4 • SALT BEATS HEAT',
        'Warm 12°C Brine Sinks Beneath Cold 2.2°C Seawater!',
        'Nearly 5× saltier than seawater (1,137 vs. 1,036 kg/m³), dense brine stays trapped on the seafloor—so sinking carcasses physically bounce and float right on the invisible halocline!'
      );
    } else if (chapter === 2) {
      host.addPopup(ep.anchorX - 18, ep.haloclineDepthM + 1, 'ANOXIC BRINE • TOXIC RECOIL! 🐍', '#f87171');
      host.hud.setStory(
        '🐍',
        'BRINE POOL CH 3/4 • THE TOXIC PLUNGE',
        'Cutthroat Eels Gamble Across the Anoxic Frontier!',
        'Darting into the oxygen-free, sulfide-rich brine for pickled food triggers instant osmotic shock—twisting the eel into a tight spasm before it violently recoils into breathable ocean water!'
      );
    } else {
      host.addPopup(ep.anchorX - ep.poolHalfWidthPx - 44, ep.haloclineDepthM - 3, 'METHANE MUSSEL OASIS! 🦪', '#6ee7b7');
      host.hud.setStory(
        '🦪',
        'BRINE POOL CH 4/4 • METHANE OASIS',
        'Sunless Life Thrives Millimeters Above the Lethal Rim!',
        'Golden Bathymodiolus mussels farm methane-eating bacteria in their gills, while pale squat lobsters and white shrimp graze Beggiatoa mats—stepping back whenever slow brine waves lap high!'
      );
    }
  } else if (ep.kind === 'barreleye_thief') {
    if (chapter === 0) {
      host.hud.setStory(
        '🔮',
        'BARRELEYE CH 1/4 • GHOST OF THE TWILIGHT',
        'Wait—Those Dark Dots Above Its Mouth Are Nostrils!',
        'Hovering motionless at 700 m (71 atm), Macropinna’s real glowing emerald eyes sit sealed inside a crystal-clear fluid dome—spotted intact only after MBARI ROVs filmed it beneath drifting 10 m siphonophores!'
      );
    } else if (chapter === 1) {
      host.addPopup(ep.preyX, ep.preyDepthM - 4, 'GREEN-LENS 475 nm FILTER! 🟢', '#34d399');
      host.hud.setStory(
        '🟢',
        'BARRELEYE CH 2/4 • GREEN-LENS SILHOUETTE',
        'Emerald Lenses Strip Out Blue Twilight Haze!',
        'A copepod blunders into a ghostly filament, firing a violet snare ripple. Looking straight up at 90°, the barreleye’s green-tinted lenses block dim 475 nm blue glare so trapped prey snaps into sharp contrast!'
      );
    } else if (chapter === 2) {
      host.addPopup(ep.fishX + 26, ep.fishDepthM - 8, 'GIMBAL LOCK 90° → 0°! 👁️', '#38e8ff');
      host.hud.setStory(
        '⚡',
        'BARRELEYE CH 3/4 • THE TENTACLE HEIST',
        'Eyes Swivel Forward 90° → 0° Behind a Glass Blast Shield!',
        'Pitching nose-up, the barreleye rotates its tubular eyes like a camera gimbal, slips between parting filaments to snatch the copepod, and deflects stinging nematocyst sparks harmlessly off its fluid dome!'
      );
    } else {
      host.hud.setStory(
        '🌌',
        'BARRELEYE CH 4/4 • LIVING OPTICAL INSTRUMENT',
        'Clean Getaway as Eyes Reset to 90° Upward Scan!',
        'With its stolen meal secured, the tiny thief backs out of the stinging curtain and levels horizontal—swiveling its emerald lenses back upward as the giant siphonophore drifts into the twilight.'
      );
    }
  } else if (ep.kind === 'thresher_whip') {
    if (chapter === 0) {
      host.hud.setStory(
        '🦈',
        'THRESHER CH 1/4 • CIRCLING THE BAITBALL',
        'A Scythe Tail as Long as the Rest of Its Body!',
        'At 22 m (3.2 atm), in the 10–25 m water column where Oliver et al. (2013) filmed them, a pelagic thresher circles a dense ball of finger-length sardines, lining up for a strike.'
      );
    } else if (chapter === 1) {
      host.hud.setStory(
        '🛑',
        'THRESHER CH 2/4 • THE PECTORAL BRAKE',
        'Lunge Stalled, Nose Pitched Down, Spine Coiled!',
        'Lunging straight at the baitball flank, the shark swings its broad pectoral fins to stall like air-brakes and pitches nose-down—loading elastic tension along its dorsal spine like a catapult!'
      );
    } else if (chapter === 2) {
      host.hud.setStory(
        '⚡',
        'THRESHER CH 3/4 • SONIC WHIP & SLOW-MO REPLAY',
        '~80 km/h Full-Speed Snap — Then 0.25× Instant Replay!',
        'First watch the blinding ~0.4 s overhead whip-crack at 1.0× real speed, then watch the 0.25× slow-mo replay as bubbles burst from the tail tip and the blow leaves several sardines stunned!'
      );
    } else {
      host.hud.setStory(
        '🐟',
        'THRESHER CH 4/4 • CALM HARVEST',
        'Glittering Scales & Effortless Pelagic Feast!',
        'The panicked school flees into the sunlit blue while 6 stunned silver sardines tumble slowly amid drifting detached scales—letting the thresher loop back calmly to collect its prize.'
      );
    }
  } else if (ep.kind === 'blue_whale_gulp') {
    if (chapter === 0) {
      host.hud.setStory(
        '🐋',
        'BLUE WHALE CH 1/4 • A GIANT MEETS A SWARM',
        'The Largest Animal Ever Lives on 2 cm Krill!',
        'In the Santa Barbara Channel, a 25 m blue whale—longer than two school buses—glides down to a crimson krill swarm 140 m below the surface. Its heart slows as it dives to save oxygen.'
      );
    } else if (chapter === 1) {
      host.hud.setStory(
        '💨',
        'BLUE WHALE CH 2/4 • THE LUNGE',
        'Flukes Pump, Body Rolls, Jaw Drops ~80°!',
        'The whale speeds up to about 4 m/s, rolls onto its side, and throws its jaw open. Every lunge is a gamble: it only pays off inside a dense swarm.'
      );
    } else if (chapter === 2) {
      host.hud.setStory(
        '🎈',
        'BLUE WHALE CH 3/4 • THE BIGGEST GULP ON EARTH',
        'Its Throat Balloons with Its Own Body Weight of Water!',
        'No suction here: the whale rams its open mouth forward through the swarm, and the pressure of the water it overtakes balloons its pleated throat with ~80 tonnes of water and krill. The open mouth brakes it like a parachute—then it squeezes the water out through its baleen and keeps the krill.'
      );
    } else {
      host.hud.setStory(
        '❤️',
        'BLUE WHALE CH 4/4 • HEARTBEAT OF A GIANT',
        'A Car-Sized Heart Beating Just 2 Times a Minute!',
        'Rising to breathe, the whale’s heart slows to about 2 beats a minute. At the surface it blows a 9 m spout and its heart races to refill oxygen—fuel for ~16 tonnes of krill a day.'
      );
    }
  } else if (ep.kind === 'iguana_cold_dive') {
    if (chapter === 0) {
      host.hud.setStory(
        '🦎',
        'MARINE IGUANA CH 1/4 • CHARGING UP ON BLACK LAVA',
        'A Cold-Blooded Lizard Whose Food Grows in Cold Water!',
        'On Fernandina Island the only sea-going lizard on Earth lies flat on black lava. Its dark skin soaks up sunshine like a solar panel until its body reaches about 36°C. Watch the body-heat thermometer—it is this story’s clock.'
      );
    } else if (chapter === 1) {
      host.hud.setStory(
        '🌊',
        'MARINE IGUANA CH 2/4 • THE PLUNGE',
        'Into the 17°C Cromwell Current!',
        'Legs tucked flat against its body, the iguana sweeps its tall, flattened tail side to side and swims down to a red algae garden. Its heart slows underwater to save oxygen—and the cold water starts draining its heat.'
      );
    } else if (chapter === 2) {
      host.hud.setStory(
        '🥶',
        'MARINE IGUANA CH 3/4 • LUNCH AGAINST THE CLOCK',
        'Every Bite Costs Body Heat!',
        'Long curved claws hook the rock while the surge rocks it back and forth, and tiny three-pointed teeth crop the red algae. But a cold lizard is a slow swimmer—at about 27°C it has to let go and race for shore.'
      );
    } else {
      host.hud.setStory(
        '🤧',
        'MARINE IGUANA CH 4/4 • WARM-UP & SALT SNEEZE',
        'Warms Up 2× Faster—Then ACHOO!',
        'Back on the lava, blood vessels in its skin open wide and it warms up about twice as fast as it cooled. Salt glands in its nose have been collecting the extra salt from its seaweed lunch—so it sneezes the brine out, leaving a white “salt wig.”'
      );
    }
  } else if (ep.kind === 'swordfish_bullet_time') {
    if (chapter === 0) {
      host.hud.setStory(
        '🌅',
        'SWORDFISH CH 1/4 • SUNRISE: DIVING INTO MIDNIGHT',
        'At Sunrise, the Swordfish Dives into the Dark!',
        'As the sun comes up over the Gulf Stream, the swordfish follows its food—a layer of tiny glowing fish and squid that sinks every morning—down to about 500 m. Down there it is as dark as midnight, and the water drops from 28°C to about 9°C.'
      );
    } else if (chapter === 1) {
      host.hud.setStory(
        '🔥',
        'SWORDFISH CH 2/4 • THE HEATER BEHIND THE EYES',
        'Cold Body… Warm Eyes!',
        'The cold water chills its body, but not its eyes. Behind each eye is a special muscle that makes heat instead of movement, keeping the eyes and brain about 12°C warmer than the sea. Press X to see the heater glow!'
      );
    } else if (chapter === 2) {
      host.hud.setStory(
        '⚡',
        'SWORDFISH CH 3/4 • BULLET-TIME',
        'Cold Eye vs. Warm Eye—Same Squid Chase!',
        'First, what a cold eye would see: a few jerky snapshots each second, too choppy to aim at. Then the swordfish’s warm eye: it catches fast motion up to about 10× better, so the darting squid seem to move in slow motion. Target locked!'
      );
    } else {
      host.hud.setStory(
        '🗡️',
        'SWORDFISH CH 4/4 • THE SWORD STRIKE',
        'A Flat Sword Swings Sideways!',
        'Burst! The flat bill sweeps sideways through the school, stunning squid. With no teeth at all, the swordfish swallows its prey whole. It hunts down here all day, then rises toward the surface at dusk.'
      );
    }
  } else if (ep.kind === 'gannet_plunge_dive') {
    if (chapter === 0) {
      host.hud.setStory(
        '🌊',
        'CAPE GANNET CH 1/4 • THE COLD CORRIDOR & BAITBALL',
        'Billions of Sardines Funnel Along South Africa’s Wild Coast!',
        'Every winter, a narrow 17°C coastal counter-current opens inside the warm Agulhas Current. Common dolphins herd shimmering sardines into dense baitballs—while Cape Gannets circle 30 meters above, locking binocular eyes on the boiling silver target.'
      );
    } else if (chapter === 1) {
      host.hud.setStory(
        '🎯',
        'CAPE GANNET CH 2/4 • REAL SPEED → 0.22× REPLAY',
        'Blink-Fast 98 km/h Splash — Then Rewind & Cushion 19 g!',
        'The gannet folds into an M to steer, snaps razor-straight, and slams the sea at 98 km/h! Rewinding into 0.22× slow motion reveals sealed nostrils, a braced neck, and inflatable chest airbags absorbing 19 g. Press X for X-Ray!'
      );
    } else if (chapter === 2) {
      host.hud.setStory(
        '🫧',
        'CAPE GANNET CH 3/4 • BUBBLE SPEAR & UNDERWATER FLIGHT',
        'From Ballistic Spear to Underwater Flippers!',
        'Momentum carries the gannet 6 meters deep inside a glowing silver bubble cone while squadron mates rain down around it. Then it unfolds its wings underwater—beating them like penguin flippers down to 12 meters to carve through the scattering sardines!'
      );
    } else {
      host.hud.setStory(
        '🐦',
        'CAPE GANNET CH 4/4 • UNDERWATER GULP & SKY LAUNCH',
        'Swallowed Whole Underwater—Then Rocket Launch!',
        'Got one! The gannet swallows its sardine whole beneath the waves so waiting gulls at the surface cannot steal it. Tucked wings and trapped air launch it buoyantly back through the surf and into the Wild Coast sky!'
      );
    }
  } else if (ep.kind === 'cuttlefish_hypnosis') {
    if (chapter === 0) {
      host.hud.setStory(
        '🪨',
        'GIANT CUTTLEFISH CH 1/4 • THE INVISIBLE ROCK',
        'A Spiky Limestone Boulder Blinks a W-Shaped Pupil!',
        'Every austral winter in South Australia’s Upper Spencer Gulf, meter-long Giant Australian Cuttlefish gather on 14°C kelp reefs. Watch that bumpy rock flatten its 3D skin papillae glass-smooth and lift effortlessly on an undulating ribbon skirt fin!'
      );
    } else if (chapter === 1) {
      host.hud.setStory(
        '🌈',
        'GIANT CUTTLEFISH CH 2/4 • THE PASSING CLOUD',
        'Color-Blind Master of 2.5 Hz Hypnotic Light Waves!',
        'Despite having only one visual pigment, cuttlefish read polarized light and wire their skin straight to the brain. Rolling dark chromatophore waves edged in cyan-emerald iridophores sweep forward—masking its glide until the crab freezes!'
      );
    } else if (chapter === 2) {
      host.hud.setStory(
        '🎯',
        'GIANT CUTTLEFISH CH 3/4 • REAL SPEED → 50× REPLAY',
        'Blink & You Missed It! Rewind & Study the 25 ms Harpoon!',
        'Eight outer arms flare open—and in 25 milliseconds the crab is already caught! Rewinding into 50× slow motion reveals twin coiled tentacles firing from cheek pouches while the chambered cuttlebone holds the hunter dead-level. Press X for X-Ray!'
      );
    } else {
      host.hud.setStory(
        '💨',
        'GIANT CUTTLEFISH CH 4/4 • INK DECOY & VANISHING ACT',
        'Sculpted Ink Pseudomorph Fools a Bottlenose Dolphin!',
        'A Spencer Gulf bottlenose dolphin dives through the kelp! The cuttlefish blasts backward on a siphon jet, leaving a cuttlefish-sized melanin-mucus decoy for the dolphin to strike—then drops onto the rock and vanishes in under a second!'
      );
    }
  } else if (ep.kind === 'mantis_shrimp_strike') {
    if (chapter === 0) {
      host.hud.setStory(
        '👁️',
        'PEACOCK MANTIS SHRIMP CH 1/4 • 16-CHANNEL SCANNER',
        '3 Stacked Pupils & Circular-Polarized Rangefinding!',
        'On a sunlit 26°C Great Barrier Reef rubble slope, a 15 cm Peacock Mantis Shrimp emerges from its burrow. Each stalked eye rotates independently, pairing a 12-band color barcode with circular-polarized sensors and 3 pseudopupils to lock onto a Turban Snail!'
      );
    } else if (chapter === 1) {
      host.hud.setStory(
        '🏹',
        'PEACOCK MANTIS SHRIMP CH 2/4 • BIOLOGICAL CROSSBOW',
        'Slow Extensor Muscles Load the Meral Saddle Spring!',
        'Muscle alone cannot accelerate a club underwater—so slow extensors bend a Pringle-shaped exoskeleton saddle spring behind a rigid sclerite latch until it locks at 100%! Press X to watch elastic strain build inside the glass arm.'
      );
    } else if (chapter === 2) {
      host.hud.setStory(
        '💥',
        'PEACOCK MANTIS SHRIMP CH 3/4 • REAL SPEED → 500× REPLAY',
        'Blink and You Missed It: 2.7 ms Punch Rewound in Slow-Mo!',
        'First watch at 1.0× real speed—50× faster than a human blink! Then we rewind 500× slower: Hit #1 slams at 23 m/s (1,500 N) with Bouligand spiral armor, and 0.5 ms later a vapor bubble implodes at 4,700°C with a flash of light!'
      );
    } else {
      host.hud.setStory(
        '🥊',
        'PEACOCK MANTIS SHRIMP CH 4/4 • BURROW VICTORY',
        'Bouligand Armor Intact & Polarized Meral Display!',
        'Hauling the shattered snail feast back to its coral burrow (press X to watch its dorsal tubular heart and blue hemocyanin!), the shrimp flares iridescent emerald, crimson, and circular-polarized meral spots to chase off a Picasso Triggerfish!'
      );
    }
  } else if (ep.kind === 'manta_ricochet') {
    if (chapter === 0) {
      host.hud.setStory(
        '🌊',
        'REEF MANTA RAY CH 1/4 • THE LUNAR TIDAL TRAP',
        'Spring Tides Trap a Plankton River in Hanifaru Bay!',
        'During the Maldives’ southwest monsoon, spring tides pour over a coral reef lip into Hanifaru Bay’s dead-end cul-de-sac—trapping a glowing ribbon of zooplankton. Our 4.2 m Reef Manta glides in and unfurls its rolled cephalic “devil horns” into a wide funnel!'
      );
    } else if (chapter === 1) {
      host.hud.setStory(
        '🌀',
        'REEF MANTA RAY CH 2/4 • BARREL-ROLL SOMERSAULTS',
        'Continuous 360° Backflips Inside the Richest Cloud!',
        'Instead of swimming past the bloom, the manta pitches backward into graceful vertical barrel-rolls—flashing its pearl-white belly and 5 ventral gill slits while keeping its open mouth locked inside the densest pocket of plankton!'
      );
    } else if (chapter === 2) {
      host.hud.setStory(
        '⚡',
        'REEF MANTA RAY CH 3/4 • ZERO-CLOG RICOCHET FILTER',
        'Pinball Physics Catches Plankton Smaller Than the Gaps!',
        'Watch the Micro Cross-Section (and press X for Cartilaginous X-Ray!): angled airfoil gill lobes bend water out the 5 gill slits via spinning micro-vortices, while denser 0.2 mm plankton particles bounce lobe-to-lobe straight into the throat at 0.0% clog!'
      );
    } else {
      host.hud.setStory(
        '✨',
        'REEF MANTA RAY CH 4/4 • THE LIVING FEEDING CYCLONE',
        'Six Companions Form Hanifaru Bay’s Spiral Herding Wall!',
        'Companion Reef Mantas link nose-to-tail in a drafting chain that curves into a living spiral wall—corralling the trapped plankton column so it cannot disperse laterally, before gliding gracefully back out to open blue as the tide slackens!'
      );
    }
  } else if (ep.kind === 'electric_ray_battery') {
    if (chapter === 0) {
      host.hud.setStory(
        '⚡',
        'MARBLED ELECTRIC RAY CH 1/4 • SAND CLOAK & 15 µV SENSE',
        'Snorkeling Under Sicilian Sand & Tracking a 15 µV Heartbeat!',
        'Along Sicily’s volcanic coast, a Marbled Electric Ray buries itself flat beneath golden sand while pumping clean water through twin dorsal spiracles. Gel-filled Ampullae of Lorenzini on its snout detect the faint 15 µV electrical pulse of an approaching red mullet!'
      );
    } else if (chapter === 1) {
      host.hud.setStory(
        '🔋',
        'MARBLED ELECTRIC RAY CH 2/4 • THE 500-CELL SERIES BATTERY',
        '400+ Stacked Electrocytes Wire in Series to Reach 200 Volts!',
        'As the mullet hovers overhead, paired kidney-shaped electric organs pack ~500 hexagonal columns of stacked electrocytes in series like biological batteries—charging to 100% while fatty connective tissue insulates the ray’s own brain! Press X to inspect the battery columns.'
      );
    } else if (chapter === 2) {
      host.hud.setStory(
        '💥',
        'MARBLED ELECTRIC RAY CH 3/4 • 200-VOLT AMBUSH & REPLAY',
        'Blink and You Missed It: 200 V Shock Rewound 25× Slower!',
        'First witness the 1.0× real-speed ambush burst! Then we rewind 25× slower: a synchronous electric-lobe command fires all four paired nerves together, unleashing a 200-volt, 200 Hz seawater dipole loop that freezes the mullet mid-swim!'
      );
    } else {
      host.hud.setStory(
        '🫧',
        'MARBLED ELECTRIC RAY CH 4/4 • SWALLOW, RECHARGE & VANISH',
        'Whole-Prey Capture, Ion-Pump Recharge & Fresh Sand Cloak!',
        'With its prey immobilized, the ray settles down and swallows the whole red mullet (press X to watch its spiral-valve stomach fill!). Ion pumps steadily recharge the electrocyte stacks back to 100% as a gentle fin flutter dusts a fresh sand cloak overhead.'
      );
    }
  } else if (ep.kind === 'hammerhead_breath_hold') {
    if (chapter === 0) {
      host.hud.setStory(
        '🦈',
        'SCALLOPED HAMMERHEAD CH 1/4 • SEAMOUNT SCHOOL',
        '26°C Oahu Seamounts — Cruising Before the Dusk Plunge!',
        'In sunlit 26°C surface water above Oahu’s volcanic seamounts, a scalloped hammerhead cruises with open gills and a full oxygen reserve—using its flattened cephalofoil wing for hydrodynamic lift before peeling away at dusk.'
      );
    } else if (chapter === 1) {
      host.hud.setStory(
        '🌡️',
        'SCALLOPED HAMMERHEAD CH 2/4 • THE LIVING THERMOS',
        'Clamping All 5 Gill Slits Shut to Hold Warmth at 800 m!',
        'Past 90 m, freezing 5°C water would chill a fish’s blood through its gills within minutes. So the shark clamps its 5 gill slits shut and slows its heart to 18 bpm—sealing ~25°C muscle warmth inside like a vacuum thermos!'
      );
    } else if (chapter === 2) {
      host.hud.setStory(
        '⚡',
        'SCALLOPED HAMMERHEAD CH 3/4 • MIDNIGHT ELECTRO-SWEEP',
        'Close-Range (< 1 m) Cephalofoil Lock on a Bioluminescent Squid!',
        'At 800 m in 4.8°C pitch-black water, a jewel squid pulses faint bioluminescence. Still holding its breath, the shark closes within 1 meter and sweeps its hammer side-to-side (watch the Top-Down Inset!) to lock onto the squid’s 5 nV/cm electric field.'
      );
    } else {
      host.hud.setStory(
        '❄️',
        'SCALLOPED HAMMERHEAD CH 4/4 • ASCENT CHILL & RECHARGE',
        'Coldest on the Way UP! Gills Reopen at 290 m (11.5°C)',
        'At ~290 m on the ascent, falling oxygen forces the shark to open its gills in 11.5°C water—chilling its core by 2.8°C on the way UP before reaching the 26°C sunlit shallows to warm back up!'
      );
    }
  } else if (ep.kind === 'humboldt_squid_double_life') {
    if (chapter === 0) {
      host.hud.setStory(
        '🦑',
        'HUMBOLDT SQUID CH 1/4 • THE BREATHLESS BASEMENT',
        '~300 m Low-Oxygen Refuge — Energy Turned Way Down!',
        'Daytime off Santa Rosalía in the Gulf of California. At ~300 m, oxygen runs very low so few big hunting fish stay. The Humboldt squid turns its energy use down, while tiny light organs under its skin may backlight patterns for nearby squid in the dark.'
      );
    } else if (chapter === 1) {
      host.hud.setStory(
        '🚀',
        'HUMBOLDT SQUID CH 2/4 • THE RISE',
        'Dusk Jet Ascent Alongside Rising Lanternfish!',
        'At sunset, the squid jets upward in pulses—squeezing water out through its funnel while its fins steer—as glowing lanternfish rise toward the surface at the same time.'
      );
    } else if (chapter === 2) {
      host.hud.setStory(
        '⚡',
        'HUMBOLDT SQUID CH 3/4 • FLASH & STRIKE',
        'Red-White-Red Flashing & Slow-Mo Tentacle Snap!',
        'Near the surface at night, it flashes red-white-red beside other squid—then shoots two long tentacles in a split second! Watch the rewind and slow-mo replay of its toothed suckerin rings and hard-to-soft beak.'
      );
    } else {
      host.hud.setStory(
        '🐋',
        'HUMBOLDT SQUID CH 4/4 • DAWN DIVE — THE ESCAPE',
        'Sperm Whale Ambush — Water Push, Ink & Giant-Nerve Jet!',
        'At dawn it sinks back into the low-oxygen dark—sheltered from tuna, but not from an air-breathing sperm whale. A last-second push of water warns the squid; ink cannot fool sonar, so it fires one huge jet and turns sharply. Missed!'
      );
    }
  } else if (ep.kind === 'coral_spawning') {
    if (chapter === 0) {
      host.hud.setStory(
        '🌙',
        'CORAL SPAWNING CH 1/4 • THE LUNAR CLOCK',
        'Warming Spring Waters (~27°C) & 475 nm Blue Moonlight!',
        'Across the 2,300-kilometre Great Barrier Reef, warming spring water paces coral maturation. Nights after the late-spring full moon, as currents ease, cryptochrome light-sensing proteins register the blue glow of moonlight.'
      );
    } else if (chapter === 1) {
      host.hud.setStory(
        '🫧',
        'CORAL SPAWNING CH 2/4 • THE SETTING',
        'Glowing Egg–Sperm Bundles Stage at Every Polyp Mouth!',
        'In most broadcast-spawning corals like Acropora, each polyp packs eggs and sperm into one ~1 mm lipid-rich bundle and holds it ready at its mouth for roughly 15 to 30 minutes before release.'
      );
    } else if (chapter === 2) {
      host.hud.setStory(
        '❄️',
        'CORAL SPAWNING CH 3/4 • THE INVERTED SNOWSTORM',
        'Billions of Buoyant Bundles Snow Upward at ~0.5 cm/s!',
        'Polyps across the reef contract together and erupt—sending billions of rose-gold bundles drifting upward like an inverted snowstorm, overwhelming hungry reef fish with sheer numbers.'
      );
    } else {
      host.hud.setStory(
        '🪸',
        'CORAL SPAWNING CH 4/4 • SURFACE SLICK & NEW REEF',
        'Cross-Fertilization at the Surface & Planula Settlement!',
        'Bundles break open at the calm surface into a shimmering pink slick for cross-fertilization. Days later, ciliated planula larvae follow chemical cues from coralline algae to settle and bud a new colony.'
      );
    }
  } else if (ep.kind === 'dolphin_mud_ring') {
    if (chapter === 0) {
      host.hud.setStory(
        '🐬',
        'MUD-RING CH 1/4 • THE CHALKY SHALLOWS',
        'Florida Bay Carbonate Mud Banks (< 1 m Deep)!',
        'In the knee-deep turquoise shallows of Florida Bay, coastal bottlenose dolphins glide over pale carbonate mud made from crushed shells and chalky algae, surfacing to breathe through sealed blowholes as they scout mullet.'
      );
    } else if (chapter === 1) {
      host.hud.setStory(
        '🌀',
        'MUD-RING CH 2/4 • WHIP UP THE WALL',
        'One Ring-Maker Whips an ~8 m Silt Curtain!',
        'The pod splits into roles: one ring-maker swims a tight circle, beating its tail against the mud to raise a circular curtain roughly 3 to 14 meters across, while podmates line up outside and scan with melon-focused clicks.'
      );
    } else if (chapter === 2) {
      host.hud.setStory(
        '⚡',
        'MUD-RING CH 3/4 • AIRBORNE LEAP!',
        'Trapped Mullet Leap Over the Wall — Slow-Mo Jaw Snap!',
        'The mud wall closes! Startled mullet leap into the air over the dense silt cloud—where some land right in reach of waiting catchers with open conical-toothed jaws.'
      );
    } else {
      host.hud.setStory(
        '🌊',
        'MUD-RING CH 4/4 • SHARE & SETTLE',
        'Pod Regroups as the Powdery Silt Settles!',
        'Two more mullet leap and get snatched as the powdery carbonate silt drifts back onto the turtle-grass bank. Mud-ring feeding is a rare local skill—seen mainly in Florida Bay and Belize—not something all bottlenose dolphins do.'
      );
    }
  } else if (ep.kind === 'sailfish_invisible_sword') {
    if (chapter === 0) {
      host.hud.setStory(
        '⛵',
        'SAILFISH CH 1/4 • RAISE THE SAILS',
        'Yucatán Surface Pack Herds Sardines to 0–5 m!',
        'In winter off Mexico’s Yucatán coast, a pack of 6 sailfish cuts a small group of sardines away from the big school and pins them against the sunlit surface—flaring their tall dorsal sails and pelvic fins.'
      );
    } else if (chapter === 1) {
      host.hud.setStory(
        '🗡️',
        'SAILFISH CH 2/4 • THE INVISIBLE SWORD',
        'Thin Bill Inside a Calm School — Zero Flinch!',
        'The needle-thin bill can slip into the school and wait ~0.28 s without a single sardine panicking. Scientists think the raised sail may steady the bill, while divers see sailfish flash darker before an attack.'
      );
    } else if (chapter === 2) {
      host.hud.setStory(
        '⚡',
        'SAILFISH CH 3/4 • BLINK — SLASH!',
        '1.0× Real Speed → ↺ Rewind → 70× Slow-Mo (~13 g Tip)!',
        'Blink and you missed it! Let’s rewind and watch from above too: the bill tip whips sideways at ~6 m/s and ~13 g, clipping at least two sardines and peeling off silver scales—wounding rather than killing.'
      );
    } else {
      host.hud.setStory(
        '🔄',
        'SAILFISH CH 4/4 • LEFTIES & RIGHTIES',
        'Turn-Taking Mixed Pack & the 110 km/h Myth-Bust!',
        'Sailfish mostly take turns, and many favor one side—lefties and righties (toggle X-Ray to see bill teeth worn on the hero’s left side!). Only ~1 in 4 attacks ends in a catch, but wounded sardines are slower, so scientists think teamwork helps everyone. And 110 km/h? Probably a fishing-reel myth—top speed is nearer 30 km/h.'
      );
    }
  } else if (ep.kind === 'octopus_long_watch') {
    // Story Dock text uses only DESIGN.md §4 claims marked Use / Hedge, with their approved wording.
    if (chapter === 0) {
      host.hud.setStory(
        '🐙',
        'OCTOPUS CH 1/4 • MASTER FORAGER',
        'Night Hunt on a Cold Puget Sound Reef',
        'One of the biggest octopuses on Earth hunts crabs, clams and more, often at night. She throws her arm web over a crab like a parachute, and she can drill a tiny hole right through a shell. She lives only a few years, and has babies just once.'
      );
    } else if (chapter === 1) {
      host.hud.setStory(
        '🥚',
        'OCTOPUS CH 2/4 • THE CHANDELIER',
        'Tens of Thousands of Rice-Grain Eggs',
        'She squeezes into a rocky den and lays tens of thousands of eggs — fifty thousand or more, each about the size of a grain of rice. She braids them into strings of a few hundred and hangs them from the ceiling. Then she stops hunting.'
      );
    } else if (chapter === 2) {
      host.hud.setStory(
        '🌙',
        'OCTOPUS CH 3/4 • THE LONG WATCH',
        'Months Pass: She Never Leaves, Never Eats',
        'For five to ten months she never leaves, and never eats. She blows fresh water over her eggs, strokes them clean, and chases away hungry egg thieves. She grows thinner and paler. In octopuses, scientists found two tiny glands behind the eyes that switch on this last stage (toggle X-Ray to see them).'
      );
    } else {
      host.hud.setStory(
        '✨',
        'OCTOPUS CH 4/4 • THE RELEASE',
        'Hatching Night: Babies Swim to the Light',
        'Tonight her babies hatch and swim up toward the light, to drift in the plankton for months. Only a few will grow up, so a mother makes many. Soon her long watch ends. Far below, one deep-sea mother guarded her eggs for more than four years.'
      );
    }
  } else if (ep.kind === 'larvacean_mucus_palace') {
    // Story Dock text uses only DESIGN.md §4 claims marked Use / Hedge, with their approved wording.
    if (chapter === 0) {
      host.hud.setStory(
        '🫧',
        'LARVACEAN CH 1/4 • PALACE IN THE BLUE',
        'A See-Through Palace Made of Mucus',
        'A hundred metres down in Monterey Bay, the light turns dim blue. A giant larvacean about the size of your finger has built a house of mucus that can grow more than a metre across, more than ten times its own length. Its tail glints blue as it beats.'
      );
    } else if (chapter === 1) {
      host.hud.setStory(
        '🌀',
        'LARVACEAN CH 2/4 • THE PUMP',
        'Its Tail Is a Pump',
        'Coarse screens keep big bits out; a finer inner filter sieves out bacteria and tiny specks of food and sends them to the mouth. A big one was measured filtering about 76 litres of water an hour, more than any other plankton filter-feeder on record.'
      );
    } else if (chapter === 2) {
      host.hud.setStory(
        '🌨️',
        'LARVACEAN CH 3/4 • CLOG & GETAWAY',
        'Clogged Screens: It Wriggles Out!',
        'Marine snow piles up and the filters clog. Scientists think each house lasts about a day. So the larvacean wriggles out and swims free. It already wears the start of a new house, and builds again.'
      );
    } else {
      host.hud.setStory(
        '⬇️',
        'LARVACEAN CH 4/4 • SINKING CARBON ELEVATOR',
        'The Empty House Sinks to Feed the Deep',
        'The empty house collapses and can sink about 800 metres a day (time-lapse: days). Many animals, in midwater and on the seafloor, feed on it. In this bay, falling houses may carry up to a third of the food that reaches the deep floor.'
      );
    }
  } else {
    if (chapter === 0) {
      host.hud.setStory(
        '🌋',
        'HYDROTHERMAL CH 1/4 • 2,400M RIFT DESCENT',
        'Plunging to Antarctica’s Volcanic East Scotia Ridge!',
        'In total pitch blackness at 2,400 m (241 atm weight!), deep-diving Elephant Seals and Sperm Whales pass superheated cracks in the Earth’s crust oozing mineral-rich warmth into 1.1°C water.'
      );
    } else if (chapter === 1) {
      host.addPopup(ep.anchorX, ep.seafloorDepth - 48, '380°C • Too High-Pressure to Boil! 🌋', '#f5b942');
      host.hud.setStory(
        '🔥',
        'HYDROTHERMAL CH 2/4 • 380°C NO-BOIL SMOKER!',
        'Water at 380°C That Never Boils Under 241 atm Pressure!',
        'Crushing 241-atmosphere ocean pressure raises water’s critical point so high that 380°C black mineral plumes blast out as dense supercritical water—cooling quickly as dark iron-sulfide smoke rises and flattens!'
      );
    } else if (chapter === 2) {
      host.addPopup(ep.anchorX - 95, ep.seafloorDepth - 14, 'Yeti Crabs Farming Bacteria! 🦀', '#fde68a');
      host.hud.setStory(
        '🦀',
        'HYDROTHERMAL CH 3/4 • FLUFFY YETI CRAB FARM',
        'Dancing Yeti ("Hoff") Crabs Grow Food Right on Their Chests!',
        'Hundreds of fluffy white Yeti Crabs crowd into the ~20°C Goldilocks zone around the chimneys—waving hairy claws in mineral streams to cultivate bacteria using chemical energy instead of sunlight!'
      );
    } else {
      host.hud.setStory(
        '🪐',
        'HYDROTHERMAL CH 4/4 • EARTH TO EUROPA & ENCELADUS',
        'Life Without Sunlight—A Blueprint for Alien Oceans!',
        'Because hydrothermal vents power thriving oases of Yeti Crabs, Ghost Octopuses, and Heat-Sensing Shrimp with ZERO sunlight, NASA scientists look for similar vents beneath the icy oceans of Europa and Enceladus!'
      );
    }
  }
}
