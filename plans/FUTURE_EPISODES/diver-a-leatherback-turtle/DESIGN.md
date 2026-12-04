# Hero Diver: Leatherback Sea Turtle (*Dermochelys coriacea*) — "Warm-Blooded Reptile of the Twilight Zone"

> **How to use this template:** Copy to `plans/FUTURE_EPISODES/<slug>/DESIGN.md` at the start of Stage 1a. This file is the **single source of truth** for the feature: Stage 2 implements exactly what it specifies, verification checks against it, and archival requires it to be complete. Fill each Part only during its own sub-step (see `AGENTS.md`); leave later Parts as `_Pending (1b)_` / `_Pending (1c)_`.
>
> **Links:** Standard links below resolve from `plans/FUTURE_EPISODES/<slug>/DESIGN.md` (where copies live), not from this template file.
>
> **Standards mirror rule:** Part C §11 repeats the checklists of every file in `rules/standards/`. The standard files are authoritative: if a standard is added or changed, update this template in the same change. If a mirror line and its standard disagree, the standard wins.

## Status & Sign-Off Log

| Gate | Status | Signed off by / date | User's words | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1a — Concept & Science | **Approved** | User, 2026-12-04 | "Yes, if you are good from your perspective, lets hop on to the next stage (1b)" | Q1–Q3 resolved; strip saved as `storyboard.svg` |
| 1b — Storyboard Preview | **Approved** | User, 2026-12-04 | "Lets go to 1C. I approve 1B." | `preview.html` built from `preview-base.html` (`Normal`/`Deep`/`Sleep` modes) |
| 1c — Production Spec (Phase 1 complete) | **Approved** | User, 2026-12-04 | "Spec approved. Please commit all the changes. Please do not start the implementatoin" | Phase 1 complete; locked contract for Stage 2 |
| Stage 2 — Implemented (Phase 2) | Pending | | | Commit / branch: |
| Archival | Pending | | | |

- **Slug:** `diver-a-leatherback-turtle` · **Diver ID (`DiverSpecies`):** `'leatherback'` · **Branch:** `20261204-diver-a-leatherback-turtle`
- **Files in this folder:** `DESIGN.md` · `storyboard.svg` (after 1a) · `preview.html` (after 1b; pre-template draft to be replaced from `preview-base.html` in 1b)

## Decision Log
Read this first when resuming. One line per decision. A logged decision is reopened only if the user reopens it, or if new evidence (e.g., an adversarial verdict) contradicts it — then flag it to the user; never change it silently.

| Date | Gate | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| Pre-2026-12-04 | Pre-template | Core Hero Diver concept: figure-8 wing flight, `+18°C` gigantothermy + *retia mirabilia* flipper heat exchangers, compressible 7-ridge leathery carapace (`1,200 m`), esophageal papillae jellyfish ratchet, and shallow pelagic Sleep Mode (`15–35 m`) | Deep upside-down REM sleep spiral like elephant seal | Preserved from pre-template `DESIGN.md`; leatherbacks do not perform deep seal-style sleep spirals |
| 2026-12-04 | 1a (migration) | Build all 3 Hero Diver experiences (`normal` Typical Foraging `40–250 m`, `deep` Epic Deep Dive `600–1,200 m`, `sleep` Shallow Pelagic Rest `15–35 m`) | Single-mode Rare Ocean Episode | User explicitly requested all 3 Hero Diver modes (`normal`, `deep`, `sleep`) |
| 2026-12-04 | 1a (Q1, user) | Atlas pin: **Off Nova Scotia, Canada (`43.5°N, 64.5°W`)** | Monterey Bay / California coast | Too many stories already off California; Nova Scotia showcases classic Lion's Mane foraging & cold-water thermal contrast |
| 2026-12-04 | 1a (Q2, user) | Sleep Mode (`15–35 m`) framed as **"Calm Pelagic Rest"**, with ambient North Atlantic background noises/chirps | Deep seal-style REM spiral; silent rest | Open-ocean leatherbacks rarely stop swimming for long; local ambient soundscape keeps rest mode alive |
| 2026-12-04 | 1a (Q3, user) | `normal` (`40–250 m`) prey: Lion's Mane & Moon Jellies; `deep` (`600–1,200 m`) prey: Bioluminescent Deep Siphonophores & Crown/Helmet Jellies | Same shallow prey in deep mode | Visually distinct twilight/midnight bioluminescent targets for Deep Dive mode |

---

# Part A — Concept & Science (Stage 1a)

## 1. Hook & Logline
- **Scientific hook (1–2 sentences):** The leatherback sea turtle is a reptile that thrives in icy northern waters and dives to `1,280 m` (`~129 atm`) by generating swimming heat, trapping it with **countercurrent blood-vessel bundles** at its flipper bases, flexing a ribless leathery shell, and swallowing slippery jellyfish through a throat lined with backward-pointing keratin spikes.
- **Logline:** *"A warm-blooded-style reptile with a flexible wetsuit shell and a spiky one-way throat that dives over a kilometer deep to feast on jellyfish."*
- **Location & depth band:** Northwest Atlantic foraging grounds off Nova Scotia, Canada (`~43.5°N, 64.5°W`) · `0–1,200 m` (`1–121 atm`; record `1,280 m`) across 3 Hero Diver modes:
  - **Normal (`typical`):** `40–250 m` foraging on Lion's Mane Jellyfish (*Cyanea capillata*) and Moon Jellies.
  - **Deep (`deep`):** `600–1,200 m` infrequent epic dive into the Twilight/Midnight Zone for deep bioluminescent siphonophores & medusae.
  - **Sleep (`sleep`):** `15–35 m` calm shallow pelagic resting drift (zero foraging), after surface solar basking.

## 2. Four-Chapter / Four-Phase Outline (Covering All 3 Hero Diver Modes)
Hero Divers use the 4-step expedition arc (`1. Surface Breath` → `2. Winged Descent` → `3. Hunt / Sleep Mode` → `4. Buoyant Ascent & Recovery`):

| Phase | Title | What happens on screen | What the viewer learns | Signature visual |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Surface Breath** | Leatherback logs at the cool North Atlantic surface (`0 m`), lifting its dark pink-spotted head to breathe, then pitches downward with sweeping figure-8 front-flipper strokes. | Unlike mammals, it has no blowhole—it breathes at the surface and stores extra oxygen in blood and pectoral muscle myoglobin (C4, C7). | Sweeping wing-like front flippers and 7-ridged leathery carapace breaking the surface |
| **2** | **Winged Descent** | Glides into the blue-to-indigo column (`40–250 m` Normal; `600–1,200 m` Deep). Heart slows modestly (`~25 → 17 bpm`). **X-Ray (`X`)** reveals flexible dermal carapace, flattening interlocking trachea + compressing lungs, and glowing red countercurrent flipper-base blood-vessel bundles keeping the core warm (`+18°C` delta). | Flexible shell + flattening trachea prevent squeeze, while lung compression limits nitrogen uptake; countercurrent flipper bundles recycle heat from swimming muscles (C2, C3, C4, C7). | X-Ray crimson-to-cyan countercurrent heat loops at the flipper shoulders |
| **3** | **Twilight Jelly Hunt / Pelagic Rest** | **Normal:** Hunts pulsing amber-crimson Lion's Mane Jellyfish (`40–250 m`). **Deep:** Hunts glowing cyan-violet deep siphonophores (`600–1,200 m`). **X-Ray** illuminates the **esophageal papillae**—backward-pointing keratin spikes that trap jelly while expelling seawater. **Sleep Mode:** Drifts calmly at `15–35 m` near neutral buoyancy (`Resting` badge, `z z z`). | Jellyfish are `~95%` water, so leatherbacks eat huge volumes using a spiky one-way throat ratchet + thick protective lining; in the open ocean they rarely pause long, resting calmly near neutral buoyancy (C5, C6, C8). | X-Ray spiky esophageal papillae locking a jellyfish in place |
| **4** | **Buoyant Ascent & Recovery** | Ascends steadily through the water column, capturing any silhouetted jellyfish on the way up, and surfaces to recharge oxygen and bask in surface sunlight on its dark shell. | Re-expands lungs safely, restores heart rate, and warms up at the surface before the next foraging bout (C1, C8, C9). | Dark ridged carapace catching surface sunbeams at recovery |

## 3. Differentiation
Closest existing episodes/divers (1–3): **Hero Diver: Bull Southern Elephant Seal**, **Episode 12: Galápagos Marine Iguana**, **Episode 19: Scalloped Hammerhead**.

| Dimension | This feature (Leatherback Sea Turtle) | Closest: Elephant Seal (Hero Diver) | Closest: Ep 12 Marine Iguana | Closest: Ep 19 Hammerhead |
| :--- | :--- | :--- | :--- | :--- |
| Core behavior / phenomenon | **Reptilian gigantothermy + gelatinous foraging**: countercurrent flipper heat loops, compressible leathery shell, spiky esophageal ratchet | Mammalian extreme bradycardia (`6 bpm`), whisker wake-sensing, deep `300 m` REM sleep spiral | Ectotherm solar basking on lava + cold-water grazing race + salt sneeze | Ectotherm gill-clamping "living thermos" + `< 1 m` electro-sweep |
| Habitat & depth band | Temperate/subpolar North Atlantic (`0–1,200 m`, `normal`/`deep`/`sleep`) | Antarctic pack ice (`0–2,388 m`) | Galápagos surf zone (`0–5 m`) | Oahu tropical seamount (`0–800 m`) |
| X-Ray story (star organs/structures) | **Flipper countercurrent bundles** + **esophageal papillae** ratchet + ribless dermal carapace & flattening trachea | Collapsing lungs, peripheral vasoconstriction, pulsing `6 bpm` heart | Thermal body-heat gradient + nasal salt gland | Sealed vs open 5-gill banks + `290 m` ascent chill |
| Signature on-screen moment | Wing-like figure-8 underwater flight + X-Ray spiky throat expelling water while trapping a glowing jellyfish | Upside-down falling-leaf REM sleep spiral | Salt sneeze (`ACHOO!`) on black lava | Opening gills at `290 m` causing a `-2.8°C` chill on ascent |
| High-speed replay use | **N/A** (multi-minute thermoregulation, pelagic flight & jellyfish handling; no sub-`0.5 s` ballistic strike) | N/A | N/A | N/A (exempt) |

**Verdict:** Clearly distinct from all shipped Hero Divers and episodes—it is our first **pelagic reptilian Hero Diver** with 3 full dive modes, wing-propelled figure-8 locomotion, countercurrent flipper heat loops, and a spiky esophageal papillae ratchet.

## 4. Science Claims Table
Every factual claim that reaches the screen (narration, callouts, fact cards, on-screen numbers).

| # | Claim | Where used | Source (author, year, venue / URL) | Confidence (H/M/L) | Adversarial verdict (Holds / Weakened / Refuted) | Decision (Use / Hedge / Cut) | Approved wording |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| C1 | Recorded maximum dive is `1,280 m` (`~129 atm`), deepest of any living reptile; in North Atlantic foraging/migratory tracks, `99.6%` of dives are `< 300 m` (mean `~53 m`, typical `10–20 min`) | Descent narration, Deep mode depth (`1,200 m`), Fact Card | Houghton et al. (2008), *J. Exp. Biol.* 211:2566–2575; López-Mendilaharsu et al. (2009), *Mar. Biodivers. Rec.* (`1,186 m` / `86.5 min`) | H (max) / M (typical % in N. Atlantic) | **Weakened** (don't over-generalize N. Atlantic `< 300 m` % globally) | **Hedge** | "Recorded down to 1,280 meters—deepest of any reptile—though most North Atlantic dives stay shallower than 300 meters." |
| C2 | Adult leatherbacks maintain core temperatures up to `+18°C` warmer than cold water (e.g. `25.5°C` in `7.5°C` water) via large mass, subdermal fat, and continuous swimming muscle heat (gigantothermy) | Descent narration, X-Ray thermal wash, HUD Temp | Frair, Ackman & Mrosovsky (1972), *Science* 177:791; Paladino et al. (1990), *Nature* 344:858; Bostrom et al. (2010), *PLoS ONE* PMC2978089 | H | **Holds** | **Use** | "Powered by giant size, insulating fat, and nonstop swimming muscles, its core stays up to 18°C warmer than chilly northern seas." |
| C3 | Countercurrent blood-vessel bundles at the flipper bases transfer heat from warm outgoing arterial blood to cool returning venous blood | X-Ray flipper pill, Descent narration, Fact Card | Greer, Lazell & Wright (1973), *Science* 182:181 | M–H | **Weakened** (avoid loose "*retia mirabilia*" label; fix Davenport 2009 misattribution) | **Hedge** | "Countercurrent blood-vessel bundles in the flipper bases recycle heat from warm outgoing blood back into the core." Pill: `Flipper Heat Exchanger` |
| C4 | Flexible leathery carapace (mosaic of small dermal bones, 7 longitudinal ridges, no fused rigid scutes); adult interlocking cartilaginous trachea flattens smoothly to prevent squeeze, while lung compression at depth limits nitrogen uptake | Descent narration, X-Ray carapace/trachea/lungs | Davenport et al. (2009), *J. Exp. Biol.* 212:2753–2759; Davenport et al. (2012), *J. Exp. Biol.* 215:3064 | H | **Weakened** (separate tracheal flattening from alveolar/lung compression for N₂) | **Hedge** | "A ribless leathery shell flexes under pressure, a flat-folding windpipe prevents squeeze, and compressing lungs help keep nitrogen out of the blood." |
| C5 | Obligate predator of gelatinous zooplankton (`~95%` water); estimated to eat `~50–73%` of body mass per day in northern foraging blooms (`~330 kg/day`) | Hunting narration, Prey Fact Card | Davenport (1998); Heaslip et al. (2012), *PLoS ONE* 7:e33259 | H | **Holds** (frame `50–73%` as peak foraging estimate) | **Use** | "Jellyfish are about 95% water—so in rich summer blooms, a leatherback may gulp down more than half its body weight a day!" |
| C6 | Esophagus lined with backward-pointing keratinized spines (papillae) that trap slippery jellyfish while expelling seawater; thick keratinized lining and mucus protect against stings | Hunting narration, X-Ray throat pill, Fact Card | Davenport & Balazs (1991); Eckert et al. (2012), *NOAA/WIDECAST Synopsis* | H (ratchet) / M (sting lining) | **Weakened** (credit thick keratinized lining & mucus for sting protection, not spines alone) | **Hedge** | "Hundreds of backward-pointing throat spikes trap slippery jellyfish while seawater squirts out, and thick mucus-coated lining shields against stings." Pill: `Spiky Throat Ratchet` |
| C7 | Modest diving bradycardia compared to seals: heart rate drops from `~25 bpm` at surface to `~17 bpm` during routine dives (lower on prolonged resting dives) | HUD Heart Rate, X-Ray heart pill | Southwood et al. (1999), *J. Exp. Biol.* 202:1115–1125 (measured in internesting females) | H | **Holds** (note representative routine values) | **Use** | "Its heart slows gently—from about 25 beats a minute at the surface to around 17 on a routine dive." |
| C8 | Open-ocean leatherbacks swim almost continuously; Sleep Mode models calm shallow pelagic drift (`15–35 m`) near neutral buoyancy, distinct from surface solar basking (`0 m`) | Sleep Mode narration, Surface recovery | Hays et al. (2004); James et al. (2005), *Proc. R. Soc. B* 272:1547; Houghton et al. (2008) | M | **Weakened** (distinguish `0 m` solar basking from `15–35 m` subsurface drift) | **Hedge** | "Open-ocean leatherbacks rarely stop swimming for long—when they do rest, they drift calmly in shallow water near neutral buoyancy." |
| C9 | Off Nova Scotia (`~43.5°N, 64.5°W`), leatherbacks migrate thousands of km from tropical nesting beaches to forage on Lion's Mane Jellyfish (*Cyanea capillata*) | Atlas Pin, Surface/Hunt narration | James et al. (2005), *Proc. R. Soc. B* 272:1547; Heaslip et al. (2012), *PLoS ONE* 7:e33259 | H | **Holds** | **Use** | "Migrating thousands of kilometers from tropical beaches, leatherbacks feast on giant lion's mane jellyfish off Nova Scotia." |

- **Rules:** `To verify` blocks sign-off · Low confidence = hedged narration only, never telemetry/HUD numbers · Myths only as explicit myth-busting.
- **Adversarial check record:** 2026-12-04. Independent skeptical `research` subagent instructed to refute C1–C9. **Changed:** C1 narrowed `99.6% < 300 m` to North Atlantic tracks and fixed citation to Houghton et al. (2008); C3 replaced "*retia mirabilia*" with "countercurrent blood-vessel bundles" and removed misattributed Davenport 2009; C4 cleanly separated tracheal flattening (airway squeeze) from lung compression (N₂ uptake); C5 framed `50–73%` as peak foraging estimate; C6 credited thick keratinized lining & mucus for sting protection; C8 distinguished `0 m` solar basking from `15–35 m` shallow pelagic resting drift.

## 5. Storyboard Thumbnails
- Signed-off 4-panel strip saved as [`storyboard.svg`](./storyboard.svg) (approved 2026-12-04).
- Palette: Cool North Atlantic water `#1a7d93` → `#062442` → `#020712`; leatherback dark slate-blue `#1e293b` with pale speckles `#cbd5e1` and 7 longitudinal ridges; Lion's Mane Jellyfish `#f97316` / `#fb7185`; deep siphonophores `#38e8ff` / `#a78bfa`; X-Ray heat loops `#ff3b5c` → `#38e8ff`.

## 6. Open Questions
- [x] **Q1 — Atlas Pin Location:** *Resolved 2026-12-04: **Off Nova Scotia (`43.5°N, 64.5°W`)**.*
- [x] **Q2 — Sleep Mode Framing:** *Resolved 2026-12-04: **"Calm Pelagic Rest" (`15–35 m`)**, noting open-ocean leatherbacks rarely stop swimming for long, paired with ambient North Atlantic ocean noises/chirps.*
- [x] **Q3 — Deep Mode Prey:** *Resolved 2026-12-04: **Bioluminescent Deep Siphonophores & Crown/Helmet Jellies** in `deep` mode (`600–1,200 m`), distinct from `normal` mode's Lion's Mane & Moon Jellies.*

---

# Part B — Storyboard Preview (Stage 1b)

## 7. Preview Notes
- [`preview.html`](./preview.html) (153 lines) — started strictly from `plans/FUTURE_EPISODES/preview-base.html`; keys `1–4` phase, `V` dive mode (`normal` / `deep` / `sleep`), `D` depth zone (`sunlit` / `twilight` / `abyssal`), `X` X-Ray, `Z` exclusion-zone overlay, `M` mobile frame (`390×844`).
- **Demonstrates:** Composition, North Atlantic palette across sunlit/twilight/abyssal zones, all 3 Hero Diver modes (`Normal` with Lion's Mane Jellyfish, `Deep` with bioluminescent siphonophores, `Sleep` with calm neutral-buoyancy drift & `z z z`), Tier A countershaded 7-ridge Leatherback with figure-8 front flippers, Tier B/C jellyfish, 5-layer Radiographic X-Ray (glass shell, warm core wash, flattening trachea & compressing lungs, `#ff3b5c` heart, countercurrent flipper-base heat loops, spiky esophageal papillae ratchet), and live-HUD pill clearance (`1280×800` & `390×844`).
- **Intentionally omits:** Production dive-loop state machine, physics/oxygen burn math, clickable target modals, and Web Audio soundscape (Stage 2).

---

# Part C — Production Spec (Stage 1c, the Stage 2 contract)

## 8. X-Ray Plan
- **Skeleton (Layer 3):** Articulated skull/jaw, segmented vertebral column flexing with pitch, **7-ridge mosaic dermal carapace** (no rigid fused ribs), **interlocking ellipsoidal cartilaginous trachea** flattening smoothly under pressure, compressing lungs (`100% → ~12%`), and articulated fore/hind flipper bones.
- **Organs (Layer 4) with canonical colors:**
  - **Heart (`#ff3b5c` + glow):** Pulsing silhouette wired into dorsal/ventral aorta (`rgba(244, 63, 94, 0.82)`), slowing modestly (`~25 bpm` surface → `~17 bpm` routine dive).
  - **Countercurrent Flipper-Base Bundles (`#ff3b5c` / `#38e8ff`):** Warm outgoing arterial loops paired with cool returning venous loops at the foreflipper shoulders.
  - **Esophageal Papillae Ratchet (`#ffd166`):** Backward-pointing keratin spikes lining the esophagus, highlighting during jellyfish swallowing (`HUNTING`) while seawater is expelled.
  - **Lungs & Trachea (`#38e8ff`):** Compressing lungs + flat-folding interlocking trachea.
  - **Stomach (`#4ade80`) & Brain (`#f472b6`):** Stomach fills during jellyfish captures; brain sits behind the skull orbit.
- **Organ pills (5 pills, `≤ 32 chars` each, via shared `layoutXrayOrganPills()`):**
  1. `♥ ~17 bpm • +18°C` (heart)
  2. `Flipper Heat Exchanger` (countercurrent flipper-base bundles)
  3. `Spiky Throat Ratchet` (esophageal papillae)
  4. `Flattening Trachea` (interlocking trachea / lungs)
  5. `7-Ridge Flexible Shell` (dermal carapace)
- **Thermal wash (Layer 2):** Low-alpha (`rgba(255, 59, 92, 0.22)`, `α ≤ 0.28`) warm core wash behind anatomy, cooling toward flipper tips.

## 9. Callouts & Telemetry Plan
| Tier | Text (≤ 32 chars) | Phase / Mode | Anchor / placement | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1 — Organ pills | `♥ ~17 bpm • +18°C`, `Flipper Heat Exchanger`, `Spiky Throat Ratchet`, `Flattening Trachea`, `7-Ridge Flexible Shell` | All phases (X-Ray ON) | Shared `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`) | Upright `10.5px Nunito`, `≥ 22 px` anti-overlap, pushed `≥ 8 px` out of HUD rects |
| 2 — Environmental | `Nova Scotia • ~10–14°C`, `121 atm • 1,200 m Deep`, `95% Water Prey!` | Descent / Hunt (`Normal` & `Deep`) | World-space near depth markers / prey | Clamped clear of top/bottom HUD insets |
| 3 — Story-beat badge | `Trachea Flattens • Safe`, `Spiky Ratchet Locked!`, `Calm Pelagic Rest` | Descent / Hunt / Sleep (`< 4 s`) | Centered clear of HUD | Transient `≤ 5 words` milestone badge |
| 4 — Telemetry | Standard Hero Diver **Mission HUD** (`Oxygen`, `Heart Rate`, `Lung Volume`, `Pressure`, `Water Temp`, `Sense: 👁️ Jelly Sight`, `Locomotion: Wing-Flight / Gliding / Resting`) | All phases | Existing DOM Mission HUD + Depth Ruler | `HudLayout` measures DOM rects automatically (`ts/render/hudLayout.ts`) |

## 10. On-Paper Narration Timing
`Est. clip = words ÷ 1.3 words/s` (conservative rate). Hero Divers trigger narration cues at phase transitions (`DIVER_SPECS['leatherback'].narration`), with `≥ 3.0 s` headroom inside each phase's minimum duration:

| Phase / Cue | Narration text | Words | Est. clip (s) | Planned phase window (s) | Est. headroom (s) | Claims used |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `launch` (Surface) | "Off Nova Scotia, a giant leatherback sea turtle takes a deep breath and dives with wing-like flippers." | 17 | 13.1 | `~18 s` (Breach/Breath + Fluking) | `+4.9 s` | C9 |
| `descent_warmth` (Descent) | "Powered by giant size and nonstop swimming, flipper heat exchangers keep its core up to 18 degrees warmer than cold seas." | 21 | 16.2 | `~20 s` (Descent) | `+3.8 s` | C2, C3 |
| `descent_shell` (Deep / Milestone) | "Its ribless leathery shell flexes under pressure, while a flat-folding windpipe and compressing lungs help protect it down to 1,280 meters." | 22 | 16.9 | `~20 s` (Deep Descent) | `+3.1 s` | C1, C4 |
| `hunt_papillae` (Hunt) | "Jellyfish are 95% water, so backward-pointing throat spikes trap slippery prey while seawater squirts right back out!" | 17 | 13.1 | `~18 s` (Foraging + Hunt) | `+4.9 s` | C5, C6 |
| `sleep_drift` (Sleep Mode) | "Open-ocean leatherbacks rarely stop swimming for long—when they do rest, they drift calmly in shallow water near neutral buoyancy." | 20 | 15.4 | `~22 s` (Sleep Drift) | `+6.6 s` | C8 |
| `ascent_surface` (Ascent) | "Heart rate climbs gently from 17 to 25 beats a minute as the leatherback surfaces to breathe and warm up in the sun." | 22 | 16.9 | `~20 s` (Ascent + Recovery) | `+3.1 s` | C7, C8 |

- **`EPISODE_STORY_CLOCKS` plan:** `N/A — Hero Diver` (uses `DIVER_SPECS['leatherback'].kinematics` phase durations, not `EPISODE_STORY_CLOCKS`; `tests/narration.test.ts` verifies cue pacing).
- **High-speed replay plan:** `N/A — multi-minute thermoregulation, pelagic flight, and jellyfish handling; no sub-0.5 s ballistic strike.`

## 11. Standards Compliance

### 11.1 Radiographic X-Ray — [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md)
How the design meets it: Uses the 5-layer Radiographic Glass Stack (`1 - 0.74 * xa` skin fade, `rgba(138, 232, 255, 0.78)` rim, `+18°C` low-α core thermal wash, articulated skull/spine/7-ridge dermal carapace/flattening trachea, `#ff3b5c` heart + countercurrent flipper bundles + `#ffd166` spiky throat ratchet + `#4ade80` stomach, and `layoutXrayOrganPills()`), plus 2× Inspect Zoom via Hero Diver hover/card pause.
- [ ] Glass shell + cyan rim: skin fades (`1 - 0.74 * xa`) into translucent glass with `rgba(138, 232, 255, 0.78)` rim — no opaque FLIR skin.
- [ ] Articulated skeleton: skull/jaw, segmented spine, ribs/dermal mosaic, limb bones present and moving with live kinematics.
- [ ] Connected organs: iconic `#ff3b5c` heart + glow wired into a vessel/aorta; lungs/trachea present; species-unique organs (flipper heat exchanger, spiky esophageal papillae) highlighted.
- [ ] Consistent color semantics: crimson → icy blue for cold/countercurrent return; thermal washes low-alpha (`≤ 0.28`) behind organs.
- [ ] Biological completeness: no more than 50% of the body left blank in X-Ray.
- [ ] Museum-diagram organ pills: `10.5px Nunito` dark-navy pills, colored `1px` border, dotted leaders, pinpoint dots, safe HUD margins, vertical anti-overlap.
- [ ] Natural view unaffected: X-Ray off restores the exact natural creature; nothing drawn at `xrayAlpha <= 0.02`.
- [ ] 2× Inspect Zoom: paused + X-Ray + hover (or the hero's fact card) eases the hero to `2×` around the inspected point (standard Hero Diver 2× zoom).

### 11.2 On-Canvas Callouts — [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
How the design meets it: All on-canvas pills use the shared `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`) with bundled `Nunito`/`Outfit` fonts and live-HUD DOM rect exclusions.
- [ ] Every on-canvas message belongs to one of the 4 tiers (no ad-hoc prose banners).
- [ ] Shared helpers used: `renderLabelPills()` / `drawXrayOrganPills()`.
- [ ] Zero ad-hoc X-Ray banners or unboxed floating vitals; no Story Dock duplication; pills `≤ 32` chars.
- [ ] Bundled fonts only (`Nunito` / `Outfit`).
- [ ] Live-HUD clearance via the shared `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`): pill box in `[topInset + 8, H − bottomInset − 8]`, pushed ≥ 8 px out of side cards / FAB / Tier 4 rects, `≥ 22 px` anti-overlap, never drawn under HUD; Tier 2–3 also clear the live HUD; pills always upright.
- [ ] Tier 4 rect helper: `N/A — uses standard Hero Diver DOM Mission HUD` (already measured by `HudLayout`).
- [ ] Safe margins verified at `1280×800`, `768×1024` and `390×844`, in every phase.
- [ ] Pill-layout invariants green in `tests/simulation.test.ts`.

### 11.3 Pacing & Continuity — [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md)
How the design meets it: All 6 narration cues have `≥ 3.1 s` estimated headroom (§10); figure-8 flipper strokes, jellyfish bell pulsing, and marine snow are driven by `state.time`; phase transitions use continuous `simEngine.ts` pitch/depth interpolation.
- [ ] Headroom: every phase/cue `≥ 3.0 s` over its WAV (`tests/narration.test.ts`).
- [ ] Story clock: `N/A — Hero Diver` (uses `DIVER_SPECS['leatherback'].kinematics` + 4-step `seekDiverToStep`).
- [ ] Fluid with and without voice: completes with `narratorBusy` false/true with zero stalls at `1×`.
- [ ] Living motion driven by `state.time`, never solely by `ep.elapsed` (no frozen ocean on boundary holds).
- [ ] $C^0$ continuity: zero position/depth/pitch/morph jumps at every phase seam (`tests/simulation.test.ts`).

### 11.4 High-Speed Replay — [`high-speed-replay-spec.md`](../../../rules/standards/high-speed-replay-spec.md)
Applies? `N/A — multi-minute thermoregulation, pelagic flight, and jellyfish handling; no sub-0.5 s ballistic strike.`
- [ ] Single pure evaluator: `N/A`
- [ ] Beat A: `N/A`
- [ ] Beat B: `N/A`
- [ ] Beat C: `N/A`
- [ ] Beat D: `N/A`

### 11.5 Platform & UX — [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md)
How the design meets it: Registered in `DiverSpecies` (`'leatherback'`), `DIVER_ORDER`, `DIVER_SPECS` (`ts/divers.ts`), with all 3 modes (`normal`, `deep`, `sleep`), 4-step Hero Diver stepper (`Surface — Descent — Hunt/Sleep — Ascent`), standalone Atlas pin off Nova Scotia (`43.5°N, 64.5°W`, `> 10°` from `gulf_florida` — no new cluster needed), Gemini context + 3 starter chips (`ts/chatContext.ts`), Field Guide entries, and clickable jellyfish prey (`lions_mane_jelly`, `moon_jelly`, `deep_siphonophore`).
- [ ] Progress rail with 3 phase ticks; 4-step phase stepper with click and `1`–`4` phase jumping.
- [ ] Completes once (`experience_complete` on the edge only); triple chime after `2.0 s` quiet; summary modal shown.
- [ ] Atlas pin: `GeoLocation` (`name: 'Off Nova Scotia'`, `region: 'Northwest Atlantic'`, `lat: 43.5`, `lon: -64.5`, `targetZoom: 2.6`, `whyHere`) registered in `DIVER_SPECS['leatherback']` & `ts/atlasMap.ts` (standalone pin, no new cluster), with test parity.
- [ ] Story Dock beats + Story Archive → Gemini Dive Story Log.
- [ ] Gemini: registered in `VALID_DIVER_SPECIES`, diver-aware system instruction, 3 starter chips for Leatherback and each prey species.
- [ ] Controls parity: `Space`, `R`, `X`, `1`–`4`, `1× / 1.5× / 2×`, `E`, live Mission HUD telemetry.
- [ ] Summary modal: `sumPrey`, depth range, `sumSpotted`.
- [ ] 12 spotlights: `N/A — Hero Diver` (uses Hero Diver descent milestones + discovery popups).
- [ ] Clickable targets with fact cards, mini-portraits, and "Ask Gemini…" (Hero Bio Card + Lion's Mane Jellyfish, Moon Jellyfish, Deep Siphonophore).

### 11.6 Dimensional Rendering — [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md)
How the design meets it: Tier A Leatherback (countershaded 7-ridge carapace, upper rim highlight, near/far wing-like front flippers, eye specular, translucent backlit flipper edges); Tier B Lion's Mane & Deep Siphonophores (translucent shaded bells + layered tentacles); Tier C hazed distant jellies; North Atlantic sunlit/twilight/abyssal water column with light shafts in sunlit surface only.
- [ ] Tier map: Leatherback (Tier A Hero), Lion's Mane / Moon / Deep Siphonophore prey (Tier B Supporting), distant jellies & plankton motes (Tier C Background).
- [ ] Tier A hero: form shading (countershading), highlight/rim light, 7-ridge markings, near/far flippers, eye specular, translucent edges.
- [ ] Tier B supporting actors: body shading plus back/front tentacle layering; clearly readable against twilight/abyssal water.
- [ ] Tier C background: depth haze (smaller, lower contrast, fading toward water color).
- [ ] Scene depth: water depth gradient, light shafts in sunlit scenes, waterline reflection band where the surface shows; twilight/abyssal use ambient/bioluminescent light, not fake sun.
- [ ] Readability: every silhouette clear against the water at `1280×800` and `390×844`.
- [ ] One consistent light source for all highlights and shafts.
- [ ] X-Ray compatible: shading fades with the skin (`1 - 0.74 * xa`); X-Ray off restores the exact natural view.
- [ ] Performance: crowds (`> ~20`) use cached sprites or shared gradients.

### 11.7 Episode Soundscape — [`episode-soundscape-spec.md`](../../../rules/standards/episode-soundscape-spec.md)
How the design meets it: Uses Hero Diver `OceanAudio.setSoundscape` (`open_pelagic` / `surface_waves` gliding smoothly to `twilight` / `abyssal` with depth), plus quiet North Atlantic ambient background noises/chirps in Sleep & Dive modes (per Q2).
- [ ] `EPISODE_SOUNDSCAPE` / Hero Diver soundscape entry with depth-gliding habitat bed.
- [ ] Gap test green (`≤ 6.0 s` sunlit / `≤ 8.0 s` twilight & abyssal).
- [ ] Cues keep running through boundary holds; quiet from `COMPLETE` to chime + 3 s, then half density.
- [ ] Ownership test green (no borrowed species sounds).
- [ ] Animal-call / ambient sounds backed by Science Claims Table rows or neutral water/ocean ambience.
- [ ] Mix budget respected (incidental peak `≤ 0.06`, bed `≤ 0.07`, 4-voice cap).

## 12. Planned Stage 2 File Mapping (Not Touched in Stage 1)
- `ts/types.ts`: Add `'leatherback'` to `DiverSpecies`, `'north_atlantic'` to `DiverSpec.region`, and leatherback prey IDs (`'lions_mane_jelly'`, `'moon_jelly'`, `'deep_siphonophore'`).
- `ts/divers.ts`: Add `'leatherback'` to `DIVER_ORDER` and `DIVER_SPECS` (all 3 modes: `normal` `40–250 m`, `deep` `600–1,200 m`, `sleep` `15–35 m`; `oxygenStores`, `computeTargetBpm`, `narration` cues, Nova Scotia `GeoLocation`).
- `ts/data.ts` & `ts/render/creatures.ts`: Add Lion's Mane Jellyfish, Moon Jellyfish, and Deep Siphonophore prey items & rendering.
- `ts/render/divers.ts`: Tier A 7-ridge Leatherback + figure-8 wing-flipper kinematics + 5-layer X-Ray (countercurrent flipper bundles, flattening trachea, compressing lungs, spiky esophageal papillae ratchet).
- `ts/audio.ts`, `ts/narrator.ts`, `ts/chatContext.ts`, `ts/content.ts`, `REQUIREMENTS.md`: North Atlantic ambient soundscape, 6 narration WAVs, Gemini context & starter chips, Field Guide & Atlas parity.
- `tests/simulation.test.ts` & `tests/narration.test.ts`: $C^0$ continuity, pill-layout clearance, 3-mode trajectory tests (`normal`, `deep`, `sleep`), and `≥ 3.0 s` narration headroom.

---

# Part D — Verification & Archival Record (Stage 2 → Archival Gate)
_Pending (Stage 2)_
