# DeepForagers — Already-Implemented Ideas & Features

This archive holds platform and AI experience ideas graduated from [plans/episodes/ideas.md](file:///home/antigravity_users/work/DeepForagers/plans/episodes/ideas.md) once implemented and verified in DeepForagers.

---

### Hero Diver C: Cuvier's Beaked Whale (*Ziphius cavirostris*) — *The Silent 3,000-Meter Ghost* (`0–2,992 m`, `300 atm`, Cape Hatteras) · `[Implemented]`
- **Design Package**: [DESIGN.md](./diver-c-cuviers-beaked-whale/DESIGN.md) • [Interactive Preview (`preview.html`)](./diver-c-cuviers-beaked-whale/preview.html) • [Storyboard (`storyboard.svg`)](./diver-c-cuviers-beaked-whale/storyboard.svg)
- **Phenomenon & Story**: Cape Hatteras (`35.4°N, 74.8°W` • Atlantic US). The deepest-diving mammal on Earth (`2,992 m` / `300 atm`, `222 min` max recorded dive), gliding in sonar silence past upper-ocean orca layers (`~450–525 m` click onset), tucking pectoral flippers into recessed body pockets, vacuuming abyssal squid via piston-tongue suction, and ascending along a shallow diagonal recovery path across Typical, Deep, and Shallow Recovery & Night Rest modes.
- **Signature Stage**: `3,000 m` depth scale, recessed flipper-pocket streamlining, jaw-drop + V-throat flare + piston-tongue suction animation, 5-layer Radiographic X-Ray, and full narration cue-gap verification. Reviewed with `/check-code` and `/check-ui` (both PASS at `1634a95` / `426e915` / `92e25de`).

### Hero Diver D: Pacific Bluefin Tuna (*Thunnus orientalis*) — *The Warm-Blooded Torpedo* (`14–800 m`, Kuroshio Current, Off Japan) · `[Implemented]`
- **Design Package**: [DESIGN.md](./diver-d-pacific-bluefin-tuna/DESIGN.md) • [Interactive Preview (`preview.html`)](./diver-d-pacific-bluefin-tuna/preview.html) • [Storyboard (`storyboard.svg`)](./diver-d-pacific-bluefin-tuna/storyboard.svg)
- **Phenomenon & Story**: Kuroshio Current off Japan (`34.0°N, 140.0°E` • Northwest Pacific standalone pin). An obligate 24/7 ram-ventilating fish that stays subsurface and swims continuously across every phase (`Kuroshio Hunt 0–250 m`, `Cold-Heart Bounce 300–800 m`, and `Steady Ram-Cruise 15–40 m`). Countercurrent *retia mirabilia* keep deep red swimming muscle up to `+10–20°C` warmer than cold water in large adults while its gill-fed heart chills to ambient ocean temperature, driving vertical bounce dives back into warm `~14–18°C` upper Kuroshio waters to rewarm. Skeletal muscles pump lymphatic fluid to stiffen the 2nd dorsal and anal fins for sharp turns while folding the 1st dorsal and pectorals flush into body grooves, bursting within the `~36–54 km/h` near-surface cavitation limit.
- **Signature Stage**: Countershaded fusiform torpedo (`#1e3a5f` → `#3b6998` → `#dbeafe`) with golden finlets, Tier 4 `THERMAL ENGINE` card (`bluefinEngineCardRect` exclusion), 4 Kuroshio prey (`japanese_anchovy`, `japanese_sardine`, `chub_mackerel`, `japanese_flying_squid`), `Gill Flow` (`Gills • 24/7 Ram`), `24/7 Ram-Cruise`, and 5-layer Radiographic X-Ray (glass shell, thermal *rete* wash, articulated skeleton + fin radials, rose-pink brain, dorsal/cranial aorta, iconic two-lobed `#ff3b5c ↔ #38bdf8` heart, ram gills, lymphatic hydraulic fin sinuses, stomach). Reviewed with `/check-code` and `/check-ui` (both PASS at `e428cdd`).

### Episode 23: Great Barrier Reef Mass Coral Spawning (*Acropora millepora* & reef corals) — *The Inverted Lunar Snowstorm* (`0–12 m`, `~122 s`) · `[Implemented]`
- **Design Package**: [DESIGN.md](./episode-23-coral-spawning/DESIGN.md) • [Interactive Preview (`preview.html`)](./episode-23-coral-spawning/preview.html) • [Storyboard (`storyboard.svg`)](./episode-23-coral-spawning/storyboard.svg)
- **Phenomenon & Story**: Orpheus Island, Central Great Barrier Reef (`18.6°S, 146.5°E` • Coral Sea, Australia). Following late-spring full moons and rapid spring warming (`~27°C`), over 100 coral species synchronize—cued by blue-light cryptochrome photoreceptors—to stage `~1 mm` lipid-rich egg–sperm bundles at polyp mouths ("setting") and erupt together in an upward snowstorm (`~0.5 cm/s`) that overwhelms nocturnal reef fish before cross-fertilizing in a calm surface pink slick and settling days later as ciliated planula larvae onto coralline algae.
- **Signature Stage**: Moonlit night reef with 475 nm blue light shafts, Tier A *Acropora* colony & polyp (`2×` Inspect Zoom), cached glow sprites for the upward snowstorm, two-tone nocturnal cardinalfish, Tier 4 `LUNAR & SPAWN` card, `coral_reef` soundscape, 4 clickable targets (`coral_polyp_colony`, `coral_cryptochrome`, `coral_egg_bundle`, `coral_planula`), and 5-layer cnidarian Radiographic X-Ray (aragonite cup, cryptochrome ring, gastrovascular cavity, lipid-buoyant bundle, Ch 4 planula basal plate). Reviewed with `/check-code` and `/check-ui` (both PASS at `21048f6`).

### Platform Feature: Screensaver Mode — "Ocean Reel" (`V` / `✦ Screensaver` / `60 s` Idle) · `[Implemented]`
- **Design Package**: [DESIGN.md](../../features/shipped/screensaver-mode/DESIGN.md) • [Interactive Preview (`preview.html`)](../../features/shipped/screensaver-mode/preview.html) • [Storyboard (`storyboard.svg`)](../../features/shipped/screensaver-mode/storyboard.svg)
- **Experience**: Plays all 21 Rare Ocean Episodes + 6 Hero Foragers (`27` clips total) in a non-repeating shuffle-bag (`ts/screensaver.ts`) as a non-interactive Cinema Mode highlight reel with `0.6 s` `#040c18` crossfades, auto-enabled X-Ray on curated anatomy-star clips, muted narration, and ambient `EPISODE_SOUNDSCAPE` audio that shuts off on exit back to the Atlas. Manual launch (`V` / `✦ Screensaver`) enters full-screen; `60 s` idle auto-start runs in-page with a persisted `idleReel` switch in the auto-hiding, highly transparent `#screensaver-pill` (`▶ <Title>`, `Open`, `Exit Esc`).

### Episode 10: Blue-Tailed Giant Larvacean (*Bathochordaeus mcnutti*) — *The 1-Meter Mucus Palace* (`~100 m → canyon floor`, `~132 s`) · `[Implemented]`
- **Design Package**: [DESIGN.md](./episode-10-giant-larvacean/DESIGN.md) • [Interactive Preview (`preview.html`)](./episode-10-giant-larvacean/preview.html) • [Storyboard (`storyboard.svg`)](./episode-10-giant-larvacean/storyboard.svg)
- **Phenomenon & Story**: Outer Monterey Bay, MBARI midwater site (`36.75°N, 122.03°W` • Pacific Coast cluster, now 5 pins). A finger-sized tunicate at `~100 m` builds a see-through mucus house more than a metre across, pumps water through coarse and fine filters with its tail (`typical ~43 L/h`, `best measured ~76 L/h`), wriggles out when the screens clog, and the empty house sinks (`can reach ~800 m/day`, time-lapsed) to feed midwater and seafloor animals: in this bay, falling houses may carry up to a third of the food that reaches the deep floor. The landing reads `1,000+ m` · `100+ atm`, never a bare floor depth (C13).
- **Signature Stage**: Glowing palace with live flow (blue water in, gold food to the mouth), the clog-and-getaway beat, a Ch 4 sinker fall with upward-streaming marine snow, a Tier 4 House & Flow / Sinker card, and a 5-layer Radiographic X-Ray (notochord tail, heart, gills, filling stomach, house-making skin, flow lanes). Every on-screen claim traces to the Science Claims Table (C1–C26). First episode reviewed with `/check-code` and `/check-ui` (both PASS).

### Episode 21: Giant Pacific Octopus (*Enteroctopus dofleini*) — *The Hunter Who Stopped Eating* (shallow rocky den, `~138 s`) · `[Implemented]`
- **Design Package**: [DESIGN.md](./episode-21-giant-pacific-octopus/DESIGN.md) • [Interactive Preview (`preview.html`)](./episode-21-giant-pacific-octopus/preview.html) • [Storyboard (`storyboard.svg`)](./episode-21-giant-pacific-octopus/storyboard.svg)
- **Phenomenon & Story**: Puget Sound, Washington (`47.6°N, 122.5°W` • standalone Salish Sea pin). A master forager (web pounce, shell drilling, midden) lays tens of thousands of rice-grain eggs in braided strings, then never leaves and never eats through a 5–10-month brood. She grows thinner and paler until her paralarvae swim up toward the moonlit water. The episode closes on the 53-month deep-sea brood record. No den depth in metres anywhere (C24: the HUD reads `Shallow den`).
- **Signature Stage**: Reef → den → night water column, with a Tier 4 Brood Card (a calendar ring with no month numbers) and an invertebrate 5-layer Radiographic X-Ray. The stars are the pulsing optic glands (hedged to octopuses / the studied species), a stomach that fills then empties, arm nerve cords, embryo eyes, and three hearts with blue blood. Every on-screen claim traces to the Science Claims Table (C1–C26).
### Hero Diver: Leatherback Sea Turtle (*Dermochelys coriacea*) — *The Jelly Paradox* (`0–1,200 m`, `121 atm`) · `[Implemented]`
- **Design Package**: [DESIGN.md](./diver-a-leatherback-turtle/DESIGN.md) • [Interactive Preview (`preview.html`)](./diver-a-leatherback-turtle/preview.html) • [Storyboard (`storyboard.svg`)](./diver-a-leatherback-turtle/storyboard.svg)
- **Phenomenon & Story**: Off Nova Scotia, Canada (`43.5°N, 64.5°W` • Atlantic Canada cluster). The largest sea turtle on Earth pairs `+18°C` gigantothermy and countercurrent flipper-base heat exchangers with a flexible, ribless 7-ridge carapace and backward-pointing throat spikes to hunt Lion's Mane jellies, Moon jellies, and deep bioluminescent pyrosomes down to `1,200 m` across Normal, Deep, and Calm Pelagic Rest modes.
- **Signature Stage**: Figure-8 wing-flight swimming with viewport-aware centerpiece zoom (`1.55×` desktop / `1.15×` mobile `< 640 px`), 5-layer Radiographic X-Ray (articulated dermal carapace + flipper kinematics, two-lobed heart, flipper heat exchangers, flattening windpipe, barely-filling stomach, and spiky throat ratchet with cyan water jet), 7 narration WAVs, and 4 adaptation cards.

### Episode 20: Sailfish (*Istiophorus platypterus*) — *The Invisible Sword* (`0–5 m`, `~134 s`) · `[Implemented]`
- **Design Package**: [DESIGN.md](./episode-20-sailfish/DESIGN.md) • [Interactive Preview (`preview.html`)](./episode-20-sailfish/preview.html) • [Storyboard (`storyboard.svg`)](./episode-20-sailfish/storyboard.svg) • Deferred polish: [nice-to-have-fixes.md](./episode-20-sailfish/nice-to-have-fixes.md)
- **Phenomenon & Story**: Off Isla Mujeres, Mexican Caribbean (`21.6°N, 86.6°W` • Gulf of Mexico & Florida Straits cluster). Busts the "110 km/h" speed myth (top speed nearer `30 km/h`) and shows the real superpowers: a needle-thin bill that slips inside a sardine school unnoticed, a sideways slash whose tip reaches `~6 m/s • ~13 g`, and a pack of 6 that takes turns—lefties and righties—so each slash wounds sardines for the next hunter (`~1 in 4` attacks catch).
- **Signature Stage**: Sunlit surface baitball with a 4-beat forensic replay (`1.0× Real Speed → ↺ Rewind → ↺ 70× Slow-Mo → Live Settle`) plus an adaptive synchronized **Top-View Inset** of the `±40°` slash, `LEFTY`/`RIGHTY` turn-taking badges, Tier 4 Hunt Card, and a 5-layer Radiographic X-Ray (one-side-worn rostrum micro-teeth, sail fin rays + erector muscles, gills, heart, filling stomach). Every on-screen claim traces to the Science Claims Table (C1–C17).

### Episode 19: Scalloped Hammerhead Shark (*Sphyrna lewini*) — *The Breath-Holding Shark* (`18–800 m`, `~116 s`) · `[Implemented]`
- **Design Package**: [DESIGN.md](./episode-19-scalloped-hammerhead/DESIGN.md) • [Interactive Preview (`preview.html`)](./episode-19-scalloped-hammerhead/preview.html)
- **Dual-View Synchronized Stage**: True side-profile main stage paired 1:1 with a stacked right-edge **Top-Down Dorsal Inset** (`144 × 150 px`) beneath `THERMAL THERMOS`, showcasing the scalloped T-bar cephalofoil sweep, `~42°` forward binocular cone, `< 1 m` Ampullae of Lorenzini electro-lock on a bioluminescent jewel squid, and bilateral 5-gill banks sealing at `> 90 m` and chilling `-2.8°C` at `~290 m` on ascent.

### Episode 18: Marbled Electric Ray (*Torpedo marmorata*) — *The 200-Volt Living Battery* (`12–65 m`, `~105 s`) · `[Implemented]`
- **Design Package**: [DESIGN.md](./episode-18-marbled-electric-ray/DESIGN.md) • [Interactive Preview (`preview.html`)](./episode-18-marbled-electric-ray/preview.html)
- **Phenomenon & Forensic Stage**: Mediterranean / Sicily (`37.5°N, 15.2°E` • Euro-African Atlantic). Paired kidney-shaped electrogenic organs stack `~500` hexagonal columns of `~450` modified muscle cells (**electrocytes**) in series to fire `~200 V` pulses at `200+ Hz` from beneath a camouflaged sand cloak, presented with a 4-beat forensic replay (`1.0× Real Speed → ↺ Rewind → ↺ 25× Slow-Mo Replay → Live Settle`), 5-layer Radiographic X-Ray, and live Bioelectric Scope.

---

### Idea 1: Context-Aware Gemini Sidekick ("Ask Gemini" on Clicked Entities — Grok-on-X Style)

#### Concept & UX Flow
- **Trigger inside `#fact-popup`**: Keep `#fact-popup` crisp and readable while pausing the simulation automatically, and add a compact **"Ask Gemini…"** prompt bar / button docked cleanly at the bottom of the fact popup.
- **Bottom-Right Conversation Drawer**: Submitting a question or clicking a quick-start prompt expands a docked **bottom-right Gemini conversation modal** containing:
  - **Visual Creature / Phenomenon Portrait**: Rendered directly from our procedural `<canvas>` art into an offscreen mini-canvas thumbnail in the drawer header (no external image scraping needed across 35+ species).
  - **Condensed Fact Summary**: Core description + diver interaction snippet for quick reference.
  - **One-Tap Kid Starter Chips (3 per entity)**: Reduces blank-box typing friction for younger learners (e.g., *"Why doesn't 380°C water boil?"*, *"Compare its size to a school bus"*, *"What eats it?"*).
  - **Free-Text Follow-Up Input + Streaming Replies**: Uses a fast Gemini Interactions API model with SSE token streaming so replies start appearing immediately.

#### Live Simulation Context Grounding
Every chat request includes a structured snapshot of what is happening on screen right now (`ts/app.ts`), so answers feel anchored to the live dive rather than generic encyclopedia copy:
- Active diver species, dive phase / Rare Episode chapter
- Current depth (`m`), hydrostatic pressure (`atm`), and water temperature (`°C`)
- Species lore (`description`, `huntFact`, and diver interaction notes)

#### Critique, Safeguards & Architecture Notes
1. **Backend Proxy Required**: Introduce a lightweight unified Node.js backend service exposing a streaming `POST /api/chat` endpoint (plus `GET /api/health` and `API.md`), server-side rate limiting, and **graceful offline fallback** (hiding/disabling chat cleanly when offline or unconfigured).
2. **Kid-Friendly Persona Constraints**: Enforce a strict system prompt limiting answers to **2–3 punchy, curious, scientifically accurate sentences** calibrated for kids (everyday size analogies, zero jargon walls, strictly factual biology/physics).
3. **HUD Layout Coordination**: While the bottom-right Gemini drawer is open, temporarily hide/dim `.hud-right` (`mission-card`), `.story-dock`, and `#fact-popup` so overlays never collide or clip on smaller viewports.

#### Implemented In
- Unified Node.js proxy & strict static allowlist: [`ts/server.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/server.ts), [`plans/API.md`](file:///home/antigravity_users/work/DeepForagers/plans/API.md)
- Shared grounding, starter chips, validation & rate limiter: [`ts/chatContext.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/chatContext.ts)
- Frontend SSE streaming client & UI: [`ts/chatClient.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/chatClient.ts), [`ts/renderer.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/renderer.ts) (`renderEntityPortrait`), [`ts/app.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/app.ts), [`index.html`](file:///home/vijay/work/Antigravity/DeepForagers/index.html), [`styles.css`](file:///home/vijay/work/Antigravity/DeepForagers/styles.css)
- Automated unit & HTTP/SSE tests: [`tests/chat.test.ts`](file:///home/vijay/work/Antigravity/DeepForagers/tests/chat.test.ts)

---

### Idea 2: Documentary-Style Voiceover Narration (*Planet Earth* Naturalist Archetype)

#### Concept & Narration Beats
- **Fixes the "Reading vs. Watching" Split**: Lets kids keep their eyes fixed on X-Ray organs, depth gauges, sonar waves, and wildlife instead of reading bottom banner paragraphs—turning **Cinema Mode (`H`)** into a true mini-documentary.
- **Naturalist Voice Archetype**: Direct a **warm, hushed, unhurried wildlife narrator** (measured cadence, gentle awe, crisp pause before the science punchline)—explicitly crafting an original archetype rather than cloning or imitating a real celebrity's voice.
- **Factual Evidence Cue Scripts**: Leverage existing milestones (`DESCENT_MILESTONES`, hunt reveals) and fixed Rare Episode chapters (`The Antarctic Brinicle` & `Black Smokers & Yeti Crabs`), rewritten specifically for **spoken cadence** so speech complements rather than duplicates the banner text.

#### Critique, Pacing Physics & Audio Mixing
1. **Real-Time Pacing & Anti-Queue Rules (Critical)**:
   - Anchor narration only to major transitions (launch, signature descent adaptations, hunt/sleep reveal, species returns, and the 4 episode chapters), **drop stale pending cues** instead of stacking a backlog, **auto-skip cues at `2×` speed**, and smoothly stop on pause or diver switch.
2. **Audio Mixing (`ts/audio.ts`)**:
   - Duck ambient ocean rumble and sharp SFX by **~6–10 dB** whenever voiceover plays, smoothly swelling sound effects back up between lines.
   - Expose an independent **Narrator On/Off** (`Voice` / `N`) toggle alongside Ocean & Sonar SFX (`M`).
3. **Pre-Generated Static Clips vs. Live TTS Trade-Off**:
   - **Pre-Generated Static Clips** (batch-generated offline via Gemini TTS for Rare Episodes + core dive beats): **$0 runtime cost**, **0 ms playback latency**, offline-friendly, and verified pronunciation for scientific terms (*spermaceti*, *brinicle*, *chemosynthesis*, *Kiwa tyleri*).

#### Implemented In
- Narration engine & species/episode cues: [`ts/narrator.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/narrator.ts)
- Master SFX ducking bus (`sfxBus` / `setDucking`): [`ts/audio.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/audio.ts)
- Top-bar `Voice` (`N`) toggle & speaking indicator: [`ts/app.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/app.ts), [`index.html`](file:///home/vijay/work/Antigravity/DeepForagers/index.html), [`styles.css`](file:///home/vijay/work/Antigravity/DeepForagers/styles.css)
- Offline Gemini TTS generator & static clips: [`scripts/generate-narration.mjs`](file:///home/vijay/work/Antigravity/DeepForagers/scripts/generate-narration.mjs), `audio/narration/*.wav`
- *Note*: Optional live-TTS **"Read Aloud"** playback on Idea 1's Ask Gemini chat replies was intentionally deferred from v1.

---

### Idea 3: Installable Desktop Progressive Web App (PWA)

#### Goal & Desktop UX
- Package **DeepForagers** as an installable standalone desktop **Progressive Web App (PWA)** opening in its own standalone window (`display: "standalone"`, `#041225` ocean theme, zero browser chrome) with offline launch support, bundled local offline typography, lazy audio caching, zero new npm dependencies, and full compatibility with SSE Gemini streaming and server `.env` protection.

#### Implemented In
- Web app manifest & icons: [`manifest.webmanifest`](file:///home/vijay/work/Antigravity/DeepForagers/manifest.webmanifest), `icons/icon.svg`, `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-maskable-512.png`, `icons/apple-touch-icon.png`
- Bundled local offline `.woff2` fonts: `fonts/outfit-latin.woff2`, `fonts/plus-jakarta-sans-latin.woff2` (`@font-face` rules in [`styles.css`](file:///home/vijay/work/Antigravity/DeepForagers/styles.css))
- Strict TypeScript Service Worker & pure cache/route helpers: [`ts/pwa.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/pwa.ts), [`ts/sw.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/sw.ts), [`tsconfig.sw.json`](file:///home/vijay/work/Antigravity/DeepForagers/tsconfig.sw.json)
- Unified Node.js server allowlist & PWA headers (`/manifest.webmanifest`, `/sw.js`, `/pwa.js`, `/fonts/*`, `/icons/*`, keeping `/.env` `404`): [`ts/server.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/server.ts)
- Frontend manifest tags, SW registration, conditional top-bar `#btn-install` button (`beforeinstallprompt`/`appinstalled`), and `online`/`offline` **Ask Gemini** sync: [`index.html`](file:///home/vijay/work/Antigravity/DeepForagers/index.html), [`ts/icons.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/icons.ts), [`ts/app.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/app.ts)
- Unit & HTTP integration tests: [`tests/pwa.test.ts`](file:///home/vijay/work/Antigravity/DeepForagers/tests/pwa.test.ts)

---

### Episode 5: Abyssal Whale Fall — *A 50-Year Deep-Sea City Born From One Giant*

#### Concept & Living Time-Lapse Beats
- **4-Chapter Arc (`0 → 2,200 m`, `221 atm`, `~96 s`)**: Opens at the polar surface with *epimeletic* (caregiving) pod mates buoying a weakened elder whale for a final breath before parting into twilight, then advances a 5-year ecological time-lapse across mobile scavengers (**Sleeper Sharks**, knot-tying **Hagfish**, **Rattail Fish**, **Giant Deep-Sea Isopods**), crimson feathered **Osedax ("Zombie") Bone-Eating Worms**, and glowing chemosynthetic sulfophilic reefs.
- **Interactive Clicking & AI Exploration**: Clicking the Whale Fall pod/reef opens the custom **Whale Fall** Fact Card and mini-portrait (`whalefall_reef`) with 3 tailored Gemini starter questions; all 4 new seafloor species also populate the Polar Field Guide and spawn with species-calibrated steering tiers (`KIND_TEMPERAMENT_TIER`).

#### Implemented In
- Episode state machine, 4-chapter lifecycle & seabed hazard bounds: [`ts/types.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/types.ts), [`ts/episodes.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/episodes.ts) (`createWhaleFallEpisodeState`, `stepWhaleFallEpisode`)
- Surface pod vigil, skeleton cross-fade, *Osedax* bloom & sulfophilic mats renderer: [`ts/renderer.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/renderer.ts) (`_drawWhaleFallEpisode`, `renderEntityPortrait`)
- Scavenger species catalog, temperament tiers & Gemini context: [`ts/data.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/data.ts), [`ts/steering.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/steering.ts), [`ts/chatContext.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/chatContext.ts)
- Clickable hitbox, `E` cycling, story cues, 3-column Episode Grid & unit tests: [`ts/app.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/app.ts), [`index.html`](file:///home/vijay/work/Antigravity/DeepForagers/index.html), [`styles.css`](file:///home/vijay/work/Antigravity/DeepForagers/styles.css), [`tests/simulation.test.ts`](file:///home/vijay/work/Antigravity/DeepForagers/tests/simulation.test.ts), [`tests/chat.test.ts`](file:///home/vijay/work/Antigravity/DeepForagers/tests/chat.test.ts)
- Documentary cues (`whalefall_ch0`–`whalefall_ch3`) in [`ts/narrator.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/narrator.ts) play via Web Speech fallback until studio `.wav` clips are generated via `npm run generate:narration`.

---

### Episode 4: The Great Diel Vertical Migration — *Earth's Largest Living Wave*

#### Concept & Living Elevator Beats
- **4-Chapter Arc (`580 → 38 → 580 m`, ~100 s, works across all 4 divers)**: Models polar equinox twilight (`Polar Dusk → The Rising Wave → Phantom Seafloor → Pre-Dawn Retreat`), tracking an authentic logistic isolume depth (`computeIsolumeDepth`) and dynamic starlight counter-illumination (`computeDvmCounterIllumination`).
- **Snoozing Daytime & Surface Predators (`z z z`)**: At nightfall, huddled **Penguins** and a hauled-out **Leopard Seal** snooze on surface sea-ice floes, two silhouetted **Sperm Whales** bob completely vertical nose-up in brief pillar-sleep power-naps, and a slow-logging **Orca** drifts in unihemispheric half-brain sleep—before stirring awake at polar dawn to trigger the living wave's rapid retreat.
- **"Phantom Seafloor" Acoustic Backscatter**: Echolocation pings (from Sperm Whale / Narwhal, or overhead research echosounder when playing as a non-echolocating Seal) bounce horizontally off the packed lanternfish swim-bladder layer like a false seabed.

#### Implemented In
- Pure isolume, counter-illumination & 4-chapter state machine: [`ts/types.ts`](file:///home/antigravity_users/work/DeepForagers/ts/types.ts), [`ts/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts) (`computeIsolumeDepth`, `computeDvmCounterIllumination`, `createDvmEpisodeState`, `stepDvmEpisode`)
- Polar twilight sky/starlight cycle, stratified DSL shoals, Phantom Seafloor echo & sleeping predators: [`ts/render/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/render/episodes.ts) (`drawDvmEpisode`), [`ts/renderer.ts`](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts)
- Diver elevator choreography, wildlife herding, narration cues, Gemini context & UI: [`ts/simEngine.ts`](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/content.ts`](file:///home/antigravity_users/work/DeepForagers/ts/content.ts), [`ts/chatContext.ts`](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts), [`index.html`](file:///home/antigravity_users/work/DeepForagers/index.html), [`styles.css`](file:///home/antigravity_users/work/DeepForagers/styles.css)
- Unit, trajectory & chat tests: [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts), [`tests/trajectory.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/trajectory.test.ts), [`tests/chat.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/chat.test.ts)

---

### Episode 5: Humpback Whale Bubble-Net Feeding — *An Acoustic Trap Made of Air*

#### Concept & Living Physics Beats
- **4-Chapter Arc (`0–60 m`, ~94 s, 3-Whale Cooperative Pod)**: Models the Antarctic Peninsula krill-feeding collaboration (`Spiral Dive → Bubble Curtain → Vertical Lunge → Baleen Filter`), hiding the unrelated Hero Diver while rendering three distinct Humpback Whales (*Megaptera novaeangliae*) with knobby rostrum tubercles, long white-underside scalloped pectoral flippers, and expandable ventral pleats.
- **Boyle’s Law Spiral Net & Krill Herding**: Air released at ~52 m expands by Boyle’s Law ($r \propto (1 + d/10)^{-1/3}$, ~6× volume gain by `0 m`) inside a 2.5D depth-sorted cylinder curtain while `applyBubbleNetHerding` compacts the Antarctic krill baitball inward.
- **120 dB Trumpet Call, Unison Lunge & Live Baleen X-Ray**: In Ch 2, a Web Audio trumpet blast (`playHumpbackTrumpet`) & rising shockwave pin the krill before all three 40-ton whales rocket vertically through `0 m` waves in unison (`playSplash`), inflating accordion throat pleats to engulf ~15,000 gallons—followed by Live Baleen X-Ray (`X`) inspection of translucent keratin comb plates and tongue press-out filtration in Ch 3.

#### Implemented In
- Pure Boyle expansion, krill herding & 4-chapter state machine: [`ts/types.ts`](file:///home/antigravity_users/work/DeepForagers/ts/types.ts), [`ts/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts) (`computeBubbleExpansionRadius`, `applyBubbleNetHerding`, `createBubbleNetEpisodeState`, `stepBubbleNetEpisode`)
- 2.5D pod choreography, humpback anatomy & Live Baleen X-Ray: [`ts/render/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/render/episodes.ts) (`drawBubbleNetEpisode`), [`ts/renderer.ts`](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts) (`bubble_net_pod` hit-test & portrait)
- Acoustic trumpet/chorus Web Audio, narration cues, Gemini context & UI: [`ts/simEngine.ts`](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts), [`ts/audio.ts`](file:///home/antigravity_users/work/DeepForagers/ts/audio.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/content.ts`](file:///home/antigravity_users/work/DeepForagers/ts/content.ts), [`ts/chatContext.ts`](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts), [`index.html`](file:///home/antigravity_users/work/DeepForagers/index.html), [`styles.css`](file:///home/antigravity_users/work/DeepForagers/styles.css)
- Unit, trajectory & chat tests: [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts), [`tests/trajectory.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/trajectory.test.ts), [`tests/chat.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/chat.test.ts)

---

### Idea 5: Structured Gemini Sidekick Responses (Brief Scene Intro + Direct Answer) & Smooth Read Aloud

#### Concept & UX Flow
- **Clean 2-Paragraph Separation**: Eliminates scene-setting clutter before the explanation by structuring initial Gemini answers into:
  - **Paragraph 1 (Brief Scene Intro — 1–2 sentences max)**: Anchors the clicked creature/phenomenon to live depth, pressure, temperature, diver, or dive phase.
  - **Paragraph 2 (Direct, Information-Dense Answer)**: Starts immediately after a blank line with bold-highlighted scientific facts answering every sub-question (allowing a concise Paragraph 3 for 3+ sub-questions, while follow-up turns jump directly into the answer).
- **Smooth Single-Utterance Paragraph Read Aloud**: `splitSpeechChunks()` normalizes terminal punctuation per paragraph and packs full multi-paragraph Gemini answers into a single `SpeechSynthesisUtterance` (up to `2,000` chars) so Web Speech API delivers a natural ~1 s paragraph breath instead of stalling several seconds between utterances.

#### Implemented In
- Structured prompt rules & single-utterance speech chunking: [`ts/chatContext.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/chatContext.ts) (`buildSystemInstruction`, `splitSpeechChunks`)
- Automated unit assertions: [`tests/chat.test.ts`](file:///home/vijay/work/Antigravity/DeepForagers/tests/chat.test.ts)

---

### Idea 6: Smart Click Forgiveness for Fast-Moving Fish (`~1 s` Screen-Space Trail Buffer)

#### Concept & UX Flow
- **1-Second Lookback Screen-Space Trail**: Records visible prey & creature screen hitboxes at `~20 Hz` (`ClickTrailBuffer(1000, 50)`) so clicks slightly behind darting fish or scrolling camera frames still open the right Fact Card.
- **Swept Segment Matching & Modal Safety**: Walks trail frames newest-to-oldest using exact point-to-segment distance (`pointToSegmentDistance`), prioritizes the most recent entity on overlap, emits sparkles cleanly, preserves strict hover outlines via `_hitTestCanvas`, returns `null` on empty water, and skips trail fallback whenever `#fact-popup` or `#gemini-drawer` is open so empty-water clicks always dismiss overlays cleanly.

#### Implemented In
- Pure DOM-free swept trail buffer: [`ts/hitHistory.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/hitHistory.ts) (`ClickTrailBuffer`, `pointToSegmentDistance`)
- Loop sampling, trip/resize clears & click fallback: [`ts/app.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/app.ts)
- Offline PWA precaching & unit tests: [`ts/pwa.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/pwa.ts), [`tests/simulation.test.ts`](file:///home/vijay/work/Antigravity/DeepForagers/tests/simulation.test.ts)

---

### Live Bio-Physics C: Bioluminescent "Burglar Alarm" & Counter-Illumination
- **Spinning Pinwheel Defense & Twilight Glow**: Startled **Crown Bioluminescent Jellies** and **Rainbow Comb Jellies** erupt into an 8-node rotating cyan/violet *Atolla*-style burglar alarm ring (`computeBurglarAlarmPhase`) paired with crystalline chimes (`playBiolumPulse`), while **Antarctic Lanternfish** match overhead twilight skylight (`computeCounterIlluminationIntensity`) via dynamic ventral photophore camouflage glows and startled deep squids emit cyan distraction sparkles.
- **Implemented In**: [`ts/data.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/data.ts), [`ts/renderer.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/renderer.ts), [`ts/audio.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/audio.ts), [`ts/app.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/app.ts), [`tests/simulation.test.ts`](file:///home/vijay/work/Antigravity/DeepForagers/tests/simulation.test.ts).

---

### Live Bio-Physics E: Antarctic Icefish "Clear Blood" X-Ray Reveal
- **Zero-Hemoglobin Glass Physiology**: With X-Ray ON, approaching an **Antarctic Crocodile Icefish** (`computeIcefishXrayAlpha`) reveals its translucent spine, stark white hemoglobin-free gill arches, beating icy-blue clear heart, and clear plasma vessels alongside an upright `'Clear Blood • 0% Hemoglobin'` label (and inside its Gemini portrait thumbnail).
- **Implemented In**: [`ts/data.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/data.ts), [`ts/renderer.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/renderer.ts), [`ts/app.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/app.ts), [`tests/simulation.test.ts`](file:///home/vijay/work/Antigravity/DeepForagers/tests/simulation.test.ts).

---

### Live Bio-Physics F: Sperm Whale "Coda" Dialect Exchanges
- **Deep-Trench Acoustic Duets**: Passing **Bull Sperm Whales** (`bull_sperm_whale_neighbor`) can now meet our Hero Bull Sperm Whale as well as other divers, scheduling deterministic rhythmic clan patterns (`Antarctic 3+2`, `Southern 5R`, `Polar 1+1+3` via `getSpermWhaleCodaPattern`), trading golden acoustic arcs (`isCoda`) and forehead flashes (`codaGlow`) synced to woody harmonic Web Audio clicks (`playCodaClick`).
- **Implemented In**: [`ts/types.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/types.ts), [`ts/data.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/data.ts), [`ts/audio.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/audio.ts), [`ts/renderer.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/renderer.ts), [`ts/app.ts`](file:///home/vijay/work/Antigravity/DeepForagers/ts/app.ts), [`tests/simulation.test.ts`](file:///home/vijay/work/Antigravity/DeepForagers/tests/simulation.test.ts).

---

### Live Bio-Physics A: Stroke-and-Glide Negative Buoyancy
- **Motionless Negative-Buoyancy Freefall (`50%` O₂ Savings)**: Past species-specific lung-collapse depths (**Elephant Seal `75 m`**, **Weddell Seal `85 m`**, **Arctic Narwhal `100 m`**, **Bull Sperm Whale `110 m`**, including Elephant Seal deep sleep descents to `~300 m`), deep-descending and downward-repositioning divers ease via continuous `swimPhase` into sustained motionless freefall (`computeStrokeAndGlideState`), cutting oxygen burn by **50%** (`computeOxygenDrainPerSec`), trailing subtle laminar slipstream lines (`_drawGlideSlipstream`), switching a prominent single-row high-contrast HUD badge from **`Stroking`** (amber-gold) to slow-breathing neon **`Gliding (Freefall)`** (aqua-mint, with an emerald oxygen bar conservation tint and instant hover science tooltip for `0% Fluke Effort • -50% O₂`), playing a soft underwater slipstream cue (`playGlideEngage`), and grounding **Ask Gemini** with live `glideActive` / `flukeEffortPct` telemetry.
- **Implemented In**: [`ts/types.ts`](file:///home/antigravity_users/work/DeepForagers/ts/types.ts), [`ts/data.ts`](file:///home/antigravity_users/work/DeepForagers/ts/data.ts), [`ts/audio.ts`](file:///home/antigravity_users/work/DeepForagers/ts/audio.ts), [`ts/chatContext.ts`](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts), [`ts/renderer.ts`](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`index.html`](file:///home/antigravity_users/work/DeepForagers/index.html), [`styles.css`](file:///home/antigravity_users/work/DeepForagers/styles.css), [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts), [`tests/chat.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/chat.test.ts).

---

### Live Bio-Physics B: Boyle's Law Dynamic Bubble Sizing
- **Hydrostatic Gas Compression & Buoyant Rise**: Buoyant underwater air bubbles (`emitBubbles`) rise toward `0 m` and dynamically expand/compress via `computeBoyleBubbleRadius` ($r(d) = r_0 \cdot (1 + d/10)^{-1/3}$), rendered with translucent air-filled interiors, crisp rims, and specular highlights during `FLUKING`, `SURFACING`, and Weddell Seal `Bubble Flush!`.
- **Implemented In**: [`ts/types.ts`](file:///home/antigravity_users/work/DeepForagers/ts/types.ts), [`ts/data.ts`](file:///home/antigravity_users/work/DeepForagers/ts/data.ts), [`ts/simEngine.ts`](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts), [`ts/renderer.ts`](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts), [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts).

---

### Live Bio-Physics D: Polar Thermocline / Halocline Shimmer & Sonar Refraction
- **200–260 m Density Boundary & Snell's-Law Bending**: `computeOceanTemperature` steps smoothly across `200–260 m` from `-1.3°C` Polar Surface Water to warmer Circumpolar Deep Water (`+1.1°C` at `1,200 m`), paired with a subtle undulating shimmer ribbon (`_drawThermoclineBand`), sideways marine-snow shear, and faint refracted sonar arc deflection across `230 m`.
- **Implemented In**: [`ts/data.ts`](file:///home/antigravity_users/work/DeepForagers/ts/data.ts), [`ts/renderer.ts`](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts), [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts).

---

### Live Bio-Physics J: Myoglobin Muscle O₂ Store (X-Ray)
- **Species-Accurate O₂ Partitioning**: Renders a dorsal/tail myoglobin band across all 4 divers (`drawMyoglobinMuscleBand`, `computeMyoglobinState`) shifting from bright oxymyoglobin crimson to dark deoxymyoglobin plum as O₂ depletes, highlighting muscle-dominant storage in Sperm Whales & Narwhals (`50%` muscle / `41%` blood) vs. blood-dominant storage in Weddell & Elephant Seals (`60–65%` blood / `30–35%` muscle), grounded in Ask Gemini when X-Ray is ON.
- **Implemented In**: [`ts/divers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/divers.ts), [`ts/data.ts`](file:///home/antigravity_users/work/DeepForagers/ts/data.ts), [`ts/render/divers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/render/divers.ts), [`ts/chatContext.ts`](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts), [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts).

---

### Live Bio-Physics M: Bioluminescent "Liquid Light" Hydrodynamic Wake
- **Turbulent Plankton Sparkles & Glide Contrast**: Active tail/flipper strokes below `180 m` shed glowing cyan micro-sparkles (`computeBiolumWakeIntensity`, `emitBiolumWake`), suppressed to `0` during silent `Glide Mode`, paired with a one-time `4.8 s` `🦠` plankton spotlight banner that reverts to the main diver story.
- **Implemented In**: [`ts/data.ts`](file:///home/antigravity_users/work/DeepForagers/ts/data.ts), [`ts/simEngine.ts`](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts).

---

### Live Bio-Physics I: Alveolar Collapse & "No Bends" (`N₂` Block) in X-Ray
- **Rigid Trachea Air Shunt**: Past species lung-collapse depths (`75–110 m`, `computeAlveolarCollapseState`), flexible alveoli flatten and shunt remaining air into the cartilage-ringed trachea (`drawTracheaAirShunt`), displaying `No Bends` in X-Ray mode, emitting a one-time `Alveoli Sealed • No Bends! 🛡️` popup, and grounding Ask Gemini with alveolar-collapse protection.
- **Implemented In**: [`ts/data.ts`](file:///home/antigravity_users/work/DeepForagers/ts/data.ts), [`ts/render/divers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/render/divers.ts), [`ts/simEngine.ts`](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts), [`ts/chatContext.ts`](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts), [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts).

---

### Idea 7: Synchronized Phenomenon Spotlight Balloons (Visual Focus Halo + Story Dock Countdown)

#### Concept & UX Flow
- **Crisp "Magnifying Lens" Focus Balloon & Synchronized Story Dock**: Replaces fleeting `~2.3 s` floating pills with a translucent radial lens halo, cached outer glow bloom, slowly rotating dashed ring (`prefers-reduced-motion` aware), thin inner ring, and auto-flipped `45°` leader badge clamped clear of `.hud-left`, top nav, and `.story-dock`, paired frame-for-frame with a `3 px` top-edge `scaleX` countdown bar and accent border glow on `.story-card.is-spotlight`.
- **Live Motion Tracking (`SpotlightAnchor`)**: Tracks `'hero_part'` (`body | chest | head | tail | dorsal`) via `projectDiverPoint` + `getDiverPartLocalOffset`, `'creature'` via monotonic `CreatureInstance.uid`, and `'world'` coordinates (with smooth off-screen edge fade while letting the Story Dock finish its `3.5 s` read window).
- **Curated 10-Phenomenon Diver Suite & Safeguards**: Highlights `alveoli_sealed`, `glide_mode_engaged`, `biolum_wake`, `thermocline_cross`, `boyle_bubbles` (Weddell `Bubble Flush!` + mid-ascent `22–55 m` trapped-air release across all divers), `myoglobin_store`, `burglar_alarm`, `icefish_clear_blood`, `whale_coda`, and `species_skill` (Narwhal `Tusk-Tap Stun!` foraging priority + `5° Laser` Sleep fallback, Weddell Spleen, Elephant Seal Vasoconstriction, Sperm Whale Spermaceti Cooling) across all **Foraging + Sleep Dives** (`state.episode === null`). Runs on `rawDt` (`3.5 s` + `1.5 s` cooldown), uses a priority-aware 1-slot `pendingSpotlight` queue with staleness checks, stages incoming main stories into `lastMainStory`, dims X-Ray organ pills to `~20%` during `'hero_part'` spotlights, hides in Cinema Mode and paused `2×` inspect zoom (`zoomT > 0.35`), and clears immediately on `IDLE`, `SURFACING`, or `COMPLETE`.

#### Implemented In
- [`ts/types.ts`](file:///home/antigravity_users/work/DeepForagers/ts/types.ts), [`ts/data.ts`](file:///home/antigravity_users/work/DeepForagers/ts/data.ts), [`ts/simEngine.ts`](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts), [`ts/render/divers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/render/divers.ts), [`ts/renderer.ts`](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/pwa.ts`](file:///home/antigravity_users/work/DeepForagers/ts/pwa.ts), [`index.html`](file:///home/antigravity_users/work/DeepForagers/index.html), [`styles.css`](file:///home/antigravity_users/work/DeepForagers/styles.css), [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts).

---

### Episode 6: Antarctic Orca Wave-Washing — *~75° Aerial Drone View*
- **Design Package (Golden-Hour Visual Uplift)**: [DESIGN.md](./episode-06-orca-wave-wash-uplift/DESIGN.md) • [Interactive Preview (`preview.html`)](./episode-06-orca-wave-wash-uplift/preview.html)

#### Concept & Living Physics Beats
- **4-Chapter Arc (`0–40 m`, ~115 s, 4-Orca Type B1 Pod)**: Viewed from a ~75° tilted aerial (`+z` looking down) drone perspective (`Pack-Ice Scout → Formation Surge → Wash & Fracture → Bubble Escape`), showing a 4-orca pod spy-hopping in 3/4 vertical perspective, charging abreast in lockstep to merge four Kelvin bow wakes into one emerald-turquoise constructive soliton crest with flying spray, diving beneath the ice, and driving **2 or 3 randomized passes** that progressively fracture and shrink the sculpted floe until the Weddell Seal washes off and either weaves through faceted brash ice onto organic coastal fast ice (**Escape**) or is encircled in a cooperative pincer (**Capture**).
- **Golden-Hour *Frozen Planet* Visual Uplift**: Sunlit glacial-teal ocean (`#11628b → #05223b`) with NW polar sun wash, directional swells & twinkling champagne-gold glints; sleek ~4.3:1 Type B1 orcas with swept-back pectoral paddles, notched horizontal flukes, diatom-gold eye patches, chevron saddles, 3/4 falcate dorsal fins, glassy fluke prints & submerged caustic shimmer; 2-tier crisp underwater turquoise ice shelves; organic scalloped coastline with continuous undulating snow-drift massifs, basalt nunatak rock ribs, Adélie penguins, seal frost breath, and a gliding Antarctic petrel.
- **4 Independently Clickable Aerial Targets + Radiographic X-Ray (`X`)**: Clicking the **Type B1 Orca Pod** (`orca_wave_pod`), **Weddell Seal** (`orca_wave_seal`), **Constructive Wave Crest** (`orca_wave_crest`), or **Ice Floe/Shelf** (`orca_wave_floe`) opens dedicated Fact Cards, mini-canvas portraits, and tailored Gemini starter chips. Toggling **X-Ray (`X`)** reveals Radiographic Glass sub-ice orcas (articulated spine, ribs, beating heart & thrust vectors) right through the opaque white snow cap, phase-alignment vectors, upright `10.5px Nunito` museum-diagram pills (`drawXrayOrganPills`), and the left-docked **Side-Profile Wave-Lift Inset** during Ch 2–3.
- **Intentional Experience & Dive-Profile Selection**: Retired `Random Adventure` / `Random Next Trip` and the 12% surprise-episode hijack so kids cleanly pick a diver + explicit dive profile (`Typical`, `Deep`, `Sleep`) or one of the 6 Rare Ocean Episodes.

#### Implemented In
- Pure aerial projection, constructive wave interference, flexural fracture & 2–3 pass stepper: [`ts/types.ts`](file:///home/antigravity_users/work/DeepForagers/ts/types.ts), [`ts/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts) (`projectAerialToScreen`, `computeConstructiveWaveHeight`, `computeFloeTiltAndFracture`, `createOrcaWaveWashEpisodeState`, `stepOrcaWaveWashEpisode`)
- ~75° aerial stage, 4 clickable targets, X-Ray sub-ice + side-profile inset & 4 portraits: [`ts/render/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/render/episodes.ts) (`drawOrcaWaveWashEpisode`), [`ts/renderer.ts`](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts)
- Pulsed Type B1 orca call & wave-wash Web Audio, narration cues, 12 chapter-synced spotlights, Gemini context & UI: [`ts/audio.ts`](file:///home/antigravity_users/work/DeepForagers/ts/audio.ts), [`ts/content.ts`](file:///home/antigravity_users/work/DeepForagers/ts/content.ts), [`ts/simEngine.ts`](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts), [`ts/chatContext.ts`](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`index.html`](file:///home/antigravity_users/work/DeepForagers/index.html), [`styles.css`](file:///home/antigravity_users/work/DeepForagers/styles.css)
- Unit, trajectory & chat tests: [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts), [`tests/trajectory.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/trajectory.test.ts), [`tests/chat.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/chat.test.ts).

---

### Episode 7: Abyssal Brine Pool — "The Underwater Lake" (`1,800 m`, `181 atm`, ~96 s)

#### Concept & Living Physics Beats
- **4-Chapter Arc (`Underwater Shore → Salt Beats Heat → Toxic Plunge → Methane Oasis`)**: Models an abyssal salt-diapir brine caldera where **`165 PSU`, `+12.0°C` anoxic brine (`1,137 kg/m³`)** stays trapped beneath cold **`35 PSU`, `+2.2°C` oxygenated seawater (`1,036 kg/m³`)**, demonstrating *"Salt Beats Heat"* thermohaline stratification and reduced-gravity (`g′ ≈ 0.96 m/s²`) slow-motion internal waves.
- **Two-Liquid Frontier & Micro-Zoned Inhabitants**: Sinking crab carcasses and detritus physically bounce and float on the halocline; articulated cutthroat eels (*Synaphobranchus*) dart across the boundary, suffer osmotic/anoxic coil spasms, and recoil upward into breathable seawater; golden *Bathymodiolus* methane mussels, *Alvinocaris* shrimp, white *Beggiatoa* bacterial mats, and wave-retreating *Munidopsis* squat lobsters thrive millimeters above the lethal rim.
- **4 Clickable Targets, 12 Chapter-Synced Spotlights & Live X-Ray (`X`)**: Independently clickable `brine_halocline`, `brine_eel`, `brine_mussels`, and `brine_seep` targets with mini-portraits and Gemini starter chips; X-Ray reveals live salinity/temp/density/O₂ stratification bands, crimson eel gill-shock pulses, halophilic archaea, and emerald-gold mussel methanotroph symbiosis.

#### Implemented In
- First-principles density & halocline wave helpers + 4-chapter stepper: [`ts/types.ts`](file:///home/antigravity_users/work/DeepForagers/ts/types.ts), [`ts/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts) (`computeBrineDensityKgM3`, `computeHaloclineWaveOffsetPx`, `createBrinePoolState`, `stepBrinePoolEpisode`)
- Underwater-lake renderer, articulated eels, rim fauna & X-Ray stratification overlay: [`ts/render/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/render/episodes.ts) (`drawBrinePoolEpisode`), [`ts/renderer.ts`](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts)
- Cold-seep Web Audio, narration cues, 12 chapter-synced spotlights, Gemini context, PWA cache (`v54`) & UI: [`ts/audio.ts`](file:///home/antigravity_users/work/DeepForagers/ts/audio.ts), [`ts/content.ts`](file:///home/antigravity_users/work/DeepForagers/ts/content.ts), [`ts/simEngine.ts`](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts), [`ts/chatContext.ts`](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/pwa.ts`](file:///home/antigravity_users/work/DeepForagers/ts/pwa.ts), [`index.html`](file:///home/antigravity_users/work/DeepForagers/index.html), [`styles.css`](file:///home/antigravity_users/work/DeepForagers/styles.css)
- Unit, trajectory & chat tests: [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts), [`tests/trajectory.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/trajectory.test.ts), [`tests/chat.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/chat.test.ts).

---

### Idea 8: Phenomenon Spotlight Balloons — Phase 2 (Rare Ocean Episodes & Remaining Diver Bio-Physics)

#### Concept & UX Design
- **Chapter-Synced Non-Destructive Episode Spotlights (`storyMode: 'chapter_sync'`)**: Adds 12 visual highlights per Rare Ocean Episode (3 per chapter, spaced with a `2.5 s` recovery pause) plus quiet-gap ambient wildlife spotlights, animating the magnifying-lens halo, corner badge, and `.story-card.is-spotlight` countdown rim without overwriting Story Dock chapter prose or duplicating `storyArchive` rows.
- **Shared Episode-Feature Anchor Resolution**: Resolves `{ kind: 'episode_feature'; episode; featureKey }` anchors live via the single `resolveEpisodeFeatureWorldPos()` helper across renderer, simulation engine, and tests.
- **Expanded Diver Bio-Physics Suite (`10 → 19` Phenomena) & Pacing**: Adds Diving Bradycardia, Exhale-Before-Dive, Species-Specific Sleep Adaptations, Hydrodynamic Whisker Vortex Tracking, Dragonfish Red Sniper-Beam, Lanternfish Counter-Illumination, Prey Capture & Evasion Bio-Mechanics, Acoustic Terminal Buzz / Weddell Laser Trills, and Polar Temperature Inversion, with a `2.5 s` cooldown, max `4` physiology spotlights per phase, pill replacement on first occurrence, and deterministic seeded per-trip physiology sampling (`selectTripPhysiologySpotlights`).

#### Implemented In
- Domain types, pacing constants & episode spotlight beats: [`ts/types.ts`](file:///home/antigravity_users/work/DeepForagers/ts/types.ts), [`ts/data.ts`](file:///home/antigravity_users/work/DeepForagers/ts/data.ts), [`ts/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts), [`ts/simEngine.ts`](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts)
- Renderer anchor resolution, Story Dock sync & tests: [`ts/renderer.ts`](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/pwa.ts`](file:///home/antigravity_users/work/DeepForagers/ts/pwa.ts), [`index.html`](file:///home/antigravity_users/work/DeepForagers/index.html), [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts).

---

### Idea 9: Decluttered Icon-Only Top Bar, Settings Popover & Circular Gemini FAB

#### Concept & UI Design
- **4 Compact Icon-Only Top-Right Controls**: Replaced 8–9 labeled top-bar pills with Play/Pause (`#btn-play-pause`), X-Ray Ribcage-in-Scan-Brackets (`#btn-xray`), Polar Field Guide book + badge (`#btn-guide`), and Settings gear (`#btn-settings` with `.has-custom-state` indicator dot), paired with `@media (hover: hover)` frosted-glass CSS tooltips (`data-tooltip`) and a single-row laptop header down to `1120 px`.
- **Non-Blocking Settings & Controls Popover (`#settings-popover`)**: Houses the 3-way `1× | 1.5× | 2×` Playback Speed selector (`S`), Ocean & Sonar Audio (`M`) and Documentary Voiceover (`N`) switches, Cinema Mode (`H`), Keyboard Shortcuts (`?`), and conditional PWA Install (`#btn-install`) without pausing the live dive or regressing any hotkeys.
- **Circular Icon-Only Gemini FAB (`#btn-gemini-fab`)**: Removed redundant `"Ask Gemini"` text and styled `.gemini-fab` as a circular `52×52 px` amber-gold orb (`46×46 px` mobile) with a burnished rim, breathing halo, and hover tooltip.

#### Implemented In
- Icons, markup & glass styling: [`ts/icons.ts`](file:///home/antigravity_users/work/DeepForagers/ts/icons.ts) (`'xray'`, `'settings'`), [`index.html`](file:///home/antigravity_users/work/DeepForagers/index.html), [`styles.css`](file:///home/antigravity_users/work/DeepForagers/styles.css)
- Popover/state wiring, PWA cache & tests: [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts), [`ts/pwa.ts`](file:///home/antigravity_users/work/DeepForagers/ts/pwa.ts), [`tests/chat.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/chat.test.ts).

---

### Idea 10: Turn-by-Turn Dive Story Archive & Gemini Story Debrief

#### Concept & UX Design
- **Bottom-Right Story Archive Box & Fly-to-Archive Animation**: Captures each outgoing Story Dock beat with start-time stamping (`diveElapsedMinutes` or episode chapter label) and conditional telemetry (`depthMeters`, `oxygenPct`, `bpm`) into a warm-gold archive button inside `#story-card`, animating a GPU-composited ghost pill into the counter while suppressing duplicate/revert beats and persisting the log through dive completion until a new trip starts.
- **Warm-Gold Gemini Story Log & Debrief Drawer**: Clicking the archive auto-pauses and opens `#gemini-drawer` in Dive Story Log mode with a scrollable two-row chronological timeline (including the active `Now` beat), story-aware starter chips, graceful offline/no-API-key timeline reading, and first-turn `DIVE STORY LOG (CHRONOLOGICAL)` grounding sent to Gemini.

#### Implemented In
- Shared `StoryLogEntry` validation & prompt grounding: [`ts/chatContext.ts`](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts), [`ts/server.ts`](file:///home/antigravity_users/work/DeepForagers/ts/server.ts)
- Story archive tracking, fly animation & gold drawer UI: [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts), [`index.html`](file:///home/antigravity_users/work/DeepForagers/index.html), [`styles.css`](file:///home/antigravity_users/work/DeepForagers/styles.css)
- Automated tests: [`tests/chat.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/chat.test.ts), [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts).

---

### Idea 13: Full-Viewport Tabbed Landing Page & Simplified Completion Modal

- **Design Package**: [DESIGN.md](../../features/shipped/landing-page/DESIGN.md) • [Interactive Preview (`preview.html`)](../../features/shipped/landing-page/preview.html)

#### Concept & UX Design
- **Full-Viewport Translucent Landing Shell & Editorial Hero**: Replaces the bottom-docked `#welcome-overlay` modal with a scrollable `inset: 0` dark-glass landing shell (`width: min(92vw, 1120px)`) floating over the live calm ambient ocean canvas. Features a full-width 5-sentence editorial hero (`text-wrap: pretty`) with the whale and seal silhouettes inline beside the **DeepForagers** wordmark. While `#app.is-onboarding` is active, `.top-bar`, HUD panels, depth ruler, progress rail, Story Dock, and `#btn-gemini-fab` stay hidden, and global in-dive hotkeys + `Esc` dismissal are disabled.
- **2-Tab 1-Click Experience Gallery**:
  - **Foraging Heroes (`4`)**: Desktop `2×2` grid (`1`-column mobile) paired with a shared `Typical Dive | Deep / Colossal | Sleep Dive` pill strip that dynamically updates each card's footer launch cue from `DIVER_SPECS[diver].modeLabels[mode]` (`→`).
  - **Miracles from the Deep (`7`)**: Responsive `3 → 2 → 1` column grid of all 7 Rare Ocean Episodes with 1-click direct launch, ARIA `tablist`/`tab`/`tabpanel` semantics, `ArrowLeft`/`ArrowRight` tab switching, and `prefers-reduced-motion` support.
- **Top-Left Home Reset (`#btn-brand`) & Streamlined Completion Modal (`#complete-overlay`)**: Hovering `#btn-brand` mid-dive cross-fades its subtitle cleanly in place to `← Return Home`, and clicking it calls `_returnToLandingHome()` (stopping narration, closing overlays/Cinema Mode, resetting cleanly to calm surface `IDLE` while keeping saved preferences, active tab, and dive profile). When `phase === 'COMPLETE'`, `#btn-brand` glows to open the streamlined `#complete-overlay` (summary + 3-stat strip + **Replay Expedition** + **Explore All Experiences** `#btn-complete-home`, with duplicated 11-card pickers removed).

#### Implemented In
- Markup, glass landing layout & responsive styles: [`index.html`](file:///home/antigravity_users/work/DeepForagers/index.html), [`styles.css`](file:///home/antigravity_users/work/DeepForagers/styles.css)
- 1-click launch, profile cues, `_returnToLandingHome()`, DOM refs & PWA cache (`v56`): [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts), [`ts/pwa.ts`](file:///home/antigravity_users/work/DeepForagers/ts/pwa.ts).

---

### Hero Diver B: Emperor Penguin (*Aptenodytes forsteri*) — "The Micro-Bubble Torpedo" (`0–565 m`, `57 atm`)

- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/diver-b-emperor-penguin/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/diver-b-emperor-penguin/preview.html)

#### Concept & Living Physics Beats
- **Avian `45% / 30% / 25%` O₂ Split, `'vision'` Sense & 4-Layer X-Ray (`X`)**: First diving bird in DeepForagers—inhaling before plunging (`exhalesBeforeDive: false`) with flattened-cornea underwater vision (`senseLabel.icon: 'vision'`), `92 → 15 bpm` bradycardia (`~12 mmHg` hypoxia tolerance), and a bespoke 4-layer Avian X-Ray (**Plumage Air-Coat** that visibly depletes during micro-bubble boost, **Compressible Air Sacs + Rigid Lungs (`45%`)**, **Crimson Pectoral Flight Keel (`25%`)**, and pulsing **`Bradycardia Heart` (`30%`)**).
- **Ice-Shelf Plunge Bookend, Continuous Leopard Seal Chase & Giant Leap**: Stands upright on the snow-covered fast-ice shelf, plunges head-first into the stationary glowing ice opening, and hunts **Antarctic Silverfish** & **Krill** (`105–255 m` Typical) or **Glacial Squid** & **Lanternfish** (`485–565 m` Deep Record). A clickable **Leopard Seal** patrols continuously beneath the ice from `t = 0` (`patrol → stalk → chase → miss`), surging after the ascending penguin around `56 m` to trigger its `1.85×` **Micro-Bubble Boost** + champagne-fizz SFX (`playMicroBubbleBoost`), escaping with a **`148 px` giant parabolic leap** onto the snow shelf and a belly-toboggan slide finale.
- **`Sleep Dive` 4-Second Ice-Shelf Micro-Naps & 5-Hero `3 + 2` Grid**: `Sleep Dive` models real 4-second avian microsleeps (`penguinEyesClosed` + `z z z` alternating with alert glances) atop the `0 m` snow shelf while the Leopard Seal patrols beneath the ice, alongside a 6-track `3 + 2` centered desktop Tab 1 hero gallery (`index.html` / `styles.css`).

#### Implemented In
- Types, icons, content, registry, trips & cycle order: [`ts/types.ts`](file:///home/antigravity_users/work/DeepForagers/ts/types.ts), [`ts/icons.ts`](file:///home/antigravity_users/work/DeepForagers/ts/icons.ts), [`ts/content.ts`](file:///home/antigravity_users/work/DeepForagers/ts/content.ts), [`ts/divers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/divers.ts), [`ts/data.ts`](file:///home/antigravity_users/work/DeepForagers/ts/data.ts), [`ts/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts)
- Continuous Leopard Seal chase, micro-bubble boost, giant leap & micro-naps: [`ts/simEngine.ts`](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts)
- Multi-pose Emperor Penguin, 4-layer Avian X-Ray, krill/lanternfish prey & clickable Leopard Seal: [`ts/render/divers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/render/divers.ts), [`ts/render/creatures.ts`](file:///home/antigravity_users/work/DeepForagers/ts/render/creatures.ts), [`ts/renderer.ts`](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts)
- Audio, chat grounding, Field Guide, 5-hero `3 + 2` grid & PWA cache (`v57`): [`ts/audio.ts`](file:///home/antigravity_users/work/DeepForagers/ts/audio.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/chatContext.ts`](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts), [`ts/pwa.ts`](file:///home/antigravity_users/work/DeepForagers/ts/pwa.ts), [`index.html`](file:///home/antigravity_users/work/DeepForagers/index.html), [`styles.css`](file:///home/antigravity_users/work/DeepForagers/styles.css)
- Automated tests (`127 / 127` passing): [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts), [`tests/trajectory.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/trajectory.test.ts), [`tests/chat.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/chat.test.ts).

---

### Episode 8: Deep-Sea Barreleye Fish — "The Glass-Domed Thief" (`600–800 m`, `61–81 atm`, ~101 s)

- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/episode-08-barreleye-fish/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/episode-08-barreleye-fish/preview.html)

#### Concept & Living Optical Physics Beats
- **Harmonized 4-WOW Twilight Heist (`Ch 1–4`, `~96 s`)**: *Macropinna microstoma* (`~15 cm`) hovers at `700 m` beneath a pulsing `10 m+` colonial siphonophore chandelier—opening with the **"Fake Nostril Eyes"** misdirection before illuminating its transparent fluid-filled skull dome and emerald tubular eyes.
- **`475 nm` Optical Filtering, Gimbal Eye-Lock (`90° → 0° → 90°`) & Nematocyst Deflection**: In Ch 2, a snared copepod triggers a violet alarm ripple along the trailing filaments while an emerald optical scan cone strips away dim `475 nm` blue skylight glare. In Ch 3, the fish pitches nose-up as its tubular eyes counter-rotate `90° → 0°` forward, threads between parting filaments to snatch the copepod, and deflects grazing nematocyst micro-sparks harmlessly off its fluid dome before leveling out in Ch 4.
- **4 Clickable Targets & Live X-Ray (`X`) "Through the Emerald Lens" Inset**: Independently clickable `barreleye_dome`, `barreleye_eyes`, `barreleye_siphonophore`, and `barreleye_prey` targets with Gemini grounding and portraits, plus an X-Ray overlay showing internal optic stalks/brain, dashed FOV cones, and a split raw-blue vs. green-filtered contrast PiP inset.

#### Implemented In
- Pure optical attenuation, gimbal rotation, snare/snatch & dome-deflection state machine: [`ts/types.ts`](file:///home/antigravity_users/work/DeepForagers/ts/types.ts), [`ts/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts) (`createBarreleyeState`, `stepBarreleyeEpisode`)
- Fluid dome, colonial siphonophore chandelier, Emerald Lens X-Ray PiP & hit-testing: [`ts/render/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/render/episodes.ts), [`ts/renderer.ts`](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts)
- Narration cues, audio SFX, landing gallery card, Gemini grounding & tests: [`ts/content.ts`](file:///home/antigravity_users/work/DeepForagers/ts/content.ts), [`ts/audio.ts`](file:///home/antigravity_users/work/DeepForagers/ts/audio.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/chatContext.ts`](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts), [`index.html`](file:///home/antigravity_users/work/DeepForagers/index.html), [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts), [`tests/trajectory.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/trajectory.test.ts), [`tests/chat.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/chat.test.ts).

---

### Idea 14: Interactive Expedition Mini-Globe ("Where on Earth?")

- **Design Package**: [DESIGN.md](../../features/shipped/expedition-mini-globe/DESIGN.md) • [Interactive Preview (`preview.html`)](../../features/shipped/expedition-mini-globe/preview.html)

#### Concept & Living Cartography Beats
- **Zero-Distortion 3D Orthographic Globe (`ts/geoMap.ts`)**: Bundles 33 enriched offline landmass polygons (including Baffin & Ellesmere Islands, South Georgia, Falklands, Cuba, Baja California, Philippines, and Antarctica) projected via an orthonormal camera basis (`[-89.5°, 89.5°]` clamp) with true **Sutherland–Hodgman `z >= 0` front-hemisphere clipping** and circular limb arc stitching.
- **Documentary Fly-To Choreography (`rawDt` Wall-Clock)**: Launches from **Central North America (`39.0°N, 98.0°W`)**, rotates smoothly along a **3D unit-vector great-circle slerp** with a fading flight-path arc, zooms into each experience's audited real-world hotspot (`targetZoom: 2.4×–3.2×`), and settles onto a **Static Canvas + GPU-Composited CSS Beacon Overlay (`0%` idle JS/Canvas CPU)** honoring `prefers-reduced-motion`. Resets to North America on Landing Home return and stays calmly locked on for same-experience Replay (`R`) / Trip #2+.
- **Compact Horizontal HUD Card (`#expedition-globe-card`)**: Consistently docked on the **right side** across all experiences—top-right (`248 px`) during Rare Ocean Episodes (with `.mission-card` top-left) and directly beneath `#mission-card` on the right (`224 px`) during Hero Diver dives—housing an `84 px` circular porthole + place name, `tabular-nums` coordinates, zoom toggle `targetZoom` ↔ `1.00×`, and `↺` replay button, matching `.mission-card` responsive visibility (`<=980 px` Diver, `<=768 px` Episode, `<=580 px` height, Cinema Mode `H`, onboarding, Gemini open).

#### Implemented In
- Shared location type & per-experience hotspot catalog: [`ts/types.ts`](file:///home/antigravity_users/work/DeepForagers/ts/types.ts) (`GeoLocation`), [`ts/divers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/divers.ts), [`ts/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts)
- 3D slerp, front-hemisphere clipping, offline landmass vectors, transition state machine & canvas renderer: [`ts/geoMap.ts`](file:///home/antigravity_users/work/DeepForagers/ts/geoMap.ts)
- Compact horizontal HUD card, CSS beacon overlay, Episode 8 PiP clearance, lifecycle hooks & PWA cache (`v61`): [`index.html`](file:///home/antigravity_users/work/DeepForagers/index.html), [`styles.css`](file:///home/antigravity_users/work/DeepForagers/styles.css), [`ts/render/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/render/episodes.ts), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/pwa.ts`](file:///home/antigravity_users/work/DeepForagers/ts/pwa.ts)
- Automated cartography & state-machine tests (`134 / 134` passing): [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts), [`tests/pwa.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/pwa.test.ts).

---

### Episode 9: Pelagic Thresher Shark — "The Underwater Bullwhip" (`18–25 m`, `2.8–3.5 atm`, ~90 s)

- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/episode-09-thresher-shark/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/episode-09-thresher-shark/preview.html)

#### Concept & Living Hydrodynamic Beats
- **Field-Verified Sunlit Pelagic Stage (`22 m`, `3.2 atm`, `22.0°C`)**: Grounded in Oliver et al.'s (2013) field observations where ambient pressure allows a `~26 m/s` (`94 km/h`) caudal tip + trailing vortex core ($\Delta P_{\text{eff}} \approx 4.6\text{ atm} > 3.2\text{ atm}$) to nucleate true vapor cavitation micro-bubbles.
- **3-Beat Documentary Ch 3 Climax (`1.0×` Full-Speed → `0.25×` Slow-Mo Replay → Back to Live)**: Driven by a pure zero-buffer `evaluateThresherStrike(strikeU)` clock—first firing a blinding `~0.5 s` overhead whip-crack with sharp underwater crack SFX (`playThresherWhipCrack`), flashing a brief rewind transition, and immediately replaying the exact brake-to-whip window at `0.25×` speed with an on-canvas `↺ SLOW-MO REPLAY • 0.25×` pill and time-stretched sub-bass boom (`playThresherSlowMoBoom`).
- **Articulated 9-Segment Scythe Tail, 62-Fish Baitball, Loose Scales & X-Ray (`X`)**: Features flared pectoral braking fins with fin-tip vortices, glittering detached silver scales, 4 independently clickable targets (`thresher_tail`, `thresher_cavitation`, `thresher_pectorals`, `thresher_baitball`), 12 chapter-synced spotlights, and X-Ray dorsal spine coil + tip low-pressure pocket + concentric shockwave iso-bars.

#### Implemented In
- Pure cavitation math, parametric strike evaluator & 4-chapter state machine: [`ts/types.ts`](file:///home/antigravity_users/work/DeepForagers/ts/types.ts), [`ts/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts) (`computeCavitationPressureDropAtm`, `evaluateThresherStrike`, `createThresherWhipState`, `stepThresherWhipEpisode`), [`ts/simEngine.ts`](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts)
- Sunlit pelagic renderer, 9-segment bullwhip tail, 0.25× replay pill, X-Ray iso-bars & portraits: [`ts/render/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/render/episodes.ts) (`drawThresherWhipEpisode`), [`ts/renderer.ts`](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts)
- Audio SFX, narration cues, HUD, landing gallery card, Gemini grounding & PWA cache (`v59`): [`ts/audio.ts`](file:///home/antigravity_users/work/DeepForagers/ts/audio.ts), [`ts/content.ts`](file:///home/antigravity_users/work/DeepForagers/ts/content.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts), [`ts/chatContext.ts`](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts), [`ts/pwa.ts`](file:///home/antigravity_users/work/DeepForagers/ts/pwa.ts), [`index.html`](file:///home/antigravity_users/work/DeepForagers/index.html)
- Automated tests (`129 / 129` passing): [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts), [`tests/trajectory.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/trajectory.test.ts), [`tests/chat.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/chat.test.ts).

---

### Idea 15: Living Ocean Expedition Atlas Landing Page, Decluttered Live Top Bar & Auto-Summary End Slate

- **Design Package**: [DESIGN.md](../../features/shipped/expedition-atlas-landing/DESIGN.md)

#### Concept & Living Cartography Beats
- **Unified Equal-Earth Expedition Atlas (`ts/atlasMap.ts`)**: Replaces the two-tab landing gallery with an offline Equal-Earth flat world map overlaid on the live ocean canvas, reusing bundled `LAND_POLYGONS` with Antarctica cleanly split at `±180°` along `-89.5°S` (`FLAT_LAND_POLYGONS`, zero horizontal chord artifacts).
- **Living Regional Habitat Clusters → Smooth Zoom → Auto-Spiderfy**: World View (`1.0×`) displays 4 standalone markers (**Arctic Narwhal**, **Barreleye Fish**, **Brine Pool**, **Pelagic Thresher Shark**) and 2 animated Antarctic clusters (**Antarctic Peninsula & Scotia Sea · 7**, **Ross Sea & McMurdo Sound · 3**). Clicking a cluster smoothly zooms (`~4.0×–4.2×`) and deterministically spiderfies co-located pins onto non-overlapping radial positions with dotted leader stems and exact-coordinate anchor dots, paired with viewport-clamped hover/tap preview cards and a unified **`🗺️ Atlas | ☰ All 14`** toggle.
- **Decluttered Live Top Bar & Translucent Auto-Summary End Slate**: Removes `#diver-switcher` and `#episode-switcher`, makes `#btn-brand` (`← Return to Atlas`) always return straight to the Atlas, adds a compact **`Typical | Deep | Sleep 💤`** live dive-profile strip for Hero Divers plus **`Replay (R)`**, and automatically presents a translucent `#complete-overlay` summary slate after animation, narration, spotlights, and the 2 s quiet beat finish (with episode-tailored **Depth / Key Phenomenon / Location** stats and direct top-bar clickability).

#### Implemented In
- Pure Equal-Earth projection, antimeridian Antarctica split, regional clustering, auto-spiderfy & canvas renderer: [`ts/atlasMap.ts`](file:///home/antigravity_users/work/DeepForagers/ts/atlasMap.ts)
- `ExpeditionAtlasController`, decluttered top bar, live profile switching, translucent auto-summary modal & PWA cache (`v66`): [`index.html`](file:///home/antigravity_users/work/DeepForagers/index.html), [`styles.css`](file:///home/antigravity_users/work/DeepForagers/styles.css), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/pwa.ts`](file:///home/antigravity_users/work/DeepForagers/ts/pwa.ts)
- Automated cartography, clustering & spiderfy tests (`138 / 138` passing): [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts), [`tests/pwa.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/pwa.test.ts).

---

### Idea 11: In-Place Story Card Chapter & Phase Jumper + Icon-Only Cinema Mode Restore Button

- **Design Package**: [DESIGN.md](../../features/shipped/chapter-jumper/DESIGN.md) • [Interactive Preview (`preview.html`)](../../features/shipped/chapter-jumper/preview.html)

#### Concept & Zero-Clutter UX
- **In-Place Story Card Chapter & Phase Jumper (`#phase-stepper`)**: Rather than adding an extra HUD panel, upgrades the existing 4-node `#phase-stepper` in the bottom Story Card header into enlarged (`0.8rem` / `7px` dot) clickable/keyboard-focusable controls across both **Rare Ocean Episodes** (`Ch 1`–`Ch 4` with `Ch N · M:SS · Key N` tooltips) and **Hero Diver** dives (`Surface` / `Descent` / `Hunt|Sleep` / `Ascent` with `Step N · <Label> · Key N` tooltips), plus `1`–`4` and `[` / `]` keyboard shortcuts.
- **Deterministic Seek & Synchronized Narration (`seekEpisodeToChapter` & `seekDiverToStep`)**: Re-seeds the active episode or hero trip from `0 s` (preserving `orca_wave_wash` outcome, planned foraging stops, dive mode, and `xrayMode`) and steps the pure simulation forward to the target chapter or phase (`DESCENDING` with first descent milestone cue, `HUNTING` with visible prey + `getHuntCueId` or `SLEEPING` + `sleepCue`, and `ASCENDING` + `getReturnCueId`), snapping camera depth immediately, resetting trip progress cleanly, and stopping stale voiceover.
- **Icon-Only Cinema Mode Restore (`#btn-exit-cinema`)**: Removes visible `"Show HUD"` text and `<kbd>H</kbd>` badge from the floating Cinema Mode restore button, rendering a clean `38px × 38px` eye-icon button with a `"Show HUD · H"` frosted hover tooltip.

#### Implemented In
- Pure chapter/phase start helpers & deterministic fast-forward seek: [`ts/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts) (`getEpisodeChapterStartSec`, `formatEpisodeTimestamp`), [`ts/simEngine.ts`](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts) (`seekEpisodeToChapter`, `getDiverPhaseStepIndex`, `seekDiverToStep`)
- Interactive Story Card stepper (`0.8rem`), icon-only Cinema restore button & shortcuts: [`index.html`](file:///home/antigravity_users/work/DeepForagers/index.html), [`styles.css`](file:///home/antigravity_users/work/DeepForagers/styles.css), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts)
- Unit tests (`142 / 142` passing): [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts).

---

### Episode 11: Blue Whale — "The Biggest Gulp on Earth" (`0–140 m`, Santa Barbara Channel, ~96 s)

- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/episode-11-blue-whale-gulp/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/episode-11-blue-whale-gulp/preview.html)
- **Location**: Santa Barbara Channel off California's Channel Islands (`34.1°N, 119.8°W`), summer–autumn. The Eastern North Pacific population (~1,600–2,000) is the largest blue whale population left, and upwelling along the Channel Islands builds the dense krill swarms that make lunges pay off. Shares the new `california_current` atlas cluster with the Monterey Bay Barreleye.

#### Concept & Living Lunge-Feeding Beats
- **Lunge Engulfment & Parachute Braking**: Accelerates to `~4 m/s`, rolls onto its side, drops its jaw `~80°`, and balloons its pleated throat (ventral groove blubber) around `~83 t` of water (≈ `1.1×` its `~75 t` body mass). Quadratic drag $v(t) = v_0 / (1 + k v_0 t)$ slows it below `1 m/s` in ~7 s—the energy gamble that only pays off in a dense krill swarm.
- **Baleen Sieve**: The jaw closes and the shrinking pouch squeezes water out between ~300 baleen plates per side while the krill stay trapped (~16 t of krill a day).
- **Heartbeat of a Giant**: The heart slows to `~2 bpm` on the dive and races to `~30 bpm` after the surface spout (Goldbogen et al., 2019), with an audible deep heartbeat.
- **4-Chapter Arc**: *A Giant Meets a Swarm* (scale reveal) → *The Lunge* → *The Biggest Gulp on Earth* (pouch balloons, parachute brake, baleen filter) → *Heartbeat of a Giant* (level surfacing, 9 m spout).
- **Visuals & Interactivity**: Side-view whale with articulated jaw, ballooning pleated pouch, baleen comb + filter jets, 280-krill flocking swarm that flinches and is swallowed, X-Ray heart / parachute-drag / sieve overlays and water-filled pouch with krill inside; 4 clickable targets (`bluewhale_pouch`, `bluewhale_baleen`, `bluewhale_krill`, `bluewhale_heart`) and 12 chapter-synced spotlights.

#### Implemented In
- Pure engulfment/drag physics, shared jaw & pouch geometry & 4-chapter state machine: [`ts/types.ts`](file:///home/antigravity_users/work/DeepForagers/ts/types.ts), [`ts/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts) (`computeEngulfedWaterTonnes`, `computeParachuteSpeedMps`, `computeBlueWhaleJawGeometry`, `createBlueWhaleGulpState`, `stepBlueWhaleGulpEpisode`), [`ts/simEngine.ts`](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts)
- California Current renderer, krill swarm, whale body, spout, X-Ray overlays, hit-testing & portrait: [`ts/render/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/render/episodes.ts) (`drawBlueWhaleGulpEpisode`), [`ts/renderer.ts`](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts)
- `california_current` atlas cluster: [`ts/atlasMap.ts`](file:///home/antigravity_users/work/DeepForagers/ts/atlasMap.ts), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts)
- Audio SFX, narration cues & clips, story cards, HUD, completion summary, Gemini grounding & PWA cache (`v79`): [`ts/audio.ts`](file:///home/antigravity_users/work/DeepForagers/ts/audio.ts), [`ts/content.ts`](file:///home/antigravity_users/work/DeepForagers/ts/content.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/chatContext.ts`](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts), [`ts/pwa.ts`](file:///home/antigravity_users/work/DeepForagers/ts/pwa.ts), [`index.html`](file:///home/antigravity_users/work/DeepForagers/index.html)
- Automated tests (`146 / 146` passing): [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts), [`tests/trajectory.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/trajectory.test.ts).

---

### Episode 12: Galápagos Marine Iguana — "The Sun-Powered Cold-Current Diver" (`0–5 m`, Punta Espinoza, Fernandina, ~102 s)

- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/episode-12-marine-iguana/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/episode-12-marine-iguana/preview.html)
- **Location**: Punta Espinoza, Fernandina Island, Galápagos (`0.27°S, 91.44°W`), where the cold Cromwell Current upwells against black lava. Standalone atlas pin.

#### Concept & Living Body-Heat Beats
- **Cold-Blooded in Cold Water**: The only sea-feeding lizard basks on black lava ($T = 37 - 9e^{-0.14t}$), then grazes red algae at `~4 m` in `17°C` water while Newtonian cooling ($k = 0.016$) drains it to the `27°C` turn-back line. The on-scene thermometer is the episode's ticking clock.
- **Heat Hysteresis & Bradycardia**: Warming after haul-out ($k = 0.056$) runs `~2×` faster than cooling; heart rate tracks body heat and halves underwater.
- **Salt Sneeze**: Nasal salt glands fill while grazing and fire an **ACHOO!** spray that leaves a white "salt wig".
- **4-Chapter Arc**: *Charging Up on Black Lava* → *The Plunge* → *Lunch Against the Clock* → *Warm-Up & Salt Sneeze*.
- **Visuals & Interactivity**: Full-frame 56 px/m waterline close-up with sky, volcano, surf, Sally Lightfoot crabs and grazeable algae tufts; articulated walking/sculling/gripping iguana; thermal X-Ray (body colours, heat arrows, heart, salt gland); 4 clickable targets (`iguana_body`, `iguana_claws`, `iguana_salt_gland`, `iguana_algae`) and 12 chapter-synced spotlights. Episode feature fact cards now use a "✨ Try This:" label.

#### Implemented In
- Pure thermal/heart model, shore profile, deterministic path & pose and 4-chapter state machine: [`ts/types.ts`](file:///home/antigravity_users/work/DeepForagers/ts/types.ts), [`ts/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts) (`computeIguanaBodyTempC`, `computeIguanaHeartBpm`, `evaluateIguanaPath`, `evaluateIguanaPose`, `createIguanaColdDiveState`, `stepIguanaColdDiveEpisode`), [`ts/simEngine.ts`](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts)
- Dedicated full-frame renderer, thermal X-Ray, thermometer, hit-testing & portraits: [`ts/render/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/render/episodes.ts) (`drawIguanaColdDiveEpisode`), [`ts/renderer.ts`](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts)
- Audio SFX, narration cues & clips, story cards, HUD, fact-card label, completion summary, Gemini grounding & PWA cache (`v80`): [`ts/audio.ts`](file:///home/antigravity_users/work/DeepForagers/ts/audio.ts), [`ts/content.ts`](file:///home/antigravity_users/work/DeepForagers/ts/content.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts), [`ts/chatContext.ts`](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts), [`ts/pwa.ts`](file:///home/antigravity_users/work/DeepForagers/ts/pwa.ts), [`index.html`](file:///home/antigravity_users/work/DeepForagers/index.html)
- Automated tests (`150 / 150` passing): [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts).

---

### Episode 13: Swordfish — "Bullet-Time at Midnight" (`0–500 m`, `~51 atm`, Straits of Florida, ~108 s)

- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/episode-13-swordfish/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/episode-13-swordfish/preview.html)
- **Location**: Straits of Florida (`25.4°N, 79.6°W`). Joins the Brine Pool in the new **Gulf of Mexico & Florida Straits** atlas cluster.

#### Concept & Warm-Eye Beats
- **Diving into Midnight**: At sunrise the swordfish follows the sinking scattering layer from the surface to `500 m`; water drops from `28°C` to `~9°C` ($T_w = 9 + 19e^{-d/120}$) and light fades to near zero.
- **The Heater Behind the Eyes**: A modified eye muscle makes heat instead of movement, keeping the eyes and brain `~+12°C` above the water while the body runs cold (X-Ray shows the heater and countercurrent exchanger).
- **Bullet-Time**: The squid chase plays twice — through a cold eye (`~4` jerky snapshots/s with ghosts), then through the warm eye (`~10×` better motion vision, shown as a pure `0.3×` elapsed → scene-time warp with trails and a target-lock reticle).
- **The Sword Strike**: The flat bill swings sideways through the school, stuns three squid, and the toothless swordfish swallows one whole.
- **Narration-fitted timing**: The 96 s storyboard runs on a story clock stretched per chapter to `30 / 28 / 24 / 26 s`, so every chapter outlasts its voiceover; decorative motion runs on an ambient clock so a narration hold never looks frozen.
- **Visuals & Interactivity**: Full-frame vertical tracking scene (sunrise sky, sun shafts, marine snow, scattering layer, firefly squid school), thermal X-Ray, cold-eye and bullet-time vision overlays, slash arc and sparks, Water-vs-Eye temperature panel; 4 clickable targets (`swordfish_heater`, `swordfish_eye`, `swordfish_bill`, `swordfish_squid`) and 12 chapter-synced spotlights.

#### Implemented In
- Pure time warp, story clock, thermal/vision model, deterministic dive/stalk/strike path, squid school and 4-chapter state machine: [`ts/types.ts`](file:///home/antigravity_users/work/DeepForagers/ts/types.ts), [`ts/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts) (`computeSwordfishStoryTime`, `computeSwordfishSceneTime`, `computeSwordfishEyeTempC`, `evaluateSwordfishPose`, `evaluateSwordfishSquid`, `createSwordfishBulletTimeState`, `stepSwordfishBulletTimeEpisode`), [`ts/simEngine.ts`](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts)
- Dedicated full-frame renderer, vision overlays, thermal X-Ray, temperature panel, hit-testing & portraits: [`ts/render/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/render/episodes.ts) (`drawSwordfishBulletTimeEpisode`), [`ts/renderer.ts`](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts)
- `gulf_florida` atlas cluster: [`ts/atlasMap.ts`](file:///home/antigravity_users/work/DeepForagers/ts/atlasMap.ts), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts)
- Audio SFX, narration cues & clips, story cards, HUD, completion summary, Gemini grounding & PWA cache (`v83`): [`ts/audio.ts`](file:///home/antigravity_users/work/DeepForagers/ts/audio.ts), [`ts/content.ts`](file:///home/antigravity_users/work/DeepForagers/ts/content.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/chatContext.ts`](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts), [`ts/pwa.ts`](file:///home/antigravity_users/work/DeepForagers/ts/pwa.ts), [`index.html`](file:///home/antigravity_users/work/DeepForagers/index.html)
- Automated tests (`159 / 159` passing), including a narration-fits-chapter guard for every episode: [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts), [`tests/trajectory.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/trajectory.test.ts), [`tests/narration.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/narration.test.ts).

---

### Maintenance: Narration-Fitted Chapter Timing (all episodes)

- **Problem**: Five chapters' voiceover outlasted their animation (Barreleye Ch 1 32 s in 24 s, Barreleye Ch 3, Bubble Net Ch 4 24 s in 16 s, Orca Ch 1, Iguana Ch 4), so the episode froze at the chapter boundary until the narrator finished.
- **Fix**: A shared storyboard "story clock" (`EPISODE_STORY_CLOCKS`, `episodeStoryTime`, `getEpisodeStoryTime` in [`ts/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts)) stretches only the chapters that need it, keeping every beat and spotlight time on the original storyboard. New lengths: Barreleye 26/24/27/24 s (101 s), Bubble Net 22/28/24/20 s (94 s), Orca 19/32/40/24 s (115 s), Marine Iguana 25/26/25/26 s (102 s), Swordfish 30/28/24/26 s (108 s).
- **Narration**: `barreleye_thief_ch0` (32.0 → 23.7 s) and `bubble_net_ch3` (24.3 → 16.2 s) were rewritten shorter and regenerated with the same voice.
- **Guard**: [`tests/narration.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/narration.test.ts) checks every chapter's clip fits its chapter (≥ 1.5 s spare for story-clocked episodes) with no known exceptions left.

---

### Episode 14: Cape Gannet & The Sardine Run — "The 100 km/h Plunge-Dive" (`+30 m` sky → `-12 m` sea, Wild Coast, South Africa, ~96 s)

- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/episode-14-cape-gannet/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/episode-14-cape-gannet/preview.html)
- **Location**: Wild Coast (Port St Johns), Eastern Cape, South Africa (`31.6°S, 29.6°E` • **Indian Ocean / Agulhas Current** — first standalone Indian Ocean pin on the Expedition Atlas).

#### Concept & Ballistic Plunge-Dive Beats
- **4-Chapter Arc (`The Cold Corridor & Baitball → The 100 km/h Living Dart → Bubble Spear & Underwater Flight → Underwater Gulp & Sky Launch`)**: Models the austral-winter Wild Coast Sardine Run (`17°C` coastal upwelling corridor inside the warm Agulhas Current) with dolphin-herded sardine baitballs, powered plunge acceleration from `+30 m` past free-fall to `~98 km/h`, M-tuck mid-air steering → needle-spear lock, `0.22×` impact slow-mo (`~19 g` pulse), trailing silver air-cavity bubble cone with Boyle-expanding bubbles, squadron plunge rain, underwater wing-propelled flipper flight down to `-12 m`, underwater sardine swallow, and buoyant sky launch.
- **Radiographic X-Ray (`X`) & Interactivity**: Full 5-layer radiographic glass stack (`x-ray-spec.md`) revealing articulated avian skeleton, inflatable **subcutaneous neck/chest air-sac airbags**, sealed external nostrils & nictitating goggle highlight, beating `#ff3b5c` heart (`162 → 48 bpm` diving bradycardia) + dorsal aorta, compressing `#ff9ab6` lungs, `#4ade80` stomach filling with the swallowed sardine, upright `drawXrayOrganPills()` with right-edge clearance for the Tier 4 Ballistic Telemetry card, 4 clickable targets (`gannet_airbags`, `gannet_beak_skull`, `gannet_wings`, `gannet_baitball`), and 12 chapter-synced spotlights.

#### Implemented In
- Domain types, deterministic kinematics, state machine & Indian Ocean catalog entry: [`ts/types.ts`](file:///home/antigravity_users/work/DeepForagers/ts/types.ts), [`ts/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts) (`computeGannetPlungeKinematics`, `gannetAltToWorldDepth`, `createGannetPlungeState`, `stepGannetPlungeEpisode`), [`ts/simEngine.ts`](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts)
- Split sky-to-sea renderer, 5-layer X-Ray, Ballistic Telemetry card, hit-testing & mini-portraits: [`ts/render/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/render/episodes.ts) (`drawGannetPlungeEpisode`), [`ts/renderer.ts`](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts)
- Procedural wind/impact/underwater-flight Web Audio, narration cues, HUD, Gemini grounding & PWA cache (`v86`): [`ts/audio.ts`](file:///home/antigravity_users/work/DeepForagers/ts/audio.ts), [`ts/content.ts`](file:///home/antigravity_users/work/DeepForagers/ts/content.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts), [`ts/chatContext.ts`](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts), [`ts/pwa.ts`](file:///home/antigravity_users/work/DeepForagers/ts/pwa.ts)
- Automated tests (`165 / 165` passing): [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts).

---

### Episode 15: Giant Australian Cuttlefish — "The Living Hypnotic Billboard" (`2–8 m` kelp reef, Upper Spencer Gulf, South Australia, ~104 s)

- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/episode-15-giant-cuttlefish/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/episode-15-giant-cuttlefish/preview.html)
- **Location**: Stony Point / Point Lowly, Upper Spencer Gulf, South Australia (`33.0°S, 137.7°E` • **Southern Australia / Temperate Indo-Pacific** — first standalone Australian pin on the Expedition Atlas).

#### Concept & Cephalopod Biomechanics Beats
- **4-Chapter Arc (`The Invisible Rock → The Passing Cloud → The 20-Millisecond Harpoon → Ink Decoy & Vanishing Act`)**: Models the austral-winter Upper Spencer Gulf mass aggregation (`14°C`, `2–8 m` limestone kelp reef) with a hide-in-plain-sight 3D skin papillae camouflage morph, iconic **W-shaped pupil** reveal, continuous undulating ribbon skirt fin, `2.5 Hz` brain-to-skin **Passing Cloud** dark chromatophore + cyan-emerald iridophore waves freezing a blue swimmer crab, `0.18×` bullet-time `25 ms` muscular-hydrostat twin ballistic feeding tentacles, and a Spencer Gulf bottlenose dolphin ambush escaped via backward siphon jet + sculpted **ink pseudomorph** decoy and `< 1 s` rock vanish.
- **First Invertebrate Radiographic X-Ray (`X`) & Interactivity**: Full 5-layer radiographic glass stack (`x-ray-spec.md`) revealing the **chambered aragonite cuttlebone** (`78%` gas neutral buoyancy), **3 beating hearts** (1 central systemic `#ff3b5c` + 2 gill-side branchial hearts) wired to **icy-blue copper hemocyanin vessels**, **donut brain + live skin nerve grid** synced 1:1 to Passing Cloud waves, **coiled cheek-pouch tentacles**, **parrot beak**, and **ink sac**, paired with upright `drawXrayOrganPills()` clearing the Tier 4 **Skin & Buoyancy** telemetry card (`rightMargin = 166 px`), 4 clickable targets (`cuttlefish_skin`, `cuttlefish_cuttlebone`, `cuttlefish_tentacles`, `cuttlefish_ink_decoy`), and 12 chapter-synced spotlights.

#### Implemented In
- Domain types, deterministic kinematics, state machine & Australian catalog entry: [`ts/types.ts`](file:///home/antigravity_users/work/DeepForagers/ts/types.ts), [`ts/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts) (`computeCuttlefishHypnosisKinematics`, `createCuttlefishHypnosisState`, `stepCuttlefishHypnosisEpisode`), [`ts/simEngine.ts`](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts)
- Kelp-reef stage renderer, 3D papillae morph, Passing Cloud shader, 5-layer invertebrate X-Ray, Telemetry card & hit-testing: [`ts/render/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/render/episodes.ts) (`drawCuttlefishHypnosisEpisode`), [`ts/renderer.ts`](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts)
- Procedural Passing Cloud / harpoon-snap / siphon-jet Web Audio, 4 studio narration clips (`audio/narration/cuttlefish_hypnosis_ch0..ch3.wav`), HUD, Gemini grounding & PWA cache (`v89`): [`ts/audio.ts`](file:///home/antigravity_users/work/DeepForagers/ts/audio.ts), [`ts/content.ts`](file:///home/antigravity_users/work/DeepForagers/ts/content.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts), [`ts/chatContext.ts`](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts), [`ts/pwa.ts`](file:///home/antigravity_users/work/DeepForagers/ts/pwa.ts)
- Automated tests (`167 / 167` passing): [`tests/simulation.test.ts`](file:///home/antigravity_users/work/DeepForagers/tests/simulation.test.ts).

---

### Episode 16: Peacock Mantis Shrimp — "The Crossbow Cavitation Boxer" (`5–15 m` Coral Sea reef, Great Barrier Reef, Australia, ~126 s)

- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/episode-16-peacock-mantis-shrimp/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/episode-16-peacock-mantis-shrimp/preview.html)
- **Location**: Outer Ribbon Reefs / Lizard Island, Great Barrier Reef, Australia (`18.3°S, 147.7°E` • **Coral Sea** — first Coral Sea pin on the Expedition Atlas, `>1,800 km` north of Episode 15).

#### Concept & Crustacean Biomechanics Beats
- **4-Chapter Arc (`16-Ch Scan → Crossbow Load → Double-Hit Flash → Burrow Victory`)**: Models a sunlit `26°C`, `8 m` (`1.8 atm`) Coral Sea rubble slope where *Odontodactylus scyllarus* emerges from its coral burrow, rotates twin stalked compound eyes independently with **16 photoreceptor channels** (12 spectral barcode channels + 4 circular/linear polarization channels) and **3 stacked pseudopupils** per eye to rangefind an armored Reef Turban Snail (*Turbo*), loads a hyperbolic-paraboloid (**Pringle-shaped**) calcified **meral saddle** behind a rigid **sclerite latch**, fires its **Bouligand spiral-armored** dactyl club through Chapter 3's **4-beat forensic replay** (`1.0×` real-speed `2.7 ms` snap with motion-blur streak → cyan `↺ Rewind` → `↺ 500×` slow-mo replay via shared zero-buffer `evaluateMantisStrike`, separating **Hit #1 (`1,500 N` at `23 m/s` / `10,400 g`)** from **Hit #2 (`~0.5 ms` later)** vapor cavitation collapse at `~4,700°C` with microsecond **sonoluminescence** light flash → `1.0×` live settle), and hauls its meal home before flaring a circular-polarized **meral-spread threat display** to chase away a Picasso Triggerfish.
- **Crustacean Radiographic X-Ray (`X`) & Interactivity**: 5-layer radiographic glass stack (`x-ray-spec.md`) revealing articulated tergite plates, flexing Pringle-shaped meral saddle with localized amber strain glow, sclerite latch open/locked states, concentric Bouligand spiral rings inside the dactyl club, pulsing `#ff3b5c` dorsal tubular heart + `#38bdf8` blue hemocyanin dorsal vessel, `#38e8ff` pleopod feather gills, `#f472b6` optic lobes, `#ef4462` extensor muscle, and `#4ade80` stomach fill, paired with upright `drawXrayOrganPills()` clearing the Tier 4 **Strike & Strain** telemetry card (`rightMargin = 178 px`), 4 clickable targets (`mantis_saddle_spring`, `mantis_dactyl_club`, `mantis_cavitation_flash`, `mantis_trinocular_eyes`), and 12 chapter-synced spotlights.

#### Implemented In
- Domain types, deterministic $C^0$-continuous kinematics, `evaluateMantisStrike` two-pass evaluator, state machine, calibrated `126 s` story clock (`[0, 33, 63, 96, 126]`) & Coral Sea catalog entry: [`ts/types.ts`](file:///home/antigravity_users/work/DeepForagers/ts/types.ts), [`ts/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts) (`evaluateMantisStrike`, `computeMantisShrimpKinematics`, `createMantisShrimpState`, `stepMantisShrimpEpisode`), [`ts/simEngine.ts`](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts)
- Coral Sea rubble stage renderer, 5-layer crustacean X-Ray, Strike & Strain Telemetry card, hit-testing & mini-portraits: [`ts/render/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/render/episodes.ts) (`drawMantisShrimpStrikeEpisode`), [`ts/renderer.ts`](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts)
- Procedural saddle-creak / real-speed snap / rewind / Hit #1 thwack / Hit #2 cavitation / meral-flare Web Audio, 4 studio narration clips (`audio/narration/mantis_shrimp_strike_ch0..ch3.wav`), HUD, Gemini grounding & PWA cache (`v91`): [`ts/audio.ts`](file:///home/antigravity_users/work/DeepForagers/ts/audio.ts), [`ts/content.ts`](file:///home/antigravity_users/work/DeepForagers/ts/content.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts), [`ts/chatContext.ts`](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts), [`ts/pwa.ts`](file:///home/antigravity_users/work/DeepForagers/ts/pwa.ts)
- Automated tests (`tests/narration.test.ts`, `tests/simulation.test.ts`, `tests/trajectory.test.ts`).

---

### Episode 22: Humboldt Squid (*Dosidicus gigas*) — "The Red Devil's Double Life" (`0–~400 m`, Gulf of California, Mexico, ~133 s)

- **Design Package**: [DESIGN.md](episode-22-humboldt-squid/DESIGN.md) • [Storyboard (`storyboard.svg`)](episode-22-humboldt-squid/storyboard.svg) • [Interactive Preview (`preview.html`)](episode-22-humboldt-squid/preview.html)
- **Location**: Off Santa Rosalía, Gulf of California, Mexico (`27.3°N, 112.2°W` • standalone Expedition Atlas pin).
- **Implemented In**: [`ts/types.ts`](../../../ts/types.ts), [`ts/episodes.ts`](../../../ts/episodes.ts), [`ts/simEngine.ts`](../../../ts/simEngine.ts), [`ts/render/episodes.ts`](../../../ts/render/episodes.ts), [`ts/renderer.ts`](../../../ts/renderer.ts), [`ts/soundscape.ts`](../../../ts/soundscape.ts), [`ts/audio.ts`](../../../ts/audio.ts), [`ts/content.ts`](../../../ts/content.ts), [`ts/chatContext.ts`](../../../ts/chatContext.ts), [`ts/app.ts`](../../../ts/app.ts), [`ts/ui/controllers.ts`](../../../ts/ui/controllers.ts), [`ts/routing.ts`](../../../ts/routing.ts), `audio/narration/humboldt_squid_double_life_ch0..ch3.wav`, and automated tests.

---

### Episode 24: Bottlenose Dolphin (*Tursiops truncatus*) — "The Mud-Ring Net" (`0.3–1.0 m` carbonate bank, Florida Bay, USA, ~156 s)

- **Design Package**: [DESIGN.md](episode-24-bottlenose-dolphin/DESIGN.md) • [Storyboard (`storyboard.svg`)](episode-24-bottlenose-dolphin/storyboard.svg) • [Interactive Preview (`preview.html`)](episode-24-bottlenose-dolphin/preview.html)
- **Location**: Florida Bay, Everglades National Park, USA (`25.0°N, 80.7°W` • **Gulf & Florida** Expedition Atlas cluster).
- **Implemented In**: [`ts/types.ts`](../../../ts/types.ts), [`ts/episodes.ts`](../../../ts/episodes.ts) (`evaluateDolphinSnap`, `evaluateDolphinMudRingState`, `dolphinHuntCardRect`, `computeDolphinMudRingActorScreenCoords`), [`ts/simEngine.ts`](../../../ts/simEngine.ts), [`ts/render/episodes/cetaceanPack.ts`](../../../ts/render/episodes/cetaceanPack.ts) (`drawDolphinMudRingEpisode`), [`ts/render/episodes.ts`](../../../ts/render/episodes.ts), [`ts/renderer.ts`](../../../ts/renderer.ts), [`ts/soundscape.ts`](../../../ts/soundscape.ts), [`ts/audio.ts`](../../../ts/audio.ts), [`ts/content.ts`](../../../ts/content.ts), [`ts/chatContext.ts`](../../../ts/chatContext.ts), [`ts/app.ts`](../../../ts/app.ts), [`ts/ui/controllers.ts`](../../../ts/ui/controllers.ts), [`ts/routing.ts`](../../../ts/routing.ts), [`ts/screensaver.ts`](../../../ts/screensaver.ts), `audio/narration/dolphin_mud_ring_ch0..ch3.wav`, and automated tests.

---

### Episode 17: Reef Manta Ray — "The Ricochet Cyclone" (`6–14 m` bay, Hanifaru Bay, Maldives, ~129 s)

- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/episode-17-reef-manta-ray/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/episodes/shipped/episode-17-reef-manta-ray/preview.html)
- **Location**: Hanifaru Bay, Baa Atoll, Maldives (`5.17°N, 73.15°E` • **Tropical Indian Ocean** — first Tropical Indian Ocean pin on the Expedition Atlas).

#### Concept & Hydrodynamic Filtration Beats
- **4-Chapter Arc (`Lunar Tidal Trap → Barrel-Roll Somersaults → Zero-Clog Ricochet Filter → Living Feeding Cyclone`)**: Models sunlit `28°C` Hanifaru Bay where lunar spring tides and monsoon currents pour over the outer coral lip into a blind cul-de-sac, trapping a glowing zooplankton ribbon before a `4.2 m` Reef Manta Ray (*Mobula alfredi*) glides in, unfurls its rolled cephalic lobes, performs two continuous `360°` vertical barrel-roll backflips inside the densest cloud, showcases **ricochet filtration** (Divi et al., 2018) through a live **Micro Cross-Section Lens** (`0.5 mm` airfoil gill-lobe gaps + spinning micro-vortices bending water out the 5 gill slits while denser `0.2 mm` plankton ricochets like pinballs down the throat at `0.0%` clog), and links nose-to-tail with six companions into a living spiral herding wall before gliding away as the tide slackens.
- **Cartilaginous Radiographic X-Ray (`X`) & Interactivity**: First cartilaginous batoid X-Ray in DeepForagers following the 5-layer glass stack (`x-ray-spec.md`): flexing ice-white **calcified cartilage** pectoral wing radials & 5 branchial arches, pulsing `#ff3b5c` 2-chambered elasmobranch heart + `#f43f5e` aorta, `#f472b6` large brain, `#ffd166` angled ricochet filter lobes, and `#4ade80` spiral-valve stomach, paired with upright `drawXrayOrganPills()` clearing the Tier 4 **Hanifaru Telemetry** card (`rightMargin = 178 px`), 4 clickable targets (`manta_cephalic_lobes`, `manta_ricochet_lobes`, `manta_pectoral_wings`, `manta_plankton_bloom`), and 12 chapter-synced spotlights.

#### Implemented In
- Domain types, deterministic $C^0$-continuous kinematics, state machine, calibrated `129 s` story clock (`[0, 31, 62, 95, 129]`) & Maldives catalog entry: [`ts/types.ts`](file:///home/antigravity_users/work/DeepForagers/ts/types.ts), [`ts/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/episodes.ts) (`computeMantaRicochetKinematics`, `createMantaRicochetState`, `stepMantaRicochetEpisode`), [`ts/simEngine.ts`](file:///home/antigravity_users/work/DeepForagers/ts/simEngine.ts)
- Hanifaru Bay stage renderer, Micro Cross-Section Ricochet Lens, 5-layer cartilaginous X-Ray, Hanifaru Telemetry card, hit-testing & mini-portraits: [`ts/render/episodes.ts`](file:///home/antigravity_users/work/DeepForagers/ts/render/episodes.ts) (`drawMantaRicochetEpisode`), [`ts/renderer.ts`](file:///home/antigravity_users/work/DeepForagers/ts/renderer.ts)
- Procedural Web Audio SFX, 4 studio narration clips (`audio/narration/manta_ricochet_ch0..ch3.wav`), HUD & Gemini grounding: [`ts/audio.ts`](file:///home/antigravity_users/work/DeepForagers/ts/audio.ts), [`ts/content.ts`](file:///home/antigravity_users/work/DeepForagers/ts/content.ts), [`ts/app.ts`](file:///home/antigravity_users/work/DeepForagers/ts/app.ts), [`ts/ui/controllers.ts`](file:///home/antigravity_users/work/DeepForagers/ts/ui/controllers.ts), [`ts/chatContext.ts`](file:///home/antigravity_users/work/DeepForagers/ts/chatContext.ts)
- Automated tests (`tests/narration.test.ts`, `tests/simulation.test.ts`, `tests/trajectory.test.ts`).

---

### Episode 22: Humboldt Squid (*Dosidicus gigas*) — "The Red Devil's Double Life" (`0–~400 m`, Gulf of California, Mexico, ~133 s)

- **Design Package**: [DESIGN.md](episode-22-humboldt-squid/DESIGN.md) • [Storyboard (`storyboard.svg`)](episode-22-humboldt-squid/storyboard.svg) • [Interactive Preview (`preview.html`)](episode-22-humboldt-squid/preview.html)
- **Location**: Off Santa Rosalía, Gulf of California, Mexico (`27.3°N, 112.2°W` • standalone Expedition Atlas pin).
- **Implemented In**: [`ts/types.ts`](../../../ts/types.ts), [`ts/episodes.ts`](../../../ts/episodes.ts), [`ts/simEngine.ts`](../../../ts/simEngine.ts), [`ts/render/episodes.ts`](../../../ts/render/episodes.ts), [`ts/renderer.ts`](../../../ts/renderer.ts), [`ts/soundscape.ts`](../../../ts/soundscape.ts), [`ts/audio.ts`](../../../ts/audio.ts), [`ts/content.ts`](../../../ts/content.ts), [`ts/chatContext.ts`](../../../ts/chatContext.ts), [`ts/app.ts`](../../../ts/app.ts), [`ts/ui/controllers.ts`](../../../ts/ui/controllers.ts), [`ts/routing.ts`](../../../ts/routing.ts), `audio/narration/humboldt_squid_double_life_ch0..ch3.wav`, and automated tests.

---

### Episode 24: Bottlenose Dolphin (*Tursiops truncatus*) — "The Mud-Ring Net" (`0.3–1.0 m` carbonate bank, Florida Bay, USA, ~156 s)

- **Design Package**: [DESIGN.md](episode-24-bottlenose-dolphin/DESIGN.md) • [Storyboard (`storyboard.svg`)](episode-24-bottlenose-dolphin/storyboard.svg) • [Interactive Preview (`preview.html`)](episode-24-bottlenose-dolphin/preview.html)
- **Location**: Florida Bay, Everglades National Park, USA (`25.0°N, 80.7°W` • **Gulf & Florida** Expedition Atlas cluster).
- **Implemented In**: [`ts/types.ts`](../../../ts/types.ts), [`ts/episodes.ts`](../../../ts/episodes.ts) (`evaluateDolphinSnap`, `evaluateDolphinMudRingState`, `dolphinHuntCardRect`, `computeDolphinMudRingActorScreenCoords`), [`ts/simEngine.ts`](../../../ts/simEngine.ts), [`ts/render/episodes/cetaceanPack.ts`](../../../ts/render/episodes/cetaceanPack.ts) (`drawDolphinMudRingEpisode`), [`ts/render/episodes.ts`](../../../ts/render/episodes.ts), [`ts/renderer.ts`](../../../ts/renderer.ts), [`ts/soundscape.ts`](../../../ts/soundscape.ts), [`ts/audio.ts`](../../../ts/audio.ts), [`ts/content.ts`](../../../ts/content.ts), [`ts/chatContext.ts`](../../../ts/chatContext.ts), [`ts/app.ts`](../../../ts/app.ts), [`ts/ui/controllers.ts`](../../../ts/ui/controllers.ts), [`ts/routing.ts`](../../../ts/routing.ts), [`ts/screensaver.ts`](../../../ts/screensaver.ts), `audio/narration/dolphin_mud_ring_ch0..ch3.wav`, and automated tests.

