# Episode 24: Bottlenose Dolphin (*Tursiops truncatus*) — "The Mud-Ring Net"

> **How to use this template:** Copy to `plans/FUTURE_EPISODES/<slug>/DESIGN.md` at the start of Stage 1a. This file is the **single source of truth** for the feature: Stage 2 implements exactly what it specifies, verification checks against it, and archival requires it to be complete. Fill each Part only during its own sub-step (see `AGENTS.md`); leave later Parts as `_Pending (1b)_` / `_Pending (1c)_`.
>
> **Links:** Standard links below resolve from `plans/FUTURE_EPISODES/<slug>/DESIGN.md` (where copies live), not from this template file.
>
> **Standards mirror rule:** Part C §11 repeats the checklists of every file in `rules/standards/`. The standard files are authoritative: if a standard is added or changed, update this template in the same change. If a mirror line and its standard disagree, the standard wins.

## Status & Sign-Off Log

| Gate | Status | Signed off by / date | User's words | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1a — Concept & Science | **Approved** | User, 2026-12-06 | "Concept approved" | Q1–Q2 resolved; strip saved as `storyboard.svg` |
| 1b — Storyboard Preview | **Approved** | User, 2026-12-06 | "storyboard approved" | `preview.html` approved |
| 1c — Production Spec (Phase 1 complete) | **Exploring** | | | Commit: |
| Stage 2 — Implemented (Phase 2) | Pending | | | Commit / branch: |
| Archival | Pending | | | |

- **Slug:** `episode-24-bottlenose-dolphin` · **Branch:** `episode-bottle-nose-dolphin` (cut from `20261206`)
- **Files in this folder:** `DESIGN.md` · `storyboard.svg` (after 1a) · `preview.html` (after 1b)

## Decision Log
Read this first when resuming. One line per decision. A logged decision is reopened only if the user reopens it, or if new evidence (e.g., an adversarial verdict) contradicts it — then flag it to the user; never change it silently.

| Date | Gate | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-06 | 1a (proposed) | Set the episode in **Florida Bay (`25.0°N, 80.7°W`)** over `< 1 m` carbonate mud banks, with **1 ring-maker + 3 perimeter catchers** (4-dolphin pod) and **Ch 3 High-Speed Replay** on the airborne mullet leap & mid-air jaw snap | Chetumal–Corozal Bay; solo dolphin; no replay | Florida Bay is the classic primary-literature site (Torres & Read 2009; Engleby & Powell 2019); a 4-dolphin pod cleanly visualizes role specialization (`ring-maker` vs `catchers`); the `< 0.4 s` mullet leap + mid-air snap meets `high-speed-replay-spec.md` |
| 2026-12-06 | 1a (adversarial) | Hedge echolocation in C6: clicks are focused by the **melon** and received via **jaw fats + pan bone** in turbid shallows, *not* as an X-ray beam cutting cleanly through dense mud clouds | Claim dolphins echolocate effortlessly "through" thick mud walls | High-frequency clicks (`> 50–100 kHz`) scatter and attenuate in dense suspended sediment and bubbles |
| 2026-12-06 | 1a (adversarial) | Drop the unverified `60–85 s` drone duration number from C8; keep `3.4–14.1 m (mean ~8.0 m)` ring diameter from Ramos et al. (2022) | Show `83 s` or `60–85 s` in telemetry/narration | `85` in Ramos et al. (2022) was the count of trails in Chetumal Bay, not seconds |
| 2026-12-06 | 1a (Q1, user) | Right-edge Tier 4 card is **`MUD-RING HUNT`** (`Bank Depth`, `Ring Stage / Size`, `Pod Role`, `Mullet Caught`) | Echolocation & Breath telemetry card | Keeps live HUD focused on cooperative ring engineering while X-Ray owns biosonar & nasal-plug anatomy |
| 2026-12-06 | 1a (Q2, user) | Ch 3 high-speed replay targets the **airborne mullet leap & mid-air catcher jaw snap** (`< 0.4 s`) | Ring-maker tail-beat slow-mo | Mid-air snap is the genuine sub-half-second blink-and-you-missed-it event (`high-speed-replay-spec.md`) |

---

# Part A — Concept & Science (Stage 1a)

## 1. Hook & Logline
- **Scientific hook (1–2 sentences):** In the knee-deep turquoise mud flats of Florida Bay, a pod of bottlenose dolphins builds a fishing net out of **mud**. One "ring-maker" beats its tail along the pale carbonate seafloor to raise a circular curtain of silt (`~8 m` across), trapping startled mullet that leap straight into the air—where waiting podmates catch them in mid-air.
- **Logline:** *"Why build a net out of rope when you can whip one out of ocean mud—and catch flying fish in mid-air?"*
- **Location & depth band:** Florida Bay (Everglades National Park, `25.0°N, 80.7°W`) · `0–1.5 m` (mud banks `< 1 m`, adjacent basins `1–3 m`) · estimated runtime `~96–108 s` (set by narration in 1c).

## 2. Four-Chapter Outline
| Ch | Title | What happens on screen | What the viewer learns | Signature visual |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **The Chalky Shallows** | Bright sunlit Florida Bay sky and mirror-flat turquoise shallows (`0.3–1.0 m` over a pale carbonate mud bank fringed with turtle grass). A pod of 4 coastal bottlenose dolphins cruises in, surfacing to breathe through their blowholes while a shimmering school of mullet glides over the white mud bottom. | Florida Bay's shallow banks are covered in fine carbonate mud made from crushed shells and chalky algae, and dolphins must surface voluntarily to breathe through sealed blowholes (C1, C2, C7, C9, C11). | Sunlit turquoise-over-white carbonate bank with breathing dolphins & shimmering mullet |
| 2 | **Whip Up the Wall** | Role split! One dolphin—the **ring-maker**—drops its flukes toward the pale seafloor and swims a tight circle, beating its tail hard. A billowing golden-white carbonate silt curtain spirals upward to the surface (`~8 m` ring), while 3 **catchers** station outside the wall. X-Ray (`X`) highlights the tail-drive spine/fluke muscles and the melon + jaw-fat echolocation setup scanning the murky shallows. | Dolphins show role specialization: one ring-maker stirs a circular mud barrier while teammates line the perimeter; they use melon-focused clicks and jaw-bone hearing in murky water (C3, C4, C6). | Tight circling ring-maker raising a glowing cream-gold sediment curtain |
| 3 | **Airborne Leap!** | **High-speed replay.** The ring closes! Trapped mullet refuse to cross the dense silt wall and burst *above* the waterline in silver arcs. **Beat A (`1.0×`):** real-speed leap and blink-fast jaw snap (`< 0.4 s`). **Beat B:** cyan rewind scrub (`u: 1 → 0`). **Beat C (`↺ SLOW-MO REPLAY`):** split-screen air/water slow-mo showing the airborne mullet arc, the catcher's open conical-toothed jaws rising above the surface, and X-Ray (`X`) showing the acoustic jaw pan bone and braced neck. | Startled mullet leap over the murky barrier instead of swimming through it, and waiting catchers intercept them in mid-air (C4, C5, C6). | Slow-mo silver mullet arcing over the golden-white mud curtain into open dolphin jaws |
| 4 | **Share & Settle** | The other catchers snatch two more leaping mullet while the pale silt ring slowly drifts and settles back toward the turtle-grass bank. The pod regroups calmly, surfacing together for synchronized breaths as a final card highlights that this rare mud-ring skill is known from only a handful of coastal places like Florida Bay and Belize. | Mud-ring feeding is a rare, localized coastal skill—not something all bottlenose dolphins everywhere do (C10). | Pod surfacing together beside the fading golden silt ring in bright shallows |

## 3. Differentiation
Closest existing episodes: **Episode 6 — Antarctic Orca Wave-Washing**, **Episode 14 — Cape Gannet & The Sardine Run**, **Episode 20 — Sailfish**.

| Dimension | This feature (Bottlenose Dolphin) | Closest: Ep 6 Orca Wave-Wash | Closest: Ep 14 Cape Gannet | Closest: Ep 20 Sailfish |
| :--- | :--- | :--- | :--- | :--- |
| Core behavior / phenomenon | **Sediment-net engineering + role split**: one ring-maker whips a circular mud curtain; catchers intercept airborne mullet | **Fluid wave physics**: 4 orcas charge abreast to merge bow wakes and wash a seal off ice | **Air-to-sea plunge dive**: 100 km/h beak entry with subcutaneous airbags | **Stealth + turn-taking**: needle bill slips unseen into a ball, slashing in turns |
| Habitat & depth band | Subtropical **knee-deep carbonate mud banks** (`0.3–1.0 m`), Florida Bay; air-water split-screen | Polar glacial sea-ice lead (`0–40 m`), Gerlache Strait, oblique aerial view | Cold upwelling corridor (`+30 m` sky → `-12 m` sea), South Africa | Turquoise Caribbean surface (`0–5 m` over 30–40 m), Cancún |
| X-Ray story (star organs/structures) | **Biosonar & breath-seal**: fatty **melon** lens, **pan bone + jaw fats**, blowhole nasal plug, fluke-drive spine | Sub-ice visibility through snow floe + heart/aorta | Air-sac airbags, braced neck vertebrae, sealed nostrils | One-side-worn bill teeth, stabilizing sail fin rays |
| Signature on-screen moment | A billowing **golden-white carbonate mud ring** rising from the pale floor while silver mullet arc *above* the waterline into open dolphin jaws | 4 orcas creating a glowing turquoise soliton crest that fractures a snow floe | Wing-tuck needle entry and underwater silver bubble cone | Calm unbroken school with bill inside, plus `L`/`R` turn-taking |
| High-speed replay use | **Yes**: `< 0.4 s` airborne mullet leap & mid-air catcher snap above the silt wall | No (macro-scale wave physics) | Yes: `100 km/h` water-entry impact | Yes: `< 0.5 s` sideways bill slash |

**Verdict:** Clearly distinct from all shipped episodes. No shipped episode takes place in `< 1 m` subtropical carbonate mud flats, uses a suspended-sediment barrier as a trap, or replays a fish leaping *out of the water* into a predator's jaws above the surface.

## 4. Science Claims Table
Every factual claim that reaches the screen (narration, callouts, fact cards, on-screen numbers).

| # | Claim | Where used | Source (author, year, venue / URL) | Confidence (H/M/L) | Adversarial verdict (Holds / Weakened / Refuted) | Decision (Use / Hedge / Cut) | Approved wording |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| C1 | Coastal bottlenose dolphins (*Tursiops truncatus*) in Florida Bay (`~25.0°N, 80.7°W`) hunt over shallow mud banks (`< 1 m` deep, often `0.3–1.0 m`) using mud-ring feeding | Ch1 narration, Atlas pin, HUD depth | Engleby & Powell 2019, *Marine Mammal Science* 35(3):1162–1172; Torres & Read 2009, *Marine Mammal Science* | H | Holds (clarify `< 1 m` is the mud bank; basins are `1–3 m`) | Use | "In Florida Bay, coastal bottlenose dolphins hunt over shallow mud banks—often less than a meter deep—using a rare teamwork tactic called mud-ring feeding." |
| C2 | Florida Bay's seafloor is covered in fine, pale calcium-carbonate mud derived from weathered marine skeletons and calcifying green algae (*Penicillus*), easily suspended by fluke kicks | Ch1–2 narration, fact card | Ginsburg 1956; USGS/NOAA Florida Bay geology & sediment reports | H | Holds | Use | "Florida Bay's seafloor is blanketed in pale, powdery carbonate mud made from crushed shells and tiny chalky algae—so fine that a single tail beat whips it into a thick cloud." |
| C3 | One dolphin—the "ring-maker"—swims in a tight circle and beats its flukes against the bottom to kick up a circular mud curtain roughly `3.4–14.1 m` across (mean `~8.0 m` in Florida Bay) | Ch2 narration, Tier 2/4 callout | Engleby & Powell 2019; Ramos et al. 2022 (*Marine Mammal Science*) | H | Holds (do not present range as an absolute physical ceiling) | Use | "One dolphin—the ring-maker—swims in a tight circle, beating its tail against the mud to raise a circular curtain roughly 3 to 14 meters across." |
| C4 | The pod coordinates roles: one dolphin builds the ring while other podmates ("catchers") line up outside the perimeter with open mouths as trapped fish leap | Ch2–3 narration, spotlight, fact card | Engleby & Powell 2019 | H | Weakened ("clear division of labor" overstated rigidity) | Hedge | "The pod hunts as a coordinated team: while one dolphin stirs up the ring, other dolphins line up around the outside with open mouths as trapped fish leap." |
| C5 | Startled schooling mullet (*Mugil* spp.) leap into the air over the murky mud curtain rather than swim through it, and some land within reach of the waiting catchers | Ch3 narration & slow-mo replay | Engleby & Powell 2019; Torres & Read 2009 | H | Weakened (cut anthropomorphic "panic" and near-100% catch wording) | Hedge | "Startled mullet try to escape by leaping into the air over the muddy wall—and some land right in reach of the waiting dolphins." |
| C6 | Dolphins produce clicks with phonic lips beneath the blowhole, focus them through the fatty **melon**, and receive echoes via **mandibular fats** and the thin **pan bone** of the lower jaw—used to navigate turbid shallows (though dense mud clouds scatter high-frequency sound) | Ch2–3 X-Ray pills & narration | Au 1993 (*The Sonar of Dolphins*); Cranford et al. 2008 (*Bioacoustics* / *Anat Rec*) | H (anatomy) / M (in-plume limits) | Weakened (do not imply sonar sees cleanly *through* thick mud) | Hedge | "Dolphins make clicks below the blowhole, focus them through their fatty melon, and hear echoes through fats and the thin pan bone of the lower jaw—though thick mud clouds can scatter sound." |
| C7 | Because Florida Bay's banks (`< 1 m`) and basins (`~1–3 m`) are so shallow, water temperature swings widely by season (`~15–22°C` winter, `~28–34°C` summer) | HUD temp/depth, fact card | NOAA / NASA Florida Bay SST & bathymetry studies | H | Weakened (replaced tight `25–26°C` mean with accurate seasonal swing) | Hedge | "Because Florida Bay is mostly under 2 to 3 meters deep, water temperatures swing widely—from cool ~15–22°C winters to warm ~28–34°C summers." (HUD baseline: `26.0°C` / range noted) |
| C8 | The ring-maker's circling and herding sequence unfolds rapidly—roughly a minute—before the mud plume drifts and settles | Ch4 narration only (no HUD timer) | Engleby & Powell 2019; Ramos et al. 2022 | M | Weakened (cut unverified `60–85 s` number; `85` was trail count in Chetumal) | Hedge | "In roughly a minute, the ring does its job—and then the powdery mud slowly drifts and settles back onto the bank." |
| C9 | Unlike humans, dolphins breathe voluntarily through a blowhole sealed underwater by a connective/fatty **nasal plug** pulled open by surrounding nasal muscles | Ch1 & Ch4 X-Ray pill / fact card | Mead 1975; Ridgway; NOAA odontocete anatomy | H | Weakened (plug itself is tissue, operated by surrounding muscles) | Hedge | "Dolphins choose every breath through their blowhole, which seals tightly underwater with a specialized nasal plug controlled by surrounding muscles." |
| C10 | Mud-ring feeding is a rare, localized coastal behavior documented mainly in Florida Bay and Chetumal–Corozal Bay (Belize/Mexico), not something all bottlenose dolphins do | Ch4 closing beat & fact card | Engleby & Powell 2019; Ramos et al. 2022 | H (localized) / M (cultural transmission) | Weakened (frame as localized/convergent skill rather than proven vertical tradition) | Hedge | "Mud-ring feeding is a rare local skill—seen mainly in Florida Bay and Belize—that only a few coastal dolphin groups use." |
| C11 | Florida Bay's coastal-ecotype bottlenose dolphins (`~2.2–2.7 m` long) are smaller than deep-water offshore bottlenose dolphins | Hero scale, fact card | NOAA Southeast Fisheries Science Center / bottlenose ecotype data | H | Weakened (dropped misattributed Torres & Read 2009 citation for length) | Hedge | "Florida Bay's coastal bottlenose dolphins (~2.2–2.7 m long) are smaller than their deep-water offshore cousins." |

- **Rules:** `To verify` blocks sign-off · Low confidence = hedged narration only, never telemetry/HUD numbers · Myths only as explicit myth-busting.
- **Adversarial check record:** 2026-12-06. Independent skeptical reviewer subagent audited C1–C11 against Engleby & Powell (2019), Torres & Read (2009), Ramos et al. (2022), Cranford et al. (2008), and NOAA/USGS Florida Bay data. **Changed:** C6 hedged so echolocation is not portrayed as seeing cleanly through dense suspended mud; C8 cut the unverified `60–85 s` numeric range (`85` was trail count); C7 widened temperature to seasonal `~15–22°C` winter / `~28–34°C` summer; C9 corrected nasal plug muscle wording; C10 softened "passed down cultural tradition" to rare localized skill; C11 dropped misattributed Torres & Read (2009) citation in favor of NOAA ecotype data; C4 & C5 removed anthropomorphic/teleological phrasing.

## 5. Storyboard Thumbnails
- Inline SVG strip iterated in chat; the signed-off version is saved as [`storyboard.svg`](./storyboard.svg) (approved 2026-12-06).
- **Palette:** Sky `#77abca` → `#c8e4f1` → `#dfeeed`; Florida Bay sunlit turquoise shallows `#38a3b6` → `#1c8ca0` → `#16697e`; pale carbonate mud seafloor `#e7dcc6` with `#5b8c5a` turtle-grass patches; billowing carbonate silt curtain `#f3ebd9` / `#d9c7a3`; Coastal Bottlenose Dolphins slate-gray back `#3b4958`, lighter gray flank `#6b7c8d`, warm cream-white belly `#eef2f6`; Mullet `#f8fafc` silver flank with `#334155` back and `#fde047` glint.
- **Composition:** Ch1 wide sunlit shallow-bank view (pod surfacing + mullet school over pale carbonate mud) · Ch2 dynamic 3/4 circle view (ring-maker kicking up golden-white silt wall, catchers outside) · Ch3 tight air/water split-screen slow-mo (silver mullet arcing over silt wall into open jaws, `↺ SLOW-MO REPLAY`) · Ch4 calm wide settle (pod surfacing together beside fading mud ring).

## 6. Open Questions
- [x] **Q1 — Telemetry card focus.** *Resolved 2026-12-06: `MUD-RING HUNT` (`Bank Depth`, `Ring Stage / Size`, `Pod Role`, `Mullet Caught`).*
- [x] **Q2 — High-speed replay target.** *Resolved 2026-12-06: airborne mullet leap & mid-air catcher jaw snap (`< 0.4 s`).*

---

# Part B — Storyboard Preview (Stage 1b)

## 7. Preview Notes
- [`preview.html`](./preview.html) — started from `plans/FUTURE_EPISODES/preview-base.html` (`~162` lines); keys `1–4` chapters, `D` depth zone (`sunlit` / `twilight` / `abyssal`), `X` X-Ray, `Z` exclusion-zone overlay, `M` mobile frame (`390×844`).
- **Demonstrates:** Florida Bay sunlit carbonate-bank palette (`#27a8bd → #0a4354` water over `#f3ebd9 → #cbb893` carbonate mud & `#5b8c5a` turtle grass), 4-chapter progression (Ch 1 Shallows → Ch 2 Ring-Maker & Silt Curtain → Ch 3 Split-Screen `↺ SLOW-MO REPLAY` Airborne Mullet & Open-Jaw Catcher → Ch 4 Share & Settle), Tier A/B/C dimensional rendering, 5-layer Radiographic X-Ray (`Melon`, `Pan Bone + Jaw Fats`, `Blowhole Nasal Plug`, `Heart`, `Lungs`), and live-HUD clearance (`MUD-RING HUNT` Tier 4 card + `layoutXrayOrganPills()` anti-overlap).
- **Intentionally omits:** Production narration/WAV timing, spline-based fluke kinematics, dynamic particle physics, clickable hotspots, and Gemini Dive Story Log.
- **Feedback received:** _Awaiting 1b review._

---

# Part C — Production Spec (Stage 1c, the Stage 2 contract)
_Pending (1c)_

---

# Part D — Verification & Archival Record (Stage 2 → Archival Gate)
_Pending (Stage 2)_
