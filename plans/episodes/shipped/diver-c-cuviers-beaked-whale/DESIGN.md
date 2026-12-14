# Hero Diver C: Cuvier's Beaked Whale (*Ziphius cavirostris*) — "The Silent 3,000-Meter Ghost"

> **How to use this template:** Copy to `plans/episodes/<slug>/DESIGN.md` at the start of Stage 1a. This file is the **single source of truth** for the feature: Stage 2 implements exactly what it specifies, verification checks against it, and archival requires it to be complete. Fill each Part only during its own sub-step (see `AGENTS.md`); leave later Parts as `_Pending (1b)_` / `_Pending (1c)_`.
>
> **Links:** Standard links below resolve from `plans/episodes/<slug>/DESIGN.md` (where copies live), not from this template file.
>
> **Standards mirror rule:** Part C §11 repeats the checklists of every file in `rules/standards/`. The standard files are authoritative: if a standard is added or changed, update this template in the same change. If a mirror line and its standard disagree, the standard wins.

## Status & Sign-Off Log

| Gate | Status | Signed off by / date | User's words | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1a — Concept & Science | **Approved** | User, 2026-12-04 | "lets move on to stage 1b." (after "for all 3, i will go with your default choices...") | Migrated onto `DESIGN_TEMPLATE.md`; Q1–Q3 defaults accepted; Phase 3 suction animation elevated to golden global standard; `storyboard.svg` saved |
| 1b — Storyboard Preview | **Approved** | User, 2026-12-04 | "storyboard approved." | Commit: `e65189e` (`preview.html` rebuilt from `preview-base.html`) |
| 1c — Production Spec (Phase 1 complete) | **Approved** | User, 2026-12-04 | "Spec approved." | Locks Phase 1 contract (`diver-c-cuviers-beaked-whale: 1c approved`) |
| Stage 2 — Implemented (Phase 2) | **Implemented** | Agent, 2026-12-05 | | Branch: `20261205-diver-c-cuviers-beaked-whale` (all 333 tests pass; live browser verified) |
| Archival | **Archived** | User & Agent, 2026-12-14 | *"yes please"* | Moved to `plans/episodes/shipped/diver-c-cuviers-beaked-whale/` and `plans/episodes/shipped/ideas.md`. |

- **Slug:** `diver-c-cuviers-beaked-whale` · **Diver ID (`DiverSpecies`):** `'beaked_whale'` · **Branch:** _Pending_
- **Files in this folder:** `DESIGN.md` · `storyboard.svg` (after 1a) · `preview.html` (rebuilt from `preview-base.html` in 1b)

## Decision Log
Read this first when resuming. One line per decision. A logged decision is reopened only if the user reopens it, or if new evidence (e.g., an adversarial verdict) contradicts it — then flag it to the user; never change it silently.

| Date | Gate | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| Pre-2026-12-04 | Pre-template | Core Hero Diver concept: extreme-depth stealth cetacean (`2,992 m`, `300 atm`), acoustic silence in upper ocean to evade killer whales, recessed pectoral flipper pockets, piston-tongue suction feeding on abyssal squid, shallow diagonal ascent | Bite-and-chase cetacean | Captures *Ziphius cavirostris*'s real stealth, streamlining, and suction anatomy |
| 2026-12-04 | 1a (user) | Build as **Hero Diver** (`DiverSpecies: 'beaked_whale'`) with all 3 modes (`Typical`, `Deep`, `Sleep`) | Single-mode Rare Ocean Episode | User confirmed Hero Diver fit: 3-mode profile + vertical physiology + X-Ray organ story |
| 2026-12-04 | 1a (migration + adversarial audit) | Replace unverified `0–350 m` silence gate with hedged `~450–525 m` click onset (C4); separate `2,992 m` depth record (C1, S. California) from `222 min` duration record (C2, Cape Hatteras); hedge lung collapse (C8 — limits N₂ uptake, does not prevent all DCS) and shallow dives (C10 — role debated, no "logging" claim) | Keeping unverified `350 m` threshold or conflating depth & duration records into one dive | Adversarial audit caught C8 overstatement ("Refuted" as written) and regional/outlier conflations |
| 2026-12-04 | 1a (Q1–Q3, user) | Atlas pin **Cape Hatteras (`35.4°N, 74.8°W`)**; Sleep/Rest = **"Shallow Recovery & Night Rest"** (`~50–280 m` + night surface rest); assess Phase 3 replay in 1c; **Phase 3 piston-tongue suction animation** elevated to a vivid, anatomically accurate centerpiece ("golden global standard") | S. California pin; Night Surface Rest only; generic gulp | User accepted all 3 defaults and emphasized making the prey-capture mechanics vivid and accurate |

---

# Part A — Concept & Science (Stage 1a)

## 1. Hook & Logline
- **Scientific hook (1–2 sentences):** Cuvier's beaked whale holds both mammalian dive records — plunging to **`2,992 m` (`~300 atm`)** (C1) and holding its breath for up to **`222 minutes` (`3 h 42 min`)** (C2). To survive both crushing pressure and killer whales listening near the surface, it tucks its flippers into body pockets (C6), dives in total vocal silence until `~450–525 m` (C4), vacuums deep-sea squid whole with a piston-like tongue (C7), and glides back up along a silent diagonal path (C5).
- **Logline:** *"The Silent 3,000-Meter Ghost: a whale that vanishes in total radio silence, vacuums squid in crushing darkness, and surfaces a kilometer away from where it hunted."*
- **Location & depth band:** Cape Hatteras Canyon / continental slope, North Carolina (`~35.4°N, 74.8°W`, C11).
  - **Typical (`typical`):** Routine deep foraging dives, median **`~1,456 m`** (`~59 min` median, C3).
  - **Deep (`deep`):** Extreme record plunge to **`2,992 m` (`~300 atm`)** (C1; with `222 min` outlier context in C2, noting depth record was off Southern California).
  - **Sleep / Rest (`sleep`):** Shallow non-foraging recovery dives (`~50–800 m`, median `~280 m`) and calm nighttime near-surface rest (C10, hedged).

## 2. Four-Phase Outline (Covering All 3 Hero Diver Modes)
Hero Divers use the 4-step stepper (`Surface — Descent — Hunt/Rest — Ascent`); the story titles below ride on top of it.

| Phase | Story title | What happens on screen | What the viewer learns | Signature visual |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Brief Breath at the Slope** | Pale-scarred goose-beaked whale surfaces briefly off Cape Hatteras, blows, and pitches down steeply. Flippers tuck flush into recessed flank pockets. | Surface intervals are brief (~2 min between routine cycles, C10); tucked flippers streamline the torso for a long glide (C6). | Sleek scarred head + flippers tucking into body pockets |
| **2** | **Radio Silence & Lung Collapse** | Whale descends silently through sunlit (`0–200 m`) and twilight (`200–1,000 m`) zones — no echolocation clicks yet. **X-Ray:** alveoli/lungs compress below `~50–100 m`, heart slows, myoglobin-rich muscle glows crimson. Below `~450–525 m`, focused cyan echolocation clicks switch ON. | Staying silent in the upper ocean hides it from killer whales (C4, C5); progressive lung collapse sharply limits further nitrogen uptake at depth (C8); high-myoglobin muscle stores oxygen (C9). | Dotted *"RADIO SILENCE"* aura flipping to focused cyan sonar cones at `~475 m` |
| **3** | **The Piston-Tongue Vacuum** *(signature moment)* | **Typical / Deep:** At `~1,456 m` (Typical) or `2,992 m` (Deep, `300 atm`), whale locks onto a deep-sea squid. Jaw drops, V-shaped throat grooves flare, and **X-Ray** shows the muscular tongue retracting like a piston, pulling water and squid straight into the mouth. **Sleep/Rest:** Calm shallow `~50–280 m` glide / near-surface rest. | Functionally toothless, it captures prey by negative-pressure suction rather than biting (C7); deep dives far exceed aerobic limits (C2, C9). | X-Ray throat expansion + tongue piston + inward cyan suction vortex |
| **4** | **The Silent Diagonal Ghost** | At `~760 m`, echolocation clicks cut off again. The whale glides upward along a slow, shallow diagonal trajectory rather than straight up, surfacing `~1 km` horizontally from where it last clicked. | Stopping clicks early and ascending diagonally hides its surfacing spot from eavesdropping killer whales (C5). | Long shallow diagonal ascent trail + quiet surfacing far from the dive column |

## 3. Differentiation
Closest existing / in-flight features (1–3): **Hero Diver: Sperm Whale**, **Hero Diver: Leatherback Turtle**, **Episode 19: Scalloped Hammerhead**.

| Dimension | This feature (Cuvier's Beaked Whale) | Sperm Whale (Hero Diver) | Leatherback Turtle (Hero Diver) | Ep 19 Hammerhead |
| :--- | :--- | :--- | :--- | :--- |
| Core behavior / phenomenon | **Stealth deep diving** (upper-water radio silence + diagonal ascent) & **piston-tongue suction** | Deep breath-hold squid hunting with loud surface-to-abyss sonar | High-volume jelly foraging + gigantothermy (`+18°C`) | Cold deep dives on a held breath of warmth (gill clamping) |
| Habitat & depth band | Cape Hatteras slope; Typical `~1,456 m`, Deep `2,992 m` (`300 atm`) | Open ocean, surface to `> 1,000 m` | Nova Scotia shelf `~10–100 m` (Deep `600–1,200 m`) | Tropical seamount `0–800 m` |
| X-Ray story (star organs) | **Flipper pockets + collapsing lungs + V-throat & piston-tongue suction** | Collapsing lungs, spermaceti organ, sonar | Spiky esophageal throat ratchet + flipper heat loops | Sealed vs. open gill banks, thermal toll |
| Signature on-screen moment | **Radio-silence → sonar switch (`~475 m`) + X-Ray piston-tongue suction vortex** | Deep squid hunt with booming coda/sonar clicks | X-Ray jelly grip + water jet + `n of ~200` tally | Opening gills → ascent chill |
| High-speed replay use | **Assess in 1c** (suction strike may be sub-half-second) | N/A | N/A | N/A (exempt) |

**Verdict:** Distinct from the Sperm Whale. Although both are deep-diving, squid-hunting cetaceans, the Sperm Whale advertises its descent with surface-to-abyss clicks and dives steeply; Cuvier's Beaked Whale tells the opposite acoustic story (**predator-evasion silence** above `~475 m` and on ascent), showcases **recessed flipper pockets** and **toothless piston-tongue suction**, and pushes the Hero Diver depth ruler to **`3,000 m`**.

## 4. Science Claims Table
Every factual claim that reaches the screen (narration, callouts, fact cards, on-screen numbers).

| # | Claim | Where used | Source (author, year, venue / URL) | Confidence (H/M/L) | Adversarial verdict (Holds / Weakened / Refuted) | Decision (Use / Hedge / Cut) | Approved wording |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| C1 | Deepest recorded mammalian dive is `2,992 m` (`~300 atm`), recorded off Southern California | Deep mode depth target, HUD max depth, fact card | Schorr et al. (2014), *PLOS ONE* 9:e92633 ([PMC3966811](https://pmc.ncbi.nlm.nih.gov/articles/PMC3966811/)) | H | **Holds** (single extreme record, not routine depth) | **Use** | "A tagged Cuvier's beaked whale reached 2,992 meters—nearly 300 atmospheres of pressure, a record for any mammal." |
| C2 | Longest recorded mammalian dive is `222 minutes` (`3 h 42 min`) off Cape Hatteras — a single extreme outlier nearly `4×` the `~59 min` median | Deep mode narration, fact card (never presented as routine) | Quick et al. (2020), *J. Exp. Biol.* 223:jeb222109 ([PubMed](https://pubmed.ncbi.nlm.nih.gov/32967978/)) | H (as outlier) | **Weakened** (extreme outlier out of 3,680 dives; beyond ~77.7 min aerobic limit) | **Use** (with outlier context) | "Longest recorded mammalian dive: 222 minutes (3 hours 42 minutes), an extreme outlier off Cape Hatteras—nearly four times a typical deep dive." |
| C3 | Typical deep foraging dives (`> 800 m`) off Cape Hatteras have median depth `1,456 m` and median duration `58.9 min` | Typical mode depth band, narration, fact card | Shearer et al. (2019), *R. Soc. Open Sci.* 6:181728 | H | **Holds** | **Use** | "Typical deep foraging dives here average around 1,450 meters deep and last nearly an hour." |
| C4 | Whales descend silently and begin regular echolocation clicks around `~450–525 m` (mean `~475 m` in Ligurian Sea DTAG records) | Phase 2 narration, sonar-gate trigger, Tier 2/3 badge | Tyack et al. (2006), *J. Exp. Biol.* 209:4238; Johnson et al. (2004) | M–H | **Weakened** (regional Ligurian Sea sample; varies with prey layer) | **Hedge** | "It descends in radio silence, typically waiting until ~450–525 meters deep before switching on its echolocation clicks." |
| C5 | After foraging, whales stop clicking (around `~760 m` on average) and glide up at a shallow diagonal angle, surfacing `~1 km` away — modeled to cut killer whale interception risk by `~10×` | Phase 4 narration, diagonal ascent path, fact card | Aguilar de Soto et al. (2020), *Sci. Rep.* 10:13 ([PMC6957636](https://pmc.ncbi.nlm.nih.gov/articles/PMC6957636/)) | M | **Weakened** (pooled *Ziphius* + *Mesoplodon*; `~10×` is model-derived) | **Hedge** | "Clicking stops early on ascent, and it glides up along a shallow diagonal path roughly a kilometer away—a stealth tactic modeled to sharply cut killer whale ambush risk." |
| C6 | Shallow pectoral "flipper pockets" on the flanks let the small flippers tuck flush against the body wall, streamlining the torso during glides | Phase 1–2 visual, X-Ray flipper pocket pill, fact card | Heyning (1989); NOAA / Animal Diversity Web | M | **Weakened** (anatomical pockets confirmed; drag reduction is inferred) | **Hedge** | "Recessed flipper pockets let its small pectoral fins tuck flush against the torso, streamlining the body for long glides." |
| C7 | Functionally toothless (only adult males have 1 pair of erupted lower-jaw tusks, used in combat); V-shaped throat grooves flare while a muscular tongue retracts like a piston to suction-feed on deep-sea squid and fish | Phase 3 X-Ray suction, throat/tongue pills, fact card | Heyning & Mead (1996); Werth (2006) | M–H | **Weakened** (females/juveniles have no erupted teeth; diet includes squid + deep fish; mechanics inferred anatomically) | **Hedge** | "Functionally toothless, it flares V-shaped throat grooves and pulls its muscular tongue back like a piston to vacuum deep-sea squid and fish whole." |
| C8 | Progressive alveolar collapse below `~50–100 m` sharply limits further nitrogen uptake at depth, reducing decompression risk — though disrupted ascents can still cause gas-bubble emboli | Phase 2 X-Ray lungs, fact card | Fahlman et al. (2009); Hooker et al. (2012) | H | **Refuted** (absolute "prevents N₂ / prevents bends" is false) | **Hedge** | "Progressive lung collapse below ~50–100 meters sharply limits nitrogen uptake at depth—though panicked ascents can still trigger dangerous gas bubbles." |
| C9 | High skeletal muscle myoglobin paired with `~80 %` fast-twitch Type II fibers and low mitochondrial density is hypothesized to act as a low-cost onboard oxygen store | Phase 2 X-Ray muscle wash, fact card | Velten et al. (2013), *J. Exp. Biol.* 216:1867 | M | **Weakened** (metabolic-cost reduction is a morphology-based hypothesis) | **Hedge** | "Myoglobin-packed muscles store extra oxygen, with a muscle-fiber design scientists think keeps resting energy costs low during deep dives." |
| C10 | Between deep dives, whales perform silent shallow dives (`50–800 m`, median `280 m`, `18.7 min`) whose exact role remains debated, and spend more time near the surface at night | Sleep/Rest mode, Phase 3–4 rest narration, fact card | Shearer et al. (2019), *R. Soc. Open Sci.*; Schorr et al. (2014) | M | **Weakened** (oxygen-debt repayment not proven; "logging" posture not directly observed) | **Hedge** | "Between deep plunges, it performs silent shallow dives whose exact role is still debated—and spends more time resting near the surface at night." |
| C11 | Cape Hatteras, North Carolina (`~35.4°N, 74.8°W`) is a primary long-term *Ziphius cavirostris* study site (`1,456 m` median dives and `222-min` record) | Atlas pin, Mission HUD location | Shearer et al. (2019); Quick et al. (2020) | H | **Holds** | **Use** | "Off Cape Hatteras, North Carolina — continental slope." |

- **Adversarial check record:** 2026-12-04, independent skeptical `research` subagent (`Skeptical Science Reviewer`) instructed to refute C1–C11. **Changed:** C8 ("Refuted" as absolute) rewritten from "prevents N₂ / prevents bends" to progressive collapse limiting uptake + sonar-disruption caveat; C2 qualified as an extreme outlier; C4 hedged as regional Ligurian Sea DTAG range (`~450–525 m`); C5 hedged as pooled *Ziphius*/*Mesoplodon* and model-derived; C6–C7 & C9–C10 hedged to distinguish direct measurements from anatomical/physiological inference.

## 5. Storyboard Thumbnails
- Inline 4-panel SVG strip iterated in chat; once signed off, saved as [`storyboard.svg`](./storyboard.svg).
- **Palette:** Cape Hatteras surface `#166d85` → twilight `#0b2847` → abyssal `#020612`; whale slate-taupe `#475569` with pale scarred head `#cbd5e1` (older individuals); X-Ray glass cyan `#8ae8ff`, heart/myoglobin `#ff3b5c`, lung `#38bdf8`, throat/suction vortex `#38e8ff` + `#ffd166`; deep-sea squid `#fb7185` / `#fda4af`.
- **Composition notes:**
  - **P1 (Brief Breath at the Slope):** Sunlit waterline band, steep downward pitch, pectoral fins tucking into flank pockets.
  - **P2 (Radio Silence & Lung Collapse):** Twilight transition (`~475 m` threshold line), upper dotted stealth aura switching to crisp cyan echolocation beams; X-Ray shows compressed lungs + glowing crimson muscle.
  - **P3 (The Piston-Tongue Vacuum):** Abyssal darkness (`1,456 m` / `2,992 m`), X-Ray throat grooves flared, tongue piston pulled back, cyan suction streamlines pulling a deep-sea squid into the toothless jaw.
  - **P4 (The Silent Diagonal Ghost):** Long, quiet, shallow-angle diagonal ascent line rising away from the dark dive column toward a distant sunlit surface.

## 6. Open Questions
- [x] **Q1 — Atlas Pin Location:** *Resolved 2026-12-04 (user accepted default):* **Cape Hatteras, North Carolina (`35.4°N, 74.8°W`)**, with Southern California noted on the `2,992 m` fact card.
- [x] **Q2 — Sleep/Rest Mode Framing:** *Resolved 2026-12-04 (user accepted default):* **"Shallow Recovery & Night Rest"** (`~50–280 m` silent shallow dives / nighttime surface rest, hedged per C10).
- [x] **Q3 — High-Speed Replay:** *Resolved 2026-12-04 (user accepted default):* Assess in 1c whether the Phase 3 piston-tongue suction strike warrants Beat A–D replay or stays real-time — with the explicit requirement that the **eating/suction animation** (jaw drop, V-throat-groove expansion, hyoid/tongue piston retraction, and inward suction streamlines pulling prey whole) be vivid, anatomically accurate, and a showcase standard.

---

# Part B — Storyboard Preview (Stage 1b)

## 7. Preview Notes
- [`preview.html`](./preview.html) — rebuilt strictly from `plans/episodes/preview-base.html` (`~190` lines); keys `1–4` phases, `D` depth zone (`sunlit` / `twilight` / `abyssal`), `X` 5-layer X-Ray, `Z` exclusion-zone overlay, `M` mobile frame (`390×844`).
- **Demonstrates:** 4-phase depth progression (`sunlit → twilight → abyssal → twilight`), Tier A Cuvier's Beaked Whale with recessed flipper pockets and countershading, Tier B deep-sea squid pulled by inward cyan suction streamlines while the lower jaw drops, V-throat grooves flare, and piston tongue retracts (vividly in both Natural and X-Ray views), Tier C depth-hazed silhouettes, and HUD-safe museum organ pills (`Heart (bradycardia)`, `Collapsing Lungs`, `Flipper Pocket`, `Piston Tongue`, `V-Throat Grooves`).
- **Intentionally omits:** Production physics/oxygen integration, narration audio, and fact-card click modals (reserved for Stage 2).
- **Feedback received & changes made:** _Awaiting 1b user review._

---

# Part C — Production Spec (Stage 1c, the Stage 2 contract)

## 8. X-Ray Plan
- **Skeleton (Layer 3):** Articulated goose-beaked skull + hinged lower jaw (drops during Phase 3 suction, with adult male apical tusk tip), segmented spine flexing with swim/pitch, rib cage compressing smoothly with depth, and short pectoral flipper bones tucking into the recessed flank pocket.
- **Organs (Layer 4) with canonical colors:**
  - **Heart (`#ff3b5c` + glow) + aorta (`rgba(244, 63, 94, 0.8)`):** beat visibly slows on descent/depth (HUD shows trend word, no unverified live bpm).
  - **Collapsing Lungs (`#38bdf8`):** progressive alveolar compression below `~50–100 m` (C8 — sharply limits further N₂ uptake at depth).
  - **Recessed Flipper Pocket (`#38e8ff` dashed slot):** highlights when flippers tuck flush on descent (C6).
  - **Piston Tongue (`#ff3b5c` muscular core) + V-Throat Grooves (`#ffd166`):** signature Phase 3 suction anatomy — jaw drops, V-shaped throat grooves flare outward, tongue retracts like a piston, and inward cyan suction streamlines pull prey whole into the mouth (C7).
  - **Brain (`#f472b6`)** behind the orbit + **Stomach (`#4ade80`)** receiving engulfed prey.
- **Organ pills (5, `≤ 32` chars, shared `layoutXrayOrganPills()`):**
  1. `Heart (bradycardia)` (`#ff5c7c`, heart)
  2. `Collapsing Lungs` (`#38bdf8`, lungs)
  3. `Flipper Pocket` (`#38e8ff`, pocket)
  4. `Piston Tongue` (`#ff5c7c`, tongue)
  5. `V-Throat Grooves` (`#ffd166`, throat)
- **Thermal / myoglobin wash (Layer 2):** low-alpha (`rgba(255, 59, 92, 0.20)`, `α ≤ 0.28`) locomotor muscle wash representing high skeletal muscle myoglobin oxygen stores (C9).

## 9. Callouts & Telemetry Plan
| Tier | Text (≤ 32 chars) | Phase / Mode | Anchor / placement | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1 — Organ pills | the 5 pills in §8 | All phases (X-Ray ON) | Shared `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`) | Upright `10.5px Nunito`, `≥ 22 px` anti-overlap |
| 2 — Environmental | `Cape Hatteras Slope` · `Radio Silence (< ~475 m)` · `~300 atm (2,992 m)` | Surface / Descent / Deep | DOM HUD (`surfaceZoneName`, `sonarLabel`, depth/pressure readout) + depth ruler | Clamped clear of HUD insets |
| 3 — Story-beat badge | `Flippers tucked!` · `Sonar ON (~475 m)` · `Piston-tongue suction!` · `Silent diagonal ascent` · `Shallow recovery dive` | Phases 1–4 / Rest (`< 4 s`) | Centered clear of HUD | `≤ 5` words |
| 4 — Telemetry | Standard Hero Diver **Mission HUD** (`Oxygen`, `Heart Rate` trend word, `Lung Volume` from pressure, `Pressure`, `Water Temp`, `Sense: 🔊 Echolocation`, `Locomotion: Fluking / Gliding / Resting`) + `3,000 m` Depth Ruler | All phases | Existing DOM Mission HUD + Depth Ruler | No extra card; `HudLayout` measures DOM rects |

- **Clickable targets (3):** Hero Cuvier's Beaked Whale (C1, C2, C6, C8, C9) · Deep-sea Squid (C7) · Deep-sea Fish (C7).

## 10. On-Paper Narration Timing
Hero Diver cues are wired through `DIVER_SPECS['beaked_whale'].narration` (`ts/divers.ts`: `launchCue`, `sleepCue`, `returnCue`, `huntCue.{pelagic,benthic}`, depth-keyed `milestoneCues`). They fire on events and depth crossings, so the gate is: **the time between one cue's trigger and the next must be ≥ clip + 3.0 s** at the planned kinematics. `Est. clip = words ÷ 1.3 words/s`.

| Cue id (trigger) | Narration text | Words | Est. clip (s) | Needed gap (s) | Kinematic constraint for Stage 2 | Claims |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `launch_beaked_whale` (surface, before dive) | "Off Cape Hatteras, a Cuvier's beaked whale takes a brief breath, tucks its flippers into body pockets, and vanishes downward in total silence." | 22 | 16.9 | 19.9 | Surface interval + pitch + descent to `100 m` ≥ `19.9 s` | C6, C10, C11 |
| `adapt_beaked_lungs` (milestone `100 m`) | "Its lungs compress under pressure, sharply limiting nitrogen uptake, while myoglobin-packed muscles hold extra oxygen for the long dark plunge." | 21 | 16.2 | 19.2 | `100 m → 475 m` descent takes `≥ 19.2 s` | C8, C9 |
| `adapt_beaked_sonar` (milestone `475 m`) | "Past roughly 475 meters, radio silence ends. Focused echolocation clicks switch on to scan the twilight for deep-sea squid." | 19 | 14.6 | 17.6 | `475 m → 1,456 m` (or Deep `1,800 m`) takes `≥ 17.6 s` | C3, C4 |
| `adapt_beaked_deep` (milestone `1,800 m`, Deep only) | "A tagged whale once reached 2,992 meters—nearly 300 atmospheres of pressure—and another held its breath for 3 hours and 42 minutes." | 22 | 16.9 | 19.9 | `1,800 m → 2,992 m` Deep hunt start takes `≥ 19.9 s` | C1, C2 |
| `hunt_beaked_pelagic` (first suction capture) | "No chewing teeth needed: its throat grooves flare and a muscular tongue pulls back like a piston, vacuuming the squid whole." | 21 | 16.2 | 19.2 | Hunt phase holds `≥ 19.2 s` (vivid suction sequence `~1.4 s` per strike) before ascent cue | C7 |
| `return_beaked_whale` (ascent start) | "Clicks cut off early on the climb. Gliding up a shallow diagonal path surfaces it roughly a kilometer away—hiding from killer whales." | 22 | 16.9 | 19.9 | Diagonal ascent to surface takes `≥ 19.9 s` | C5 |
| `sleep_beaked_whale` (rest start) | "Between deep plunges, it performs silent shallow dives whose exact role is still debated—and spends more time resting near the surface at night." | 23 | 17.7 | 20.7 | Rest mode holds `≥ 20.7 s` | C10 |

- `huntCue.benthic` reuses `hunt_beaked_pelagic`.
- **`EPISODE_STORY_CLOCKS` plan:** `N/A — Hero Diver` (uses `DIVER_SPECS['beaked_whale'].kinematics`).
- **High-speed replay plan:** `N/A — Hero Diver suction feeding is animated as a vivid, readable real-time biomechanical sequence (~1.4 s jaw drop, V-throat flare, tongue piston retraction, and squid engulfment) inside Phase 3 rather than an Episode-style Beat A–D replay.`

## 11. Standards Compliance
For each standard: how the design meets it (in 1c), then ticked in Stage 2 once verified.

### 11.1 Radiographic X-Ray — [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md)
How the design meets it: 5-layer glass stack (`1 - 0.74 * xa` skin fade, `rgba(138, 232, 255, 0.78)` rim, low-α myoglobin muscle wash, articulated skull/jaw/spine/ribs/flipper bones, `#ff3b5c` heart + aorta + `#38bdf8` collapsing lungs + `#38e8ff` flipper pocket + `#ff3b5c` piston tongue + `#ffd166` V-throat grooves + `#4ade80` stomach), 5 pills via `layoutXrayOrganPills()`, and `2×` Inspect Zoom.
- [x] Glass shell + cyan rim: skin fades (`1 - 0.74 * xa`) into translucent glass with `rgba(138, 232, 255, 0.78)` rim — no opaque FLIR skin.
- [x] Articulated skeleton: skull/jaw, segmented spine, ribs, fin/limb bones present and moving with live kinematics.
- [x] Connected organs: iconic `#ff3b5c` heart + glow wired into a vessel/aorta; lungs or gills present; species-unique organs highlighted.
- [x] Consistent color semantics: crimson → icy blue for cold/vasoconstriction; thermal washes low-alpha (`≤ 0.28`) behind organs.
- [x] Biological completeness: no more than 50% of the body left blank in X-Ray.
- [x] Museum-diagram organ pills: `10.5px Nunito` dark-navy pills, colored `1px` border, dotted leaders, pinpoint dots, safe HUD margins, vertical anti-overlap.
- [x] Natural view unaffected: X-Ray off restores the exact natural creature; nothing drawn at `xrayAlpha <= 0.02`.
- [x] 2× Inspect Zoom: `N/A — Hero Diver` (standard Hero Diver `beginHeroInspect()` zoom).

### 11.2 On-Canvas Callouts — [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
How the design meets it: Every message belongs to §9's 4 tiers; organ pills use `layoutXrayOrganPills()` with bundled `Nunito`/`Outfit` and live-HUD DOM rect exclusions; no custom Tier 4 card.
- [x] Every on-canvas message belongs to one of the 4 tiers (no ad-hoc prose banners).
- [x] Shared helpers used: `renderLabelPills()` / `drawXrayOrganPills()`.
- [x] Zero ad-hoc X-Ray banners or unboxed floating vitals; no Story Dock duplication; pills `≤ 32` chars.
- [x] Bundled fonts only (`Nunito` / `Outfit`).
- [x] Live-HUD clearance via the shared `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`): pill box in `[topInset + 8, H − bottomInset − 8]`, pushed ≥ 8 px out of side cards / FAB / Tier 4 rects, `≥ 22 px` anti-overlap, never drawn under HUD; Tier 2–3 also clear the live HUD; pills always upright.
- [x] Tier 4 rect helper: `N/A — uses standard Hero Diver DOM Mission HUD` (already measured by `HudLayout`).
- [x] Safe margins verified at `1280×800`, `768×1024` and `390×844`, in every chapter.
- [x] Pill-layout invariants green in `tests/simulation.test.ts`.

### 11.3 Pacing & Continuity — [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md)
How the design meets it: §10 enforces `clip + 3.0 s` kinematic gaps between cues; fluking, suction streamlines, squid tentacle motion, and marine snow run on `state.time`; phase transitions interpolate continuously in `ts/simEngine.ts`.
- [x] Headroom: every chapter/cue `≥ 3.0 s` over its WAV (`tests/narration.test.ts` / trajectory test).
- [x] Story clock: `N/A — Hero Diver` (uses `DIVER_SPECS['beaked_whale'].kinematics` + 4-step `seekDiverToStep`).
- [x] Fluid with and without voice: completes with `narratorBusy` false/true with zero stalls at `1×`.
- [x] Living motion driven by `state.time`, never solely by `ep.elapsed` (no frozen ocean on boundary holds).
- [x] $C^0$ continuity: zero position/depth/pitch/morph jumps at every phase seam (`tests/simulation.test.ts`).

### 11.4 High-Speed Replay — [`high-speed-replay-spec.md`](../../../rules/standards/high-speed-replay-spec.md)
Applies? `N/A — Hero Diver suction feeding is animated as a vivid ~1.4 s real-time biomechanical sequence inside Phase 3 rather than an Episode-style Beat A–D replay.`
- [x] Single pure evaluator: `N/A`
- [x] Beat A: `N/A`
- [x] Beat B: `N/A`
- [x] Beat C: `N/A`
- [x] Beat D: `N/A`

### 11.5 Platform & UX — [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md)
How the design meets it: Registered in `DiverSpecies` (`'beaked_whale'`), `DIVER_ORDER`, `DIVER_SPECS` (`ts/divers.ts`) with all 3 modes; 4-step stepper (`Surface — Descent — Hunt/Rest — Ascent`); standalone Atlas pin off Cape Hatteras (`35.4°N, 74.8°W`, `classifyAtlasCluster` returns `null`); Gemini context (`VALID_EPISODE_KINDS` / `DIVER_SPECS` lookup) + 3 starter chips; clickable squid/fish prey targets + fact cards; summary modal `sumPrey` & `3,000 m` depth range.
- [x] Progress rail with 3 chapter ticks; 4-step phase stepper with click and `1`–`4` chapter jumping.
- [x] Completes once (`experience_complete` on the edge only); triple chime after `2.0 s` quiet; summary modal shown.
- [x] Atlas pin: `GeoLocation` (`name`, `region`, `lat`, `lon`, `targetZoom`, `whyHere`) registered in `DIVER_SPECS` and `ts/atlasMap.ts`, with test parity.
- [x] Story Dock beats + Story Archive → Gemini Dive Story Log.
- [x] Gemini: registered in `VALID_EPISODE_KINDS` / `DiverSpecies`, dive-aware system instruction, 3 starter chips for scene and each clickable target.
- [x] Controls parity: `Space`, `R`, `X`, `1`–`4`, `1× / 1.5× / 2×`, `E`, live Mission HUD telemetry.
- [x] Summary modal: `sumPrey`, depth range, `sumSpotted`.
- [x] 12 spotlights (3 per phase) with finite, visible world positions.
- [x] 3–4 clickable targets with fact cards, mini-portraits, and "Ask Gemini…".

### 11.6 Dimensional Rendering — [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md)
How the design meets it: **Tier A** — Cuvier's Beaked Whale (countershaded slate-taupe body, pale scarred head, highlight + rim light, far/near pectoral flippers + recessed pockets, eye specular, vivid jaw-drop + V-throat flare + piston-tongue suction animation); **Tier B** — deep-sea squid & fish (shaded mantle/body, front/back arm layering); **Tier C** — distant mesopelagic silhouettes & marine snow (depth-hazed). Sunlit waterline & shafts in Phase 1; twilight/abyssal gradients with no fake sun in Phases 2–4; single top-down light source; X-Ray skin fade `1 - 0.74 * xa`.
- [x] Tier map: each actor listed with its tier (A Hero / B Supporting / C Background).
- [x] Tier A hero: form shading (real countershading where present), highlight/rim light, body-wrapping markings, near/far appendages, eye specular, transmitted light on translucent parts.
- [x] Tier B supporting actors: body shading plus back/front layering for groups; individuals visible against the water.
- [x] Tier C background: depth haze (smaller, lower contrast, fading toward the water color).
- [x] Scene depth: water depth gradient, light shafts in sunlit scenes, waterline reflection band where the surface shows; dark scenes use ambient/bioluminescent light, not fake sun.
- [x] Readability: every silhouette clear against the water at `1280×800` and `390×844`.
- [x] One consistent light source for all highlights and shafts.
- [x] X-Ray compatible: shading fades with the skin (`1 - 0.74 * xa`); X-Ray off restores the exact natural view.
- [x] Performance: crowds (`> ~20`) use cached sprites or shared gradients.
- [x] Hero framing & viewport-aware zoom: hero is framed as the centerpiece without breaking relative prey proportions, using two viewport-width zoom values (`desktop` vs. `mobile < 640 px`) if desktop zoom crowds mobile.
- [x] Vivid & accurate feeding / signature-action animation: prey capture and consumption (or signature foraging act) is animated with clear, biomechanically accurate articulation (no generic lunge or instant vanish) in both natural view and X-Ray.
- [x] 2.5D ecosystem parity: Hero Diver `beaked_whale` shares the `heros-in-2.5d` world-depth pipeline (`computeCreatureDepth`, `drawDepthSnowPass`, Tier B wildlife).
- [x] Zero live blur filters: Foreground bokeh and bioluminescent bloom use once-cached offscreen sprites (`ts/render/depth25d.ts`), throttled on mobile (`W ≤ 640`), and fade cleanly in X-Ray.
- [x] Synced 2.5D hit-testing: `hitTestScene` and `resolveSpotlightScreenPos` share `projectCreatureScreenX` / `computeCreatureDepth`.

### 11.7 Episode Soundscape — [`episode-soundscape-spec.md`](../../../rules/standards/episode-soundscape-spec.md)
How the design meets it: Hero Diver habitat bed glides from `surface_waves` → `twilight` (`> 200 m`) → `abyssal` (`> 1,000 m`); quiet above `~475 m` and on ascent (`~760 m+`), with subtle echolocation click cues only inside the active foraging depth band (C4, C5) and quiet suction water-rush cues in Phase 3 (no unverified vocalizations).
- [x] `EPISODE_SOUNDSCAPE` / Hero Diver soundscape entry with per-depth habitat, opening cue and incidental pool
- [x] Gap test green (`≤ 6.0 s` sunlit / `≤ 8.0 s` twilight & abyssal; hush windows `≤ 12 s` each, `≤ 20 %` total)
- [x] Cues keep running through boundary holds; quiet from `COMPLETE` to chime + 3 s, then half density
- [x] Ownership test green (every cue owned or shared; one synth per cue; no borrowed species sounds)
- [x] Animal-call sounds backed by Science Claims Table rows; movement or water sounds for species with no known calls
- [x] Mix budget respected (incidental peak `≤ 0.06`, bed `≤ 0.07`, 4-voice cap); replay Beat A + B free of incidental cues, Beat C soft

---

# Part D — Verification & Archival Record (Stage 2 → Archival Gate)

## 12. Verification & Review Gate
| Check / Review | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | **PASS** (333/333 tests, 47 suites) | 2026-12-05 | Includes `beaked_whale` §10 narration cue-gap (`typical`, `deep`, `sleep`), `DIVER_ORDER` (7), `PREY_CATALOG` (17), `WHALE_ADAPTATIONS` (39), and Atlas clearance |
| Live browser check (`1280×800` & `390×844`) | **PASS** (0 console errors) | 2026-12-05 | Verified `3,000 m` depth ruler, 5-layer X-Ray + 5 pills, `1–4` phase jumps, `X` toggle, mobile framing, and Atlas pin clearance |
| `/check-code 20261205` | **PASS** | 2026-12-05 | Reviewed `1634a95`, fixes verified at `426e915` (and `92e25de` CSS); deferred: none |
| `/check-ui plans/FUTURE_EPISODES/diver-c-cuviers-beaked-whale 20261205 http://localhost:8125/?diver=beaked_whale&mode=deep&xray=1` | **PASS** | 2026-12-05 | Reviewed `1634a95`, fixes verified at `426e915` + `92e25de`; deferred: Phase 3 post-catch callout-vs-callout overlap, Field Guide Polar framing |
