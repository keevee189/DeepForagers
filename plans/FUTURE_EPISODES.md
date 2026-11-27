# DeepForagers — Future Rare Ocean Episodes Backlog

This document stores curated future episode ideas designed to plug directly into the **Rare Ocean Episodes** framework (`ts/episodes.ts` / `RareEpisodeId`), maintaining DeepForagers's four core pillars:
1. Captures a real, extraordinary aspect of ocean life.
2. Grounded in authentic marine physics, hydrodynamics, and realistic creature anatomy/animation.
3. Rare and curiosity-sparking ("wow factor") while staying genuinely educational.
4. Teachable as a memorable ~1.5–2 minute episode for kids.

---

*All planned episodes from the initial backlog (**Antarctic Brinicle**, **Hydrothermal Black Smokers**, **Abyssal Whale Fall**, **The Great Vertical Migration**, and **Humpback Whale Bubble-Net Feeding**) and **Idea 7 (v1 — 10 Diver-Experience Phenomenon Spotlights)** are now implemented! See [plans/ALREADY-IMPLEMENTED_EPISODES.md](file:///home/antigravity_users/work/DeepForagers/plans/ALREADY-IMPLEMENTED_EPISODES.md).*

---

## Future Platform & UX Experience Ideas

### Idea 8: Phenomenon Spotlight Balloons — Phase 2 (Rare Ocean Episodes & Remaining Diver Bio-Physics)

#### 1. Audit — Where Phenomena Are Not Yet Highlighted
While **Idea 7 (v1)** spotlights 10 high-impact phenomena across Foraging and Sleep Dives, two large groups of simulated biological, physical, and chemical phenomena still have **zero spotlight balloons**:

##### A. All 5 Rare Ocean Episodes (`0/5` Highlighted — Currently Suppressed When `state.episode !== null`)
| Episode | Unhighlighted Physical / Biological Phenomena | Current State |
| :--- | :--- | :--- |
| **1. Antarctic Brinicle** | `-6.2°C` hypersaline brine rejection & freezing-point depression (`computeFreezingPointDepressionC`), hollow ice chimney accretion, seafloor frost-web encasement of sea stars/urchins (`frozenProgress`), and agile Icefish lateral escape | 4-chapter Story Dock text + scene art only; `updateWildlife` Icefish spotlights suppressed |
| **2. Hydrothermal Black Smokers** | `380°C` supercritical "No-Boil" plume at `241 atm` (`computeWaterBoilingPoint`), polymetallic sulfide chimney precipitation, Yeti Crab bacterial claw farming, and sunless Giant Tube Worm chemosynthesis | 4-chapter Story Dock text + vent HUD tag only |
| **3. Abyssal Whale Fall** | 4-stage 50-year ecological succession: Mobile Scavengers (Sleeper Sharks & Hagfish), Opportunistic Enrichers (Giant Isopods), Sulfophilic *Osedax* bone-eating acid roots, and Deep-Sea Reef colonization | 4-chapter Story Dock text + time-lapse art only |
| **4. The Great Diel Vertical Migration (DVM)** | Isolume light-level elevator (`isolumeDepthM`), Lanternfish ventral counter-illumination photophores, "Phantom Seafloor" (Deep Scattering Layer) false sonar echo (`sonarEchoWaveX`), and pre-dawn retreat | 4-chapter Story Dock text + brief `Phantom Seafloor Echo! 📡` pill |
| **5. Humpback Whale Bubble-Net Feeding** | `120 dB` acoustic trumpet call (`trumpetPulse`), spiraling Boyle's-Law `~6×` expanding bubble curtain (`boyleExpansionFactor`), `~80°` articulated lower mandible & `15,000`-gal pleated throat-pouch lunge (`jawGape`, `throatExpansion`), and X-Ray keratin baleen sieve + muscular tongue-press filtration (`tonguePress`, `baleenFilterPhase`) | 4-chapter Story Dock text + brief `120 dB Trumpet Call!` / `15,000 Gal Lunge!` pills |

##### B. Remaining Simulated Diver-Experience Phenomena (Outside the v1 10-Phenomenon Suite)
| # | Phenomenon | Diver(s) | Current State |
| :--- | :--- | :--- | :--- |
| 1 | **Diving Bradycardia** (`60 bpm -> 6–14 bpm` extreme heart-rate slowdown) | All 4 | Left HUD gauge + X-Ray heart pill only |
| 2 | **Exhale-Before-Dive** (exhaling `~50%` lung air at surface to drop buoyancy & nitrogen load) | Elephant & Weddell Seals | Brief `~2.3 s` `EXHALE Before Diving! 💨` pill |
| 3 | **Species-Specific Sleep Adaptations** (Vertical Logging pod, upside-down REM Sleep Spiral, Narwhal L/R Unihemispheric Half-Brain Sleep, Weddell Under-Ice Breathing-Hole Nap) | All 4 (`SLEEPING`) | `💤` / `🧠💤` pills + phase banner only |
| 4 | **Hydrodynamic Whisker Vortex Tracking** (`whiskerGlow` sensing prey trails in pitch darkness) | Elephant Seal | Subtle canvas whisker glow + HUD label |
| 5 | **Dragonfish Red Sniper-Beam Bioluminescence** (far-red stealth illumination invisible to prey) | Wildlife encounter | Brief `~2.3 s` `Red sniper-beam Dragonfish! 🔴` pill |
| 6 | **Lanternfish Twilight Counter-Illumination** (ventral photophores matching overhead skylight) | Wildlife encounter | Brief `~2.3 s` `Lanternfish flash cyan! ✨` pill |
| 7 | **Prey Capture & Evasion Bio-Mechanics** (Narwhal `Instant Suction Slurp!`, Squid mantle jet-bursts & ink clouds, benthic silt kicks) | All 4 (`HUNTING`) | Brief `~2.3 s` pills + particle burst |
| 8 | **Acoustic Terminal Buzz & Weddell Laser Trills** (`230 dB` echolocation accelerating to hunting buzz; sci-fi downward laser trills) | Sperm Whale, Weddell Seal | Brief `~2.3 s` pills + SFX |
| 9 | **Polar Temperature Inversion (`650 m+`)** (`-1.3°C` meltwater floating above warmer `+0.5°C` to `+1.1°C` Circumpolar Deep Water) | All deep dives | Descent milestone text + Temp HUD gauge |

---

#### 2. Phase 2 Plan — Non-Destructive Episode Spotlights & Pacing Controls

##### Concept & UX Design
1. **Chapter-Synced Non-Destructive Episode Spotlights (`storyMode: 'chapter_sync'`)**:
   - Rare Episodes already rely on their 4 curated Story Dock chapters—overwriting chapter prose mid-narration would break continuity.
   - Add `storyMode?: 'override' | 'chapter_sync'` to `PhenomenonSpotlight`. In `'chapter_sync'` mode, the Canvas 2D magnifying-lens balloon + corner badge + subtle `.story-card.is-spotlight` accent rim/countdown bar highlight the exact visual feature on screen (e.g., Brinicle ice-chimney tip, `380°C` vent orifice / Yeti Crab claws, *Osedax* bone worms, DVM Phantom Seafloor echo wave, Humpback baleen sieve / throat pouch) **without** replacing the chapter's Story Dock text.
2. **Episode-Feature Anchor Resolution (`SpotlightAnchor` extension)**:
   - Add `{ kind: 'episode_feature'; episode: RareEpisodeId; featureKey: string }` resolved live in `OceanRenderer._resolveSpotlightScreenPos()` directly from `EpisodeState` world coordinates (no duplicate coordinate math).
   - Also allow v1 wildlife spotlights (`icefish_clear_blood` in Brinicle, `burglar_alarm` / `lanternfish` in DVM) to fire in `'chapter_sync'` mode during episodes.
3. **Calm Diver Phase 2 Pacing**:
   - Expanding diver spotlights from 10 to ~18 phenomena risks visual fatigue. Add a per-phase / rolling cadence guard (`>= 4.0 s` cooldown or max 2 physiology spotlights per dive phase) and prioritize rare sensory/behavioral moments (Unihemispheric Sleep, Dragonfish Sniper Beam, Whisker Vortex, Suction Slurp) over repeated telemetry.

##### Planned Architecture Hook
- **Domain (`ts/types.ts`)**: Extend `PhenomenonSpotlightId` with Phase 2 episode & diver IDs, add `SpotlightStoryMode = 'override' | 'chapter_sync'`, and add the `{ kind: 'episode_feature'; episode: RareEpisodeId; featureKey: string }` `SpotlightAnchor` variant.
- **Episode & Diver Triggers (`ts/episodes.ts`, `ts/simEngine.ts`)**: Emit chapter-synced episode feature spotlights on key chapter beats (Ch 0–3 visual reveals across all 5 episodes) and wire the 9 remaining diver-experience phenomena with rolling pacing guards.
- **Renderer & Story Dock (`ts/renderer.ts`, `ts/ui/controllers.ts`, `ts/app.ts`)**: Resolve `episode_feature` anchors in `_resolveSpotlightScreenPos()`, skip `hud.setStory()` overwrite when `storyMode === 'chapter_sync'` while still driving `.story-card.is-spotlight` + countdown fill, bump `SHELL_CACHE` / asset versions in `ts/pwa.ts` & `index.html`, and cover all 5 episode anchors + `chapter_sync` behavior in `tests/simulation.test.ts`.

---

### Idea 8: Decluttered Icon-Only Top Bar, Settings Popover & Circular Gemini FAB

#### Problem & UX Goal
The top-right control bar currently displays 8–9 labeled pills (`Pause`, `1×`, `X-Ray`, `Audio`, `Voice`, `Cinema`, `Shortcuts`, optional `Install`, and `Field Guide [N]`), crowding the header—forcing `.zone-pill` onto a second row even on `1440 px` laptops—while the bottom-right `"Ask Gemini"` FAB carries redundant pill text. Replacing both with minimal, unmistakable icon-only controls frees screen space for live marine animations and Phenomenon Spotlight Balloons without sacrificing any control, state visibility, or hotkey.

#### Concept & UI Design
- **4 Compact Icon-Only Top-Right Controls (`~180 px` total)**:
  1. **Play / Pause (`#btn-play-pause`)**: `pause` ↔ `play` primary cyan pill, preserving `2×` X-Ray hover-inspect latch/release; tooltip `Pause · Space` ↔ `Play · Space`.
  2. **X-Ray Physiology (`#btn-xray`)**: New `'xray'` **Ribcage-in-Scan-Brackets** `24×24` Lucide-style stroke SVG kept consistent across both states (bright cyan `.active-toggle` glow when ON vs. muted dark outline when OFF, replacing the diver-silhouette swap); `aria-pressed` synced; tooltip `X-Ray: On · X` ↔ `X-Ray: Off · X`.
  3. **Polar Field Guide (`#btn-guide`)**: `bookOpen` icon + numeric `#spotted-count` badge in the warm gold pill (`"Field Guide"` text removed); dynamic `aria-label` reflects discovered count; tooltip `Field Guide · G`.
  4. **Settings & Controls (`#btn-settings`)**: New `'settings'` Lucide gear SVG (`aria-haspopup="dialog"`, `aria-expanded`) toggling `#settings-popover`; displays a subtle `.has-custom-state` status dot whenever playback speed `≠ 1×`, Ocean Audio is muted, or Documentary Voiceover is off; tooltip `Settings`.
- **Custom Frosted-Glass Hover Tooltips**:
  - Pure CSS (`data-tooltip` via `::after`, `~150 ms` hover delay, `pointer-events: none`) matching DeepForagers's frosted glass.
  - Wrapped in `@media (hover: hover)` so touch taps never leave stuck tooltips; right-aligned on trailing controls (`#btn-guide`, `#btn-settings`) to avoid viewport clipping; automatically suppressed while `#settings-popover` is open.
- **Top-Right Settings & Controls Popover (`#settings-popover`)**:
  - Non-blocking floating glass popover anchored top-right (`top: 64px; right: 16px`, matching `#shortcuts-popover`—does **not** pause the dive so Speed, Audio, and Voiceover changes apply live). Closes on `⚙` toggle, `×`, outside click, `Esc`, or entering Cinema Mode.
  - Grouped controls with inline `<kbd>` badges:
    - **Playback Speed (`S`)**: 3-way segmented selector **`1×` | `1.5×` | `2×`** (`2×` stops active voiceover narration; `S` cycles and keeps segments synced).
    - **Audio & Voice**: Toggle switch rows for **Ocean & Sonar Audio** (`#btn-sound`, `M`) and **Documentary Voiceover** (`#btn-narrator`, `N`).
    - **View & Utilities**: **Cinema Mode — Hide HUD** (`#btn-cinema`, `H`), **Keyboard Shortcuts** (`#btn-shortcuts`, `?` — closes `#settings-popover` and opens existing `#shortcuts-popover`), and **Install Desktop App** (`#btn-install`, shown on `beforeinstallprompt`).
  - Zero hotkey regressions (`Space`, `S`, `X`, `M`, `N`, `H`, `G`, `?`, `Esc`, `D`, `E`, `R` stay synchronized), and `.zone-pill`'s second-row wrap threshold relaxes from `1480 px` down to `1120 px` for a clean single-row laptop header.
- **Circular Icon-Only Gemini Chat FAB (`#btn-gemini-fab`)**:
  - Remove `<span class="gemini-fab-label">Ask Gemini</span>`, keep `aria-label="Ask Gemini about this ocean scene"`, and add `data-tooltip="Ask Gemini"` (frosted tooltip positioned above and right-aligned).
  - Style `.gemini-fab` as a true circle (`52×52 px`, `border-radius: 50%`, `padding: 0`; `46×46 px` on `<= 768 px` mobile) with an enlarged **`26×26 px`** (`24×24 px` mobile) glowing cyan Gemini star icon (`.gemini-fab-icon`).

#### Planned Architecture Hook
- **Icons (`ts/icons.ts`)**: Add `'xray'` (Ribcage-in-Scan-Brackets) and `'settings'` (gear) to `IconName` and `ICON_PATHS`.
- **Markup & Styles (`index.html`, `styles.css`)**: Replace the 9 `.controls` buttons with the 4 icon-only controls, add `#settings-popover`, remove `.gemini-fab-label` + add `data-tooltip`, add `@media (hover: hover)` frosted tooltips, `.settings-dot`, `.settings-popover` / segmented speed / toggle switch styles, circular `.gemini-fab` (`52×52 px` / `26×26 px` icon), relax `.zone-pill` wrap breakpoint to `1120 px`, and bump versioned asset query strings.
- **Controller & App Wiring (`ts/app.ts`, `ts/ui/controllers.ts`, `ts/pwa.ts`, `tests/chat.test.ts`)**: Add `_setSettingsOpen()`, `_syncSettingsBadge()`, `_setSpeed()`, updated `_syncXrayButton()` & `_setPaused()`, popover mutual exclusion + `Esc`/outside-click dismissal, dynamic `#btn-guide` `aria-label` in `HudController.updateSpottedBadge()`, `SHELL_CACHE` + precache URL bump, and `iconHtml` test assertions for `'xray'` and `'settings'`.
